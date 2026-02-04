"""
Google Maps Service for Hat Kurye
Handles distance calculation, geocoding, and location services
Supports multiple providers: OSRM (free), Google Maps (optional), Haversine (fallback)
"""

import googlemaps
import requests
import os
from typing import Dict, Tuple, Optional
from datetime import datetime
from math import radians, sin, cos, sqrt, atan2
import logging

logger = logging.getLogger(__name__)


class MapsService:
    """Maps API service with multiple providers for distance and location operations"""
    
    def __init__(self):
        """Initialize Google Maps client with API key from environment (optional)"""
        api_key = os.getenv('GOOGLE_MAPS_API_KEY')
        if api_key and api_key != 'your_google_maps_api_key_here':
            self.client = googlemaps.Client(key=api_key)
            self.google_maps_enabled = True
            logger.info("Google Maps API enabled")
        else:
            self.client = None
            self.google_maps_enabled = False
            logger.info("Google Maps API not configured, using free alternatives (OSRM)")
    
    def _haversine_distance(self, lat1: float, lng1: float, lat2: float, lng2: float) -> float:
        """
        Calculate straight-line distance between two points using Haversine formula
        
        Returns:
            Distance in kilometers (approximate)
        """
        R = 6371  # Earth radius in kilometers
        
        lat1, lng1, lat2, lng2 = map(radians, [lat1, lng1, lat2, lng2])
        dlat = lat2 - lat1
        dlng = lng2 - lng1
        
        a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlng/2)**2
        c = 2 * atan2(sqrt(a), sqrt(1-a))
        
        distance = R * c
        # Add 25% to approximate road distance from straight line
        return round(distance * 1.25, 2)
    
    def _calculate_distance_osrm(
        self, 
        origin_lat: float, 
        origin_lng: float, 
        dest_lat: float, 
        dest_lng: float
    ) -> Dict:
        """
        Calculate distance using OSRM (OpenStreetMap) - FREE
        
        Returns:
            Dict with distance_km, distance_text, duration_text, status
        """
        try:
            # OSRM public API endpoint
            url = f"http://router.project-osrm.org/route/v1/driving/{origin_lng},{origin_lat};{dest_lng},{dest_lat}"
            params = {
                "overview": "false",
                "geometries": "geojson"
            }
            
            response = requests.get(url, params=params, timeout=10)
            response.raise_for_status()
            data = response.json()
            
            if data.get('code') == 'Ok' and data.get('routes'):
                route = data['routes'][0]
                distance_meters = route['distance']
                duration_seconds = route['duration']
                distance_km = round(distance_meters / 1000, 2)
                
                # Format duration
                duration_mins = int(duration_seconds / 60)
                if duration_mins < 60:
                    duration_text = f"{duration_mins} mins"
                else:
                    hours = duration_mins // 60
                    mins = duration_mins % 60
                    duration_text = f"{hours}h {mins}m"
                
                return {
                    "distance_km": distance_km,
                    "distance_text": f"{distance_km} km",
                    "duration_text": duration_text,
                    "status": "OK",
                    "provider": "OSRM"
                }
            else:
                logger.warning(f"OSRM returned error: {data.get('code')}")
                return {
                    "distance_km": 0,
                    "distance_text": "N/A",
                    "duration_text": "N/A",
                    "status": "ERROR",
                    "error": data.get('code', 'Unknown error'),
                    "provider": "OSRM"
                }
                
        except Exception as e:
            logger.error(f"OSRM API exception: {str(e)}")
            return {
                "distance_km": 0,
                "distance_text": "N/A",
                "duration_text": "N/A",
                "status": "ERROR",
                "error": str(e),
                "provider": "OSRM"
            }
    
    def _calculate_distance_google(
        self, 
        origin_lat: float, 
        origin_lng: float, 
        dest_lat: float, 
        dest_lng: float,
        mode: str = "driving"
    ) -> Dict:
        """
        Calculate distance using Google Maps Distance Matrix API
        
        Args:
            origin_lat: Origin latitude
            origin_lng: Origin longitude
            dest_lat: Destination latitude
            dest_lng: Destination longitude
            mode: Travel mode (driving, walking, bicycling, transit)
        
        Returns:
            Dict with distance_km, distance_text, duration_text, status
        """
        if not self.client:
            return {
                "distance_km": 0,
                "distance_text": "N/A",
                "duration_text": "N/A",
                "status": "ERROR",
                "error": "Google Maps API not configured",
                "provider": "Google"
            }
        
        try:
            origin = f"{origin_lat},{origin_lng}"
            destination = f"{dest_lat},{dest_lng}"
            
            # Call Distance Matrix API
            result = self.client.distance_matrix(
                origins=[origin],
                destinations=[destination],
                mode=mode,
                departure_time=datetime.now()
            )
            
            # Extract results
            if result['status'] == 'OK':
                element = result['rows'][0]['elements'][0]
                
                if element['status'] == 'OK':
                    distance_meters = element['distance']['value']
                    distance_km = round(distance_meters / 1000, 2)
                    
                    return {
                        "distance_km": distance_km,
                        "distance_text": element['distance']['text'],
                        "duration_text": element['duration']['text'],
                        "status": "OK",
                        "provider": "Google"
                    }
                else:
                    logger.error(f"Google Maps element error: {element['status']}")
                    return {
                        "distance_km": 0,
                        "distance_text": "N/A",
                        "duration_text": "N/A",
                        "status": "ERROR",
                        "error": element['status'],
                        "provider": "Google"
                    }
            else:
                logger.error(f"Google Maps API error: {result['status']}")
                return {
                    "distance_km": 0,
                    "distance_text": "N/A",
                    "duration_text": "N/A",
                    "status": "ERROR",
                    "error": result['status'],
                    "provider": "Google"
                }
                
        except Exception as e:
            logger.error(f"Google Maps exception: {str(e)}")
            return {
                "distance_km": 0,
                "distance_text": "N/A",
                "duration_text": "N/A",
                "status": "ERROR",
                "error": str(e),
                "provider": "Google"
            }
    
    def calculate_distance(
        self, 
        origin_lat: float, 
        origin_lng: float, 
        dest_lat: float, 
        dest_lng: float,
        mode: str = "driving"
    ) -> Dict:
        """
        Calculate real route distance between two points
        Uses hybrid approach: OSRM (free) → Google Maps (if available) → Haversine (fallback)
        
        Args:
            origin_lat: Origin latitude
            origin_lng: Origin longitude
            dest_lat: Destination latitude
            dest_lng: Destination longitude
            mode: Travel mode (driving, walking, bicycling, transit)
        
        Returns:
            Dict with distance_km, distance_text, duration_text, status, provider
        """
        # 1. Try OSRM first (free, no API key needed)
        logger.info("Trying OSRM for distance calculation...")
        result = self._calculate_distance_osrm(origin_lat, origin_lng, dest_lat, dest_lng)
        if result['status'] == 'OK':
            logger.info(f"OSRM successful: {result['distance_km']} km")
            return result
        
        # 2. If OSRM fails and Google Maps is available, try it
        if self.google_maps_enabled:
            logger.info("OSRM failed, trying Google Maps...")
            result = self._calculate_distance_google(origin_lat, origin_lng, dest_lat, dest_lng, mode)
            if result['status'] == 'OK':
                logger.info(f"Google Maps successful: {result['distance_km']} km")
                return result
        
        # 3. Fallback to Haversine (approximate)
        logger.warning("All APIs failed, using Haversine approximation...")
        distance_km = self._haversine_distance(origin_lat, origin_lng, dest_lat, dest_lng)
        
        return {
            "distance_km": distance_km,
            "distance_text": f"~{distance_km} km",
            "duration_text": "N/A",
            "status": "OK",
            "provider": "Haversine (approximate)",
            "warning": "Using approximate calculation"
        }
    
    def geocode_address(self, address: str) -> Optional[Dict]:
        """
        Convert address to coordinates
        Uses Nominatim (OpenStreetMap) as free alternative if Google Maps not available
        
        Args:
            address: Address string
        
        Returns:
            Dict with lat, lng, formatted_address or None if failed
        """
        # Try Google Maps if available
        if self.client:
            try:
                result = self.client.geocode(address)
                
                if result:
                    location = result[0]['geometry']['location']
                    return {
                        "lat": location['lat'],
                        "lng": location['lng'],
                        "formatted_address": result[0]['formatted_address']
                    }
            except Exception as e:
                logger.error(f"Google geocoding exception: {str(e)}")
        
        # Fallback to Nominatim (free)
        try:
            url = "https://nominatim.openstreetmap.org/search"
            params = {
                "q": address,
                "format": "json",
                "limit": 1
            }
            headers = {
                "User-Agent": "HatKurye/1.0"
            }
            
            response = requests.get(url, params=params, headers=headers, timeout=10)
            response.raise_for_status()
            data = response.json()
            
            if data:
                return {
                    "lat": float(data[0]['lat']),
                    "lng": float(data[0]['lon']),
                    "formatted_address": data[0]['display_name']
                }
            else:
                logger.warning(f"No results found for address: {address}")
                return None
                
        except Exception as e:
            logger.error(f"Nominatim geocoding exception: {str(e)}")
            return None
    
    def reverse_geocode(self, lat: float, lng: float) -> Optional[str]:
        """
        Convert coordinates to address
        Uses Nominatim (OpenStreetMap) as free alternative if Google Maps not available
        
        Args:
            lat: Latitude
            lng: Longitude
        
        Returns:
            Formatted address string or None if failed
        """
        # Try Google Maps if available
        if self.client:
            try:
                result = self.client.reverse_geocode((lat, lng))
                
                if result:
                    return result[0]['formatted_address']
            except Exception as e:
                logger.error(f"Google reverse geocoding exception: {str(e)}")
        
        # Fallback to Nominatim (free)
        try:
            url = "https://nominatim.openstreetmap.org/reverse"
            params = {
                "lat": lat,
                "lon": lng,
                "format": "json"
            }
            headers = {
                "User-Agent": "HatKurye/1.0"
            }
            
            response = requests.get(url, params=params, headers=headers, timeout=10)
            response.raise_for_status()
            data = response.json()
            
            if 'display_name' in data:
                return data['display_name']
            else:
                logger.warning(f"No results found for coordinates: {lat}, {lng}")
                return None
                
        except Exception as e:
            logger.error(f"Nominatim reverse geocoding exception: {str(e)}")
            return None
    
    def validate_coordinates(self, lat: float, lng: float) -> bool:
        """
        Validate if coordinates are within valid ranges
        
        Args:
            lat: Latitude (-90 to 90)
            lng: Longitude (-180 to 180)
        
        Returns:
            True if valid, False otherwise
        """
        return -90 <= lat <= 90 and -180 <= lng <= 180


# Singleton instance
maps_service = MapsService()
