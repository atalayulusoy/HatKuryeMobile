from fastapi import APIRouter, HTTPException, Depends
from typing import List
from datetime import datetime, timezone
from models import CourierCreate, CourierUpdate, CourierResponse, CourierStatus
from database import get_database
from auth import require_role, hash_password
import uuid

router = APIRouter(prefix="/couriers", tags=["couriers"])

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
