import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from auth import hash_password
import os
from dotenv import load_dotenv
import uuid

load_dotenv()

async def seed_database():
    MONGO_URL = os.getenv('MONGO_URL', 'mongodb://localhost:27017')
    client = AsyncIOMotorClient(MONGO_URL)
    db = client.hatkurye
    
    # Check if admin exists
    existing_admin = await db.users.find_one({"email": "admin@hatkurye.com"})
    if existing_admin:
        print("✅ Admin already exists")
    else:
        # Create admin user
        admin_user = {
            "email": "admin@hatkurye.com",
            "password": hash_password("admin123"),
            "role": "admin",
            "restaurant_id": None,
            "courier_id": None,
            "created_at": "2025-02-04T00:00:00Z"
        }
        await db.users.insert_one(admin_user)
        print("✅ Admin user created: admin@hatkurye.com / admin123")
    
    # Check if restaurant exists
    existing_restaurant_user = await db.users.find_one({"email": "belcika@hatkurye.com"})
    if existing_restaurant_user:
        print("✅ Restaurant user already exists")
    else:
        # Create restaurant
        restaurant_id = str(uuid.uuid4())
        restaurant = {
            "id": restaurant_id,
            "name": "Belcika Restaurant",
            "phone": "0212 555 1234",
            "email": "belcika@hatkurye.com",
            "address": "Esenyurt, İstanbul",
            "is_active": True,
            "created_at": "2025-02-04T00:00:00Z"
        }
        await db.restaurants.insert_one(restaurant)
        
        # Create restaurant user
        restaurant_user = {
            "email": "belcika@hatkurye.com",
            "password": hash_password("belcika123"),
            "role": "restaurant",
            "restaurant_id": restaurant_id,
            "courier_id": None,
            "created_at": "2025-02-04T00:00:00Z"
        }
        await db.users.insert_one(restaurant_user)
        print(f"✅ Restaurant created: {restaurant['name']}")
        print("✅ Restaurant user created: belcika@hatkurye.com / belcika123")
    
    # Check if courier exists
    existing_courier = await db.couriers.find_one({})
    if not existing_courier:
        # Create sample courier
        courier_id = str(uuid.uuid4())
        courier = {
            "id": courier_id,
            "name": "Ahmet Yılmaz",
            "phone": "0532 111 2233",
            "email": "ahmet@hatkurye.com",
            "vehicle_type": "motorcycle",
            "status": "available",
            "total_deliveries": 0,
            "current_order_id": None,
            "created_at": "2025-02-04T00:00:00Z"
        }
        await db.couriers.insert_one(courier)
        
        # Create courier user
        courier_user = {
            "email": "ahmet@hatkurye.com",
            "password": hash_password("ahmet123"),
            "role": "courier",
            "restaurant_id": None,
            "courier_id": courier_id,
            "created_at": "2025-02-04T00:00:00Z"
        }
        await db.users.insert_one(courier_user)
        print(f"✅ Courier created: {courier['name']}")
        print("✅ Courier user created: ahmet@hatkurye.com / ahmet123")
    else:
        print("✅ Courier already exists")
    
    client.close()
    print("\n🚀 Database seeding completed!")

if __name__ == "__main__":
    asyncio.run(seed_database())
