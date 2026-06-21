import { component$, useSignal, useStore, useVisibleTask$ } from '@builder.io/qwik';
import type { DocumentHead } from '@builder.io/qwik-city';
import { useNavigate } from '@builder.io/qwik-city';
import { MainLayout } from '../../components/layout/MainLayout';
import { formatPKR, statusBadge, statusLabel } from '../../lib/mock-data';
import { projects as projectsApi, tickets as ticketsApi } from '../../lib/api';
import type { Project, Ticket } from '../../lib/types';

export default component$(() => {
  const nav = useNavigate();
  const projectList = useStore<Project[]>([]);
  const ticketList = useStore<Ticket[]>([]);
  const search = useSignal('');
  const loading = useSignal(true);

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(async () => {
    const raw = localStorage.getItem('pf_auth');
    if (!raw) { nav('/login'); return; }
    const parsed = JSON.parse(raw);
    if (!parsed.token) { nav('/login'); return; }
    try {
      const [ps, ts] = await Promise.all([projectsApi.getAll(), ticketsApi.getAll()]);
      projectList.push(...ps);
      ticketList.push(...ts);
    } catch {
      nav('/login');
    } finally {
      loading.value = false;
    }
  });

  const totalRevenue = projectList.reduce((s, p) => s + p.received, 0);
  const activeProjects = projectList.filter(p => p.status === 'active').length;
  const openTickets = ticketList.filter(t => t.status === 'open').length;
  const uniqueClients = new Set(projectList.map(p => p.clientId)).size;

  const filtered = projectList.filter(p =>
    p.name.toLowerCase().includes(search.value.toLowerCase()) ||
    p.clientName.toLowerCase().includes(search.value.toLowerCase())
  );

  return (
    <MainLayout title="Dashboard" subtitle="Welcome back">
      {loading.value ? (
        <div class="flex items-center justify-center" style="height:200px;color:var(--text-secondary);">Loading...</div>
      ) : (
        <>
          {/* KPI Cards */}
          <div class="grid grid-cols-4 gap-4 mb-6">
            <div class="card card-metric">
              <div class="card-metric-icon">💰</div>
              <div class="card-metric-content">
                <div class="card-metric-label">Total Revenue</div>
                <div class="card-metric-value">{formatPKR(totalRevenue)}</div>
                <div class="card-metric-trend trend-up">received payments</div>
              </div>
            </div>
            <div class="card card-metric">
              <div class="card-metric-icon">🎯</div>
              <div class="card-metric-content">
                <div class="card-metric-label">Active Projects</div>
                <div class="card-metric-value">{activeProjects}</div>
                <div class="card-metric-trend">{projectList.length} total</div>
              </div>
            </div>
            <div class="card card-metric">
              <div class="card-metric-icon">🎫</div>
              <div class="card-metric-content">
                <div class="card-metric-label">Open Tickets</div>
                <div class="card-metric-value">{openTickets}</div>
                <div class="card-metric-trend">{ticketList.length} total</div>
              </div>
            </div>
            <div class="card card-metric">
              <div class="card-metric-icon">👥</div>
              <div class="card-metric-content">
                <div class="card-metric-label">Total Clients</div>
                <div class="card-metric-value">{uniqueClients}</div>
                <div class="card-metric-trend">across all projects</div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div class="flex gap-6">
            <div style="flex:1;min-width:0;">
              <div class="card">
                <div class="card-header">
                  <h3 class="card-title">All Projects</h3>
                  <div class="flex gap-2 items-center">
                    <input type="search" class="input input-md" style="width:200px;"
                      placeholder="Filter projects..."
                      value={search.value}
                      onInput$={(e) => { search.value = (e.target as HTMLInputElement).value; }}
                    />
                    <button class="btn btn-primary btn-md" onClick$={() => nav('/projects')}>+ New Project</button>
                  </div>
                </div>
                <div class="table-wrapper" style="border:none;border-radius:0;">
                  <table class="table">
                    <thead>
                      <tr class="table-row-header">
                        <th class="table-cell">Project</th>
                        <th class="table-cell">Status</th>
                        <th class="table-cell">Progress</th>
                        <th class="table-cell">Budget</th>
                        <th class="table-cell">Due Date</th>
                        <th class="table-cell text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.length === 0 && (
                        <tr><td colSpan={6} class="table-cell text-center text-secondary" style="padding:40px;">No projects yet. <a href="/projects" style="color:var(--brand-primary)">Create one</a>.</td></tr>
                      )}
                      {filtered.map(p => (
                        <tr key={p.id} class="table-row" style="cursor:pointer;" onClick$={() => nav(`/projects/${p.id}`)}>
                          <td class="table-cell">
                            <div class="font-medium">{p.name}</div>
                            <div class="text-xs text-secondary">{p.clientName}</div>
                          </td>
                          <td class="table-cell"><span class={`badge ${statusBadge(p.status)}`}>{statusLabel(p.status)}</span></td>
                          <td class="table-cell">
                            <div class="flex items-center gap-2">
                              <div class="progress-bar"><div class="progress-fill" style={`width:${p.progress}%`}></div></div>
                              <span class="text-xs text-secondary">{p.progress}%</span>
                            </div>
                          </td>
                          <td class="table-cell">{formatPKR(p.budget)}</td>
                          <td class="table-cell text-sm text-secondary">{p.dueDate}</td>
                          <td class="table-cell text-right">
                            <button class="btn btn-secondary btn-sm"
                              onClick$={(e) => { e.stopPropagation(); nav(`/projects/${p.id}`); }}>View</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Recent Tickets */}
            <div style="width:300px;flex-shrink:0;">
              <div class="card">
                <div class="card-header"><h3 class="card-title">Open Tickets</h3></div>
                <div class="card-body" style="padding-top:8px;">
                  {ticketList.filter(t => t.status === 'open').slice(0, 6).map(t => (
                    <div key={t.id} class="activity-item" style="cursor:pointer;" onClick$={() => nav('/tickets')}>
                      <div class="activity-icon">🎫</div>
                      <div class="activity-content">
                        <div class="activity-text">{t.title}</div>
                        <div class="activity-time">{t.projectName} · {t.priority}</div>
                      </div>
                    </div>
                  ))}
                  {ticketList.filter(t => t.status === 'open').length === 0 && (
                    <div class="text-sm text-secondary" style="padding:12px 0;">No open tickets.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </MainLayout>
  );
});

export const head: DocumentHead = { title: 'Dashboard — ProjectFlow by solutionave' };
