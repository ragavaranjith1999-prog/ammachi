/**
 * login.js — customer login page handler.
 */

const file = location.pathname.split('/').pop() || '';

async function initLoginPage() {
  const { customerLogin } = await import('./store.js');
  const form = document.querySelector('[data-login-form]');
  if (!form) return;

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const contact = document.getElementById('contact').value;
    const password = document.getElementById('password').value;
    const errEl = document.getElementById('err-contact');
    const res = await customerLogin({ contact, password });
    if (!res.ok) {
      errEl.textContent = res.error || 'Login failed';
      errEl.classList.add('show');
      return;
    }
    location.href = 'account.html';
  });
}

if (file === 'login.html') initLoginPage();
