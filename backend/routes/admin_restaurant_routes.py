"""
Admin Routes for Restaurant Management
"""

from fastapi import APIRouter, HTTPException, Depends, status
from typing import List
from datetime import datetime
from bson import ObjectId

from models import Restaurant, RestaurantCreate, RestaurantUpdate, RestaurantResponse
from database import db
from utils.auth import get_current_admin_user

router = APIRouter(prefix="/admin/restaurants", tags=["Admin - Restaurants"])


@router.get("/", response_model=List[RestaurantResponse])
async def list_restaurants(
    skip: int = 0,
    limit: int = 100,
    current_user=Depends(get_current_admin_user)
):
    """Get list of all restaurants (Admin only)"""
    try:
        restaurants = await db.restaurants.find().skip(skip).limit(limit).to_list(length=limit)
        
        return [
            RestaurantResponse(
                id=str(restaurant['_id']),
                **{k: v for k, v in restaurant.items() if k != '_id'}
            )
            for restaurant in restaurants
        ]
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch restaurants: {str(e)}"
        )


@router.get("/{restaurant_id}", response_model=RestaurantResponse)
async def get_restaurant(
    restaurant_id: str,
    current_user=Depends(get_current_admin_user)
):
    """Get restaurant by ID (Admin only)"""
    try:
        restaurant = await db.restaurants.find_one({"_id": ObjectId(restaurant_id)})
        
        if not restaurant:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Restaurant not found"
            )
        
        return RestaurantResponse(
            id=str(restaurant['_id']),
            **{k: v for k, v in restaurant.items() if k != '_id'}
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch restaurant: {str(e)}"
        )


@router.post("/", response_model=RestaurantResponse, status_code=status.HTTP_201_CREATED)
async def create_restaurant(
    restaurant_data: RestaurantCreate,
    current_user=Depends(get_current_admin_user)
):
    """Create new restaurant (Admin only)"""
    try:
        # Check if email already exists

        existing = await db.restaurants.find_one({"email": restaurant_data.email})
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Restaurant with this email already exists"
            )
        
        # Hash password (implement proper password hashing)
        from passlib.context import CryptContext
        pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
        hashed_password = pwd_context.hash(restaurant_data.password)
        
        # Prepare restaurant data
        restaurant_dict = restaurant_data.dict(exclude={'password'})
        restaurant_dict['password_hash'] = hashed_password
        restaurant_dict['created_at'] = datetime.utcnow()
        restaurant_dict['updated_at'] = datetime.utcnow()
        
        # Insert restaurant
        result = await db.restaurants.insert_one(restaurant_dict)
        
        # Fetch and return created restaurant
        created_restaurant = await db.restaurants.find_one({"_id": result.inserted_id})
        
        return RestaurantResponse(
            id=str(created_restaurant['_id']),
            **{k: v for k, v in created_restaurant.items() if k not in ['_id', 'password_hash']}
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create restaurant: {str(e)}"
        )


@router.put("/{restaurant_id}", response_model=RestaurantResponse)
async def update_restaurant(
    restaurant_id: str,
    restaurant_data: RestaurantUpdate,
    current_user=Depends(get_current_admin_user)
):
    """Update restaurant (Admin only)"""
    try:
        # Check if restaurant exists
        restaurant = await db.restaurants.find_one({"_id": ObjectId(restaurant_id)})
        if not restaurant:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Restaurant not found"
            )
        
        # Prepare update data
        update_data = restaurant_data.dict(exclude_unset=True)
        if update_data:
            update_data['updated_at'] = datetime.utcnow()
            
            # Update restaurant
            await db.restaurants.update_one(
                {"_id": ObjectId(restaurant_id)},
                {"$set": update_data}
            )
        
        # Fetch and return updated restaurant
        updated_restaurant = await db.restaurants.find_one({"_id": ObjectId(restaurant_id)})
        
        return RestaurantResponse(
            id=str(updated_restaurant['_id']),
            **{k: v for k, v in updated_restaurant.items() if k not in ['_id', 'password_hash']}
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update restaurant: {str(e)}"
        )


@router.delete("/{restaurant_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_restaurant(
    restaurant_id: str,
    current_user=Depends(get_current_admin_user)
):
    """Delete restaurant (Admin only)"""
    try:
        # Check if restaurant exists
        restaurant = await db.restaurants.find_one({"_id": ObjectId(restaurant_id)})
        if not restaurant:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Restaurant not found"
            )
        
        # Instead of deleting, mark as inactive
        await db.restaurants.update_one(
            {"_id": ObjectId(restaurant_id)},
            {"$set": {"is_active": False, "updated_at": datetime.utcnow()}}
        )
        
        return None
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete restaurant: {str(e)}"
        )
