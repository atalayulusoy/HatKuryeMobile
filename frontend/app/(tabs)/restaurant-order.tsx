import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import api from '../../services/api';
import Colors from '../../constants/Colors';
import { Picker } from '@react-native-picker/picker';

const MAHALLELER = [
  'Akevler', 'Ardağ', 'Avcılar', 'Bahcesehir 1', 'Bahcesehir 2', 'Birlik', 'Cumhuriyet',
  'Delibahce', 'Esenkent', 'Esenyurt', 'Fatih', 'Firuzköy', 'Güzelyurt', 'Haramidere',
  'Hasanpaşa', 'Hoşdünya', 'İnönü', 'Karanlık', 'Kemer', 'Kentsi

ti', 'Kıracdere',
  'Mehterzıngal', 'Orucreis', 'Pinartepe', 'Saadetdere', 'Talatpaşa', 'Tayünkent',
  'Turgut Reis', 'Türkobağı', 'Yenikent', 'Yenisehir', 'Yenizağanos', 'Zafer',
];

export default function RestaurantOrder() {
  const [mahalle, setMahalle] = useState('');
  const [sokak, setSokak] = useState('');
  const [binaNo, setBinaNo] = useState('');
  const [daireNo, setDaireNo] = useState('');
  const [tarif, setTarif] = useState('');
  const [packageDesc, setPackageDesc] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!mahalle || !sokak || !binaNo || !daireNo || !packageDesc) {
      Alert.alert('Hata', 'Lütfen tüm zorunlu alanları doldurun');
      return;
    }

    setLoading(true);
    try {
      await api.post('/orders', {
        address: {
          mahalle,
          sokak,
          bina_no: binaNo,
          daire_no: daireNo,
          tarif,
        },
        package_description: packageDesc,
        recipient_name: recipientName || null,
        recipient_phone: recipientPhone || null,
        notes: notes || null,
      });

      Alert.alert('Başarılı', 'Sipariş oluşturuldu');
      // Reset form
      setMahalle('');
      setSokak('');
      setBinaNo('');
      setDaireNo('');
      setTarif('');
      setPackageDesc('');
      setRecipientName('');
      setRecipientPhone('');
      setNotes('');
    } catch (error: any) {
      Alert.alert('Hata', error.response?.data?.detail || 'Sipariş oluşturulamadı');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Yeni Sipariş</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Teslimat Adresi</Text>

        <Text style={styles.label}>Mahalle *</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={mahalle}
            onValueChange={setMahalle}
            style={styles.picker}
            dropdownIconColor={Colors.dark.text}
          >
            <Picker.Item label="Mahalle seçin" value="" />
            {MAHALLELER.map((m) => (
              <Picker.Item key={m} label={m} value={m} />
            ))}
          </Picker>
        </View>

        <Text style={styles.label}>Sokak/Bulvar *</Text>
        <TextInput
          style={styles.input}
          value={sokak}
          onChangeText={setSokak}
          placeholder="Örn: Atatürk Caddesi"
          placeholderTextColor={Colors.dark.textSecondary}
        />

        <View style={styles.row}>
          <View style={styles.halfInput}>
            <Text style={styles.label}>Bina No *</Text>
            <TextInput
              style={styles.input}
              value={binaNo}
              onChangeText={setBinaNo}
              placeholder="12"
              placeholderTextColor={Colors.dark.textSecondary}
              keyboardType="default"
            />
          </View>
          <View style={styles.halfInput}>
            <Text style={styles.label}>Daire No *</Text>
            <TextInput
              style={styles.input}
              value={daireNo}
              onChangeText={setDaireNo}
              placeholder="5"
              placeholderTextColor={Colors.dark.textSecondary}
              keyboardType="default"
            />
          </View>
        </View>

        <Text style={styles.label}>Adres Tarifi</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={tarif}
          onChangeText={setTarif}
          placeholder="Opsiyonel adres tarifi"
          placeholderTextColor={Colors.dark.textSecondary}
          multiline
          numberOfLines={2}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Paket Bilgileri</Text>

        <Text style={styles.label}>Paket Açıklaması *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={packageDesc}
          onChangeText={setPackageDesc}
          placeholder="2 Pizza, 1 Kola"
          placeholderTextColor={Colors.dark.textSecondary}
          multiline
          numberOfLines={2}
        />

        <Text style={styles.label}>Alıcı Adı</Text>
        <TextInput
          style={styles.input}
          value={recipientName}
          onChangeText={setRecipientName}
          placeholder="Opsiyonel"
          placeholderTextColor={Colors.dark.textSecondary}
        />

        <Text style={styles.label}>Alıcı Telefon</Text>
        <TextInput
          style={styles.input}
          value={recipientPhone}
          onChangeText={setRecipientPhone}
          placeholder="Opsiyonel"
          placeholderTextColor={Colors.dark.textSecondary}
          keyboardType="phone-pad"
        />

        <Text style={styles.label}>Notlar</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={notes}
          onChangeText={setNotes}
          placeholder="Ek notlar"
          placeholderTextColor={Colors.dark.textSecondary}
          multiline
          numberOfLines={2}
        />
      </View>

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={styles.buttonText}>KURYE ÇAĞIR</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.dark.primary,
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    marginBottom: 8,
  },
  input: {
    backgroundColor: Colors.dark.card,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: Colors.dark.text,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    backgroundColor: Colors.dark.card,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  picker: {
    color: Colors.dark.text,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfInput: {
    flex: 1,
  },
  button: {
    backgroundColor: Colors.dark.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 32,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});