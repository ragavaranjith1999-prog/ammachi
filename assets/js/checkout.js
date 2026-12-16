/**
 * checkout.js — checkout page: form, geolocation, COD/UPI, validation,
 * final bill, place order redirect.
 */

import { UI } from './i18n.js';
import {
  formatINR, getSettings, todayIST,
  haversineKm, deliveryFee, createOrder, getProducts
} from './store.js';
import { getCart, clearCart, cartSubtotal, renderCartLines, bindCartLineEvents, announce, getSavedLocation, saveLocation } from './cart.js';

const file = location.pathname.split('/').pop() || '';
if (file === 'checkout.html') initCheckoutPage();

async function initCheckoutPage() {
  const settings = await getSettings();
  const minOrder = settings?.order?.minOrderValue ?? 200;
  const shop = { lat: settings?.location?.lat ?? 9.947167, lng: settings?.location?.lng ?? 78.129556 };
  let subtotal = cartSubtotal();

  // Bail out if below min order or cart empty
  if (!getCart().length) { location.href = 'menu.html'; return; }
  if (subtotal < minOrder) { location.href = 'cart.html'; return; }

  const form = document.querySelector('[data-checkout-form]');
  if (!form) return;

  const name = document.getElementById('name');
  const phone = document.getElementById('phone');
  const address = document.getElementById('address');
  const landmark = document.getElementById('landmark');
  const notes = document.getElementById('notes');
  const pinEl = document.getElementById('pin');
  const placeBtn = document.querySelector('[data-place-order]');

  // ---------------- fee helpers ----------------
  function parseKmFromPin() {
    const v = (pinEl?.value || '').trim();
    const m = v.match(/([\d.]+)/);
    return m ? parseFloat(m[1]) : null;
  }

  function currentFee() {
    const saved = getSavedLocation();
    if (saved && saved.km != null) {
      const fee = deliveryFee(saved.km, settings);
      return { km: saved.km, fee: fee ?? 0, exact: true };
    }
    const km = parseKmFromPin();
    if (km != null) {
      return { km, fee: deliveryFee(km, settings) ?? 0, exact: false };
    }
    return { km: null, fee: null, exact: false };
  }

  function renderBill() {
    subtotal = cartSubtotal();
    const { km, fee, exact } = currentFee();
    const subtotalEl = document.querySelector('[data-subtotal]');
    if (subtotalEl) subtotalEl.textContent = formatINR(subtotal);
    const feeEls = document.querySelectorAll('[data-delivery-fee], [data-delivery-fee-side]');
    feeEls.forEach(el => {
      if (fee == null) el.textContent = 'Set your location';
      else el.textContent = km === 0 ? 'Free' : formatINR(fee);
    });
    const totalEl = document.querySelector('[data-total]');
    if (totalEl) totalEl.textContent = fee == null ? formatINR(subtotal) : formatINR(subtotal + fee);

    const remaining = Math.max(0, minOrder - subtotal);
    const msgEl = document.querySelector('[data-min-msg]');
    if (msgEl) {
      msgEl.textContent = remaining ? UI.minOrderMsg(remaining) : UI.minOrderOk;
      msgEl.classList.toggle('pending', !!remaining);
      msgEl.classList.toggle('ok', !remaining);
    }

    if (placeBtn) {
      const canPlace = subtotal >= minOrder;
      placeBtn.disabled = !canPlace;
      placeBtn.setAttribute('aria-disabled', String(!canPlace));
    }

    // Note about approximate fee
    const feeNote = document.getElementById('fee-note');
    if (feeNote && km != null && !exact) {
      feeNote.textContent = 'You entered a distance manually, so the fee is approximate.';
    } else if (feeNote) {
      feeNote.textContent = 'Fee = ₹12 per km, straight-line from the shop, rounded up. If you type a distance instead of using location, the fee is approximate.';
    }
  }

  // ---------------- validation ----------------
  function isValidPhone(v) { return /^[6-9]\d{9}$/.test(String(v || '').trim()); }

  function showError(fieldId, msg) {
    const el = document.getElementById(fieldId);
    const err = document.getElementById(`err-${fieldId}`);
    if (el) el.setAttribute('aria-invalid', 'true');
    if (err) { err.textContent = msg; err.classList.add('show'); }
  }

  function clearError(fieldId) {
    const el = document.getElementById(fieldId);
    const err = document.getElementById(`err-${fieldId}`);
    if (el) el.removeAttribute('aria-invalid');
    if (err) { err.textContent = ''; err.classList.remove('show'); }
  }

  function validateField(field) {
    const val = field.value.trim();
    if (!val) { showError(field.id, 'This field is required.'); return false; }
    if (field.id === 'phone' && !isValidPhone(val)) {
      showError(field.id, 'Enter a 10-digit Indian mobile number starting with 6–9.');
      return false;
    }
    clearError(field.id);
    return true;
  }

  [name, phone, address].forEach(f => {
    f.addEventListener('blur', () => validateField(f));
    f.addEventListener('input', () => clearError(f.id));
  });

  // ---------------- geolocation ----------------
  document.querySelector('[data-use-location]')?.addEventListener('click', () => {
    if (!navigator.geolocation) {
      announce('Geolocation is not supported in this browser. Enter the distance manually.');
      return;
    }
    const btn = document.querySelector('[data-use-location]');
    btn.textContent = 'Locating…';
    navigator.geolocation.getCurrentPosition(pos => {
      const { latitude, longitude } = pos.coords;
      const km = haversineKm(shop.lat, shop.lng, latitude, longitude);
      const fee = deliveryFee(km, settings);
      if (fee === null) {
        announce(`Sorry, you're outside our delivery radius (${km.toFixed(1)} km).`);
        btn.textContent = 'Out of range';
        return;
      }
      saveLocation({ km, fee, lat: latitude, lng: longitude });
      if (pinEl) pinEl.value = `${km.toFixed(2)} km`;
      btn.textContent = 'Location set ✓';
      renderBill();
      announce(`Distance ${km.toFixed(2)} km, delivery fee ${fee > 0 ? formatINR(fee) : 'free'}.`);
    }, () => {
      btn.textContent = 'Use my current location';
      announce('Location permission denied. Enter the fee-check pin manually — the fee will be approximate.');
      if (pinEl) pinEl.focus();
    }, { timeout: 10000 });
  });

  // Manual pin entry updates fee live
  pinEl?.addEventListener('input', () => {
    const saved = getSavedLocation();
    if (saved) {
      // Manual override wins once typed
      try { localStorage.removeItem('ak:lastLocation'); } catch { /* noop */ }
      document.dispatchEvent(new CustomEvent('cart:changed'));
    }
    renderBill();
  });

  // ---------------- cart lines in sidebar ----------------
  const linesEl = document.querySelector('[data-cart-lines]');
  if (linesEl) {
    await renderCartLines(linesEl);
    bindCartLineEvents(linesEl);
  }

  // ---------------- submit ----------------
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const allValid = [name, phone, address].every(f => validateField(f));
    if (!allValid) {
      announce('Please fix the errors above.');
      const firstBad = [name, phone, address].find(f => f.getAttribute('aria-invalid') === 'true');
      firstBad?.focus();
      return;
    }

    const { km, fee } = currentFee();
    const feeCalc = fee ?? 0;
    const total = subtotal + feeCalc;

    // Show final bill, then create order
    const finalEl = document.querySelector('[data-final-bill]');
    if (finalEl) {
      finalEl.style.display = 'block';
      const set = (sel, txt) => { const el = document.querySelector(sel); if (el) el.textContent = txt; };
      set('[data-final-subtotal]', formatINR(subtotal));
      set('[data-final-fee]', km === 0 ? 'Free' : formatINR(feeCalc));
      set('[data-final-total]', formatINR(total));
    }

    const products = await getProducts();
    const byId = Object.fromEntries(products.map(p => [p.id, p]));
    const savedLoc = getSavedLocation();

    const rand = (crypto.randomUUID ? crypto.randomUUID().slice(0, 4) : Math.random().toString(36).slice(2, 6)).toUpperCase();
    const order = {
      id: `AK-${Date.now().toString(36).toUpperCase()}-${rand}`,
      customer: { name: name.value.trim(), phone: phone.value.trim() },
      items: getCart().map(l => {
        const p = byId[l.productId] ?? {};
        return {
          productId: l.productId,
          name_en: p.name_en ?? l.productId,
          name_ta: p.name_ta ?? '',
          qty: l.qty,
          price: p.price ?? 0
        };
      }),
      subtotal,
      deliveryFee: feeCalc,
      total,
      status: 'Placed',
      createdAt: Date.now(),
      dateISO: todayIST(),
      history: [{ status: 'Placed', at: Date.now() }],
      address: address.value.trim(),
      landmark: landmark ? landmark.value.trim() : '',
      location: { km: km ?? 0, lat: savedLoc?.lat ?? null, lng: savedLoc?.lng ?? null },
      payment: document.querySelector('input[name="payment"]:checked')?.value || 'cod',
      notes: notes ? notes.value.trim() : ''
    };

    const created = await createOrder(order);
    clearCart();
    announce('Order placed! Redirecting to tracking…');
    location.href = `order.html?id=${created.id}`;
  });

  document.addEventListener('cart:changed', renderBill);
  renderBill();
}
