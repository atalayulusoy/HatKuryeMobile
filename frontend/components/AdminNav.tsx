import React from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Colors from '../constants/Colors';

export default function AdminNav({ active }: { active: string }) {
  const router = useRouter();

  const logout = async () => {
    await AsyncStorage.clear();
    router.replace('/');
  };

  return (
    <View style={styles.container}>
      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, active === 'dashboard' && styles.tabActive]} onPress={() => router.push('/admin-dashboard')}>
          <Ionicons name="grid-outline" size={20} color={active === 'dashboard' ? Colors.dark.primary : Colors.dark.textSecondary} />
          <Text style={[styles.tabText, active === 'dashboard' && styles.tabTextActive]}>Dashboard</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, active === 'restaurants' && styles.tabActive]} onPress={() => router.push('/admin-restaurants')}>
          <Ionicons name="restaurant-outline" size={20} color={active === 'restaurants' ? Colors.dark.primary : Colors.dark.textSecondary} />
          <Text style={[styles.tabText, active === 'restaurants' && styles.tabTextActive]}>Restoranlar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, active === 'couriers' && styles.tabActive]} onPress={() => router.push('/admin-couriers')}>
          <Ionicons name="bicycle-outline" size={20} color={active === 'couriers' ? Colors.dark.primary : Colors.dark.textSecondary} />
          <Text style={[styles.tabText, active === 'couriers' && styles.tabTextActive]}>Kuryeler</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, active === 'orders' && styles.tabActive]} onPress={() => router.push('/admin-orders')}>
          <Ionicons name="list-outline" size={20} color={active === 'orders' ? Colors.dark.primary : Colors.dark.textSecondary} />
          <Text style={[styles.tabText, active === 'orders' && styles.tabTextActive]}>Siparişler</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Ionicons name="log-out-outline" size={24} color={Colors.dark.text} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', backgroundColor: Colors.dark.card, borderBottomWidth: 1, borderBottomColor: Colors.dark.border, paddingHorizontal: 8, paddingVertical: 8, alignItems: 'center' },
  tabs: { flex: 1, flexDirection: 'row', gap: 4 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 8, paddingHorizontal: 4, borderRadius: 8 },
  tabActive: { backgroundColor: Colors.dark.background },
  tabText: { fontSize: 11, color: Colors.dark.textSecondary },
  tabTextActive: { color: Colors.dark.primary, fontWeight: '600' },
  logoutBtn: { padding: 8 },
});
