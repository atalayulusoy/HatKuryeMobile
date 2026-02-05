// Web Map Component using iframe with Google Maps/OpenStreetMap
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface WebMapProps {
  markers?: Array<{
    id: string;
    name: string;
    lat: number;
    lng: number;
    color?: string;
    status?: string;
  }>;
  center?: { lat: number; lng: number };
  onMarkerPress?: (marker: any) => void;
  selectable?: boolean;
  selectedLocation?: { lat: number; lng: number };
  onLocationSelect?: (location: { lat: number; lng: number }) => void;
}

export default function WebMap({ 
  markers = [], 
  center = { lat: 41.0256, lng: 28.6856 },
  onMarkerPress,
  selectable = false,
  selectedLocation,
  onLocationSelect
}: WebMapProps) {
  
  if (Platform.OS !== 'web') {
    return null; // Use native maps on mobile
  }

  // Generate OpenStreetMap iframe URL with markers
  const generateMapUrl = () => {
    const zoom = 13;
    const baseUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${center.lng - 0.05},${center.lat - 0.05},${center.lng + 0.05},${center.lat + 0.05}&layer=mapnik&marker=${center.lat},${center.lng}`;
    return baseUrl;
  };

  return (
    <View style={styles.container}>
      {/* Map Header */}
      <View style={styles.header}>
        <Ionicons name="map" size={20} color="#10B981" />
        <Text style={styles.headerText}>Harita Görünümü</Text>
      </View>

      {/* Map iframe */}
      <View style={styles.mapContainer}>
        <iframe
          src={generateMapUrl()}
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            borderRadius: 8,
          }}
          title="Map"
        />
      </View>

      {/* Markers List */}
      {markers.length > 0 && (
        <View style={styles.markersList}>
          <Text style={styles.markersTitle}>Konumlar ({markers.length})</Text>
          {markers.map((marker) => (
            <TouchableOpacity 
              key={marker.id}
              style={styles.markerItem}
              onPress={() => onMarkerPress?.(marker)}
            >
              <View style={[styles.markerDot, { backgroundColor: marker.color || '#10B981' }]} />
              <View style={styles.markerInfo}>
                <Text style={styles.markerName}>{marker.name}</Text>
                <Text style={styles.markerCoords}>
                  {marker.lat.toFixed(4)}, {marker.lng.toFixed(4)}
                </Text>
              </View>
              <View style={[
                styles.statusBadge, 
                { backgroundColor: marker.status === 'available' ? '#10B981' : '#EF4444' }
              ]}>
                <Text style={styles.statusText}>
                  {marker.status === 'available' ? 'Müsait' : 'Meşgul'}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Selectable Location */}
      {selectable && selectedLocation && (
        <View style={styles.selectedLocation}>
          <Ionicons name="location" size={18} color="#10B981" />
          <Text style={styles.selectedText}>
            Seçilen: {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#18181B',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#27272A',
    borderBottomWidth: 1,
    borderBottomColor: '#3F3F46',
  },
  headerText: {
    color: '#FAFAFA',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  mapContainer: {
    flex: 1,
    minHeight: 300,
    backgroundColor: '#27272A',
    margin: 8,
    borderRadius: 8,
    overflow: 'hidden',
  },
  markersList: {
    padding: 12,
    backgroundColor: '#27272A',
    margin: 8,
    marginTop: 0,
    borderRadius: 8,
  },
  markersTitle: {
    color: '#A1A1AA',
    fontSize: 12,
    marginBottom: 8,
  },
  markerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#3F3F46',
  },
  markerDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  markerInfo: {
    flex: 1,
  },
  markerName: {
    color: '#FAFAFA',
    fontSize: 14,
    fontWeight: '500',
  },
  markerCoords: {
    color: '#6B7280',
    fontSize: 11,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '600',
  },
  selectedLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: '#27272A',
    margin: 8,
    marginTop: 0,
    borderRadius: 8,
  },
  selectedText: {
    color: '#10B981',
    fontSize: 14,
    marginLeft: 8,
  },
});
