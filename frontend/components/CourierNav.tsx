import React from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Colors from '../constants/Colors';

export default function CourierNav({ active }: { active: string }) {
  const router = useRouter();
  const logout = async () => {
    await AsyncStorage.clear();
    router.replace('/');
  };
  return (
    <View style={styles.container}>
      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, active === 'active' && styles.tabActive]} onPress={() => router.push('/courier-active')}>
          <Ionicons name="bicycle-outline" size={20} color={active === 'active' ? Colors.dark.primary : Colors.dark.textSecondary} />
          <Text style={[styles.tabText, active === 'active' && styles.tabTextActive]}>Aktif</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, active === 'history' && styles.tabActive]} onPress={() => router.push('/courier-history')}>
          <Ionicons name="archive-outline" size={20} color={active === 'history' ? Colors.dark.primary : Colors.dark.textSecondary} />
          <Text style={[styles.tabText, active === 'history' && styles.tabTextActive]}>Geçmiş</Text>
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