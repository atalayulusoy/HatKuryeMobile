import { useEffect, useRef } from 'react';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, Alert } from 'react-native';
import * as Notifications from 'expo-notifications';
import { 
  registerForPushNotifications, 
  addNotificationReceivedListener, 
  addNotificationResponseReceivedListener 
} from '../services/notifications';

export default function RootLayout() {
  const notificationListener = useRef<any>();
  const responseListener = useRef<any>();

  useEffect(() => {
    // Only register for notifications on mobile
    if (Platform.OS !== 'web') {
      registerForPushNotifications();

      // Listen for notifications when app is foreground
      notificationListener.current = addNotificationReceivedListener(notification => {
        console.log('Notification received:', notification);
        // You can show an in-app alert here
        Alert.alert(
          notification.request.content.title || 'Bildirim',
          notification.request.content.body || ''
        );
      });

      // Listen for notification taps
      responseListener.current = addNotificationResponseReceivedListener(response => {
        console.log('Notification tapped:', response);
        // Handle navigation based on notification data
        const data = response.notification.request.content.data;
        if (data?.order_id) {
          // Navigate to order details
          console.log('Navigate to order:', data.order_id);
        }
      });

      return () => {
        if (notificationListener.current) {
          Notifications.removeNotificationSubscription(notificationListener.current);
        }
        if (responseListener.current) {
          Notifications.removeNotificationSubscription(responseListener.current);
        }
      };
    }
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <Slot />
    </>
  );
}
