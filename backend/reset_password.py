
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext

MONGODB_URI = "mongodb://localhost:27017"
DATABASE_NAME = "hatkurye"

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def reset_password():
    client = AsyncIOMotorClient(MONGODB_URI)
    db = client[DATABASE_NAME]
    
    email = "rifat@hatkurye.com"
    new_password = "rıfat123"
    
    print(f"Resetting password for {email} to '{new_password}'...")
    
    new_hash = pwd_context.hash(new_password)
    print(f"Generated hash: {new_hash}")
    
    result = await db.users.update_one(
        {"email": email},
        {"$set": {"password": new_hash}}
    )
    
    print(f"Modified count: {result.modified_count}")
    
    # Verify
    user = await db.users.find_one({"email": email})
    print(f"Verification: {pwd_context.verify(new_password, user['password'])}")

if __name__ == "__main__":
    loop = asyncio.new_event_loop()
    loop.run_until_complete(reset_password())
