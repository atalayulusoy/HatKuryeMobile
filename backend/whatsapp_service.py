import os
import httpx
from typing import Optional
import logging

logger = logging.getLogger(__name__)

class WhatsAppService:
    def __init__(self):
        self.api_key = os.getenv("WHATSAPP_API_KEY")
        self.group_id = os.getenv("WHATSAPP_GROUP_ID", "DEFAULT_GROUP")
        self.mock_mode = not self.api_key

    async def send_order_notification(self, order_data: dict) -> dict:
        """Send order notification to WhatsApp group"""
        message = self._format_order_message(order_data)

        if self.mock_mode:
            logger.info(f"[MOCK] WhatsApp mesaji gonderildi:\n{message}")
            return {"success": True, "message_id": "mock_123456", "status": "sent", "mock": True}

        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    "https://graph.facebook.com/v18.0/YOUR_PHONE_ID/messages",
                    headers={"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"},
                    json={"messaging_product": "whatsapp", "to": self.group_id, "type": "text", "text": {"body": message}},
                    timeout=10.0
                )
                response.raise_for_status()
                return {"success": True, "message_id": response.json().get("messages", [{}])[0].get("id"), "status": "sent"}
        except Exception as e:
            logger.error(f"WhatsApp mesaji gonderilemedi: {str(e)}")
            return {"success": False, "error": str(e)}

    def _format_order_message(self, order_data: dict) -> str:
        """Format order data for WhatsApp message"""
        address = order_data.get("address", {})
        customer_location = order_data.get("customer_location")

        lines = []
        lines.append("🚴 YENİ SİPARİŞ!")
        lines.append("")
        lines.append("📍 ADRES:")
        lines.append(f"Mahalle: {address.get('mahalle', 'N/A')}")
        lines.append(f"Sokak: {address.get('sokak', 'N/A')}")
        lines.append(f"Bina No: {address.get('bina_no', 'N/A')}")
        lines.append(f"Daire No: {address.get('daire_no', 'N/A')}")
        lines.append("")
        lines.append(f"📦 PAKET: {order_data.get('package_description', 'N/A')}")
        lines.append("")
        lines.append(f"🏪 RESTORAN: {order_data.get('restaurant_name', 'N/A')}")
        lines.append("")
        lines.append(f"📱 ALICI: {order_data.get('recipient_name', 'N/A')}")
        lines.append(f"Telefon: {order_data.get('recipient_phone', 'N/A')}")
        lines.append("")
        lines.append(f"📝 SİPARİŞ NO: {order_data.get('id', 'N/A')}")
        lines.append(f"⏰ Zaman: {order_data.get('created_at', 'N/A')}")

        if order_data.get('notes'):
            lines.append(f"📌 Not: {order_data['notes']}")

        if address.get('tarif'):
            lines.append(f"🗺️ Tarif: {address['tarif']}")

        if customer_location and customer_location.get('lat') and customer_location.get('lng'):
            lat = customer_location['lat']
            lng = customer_location['lng']
            lines.append("")
            lines.append(f"📍 KONUM: https://www.google.com/maps?q={lat},{lng}")

        return "\n".join(lines)

whatsapp_service = WhatsAppService()
