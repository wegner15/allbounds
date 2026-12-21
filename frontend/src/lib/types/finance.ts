export interface Currency {
  id: number;
  code: string;
  name: string;
  symbol: string;
  exchange_rate_to_usd: number;
  is_base_currency: boolean;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface BankAccount {
  bank_name: string;
  account_name: string;
  account_number: string;
  branch?: string;
  swift_bic?: string;
  currency: string;
  bank_address?: string;
  is_primary?: boolean;
}

export interface MobileMoneyAccount {
  network: string;
  merchant_number: string;
  account_name: string;
  currency?: string;
  is_primary?: boolean;
}

export interface FinanceCategoryOption {
  id: string;
  label: string;
  description?: string;
  is_default?: boolean;
}

export interface CompanyFinanceSettings {
  id: number;
  company_name: string;
  legal_company_name: string;
  tagline: string;
  physical_address?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  tin_number?: string;
  company_registration_number?: string;
  vat_number?: string;
  bank_accounts: BankAccount[];
  mobile_money_accounts: MobileMoneyAccount[];
  card_payment_info?: string;
  invoice_categories?: FinanceCategoryOption[];
  supplier_categories?: FinanceCategoryOption[];
  default_invoice_notes?: string;
  default_invoice_terms?: string;
  default_receipt_notice?: string;
  default_voucher_supplier_instructions?: string;
  default_voucher_client_instructions?: string;
  default_voucher_terms?: string;
}

export interface ClientDetails {
  full_name?: string;
  name?: string;
  email?: string;
  telephone?: string;
  phone?: string;
  address?: string;
  country?: string;
  company_name?: string;
  company?: string;
  contact_person?: string;
  tin_vat?: string;
  purchase_order_number?: string;
  [key: string]: any;
}

export interface TripSummary {
  lead_traveller?: string;
  destinations?: string;
  travel_type?: string;
  travel_start_date?: string | null;
  travel_end_date?: string | null;
  adults?: number;
  children?: number;
  infants?: number;
  duration_days?: number | null;
  duration_nights?: number | null;
  accommodation_category?: string;
  meal_plan?: string;
  transportation_type?: string;
  tour_package_name?: string;
}

export interface FlightSegment {
  airline: string;        // e.g. "KQ"
  flight_number: string;  // e.g. "411"
  date: string;           // e.g. "28NOV"
  origin: string;         // e.g. "EBB"
  destination: string;    // e.g. "NBO"
  departure_time: string; // e.g. "0935"
  arrival_time: string;   // e.g. "1050"
  day?: string;           // e.g. "SA"
}

export interface FlightDetails {
  pnr?: string;
  notes?: string;
  segments: FlightSegment[];
}

export interface SupplierExpenseItem {
  id?: string;
  category?: string;
  supplier_id?: number | null;
  supplier_name?: string;
  narration?: string;
  quantity: number;
  net_price: number;
  markup: number;
  tax: number;
  total: number;
  amount?: number;
}

export interface InvoiceLineItem {
  id?: number;
  invoice_id?: number;
  category: 'accommodation' | 'transportation' | 'activities' | 'flights' | 'other' | string;
  title: string;
  description?: string;
  travel_date?: string | null;
  quantity: number;
  unit_price: number;
  discount: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  cost_price?: number;
  supplier_id?: number | null;
  cost_narration?: string;
  supplier_expenses?: SupplierExpenseItem[];
  metadata_json?: Record<string, any>;
  sort_order?: number;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  booking_id?: number | null;
  client_id?: number | null;
  quote_number?: string;
  invoice_status: 'draft' | 'issued' | 'partially_paid' | 'paid' | 'overdue' | 'cancelled';
  invoice_date: string;
  booking_date?: string | null;
  due_date: string;
  currency: string;
  exchange_rate_to_usd: number;
  consultant_id?: number | null;
  consultant_name?: string;
  payment_terms?: string;
  client_type: 'individual' | 'corporate';
  client_details: ClientDetails;
  trip_summary: TripSummary;
  flight_details?: FlightDetails | null;
  subtotal: number;
  discount_amount: number;
  promotional_discount: number;
  taxable_amount: number;
  vat_amount: number;
  other_taxes_amount: number;
  service_fee: number;
  booking_fee: number;
  payment_processing_fee: number;
  total_amount: number;
  amount_paid: number;
  credit_applied: number;
  balance_due: number;
  payment_methods_snapshot?: {
    bank_accounts?: BankAccount[];
    mobile_money_accounts?: MobileMoneyAccount[];
    card_payment_info?: string;
  };
  notes?: string;
  terms_and_conditions?: string;
  verification_token: string;
  created_at?: string;
  updated_at?: string;
  line_items: InvoiceLineItem[];
  receipts: PaymentReceipt[];
}

export interface InvoiceCreateRequest {
  invoice_number?: string;
  booking_id?: number | null;
  client_id?: number | null;
  quote_number?: string;
  invoice_status?: string;
  invoice_date: string;
  booking_date?: string | null;
  due_date: string;
  currency: string;
  exchange_rate_to_usd?: number;
  consultant_id?: number | null;
  consultant_name?: string;
  payment_terms?: string;
  client_type: 'individual' | 'corporate';
  client_details: ClientDetails;
  trip_summary: TripSummary;
  flight_details?: FlightDetails | null;
  subtotal: number;
  discount_amount: number;
  promotional_discount: number;
  taxable_amount: number;
  vat_amount: number;
  other_taxes_amount: number;
  service_fee: number;
  booking_fee: number;
  payment_processing_fee: number;
  total_amount: number;
  credit_applied: number;
  payment_methods_snapshot?: any;
  notes?: string;
  terms_and_conditions?: string;
  line_items: InvoiceLineItem[];
}

export type InvoiceUpdateRequest = Partial<InvoiceCreateRequest>;

export interface PaymentAllocation {
  description?: string;
  invoice_amount?: number;
  previously_paid?: number;
  this_payment?: number;
  balance?: number;
  total_paid?: number;
}

export interface PaymentReceipt {
  id: number;
  receipt_number: string;
  invoice_id: number;
  booking_id?: number | null;
  payment_reference: string;
  receipt_date: string;
  payment_date: string;
  amount_received: number;
  amount_in_words: string;
  currency: string;
  exchange_rate_to_usd: number;
  payment_method: 'bank_transfer' | 'mobile_money' | 'card' | 'cash' | 'eft' | 'cheque' | 'other' | string;
  payment_provider?: string;
  payment_status: 'completed' | 'cleared' | 'reversed' | string;
  received_from: ClientDetails;
  payment_allocation: PaymentAllocation;
  verification_code: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export interface PaymentReceiptCreateRequest {
  receipt_number?: string;
  invoice_id: number;
  booking_id?: number | null;
  payment_reference: string;
  receipt_date: string;
  payment_date: string;
  amount_received: number;
  amount_in_words?: string;
  currency?: string;
  exchange_rate_to_usd?: number;
  payment_method: string;
  payment_provider?: string;
  payment_status?: string;
  received_from?: ClientDetails;
  notes?: string;
}

export interface PaymentReceiptUpdateRequest {
  receipt_date?: string;
  payment_date?: string;
  payment_reference?: string;
  payment_method?: string;
  payment_provider?: string;
  payment_status?: string;
  notes?: string;
}

export interface SupplierDetails {
  supplier_name: string;
  company_name?: string;
  hotel_name?: string;
  contact_person?: string;
  reservation_email?: string;
  telephone?: string;
  address?: string;
  supplier_confirmation_number?: string;
}

export interface TravellerDetails {
  lead_traveller: string;
  travellers_list: string[];
  adults: number;
  children: number;
  children_ages?: (number | null)[];
  infants?: number;
  nationality?: string;
  passport_info?: string;
  country_of_origin?: string;
}

export interface SpecialRequestItem {
  request: string;
  status: 'confirmed' | 'subject_to_availability' | 'requested';
}

export interface TravelVoucher {
  id: number;
  voucher_number: string;
  booking_id?: number | null;
  invoice_id?: number | null;
  confirmation_number?: string;
  version: number;
  voucher_status: 'confirmed' | 'pending' | 'amended' | 'cancelled' | string;
  voucher_type: 'accommodation' | 'transportation' | 'activity' | 'safari' | 'flight' | 'general' | string;
  issue_date: string;
  issued_by_id?: number | null;
  issued_by_name?: string;
  supplier_details: SupplierDetails;
  traveller_details: TravellerDetails;
  service_details: Record<string, any>;
  supplier_instructions?: string;
  client_instructions?: string;
  inclusions: string[];
  exclusions: string[];
  special_requests: SpecialRequestItem[];
  emergency_contacts?: Record<string, string>;
  voucher_terms?: string;
  verification_code: string;
  created_at?: string;
  updated_at?: string;
}

export interface TravelVoucherCreateRequest {
  voucher_number?: string;
  booking_id?: number | null;
  invoice_id?: number | null;
  confirmation_number?: string;
  version?: number;
  voucher_status?: string;
  voucher_type: string;
  issue_date: string;
  supplier_details: SupplierDetails;
  traveller_details: TravellerDetails;
  service_details: Record<string, any>;
  supplier_instructions?: string;
  client_instructions?: string;
  inclusions?: string[];
  exclusions?: string[];
  special_requests?: SpecialRequestItem[];
  emergency_contacts?: Record<string, string>;
  voucher_terms?: string;
}

export interface TravelVoucherUpdateRequest extends Partial<TravelVoucherCreateRequest> {
  bump_version?: boolean;
}

export interface FinanceDashboardStats {
  total_invoiced_usd: number;
  total_collected_usd: number;
  total_outstanding_usd: number;
  overdue_invoices_count: number;
  pending_vouchers_count: number;
  invoices_by_status: Record<string, number>;
  recent_receipts: PaymentReceipt[];
  recent_invoices: Invoice[];
}

export interface PublicVoucherVerificationResponse {
  is_valid: boolean;
  voucher_number: string;
  booking_number?: string;
  version: number;
  voucher_status: string;
  voucher_type: string;
  issue_date: string;
  supplier_name: string;
  lead_traveller: string;
  passenger_count: number;
  service_summary: string;
  service_dates: string;
  verification_timestamp: string;
}

export interface PublicReceiptVerificationResponse {
  is_valid: boolean;
  receipt_number: string;
  invoice_number?: string;
  booking_number?: string;
  receipt_date: string;
  amount_received: number;
  currency: string;
  payment_method: string;
  payment_status: string;
  payer_name: string;
  verification_timestamp: string;
}

// ==========================================
// CLIENT CRM TYPES
// ==========================================

export interface Client {
  id: number;
  client_type: 'individual' | 'corporate';
  first_name?: string;
  last_name?: string;
  company_name?: string;
  contact_person?: string;
  email: string;
  phone?: string;
  alt_phone?: string;
  country_of_origin?: string;
  address?: string;
  city?: string;
  postal_code?: string;
  tin_number?: string;
  vat_number?: string;
  passport_number?: string;
  nationality?: string;
  dietary_requirements?: string;
  special_notes?: string;
  is_active: boolean;
  display_name: string;
  total_invoiced_usd: number;
  total_paid_usd: number;
  outstanding_balance_usd: number;
  invoices_count: number;
  bookings_count: number;
  created_at?: string;
  updated_at?: string;
}

export interface StatementTransaction {
  date: string;
  type: 'INVOICE' | 'PAYMENT';
  reference_number: string;
  description: string;
  currency: string;
  debit: number;
  credit: number;
  running_balance: number;
}

export interface ClientStatement {
  client: Client;
  statement_date: string;
  start_date?: string;
  end_date?: string;
  opening_balance: number;
  total_billed: number;
  total_paid: number;
  closing_balance: number;
  transactions: StatementTransaction[];
}

// ==========================================
// SUPPLIERS & PAYABLES TYPES
// ==========================================

export interface Supplier {
  id: number;
  name: string;
  supplier_code: string;
  category: 'lodge_hotel' | 'safari_operator' | 'transporter' | 'airline' | 'park_authority' | 'guide' | 'other' | string;
  contact_person?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  physical_address?: string;
  country?: string;
  currency: string;
  tax_pin_number?: string;
  bank_details?: Record<string, any>;
  mobile_money_details?: Record<string, any>;
  payment_terms?: string;
  rating?: number;
  notes?: string;
  is_active: boolean;
  total_billed_usd: number;
  total_paid_usd: number;
  balance_payable_usd: number;
  pending_bills_count: number;
  created_at?: string;
  updated_at?: string;
}

export interface SupplierPayment {
  id: number;
  payment_number: string;
  supplier_bill_id: number;
  supplier_id: number;
  payment_date: string;
  amount_paid: number;
  currency: string;
  exchange_rate_to_usd: number;
  payment_method: string;
  reference_code: string;
  disbursed_from_account?: string;
  notes?: string;
  created_at?: string;
}

export interface SupplierBill {
  id: number;
  bill_number: string;
  supplier_reference?: string;
  supplier_id: number;
  supplier_name?: string;
  booking_id?: number;
  invoice_id?: number;
  bill_date: string;
  due_date: string;
  service_date?: string;
  currency: string;
  exchange_rate_to_usd: number;
  amount_billed: number;
  amount_paid: number;
  balance_payable: number;
  status: 'pending' | 'partially_paid' | 'paid' | 'overdue' | 'cancelled';
  category: string;
  description?: string;
  notes?: string;
  attachment_url?: string;
  created_at?: string;
  updated_at?: string;
  payments: SupplierPayment[];
}

export interface SupplierLedgerTransaction {
  date: string;
  type: 'BILL' | 'PAYMENT';
  reference_number: string;
  supplier_reference?: string;
  description: string;
  currency: string;
  bill_amount: number;
  paid_amount: number;
  running_payable: number;
}

export interface SupplierLedger {
  supplier: Supplier;
  statement_date: string;
  start_date?: string;
  end_date?: string;
  total_billed: number;
  total_paid: number;
  closing_payable: number;
  transactions: SupplierLedgerTransaction[];
}

// ==========================================
// FINANCIAL REPORTS TYPES
// ==========================================
// FINANCIAL REPORTS TYPES
// ==========================================

export type ReportGranularity = 'day' | 'week' | 'month' | 'quarter';

export interface AmountByLabel {
  label: string;
  count: number;
  amount_usd: number;
  percentage: number;
}

export interface SalesComparison {
  previous_start_date: string;
  previous_end_date: string;
  previous_invoiced_usd: number;
  previous_collected_usd: number;
  previous_invoices_count: number;
  invoiced_change_percent?: number | null;
  collected_change_percent?: number | null;
  invoices_count_change_percent?: number | null;
}

export interface SalesReport {
  start_date?: string;
  end_date?: string;
  granularity?: ReportGranularity;
  include_drafts?: boolean;
  total_gross_usd?: number;
  total_discount_usd?: number;
  total_invoiced_usd: number;
  total_collected_usd: number;
  total_outstanding_usd: number;
  collection_rate_percent?: number;
  invoices_count: number;
  average_order_value_usd: number;
  comparison?: SalesComparison | null;
  period_breakdown: {
    period: string;
    period_label?: string;
    period_start?: string;
    invoices_count: number;
    gross_revenue_usd: number;
    discount_usd: number;
    net_revenue_usd: number;
    collected_usd: number;
    outstanding_usd: number;
  }[];
  destination_breakdown: {
    destination: string;
    bookings_count: number;
    total_sales_usd: number;
    percentage_of_total: number;
  }[];
  consultant_breakdown: {
    consultant_name: string;
    invoices_count: number;
    total_sales_usd: number;
    collected_usd?: number;
    outstanding_usd?: number;
    percentage_of_total?: number;
  }[];
  status_breakdown?: AmountByLabel[];
}

export interface AgingBucket {
  key?: string;
  bucket_label: string;
  count: number;
  total_amount_usd: number;
  percentage: number;
}

export interface AgingPartyRow {
  party_id?: number | null;
  party_name: string;
  documents_count: number;
  current_usd: number;
  d1_30_usd: number;
  d31_60_usd: number;
  d61_90_usd: number;
  d90_plus_usd: number;
  total_usd: number;
  oldest_days_overdue: number;
}

export interface ReceivablesAgingReport {
  as_of_date: string;
  total_receivable_usd: number;
  total_overdue_usd?: number;
  overdue_percent?: number;
  documents_count?: number;
  weighted_avg_days_overdue?: number;
  buckets: AgingBucket[];
  by_party?: AgingPartyRow[];
  overdue_invoices: {
    invoice_id: number;
    invoice_number: string;
    client_id?: number | null;
    client_name: string;
    invoice_date: string;
    due_date: string;
    days_overdue: number;
    bucket?: string;
    currency: string;
    total_amount: number;
    amount_paid: number;
    balance_due: number;
    balance_due_usd: number;
    status: string;
  }[];
}

export interface PayablesAgingReport {
  as_of_date: string;
  total_payable_usd: number;
  total_overdue_usd?: number;
  overdue_percent?: number;
  documents_count?: number;
  weighted_avg_days_overdue?: number;
  due_next_7_days_usd?: number;
  due_next_30_days_usd?: number;
  buckets: AgingBucket[];
  by_party?: AgingPartyRow[];
  pending_bills: {
    bill_id: number;
    bill_number: string;
    supplier_id?: number | null;
    supplier_name: string;
    bill_date: string;
    due_date: string;
    days_overdue: number;
    bucket?: string;
    currency: string;
    amount_billed: number;
    amount_paid: number;
    balance_payable: number;
    balance_payable_usd: number;
    status: string;
  }[];
}

export interface ProfitabilityItem {
  booking_id?: number;
  invoice_id: number;
  invoice_number: string;
  invoice_date?: string;
  client_name: string;
  consultant_name?: string;
  service_description: string;
  destination?: string;
  cost_source?: string;
  revenue_usd: number;
  cost_usd: number;
  gross_profit_usd: number;
  gross_margin_percent: number;
}

export interface ProfitabilityGroupItem {
  label: string;
  invoices_count: number;
  revenue_usd: number;
  cost_usd: number;
  gross_profit_usd: number;
  gross_margin_percent: number;
}

export interface ProfitabilityReport {
  start_date?: string;
  end_date?: string;
  include_drafts?: boolean;
  total_revenue_usd: number;
  total_cost_usd: number;
  total_gross_profit_usd: number;
  average_margin_percent: number;
  invoices_count?: number;
  loss_making_count?: number;
  missing_cost_count?: number;
  by_destination?: ProfitabilityGroupItem[];
  by_consultant?: ProfitabilityGroupItem[];
  items: ProfitabilityItem[];
}

export interface CashFlowDailyItem {
  date: string;
  period?: string;
  period_label?: string;
  inflow_usd: number;
  outflow_usd: number;
  net_usd: number;
  cumulative_net_usd?: number;
  receipts_count?: number;
  payments_count?: number;
}

export interface CashFlowReport {
  start_date?: string;
  end_date?: string;
  granularity?: ReportGranularity;
  total_inflow_usd: number;
  total_outflow_usd: number;
  net_cash_flow_usd: number;
  receipts_count?: number;
  payments_count?: number;
  inflows_by_method: Record<string, number>;
  outflows_by_method: Record<string, number>;
  inflows_by_client?: AmountByLabel[];
  outflows_by_supplier?: AmountByLabel[];
  daily_timeline: CashFlowDailyItem[];
}

export interface ExecutiveSummaryReport {
  start_date: string;
  end_date: string;
  as_of_date: string;
  granularity: ReportGranularity;
  invoiced_usd: number;
  invoices_count: number;
  average_order_value_usd: number;
  invoiced_change_percent?: number | null;
  gross_profit_usd: number;
  gross_margin_percent: number;
  cash_in_usd: number;
  cash_out_usd: number;
  net_cash_usd: number;
  receivables_usd: number;
  receivables_overdue_usd: number;
  payables_usd: number;
  payables_overdue_usd: number;
  net_working_position_usd: number;
  trend: {
    period: string;
    period_label?: string;
    period_start?: string;
    invoices_count: number;
    gross_revenue_usd: number;
    discount_usd: number;
    net_revenue_usd: number;
    collected_usd: number;
    outstanding_usd: number;
  }[];
  cash_trend: CashFlowDailyItem[];
  top_destinations: {
    destination: string;
    bookings_count: number;
    total_sales_usd: number;
    percentage_of_total: number;
  }[];
  top_consultants: {
    consultant_name: string;
    invoices_count: number;
    total_sales_usd: number;
  }[];
  top_debtors: AgingPartyRow[];
  receivable_buckets: AgingBucket[];
  payable_buckets: AgingBucket[];
}

export interface InvoiceProfitability {
  invoice_id: number;
  invoice_number: string;
  currency: string;
  exchange_rate_to_usd: number;
  total_revenue: number;
  total_revenue_usd: number;
  total_expenses: number;
  total_expenses_usd: number;
  gross_profit: number;
  gross_profit_usd: number;
  gross_margin_percent: number;
  bills_count: number;
  supplier_bills: SupplierBill[];
}

export interface PaymentVoucherLineItem {
  id?: string;
  item_code?: string;
  description: string;
  category?: string;
  quantity: number;
  unit_price: number;
  amount: number;
  notes?: string;
}

export interface EmployeeVoucherDetails {
  /** Registry ID (e.g. ABV-EMP-001) when the payee was picked from the staff registry */
  staff_id?: string;
  name?: string;
  full_name?: string;
  role?: string;
  department?: string;
  phone?: string;
  email?: string;
  id_number?: string;
  [key: string]: any;
}

export interface StaffMember {
  id?: string;
  name: string;
  role?: string | null;
  department?: string | null;
  phone?: string | null;
  email?: string | null;
  id_number?: string | null;
  is_active?: boolean;
}

export interface PaymentVoucher {
  id: number;
  voucher_number: string;
  voucher_status: "draft" | "authorized" | "disbursed" | "signed" | "reconciled" | "cancelled" | "rejected";
  category: "per_diem" | "safari_advance" | "fuel_transport" | "field_allowance" | "staff_salary" | "commission" | "reimbursement" | "medical_emergency" | "contingency" | "other" | string;
  issue_date: string;
  due_date?: string | null;
  booking_id?: number | null;
  employee_id?: number | null;
  employee_details: EmployeeVoucherDetails;
  amount: number;
  currency: string;
  exchange_rate_to_usd: number;
  amount_in_words?: string | null;
  title: string;
  description?: string | null;
  line_items: PaymentVoucherLineItem[];
  authorized_by_id?: number | null;
  authorized_by_name?: string | null;
  authorized_at?: string | null;
  authorized_signature_url?: string | null;
  signing_token: string;
  is_signed: boolean;
  signed_at?: string | null;
  signed_by_name?: string | null;
  signature_data?: string | null;
  signed_ip_address?: string | null;
  signed_user_agent?: string | null;
  signer_declaration?: string | null;
  disbursement_method: "cash" | "bank_transfer" | "mobile_money" | "cheque" | "corporate_card" | string;
  disbursed_from_account?: string | null;
  disbursement_reference?: string | null;
  disbursed_at?: string | null;
  reconciliation_notes?: string | null;
  actual_amount_spent?: number | null;
  refund_amount?: number | null;
  notes?: string | null;
  terms_and_conditions?: string | null;
  verification_code: string;
  created_at?: string;
  updated_at?: string;
}

export interface PaymentVoucherCreateRequest {
  voucher_number?: string;
  category: string;
  issue_date: string;
  due_date?: string | null;
  booking_id?: number | null;
  employee_id?: number | null;
  employee_details: EmployeeVoucherDetails;
  amount: number;
  currency: string;
  exchange_rate_to_usd?: number;
  amount_in_words?: string | null;
  title: string;
  description?: string | null;
  line_items: PaymentVoucherLineItem[];
  authorized_by_name?: string | null;
  authorized_signature_url?: string | null;
  disbursement_method: string;
  disbursed_from_account?: string | null;
  disbursement_reference?: string | null;
  notes?: string | null;
  terms_and_conditions?: string | null;
}

export interface PaymentVoucherUpdateRequest {
  voucher_status?: string;
  category?: string;
  issue_date?: string;
  due_date?: string | null;
  employee_details?: EmployeeVoucherDetails;
  amount?: number;
  currency?: string;
  exchange_rate_to_usd?: number;
  amount_in_words?: string | null;
  title?: string;
  description?: string | null;
  line_items?: PaymentVoucherLineItem[];
  authorized_by_name?: string | null;
  disbursement_method?: string;
  disbursed_from_account?: string | null;
  disbursement_reference?: string | null;
  disbursed_at?: string | null;
  reconciliation_notes?: string | null;
  actual_amount_spent?: number | null;
  refund_amount?: number | null;
  notes?: string | null;
  terms_and_conditions?: string | null;
}

export interface PaymentVoucherSignRequest {
  signed_by_name: string;
  signature_data: string;
  signer_declaration?: string;
}

export interface PublicPaymentVoucherSignView {
  voucher_number: string;
  voucher_status: string;
  category: string;
  issue_date: string;
  due_date?: string | null;
  employee_name: string;
  employee_role?: string | null;
  employee_phone?: string | null;
  employee_email?: string | null;
  amount: number;
  currency: string;
  amount_in_words?: string | null;
  title: string;
  description?: string | null;
  line_items: PaymentVoucherLineItem[];
  authorized_by_name?: string | null;
  is_signed: boolean;
  signed_at?: string | null;
  signed_by_name?: string | null;
  signature_data?: string | null;
  verification_code: string;
  terms_and_conditions?: string | null;
}


