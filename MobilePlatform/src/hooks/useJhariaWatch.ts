import { useQuery } from '@tanstack/react-query';

import { api } from '@/src/services/api';
import type {
  ApiResponse,
  InvoiceList,
  NewsResponse,
  PlanCatalog,
  SubscriptionStatus,
  User,
} from '@/src/types/api';
import type {
  AlertsResponse,
  ReportsResponse,
  RiskCheckResponse,
  RiskStatistics,
  RiskZonesResponse,
  SatelliteStatus,
  ZoneHistoryRecord,
} from '@/src/types/domain';

/**
 * Read-only data hooks. Every hook maps 1:1 to a documented WebPlatform route:
 *   GET /api/risk/statistics   GET /api/risk/zones      GET /api/risk/check
 *   GET /api/alerts            GET /api/auth/profile    GET /api/satellite/status
 *   GET /api/reports
 * No endpoint is invented here.
 */

export function useRiskStatistics() {
  return useQuery({
    queryKey: ['risk', 'statistics'],
    queryFn: async () => {
      const response = await api.get<ApiResponse<RiskStatistics>>('/risk/statistics');
      return response.data.data;
    },
  });
}

export function useRiskZones() {
  return useQuery({
    queryKey: ['risk', 'zones'],
    queryFn: async () => {
      const response = await api.get<ApiResponse<RiskZonesResponse>>('/risk/zones');
      return response.data.data;
    },
  });
}

export function useAlerts() {
  return useQuery({
    queryKey: ['alerts'],
    queryFn: async () => {
      const response = await api.get<ApiResponse<AlertsResponse>>('/alerts');
      return response.data.data;
    },
  });
}

export function useProfile() {
  return useQuery({
    queryKey: ['auth', 'profile'],
    queryFn: async () => {
      const response = await api.get<ApiResponse<{ user: User }>>('/auth/profile');
      return response.data.data?.user;
    },
  });
}

export function useRiskCheck(coordinates: { lat: number; lng: number } | null) {
  return useQuery({
    queryKey: ['risk', 'check', coordinates?.lat ?? null, coordinates?.lng ?? null],
    enabled: !!coordinates,
    queryFn: async () => {
      const response = await api.get<ApiResponse<RiskCheckResponse>>('/risk/check', {
        params: { lat: coordinates?.lat, lng: coordinates?.lng },
      });
      return response.data.data;
    },
  });
}

export function useMyReports(enabled = true) {
  return useQuery({
    queryKey: ['reports', 'mine'],
    enabled,
    queryFn: async () => {
      const response = await api.get<ApiResponse<ReportsResponse>>('/reports', {
        params: { page: 1, limit: 10 },
      });
      return response.data.data;
    },
  });
}

export function useSatelliteStatus() {
  return useQuery({
    queryKey: ['satellite', 'status'],
    queryFn: async () => {
      const response = await api.get<ApiResponse<SatelliteStatus>>('/satellite/status');
      return response.data.data;
    },
  });
}

/**
 * Measured subsidence history for one zone. Returns an empty array when the
 * backend has no processing runs yet, so callers must handle the empty state.
 */
export function useZoneHistory(zoneId: string | null, limit = 12) {
  return useQuery({
    queryKey: ['satellite', 'history', zoneId, limit],
    enabled: !!zoneId,
    queryFn: async () => {
      const response = await api.get<ApiResponse<ZoneHistoryRecord[]>>(
        `/satellite/history/${zoneId}`,
        { params: { limit } }
      );
      return response.data.data ?? [];
    },
  });
}

/**
 * Jharia-specific news, proxied and cached by `GET /api/news`. The endpoint
 * aggregates public RSS feeds, so an empty array is a valid "nothing today".
 */
export function useNews(limit = 10) {
  return useQuery({
    queryKey: ['news', limit],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const response = await api.get<ApiResponse<NewsResponse>>('/news', { params: { limit } });
      return response.data.data;
    },
  });
}

/** Public price list — works before the user subscribes. */
export function usePlanCatalog() {
  return useQuery({
    queryKey: ['subscription', 'plans'],
    staleTime: 30 * 60 * 1000,
    queryFn: async () => {
      const response = await api.get<ApiResponse<PlanCatalog>>('/subscription/plans');
      return response.data.data;
    },
  });
}

/** The signed-in user's membership. `configured` tells the UI if Razorpay is live. */
export function useSubscriptionStatus(enabled = true) {
  return useQuery({
    queryKey: ['subscription', 'status'],
    enabled,
    queryFn: async () => {
      const response = await api.get<
        ApiResponse<{ subscription: SubscriptionStatus; configured: boolean }>
      >('/subscription/status');
      return response.data.data;
    },
  });
}

/** Paid invoices / receipts of the signed-in user (newest first). */
export function useInvoices(enabled = true) {
  return useQuery({
    queryKey: ['subscription', 'invoices'],
    enabled,
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const response = await api.get<ApiResponse<InvoiceList>>('/subscription/invoices');
      return response.data.data;
    },
  });
}


