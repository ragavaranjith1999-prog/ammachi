/**
 * admin/login.js — admin login page (/admin/index.html).
 * Redirects to dashboard when session is present.
 */

import { adminLogin, getAdminSession } from '../store.js';

const session = getAdminSession();
if (session) {
  location.href = 'dashboard.html';
} else {
  init();
}

async function init() {
  const form = document.querySelector('[data-admin-login-form]');
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const user = document.getElementById('admin-user').value;
    const pass = document.getElementById('admin-pass').value;
    const errEl = document.getElementById('err-admin-pass');
    if (!user || !pass) {
      errEl.textContent = 'Enter username and password';
      errEl.classList.add('show');
      return;
    }
    const res = await adminLogin(user, pass);
    if (!res.ok) {
      errEl.textContent = res.error || 'Login failed';
      errEl.classList.add('show');
      return;
    }
    location.href = 'dashboard.html';
  });
}
