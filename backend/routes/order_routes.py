from fastapi import APIRouter, HTTPException, Depends
from typing import List, Optional
from datetime import datetime, timezone
from models import (
    OrderCreate, OrderCreateWithLocation, OrderUpdate, OrderResponse,
    OrderStatus, PaymentStatus, DeliveryPhotoUpload
)
from auth import get_current_user, require_role
from database import get_database
from telegram_service import telegram_service
import uuid
from math import radians, sin, cos, sqrt, atan2
import logging


def calculate_distance(lat1, lng1, lat2, lng2):
    """Calculate real road distance using OSRM (free)"""
    import httpx
    try:
        url = f"http://router.project-osrm.org/route/v1/driving/{lng1},{lat1};{lng2},{lat2}"
        response = httpx.get(url, params={"overview": "false"}, timeout=10.0)
        data = response.json()
        if data.get("code") == "Ok" and data.get("routes"):
            return round(data["routes"][0]["distance"] / 1000, 2)
    except Exception as e:
        logger.warning(f"OSRM failed: {e}")
    # Fallback
    R = 6371
    lat1, lng1, lat2, lng2 = map(radians, [lat1, lng1, lat2, lng2])
    dlat, dlng = lat2 - lat1, lng2 - lng1
    a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlng/2)**2
    return round(R * 2 * atan2(sqrt(a), sqrt(1-a)) * 1.25, 2)

router = APIRouter(prefix="/orders", tags=["orders"])
logger = logging.getLogger("hatkurye")

@router.post("", response_model=OrderResponse)
async def create_order(
    order: OrderCreateWithLocation,
    db=Depends(get_database),
    current_user: dict = Depends(get_current_user)
):
    """Create new order (Restaurant only)"""

    if current_user["role"] != "restaurant":
        raise HTTPException(status_code=403, detail="Sadece restoranlar sipariş oluşturabilir")

    restaurant_id = current_user["restaurant_id"]
    restaurant = await db.restaurants.find_one({"id": restaurant_id}, {"_id": 0})

    if not restaurant:
        raise HTTPException(status_code=404, detail="Restoran bulunamadı")

    order_id = str(uuid.uuid4())

    # Calculate distance if both locations available
    distance_km = None
    restaurant_location = restaurant.get("location")
    if restaurant_location and order.customer_location:
        try:
            distance_km = calculate_distance(
                restaurant_location.get("lat"),
                restaurant_location.get("lng"),
                order.customer_location.get("lat"),
                order.customer_location.get("lng")
            )
        except Exception as e:
            logger.warning(f"Distance calculation failed: {e}")

    order_doc = {
        "id": order_id,
        "restaurant_id": restaurant_id,
        "restaurant_name": restaurant["name"],
        "address": order.address.model_dump(),
        "package_description": order.package_description,
        "recipient_name": order.recipient_name,
        "recipient_phone": order.recipient_phone,
        "courier_id": None,
        "courier_name": None,
        "status": OrderStatus.PENDING.value,
        "payment_status": PaymentStatus.UNPAID.value,
        "notes": order.notes,
        "delivery_notes": None,
        "customer_location": order.customer_location,
        "distance_km": distance_km,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "delivered_at": None
    }

    await db.orders.insert_one(order_doc)

    # Update restaurant order count
    await db.restaurants.update_one(
        {"id": restaurant_id},
        {"$inc": {"total_orders": 1}}
    )

    # Send WhatsApp notification (best-effort - order must NOT fail)
    try:
        await telegram_service.send_order_notification(order_doc)
    except Exception as e:
        logger.exception("WHATSAPP_NOTIFY_FAILED: %s", e)

    return OrderResponse(**order_doc)

@router.get("", response_model=List[OrderResponse])
async def get_orders(
    status: Optional[str] = None,
    restaurant_id: Optional[str] = None,
    courier_id: Optional[str] = None,
    db=Depends(get_database),
    current_user: dict = Depends(get_current_user)
):
    """Get orders with filters"""

    query = {}

    # Apply filters based on user role
    if current_user["role"] == "restaurant":
        query["restaurant_id"] = current_user["restaurant_id"]
    elif current_user["role"] == "courier":
        query["courier_id"] = current_user["courier_id"]
    elif current_user["role"] == "admin":
        if restaurant_id:
            query["restaurant_id"] = restaurant_id
        if courier_id:
            query["courier_id"] = courier_id

    if status:
        query["status"] = status

    orders = await db.orders.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return [OrderResponse(**o) for o in orders]

