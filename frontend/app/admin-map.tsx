import AdminNav from '../components/AdminNav';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import CourierMap from '../components/CourierMap';
import Colors from '../constants/Colors';

export default function AdminMap() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Kurye Haritası</Text>
      </View>
      <CourierMap />
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background },
  header: { padding: 16, backgroundColor: Colors.dark.card, borderBottomWidth: 1, borderBottomColor: Colors.dark.border },
  title: { fontSize: 20, fontWeight: '600', color: Colors.dark.text },
});
