const API_BASE = '';

class ApiClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = API_BASE;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const token = localStorage.getItem('sro_token');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...((options.headers as Record<string, string>) || {}),
    };

    const response = await fetch(url, { ...options, headers });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // ─── AUTH ───
  async login(username: string, password: string) {
    return this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  }

  // ─── PRODUCTS ───
  async getProducts(params?: { search?: string; category_id?: string; brand_id?: string; limit?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.category_id) query.set('category_id', params.category_id);
    if (params?.brand_id) query.set('brand_id', params.brand_id);
    query.set('limit', String(params?.limit || 100));
    return this.request(`/api/products?${query}`);
  }

  async getProductByBarcode(code: string) {
    return this.request(`/api/products/barcode/${encodeURIComponent(code)}`);
  }

  async createProduct(data: any) {
    return this.request('/api/products', { method: 'POST', body: JSON.stringify(data) });
  }

  async updateProduct(id: string, data: any) {
    return this.request(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }

  async deleteProduct(id: string) {
    return this.request(`/api/products/${id}`, { method: 'DELETE' });
  }

  // ─── INVOICES ───
  async getInvoices(params?: { session_id?: string; seller?: string; date_from?: string; date_to?: string; limit?: number }) {
    const query = new URLSearchParams();
    if (params?.session_id) query.set('session_id', params.session_id);
    if (params?.seller) query.set('seller', params.seller);
    if (params?.date_from) query.set('date_from', params.date_from);
    if (params?.date_to) query.set('date_to', params.date_to);
    query.set('limit', String(params?.limit || 100));
    return this.request(`/api/invoices?${query}`);
  }

  async createInvoice(data: any) {
    return this.request('/api/invoices', { method: 'POST', body: JSON.stringify(data) });
  }

  async voidInvoice(id: string, reason?: string) {
    return this.request(`/api/invoices/${id}/void`, { method: 'POST', body: JSON.stringify({ reason }) });
  }

  async getSessionSummary(sessionId: string) {
    return this.request(`/api/sessions/${sessionId}/summary`);
  }

  // ─── CUSTOMERS ───
  async getCustomers(params?: { search?: string; limit?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    query.set('limit', String(params?.limit || 50));
    return this.request(`/api/customers?${query}`);
  }

  async getCustomer(id: string) {
    return this.request(`/api/customers/${id}`);
  }

  async createCustomer(data: any) {
    return this.request('/api/customers', { method: 'POST', body: JSON.stringify(data) });
  }

  async updateCustomer(id: string, data: any) {
    return this.request(`/api/customers/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }

  // ─── REPORTS ───
  async getDashboard() {
    return this.request('/api/reports/dashboard');
  }

  async getProductSales(date_from?: string, date_to?: string) {
    const query = new URLSearchParams();
    if (date_from) query.set('date_from', date_from);
    if (date_to) query.set('date_to', date_to);
    return this.request(`/api/reports/product-sales?${query}`);
  }

  async getAuditLog(limit = 50) {
    return this.request(`/api/audit?limit=${limit}`);
  }

  async addAuditLog(data: { user: string; action: string; entity: string; entity_id?: string; details?: string }) {
    return this.request('/api/audit', { method: 'POST', body: JSON.stringify(data) });
  }

  // ─── PRINTER ───
  async getReceiptPreview(invoiceId: string) {
    return this.request('/api/printer/preview', { method: 'POST', body: JSON.stringify({ invoice_id: invoiceId }) });
  }

  async printReceipt(invoiceId: string) {
    return this.request('/api/printer/print', { method: 'POST', body: JSON.stringify({ invoice_id: invoiceId }) });
  }

  // ─── SYNC ───
  async getSyncStatus() {
    return this.request('/api/sync/status');
  }

  async triggerSync() {
    return this.request('/api/sync/trigger', { method: 'POST' });
  }

  async saveSyncConfig(data: { url: string; apiKey?: string; apiSecret?: string }) {
    return this.request('/api/sync/config', { method: 'POST', body: JSON.stringify(data) });
  }

  // ─── ERPNext (legacy) ───
  async fetchERPNextProducts() {
    return this.request('/api/resource/Item?fields=["name","item_name","item_group","image","standard_rate"]&limit=100');
  }
}

export const api = new ApiClient();
