from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from datetime import datetime, timezone, timedelta
from database import get_database
from auth import get_current_user, require_role
from typing import Optional
from io import BytesIO
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import cm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import os

router = APIRouter(prefix="/reports", tags=["reports"])

def calculate_price(km):
    """Calculate price based on distance"""
    if km is None: km = 0
    if km < 5: return 120
    if km < 8: return 150
    if km < 10: return 200
    if km < 15: return 300
    if km < 18: return 400
    if km < 20: return 500
    return 600

@router.get("/summary")
async def get_report_summary(
    period: str = "daily",
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Get delivery report summary (Admin only)"""
    
    # Calculate date range
    now = datetime.now(timezone.utc)
    if period == "daily":
        start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif period == "weekly":
        start = now - timedelta(days=7)
    elif period == "monthly":
        start = now - timedelta(days=30)
    else:
        start = datetime.fromisoformat(start_date) if start_date else now - timedelta(days=7)
    
    end = datetime.fromisoformat(end_date) if end_date else now
    
    # Get delivered orders in date range
    orders = await db.orders.find({
        "status": "delivered",
        "delivered_at": {"$gte": start.isoformat(), "$lte": end.isoformat()}
    }, {"_id": 0}).to_list(10000)
    
    # Calculate stats by restaurant
    restaurant_stats = {}
    courier_stats = {}
    total_revenue = 0
    total_distance = 0
    
    def calculate_price(km):
        if km < 5: return 120
        if km < 8: return 150
        if km < 10: return 200
        if km < 15: return 300
        if km < 18: return 400
        if km < 20: return 500
        return 600
    
    for order in orders:
        # Restaurant stats
        rest_id = order.get('restaurant_id', 'unknown')
        rest_name = order.get('restaurant_name', 'Bilinmeyen')
        if rest_id not in restaurant_stats:
            restaurant_stats[rest_id] = {
                'name': rest_name,
                'order_count': 0,
                'total_km': 0,
                'total_price': 0
            }
        km = order.get('distance_km', 0)
        price = calculate_price(km)
        restaurant_stats[rest_id]['order_count'] += 1
        restaurant_stats[rest_id]['total_km'] += km
        restaurant_stats[rest_id]['total_price'] += price
        
        # Courier stats
        courier_id = order.get('courier_id', 'unknown')
        courier_name = order.get('courier_name', 'Bilinmeyen')
        if courier_id and courier_id not in courier_stats:
            courier_stats[courier_id] = {
                'name': courier_name,
                'order_count': 0,
                'total_km': 0
            }
        if courier_id:
            courier_stats[courier_id]['order_count'] += 1
            courier_stats[courier_id]['total_km'] += km
        
        total_revenue += price
        total_distance += km
    
    return {
        'period': period,
        'start_date': start.isoformat(),
        'end_date': end.isoformat(),
        'total_orders': len(orders),
        'total_revenue': total_revenue,
        'total_distance': round(total_distance, 2),
        'restaurants': list(restaurant_stats.values()),
        'couriers': list(courier_stats.values())
    }
