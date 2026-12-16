/**
 * admin/categories.js — create, edit, rename, delete, reorder, show/hide.
 */

import { setupAdminShell } from './common.js';
import { getCategories, getProducts, saveCategory, deleteCategory, reorderCategories } from '../store.js';
import { esc } from '../i18n.js';

if (!setupAdminShell()) throw new Error('Admin session required');

async function init() {
  const tbody = document.querySelector('[data-cat-tbody]');
  if (!tbody) return;

  async function render() {
    if (!tbody) return;
    const [cats, products] = await Promise.all([getCategories(), getProducts()]);
    const sorted = [...cats].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    tbody.innerHTML = sorted.map((c, i) => `
      <tr>
        <td>${esc(c.order ?? i + 1)}</td>
        <td><span lang="ta">${esc(c.name_ta)}</span></td>
        <td>${esc(c.name_en)}</td>
        <td>${c.visible !== false ? 'Yes' : 'No'}</td>
        <td>${c.weekdayRotation ? 'Yes' : 'No'}</td>
        <td>${products.filter(p => p.category === c.id).length}</td>
        <td>
          <div class="row-actions">
            <button type="button" class="btn btn--outline btn--sm" data-edit-cat="${esc(c.id)}">Edit</button>
            <button type="button" class="btn btn--ghost btn--sm" data-move-cat="${esc(c.id)}" data-dir="-1">▲</button>
            <button type="button" class="btn btn--ghost btn--sm" data-move-cat="${esc(c.id)}" data-dir="1">▼</button>
            <button type="button" class="btn btn--danger btn--sm" data-delete-cat="${esc(c.id)}">Delete</button>
          </div>
        </td>
      </tr>`).join('');
  }

  await render();

  // Add category button
  const addBtn = document.querySelector('[data-add-cat]');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      openEditCatModal(null);
    });
  }

  // Edit via modal
  function openEditCatModal(cat) {
    const modalHTML = `
      <form data-cat-form>
        <input type="hidden" name="id" value="${esc(cat ? cat.id : '')}">
        <div class="field">
          <label class="field-label">Tamil name</label>
          <input type="text" name="name_ta" value="${esc(cat ? cat.name_ta : '')}" required>
        </div>
        <div class="field">
          <label class="field-label">English name</label>
          <input type="text" name="name_en" value="${esc(cat ? cat.name_en : '')}" required>
        </div>
        <div class="field-row">
          <div class="field">
            <label class="field-label">Order</label>
            <input type="number" name="order" min="1" value="${esc(cat ? cat.order ?? 1 : 1)}" required>
          </div>
          <div class="field">
            <label class="field-label">Visible</label>
            <select name="visible">
              <option value="true" ${cat && cat.visible !== false ? 'selected' : ''}>Yes</option>
              <option value="false" ${cat && cat.visible === false ? 'selected' : ''}>No</option>
            </select>
          </div>
        </div>
        <div class="field">
          <div class="checkbox-row">
            <input type="checkbox" name="weekdayRotation" ${cat && cat.weekdayRotation ? 'checked' : ''}>
            <label>Weekday rotation (soup/pulse)</label>
          </div>
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px;">
          <button type="button" class="btn btn--outline" data-cat-modal-cancel>Cancel</button>
          <button type="submit" class="btn btn--primary">Save</button>
        </div>
      </form>`;
    const modalEl = document.createElement('div');
    modalEl.className = 'modal open';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.innerHTML = `<div class="modal-scrim"></div><div class="modal-card">${modalHTML}</div>`;
    document.body.appendChild(modalEl);
    const form2 = modalEl.querySelector('[data-cat-form]');
    form2.addEventListener('submit', async e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form2));
      await saveCategory({
        id: cat ? cat.id : 'cat-' + Date.now().toString(36),
        name_ta: data.name_ta.trim(),
        name_en: data.name_en.trim(),
        order: parseInt(data.order, 10) || 1,
        visible: data.visible === 'true',
        weekdayRotation: data.weekdayRotation === 'on'
      });
      modalEl.remove();
      await render();
    });
    modalEl.querySelector('[data-cat-modal-cancel]').addEventListener('click', () => modalEl.remove());
  }

  // Delegated actions
  document.addEventListener('click', async e => {
    const editBtn = e.target.closest('[data-edit-cat]');
    if (editBtn) {
      const id = editBtn.getAttribute('data-edit-cat');
      const items = await getCategories();
      const c = items.find(x => x.id === id);
      if (c) openEditCatModal(c);
    } else if (e.target.closest('[data-move-cat]')) {
      const id = e.target.closest('[data-move-cat]').getAttribute('data-move-cat');
      const dir = e.target.closest('[data-move-cat]').getAttribute('data-dir');
      const items = await getCategories();
      const sorted = [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      const idx = sorted.findIndex(c => c.id === id);
      const swap = idx + (dir === '1' ? 1 : -1);
      if (swap >= 0 && swap < sorted.length) {
        const a = sorted[idx], b = sorted[swap];
        let tmp = a.order; a.order = b.order; b.order = tmp;
        await reorderCategories(sorted.map(c => c.id));
      }
      await render();
    } else if (e.target.closest('[data-delete-cat]')) {
      const id = e.target.closest('[data-delete-cat]').getAttribute('data-delete-cat');
      const productCount = (await getProducts()).filter(p => p.category === id).length;
      if (productCount > 0) {
        alert('This category has products. Reassign or delete them first.');
        return;
      }
      if (!confirm('Delete this category?')) return;
      await deleteCategory(id);
      await render();
    }
  });
}

init();
