import os
import httpx
import logging

logger = logging.getLogger(__name__)

class TelegramService:
    def __init__(self):
        self.bot_token = os.getenv('TELEGRAM_BOT_TOKEN')
        self.group_chat_id = os.getenv('TELEGRAM_GROUP_CHAT_ID')
        self.base_url = f'https://api.telegram.org/bot{self.bot_token}' if self.bot_token else None

    async def send_message(self, chat_id: str, text: str) -> dict:
        if not self.base_url:
            return {'success': False, 'error': 'Bot token not configured'}
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f'{self.base_url}/sendMessage',
                    json={'chat_id': chat_id, 'text': text, 'parse_mode': 'HTML'},
                    timeout=10.0
                )
                return {'success': response.json().get('ok', False)}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    async def send_order_notification(self, order_data: dict) -> dict:
        if not self.group_chat_id:
            return {'success': False, 'error': 'Group chat ID not configured'}
        message = self._format_order_message(order_data)
        return await self.send_message(self.group_chat_id, message)

    def _format_order_message(self, order_data: dict) -> str:
        address = order_data.get('address', {})
        customer_location = order_data.get('customer_location')
        
        lines = ['<b>🚴 YENİ SİPARİŞ!</b>', '']
        lines.append('<b>📍 ADRES:</b>')
        lines.append(f"Mahalle: {address.get('mahalle', 'N/A')}")
        lines.append(f"Sokak: {address.get('sokak', 'N/A')}")
        lines.append(f"Bina No: {address.get('bina_no', 'N/A')}")
        lines.append(f"Daire No: {address.get('daire_no', 'N/A')}")
        lines.append('')
        lines.append(f"<b>📦 PAKET:</b> {order_data.get('package_description', 'N/A')}")
        lines.append(f"<b>🏪 RESTORAN:</b> {order_data.get('restaurant_name', 'N/A')}")
        lines.append('')
        lines.append(f"<b>📱 ALICI:</b> {order_data.get('recipient_name', 'N/A')}")
        lines.append(f"Telefon: {order_data.get('recipient_phone', 'N/A')}")
        lines.append('')
        # Sipariş NO kaldırıldı
        
        # Mesafe bilgisi
        distance_km = order_data.get('distance_km')
        if distance_km:
            lines.append(f"<b>📏 MESAFE:</b> {distance_km} km")
        
        if order_data.get('notes'):
            lines.append(f"📌 Not: {order_data['notes']}")
        if address.get('tarif'):
            lines.append(f"🗺️ Tarif: {address['tarif']}")
        
        if customer_location and customer_location.get('lat') and customer_location.get('lng'):
            lat = customer_location['lat']
            lng = customer_location['lng']
            lines.append('')
            lines.append(f'<a href="https://www.google.com/maps?q={lat},{lng}">📍 KONUMU GÖRÜNTÜLE</a>')
        
        return '\n'.join(lines)

telegram_service = TelegramService()
