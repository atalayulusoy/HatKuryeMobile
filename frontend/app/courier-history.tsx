import CourierNav from '../components/CourierNav';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator, Image } from 'react-native';
import api from '../services/api';
import Colors from '../constants/Colors';
import { useAuth } from '../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';

export default function CourierHistory() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const response = await api.get('/orders', { params: { courier_id: user?.courier_id, status: 'delivered' } });
      setOrders(response.data);
    } catch (error) {
      console.error('Load error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={Colors.dark.primary} />
      </View>
    );
  }

  if (orders.length === 0) {
    return (
      <View style={[styles.container, styles.center]}>
        <Ionicons name="archive-outline" size={64} color={Colors.dark.textSecondary} />
        <Text style={styles.emptyText}>Geçmiş teslimat yok</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadHistory} tintColor={Colors.dark.primary} />}
    >
      <Text style={styles.title}>Geçmiş Teslimatlar ({orders.length})</Text>
      {orders.map((order) => (
        <View key={order.id} style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.restaurant}>{order.restaurant_name}</Text>
            <Ionicons name="checkmark-circle" size={24} color={Colors.dark.success} />
          </View>
          <Text style={styles.address}>
            {order.address.mahalle}, {order.address.sokak}
          </Text>
          <Text style={styles.package}>{order.package_description}</Text>
          {order.delivery_photo && (
            <Image source={{ uri: `data:image/jpeg;base64,${order.delivery_photo}` }} style={styles.photo} />
          )}
          <Text style={styles.date}>{new Date(order.delivered_at).toLocaleString('tr-TR')}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background },
  center: { justifyContent: 'center', alignItems: 'center' },
  content: { padding: 16 },
  title: { fontSize: 28, fontWeight: '700', color: Colors.dark.text, marginBottom: 16 },
  card: { backgroundColor: Colors.dark.card, borderRadius: 12, padding: 16, marginBottom: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  restaurant: { fontSize: 18, fontWeight: '600', color: Colors.dark.text },
  address: { fontSize: 14, color: Colors.dark.textSecondary, marginBottom: 4 },
  package: { fontSize: 14, color: Colors.dark.text, marginBottom: 8 },
  photo: { width: '100%', height: 200, borderRadius: 8, marginBottom: 8 },
  date: { fontSize: 12, color: Colors.dark.textSecondary },
  emptyText: { fontSize: 20, fontWeight: '600', color: Colors.dark.text, marginTop: 16 },
});