@router.get("/{order_id}", response_model=OrderResponse)
async def get_order(
    order_id: str,
    db=Depends(get_database),
    current_user: dict = Depends(get_current_user)
):
    """Get order details"""

    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Sipariş bulunamadı")

    # Check access permissions
    if current_user["role"] == "restaurant" and order["restaurant_id"] != current_user["restaurant_id"]:
        raise HTTPException(status_code=403, detail="Bu siparişe erişim yetkiniz yok")
    if current_user["role"] == "courier" and order.get("courier_id") != current_user["courier_id"]:
        raise HTTPException(status_code=403, detail="Bu siparişe erişim yetkiniz yok")

    return OrderResponse(**order)

@router.put("/{order_id}", response_model=OrderResponse)
async def update_order(
    order_id: str,
    update_data: OrderUpdate,
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Update order (Admin only)"""

    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Sipariş bulunamadı")

    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}

    # If assigning courier, update courier info
    if "courier_id" in update_dict and update_dict["courier_id"]:
        courier = await db.couriers.find_one({"id": update_dict["courier_id"]}, {"_id": 0})
        if courier:
            update_dict["courier_name"] = courier["name"]
            update_dict["status"] = OrderStatus.ASSIGNED.value

            # Update courier status
            await db.couriers.update_one(
                {"id": update_dict["courier_id"]},
                {"$set": {"status": "busy", "current_order_id": order_id}}
            )

    # If order delivered, update timestamps and courier
    if update_dict.get("status") == OrderStatus.DELIVERED.value:
        update_dict["delivered_at"] = datetime.now(timezone.utc).isoformat()

        # Free up courier
        if order.get("courier_id"):
            await db.couriers.update_one(
                {"id": order["courier_id"]},
                {
                    "$set": {"status": "available", "current_order_id": None},
                    "$inc": {"total_deliveries": 1}
                }
            )

    if update_dict:
        await db.orders.update_one({"id": order_id}, {"$set": update_dict})

    updated_order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    return OrderResponse(**updated_order)

@router.delete("/{order_id}")
async def delete_order(
    order_id: str,
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Delete order (Admin only)"""

    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Sipariş bulunamadı")

    await db.orders.delete_one({"id": order_id})
    return {"message": "Sipariş başarıyla silindi"}

# ========== DELIVERY PHOTO UPLOAD ==========

@router.post("/{order_id}/photo")
async def upload_delivery_photo(
    order_id: str,
    photo_data: DeliveryPhotoUpload,
    db=Depends(get_database),
    current_user: dict = Depends(get_current_user)
):
    """Upload delivery photo (Courier or Admin)"""
    
    if current_user["role"] not in ["courier", "admin"]:
        raise HTTPException(status_code=403, detail="Sadece kuryeler teslimat fotoğrafı yükleyebilir")
    
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Sipariş bulunamadı")
    
    # If courier, check if this is their order
    if current_user["role"] == "courier" and order.get("courier_id") != current_user["courier_id"]:
        raise HTTPException(status_code=403, detail="Bu siparişe fotoğraf yükleme yetkiniz yok")
    
    # Update order with photo
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {
            "delivery_photo": photo_data.photo_base64,
            "delivery_photo_notes": photo_data.notes,
            "delivery_photo_uploaded_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"message": "Teslimat fotoğrafı yüklendi", "order_id": order_id}

@router.put("/{order_id}/status")
async def update_order_status_by_courier(
    order_id: str,
    status: OrderStatus,
    db=Depends(get_database),
    current_user: dict = Depends(get_current_user)
):
    """Update order status (Courier)"""
    
    if current_user["role"] != "courier":
        raise HTTPException(status_code=403, detail="Sadece kuryeler sipariş durumunu güncelleyebilir")
    
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Sipariş bulunamadı")
    
    if order.get("courier_id") != current_user["courier_id"]:
        raise HTTPException(status_code=403, detail="Bu sipariş size atanmamış")
    
    update_dict = {"status": status.value}
    
    # If order delivered, update timestamps
    if status == OrderStatus.DELIVERED:
        update_dict["delivered_at"] = datetime.now(timezone.utc).isoformat()
        
        # Free up courier
        await db.couriers.update_one(
            {"id": current_user["courier_id"]},
            {
                "$set": {"status": "available", "current_order_id": None},
                "$inc": {"total_deliveries": 1}
            }
        )
    elif status == OrderStatus.IN_TRANSIT:
        # Set courier status to busy
        await db.couriers.update_one(
            {"id": current_user["courier_id"]},
            {"$set": {"status": "busy"}}
        )
    
    await db.orders.update_one({"id": order_id}, {"$set": update_dict})
    
    updated_order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    return OrderResponse(**updated_order)
