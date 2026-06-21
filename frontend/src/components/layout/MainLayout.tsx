import { component$, Slot, useSignal } from '@builder.io/qwik';
import { useLocation, useNavigate } from '@builder.io/qwik-city';

export const MainLayout = component$<{ title: string; subtitle?: string }>(({ title, subtitle }) => {
  const loc = useLocation();
  const nav = useNavigate();
  const searchVal = useSignal('');

  const navItems = [
    { icon: '📊', label: 'Dashboard', href: '/dashboard' },
    { icon: '🎯', label: 'Projects', href: '/projects' },
    { icon: '👥', label: 'Clients', href: '/clients' },
    { icon: '💰', label: 'Finance', href: '/finance' },
    { icon: '🏁', label: 'Milestones', href: '/milestones' },
    { icon: '🎫', label: 'Tickets', href: '/tickets' },
  ];

  return (
    <div class="layout">
      <aside class="sidebar">
        <div class="sidebar-header">
          <div class="sidebar-brand">
            <div class="sidebar-logo">🚀</div>
            <div class="sidebar-brand-text">
              <span class="sidebar-company">solutionave</span>
              <span class="sidebar-product">ProjectFlow</span>
            </div>
          </div>
        </div>
        <nav class="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.href}
              class={`sidebar-nav-item ${loc.url.pathname.startsWith(item.href) ? 'active' : ''}`}
              onClick$={() => nav(item.href)}
            >
              <span class="sidebar-nav-icon">{item.icon}</span>
              <span class="sidebar-nav-label">{item.label}</span>
            </button>
          ))}
        </nav>
        <div class="sidebar-footer">
          <div class="sidebar-user">
            <div class="sidebar-user-avatar">AK</div>
            <div class="sidebar-user-info">
              <div class="sidebar-user-name">Ahmed Khan</div>
              <div class="sidebar-user-role">Manager</div>
            </div>
          </div>
          <div class="sidebar-company-footer">
            <span>By solutionave</span>
          </div>
        </div>
      </aside>

      <div class="layout-content">
        <header class="header">
          <div class="header-left">
            <h1 class="header-title">{title}</h1>
            {subtitle && <p class="header-subtitle">{subtitle}</p>}
          </div>
          <div class="header-center">
            <div class="search-box">
              <span class="search-icon">🔍</span>
              <input
                type="search"
                class="search-input"
                placeholder="Search projects, clients..."
                value={searchVal.value}
                onInput$={(e) => { searchVal.value = (e.target as HTMLInputElement).value; }}
              />
            </div>
          </div>
          <div class="header-right">
            <div class="notification-bell">
              <span>🔔</span>
              <span class="notification-dot"></span>
            </div>
            <div class="user-avatar">AK</div>
          </div>
        </header>
        <main class="layout-main">
          <Slot />
        </main>
      </div>
    </div>
  );
});
