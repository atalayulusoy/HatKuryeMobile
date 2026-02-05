import React, {useEffect, useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, RefreshControl} from 'react-native';
import {useRouter} from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';
import {Ionicons} from '@expo/vector-icons';

const C = {
  bg: '#18181B',
  card: '#27272A',
  text: '#FAFAFA',
  sec: '#A1A1AA',
  primary: '#10B981',
  border: '#3F3F46'
};

export default function Courier() {
  const [order, setOrder] = useState(null);
  const [history, setHistory] = useState([]);
  const [user, setUser] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    const u = JSON.parse(await AsyncStorage.getItem('user'));
    setUser(u);
    load(u.courier_id);
  };

  const load = async (cid) => {
    try {
      const res = await api.get('/orders', {params: {courier_id: cid}});
      const active = res.data.find(o => o.status === 'assigned' || o.status === 'in_transit');
      setOrder(active || null);
      setHistory(res.data.filter(o => o.status === 'delivered'));
    } catch (e) {
      console.log(e);
    } finally {
      setRefreshing(false);
    }
  };

  const updateStatus = async (status) => {
    try {
      await api.put(`/orders/${order.id}/status?status=${status}`);
      Alert.alert('Başarılı', 'Durum güncellendi');
      if (user) load(user.courier_id);
    } catch (e) {
      Alert.alert('Hata', 'Güncellenemedi');
    }
  };

  const logout = async () => {
    await AsyncStorage.clear();
    router.replace('/');
  };

  return (
    <View style={s.c}>
      <View style={s.h}>
        <Text style={s.t}>Kurye Panel</Text>
        <TouchableOpacity onPress={logout} style={s.logoutBtn}>
          <Ionicons name="log-out-outline" size={24} color={C.primary} />
        </TouchableOpacity>
      </View>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              if (user) load(user.courier_id);
            }}
            tintColor={C.primary}
          />
        }
      >
        {!order ? (
          <View style={s.empty}>
            <Ionicons name="bicycle-outline" size={64} color={C.sec} />
            <Text style={s.emptyText}>Aktif sipariş yok</Text>
            <Text style={s.emptySubtext}>
              Yeni sipariş atandığında burada görünecek
            </Text>
          </View>
        ) : (
          <View style={{padding: 16}}>
            <View style={s.section}>
              <Text style={s.sectionTitle}>Aktif Sipariş</Text>
              <View style={s.card}>
                <Text style={s.cardLabel}>Restoran</Text>
                <Text style={s.cardValue}>{order.restaurant_name}</Text>
                <View style={s.divider} />
                <Text style={s.cardLabel}>Teslimat Adresi</Text>
                <Text style={s.cardValue}>{order.address?.mahalle || 'Adres'}</Text>
                <View style={s.divider} />
                <Text style={s.cardLabel}>Paket</Text>
                <Text style={s.cardValue}>{order.package_description}</Text>
              </View>
              <View style={s.actions}>
                {order.status === 'assigned' && (
                  <TouchableOpacity
                    style={[s.btn, {backgroundColor: C.primary}]}
                    onPress={() => updateStatus('in_transit')}
                  >
                    <Ionicons name="bicycle" size={20} color="#FFF" />
                    <Text style={s.btnText}>YOLA ÇIKTIM</Text>
                  </TouchableOpacity>
                )}
                {order.status === 'in_transit' && (
                  <TouchableOpacity
                    style={[s.btn, {backgroundColor: '#10B981'}]}
                    onPress={() => updateStatus('delivered')}
                  >
                    <Ionicons name="checkmark-circle" size={20} color="#FFF" />
                    <Text style={s.btnText}>TESLİM EDİLDİ</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        )}
        {history.length > 0 && (
          <View style={{padding: 16}}>
            <Text style={s.sectionTitle}>Geçmiş Teslimatlar ({history.length})</Text>
            {history.slice(0, 10).map(o => (
              <View key={o.id} style={s.historyCard}>
                <View style={s.historyHeader}>
                  <Text style={s.historyTitle}>{o.restaurant_name}</Text>
                  <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                </View>
                <Text style={s.historyText}>{o.address?.mahalle}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  c: {flex: 1, backgroundColor: C.bg},
  h: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: C.card,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  t: {fontSize: 20, fontWeight: '700', color: C.text},
  logoutBtn: {padding: 8},
  empty: {flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 80},
  emptyText: {fontSize: 18, fontWeight: '600', color: C.text, marginTop: 16},
  emptySubtext: {fontSize: 14, color: C.sec, marginTop: 8, textAlign: 'center', paddingHorizontal: 32},
  section: {marginBottom: 24},
  sectionTitle: {fontSize: 18, fontWeight: '600', color: C.text, marginBottom: 16},
  card: {backgroundColor: C.card, borderRadius: 12, padding: 16},
  cardLabel: {fontSize: 12, color: C.sec, marginBottom: 4},
  cardValue: {fontSize: 16, fontWeight: '600', color: C.text, marginBottom: 8},
  divider: {height: 1, backgroundColor: C.border, marginVertical: 12},
  actions: {marginTop: 16, gap: 12},
  btn: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, borderRadius: 10},
  btnText: {color: '#FFF', fontSize: 15, fontWeight: '600'},
  historyCard: {backgroundColor: C.card, borderRadius: 8, padding: 12, marginBottom: 8},
  historyHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4},
  historyTitle: {fontSize: 15, fontWeight: '600', color: C.text},
  historyText: {fontSize: 13, color: C.sec},
});
