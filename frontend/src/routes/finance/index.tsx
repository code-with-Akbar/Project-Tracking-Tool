import { component$, useSignal, useStore, useVisibleTask$, $ } from '@builder.io/qwik';
import type { DocumentHead } from '@builder.io/qwik-city';
import { useNavigate } from '@builder.io/qwik-city';
import { MainLayout } from '../../components/layout/MainLayout';
import { statusBadge, statusLabel } from '../../lib/mock-data';
import { invoices as invoicesApi } from '../../lib/api';
import type { Invoice } from '../../lib/types';

export default component$(() => {
  const nav = useNavigate();
  const invoiceList = useStore<Invoice[]>([]);
  const statusFilter = useSignal('all');
  const clientFilter = useSignal('all');
  const expandedId = useSignal('');
  const loading = useSignal(true);

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(async () => {
    const raw = localStorage.getItem('pf_auth');
    if (!raw || !JSON.parse(raw).token) { nav('/login'); return; }
    try {
      const data = await invoicesApi.getAll();
      invoiceList.push(...data);
    } finally {
      loading.value = false;
    }
  });

  const formatPKR = (n: number) => n >= 100000 ? `PKR ${(n/100000).toFixed(1)}L` : n >= 1000 ? `PKR ${(n/1000).toFixed(0)}K` : `PKR ${n}`;

  const filtered = invoiceList.filter(i => {
    const sMatch = statusFilter.value === 'all' || i.status === statusFilter.value;
    const cMatch = clientFilter.value === 'all' || i.clientName === clientFilter.value;
    return sMatch && cMatch;
  });

  const totalRevenue = invoiceList.filter(i => i.status === 'paid').reduce((s, i) => s + i.amount, 0);
  const outstanding = invoiceList.filter(i => i.status === 'pending').reduce((s, i) => s + i.amount, 0);
  const overdueCnt = invoiceList.filter(i => i.status === 'overdue').length;
  const overdueAmt = invoiceList.filter(i => i.status === 'overdue').reduce((s, i) => s + i.amount, 0);

  const markPaid = $(async (id: string) => {
    try {
      const updated = await invoicesApi.markPaid(id);
      const idx = invoiceList.findIndex(i => i.id === id);
      if (idx > -1) Object.assign(invoiceList[idx], updated);
    } catch { /* ignore */ }
  });

  const clients = [...new Set(invoiceList.map(i => i.clientName))];

  return (
    <MainLayout title="Finance" subtitle="Invoice & Revenue Management">
      {/* KPI Row */}
      <div class="grid grid-cols-4 gap-4 mb-6">
        <div class="card card-metric">
          <div class="card-metric-icon">✅</div>
          <div class="card-metric-content">
            <div class="card-metric-label">Total Received</div>
            <div class="card-metric-value text-success">{formatPKR(totalRevenue)}</div>
            <div class="card-metric-trend trend-up">{invoiceList.filter(i=>i.status==='paid').length} invoices paid</div>
          </div>
        </div>
        <div class="card card-metric">
          <div class="card-metric-icon">⏳</div>
          <div class="card-metric-content">
            <div class="card-metric-label">Outstanding</div>
            <div class="card-metric-value text-warning">{formatPKR(outstanding)}</div>
            <div class="card-metric-trend">{invoiceList.filter(i=>i.status==='pending').length} pending invoices</div>
          </div>
        </div>
        <div class="card card-metric">
          <div class="card-metric-icon">⚠️</div>
          <div class="card-metric-content">
            <div class="card-metric-label">Overdue</div>
            <div class="card-metric-value text-danger">{formatPKR(overdueAmt)}</div>
            <div class="card-metric-trend trend-down">{overdueCnt} overdue invoice{overdueCnt!==1?'s':''}</div>
          </div>
        </div>
        <div class="card card-metric">
          <div class="card-metric-icon">📊</div>
          <div class="card-metric-content">
            <div class="card-metric-label">Total Invoiced</div>
            <div class="card-metric-value">{formatPKR(invoiceList.reduce((s,i)=>s+i.amount,0))}</div>
            <div class="card-metric-trend">{invoiceList.length} total invoices</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div class="flex justify-between items-center mb-4">
        <div class="filter-row">
          <select class="filter-select" value={statusFilter.value}
            onChange$={(e) => { statusFilter.value = (e.target as HTMLSelectElement).value; }}>
            <option value="all">All Status</option>
            <option value="paid">✅ Paid</option>
            <option value="pending">⏳ Pending</option>
            <option value="overdue">⚠️ Overdue</option>
          </select>
          <select class="filter-select" value={clientFilter.value}
            onChange$={(e) => { clientFilter.value = (e.target as HTMLSelectElement).value; }}>
            <option value="all">All Clients</option>
            {clients.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div class="text-sm text-secondary">{filtered.length} of {invoiceList.length} invoices</div>
      </div>

      {loading.value ? (
        <div class="card" style="padding:60px;text-align:center;color:var(--text-secondary);">Loading invoices...</div>
      ) : (
        <div class="card">
          <div class="table-wrapper" style="border:none;border-radius:0;">
            <table class="table">
              <thead>
                <tr class="table-row-header">
                  <th class="table-cell">Invoice #</th>
                  <th class="table-cell">Client</th>
                  <th class="table-cell">Project / Milestone</th>
                  <th class="table-cell">Amount</th>
                  <th class="table-cell">Due Date</th>
                  <th class="table-cell">Status</th>
                  <th class="table-cell text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && <tr><td colSpan={7} class="table-cell text-center text-secondary" style="padding:40px;">No invoices found.</td></tr>}
                {filtered.map(inv => (
                  <>
                    <tr key={inv.id} class="table-row" style="cursor:pointer;" onClick$={() => { expandedId.value = expandedId.value === inv.id ? '' : inv.id; }}>
                      <td class="table-cell font-medium" style="color:var(--brand-primary);">{inv.invoiceNumber}</td>
                      <td class="table-cell">{inv.clientName}</td>
                      <td class="table-cell">
                        <div class="text-sm">{inv.projectName}</div>
                        <div class="text-xs text-secondary">{inv.milestoneName}</div>
                      </td>
                      <td class="table-cell font-semibold">{formatPKR(inv.amount)}</td>
                      <td class="table-cell text-sm text-secondary">{inv.dueDate || '—'}</td>
                      <td class="table-cell"><span class={`badge ${statusBadge(inv.status)}`}>{statusLabel(inv.status)}</span></td>
                      <td class="table-cell text-right">
                        <div class="flex gap-1 justify-end">
                          {inv.status !== 'paid' && (
                            <button class="btn btn-success btn-sm" onClick$={(e) => { e.stopPropagation(); markPaid(inv.id); }}>Mark Paid</button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {expandedId.value === inv.id && (
                      <tr key={`${inv.id}-detail`} class="table-row" style="background:var(--bg-secondary);">
                        <td colSpan={7} class="table-cell" style="padding:16px 24px;">
                          <div class="flex gap-8">
                            <div><div class="text-xs text-secondary uppercase mb-1">Payment Method</div><div class="text-sm">{inv.paymentMethod || '—'}</div></div>
                            <div><div class="text-xs text-secondary uppercase mb-1">Paid Date</div><div class="text-sm">{inv.paidDate || '—'}</div></div>
                            <div><div class="text-xs text-secondary uppercase mb-1">Project</div><div class="text-sm">{inv.projectName}</div></div>
                            <div><div class="text-xs text-secondary uppercase mb-1">Milestone</div><div class="text-sm">{inv.milestoneName}</div></div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Revenue Summary by Client */}
      {!loading.value && clients.length > 0 && (
        <div class="card mt-6">
          <div class="card-header"><h3 class="card-title">Revenue by Client</h3></div>
          <div class="card-body">
            {clients.map(client => {
              const ci = invoiceList.filter(i => i.clientName === client);
              const paid = ci.filter(i => i.status === 'paid').reduce((s,i) => s+i.amount, 0);
              const total = ci.reduce((s,i) => s+i.amount, 0);
              const pct = total > 0 ? Math.round(paid/total*100) : 0;
              return (
                <div key={client} class="mb-4">
                  <div class="flex justify-between mb-1">
                    <span class="text-sm font-medium">{client}</span>
                    <span class="text-sm text-secondary">{formatPKR(paid)} / {formatPKR(total)}</span>
                  </div>
                  <div class="progress-bar" style="width:100%;height:6px;display:block;margin:0;">
                    <div class="progress-fill" style={`width:${pct}%`}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </MainLayout>
  );
});

export const head: DocumentHead = { title: 'Finance — ProjectFlow by solutionave' };
