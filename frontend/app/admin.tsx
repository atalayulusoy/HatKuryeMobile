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

export default function AdminPanel() {
  const [orders, setOrders] = useState([]);
  const [couriers, setCouriers] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [ordersRes, couriersRes] = await Promise.all([
        api.get('/orders'),
        api.get('/couriers'),
      ]);
      setOrders(ordersRes.data);
      setCouriers(couriersRes.data);
    } catch (e) {
      console.log(e);
    } finally {
      setRefreshing(false);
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

  const assignCourier = async (orderId, courierId) => {
    try {
      await api.put(`/orders/${orderId}`, {
        courier_id: courierId,
        status: 'assigned',
      });
      Alert.alert('Başarılı', 'Kurye atandı');
      loadData();
    } catch (e) {
      Alert.alert('Hata', 'Kurye atanamadı');
    }
  };

  const logout = async () => {
    await AsyncStorage.clear();
    router.replace('/');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Admin Panel</Text>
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
              loadData();
            }}
            tintColor={Colors.primary}
          />
        }
      >
        <View style={styles.content}>
          <Text style={styles.sectionTitle}>
            Siparişler ({orders.filter(o => o.status === 'pending').length} Bekliyor)
          </Text>

          {orders.map(order => {
            const distance = order.distance_km || 5;
            const price = calculatePrice(distance);

            return (
              <View key={order.id} style={styles.orderCard}>
                <View style={styles.orderHeader}>
                  <Text style={styles.restaurantName}>{order.restaurant_name}</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          order.status === 'pending'
                            ? '#F59E0B'
                            : order.status === 'assigned'
                            ? '#3B82F6'
                            : order.status === 'in_transit'
                            ? '#8B5CF6'
                            : '#10B981',
                      },
                    ]}
                  >
                    <Text style={styles.statusText}>
                      {order.status === 'pending'
                        ? 'Bekliyor'
                        : order.status === 'assigned'
                        ? 'Atandı'
                        : order.status === 'in_transit'
                        ? 'Yolda'
                        : 'Teslim'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.orderAddress}>{order.address?.mahalle}</Text>
                <Text style={styles.orderPackage}>{order.package_description}</Text>

                <View style={styles.priceBox}>
                  <Text style={styles.priceLabel}>Mesafe: {distance.toFixed(1)} km</Text>
                  <Text style={styles.priceValue}>{price} TL</Text>
                </View>

                {order.status === 'pending' && couriers.filter(c => c.status === 'available').length > 0 && (
                  <View style={styles.courierList}>
                    <Text style={styles.courierListTitle}>Müsait Kuryeler:</Text>
                    {couriers
                      .filter(c => c.status === 'available')
                      .map(courier => (
                        <TouchableOpacity
                          key={courier.id}
                          style={styles.courierBtn}
                          onPress={() => assignCourier(order.id, courier.id)}
                        >
                          <Ionicons name="bicycle" size={16} color="#FFF" />
                          <Text style={styles.courierBtnText}>{courier.name}</Text>
                        </TouchableOpacity>
                      ))}
                  </View>
                )}

                {order.courier_name && (
                  <Text style={styles.assignedCourier}>
                    <Ionicons name="person" size={14} color={Colors.primary} /> {order.courier_name}
                  </Text>
                )}
              </View>
            );
          })}
        </View>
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
  content: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 16,
  },
  orderCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  restaurantName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '600',
  },
  orderAddress: {
    fontSize: 14,
    color: Colors.sec,
    marginBottom: 4,
  },
  orderPackage: {
    fontSize: 14,
    color: Colors.text,
    marginBottom: 12,
  },
  priceBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    padding: 12,
    backgroundColor: Colors.bg,
    borderRadius: 8,
  },
  priceLabel: {
    fontSize: 14,
    color: Colors.sec,
  },
  priceValue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primary,
  },
  courierList: {
    marginTop: 12,
    padding: 12,
    backgroundColor: Colors.bg,
    borderRadius: 8,
  },
  courierListTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
  },
  courierBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    padding: 10,
    borderRadius: 8,
    marginBottom: 6,
  },
  courierBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '500',
  },
  assignedCourier: {
    fontSize: 13,
    color: Colors.primary,
    marginTop: 8,
  },
});
