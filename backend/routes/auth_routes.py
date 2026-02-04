from fastapi import APIRouter, HTTPException, Depends
from models import UserLogin, TokenResponse, UserResponse
from auth import verify_password, create_access_token, get_current_user
from database import get_database

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin, db=Depends(get_database)):
    """Login for admin, restaurant, or courier"""
    
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Email veya şifre hatalı")
    
    token_data = {
        "email": user["email"],
        "role": user["role"],
        "restaurant_id": user.get("restaurant_id"),
        "courier_id": user.get("courier_id")
    }
    
    access_token = create_access_token(token_data)
    
    return TokenResponse(
        access_token=access_token,
        user=UserResponse(**token_data)
    )

@router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    """Get current user info"""
    return UserResponse(
        email=current_user["email"],
        role=current_user["role"],
        restaurant_id=current_user.get("restaurant_id"),
        courier_id=current_user.get("courier_id")
    )
