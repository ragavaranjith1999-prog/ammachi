/**
 * offers.js — offers page: renders offer cards from offers.json.
 */

import { getOffers, formatINR } from './store.js';
import { esc } from './i18n.js';

const file = location.pathname.split('/').pop() || '';

async function initOffersPage() {
  const grid = document.querySelector('[data-offers-grid]');
  if (!grid) return;
  const offers = await getOffers();
  if (!offers.length) {
    grid.innerHTML = '<p class="notice">No offers right now — check back soon!</p>';
    return;
  }
  grid.innerHTML = offers.map(o => {
    const orig = Number(o.originalPrice);
    const offer = Number(o.offerPrice);
    const hasOrig = Number.isFinite(orig) && orig > 0;
    const hasOffer = Number.isFinite(offer) && offer > 0;
    const computedPct = (hasOrig && hasOffer && orig > offer)
      ? `Save ${formatINR(orig - offer)} (${Math.round(((orig - offer) / orig) * 100)}% OFF)`
      : '';
    const discountLabel = o.discountText || computedPct;
    return `
      <article class="offer-card reveal is-visible">
        <img src="${esc(o.image)}" alt="${esc(o.title)}" width="640" height="360" loading="lazy">
        <div class="offer-card__body">
          <h2 style="font-size:var(--text-lg)">${esc(o.title)}</h2>
          ${o.title_ta ? `<p lang="ta" class="text-muted" style="font-size:var(--text-sm);margin:0">${esc(o.title_ta)}</p>` : ''}
          <p>${esc(o.description)}</p>
          ${(hasOrig || hasOffer || discountLabel) ? `
            <div class="offer-pricing">
              ${hasOffer ? `<span class="offer-price-new">${esc(formatINR(offer))}</span>` : ''}
              ${hasOrig ? `<span class="offer-price-old">${esc(formatINR(orig))}</span>` : ''}
              ${discountLabel ? `<span class="offer-discount-chip">${esc(discountLabel)}</span>` : ''}
            </div>` : ''}
          ${o.code ? `<p><span class="offer-code">${esc(o.code)}</span></p>` : ''}
          <p class="text-sm text-muted">Valid: ${esc(o.validity || '—')}</p>
          ${o.status === 'draft' ? '<p><span class="chip chip--draft">Draft — owner to replace</span></p>' : ''}
        </div>
      </article>`;
  }).join('');
}

if (file === 'offers.html') initOffersPage();
