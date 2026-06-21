import { component$, useSignal, useStore, useVisibleTask$, $ } from '@builder.io/qwik';
import type { DocumentHead } from '@builder.io/qwik-city';
import { useNavigate } from '@builder.io/qwik-city';
import { MainLayout } from '../../components/layout/MainLayout';
import { statusBadge, statusLabel } from '../../lib/mock-data';
import { tickets as ticketsApi, projects as projectsApi } from '../../lib/api';
import type { Ticket, Comment, Project } from '../../lib/types';

export default component$(() => {
  const nav = useNavigate();
  const tickets = useStore<Ticket[]>([]);
  const projectList = useStore<Project[]>([]);
  const statusFilter = useSignal('all');
  const priorityFilter = useSignal('all');
  const projectFilter = useSignal('all');
  const search = useSignal('');
  const selectedTicketId = useSignal('');
  const showCreateModal = useSignal(false);
  const newComment = useSignal('');

  const createForm = useStore({ title: '', description: '', projectId: '', milestoneId: '', priority: 'medium', assignedTo: '', dueDate: '' });
  const createError = useSignal('');

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(async () => {
    const auth = localStorage.getItem('pf_auth');
    if (!auth) { nav('/login'); return; }

    const [fetchedTickets, fetchedProjects] = await Promise.all([
      ticketsApi.getAll(),
      projectsApi.getAll(),
    ]);
    tickets.splice(0, tickets.length, ...fetchedTickets);
    projectList.splice(0, projectList.length, ...fetchedProjects);
  });

  const filtered = tickets.filter(t => {
    const sMatch = statusFilter.value === 'all' || t.status === statusFilter.value;
    const pMatch = priorityFilter.value === 'all' || t.priority === priorityFilter.value;
    const prMatch = projectFilter.value === 'all' || t.projectId === projectFilter.value;
    const sSearch = search.value === '' || t.title.toLowerCase().includes(search.value.toLowerCase()) || t.id.toLowerCase().includes(search.value.toLowerCase());
    return sMatch && pMatch && prMatch && sSearch;
  });

  const selectedTicket = tickets.find(t => t.id === selectedTicketId.value);

  const updateStatus = $(async (id: string, newStatus: string) => {
    const updated = await ticketsApi.updateStatus(id, newStatus);
    const idx = tickets.findIndex(t => t.id === id);
    if (idx !== -1) {
      tickets[idx].status = updated.status;
    }
  });

  const addComment = $(async () => {
    if (!newComment.value || !selectedTicketId.value) return;
    const comment: Comment = await ticketsApi.addComment(selectedTicketId.value, newComment.value);
    const t = tickets.find(t => t.id === selectedTicketId.value);
    if (!t) return;
    t.comments.push(comment);
    newComment.value = '';
  });

  const createTicket = $(async () => {
    if (!createForm.title || !createForm.projectId) { createError.value = 'Title and project are required.'; return; }
    const created = await ticketsApi.create({
      title: createForm.title,
      description: createForm.description,
      projectId: createForm.projectId,
      milestoneId: createForm.milestoneId,
      priority: createForm.priority,
      assignedTo: createForm.assignedTo,
      dueDate: createForm.dueDate,
    });
    tickets.push(created);
    createForm.title = ''; createForm.description = ''; createForm.projectId = '';
    createForm.milestoneId = ''; createForm.priority = 'medium'; createForm.assignedTo = ''; createForm.dueDate = '';
    createError.value = ''; showCreateModal.value = false;
  });

  const priorityBadgeClass = (p: string) => ({ high: 'badge-danger', medium: 'badge-warning', low: 'badge-neutral' }[p] || 'badge-neutral');

  const openCount = tickets.filter(t => t.status === 'open').length;
  const inProgressCount = tickets.filter(t => t.status === 'in-progress').length;
  const closedCount = tickets.filter(t => t.status === 'closed').length;

  const selectedProjectMilestones = projectList.find(p => p.id === createForm.projectId)?.milestones || [];

  return (
    <MainLayout title="Tickets" subtitle="Issue & bug tracking">
      {/* Stats */}
      <div class="grid grid-cols-4 gap-4 mb-6">
        <div class="card card-body" style="padding:16px;">
          <div class="text-xs text-secondary uppercase mb-1">Open</div>
          <div class="text-lg font-bold text-danger">{openCount}</div>
        </div>
        <div class="card card-body" style="padding:16px;">
          <div class="text-xs text-secondary uppercase mb-1">In Progress</div>
          <div class="text-lg font-bold text-warning">{inProgressCount}</div>
        </div>
        <div class="card card-body" style="padding:16px;">
          <div class="text-xs text-secondary uppercase mb-1">Closed</div>
          <div class="text-lg font-bold text-success">{closedCount}</div>
        </div>
        <div class="card card-body" style="padding:16px;">
          <div class="text-xs text-secondary uppercase mb-1">Total</div>
          <div class="text-lg font-bold">{tickets.length}</div>
        </div>
      </div>

      {/* Filters */}
      <div class="flex justify-between items-center mb-4">
        <div class="filter-row">
          <input type="search" class="input input-md" style="width:200px;" placeholder="Search tickets..."
            value={search.value} onInput$={(e) => { search.value = (e.target as HTMLInputElement).value; }} />
          <select class="filter-select" value={statusFilter.value}
            onChange$={(e) => { statusFilter.value = (e.target as HTMLSelectElement).value; }}>
            <option value="all">All Status</option>
            <option value="open">Open</option>
            <option value="in-progress">In Progress</option>
            <option value="closed">Closed</option>
          </select>
          <select class="filter-select" value={priorityFilter.value}
            onChange$={(e) => { priorityFilter.value = (e.target as HTMLSelectElement).value; }}>
            <option value="all">All Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select class="filter-select" value={projectFilter.value}
            onChange$={(e) => { projectFilter.value = (e.target as HTMLSelectElement).value; }}>
            <option value="all">All Projects</option>
            {projectList.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <button class="btn btn-primary btn-md" onClick$={() => { showCreateModal.value = true; }}>+ New Ticket</button>
      </div>

      {/* Ticket Table */}
      <div class="card">
        <div class="table-wrapper" style="border:none;border-radius:0;">
          <table class="table">
            <thead>
              <tr class="table-row-header">
                <th class="table-cell">ID</th>
                <th class="table-cell">Title</th>
                <th class="table-cell">Project</th>
                <th class="table-cell">Milestone</th>
                <th class="table-cell">Priority</th>
                <th class="table-cell">Status</th>
                <th class="table-cell">Assigned</th>
                <th class="table-cell">Due</th>
                <th class="table-cell text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && <tr><td colSpan={9} class="table-cell text-center text-secondary" style="padding:40px;">No tickets found.</td></tr>}
              {filtered.map(t => (
                <tr key={t.id} class="table-row" style="cursor:pointer;"
                  onClick$={() => { selectedTicketId.value = t.id; }}>
                  <td class="table-cell text-xs font-medium" style="color:var(--brand-primary);">{t.id}</td>
                  <td class="table-cell">
                    <div class="font-medium">{t.title}</div>
                    {t.comments.length > 0 && <div class="text-xs text-secondary">💬 {t.comments.length} comment{t.comments.length!==1?'s':''}</div>}
                  </td>
                  <td class="table-cell text-sm">{t.projectName}</td>
                  <td class="table-cell text-sm text-secondary">{t.milestoneName || '—'}</td>
                  <td class="table-cell"><span class={`badge ${priorityBadgeClass(t.priority)}`}>{t.priority}</span></td>
                  <td class="table-cell"><span class={`badge ${statusBadge(t.status)}`}>{statusLabel(t.status)}</span></td>
                  <td class="table-cell text-sm">{t.assignedTo || '—'}</td>
                  <td class="table-cell text-sm text-secondary">{t.dueDate || '—'}</td>
                  <td class="table-cell text-right">
                    <div class="flex gap-1 justify-end" onClick$={(e) => e.stopPropagation()}>
                      {t.status === 'open' && <button class="btn btn-secondary btn-sm" onClick$={() => updateStatus(t.id,'in-progress')}>Start</button>}
                      {t.status === 'in-progress' && <button class="btn btn-success btn-sm" onClick$={() => updateStatus(t.id,'closed')}>Close</button>}
                      {t.status === 'closed' && <button class="btn btn-secondary btn-sm" onClick$={() => updateStatus(t.id,'open')}>Reopen</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ticket Detail Modal */}
      {selectedTicket && (
        <div class="modal-backdrop" onClick$={() => { selectedTicketId.value = ''; }}>
          <div class="modal modal-lg" onClick$={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <div>
                <div class="text-xs text-secondary mb-1">{selectedTicket.id} · {selectedTicket.projectName}</div>
                <h2 class="modal-title">{selectedTicket.title}</h2>
              </div>
              <button class="modal-close" onClick$={() => { selectedTicketId.value = ''; }}>✕</button>
            </div>
            <div class="modal-body">
              {/* Meta */}
              <div class="flex gap-3 flex-wrap mb-4">
                <span class={`badge ${statusBadge(selectedTicket.status)}`}>{statusLabel(selectedTicket.status)}</span>
                <span class={`badge ${priorityBadgeClass(selectedTicket.priority)}`}>{selectedTicket.priority} priority</span>
                {selectedTicket.assignedTo && <span class="badge badge-neutral">👤 {selectedTicket.assignedTo}</span>}
                {selectedTicket.dueDate && <span class="badge badge-neutral">📅 {selectedTicket.dueDate}</span>}
                {selectedTicket.milestoneName && <span class="badge badge-primary">🏁 {selectedTicket.milestoneName}</span>}
              </div>

              {/* Status Actions */}
              <div class="flex gap-2 mb-4">
                {selectedTicket.status !== 'open' && <button class="btn btn-secondary btn-sm" onClick$={() => updateStatus(selectedTicket.id, 'open')}>Mark Open</button>}
                {selectedTicket.status !== 'in-progress' && <button class="btn btn-secondary btn-sm" onClick$={() => updateStatus(selectedTicket.id, 'in-progress')}>Mark In Progress</button>}
                {selectedTicket.status !== 'closed' && <button class="btn btn-success btn-sm" onClick$={() => updateStatus(selectedTicket.id, 'closed')}>Close Ticket</button>}
              </div>

              {selectedTicket.description && (
                <div class="mb-4">
                  <div class="text-xs text-secondary uppercase mb-2">Description</div>
                  <div class="text-sm" style="background:var(--bg-secondary);padding:12px;border-radius:8px;">{selectedTicket.description}</div>
                </div>
              )}

              {/* Comments */}
              <div class="section-title">Comments ({selectedTicket.comments.length})</div>
              {selectedTicket.comments.length === 0 && <div class="text-sm text-secondary mb-4">No comments yet.</div>}
              {selectedTicket.comments.map(c => (
                <div key={c.id} class="comment-item">
                  <div class="comment-avatar">{c.initials}</div>
                  <div class="comment-body">
                    <div class="comment-header">
                      <span class="comment-author">{c.userName}</span>
                      <span class="comment-time">{c.createdAt}</span>
                    </div>
                    <div class="comment-text">{c.text}</div>
                  </div>
                </div>
              ))}

              {/* Add Comment */}
              <div class="flex gap-2 mt-3">
                <textarea class="input input-textarea flex-1" style="min-height:60px;" placeholder="Add a comment..."
                  onInput$={(e) => { newComment.value = (e.target as HTMLTextAreaElement).value; }}>{newComment.value}</textarea>
              </div>
              <div class="flex justify-end mt-2">
                <button class="btn btn-primary btn-sm" disabled={!newComment.value} onClick$={addComment}>Post Comment</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Ticket Modal */}
      {showCreateModal.value && (
        <div class="modal-backdrop" onClick$={() => { showCreateModal.value = false; }}>
          <div class="modal" onClick$={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h2 class="modal-title">New Ticket</h2>
              <button class="modal-close" onClick$={() => { showCreateModal.value = false; }}>✕</button>
            </div>
            <div class="modal-body">
              {createError.value && <div class="alert alert-danger mb-4">{createError.value}</div>}
              <div class="input-group">
                <label class="input-label">Title *</label>
                <input type="text" class="input input-md" placeholder="Describe the issue..."
                  value={createForm.title} onInput$={(e) => { createForm.title = (e.target as HTMLInputElement).value; }} />
              </div>
              <div class="input-group">
                <label class="input-label">Description</label>
                <textarea class="input input-textarea" style="min-height:80px;"
                  onInput$={(e) => { createForm.description = (e.target as HTMLTextAreaElement).value; }}>{createForm.description}</textarea>
              </div>
              <div class="flex gap-3">
                <div class="input-group flex-1">
                  <label class="input-label">Project *</label>
                  <select class="input input-md" value={createForm.projectId}
                    onChange$={(e) => { createForm.projectId = (e.target as HTMLSelectElement).value; createForm.milestoneId = ''; }}>
                    <option value="">Select project...</option>
                    {projectList.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div class="input-group flex-1">
                  <label class="input-label">Milestone</label>
                  <select class="input input-md" value={createForm.milestoneId}
                    onChange$={(e) => { createForm.milestoneId = (e.target as HTMLSelectElement).value; }}>
                    <option value="">Select milestone...</option>
                    {selectedProjectMilestones.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div class="flex gap-3">
                <div class="input-group flex-1">
                  <label class="input-label">Priority</label>
                  <select class="input input-md" value={createForm.priority}
                    onChange$={(e) => { createForm.priority = (e.target as HTMLSelectElement).value; }}>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
                <div class="input-group flex-1">
                  <label class="input-label">Assign To</label>
                  <input type="text" class="input input-md" placeholder="Team member name"
                    value={createForm.assignedTo} onInput$={(e) => { createForm.assignedTo = (e.target as HTMLInputElement).value; }} />
                </div>
              </div>
              <div class="input-group" style="margin-bottom:0;">
                <label class="input-label">Due Date</label>
                <input type="date" class="input input-md" value={createForm.dueDate}
                  onInput$={(e) => { createForm.dueDate = (e.target as HTMLInputElement).value; }} />
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary btn-md" onClick$={() => { showCreateModal.value = false; }}>Cancel</button>
              <button class="btn btn-primary btn-md" onClick$={createTicket}>Create Ticket</button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
});

export const head: DocumentHead = { title: 'Tickets — ProjectFlow by solutionave' };
