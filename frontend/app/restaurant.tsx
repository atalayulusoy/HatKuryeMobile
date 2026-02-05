import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, ActivityIndicator, Platform, Modal, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';

const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_BACKEND_URL + '/api' });
api.interceptors.request.use(async (config) => { const token = await AsyncStorage.getItem('token'); if (token) config.headers.Authorization = `Bearer ${token}`; return config; });

// Dynamic import for MapView (only on mobile)
let MapView: any = null;
let Marker: any = null;
if (Platform.OS !== 'web') {
  try {
    const Maps = require('react-native-maps');
    MapView = Maps.default;
    Marker = Maps.Marker;
  } catch (e) {
    console.log('Maps not available');
  }
}

export default function Restaurant() {
  const [activeTab, setActiveTab] = useState('create');
  const [addr, setAddr] = useState('');
  const [pkg, setPkg] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [user, setUser] = useState(null);
  const [location, setLocation] = useState({ lat: 41.0256, lng: 28.6856 });
  const [showMapModal, setShowMapModal] = useState(false);
  const [tempLocation, setTempLocation] = useState({ lat: 41.0256, lng: 28.6856 });
  const router = useRouter();

  useEffect(() => { loadUser(); getCurrentLocation(); }, []);

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        setLocation({ lat: loc.coords.latitude, lng: loc.coords.longitude });
        setTempLocation({ lat: loc.coords.latitude, lng: loc.coords.longitude });
      }
    } catch (e) {
      console.log('Location error:', e);
    }
  };

  const loadUser = async () => {
    const u = JSON.parse(await AsyncStorage.getItem('user'));
    setUser(u);
    loadOrders(u.restaurant_id);
  };

  const loadOrders = async (rid) => {
    try {
      const res = await api.get('/orders', { params: { restaurant_id: rid } });
      setOrders(res.data);
    } catch (e) { console.log(e); }
  };

  const calculateDistance = (lat1, lng1, lat2, lng2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const create = async () => {
    if (!addr || !pkg) return Alert.alert('Hata', 'Adres ve paket bilgisi gerekli');
    setLoading(true);
    try {
      const restaurantLoc = { lat: 41.0256, lng: 28.6856 };
      const distance = calculateDistance(restaurantLoc.lat, restaurantLoc.lng, location.lat, location.lng);
      await api.post('/orders', {
        address: { mahalle: addr, sokak: '', bina_no: '', daire_no: '' },
        package_description: pkg,
        customer_name: customerName || null,
        customer_phone: customerPhone || null,
        customer_location: location,
        distance_km: distance,
      });
      Alert.alert('Başarılı', 'Kurye çağrıldı!');
      setAddr(''); setPkg(''); setCustomerName(''); setCustomerPhone('');
      if (user) loadOrders(user.restaurant_id);
      setActiveTab('history');
    } catch (e) { Alert.alert('Hata', 'Oluşturulamadı'); } finally { setLoading(false); }
  };

  const openMapModal = () => {
    setTempLocation(location);
    setShowMapModal(true);
  };

  const confirmLocation = () => {
    setLocation(tempLocation);
    setShowMapModal(false);
  };

  const logout = async () => { await AsyncStorage.clear(); router.replace('/'); };

  const screenWidth = Dimensions.get('window').width;

  return (
    <View style={s.c}>
      <View style={s.h}>
        <Text style={s.title}>Restoran Panel</Text>
        <TouchableOpacity onPress={logout}><Text style={{color:'#10B981'}}>Çıkış</Text></TouchableOpacity>
      </View>

      <View style={s.tabs}>
        <TouchableOpacity style={[s.tab, activeTab === 'create' && s.tabActive]} onPress={() => setActiveTab('create')}>
          <Text style={[s.tabText, activeTab === 'create' && s.tabTextActive]}>Kurye Çağır</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.tab, activeTab === 'history' && s.tabActive]} onPress={() => setActiveTab('history')}>
          <Text style={[s.tabText, activeTab === 'history' && s.tabTextActive]}>Geçmiş ({orders.length})</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{padding:16}}>
        {activeTab === 'create' && (
          <>
            <Text style={s.label}>Müşteri Adresi</Text>
            <TextInput style={s.input} placeholder="Mahalle, Sokak" placeholderTextColor="#6B7280" value={addr} onChangeText={setAddr} />
            
            <Text style={s.label}>Müşteri Konumu</Text>
            <TouchableOpacity 
              style={{backgroundColor:'#27272A',padding:14,borderRadius:8,marginBottom:12,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}
              onPress={Platform.OS !== 'web' ? openMapModal : undefined}
            >
              <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
                <Ionicons name="location" size={20} color="#10B981" />
                <Text style={{color:'#10B981',fontSize:14}}>
                  {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                </Text>
              </View>
              {Platform.OS !== 'web' ? (
                <Ionicons name="map-outline" size={20} color="#A1A1AA" />
              ) : (
                <Text style={{color:'#6B7280',fontSize:12}}>Harita mobilde</Text>
              )}
            </TouchableOpacity>
            
            <Text style={s.label}>Paket Bilgisi</Text>
            <TextInput style={s.input} placeholder="2 Pizza, 1 Kola" placeholderTextColor="#6B7280" value={pkg} onChangeText={setPkg} />
            <Text style={s.label}>Müşteri Adı</Text>
            <TextInput style={s.input} placeholder="Opsiyonel" placeholderTextColor="#6B7280" value={customerName} onChangeText={setCustomerName} />
            <Text style={s.label}>Müşteri Telefon</Text>
            <TextInput style={s.input} placeholder="Opsiyonel" placeholderTextColor="#6B7280" value={customerPhone} onChangeText={setCustomerPhone} keyboardType="phone-pad" />
            <TouchableOpacity style={[s.btn,loading&&{opacity:0.6}]} onPress={create} disabled={loading}>
              {loading ? <ActivityIndicator color="#FFF" /> : <Text style={s.btnText}>KURYE ÇAĞIR</Text>}
            </TouchableOpacity>
          </>
        )}

        {activeTab === 'history' && (
          orders.map(o => (
            <View key={o.id} style={s.card}>
              <View style={{flexDirection:'row',justifyContent:'space-between',marginBottom:8}}>
                <Text style={s.cardTitle}>{o.address?.mahalle}</Text>
                <View style={{backgroundColor:o.status==='delivered'?'#10B981':o.status==='in_transit'?'#8B5CF6':o.status==='assigned'?'#3B82F6':'#F59E0B',paddingHorizontal:8,paddingVertical:4,borderRadius:8}}>
                  <Text style={{color:'#FFF',fontSize:10,fontWeight:'600'}}>{o.status==='delivered'?'Teslim':o.status==='in_transit'?'Yolda':o.status==='assigned'?'Atandı':'Bekliyor'}</Text>
                </View>
              </View>
              <Text style={s.cardText}>{o.package_description}</Text>
              {o.courier_name && <Text style={{color:'#10B981',fontSize:12,marginTop:4}}>Kurye: {o.courier_name}</Text>}
              <Text style={{color:'#6B7280',fontSize:11,marginTop:8}}>{new Date(o.created_at).toLocaleString('tr-TR')}</Text>
            </View>
          ))
        )}
      </ScrollView>

      {/* Map Modal for Mobile */}
      <Modal visible={showMapModal} animationType="slide">
        <View style={{flex:1,backgroundColor:'#18181B'}}>
          <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:16,backgroundColor:'#27272A'}}>
            <TouchableOpacity onPress={() => setShowMapModal(false)}>
              <Text style={{color:'#EF4444',fontSize:16}}>İptal</Text>
            </TouchableOpacity>
            <Text style={{color:'#FAFAFA',fontSize:18,fontWeight:'600'}}>Konum Seç</Text>
            <TouchableOpacity onPress={confirmLocation}>
              <Text style={{color:'#10B981',fontSize:16,fontWeight:'600'}}>Tamam</Text>
            </TouchableOpacity>
          </View>
          
          {Platform.OS !== 'web' && MapView ? (
            <MapView
              style={{flex:1}}
              initialRegion={{
                latitude: tempLocation.lat,
                longitude: tempLocation.lng,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
              onPress={(e: any) => {
                const { latitude, longitude } = e.nativeEvent.coordinate;
                setTempLocation({ lat: latitude, lng: longitude });
              }}
            >
              {Marker && (
                <Marker
                  coordinate={{ latitude: tempLocation.lat, longitude: tempLocation.lng }}
                  draggable
                  onDragEnd={(e: any) => {
                    const { latitude, longitude } = e.nativeEvent.coordinate;
                    setTempLocation({ lat: latitude, lng: longitude });
                  }}
                />
              )}
            </MapView>
          ) : (
            <View style={{flex:1,justifyContent:'center',alignItems:'center'}}>
              <Ionicons name="map-outline" size={64} color="#6B7280" />
              <Text style={{color:'#A1A1AA',marginTop:16}}>Harita yalnızca mobil cihazda çalışır</Text>
            </View>
          )}
          
          <View style={{padding:16,backgroundColor:'#27272A'}}>
            <Text style={{color:'#A1A1AA',textAlign:'center'}}>
              Haritaya dokunarak veya işaretçiyi sürükleyerek konum seçin
            </Text>
            <Text style={{color:'#10B981',textAlign:'center',marginTop:8,fontSize:16,fontWeight:'600'}}>
              📍 {tempLocation.lat.toFixed(6)}, {tempLocation.lng.toFixed(6)}
            </Text>
          </View>
        </View>
      </Modal>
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
  label: { fontSize: 14, color: '#A1A1AA', marginBottom: 8, marginTop: 12 },
  input: { backgroundColor: '#27272A', borderRadius: 8, padding: 14, color: '#FAFAFA', borderWidth: 1, borderColor: '#3F3F46' },
  btn: { backgroundColor: '#10B981', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 20 },
  btnText: { color: '#FFF', fontWeight: '600', fontSize: 16 },
  card: { backgroundColor: '#27272A', borderRadius: 12, padding: 16, marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#FAFAFA' },
  cardText: { fontSize: 14, color: '#A1A1AA', marginTop: 4 },
});
