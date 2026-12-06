import * as Location from 'expo-location';
import { useCallback, useState } from 'react';

export type DeviceLocation = { lat: number; lng: number; accuracy?: number | null };

export type DeviceLocationStatus = 'idle' | 'locating' | 'ready' | 'denied' | 'error';

/**
 * Single owner of the geolocation permission lifecycle. Permission is requested
 * only when the user taps a control, never on app launch.
 */
export function useDeviceLocation() {
  const [coords, setCoords] = useState<DeviceLocation | null>(null);
  const [status, setStatus] = useState<DeviceLocationStatus>('idle');

  const request = useCallback(async () => {
    setStatus('locating');
    try {
      const existing = await Location.getForegroundPermissionsAsync();
      const permission = existing.granted
        ? existing
        : await Location.requestForegroundPermissionsAsync();

      if (!permission.granted) {
        setStatus('denied');
        return null;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const next: DeviceLocation = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy ?? null,
      };
      setCoords(next);
      setStatus('ready');
      return next;
    } catch {
      setStatus('error');
      return null;
    }
  }, []);

  return { coords, status, request, isBusy: status === 'locating' };
}
