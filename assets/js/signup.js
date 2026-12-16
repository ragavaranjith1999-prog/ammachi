/**
 * signup.js — customer signup page handler.
 */

const file = location.pathname.split('/').pop() || '';

async function initSignupPage() {
  const { customerSignup, customerLogin } = await import('./store.js');
  const form = document.querySelector('[data-signup-form]');
  if (!form) return;

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const name = document.getElementById('name').value;
    const contact = document.getElementById('contact').value;
    const password = document.getElementById('password').value;
    const errEl = document.getElementById('err-name');

    if (!name || !contact || !password) {
      errEl.textContent = 'Please fill all fields';
      errEl.classList.add('show');
      return;
    }

    const res = await customerSignup({ name, contact, password });
    if (!res.ok) {
      errEl.textContent = res.error || 'Signup failed';
      errEl.classList.add('show');
      return;
    }
    await customerLogin({ contact, password });
    location.href = 'account.html';
  });
}

if (file === 'signup.html') initSignupPage();
