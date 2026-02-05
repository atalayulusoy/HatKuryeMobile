import React, { useEffect, useState, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, Image, Linking, Platform, AppState, Switch } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';

const LOCATION_TASK_NAME = 'background-location-task';

const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_BACKEND_URL + '/api' });
api.interceptors.request.use(async (config) => { const token = await AsyncStorage.getItem('token'); if (token) config.headers.Authorization = `Bearer ${token}`; return config; });

// Background location task
TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
  if (error) {
    console.log('Background location error:', error);
    return;
  }
  if (data) {
    const { locations } = data as { locations: Location.LocationObject[] };
    if (locations && locations.length > 0) {
      const loc = locations[0];
      try {
        const token = await AsyncStorage.getItem('token');
        if (token) {
          await axios.post(
            `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/couriers/location`,
            {
              lat: loc.coords.latitude,
              lng: loc.coords.longitude,
              accuracy: loc.coords.accuracy,
              timestamp: new Date().toISOString()
            },
            { headers: { Authorization: `Bearer ${token}` } }
          );
          console.log('Background location sent:', loc.coords.latitude, loc.coords.longitude);
        }
      } catch (e) {
        console.log('Failed to send background location:', e);
      }
    }
  }
});

export default function Courier() {
  const [order, setOrder] = useState(null);
  const [history, setHistory] = useState([]);
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('active');
  const [photo, setPhoto] = useState(null);
  const [gpsEnabled, setGpsEnabled] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const appState = useRef(AppState.currentState);
  const locationInterval = useRef(null);
  const router = useRouter();

  useEffect(() => { loadUser(); }, []);

  useEffect(() => {
    // Check if background location is running
    checkBackgroundLocation();
    
    // App state listener for GPS
    const subscription = AppState.addEventListener('change', nextAppState => {
      appState.current = nextAppState;
    });
    
    return () => {
      subscription?.remove();
      if (locationInterval.current) {
        clearInterval(locationInterval.current);
      }
    };
  }, []);

  const checkBackgroundLocation = async () => {
    if (Platform.OS === 'web') return;
    const isRunning = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME).catch(() => false);
    setGpsEnabled(isRunning);
  };

  const loadUser = async () => {
    const u = JSON.parse(await AsyncStorage.getItem('user'));
    setUser(u);
    load(u.courier_id);
  };

  const load = async (cid) => {
    try {
      const res = await api.get('/orders', { params: { courier_id: cid } });
      const active = res.data.find(o => o.status === 'assigned' || o.status === 'in_transit');
      setOrder(active || null);
      setHistory(res.data.filter(o => o.status === 'delivered'));
    } catch (e) { console.log(e); }
  };

  const toggleGPS = async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Uyarı', 'GPS takibi sadece mobil cihazda çalışır');
      return;
    }

    if (gpsEnabled) {
      // Stop GPS tracking
      try {
        await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
        setGpsEnabled(false);
        if (locationInterval.current) {
          clearInterval(locationInterval.current);
          locationInterval.current = null;
        }
        Alert.alert('GPS Kapatıldı', 'Konum takibi durduruldu');
      } catch (e) {
        console.log('Error stopping location:', e);
      }
    } else {
      // Start GPS tracking
      try {
        // Request permissions
        const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
        if (foregroundStatus !== 'granted') {
          Alert.alert('İzin Gerekli', 'Konum izni verilmedi');
          return;
        }

        const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
        if (backgroundStatus !== 'granted') {
          Alert.alert('Arka Plan İzni', 'Arka planda konum takibi için izin verilmedi. Uygulama ön plandayken takip yapılacak.');
        }

        // Start background location updates
        if (backgroundStatus === 'granted') {
          await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 1000, // 1 second - real-time updates
            distanceInterval: 1, // 1 meter
            foregroundService: {
              notificationTitle: 'Hat Kurye',
              notificationBody: 'Konum takibi aktif',
              notificationColor: '#10B981',
            },
            pausesUpdatesAutomatically: false,
            showsBackgroundLocationIndicator: true,
          });
        }

        // Also start foreground updates for immediate feedback
        locationInterval.current = setInterval(async () => {
          try {
            const loc = await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.BestForNavigation
            });
            setCurrentLocation({
              lat: loc.coords.latitude,
              lng: loc.coords.longitude
            });
            
            // Send to server
            await api.post('/couriers/location', {
              lat: loc.coords.latitude,
              lng: loc.coords.longitude,
              accuracy: loc.coords.accuracy,
              timestamp: new Date().toISOString()
            });
          } catch (e) {
            console.log('Foreground location error:', e);
          }
        }, 1000); // 1 second - real-time updates

        // Get initial location
        const loc = await Location.getCurrentPositionAsync({});
        setCurrentLocation({
          lat: loc.coords.latitude,
          lng: loc.coords.longitude
        });
        await api.post('/couriers/location', {
          lat: loc.coords.latitude,
          lng: loc.coords.longitude,
          accuracy: loc.coords.accuracy
        });

        setGpsEnabled(true);
        Alert.alert('GPS Açıldı', 'Konumunuz admin tarafından görülebilir');
      } catch (e) {
        console.log('Error starting location:', e);
        Alert.alert('Hata', 'GPS başlatılamadı');
      }
    }
  };

  const updateStatus = async (status) => {
    try {
      await api.put(`/orders/${order.id}/status?status=${status}`);
      Alert.alert('Başarılı', 'Durum güncellendi');
      if (user) load(user.courier_id);
    } catch (e) { Alert.alert('Hata', 'Güncellenemedi'); }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return Alert.alert('Hata', 'Kamera izni gerekli');
    const result = await ImagePicker.launchCameraAsync({ base64: true, quality: 0.5 });
    if (!result.canceled && result.assets[0].base64) {
      setPhoto(result.assets[0].uri);
      try {
        await api.post(`/orders/${order.id}/photo`, { photo: result.assets[0].base64 });
        Alert.alert('Başarılı', 'Fotoğraf yüklendi');
      } catch (e) { Alert.alert('Hata', 'Yüklenemedi'); }
    }
  };

  const openMaps = () => {
    if (!order?.customer_location) return Alert.alert('Hata', 'Konum bilgisi yok');
    const { lat, lng } = order.customer_location;
    const url = Platform.select({
      ios: `maps:0,0?q=${lat},${lng}`,
      android: `geo:0,0?q=${lat},${lng}`,
      default: `https://www.google.com/maps?q=${lat},${lng}`
    });
    Linking.openURL(url);
  };

  const logout = async () => { await AsyncStorage.clear(); router.replace('/'); };

  return (
    <View style={s.c}>
      <View style={s.h}>
        <Text style={s.title}>Kurye Panel</Text>
        <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
          <View style={{flexDirection:'row',alignItems:'center'}}>
            <Ionicons name="location" size={18} color={gpsEnabled ? '#10B981' : '#6B7280'} />
            <Switch
              value={gpsEnabled}
              onValueChange={toggleGPS}
              trackColor={{false: '#3F3F46', true: '#10B981'}}
              thumbColor={gpsEnabled ? '#FFF' : '#A1A1AA'}
              style={{marginLeft:4}}
            />
          </View>
          <TouchableOpacity onPress={logout}><Text style={{color:'#10B981'}}>Çıkış</Text></TouchableOpacity>
        </View>
      </View>

      {/* GPS Status Bar */}
      {gpsEnabled && currentLocation && (
        <View style={{backgroundColor:'#10B981',paddingVertical:6,paddingHorizontal:16,flexDirection:'row',alignItems:'center',justifyContent:'center'}}>
          <Ionicons name="radio-outline" size={14} color="#FFF" />
          <Text style={{color:'#FFF',fontSize:12,marginLeft:6}}>
            GPS Aktif • {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}
          </Text>
        </View>
      )}

      <View style={s.tabs}>
        <TouchableOpacity style={[s.tab, activeTab === 'active' && s.tabActive]} onPress={() => setActiveTab('active')}>
          <Text style={[s.tabText, activeTab === 'active' && s.tabTextActive]}>Aktif Sipariş</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.tab, activeTab === 'history' && s.tabActive]} onPress={() => setActiveTab('history')}>
          <Text style={[s.tabText, activeTab === 'history' && s.tabTextActive]}>Geçmiş ({history.length})</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{padding:16}}>
        {activeTab === 'active' && (
          order ? (
            <View style={s.card}>
              <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
                <Text style={s.cardTitle}>{order.restaurant_name}</Text>
                <View style={{backgroundColor:order.status==='in_transit'?'#8B5CF6':'#3B82F6',paddingHorizontal:10,paddingVertical:4,borderRadius:8}}>
                  <Text style={{color:'#FFF',fontSize:11,fontWeight:'600'}}>{order.status==='in_transit'?'YOLDA':'ATANDI'}</Text>
                </View>
              </View>
              <View style={{backgroundColor:'#18181B',borderRadius:8,padding:12,marginBottom:12}}>
                <Text style={{color:'#A1A1AA',fontSize:12}}>TESLİMAT ADRESİ</Text>
                <Text style={{color:'#FAFAFA',fontSize:15,marginTop:4}}>{order.address?.mahalle}</Text>
                {order.customer_name && <Text style={{color:'#A1A1AA',marginTop:4}}>Müşteri: {order.customer_name}</Text>}
              </View>
              <Text style={{color:'#A1A1AA',marginBottom:4}}>Paket: {order.package_description}</Text>
              {order.distance_km && <Text style={{color:'#10B981',fontSize:14,marginBottom:12}}>Mesafe: {order.distance_km.toFixed(1)} km</Text>}
              
              {/* Map Button */}
              <TouchableOpacity style={{backgroundColor:'#3B82F6',padding:14,borderRadius:8,marginBottom:8,flexDirection:'row',alignItems:'center',justifyContent:'center'}} onPress={openMaps}>
                <Ionicons name="navigate" size={18} color="#FFF" />
                <Text style={{color:'#FFF',fontWeight:'600',marginLeft:8}}>HARİTADA AÇ</Text>
              </TouchableOpacity>
              
              {order.status === 'assigned' && (
                <TouchableOpacity style={{backgroundColor:'#8B5CF6',padding:14,borderRadius:8,marginBottom:8}} onPress={() => updateStatus('in_transit')}>
                  <Text style={{color:'#FFF',fontWeight:'600',textAlign:'center'}}>YOLA ÇIKTIM</Text>
                </TouchableOpacity>
              )}
              {order.status === 'in_transit' && (
                <>
                  <TouchableOpacity style={{backgroundColor:'#F59E0B',padding:14,borderRadius:8,marginBottom:8,flexDirection:'row',alignItems:'center',justifyContent:'center'}} onPress={takePhoto}>
                    <Ionicons name="camera" size={18} color="#FFF" />
                    <Text style={{color:'#FFF',fontWeight:'600',marginLeft:8}}>TESLİMAT FOTOĞRAFI ÇEK</Text>
                  </TouchableOpacity>
                  {photo && <Image source={{uri:photo}} style={{width:'100%',height:150,borderRadius:8,marginBottom:8}} />}
                  <TouchableOpacity style={{backgroundColor:'#10B981',padding:14,borderRadius:8}} onPress={() => updateStatus('delivered')}>
                    <Text style={{color:'#FFF',fontWeight:'600',textAlign:'center'}}>TESLİM ETTİM</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          ) : (
            <View style={{alignItems:'center',paddingVertical:60}}>
              <Ionicons name="bicycle-outline" size={64} color="#6B7280" />
              <Text style={{color:'#A1A1AA',marginTop:16,fontSize:16}}>Aktif sipariş yok</Text>
              <Text style={{color:'#6B7280',marginTop:8,textAlign:'center'}}>Yeni sipariş atandığında bildirim alacaksınız</Text>
              {!gpsEnabled && (
                <TouchableOpacity 
                  style={{marginTop:24,backgroundColor:'#10B981',paddingHorizontal:24,paddingVertical:12,borderRadius:8,flexDirection:'row',alignItems:'center'}}
                  onPress={toggleGPS}
                >
                  <Ionicons name="location" size={18} color="#FFF" />
                  <Text style={{color:'#FFF',fontWeight:'600',marginLeft:8}}>GPS'i Aç</Text>
                </TouchableOpacity>
              )}
            </View>
          )
        )}

        {activeTab === 'history' && (
          history.length > 0 ? history.map(o => (
            <View key={o.id} style={s.card}>
              <View style={{flexDirection:'row',justifyContent:'space-between',marginBottom:8}}>
                <Text style={s.cardTitle}>{o.restaurant_name}</Text>
                <View style={{backgroundColor:'#10B981',paddingHorizontal:8,paddingVertical:4,borderRadius:8}}>
                  <Text style={{color:'#FFF',fontSize:10,fontWeight:'600'}}>Teslim</Text>
                </View>
              </View>
              <Text style={{color:'#A1A1AA'}}>{o.address?.mahalle}</Text>
              {o.distance_km && <Text style={{color:'#10B981',marginTop:4}}>{o.distance_km.toFixed(1)} km</Text>}
              {o.delivery_photo_url && <Image source={{uri:o.delivery_photo_url}} style={{width:'100%',height:100,borderRadius:8,marginTop:8}} />}
              <Text style={{color:'#6B7280',fontSize:11,marginTop:8}}>{new Date(o.delivered_at || o.created_at).toLocaleString('tr-TR')}</Text>
            </View>
          )) : (
            <View style={{alignItems:'center',paddingVertical:60}}>
              <Ionicons name="document-text-outline" size={64} color="#6B7280" />
              <Text style={{color:'#A1A1AA',marginTop:16}}>Henüz teslimat yok</Text>
            </View>
          )
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: '#18181B' },
  h: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#27272A', borderBottomWidth: 1, borderBottomColor: '#3F3F46' },
  title: { fontSize: 20, fontWeight: '700', color: '#FAFAFA' },
  tabs: { flexDirection: 'row', backgroundColor: '#27272A', borderBottomWidth: 1, borderBottomColor: '#3F3F46' },
  tab: { flex: 1, padding: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: '#10B981' },
  tabText: { fontSize: 14, color: '#A1A1AA' },
  tabTextActive: { color: '#10B981', fontWeight: '600' },
  card: { backgroundColor: '#27272A', borderRadius: 12, padding: 16, marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#FAFAFA' },
});
