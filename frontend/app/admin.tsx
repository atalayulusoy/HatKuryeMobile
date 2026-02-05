import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, TextInput, Modal, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';

const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_BACKEND_URL + '/api' });
api.interceptors.request.use(async (config) => { const token = await AsyncStorage.getItem('token'); if (token) config.headers.Authorization = `Bearer ${token}`; return config; });

export default function Admin() {
  const [orders, setOrders] = useState([]);
  const [couriers, setCouriers] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [showAddRestaurant, setShowAddRestaurant] = useState(false);
  const [newRestaurant, setNewRestaurant] = useState({ name: '', username: '', password: '', phone: '', email: '', address: '', location_lat: 41.0256, location_lng: 28.6856 });
  const [activeTab, setActiveTab] = useState('orders');
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const [o, c, r] = await Promise.all([api.get('/orders'), api.get('/couriers'), api.get('/restaurants')]);
      setOrders(o.data);
      setCouriers(c.data);
      setRestaurants(r.data);
    } catch (e) { 
      console.log('Load error:', e); 
      Alert.alert('Hata', 'Veriler yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const calculatePrice = (km) => {
    if (!km) return 0;
    if (km < 5) return 120;
    if (km < 8) return 150;
    if (km < 10) return 200;
    if (km < 15) return 300;
    if (km < 18) return 400;
    if (km < 20) return 500;
    return 600;
  };

  const assign = async (oid, cid) => {
    try {
      await api.put(`/orders/${oid}`, { courier_id: cid, status: 'assigned' });
      Alert.alert('Başarılı', 'Kurye atandı');
      load();
    } catch (e) { Alert.alert('Hata', 'Atanamadı'); }
  };

  const addRestaurant = async () => {
    if (!newRestaurant.name || !newRestaurant.username || !newRestaurant.password) {
      Alert.alert('Hata', 'Zorunlu alanları doldurun');
      return;
    }
    try {
      await api.post('/restaurants', newRestaurant);
      Alert.alert('Başarılı', 'Restoran eklendi');
      setShowAddRestaurant(false);
      setNewRestaurant({ name: '', username: '', password: '', phone: '', email: '', address: '', location_lat: 41.0256, location_lng: 28.6856 });
      load();
    } catch (e) { Alert.alert('Hata', 'Eklenemedi'); }
  };

  const logout = async () => { await AsyncStorage.clear(); router.replace('/'); };

  const pendingOrders = orders.filter(o => o.status === 'pending');
  const historyOrders = orders.filter(o => o.status === 'delivered');

  if (loading) {
    return (
      <View style={[s.c, {justifyContent:'center',alignItems:'center'}]}>
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  return (
    <View style={s.c}>
      <View style={s.h}>
        <Text style={s.title}>Admin Panel</Text>
        <TouchableOpacity onPress={logout}><Text style={{color:'#10B981'}}>Çıkış</Text></TouchableOpacity>
      </View>

      <View style={s.tabs}>
        <TouchableOpacity style={[s.tab, activeTab === 'orders' && s.tabActive]} onPress={() => setActiveTab('orders')}>
          <Text style={[s.tabText, activeTab === 'orders' && s.tabTextActive]}>Siparişler</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.tab, activeTab === 'history' && s.tabActive]} onPress={() => setActiveTab('history')}>
          <Text style={[s.tabText, activeTab === 'history' && s.tabTextActive]}>Geçmiş</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.tab, activeTab === 'restaurants' && s.tabActive]} onPress={() => setActiveTab('restaurants')}>
          <Text style={[s.tabText, activeTab === 'restaurants' && s.tabTextActive]}>Restoranlar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={s.content}>
        {activeTab === 'orders' && (
          <>
            <Text style={s.sectionTitle}>Bekleyen Siparişler ({pendingOrders.length})</Text>
            {pendingOrders.length === 0 && <Text style={{color:'#6B7280',textAlign:'center',marginTop:40}}>Bekleyen sipariş yok</Text>}
            {pendingOrders.map(o => {
              const km = o.distance_km || 5;
              const price = calculatePrice(km);
              return (
                <View key={o.id} style={s.card}>
                  <Text style={s.cardTitle}>{o.restaurant_name}</Text>
                  <Text style={s.cardText}>{o.address?.mahalle}</Text>
                  <Text style={s.cardText}>{o.package_description}</Text>
                  <View style={s.priceBox}>
                    <Text style={{color:'#A1A1AA'}}>Mesafe: {km.toFixed(1)} km</Text>
                    <Text style={{color:'#10B981',fontSize:18,fontWeight:'700'}}>{price} TL</Text>
                  </View>
                  {couriers.filter(c => c.status === 'available').length > 0 ? (
                    couriers.filter(c => c.status === 'available').map(c => (
                      <TouchableOpacity key={c.id} style={s.courierBtn} onPress={() => assign(o.id, c.id)}>
                        <Ionicons name="bicycle" size={16} color="#FFF" />
                        <Text style={{color:'#FFF',fontSize:14,marginLeft:8}}>{c.name} - Ata</Text>
                      </TouchableOpacity>
                    ))
                  ) : (
                    <Text style={{color:'#F59E0B',fontSize:12,marginTop:8}}>Müsait kurye yok</Text>
                  )}
                  {o.courier_name && <Text style={{color:'#10B981',marginTop:8,fontSize:13}}>✓ Kurye: {o.courier_name}</Text>}
                </View>
              );
            })}
          </>
        )}

        {activeTab === 'history' && (
          <>
            <Text style={s.sectionTitle}>Geçmiş Siparişler ({historyOrders.length})</Text>
            {historyOrders.map(o => {
              const km = o.distance_km || 5;
              const price = calculatePrice(km);
              return (
                <View key={o.id} style={s.card}>
                  <View style={{flexDirection:'row',justifyContent:'space-between',marginBottom:8}}>
                    <Text style={s.cardTitle}>{o.restaurant_name}</Text>
                    <View style={{backgroundColor:'#10B981',paddingHorizontal:8,paddingVertical:4,borderRadius:8}}>
                      <Text style={{color:'#FFF',fontSize:10,fontWeight:'600'}}>Teslim</Text>
                    </View>
                  </View>
                  <Text style={s.cardText}>Kurye: {o.courier_name}</Text>
                  <Text style={s.cardText}>{o.address?.mahalle}</Text>
                  <View style={s.priceBox}>
                    <Text style={{color:'#A1A1AA'}}>{km.toFixed(1)} km</Text>
                    <Text style={{color:'#10B981',fontSize:18,fontWeight:'700'}}>{price} TL</Text>
                  </View>
                  <Text style={{color:'#6B7280',fontSize:11,marginTop:8}}>{new Date(o.delivered_at || o.created_at).toLocaleString('tr-TR')}</Text>
                </View>
              );
            })}
          </>
        )}

        {activeTab === 'restaurants' && (
          <>
            <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
              <Text style={s.sectionTitle}>Restoranlar ({restaurants.length})</Text>
              <TouchableOpacity style={{backgroundColor:'#10B981',paddingHorizontal:16,paddingVertical:8,borderRadius:8}} onPress={() => setShowAddRestaurant(true)}>
                <Text style={{color:'#FFF',fontWeight:'600'}}>+ Ekle</Text>
              </TouchableOpacity>
            </View>
            {restaurants.map(r => (
              <View key={r.id} style={s.card}>
                <Text style={s.cardTitle}>{r.name}</Text>
                <Text style={s.cardText}>{r.phone}</Text>
                {r.email && <Text style={s.cardText}>{r.email}</Text>}
                {r.address && <Text style={s.cardText}>{r.address}</Text>}
              </View>
            ))}
          </>
        )}
      </ScrollView>

      <Modal visible={showAddRestaurant} animationType="slide" transparent>
        <View style={{flex:1,backgroundColor:'rgba(0,0,0,0.8)',justifyContent:'center',padding:20}}>
          <View style={{backgroundColor:'#27272A',borderRadius:12,padding:20,maxHeight:'90%'}}>
            <Text style={{fontSize:18,fontWeight:'600',color:'#FAFAFA',marginBottom:16}}>Yeni Restoran</Text>
            <ScrollView>
              <TextInput style={s.input} placeholder="Restoran Adı *" placeholderTextColor="#6B7280" value={newRestaurant.name} onChangeText={(v) => setNewRestaurant({...newRestaurant, name:v})} />
              <TextInput style={s.input} placeholder="Kullanıcı Adı *" placeholderTextColor="#6B7280" value={newRestaurant.username} onChangeText={(v) => setNewRestaurant({...newRestaurant, username:v})} autoCapitalize="none" />
              <TextInput style={s.input} placeholder="Şifre *" placeholderTextColor="#6B7280" value={newRestaurant.password} onChangeText={(v) => setNewRestaurant({...newRestaurant, password:v})} secureTextEntry />
              <TextInput style={s.input} placeholder="Telefon" placeholderTextColor="#6B7280" value={newRestaurant.phone} onChangeText={(v) => setNewRestaurant({...newRestaurant, phone:v})} />
              <TextInput style={s.input} placeholder="Email" placeholderTextColor="#6B7280" value={newRestaurant.email} onChangeText={(v) => setNewRestaurant({...newRestaurant, email:v})} autoCapitalize="none" />
              <TextInput style={s.input} placeholder="Adres" placeholderTextColor="#6B7280" value={newRestaurant.address} onChangeText={(v) => setNewRestaurant({...newRestaurant, address:v})} />
              
              <Text style={{fontSize:14,color:'#A1A1AA',marginTop:12,marginBottom:8}}>Restoran Konumu</Text>
              <View style={{backgroundColor:'#18181B',padding:12,borderRadius:8,marginBottom:12}}>
                <Text style={{color:'#10B981',fontSize:13}}>📍 Enlem: {newRestaurant.location_lat}</Text>
                <Text style={{color:'#10B981',fontSize:13,marginTop:4}}>📍 Boylam: {newRestaurant.location_lng}</Text>
                <Text style={{color:'#6B7280',fontSize:11,marginTop:8}}>Web'de harita çalışmaz, mobilde haritadan seçebilirsiniz</Text>
              </View>
            </ScrollView>
            <View style={{flexDirection:'row',gap:12,marginTop:16}}>
              <TouchableOpacity style={{flex:1,padding:14,borderRadius:8,backgroundColor:'#3F3F46',alignItems:'center'}} onPress={() => { setShowAddRestaurant(false); setNewRestaurant({ name: '', username: '', password: '', phone: '', email: '', address: '', location_lat: 41.0256, location_lng: 28.6856 }); }}>
                <Text style={{color:'#FFF',fontWeight:'600'}}>İptal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{flex:1,padding:14,borderRadius:8,backgroundColor:'#10B981',alignItems:'center'}} onPress={addRestaurant}>
                <Text style={{color:'#FFF',fontWeight:'600'}}>Kaydet</Text>
              </TouchableOpacity>
            </View>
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
  content: { padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#FAFAFA', marginBottom: 16 },
  card: { backgroundColor: '#27272A', borderRadius: 12, padding: 16, marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#FAFAFA', marginBottom: 4 },
  cardText: { fontSize: 14, color: '#A1A1AA', marginBottom: 4 },
  priceBox: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, backgroundColor: '#18181B', borderRadius: 8, marginTop: 8 },
  courierBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#10B981', padding: 10, borderRadius: 8, marginTop: 6 },
  input: { backgroundColor: '#18181B', borderRadius: 8, padding: 12, color: '#FAFAFA', marginBottom: 12, borderWidth: 1, borderColor: '#3F3F46' },
});
