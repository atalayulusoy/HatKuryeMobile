from fastapi import APIRouter, HTTPException, Depends
from typing import List, Optional
from datetime import datetime, timezone
from models import (
    CourierCreate, CourierUpdate, CourierResponse, CourierStatus,
    CourierLocationUpdate, CourierLocationResponse
)
from database import get_database
from auth import require_role, hash_password, get_current_user
import uuid
from math import radians, sin, cos, sqrt, atan2

router = APIRouter(prefix="/couriers", tags=["couriers"])

def calculate_distance_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Calculate distance between two points in kilometers using Haversine formula"""
    R = 6371  # Earth radius in kilometers
    
    lat1, lng1, lat2, lng2 = map(radians, [lat1, lng1, lat2, lng2])
    dlat = lat2 - lat1
    dlng = lng2 - lng1
    
    a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlng/2)**2
    c = 2 * atan2(sqrt(a), sqrt(1-a))
    
    return round(R * c, 2)

@router.post("", response_model=CourierResponse)
async def create_courier(
    courier: CourierCreate,
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Create new courier (Admin only)"""
    
    courier_id = str(uuid.uuid4())
    
    courier_doc = {
        "id": courier_id,
        "name": courier.name,
        "phone": courier.phone,
        "email": courier.email,
        "status": CourierStatus.AVAILABLE.value,
        "vehicle_type": courier.vehicle_type,
        "current_order_id": None,
        "total_deliveries": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.couriers.insert_one(courier_doc)
    
    # Eğer email + password verildiyse courier için login hesabı oluştur
    if courier.email:
        existing_user = await db.users.find_one({"email": courier.email})
        if existing_user:
            raise HTTPException(status_code=400, detail="Bu email zaten kullanıcı olarak kayıtlı")

        if courier.email and not getattr(courier, "password", None):
            pass  # Email yoksa password da gerekmez

        user_doc = {
            "email": courier.email,
            "password": hash_password(courier.password),
            "role": "courier",
            "restaurant_id": None,
            "courier_id": courier_id,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(user_doc)

    return CourierResponse(**courier_doc)

@router.get("", response_model=List[CourierResponse])
async def get_couriers(
    status: str = None,
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Get all couriers (Admin only)"""
    
    query = {}
    if status:
        query["status"] = status
    
    couriers = await db.couriers.find(query, {"_id": 0}).to_list(1000)
    return [CourierResponse(**c) for c in couriers]

@router.get("/{courier_id}", response_model=CourierResponse)
async def get_courier(
    courier_id: str,
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Get courier details"""
    
    courier = await db.couriers.find_one({"id": courier_id}, {"_id": 0})
    
    if not courier:
        raise HTTPException(status_code=404, detail="Kurye bulunamadı")
    
    return CourierResponse(**courier)

@router.put("/{courier_id}", response_model=CourierResponse)
async def update_courier(
    courier_id: str,
    update_data: CourierUpdate,
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Update courier (Admin only)"""
    
    courier = await db.couriers.find_one({"id": courier_id})
    if not courier:
        raise HTTPException(status_code=404, detail="Kurye bulunamadı")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    
    if update_dict:
        await db.couriers.update_one(
            {"id": courier_id},
            {"$set": update_dict}
        )
    
    updated_courier = await db.couriers.find_one({"id": courier_id}, {"_id": 0})
    return CourierResponse(**updated_courier)

@router.delete("/{courier_id}")
async def delete_courier(
    courier_id: str,
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Delete courier (Admin only)"""
    
    courier = await db.couriers.find_one({"id": courier_id})
    if not courier:
        raise HTTPException(status_code=404, detail="Kurye bulunamadı")
    
    await db.couriers.delete_one({"id": courier_id})
    
    return {"message": "Kurye başarıyla silindi"}

# ========== GPS TRACKING ENDPOINTS ==========

@router.post("/location")
async def update_courier_location(
    location: CourierLocationUpdate,
    db=Depends(get_database),
    current_user: dict = Depends(get_current_user)
):
    """Update courier GPS location (Courier only)"""
    
    if current_user["role"] != "courier":
        raise HTTPException(status_code=403, detail="Sadece kuryeler konum güncelleyebilir")
    
    courier_id = current_user["courier_id"]
    
    # Update courier location
    update_data = {
        "current_location": {
            "lat": location.lat,
            "lng": location.lng,
            "accuracy": location.accuracy,
            "updated_at": location.timestamp or datetime.now(timezone.utc).isoformat()
        }
    }
    
    result = await db.couriers.update_one(
        {"id": courier_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Kurye bulunamadı")
    
    return {"message": "Konum güncellendi", "courier_id": courier_id}

@router.get("/locations", response_model=List[CourierLocationResponse])
async def get_courier_locations(
    status: Optional[str] = None,
    db=Depends(get_database),
    current_user: dict = Depends(get_current_user)
):
    """Get all courier locations (Admin/Restaurant)"""
    
    if current_user["role"] not in ["admin", "restaurant"]:
        raise HTTPException(status_code=403, detail="Yetkisiz erişim")
    
    query = {}
    if status:
        query["status"] = status
    
    # Only get couriers with location data
    query["current_location"] = {"$exists": True}
    
    couriers = await db.couriers.find(query, {"_id": 0}).to_list(1000)
    
    locations = []
    for courier in couriers:
        if "current_location" in courier:
            loc = courier["current_location"]
            locations.append(CourierLocationResponse(
                courier_id=courier["id"],
                courier_name=courier["name"],
                lat=loc["lat"],
                lng=loc["lng"],
                accuracy=loc.get("accuracy"),
                status=courier["status"],
                updated_at=loc.get("updated_at", "")
            ))
    
    return locations

@router.get("/nearby")
async def get_nearby_couriers(
    lat: float,
    lng: float,
    max_distance_km: float = 5.0,
    db=Depends(get_database),
    current_user: dict = Depends(get_current_user)
):
    """Get nearby available couriers (Admin/Restaurant)"""
    
    if current_user["role"] not in ["admin", "restaurant"]:
        raise HTTPException(status_code=403, detail="Yetkisiz erişim")
    
    # Get available couriers with location
    couriers = await db.couriers.find({
        "status": "available",
        "current_location": {"$exists": True}
    }, {"_id": 0}).to_list(1000)
    
    nearby = []
    for courier in couriers:
        if "current_location" in courier:
            loc = courier["current_location"]
            distance = calculate_distance_km(lat, lng, loc["lat"], loc["lng"])
            
            if distance <= max_distance_km:
                nearby.append({
                    "courier_id": courier["id"],
                    "courier_name": courier["name"],
                    "distance_km": distance,
                    "vehicle_type": courier.get("vehicle_type", "motorcycle"),
                    "location": loc
                })
    
    # Sort by distance
    nearby.sort(key=lambda x: x["distance_km"])
    
    return nearby
