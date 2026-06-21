import { component$, useSignal, useStore, useVisibleTask$, $ } from '@builder.io/qwik';
import type { DocumentHead } from '@builder.io/qwik-city';
import { useNavigate, useLocation } from '@builder.io/qwik-city';
import { MainLayout } from '../../../components/layout/MainLayout';
import { formatPKR, statusBadge, statusLabel } from '../../../lib/mock-data';
import { projects as projectsApi, milestones as milestonesApi, tickets as ticketsApi } from '../../../lib/api';
import type { Project, Ticket, Milestone } from '../../../lib/types';

const DEFAULT_PROJECT: Project = { id: '', name: '', clientId: '', clientName: '', budget: 0, received: 0, outstanding: 0, externalCosts: 0, netProfit: 0, dueDate: '', status: 'pending', progress: 0, description: '', milestones: [], externalCostsList: [] };

export default component$(() => {
  const nav = useNavigate();
  const loc = useLocation();
  const id = loc.params.id;

  const project = useStore<Project>({ ...DEFAULT_PROJECT });
  const tickets = useStore<Ticket[]>([]);
  const selectedMilestoneId = useSignal('');
  const showMilestoneModal = useSignal(false);
  const showTicketModal = useSignal(false);
  const showCostModal = useSignal(false);
  const successMsg = useSignal('');
  const loading = useSignal(true);

  const milestoneForm = useStore({ name: '', invoiceAmount: '', gate1: '', gate2: '', gate3: '' });
  const ticketForm = useStore({ title: '', description: '', priority: 'medium', assignedTo: '', dueDate: '' });
  const costForm = useStore({ vendor: '', amount: '', category: 'hosting' });

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(async () => {
    const raw = localStorage.getItem('pf_auth');
    if (!raw || !JSON.parse(raw).token) { nav('/login'); return; }
    try {
      const [p, ts] = await Promise.all([projectsApi.getById(id), ticketsApi.getAll({ projectId: id })]);
      Object.assign(project, p);
      tickets.push(...ts);
      const active = p.milestones.find((m: Milestone) => m.status === 'active');
      selectedMilestoneId.value = active?.id || p.milestones[0]?.id || '';
    } catch {
      nav('/projects');
    } finally {
      loading.value = false;
    }
  });

  const selectedMilestone = project.milestones.find((m: Milestone) => m.id === selectedMilestoneId.value);
  const allGatesMet = selectedMilestone?.gates.every(g => g.isMet) || false;

  const toggleGate = $(async (milestoneId: string, gateId: string) => {
    const m = project.milestones.find((m: Milestone) => m.id === milestoneId);
    if (!m) return;
    const g = m.gates.find(g => g.id === gateId);
    if (!g) return;
    try {
      const updated = await milestonesApi.updateGate(gateId, !g.isMet);
      g.isMet = updated.isMet;
    } catch { /* optimistic fallback */ g.isMet = !g.isMet; }
  });

  const closeMilestone = $(async () => {
    const m = project.milestones.find((m: Milestone) => m.id === selectedMilestoneId.value);
    if (!m || !m.gates.every(g => g.isMet)) return;
    try {
      const updated = await milestonesApi.close(m.id);
      Object.assign(m, updated);
      // Unlock next
      const next = project.milestones.find((nm: Milestone) => nm.order === m.order + 1);
      if (next && next.status === 'locked') next.status = 'active';
      const completedCount = project.milestones.filter((ms: Milestone) => ms.status === 'completed').length;
      project.progress = Math.round((completedCount / project.milestones.length) * 100);
      successMsg.value = `Milestone "${m.name}" closed! ${next ? `"${next.name}" unlocked.` : ''}`;
      setTimeout(() => { successMsg.value = ''; }, 5000);
    } catch (e: any) {
      successMsg.value = e.message || 'Failed to close milestone.';
    }
  });

  const createMilestone = $(async () => {
    if (!milestoneForm.name || !milestoneForm.invoiceAmount) return;
    const gates = [milestoneForm.gate1, milestoneForm.gate2, milestoneForm.gate3].filter(Boolean);
    try {
      const ms = await milestonesApi.create(project.id, {
        name: milestoneForm.name,
        invoiceAmount: Number(milestoneForm.invoiceAmount),
        gates: gates.length > 0 ? gates : ['Invoice paid'],
      });
      project.milestones.push(ms);
      milestoneForm.name = ''; milestoneForm.invoiceAmount = ''; milestoneForm.gate1 = ''; milestoneForm.gate2 = ''; milestoneForm.gate3 = '';
      showMilestoneModal.value = false;
    } catch { /* ignore */ }
  });

  const createTicket = $(async () => {
    if (!ticketForm.title) return;
    try {
      const t = await ticketsApi.create({
        title: ticketForm.title, description: ticketForm.description,
        projectId: project.id, milestoneId: selectedMilestoneId.value,
        priority: ticketForm.priority, assignedTo: ticketForm.assignedTo, dueDate: ticketForm.dueDate,
      });
      tickets.push(t);
      ticketForm.title = ''; ticketForm.description = ''; ticketForm.priority = 'medium'; ticketForm.assignedTo = ''; ticketForm.dueDate = '';
      showTicketModal.value = false;
    } catch { /* ignore */ }
  });

  const addCost = $(async () => {
    if (!costForm.vendor || !costForm.amount) return;
    try {
      const cost = await projectsApi.addCost(project.id, { vendor: costForm.vendor, amount: Number(costForm.amount), category: costForm.category });
      project.externalCostsList.push(cost);
      project.externalCosts += cost.amount;
      project.netProfit = project.received - project.externalCosts;
      costForm.vendor = ''; costForm.amount = ''; costForm.category = 'hosting';
      showCostModal.value = false;
    } catch { /* ignore */ }
  });

  const removeCost = $(async (costId: string) => {
    const idx = project.externalCostsList.findIndex(c => c.id === costId);
    if (idx > -1) {
      const amt = project.externalCostsList[idx].amount;
      try {
        await projectsApi.deleteCost(project.id, costId);
        project.externalCostsList.splice(idx, 1);
        project.externalCosts -= amt;
        project.netProfit = project.received - project.externalCosts;
      } catch { /* ignore */ }
    }
  });

  const milestoneIcon = (status: string) => ({ completed: '✅', active: '⚡', locked: '🔒', pending: '⏳' }[status] || '⏳');
  const filteredTickets = tickets.filter(t => !selectedMilestoneId.value || t.milestoneId === selectedMilestoneId.value || t.projectId === project.id);

  if (loading.value) {
    return <MainLayout title="Loading..." subtitle=""><div style="padding:60px;text-align:center;color:var(--text-secondary);">Loading project...</div></MainLayout>;
  }

  return (
    <MainLayout title={project.name} subtitle={project.clientName}>
      <div class="flex justify-between items-center mb-4">
        <button class="btn btn-secondary btn-sm" onClick$={() => nav('/projects')}>← Back to Projects</button>
        <div class="flex gap-2">
          <span class={`badge ${statusBadge(project.status)}`}>{statusLabel(project.status)}</span>
          <button class="btn btn-secondary btn-sm" onClick$={() => { showMilestoneModal.value = true; }}>+ Milestone</button>
          <button class="btn btn-primary btn-sm" onClick$={() => { showTicketModal.value = true; }}>+ Ticket</button>
        </div>
      </div>

      {successMsg.value && <div class="alert alert-success mb-4">{successMsg.value}</div>}

      <div class="finance-bar mb-6">
        <div class="finance-item"><div class="finance-item-label">Total Budget</div><div class="finance-item-value">{formatPKR(project.budget)}</div></div>
        <div class="finance-item"><div class="finance-item-label">Received</div><div class="finance-item-value green">{formatPKR(project.received)}</div></div>
        <div class="finance-item"><div class="finance-item-label">Outstanding</div><div class="finance-item-value orange">{formatPKR(project.outstanding)}</div></div>
        <div class="finance-item"><div class="finance-item-label">Ext. Costs</div><div class="finance-item-value red">{formatPKR(project.externalCosts)}</div></div>
        <div class="finance-item"><div class="finance-item-label">Net Profit</div><div class="finance-item-value green">{formatPKR(project.netProfit)}</div></div>
      </div>

      <div class="flex gap-6">
        <div style="flex:1;min-width:0;">
          <div class="card mb-4">
            <div class="card-header">
              <h3 class="card-title">Milestone Timeline</h3>
              <span class="text-sm text-secondary">{project.milestones.filter((m: Milestone)=>m.status==='completed').length} of {project.milestones.length} completed</span>
            </div>
            <div class="milestone-rail">
              {project.milestones.map((m: Milestone, i: number) => (
                <>
                  {i > 0 && <div key={`conn-${m.id}`} class={`milestone-connector ${project.milestones[i-1].status==='completed' ? 'done' : ''}`}></div>}
                  <div key={m.id} class="milestone-node" onClick$={() => { selectedMilestoneId.value = m.id; }}>
                    <div class={`milestone-circle ${m.status}`}>{milestoneIcon(m.status)}</div>
                    <div class={`milestone-name ${m.status === 'active' ? 'active' : ''}`}>{m.name}</div>
                    <div class="milestone-gates-dots">
                      {m.gates.map(g => <div key={g.id} class={`gate-dot ${g.isMet ? 'met' : 'unmet'}`}></div>)}
                    </div>
                  </div>
                </>
              ))}
            </div>
          </div>

          {selectedMilestone && (
            <div class="milestone-panel selected mb-4">
              <div class="flex justify-between items-start mb-3">
                <div>
                  <h4 class="font-semibold">{selectedMilestone.name}</h4>
                  <div class="text-sm text-secondary mt-1">Invoice: {formatPKR(selectedMilestone.invoiceAmount)} — <span class={`badge ${statusBadge(selectedMilestone.invoiceStatus)}`} style="font-size:11px;">{statusLabel(selectedMilestone.invoiceStatus)}</span></div>
                </div>
                <div class="flex gap-2">
                  <span class={`badge ${statusBadge(selectedMilestone.status)}`}>{statusLabel(selectedMilestone.status)}</span>
                  {selectedMilestone.status === 'active' && (
                    <button class={`btn btn-sm ${allGatesMet ? 'btn-success' : 'btn-secondary'}`} disabled={!allGatesMet} onClick$={closeMilestone}>
                      {allGatesMet ? '✅ Close Milestone' : '🔒 Gates Unmet'}
                    </button>
                  )}
                </div>
              </div>
              {selectedMilestone.status === 'active' && (
                <div class={`alert ${allGatesMet ? 'alert-success' : 'alert-warning'} mb-3`}>
                  {allGatesMet ? '✅ All conditions met — ready to close milestone' : `⚠️ ${selectedMilestone.gates.filter(g=>!g.isMet).length} condition(s) unmet — cannot close milestone`}
                </div>
              )}
              <div class="section-title">Gate Conditions</div>
              {selectedMilestone.gates.map(gate => (
                <div key={gate.id} class="gate-row">
                  <input type="checkbox" class="checkbox" checked={gate.isMet}
                    disabled={selectedMilestone.status === 'completed' || selectedMilestone.status === 'locked'}
                    onChange$={() => toggleGate(selectedMilestone.id, gate.id)} />
                  <span class={`gate-text ${gate.isMet ? 'met' : ''}`}>{gate.condition}</span>
                  {!gate.isMet && selectedMilestone.status === 'active' && <span class="gate-badge-unmet">REQUIRED</span>}
                  <span class="gate-status-icon">{gate.isMet ? '✅' : '❌'}</span>
                </div>
              ))}
            </div>
          )}

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Tickets{selectedMilestone ? ` — ${selectedMilestone.name}` : ''}</h3>
              <button class="btn btn-secondary btn-sm" onClick$={() => { showTicketModal.value = true; }}>+ New Ticket</button>
            </div>
            <div class="table-wrapper" style="border:none;border-radius:0;">
              <table class="table">
                <thead>
                  <tr class="table-row-header">
                    <th class="table-cell">ID</th><th class="table-cell">Title</th>
                    <th class="table-cell">Priority</th><th class="table-cell">Status</th>
                    <th class="table-cell">Assigned</th><th class="table-cell">Due</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.length === 0 && <tr><td colSpan={6} class="table-cell text-center text-secondary" style="padding:24px;">No tickets yet.</td></tr>}
                  {filteredTickets.map(t => (
                    <tr key={t.id} class="table-row">
                      <td class="table-cell text-xs text-secondary font-medium">{t.id}</td>
                      <td class="table-cell font-medium">{t.title}</td>
                      <td class="table-cell"><span class={`badge ${statusBadge(t.priority)}`}>{t.priority}</span></td>
                      <td class="table-cell"><span class={`badge ${statusBadge(t.status)}`}>{statusLabel(t.status)}</span></td>
                      <td class="table-cell text-sm">{t.assignedTo || '—'}</td>
                      <td class="table-cell text-sm text-secondary">{t.dueDate || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div style="width:280px;flex-shrink:0;display:flex;flex-direction:column;gap:16px;">
          <div class="card">
            <div class="card-header"><h3 class="card-title">Client</h3></div>
            <div class="card-body">
              <div class="flex items-center gap-3 mb-3">
                <div class="sidebar-user-avatar" style="width:40px;height:40px;font-size:14px;">{project.clientName.split(' ').map((n:string)=>n[0]).join('').toUpperCase().slice(0,2)}</div>
                <div>
                  <div class="font-medium">{project.clientName}</div>
                  <button class="text-xs" style="color:var(--brand-primary);background:none;border:none;cursor:pointer;padding:0;" onClick$={() => nav('/clients')}>View Client Profile →</button>
                </div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header"><h3 class="card-title">Financials</h3></div>
            <div class="card-body">
              {[['Budget', formatPKR(project.budget), ''], ['Received', formatPKR(project.received), 'text-success'], ['Outstanding', formatPKR(project.outstanding), 'text-warning'], ['Ext. Costs', formatPKR(project.externalCosts), 'text-danger'], ['Net Profit', formatPKR(project.netProfit), 'text-success font-bold']].map(([label, val, cls]) => (
                <div key={label} class="flex justify-between items-center mb-2">
                  <span class="text-sm text-secondary">{label}</span>
                  <span class={`text-sm font-medium ${cls}`}>{val}</span>
                </div>
              ))}
              <div class="divider" style="margin:8px 0;"></div>
              <div class="progress-bar" style="width:100%;height:6px;display:block;margin:0;">
                <div class="progress-fill" style={`width:${project.budget > 0 ? Math.min(100, Math.round(project.received/project.budget*100)) : 0}%`}></div>
              </div>
              <div class="text-xs text-secondary text-right mt-1">{project.budget > 0 ? Math.round(project.received/project.budget*100) : 0}% received</div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">External Costs</h3>
              <button class="btn btn-secondary btn-sm" onClick$={() => { showCostModal.value = true; }}>+ Add</button>
            </div>
            <div class="card-body">
              {project.externalCostsList.length === 0 && <div class="text-sm text-secondary">No external costs recorded.</div>}
              {project.externalCostsList.map(cost => (
                <div key={cost.id} class="cost-row">
                  <div class="cost-vendor">{cost.vendor}</div>
                  <div class="cost-amount">-{formatPKR(cost.amount)}</div>
                  <div class="cost-actions">
                    <button class="btn btn-danger btn-sm" style="height:24px;padding:0 8px;font-size:11px;" onClick$={() => removeCost(cost.id)}>Remove</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Milestone Modal */}
      {showMilestoneModal.value && (
        <div class="modal-backdrop" onClick$={() => { showMilestoneModal.value = false; }}>
          <div class="modal" onClick$={(e) => e.stopPropagation()}>
            <div class="modal-header"><h2 class="modal-title">Add Milestone</h2><button class="modal-close" onClick$={() => { showMilestoneModal.value = false; }}>✕</button></div>
            <div class="modal-body">
              <div class="input-group"><label class="input-label">Milestone Name *</label><input type="text" class="input input-md" placeholder="e.g., Backend Development" value={milestoneForm.name} onInput$={(e) => { milestoneForm.name = (e.target as HTMLInputElement).value; }} /></div>
              <div class="input-group"><label class="input-label">Invoice Amount (PKR) *</label><input type="number" class="input input-md" placeholder="90000" value={milestoneForm.invoiceAmount} onInput$={(e) => { milestoneForm.invoiceAmount = (e.target as HTMLInputElement).value; }} /></div>
              <div class="section-title" style="margin-bottom:12px;">Gate Conditions</div>
              {(['gate1','gate2','gate3'] as const).map((key, i) => (
                <div key={key} class="input-group"><label class="input-label">Condition {i+1}</label><input type="text" class="input input-md" placeholder={i===0?'Invoice paid':i===1?'Client approval':'QA sign-off'} value={milestoneForm[key]} onInput$={(e) => { milestoneForm[key] = (e.target as HTMLInputElement).value; }} /></div>
              ))}
            </div>
            <div class="modal-footer"><button class="btn btn-secondary btn-md" onClick$={() => { showMilestoneModal.value = false; }}>Cancel</button><button class="btn btn-primary btn-md" onClick$={createMilestone}>Create Milestone</button></div>
          </div>
        </div>
      )}

      {/* Ticket Modal */}
      {showTicketModal.value && (
        <div class="modal-backdrop" onClick$={() => { showTicketModal.value = false; }}>
          <div class="modal" onClick$={(e) => e.stopPropagation()}>
            <div class="modal-header"><h2 class="modal-title">Create Ticket</h2><button class="modal-close" onClick$={() => { showTicketModal.value = false; }}>✕</button></div>
            <div class="modal-body">
              <div class="input-group"><label class="input-label">Title *</label><input type="text" class="input input-md" placeholder="Describe the issue..." value={ticketForm.title} onInput$={(e) => { ticketForm.title = (e.target as HTMLInputElement).value; }} /></div>
              <div class="input-group"><label class="input-label">Description</label><textarea class="input input-textarea" placeholder="Detailed description..." onInput$={(e) => { ticketForm.description = (e.target as HTMLTextAreaElement).value; }}>{ticketForm.description}</textarea></div>
              <div class="flex gap-3">
                <div class="input-group flex-1"><label class="input-label">Priority</label><select class="input input-md" value={ticketForm.priority} onChange$={(e) => { ticketForm.priority = (e.target as HTMLSelectElement).value; }}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></div>
                <div class="input-group flex-1"><label class="input-label">Assigned To</label><input type="text" class="input input-md" placeholder="Team member name" value={ticketForm.assignedTo} onInput$={(e) => { ticketForm.assignedTo = (e.target as HTMLInputElement).value; }} /></div>
              </div>
              <div class="input-group" style="margin-bottom:0;"><label class="input-label">Due Date</label><input type="date" class="input input-md" value={ticketForm.dueDate} onInput$={(e) => { ticketForm.dueDate = (e.target as HTMLInputElement).value; }} /></div>
            </div>
            <div class="modal-footer"><button class="btn btn-secondary btn-md" onClick$={() => { showTicketModal.value = false; }}>Cancel</button><button class="btn btn-primary btn-md" onClick$={createTicket}>Create Ticket</button></div>
          </div>
        </div>
      )}

      {/* Cost Modal */}
      {showCostModal.value && (
        <div class="modal-backdrop" onClick$={() => { showCostModal.value = false; }}>
          <div class="modal modal-lg" style="max-width:400px;" onClick$={(e) => e.stopPropagation()}>
            <div class="modal-header"><h2 class="modal-title">Add External Cost</h2><button class="modal-close" onClick$={() => { showCostModal.value = false; }}>✕</button></div>
            <div class="modal-body">
              <div class="input-group"><label class="input-label">Vendor / Service *</label><input type="text" class="input input-md" placeholder="e.g., AWS Hosting" value={costForm.vendor} onInput$={(e) => { costForm.vendor = (e.target as HTMLInputElement).value; }} /></div>
              <div class="input-group"><label class="input-label">Amount (PKR) *</label><input type="number" class="input input-md" placeholder="18000" value={costForm.amount} onInput$={(e) => { costForm.amount = (e.target as HTMLInputElement).value; }} /></div>
              <div class="input-group" style="margin-bottom:0;"><label class="input-label">Category</label><select class="input input-md" value={costForm.category} onChange$={(e) => { costForm.category = (e.target as HTMLSelectElement).value; }}><option value="hosting">Hosting</option><option value="api">API / Service</option><option value="software">Software</option><option value="other">Other</option></select></div>
            </div>
            <div class="modal-footer"><button class="btn btn-secondary btn-md" onClick$={() => { showCostModal.value = false; }}>Cancel</button><button class="btn btn-primary btn-md" onClick$={addCost}>Add Cost</button></div>
          </div>
        </div>
      )}
    </MainLayout>
  );
});

export const head: DocumentHead = { title: 'Project Detail — ProjectFlow by solutionave' };
