import { useState, useEffect, useRef } from 'react';
import * as Location from 'expo-location';
import api from '../services/api';

export const useLocationTracking = (enabled: boolean = false) => {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let subscription: Location.LocationSubscription | null = null;

    const startTracking = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setError('Konum izni verilmedi');
          return;
        }

        const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
        
        subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 10000,
            distanceInterval: 50,
          },
          (loc) => {
            setLocation(loc);
            // Send to backend
            api.post('/couriers/location', {
              lat: loc.coords.latitude,
              lng: loc.coords.longitude,
              accuracy: loc.coords.accuracy,
              timestamp: new Date(loc.timestamp).toISOString(),
            }).catch(console.error);
          }
        );
      } catch (err) {
        setError('Konum izni alınamadı');
      }
    };

    startTracking();

    return () => {
      if (subscription) subscription.remove();
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [enabled]);

  return { location, error };
};