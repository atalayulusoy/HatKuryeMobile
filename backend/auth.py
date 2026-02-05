from datetime import datetime, timedelta, timezone
from typing import Optional
import os

import jwt
from passlib.context import CryptContext
from fastapi import HTTPException, Security, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key-change-in-production-123456789")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer(auto_error=False)  # auto_error=False for query param token support

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)

    # PyJWT exp olarak datetime kabul eder
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def decode_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

def get_current_user(credentials: HTTPAuthorizationCredentials = Security(security)) -> dict:
    if credentials is None:
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = credentials.credentials
    return decode_token(token)

def require_role(allowed_roles: list):
    def role_checker(credentials: HTTPAuthorizationCredentials = Security(security)) -> dict:
        if credentials is None:
            raise HTTPException(status_code=401, detail="Not authenticated")
        user = get_current_user(credentials)
        if user.get("role") not in allowed_roles:
            raise HTTPException(status_code=403, detail="Not authorized")
        return user
    return role_checker

def require_role_with_query_token(allowed_roles: list):
    """Role checker that supports both header and query param token (for PDF download)"""
    def role_checker(
        credentials: HTTPAuthorizationCredentials = Security(security),
        token: Optional[str] = Query(None, description="Auth token (for direct downloads)")
    ) -> dict:
        # Try bearer token first
        if credentials and credentials.credentials:
            user = decode_token(credentials.credentials)
        elif token:
            # Fallback to query param token
            user = decode_token(token)
        else:
            raise HTTPException(status_code=401, detail="Not authenticated")
        
        if user.get("role") not in allowed_roles:
            raise HTTPException(status_code=403, detail="Not authorized")
        return user
    return role_checker
