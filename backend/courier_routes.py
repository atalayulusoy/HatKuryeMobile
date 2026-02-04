sudo tee /opt/hatkurye/backend/routes/courier_routes.py > /dev/null <<'PY'
from fastapi import APIRouter, HTTPException, Depends
from typing import List, Optional
from datetime import datetime, timezone
import uuid

from models import CourierCreate, CourierUpdate, CourierResponse, CourierStatus
from auth import require_role, hash_password
from database import get_database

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

    # ✅ Eğer email verilmişse, kurye için login hesabı da aç
    if courier.email:
        existing_email = await db.users.find_one({"email": courier.email})
        if existing_email:
            raise HTTPException(status_code=400, detail="Bu email zaten kullanılıyor")

        plain_password = getattr(courier, "password", None) or "Kurye12345!"

        user_doc = {
            "email": courier.email,
            "password": hash_password(plain_password),
            "role": "courier",
            "restaurant_id": None,
            "courier_id": courier_id,
            "created_at": datetime.now(timezone.utc).isoformat()
        }

        await db.users.insert_one(user_doc)

    return CourierResponse(**courier_doc)


@router.get("", response_model=List[CourierResponse])
async def get_couriers(
    status: Optional[str] = None,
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
    """Get courier details (Admin only)"""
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
        await db.couriers.update_one({"id": courier_id}, {"$set": update_dict})

    updated = await db.couriers.find_one({"id": courier_id}, {"_id": 0})
    return CourierResponse(**updated)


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

    # kurye user hesabı varsa onu da sil
    await db.users.delete_one({"courier_id": courier_id})

    return {"message": "Kurye başarıyla silindi"}
PY

