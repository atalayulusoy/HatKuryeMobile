import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity, TextInput, Alert, Modal } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import api from '../../services/api';
import Colors from '../../constants/Colors';
import { Ionicons } from '@expo/vector-icons';

export default function AdminCouriers() {
  const [couriers, setCouriers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', vehicle_type: 'motorcycle', password: '' });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const res = await api.get('/couriers');
      setCouriers(res.data);
    } catch (error) {
      console.error('Load error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCreate = async () => {
    if (!form.name || !form.phone) {
      Alert.alert('Hata', 'Zorunlu alanları doldurun');
      return;
    }
    try {
      await api.post('/couriers', form);
      Alert.alert('Başarılı', 'Kurye oluşturuldu');
      setShowModal(false);
      setForm({ name: '', phone: '', email: '', vehicle_type: 'motorcycle', password: '' });
      loadData();
    } catch (error: any) {
      Alert.alert('Hata', error.response?.data?.detail || 'Oluşturulamadı');
    }
  };

  const handleDelete = async (id: string) => {
    Alert.alert('Onayla', 'Bu kuryeyi silmek istediğinizden emin misiniz?', [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/couriers/${id}`);
            Alert.alert('Başarılı', 'Kurye silindi');
            loadData();
          } catch (error) {
            Alert.alert('Hata', 'Silinemedi');
          }
        },
      },
    ]);
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      await api.put(`/couriers/${id}`, { status });
      loadData();
    } catch (error) {
      Alert.alert('Hata', 'Durum güncellenemedi');
    }
  };

  if (loading) return <View style={[styles.container, styles.center]}><ActivityIndicator size="large" color={Colors.dark.primary} /></View>;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadData} tintColor={Colors.dark.primary} />}>
        <View style={styles.header}>
          <Text style={styles.title}>Kuryeler ({couriers.length})</Text>
          <TouchableOpacity style={styles.addButton} onPress={() => setShowModal(true)}>
            <Ionicons name="add" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>
        {couriers.map((c) => (
          <View key={c.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{c.name}</Text>
                <Text style={styles.cardText}>{c.phone}</Text>
                {c.email && <Text style={styles.cardSubtext}>{c.email}</Text>}
                <Text style={styles.cardSubtext}>Araç: {c.vehicle_type === 'motorcycle' ? 'Motor' : c.vehicle_type === 'bicycle' ? 'Bisiklet' : 'Araba'}</Text>
                <Text style={styles.cardSubtext}>Teslimat: {c.total_deliveries || 0}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 8 }}>
                <View style={[styles.badge, { backgroundColor: c.status === 'available' ? Colors.dark.primary : c.status === 'busy' ? '#F59E0B' : '#6B7280' }]}>
                  <Text style={styles.badgeText}>{c.status === 'available' ? 'Müsait' : c.status === 'busy' ? 'Meşgul' : 'Çevrimdışı'}</Text>
                </View>
                <TouchableOpacity onPress={() => handleDelete(c.id)}>
                  <Ionicons name="trash-outline" size={20} color={Colors.dark.error} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.statusButtons}>
              <TouchableOpacity style={[styles.statusBtn, c.status === 'available' && styles.statusBtnActive]} onPress={() => updateStatus(c.id, 'available')}>
                <Text style={[styles.statusBtnText, c.status === 'available' && styles.statusBtnTextActive]}>Müsait</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.statusBtn, c.status === 'busy' && styles.statusBtnActive]} onPress={() => updateStatus(c.id, 'busy')}>
                <Text style={[styles.statusBtnText, c.status === 'busy' && styles.statusBtnTextActive]}>Meşgul</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.statusBtn, c.status === 'offline' && styles.statusBtnActive]} onPress={() => updateStatus(c.id, 'offline')}>
                <Text style={[styles.statusBtnText, c.status === 'offline' && styles.statusBtnTextActive]}>Çevrimdışı</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Yeni Kurye</Text>
            <TextInput style={styles.input} placeholder="Kurye Adı *" placeholderTextColor={Colors.dark.textSecondary} value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} />
            <TextInput style={styles.input} placeholder="Telefon *" placeholderTextColor={Colors.dark.textSecondary} value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} keyboardType="phone-pad" />
            <TextInput style={styles.input} placeholder="Email (opsiyonel)" placeholderTextColor={Colors.dark.textSecondary} value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} keyboardType="email-address" autoCapitalize="none" />
            <TextInput style={styles.input} placeholder="Şifre (opsiyonel)" placeholderTextColor={Colors.dark.textSecondary} value={form.password} onChangeText={(v) => setForm({ ...form, password: v })} secureTextEntry />
            <View style={styles.pickerContainer}>
              <Picker selectedValue={form.vehicle_type} onValueChange={(v) => setForm({ ...form, vehicle_type: v })} style={styles.picker} dropdownIconColor={Colors.dark.text}>
                <Picker.Item label="Motor" value="motorcycle" />
                <Picker.Item label="Bisiklet" value="bicycle" />
                <Picker.Item label="Araba" value="car" />
              </Picker>
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={() => { setShowModal(false); setForm({ name: '', phone: '', email: '', vehicle_type: 'motorcycle', password: '' }); }}>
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
  cardHeader: { flexDirection: 'row', marginBottom: 12 },
  cardTitle: { fontSize: 18, fontWeight: '600', color: Colors.dark.text, marginBottom: 4 },
  cardText: { fontSize: 14, color: Colors.dark.textSecondary, marginBottom: 2 },
  cardSubtext: { fontSize: 12, color: Colors.dark.textSecondary, marginTop: 2 },
  badge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#FFF', fontSize: 12, fontWeight: '600' },
  statusButtons: { flexDirection: 'row', gap: 8 },
  statusBtn: { flex: 1, padding: 8, borderRadius: 8, backgroundColor: Colors.dark.background, alignItems: 'center' },
  statusBtnActive: { backgroundColor: Colors.dark.primary },
  statusBtnText: { fontSize: 12, color: Colors.dark.textSecondary },
  statusBtnTextActive: { color: '#FFF', fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  modal: { backgroundColor: Colors.dark.card, borderRadius: 16, padding: 20, maxHeight: '80%' },
  modalTitle: { fontSize: 20, fontWeight: '600', color: Colors.dark.text, marginBottom: 16 },
  input: { backgroundColor: Colors.dark.background, borderRadius: 8, padding: 12, fontSize: 16, color: Colors.dark.text, marginBottom: 12, borderWidth: 1, borderColor: Colors.dark.border },
  pickerContainer: { backgroundColor: Colors.dark.background, borderRadius: 8, marginBottom: 12, borderWidth: 1, borderColor: Colors.dark.border },
  picker: { color: Colors.dark.text },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 8 },
  button: { flex: 1, padding: 14, borderRadius: 8, alignItems: 'center' },
  cancelButton: { backgroundColor: '#6B7280' },
  saveButton: { backgroundColor: Colors.dark.primary },
  buttonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});