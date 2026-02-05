import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_BACKEND_URL + '/api' });
api.interceptors.request.use(async (config) => { const token = await AsyncStorage.getItem('token'); if (token) config.headers.Authorization = `Bearer ${token}`; return config; });

export default function Admin() {
  const [orders, setOrders] = useState([]);
  const [couriers, setCouriers] = useState([]);
  const router = useRouter();

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const [o, c] = await Promise.all([api.get('/orders'), api.get('/couriers')]);
      setOrders(o.data);
      setCouriers(c.data);
    } catch (e) { console.log(e); }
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

  const logout = async () => { await AsyncStorage.clear(); router.replace('/'); };

  return (
    <View style={s.c}>
      <View style={s.h}><Text style={s.title}>Admin Panel</Text><TouchableOpacity onPress={logout}><Text style={{color:'#10B981'}}>Çıkış</Text></TouchableOpacity></View>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.sectionTitle}>Siparişler ({orders.length})</Text>
        {orders.map(o => {
          const km = o.distance_km || 5;
          const price = calculatePrice(km);
          return (
            <View key={o.id} style={s.card}>
              <Text style={s.cardTitle}>{o.restaurant_name}</Text>
              <Text style={s.cardText}>{o.address?.mahalle}</Text>
              <Text style={s.cardText}>{o.package_description}</Text>
              <View style={s.priceBox}><Text style={{color:'#A1A1AA'}}>Mesafe: {km.toFixed(1)} km</Text><Text style={{color:'#10B981',fontSize:18,fontWeight:'700'}}>{price} TL</Text></View>
              {o.status === 'pending' && couriers.filter(c => c.status === 'available').map(c => (
                <TouchableOpacity key={c.id} style={s.courierBtn} onPress={() => assign(o.id, c.id)}>
                  <Text style={{color:'#FFF',fontSize:14}}>{c.name} - Ata</Text>
                </TouchableOpacity>
              ))}
              {o.courier_name && <Text style={{color:'#10B981',marginTop:8,fontSize:13}}>Kurye: {o.courier_name}</Text>}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: '#18181B' },
  h: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#27272A', borderBottomWidth: 1, borderBottomColor: '#3F3F46' },
  title: { fontSize: 20, fontWeight: '700', color: '#FAFAFA' },
  content: { padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#FAFAFA', marginBottom: 16 },
  card: { backgroundColor: '#27272A', borderRadius: 12, padding: 16, marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#FAFAFA', marginBottom: 4 },
  cardText: { fontSize: 14, color: '#A1A1AA', marginBottom: 4 },
  priceBox: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, backgroundColor: '#18181B', borderRadius: 8, marginTop: 8 },
  courierBtn: { backgroundColor: '#10B981', padding: 10, borderRadius: 8, marginTop: 6 },
});
