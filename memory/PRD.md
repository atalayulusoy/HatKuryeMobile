# HAT KURYE - Mobile App PRD (Product Requirements Document)

## 🎯 Proje Özeti
Esenyurt bölgesine özel kurye çağırma ve sipariş yönetim sisteminin tamamen mobil uygulamaya dönüştürülmesi.

## 👥 Kullanıcı Rolleri
1. **Admin**: Sistem yönetimi, restoran/kurye/sipariş yönetimi
2. **Restaurant**: Sipariş oluşturma, geçmiş siparişler
3. **Courier**: Sipariş alma, GPS tracking, teslimat yapma

## ✨ Temel Özellikler

### 1. Authentication & Authorization
- JWT token-based authentication
- Role-based access control (Admin/Restaurant/Courier)
- Secure token storage (AsyncStorage)
- Auto-logout on token expiry

### 2. Admin Panel
**Dashboard:**
- Toplam sipariş sayısı
- Bekleyen siparişler
- Aktif teslimatlar
- Günlük teslim edilen siparişler
- Toplam restoran sayısı
- Aktif kurye sayısı

**Restoran Yönetimi:**
- Restoran listesi
- Yeni restoran ekleme (ad, kullanıcı adı, şifre, telefon, email, adres)
- Restoran düzenleme
- Restoran silme

**Kurye Yönetimi:**
- Kurye listesi
- Yeni kurye ekleme (ad, telefon, email, araç tipi)
- Kurye düzenleme (durum: müsait/meşgul/offline)
- Kurye silme
- **Kuryelerin GPS konumlarını haritada görme**
- Kuryelerin mesafe/durum bilgisi

**Sipariş Yönetimi:**
- Tüm siparişleri görme
- Siparişlere kurye atama (yakın kuryeleri öncelikli göster)
- Sipariş durumu güncelleme
- Ödeme durumu takibi
- Teslimat fotoğraflarını görme

### 3. Restaurant Panel
**Sipariş Oluşturma:**
- Mahalle seçimi (Esenyurt mahalleleri - 40+ mahalle)
- Detaylı adres girişi:
  - Sokak/Bulvar
  - Bina No
  - Daire No
  - Adres Tarifi
- Paket bilgisi
- Alıcı adı (opsiyonel)
- Alıcı telefon (opsiyonel)
- Notlar (opsiyonel)

**Geçmiş Siparişler:**
- Tüm sipariş geçmişi
- Sipariş detayları
- Durum takibi

**İstatistikler:**
- Toplam sipariş
- Bekleyen sipariş
- Teslim edilen sipariş

### 4. Courier Panel
**Aktif Sipariş:**
- Atanan sipariş detayları
- Müşteri adres bilgisi
- Paket bilgisi
- Restoran bilgisi
- Harita (müşteri konumu)
- Durum güncelleme butonları:
  - "Yola Çıktım"
  - "Teslim Edildi"
- Teslimat fotoğrafı çekme (opsiyonel)

**Geçmiş Teslimatlar:**
- Tamamlanan siparişler
- Teslimat fotoğrafları

**Profil:**
- Kurye bilgileri
- Durum değiştirme (Müsait/Meşgul/Offline)
- Toplam teslimat sayısı

**GPS Tracking:**
- Background location tracking (her 10 saniyede güncelleme)
- Otomatik konum paylaşımı
- Batarya optimizasyonu

### 5. Push Notifications
**Admin/Restaurant için:**
- Yeni sipariş bildirimi
- Sipariş durum değişikliği
- Kurye atandı bildirimi

**Courier için:**
- Yeni sipariş atandı
- Sipariş iptal edildi
- Acil sipariş bildirimi

### 6. Harita & GPS Özellikleri
- Google Maps entegrasyonu
- Kuryelerin gerçek zamanlı konumları
- Restoran - Kurye arası mesafe hesaplama
- Yakın kuryeleri otomatik önerme
- Müşteri konumunu haritada gösterme

