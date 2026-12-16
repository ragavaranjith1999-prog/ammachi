/**
 * product.js — product detail page (product.html?id=)
 * Reads id from query string, renders from data, handles stock/stepper.
 */

import { getProduct, getStock, todayIST } from './store.js';
import { esc, UI } from './i18n.js';
import { cardControlHTML, updateBadge, refreshCardControls } from './cart.js';
import { formatINR } from './store.js';
import { renderBreadcrumbs } from './nav.js';

const file = location.pathname.split('/').pop() || '';
if (file === 'product.html') { initProductPage(); }

async function initProductPage() {
  const params = new URLSearchParams(location.search);
  const id = params.get('id');
  if (!id) { showNotFound(); return; }

  const product = await getProduct(id);
  if (!product || product.active === false) { showNotFound(); return; }

  const stock = await getStock(todayIST());
  const qty = stock[product.id] ?? 0;

  // Breadcrumbs
  renderBreadcrumbs([
    { label: 'Home', href: 'index.html' },
    { label: 'Menu', href: 'menu.html' },
    { label: `${product.name_en} / ${product.name_ta}`, href: '' }
  ]);

  // Hero image
  const heroImg = document.querySelector('[data-product-hero]');
  if (heroImg) {
    heroImg.src = product.image;
    heroImg.alt = `${product.name_en} — ${product.name_ta}`;
    heroImg.width = 800;
    heroImg.height = 600;
  }

  // Fill product details
  const nameEl = document.querySelector('[data-product-name]');
  if (nameEl) nameEl.innerHTML = `<span class="lang-ta">${esc(product.name_ta)}</span> <span class="en">${esc(product.name_en)}</span>`;

  const descEl = document.querySelector('[data-product-desc]');
  if (descEl) descEl.textContent = product.description || '';

  const priceEl = document.querySelector('[data-product-price]');
  if (priceEl) priceEl.textContent = formatINR(product.price);

  // Stock indicator + stepper
  const controlWrap = document.querySelector('[data-product-control]');
  if (controlWrap) {
    const soldOut = qty <= 0;
    const low = qty > 0 && qty <= 5;
    let html = cardControlHTML(product, qty);
    if (soldOut) {
      html = `<button class="add-btn" disabled>Sold out</button>`;
    }
    controlWrap.innerHTML = html;
    if (low) {
      controlWrap.insertAdjacentHTML('afterbegin', `<span class="stock-note stock-note--low" style="margin-right:12px">${esc(UI.onlyLeft(qty))}</span>`);
    }
  }

  // If this is a soup/pulse, show the weekday label
  const weekEl = document.querySelector('[data-product-weekday]');
  if (weekEl && (product.category === 'soup' || product.category === 'pulse') && product.weekday != null) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    weekEl.innerHTML = `<span class="chip chip--today">Today's ${product.category === 'soup' ? 'soup' : 'pulse'} (${days[product.weekday]})</span>`;
  }

  updateBadge();
  refreshCardControls();
}

function showNotFound() {
  const main = document.querySelector('main');
  if (main) {
    main.innerHTML = `
      <div class="empty-state reveal is-visible">
        <span class="emoji" aria-hidden="true">🍃</span>
        <h2>Item not found</h2>
        <p>This kolukattai doesn't exist or isn't available right now.</p>
        <p><a class="btn btn--primary" href="menu.html">Back to menu</a></p>
      </div>`;
  }
  renderBreadcrumbs([
    { label: 'Home', href: 'index.html' },
    { label: 'Menu', href: 'menu.html' },
    { label: 'Not found', href: '' }
  ]);
}
