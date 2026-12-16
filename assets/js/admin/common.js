/**
 * admin/common.js — shared admin helpers: session guard, header/nav setup,
 * modal + focus trap, confirm dialog.
 */

import { getAdminSession, touchAdminSession, adminLogout } from '../store.js';
import { esc } from '../i18n.js';

export { touchAdminSession as touchAdmin };

export function requireAdmin() {
  const session = getAdminSession();
  if (!session) {
    location.href = 'index.html';
    return false;
  }
  touchAdminSession();
  return true;
}

export function setupAdminShell() {
  if (!requireAdmin()) return false;
  touchAdminSession();

  const file = location.pathname.split('/').pop();
  const brand = document.querySelector('[data-admin-brand]');
  if (brand) brand.innerHTML = `
    <small>Ammachi Kolukattai</small>
    <span>Admin console</span>`;

  const navWrap = document.querySelector('[data-admin-nav]');
  if (navWrap) {
    const links = [
      { label: 'Dashboard', href: 'dashboard.html' },
      { label: 'Orders', href: 'orders.html' },
      { label: 'Products', href: 'products.html' },
      { label: 'Offers', href: 'offers.html' },
      { label: 'Stock', href: 'stock.html' },
      { label: 'Categories', href: 'categories.html' }
    ];
    navWrap.innerHTML = links.map(l => {
      const active = file === l.href.split('/').pop();
      return `<a href="${l.href}"${active ? ' aria-current="page"' : ''}>${l.label}</a>`;
    }).join('');
  }

  const logout = document.querySelector('[data-admin-logout]');
  if (logout) logout.addEventListener('click', () => {
    adminLogout();
    location.href = '../index.html';
  });
  return true;
}

export function openModal({ title, bodyHTML, onConfirm, confirmLabel = 'Confirm' }) {
  let modal = document.querySelector('.modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.className = 'modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', title);
    modal.innerHTML = `
      <div class="modal-scrim" data-modal-scrim></div>
      <div class="modal-card">
        <h2 style="margin-bottom:10px">${esc(title)}</h2>
        <div data-modal-body></div>
        <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px;">
          <button type="button" class="btn btn--outline" data-modal-cancel>Cancel</button>
          <button type="button" class="btn btn--primary" data-modal-confirm>${esc(confirmLabel)}</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }
  const body = modal.querySelector('[data-modal-body]');
  body.innerHTML = bodyHTML;
  modal.classList.add('open');
  const focusables = modal.querySelectorAll('button:not([disabled])');
  (focusables[0] || modal).focus();
  let lastFocus = document.activeElement;
  modal.addEventListener('keydown', e => {
    if (e.key === 'Escape') { modal.classList.remove('open'); cleanup(); lastFocus?.focus?.(); return; }
    if (e.key !== 'Tab') return;
    const f = modal.querySelectorAll('button:not([disabled])');
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  function cleanup() {
    modal.removeEventListener('keydown', e => {});
  }
  modal.querySelector('[data-modal-cancel]')?.addEventListener('click', () => {
    modal.classList.remove('open');
    lastFocus?.focus?.();
  });
  modal.querySelector('[data-modal-confirm]')?.addEventListener('click', () => {
    if (onConfirm) onConfirm();
    modal.classList.remove('open');
  });
  modal.querySelector('[data-modal-scrim]').addEventListener('click', () => {
    modal.classList.remove('open');
  });
  return modal;
}