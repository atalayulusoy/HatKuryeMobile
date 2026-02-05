import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv

load_dotenv()

async def fix():
    client = AsyncIOMotorClient(os.getenv('MONGO_URL'))
    db = client.hatkurye
    
    # Update all restaurants to have username field
    result = await db.restaurants.update_many(
        {"username": {"$exists": False}},
        {"$set": {"username": "belcika"}}
    )
    print(f"Updated {result.modified_count} restaurants")
    
    # Check
    rest = await db.restaurants.find_one()
    print("Sample restaurant:", rest)
    client.close()

asyncio.run(fix())
