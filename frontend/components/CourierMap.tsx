import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import api from '../services/api';
import Colors from '../constants/Colors';

interface CourierLocation {
  courier_id: string;
  courier_name: string;
  lat: number;
  lng: number;
  status: string;
}

export default function CourierMap() {
  const [locations, setLocations] = useState<CourierLocation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLocations();
    const interval = setInterval(loadLocations, 10000);
    return () => clearInterval(interval);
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

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={Colors.dark.primary} />
      </View>
    );
  }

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
      {locations.map((loc) => (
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
});