"""
Telegram Notification Service for Hat Kurye
Sends notifications to courier group and individual couriers
"""

import requests
import os
import logging
from typing import Optional, Dict
from datetime import datetime

logger = logging.getLogger(__name__)


class TelegramService:
    """Telegram Bot API service for sending notifications"""
    
    def __init__(self):
        """Initialize Telegram bot with token and group chat ID from environment"""
        self.bot_token = os.getenv('TELEGRAM_BOT_TOKEN')
        self.group_chat_id = os.getenv('TELEGRAM_GROUP_CHAT_ID')
        self.base_url = f"https://api.telegram.org/bot{self.bot_token}" if self.bot_token else None
        
        if not self.bot_token:
            logger.warning("TELEGRAM_BOT_TOKEN not found in environment variables")
        if not self.group_chat_id:
            logger.warning("TELEGRAM_GROUP_CHAT_ID not found in environment variables")
    
    def send_message(self, chat_id: str, text: str, parse_mode: str = "HTML") -> Dict:
        """
        Send a message to a Telegram chat
        
        Args:
            chat_id: Telegram chat ID or username
            text: Message text
            parse_mode: Message format (HTML, Markdown, or None)
        
        Returns:
            Dict with success status and response data
        """
        if not self.base_url:
            logger.error("Telegram bot token not configured")
            return {"success": False, "error": "Bot token not configured"}
        
        try:
            url = f"{self.base_url}/sendMessage"
            payload = {
                "chat_id": chat_id,
                "text": text,
                "parse_mode": parse_mode
            }
            
            response = requests.post(url, json=payload, timeout=10)
            response.raise_for_status()
            
            result = response.json()
            
            if result.get('ok'):
                logger.info(f"Message sent successfully to {chat_id}")
                return {"success": True, "data": result}
            else:
                logger.error(f"Failed to send message: {result}")
                return {"success": False, "error": result.get('description', 'Unknown error')}
                
        except requests.exceptions.RequestException as e:
            logger.error(f"Request exception in send_message: {str(e)}")
            return {"success": False, "error": str(e)}
        except Exception as e:
            logger.error(f"Exception in send_message: {str(e)}")
            return {"success": False, "error": str(e)}
    
    def notify_new_order(self, order_data: Dict) -> Dict:
        """
        Send new order notification to the courier group
        
        Args:
            order_data: Order information dict containing:
                - order_id: Order ID
                - restaurant_name: Restaurant name
                - restaurant_address: Restaurant address
                - delivery_address: Delivery address
                - delivery_lat: Delivery latitude
                - delivery_lng: Delivery longitude
                - distance_km: Distance in kilometers
                - total_amount: Total amount
                - package_content: Package description
                - customer_phone: Customer phone number
                - created_at: Order creation time
        
        Returns:
            Dict with success status
        """
        if not self.group_chat_id:
            logger.error("Group chat ID not configured")
            return {"success": False, "error": "Group chat ID not configured"}
        
        try:
            # Build Google Maps link for delivery location
            delivery_lat = order_data.get('delivery_lat')
            delivery_lng = order_data.get('delivery_lng')
            
            maps_link = ""
            if delivery_lat and delivery_lng:
                maps_link = f"\n🗺 <a href=\"https://www.google.com/maps?q={delivery_lat},{delivery_lng}\">Teslimat Konumunu Aç</a>"
            
            # Format distance
            distance_km = order_data.get('distance_km')
            distance_text = f"{distance_km} km" if distance_km else "Hesaplanamadı"
            
            # Format message with order details
            message = f"""
🆕 <b>YENİ SİPARİŞ</b>

🏪 <b>Restoran:</b> {order_data.get('restaurant_name', 'N/A')}
📍 {order_data.get('restaurant_address', '')}

📦 <b>Paket:</b> {order_data.get('package_content', 'N/A')}

🏠 <b>Teslimat Adresi:</b>
{order_data.get('delivery_address', 'N/A')}

📏 <b>Mesafe:</b> {distance_text}
📞 <b>Müşteri Tel:</b> {order_data.get('customer_phone', 'N/A')}
💰 <b>Tutar:</b> ₺{order_data.get('total_amount', 0):.2f}
{maps_link}

⏰ {order_data.get('created_at', datetime.now()).strftime('%d.%m.%Y %H:%M')}
🚴 Kurye atanması bekleniyor...
            """.strip()
            
            return self.send_message(self.group_chat_id, message)
            
        except Exception as e:
            logger.error(f"Exception in notify_new_order: {str(e)}")
            return {"success": False, "error": str(e)}
    
    def notify_courier_assignment(self, courier_telegram_id: str, order_data: Dict) -> Dict:
        """
        Send order assignment notification to individual courier
        
        Args:
            courier_telegram_id: Courier's Telegram ID
            order_data: Order information dict
        
        Returns:
            Dict with success status
        """
        if not courier_telegram_id:
            logger.error("Courier Telegram ID not provided")
            return {"success": False, "error": "Courier Telegram ID required"}
        
        try:
            message = f"""
✅ <b>Size Sipariş Atandı!</b>

📦 <b>Sipariş #</b>{order_data.get('order_id', 'N/A')}

📍 <b>Alış:</b> {order_data.get('restaurant_name', 'N/A')}
   {order_data.get('restaurant_address', '')}

📍 <b>Teslimat:</b> {order_data.get('delivery_address', 'N/A')}

📏 <b>Mesafe:</b> {order_data.get('distance_km', 0)} km
💰 <b>Tutar:</b> ₺{order_data.get('total_amount', 0):.2f}
📞 <b>Müşteri Tel:</b> {order_data.get('customer_phone', 'N/A')}

⏰ Lütfen siparişi en kısa sürede teslim alın!
            """.strip()
            
            return self.send_message(courier_telegram_id, message)
            
        except Exception as e:
            logger.error(f"Exception in notify_courier_assignment: {str(e)}")
            return {"success": False, "error": str(e)}
    
    def notify_status_update(self, chat_id: str, order_id: str, status: str, message_text: Optional[str] = None) -> Dict:
        """
        Send order status update notification
        
        Args:
            chat_id: Telegram chat ID
            order_id: Order ID
            status: New status
            message_text: Optional custom message
        
        Returns:
            Dict with success status
        """
        status_emojis = {
            "pending": "🕐",
            "accepted": "✅",
            "picked": "🚴",
            "delivered": "✅",
            "cancelled": "❌"
        }
        
        emoji = status_emojis.get(status, "ℹ️")
        
        if message_text:
            message = message_text
        else:
            message = f"{emoji} <b>Durum Güncellendi</b>\n\n📦 Sipariş #{order_id}\n📊 Yeni Durum: {status}"
        
        return self.send_message(chat_id, message)
    
    def test_connection(self) -> Dict:
        """
        Test the Telegram bot connection
        
        Returns:
            Dict with success status and bot info
        """
        if not self.base_url:
            return {"success": False, "error": "Bot token not configured"}
        
        try:
            url = f"{self.base_url}/getMe"
            response = requests.get(url, timeout=10)
            response.raise_for_status()
            
            result = response.json()
            
            if result.get('ok'):
                logger.info(f"Bot connected: {result.get('result', {}).get('username', 'Unknown')}")
                return {"success": True, "bot_info": result['result']}
            else:
                return {"success": False, "error": result.get('description', 'Unknown error')}
                
        except Exception as e:
            logger.error(f"Exception in test_connection: {str(e)}")
            return {"success": False, "error": str(e)}


# Singleton instance
telegram_service = TelegramService()
