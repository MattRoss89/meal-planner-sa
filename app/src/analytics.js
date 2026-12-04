// Anonymous usage events, sent straight to PostHog's capture API (no SDK needed).
// Does nothing until POSTHOG_KEY is set in config.js.
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { POSTHOG_KEY, POSTHOG_HOST } from './config';

let id = null;
async function deviceId() {
  if (id) return id;
  try { id = await AsyncStorage.getItem('tafel-aid'); } catch (e) { /* ignore */ }
  if (!id) { id = 'd_' + Math.random().toString(36).slice(2) + Date.now().toString(36); AsyncStorage.setItem('tafel-aid', id).catch(() => {}); }
  return id;
}

export async function track(event, props = {}) {
  if (!POSTHOG_KEY) return;
  try {
    await fetch(`${POSTHOG_HOST}/capture/`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: POSTHOG_KEY, event, distinct_id: await deviceId(), properties: { ...props, platform: Platform.OS, $process_person_profile: false } }),
    });
  } catch (e) { /* analytics never gets in the way */ }
}
