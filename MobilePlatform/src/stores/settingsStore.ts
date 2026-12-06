import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

export type Language = 'en' | 'hi';

const LANG_KEY = 'jhariawatch.settings.language';

type SettingsState = {
  language: Language;
  hydrated: boolean;
  setLanguage: (language: Language) => Promise<void>;
  hydrate: () => Promise<void>;
};

export const useSettingsStore = create<SettingsState>((set) => ({
  language: 'en',
  hydrated: false,
  hydrate: async () => {
    try {
      const stored = await AsyncStorage.getItem(LANG_KEY);
      set({ language: stored === 'hi' ? 'hi' : 'en', hydrated: true });
    } catch {
      set({ hydrated: true });
    }
  },
  setLanguage: async (language) => {
    set({ language });
    try {
      await AsyncStorage.setItem(LANG_KEY, language);
    } catch {
      // Language preference is non-critical; keep the in-memory value.
    }
  },
}));
