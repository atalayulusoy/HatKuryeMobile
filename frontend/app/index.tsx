import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Image } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_BACKEND_URL + '/api' });

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const router = useRouter();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Hata', 'Email ve şifre gerekli');
      return;
    }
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
      <Image source={require('../assets/images/logo.png')} style={s.logo} />
      <Text style={s.title}>HAT KURYE</Text>
      <Text style={s.subtitle}>Kurye Çağırma Sistemi</Text>
      <TextInput style={s.input} placeholder="Email" placeholderTextColor="#6B7280" value={email} onChangeText={setEmail} autoCapitalize="none" />
      <TextInput style={s.input} placeholder="Şifre" placeholderTextColor="#6B7280" value={password} onChangeText={setPassword} secureTextEntry />
      <TouchableOpacity style={s.btn} onPress={handleLogin}><Text style={s.btnText}>GİRİŞ YAP</Text></TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: '#18181B', justifyContent: 'center', padding: 20 },
  logo: { width: 120, height: 120, alignSelf: 'center', marginBottom: 20 },
  title: { fontSize: 32, fontWeight: '700', color: '#10B981', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#A1A1AA', textAlign: 'center', marginBottom: 40 },
  input: { backgroundColor: '#27272A', borderRadius: 8, padding: 14, color: '#FAFAFA', marginBottom: 12, borderWidth: 1, borderColor: '#3F3F46' },
  btn: { backgroundColor: '#10B981', borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 10 },
  btnText: { color: '#FFF', fontWeight: '600', fontSize: 16 },
});
