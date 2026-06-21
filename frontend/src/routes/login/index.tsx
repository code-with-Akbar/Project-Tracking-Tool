import { component$, useSignal, $ } from '@builder.io/qwik';
import type { DocumentHead } from '@builder.io/qwik-city';
import { useNavigate } from '@builder.io/qwik-city';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { auth } from '../../lib/api';

export default component$(() => {
  const nav = useNavigate();
  const email = useSignal('');
  const password = useSignal('');
  const error = useSignal('');
  const loading = useSignal(false);

  const handleLogin = $(async () => {
    if (!email.value || !password.value) {
      error.value = 'Please enter your email and password.';
      return;
    }
    loading.value = true;
    error.value = '';
    try {
      await auth.login(email.value, password.value);
      nav('/dashboard');
    } catch (e: any) {
      error.value = e.message || 'Login failed. Please check your credentials.';
    } finally {
      loading.value = false;
    }
  });

  return (
    <AuthLayout>
      <div class="login-container">
        <div class="login-header">
          <div class="login-logo">🚀</div>
          <div>
            <h1 class="login-title">ProjectFlow</h1>
            <p class="login-company">by solutionave</p>
          </div>
        </div>

        {error.value && (
          <div class="alert alert-danger mb-4">{error.value}</div>
        )}

        <div class="login-form">
          <div class="input-group">
            <input
              type="email"
              class="input input-md"
              placeholder="Email"
              value={email.value}
              onInput$={(e) => { email.value = (e.target as HTMLInputElement).value; }}
              onKeyDown$={(e) => { if (e.key === 'Enter') handleLogin(); }}
            />
          </div>

          <div class="input-group">
            <input
              type="password"
              class="input input-md"
              placeholder="Password"
              value={password.value}
              onInput$={(e) => { password.value = (e.target as HTMLInputElement).value; }}
              onKeyDown$={(e) => { if (e.key === 'Enter') handleLogin(); }}
            />
          </div>

          <button
            class={`btn btn-primary btn-lg w-full ${loading.value ? 'btn-loading' : ''}`}
            disabled={loading.value}
            onClick$={handleLogin}
          >
            {loading.value ? 'Signing in...' : 'Sign In'}
          </button>
        </div>

        <div class="login-footer">
          <a href="/forgot-password">Forgot password?</a>
          <span class="divider">•</span>
          <a href="/signup">Create workspace</a>
        </div>
      </div>
    </AuthLayout>
  );
});

export const head: DocumentHead = { title: 'Login — ProjectFlow by solutionave' };
