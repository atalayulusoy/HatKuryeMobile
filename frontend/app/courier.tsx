import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';
import { Ionicons } from '@expo/vector-icons';

const Colors = {
  bg: '#18181B',
  card: '#27272A',
  text: '#FAFAFA',
  sec: '#A1A1AA',
  primary: '#10B981',
  border: '#3F3F46',
};

export default function CourierPanel() {
  const [order, setOrder] = useState(null);
  const [history, setHistory] = useState([]);
  const [user, setUser] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    const userData = JSON.parse(await AsyncStorage.getItem('user'));
    setUser(userData);
    loadOrders(userData.courier_id);
  };

  const loadOrders = async (courierId) => {
    try {
      const res = await api.get('/orders', { params: { courier_id: courierId } });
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
      if (user) loadOrders(user.courier_id);
    } catch (e) {
      Alert.alert('Hata', 'Güncellenemedi');
    }
  };

  const logout = async () => {
    await AsyncStorage.clear();
    router.replace('/');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Kurye Panel</Text>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={24} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              if (user) loadOrders(user.courier_id);
            }}
            tintColor={Colors.primary}
          />
        }
      >
        {!order ? (
          <View style={styles.empty}>
            <Ionicons name="bicycle-outline" size={64} color={Colors.sec} />
            <Text style={styles.emptyText}>Aktif sipariş yok</Text>
            <Text style={styles.emptySubtext}>Yeni sipariş atandığında burada görünecek</Text>
          </View>
        ) : (
          <View style={styles.content}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Aktif Sipariş</Text>
              <View style={styles.card}>
                <Text style={styles.cardLabel}>Restoran</Text>
                <Text style={styles.cardValue}>{order.restaurant_name}</Text>
                <View style={styles.divider} />
                <Text style={styles.cardLabel}>Teslimat Adresi</Text>
                <Text style={styles.cardValue}>{order.address?.mahalle || 'Adres'}</Text>
                <View style={styles.divider} />
                <Text style={styles.cardLabel}>Paket</Text>
                <Text style={styles.cardValue}>{order.package_description}</Text>
              </View>
              <View style={styles.actions}>
                {order.status === 'assigned' && (
                  <TouchableOpacity
                    style={[styles.btn, { backgroundColor: Colors.primary }]}
                    onPress={() => updateStatus('in_transit')}
                  >
                    <Ionicons name="bicycle" size={20} color="#FFF" />
                    <Text style={styles.btnText}>YOLA ÇIKTIM</Text>
                  </TouchableOpacity>
                )}
                {order.status === 'in_transit' && (
                  <TouchableOpacity
                    style={[styles.btn, { backgroundColor: '#10B981' }]}
                    onPress={() => updateStatus('delivered')}
                  >
                    <Ionicons name="checkmark-circle" size={20} color="#FFF" />
                    <Text style={styles.btnText}>TESLİM EDİLDİ</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        )}

        {history.length > 0 && (
          <View style={styles.content}>
            <Text style={styles.sectionTitle}>Geçmiş Teslimatlar ({history.length})</Text>
            {history.slice(0, 10).map(o => (
              <View key={o.id} style={styles.historyCard}>
                <View style={styles.historyHeader}>
                  <Text style={styles.historyTitle}>{o.restaurant_name}</Text>
                  <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                </View>
                <Text style={styles.historyText}>{o.address?.mahalle}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
  },
  logoutBtn: {
    padding: 8,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: Colors.sec,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  content: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 16,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
  },
  cardLabel: {
    fontSize: 12,
    color: Colors.sec,
    marginBottom: 4,
  },
  cardValue: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 12,
  },
  actions: {
    marginTop: 16,
    gap: 12,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 10,
  },
  btnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '600',
  },
  historyCard: {
    backgroundColor: Colors.card,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  historyTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
  historyText: {
    fontSize: 13,
    color: Colors.sec,
  },
});
