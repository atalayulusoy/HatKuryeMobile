from fastapi import APIRouter, HTTPException, Depends
from typing import List, Dict, Any
from models import NotificationTokenRegister
from auth import get_current_user
from database import get_database
from datetime import datetime, timezone
import httpx
import logging

router = APIRouter(prefix="/notifications", tags=["notifications"])
logger = logging.getLogger("hatkurye")

async def send_push_notification(expo_push_token: str, title: str, body: str, data: Dict[str, Any] = None):
    """Send push notification via Expo Push API"""
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://exp.host/--/api/v2/push/send",
                json={
                    "to": expo_push_token,
                    "title": title,
                    "body": body,
                    "data": data or {},
                    "sound": "default",
                    "priority": "high",
                    "_displayInForeground": True
                },
                timeout=10.0
            )
            
            if response.status_code == 200:
                result = response.json()
                logger.info(f"Push notification sent successfully: {result}")
                return True
            else:
                logger.error(f"Push notification failed: {response.status_code} - {response.text}")
                return False
                
    except Exception as e:
        logger.error(f"Error sending push notification: {e}")
        return False

@router.post("/register-token")
async def register_notification_token(
    token_data: NotificationTokenRegister,
    db=Depends(get_database),
    current_user: dict = Depends(get_current_user)
):
    """Register Expo push notification token"""
    
    user_email = current_user["email"]
    
    # Update or insert token for user
    await db.notification_tokens.update_one(
        {"email": user_email},
        {
            "$set": {
                "email": user_email,
                "expo_push_token": token_data.expo_push_token,
                "device_id": token_data.device_id,
                "role": current_user["role"],
                "restaurant_id": current_user.get("restaurant_id"),
                "courier_id": current_user.get("courier_id"),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
        },
        upsert=True
    )
    
    return {"message": "Bildirim token'ı kaydedildi", "email": user_email}

@router.post("/send")
async def send_notification(
    recipient_email: str,
    title: str,
    body: str,
    data: Dict[str, Any] = None,
    db=Depends(get_database),
    current_user: dict = Depends(get_current_user)
):
    """Send notification to specific user (Internal use)"""
    
    # Get recipient's push token
    token_doc = await db.notification_tokens.find_one({"email": recipient_email})
    
    if not token_doc or not token_doc.get("expo_push_token"):
        return {"message": "Alıcı için bildirim token'ı bulunamadı", "sent": False}
    
    # Send push notification
    success = await send_push_notification(
        token_doc["expo_push_token"],
        title,
        body,
        data
    )
    
    # Save notification history
    await db.notifications.insert_one({
        "recipient_email": recipient_email,
        "title": title,
        "body": body,
        "data": data or {},
        "sent": success,
        "sent_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {"message": "Bildirim gönderildi" if success else "Bildirim gönderilemedi", "sent": success}

@router.post("/broadcast")
async def broadcast_notification(
    role: str,
    title: str,
    body: str,
    data: Dict[str, Any] = None,
    db=Depends(get_database),
    current_user: dict = Depends(get_current_user)
):
    """Broadcast notification to all users of a role (Admin only)"""
    
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Sadece admin toplu bildirim gönderebilir")
    
    # Get all tokens for the role
    tokens = await db.notification_tokens.find({"role": role}).to_list(1000)
    
    if not tokens:
        return {"message": f"{role} rolünde token bulunamadı", "sent_count": 0}
    
    sent_count = 0
    for token_doc in tokens:
        if token_doc.get("expo_push_token"):
            success = await send_push_notification(
                token_doc["expo_push_token"],
                title,
                body,
                data
            )
            if success:
                sent_count += 1
    
    return {"message": f"{sent_count} kullanıcıya bildirim gönderildi", "sent_count": sent_count, "total": len(tokens)}

# Helper function to send order notifications
async def notify_order_assigned(db, order_id: str, courier_email: str):
    """Notify courier when order is assigned"""
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        return False
    
    token_doc = await db.notification_tokens.find_one({"email": courier_email})
    if not token_doc or not token_doc.get("expo_push_token"):
        logger.warning(f"No push token found for courier: {courier_email}")
        return False
    
    success = await send_push_notification(
        token_doc["expo_push_token"],
        "Yeni Sipariş Atandı",
        f"{order['restaurant_name']} - {order['address']['mahalle']}",
        {
            "type": "order_assigned",
            "order_id": order_id,
            "screen": "/courier/active-order"
        }
    )
    
    return success

async def notify_order_status_changed(db, order_id: str, restaurant_email: str, new_status: str):
    """Notify restaurant when order status changes"""
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        return False
    
    token_doc = await db.notification_tokens.find_one({"email": restaurant_email})
    if not token_doc or not token_doc.get("expo_push_token"):
        logger.warning(f"No push token found for restaurant: {restaurant_email}")
        return False
    
    status_messages = {
        "assigned": "Kuryeniz atandı",
        "in_transit": "Kurye yolda",
        "delivered": "Teslimat tamamlandı"
    }
    
    success = await send_push_notification(
        token_doc["expo_push_token"],
        "Sipariş Güncellendi",
        f"Sipariş #{order_id[:8]}: {status_messages.get(new_status, new_status)}",
        {
            "type": "order_status_changed",
            "order_id": order_id,
            "status": new_status,
            "screen": "/restaurant/orders"
        }
    )
    
    return success
