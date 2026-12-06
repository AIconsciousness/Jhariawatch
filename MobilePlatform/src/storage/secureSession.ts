import * as SecureStore from 'expo-secure-store';

import type { User } from '@/src/types/api';

const TOKEN_KEY = 'jhariawatch.session.token';
const USER_KEY = 'jhariawatch.session.user';

export const secureSession = {
  async save(token: string, user: User) {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  },

  async load() {
    const [token, serializedUser] = await Promise.all([
      SecureStore.getItemAsync(TOKEN_KEY),
      SecureStore.getItemAsync(USER_KEY),
    ]);

    if (!token || !serializedUser) return null;

    try {
      return { token, user: JSON.parse(serializedUser) as User };
    } catch {
      await this.clear();
      return null;
    }
  },

  async clear() {
    await Promise.all([
      SecureStore.deleteItemAsync(TOKEN_KEY),
      SecureStore.deleteItemAsync(USER_KEY),
    ]);
  },
};
