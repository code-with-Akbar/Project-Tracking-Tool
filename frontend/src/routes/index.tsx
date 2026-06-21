import { component$ } from '@builder.io/qwik';
import { useNavigate } from '@builder.io/qwik-city';
import type { DocumentHead } from '@builder.io/qwik-city';
import { useVisibleTask$ } from '@builder.io/qwik';

export default component$(() => {
  const nav = useNavigate();
  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(() => {
    const auth = localStorage.getItem('pf_auth');
    if (auth) { nav('/dashboard'); } else { nav('/login'); }
  });
  return (
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;background:var(--bg-secondary);">
      <div style="text-align:center;color:var(--text-secondary);">
        <div style="font-size:48px;margin-bottom:16px;">🎯</div>
        <p>Loading ProjectFlow...</p>
      </div>
    </div>
  );
});

export const head: DocumentHead = { title: 'ProjectFlow' };
