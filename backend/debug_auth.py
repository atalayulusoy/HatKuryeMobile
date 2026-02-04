
import asyncio
import os
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext

# Configuration
MONGODB_URI = "mongodb://localhost:27017"
DATABASE_NAME = "hatkurye"

# Setup Auth
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def test_auth():
    print("--- AUTH DEBUG START ---")
    
    # Connect
    print(f"Connecting to {MONGODB_URI}...")
    client = AsyncIOMotorClient(MONGODB_URI)
    db = client[DATABASE_NAME]
    
    email = "rifat@hatkurye.com"
    password_input = "rıfat123"
    
    print(f"Searching for user: {email}")
    user = await db.users.find_one({"email": email})
    
    if not user:
        print("❌ User NOT FOUND in database!")
        return
        
    print(f"✅ User found: {user['email']}")
    stored_hash = user.get('password')
    print(f"Stored Hash: {stored_hash}")
    
    if not stored_hash:
        print("❌ No password hash found for user!")
        return

    # Test 1: Exact input
    print(f"\nTesting password: '{password_input}'")
    try:
        is_valid = pwd_context.verify(password_input, stored_hash)
        print(f"Result: {'✅ VALID' if is_valid else '❌ INVALID'}")
    except Exception as e:
        print(f"Error during verification: {e}")

    # Test 2: ASCII version (rifat123)
    print(f"\nTesting password (ascii): 'rifat123'")
    try:
        is_valid_ascii = pwd_context.verify("rifat123", stored_hash)
        print(f"Result: {'✅ VALID' if is_valid_ascii else '❌ INVALID'}")
    except Exception as e:
        print(f"Error during verification: {e}")
        
    # Generate new hash for reference
    print("\n--- REFERENCE GENERATION ---")
    new_hash = pwd_context.hash(password_input)
    print(f"New Hash for '{password_input}': {new_hash}")
    print(f"Verify New Hash: {pwd_context.verify(password_input, new_hash)}")
    
    print("--- AUTH DEBUG END ---")

if __name__ == "__main__":
    loop = asyncio.new_event_loop()
    loop.run_until_complete(test_auth())
