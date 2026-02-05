import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_BACKEND_URL + '/api' });
api.interceptors.request.use(async (config) => { const token = await AsyncStorage.getItem('token'); if (token) config.headers.Authorization = `Bearer ${token}`; return config; });

export default function Restaurant() {
  const [addr, setAddr] = useState('');
  const [pkg, setPkg] = useState('');
  const router = useRouter();

  const create = async () => {
    if (!addr || !pkg) return Alert.alert('Hata', 'Adres ve paket bilgisi gerekli');
    try {
      await api.post('/orders', {
        address: { mahalle: addr, sokak: '', bina_no: '', daire_no: '' },
        package_description: pkg,
        customer_location: { lat: 41.02, lng: 28.68 },
        distance_km: Math.random() * 15 + 2,
      });
      Alert.alert('Başarılı', 'Kurye çağrıldı!');
      setAddr('');
      setPkg('');
    } catch (e) { Alert.alert('Hata', 'Oluşturulamadı'); }
  };

  const logout = async () => { await AsyncStorage.clear(); router.replace('/'); };

  return (
    <View style={s.c}>
      <View style={s.h}><Text style={s.title}>Restoran Panel</Text><TouchableOpacity onPress={logout}><Text style={{color:'#10B981'}}>Çıkış</Text></TouchableOpacity></View>
      <ScrollView contentContainerStyle={{padding:16}}>
        <Text style={s.label}>Müşteri Adresi</Text>
        <TextInput style={s.input} placeholder="Mahalle, Sokak" placeholderTextColor="#6B7280" value={addr} onChangeText={setAddr} />
        <Text style={s.label}>Paket Bilgisi</Text>
        <TextInput style={s.input} placeholder="2 Pizza, 1 Kola" placeholderTextColor="#6B7280" value={pkg} onChangeText={setPkg} />
        <TouchableOpacity style={s.btn} onPress={create}><Text style={s.btnText}>KURYE ÇAĞIR</Text></TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: '#18181B' },
  h: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#27272A', borderBottomWidth: 1, borderBottomColor: '#3F3F46' },
  title: { fontSize: 20, fontWeight: '700', color: '#FAFAFA' },
  label: { fontSize: 14, color: '#A1A1AA', marginBottom: 8, marginTop: 12 },
  input: { backgroundColor: '#27272A', borderRadius: 8, padding: 14, color: '#FAFAFA', borderWidth: 1, borderColor: '#3F3F46' },
  btn: { backgroundColor: '#10B981', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 20 },
  btnText: { color: '#FFF', fontWeight: '600', fontSize: 16 },
});
