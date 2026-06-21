import type { Project, Client, Invoice, Ticket, ActivityItem } from './types';

export const MOCK_PROJECTS: Project[] = [
  {
    id: 'p1',
    name: 'E-Commerce Platform',
    clientId: 'c1',
    clientName: 'TechMart Solutions',
    budget: 450000,
    received: 270000,
    outstanding: 180000,
    externalCosts: 45000,
    netProfit: 225000,
    dueDate: '2026-08-30',
    status: 'active',
    progress: 60,
    description: 'Full-stack e-commerce platform with payment gateway, inventory management, and admin dashboard.',
    milestones: [
      {
        id: 'm1', projectId: 'p1', name: 'Discovery & Planning', order: 1,
        invoiceAmount: 90000, status: 'completed', invoiceStatus: 'paid',
        gates: [
          { id: 'g1', condition: 'Invoice #001 paid', isMet: true },
          { id: 'g2', condition: 'Client kick-off approval', isMet: true },
          { id: 'g3', condition: 'Project scope document signed', isMet: true },
        ],
      },
      {
        id: 'm2', projectId: 'p1', name: 'UI/UX Design', order: 2,
        invoiceAmount: 90000, status: 'completed', invoiceStatus: 'paid',
        gates: [
          { id: 'g4', condition: 'Invoice #002 paid', isMet: true },
          { id: 'g5', condition: 'Mockups approved by client', isMet: true },
          { id: 'g6', condition: 'Design handoff complete', isMet: true },
        ],
      },
      {
        id: 'm3', projectId: 'p1', name: 'Backend Development', order: 3,
        invoiceAmount: 135000, status: 'active', invoiceStatus: 'pending',
        gates: [
          { id: 'g7', condition: 'Invoice #003 paid', isMet: false },
          { id: 'g8', condition: 'API documentation complete', isMet: true },
          { id: 'g9', condition: 'Code review passed', isMet: false },
        ],
      },
      {
        id: 'm4', projectId: 'p1', name: 'Frontend Development', order: 4,
        invoiceAmount: 90000, status: 'locked', invoiceStatus: 'pending',
        gates: [
          { id: 'g10', condition: 'M3 Backend closed', isMet: false },
          { id: 'g11', condition: 'Staging environment ready', isMet: false },
        ],
      },
      {
        id: 'm5', projectId: 'p1', name: 'Launch & Deployment', order: 5,
        invoiceAmount: 45000, status: 'locked', invoiceStatus: 'pending',
        gates: [
          { id: 'g12', condition: 'All previous milestones closed', isMet: false },
          { id: 'g13', condition: 'QA sign-off complete', isMet: false },
          { id: 'g14', condition: 'Client acceptance testing passed', isMet: false },
        ],
      },
    ],
    externalCostsList: [
      { id: 'ec1', vendor: 'AWS Hosting (3 months)', amount: 18000, category: 'hosting' },
      { id: 'ec2', vendor: 'Twilio SMS API', amount: 12000, category: 'api' },
      { id: 'ec3', vendor: 'Firebase Notifications', amount: 8000, category: 'api' },
      { id: 'ec4', vendor: 'SSL Certificate', amount: 7000, category: 'software' },
    ],
  },
  {
    id: 'p2',
    name: 'AI Analytics Dashboard',
    clientId: 'c2',
    clientName: 'NextGenAI Corp',
    budget: 320000,
    received: 160000,
    outstanding: 160000,
    externalCosts: 28000,
    netProfit: 132000,
    dueDate: '2026-09-15',
    status: 'active',
    progress: 35,
    description: 'Machine learning powered analytics dashboard with real-time data visualization and reporting.',
    milestones: [
      {
        id: 'm6', projectId: 'p2', name: 'Research & Discovery', order: 1,
        invoiceAmount: 64000, status: 'completed', invoiceStatus: 'paid',
        gates: [
          { id: 'g15', condition: 'Invoice #001 paid', isMet: true },
          { id: 'g16', condition: 'Technical feasibility study', isMet: true },
        ],
      },
      {
        id: 'm7', projectId: 'p2', name: 'Data Pipeline Setup', order: 2,
        invoiceAmount: 96000, status: 'active', invoiceStatus: 'pending',
        gates: [
          { id: 'g17', condition: 'Invoice #002 paid', isMet: false },
          { id: 'g18', condition: 'Data sources connected', isMet: true },
          { id: 'g19', condition: 'Pipeline tested with real data', isMet: false },
        ],
      },
      {
        id: 'm8', projectId: 'p2', name: 'Dashboard Development', order: 3,
        invoiceAmount: 96000, status: 'locked', invoiceStatus: 'pending',
        gates: [
          { id: 'g20', condition: 'M2 closed', isMet: false },
          { id: 'g21', condition: 'UI components approved', isMet: false },
        ],
      },
      {
        id: 'm9', projectId: 'p2', name: 'Deployment & Training', order: 4,
        invoiceAmount: 64000, status: 'locked', invoiceStatus: 'pending',
        gates: [
          { id: 'g22', condition: 'All milestones closed', isMet: false },
          { id: 'g23', condition: 'User training sessions done', isMet: false },
        ],
      },
    ],
    externalCostsList: [
      { id: 'ec5', vendor: 'OpenAI API Credits', amount: 15000, category: 'api' },
      { id: 'ec6', vendor: 'Google Cloud Storage', amount: 13000, category: 'hosting' },
    ],
  },
  {
    id: 'p3',
    name: 'Mobile Banking App',
    clientId: 'c3',
    clientName: 'FinTech Pakistan',
    budget: 680000,
    received: 680000,
    outstanding: 0,
    externalCosts: 72000,
    netProfit: 608000,
    dueDate: '2026-03-01',
    status: 'completed',
    progress: 100,
    description: 'Secure mobile banking application with biometric authentication and real-time transactions.',
    milestones: [
      {
        id: 'm10', projectId: 'p3', name: 'Planning & Architecture', order: 1,
        invoiceAmount: 136000, status: 'completed', invoiceStatus: 'paid',
        gates: [{ id: 'g24', condition: 'Invoice paid', isMet: true }, { id: 'g25', condition: 'Architecture approved', isMet: true }],
      },
      {
        id: 'm11', projectId: 'p3', name: 'Core Banking Module', order: 2,
        invoiceAmount: 204000, status: 'completed', invoiceStatus: 'paid',
        gates: [{ id: 'g26', condition: 'Invoice paid', isMet: true }, { id: 'g27', condition: 'Security audit passed', isMet: true }],
      },
      {
        id: 'm12', projectId: 'p3', name: 'UI & Testing', order: 3,
        invoiceAmount: 204000, status: 'completed', invoiceStatus: 'paid',
        gates: [{ id: 'g28', condition: 'Invoice paid', isMet: true }, { id: 'g29', condition: 'QA complete', isMet: true }],
      },
      {
        id: 'm13', projectId: 'p3', name: 'Launch', order: 4,
        invoiceAmount: 136000, status: 'completed', invoiceStatus: 'paid',
        gates: [{ id: 'g30', condition: 'Invoice paid', isMet: true }, { id: 'g31', condition: 'App store approved', isMet: true }],
      },
    ],
    externalCostsList: [
      { id: 'ec7', vendor: 'AWS Infrastructure', amount: 42000, category: 'hosting' },
      { id: 'ec8', vendor: 'Security Audit Firm', amount: 30000, category: 'software' },
    ],
  },
  {
    id: 'p4',
    name: 'HR Management System',
    clientId: 'c4',
    clientName: 'PakCorp Enterprises',
    budget: 180000,
    received: 0,
    outstanding: 180000,
    externalCosts: 0,
    netProfit: 0,
    dueDate: '2026-11-30',
    status: 'pending',
    progress: 0,
    description: 'Comprehensive HR system with payroll, attendance, leave management, and performance tracking.',
    milestones: [
      {
        id: 'm14', projectId: 'p4', name: 'Requirements Gathering', order: 1,
        invoiceAmount: 36000, status: 'pending', invoiceStatus: 'pending',
        gates: [{ id: 'g32', condition: 'Invoice paid', isMet: false }, { id: 'g33', condition: 'Requirements doc signed', isMet: false }],
      },
      {
        id: 'm15', projectId: 'p4', name: 'Development Phase 1', order: 2,
        invoiceAmount: 72000, status: 'locked', invoiceStatus: 'pending',
        gates: [{ id: 'g34', condition: 'M1 closed', isMet: false }],
      },
      {
        id: 'm16', projectId: 'p4', name: 'Development Phase 2', order: 3,
        invoiceAmount: 72000, status: 'locked', invoiceStatus: 'pending',
        gates: [{ id: 'g35', condition: 'M2 closed', isMet: false }],
      },
    ],
    externalCostsList: [],
  },
];

