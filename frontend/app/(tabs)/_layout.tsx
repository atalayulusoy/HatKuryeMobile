import { Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useEffect } from 'react';
import { TouchableOpacity } from 'react-native';
import Colors from '../../constants/Colors';

export default function TabLayout() {
  const { user, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!user) {
      router.replace('/');
    }
  }, [user]);

  if (!user) return null;

  // Admin tabs
  if (user.role === 'admin') {
    return (
      <Tabs
        screenOptions={{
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
        }}
      >
        <Tabs.Screen
          name="admin-dashboard"
          options={{
            title: 'Dashboard',
            tabBarIcon: ({ color }) => <Ionicons name="grid-outline" size={24} color={color} />,
          }}
        />
        <Tabs.Screen
          name="admin-orders"
          options={{
            title: 'Siparişler',
            tabBarIcon: ({ color }) => <Ionicons name="list-outline" size={24} color={color} />,
          }}
        />
        <Tabs.Screen
          name="restaurant-order"
          options={{ href: null }}
        />
        <Tabs.Screen
          name="courier-active"
          options={{ href: null }}
        />
      </Tabs>
    );
  }

  // Restaurant tabs
  if (user.role === 'restaurant') {
    return (
      <Tabs
        screenOptions={{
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
        }}
      >
        <Tabs.Screen
          name="restaurant-order"
          options={{
            title: 'Sipariş Oluştur',
            tabBarIcon: ({ color }) => <Ionicons name="add-circle-outline" size={24} color={color} />,
          }}
        />
        <Tabs.Screen
          name="admin-dashboard"
          options={{ href: null }}
        />
        <Tabs.Screen
          name="admin-orders"
          options={{ href: null }}
        />
        <Tabs.Screen
          name="courier-active"
          options={{ href: null }}
        />
      </Tabs>
    );
  }

  // Courier tabs
  if (user.role === 'courier') {
    return (
      <Tabs
        screenOptions={{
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
        }}
      >
        <Tabs.Screen
          name="courier-active"
          options={{
            title: 'Aktif Sipariş',
            tabBarIcon: ({ color }) => <Ionicons name="bicycle-outline" size={24} color={color} />,
          }}
        />
        <Tabs.Screen
          name="admin-dashboard"
          options={{ href: null }}
        />
        <Tabs.Screen
          name="admin-orders"
          options={{ href: null }}
        />
        <Tabs.Screen
          name="restaurant-order"
          options={{ href: null }}
        />
      </Tabs>
    );
  }

  return null;
}