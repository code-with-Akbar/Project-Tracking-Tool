export interface Gate {
  id: string;
  condition: string;
  isMet: boolean;
}

export interface Milestone {
  id: string;
  projectId: string;
  name: string;
  order: number;
  invoiceAmount: number;
  status: 'pending' | 'active' | 'completed' | 'locked';
  gates: Gate[];
  invoiceStatus: 'paid' | 'pending' | 'overdue';
  startDate?: string;
  endDate?: string;
}

export interface ExternalCost {
  id: string;
  vendor: string;
  amount: number;
  category: string;
}

export interface Comment {
  id: string;
  userId: string;
  userName: string;
  initials: string;
  text: string;
  createdAt: string;
}

export interface Ticket {
  id: string;
  projectId: string;
  projectName: string;
  milestoneId: string;
  milestoneName: string;
  title: string;
  description: string;
  status: 'open' | 'in-progress' | 'closed';
  priority: 'high' | 'medium' | 'low';
  assignedTo: string;
  createdBy: string;
  dueDate: string;
  comments: Comment[];
}

export interface Project {
  id: string;
  name: string;
  clientId: string;
  clientName: string;
  budget: number;
  received: number;
  outstanding: number;
  externalCosts: number;
  netProfit: number;
  dueDate: string;
  status: 'active' | 'completed' | 'pending';
  progress: number;
  description: string;
  milestones: Milestone[];
  externalCostsList: ExternalCost[];
}

export interface Client {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  taxId: string;
  projectCount: number;
  totalValue: number;
  lastActivity: string;
  notes: string;
}

export interface Invoice {
  id: string;
  milestoneId: string;
  invoiceNumber: string;
  amount: number;
  status: 'paid' | 'pending' | 'overdue';
  dueDate: string;
  paidDate: string;
  paymentMethod: string;
  projectName: string;
  clientName: string;
  milestoneName: string;
}

export interface ActivityItem {
  id: string;
  icon: string;
  text: string;
  time: string;
}