export const MOCK_CLIENTS: Client[] = [
  {
    id: 'c1', companyName: 'TechMart Solutions', contactName: 'Bilal Ahmad',
    email: 'bilal@techmart.pk', phone: '+92-321-1234567', address: 'Blue Area, Islamabad',
    taxId: 'NTN-1234567', projectCount: 2, totalValue: 770000, lastActivity: '2026-06-14', notes: 'Priority client, always pays on time.',
  },
  {
    id: 'c2', companyName: 'NextGenAI Corp', contactName: 'Sara Khan',
    email: 'sara@nextgenai.io', phone: '+92-300-9876543', address: 'Gulberg, Lahore',
    taxId: 'NTN-7654321', projectCount: 1, totalValue: 320000, lastActivity: '2026-06-10', notes: 'Startup with fast decision-making.',
  },
  {
    id: 'c3', companyName: 'FinTech Pakistan', contactName: 'Zain ul Abideen',
    email: 'zain@fintechpk.com', phone: '+92-333-5556677', address: 'PECHS, Karachi',
    taxId: 'NTN-9988776', projectCount: 1, totalValue: 680000, lastActivity: '2026-03-01', notes: 'Completed project. Strong potential for future work.',
  },
  {
    id: 'c4', companyName: 'PakCorp Enterprises', contactName: 'Fatima Malik',
    email: 'fatima@pakcorp.com', phone: '+92-311-2223344', address: 'DHA Phase 5, Karachi',
    taxId: 'NTN-5544332', projectCount: 1, totalValue: 180000, lastActivity: '2026-06-01', notes: 'New client. Onboarding in progress.',
  },
  {
    id: 'c5', companyName: 'DevStudio Pvt Ltd', contactName: 'Hamza Raza',
    email: 'hamza@devstudio.pk', phone: '+92-345-8889990', address: 'Johar Town, Lahore',
    taxId: 'NTN-3322110', projectCount: 0, totalValue: 0, lastActivity: '2026-05-20', notes: 'Interested in mobile app development.',
  },
];

