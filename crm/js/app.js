/* =========================================================
   KARTHEEK PHOTOGRAPHY CRM - MAIN APPLICATION
   Single-page vanilla ES module app
   ========================================================= */

import { api } from './api.js';
import { Router } from './router.js';
import { Components } from './components.js';
import { formatINR, formatDate, escapeHtml } from './utils.js';

// =========================================================
// STATE
// =========================================================
const state = {
  user: null,
  currentRoute: 'login',
  sidebarOpen: false,
  userMenuOpen: false,
  cmdPaletteOpen: false,
};

// =========================================================
// DOM REFERENCES
// =========================================================
const app = document.getElementById('app');
const toastContainer = document.getElementById('toastContainer');

// =========================================================
// INITIALIZATION
// =========================================================
async function init() {
  // Check for existing session
  await checkSession();

  // Render initial view
  render();

  // Event listeners
  setupGlobalListeners();

  // Keyboard shortcuts
  setupKeyboardShortcuts();
}

async function checkSession() {
  try {
    const res = await api.auth.me();
    if (res.success) {
      state.user = { email: res.email };
      state.currentRoute = 'dashboard';
    } else {
      state.currentRoute = 'login';
    }
  } catch {
    state.currentRoute = 'login';
  }
}

// =========================================================
// RENDER
// =========================================================
function render() {
  const sheetsCss = document.getElementById('sheetsCrmCss');
  if (!state.user) {
    sheetsCss?.remove();
    app.innerHTML = document.getElementById('tpl-login').innerHTML;
    setupLoginListeners();
    return;
  }

  if (!sheetsCss) {
    const link = document.createElement('link');
    link.id = 'sheetsCrmCss';
    link.rel = 'stylesheet';
    link.href = 'css/sheets-crm.css';
    document.head.appendChild(link);
  }
  app.innerHTML = document.getElementById('tpl-main').innerHTML;

  // Render command palette template
  const cmdTpl = document.getElementById('tpl-cmd-palette');
  if (cmdTpl) document.body.insertAdjacentHTML('beforeend', cmdTpl.innerHTML);

  setupMainListeners();
  navigate(state.currentRoute);
}

async function navigate(route) {
  state.currentRoute = route;
  const content = document.getElementById('content');
  const pageTitle = document.getElementById('pageTitle');

  // Update nav active states
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.classList.toggle('active', el.getAttribute('href') === `#${route}`);
  });

  // Close mobile sidebar
  document.getElementById('sidebar')?.classList.remove('open');

  // Route to page
  const page = Router[route];
  if (page) {
    pageTitle.textContent = page.title || 'Dashboard';
    content.innerHTML = await page.render(state);
    await page.afterRender?.(state);
  } else {
    content.innerHTML = Components.emptyState('Page not found', `Route "${route}" not implemented yet.`);
  }
}

// =========================================================
// LOGIN LISTENERS
// =========================================================
function setupLoginListeners() {
  const form = document.getElementById('loginForm');
  const emailStep = document.getElementById('emailStep');
  const codeStep = document.getElementById('codeStep');
  const sendCodeBtn = document.getElementById('sendCodeBtn');
  const verifyCodeBtn = document.getElementById('verifyCodeBtn');
  const backToEmail = document.getElementById('backToEmail');
  const codeInputs = document.getElementById('codeInputs').querySelectorAll('input');
  const resendHint = document.getElementById('resendHint');
  const resendTimer = document.getElementById('resendTimer');

  let resendCountdown = 0;
  let resendInterval = null;

  function startResendTimer() {
    resendCountdown = 60;
    resendHint.hidden = false;
    sendCodeBtn.disabled = true;
    updateResendTimer();
    resendInterval = setInterval(updateResendTimer, 1000);
  }

  function updateResendTimer() {
    resendTimer.textContent = resendCountdown;
    if (resendCountdown <= 0) {
      clearInterval(resendInterval);
      resendHint.hidden = true;
      sendCodeBtn.disabled = false;
    }
    resendCountdown--;
  }

  function showCodeStep() {
    emailStep.hidden = true;
    codeStep.hidden = false;
    codeInputs[0].focus();
    startResendTimer();
  }

  function showEmailStep() {
    codeStep.hidden = true;
    emailStep.hidden = false;
    document.getElementById('loginEmail').focus();
    clearInterval(resendInterval);
    resendHint.hidden = true;
    sendCodeBtn.disabled = false;
    codeInputs.forEach(inp => inp.value = '');
    document.getElementById('codeError').hidden = true;
    verifyCodeBtn.disabled = true;
  }

  // Code input auto-advance
  codeInputs.forEach((inp, i) => {
    inp.addEventListener('input', () => {
      if (inp.value && i < 5) codeInputs[i + 1].focus();
      const allFilled = [...codeInputs].every(c => c.value);
      verifyCodeBtn.disabled = !allFilled;
    });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !inp.value && i > 0) codeInputs[i - 1].focus();
    });
    inp.addEventListener('paste', (e) => {
      e.preventDefault();
      const paste = e.clipboardData.getData('text').slice(0, 6);
      paste.split('').forEach((ch, idx) => { if (codeInputs[idx]) codeInputs[idx].value = ch; });
      const allFilled = paste.length === 6;
      verifyCodeBtn.disabled = !allFilled;
      if (allFilled) codeInputs[5].focus();
    });
  });

  // Send code
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    if (!email) return;

    sendCodeBtn.disabled = true;
    sendCodeBtn.textContent = 'Sending…';

    try {
      const res = await api.auth.requestOtp(email);
      if (res.success) {
        showToast('If this email is allowed, a code has been sent.', 'info');
        showCodeStep();
      }
    } catch (err) {
      showToast('Failed to send code. Please try again.', 'error');
    } finally {
      sendCodeBtn.disabled = false;
      sendCodeBtn.textContent = 'Send code';
    }
  });

  // Verify code
  verifyCodeBtn.addEventListener('click', async () => {
    const code = [...codeInputs].map(inp => inp.value).join('');
    if (code.length !== 6) return;

    verifyCodeBtn.disabled = true;
    verifyCodeBtn.textContent = 'Verifying…';

    try {
      const email = document.getElementById('loginEmail').value.trim().toLowerCase();
      const res = await api.auth.verifyOtp(email, code);
      if (res.success) {
        state.user = { email };
        state.currentRoute = 'dashboard';
        render();
      } else {
        document.getElementById('codeError').textContent = res.message || 'Invalid code';
        document.getElementById('codeError').hidden = false;
        codeInputs.forEach(inp => inp.classList.add('error'));
      }
    } catch (err) {
      document.getElementById('codeError').textContent = 'Verification failed. Please try again.';
      document.getElementById('codeError').hidden = false;
    } finally {
      verifyCodeBtn.disabled = false;
      verifyCodeBtn.textContent = 'Verify';
    }
  });

  // Back to email
  backToEmail.addEventListener('click', showEmailStep);

  // Initial focus
  document.getElementById('loginEmail').focus();
}

