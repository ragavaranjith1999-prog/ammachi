/**
 * cart.js — cart state (localStorage), stepper rendering, cart drawer,
 * live-region announcements, badge updates. Shared by every customer page.
 */

import { esc, UI } from './i18n.js';
import { getProducts, getStock, todayIST, formatINR } from './store.js';

const CART_KEY = 'ak:cart';
const FEE_KEY = 'ak:lastLocation';

export function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const cart = raw ? JSON.parse(raw) : [];
    return Array.isArray(cart) ? cart : [];
  } catch {
    return [];
  }
}

function setCart(cart) {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* noop */ }
  document.dispatchEvent(new CustomEvent('cart:changed'));
}

export function cartCount() {
  return getCart().reduce((n, l) => n + l.qty, 0);
}

export function cartSubtotal() {
  let byId = {};
  try {
    const prods = JSON.parse(localStorage.getItem('ak:products') || '[]');
    if (Array.isArray(prods)) byId = Object.fromEntries(prods.map(p => [p.id, p]));
  } catch { /* noop */ }
  return getCart().reduce((n, l) => {
    const price = Number(l.price ?? byId[l.productId]?.price ?? 0);
    return n + price * (Number(l.qty) || 0);
  }, 0);
}

export function addToCart(productId, qty = 1) {
  const cart = getCart();
  const line = cart.find(l => l.productId === productId);
  if (line) line.qty += qty; else cart.push({ productId, qty });
  setCart(cart);
}

export function setQty(productId, qty) {
  let cart = getCart();
  if (qty <= 0) cart = cart.filter(l => l.productId !== productId);
  else {
    const line = cart.find(l => l.productId === productId);
    if (line) line.qty = qty; else cart.push({ productId, qty });
  }
  setCart(cart);
}

export function removeFromCart(productId) {
  setCart(getCart().filter(l => l.productId !== productId));
}

export function clearCart() {
  setCart([]);
}

/** Persist last known delivery location + fee so cart/checkout can share it. */
export function saveLocation(loc) {
  try { localStorage.setItem(FEE_KEY, JSON.stringify(loc)); } catch { /* noop */ }
  document.dispatchEvent(new CustomEvent('cart:changed'));
}

