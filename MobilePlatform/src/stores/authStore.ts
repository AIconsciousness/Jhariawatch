import { create } from 'zustand';

import { api, getApiErrorCode, getApiErrorMessage, setSessionToken } from '@/src/services/api';
import { secureSession } from '@/src/storage/secureSession';
import type {
  ApiResponse,
  AuthData,
  ForgotPasswordPayload,
  GoogleAuthPayload,
  LoginPayload,
  RegisterPayload,
  ResetPasswordPayload,
  UpdateProfilePayload,
  User,
} from '@/src/types/api';

type AuthState = {
  user: User | null;
  token: string | null;
  hydrated: boolean;
  busy: boolean;
  error: string | null;
  errorCode: string | null;
  googleBusy: boolean;
  resetBusy: boolean;
  resetError: string | null;
  profileBusy: boolean;
  hydrate: () => Promise<void>;
  login: (payload: LoginPayload) => Promise<boolean>;
  register: (payload: RegisterPayload) => Promise<boolean>;
  loginWithGoogle: (idToken: string) => Promise<boolean>;
  requestPasswordReset: (payload: ForgotPasswordPayload) => Promise<boolean>;
  resetPassword: (payload: ResetPasswordPayload) => Promise<boolean>;
  clearResetError: () => void;
  completeWithAuthData: (data: AuthData) => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<boolean>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
  setUser: (user: User) => Promise<void>;
  logout: () => Promise<void>;
};


export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  hydrated: false,
  busy: false,
  error: null,
  errorCode: null,
  googleBusy: false,
  resetBusy: false,
  resetError: null,
  profileBusy: false,

  hydrate: async () => {
    const session = await secureSession.load();
    setSessionToken(session?.token ?? null);
    set({
      user: session?.user ?? null,
      token: session?.token ?? null,
      hydrated: true,
    });
  },

  login: async (payload) => {
    set({ busy: true, error: null });
    try {
      const response = await api.post<ApiResponse<AuthData>>('/auth/login', payload);
      if (!response.data.success || !response.data.data) {
        throw new Error('Login failed');
      }
      await get().completeWithAuthData(response.data.data);
      return true;
    } catch (error) {
      set({ busy: false, error: getApiErrorMessage(error, 'Unable to sign in.') });
      return false;
    }
  },

  register: async (payload) => {
    set({ busy: true, error: null, errorCode: null });
    try {
      const response = await api.post<ApiResponse<AuthData>>('/auth/register', payload);
      if (!response.data.success || !response.data.data) {
        throw new Error('Registration failed');
      }
      await get().completeWithAuthData(response.data.data);
      return true;
    } catch (error) {
      set({
        busy: false,
        error: getApiErrorMessage(error, 'Unable to create account.'),
        errorCode: getApiErrorCode(error),
      });
      return false;
    }
  },

  loginWithGoogle: async (idToken) => {
    set({ googleBusy: true, error: null });
    try {
      const payload: GoogleAuthPayload = { token: idToken, provider: 'google' };
      const response = await api.post<ApiResponse<AuthData>>('/auth/google', payload);
      if (!response.data.success || !response.data.data) {
        throw new Error('Google sign-in failed');
      }
      await get().completeWithAuthData(response.data.data);
      set({ googleBusy: false });
      return true;
    } catch (error) {
      set({
        googleBusy: false,
        error: getApiErrorMessage(error, 'Google sign-in could not be completed.'),
      });
      return false;
    }
  },

  requestPasswordReset: async (payload) => {
    set({ resetBusy: true, resetError: null });
    try {
      const response = await api.post<ApiResponse<{ emailSent?: boolean }>>(
        '/auth/forgot-password',
        payload
      );
      if (!response.data.success) {
        throw new Error('Reset code could not be sent');
      }
      set({ resetBusy: false });
      return true;
    } catch (error) {
      set({
        resetBusy: false,
        resetError: getApiErrorMessage(error, 'The reset code could not be sent.'),
      });
      return false;
    }
  },

  resetPassword: async (payload) => {
    set({ resetBusy: true, resetError: null });
    try {
      const response = await api.post<ApiResponse<null>>('/auth/reset-password', payload);
      if (!response.data.success) {
        throw new Error('Password could not be reset');
      }
      set({ resetBusy: false });
      return true;
    } catch (error) {
      set({
        resetBusy: false,
        resetError: getApiErrorMessage(error, 'The password could not be reset.'),
      });
      return false;
    }
  },

  clearResetError: () => set({ resetError: null }),

  completeWithAuthData: async ({ token, user }) => {
    await secureSession.save(token, user);
    setSessionToken(token);
    set({ token, user, busy: false, error: null });
  },

  refreshProfile: async () => {
    const response = await api.get<ApiResponse<{ user: User }>>('/auth/profile');
    if (response.data.data?.user) {
      const currentToken = get().token;
      set({ user: response.data.data.user });
      if (currentToken) {
        await secureSession.save(currentToken, response.data.data.user);
      }
    }
  },

  /**
   * Optimistically merges the patch into the local user, then persists it.
   * A failed request rolls the UI back to the previous snapshot.
   */
  updateProfile: async (payload) => {
    const previous = get().user;
    if (!previous) return false;

    const optimistic: User = {
      ...previous,
      ...(payload.name !== undefined ? { name: payload.name } : {}),
      ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
      ...(payload.avatar !== undefined ? { avatar: payload.avatar } : {}),
      ...(payload.occupation !== undefined ? { occupation: payload.occupation } : {}),
      ...(payload.organization !== undefined ? { organization: payload.organization } : {}),
      addressDetails: { ...(previous.addressDetails ?? {}), ...(payload.addressDetails ?? {}) },
      notifications: { ...(previous.notifications ?? {}), ...(payload.notifications ?? {}) },
    };

    set({ user: optimistic, profileBusy: true, error: null });

    try {
      const response = await api.put<ApiResponse<{ user: User }>>('/auth/profile', payload);
      const saved = response.data.data?.user;
      if (!response.data.success || !saved) throw new Error('Profile update failed');

      await get().setUser(saved);
      set({ profileBusy: false });
      return true;
    } catch (error) {
      const token = get().token;
      set({ user: previous, profileBusy: false, error: getApiErrorMessage(error, 'Could not save.') });
      if (token) await secureSession.save(token, previous);
      return false;
    }
  },

  changePassword: async (currentPassword, newPassword) => {
    set({ profileBusy: true, error: null });
    try {
      const response = await api.post<ApiResponse<null>>('/auth/change-password', {
        currentPassword,
        newPassword,
      });
      if (!response.data.success) throw new Error('Password change failed');
      set({ profileBusy: false });
      return true;
    } catch (error) {
      set({
        profileBusy: false,
        error: getApiErrorMessage(error, 'Could not change the password.'),
      });
      return false;
    }
  },

  setUser: async (user) => {
    const token = get().token;
    set({ user });
    if (token) await secureSession.save(token, user);
  },

  logout: async () => {
    await secureSession.clear();
    setSessionToken(null);
    set({ user: null, token: null, busy: false, error: null });
  },
}));
