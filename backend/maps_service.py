"""OSRM Maps Service - Ücretsiz mesafe hesaplama"""
import httpx
import math

def calculate_distance(lat1, lng1, lat2, lng2):
    """OSRM ile mesafe hesapla, başarısız olursa Haversine kullan"""
    try:
        url = f"http://router.project-osrm.org/route/v1/driving/{lng1},{lat1};{lng2},{lat2}?overview=false"
        response = httpx.get(url, timeout=5)
        if response.status_code == 200:
            data = response.json()
            if data.get("routes"):
                meters = data["routes"][0]["distance"]
                return round(meters / 1000, 2)
    except:
        pass
    
    # Haversine fallback
    R = 6371
    lat1_r, lat2_r = math.radians(lat1), math.radians(lat2)
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = math.sin(dlat/2)**2 + math.cos(lat1_r) * math.cos(lat2_r) * math.sin(dlng/2)**2
    return round(R * 2 * math.asin(math.sqrt(a)), 2)
