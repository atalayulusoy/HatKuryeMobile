import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_BACKEND_URL + '/api' });

export async function registerForPushNotifications(): Promise<string | null> {
  let token: string | null = null;

  // Check if physical device
  if (!Device.isDevice) {
    console.log('Push notifications require a physical device');
    return null;
  }

  // Check platform
  if (Platform.OS === 'web') {
    console.log('Push notifications not supported on web');
    return null;
  }

  try {
    // Request permission
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Push notification permission not granted');
      return null;
    }

    // Get Expo push token
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: 'hatkurye', // Match your app.json slug
    });
    token = tokenData.data;
    console.log('Expo Push Token:', token);

    // Configure Android channel
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Varsayılan',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#10B981',
      });
    }

    // Register token with backend
    await registerTokenWithBackend(token);

  } catch (error) {
    console.log('Error getting push token:', error);
  }

  return token;
}

async function registerTokenWithBackend(expoPushToken: string) {
  try {
    const authToken = await AsyncStorage.getItem('token');
    if (!authToken) {
      console.log('No auth token, skipping push token registration');
      return;
    }

    await api.post('/notifications/register', 
      { expo_push_token: expoPushToken },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );
    console.log('Push token registered with backend');
  } catch (error) {
    console.log('Failed to register push token:', error);
  }
}

export function addNotificationReceivedListener(
  callback: (notification: Notifications.Notification) => void
) {
  return Notifications.addNotificationReceivedListener(callback);
}

export function addNotificationResponseReceivedListener(
  callback: (response: Notifications.NotificationResponse) => void
) {
  return Notifications.addNotificationResponseReceivedListener(callback);
}

// Local notification for testing
export async function sendLocalNotification(title: string, body: string, data?: object) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data: data || {},
      sound: true,
    },
    trigger: null, // Immediately
  });
}
