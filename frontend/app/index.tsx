import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_BACKEND_URL + '/api' });

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const router = useRouter();

  const handleLogin = async () => {
    if (!email || !password) return Alert.alert('Hata', 'Email ve şifre gerekli');
    try {
      const res = await api.post('/auth/login', { email, password });
      await AsyncStorage.setItem('token', res.data.access_token);
      await AsyncStorage.setItem('user', JSON.stringify(res.data.user));
      if (res.data.user.role === 'admin') router.replace('/admin');
      else if (res.data.user.role === 'restaurant') router.replace('/restaurant');
      else router.replace('/courier');
    } catch (e) {
      Alert.alert('Hata', 'Giriş başarısız');
    }
  };

  return (
    <View style={s.c}>
      <Text style={s.title}>HAT KURYE</Text>
      <TextInput style={s.input} placeholder="Email" placeholderTextColor="#6B7280" value={email} onChangeText={setEmail} autoCapitalize="none" />
      <TextInput style={s.input} placeholder="Şifre" placeholderTextColor="#6B7280" value={password} onChangeText={setPassword} secureTextEntry />
      <TouchableOpacity style={s.btn} onPress={handleLogin}><Text style={s.btnText}>GİRİŞ YAP</Text></TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: '#18181B', justifyContent: 'center', padding: 20 },
  title: { fontSize: 32, fontWeight: '700', color: '#10B981', textAlign: 'center', marginBottom: 40 },
  input: { backgroundColor: '#27272A', borderRadius: 8, padding: 14, color: '#FAFAFA', marginBottom: 12, borderWidth: 1, borderColor: '#3F3F46' },
  btn: { backgroundColor: '#10B981', borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 10 },
  btnText: { color: '#FFF', fontWeight: '600', fontSize: 16 },
});