## 🎨 Tasarım Sistemi
- **Tema**: Dark Mode (Zinc-950 background)
- **Accent Color**: Emerald Green (#10B981)
- **Typography**:
  - Headers: Barlow (600/700/800)
  - Body: Inter (400/500)
- **Touch Targets**: Minimum 44px (iOS) / 48px (Android)
- **Spacing**: 8pt grid system
- **Icons**: Expo Vector Icons (MaterialIcons, Ionicons)

## 🔧 Teknik Stack

### Backend
- FastAPI
- MongoDB (Motor - async driver)
- JWT authentication
- bcrypt password hashing

### Mobile Frontend
- Expo (SDK 54+)
- React Native 0.81+
- TypeScript
- expo-router (file-based routing)
- React Navigation (Tab + Stack navigation)

### Kütüphaneler
**Navigation:**
- @react-navigation/native
- @react-navigation/native-stack
- @react-navigation/bottom-tabs

**State Management:**
- React Context API
- AsyncStorage (token storage)

**Location & Maps:**
- expo-location (GPS tracking)
- react-native-maps (harita gösterimi)

**Notifications:**
- expo-notifications (push notifications)

**Media:**
- expo-image-picker (kamera)
- expo-image (optimize image loading)

**Networking:**
- axios (HTTP client)

**UI Components:**
- React Native base components
- Custom components

## 📱 Cihaz İzinleri (app.json)
**iOS (infoPlist):**
- NSLocationAlwaysAndWhenInUseUsageDescription: "Teslimat sırasında konumunuzu takip etmek için"
- NSLocationWhenInUseUsageDescription: "Yakın kuryeleri göstermek için"
- NSCameraUsageDescription: "Teslimat fotoğrafı çekmek için"
- NSPhotoLibraryUsageDescription: "Teslimat fotoğrafı seçmek için"

**Android (permissions):**
- ACCESS_FINE_LOCATION
- ACCESS_COARSE_LOCATION
- ACCESS_BACKGROUND_LOCATION
- CAMERA

## 🔐 Güvenlik
- JWT token with 24-hour expiry
- bcrypt password hashing
- Secure token storage
- Role-based API access control
- HTTPS only (production)

## 📊 API Endpoints

### Authentication
- POST /api/auth/login
- GET /api/auth/me

### Restaurants
- GET /api/restaurants
- POST /api/restaurants (Admin only)
- GET /api/restaurants/{id}
- PUT /api/restaurants/{id} (Admin only)
- DELETE /api/restaurants/{id} (Admin only)

### Couriers
- GET /api/couriers
- POST /api/couriers (Admin only)
- GET /api/couriers/{id}
- PUT /api/couriers/{id} (Admin only)
- DELETE /api/couriers/{id} (Admin only)
- **POST /api/couriers/location** (Courier - GPS güncelleme)
- **GET /api/couriers/locations** (Admin/Restaurant - tüm konum)
- **GET /api/couriers/nearby** (Admin/Restaurant - yakın kuryeler)

### Orders
- GET /api/orders (role-based filter)
- POST /api/orders (Restaurant)
- GET /api/orders/{id}
- PUT /api/orders/{id} (Admin/Courier)
- DELETE /api/orders/{id} (Admin only)
- **POST /api/orders/{id}/photo** (Courier - teslimat fotoğrafı)

### Notifications
- **POST /api/notifications/register-token** (Tüm roller)
- **POST /api/notifications/send** (Backend internal)

### Statistics
- GET /api/stats/dashboard (Admin)
- GET /api/stats/restaurant/{id} (Restaurant)

## 🚀 Deployment
- Backend: FastAPI (Docker container)
- Database: MongoDB
- Mobile: 
  - iOS: App Store
  - Android: Google Play Store

## 📈 Success Metrics
- Sipariş oluşturma süresi < 30 saniye
- GPS güncelleme süresi: 10 saniye
- Push notification delivery: < 2 saniye
- App crash rate: < 0.1%
- User rating: 4.5+ stars

## 🔄 Future Enhancements (V2)
- Multi-language support (EN/TR)
- In-app chat (Restaurant <-> Courier)
- Earnings tracking for couriers
- Route optimization
- Analytics dashboard
- Rating system (Restaurant rates Courier)
