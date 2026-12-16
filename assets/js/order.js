/**
 * order.js — order tracking page (order.html?id=)
 * Timeline: Placed → Accepted → Preparing → Out for delivery → Delivered.
 * Rejected/Cancelled are terminal states. Polls the store every 3 seconds.
 */

import { getOrder, ORDER_STATUSES, TERMINAL_BAD, TERMINAL_GOOD, formatINR } from './store.js';
import { esc } from './i18n.js';
import { renderBreadcrumbs } from './nav.js';

const file = location.pathname.split('/').pop() || '';
if (file === 'order.html') { initOrderPage(); }

const REFRESH_MS = 60000;

export async function initOrderPage() {
  const params = new URLSearchParams(location.search);
  const id = params.get('id');
  if (!id) { showNotFound('No order ID given.'); return; }

  const spinner = document.querySelector('[data-order-spinner]');
  const statusText = document.querySelector('[data-order-refresh-status]');
  const refreshBtn = document.querySelector('[data-order-refresh]');

  let lastSnapshot = '';
  let timerId = null;

  function setLoading(loading) {
    if (spinner) spinner.hidden = !loading;
    if (refreshBtn) refreshBtn.disabled = loading;
    if (loading && statusText) statusText.textContent = 'Checking for latest order updates…';
  }

  async function poll() {
    setLoading(true);
    try {
      const order = await getOrder(id);
      if (!order) {
        if (timerId) clearInterval(timerId);
        showNotFound('Order not found.');
        return true;
      }
      const snapshot = JSON.stringify({
        status: order.status,
        history: order.history,
        total: order.total,
        paymentStatus: order.paymentStatus
      });
      if (snapshot !== lastSnapshot) {
        lastSnapshot = snapshot;
        renderOrder(order);
      }
      if (statusText) {
        const now = formatTime(Date.now());
        statusText.textContent = `Last updated at ${now} · Auto-refreshes every 60s`;
      }
      return false;
    } finally {
      setLoading(false);
    }
  }

  const notFound = await poll();
  if (!notFound) {
    timerId = setInterval(poll, REFRESH_MS);
    refreshBtn?.addEventListener('click', poll);
    window.addEventListener('storage', e => {
      if (e.key === 'ak:orders') poll();
    });
  }
}

function statusLabel(status) {
  if (status === 'Placed') return 'Pending (Placed)';
  if (status === 'Accepted') return 'Confirmed (Accepted)';
  return status;
}

function renderOrder(order) {
  // Breadcrumbs
  renderBreadcrumbs([
    { label: 'Home', href: 'index.html' },
    { label: 'Orders', href: 'account.html#orders' },
    { label: `Order ${order.id}`, href: '' }
  ]);

  const set = (sel, txt) => { const el = document.querySelector(sel); if (el) el.textContent = txt; };

  // Header info
  set('[data-order-id]', `Order #${order.id}`);
  set('[data-order-date]', order.createdAt ? `Placed on ${formatTime(order.createdAt)}` : (order.dateISO || ''));
  set('[data-order-customer]', order.customer?.name || '—');
  set('[data-order-phone]', order.customer?.phone || '—');

  const paymentLabel = order.paymentStatus
    ? order.paymentStatus
    : (order.payment === 'upi' ? 'UPI — Pay on delivery' : 'Cash on Delivery — Pending payment');
  set('[data-order-payment]', paymentLabel);

  // Status chip
  const chipEl = document.querySelector('[data-order-status-chip]');
  if (chipEl) {
    chipEl.textContent = statusLabel(order.status);
    chipEl.className = `order-status-chip order-status-chip--${order.status.split(' ')[0]}`;
  }

  // Items
  const itemsEl = document.querySelector('[data-order-items]');
  if (itemsEl) {
    itemsEl.innerHTML = order.items.map(item => `
      <li>
        <span>
          <strong>${esc(item.qty)} ×</strong> ${esc(item.name_en)}
          ${item.name_ta ? `<span lang="ta">(${esc(item.name_ta)})</span>` : ''}
          <span class="text-muted">(${esc(formatINR(item.price))} each)</span>
        </span>
        <strong>${esc(formatINR(item.price * item.qty))}</strong>
      </li>`).join('');
  }

  // Bill & delivery
  set('[data-order-subtotal]', formatINR(order.subtotal));
  set('[data-order-fee]', formatINR(order.deliveryFee));
  set('[data-order-total-line]', formatINR(order.total));
  const fullAddr = [order.address, order.landmark].filter(Boolean).join(' · ');
  set('[data-order-address]', fullAddr || '—');

  // Timeline
  const timelineEl = document.querySelector('[data-order-timeline]');
  if (timelineEl) {
    const history = order.history || [{ status: 'Placed', at: order.createdAt || Date.now() }];
    const currentIdx = ORDER_STATUSES.indexOf(order.status);
    const isBadTerminal = TERMINAL_BAD.includes(order.status);
    const isGoodTerminal = order.status === TERMINAL_GOOD;

    if (isBadTerminal) {
      timelineEl.innerHTML = `
        <li class="rejected">
          <span class="t-dot" aria-hidden="true"></span>
          <div class="t-title">${esc(order.status)}</div>
          ${order.history?.find(h => h.status === order.status)?.reason
            ? `<div class="t-note">Reason: ${esc(h.reason)}</div>` : ''}
        </li>
        <li class="done">
          <span class="t-dot" aria-hidden="true"></span>
          <div class="t-title">Placed</div>
        </li>`;
    } else {
      timelineEl.innerHTML = ORDER_STATUSES.map((s, i) => {
        const hist = history.find(h => h.status === s);
        const done = i < currentIdx || isGoodTerminal;
        const current = i === currentIdx && !isGoodTerminal;
        return `
          <li class="${done ? 'done' : ''} ${current ? 'current' : ''}">
            <span class="t-dot" aria-hidden="true"></span>
            <div class="t-title">${esc(statusLabel(s))}</div>
            ${hist ? `<div class="t-time">${formatTime(hist.at)}</div>` : ''}
          </li>`;
      }).join('');
    }
  }
}

function formatTime(ts) {
  try {
    return new Date(ts).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
    });
  } catch { return ''; }
}

function showNotFound(msg) {
  const main = document.querySelector('main');
  if (main) {
    main.innerHTML = `
      <div class="empty-state reveal is-visible">
        <span class="emoji" aria-hidden="true">🧾</span>
        <h2>Order not found</h2>
        <p>${esc(msg)}</p>
        <p><a class="btn btn--primary" href="menu.html">Back to menu</a></p>
      </div>`;
  }
  renderBreadcrumbs([
    { label: 'Home', href: 'index.html' },
    { label: 'Orders', href: 'account.html#orders' },
    { label: 'Not found', href: '' }
  ]);
}