/**
 * admin/offers.js — offers & combos CRUD (create, edit, delete).
 * Changes persist in store.js and reflect on offers.html.
 */

import { setupAdminShell } from './common.js';
import { getOffers, saveOffer, deleteOffer, formatINR } from '../store.js';
import { esc } from '../i18n.js';

if (!setupAdminShell()) throw new Error('Admin session required');

async function init() {
  const tbody = document.querySelector('[data-offer-tbody]');
  const modal = document.querySelector('[data-offer-modal]');
  const form = document.querySelector('[data-offer-form]');

  async function render() {
    if (!tbody) return;
    const offers = await getOffers();
    if (!offers.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-muted">No offers yet. Click "Add offer / combo" to create one.</td></tr>';
      return;
    }
    tbody.innerHTML = offers.map(o => {
      const imgSrc = o.image?.startsWith('assets/') ? '../' + o.image : (o.image || '../assets/img/placeholder-combo.jpg');
      const orig = Number(o.originalPrice);
      const offer = Number(o.offerPrice);
      return `
        <tr>
          <td><img class="t-img" src="${esc(imgSrc)}" alt="" width="44" height="44" loading="lazy"></td>
          <td>
            <strong>${esc(o.title)}</strong>
            ${o.title_ta ? `<br><span lang="ta" class="text-muted">${esc(o.title_ta)}</span>` : ''}
          </td>
          <td class="num">${orig > 0 ? esc(formatINR(orig)) : '—'}</td>
          <td class="num"><strong>${offer > 0 ? esc(formatINR(offer)) : '—'}</strong></td>
          <td>${esc(o.discountText || '—')}</td>
          <td>${o.code ? `<span class="chip">${esc(o.code)}</span>` : '—'}</td>
          <td>${o.status === 'draft' ? '<span class="chip chip--draft">Draft</span>' : '<span class="chip">Active</span>'}</td>
          <td>
            <div class="row-actions">
              <button type="button" class="btn btn--outline btn--sm" data-edit-offer="${esc(o.id)}">Edit</button>
              <button type="button" class="btn btn--danger btn--sm" data-delete-offer="${esc(o.id)}">Delete</button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  function openOfferModal(offer) {
    const titleEl = document.getElementById('offer-modal-title');
    if (titleEl) titleEl.textContent = offer ? 'Edit offer / combo' : 'Add offer / combo';
    if (offer) {
      document.getElementById('offer-id').value = offer.id;
      document.getElementById('offer-title').value = offer.title || '';
      document.getElementById('offer-title_ta').value = offer.title_ta || '';
      document.getElementById('offer-description').value = offer.description || '';
      document.getElementById('offer-original-price').value = offer.originalPrice ?? '';
      document.getElementById('offer-price').value = offer.offerPrice ?? '';
      document.getElementById('offer-discount').value = offer.discountText || '';
      document.getElementById('offer-code').value = offer.code || '';
      document.getElementById('offer-validity').value = offer.validity || '';
      document.getElementById('offer-image').value = offer.image || 'assets/img/placeholder-combo.jpg';
      document.getElementById('offer-status').value = offer.status === 'draft' ? 'draft' : 'active';
    } else {
      form.reset();
      document.getElementById('offer-id').value = '';
      document.getElementById('offer-image').value = 'assets/img/placeholder-combo.jpg';
      document.getElementById('offer-status').value = 'active';
    }
    modal.style.display = 'flex';
    modal.classList.add('open');
    document.getElementById('offer-title').focus();
  }

  function closeModal() {
    modal.style.display = 'none';
    modal.classList.remove('open');
  }

  modal.querySelector('[data-modal-scrim]')?.addEventListener('click', closeModal);
  modal.querySelector('[data-modal-cancel]')?.addEventListener('click', closeModal);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
  });

  document.querySelector('[data-add-offer]')?.addEventListener('click', () => openOfferModal(null));

  document.addEventListener('click', async e => {
    const editBtn = e.target.closest('[data-edit-offer]');
    const delBtn = e.target.closest('[data-delete-offer]');
    if (editBtn) {
      const id = editBtn.getAttribute('data-edit-offer');
      const offers = await getOffers();
      const found = offers.find(o => o.id === id);
      if (found) openOfferModal(found);
    } else if (delBtn) {
      const id = delBtn.getAttribute('data-delete-offer');
      if (!confirm('Delete this offer/combo?')) return;
      await deleteOffer(id);
      await render();
    }
  });

  form?.addEventListener('submit', async e => {
    e.preventDefault();
    const id = document.getElementById('offer-id').value.trim() || ('offer-' + Date.now().toString(36));
    const title = document.getElementById('offer-title').value.trim();
    const title_ta = document.getElementById('offer-title_ta').value.trim();
    const description = document.getElementById('offer-description').value.trim();
    const originalPriceVal = parseFloat(document.getElementById('offer-original-price').value);
    const offerPriceVal = parseFloat(document.getElementById('offer-price').value);
    const originalPrice = Number.isFinite(originalPriceVal) && originalPriceVal > 0 ? originalPriceVal : null;
    const offerPrice = Number.isFinite(offerPriceVal) && offerPriceVal > 0 ? offerPriceVal : null;
    const discountText = document.getElementById('offer-discount').value.trim();
    const code = document.getElementById('offer-code').value.trim().toUpperCase();
    const validity = document.getElementById('offer-validity').value.trim();
    const image = document.getElementById('offer-image').value.trim().replace(/^\.\.\//, '') || 'assets/img/placeholder-combo.jpg';
    const status = document.getElementById('offer-status').value;

    if (!title || !description) return;

    await saveOffer({ id, title, title_ta, description, originalPrice, offerPrice, discountText, code, validity, image, status });
    closeModal();
    await render();
  });

  await render();
}

init();
