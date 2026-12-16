/**
 * nav.js — single nav config driving header, drawer, tab bar, breadcrumbs;
 * header glass/hide-on-scroll, scroll reveal, tilt, focus, settings bootstrap.
 * Loaded (deferred) on every customer page.
 */

import { initStore, getSettings } from './store.js';
import { initCartPage } from './cart.js';

/* ---------------- single nav config ---------------- */

export const NAV_LINKS = [
  { label: 'Home', href: 'index.html', match: 'index.html' },
  { label: 'Menu', href: 'menu.html', match: 'menu.html' },
  { label: 'Offers & Combo', href: 'offers.html', match: 'offers.html' },
  { label: 'About Us', href: 'about.html', match: 'about.html' }
];

const TABBAR_LINKS = [
  { label: 'Home', href: 'index.html', match: 'index.html', icon: 'M3 11 12 3l9 8v10h-6v-6H9v6H3z' },
  { label: 'Menu', href: 'menu.html', match: 'menu.html', icon: 'M4 6h16M4 12h16M4 18h16' },
  { label: 'Cart', href: 'cart.html', match: 'cart.html', icon: 'M6 6h15l-1.5 9h-12L5 3H2m6 18a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z' },
  { label: 'Account', href: 'account.html', match: 'account.html', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9a8 8 0 0 1 16 0' }
];

function currentFile() {
  const path = location.pathname.split('/').pop() || 'index.html';
  return path;
}

/* ---------------- header / drawer / tabbar build ---------------- */

function iconSVG(path, cls) {
  return `<svg class="${cls}" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
}

const CART_ICON = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/><path d="M2 3h3l2.6 12.4a1 1 0 0 0 1 .6h9.7a1 1 0 0 0 1-.8L21 8H6"/></svg>`;

const USER_ICON = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>`;

function buildHeader(sessionUser) {
  const header = document.querySelector('[data-site-header]');
  if (!header) return;
  const file = currentFile();

  const navHTML = NAV_LINKS.map(l => {
    const active = file === l.match;
    return `<li><a href="${l.href}"${active ? ' aria-current="page"' : ''}>${l.label}</a></li>`;
  }).join('');

  const accountHTML = sessionUser
    ? `<div class="account-wrap">
         <button type="button" class="icon-btn" data-account-toggle aria-haspopup="true" aria-expanded="false" aria-label="Account menu for ${sessionUser.name}">
           ${USER_ICON}
         </button>
         <div class="account-menu" data-account-menu role="menu">
           <a role="menuitem" href="account.html">Account</a>
           <a role="menuitem" href="account.html#orders">My orders</a>
           <button type="button" role="menuitem" data-logout>Log out</button>
         </div>
       </div>`
    : `<a class="icon-btn" href="login.html" aria-label="Log in">${USER_ICON}</a>`;

  header.innerHTML = `
    <div class="container header-inner">
      <button type="button" class="icon-btn hamburger" data-nav-toggle aria-expanded="false" aria-controls="drawer-nav" aria-label="Open navigation menu">
        ${iconSVG('M4 6h16M4 12h16M4 18h16', 'hamburger-ico')}
      </button>
      <a class="logo-link" href="index.html" aria-label="Ammachi Kolukattai — home">
        <img src="assets/img/logo.png" alt="Ammachi Kolukattai logo" width="44" height="44">
        <span class="logo-text">Ammachi Kolukattai</span>
      </a>
      <nav class="main-nav" aria-label="Primary">
        <ul>${navHTML}</ul>
      </nav>
      <div class="header-actions">
        <a class="icon-btn" href="cart.html" data-open-cart aria-label="Open cart">
          ${CART_ICON}
          <span class="cart-badge is-hidden" data-cart-badge aria-hidden="true">0</span>
        </a>
        ${accountHTML}
        <a class="btn btn--gold header-cta" href="menu.html">Order Now</a>
      </div>
    </div>`;

  // drawer
  const drawer = document.createElement('div');
  drawer.className = 'drawer-nav';
  drawer.id = 'drawer-nav';
  drawer.innerHTML = `
    <div class="drawer-scrim" data-drawer-scrim></div>
    <div class="drawer-panel" role="dialog" aria-modal="true" aria-label="Navigation menu">
      <button type="button" class="icon-btn drawer-close" data-drawer-close aria-label="Close navigation menu">✕</button>
      <nav aria-label="Mobile primary">
        <ul>${NAV_LINKS.map(l => {
          const active = file === l.match;
          return `<li><a href="${l.href}"${active ? ' aria-current="page"' : ''}>${l.label}</a></li>`;
        }).join('')}</ul>
      </nav>
      <div style="margin-top:auto; display:grid; gap:8px">
        <a class="btn btn--primary btn--block" href="cart.html">View cart</a>
        <a class="btn btn--outline btn--block" href="menu.html">Order Now</a>
      </div>
    </div>`;
  header.after(drawer);

  // bottom tab bar
  const tabbar = document.createElement('nav');
  tabbar.className = 'tabbar';
  tabbar.setAttribute('aria-label', 'Bottom navigation');
  tabbar.innerHTML = TABBAR_LINKS.map(l => {
    const active = file === l.match;
    return `<a href="${l.href}"${active ? ' aria-current="page"' : ''}>
      ${iconSVG(l.icon, 'tabbar-ico')}
      <span>${l.label}</span>
      ${l.match === 'cart.html' ? '<span class="cart-badge is-hidden" data-cart-badge aria-hidden="true">0</span>' : ''}
    </a>`;
  }).join('');
  document.body.appendChild(tabbar);

  // cart drawer (shared, opens from header cart button)
  const cartDrawer = document.createElement('div');
  cartDrawer.className = 'cart-drawer';
  cartDrawer.setAttribute('data-cart-drawer', '');
  cartDrawer.innerHTML = `
    <div class="drawer-scrim" data-cart-scrim></div>
    <div class="drawer-panel" role="dialog" aria-modal="true" aria-label="Cart preview">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h2 style="font-size:var(--text-lg)">Your cart</h2>
        <button type="button" class="icon-btn" data-drawer-close aria-label="Close cart preview">✕</button>
      </div>
      <div class="cart-drawer__items" data-drawer-items></div>
      <div data-drawer-foot></div>
    </div>`;
  document.body.appendChild(cartDrawer);

  // account menu behaviour
  const toggle = header.querySelector('[data-account-toggle]');
  const menu = header.querySelector('[data-account-menu]');
  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      const open = menu.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', e => {
      if (!menu.contains(e.target) && !toggle.contains(e.target)) {
        menu.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
    header.querySelector('[data-logout]')?.addEventListener('click', async () => {
      const { logoutCustomer } = await import('./auth.js');
      logoutCustomer();
      location.href = 'index.html';
    });
  }

  // hamburger behaviour
  const ham = header.querySelector('[data-nav-toggle]');
  if (ham) setupDrawer(ham, drawer);
}

/* ---------------- off-canvas drawer with focus trap ---------------- */

function setupDrawer(trigger, drawer) {
  const scrim = drawer.querySelector('[data-drawer-scrim]');
  const closeBtn = drawer.querySelector('[data-drawer-close]');
  const panel = drawer.querySelector('.drawer-panel');
  let lastFocus = null;

  function open() {
    lastFocus = document.activeElement;
    drawer.classList.add('open');
    trigger.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
    document.addEventListener('keydown', onKey);
  }
  function close() {
    drawer.classList.remove('open');
    trigger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    document.removeEventListener('keydown', onKey);
    lastFocus?.focus?.();
  }
  function onKey(e) {
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    const f = panel.querySelectorAll('a[href], button:not([disabled])');
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  trigger.addEventListener('click', open);
  scrim.addEventListener('click', close);
  closeBtn.addEventListener('click', close);
  drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
}

/* ---------------- header glass + hide/show on scroll ---------------- */

function setupScrollHeader(header) {
  let lastY = window.scrollY;
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 8);
      // Hide on scroll down, show on scroll up (never when drawer open)
      if (y > lastY && y > 140) header.classList.add('is-hidden');
      else header.classList.remove('is-hidden');
      lastY = y;
      ticking = false;
    });
  }, { passive: true });
}

/* ---------------- scroll reveal ---------------- */

function setupReveals() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach((el, i) => {
    el.style.setProperty('--reveal-delay', `${(i % 6) * 70}ms`);
    io.observe(el);
  });
}

/* ---------------- 3D tilt on product cards ---------------- */

function setupTilt() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  if (reduce || coarse) return;

  document.addEventListener('pointermove', e => {
    const scene = e.target.closest('.tilt-scene');
    if (!scene) return;
    const card = scene.querySelector('.product-card');
    if (!card) return;
    const rect = scene.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `rotateY(${px * 7}deg) rotateX(${-py * 7}deg)`;
    card.style.transition = 'transform 60ms linear, box-shadow 320ms';
  });
  document.addEventListener('pointerout', e => {
    const scene = e.target.closest?.('.tilt-scene');
    if (!scene) return;
    const card = scene.querySelector('.product-card');
    if (card) {
      card.style.transition = 'transform 420ms cubic-bezier(0.22,1,0.36,1), box-shadow 320ms';
      card.style.transform = 'none';
    }
  });
}

/* ---------------- breadcrumbs helper ---------------- */

export function renderBreadcrumbs(items) {
  const nav = document.querySelector('[data-breadcrumbs]');
  if (!nav) return;
  nav.setAttribute('aria-label', 'Breadcrumb');
  nav.innerHTML = `
    <ol>
      ${items.map((it, i) => {
        const last = i === items.length - 1;
        return `<li>${last
          ? `<span aria-current="page">${it.label}</span>`
          : `<a href="${it.href}">${it.label}</a>`}</li>`;
      }).join('')}
    </ol>`;
  nav.classList.add('breadcrumbs');
}

function autoBreadcrumbs() {
  const nav = document.querySelector('[data-breadcrumbs]');
  if (!nav || nav.children.length) return;
  const file = currentFile();
  const map = {
    'menu.html': [{ label: 'Home', href: 'index.html' }, { label: 'Menu', href: '' }],
    'offers.html': [{ label: 'Home', href: 'index.html' }, { label: 'Offers & Combo', href: '' }],
    'about.html': [{ label: 'Home', href: 'index.html' }, { label: 'About Us', href: '' }],
    'cart.html': [{ label: 'Home', href: 'index.html' }, { label: 'Cart', href: '' }],
    'checkout.html': [{ label: 'Home', href: 'index.html' }, { label: 'Cart', href: 'cart.html' }, { label: 'Checkout', href: '' }],
    'account.html': [{ label: 'Home', href: 'index.html' }, { label: 'Account', href: '' }],
    'login.html': [{ label: 'Home', href: 'index.html' }, { label: 'Log in', href: '' }],
    'signup.html': [{ label: 'Home', href: 'index.html' }, { label: 'Sign up', href: '' }]
  };
  if (map[file]) renderBreadcrumbs(map[file]);
}

/* ---------------- bootstrap ---------------- */

export async function initNav() {
  // settings exposed for cart drawer / other modules
  try {
    const settings = await getSettings();
    window.__AK_SETTINGS__ = settings;
    await initStore();
  } catch (err) {
    console.warn('nav: settings load failed', err);
  }

  const { getSessionUser } = await import('./store.js');
  let user = null;
  try { user = await getSessionUser(); } catch { user = null; }

  buildHeader(user);
  autoBreadcrumbs();
  const header = document.querySelector('[data-site-header]');
  if (header) setupScrollHeader(header);
  setupReveals();
  setupTilt();
  initCartPage();

  document.dispatchEvent(new CustomEvent('nav:ready'));
}

// auto-run on customer pages
if (!document.documentElement.hasAttribute('data-admin')) {
  initNav();
}
