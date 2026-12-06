import type { LocalizedText } from '@/src/types/api';

/** Risk levels produced by the WebPlatform backend (`riskRoutes.js`). */
export type RiskLevel = 'critical' | 'high' | 'moderate' | 'low' | 'stable' | 'uplifting';

/** `GET /api/risk/statistics` */
export type RiskStatistics = {
  totalZones: number;
  byRiskLevel: {
    critical: number;
    high: number;
    moderate: number;
    low: number;
    stable: number;
  };
  totalAffectedArea: number;
  totalPopulationAtRisk: number;
  maxSubsidenceRate: number;
  avgSubsidenceRate: number;
};

/** Properties of a feature returned by `GET /api/risk/zones` (GeoJSON). */
export type RiskZoneProperties = {
  zoneId: string;
  zoneName: LocalizedText | string;
  riskLevel: RiskLevel;
  riskScore?: number;
  subsidenceRate?: number;
  maxRate?: number;
  cumulativeDisplacement?: number;
  description?: LocalizedText | string;
  color?: string;
  affectedArea?: number;
  estimatedPopulation?: number;
  bccl_area?: string;
  psinsar?: Record<string, unknown>;
};

export type RiskZoneGeometry = {
  type: 'Polygon' | 'MultiPolygon';
  coordinates: number[][][] | number[][][][];
};

export type RiskZoneFeature = {
  type: 'Feature';
  properties: RiskZoneProperties;
  geometry: RiskZoneGeometry;
};

export type RiskZonesMetadata = {
  totalZones: number;
  criticalZones: number;
  highZones: number;
  moderateZones: number;
  lastUpdated: string;
};

export type RiskZonesResponse = {
  type: 'FeatureCollection';
  features: RiskZoneFeature[];
  metadata: RiskZonesMetadata;
};

/** `GET /api/risk/check?lat&lng` */
export type RiskCheckResponse = {
  location: { coordinates: [number, number]; lat: number; lng: number };
  riskAssessment: {
    isInRiskZone: boolean;
    zone?: {
      zoneId: string;
      zoneName: LocalizedText | string;
      riskLevel: RiskLevel;
      riskScore?: number;
    };
    subsidenceData?: {
      averageRate?: number;
      maxRate?: number;
      cumulativeDisplacement?: number;
      dataSource?: string;
      measurementPeriod?: { start?: string; end?: string };
    };
    psinsar?: Record<string, unknown>;
    riskDescription?: LocalizedText | string;
    riskLevel?: RiskLevel;
    riskScore?: number;
    nearestRiskZone?: {
      zoneId: string;
      zoneName: LocalizedText | string;
      riskLevel: RiskLevel;
      distance: number;
      unit: string;
    };
  };
  safetyRecommendations?: LocalizedText | string[] | { en: string[]; hi: string[] };
  nearestSafeZone?: {
    zoneId?: string;
    name?: LocalizedText | string;
    distance?: number;
    unit?: string;
  };

  color?: string;
};

export type EmergencyContact = { name: string; phone: string; role?: string };

/** `GET /api/alerts` */
export type AppAlert = {
  _id?: string;
  alertId: string;
  alertType?: string;
  severity: 'info' | 'warning' | 'critical';
  title: LocalizedText | string;
  message: LocalizedText | string;
  instructions?: LocalizedText | string;
  evacuationAdvised?: boolean;
  validUntil?: string | null;
  issuedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  source?: string;
  targetZones?: string[];
  targetAll?: boolean;
  emergencyContacts?: EmergencyContact[];
};

export type AlertsResponse = {
  alerts: AppAlert[];
  totalActive: number;
};

export type ReportStatus = 'pending' | 'under_review' | 'verified' | 'resolved' | 'rejected';

export type UserReport = {
  reportId: string;
  reportType?: string;
  description?: string;
  urgencyLevel?: 'low' | 'medium' | 'high' | 'critical';
  status: ReportStatus;
  createdAt: string;
  location?: {
    type: 'Point';
    coordinates: [number, number];
    address?: string;
    locality?: string;
    nearestZone?: string | null;
  };
  photos?: { url: string }[];
};

export type ReportsResponse = {
  reports: UserReport[];
  pagination: { currentPage: number; totalPages: number; totalItems: number };
};

/** `GET /api/satellite/history/:zoneId` */
export type ZoneHistoryRecord = {
  processingDate: string;
  dateRange?: { start?: string; end?: string };
  subsidence?: {
    rate?: number;
    cumulative?: number;
    confidence?: number;
    standardDeviation?: number;
  };
  riskAssessment?: {
    level?: RiskLevel;
    score?: number;
    trend?: 'increasing' | 'decreasing' | 'stable' | 'unknown';
  };
  quality?: { dataCompleteness?: number; temporalCoverage?: number };
};

/** `GET /api/satellite/status` */
export type SatelliteStatus = {
  isRunning: boolean;
  nextScheduled: string | null;
  lastCompleted: string | null;
  latestProcessing: {
    processingId: string;
    processingDate: string;
    status: string;
    zonesProcessed: number;
    criticalZones: number;
  } | null;
};