export const MOCK_INVOICES: Invoice[] = [
  { id: 'inv1', milestoneId: 'm1', invoiceNumber: 'INV-001', amount: 90000, status: 'paid', dueDate: '2026-02-28', paidDate: '2026-02-25', paymentMethod: 'Bank Transfer', projectName: 'E-Commerce Platform', clientName: 'TechMart Solutions', milestoneName: 'Discovery & Planning' },
  { id: 'inv2', milestoneId: 'm2', invoiceNumber: 'INV-002', amount: 90000, status: 'paid', dueDate: '2026-04-15', paidDate: '2026-04-12', paymentMethod: 'Bank Transfer', projectName: 'E-Commerce Platform', clientName: 'TechMart Solutions', milestoneName: 'UI/UX Design' },
  { id: 'inv3', milestoneId: 'm3', invoiceNumber: 'INV-003', amount: 135000, status: 'pending', dueDate: '2026-07-15', paidDate: '', paymentMethod: '', projectName: 'E-Commerce Platform', clientName: 'TechMart Solutions', milestoneName: 'Backend Development' },
  { id: 'inv4', milestoneId: 'm6', invoiceNumber: 'INV-004', amount: 64000, status: 'paid', dueDate: '2026-03-30', paidDate: '2026-03-28', paymentMethod: 'Bank Transfer', projectName: 'AI Analytics Dashboard', clientName: 'NextGenAI Corp', milestoneName: 'Research & Discovery' },
  { id: 'inv5', milestoneId: 'm7', invoiceNumber: 'INV-005', amount: 96000, status: 'overdue', dueDate: '2026-06-01', paidDate: '', paymentMethod: '', projectName: 'AI Analytics Dashboard', clientName: 'NextGenAI Corp', milestoneName: 'Data Pipeline Setup' },
  { id: 'inv6', milestoneId: 'm10', invoiceNumber: 'INV-006', amount: 136000, status: 'paid', dueDate: '2025-10-15', paidDate: '2025-10-14', paymentMethod: 'Cheque', projectName: 'Mobile Banking App', clientName: 'FinTech Pakistan', milestoneName: 'Planning & Architecture' },
  { id: 'inv7', milestoneId: 'm11', invoiceNumber: 'INV-007', amount: 204000, status: 'paid', dueDate: '2025-12-01', paidDate: '2025-11-29', paymentMethod: 'Bank Transfer', projectName: 'Mobile Banking App', clientName: 'FinTech Pakistan', milestoneName: 'Core Banking Module' },
  { id: 'inv8', milestoneId: 'm12', invoiceNumber: 'INV-008', amount: 204000, status: 'paid', dueDate: '2026-02-01', paidDate: '2026-01-30', paymentMethod: 'Bank Transfer', projectName: 'Mobile Banking App', clientName: 'FinTech Pakistan', milestoneName: 'UI & Testing' },
  { id: 'inv9', milestoneId: 'm13', invoiceNumber: 'INV-009', amount: 136000, status: 'paid', dueDate: '2026-03-01', paidDate: '2026-03-01', paymentMethod: 'Bank Transfer', projectName: 'Mobile Banking App', clientName: 'FinTech Pakistan', milestoneName: 'Launch' },
];

