from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from datetime import datetime, timezone, timedelta
from database import get_database
from auth import get_current_user, require_role, require_role_with_query_token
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
    
    def calc_price(km):
        if km is None or km < 5: return 120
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
        km = order.get('distance_km') or 0
        price = calc_price(km)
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


@router.get("/pdf")
async def download_report_pdf(
    period: str = "daily",
    db=Depends(get_database),
    current_user: dict = Depends(require_role_with_query_token(["admin"]))
):
    """Download report as PDF (Admin only)"""
    
    # Calculate date range
    now = datetime.now(timezone.utc)
    if period == "daily":
        start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        period_text = "Günlük"
    elif period == "weekly":
        start = now - timedelta(days=7)
        period_text = "Haftalık"
    elif period == "monthly":
        start = now - timedelta(days=30)
        period_text = "Aylık"
    else:
        start = now - timedelta(days=7)
        period_text = "Haftalık"
    
    # Get delivered orders in date range
    orders = await db.orders.find({
        "status": "delivered",
        "delivered_at": {"$gte": start.isoformat(), "$lte": now.isoformat()}
    }, {"_id": 0}).to_list(10000)
    
    # Calculate stats
    restaurant_stats = {}
    courier_stats = {}
    total_revenue = 0
    total_distance = 0
    
    for order in orders:
        rest_id = order.get('restaurant_id', 'unknown')
        rest_name = order.get('restaurant_name', 'Bilinmeyen')
        if rest_id not in restaurant_stats:
            restaurant_stats[rest_id] = {'name': rest_name, 'order_count': 0, 'total_km': 0, 'total_price': 0}
        km = order.get('distance_km', 0) or 0
        price = calculate_price(km)
        restaurant_stats[rest_id]['order_count'] += 1
        restaurant_stats[rest_id]['total_km'] += km
        restaurant_stats[rest_id]['total_price'] += price
        
        courier_id = order.get('courier_id')
        courier_name = order.get('courier_name', 'Bilinmeyen')
        if courier_id and courier_id not in courier_stats:
            courier_stats[courier_id] = {'name': courier_name, 'order_count': 0, 'total_km': 0}
        if courier_id:
            courier_stats[courier_id]['order_count'] += 1
            courier_stats[courier_id]['total_km'] += km
        
        total_revenue += price
        total_distance += km
    
    # Create PDF
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=1*cm, bottomMargin=1*cm)
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], fontSize=18, textColor=colors.HexColor('#10B981'), alignment=1)
    subtitle_style = ParagraphStyle('Subtitle', parent=styles['Normal'], fontSize=12, textColor=colors.grey, alignment=1)
    section_style = ParagraphStyle('Section', parent=styles['Heading2'], fontSize=14, textColor=colors.HexColor('#27272A'))
    
    elements = []
    
    # Header
    elements.append(Paragraph("HAT KURYE", title_style))
    elements.append(Paragraph(f"{period_text} Rapor - {now.strftime('%d.%m.%Y')}", subtitle_style))
    elements.append(Spacer(1, 0.5*cm))
    
    # Summary table
    elements.append(Paragraph("Genel Ozet", section_style))
    summary_data = [
        ['Toplam Siparis', str(len(orders))],
        ['Toplam Mesafe', f'{round(total_distance, 1)} km'],
        ['Toplam Gelir', f'{total_revenue} TL'],
    ]
    summary_table = Table(summary_data, colWidths=[8*cm, 6*cm])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#F3F4F6')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.HexColor('#18181B')),
        ('FONTSIZE', (0, 0), (-1, -1), 11),
        ('PADDING', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#E5E7EB')),
    ]))
    elements.append(summary_table)
    elements.append(Spacer(1, 0.5*cm))
    
    # Restaurant stats
    if restaurant_stats:
        elements.append(Paragraph("Restoran Bazinda", section_style))
        rest_data = [['Restoran', 'Siparis', 'Mesafe', 'Tutar']]
        for r in restaurant_stats.values():
            rest_data.append([r['name'], str(r['order_count']), f"{round(r['total_km'], 1)} km", f"{r['total_price']} TL"])
        rest_table = Table(rest_data, colWidths=[6*cm, 3*cm, 3*cm, 3*cm])
        rest_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#10B981')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
            ('PADDING', (0, 0), (-1, -1), 6),
            ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#E5E7EB')),
            ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
        ]))
        elements.append(rest_table)
        elements.append(Spacer(1, 0.5*cm))
    
    # Courier stats
    if courier_stats:
        elements.append(Paragraph("Kurye Bazinda", section_style))
        courier_data = [['Kurye', 'Teslimat', 'Toplam KM']]
        for c in courier_stats.values():
            courier_data.append([c['name'], str(c['order_count']), f"{round(c['total_km'], 1)} km"])
        courier_table = Table(courier_data, colWidths=[6*cm, 4*cm, 4*cm])
        courier_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#3B82F6')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
            ('PADDING', (0, 0), (-1, -1), 6),
            ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#E5E7EB')),
            ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
        ]))
        elements.append(courier_table)
    
    # Footer
    elements.append(Spacer(1, 1*cm))
    footer_style = ParagraphStyle('Footer', parent=styles['Normal'], fontSize=9, textColor=colors.grey, alignment=1)
    elements.append(Paragraph(f"Olusturulma: {now.strftime('%d.%m.%Y %H:%M')}", footer_style))
    
    doc.build(elements)
    buffer.seek(0)
    
    filename = f"hatkurye_rapor_{period}_{now.strftime('%Y%m%d')}.pdf"
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