// =========================================================
// MAIN APP LISTENERS
// =========================================================
function setupMainListeners() {
  // Sidebar toggle
  document.getElementById('menuToggle')?.addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });

  // Navigation clicks
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const route = el.getAttribute('href').slice(1);
      navigate(route);
      history.pushState(null, '', `#${route}`);
    });
  });

  // User menu
  const userAvatar = document.getElementById('userAvatar');
  const userDropdown = document.getElementById('userDropdown');
  userAvatar?.addEventListener('click', () => {
    userDropdown.hidden = !userDropdown.hidden;
    userAvatar.setAttribute('aria-expanded', !userDropdown.hidden);
  });
  document.addEventListener('click', (e) => {
    if (!userAvatar?.contains(e.target) && !userDropdown?.contains(e.target)) {
      userDropdown.hidden = true;
      userAvatar?.setAttribute('aria-expanded', 'false');
    }
  });

  // Sign out
  const signOut = async () => {
    try {
      await api.auth.logout();
    } catch {}
    state.user = null;
    state.currentRoute = 'login';
    render();
  };
  document.getElementById('signOutBtn')?.addEventListener('click', signOut);
  document.getElementById('signOutBtn2')?.addEventListener('click', signOut);

  // Command palette
  const cmdPalette = document.getElementById('cmdPalette');
  const cmdInput = document.getElementById('cmdInput');
  document.getElementById('cmdPaletteBtn')?.addEventListener('click', () => openCmdPalette());

  function openCmdPalette() {
    cmdPalette.hidden = false;
    cmdInput.focus();
    state.cmdPaletteOpen = true;
  }

  function closeCmdPalette() {
    cmdPalette.hidden = true;
    state.cmdPaletteOpen = false;
    cmdInput.value = '';
    document.getElementById('cmdResults').innerHTML = '';
  }

  cmdPalette?.querySelector('.cmd-backdrop')?.addEventListener('click', closeCmdPalette);
  cmdInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeCmdPalette();
  });

  // Hash routing
  window.addEventListener('hashchange', () => {
    const route = location.hash.slice(1) || 'dashboard';
    if (route !== state.currentRoute) navigate(route);
  });

  // Initial route from hash
  if (location.hash) {
    navigate(location.hash.slice(1));
  }
}

// =========================================================
// KEYBOARD SHORTCUTS
// =========================================================
function setupKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    // Cmd/Ctrl + K for command palette
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      const cmdPalette = document.getElementById('cmdPalette');
      if (cmdPalette && !state.cmdPaletteOpen) openCmdPalette();
    }
    // Escape to close modals/drawers
    if (e.key === 'Escape') {
      const cmdPalette = document.getElementById('cmdPalette');
      if (cmdPalette && !cmdPalette.hidden) {
        cmdPalette.hidden = true;
        state.cmdPaletteOpen = false;
      }
      document.querySelectorAll('.drawer.open').forEach(d => d.classList.remove('open'));
      document.getElementById('sidebar')?.classList.remove('open');
    }
  });
}

// =========================================================
// GLOBAL LISTENERS
// =========================================================
function setupGlobalListeners() {
  // Toast close buttons (delegated)
  toastContainer.addEventListener('click', (e) => {
    if (e.target.closest('.toast-close')) {
      e.target.closest('.toast').remove();
    }
  });
}

// =========================================================
// TOAST NOTIFICATIONS
// =========================================================
export function showToast(message, type = 'info', duration = 4000) {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = {
    success: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>',
    error: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    warning: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    info: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  };
  toast.innerHTML = `${icons[type]}<span class="toast-message">${escapeHtml(message)}</span><button class="toast-close" aria-label="Dismiss"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>`;
  toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), duration);
}

// =========================================================
// EXPORTS
// =========================================================
export { state, navigate, formatINR, formatDate, escapeHtml };
export { api } from './api.js';
export { Components } from './components.js';

// Start the CRM after the module and its imports have loaded.
init().catch((error) => {
  console.error('CRM initialization failed:', error);
  const root = document.getElementById('app');
  if (root) {
    root.innerHTML = `
      <main class="login-screen">
        <section class="login-card" role="alert">
          <h1>CRM could not start</h1>
          <p class="login-subtitle">Please refresh the page. If the problem continues, contact support.</p>
        </section>
      </main>`;
  }
});
