/**
 * account.js — account page: profile, saved addresses, order history.
 */

const file = location.pathname.split('/').pop() || '';
if (file !== 'account.html') return;

document.addEventListener('DOMContentLoaded', async () => {
  const { getSessionUser, getSavedAddresses, getOrders, logoutCustomer } = await import('./store.js');
  const { initCartPage } = await import('./cart.js');

  // Check login
  const user = await getSessionUser();
  if (!user) {
    location.href = 'login.html';
    return;
  }

  // Profile display
  const profileEl = document.querySelector('[data-profile-name]');
  if (profileEl && user) profileEl.textContent = user.name;
  const contactEl = document.querySelector('[data-profile-contact]');
  if (contactEl && user) contactEl.textContent = user.contact;

  // Saved addresses
  const addrEl = document.querySelector('[data-saved-addresses]');
  if (addrEl) {
    const addrs = getSavedAddresses(user.id);
    addrEl.innerHTML = addrs.length ? addrs.map(a =>
      `<div class="address-card">
        <div><strong>${a.name || ''}</strong><br>${a.line || ''}<br>${a.landmark || '—'} ${a.city || ''}</div>
        <button type="button" class="btn btn--danger btn--sm" data-del-addr="${a.id}">Delete</button>
      </div>`
    ).join('') : '<p class="text-muted">No saved addresses.</p>';
    addrEl.querySelectorAll('[data-del-addr]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const { deleteAddress } = await import('./store.js');
        deleteAddress(user.id, btn.getAttribute('data-del-addr'));
        location.reload();
      });
    });
  }

  // Order history
  const ordersEl = document.querySelector('[data-order-history]');
  if (ordersEl) {
    const orders = await getOrders();
    if (!orders.length) {
      ordersEl.innerHTML = '<p class="text-muted">No orders yet.</p>';
    } else {
      ordersEl.innerHTML = orders.map(o => `
        <div class="order-history-item">
          <div class="row">
            <a href="order.html?id=${o.id}">${o.id}</a>
            <span class="order-status-chip order-status-chip--${o.status.split(' ')[0]}">${o.status}</span>
            <span class="price">₹${o.total}</span>
          </div>
          <div class="text-sm text-muted">${o.items.map(i => `${i.qty} × ${i.name_en}`).join(', ')}</div>
        </div>
      `).join('');
    }
  }

  // Logout
  const logoutBtn = document.querySelector('[data-logout-account]');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      logoutCustomer();
      location.href = 'index.html';
    });
  }

  initCartPage();
});
