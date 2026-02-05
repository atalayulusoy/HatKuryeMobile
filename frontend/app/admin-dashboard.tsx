import AdminNav from '../components/AdminNav';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator, SafeAreaView } from 'react-native';
import api from '../services/api';
import Colors from '../constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import AdminNav from '../components/AdminNav';

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await api.get('/stats/dashboard');
      setStats(response.data);
    } catch (error) {
      console.error('Stats error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadStats();
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={Colors.dark.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <AdminNav active="dashboard" />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.dark.primary} />}
      >
      <Text style={styles.title}>Dashboard</Text>

      <View style={styles.grid}>
        <View style={[styles.card, { backgroundColor: Colors.dark.primary }]}>
          <Ionicons name="cart-outline" size={32} color="#FFF" />
          <Text style={styles.cardValue}>{stats?.total_orders || 0}</Text>
          <Text style={styles.cardLabel}>Toplam Sipariş</Text>
        </View>

        <View style={[styles.card, { backgroundColor: '#F59E0B' }]}>
          <Ionicons name="time-outline" size={32} color="#FFF" />
          <Text style={styles.cardValue}>{stats?.pending_orders || 0}</Text>
          <Text style={styles.cardLabel}>Bekleyen</Text>
        </View>

        <View style={[styles.card, { backgroundColor: '#3B82F6' }]}>
          <Ionicons name="bicycle-outline" size={32} color="#FFF" />
          <Text style={styles.cardValue}>{stats?.active_orders || 0}</Text>
          <Text style={styles.cardLabel}>Aktif</Text>
        </View>

        <View style={[styles.card, { backgroundColor: '#10B981' }]}>
          <Ionicons name="checkmark-circle-outline" size={32} color="#FFF" />
          <Text style={styles.cardValue}>{stats?.delivered_today || 0}</Text>
          <Text style={styles.cardLabel}>Bugün Teslim</Text>
        </View>

        <View style={[styles.card, { backgroundColor: '#8B5CF6' }]}>
          <Ionicons name="restaurant-outline" size={32} color="#FFF" />
          <Text style={styles.cardValue}>{stats?.total_restaurants || 0}</Text>
          <Text style={styles.cardLabel}>Restoran</Text>
        </View>

        <View style={[styles.card, { backgroundColor: '#EF4444' }]}>
          <Ionicons name="people-outline" size={32} color="#FFF" />
          <Text style={styles.cardValue}>{stats?.active_couriers || 0}</Text>
          <Text style={styles.cardLabel}>Aktif Kurye</Text>
        </View>
      </View>
      </ScrollView>
    </SafeAreaView>
  );
}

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
    marginBottom: 24,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  card: {
    width: '47%',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  cardValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFF',
    marginTop: 12,
  },
  cardLabel: {
    fontSize: 14,
    color: '#FFF',
    marginTop: 4,
    opacity: 0.9,
  },
});