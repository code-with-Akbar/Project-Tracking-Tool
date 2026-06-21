import { component$, useSignal, useStore, useVisibleTask$, $ } from '@builder.io/qwik';
import type { DocumentHead } from '@builder.io/qwik-city';
import { useNavigate } from '@builder.io/qwik-city';
import { MainLayout } from '../../components/layout/MainLayout';
import { formatPKR, statusBadge, statusLabel } from '../../lib/mock-data';
import { projects as projectsApi, milestones as milestonesApi } from '../../lib/api';
import type { Project, Milestone } from '../../lib/types';

function formatDateTimeLocal(iso?: string): string {
  if (!iso) return '';
  // datetime-local input needs "YYYY-MM-DDTHH:MM"
  return iso.slice(0, 16);
}

function formatDisplayDate(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('en-PK', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch { return iso; }
}

function isOverdue(endDate?: string): boolean {
  if (!endDate) return false;
  return new Date(endDate) < new Date();
}

export default component$(() => {
  const nav = useNavigate();
  const projectList = useStore<Project[]>([]);
  const selectedProjectId = useSignal('');
  const expandedMilestoneId = useSignal('');
  const successMsg = useSignal('');
  const loading = useSignal(true);

  // Overdue warnings
  const overdueWarnings = useStore<string[]>([]);

  // Quick add condition state
  const addingConditionToMilestoneId = useSignal('');
  const newConditionText = useSignal('');
  const addingCondition = useSignal(false);

  // Edit modal state
  const editingMilestone = useSignal<Milestone | null>(null);
  const editForm = useStore({ name: '', startDate: '', endDate: '', conditions: [] as string[], gateIds: [] as string[] });
  const editSaving = useSignal(false);
  const editError = useSignal('');

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(async () => {
    const raw = localStorage.getItem('pf_auth');
    if (!raw || !JSON.parse(raw).token) { nav('/login'); return; }
    try {
      const ps = await projectsApi.getAll();
      projectList.push(...ps);
      if (ps.length > 0) selectedProjectId.value = ps[0].id;

      // Collect overdue active milestones across all projects
      const warnings: string[] = [];
      for (const p of ps) {
        for (const m of p.milestones) {
          if (m.status === 'active' && isOverdue(m.endDate)) {
            warnings.push(`"${m.name}" in project "${p.name}" has passed its end date.`);
          }
        }
      }
      overdueWarnings.push(...warnings);
    } finally {
      loading.value = false;
    }
  });

  const currentProject = projectList.find(p => p.id === selectedProjectId.value);

  const toggleGate = $(async (projectId: string, milestoneId: string, gateId: string) => {
    const p = projectList.find(p => p.id === projectId);
    if (!p) return;
    const m = p.milestones.find((m: Milestone) => m.id === milestoneId);
    if (!m) return;
    const g = m.gates.find(g => g.id === gateId);
    if (!g) return;
    try {
      const updated = await milestonesApi.updateGate(gateId, !g.isMet);
      g.isMet = updated.isMet;
    } catch { g.isMet = !g.isMet; }
  });

  const closeMilestone = $(async (projectId: string, milestoneId: string) => {
    const p = projectList.find(p => p.id === projectId);
    if (!p) return;
    const m = p.milestones.find((m: Milestone) => m.id === milestoneId);
    if (!m || !m.gates.every(g => g.isMet)) return;
    try {
      const updated = await milestonesApi.close(milestoneId);
      Object.assign(m, updated);
      const next = p.milestones.find((nm: Milestone) => nm.order === m.order + 1);
      if (next && next.status === 'locked') next.status = 'active';
      const doneCount = p.milestones.filter((ms: Milestone) => ms.status === 'completed').length;
      p.progress = Math.round(doneCount / p.milestones.length * 100);
      successMsg.value = `Milestone "${m.name}" closed! ${next ? `"${next.name}" unlocked.` : 'Project nearly complete!'}`;
      setTimeout(() => { successMsg.value = ''; }, 4000);
    } catch (e: any) {
      successMsg.value = e.message || 'Failed to close milestone.';
    }
  });

  const openEdit = $((m: Milestone) => {
    editingMilestone.value = m;
    editForm.name = m.name;
    editForm.startDate = formatDateTimeLocal(m.startDate);
    editForm.endDate = formatDateTimeLocal(m.endDate);
    editForm.conditions = m.gates.map(g => g.condition);
    editForm.gateIds = m.gates.map(g => g.id);
    editError.value = '';
  });

  const quickAddCondition = $(async (milestoneId: string) => {
    if (!newConditionText.value.trim()) return;
    addingCondition.value = true;
    try {
      const newGate = await milestonesApi.addGate(milestoneId, newConditionText.value.trim());
      // Find and update the milestone
      for (const p of projectList) {
        const m = p.milestones.find((ms: Milestone) => ms.id === milestoneId);
        if (m) {
          m.gates.push(newGate);
          newConditionText.value = '';
          addingConditionToMilestoneId.value = '';
          break;
        }
      }
    } catch (e: any) {
      console.error('Failed to add condition:', e.message);
    } finally {
      addingCondition.value = false;
    }
  });

  const quickDeleteCondition = $(async (gateId: string, milestoneId: string) => {
    try {
      await milestonesApi.deleteGate(gateId);
      // Find and update the milestone
      for (const p of projectList) {
        const m = p.milestones.find((ms: Milestone) => ms.id === milestoneId);
        if (m) {
          m.gates = m.gates.filter(g => g.id !== gateId);
          break;
        }
      }
    } catch (e: any) {
      console.error('Failed to delete condition:', e.message);
    }
  });

  const saveEdit = $(async () => {
    const m = editingMilestone.value;
    if (!m || !editForm.name.trim()) { editError.value = 'Name is required.'; return; }
    editSaving.value = true;
    editError.value = '';
    try {
      // Save milestone name/dates
      const updated = await milestonesApi.update(m.id, {
        name: editForm.name,
        startDate: editForm.startDate || undefined,
        endDate: editForm.endDate || undefined,
      });

      // Handle condition changes: add new, remove deleted
      const originalCount = editForm.gateIds.length;
      const newCount = editForm.conditions.length;

      // Add new conditions
      for (let i = originalCount; i < newCount; i++) {
        if (editForm.conditions[i].trim()) {
          await milestonesApi.addGate(m.id, editForm.conditions[i].trim());
        }
      }

      // Delete removed conditions
      if (newCount < originalCount) {
        for (let i = newCount; i < originalCount; i++) {
          await milestonesApi.deleteGate(editForm.gateIds[i]);
        }
      }

      // Reload the full milestone to get updated gates
      const projectId = updated.projectId;
      const p = projectList.find(pr => pr.id === projectId);
      if (p) {
        const refreshed = await projectsApi.getById(projectId);
        const msIdx = p.milestones.findIndex((pm: Milestone) => pm.id === m.id);
        if (msIdx !== -1) {
          Object.assign(p.milestones[msIdx], refreshed.milestones[msIdx]);
        }
      }

      editingMilestone.value = null;
      successMsg.value = `Milestone "${editForm.name}" updated.`;
      setTimeout(() => { successMsg.value = ''; }, 3000);
    } catch (e: any) {
      editError.value = e.message || 'Failed to update milestone.';
    } finally {
      editSaving.value = false;
    }
  });

  const milestoneIcon = (status: string) => ({ completed: '✅', active: '⚡', locked: '🔒', pending: '⏳' }[status] || '⏳');

  return (
    <MainLayout title="Milestones" subtitle="Gate management across all projects">
      {/* Overdue warning banners */}
      {overdueWarnings.map((w, i) => (
        <div key={i} class="alert alert-danger mb-2" style="display:flex;justify-content:space-between;align-items:center;">
          <span>⚠️ Overdue: {w}</span>
          <button style="background:none;border:none;cursor:pointer;font-size:16px;color:inherit;" onClick$={() => { overdueWarnings.splice(i, 1); }}>✕</button>
        </div>
      ))}

      {successMsg.value && <div class="alert alert-success mb-4">{successMsg.value}</div>}

      {loading.value ? (
        <div class="card" style="padding:60px;text-align:center;color:var(--text-secondary);">Loading...</div>
      ) : (
        <>
          <div class="flex justify-between items-center mb-6">
            <div class="filter-row">
              <label class="text-sm font-medium text-secondary">Select Project:</label>
              <select class="filter-select" style="min-width:240px;" value={selectedProjectId.value}
                onChange$={(e) => { selectedProjectId.value = (e.target as HTMLSelectElement).value; expandedMilestoneId.value = ''; }}>
                {projectList.map(p => <option key={p.id} value={p.id}>{p.name + ' — ' + p.clientName}</option>)}
              </select>
            </div>
            {currentProject && (
              <div class="flex gap-3 items-center">
                <span class="text-sm text-secondary">{currentProject.milestones.filter((m: Milestone)=>m.status==='completed').length}/{currentProject.milestones.length} done</span>
                <div class="progress-bar" style="width:100px;height:6px;display:inline-block;">
                  <div class="progress-fill" style={`width:${currentProject.progress}%`}></div>
                </div>
                <span class="text-sm font-medium">{currentProject.progress}%</span>
              </div>
            )}
          </div>

          {currentProject && (
            <>
              <div class="card mb-6">
                <div class="card-header"><h3 class="card-title">Timeline — {currentProject.name}</h3></div>
                <div class="milestone-rail">
                  {currentProject.milestones.map((m: Milestone, i: number) => (
                    <>
                      {i > 0 && <div key={`conn-${m.id}`} class={`milestone-connector ${currentProject.milestones[i-1].status==='completed' ? 'done' : ''}`}></div>}
                      <div key={m.id} class="milestone-node" onClick$={() => { expandedMilestoneId.value = expandedMilestoneId.value === m.id ? '' : m.id; }}>
                        <div class={`milestone-circle ${m.status}`}>{milestoneIcon(m.status)}</div>
                        <div class={`milestone-name ${m.status==='active' ? 'active' : ''}`}>{m.name}</div>
                        <div class="milestone-gates-dots">
                          {m.gates.map(g => <div key={g.id} class={`gate-dot ${g.isMet ? 'met' : 'unmet'}`}></div>)}
                        </div>
                      </div>
                    </>
                  ))}
                </div>
              </div>

              {currentProject.milestones.map((m: Milestone) => {
                const allMet = m.gates.every(g => g.isMet);
                const metCount = m.gates.filter(g => g.isMet).length;
                const isExpanded = expandedMilestoneId.value === m.id;
                const overdue = m.status === 'active' && isOverdue(m.endDate);
                return (
                  <div key={m.id} class={`milestone-panel ${isExpanded ? 'selected' : ''} mb-3`} style={overdue ? 'border-left:3px solid #dc3545;' : ''}>
                    <div class="flex justify-between items-center" style="cursor:pointer;" onClick$={() => { expandedMilestoneId.value = isExpanded ? '' : m.id; }}>
                      <div class="flex items-center gap-3">
                        <div class={`milestone-circle ${m.status}`} style="width:32px;height:32px;font-size:14px;">{milestoneIcon(m.status)}</div>
                        <div>
                          <div class="font-semibold">
                            {m.name}
                            {overdue && <span class="badge" style="background:#dc3545;color:#fff;margin-left:8px;font-size:10px;">OVERDUE</span>}
                          </div>
                          <div class="text-xs text-secondary">
                            Invoice: {formatPKR(m.invoiceAmount)} · Gates: {metCount}/{m.gates.length} met · Order #{m.order}
                            {m.startDate && <> · Start: {formatDisplayDate(m.startDate)}</>}
                            {m.endDate && <> · End: {formatDisplayDate(m.endDate)}</>}
                          </div>
                        </div>
                      </div>
                      <div class="flex items-center gap-2">
                        <span class={`badge ${statusBadge(m.status)}`}>{statusLabel(m.status)}</span>
                        <span class={`badge ${statusBadge(m.invoiceStatus)}`}>{statusLabel(m.invoiceStatus)}</span>
                        <button class="btn btn-secondary btn-sm" style="padding:4px 10px;"
                          onClick$={(e) => { e.stopPropagation(); openEdit(m); }}>
                          ✏️ Edit
                        </button>
                        <span class="text-secondary" style="font-size:18px;">{isExpanded ? '▲' : '▼'}</span>
                      </div>
                    </div>

                    {isExpanded && (
                      <div style="margin-top:16px;" onClick$={(e) => e.stopPropagation()}>
                        {overdue && (
                          <div class="alert alert-danger mb-3">
                            ⚠️ This milestone has exceeded its end date ({formatDisplayDate(m.endDate)}). Please take action.
                          </div>
                        )}
                        {m.status === 'active' && !overdue && (
                          <div class={`alert ${allMet ? 'alert-success' : 'alert-warning'} mb-3`}>
                            {allMet ? '✅ All gates met — ready to close!' : `⚠️ ${m.gates.filter(g=>!g.isMet).length} gate(s) blocking closure`}
                          </div>
                        )}
                        {m.status === 'locked' && <div class="alert alert-danger mb-3">🔒 This milestone is locked. Close the previous milestone to unlock it.</div>}

                        {/* Date summary */}
                        {(m.startDate || m.endDate) && (
                          <div class="flex gap-4 mb-3" style="font-size:13px;color:var(--text-secondary);">
                            {m.startDate && <span>🟢 Started: <strong>{formatDisplayDate(m.startDate)}</strong></span>}
                            {m.endDate && <span style={overdue ? 'color:#dc3545;font-weight:600;' : ''}>🔴 Deadline: <strong>{formatDisplayDate(m.endDate)}</strong></span>}
                          </div>
                        )}

                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                          <div class="section-title" style="margin:0;">Gate Conditions ({m.gates.length})</div>
                          {m.status !== 'completed' && m.status !== 'locked' && (
                            <button class="btn btn-secondary btn-sm" style="padding:4px 10px;"
                              onClick$={() => { addingConditionToMilestoneId.value = addingConditionToMilestoneId.value === m.id ? '' : m.id; }}>
                              ➕ Add
                            </button>
                          )}
                        </div>
                        {m.gates.length === 0 ? (
                          <div style="padding:12px;color:var(--text-tertiary);font-size:13px;text-align:center;">No conditions yet</div>
                        ) : (
                          <div style="display:flex;flex-direction:column;gap:6px;">
                            {m.gates.map(g => (
                              <div key={g.id} style="display:flex;align-items:center;gap:8px;padding:8px;background:var(--bg-secondary);border-radius:4px;">
                                <input type="checkbox" class="checkbox" checked={g.isMet}
                                  disabled={m.status === 'completed' || m.status === 'locked'}
                                  onChange$={() => toggleGate(currentProject.id, m.id, g.id)} />
                                <span class={`gate-text ${g.isMet ? 'met' : ''}`} style="flex:1;">{g.condition}</span>
                                {!g.isMet && m.status === 'active' && <span class="gate-badge-unmet" style="font-size:10px;">REQUIRED</span>}
                                <span class="gate-status-icon">{g.isMet ? '✅' : '❌'}</span>
                                {m.status !== 'completed' && m.status !== 'locked' && (
                                  <button style="background:none;border:none;cursor:pointer;color:var(--text-tertiary);font-size:14px;padding:0;opacity:0.6;hover:opacity:1;"
                                    onClick$={() => quickDeleteCondition(g.id, m.id)}>
                                    ✕
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Quick Add Condition */}
                        {addingConditionToMilestoneId.value === m.id && m.status !== 'completed' && m.status !== 'locked' && (
                          <div style="display:flex;gap:6px;margin-top:8px;">
                            <input type="text" class="input input-md" style="flex:1;padding:6px;font-size:12px;height:32px;"
                              placeholder="Type condition..." autoFocus
                              value={newConditionText.value}
                              onInput$={(e) => { newConditionText.value = (e.target as HTMLInputElement).value; }}
                              onKeyDown$={(e) => { if (e.key === 'Enter') quickAddCondition(m.id); }}
                            />
                            <button class={`btn btn-primary btn-sm ${addingCondition.value ? 'btn-loading' : ''}`}
                              disabled={addingCondition.value || !newConditionText.value.trim()}
                              style="padding:6px 10px;height:32px;white-space:nowrap;"
                              onClick$={() => quickAddCondition(m.id)}>
                              {addingCondition.value ? '...' : 'Add'}
                            </button>
                            <button class="btn btn-secondary btn-sm" style="padding:6px 10px;height:32px;"
                              onClick$={() => { addingConditionToMilestoneId.value = ''; newConditionText.value = ''; }}>
                              ✕
                            </button>
                          </div>
                        )}
                        {m.status === 'active' && (
                          <div class="flex justify-end mt-3">
                            <button class={`btn btn-md ${allMet ? 'btn-success' : 'btn-secondary'}`}
                              disabled={!allMet} onClick$={() => closeMilestone(currentProject.id, m.id)}>
                              {allMet ? '✅ Close Milestone' : '🔒 Gates Unmet — Cannot Close'}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}

          {projectList.length === 0 && (
            <div class="card" style="padding:60px;text-align:center;color:var(--text-secondary);">No projects yet. <a href="/projects" style="color:var(--brand-primary)">Create one</a>.</div>
          )}
        </>
      )}

      {/* Edit Milestone Modal */}
      {editingMilestone.value && (
        <div class="modal-backdrop" onClick$={() => { editingMilestone.value = null; }}>
          <div class="modal" onClick$={(e) => e.stopPropagation()} style="max-width:600px;max-height:90vh;overflow-y:auto;">
            <div class="modal-header">
              <h2 class="modal-title">Edit Milestone</h2>
              <button class="modal-close" onClick$={() => { editingMilestone.value = null; }}>✕</button>
            </div>
            <div class="modal-body">
              {editError.value && <div class="alert alert-danger mb-4">{editError.value}</div>}
              <div class="input-group">
                <label class="input-label">Milestone Name *</label>
                <input type="text" class="input input-md" placeholder="E.g., Phase 1 — Design"
                  value={editForm.name} onInput$={(e) => { editForm.name = (e.target as HTMLInputElement).value; }} />
              </div>
              <div class="input-group">
                <label class="input-label">Start Date & Time</label>
                <input type="datetime-local" class="input input-md"
                  value={editForm.startDate}
                  onInput$={(e) => { editForm.startDate = (e.target as HTMLInputElement).value; }} />
                <div class="text-xs text-secondary" style="margin-top:4px;">When this milestone begins</div>
              </div>
              <div class="input-group">
                <label class="input-label">End Date & Time (Deadline)</label>
                <input type="datetime-local" class="input input-md"
                  value={editForm.endDate}
                  onInput$={(e) => { editForm.endDate = (e.target as HTMLInputElement).value; }} />
                <div class="text-xs text-secondary" style="margin-top:4px;">A warning will appear if the deadline passes while still active</div>
              </div>

              {/* Conditions Editor */}
              <div style="border-top:1px solid var(--border-light);padding-top:16px;margin-top:16px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                  <label class="input-label" style="margin:0;">Gate Conditions ({editForm.conditions.length})</label>
                  <button class="btn btn-secondary btn-sm" style="padding:4px 10px;" onClick$={() => { editForm.conditions.push(''); }}>
                    ➕ Add
                  </button>
                </div>

                {editForm.conditions.length === 0 ? (
                  <div style="padding:12px;background:var(--bg-secondary);border-radius:6px;color:var(--text-secondary);font-size:13px;text-align:center;">
                    No conditions yet. Add one to track milestone completion.
                  </div>
                ) : (
                  <div style="display:flex;flex-direction:column;gap:8px;">
                    {editForm.conditions.map((cond, i) => (
                      <div key={i} style="display:flex;gap:8px;align-items:center;">
                        <input type="text" class="input input-md" style="flex:1;" placeholder="E.g., Design approved, Code reviewed"
                          value={cond}
                          onInput$={(e) => { editForm.conditions[i] = (e.target as HTMLInputElement).value; }} />
                        <button class="btn btn-danger btn-sm" style="padding:8px 12px;white-space:nowrap;"
                          onClick$={() => { editForm.conditions.splice(i, 1); }}>
                          ✕ Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary btn-md" onClick$={() => { editingMilestone.value = null; }}>Cancel</button>
              <button class={`btn btn-primary btn-md ${editSaving.value ? 'btn-loading' : ''}`}
                disabled={editSaving.value} onClick$={saveEdit}>
                {editSaving.value ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
});

export const head: DocumentHead = { title: 'Milestones — ProjectFlow by solutionave' };
