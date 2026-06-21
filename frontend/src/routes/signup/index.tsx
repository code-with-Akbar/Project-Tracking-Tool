import { component$, useSignal, useStore, $ } from '@builder.io/qwik';
import type { DocumentHead } from '@builder.io/qwik-city';
import { useNavigate } from '@builder.io/qwik-city';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { auth } from '../../lib/api';

export default component$(() => {
  const nav = useNavigate();
  const form = useStore({ fullName: '', company: '', email: '', password: '', terms: false });
  const error = useSignal('');
  const loading = useSignal(false);

  const handleSignup = $(async () => {
    if (!form.fullName || !form.company || !form.email || !form.password) {
      error.value = 'All fields are required.';
      return;
    }
    if (!form.terms) {
      error.value = 'Please accept the terms of service.';
      return;
    }
    if (form.password.length < 6) {
      error.value = 'Password must be at least 6 characters.';
      return;
    }
    loading.value = true;
    error.value = '';
    try {
      await auth.register(form.fullName, form.company, form.email, form.password);
      nav('/dashboard');
    } catch (e: any) {
      error.value = e.message || 'Registration failed. Email may already be in use.';
    } finally {
      loading.value = false;
    }
  });

  return (
    <AuthLayout>
      <div class="auth-company-badge">Powered by solutionave</div>
      <div class="auth-logo">🚀 ProjectFlow</div>
      <h2 class="auth-title">Create your workspace</h2>
      <p class="auth-subtitle">Start managing projects with solutionave</p>

      {error.value && (
        <div class="alert alert-danger mb-4">{error.value}</div>
      )}

      <div class="input-group">
        <label class="input-label">Full Name</label>
        <input type="text" class="input input-md" placeholder="Ahmed Khan"
          value={form.fullName} onInput$={(e) => { form.fullName = (e.target as HTMLInputElement).value; }} />
      </div>

      <div class="input-group">
        <label class="input-label">Company / Agency Name</label>
        <input type="text" class="input input-md" placeholder="Digital Agency Pvt Ltd"
          value={form.company} onInput$={(e) => { form.company = (e.target as HTMLInputElement).value; }} />
      </div>

      <div class="input-group">
        <label class="input-label">Email Address</label>
        <input type="email" class="input input-md" placeholder="ahmed@agency.com"
          value={form.email} onInput$={(e) => { form.email = (e.target as HTMLInputElement).value; }} />
      </div>

      <div class="input-group">
        <label class="input-label">Password</label>
        <input type="password" class="input input-md" placeholder="Min. 6 characters"
          value={form.password} onInput$={(e) => { form.password = (e.target as HTMLInputElement).value; }} />
      </div>

      <div class="flex items-start gap-2 mb-6">
        <input type="checkbox" id="terms" style="margin-top:3px;"
          checked={form.terms} onChange$={() => { form.terms = !form.terms; }} />
        <label for="terms" class="text-sm text-secondary" style="cursor:pointer;">
          I agree to the <a href="#" style="color:var(--brand-primary)">Terms of Service</a> and <a href="#" style="color:var(--brand-primary)">Privacy Policy</a>
        </label>
      </div>

      <button class={`btn btn-primary btn-lg w-full ${loading.value ? 'btn-loading' : ''}`}
        disabled={loading.value} onClick$={handleSignup}>
        {loading.value ? 'Creating workspace...' : 'Create Workspace'}
      </button>

      <div class="auth-footer">
        Already have an account? <a href="/login">Sign in</a>
      </div>
    </AuthLayout>
  );
});

export const head: DocumentHead = { title: 'Sign Up — ProjectFlow by solutionave' };
