/**
 * admin/products.js — products CRUD: create, edit, delete, duplicate,
 * with validation. Changes persist and reflect on the customer site.
 */

import { setupAdminShell, openModal } from './common.js';
import { getProducts, saveProduct, deleteProduct, duplicateProduct, getCategories } from '../store.js';
import { esc, WEEKDAYS_EN } from '../i18n.js';

if (!setupAdminShell()) throw new Error('Admin session required');

const IMG_CANDIDATES = [
  'placeholder-rice-flour-kolukattai.jpg',
  'placeholder-ragi-kolukattai.jpg',
  'placeholder-mappillai-samba-kolukattai.jpg',
  'placeholder-barnyard-millet-kolukattai.jpg',
  'placeholder-black-kavuni-kolukattai.jpg',
  'placeholder-milk-kolukattai.jpg',
  'placeholder-savoury-kolukattai.jpg',
  'placeholder-pidi-kolukattai.jpg',
  'placeholder-horse-gram-soup.jpg',
  'placeholder-drumstick-leaves-soup.jpg',
  'placeholder-vegetable-soup.jpg',
  'placeholder-banana-stem-soup.jpg',
  'placeholder-mudakkathan-soup.jpg',
  'placeholder-vegetable-soup-2.jpg',
  'placeholder-mushroom-soup.jpg',
  'placeholder-black-gram.jpg',
  'placeholder-sundal.jpg',
  'placeholder-green-peas.jpg',
  'placeholder-green-gram.jpg',
  'placeholder-groundnut.jpg',
  'placeholder-field-bean.jpg',
  'placeholder-kaanappayiru.jpg',
  'placeholder-combo.jpg'
];

