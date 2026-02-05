import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, TextInput, Modal, ActivityIndicator, Platform, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Location from 'expo-location';

const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_BACKEND_URL + '/api' });
api.interceptors.request.use(async (config) => { 
  const token = await AsyncStorage.getItem('token'); 
  if (token) config.headers.Authorization = `Bearer ${token}`; 
  return config; 
});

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

export default function Admin() {
  const [orders, setOrders] = useState([]);
  const [couriers, setCouriers] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [courierLocations, setCourierLocations] = useState([]);
  const [reportData, setReportData] = useState(null);
  const [showAddRestaurant, setShowAddRestaurant] = useState(false);
  const [newRestaurant, setNewRestaurant] = useState({ name: '', username: '', password: '', phone: '', email: '', address: '', location: { lat: 41.0256, lng: 28.6856 } });
  const [activeTab, setActiveTab] = useState('orders');
  const [reportPeriod, setReportPeriod] = useState('daily');
  const [loading, setLoading] = useState(true);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [tempLocation, setTempLocation] = useState({ lat: 41.0256, lng: 28.6856 });
  
  // Courier assignment map
  const [showCourierMap, setShowCourierMap] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  
  // Detailed reports
  const [reportFilter, setReportFilter] = useState('general'); // general, restaurant, courier
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [selectedCourier, setSelectedCourier] = useState(null);
  const [detailedReport, setDetailedReport] = useState(null);
  
  const router = useRouter();

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const [o, c, r] = await Promise.all([api.get('/orders'), api.get('/couriers'), api.get('/restaurants')]);
      setOrders(o.data);
      setCouriers(c.data);
      setRestaurants(r.data);
      
      // Load courier locations
      try {
        const locs = await api.get('/couriers/locations');
        setCourierLocations(locs.data);
      } catch (e) { console.log('No courier locations'); }
    } catch (e) { console.log(e); } finally { setLoading(false); }
  };

  const loadReports = async () => {
    try {
      const res = await api.get(`/reports/summary?period=${reportPeriod}`);
      setReportData(res.data);
    } catch (e) { Alert.alert('Hata', 'Rapor yüklenemedi'); }
  };

  const loadDetailedReport = async () => {
    try {
      if (reportFilter === 'restaurant' && selectedRestaurant) {
        const res = await api.get(`/reports/restaurant/${selectedRestaurant}?period=${reportPeriod}`);
        setDetailedReport(res.data);
      } else if (reportFilter === 'courier' && selectedCourier) {
        const res = await api.get(`/reports/courier/${selectedCourier}?period=${reportPeriod}`);
        setDetailedReport(res.data);
      } else {
        loadReports();
        setDetailedReport(null);
      }
    } catch (e) { Alert.alert('Hata', 'Rapor yüklenemedi'); }
  };

  const downloadPDF = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const baseUrl = process.env.EXPO_PUBLIC_BACKEND_URL + '/api';
      const pdfUrl = `${baseUrl}/reports/pdf?period=${reportPeriod}`;
      
      if (Platform.OS === 'web') {
        window.open(pdfUrl + `&token=${token}`, '_blank');
        return;
      }
      
      Alert.alert('PDF İndiriliyor', 'Lütfen bekleyin...');
      const filename = `hatkurye_rapor_${reportPeriod}_${Date.now()}.pdf`;
      const fileUri = FileSystem.documentDirectory + filename;
      
      const downloadResult = await FileSystem.downloadAsync(
        pdfUrl,
        fileUri,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (downloadResult.status === 200) {
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(downloadResult.uri);
        } else {
          Alert.alert('Başarılı', `PDF indirildi: ${filename}`);
        }
      } else {
        Alert.alert('Hata', 'PDF indirilemedi');
      }
    } catch (e) {
      console.log('PDF download error:', e);
      Alert.alert('Hata', 'PDF indirme hatası');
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

  const openCourierMap = (order) => {
    setSelectedOrder(order);
    setShowCourierMap(true);
  };

  const assignCourierFromMap = async (courierId) => {
    if (!selectedOrder) return;
    try {
      await api.put(`/orders/${selectedOrder.id}`, { courier_id: courierId, status: 'assigned' });
      Alert.alert('Başarılı', 'Kurye atandı');
      setShowCourierMap(false);
      setSelectedOrder(null);
      load();
    } catch (e) { Alert.alert('Hata', 'Atanamadı'); }
  };

  const assign = async (oid, cid) => {
    try {
      await api.put(`/orders/${oid}`, { courier_id: cid, status: 'assigned' });
      Alert.alert('Başarılı', 'Kurye atandı');
      load();
    } catch (e) { Alert.alert('Hata', 'Atanamadı'); }
  };

  const openMapPicker = () => {
    setTempLocation(newRestaurant.location);
    setShowMapPicker(true);
  };

  const confirmMapLocation = () => {
    setNewRestaurant({...newRestaurant, location: tempLocation});
    setShowMapPicker(false);
  };

  const addRestaurant = async () => {
    if (!newRestaurant.name || !newRestaurant.username || !newRestaurant.password) {
      return Alert.alert('Hata', 'Zorunlu alanları doldurun');
    }
    try {
      await api.post('/restaurants', {
        name: newRestaurant.name,
        username: newRestaurant.username,
        password: newRestaurant.password,
        contact_phone: newRestaurant.phone,
        contact_email: newRestaurant.email || `${newRestaurant.username}@hatkurye.com`,
        address: newRestaurant.address,
        location: newRestaurant.location
      });
      Alert.alert('Başarılı', 'Restoran eklendi');
      setShowAddRestaurant(false);
      setNewRestaurant({ name: '', username: '', password: '', phone: '', email: '', address: '', location: { lat: 41.0256, lng: 28.6856 } });
      load();
    } catch (e) { Alert.alert('Hata', 'Eklenemedi'); }
  };

  const logout = async () => { 
    await AsyncStorage.clear(); 
    router.replace('/'); 
  };

  const pendingOrders = orders.filter(o => o.status === 'pending');
  const historyOrders = orders.filter(o => o.status === 'delivered');

  useEffect(() => { 
    if (activeTab === 'reports') {
      if (reportFilter === 'general') {
        loadReports();
        setDetailedReport(null);
      } else {
        loadDetailedReport();
      }
    }
  }, [activeTab, reportPeriod, reportFilter, selectedRestaurant, selectedCourier]);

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
        <TouchableOpacity onPress={logout}>
          <Text style={{color:'#10B981'}}>Çıkış</Text>
        </TouchableOpacity>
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
        <TouchableOpacity style={[s.tab, activeTab === 'reports' && s.tabActive]} onPress={() => setActiveTab('reports')}>
          <Text style={[s.tabText, activeTab === 'reports' && s.tabTextActive]}>Raporlar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={s.content}>
        {activeTab === 'orders' && (
          <>
            <Text style={s.sectionTitle}>Bekleyen Siparişler ({pendingOrders.length})</Text>
            {pendingOrders.length === 0 && (
              <Text style={{color:'#6B7280',textAlign:'center',marginTop:40}}>Bekleyen sipariş yok</Text>
            )}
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
                  
                  {/* Map-based courier assignment button */}
                  {Platform.OS !== 'web' && (
                    <TouchableOpacity 
                      style={{backgroundColor:'#8B5CF6',padding:12,borderRadius:8,marginTop:8,flexDirection:'row',alignItems:'center',justifyContent:'center'}}
                      onPress={() => openCourierMap(o)}
                    >
                      <Ionicons name="map" size={18} color="#FFF" />
                      <Text style={{color:'#FFF',marginLeft:8,fontWeight:'600'}}>Haritadan Kurye Seç</Text>
                    </TouchableOpacity>
                  )}
                  
                  {couriers.filter(c => c.status === 'available').map(c => (
                    <TouchableOpacity key={c.id} style={s.courierBtn} onPress={() => assign(o.id, c.id)}>
                      <Ionicons name="bicycle" size={16} color="#FFF" />
                      <Text style={{color:'#FFF',fontSize:14,marginLeft:8}}>{c.name} - Ata</Text>
                    </TouchableOpacity>
                  ))}
                  {o.courier_name && (
                    <Text style={{color:'#10B981',marginTop:8,fontSize:13}}>✓ Kurye: {o.courier_name}</Text>
                  )}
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
                  <Text style={{color:'#6B7280',fontSize:11,marginTop:8}}>
                    {new Date(o.delivered_at || o.created_at).toLocaleString('tr-TR')}
                  </Text>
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

        {activeTab === 'reports' && (
          <>
            {/* Report Filter Tabs */}
            <View style={{flexDirection:'row',marginBottom:16,backgroundColor:'#27272A',borderRadius:8,padding:4}}>
              <TouchableOpacity 
                style={[{flex:1,padding:10,borderRadius:6,alignItems:'center'}, reportFilter==='general' && {backgroundColor:'#10B981'}]}
                onPress={() => {setReportFilter('general'); setDetailedReport(null);}}
              >
                <Text style={{color:'#FFF',fontSize:12,fontWeight:'600'}}>Genel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[{flex:1,padding:10,borderRadius:6,alignItems:'center'}, reportFilter==='restaurant' && {backgroundColor:'#10B981'}]}
                onPress={() => setReportFilter('restaurant')}
              >
                <Text style={{color:'#FFF',fontSize:12,fontWeight:'600'}}>Restoran</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[{flex:1,padding:10,borderRadius:6,alignItems:'center'}, reportFilter==='courier' && {backgroundColor:'#10B981'}]}
                onPress={() => setReportFilter('courier')}
              >
                <Text style={{color:'#FFF',fontSize:12,fontWeight:'600'}}>Kurye</Text>
              </TouchableOpacity>
            </View>

            {/* Period Filter */}
            <View style={s.reportHeader}>
              <Text style={s.sectionTitle}>
                {reportFilter === 'general' ? 'Genel Rapor' : reportFilter === 'restaurant' ? 'Restoran Raporu' : 'Kurye Raporu'}
              </Text>
              <View style={{flexDirection:'row',gap:8}}>
                <TouchableOpacity 
                  style={[s.periodBtn, reportPeriod==='daily' && {backgroundColor:'#10B981'}]} 
                  onPress={() => setReportPeriod('daily')}
                >
                  <Text style={{color:'#FFF',fontSize:12}}>Günlük</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[s.periodBtn, reportPeriod==='weekly' && {backgroundColor:'#10B981'}]} 
                  onPress={() => setReportPeriod('weekly')}
                >
                  <Text style={{color:'#FFF',fontSize:12}}>Haftalık</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[s.periodBtn, reportPeriod==='monthly' && {backgroundColor:'#10B981'}]} 
                  onPress={() => setReportPeriod('monthly')}
                >
                  <Text style={{color:'#FFF',fontSize:12}}>Aylık</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Restaurant/Courier Selector */}
            {reportFilter === 'restaurant' && (
              <View style={{marginBottom:16}}>
                <Text style={{color:'#A1A1AA',fontSize:12,marginBottom:8}}>Restoran Seç:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {restaurants.map(r => (
                    <TouchableOpacity 
                      key={r.id}
                      style={[{paddingHorizontal:16,paddingVertical:10,borderRadius:8,marginRight:8,backgroundColor:'#3F3F46'}, selectedRestaurant === r.id && {backgroundColor:'#10B981'}]}
                      onPress={() => setSelectedRestaurant(r.id)}
                    >
                      <Text style={{color:'#FFF',fontSize:13}}>{r.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {reportFilter === 'courier' && (
              <View style={{marginBottom:16}}>
                <Text style={{color:'#A1A1AA',fontSize:12,marginBottom:8}}>Kurye Seç:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {couriers.map(c => (
                    <TouchableOpacity 
                      key={c.id}
                      style={[{paddingHorizontal:16,paddingVertical:10,borderRadius:8,marginRight:8,backgroundColor:'#3F3F46'}, selectedCourier === c.id && {backgroundColor:'#10B981'}]}
                      onPress={() => setSelectedCourier(c.id)}
                    >
                      <Text style={{color:'#FFF',fontSize:13}}>{c.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* General Report */}
            {reportFilter === 'general' && reportData && (
              <>
                <View style={s.card}>
                  <Text style={{fontSize:18,fontWeight:'700',color:'#10B981',marginBottom:16}}>GENEL ÖZET</Text>
                  <View style={s.statRow}>
                    <Text style={s.statLabel}>Toplam Sipariş:</Text>
                    <Text style={s.statValue}>{reportData.total_orders}</Text>
                  </View>
                  <View style={s.statRow}>
                    <Text style={s.statLabel}>Toplam Mesafe:</Text>
                    <Text style={s.statValue}>{reportData.total_distance} km</Text>
                  </View>
                  <View style={s.statRow}>
                    <Text style={s.statLabel}>Toplam Gelir:</Text>
                    <Text style={{fontSize:20,fontWeight:'700',color:'#10B981'}}>{reportData.total_revenue} TL</Text>
                  </View>
                </View>

                <Text style={s.sectionTitle}>Restoran Bazında</Text>
                {reportData.restaurants.map((r, i) => (
                  <View key={i} style={s.card}>
                    <Text style={s.cardTitle}>{r.name}</Text>
                    <View style={s.statRow}>
                      <Text style={s.statLabel}>Sipariş:</Text>
                      <Text style={s.statValue}>{r.order_count}</Text>
                    </View>
                    <View style={s.statRow}>
                      <Text style={s.statLabel}>Toplam KM:</Text>
                      <Text style={s.statValue}>{r.total_km.toFixed(1)} km</Text>
                    </View>
                    <View style={s.statRow}>
                      <Text style={s.statLabel}>Alınacak Ücret:</Text>
                      <Text style={{fontSize:18,fontWeight:'700',color:'#10B981'}}>{r.total_price} TL</Text>
                    </View>
                  </View>
                ))}

                <Text style={s.sectionTitle}>Kurye Bazında</Text>
                {reportData.couriers.map((c, i) => (
                  <View key={i} style={s.card}>
                    <Text style={s.cardTitle}>{c.name}</Text>
                    <View style={s.statRow}>
                      <Text style={s.statLabel}>Teslimat:</Text>
                      <Text style={s.statValue}>{c.order_count}</Text>
                    </View>
                    <View style={s.statRow}>
                      <Text style={s.statLabel}>Toplam KM:</Text>
                      <Text style={s.statValue}>{c.total_km.toFixed(1)} km</Text>
                    </View>
                  </View>
                ))}
              </>
            )}

            {/* Restaurant Detailed Report */}
            {reportFilter === 'restaurant' && detailedReport && (
              <>
                <View style={s.card}>
                  <Text style={{fontSize:18,fontWeight:'700',color:'#10B981',marginBottom:4}}>{detailedReport.restaurant_name}</Text>
                  <Text style={{color:'#A1A1AA',fontSize:12,marginBottom:16}}>Detaylı Rapor</Text>
                  
                  <View style={s.statRow}>
                    <Text style={s.statLabel}>Toplam Sipariş:</Text>
                    <Text style={s.statValue}>{detailedReport.summary?.total_orders || 0}</Text>
                  </View>
                  <View style={s.statRow}>
                    <Text style={s.statLabel}>Toplam Mesafe:</Text>
                    <Text style={s.statValue}>{detailedReport.summary?.total_distance || 0} km</Text>
                  </View>
                  <View style={s.statRow}>
                    <Text style={s.statLabel}>Alınacak Toplam:</Text>
                    <Text style={{fontSize:24,fontWeight:'700',color:'#10B981'}}>{detailedReport.summary?.total_earnings || 0} TL</Text>
                  </View>
                </View>

                <Text style={s.sectionTitle}>Mesafe Bazlı Dağılım</Text>
                <View style={s.card}>
                  {detailedReport.distance_breakdown && Object.entries(detailedReport.distance_breakdown).map(([range, data]) => (
                    data.count > 0 && (
                      <View key={range} style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:8,borderBottomWidth:1,borderBottomColor:'#3F3F46'}}>
                        <Text style={{color:'#FAFAFA',fontWeight:'500'}}>{range}</Text>
                        <View style={{flexDirection:'row',gap:16}}>
                          <Text style={{color:'#A1A1AA'}}>{data.count} sipariş</Text>
                          <Text style={{color:'#10B981',fontWeight:'600'}}>{data.total} TL</Text>
                        </View>
                      </View>
                    )
                  ))}
                </View>
              </>
            )}

            {/* Courier Detailed Report */}
            {reportFilter === 'courier' && detailedReport && (
              <>
                <View style={s.card}>
                  <Text style={{fontSize:18,fontWeight:'700',color:'#3B82F6',marginBottom:4}}>{detailedReport.courier_name}</Text>
                  <Text style={{color:'#A1A1AA',fontSize:12,marginBottom:16}}>Detaylı Rapor</Text>
                  
                  <View style={s.statRow}>
                    <Text style={s.statLabel}>Toplam Teslimat:</Text>
                    <Text style={s.statValue}>{detailedReport.summary?.total_orders || 0}</Text>
                  </View>
                  <View style={s.statRow}>
                    <Text style={s.statLabel}>Toplam Mesafe:</Text>
                    <Text style={s.statValue}>{detailedReport.summary?.total_distance || 0} km</Text>
                  </View>
                  <View style={s.statRow}>
                    <Text style={s.statLabel}>Ortalama Mesafe:</Text>
                    <Text style={s.statValue}>{detailedReport.summary?.avg_distance || 0} km</Text>
                  </View>
                </View>

                <Text style={s.sectionTitle}>Mesafe Bazlı Dağılım</Text>
                <View style={s.card}>
                  {detailedReport.distance_breakdown && Object.entries(detailedReport.distance_breakdown).map(([range, data]) => (
                    data.count > 0 && (
                      <View key={range} style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:8,borderBottomWidth:1,borderBottomColor:'#3F3F46'}}>
                        <Text style={{color:'#FAFAFA',fontWeight:'500'}}>{range}</Text>
                        <View style={{flexDirection:'row',gap:16}}>
                          <Text style={{color:'#3B82F6',fontWeight:'600'}}>{data.count} sipariş</Text>
                          <Text style={{color:'#A1A1AA'}}>{data.total_km?.toFixed(1) || 0} km</Text>
                        </View>
                      </View>
                    )
                  ))}
                </View>

                {detailedReport.restaurant_breakdown && detailedReport.restaurant_breakdown.length > 0 && (
                  <>
                    <Text style={s.sectionTitle}>Restoran Bazında</Text>
                    {detailedReport.restaurant_breakdown.map((r, i) => (
                      <View key={i} style={s.card}>
                        <Text style={s.cardTitle}>{r.name}</Text>
                        <View style={s.statRow}>
                          <Text style={s.statLabel}>Teslimat:</Text>
                          <Text style={s.statValue}>{r.count}</Text>
                        </View>
                        <View style={s.statRow}>
                          <Text style={s.statLabel}>Toplam KM:</Text>
                          <Text style={s.statValue}>{r.total_km?.toFixed(1) || 0} km</Text>
                        </View>
                      </View>
                    ))}
                  </>
                )}
              </>
            )}

            {/* Loading state */}
            {!reportData && reportFilter === 'general' && (
              <View style={{alignItems:'center',paddingVertical:40}}>
                <ActivityIndicator size="large" color="#10B981" />
                <Text style={{color:'#A1A1AA',marginTop:16}}>Rapor yükleniyor...</Text>
              </View>
            )}

            {(reportFilter === 'restaurant' && !selectedRestaurant) && (
              <View style={{alignItems:'center',paddingVertical:40}}>
                <Ionicons name="restaurant-outline" size={48} color="#6B7280" />
                <Text style={{color:'#A1A1AA',marginTop:16}}>Rapor görmek için restoran seçin</Text>
              </View>
            )}

            {(reportFilter === 'courier' && !selectedCourier) && (
              <View style={{alignItems:'center',paddingVertical:40}}>
                <Ionicons name="bicycle-outline" size={48} color="#6B7280" />
                <Text style={{color:'#A1A1AA',marginTop:16}}>Rapor görmek için kurye seçin</Text>
              </View>
            )}

            {/* PDF Download */}
            {reportFilter === 'general' && reportData && (
              <TouchableOpacity 
                style={{backgroundColor:'#10B981',padding:16,borderRadius:12,alignItems:'center',marginTop:16,flexDirection:'row',justifyContent:'center'}} 
                onPress={downloadPDF}
              >
                <Ionicons name="download-outline" size={20} color="#FFF" />
                <Text style={{color:'#FFF',fontWeight:'600',fontSize:16,marginLeft:8}}>PDF İNDİR</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </ScrollView>

      {/* Add Restaurant Modal */}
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
              
              <Text style={{fontSize:14,color:'#A1A1AA',marginBottom:8,marginTop:4}}>Restoran Konumu</Text>
              <TouchableOpacity 
                style={{backgroundColor:'#18181B',padding:14,borderRadius:8,marginBottom:12,borderWidth:1,borderColor:'#3F3F46',flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}
                onPress={Platform.OS !== 'web' ? openMapPicker : undefined}
              >
                <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
                  <Ionicons name="location" size={20} color="#10B981" />
                  <Text style={{color:'#10B981',fontSize:14}}>
                    {newRestaurant.location.lat.toFixed(4)}, {newRestaurant.location.lng.toFixed(4)}
                  </Text>
                </View>
                {Platform.OS !== 'web' ? (
                  <Ionicons name="map-outline" size={20} color="#A1A1AA" />
                ) : (
                  <Text style={{color:'#6B7280',fontSize:11}}>Mobilde seç</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
            <View style={{flexDirection:'row',gap:12,marginTop:16}}>
              <TouchableOpacity 
                style={{flex:1,padding:14,borderRadius:8,backgroundColor:'#3F3F46',alignItems:'center'}} 
                onPress={() => { setShowAddRestaurant(false); setNewRestaurant({ name: '', username: '', password: '', phone: '', email: '', address: '', location: { lat: 41.0256, lng: 28.6856 } }); }}
              >
                <Text style={{color:'#FFF',fontWeight:'600'}}>İptal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{flex:1,padding:14,borderRadius:8,backgroundColor:'#10B981',alignItems:'center'}} onPress={addRestaurant}>
                <Text style={{color:'#FFF',fontWeight:'600'}}>Kaydet</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Map Picker Modal for Restaurant Location */}
      <Modal visible={showMapPicker} animationType="slide">
        <View style={{flex:1,backgroundColor:'#18181B'}}>
          <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:16,backgroundColor:'#27272A'}}>
            <TouchableOpacity onPress={() => setShowMapPicker(false)}>
              <Text style={{color:'#EF4444',fontSize:16}}>İptal</Text>
            </TouchableOpacity>
            <Text style={{color:'#FAFAFA',fontSize:18,fontWeight:'600'}}>Konum Seç</Text>
            <TouchableOpacity onPress={confirmMapLocation}>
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
            <Text style={{color:'#10B981',textAlign:'center',fontSize:16,fontWeight:'600'}}>
              📍 {tempLocation.lat.toFixed(6)}, {tempLocation.lng.toFixed(6)}
            </Text>
          </View>
        </View>
      </Modal>

      {/* Courier Map Modal for Assignment */}
      <Modal visible={showCourierMap} animationType="slide">
        <View style={{flex:1,backgroundColor:'#18181B'}}>
          <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:16,backgroundColor:'#27272A'}}>
            <TouchableOpacity onPress={() => {setShowCourierMap(false); setSelectedOrder(null);}}>
              <Text style={{color:'#EF4444',fontSize:16}}>İptal</Text>
            </TouchableOpacity>
            <Text style={{color:'#FAFAFA',fontSize:18,fontWeight:'600'}}>Kurye Seç</Text>
            <View style={{width:50}} />
          </View>
          
          {Platform.OS !== 'web' && MapView ? (
            <MapView
              style={{flex:1}}
              initialRegion={{
                latitude: 41.0256,
                longitude: 28.6856,
                latitudeDelta: 0.1,
                longitudeDelta: 0.1,
              }}
            >
              {/* Courier markers */}
              {courierLocations.map(loc => (
                Marker && (
                  <Marker
                    key={loc.courier_id}
                    coordinate={{ latitude: loc.lat, longitude: loc.lng }}
                    title={loc.courier_name}
                    description={loc.status === 'available' ? 'Müsait' : 'Meşgul'}
                    pinColor={loc.status === 'available' ? '#10B981' : '#EF4444'}
                    onCalloutPress={() => {
                      if (loc.status === 'available') {
                        assignCourierFromMap(loc.courier_id);
                      } else {
                        Alert.alert('Uyarı', 'Bu kurye şu anda müsait değil');
                      }
                    }}
                  />
                )
              ))}
              
              {/* Show all couriers even without location */}
              {couriers.filter(c => c.status === 'available' && !courierLocations.find(l => l.courier_id === c.id)).map((c, i) => (
                Marker && (
                  <Marker
                    key={c.id}
                    coordinate={{ latitude: 41.0256 + (i * 0.01), longitude: 28.6856 + (i * 0.01) }}
                    title={c.name}
                    description="Konum bilinmiyor - Müsait"
                    pinColor="#F59E0B"
                    onCalloutPress={() => assignCourierFromMap(c.id)}
                  />
                )
              ))}
            </MapView>
          ) : (
            <View style={{flex:1,justifyContent:'center',alignItems:'center'}}>
              <Ionicons name="map-outline" size={64} color="#6B7280" />
              <Text style={{color:'#A1A1AA',marginTop:16}}>Harita yalnızca mobil cihazda çalışır</Text>
            </View>
          )}
          
          <View style={{padding:16,backgroundColor:'#27272A'}}>
            <Text style={{color:'#FAFAFA',textAlign:'center',marginBottom:8}}>
              {selectedOrder?.restaurant_name} siparişi için kurye seçin
            </Text>
            <View style={{flexDirection:'row',gap:8,justifyContent:'center'}}>
              <View style={{flexDirection:'row',alignItems:'center'}}>
                <View style={{width:12,height:12,borderRadius:6,backgroundColor:'#10B981',marginRight:4}} />
                <Text style={{color:'#A1A1AA',fontSize:12}}>Müsait</Text>
              </View>
              <View style={{flexDirection:'row',alignItems:'center'}}>
                <View style={{width:12,height:12,borderRadius:6,backgroundColor:'#F59E0B',marginRight:4}} />
                <Text style={{color:'#A1A1AA',fontSize:12}}>Konum yok</Text>
              </View>
              <View style={{flexDirection:'row',alignItems:'center'}}>
                <View style={{width:12,height:12,borderRadius:6,backgroundColor:'#EF4444',marginRight:4}} />
                <Text style={{color:'#A1A1AA',fontSize:12}}>Meşgul</Text>
              </View>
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
  tabText: { fontSize: 12, color: '#A1A1AA' },
  tabTextActive: { color: '#10B981', fontWeight: '600' },
  content: { padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#FAFAFA', marginBottom: 16 },
  card: { backgroundColor: '#27272A', borderRadius: 12, padding: 16, marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#FAFAFA', marginBottom: 4 },
  cardText: { fontSize: 14, color: '#A1A1AA', marginBottom: 4 },
  priceBox: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, backgroundColor: '#18181B', borderRadius: 8, marginTop: 8 },
  courierBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#10B981', padding: 10, borderRadius: 8, marginTop: 6 },
  input: { backgroundColor: '#18181B', borderRadius: 8, padding: 12, color: '#FAFAFA', marginBottom: 12, borderWidth: 1, borderColor: '#3F3F46' },
  reportHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  periodBtn: { backgroundColor: '#3F3F46', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  statLabel: { fontSize: 14, color: '#A1A1AA' },
  statValue: { fontSize: 16, fontWeight: '600', color: '#FAFAFA' },
});
