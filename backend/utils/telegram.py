import os
import requests

def _env(name: str, default: str = "") -> str:
    v = os.getenv(name, default)
    return v.strip() if isinstance(v, str) else default

def send_telegram(chat_id: str, text: str) -> None:
    token = _env("TG_BOT_TOKEN")
    if not token or not chat_id:
        return

    url = f"https://api.telegram.org/bot{token}/sendMessage"
    payload = {
        "chat_id": str(chat_id),
        "text": text,
        "disable_web_page_preview": True,
    }

    try:
        requests.post(url, json=payload, timeout=8)
    except Exception:
        # Bildirim fail olsa bile sipariş akışını bozmayalım
        pass

def send_group(text: str) -> None:
    group_id = _env("TG_GROUP_ID")
    if group_id:
        send_telegram(group_id, text)
