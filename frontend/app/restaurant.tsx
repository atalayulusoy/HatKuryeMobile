import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, ActivityIndicator } from 'react-native';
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

export default function RestaurantPanel() {
  const [address, setAddress] = useState('');
  const [packageInfo, setPackageInfo] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [user, setUser] = useState(null);
  const router = useRouter();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    const userData = JSON.parse(await AsyncStorage.getItem('user'));
    setUser(userData);
    loadOrders(userData.restaurant_id);
  };

  const loadOrders = async (restaurantId) => {
    try {
      const res = await api.get('/orders', { params: { restaurant_id: restaurantId } });
      setOrders(res.data);
    } catch (e) {
      console.log(e);
    }
  };

  const createOrder = async () => {
    if (!address || !packageInfo) {
      Alert.alert('Hata', 'Adres ve paket bilgisi gerekli');
      return;
    }

    setLoading(true);
    try {
      await api.post('/orders', {
        address: { mahalle: address, sokak: '', bina_no: '', daire_no: '' },
        package_description: packageInfo,
        customer_name: customerName || null,
        customer_phone: customerPhone || null,
        customer_location: { lat: 41.02, lng: 28.68 },
        distance_km: Math.random() * 15 + 2,
      });

      Alert.alert('Başarılı', 'Kurye çağrıldı! Admin siparişinizi alacak.');
      setAddress('');
      setPackageInfo('');
      setCustomerName('');
      setCustomerPhone('');
      if (user) loadOrders(user.restaurant_id);
    } catch (e) {
      Alert.alert('Hata', 'Oluşturulamadı');
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await AsyncStorage.clear();
    router.replace('/');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Restoran Panel</Text>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={24} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Kurye Çağır</Text>

          <Text style={styles.label}>Müşteri Adresi *</Text>
          <TextInput
            style={styles.input}
            placeholder="Mahalle, Sokak, Bina No"
            placeholderTextColor={Colors.sec}
            value={address}
            onChangeText={setAddress}
          />

          <Text style={styles.label}>Paket Bilgisi *</Text>
          <TextInput
            style={styles.input}
            placeholder="2 Pizza, 1 Kola"
            placeholderTextColor={Colors.sec}
            value={packageInfo}
            onChangeText={setPackageInfo}
          />

          <Text style={styles.label}>Müşteri Adı</Text>
          <TextInput
            style={styles.input}
            placeholder="Opsiyonel"
            placeholderTextColor={Colors.sec}
            value={customerName}
            onChangeText={setCustomerName}
          />

          <Text style={styles.label}>Müşteri Telefon</Text>
          <TextInput
            style={styles.input}
            placeholder="Opsiyonel"
            placeholderTextColor={Colors.sec}
            value={customerPhone}
            onChangeText={setCustomerPhone}
            keyboardType="phone-pad"
          />

          <TouchableOpacity
            style={[styles.button, loading && { opacity: 0.6 }]}
            onPress={createOrder}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <>
                <Ionicons name="call" size={20} color="#FFF" />
                <Text style={styles.buttonText}>KURYE ÇAĞIR</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Son Siparişler ({orders.length})</Text>
          {orders.slice(0, 10).map(order => (
            <View key={order.id} style={styles.orderCard}>
              <View style={styles.orderHeader}>
                <Text style={styles.orderAddress}>{order.address?.mahalle}</Text>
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
              <Text style={styles.orderPackage}>{order.package_description}</Text>
              {order.courier_name && (
                <Text style={styles.courierName}>
                  <Ionicons name="bicycle" size={12} color={Colors.primary} /> {order.courier_name}
                </Text>
              )}
            </View>
          ))}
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: Colors.sec,
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: Colors.card,
    borderRadius: 8,
    padding: 14,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 16,
    marginTop: 20,
  },
  buttonText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 16,
  },
  orderCard: {
    backgroundColor: Colors.card,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  orderAddress: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '600',
  },
  orderPackage: {
    fontSize: 13,
    color: Colors.sec,
    marginBottom: 4,
  },
  courierName: {
    fontSize: 12,
    color: Colors.primary,
    marginTop: 4,
  },
});
