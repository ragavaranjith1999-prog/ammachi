/**
 * admin/dashboard.js — dashboard stats: today's orders by status,
 * today's revenue, pending count, low-stock items.
 */

import { setupAdminShell, touchAdmin } from './common.js';
import { getOrders, getProducts, getStock, todayIST, formatINR } from '../store.js';
import { esc } from '../i18n.js';

if (!setupAdminShell()) throw new Error('Admin session required');

async function init() {
  const dateStr = todayIST();
  const [orders, products] = await Promise.all([getOrders(), getProducts()]);
  const stock = await getStock(dateStr);

  const todayOrders = orders.filter(o => (o.dateISO || '').slice(0, 10) === dateStr);
  const byStatus = {};
  for (const s of ['Placed', 'Accepted', 'Preparing', 'Out for delivery', 'Delivered', 'Rejected', 'Cancelled']) byStatus[s] = 0;
  for (const o of todayOrders) if (o.status in byStatus) byStatus[o.status]++;
  const revenue = todayOrders.filter(o => !['Rejected', 'Cancelled'].includes(o.status))
    .reduce((n, o) => n + (o.total || 0), 0);
  const pending = todayOrders.filter(o => ['Placed', 'Accepted'].includes(o.status)).length;
  const lowStock = products.filter(p => {
    const q = stock[p.id] ?? 0;
    return p.active !== false && q <= 5;
  });

  const statCards = [
    { label: "Today's orders by status", html: `<ul>${Object.entries(byStatus).map(([s, n]) => `<li>${esc(s)}: <strong>${n}</strong></li>`).join('')}</ul>` },
    { label: 'Today\'s revenue', value: formatINR(revenue), sub: `${todayOrders.length} orders today` },
    { label: 'Pending orders', value: String(pending), sub: 'need action' },
    { label: 'Low-stock items', value: String(lowStock.length), sub: 'qty ≤ 5' }
  ];

  const statGrid = document.querySelector('[data-stat-grid]');
  if (statGrid) {
    statGrid.innerHTML = statCards.map(c => `
      <div class="stat-card">
        <div class="stat-label">${esc(c.label)}</div>
        ${c.value ? `<div class="stat-value">${c.value}</div>` : `<ul>${c.html}</ul>`}
        ${c.sub ? `<div class="stat-sub">${c.sub}</div>` : ''}
      </div>`).join('');
  }

  const pendingOrders = todayOrders.filter(o => ['Placed', 'Accepted'].includes(o.status));
  const list = document.querySelector('[data-pending-list]');
  if (list) {
    if (!pendingOrders.length) list.innerHTML = '<p class="text-muted">No pending orders.</p>';
    else list.innerHTML = pendingOrders.map(o => `
      <li>
        <a href="orders.html?focus=${esc(o.id)}">${esc(o.id)}</a> — ${esc(o.customer?.name ?? '')} · ₹${o.total}
        <span class="order-status-chip order-status-chip--${o.status.split(' ')[0]}">${esc(o.status)}</span>
      </li>`).join('');
  }
}

init();
