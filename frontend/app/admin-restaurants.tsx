import AdminNav from '../components/AdminNav';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity, TextInput, Alert, Modal, SafeAreaView } from 'react-native';
import api from '../services/api';
import Colors from '../constants/Colors';
import { Ionicons } from '@expo/vector-icons';

export default function AdminRestaurants() {
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', username: '', password: '' });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const res = await api.get('/restaurants');
      setRestaurants(res.data);
    } catch (error) {
      console.error('Load error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCreate = async () => {
    if (!form.name || !form.username || !form.password) {
      Alert.alert('Hata', 'Zorunlu alanları doldurun');
      return;
    }
    try {
      await api.post('/restaurants', form);
      Alert.alert('Başarılı', 'Restoran oluşturuldu');
      setShowModal(false);
      setForm({ name: '', phone: '', email: '', address: '', username: '', password: '' });
      loadData();
    } catch (error: any) {
      Alert.alert('Hata', error.response?.data?.detail || 'Oluşturulamadı');
    }
  };

  const handleDelete = async (id: string) => {
    Alert.alert('Onayla', 'Bu restoranı silmek istediğinizden emin misiniz?', [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/restaurants/${id}`);
            Alert.alert('Başarılı', 'Restoran silindi');
            loadData();
          } catch (error) {
            Alert.alert('Hata', 'Silinemedi');
          }
        },
      },
    ]);
  };

  if (loading) return <View style={[styles.container, styles.center]}><ActivityIndicator size="large" color={Colors.dark.primary} /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <AdminNav active="restaurants" />
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadData} tintColor={Colors.dark.primary} />}>
        <View style={styles.header}>
          <Text style={styles.title}>Restoranlar ({restaurants.length})</Text>
          <TouchableOpacity style={styles.addButton} onPress={() => setShowModal(true)}>
            <Ionicons name="add" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>
        {restaurants.map((r) => (
          <View key={r.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{r.name}</Text>
              <TouchableOpacity onPress={() => handleDelete(r.id)}>
                <Ionicons name="trash-outline" size={20} color={Colors.dark.error} />
              </TouchableOpacity>
            </View>
            <Text style={styles.cardText}>{r.phone}</Text>
            <Text style={styles.cardText}>{r.email}</Text>
            <Text style={styles.cardSubtext}>{r.address}</Text>
          </View>
        ))}
      </ScrollView>

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Yeni Restoran</Text>
            <TextInput style={styles.input} placeholder="Restoran Adı *" placeholderTextColor={Colors.dark.textSecondary} value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} />
            <TextInput style={styles.input} placeholder="Telefon" placeholderTextColor={Colors.dark.textSecondary} value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} />
            <TextInput style={styles.input} placeholder="Email" placeholderTextColor={Colors.dark.textSecondary} value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} keyboardType="email-address" autoCapitalize="none" />
            <TextInput style={styles.input} placeholder="Adres" placeholderTextColor={Colors.dark.textSecondary} value={form.address} onChangeText={(v) => setForm({ ...form, address: v })} />
            <TextInput style={styles.input} placeholder="Kullanıcı Adı *" placeholderTextColor={Colors.dark.textSecondary} value={form.username} onChangeText={(v) => setForm({ ...form, username: v })} autoCapitalize="none" />
            <TextInput style={styles.input} placeholder="Şifre *" placeholderTextColor={Colors.dark.textSecondary} value={form.password} onChangeText={(v) => setForm({ ...form, password: v })} secureTextEntry />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={() => { setShowModal(false); setForm({ name: '', phone: '', email: '', address: '', username: '', password: '' }); }}>
                <Text style={styles.buttonText}>İPTAL</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.button, styles.saveButton]} onPress={handleCreate}>
                <Text style={styles.buttonText}>KAYDET</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background },
  center: { justifyContent: 'center', alignItems: 'center' },
  content: { padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '700', color: Colors.dark.text },
  addButton: { backgroundColor: Colors.dark.primary, borderRadius: 12, padding: 12 },
  card: { backgroundColor: Colors.dark.card, borderRadius: 12, padding: 16, marginBottom: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 18, fontWeight: '600', color: Colors.dark.text },
  cardText: { fontSize: 14, color: Colors.dark.textSecondary, marginBottom: 4 },
  cardSubtext: { fontSize: 12, color: Colors.dark.textSecondary, marginTop: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  modal: { backgroundColor: Colors.dark.card, borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 20, fontWeight: '600', color: Colors.dark.text, marginBottom: 16 },
  input: { backgroundColor: Colors.dark.background, borderRadius: 8, padding: 12, fontSize: 16, color: Colors.dark.text, marginBottom: 12, borderWidth: 1, borderColor: Colors.dark.border },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 8 },
  button: { flex: 1, padding: 14, borderRadius: 8, alignItems: 'center' },
  cancelButton: { backgroundColor: '#6B7280' },
  saveButton: { backgroundColor: Colors.dark.primary },
  buttonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});