// Smart Retail POS Types

export interface Product {
  name: string;
  item_name: string;
  item_group?: string;
  standard_rate?: number;
  image?: string;
  cost_price?: number;
  categoryId?: string;
  brandId?: string;
  barcode?: string;
  description?: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string;
  barcode?: string;
  color?: string;
  size?: string;
  material?: string;
  stock_quantity: number;
}

export interface VariantPrice {
  id: string;
  variant_id: string;
  cost_price: number;
  suggested_price: number;
  minimum_price: number;
  target_price?: number;
  maximum_price?: number;
  currency: string;
}

export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  cost_price: number;
  selling_price: number;
  currency: string;
  exchange_rate: number;
}

export type PaymentMethod = 'cash' | 'card' | 'mixed';

export interface Payment {
  method: PaymentMethod;
  amount: number;
  currency: CurrencyCode;
  exchange_rate: number;
  amount_egp: number;
  reference?: string;
}

export interface POSInvoice {
  id?: string;
  invoice_number: string;
  pos_session_id: string;
  salesperson_id: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  customer_nationality?: string;
  items: CartItem[];
  payments: Payment[];
  subtotal_egp: number;
  discount_amount: number;
  total_egp: number;
  total_foreign: number;
  transaction_currency: string;
  exchange_rate: number;
  status: 'completed' | 'voided' | 'returned';
  notes?: string;
  created_at: string;
}

export type UserRole = 'admin' | 'cashier';

export interface User {
  name: string;
  full_name?: string;
  name_ar?: string;
  email?: string;
  role?: UserRole;
}

export interface ExchangeRate {
  id: string;
  from_currency: string;
  to_currency: string;
  rate: number;
  effective_date: string;
}

export type CurrencyCode = 'EGP' | 'EUR' | 'USD' | 'GBP';

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  nationality?: string;
  total_visits: number;
  total_spent_egp: number;
  last_visit: string;
  created_at: string;
}

export interface ProductStock {
  product_name: string;
  quantity: number;
  updated_at: string;
}
