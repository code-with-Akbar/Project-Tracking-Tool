import type { Project, Client, Invoice, Ticket, Milestone, Gate, ExternalCost, Comment } from './types';

const API_BASE = 'http://localhost:8080/api';

// ── Token helpers ─────────────────────────────────────────────────────────────

export function getToken(): string {
  if (typeof window === 'undefined') return '';
  try {
    const raw = localStorage.getItem('pf_auth');
    return raw ? (JSON.parse(raw).token || '') : '';
  } catch { return ''; }
}

export function getAuth(): { name: string; email: string; role: string; initials: string; token: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('pf_auth');
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

// ── HTTP core ─────────────────────────────────────────────────────────────────

async function req<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts.headers || {}),
    },
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
  return json.data as T;
}

// ── Mappers: snake_case API → camelCase TS ────────────────────────────────────

function mapGate(g: any): Gate {
  return { id: g.id, condition: g.condition, isMet: g.is_met };
}

function mapMilestone(m: any): Milestone {
  return {
    id: m.id,
    projectId: m.project_id,
    name: m.name,
    order: m.order,
    invoiceAmount: m.invoice_amount,
    status: m.status,
    invoiceStatus: m.invoice_status,
    gates: (m.gates || []).map(mapGate),
    startDate: m.start_date || undefined,
    endDate: m.end_date || undefined,
  };
}

function mapProject(p: any): Project {
  return {
    id: p.id,
    name: p.name,
    clientId: p.client_id,
    clientName: p.client_name,
    budget: p.budget,
    received: p.received,
    outstanding: p.outstanding,
    externalCosts: p.external_costs,
    netProfit: p.net_profit,
    dueDate: p.due_date || '',
    status: p.status,
    progress: p.progress,
    description: p.description || '',
    milestones: (p.milestones || []).map(mapMilestone),
    externalCostsList: (p.external_costs_list || []).map(mapCost),
  };
}

function mapClient(c: any): Client {
  return {
    id: c.id,
    companyName: c.company_name,
    contactName: c.contact_name,
    email: c.email || '',
    phone: c.phone || '',
    address: c.address || '',
    taxId: c.tax_id || '',
    projectCount: c.project_count || 0,
    totalValue: c.total_value || 0,
    lastActivity: c.updated_at ? c.updated_at.split('T')[0] : '',
    notes: c.notes || '',
  };
}

function mapInvoice(i: any): Invoice {
  return {
    id: i.id,
    milestoneId: i.milestone_id,
    invoiceNumber: i.invoice_number,
    amount: i.amount,
    status: i.status,
    dueDate: i.due_date || '',
    paidDate: i.paid_date || '',
    paymentMethod: i.payment_method || '',
    projectName: i.project_name || '',
    clientName: i.client_name || '',
    milestoneName: i.milestone_name || '',
  };
}

function mapComment(c: any): Comment {
  return {
    id: c.id,
    userId: c.user_id,
    userName: c.user_name,
    initials: c.initials || '',
    text: c.text || c.comment_text || '',
    createdAt: c.created_at || '',
  };
}

function mapTicket(t: any): Ticket {
  return {
    id: t.id,
    projectId: t.project_id,
    projectName: t.project_name || '',
    milestoneId: t.milestone_id || '',
    milestoneName: t.milestone_name || '',
    title: t.title,
    description: t.description || '',
    status: t.status,
    priority: t.priority,
    assignedTo: t.assigned_to || '',
    createdBy: t.created_by || '',
    dueDate: t.due_date || '',
    comments: (t.comments || []).map(mapComment),
  };
}

function mapCost(c: any): ExternalCost {
  return {
    id: c.id,
    vendor: c.vendor || c.vendor_name || '',
    amount: c.amount,
    category: c.category || 'other',
  };
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export const auth = {
  async login(email: string, password: string) {
    const data: any = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    const user = data.user;
    localStorage.setItem('pf_auth', JSON.stringify({
      name: user.full_name,
      email: user.email,
      role: user.role,
      initials: user.initials,
      token: data.token,
      workspaceId: data.workspace_id,
    }));
    return data;
  },

  async register(fullName: string, companyName: string, email: string, password: string) {
    const data: any = await req('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ full_name: fullName, company_name: companyName, email, password }),
    });
    const user = data.user;
    localStorage.setItem('pf_auth', JSON.stringify({
      name: user.full_name,
      email: user.email,
      role: user.role,
      initials: user.initials,
      token: data.token,
      workspaceId: data.workspace_id,
    }));
    return data;
  },

  logout() {
    localStorage.removeItem('pf_auth');
  },
};

// ── Projects ──────────────────────────────────────────────────────────────────

