// The original navigation, search, theme and animations are retained separately.
// Reproduce the captured Docs Agent open/close state without a live AI backend.
function initializeLocalPanel() {
  const root = document.querySelector('[data-docs-agent-root]');
  if (!root) return;
  const panel = root.querySelector('[data-docs-agent-panel]');
  let opener;
  const setOpen = (open) => {
    const wasOpen = root.dataset.open === 'true';
    if (open && !wasOpen) opener = document.activeElement;
    root.classList.toggle('is-open', open);
    root.dataset.open = String(open);
    panel?.classList.toggle('is-open', open);
    document.body.classList.toggle('docs-agent-open', open);
    if (open) document.body.dataset.docsAgentOpen = 'true';
    else delete document.body.dataset.docsAgentOpen;
    document.querySelectorAll('[data-docs-agent-page]').forEach(page => page.classList.toggle('is-docs-agent-open', open));
    document.querySelector('#header')?.classList.toggle('is-docs-agent-open', open);
    document.querySelectorAll('[data-docs-agent-open]').forEach(button => button.setAttribute('aria-expanded', String(open)));
    if (open) root.querySelector('[data-docs-agent-close]')?.focus();
    else if (wasOpen && opener instanceof HTMLElement) opener.focus();
  };
  setOpen(false);
  document.querySelectorAll('[data-docs-agent-open]').forEach(button => button.addEventListener('click', () => setOpen(true)));
  root.querySelector('[data-docs-agent-close]')?.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') setOpen(false); });
  // Keep captured pages local, including links rendered later by search.
  const routes = new Set(JSON.parse(document.querySelector('#replica-route-index')?.textContent || '["/"]'));
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const url = new URL(link.href, location.href);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (url.origin === location.origin || url.origin === 'https://developers.openai.com') {
      if (routes.has(path)) link.href = path + url.search + url.hash;
      else if (url.origin === location.origin && !path.startsWith('/images/')) {
        link.href = 'https://developers.openai.com' + url.pathname + url.search + url.hash;
      }
    }
  }, true);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initializeLocalPanel, {once:true});
else initializeLocalPanel();
