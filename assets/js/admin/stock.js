/**
 * admin/stock.js — DAILY STOCK: date picker (IST), per-product quantity
 * inputs, copy-from-yesterday, set-all-to-default.
 */

import { setupAdminShell } from './common.js';
import { getProducts, getStock, setStock, copyStockFrom, todayIST } from '../store.js';
import { esc } from '../i18n.js';

if (!setupAdminShell()) throw new Error('Admin session required');

async function init() {
  const dateInput = document.querySelector('[data-stock-date]');
  if (!dateInput) return;
  let dateStr = todayIST();
  dateInput.value = dateStr;

  async function render() {
    dateStr = dateInput.value || todayIST();
    const products = await getProducts();
    const stock = await getStock(dateStr);
    const tbody = document.querySelector('[data-stock-tbody]');
    if (!tbody) return;
    tbody.innerHTML = products.filter(p => p.active !== false).map(p => {
      const qty = stock[p.id] ?? p.stock_default ?? 0;
      const low = qty <= 5;
      return `
        <tr>
          <td><img class="t-img" src="${esc(p.image?.startsWith('assets/') ? '../' + p.image : p.image)}" alt="" width="44" height="44" loading="lazy"></td>
          <td><span lang="ta">${esc(p.name_ta)}</span></td>
          <td>${esc(p.name_en)}</td>
          <td class="num">₹${esc(p.price)}</td>
          <td class="num">
            <input type="number" min="0" step="1" class="stock-input" value="${qty}" data-stock-input="${p.id}"
                   aria-label="Stock of ${esc(p.name_en)}"${low ? ' aria-invalid="true"' : ''}>
          </td>
        </tr>`;
    }).join('');

    tbody.querySelectorAll('[data-stock-input]').forEach(input => {
      input.addEventListener('change', async () => {
        const id = input.getAttribute('data-stock-input');
        const qty = parseInt(input.value, 10);
        if (Number.isNaN(qty) || qty < 0) {
          input.setAttribute('aria-invalid', 'true');
          return;
        }
        input.removeAttribute('aria-invalid');
        await setStock(dateStr, id, qty);
      });
    });
  }

  dateInput.addEventListener('change', render);

  document.querySelector('[data-stock-copy-yesterday]')?.addEventListener('click', async () => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const prev = new Date(Date.UTC(y, m - 1, d - 1));
    const prevStr = prev.toISOString().slice(0, 10);
    await copyStockFrom(prevStr, dateStr);
    await render();
  });

  document.querySelector('[data-stock-set-defaults]')?.addEventListener('click', async () => {
    const products = await getProducts();
    for (const p of products) await setStock(dateStr, p.id, p.stock_default ?? 0);
    await render();
  });

  await render();
}

init();