export const projects = {
  getAll(): Promise<Project[]> {
    return req<any[]>('/projects').then(arr => arr.map(mapProject));
  },

  getById(id: string): Promise<Project> {
    return req<any>(`/projects/${id}`).then(mapProject);
  },

  create(data: { name: string; clientId: string; budget: number; dueDate: string; description: string }): Promise<Project> {
    return req<any>('/projects', {
      method: 'POST',
      body: JSON.stringify({ name: data.name, client_id: data.clientId, budget: data.budget, due_date: data.dueDate, description: data.description }),
    }).then(mapProject);
  },

  update(id: string, data: { name?: string; budget?: number; dueDate?: string; status?: string; description?: string }): Promise<Project> {
    return req<any>(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name: data.name, budget: data.budget, due_date: data.dueDate, status: data.status, description: data.description }),
    }).then(mapProject);
  },

  delete(id: string): Promise<void> {
    return req(`/projects/${id}`, { method: 'DELETE' });
  },

  addCost(projectId: string, data: { vendor: string; amount: number; category: string }): Promise<ExternalCost> {
    return req<any>(`/projects/${projectId}/costs`, {
      method: 'POST',
      body: JSON.stringify(data),
    }).then(mapCost);
  },

  deleteCost(projectId: string, costId: string): Promise<void> {
    return req(`/projects/${projectId}/costs/${costId}`, { method: 'DELETE' });
  },
};

// ── Milestones ────────────────────────────────────────────────────────────────

export const milestones = {
  getByProject(projectId: string): Promise<Milestone[]> {
    return req<any[]>(`/projects/${projectId}/milestones`).then(arr => arr.map(mapMilestone));
  },

  create(projectId: string, data: { name: string; invoiceAmount: number; gates: string[] }): Promise<Milestone> {
    return req<any>(`/projects/${projectId}/milestones`, {
      method: 'POST',
      body: JSON.stringify({ name: data.name, invoice_amount: data.invoiceAmount, gates: data.gates }),
    }).then(mapMilestone);
  },

  update(id: string, data: { name: string; startDate?: string; endDate?: string }): Promise<Milestone> {
    return req<any>(`/milestones/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name: data.name, start_date: data.startDate || '', end_date: data.endDate || '' }),
    }).then(mapMilestone);
  },

  close(id: string): Promise<Milestone> {
    return req<any>(`/milestones/${id}/close`, { method: 'POST' }).then(mapMilestone);
  },

  updateGate(gateId: string, isMet: boolean): Promise<Gate> {
    return req<any>(`/gates/${gateId}`, {
      method: 'PUT',
      body: JSON.stringify({ is_met: isMet }),
    }).then(mapGate);
  },

  addGate(milestoneId: string, condition: string): Promise<Gate> {
    return req<any>(`/milestones/${milestoneId}/gates`, {
      method: 'POST',
      body: JSON.stringify({ condition }),
    }).then(mapGate);
  },

  deleteGate(gateId: string): Promise<void> {
    return req(`/gates/${gateId}`, { method: 'DELETE' });
  },
};

// ── Clients ───────────────────────────────────────────────────────────────────

export const clients = {
  getAll(): Promise<Client[]> {
    return req<any[]>('/clients').then(arr => arr.map(mapClient));
  },

  create(data: { companyName: string; contactName: string; email: string; phone: string; address: string; taxId: string; notes: string }): Promise<Client> {
    return req<any>('/clients', {
      method: 'POST',
      body: JSON.stringify({ company_name: data.companyName, contact_name: data.contactName, email: data.email, phone: data.phone, address: data.address, tax_id: data.taxId, notes: data.notes }),
    }).then(mapClient);
  },

  update(id: string, data: { companyName: string; contactName: string; email: string; phone: string; address: string; taxId: string; notes: string }): Promise<Client> {
    return req<any>(`/clients/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ company_name: data.companyName, contact_name: data.contactName, email: data.email, phone: data.phone, address: data.address, tax_id: data.taxId, notes: data.notes }),
    }).then(mapClient);
  },

  delete(id: string): Promise<void> {
    return req(`/clients/${id}`, { method: 'DELETE' });
  },
};

// ── Invoices ──────────────────────────────────────────────────────────────────

export const invoices = {
  getAll(): Promise<Invoice[]> {
    return req<any[]>('/invoices').then(arr => arr.map(mapInvoice));
  },

  markPaid(id: string, paymentMethod = 'Bank Transfer'): Promise<Invoice> {
    return req<any>(`/invoices/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'paid', paid_date: new Date().toISOString().split('T')[0], payment_method: paymentMethod }),
    }).then(mapInvoice);
  },
};

// ── Tickets ───────────────────────────────────────────────────────────────────

export const tickets = {
  getAll(filters?: { status?: string; priority?: string; projectId?: string }): Promise<Ticket[]> {
    const params = new URLSearchParams();
    if (filters?.status && filters.status !== 'all') params.set('status', filters.status);
    if (filters?.priority && filters.priority !== 'all') params.set('priority', filters.priority);
    if (filters?.projectId) params.set('project_id', filters.projectId);
    const qs = params.toString();
    return req<any[]>(`/tickets${qs ? `?${qs}` : ''}`).then(arr => arr.map(mapTicket));
  },

  create(data: { title: string; description: string; projectId: string; milestoneId?: string; priority: string; assignedTo: string; dueDate: string }): Promise<Ticket> {
    return req<any>('/tickets', {
      method: 'POST',
      body: JSON.stringify({ title: data.title, description: data.description, project_id: data.projectId, milestone_id: data.milestoneId || '', priority: data.priority, assigned_to: data.assignedTo, due_date: data.dueDate }),
    }).then(mapTicket);
  },

  updateStatus(id: string, status: string): Promise<Ticket> {
    return req<any>(`/tickets/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status, priority: '', assigned_to: '' }),
    }).then(mapTicket);
  },

  addComment(ticketId: string, text: string): Promise<Comment> {
    return req<any>(`/tickets/${ticketId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }).then(mapComment);
  },
};
