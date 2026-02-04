"""
Database connection for Hat Kurye
"""

from motor.motor_asyncio import AsyncIOMotorClient
import os

# MongoDB connection
MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
DATABASE_NAME = os.getenv("DATABASE_NAME", "hatkurye")

# Create client
client = AsyncIOMotorClient(MONGODB_URI)
db = client[DATABASE_NAME]

# Collections
restaurants = db.restaurants
couriers = db.couriers
orders = db.orders
users = db.users

# Dependency for FastAPI routes
async def get_database():
    return db
