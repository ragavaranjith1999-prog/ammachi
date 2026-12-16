/**
 * admin/orders.js — orders list with status filters, search, and detail modal.
 * Handles status transitions: Accept, Reject, and advancement.
 */

import { setupAdminShell, openModal, touchAdmin } from './common.js';
import { listOrders, getOrder, updateOrderStatus, ORDER_STATUSES, TERMINAL_BAD, formatINR } from '../store.js';
import { isSupabaseConfigured } from '../supabase-config.js';
import { esc } from '../i18n.js';

if (!setupAdminShell()) throw new Error('Admin session required');

async function init() {
  const tbody = document.querySelector('[data-orders-tbody]');
  const filterEl = document.querySelector('[data-order-filter]');
  const searchEl = document.querySelector('[data-order-search]');
  const syncStatusEl = document.querySelector('[data-orders-sync-status]');
  const refreshBtn = document.querySelector('[data-orders-refresh]');

  if (!tbody) return;

  async function renderList() {
    if (syncStatusEl) syncStatusEl.textContent = 'Syncing orders…';
    if (refreshBtn) refreshBtn.disabled = true;
    try {
      const filter = filterEl ? filterEl.value : '';
      const q = searchEl ? searchEl.value.trim().toLowerCase() : '';
      const orders = await listOrders({ status: filter, q });

      if (!orders.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-muted">No orders found.</td></tr>';
      } else {
        tbody.innerHTML = orders.map(o => `
          <tr class="${o.status === 'Placed' ? 'order-row--new' : ''}">
            <td><button type="button" class="btn btn--ghost btn--sm" data-view-order="${esc(o.id)}">${esc(o.id)}</button></td>
            <td>${esc(o.customer?.name || '—')}<br><small class="text-muted">${esc(o.customer?.phone || '')}</small></td>
            <td><span class="order-status-chip order-status-chip--${o.status.split(' ')[0]}">${esc(o.status)}</span></td>
            <td>${o.items.length} items</td>
            <td class="num">${formatINR(o.total)}</td>
            <td>
              <button type="button" class="btn btn--outline btn--sm" data-view-order="${esc(o.id)}">Manage</button>
            </td>
          </tr>`).join('');
      }
      if (syncStatusEl) {
        const t = new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit' });
        syncStatusEl.textContent = isSupabaseConfigured()
          ? `Cloud DB synced at ${t} (every 30s)`
          : `Local mode (add Supabase config for cross-device sync) · ${t}`;
      }
    } catch (err) {
      if (syncStatusEl) syncStatusEl.textContent = `Sync error: ${err.message}`;
    } finally {
      if (refreshBtn) refreshBtn.disabled = false;
    }
  }

  // Handle Detail View
  async function showOrderDetail(id) {
    const order = await getOrder(id);
    if (!order) return;

    const isPlaced = order.status === 'Placed';
    const isAccepted = order.status === 'Accepted';
    const isPreparing = order.status === 'Preparing';
    const isOut = order.status === 'Out for delivery';
    const isTerminal = TERMINAL_BAD.includes(order.status) || order.status === 'Delivered';

    let actionsHTML = '';
    if (isPlaced) {
      actionsHTML = `
        <button type="button" class="btn btn--primary" data-action="Accepted">Accept Order</button>
        <button type="button" class="btn btn--danger" data-action="Rejected">Reject Order</button>`;
    } else if (isAccepted) {
      actionsHTML = `<button type="button" class="btn btn--primary" data-action="Preparing">Start Preparing</button>`;
    } else if (isPreparing) {
      actionsHTML = `<button type="button" class="btn btn--primary" data-action="Out for delivery">Out for Delivery</button>`;
    } else if (isOut) {
      actionsHTML = `<button type="button" class="btn btn--primary" data-action="Delivered">Mark Delivered</button>`;
    }

    const itemsHTML = order.items.map(i => `
      <div style="display:flex;justify-content:space-between;border-bottom:1px solid var(--gold-08);padding-block:6px">
        <span><strong>${i.qty}</strong> × ${esc(i.name_en)}</span>
        <span class="price">${formatINR(i.price * i.qty)}</span>
      </div>`).join('');

    const bodyHTML = `
      <div style="display:grid;gap:12px">
        <div><strong>Status:</strong> <span class="order-status-chip order-status-chip--${order.status.split(' ')[0]}">${order.status}</span></div>
        <div class="panel" style="padding:12px;margin-bottom:0">
          ${itemsHTML}
          <div style="display:grid;gap:4px;margin-top:10px;font-size:var(--text-sm)">
            <div style="display:flex;justify-content:space-between"><span>Subtotal</span><span>${formatINR(order.subtotal)}</span></div>
            <div style="display:flex;justify-content:space-between"><span>Delivery</span><span>${formatINR(order.deliveryFee)}</span></div>
            <div style="display:flex;justify-content:space-between;font-weight:700;font-size:var(--text-md);margin-top:4px"><span>Total</span><span>${formatINR(order.total)}</span></div>
          </div>
        </div>
        <div>
          <strong>Customer:</strong> ${esc(order.customer?.name)} (${esc(order.customer?.phone)})<br>
          <strong>Address:</strong> ${esc(order.address)}<br>
          <strong>Landmark:</strong> ${esc(order.landmark || '—')}<br>
          <strong>Payment:</strong> ${order.payment === 'cod' ? 'Cash on Delivery' : 'UPI'}<br>
          <strong>Location:</strong> <a href="https://www.google.com/maps?q=${order.location?.lat},${order.location?.lng}" target="_blank">View on Map</a> (${order.location?.km?.toFixed(2)} km)
        </div>
        <div id="order-action-err" class="field-error"></div>
        <div style="display:flex;gap:10px;margin-top:10px">
          ${actionsHTML}
        </div>
      </div>`;

    const modal = openModal({
      title: `Order #${id.slice(-6)}`,
      bodyHTML,
      confirmLabel: 'Close',
      onConfirm: () => {}
    });

    // Handle actions inside modal
    modal.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const nextStatus = btn.getAttribute('data-action');
        let extra = {};
        if (nextStatus === 'Rejected') {
          const reason = prompt('Reason for rejection?');
          if (!reason) return;
          extra.reason = reason;
        }

        const res = await updateOrderStatus(id, nextStatus, extra);
        if (res.ok) {
          modal.classList.remove('open');
          renderList();
        } else {
          const errEl = modal.querySelector('#order-action-err');
          if (errEl) {
            errEl.textContent = res.error;
            if (res.short) {
              errEl.textContent += ': ' + res.short.map(s => `${s.name} (need ${s.needed})`).join(', ');
            }
            errEl.classList.add('show');
          }
        }
      });
    });
  }

  // Event Listeners
  if (filterEl) filterEl.addEventListener('change', renderList);
  if (searchEl) searchEl.addEventListener('input', renderList);

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-view-order]');
    if (btn) showOrderDetail(btn.getAttribute('data-view-order'));
  });

  // Auto-sync every 30s (without interrupting an open modal)
  refreshBtn?.addEventListener('click', renderList);
  setInterval(() => {
    touchAdmin();
    renderList();
  }, 30000);

  // Initial Check for URL focus
  const params = new URLSearchParams(location.search);
  const focusId = params.get('focus');
  if (focusId) showOrderDetail(focusId);

  renderList();
}

init();