export const MOCK_TICKETS: Ticket[] = [
  {
    id: 'TK-001', projectId: 'p1', projectName: 'E-Commerce Platform', milestoneId: 'm3', milestoneName: 'Backend Development',
    title: 'Payment gateway integration failing on staging', description: 'The Stripe webhook is not processing correctly on the staging environment. Getting 400 errors on payment confirmation callbacks.',
    status: 'in-progress', priority: 'high', assignedTo: 'Ali Hassan', createdBy: 'Ahmed Khan', dueDate: '2026-06-25',
    comments: [
      { id: 'cm1', userId: 'u2', userName: 'Ali Hassan', initials: 'AH', text: 'Investigating the Stripe SDK version mismatch.', createdAt: '2026-06-15 10:30' },
      { id: 'cm2', userId: 'u1', userName: 'Ahmed Khan', initials: 'AK', text: 'Check the webhook secret key as well — staging might have a different one.', createdAt: '2026-06-15 11:00' },
    ],
  },
  {
    id: 'TK-002', projectId: 'p1', projectName: 'E-Commerce Platform', milestoneId: 'm3', milestoneName: 'Backend Development',
    title: 'Product search API returns duplicate results', description: 'The search endpoint is returning duplicate products when filtering by category. Affects the frontend product listing page.',
    status: 'open', priority: 'medium', assignedTo: 'Ali Hassan', createdBy: 'Ahmed Khan', dueDate: '2026-06-28',
    comments: [],
  },
  {
    id: 'TK-003', projectId: 'p1', projectName: 'E-Commerce Platform', milestoneId: 'm2', milestoneName: 'UI/UX Design',
    title: 'Mobile responsive layout broken on iPhone 12', description: 'The product card grid breaks on iPhone 12 screen size. Cards overflow the container.',
    status: 'closed', priority: 'low', assignedTo: 'Sara Dev', createdBy: 'Ahmed Khan', dueDate: '2026-05-10',
    comments: [{ id: 'cm3', userId: 'u3', userName: 'Sara Dev', initials: 'SD', text: 'Fixed the CSS grid breakpoints. Deployed to staging.', createdAt: '2026-05-09 14:00' }],
  },
  {
    id: 'TK-004', projectId: 'p2', projectName: 'AI Analytics Dashboard', milestoneId: 'm7', milestoneName: 'Data Pipeline Setup',
    title: 'Pipeline fails when data source is offline', description: 'No fallback mechanism when the primary data source goes offline. Pipeline crashes instead of queuing.',
    status: 'open', priority: 'high', assignedTo: 'Usman Dev', createdBy: 'Ahmed Khan', dueDate: '2026-06-20',
    comments: [],
  },
  {
    id: 'TK-005', projectId: 'p2', projectName: 'AI Analytics Dashboard', milestoneId: 'm7', milestoneName: 'Data Pipeline Setup',
    title: 'Chart rendering slow with large datasets', description: 'When dataset exceeds 10,000 rows, the bar charts take 8+ seconds to render. Need virtualization.',
    status: 'in-progress', priority: 'medium', assignedTo: 'Usman Dev', createdBy: 'Sara Khan', dueDate: '2026-06-30',
    comments: [{ id: 'cm4', userId: 'u4', userName: 'Usman Dev', initials: 'UD', text: 'Looking into react-window for chart virtualization.', createdAt: '2026-06-14 09:00' }],
  },
];

