import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Platform, Text } from 'react-native';
import api from '../services/api';
import Colors from '../constants/Colors';

export default function CourierMap() {
  const [locations, setLocations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      loadLocations();
      const interval = setInterval(loadLocations, 10000);
      return () => clearInterval(interval);
    }
    setLoading(false);
  }, []);

  const loadLocations = async () => {
    try {
      const response = await api.get('/couriers/locations');
      setLocations(response.data);
    } catch (error) {
      console.error('Location error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.webText}>Harita sadece mobilde çalışır</Text>
        <Text style={styles.webSubtext}>Expo Go ile telefonda görüntüleyin</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={Colors.dark.primary} />
      </View>
    );
  }

  // Dynamic import for native only
  const MapView = require('react-native-maps').default;
  const { Marker, PROVIDER_GOOGLE } = require('react-native-maps');

  const initialRegion = locations.length > 0
    ? { latitude: locations[0].lat, longitude: locations[0].lng, latitudeDelta: 0.1, longitudeDelta: 0.1 }
    : { latitude: 41.0256, longitude: 28.6856, latitudeDelta: 0.1, longitudeDelta: 0.1 };

  return (
    <MapView
      provider={PROVIDER_GOOGLE}
      style={styles.map}
      initialRegion={initialRegion}
      showsUserLocation
      showsMyLocationButton
    >
      {locations.map((loc: any) => (
        <Marker
          key={loc.courier_id}
          coordinate={{ latitude: loc.lat, longitude: loc.lng }}
          title={loc.courier_name}
          description={loc.status}
          pinColor={loc.status === 'available' ? Colors.dark.primary : '#F59E0B'}
        />
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.dark.background },
  map: { flex: 1 },
  webText: { fontSize: 18, color: Colors.dark.text, fontWeight: '600' },
  webSubtext: { fontSize: 14, color: Colors.dark.textSecondary, marginTop: 8 },
});