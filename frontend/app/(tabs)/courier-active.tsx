import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import api from '../../services/api';
import Colors from '../../constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';

export default function CourierActive() {
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    loadActiveOrder();
    const interval = setInterval(loadActiveOrder, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadActiveOrder = async () => {
    try {
      const response = await api.get('/orders', {
        params: { courier_id: user?.courier_id }
      });
      const active = response.data.find((o: any) => 
        o.status === 'assigned' || o.status === 'in_transit'
      );
      setOrder(active || null);
    } catch (error) {
      console.error('Load error:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (status: string) => {
    if (!order) return;
    try {
      await api.put(`/orders/${order.id}/status?status=${status}`);
      Alert.alert('Başarılı', 'Durum güncellendi');
      loadActiveOrder();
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

  if (!order) {
    return (
      <View style={[styles.container, styles.center]}>
        <Ionicons name="bicycle-outline" size={64} color={Colors.dark.textSecondary} />
        <Text style={styles.emptyText}>Aktif sipariş yok</Text>
        <Text style={styles.emptySubtext}>Yeni sipariş atandığında burada görünecek</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Aktif Sipariş</Text>
        <View style={[styles.badge, { backgroundColor: getStatusColor(order.status) }]}>
          <Text style={styles.badgeText}>{getStatusText(order.status)}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Restoran</Text>
          <Text style={styles.sectionValue}>{order.restaurant_name}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Teslimat Adresi</Text>
          <Text style={styles.sectionValue}>
            {order.address.mahalle}, {order.address.sokak}
          </Text>
          <Text style={styles.sectionValue}>
            Bina: {order.address.bina_no}, Daire: {order.address.daire_no}
          </Text>
          {order.address.tarif && (
            <Text style={styles.sectionSubtext}>{order.address.tarif}</Text>
          )}
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Paket Bilgisi</Text>
          <Text style={styles.sectionValue}>{order.package_description}</Text>
        </View>

        {order.recipient_name && (
          <>
            <View style={styles.divider} />
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Alıcı</Text>
              <Text style={styles.sectionValue}>{order.recipient_name}</Text>
              {order.recipient_phone && (
                <Text style={styles.sectionSubtext}>{order.recipient_phone}</Text>
              )}
            </View>
          </>
        )}

        {order.notes && (
          <>
            <View style={styles.divider} />
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Notlar</Text>
              <Text style={styles.sectionValue}>{order.notes}</Text>
            </View>
          </>
        )}
      </View>

      <View style={styles.actions}>
        {order.status === 'assigned' && (
          <TouchableOpacity
            style={[styles.button, { backgroundColor: Colors.dark.primary }]}
            onPress={() => updateStatus('in_transit')}
          >
            <Ionicons name="bicycle" size={20} color="#FFF" />
            <Text style={styles.buttonText}>YOLA ÇIKTIM</Text>
          </TouchableOpacity>
        )}

        {order.status === 'in_transit' && (
          <TouchableOpacity
            style={[styles.button, { backgroundColor: '#10B981' }]}
            onPress={() => updateStatus('delivered')}
          >
            <Ionicons name="checkmark-circle" size={20} color="#FFF" />
            <Text style={styles.buttonText}>TESLİM EDİLDİ</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'assigned': return '#3B82F6';
    case 'in_transit': return '#8B5CF6';
    default: return '#6B7280';
  }
};

const getStatusText = (status: string) => {
  switch (status) {
    case 'assigned': return 'Atandı';
    case 'in_transit': return 'Yolda';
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.dark.text,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  badgeText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  card: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  section: {
    marginVertical: 12,
  },
  sectionTitle: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    marginBottom: 8,
  },
  sectionValue: {
    fontSize: 16,
    color: Colors.dark.text,
    marginBottom: 4,
  },
  sectionSubtext: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.dark.border,
    marginVertical: 8,
  },
  actions: {
    gap: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
  },
  buttonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.dark.text,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
});
