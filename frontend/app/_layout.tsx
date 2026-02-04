import { Stack, Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useEffect } from 'react';
import { TouchableOpacity, Platform } from 'react-native';
import Colors from '../constants/Colors';

export default function RootLayout() {
  const { user, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user) {
      // Navigate to first screen based on role
      if (user.role === 'admin') router.replace('/admin-dashboard');
      else if (user.role === 'restaurant') router.replace('/restaurant-order');
      else if (user.role === 'courier') router.replace('/courier-active');
    }
  }, [user]);

  if (!user) {
    return (
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
      </Stack>
    );
  }

  if (user.role === 'admin') {
    return (
      <Tabs screenOptions={{
        tabBarActiveTintColor: Colors.dark.primary,
        tabBarInactiveTintColor: Colors.dark.textSecondary,
        tabBarStyle: { backgroundColor: Colors.dark.card, borderTopColor: Colors.dark.border },
        headerStyle: { backgroundColor: Colors.dark.card },
        headerTintColor: Colors.dark.text,
        headerRight: () => (
          <TouchableOpacity onPress={logout} style={{ marginRight: 16 }}>
            <Ionicons name="log-out-outline" size={24} color={Colors.dark.text} />
          </TouchableOpacity>
        ),
      }}>
        <Tabs.Screen name="admin-dashboard" options={{ title: 'Dashboard', tabBarIcon: ({ color }) => <Ionicons name="grid-outline" size={24} color={color} /> }} />
        <Tabs.Screen name="admin-restaurants" options={{ title: 'Restoranlar', tabBarIcon: ({ color }) => <Ionicons name="restaurant-outline" size={24} color={color} /> }} />
        <Tabs.Screen name="admin-couriers" options={{ title: 'Kuryeler', tabBarIcon: ({ color }) => <Ionicons name="bicycle-outline" size={24} color={color} /> }} />
        <Tabs.Screen name="admin-orders" options={{ title: 'Siparişler', tabBarIcon: ({ color }) => <Ionicons name="list-outline" size={24} color={color} /> }} />
        <Tabs.Screen name="index" options={{ href: null }} />
        <Tabs.Screen name="admin-map" options={{ href: null }} />
        <Tabs.Screen name="restaurant-order" options={{ href: null }} />
        <Tabs.Screen name="courier-active" options={{ href: null }} />
        <Tabs.Screen name="courier-history" options={{ href: null }} />
      </Tabs>
    );
  }

  if (user.role === 'restaurant') {
    return (
      <Tabs screenOptions={{
        tabBarActiveTintColor: Colors.dark.primary,
        tabBarInactiveTintColor: Colors.dark.textSecondary,
        tabBarStyle: { backgroundColor: Colors.dark.card, borderTopColor: Colors.dark.border },
        headerStyle: { backgroundColor: Colors.dark.card },
        headerTintColor: Colors.dark.text,
        headerRight: () => (
          <TouchableOpacity onPress={logout} style={{ marginRight: 16 }}>
            <Ionicons name="log-out-outline" size={24} color={Colors.dark.text} />
          </TouchableOpacity>
        ),
      }}>
        <Tabs.Screen name="restaurant-order" options={{ title: 'Sipariş Oluştur', tabBarIcon: ({ color }) => <Ionicons name="add-circle-outline" size={24} color={color} /> }} />
        <Tabs.Screen name="index" options={{ href: null }} />
        <Tabs.Screen name="admin-dashboard" options={{ href: null }} />
        <Tabs.Screen name="admin-restaurants" options={{ href: null }} />
        <Tabs.Screen name="admin-couriers" options={{ href: null }} />
        <Tabs.Screen name="admin-orders" options={{ href: null }} />
        <Tabs.Screen name="admin-map" options={{ href: null }} />
        <Tabs.Screen name="courier-active" options={{ href: null }} />
        <Tabs.Screen name="courier-history" options={{ href: null }} />
      </Tabs>
    );
  }

  if (user.role === 'courier') {
    return (
      <Tabs screenOptions={{
        tabBarActiveTintColor: Colors.dark.primary,
        tabBarInactiveTintColor: Colors.dark.textSecondary,
        tabBarStyle: { backgroundColor: Colors.dark.card, borderTopColor: Colors.dark.border },
        headerStyle: { backgroundColor: Colors.dark.card },
        headerTintColor: Colors.dark.text,
        headerRight: () => (
          <TouchableOpacity onPress={logout} style={{ marginRight: 16 }}>
            <Ionicons name="log-out-outline" size={24} color={Colors.dark.text} />
          </TouchableOpacity>
        ),
      }}>
        <Tabs.Screen name="courier-active" options={{ title: 'Aktif', tabBarIcon: ({ color }) => <Ionicons name="bicycle-outline" size={24} color={color} /> }} />
        <Tabs.Screen name="courier-history" options={{ title: 'Geçmiş', tabBarIcon: ({ color }) => <Ionicons name="archive-outline" size={24} color={color} /> }} />
        <Tabs.Screen name="index" options={{ href: null }} />
        <Tabs.Screen name="admin-dashboard" options={{ href: null }} />
        <Tabs.Screen name="admin-restaurants" options={{ href: null }} />
        <Tabs.Screen name="admin-couriers" options={{ href: null }} />
        <Tabs.Screen name="admin-orders" options={{ href: null }} />
        <Tabs.Screen name="admin-map" options={{ href: null }} />
        <Tabs.Screen name="restaurant-order" options={{ href: null }} />
      </Tabs>
    );
  }

  return null;
}
