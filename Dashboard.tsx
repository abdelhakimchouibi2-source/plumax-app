import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://rewjhmtyjyeegxslvufz.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJld2pobXR5anllZWd4c2x2dWZ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkzNzAxMTgsImV4cCI6MjA5NDk0NjExOH0.A1MAM1OeHhThebl9lpu6PV6-DfgvhushcDmoCXrcFuU';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Types for database tables
export interface DbClient {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  ice: string | null;
  phone: string | null;
  email: string | null;
  created_at: string;
}

export interface DbSupplier {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  ice: string | null;
  phone: string | null;
  email: string | null;
  created_at: string;
}

export interface DbSalesInvoice {
  id: string;
  invoice_number: string;
  client_id: string | null;
  client_name: string | null;
  invoice_date: string;
  due_date: string | null;
  items: any[];
  subtotal: number;
  tva_rate: number;
  tva_amount: number;
  total_ttc: number;
  status: string;
  notes: string | null;
  created_at: string;
}

export interface DbPurchaseInvoice {
  id: string;
  invoice_number: string;
  supplier_id: string | null;
  supplier_name: string | null;
  invoice_date: string;
  due_date: string | null;
  items: any[];
  subtotal: number;
  tva_rate: number;
  tva_amount: number;
  total_ttc: number;
  status: string;
  notes: string | null;
  created_at: string;
}