export function getSavedLocation() {
  try {
    const raw = localStorage.getItem(FEE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/* ---------------- announcement live region ---------------- */

let liveRegion = null;

export function announce(msg) {
  if (!liveRegion) {
    liveRegion = document.createElement('div');
    liveRegion.className = 'sr-live';
    liveRegion.setAttribute('role', 'status');
    liveRegion.setAttribute('aria-live', 'polite');
    document.body.appendChild(liveRegion);
  }
  liveRegion.textContent = '';
  requestAnimationFrame(() => { liveRegion.textContent = msg; });
}

/* ---------------- header badge ---------------- */

export function updateBadge() {
  const badge = document.querySelector('[data-cart-badge]');
  if (!badge) return;
  const n = cartCount();
  badge.textContent = String(n);
  badge.classList.toggle('is-hidden', n === 0);
  badge.classList.remove('bounce');
  if (n > 0) {
    // restart animation
    void badge.offsetWidth;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      badge.classList.add('bounce');
    }
  }
}

/* ---------------- cart line rendering (shared) ---------------- */

/**
 * Render a cart line row into a container. Used by cart.html, cart drawer,
 * and the checkout summary.
 */
export async function renderCartLines(container, { compact = false } = {}) {
  const cart = getCart();
  if (!cart.length) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="emoji" aria-hidden="true">🍃</span>
        <p><strong>${esc(UI.emptyCart)}</strong></p>
        <p>${esc(UI.emptyCartHint)}</p>
        <p><a class="btn btn--primary" href="menu.html">Browse the menu</a></p>
      </div>`;
    return [];
  }
  const products = await getProducts();
  const byId = Object.fromEntries(products.map(p => [p.id, p]));
  container.innerHTML = cart.map(line => {
    const p = byId[line.productId];
    if (!p) return '';
    const name = esc(p.name_en);
    const lineTotal = p.price * line.qty;
    return `
      <div class="cart-line" data-line="${esc(p.id)}">
        <img src="${esc(p.image)}" alt="${esc(p.name_en)} — ${esc(p.name_ta)}" width="72" height="72" loading="lazy">
        <div class="cart-line__info">
          <div class="name"><span lang="ta">${esc(p.name_ta)}</span></div>
          <div class="sub">${esc(p.name_en)} · ${esc(formatINR(p.price))} each</div>
          ${compact ? '' : `
          <div style="margin-top:6px">
            <a class="remove-link" href="#" data-remove="${esc(p.id)}" aria-label="${esc(UI.remove(p.name_en))}">Remove</a>
          </div>`}
        </div>
        <div class="cart-line__end">
          <div class="stepper stepper--sm" role="group" aria-label="Quantity of ${name}">
            <button type="button" data-dec="${esc(p.id)}" aria-label="${esc(UI.decreaseQty(p.name_en))}">−</button>
            <span class="qty" aria-live="polite">${line.qty}</span>
            <button type="button" data-inc="${esc(p.id)}" aria-label="${esc(UI.increaseQty(p.name_en))}">+</button>
          </div>
          <span class="price">${esc(formatINR(lineTotal))}</span>
        </div>
      </div>`;
  }).join('');
  return cart;
}

/** Delegate stepper/remove clicks inside a container. */
export function bindCartLineEvents(container) {
  container.addEventListener('click', e => {
    const dec = e.target.closest('[data-dec]');
    const inc = e.target.closest('[data-inc]');
    const rem = e.target.closest('[data-remove]');
    if (dec) {
      const id = dec.getAttribute('data-dec');
      const line = getCart().find(l => l.productId === id);
      setQty(id, (line?.qty || 0) - 1);
    } else if (inc) {
      const id = inc.getAttribute('data-inc');
      const line = getCart().find(l => l.productId === id);
      setQty(id, (line?.qty || 0) + 1);
    } else if (rem) {
      e.preventDefault();
      removeFromCart(rem.getAttribute('data-remove'));
    }
  });
}

/* ---------------- product card stepper control ---------------- */

/**
 * Render the add/stepper control for a product, reflecting current cart state.
 */
export function cardControlHTML(product, stock) {
  const cart = getCart();
  const line = cart.find(l => l.productId === product.id);
  const soldOut = stock !== undefined && stock <= 0;
  const name = esc(product.name_en);
  if (soldOut) {
    return `<button class="add-btn" disabled>Sold out</button>`;
  }
  if (!line) {
    return `<button type="button" class="add-btn" data-add="${esc(product.id)}" aria-label="${esc(UI.addToCart(product.name_en))}">Add</button>`;
  }
  return `
    <div class="stepper" role="group" aria-label="Quantity of ${name}">
      <button type="button" data-dec="${esc(product.id)}" aria-label="${esc(UI.decreaseQty(product.name_en))}">−</button>
      <span class="qty" aria-live="polite">${line.qty}</span>
      <button type="button" data-inc="${esc(product.id)}" aria-label="${esc(UI.increaseQty(product.name_en))}">+</button>
    </div>`;
}

/** Refresh every [data-card-control] on the page after a cart change. */
export async function refreshCardControls() {
  const controls = document.querySelectorAll('[data-card-control]');
  if (!controls.length) return;
  const products = await getProducts();
  const byId = Object.fromEntries(products.map(p => [p.id, p]));
  const stock = await getStock(todayIST());
  controls.forEach(el => {
    const pid = el.getAttribute('data-card-control');
    const p = byId[pid];
    if (p) el.innerHTML = cardControlHTML(p, stock[pid]);
  });
}

/** Global listener: handle add/inc/dec clicks anywhere on the page. */
export function bindGlobalCartControls() {
  document.addEventListener('click', e => {
    const add = e.target.closest('[data-add]');
    const dec = e.target.closest('[data-dec]');
    const inc = e.target.closest('[data-inc]');
    if (add) {
      const id = add.getAttribute('data-add');
      addToCart(id, 1);
      announce('Item added to cart');
    } else if (dec) {
      const id = dec.getAttribute('data-dec');
      const line = getCart().find(l => l.productId === id);
      setQty(id, (line?.qty || 0) - 1);
    } else if (inc) {
      const id = inc.getAttribute('data-inc');
      const line = getCart().find(l => l.productId === id);
      setQty(id, (line?.qty || 0) + 1);
    }
  });

  document.addEventListener('cart:changed', () => {
    updateBadge();
    refreshCardControls();
  });
}

/* ---------------- cart drawer ---------------- */

export function setupCartDrawer() {
  const drawer = document.querySelector('[data-cart-drawer]');
  if (!drawer) return;
  const scrim = drawer.querySelector('.drawer-scrim');
  const panel = drawer.querySelector('.drawer-panel');
  const itemsEl = drawer.querySelector('[data-drawer-items]');
  const footEl = drawer.querySelector('[data-drawer-foot]');
  const closeBtn = drawer.querySelector('[data-drawer-close]');
  let lastFocus = null;

  async function render() {
    await renderCartLines(itemsEl, { compact: true });
    const subtotal = cartSubtotal();
    const minOrder = window.__AK_SETTINGS__?.order?.minOrderValue ?? 200;
    const remaining = Math.max(0, minOrder - subtotal);
    if (footEl) {
      if (!cartCount()) {
        footEl.innerHTML = '';
      } else {
        footEl.innerHTML = `
          <div class="bill-rows">
            <div class="bill-row"><span>${esc(UI.subtotal)}</span><span>${esc(formatINR(subtotal))}</span></div>
          </div>
          <p class="min-order-msg ${remaining ? 'pending' : 'ok'}" style="margin-top:6px">
            ${remaining
              ? esc(UI.minOrderMsg(remaining))
              : esc(UI.minOrderOk)}
          </p>
          <div style="display:grid;gap:8px;margin-top:10px">
            <a class="btn btn--primary btn--block" href="cart.html">View cart</a>
            <a class="btn btn--outline btn--block ${remaining ? 'is-disabled-link' : ''}" href="checkout.html" ${remaining ? 'aria-disabled="true" tabindex="-1"' : ''}>${esc(UI.checkout)}</a>
          </div>`;
      }
    }
  }

  function open() {
    lastFocus = document.activeElement;
    drawer.classList.add('open');
    document.body.style.overflow = 'hidden';
    render();
    closeBtn?.focus();
    drawer.addEventListener('keydown', trapFocus);
  }

  function close() {
    drawer.classList.remove('open');
    document.body.style.overflow = '';
    drawer.removeEventListener('keydown', trapFocus);
    lastFocus?.focus?.();
  }

  function trapFocus(e) {
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    const focusables = panel.querySelectorAll('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])');
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  document.querySelector('[data-open-cart]')?.addEventListener('click', e => {
    e.preventDefault();
    open();
  });
  scrim?.addEventListener('click', close);
  closeBtn?.addEventListener('click', close);
  document.addEventListener('cart:changed', render);
}

/* ---------------- bootstrap on every customer page ---------------- */

export function initCartPage() {
  updateBadge();
  bindGlobalCartControls();
  setupCartDrawer();

  const syncCartRegions = async () => {
    await getProducts();
    document.querySelectorAll('[data-cart-lines]').forEach(el => renderCartLines(el));
    const summary = document.querySelector('[data-cart-summary]');
    if (!summary) return;
    const sub = cartSubtotal();
    const minOrder = 200;
    const remaining = Math.max(0, minOrder - sub);
    const pct = Math.min(100, Math.round((sub / minOrder) * 100));
    const fill = summary.querySelector('.progress-fill');
    if (fill) fill.style.width = `${pct}%`;
    const msg = summary.querySelector('[data-min-msg]');
    if (msg) {
      msg.textContent = remaining ? UI.minOrderMsg(remaining) : UI.minOrderOk;
      msg.classList.toggle('pending', !!remaining);
      msg.classList.toggle('ok', !remaining);
    }
    const subEl = summary.querySelector('[data-subtotal]');
    if (subEl) subEl.textContent = formatINR(sub);
    const totEl = summary.querySelector('[data-total]');
    if (totEl) totEl.textContent = formatINR(sub);
    const btn = summary.querySelector('[data-checkout-btn]');
    if (btn) {
      const blocked = !getCart().length || remaining > 0;
      btn.setAttribute('aria-disabled', String(blocked));
      btn.classList.toggle('btn--disabled', blocked);
    }
  };

  syncCartRegions();
  document.addEventListener('cart:changed', syncCartRegions);
}
