import { component$, useSignal, useStore, useVisibleTask$, $ } from '@builder.io/qwik';
import type { DocumentHead } from '@builder.io/qwik-city';
import { useNavigate } from '@builder.io/qwik-city';
import { MainLayout } from '../../components/layout/MainLayout';
import { formatPKR, statusBadge, statusLabel } from '../../lib/mock-data';
import { projects as projectsApi, clients as clientsApi } from '../../lib/api';
import type { Project, Client } from '../../lib/types';

export default component$(() => {
  const nav = useNavigate();
  const projectList = useStore<Project[]>([]);
  const clientList = useStore<Client[]>([]);
  const showModal = useSignal(false);
  const statusFilter = useSignal('all');
  const search = useSignal('');
  const loading = useSignal(true);
  const saving = useSignal(false);

  // Client combobox state
  const clientSearch = useSignal('');
  const clientDropdownOpen = useSignal(false);
  const selectedClientName = useSignal('');
  const creatingClient = useSignal(false);

  const form = useStore({ name: '', clientId: '', budget: '', dueDate: '', description: '' });
  const formError = useSignal('');

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(async () => {
    const raw = localStorage.getItem('pf_auth');
    if (!raw || !JSON.parse(raw).token) { nav('/login'); return; }
    try {
      const [ps, cs] = await Promise.all([projectsApi.getAll(), clientsApi.getAll()]);
      projectList.push(...ps);
      clientList.push(...cs);
    } finally {
      loading.value = false;
    }
  });

  const filtered = projectList.filter(p => {
    const matchStatus = statusFilter.value === 'all' || p.status === statusFilter.value;
    const matchSearch = p.name.toLowerCase().includes(search.value.toLowerCase()) || p.clientName.toLowerCase().includes(search.value.toLowerCase());
    return matchStatus && matchSearch;
  });

  const filteredClients = clientList.filter(c =>
    c.companyName.toLowerCase().includes(clientSearch.value.toLowerCase())
  );

  const selectClient = $((client: Client) => {
    form.clientId = client.id;
    selectedClientName.value = client.companyName;
    clientSearch.value = client.companyName;
    clientDropdownOpen.value = false;
  });

  const createAndSelectClient = $(async () => {
    const name = clientSearch.value.trim();
    if (!name) return;
    creatingClient.value = true;
    try {
      const newClient = await clientsApi.create({
        companyName: name, contactName: name,
        email: '', phone: '', address: '', taxId: '', notes: '',
      });
      clientList.push(newClient);
      form.clientId = newClient.id;
      selectedClientName.value = newClient.companyName;
      clientSearch.value = newClient.companyName;
      clientDropdownOpen.value = false;
    } catch {
      formError.value = 'Failed to create client.';
    } finally {
      creatingClient.value = false;
    }
  });

  const handleCreate = $(async () => {
    if (!form.name || !form.clientId || !form.budget) { formError.value = 'Name, client, and budget are required.'; return; }
    saving.value = true;
    formError.value = '';
    try {
      const newProject = await projectsApi.create({
        name: form.name, clientId: form.clientId, budget: Number(form.budget),
        dueDate: form.dueDate || '', description: form.description,
      });
      projectList.push(newProject);
      form.name = ''; form.clientId = ''; form.budget = ''; form.dueDate = ''; form.description = '';
      clientSearch.value = ''; selectedClientName.value = '';
      showModal.value = false;
    } catch (e: any) {
      formError.value = e.message || 'Failed to create project.';
    } finally {
      saving.value = false;
    }
  });

  const exactMatch = clientList.some(c => c.companyName.toLowerCase() === clientSearch.value.toLowerCase().trim());

  return (
    <MainLayout title="Projects" subtitle={`${projectList.length} projects total`}>
      <div class="flex justify-between items-center mb-6">
        <div class="filter-row">
          <input type="search" class="input input-md" style="width:240px;" placeholder="Search projects..."
            value={search.value} onInput$={(e) => { search.value = (e.target as HTMLInputElement).value; }} />
          <select class="filter-select" value={statusFilter.value}
            onChange$={(e) => { statusFilter.value = (e.target as HTMLSelectElement).value; }}>
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        <button class="btn btn-primary btn-md" onClick$={() => { showModal.value = true; }}>+ New Project</button>
      </div>

      {/* Stats Row */}
      <div class="grid grid-cols-4 gap-4 mb-6">
        {(['active','pending','completed'] as const).map(s => {
          const count = projectList.filter(p => p.status === s).length;
          const total = projectList.filter(p => p.status === s).reduce((acc, p) => acc + p.budget, 0);
          return (
            <div key={s} class="card card-body" style="padding:16px;">
              <div class="text-xs text-secondary uppercase mb-1">{s} Projects</div>
              <div class="text-lg font-bold">{count}</div>
              <div class="text-xs text-secondary">{formatPKR(total)} total</div>
            </div>
          );
        })}
        <div class="card card-body" style="padding:16px;">
          <div class="text-xs text-secondary uppercase mb-1">Total Budget</div>
          <div class="text-lg font-bold">{formatPKR(projectList.reduce((s,p) => s+p.budget,0))}</div>
          <div class="text-xs text-secondary">{projectList.length} projects</div>
        </div>
      </div>

      {loading.value ? (
        <div class="card" style="padding:60px;text-align:center;color:var(--text-secondary);">Loading projects...</div>
      ) : (
        <div class="card">
          <div class="table-wrapper" style="border:none;border-radius:0;">
            <table class="table">
              <thead>
                <tr class="table-row-header">
                  <th class="table-cell">Project Name</th>
                  <th class="table-cell">Client</th>
                  <th class="table-cell">Status</th>
                  <th class="table-cell">Progress</th>
                  <th class="table-cell">Budget</th>
                  <th class="table-cell">Received</th>
                  <th class="table-cell">Due Date</th>
                  <th class="table-cell text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr><td class="table-cell text-center text-secondary" colSpan={8} style="padding:40px;">No projects found.</td></tr>
                )}
                {filtered.map(p => (
                  <tr key={p.id} class="table-row" style="cursor:pointer;" onClick$={() => nav(`/projects/${p.id}`)}>
                    <td class="table-cell">
                      <div class="font-medium">{p.name}</div>
                      <div class="text-xs text-secondary truncate" style="max-width:200px;">{p.description}</div>
                    </td>
                    <td class="table-cell text-sm">{p.clientName}</td>
                    <td class="table-cell"><span class={`badge ${statusBadge(p.status)}`}>{statusLabel(p.status)}</span></td>
                    <td class="table-cell">
                      <div class="flex items-center gap-2">
                        <div class="progress-bar"><div class="progress-fill" style={`width:${p.progress}%`}></div></div>
                        <span class="text-xs text-secondary">{p.progress}%</span>
                      </div>
                    </td>
                    <td class="table-cell font-medium">{formatPKR(p.budget)}</td>
                    <td class="table-cell text-success">{formatPKR(p.received)}</td>
                    <td class="table-cell text-sm text-secondary">{p.dueDate}</td>
                    <td class="table-cell text-right">
                      <button class="btn btn-secondary btn-sm" onClick$={(e) => { e.stopPropagation(); nav(`/projects/${p.id}`); }}>View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal.value && (
        <div class="modal-backdrop" onClick$={() => { showModal.value = false; clientDropdownOpen.value = false; }}>
          <div class="modal" onClick$={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h2 class="modal-title">Create New Project</h2>
              <button class="modal-close" onClick$={() => { showModal.value = false; clientDropdownOpen.value = false; }}>✕</button>
            </div>
            <div class="modal-body">
              {formError.value && <div class="alert alert-danger mb-4">{formError.value}</div>}
              <div class="input-group">
                <label class="input-label">Project Name *</label>
                <input type="text" class="input input-md" placeholder="E.g., E-Commerce Platform"
                  value={form.name} onInput$={(e) => { form.name = (e.target as HTMLInputElement).value; }} />
              </div>

              {/* Searchable Client Combobox */}
              <div class="input-group" style="position:relative;">
                <label class="input-label">
                  Client *
                  {form.clientId && <span class="text-xs text-success" style="margin-left:8px;">✓ Selected</span>}
                </label>
                <div style="position:relative;">
                  <input
                    type="text"
                    class="input input-md"
                    placeholder="Search or create client..."
                    value={clientSearch.value}
                    onInput$={(e) => {
                      clientSearch.value = (e.target as HTMLInputElement).value;
                      clientDropdownOpen.value = true;
                      if (!clientSearch.value) { form.clientId = ''; selectedClientName.value = ''; }
                    }}
                    onFocus$={() => { clientDropdownOpen.value = true; }}
                  />
                  {clientSearch.value && (
                    <button
                      style="position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;color:var(--text-tertiary);font-size:16px;padding:0;"
                      onClick$={() => { clientSearch.value = ''; form.clientId = ''; selectedClientName.value = ''; clientDropdownOpen.value = false; }}
                    >✕</button>
                  )}
                </div>

                {clientDropdownOpen.value && (
                  <div style="position:absolute;top:100%;left:0;right:0;z-index:1000;background:var(--bg-primary,#fff);border:1px solid var(--border-medium);border-radius:6px;box-shadow:0 4px 16px rgba(0,0,0,0.12);max-height:220px;overflow-y:auto;margin-top:2px;">
                    {filteredClients.length === 0 && !clientSearch.value.trim() && (
                      <div style="padding:12px;color:var(--text-tertiary);font-size:13px;text-align:center;">No clients yet. Type to create one.</div>
                    )}
                    {filteredClients.map(c => (
                      <div
                        key={c.id}
                        style={`padding:10px 14px;cursor:pointer;font-size:14px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-light);${form.clientId === c.id ? 'background:var(--bg-secondary);font-weight:600;' : ''}`}
                        onClick$={() => selectClient(c)}
                      >
                        <span>{c.companyName}</span>
                        {form.clientId === c.id && <span style="color:var(--color-success,#198754);">✓</span>}
                      </div>
                    ))}
                    {clientSearch.value.trim() && !exactMatch && (
                      <div
                        style="padding:10px 14px;cursor:pointer;font-size:14px;color:var(--brand-primary);display:flex;align-items:center;gap:8px;border-top:1px solid var(--border-medium);"
                        onClick$={createAndSelectClient}
                      >
                        {creatingClient.value
                          ? <><span style="opacity:0.6;">Creating...</span></>
                          : <><span style="font-weight:700;font-size:16px;">+</span> Create "<strong>{clientSearch.value.trim()}</strong>"</>
                        }
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div class="input-group">
                <label class="input-label">Budget (PKR) *</label>
                <input type="number" class="input input-md" placeholder="450000"
                  value={form.budget} onInput$={(e) => { form.budget = (e.target as HTMLInputElement).value; }} />
              </div>
              <div class="input-group">
                <label class="input-label">Due Date</label>
                <input type="date" class="input input-md" value={form.dueDate}
                  onInput$={(e) => { form.dueDate = (e.target as HTMLInputElement).value; }} />
              </div>
              <div class="input-group" style="margin-bottom:0;">
                <label class="input-label">Description</label>
                <textarea class="input input-textarea" placeholder="Project description..."
                  onInput$={(e) => { form.description = (e.target as HTMLTextAreaElement).value; }}>{form.description}</textarea>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary btn-md" onClick$={() => { showModal.value = false; clientDropdownOpen.value = false; }}>Cancel</button>
              <button class={`btn btn-primary btn-md ${saving.value ? 'btn-loading' : ''}`} disabled={saving.value} onClick$={handleCreate}>
                {saving.value ? 'Creating...' : 'Create Project'}
              </button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
});

export const head: DocumentHead = { title: 'Projects — ProjectFlow by solutionave' };
