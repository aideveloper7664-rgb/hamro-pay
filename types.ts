export interface PaymentLink {
  id: string | number;
  link_id?: string;
  title: string;
  amount: number;
  orders: number;
  total_orders?: number;
  active: boolean;
  is_test?: boolean;
  date: string;
  note?: string;
  payment_url?: string;
  redirectUrl?: string;
  redirect_url?: string | null;
  expiry?: string;
  expires_at?: string | null;
  created_at?: string;
  usageLimit?: number;
  usage_limit?: number | null;
}

export interface Transaction {
  id: string;
  type: 'received';
  ref: string;
  name: string;
  amount: number;
  status: 'Success' | 'Completed' | 'Pending' | 'Failed' | 'Timeout' | 'Cancelled';
  date: string;
}

export interface PaymentRow {
  id: string;
  order_id: string | null;
  link_id: string | null;
  link_title: string | null;
  amount: number;
  net_amount: number | null;
  commission: number | null;
  status: 'success' | 'pending' | 'timeout' | 'cancelled' | 'failed' | string;
  utr: string | null;
  created_at: string;
  paid_at: string | null;
  source?: 'checkout' | 'manual' | string;
}

export interface Notification {
  id: string | number;
  title: string;
  text: string;
  time: string;
  unread: boolean;
}

export interface MerchantProfile {
  name: string;
  email: string;
  phone: string;
  emailReceipts: boolean;
  withdrawalAlerts: boolean;
}

export type PlanType =
  | 'FREE'
  | 'BASIC'
  | 'STARTER'
  | 'GROWTH'
  | 'BUSINESS'
  | 'ADVANCE'
  | 'ELITE';

export interface PlanAccountsLimit {
  fampay: number | null;
  paytm_mid: number | null;
  amazon: number | null;
}

export interface PlanDefinition {
  name: PlanType | string;
  price: number;
  duration_days: number;
  links_per_month: number | null;
  link_expiry_days: number | null;
  max_amount: number | null;
  commission: number;
  webhooks: number | null;
  developer_portal?: boolean;
  api_orders: boolean;
  api_docs: boolean;
  advanced_api: boolean;
  accounts: PlanAccountsLimit;
  custom_pages: boolean;
  qr_theme: boolean;
  branding: boolean;
  multiple_pages: boolean;
  store_orders_per_month?: number | null;
  store_products?: number | null;
  store_custom?: boolean;
}

export interface PlanUsage {
  links_used: number;
  links_limit: number | null;
  webhooks_used: number;
  webhooks_limit: number | null;
  accounts_used: number;
  accounts_limit?: number | null;
}

export interface CurrentPlanState {
  plan: PlanDefinition;
  expires_at: string | null;
  usage: PlanUsage;
}

export interface PlanDurationOption {
  months: number;
  monthly_price: number;
  base_price: number;
  discount_percent: number;
  discount_amount: number;
  final_price: number;
  duration_days: number;
}

export interface StoreConfig {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  logo_url?: string | null;
  contact_phone?: string | null;
  is_active: boolean;
  url: string;
  created_at?: string;
  updated_at?: string;
}

export interface StoreUsage {
  products_used: number;
  products_limit: number | null;
  orders_used?: number;
  orders_limit?: number | null;
}

export interface StoreLimits {
  can_customize: boolean;
  can_hide_branding: boolean;
}

export interface StoreDashboardData {
  store: StoreConfig | null;
  usage: StoreUsage;
  limits?: StoreLimits;
  plan?: PlanDefinition | null;
}

export interface StoreProduct {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  image_url?: string | null;
  stock: number | null;
  delivery_link?: string | null;
  delivery_note?: string | null;
  is_active: boolean;
  created_at?: string;
}

export interface StoreDeliveryItem {
  product_id?: string;
  name: string;
  link: string;
  note?: string | null;
}

export interface StoreOrderItem {
  product_id?: string;
  name: string;
  price: number;
  qty: number;
}

export type StoreOrderStatus = 'pending' | 'paid' | 'expired' | 'cancelled';
export type StoreFulfilmentStatus = 'new' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface StoreOrder {
  order_code: string;
  status: StoreOrderStatus;
  fulfilment: StoreFulfilmentStatus;
  items: StoreOrderItem[];
  deliveries?: StoreDeliveryItem[] | null;
  total: number;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  address?: string | null;
  note?: string | null;
  created_at: string;
  paid_at?: string | null;
}

export interface PublicStoreInfo {
  name: string;
  slug: string;
  description?: string | null;
  logo_url?: string | null;
  contact_phone?: string | null;
  merchant_name?: string | null;
}

export interface PublicStoreProduct {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  image_url?: string | null;
  in_stock: boolean;
  stock: number | null;
  is_digital?: boolean;
}

export interface StoreCustomization {
  preset: string;
  mode: string;
  primary_color: string;
  accent_color: string;
  background_color: string;
  text_color: string;
  card_color: string;
  announcement_color: string;
  font: string;
  radius: string;
  card_style: string;
  button_style: string;
  button_text: string;
  layout: string;
  columns_mobile: number | string;
  header_style: string;
  banner_url: string | null;
  hero_title: string | null;
  hero_subtitle: string | null;
  announcement: string | null;
  sort_default: string;
  show_search: boolean;
  show_sort: boolean;
  show_stock: boolean;
  show_description: boolean;
  hide_branding: boolean;
  whatsapp: string | null;
  instagram: string | null;
  facebook: string | null;
  telegram: string | null;
  website: string | null;
  footer_text: string | null;
  shipping_policy: string | null;
  return_policy: string | null;
  meta_title: string | null;
  meta_description: string | null;
}

export interface StoreCustomizeOptions {
  preset?: string[];
  mode?: string[];
  font?: string[];
  radius?: string[];
  layout?: string[];
  columns_mobile?: Array<number | string>;
  card_style?: string[];
  button_style?: string[];
  header_style?: string[];
  sort_default?: string[];
  [key: string]: Array<string | number> | undefined;
}

export interface StoreCustomizeResponse {
  customization: StoreCustomization;
  defaults: StoreCustomization;
  options: StoreCustomizeOptions;
  text_limits: Record<string, number>;
  can_hide_branding: boolean;
}

export interface PublicStoreData {
  store: PublicStoreInfo;
  products: PublicStoreProduct[];
  customization?: Partial<StoreCustomization> | null;
}

export interface PublicCheckoutResponse {
  order_code: string;
  total: number;
  pay_amount: number;
  payment_url: string;
  expires_at?: string | null;
}

export interface PublicStoreOrderStatus {
  order_code?: string;
  status: StoreOrderStatus | string;
  fulfilment: StoreFulfilmentStatus | string;
  items: StoreOrderItem[];
  deliveries?: StoreDeliveryItem[] | null;
  total: number;
  payment_url?: string | null;
  customer_name?: string | null;
  created_at?: string | null;
  paid_at?: string | null;
}

