import { component$, useSignal, useStore, useVisibleTask$, $ } from '@builder.io/qwik';
import type { DocumentHead } from '@builder.io/qwik-city';
import { useNavigate } from '@builder.io/qwik-city';
import { MainLayout } from '../../components/layout/MainLayout';
import { clients as clientsApi } from '../../lib/api';
import type { Client } from '../../lib/types';

export default component$(() => {
  const nav = useNavigate();
  const clientList = useStore<Client[]>([]);
  const search = useSignal('');
  const selectedClientId = useSignal('');
  const showModal = useSignal(false);
  const editingId = useSignal('');
  const showDeleteConfirm = useSignal('');
  const loading = useSignal(true);
  const saving = useSignal(false);

  const form = useStore({ companyName: '', contactName: '', email: '', phone: '', address: '', taxId: '', notes: '' });
  const formError = useSignal('');

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(async () => {
    const raw = localStorage.getItem('pf_auth');
    if (!raw || !JSON.parse(raw).token) { nav('/login'); return; }
    try {
      const cs = await clientsApi.getAll();
      clientList.push(...cs);
    } finally {
      loading.value = false;
    }
  });

  const filtered = clientList.filter(c =>
    c.companyName.toLowerCase().includes(search.value.toLowerCase()) ||
    c.contactName.toLowerCase().includes(search.value.toLowerCase()) ||
    c.email.toLowerCase().includes(search.value.toLowerCase())
  );

  const openCreate = $(() => {
    editingId.value = '';
    form.companyName = ''; form.contactName = ''; form.email = ''; form.phone = ''; form.address = ''; form.taxId = ''; form.notes = '';
    formError.value = '';
    showModal.value = true;
  });

  const openEdit = $((client: Client) => {
    editingId.value = client.id;
    form.companyName = client.companyName; form.contactName = client.contactName;
    form.email = client.email; form.phone = client.phone;
    form.address = client.address; form.taxId = client.taxId; form.notes = client.notes;
    formError.value = '';
    showModal.value = true;
  });

  const handleSave = $(async () => {
    if (!form.companyName || !form.contactName) { formError.value = 'Company name and contact name are required.'; return; }
    saving.value = true;
    formError.value = '';
    try {
      const payload = { companyName: form.companyName, contactName: form.contactName, email: form.email, phone: form.phone, address: form.address, taxId: form.taxId, notes: form.notes };
      if (editingId.value) {
        const updated = await clientsApi.update(editingId.value, payload);
        const idx = clientList.findIndex(c => c.id === editingId.value);
        if (idx > -1) Object.assign(clientList[idx], updated);
      } else {
        const created = await clientsApi.create(payload);
        clientList.push(created);
      }
      showModal.value = false;
      editingId.value = '';
    } catch (e: any) {
      formError.value = e.message || 'Failed to save client.';
    } finally {
      saving.value = false;
    }
  });

  const handleDelete = $(async (id: string) => {
    try {
      await clientsApi.delete(id);
      const idx = clientList.findIndex(c => c.id === id);
      if (idx > -1) clientList.splice(idx, 1);
      if (selectedClientId.value === id) selectedClientId.value = '';
    } catch { /* ignore */ }
    showDeleteConfirm.value = '';
  });

  const selected = clientList.find(c => c.id === selectedClientId.value);
  const formatPKR = (n: number) => n >= 100000 ? `PKR ${(n/100000).toFixed(1)}L` : n >= 1000 ? `PKR ${(n/1000).toFixed(0)}K` : `PKR ${n}`;

  return (
    <MainLayout title="Clients" subtitle={`${clientList.length} clients`}>
      <div class="flex justify-between items-center mb-6">
        <input type="search" class="input input-md" style="width:280px;" placeholder="Search clients..."
          value={search.value} onInput$={(e) => { search.value = (e.target as HTMLInputElement).value; }} />
        <button class="btn btn-primary btn-md" onClick$={openCreate}>+ New Client</button>
      </div>

      {loading.value ? (
        <div class="card" style="padding:60px;text-align:center;color:var(--text-secondary);">Loading clients...</div>
      ) : (
        <div class="flex gap-6">
          {/* Client Table */}
          <div style="flex:1;min-width:0;">
            <div class="card">
              <div class="table-wrapper" style="border:none;border-radius:0;">
                <table class="table">
                  <thead>
                    <tr class="table-row-header">
                      <th class="table-cell">Company</th>
                      <th class="table-cell">Contact</th>
                      <th class="table-cell">Email</th>
                      <th class="table-cell">Phone</th>
                      <th class="table-cell">Projects</th>
                      <th class="table-cell">Total Value</th>
                      <th class="table-cell text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 && (
                      <tr><td colSpan={7} class="table-cell text-center text-secondary" style="padding:40px;">No clients found.</td></tr>
                    )}
                    {filtered.map(c => (
                      <tr key={c.id} class={`table-row ${selectedClientId.value === c.id ? 'selected' : ''}`}
                        style="cursor:pointer;" onClick$={() => { selectedClientId.value = selectedClientId.value === c.id ? '' : c.id; }}>
                        <td class="table-cell font-medium">{c.companyName}</td>
                        <td class="table-cell text-sm">{c.contactName}</td>
                        <td class="table-cell text-sm text-secondary">{c.email || '—'}</td>
                        <td class="table-cell text-sm">{c.phone || '—'}</td>
                        <td class="table-cell text-center">{c.projectCount}</td>
                        <td class="table-cell">{formatPKR(c.totalValue)}</td>
                        <td class="table-cell text-right">
                          <div class="flex gap-1 justify-end">
                            <button class="btn btn-secondary btn-sm"
                              onClick$={(e) => { e.stopPropagation(); openEdit(c); }}>Edit</button>
                            <button class="btn btn-danger btn-sm"
                              onClick$={(e) => { e.stopPropagation(); showDeleteConfirm.value = c.id; }}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Client Detail Sidebar */}
          {selected && (
            <div style="width:280px;flex-shrink:0;">
              <div class="card">
                <div class="card-header">
                  <h3 class="card-title">Client Details</h3>
                  <button class="btn btn-secondary btn-sm" onClick$={() => openEdit(selected)}>Edit</button>
                </div>
                <div class="card-body">
                  <div class="flex items-center gap-3 mb-4">
                    <div class="sidebar-user-avatar" style="width:48px;height:48px;font-size:16px;">
                      {selected.companyName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0,2)}
                    </div>
                    <div>
                      <div class="font-semibold">{selected.companyName}</div>
                      <div class="text-sm text-secondary">{selected.contactName}</div>
                    </div>
                  </div>
                  {[['Email', selected.email], ['Phone', selected.phone], ['Address', selected.address], ['Tax ID', selected.taxId]].map(([label, val]) => val ? (
                    <div key={label} class="mb-2">
                      <div class="text-xs text-secondary uppercase mb-1">{label}</div>
                      <div class="text-sm">{val}</div>
                    </div>
                  ) : null)}
                  <div class="divider" style="margin:12px 0;"></div>
                  <div class="flex gap-4">
                    <div class="text-center">
                      <div class="text-lg font-bold">{selected.projectCount}</div>
                      <div class="text-xs text-secondary">Projects</div>
                    </div>
                    <div class="text-center">
                      <div class="text-lg font-bold">{formatPKR(selected.totalValue)}</div>
                      <div class="text-xs text-secondary">Total Value</div>
                    </div>
                  </div>
                  {selected.notes && (
                    <>
                      <div class="divider" style="margin:12px 0;"></div>
                      <div class="text-xs text-secondary uppercase mb-1">Notes</div>
                      <div class="text-sm">{selected.notes}</div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Modal */}
      {showModal.value && (
        <div class="modal-backdrop" onClick$={() => { showModal.value = false; }}>
          <div class="modal" onClick$={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h2 class="modal-title">{editingId.value ? 'Edit Client' : 'New Client'}</h2>
              <button class="modal-close" onClick$={() => { showModal.value = false; }}>✕</button>
            </div>
            <div class="modal-body">
              {formError.value && <div class="alert alert-danger mb-4">{formError.value}</div>}
              {[
                { label: 'Company Name *', key: 'companyName', placeholder: 'TechCorp Ltd' },
                { label: 'Contact Name *', key: 'contactName', placeholder: 'John Smith' },
                { label: 'Email', key: 'email', placeholder: 'john@techcorp.com' },
                { label: 'Phone', key: 'phone', placeholder: '0300-1234567' },
                { label: 'Address', key: 'address', placeholder: 'Lahore, Punjab' },
                { label: 'Tax / NTN ID', key: 'taxId', placeholder: '1234567-8' },
              ].map(field => (
                <div key={field.key} class="input-group">
                  <label class="input-label">{field.label}</label>
                  <input type="text" class="input input-md" placeholder={field.placeholder}
                    value={(form as any)[field.key]}
                    onInput$={(e) => { (form as any)[field.key] = (e.target as HTMLInputElement).value; }} />
                </div>
              ))}
              <div class="input-group" style="margin-bottom:0;">
                <label class="input-label">Notes</label>
                <textarea class="input input-textarea" placeholder="Internal notes about this client..."
                  onInput$={(e) => { form.notes = (e.target as HTMLTextAreaElement).value; }}>{form.notes}</textarea>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary btn-md" onClick$={() => { showModal.value = false; }}>Cancel</button>
              <button class={`btn btn-primary btn-md ${saving.value ? 'btn-loading' : ''}`} disabled={saving.value} onClick$={handleSave}>
                {saving.value ? 'Saving...' : editingId.value ? 'Update Client' : 'Create Client'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {showDeleteConfirm.value && (
        <div class="modal-backdrop" onClick$={() => { showDeleteConfirm.value = ''; }}>
          <div class="modal" style="max-width:400px;" onClick$={(e) => e.stopPropagation()}>
            <div class="modal-header"><h2 class="modal-title">Delete Client</h2></div>
            <div class="modal-body">
              <p class="text-secondary">Are you sure you want to delete this client? All associated projects will also be removed. This cannot be undone.</p>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary btn-md" onClick$={() => { showDeleteConfirm.value = ''; }}>Cancel</button>
              <button class="btn btn-danger btn-md" onClick$={() => handleDelete(showDeleteConfirm.value)}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
});

export const head: DocumentHead = { title: 'Clients — ProjectFlow by solutionave' };
