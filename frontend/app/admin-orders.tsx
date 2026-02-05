import AdminNav from '../components/AdminNav';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import api from '../services/api';
import Colors from '../constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';

export default function AdminOrders() {
  const [orders, setOrders] = useState<any[]>([]);
  const [couriers, setCouriers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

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
    } catch (error) {
      console.error('Load error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const assignCourier = async (orderId: string, courierId: string) => {
    try {
      await api.put(`/orders/${orderId}`, { courier_id: courierId, status: 'assigned' });
      Alert.alert('Başarılı', 'Kurye atandı');
      loadData();
    } catch (error) {
      Alert.alert('Hata', 'Kurye atanamadı');
    }
  };

  const updateStatus = async (orderId: string, status: string) => {
    try {
      await api.put(`/orders/${orderId}`, { status });
      Alert.alert('Başarılı', 'Durum güncellendi');
      loadData();
    } catch (error) {
      Alert.alert('Hata', 'Durum güncellenemedi');
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={Colors.dark.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadData} tintColor={Colors.dark.primary} />}
    >
      <Text style={styles.title}>Siparişler ({orders.length})</Text>

      {orders.map((order) => (
        <View key={order.id} style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.restaurant}>{order.restaurant_name}</Text>
            <View style={[styles.badge, { backgroundColor: getStatusColor(order.status) }]}>
              <Text style={styles.badgeText}>{getStatusText(order.status)}</Text>
            </View>
          </View>

          <Text style={styles.address}>
            {order.address.mahalle}, {order.address.sokak} No:{order.address.bina_no}/{order.address.daire_no}
          </Text>
          <Text style={styles.package}>{order.package_description}</Text>

          {order.status === 'pending' && (
            <View style={styles.courierPicker}>
              <Text style={styles.label}>Kurye Ata:</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={order.courier_id || ''}
                  onValueChange={(value) => value && assignCourier(order.id, value)}
                  style={styles.picker}
                  dropdownIconColor={Colors.dark.text}
                >
                  <Picker.Item label="Kurye seçin" value="" />
                  {couriers.filter(c => c.status === 'available').map((c) => (
                    <Picker.Item key={c.id} label={c.name} value={c.id} />
                  ))}
                </Picker>
              </View>
            </View>
          )}

          {order.courier_name && (
            <View style={styles.courierInfo}>
              <Ionicons name="bicycle" size={16} color={Colors.dark.primary} />
              <Text style={styles.courierName}>{order.courier_name}</Text>
            </View>
          )}

          {order.status === 'assigned' && (
            <TouchableOpacity
              style={styles.button}
              onPress={() => updateStatus(order.id, 'in_transit')}
            >
              <Text style={styles.buttonText}>Yola Çıktı</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'pending': return '#F59E0B';
    case 'assigned': return '#3B82F6';
    case 'in_transit': return '#8B5CF6';
    case 'delivered': return '#10B981';
    default: return '#6B7280';
  }
};

const getStatusText = (status: string) => {
  switch (status) {
    case 'pending': return 'Beklemede';
    case 'assigned': return 'Atandı';
    case 'in_transit': return 'Yolda';
    case 'delivered': return 'Teslim';
    default: return status;
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.dark.text,
    marginBottom: 16,
  },
  card: {
    backgroundColor: Colors.dark.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  restaurant: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.dark.text,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  address: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    marginBottom: 4,
  },
  package: {
    fontSize: 14,
    color: Colors.dark.text,
    marginBottom: 12,
  },
  courierPicker: {
    marginTop: 8,
  },
  label: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    marginBottom: 4,
  },
  pickerContainer: {
    backgroundColor: Colors.dark.background,
    borderRadius: 8,
    overflow: 'hidden',
  },
  picker: {
    color: Colors.dark.text,
  },
  courierInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  courierName: {
    fontSize: 14,
    color: Colors.dark.primary,
    fontWeight: '500',
  },
  button: {
    backgroundColor: Colors.dark.primary,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
});