export const MOCK_ACTIVITY: ActivityItem[] = [
  { id: 'a1', icon: '✅', text: 'Milestone "UI/UX Design" closed on E-Commerce Platform', time: '2 hours ago' },
  { id: 'a2', icon: '💰', text: 'Invoice INV-004 marked as paid — PKR 64,000 from NextGenAI Corp', time: '5 hours ago' },
  { id: 'a3', icon: '🎫', text: 'TK-005 status updated to In Progress by Usman Dev', time: '1 day ago' },
  { id: 'a4', icon: '👤', text: 'New client added: PakCorp Enterprises', time: '2 days ago' },
  { id: 'a5', icon: '📋', text: 'Project "HR Management System" created', time: '3 days ago' },
  { id: 'a6', icon: '🎫', text: 'TK-003 closed — Mobile responsive layout fixed', time: '4 days ago' },
  { id: 'a7', icon: '🔔', text: 'Invoice INV-005 is overdue — PKR 96,000 from NextGenAI Corp', time: '5 days ago' },
];

export function formatPKR(amount: number): string {
  if (amount >= 100000) return `PKR ${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `PKR ${(amount / 1000).toFixed(0)}K`;
  return `PKR ${amount}`;
}

export function statusBadge(status: string): string {
  const map: Record<string, string> = {
    active: 'badge-primary', completed: 'badge-success', pending: 'badge-neutral',
    paid: 'badge-success', overdue: 'badge-danger', open: 'badge-danger',
    'in-progress': 'badge-warning', closed: 'badge-neutral',
    high: 'badge-danger', medium: 'badge-warning', low: 'badge-neutral',
    locked: 'badge-neutral',
  };
  return map[status] || 'badge-neutral';
}

export function statusLabel(status: string): string {
  const map: Record<string, string> = {
    active: '🔵 Active', completed: '✅ Completed', pending: '⏳ Pending',
    paid: '✅ Paid', overdue: '⚠️ Overdue', open: '🔴 Open',
    'in-progress': '🔄 In Progress', closed: '✅ Closed',
    high: 'High', medium: 'Medium', low: 'Low',
    locked: '🔒 Locked',
  };
  return map[status] || status;
}
