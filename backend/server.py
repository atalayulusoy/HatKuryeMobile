from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from pathlib import Path
import os
import logging
from database import client

# Import routes
from routes import auth_routes, restaurant_routes, courier_routes, order_routes, stats_routes, notification_routes, report_routes

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Create FastAPI app
app = FastAPI(title="Hat Kurye API", version="2.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=False,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers with /api prefix
app.include_router(auth_routes.router, prefix="/api")
app.include_router(restaurant_routes.router, prefix="/api")
app.include_router(courier_routes.router, prefix="/api")
app.include_router(order_routes.router, prefix="/api")
app.include_router(stats_routes.router, prefix="/api")
app.include_router(notification_routes.router, prefix="/api")
app.include_router(report_routes.router, prefix="/api")

# Health check
@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "Hat Kurye Mobile API", "version": "2.0.0"}

# Root endpoint
@app.get("/api/")
async def root():
    return {"message": "Hat Kurye Mobile API - Kurye Çağırma Sistemi", "version": "2.0.0"}

# Shutdown event
@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)