# ========== DETAILED REPORT ENDPOINTS ==========

@router.get("/restaurant/{restaurant_id}")
async def get_restaurant_report(
    restaurant_id: str,
    period: str = "daily",
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Get detailed report for a specific restaurant"""
    
    now = datetime.now(timezone.utc)
    if period == "daily":
        start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif period == "weekly":
        start = now - timedelta(days=7)
    elif period == "monthly":
        start = now - timedelta(days=30)
    else:
        start = now - timedelta(days=7)
    
    # Get restaurant info
    restaurant = await db.restaurants.find_one({"id": restaurant_id}, {"_id": 0})
    if not restaurant:
        return {"error": "Restoran bulunamadı"}
    
    # Get delivered orders for this restaurant
    orders = await db.orders.find({
        "restaurant_id": restaurant_id,
        "status": "delivered",
        "delivered_at": {"$gte": start.isoformat(), "$lte": now.isoformat()}
    }, {"_id": 0}).to_list(10000)
    
    # Calculate stats by distance ranges
    distance_ranges = {
        "0-5km": {"count": 0, "price_per_order": 120, "total": 0},
        "5-8km": {"count": 0, "price_per_order": 150, "total": 0},
        "8-10km": {"count": 0, "price_per_order": 200, "total": 0},
        "10-15km": {"count": 0, "price_per_order": 300, "total": 0},
        "15-18km": {"count": 0, "price_per_order": 400, "total": 0},
        "18-20km": {"count": 0, "price_per_order": 500, "total": 0},
        "20+km": {"count": 0, "price_per_order": 600, "total": 0},
    }
    
    total_orders = 0
    total_distance = 0
    total_earnings = 0
    order_details = []
    
    for order in orders:
        km = order.get('distance_km') or 0
        price = calculate_price(km)
        
        # Categorize by distance
        if km < 5:
            distance_ranges["0-5km"]["count"] += 1
            distance_ranges["0-5km"]["total"] += price
        elif km < 8:
            distance_ranges["5-8km"]["count"] += 1
            distance_ranges["5-8km"]["total"] += price
        elif km < 10:
            distance_ranges["8-10km"]["count"] += 1
            distance_ranges["8-10km"]["total"] += price
        elif km < 15:
            distance_ranges["10-15km"]["count"] += 1
            distance_ranges["10-15km"]["total"] += price
        elif km < 18:
            distance_ranges["15-18km"]["count"] += 1
            distance_ranges["15-18km"]["total"] += price
        elif km < 20:
            distance_ranges["18-20km"]["count"] += 1
            distance_ranges["18-20km"]["total"] += price
        else:
            distance_ranges["20+km"]["count"] += 1
            distance_ranges["20+km"]["total"] += price
        
        total_orders += 1
        total_distance += km
        total_earnings += price
        
        order_details.append({
            "id": order.get("id"),
            "address": order.get("address", {}).get("mahalle", ""),
            "distance_km": round(km, 1),
            "price": price,
            "courier_name": order.get("courier_name", ""),
            "delivered_at": order.get("delivered_at", "")
        })
    
    return {
        "restaurant_id": restaurant_id,
        "restaurant_name": restaurant.get("name", ""),
        "period": period,
        "start_date": start.isoformat(),
        "end_date": now.isoformat(),
        "summary": {
            "total_orders": total_orders,
            "total_distance": round(total_distance, 1),
            "total_earnings": total_earnings
        },
        "distance_breakdown": distance_ranges,
        "orders": order_details
    }


@router.get("/courier/{courier_id}")
async def get_courier_report(
    courier_id: str,
    period: str = "daily",
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Get detailed report for a specific courier"""
    
    now = datetime.now(timezone.utc)
    if period == "daily":
        start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif period == "weekly":
        start = now - timedelta(days=7)
    elif period == "monthly":
        start = now - timedelta(days=30)
    else:
        start = now - timedelta(days=7)
    
    # Get courier info
    courier = await db.couriers.find_one({"id": courier_id}, {"_id": 0})
    if not courier:
        return {"error": "Kurye bulunamadı"}
    
    # Get delivered orders for this courier
    orders = await db.orders.find({
        "courier_id": courier_id,
        "status": "delivered",
        "delivered_at": {"$gte": start.isoformat(), "$lte": now.isoformat()}
    }, {"_id": 0}).to_list(10000)
    
    # Calculate stats by distance ranges
    distance_ranges = {
        "0-5km": {"count": 0, "total_km": 0},
        "5-8km": {"count": 0, "total_km": 0},
        "8-10km": {"count": 0, "total_km": 0},
        "10-15km": {"count": 0, "total_km": 0},
        "15-18km": {"count": 0, "total_km": 0},
        "18-20km": {"count": 0, "total_km": 0},
        "20+km": {"count": 0, "total_km": 0},
    }
    
    total_orders = 0
    total_distance = 0
    restaurant_stats = {}
    order_details = []
    
    for order in orders:
        km = order.get('distance_km') or 0
        
        # Categorize by distance
        if km < 5:
            distance_ranges["0-5km"]["count"] += 1
            distance_ranges["0-5km"]["total_km"] += km
        elif km < 8:
            distance_ranges["5-8km"]["count"] += 1
            distance_ranges["5-8km"]["total_km"] += km
        elif km < 10:
            distance_ranges["8-10km"]["count"] += 1
            distance_ranges["8-10km"]["total_km"] += km
        elif km < 15:
            distance_ranges["10-15km"]["count"] += 1
            distance_ranges["10-15km"]["total_km"] += km
        elif km < 18:
            distance_ranges["15-18km"]["count"] += 1
            distance_ranges["15-18km"]["total_km"] += km
        elif km < 20:
            distance_ranges["18-20km"]["count"] += 1
            distance_ranges["18-20km"]["total_km"] += km
        else:
            distance_ranges["20+km"]["count"] += 1
            distance_ranges["20+km"]["total_km"] += km
        
        total_orders += 1
        total_distance += km
        
        # Track by restaurant
        rest_id = order.get("restaurant_id", "unknown")
        rest_name = order.get("restaurant_name", "Bilinmeyen")
        if rest_id not in restaurant_stats:
            restaurant_stats[rest_id] = {"name": rest_name, "count": 0, "total_km": 0}
        restaurant_stats[rest_id]["count"] += 1
        restaurant_stats[rest_id]["total_km"] += km
        
        order_details.append({
            "id": order.get("id"),
            "restaurant_name": rest_name,
            "address": order.get("address", {}).get("mahalle", ""),
            "distance_km": round(km, 1),
            "delivered_at": order.get("delivered_at", "")
        })
    
    return {
        "courier_id": courier_id,
        "courier_name": courier.get("name", ""),
        "period": period,
        "start_date": start.isoformat(),
        "end_date": now.isoformat(),
        "summary": {
            "total_orders": total_orders,
            "total_distance": round(total_distance, 1),
            "avg_distance": round(total_distance / total_orders, 1) if total_orders > 0 else 0
        },
        "distance_breakdown": distance_ranges,
        "restaurant_breakdown": list(restaurant_stats.values()),
        "orders": order_details
    }


@router.get("/restaurants-list")
async def get_restaurants_for_report(
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Get list of restaurants for report filter dropdown"""
    restaurants = await db.restaurants.find({}, {"_id": 0, "id": 1, "name": 1}).to_list(1000)
    return restaurants


@router.get("/couriers-list")
async def get_couriers_for_report(
    db=Depends(get_database),
    current_user: dict = Depends(require_role(["admin"]))
):
    """Get list of couriers for report filter dropdown"""
    couriers = await db.couriers.find({}, {"_id": 0, "id": 1, "name": 1}).to_list(1000)
    return couriers
