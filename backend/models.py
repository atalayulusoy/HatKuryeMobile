from pydantic import BaseModel, Field, EmailStr, field_validator
from typing import Optional, List
from datetime import datetime, timezone
from enum import Enum

class UserRole(str, Enum):
    ADMIN = "admin"
    RESTAURANT = "restaurant"
    COURIER = "courier"

class OrderStatus(str, Enum):
    PENDING = "pending"
    ASSIGNED = "assigned"
    IN_TRANSIT = "in_transit"
    DELIVERED = "delivered"
    CANCELLED = "cancelled"

class PaymentStatus(str, Enum):
    UNPAID = "unpaid"
    PAID = "paid"

class CourierStatus(str, Enum):
    AVAILABLE = "available"
    BUSY = "busy"
    OFFLINE = "offline"

# Auth Models
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    role: UserRole
    restaurant_id: Optional[str] = None
    courier_id: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    email: str
    role: str
    restaurant_id: Optional[str] = None
    courier_id: Optional[str] = None

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# Restaurant Models
class RestaurantCreate(BaseModel):
    name: str
    username: str
    password: str
    contact_phone: str
    contact_email: EmailStr
    address: Optional[str] = None
    location: Optional[dict] = None  # {"lat": float, "lng": float}

class RestaurantUpdate(BaseModel):
    name: Optional[str] = None
    contact_phone: Optional[str] = None
    contact_email: Optional[EmailStr] = None
    address: Optional[str] = None
    location: Optional[dict] = None  # {"lat": float, "lng": float}

class RestaurantResponse(BaseModel):
    id: str
    name: str
    username: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    contact_phone: Optional[str] = None
    contact_email: Optional[str] = None
    address: Optional[str] = None
    location: Optional[dict] = None
    total_orders: int = 0
    created_at: str

# Courier Models
class CourierCreate(BaseModel):
    name: str
    phone: str
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    vehicle_type: str = "motorcycle"

class CourierUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    status: Optional[CourierStatus] = None
    vehicle_type: Optional[str] = None

class CourierResponse(BaseModel):
    id: str
    name: str
    phone: str
    email: Optional[str] = None
    status: str
    vehicle_type: str
    current_order_id: Optional[str] = None
    total_deliveries: int = 0
    created_at: str

# Address Model
class Address(BaseModel):
    mahalle: str
    sokak: str
    bina_no: str
    daire_no: str
    tarif: Optional[str] = None

# Order Models
class OrderCreate(BaseModel):
    address: Address
    package_description: str
    recipient_name: Optional[str] = None
    recipient_phone: Optional[str] = None
    notes: Optional[str] = None

class OrderUpdate(BaseModel):
    status: Optional[OrderStatus] = None
    courier_id: Optional[str] = None
    payment_status: Optional[PaymentStatus] = None
    delivery_notes: Optional[str] = None

class OrderResponse(BaseModel):
    id: str
    restaurant_id: str
    restaurant_name: str
    address: Address
    package_description: str
    recipient_name: Optional[str] = None
    recipient_phone: Optional[str] = None
    courier_id: Optional[str] = None
    courier_name: Optional[str] = None
    status: str
    payment_status: str
    notes: Optional[str] = None
    delivery_notes: Optional[str] = None
    created_at: str
    delivered_at: Optional[str] = None
    distance_km: Optional[float] = None
    customer_location: Optional[dict] = None

# Statistics Models
class DashboardStats(BaseModel):
    total_orders: int
    pending_orders: int
    active_orders: int
    delivered_today: int
    total_restaurants: int
    active_couriers: int
    revenue_today: float = 0.0

class RestaurantStats(BaseModel):
    total_orders: int
    pending_orders: int
    delivered_orders: int
    unpaid_amount: float = 0.0
    paid_amount: float = 0.0

# Location Model (harita için)
class Location(BaseModel):
    lat: float
    lng: float

# OrderCreate güncelleme - customer_location destekle
class OrderCreateWithLocation(OrderCreate):
    customer_location: Optional[dict] = None

# GPS Location Models
class CourierLocationUpdate(BaseModel):
    lat: float
    lng: float
    accuracy: Optional[float] = None
    timestamp: Optional[str] = None

class CourierLocationResponse(BaseModel):
    courier_id: str
    courier_name: str
    lat: float
    lng: float
    accuracy: Optional[float] = None
    status: str
    updated_at: str

# Notification Models
class NotificationTokenRegister(BaseModel):
    expo_push_token: str
    device_id: Optional[str] = None

class NotificationSend(BaseModel):
    user_id: str
    title: str
    body: str
    data: Optional[dict] = None

# Photo Upload Model
class DeliveryPhotoUpload(BaseModel):
    photo_base64: str
    notes: Optional[str] = None
