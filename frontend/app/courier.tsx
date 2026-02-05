import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_BACKEND_URL + '/api' });
api.interceptors.request.use(async (config) => { const token = await AsyncStorage.getItem('token'); if (token) config.headers.Authorization = `Bearer ${token}`; return config; });

export default function Courier() {
  const [order, setOrder] = useState(null);
  const [user, setUser] = useState(null);
  const router = useRouter();

  useEffect(() => { loadUser(); }, []);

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
    } catch (e) { console.log(e); }
  };

  const updateStatus = async (status) => {
    try {
      await api.put(`/orders/${order.id}/status?status=${status}`);
      Alert.alert('Başarılı', 'Durum güncellendi');
      if (user) load(user.courier_id);
    } catch (e) { Alert.alert('Hata', 'Güncellenemedi'); }
  };

  const logout = async () => { await AsyncStorage.clear(); router.replace('/'); };

  if (!order) return (
    <View style={s.c}>
      <View style={s.h}><Text style={s.title}>Kurye Panel</Text><TouchableOpacity onPress={logout}><Text style={{color:'#10B981'}}>Çıkış</Text></TouchableOpacity></View>
      <View style={{flex:1,justifyContent:'center',alignItems:'center'}}><Text style={{color:'#A1A1AA',fontSize:16}}>Aktif sipariş yok</Text></View>
    </View>
  );

  return (
    <View style={s.c}>
      <View style={s.h}><Text style={s.title}>Kurye Panel</Text><TouchableOpacity onPress={logout}><Text style={{color:'#10B981'}}>Çıkış</Text></TouchableOpacity></View>
      <ScrollView contentContainerStyle={{padding:16}}>
        <View style={s.card}>
          <Text style={s.label}>Restoran</Text>
          <Text style={s.value}>{order.restaurant_name}</Text>
          <Text style={s.label}>Adres</Text>
          <Text style={s.value}>{order.address?.mahalle}</Text>
          <Text style={s.label}>Paket</Text>
          <Text style={s.value}>{order.package_description}</Text>
        </View>
        {order.status === 'assigned' && <TouchableOpacity style={[s.btn,{backgroundColor:'#10B981'}]} onPress={()=>updateStatus('in_transit')}><Text style={{color:'#FFF',fontWeight:'600',fontSize:16}}>YOLA ÇIKTIM</Text></TouchableOpacity>}
        {order.status === 'in_transit' && <TouchableOpacity style={[s.btn,{backgroundColor:'#10B981'}]} onPress={()=>updateStatus('delivered')}><Text style={{color:'#FFF',fontWeight:'600',fontSize:16}}>TESLİM EDİLDİ</Text></TouchableOpacity>}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: '#18181B' },
  h: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#27272A', borderBottomWidth: 1, borderBottomColor: '#3F3F46' },
  title: { fontSize: 20, fontWeight: '700', color: '#FAFAFA' },
  card: { backgroundColor: '#27272A', borderRadius: 12, padding: 16, marginBottom: 16 },
  label: { fontSize: 12, color: '#A1A1AA', marginBottom: 4, marginTop: 12 },
  value: { fontSize: 16, fontWeight: '600', color: '#FAFAFA' },
  btn: { padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 12 },
});
