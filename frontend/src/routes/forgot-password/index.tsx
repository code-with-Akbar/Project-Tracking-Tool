import { component$, useSignal, $ } from '@builder.io/qwik';
import type { DocumentHead } from '@builder.io/qwik-city';
import { AuthLayout } from '../../components/layout/AuthLayout';

export default component$(() => {
  const email = useSignal('');
  const sent = useSignal(false);
  const loading = useSignal(false);

  const handleSend = $(async () => {
    if (!email.value) return;
    loading.value = true;
    await new Promise(r => setTimeout(r, 800));
    loading.value = false;
    sent.value = true;
  });

  return (
    <AuthLayout>
      <div class="auth-logo">🎯 ProjectFlow</div>
      <p class="auth-tagline">Account recovery</p>
      <h2 class="auth-title">Reset your password</h2>
      <p class="auth-subtitle">Enter your email and we'll send a reset link</p>

      {sent.value ? (
        <div>
          <div class="alert alert-success mb-6">
            ✅ Reset link sent to <strong>{email.value}</strong>. Check your inbox.
          </div>
          <a href="/login" class="btn btn-secondary btn-lg w-full" style="display:flex;justify-content:center;">Back to Login</a>
        </div>
      ) : (
        <>
          <div class="input-group">
            <label class="input-label">Email Address</label>
            <input type="email" class="input input-md" placeholder="ahmed@company.com"
              value={email.value} onInput$={(e) => { email.value = (e.target as HTMLInputElement).value; }}
              onKeyDown$={(e) => { if (e.key === 'Enter') handleSend(); }} />
          </div>
          <button class="btn btn-primary btn-lg w-full" disabled={loading.value || !email.value} onClick$={handleSend}>
            {loading.value ? 'Sending...' : 'Send Reset Link'}
          </button>
          <div class="auth-footer"><a href="/login">← Back to Login</a></div>
        </>
      )}
    </AuthLayout>
  );
});

export const head: DocumentHead = { title: 'Forgot Password — ProjectFlow by solutionave' };
