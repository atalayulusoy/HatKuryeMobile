from fastapi import APIRouter, HTTPException, Depends
from typing import List
from datetime import datetime, timezone
from models import RestaurantCreate, RestaurantUpdate, RestaurantResponse
from auth import require_role, get_current_user
from database import get_database
from auth import hash_password
import uuid

router = APIRouter(prefix="/restaurants", tags=["restaurants"])

@router.post("", response_model=RestaurantResponse)
async def create_restaurant(
    restaurant: RestaurantCreate,
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Create new restaurant (Admin only)"""
    
    # Check if username already exists
    existing = await db.restaurants.find_one({"username": restaurant.username})
    if existing:
        raise HTTPException(status_code=400, detail="Bu kullanıcı adı zaten kullanılıyor")
    
    # Check if email already exists
    existing_email = await db.users.find_one({"email": restaurant.contact_email})
    if existing_email:
        raise HTTPException(status_code=400, detail="Bu email zaten kullanılıyor")
    
    restaurant_id = str(uuid.uuid4())
    
    # Create restaurant document
    restaurant_doc = {
        "id": restaurant_id,
        "name": restaurant.name,
        "username": restaurant.username,
        "contact_phone": restaurant.contact_phone,
        "contact_email": restaurant.contact_email,
        "address": restaurant.address,
        "location": restaurant.location,
        "total_orders": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.restaurants.insert_one(restaurant_doc)
    
    # Create user account for restaurant
    user_doc = {
        "email": restaurant.contact_email,
        "password": hash_password(restaurant.password),
        "role": "restaurant",
        "restaurant_id": restaurant_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    return RestaurantResponse(**restaurant_doc)

@router.get("", response_model=List[RestaurantResponse])
async def get_restaurants(
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Get all restaurants (Admin only)"""
    restaurants = await db.restaurants.find({}, {"_id": 0}).to_list(1000)
    return [RestaurantResponse(**r) for r in restaurants]

@router.get("/{restaurant_id}", response_model=RestaurantResponse)
async def get_restaurant(
    restaurant_id: str,
    db=Depends(get_database),
    current_user: dict = Depends(get_current_user)
):
    """Get restaurant details"""
    
    # Restaurant can only see their own data
    if current_user["role"] == "restaurant" and current_user["restaurant_id"] != restaurant_id:
        raise HTTPException(status_code=403, detail="Bu restorana erişim yetkiniz yok")
    
    restaurant = await db.restaurants.find_one({"id": restaurant_id}, {"_id": 0})
    
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restoran bulunamadı")
    
    return RestaurantResponse(**restaurant)

@router.put("/{restaurant_id}", response_model=RestaurantResponse)
async def update_restaurant(
    restaurant_id: str,
    update_data: RestaurantUpdate,
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Update restaurant (Admin only)"""
    
    restaurant = await db.restaurants.find_one({"id": restaurant_id})
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restoran bulunamadı")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    
    if update_dict:
        await db.restaurants.update_one(
            {"id": restaurant_id},
            {"$set": update_dict}
        )
    
    updated_restaurant = await db.restaurants.find_one({"id": restaurant_id}, {"_id": 0})
    return RestaurantResponse(**updated_restaurant)

@router.delete("/{restaurant_id}")
async def delete_restaurant(
    restaurant_id: str,
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Delete restaurant (Admin only)"""
    
    restaurant = await db.restaurants.find_one({"id": restaurant_id})
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restoran bulunamadı")
    
    # Delete restaurant
    await db.restaurants.delete_one({"id": restaurant_id})
    
    # Delete associated user account
    await db.users.delete_one({"restaurant_id": restaurant_id})
    
    return {"message": "Restoran başarıyla silindi"}
