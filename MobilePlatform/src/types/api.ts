export type LocalizedText = {
  en: string;
  hi: string;
};

export type ApiError = {
  code?: string;
  message?: LocalizedText | string;
};

export type ApiResponse<T> = {
  success: boolean;
  data?: T;
  message?: LocalizedText | string;
  error?: ApiError | string;
};

export type User = {
  _id: string;
  email: string;
  name: string;
  phone?: string;
  preferredLanguage?: 'en' | 'hi';
  role?: 'user' | 'admin';
  avatar?: string | null;
  occupation?: Occupation;
  organization?: string;
  addressDetails?: {
    area?: string;
    street?: string;
    landmark?: string;
    pincode?: string;
    nearbyMiningSite?: string;
  };
  homeLocation?: {
    type: 'Point';
    coordinates: [number, number];
  };
  notifications?: {
    enabled?: boolean;
    emergencyAlerts?: boolean;
    weeklyUpdates?: boolean;
    reportUpdates?: boolean;
  };
  subscription?: SubscriptionPlanState;
};

export type Occupation =
  | 'resident'
  | 'builder'
  | 'architect'
  | 'researcher'
  | 'student'
  | 'government'
  | 'mining'
  | 'other';

export type PlanId = 'free' | 'pro' | 'builder';

export type SubscriptionPlanState = {
  plan?: PlanId;
  status?: 'active' | 'pending' | 'cancelled' | 'expired';
  period?: 'monthly' | 'yearly';
  startedAt?: string | null;
  expiresAt?: string | null;
  reportFrequency?: 'off' | 'monthly' | 'weekly';
  amountPaid?: number;
};

export type UpdateProfilePayload = {
  name?: string;
  phone?: string;
  preferredLanguage?: 'en' | 'hi';
  addressDetails?: {
    area?: string;
    street?: string;
    landmark?: string;
    pincode?: string;
  };
  notifications?: {
    enabled?: boolean;
    emergencyAlerts?: boolean;
    weeklyUpdates?: boolean;
    reportUpdates?: boolean;
  };
  avatar?: string | null;
  occupation?: Occupation;
  organization?: string;
  subscription?: { reportFrequency?: 'off' | 'monthly' | 'weekly' };
};

export type NewsItem = {
  id: string;
  title: string;
  snippet: string;
  url: string;
  source: string;
  feed: string;
  category: 'fire' | 'subsidence' | 'rehabilitation' | 'policy' | 'coalfield';
  publishedAt: string | null;
};

export type NewsResponse = {
  items: NewsItem[];
  fetchedAt: string;
  cached?: boolean;
};

export type PlanCatalogEntry = {
  id: PlanId;
  name: LocalizedText;
  tagline: LocalizedText;
  price: { monthly: number; yearly: number };
  audience: LocalizedText;
  features: LocalizedText[];
};

export type PlanCatalog = {
  currency: string;
  configured: boolean;
  plans: PlanCatalogEntry[];
};

export type SubscriptionStatus = SubscriptionPlanState & {
  isPro: boolean;
  planName: LocalizedText;
  planFeatures: LocalizedText[];
  invoiceNo?: string | null;
  lastPaymentAt?: string | null;
  paymentsCount?: number;
};

export type Invoice = {
  invoiceNo: string | null;
  paymentId: string | null;
  paymentLinkId?: string | null;
  provider?: string;
  providerMode?: 'live' | 'test';
  plan: PlanId;
  planName: LocalizedText;
  period: 'monthly' | 'yearly';
  periodStart: string | null;
  periodEnd: string | null;
  amount: number;
  amountFormatted?: string;
  currency: string;
  status: 'paid' | 'refunded' | 'failed';
  method?: string;
  paidAt: string | null;
  receiptUrl: string;
  taxes?: { included: boolean; note: string; gstin: string | null };
};

export type InvoiceList = {
  invoices: Invoice[];
  count: number;
  currency: string;
  taxNote: string;
};

export type CheckoutSession = {
  paymentLinkId: string;
  shortUrl: string;
  amount: number;
  currency: string;
  plan: PlanId;
  period: 'monthly' | 'yearly';
  keyId?: string;
};


export type AuthData = {
  token: string;
  user: User;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type GoogleAuthPayload = {
  token: string;
  provider: 'google' | 'firebase';
};

export type ForgotPasswordPayload = {
  email: string;
};

export type ResetPasswordPayload = {
  email: string;
  otp: string;
  newPassword: string;
};

export type RegisterPayload = {
  email: string;
  password: string;
  name: string;
  phone: string;
  preferredLanguage: 'en' | 'hi';
  addressDetails: {
    area: string;
    street: string;
    landmark?: string;
    pincode?: string;
  };
};
