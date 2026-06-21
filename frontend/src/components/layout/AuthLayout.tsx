import { component$, Slot } from '@builder.io/qwik';

export const AuthLayout = component$<{ showHero?: boolean }>(({ showHero = true }) => {
  return (
    <div class="auth-layout">
      {showHero && (
        <div class="auth-hero">
          <div class="hero-content">
            <div class="hero-logo">🚀</div>
            <h1 class="hero-title">ProjectFlow</h1>
            <p class="hero-tagline">Powerful Project Management</p>
            <p class="hero-subtitle">for Agencies & Studios</p>

            <div class="hero-features">
              <div class="hero-feature">
                <span class="feature-icon">🎯</span>
                <span>Smart Milestones</span>
              </div>
              <div class="hero-feature">
                <span class="feature-icon">💰</span>
                <span>Revenue Tracking</span>
              </div>
              <div class="hero-feature">
                <span class="feature-icon">🎫</span>
                <span>Task Management</span>
              </div>
              <div class="hero-feature">
                <span class="feature-icon">📊</span>
                <span>Real-time Reports</span>
              </div>
            </div>
          </div>
        </div>
      )}
      <div class="auth-panel">
        <div class="auth-form-wrapper">
          <Slot />
        </div>
      </div>
    </div>
  );
});
