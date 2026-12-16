/**
 * menu.js — menu page: category tabs, search, product grid, weekday rotation
 * for soups/pulses, stock-aware cards, sticky cart sidebar.
 */

import { getCategories, getProducts, getStock, todayIST, weekdayIST } from './store.js';
import { esc, UI } from './i18n.js';
import { renderCartLines, bindCartLineEvents, cardControlHTML } from './cart.js';
import { formatINR } from './store.js';

const file = location.pathname.split('/').pop() || '';
if (file === 'menu.html') { initMenuPage(); }

export async function initMenuPage() {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);
  const stock = await getStock(todayIST());
  const todayW = weekdayIST(todayIST());

  // Build visible categories
  const visibleCats = categories.filter(c => c.visible !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  // Build category tabs
  const tabsWrap = document.querySelector('[data-cat-tabs]');
  if (tabsWrap) {
    tabsWrap.innerHTML = `
      <ul role="tablist" aria-label="Menu categories">
        ${visibleCats.map((c, i) => `
          <li role="presentation">
            <a id="tab-${c.id}" href="#cat-${c.id}" role="tab" aria-selected="${i === 0 ? 'true' : 'false'}" aria-controls="cat-${c.id}" data-cat-anchor>
              ${esc(c.name_ta)} <span class="text-muted" style="font-weight:400">(${esc(c.name_en)})</span>
            </a>
          </li>`).join('')}
      </ul>`;
  }

  // Search box
  const search = document.querySelector('[data-menu-search]');
  if (search) {
    search.addEventListener('input', e => {
      const q = e.target.value.trim().toLowerCase();
      document.querySelectorAll('[data-product-card]').forEach(card => {
        const text = card.textContent.toLowerCase();
        card.style.display = text.includes(q) ? '' : 'none';
      });
    });
  }

  // Product grid per category
  const grid = document.querySelector('[data-menu-grid]');
  if (!grid) return;

  const byCat = Object.groupBy(products.filter(p => p.active !== false), p => p.category);

  let html = '';
  for (const cat of visibleCats) {
    const catProducts = byCat[cat.id] || [];
    if (!catProducts.length) continue;

    if (cat.weekdayRotation) {
      // Show only today's daily special item
      const todayProd = catProducts.find(p => p.weekday === todayW);
      if (!todayProd) continue;
      html += `
        <section class="cat-section" id="cat-${cat.id}" aria-labelledby="head-${cat.id}">
          <h2 id="head-${cat.id}">
            <span class="lang-ta">${esc(cat.name_ta)}</span>
            <span class="en">${esc(cat.name_en)} — Daily Special</span>
          </h2>
          <div class="menu-grid">
            ${productCardHTML(todayProd, stock[todayProd.id], true)}
          </div>
        </section>`;
    } else {
      html += `
        <section class="cat-section" id="cat-${cat.id}" aria-labelledby="head-${cat.id}">
          <h2 id="head-${cat.id}">
            <span class="lang-ta">${esc(cat.name_ta)}</span>
            <span class="en">${esc(cat.name_en)}</span>
          </h2>
          <div class="menu-grid">
            ${catProducts.map(p => productCardHTML(p, stock[p.id])).join('')}
          </div>
        </section>`;
    }
  }

  grid.innerHTML = html;

  // Sticky cart sidebar
  const sidebar = document.querySelector('[data-cart-sidebar]');
  if (sidebar) {
    await renderCartLines(sidebar.querySelector('[data-cart-lines]'));
    bindCartLineEvents(sidebar);
  }

  // Scroll-spy for tabs
  setupScrollSpy(visibleCats);

  // Keyboard for tabs
  setupTabsKeyboard();
}

function productCardHTML(p, stockQty, isToday = false) {
  const soldOut = stockQty === 0;
  const lowStock = stockQty > 0 && stockQty <= 5;
  const chip = isToday
    ? `<span class="chip chip--today">${esc(UI.today)}</span>`
    : (soldOut ? `<span class="chip chip--soldout">${esc(UI.soldOut)}</span>` : '');
  const stockNote = soldOut
    ? `<div class="stock-note stock-note--low">${esc(UI.soldOut)}</div>`
    : (lowStock ? `<div class="stock-note stock-note--low">${esc(UI.onlyLeft(stockQty))}</div>` : '');

  return `
    <article class="product-card tilt-scene" data-product-card>
      <div class="product-card__media">
        <img src="${esc(p.image)}" alt="${esc(p.name_en)} — ${esc(p.name_ta)}" width="400" height="300" loading="lazy">
        ${chip}
      </div>
      <div class="product-card__body">
        <div class="product-card__names">
          <div class="ta lang-ta">${esc(p.name_ta)}</div>
          <div class="en">${esc(p.name_en)}</div>
        </div>
        <div class="product-card__desc">${esc(p.description || '')}</div>
        <div class="product-card__foot">
          <span class="price">${esc(formatINR(p.price))}</span>
          ${stockNote}
          <div data-card-control="${p.id}">${cardControlHTML(p, stockQty)}</div>
        </div>
      </div>
      <a class="card-link-overlay" href="product.html?id=${esc(p.id)}" aria-label="View ${esc(p.name_en)} details"></a>
    </article>`;
}

function setupScrollSpy(cats) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const id = entry.target.id.replace('cat-', '');
      document.querySelectorAll('[data-cat-anchor]').forEach(a => {
        const active = a.getAttribute('href') === `#${entry.target.id}`;
        a.classList.toggle('is-active', active);
        a.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    });
  }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });
  cats.forEach(c => {
    const el = document.getElementById(`cat-${c.id}`);
    if (el) observer.observe(el);
  });
}

function setupTabsKeyboard() {
  const tabs = document.querySelectorAll('[data-cat-anchor]');
  tabs.forEach((tab, i) => {
    tab.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const next = (i + dir + tabs.length) % tabs.length;
        tabs[next].focus();
        tabs[next].click();
      }
    });
  });
}
