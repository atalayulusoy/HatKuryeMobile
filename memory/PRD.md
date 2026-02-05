# HAT KURYE - YENİ SİSTEM PRD

## Sistem Özeti
Restoran - Admin - Kurye üçlüsünde çalışan GPS tabanlı kurye çağırma ve fiyatlandırma sistemi.

## 1. ADMIN PANELİ

### Restoran Yönetimi:
- Restoran ekle (ad, telefon, email, şifre)
- **Restoran konumunu haritadan işaretle** (lat/lng kaydet)
- Restoran listesi
- Restoran sil/düzenle

### Sipariş Yönetimi:
- Gelen sipariş bildirimi (push notification)
- Siparişi görüntüle:
  - Restoran adı
  - Müşteri adresi (haritada işaretli)
  - Mesafe (km)
  - **Otomatik hesaplanan fiyat** (mesafeye göre)
- GPS'ten müsait kuryeleri gör (haritada konumları)
- Yakın kuryeyi seç
- Kuryeye sipariş ata
- Sipariş durumu takip

### Fiyatlandırma (Admin Görür, Kurye Göremez):
```
< 5 km   → 120 TL
5-8 km   → 150 TL
8-10 km  → 200 TL
10-15 km → 300 TL
15-18 km → 400 TL
18-20 km → 500 TL
> 20 km  → 600 TL
```

### Raporlama:
- Restoran bazlı rapor:
  - Günlük/Haftalık/Aylık
  - Sipariş sayısı
  - Toplam km
  - Toplam ödeme
- **PDF olarak indir**

## 2. RESTORAN PANELİ

### Kurye Çağırma:
- Müşteri adresi text input
- **Haritadan müşteri konumunu işaretle** (lat/lng)
- Paket açıklaması
- Müşteri adı (opsiyonel)
- Müşteri telefon (opsiyonel)
- **"KURYE ÇAĞIR"** butonu
- Admin'e bildirim gönder

### Geçmiş Siparişler:
- Tüm sipariş geçmişi
- Durum takibi

## 3. KURYE PANELİ

### Aktif Sipariş:
- Push notification (yeni sipariş atandı)
- Sipariş detayları:
  - Restoran adı
  - Müşteri adresi
  - **Haritada müşteri konumu** (marker)
  - Paket bilgisi
  - **FİYAT GÖSTERİLMEZ**
- Durum güncelleme:
  - "Yola Çıktım"
  - "Teslim Edildi"

### GPS Tracking:
- Arka planda sürekli konum paylaşımı (her 10 saniye)
- Admin haritada kuryenin konumunu görür

### Geçmiş Teslimatlar:
- Tamamlanan siparişler
- Teslimat tarihleri

## 4. TEKNİK GEREKSİNİMLER

### Harita:
- react-native-maps (Google Maps)
- Restoran eklerken: Haritadan konum seç
- Sipariş oluştururken: Müşteri konumunu işaretle
- Admin: Tüm kuryeleri haritada gör
- Kurye: Müşteri konumunu haritada gör

### GPS & Mesafe:
- expo-location (background tracking)
- Haversine formula (mesafe hesaplama)
- Otomatik fiyat hesaplama

### Notifications:
- expo-notifications
- Admin: Yeni sipariş bildirimi
- Kurye: Sipariş atandı bildirimi

### PDF Raporlama:
- react-native-html-to-pdf veya expo-print
- Günlük/Haftalık/Aylık filtreler
- Restoran bazlı detay rapor

## 5. VERİTABANI ŞEMASI

### Restaurants:
```
{
  id, name, phone, email, 
  location: { lat, lng },
  created_at
}
```

### Orders:
```
{
  id, restaurant_id, restaurant_name,
  customer_address: "text",
  customer_location: { lat, lng },
  package_description,
  customer_name, customer_phone,
  distance_km,
  price,  // Admin görür, kurye göremez
  courier_id, courier_name,
  status: "pending" | "assigned" | "in_transit" | "delivered",
  created_at, assigned_at, delivered_at
}
```

### Couriers:
```
{
  id, name, phone, email,
  status: "available" | "busy" | "offline",
  current_location: { lat, lng, updated_at }
}
```

## 6. AKIŞ

1. **Restoran** → Müşteri adresini girer + haritada işaretler → "Kurye Çağır"
2. **Admin** → Bildirim alır → Siparişi görür (haritada kuryeleri de görür) → Yakın kuryeyi seçer → Ata
3. **Kurye** → Bildirim alır → Sipariş detaylarını görür → "Yola Çıktım" → "Teslim Edildi"
4. **Admin** → Raporları görüntüler → PDF indirir

## 7. FİYAT HESAPLAMA

```javascript
function calculatePrice(distance_km) {
  if (distance_km < 5) return 120;
  if (distance_km < 8) return 150;
  if (distance_km < 10) return 200;
  if (distance_km < 15) return 300;
  if (distance_km < 18) return 400;
  if (distance_km < 20) return 500;
  return 600;
}
```

## 8. RAPORLAMA

Admin → "Raporlar" tab → Filtreler (Günlük/Haftalık/Aylık, Başlangıç/Bitiş tarihi) → Restoran seç → Göster:

```
RESTORAN ADI: Belçika Restaurant
DÖNEM: 01.02.2025 - 07.02.2025

Sipariş Sayısı: 45
Toplam KM: 287.5 km
Toplam Ödeme: 8,450 TL

DETAY:
- 02.02.2025 → 7 sipariş, 48.2 km, 1,200 TL
- 03.02.2025 → 9 sipariş, 62.1 km, 1,800 TL
...
```

**PDF İndir** butonu

---

ÖNEMLİ: Kurye FİYAT GÖREMEZ. Sadece Admin görür.