async function init() {
  const products = await getProducts();
  const categories = await getCategories();

  // Populate category select
  const catSelect = document.getElementById('prod-category');
  if (catSelect) {
    catSelect.innerHTML = categories.map(c =>
      `<option value="${esc(c.id)}">${esc(c.name_ta)} — ${esc(c.name_en)}</option>`
    ).join('');
  }

  // Populate image datalist
  const imgList = document.getElementById('img-list');
  if (imgList) {
    imgList.innerHTML = IMG_CANDIDATES.map(f =>
      `<option value="../assets/img/${f}"></option>`
    ).join('');
  }

  // Render product table
  const tbody = document.querySelector('[data-product-tbody]');
  const filterEl = document.querySelector('[data-prod-filter]');
  async function render() {
    let items = await getProducts();
    if (filterEl?.value === 'specials') {
      items = items.filter(p => p.weekday != null);
    }
    if (tbody) {
      tbody.innerHTML = items.map(p => `
        <tr>
          <td><img class="t-img" src="${esc(p.image?.startsWith('assets/') ? '../' + p.image : p.image)}" alt="" width="44" height="44" loading="lazy"></td>
          <td><span lang="ta">${esc(p.name_ta)}</span></td>
          <td>${esc(p.name_en)}</td>
          <td class="num">₹${esc(p.price)}</td>
          <td class="num">${esc(p.stock_default)}</td>
          <td>${p.weekday != null ? `<span class="chip chip--today">${esc(WEEKDAYS_EN[p.weekday] || p.weekday)}</span>` : '<span class="text-muted">—</span>'}</td>
          <td>${p.active !== false ? '<span class="chip">Yes</span>' : '<span class="chip chip--soldout">No</span>'}</td>
          <td>${p.featured ? '<span class="chip">Yes</span>' : '<span class="text-muted">No</span>'}</td>
          <td>
            <div class="row-actions">
              <button type="button" class="btn btn--outline btn--sm" data-edit-product="${esc(p.id)}">Edit</button>
              <button type="button" class="btn btn--ghost btn--sm" data-duplicate-product="${esc(p.id)}">Duplicate</button>
              <button type="button" class="btn btn--danger btn--sm" data-delete-product="${esc(p.id)}">Delete</button>
            </div>
          </td>
        </tr>`).join('');
    }
  }

  filterEl?.addEventListener('change', render);
  await render();

  // Modal helpers
  const modal = document.querySelector('[data-product-modal]');
  const form = document.querySelector('[data-product-form]');

  function openEditProduct(product) {
    const titleEl = document.getElementById('prod-modal-title');
    if (titleEl) titleEl.textContent = product ? 'Edit product' : 'Add product';
    if (product) {
      document.getElementById('prod-id').value = product.id;
      document.getElementById('prod-name_ta').value = product.name_ta;
      document.getElementById('prod-name_en').value = product.name_en;
      document.getElementById('prod-description').value = product.description || '';
      document.getElementById('prod-price').value = product.price;
      document.getElementById('prod-category').value = product.category;
      document.getElementById('prod-image').value = product.image;
      document.getElementById('prod-weekday').value = product.weekday != null ? String(product.weekday) : '';
      document.getElementById('prod-stock_default').value = product.stock_default;
      document.getElementById('prod-active').checked = product.active !== false;
      document.getElementById('prod-featured').checked = !!product.featured;
    } else {
      form.reset();
      document.getElementById('prod-id').value = '';
    }
    modal.style.display = 'flex';
    modal.classList.add('open');
    document.getElementById('prod-name_ta').focus();
  }

  function closeModal() {
    modal.style.display = 'none';
    modal.classList.remove('open');
  }

  modal.querySelector('[data-modal-scrim]')?.addEventListener('click', closeModal);
  modal.querySelector('[data-modal-cancel]')?.addEventListener('click', closeModal);

  // Add button
  const addBtn = document.querySelector('[data-add-product]');
  if (addBtn) addBtn.addEventListener('click', () => openEditProduct(null));

  // Table actions (delegated)
  document.addEventListener('click', async e => {
    const editBtn = e.target.closest('[data-edit-product]');
    const dupBtn = e.target.closest('[data-duplicate-product]');
    const delBtn = e.target.closest('[data-delete-product]');

    if (editBtn) {
      const id = editBtn.getAttribute('data-edit-product');
      const items = await getProducts();
      const p = items.find(x => x.id === id);
      if (p) openEditProduct(p);
    } else if (dupBtn) {
      const id = dupBtn.getAttribute('data-duplicate-product');
      const newId = id + '-' + Date.now().toString(36);
      await duplicateProduct(id, newId);
      await render();
    } else if (delBtn) {
      const id = delBtn.getAttribute('data-delete-product');
      await deleteProduct(id);
      await render();
    }
  });

  // Form submit with validation
  if (form) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const idEl = document.getElementById('prod-id');
      const nameTa = document.getElementById('prod-name_ta').value.trim();
      const nameEn = document.getElementById('prod-name_en').value.trim();
      const desc = document.getElementById('prod-description').value.trim();
      const priceEl = document.getElementById('prod-price');
      const price = parseFloat(priceEl.value);
      const cat = document.getElementById('prod-category').value;
      const rawImage = document.getElementById('prod-image').value.trim();
      const image = rawImage.replace(/^\.\.\//, '');
      const weekdayStr = document.getElementById('prod-weekday').value;
      const stockDef = parseInt(document.getElementById('prod-stock_default').value, 10);
      const active = document.getElementById('prod-active').checked;
      const featured = document.getElementById('prod-featured').checked;

      let valid = true;
      function mark(el, ok) {
        el.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (!ok) valid = false;
      }
      mark(document.getElementById('prod-name_ta'), !!nameTa);
      mark(document.getElementById('prod-name_en'), !!nameEn);
      mark(priceEl, Number.isFinite(price) && price > 0);
      mark(document.getElementById('prod-category'), !!cat);
      mark(document.getElementById('prod-image'), !!image);
      mark(document.getElementById('prod-stock_default'), Number.isFinite(stockDef) && stockDef >= 0);

      if (!valid) return;

      let id = idEl.value.trim();
      if (!id) {
        id = 'prod-' + Date.now().toString(36);
      }

      await saveProduct({
        id,
        name_ta: nameTa,
        name_en: nameEn,
        description: desc,
        price,
        category: cat,
        image,
        weekday: weekdayStr === '' ? null : parseInt(weekdayStr, 10),
        stock_default: stockDef,
        active,
        featured
      });

      closeModal();
      await render();
    });
  }
}

init();
