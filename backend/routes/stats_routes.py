from fastapi import APIRouter, Depends, HTTPException
from datetime import datetime, timezone, timedelta
from models import DashboardStats, RestaurantStats
from auth import get_current_user, require_role
from database import get_database

router = APIRouter(prefix="/stats", tags=["statistics"])

@router.get("/dashboard", response_model=DashboardStats)
async def get_dashboard_stats(
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Get dashboard statistics (Admin only)"""
    
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    
    # Total orders
    total_orders = await db.orders.count_documents({})
    
    # Pending orders
    pending_orders = await db.orders.count_documents({"status": "pending"})
    
    # Active orders (assigned + in_transit)
    active_orders = await db.orders.count_documents({"status": {"$in": ["assigned", "in_transit"]}})
    
    # Delivered today
    delivered_today = await db.orders.count_documents({
        "status": "delivered",
        "delivered_at": {"$gte": today_start.isoformat()}
    })
    
    # Total restaurants
    total_restaurants = await db.restaurants.count_documents({})
    
    # Active couriers
    active_couriers = await db.couriers.count_documents({"status": {"$in": ["available", "busy"]}})
    
    return DashboardStats(
        total_orders=total_orders,
        pending_orders=pending_orders,
        active_orders=active_orders,
        delivered_today=delivered_today,
        total_restaurants=total_restaurants,
        active_couriers=active_couriers,
        revenue_today=0.0
    )

@router.get("/restaurant/{restaurant_id}", response_model=RestaurantStats)
async def get_restaurant_stats(
    restaurant_id: str,
    db=Depends(get_database),
    current_user: dict = Depends(get_current_user)
):
    """Get restaurant statistics"""
    
    # Restaurant can only see their own stats
    if current_user["role"] == "restaurant" and current_user["restaurant_id"] != restaurant_id:
        raise HTTPException(status_code=403, detail="Bu restoranın istatistiklerine erişim yetkiniz yok")
    
    # Total orders
    total_orders = await db.orders.count_documents({"restaurant_id": restaurant_id})
    
    # Pending orders
    pending_orders = await db.orders.count_documents({
        "restaurant_id": restaurant_id,
        "status": "pending"
    })
    
    # Delivered orders
    delivered_orders = await db.orders.count_documents({
        "restaurant_id": restaurant_id,
        "status": "delivered"
    })
    
    return RestaurantStats(
        total_orders=total_orders,
        pending_orders=pending_orders,
        delivered_orders=delivered_orders,
        unpaid_amount=0.0,
        paid_amount=0.0
    )
