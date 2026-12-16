/**
 * home.js — homepage: hero carousel (3 slides, autoplay 6s, pause on
 * hover/focus/hidden, swipe, dots, prev/next), today's soup+pulse strip,
 * featured items.
 */

import { getProducts, getCategories, getStock, todayIST, weekdayIST } from './store.js';
import { esc, UI } from './i18n.js';
import { cardControlHTML } from './cart.js';
import { formatINR } from './store.js';

const file = location.pathname.split('/').pop() || '';
if (file === 'index.html' || file === '') { initHomePage().then(initCarousel); }

async function initHomePage() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  const stock = await getStock(todayIST());
  const todayW = weekdayIST(todayIST());

  // Today's special: soup + pulse for today
  const specialWrap = document.querySelector('[data-todays-special]');
  if (specialWrap) {
    const todays = products.filter(p =>
      p.active !== false &&
      (p.category === 'soup' || p.category === 'pulse') &&
      p.weekday === todayW
    );
    specialWrap.innerHTML = todays.map(p => `
      <article class="special-card reveal">
        <img src="${esc(p.image)}" alt="${esc(p.name_en)} — ${esc(p.name_ta)}" width="88" height="88" loading="lazy">
        <div>
          <span class="chip chip--today">${esc(UI.today)}</span>
          <h3><span lang="ta">${esc(p.name_ta)}</span></h3>
          <p class="text-sm text-muted">${esc(p.name_en)}</p>
          <p class="price">${esc(formatINR(p.price))}</p>
        </div>
        <div data-card-control="${p.id}" style="margin-left:auto">${cardControlHTML(p, stock[p.id])}</div>
      </article>`).join('');
    if (!todays.length) {
      specialWrap.innerHTML = `<p class="notice">No soup or pulse scheduled for today.</p>`;
    }
  }

  // Featured items
  const featWrap = document.querySelector('[data-featured-items]');
  if (featWrap) {
    const featured = products.filter(p => p.featured && p.active !== false);
    featWrap.innerHTML = featured.map(p => {
      const soldOut = stock[p.id] === 0;
      const low = stock[p.id] > 0 && stock[p.id] <= 5;
      return `
        <article class="product-card tilt-scene reveal" data-product-card>
          <div class="product-card__media">
            <img src="${esc(p.image)}" alt="${esc(p.name_en)} — ${esc(p.name_ta)}" width="400" height="300" loading="lazy">
            ${soldOut ? `<span class="chip chip--soldout">${esc(UI.soldOut)}</span>` : ''}
          </div>
          <div class="product-card__body">
            <div class="product-card__names">
              <div class="ta lang-ta">${esc(p.name_ta)}</div>
              <div class="en">${esc(p.name_en)}</div>
            </div>
            <div class="product-card__desc">${esc(p.description || '')}</div>
            <div class="product-card__foot">
              <span class="price">${esc(formatINR(p.price))}</span>
              ${low ? `<span class="stock-note stock-note--low">${esc(UI.onlyLeft(stock[p.id]))}</span>` : ''}
              <div data-card-control="${p.id}">${cardControlHTML(p, stock[p.id])}</div>
            </div>
          </div>
          <a class="card-link-overlay" href="product.html?id=${esc(p.id)}" aria-label="View ${esc(p.name_en)} details"></a>
        </article>`;
    }).join('');
  }
}

/* ---------------- carousel ---------------- */

function initCarousel() {
  const carousel = document.querySelector('[data-carousel]');
  if (!carousel) return;

  const track = carousel.querySelector('.carousel-track');
  const slides = carousel.querySelectorAll('.carousel-slide');
  const dotsWrap = carousel.querySelector('.carousel-dots');
  const prevBtn = carousel.querySelector('[data-carousel-prev]');
  const nextBtn = carousel.querySelector('[data-carousel-next]');
  const total = slides.length;
  let index = 0;
  let timer = null;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const AUTOPLAY_MS = 6000;

  // Build dots with aria-labels
  if (dotsWrap) {
    dotsWrap.innerHTML = Array.from({ length: total }, (_, i) =>
      `<button type="button" data-slide-dot="${i}" aria-label="Go to slide ${i + 1} of ${total}" ${i === 0 ? 'aria-current="true"' : ''}></button>`
    ).join('');
  }

  function goTo(i) {
    index = (i + total) % total;
    track.style.transform = `translateX(-${index * 100}%)`;
    slides.forEach((s, si) => {
      s.setAttribute('aria-hidden', si === index ? 'false' : 'true');
      s.inert = si !== index;
    });
    dotsWrap?.querySelectorAll('[data-slide-dot]').forEach((d, di) => {
      d.toggleAttribute('aria-current', di === index);
      if (di === index) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    });
  }

  function next() { goTo(index + 1); }
  function prev() { goTo(index - 1); }

  function startAutoplay() {
    if (reducedMotion) return;
    stopAutoplay();
    timer = setInterval(() => { if (!document.hidden) next(); }, AUTOPLAY_MS);
  }
  function stopAutoplay() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  // pause on hover / focus
  carousel.addEventListener('pointerenter', stopAutoplay);
  carousel.addEventListener('pointerleave', startAutoplay);
  carousel.addEventListener('focusin', stopAutoplay);
  carousel.addEventListener('focusout', startAutoplay);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAutoplay(); else startAutoplay();
  });

  prevBtn?.addEventListener('click', () => { prev(); startAutoplay(); });
  nextBtn?.addEventListener('click', () => { next(); startAutoplay(); });
  dotsWrap?.addEventListener('click', e => {
    const dot = e.target.closest('[data-slide-dot]');
    if (!dot) return;
    goTo(Number(dot.getAttribute('data-slide-dot')));
    startAutoplay();
  });

  // swipe support
  let touchStartX = null;
  carousel.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });
  carousel.addEventListener('touchend', e => {
    if (touchStartX == null) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 48) {
      if (dx < 0) next(); else prev();
      startAutoplay();
    }
    touchStartX = null;
  }, { passive: true });

  goTo(0);
  startAutoplay();
}
