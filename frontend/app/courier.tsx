import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, Image, Linking, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker } from 'react-native-maps';

const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_BACKEND_URL + '/api' });
api.interceptors.request.use(async (config) => { const token = await AsyncStorage.getItem('token'); if (token) config.headers.Authorization = `Bearer ${token}`; return config; });

export default function Courier() {
  const [order, setOrder] = useState(null);
  const [history, setHistory] = useState([]);
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('active');
  const [photo, setPhoto] = useState(null);
  const [showMap, setShowMap] = useState(false);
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
      setHistory(res.data.filter(o => o.status === 'delivered'));
    } catch (e) { console.log(e); }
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
        await api.post(`/orders/${order.id}/photo`, { photo_base64: result.assets[0].base64 });
        Alert.alert('Başarılı', 'Fotoğraf yüklendi');
      } catch (e) { Alert.alert('Hata', 'Yüklenemedi'); }
    }
  };

  const openInMaps = (lat, lng) => {
    const url = Platform.OS === 'ios' ? `maps://app?daddr=${lat},${lng}` : `geo:${lat},${lng}`;
    Linking.openURL(url).catch(() => Alert.alert('Hata', 'Harita açılamadı'));
  };

  const logout = async () => { await AsyncStorage.clear(); router.replace('/'); };

  return (
    <View style={s.c}>
      <View style={s.h}>
        <Text style={s.title}>Kurye Panel</Text>
        <TouchableOpacity onPress={logout}><Text style={{color:'#10B981'}}>Çıkış</Text></TouchableOpacity>
      </View>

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
          !order ? (
            <View style={{alignItems:'center',paddingVertical:80}}>
              <Ionicons name="bicycle-outline" size={64} color="#6B7280" />
              <Text style={{color:'#A1A1AA',fontSize:16,marginTop:16}}>Aktif sipariş yok</Text>
            </View>
          ) : (
            <>
              <View style={s.card}>
                <Text style={s.label}>Restoran</Text>
                <Text style={s.value}>{order.restaurant_name}</Text>
                <Text style={s.label}>Adres</Text>
                <Text style={s.value}>{order.address?.mahalle}</Text>
                <TouchableOpacity style={{backgroundColor:'#10B981',padding:12,borderRadius:8,marginTop:8,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8}} onPress={() => setShowMap(!showMap)}>
                  <Ionicons name="map" size={20} color="#FFF" />
                  <Text style={{color:'#FFF',fontWeight:'600'}}>HARİTADA GÖR</Text>
                </TouchableOpacity>
                {showMap && order.customer_location && Platform.OS !== 'web' && (
                  <View style={{height:200,borderRadius:12,overflow:'hidden',marginTop:12}}>
                    <MapView style={{flex:1}} initialRegion={{latitude:order.customer_location.lat,longitude:order.customer_location.lng,latitudeDelta:0.01,longitudeDelta:0.01}}>
                      <Marker coordinate={{latitude:order.customer_location.lat,longitude:order.customer_location.lng}} title="Müşteri" />
                    </MapView>
                    <TouchableOpacity style={{position:'absolute',bottom:16,right:16,backgroundColor:'#10B981',padding:12,borderRadius:8}} onPress={() => openInMaps(order.customer_location.lat, order.customer_location.lng)}>
                      <Ionicons name="navigate" size={24} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                )}
                <Text style={s.label}>Paket</Text>
                <Text style={s.value}>{order.package_description}</Text>
              </View>
              {order.status === 'assigned' && <TouchableOpacity style={[s.btn,{backgroundColor:'#10B981'}]} onPress={()=>updateStatus('in_transit')}><Ionicons name="bicycle" size={20} color="#FFF" /><Text style={{color:'#FFF',fontWeight:'600',fontSize:16,marginLeft:8}}>YOLA ÇIKTIM</Text></TouchableOpacity>}
              {order.status === 'in_transit' && (
                <>
                  <TouchableOpacity style={[s.btn,{backgroundColor:'#8B5CF6',marginBottom:12}]} onPress={takePhoto}><Ionicons name="camera" size={20} color="#FFF" /><Text style={{color:'#FFF',fontWeight:'600',fontSize:16,marginLeft:8}}>FOTOĞRAF ÇEK</Text></TouchableOpacity>
                  {photo && <Image source={{uri:photo}} style={{width:'100%',height:200,borderRadius:12,marginBottom:12}} />}
                  <TouchableOpacity style={[s.btn,{backgroundColor:'#10B981'}]} onPress={()=>updateStatus('delivered')}><Ionicons name="checkmark-circle" size={20} color="#FFF" /><Text style={{color:'#FFF',fontWeight:'600',fontSize:16,marginLeft:8}}>TESLİM EDİLDİ</Text></TouchableOpacity>
                </>
              )}
            </>
          )
        )}

        {activeTab === 'history' && (
          history.map(o => (
            <View key={o.id} style={s.card}>
              <View style={{flexDirection:'row',justifyContent:'space-between',marginBottom:8}}>
                <Text style={s.value}>{o.restaurant_name}</Text>
                <Ionicons name="checkmark-circle" size={20} color="#10B981" />
              </View>
              <Text style={{color:'#A1A1AA',fontSize:14}}>{o.address?.mahalle}</Text>
              {o.delivery_photo && <Image source={{uri:`data:image/jpeg;base64,${o.delivery_photo}`}} style={{width:'100%',height:150,borderRadius:8,marginTop:8}} />}
              <Text style={{color:'#6B7280',fontSize:11,marginTop:8}}>{new Date(o.delivered_at||o.created_at).toLocaleString('tr-TR')}</Text>
            </View>
          ))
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
  label: { fontSize: 12, color: '#A1A1AA', marginBottom: 4, marginTop: 12 },
  value: { fontSize: 16, fontWeight: '600', color: '#FAFAFA' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 16, borderRadius: 12, marginTop: 12 },
});
