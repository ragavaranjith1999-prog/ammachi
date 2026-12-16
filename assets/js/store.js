/**
 * store.js — data repository for Ammachi Kolukattai.
 *
 * Implements the repository interface over localStorage, seeded from
 * /assets/data/*.json on first run. The interface (getSettings, getCategories,
 * getProducts, saveProduct, deleteProduct, getStock, setStock, listOrders,
 * createOrder, updateOrderStatus, getOrder, auth methods) is intentionally
 * backend-shaped: to move to a real server, re-implement these methods as
 * API calls and delete the localStorage backing — no page code changes needed.
 *
 * NOTE: client-side demo persistence. Customer and admin see live updates
 * only within the same browser (documented in README).
 */

import { SUPABASE_CONFIG, isSupabaseConfigured } from './supabase-config.js';

const SEED_VERSION = '1';
const KEYS = {
  seedVersion: 'ak:seedVersion',
  settings: 'ak:settings',
  categories: 'ak:categories',
  products: 'ak:products',
  offers: 'ak:offers',
  orders: 'ak:orders',
  stockPrefix: 'ak:stock:',          // + YYYY-MM-DD
  users: 'ak:users',
  session: 'ak:session',
  adminSession: 'ak:adminSession',
  addresses: 'ak:addresses:'
};

const JSON_HEADERS = { 'Accept': 'application/json' };

/* ---------------- Supabase REST client ---------------- */

async function sbFetch(path, { method = 'GET', body, prefer } = {}) {
  const base = SUPABASE_CONFIG.url.replace(/\/+$/, '');
  const headers = {
    apikey: SUPABASE_CONFIG.anonKey,
    Authorization: `Bearer ${SUPABASE_CONFIG.anonKey}`,
    Accept: 'application/json'
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (prefer) headers['Prefer'] = prefer;
  const res = await fetch(`${base}/rest/v1/${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => res.statusText);
    throw new Error(`Supabase ${method} ${path} failed (${res.status}): ${msg}`);
  }
  const txt = await res.text();
  return txt ? JSON.parse(txt) : null;
}

const orderToRow = o => ({
  id: o.id,
  customer: o.customer || {},
  items: o.items || [],
  subtotal: Number(o.subtotal) || 0,
  delivery_fee: Number(o.deliveryFee) || 0,
  total: Number(o.total) || 0,
  status: o.status || 'Placed',
  created_at: Number(o.createdAt) || Date.now(),
  date_iso: o.dateISO || todayIST(),
  history: o.history || [],
  address: o.address || '',
  landmark: o.landmark || '',
  location: o.location || null,
  payment: o.payment || 'cod',
  payment_status: o.paymentStatus || '',
  notes: o.notes || ''
});

const rowToOrder = r => ({
  id: r.id,
  customer: r.customer || {},
  items: r.items || [],
  subtotal: Number(r.subtotal) || 0,
  deliveryFee: Number(r.delivery_fee) || 0,
  total: Number(r.total) || 0,
  status: r.status || 'Placed',
  createdAt: Number(r.created_at) || Date.now(),
  dateISO: r.date_iso || todayIST(),
  history: r.history || [],
  address: r.address || '',
  landmark: r.landmark || '',
  location: r.location || null,
  payment: r.payment || 'cod',
  paymentStatus: r.payment_status || '',
  notes: r.notes || ''
});

const offerToRow = o => ({
  id: o.id,
  title: o.title || '',
  title_ta: o.title_ta || '',
  description: o.description || '',
  original_price: o.originalPrice ?? null,
  offer_price: o.offerPrice ?? null,
  discount_text: o.discountText || '',
  image: o.image || 'assets/img/placeholder-combo.jpg',
  validity: o.validity || '',
  code: o.code || '',
  status: o.status || 'active'
});

const rowToOffer = r => ({
  id: r.id,
  title: r.title,
  title_ta: r.title_ta || '',
  description: r.description || '',
  originalPrice: r.original_price != null ? Number(r.original_price) : null,
  offerPrice: r.offer_price != null ? Number(r.offer_price) : null,
  discountText: r.discount_text || '',
  image: r.image || 'assets/img/placeholder-combo.jpg',
  validity: r.validity || '',
  code: r.code || '',
  status: r.status || 'active'
});

const catToRow = c => ({
  id: c.id,
  name_ta: c.name_ta || '',
  name_en: c.name_en || '',
  sort_order: c.order ?? 1,
  visible: c.visible !== false,
  weekday_rotation: !!c.weekdayRotation
});

const rowToCat = r => ({
  id: r.id,
  name_ta: r.name_ta || '',
  name_en: r.name_en,
  order: r.sort_order ?? 1,
  visible: r.visible !== false,
  weekdayRotation: !!r.weekday_rotation
});

const prodToRow = p => ({
  id: p.id,
  name_ta: p.name_ta || '',
  name_en: p.name_en || '',
  description: p.description || '',
  price: Number(p.price) || 0,
  category: p.category || '',
  image: p.image || 'assets/img/placeholder-pidi-kolukattai.jpg',
  weekday: p.weekday ?? null,
  stock_default: p.stock_default ?? 20,
  active: p.active !== false,
  featured: !!p.featured
});

const rowToProd = r => ({
  id: r.id,
  name_ta: r.name_ta || '',
  name_en: r.name_en,
  description: r.description || '',
  price: Number(r.price) || 0,
  category: r.category,
  image: r.image || 'assets/img/placeholder-pidi-kolukattai.jpg',
  weekday: r.weekday ?? null,
  stock_default: r.stock_default ?? 20,
  active: r.active !== false,
  featured: !!r.featured
});

/* ---------------- low-level helpers ---------------- */

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('store: localStorage write failed', e);
  }
}

/** Get today's date (YYYY-MM-DD) in Asia/Kolkata regardless of device zone. */
export function todayIST() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());
  return parts; // en-CA gives YYYY-MM-DD
}

/** Weekday index (0=Sun … 6=Sat) for a YYYY-MM-DD date interpreted in IST. */
export function weekdayIST(dateStr) {
  // Constructing from the date string avoids timezone drift: treat it as a
  // calendar date and compute its weekday directly.
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function istNow() {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
}

/* ---------------- seeding ---------------- */

async function fetchJSON(path) {
  const res = await fetch(path, JSON_HEADERS);
  if (!res.ok) throw new Error(`store: failed to load ${path} (${res.status})`);
  return res.json();
}

let seedPromise = null;

/** Seed localStorage from JSON files on first run (or when seed version bumps). */
export function initStore() {
  if (!seedPromise) {
    seedPromise = (async () => {
      if (read(KEYS.seedVersion) === SEED_VERSION) return;
      const [settings, menu, offers] = await Promise.all([
        fetchJSON(new URL('../data/settings.json', import.meta.url).href),
        fetchJSON(new URL('../data/menu.json', import.meta.url).href),
        fetchJSON(new URL('../data/offers.json', import.meta.url).href)
      ]);
      write(KEYS.settings, settings);
      write(KEYS.categories, menu.categories);
      write(KEYS.products, menu.products);
      write(KEYS.offers, offers.offers);
      write(KEYS.orders, read(KEYS.orders, []));
      write(KEYS.seedVersion, SEED_VERSION);
    })().catch(err => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

/* ---------------- settings ---------------- */

export async function getSettings() {
  await initStore();
  return read(KEYS.settings, null);
}

/* ---------------- offers ---------------- */

export async function getOffers() {
  await initStore();
  if (isSupabaseConfigured()) {
    const rows = await sbFetch('offers?select=*');
    if (rows?.length) return rows.map(rowToOffer);
    const seed = read(KEYS.offers, []);
    if (seed.length) await sbFetch('offers', { method: 'POST', body: seed.map(offerToRow), prefer: 'resolution=merge-duplicates' });
    return seed;
  }
  return read(KEYS.offers, []);
}

export async function saveOffer(offer) {
  await initStore();
  if (isSupabaseConfigured()) {
    await sbFetch('offers', { method: 'POST', body: [offerToRow(offer)], prefer: 'resolution=merge-duplicates,return=representation' });
    return;
  }
  const offers = read(KEYS.offers, []);
  const i = offers.findIndex(o => o.id === offer.id);
  if (i >= 0) offers[i] = offer; else offers.push(offer);
  write(KEYS.offers, offers);
}

export async function deleteOffer(id) {
  await initStore();
  if (isSupabaseConfigured()) {
    await sbFetch(`offers?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
    return;
  }
  const offers = read(KEYS.offers, []).filter(o => o.id !== id);
  write(KEYS.offers, offers);
}

/* ---------------- categories ---------------- */

export async function getCategories() {
  await initStore();
  if (isSupabaseConfigured()) {
    const rows = await sbFetch('categories?select=*&order=sort_order.asc');
    if (rows?.length) return rows.map(rowToCat);
    const seed = read(KEYS.categories, []);
    if (seed.length) await sbFetch('categories', { method: 'POST', body: seed.map(catToRow), prefer: 'resolution=merge-duplicates' });
    return seed;
  }
  return read(KEYS.categories, []);
}

export async function saveCategory(cat) {
  await initStore();
  if (isSupabaseConfigured()) {
    await sbFetch('categories', { method: 'POST', body: [catToRow(cat)], prefer: 'resolution=merge-duplicates,return=representation' });
    return;
  }
  const cats = read(KEYS.categories, []);
  const i = cats.findIndex(c => c.id === cat.id);
  if (i >= 0) cats[i] = cat; else cats.push(cat);
  cats.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  write(KEYS.categories, cats);
}

export async function deleteCategory(id) {
  await initStore();
  if (isSupabaseConfigured()) {
    await sbFetch(`categories?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
    return;
  }
  const cats = read(KEYS.categories, []).filter(c => c.id !== id);
  write(KEYS.categories, cats);
}

export async function reorderCategories(orderedIds) {
  await initStore();
  const cats = await getCategories();
  orderedIds.forEach((id, idx) => {
    const c = cats.find(x => x.id === id);
    if (c) c.order = idx + 1;
  });
  if (isSupabaseConfigured()) {
    await sbFetch('categories', { method: 'POST', body: cats.map(catToRow), prefer: 'resolution=merge-duplicates' });
    return;
  }
  write(KEYS.categories, cats);
}

/* ---------------- products ---------------- */

export async function getProducts() {
  await initStore();
  if (isSupabaseConfigured()) {
    const rows = await sbFetch('products?select=*');
    if (rows?.length) return rows.map(rowToProd);
    const seed = read(KEYS.products, []);
    if (seed.length) await sbFetch('products', { method: 'POST', body: seed.map(prodToRow), prefer: 'resolution=merge-duplicates' });
    return seed;
  }
  return read(KEYS.products, []);
}

export async function getProduct(id) {
  const products = await getProducts();
  return products.find(p => p.id === id) || null;
}

export async function saveProduct(product) {
  await initStore();
  if (isSupabaseConfigured()) {
    await sbFetch('products', { method: 'POST', body: [prodToRow(product)], prefer: 'resolution=merge-duplicates,return=representation' });
    return;
  }
  const products = read(KEYS.products, []);
  const i = products.findIndex(p => p.id === product.id);
  if (i >= 0) products[i] = product; else products.push(product);
  write(KEYS.products, products);
}

export async function deleteProduct(id) {
  await initStore();
  if (isSupabaseConfigured()) {
    await sbFetch(`products?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
    return;
  }
  const products = read(KEYS.products, []).filter(p => p.id !== id);
  write(KEYS.products, products);
}

export async function duplicateProduct(id, newId) {
  const p = await getProduct(id);
  if (!p) return null;
  const copy = {
    ...p,
    id: newId,
    name_en: `${p.name_en} (copy)`,
    name_ta: `${p.name_ta} (நகல்)`,
    featured: false,
    active: false
  };
  await saveProduct(copy);
  return copy;
}

/* ---------------- stock ---------------- */

/** Stock for a date: { [productId]: qty }. A new day seeds each product's default. */
export async function getStock(dateStr) {
  const [products] = await Promise.all([getProducts(), initStore()]);
  if (isSupabaseConfigured()) {
    const rows = await sbFetch(`daily_stock?date_iso=eq.${encodeURIComponent(dateStr)}&select=*`);
    const stock = {};
    for (const r of rows || []) stock[r.product_id] = r.qty;
    const missing = [];
    for (const p of products) {
      if (!(p.id in stock)) {
        const q = p.stock_default ?? 0;
        stock[p.id] = q;
        missing.push({ date_iso: dateStr, product_id: p.id, qty: q });
      }
    }
    if (missing.length) {
      await sbFetch('daily_stock', { method: 'POST', body: missing, prefer: 'resolution=merge-duplicates' });
    }
    return stock;
  }
  let stock = read(KEYS.stockPrefix + dateStr, null);
  if (stock == null) {
    stock = {};
    for (const p of products) stock[p.id] = p.stock_default ?? 0;
    write(KEYS.stockPrefix + dateStr, stock);
  }
  // Guarantee entries for products added later.
  let dirty = false;
  for (const p of products) {
    if (!(p.id in stock)) { stock[p.id] = p.stock_default ?? 0; dirty = true; }
  }
  if (dirty) write(KEYS.stockPrefix + dateStr, stock);
  return stock;
}

export async function setStock(dateStr, productId, qty) {
  const cleanQty = Math.max(0, Math.floor(qty));
  if (isSupabaseConfigured()) {
    await sbFetch('daily_stock', {
      method: 'POST',
      body: [{ date_iso: dateStr, product_id: productId, qty: cleanQty }],
      prefer: 'resolution=merge-duplicates'
    });
    return;
  }
  const stock = await getStock(dateStr);
  stock[productId] = cleanQty;
  write(KEYS.stockPrefix + dateStr, stock);
}

export async function setAllStock(dateStr, qty) {
  const products = await getProducts();
  const cleanQty = Math.max(0, Math.floor(qty));
  if (isSupabaseConfigured()) {
    await sbFetch('daily_stock', {
      method: 'POST',
      body: products.map(p => ({ date_iso: dateStr, product_id: p.id, qty: cleanQty })),
      prefer: 'resolution=merge-duplicates'
    });
    return;
  }
  const stock = await getStock(dateStr);
  for (const p of products) stock[p.id] = cleanQty;
  write(KEYS.stockPrefix + dateStr, stock);
}

/** Copy stock values from the previous day onto dateStr. */
export async function copyStockFrom(prevDateStr, dateStr) {
  const prev = await getStock(prevDateStr);
  const stock = await getStock(dateStr);
  const updates = [];
  for (const pid of Object.keys(stock)) {
    if (pid in prev) {
      stock[pid] = prev[pid];
      updates.push({ date_iso: dateStr, product_id: pid, qty: prev[pid] });
    }
  }
  if (isSupabaseConfigured() && updates.length) {
    await sbFetch('daily_stock', { method: 'POST', body: updates, prefer: 'resolution=merge-duplicates' });
    return;
  }
  write(KEYS.stockPrefix + dateStr, stock);
}

/* ---------------- orders ---------------- */

export const ORDER_STATUSES = ['Placed', 'Accepted', 'Preparing', 'Out for delivery', 'Delivered'];
export const TERMINAL_BAD = ['Rejected', 'Cancelled'];
export const TERMINAL_GOOD = 'Delivered';

/** Only forward transitions allowed; Reject only from Placed. */
export function canTransition(from, to) {
  if (from === 'Placed' && to === 'Rejected') return true;
  const fi = ORDER_STATUSES.indexOf(from);
  const ti = ORDER_STATUSES.indexOf(to);
  if (fi === -1 || ti === -1) return false;
  return ti === fi + 1;
}

export async function listOrders(filter = {}) {
  await initStore();
  let orders = [];
  if (isSupabaseConfigured()) {
    const rows = await sbFetch('orders?select=*&order=created_at.desc');
    orders = (rows || []).map(rowToOrder);
  } else {
    orders = read(KEYS.orders, []);
  }
  // Deduplicate by unique order ID
  const seen = new Set();
  orders = orders.filter(o => {
    if (!o?.id || seen.has(o.id)) return false;
    seen.add(o.id);
    return true;
  });
  if (filter.status) orders = orders.filter(o => o.status === filter.status);
  if (filter.date) orders = orders.filter(o => (o.dateISO || '').slice(0, 10) === filter.date);
  if (filter.q) {
    const q = filter.q.toLowerCase();
    orders = orders.filter(o =>
      o.id.toLowerCase().includes(q) ||
      (o.customer?.name || '').toLowerCase().includes(q) ||
      (o.customer?.phone || '').includes(q)
    );
  }
  return orders.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function getOrder(id) {
  if (isSupabaseConfigured()) {
    const rows = await sbFetch(`orders?id=eq.${encodeURIComponent(id)}&select=*`);
    return rows?.length ? rowToOrder(rows[0]) : null;
  }
  const orders = await listOrders();
  return orders.find(o => o.id === id) || null;
}

export async function createOrder(order) {
  await initStore();
  if (isSupabaseConfigured()) {
    const rows = await sbFetch('orders', {
      method: 'POST',
      body: [orderToRow(order)],
      prefer: 'resolution=merge-duplicates,return=representation'
    });
    return rows?.length ? rowToOrder(rows[0]) : order;
  }
  const orders = read(KEYS.orders, []);
  if (!orders.some(o => o.id === order.id)) {
    orders.push(order);
    write(KEYS.orders, orders);
  }
  return order;
}

/**
 * Update an order's status. Accept decrements today's stock (fails with
 * {ok:false, short:[…]} if insufficient); Reject/Cancel restores stock.
 */
export async function updateOrderStatus(id, to, extra = {}) {
  const order = await getOrder(id);
  if (!order) return { ok: false, error: 'Order not found' };
  const from = order.status;
  if (!canTransition(from, to)) {
    return { ok: false, error: `Cannot move an order from "${from}" to "${to}"` };
  }

  const dateStr = (order.dateISO || todayIST()).slice(0, 10);

  if (to === 'Accepted') {
    const stock = await getStock(dateStr);
    const short = [];
    for (const item of order.items) {
      const avail = stock[item.productId] ?? 0;
      if (avail < item.qty) short.push({ productId: item.productId, name: item.name_en, needed: item.qty - avail });
    }
    if (short.length) return { ok: false, error: 'Insufficient stock', short };
    for (const item of order.items) {
      stock[item.productId] = Math.max(0, (stock[item.productId] ?? 0) - item.qty);
    }
    write(KEYS.stockPrefix + dateStr, stock);
  }

  if (from === 'Accepted' && (to === 'Rejected' || to === 'Cancelled')) {
    // Restore stock (only decrement happened on Accept).
    const stock = await getStock(dateStr);
    for (const item of order.items) {
      stock[item.productId] = (stock[item.productId] ?? 0) + item.qty;
    }
    write(KEYS.stockPrefix + dateStr, stock);
  }

  const nextHistory = [...(order.history || []), { status: to, at: Date.now(), ...(extra.reason ? { reason: extra.reason } : {}) }];

  if (isSupabaseConfigured()) {
    // Update stock in Supabase if Accepted or Rejected/Cancelled after Accepted
    if (to === 'Accepted' || (from === 'Accepted' && (to === 'Rejected' || to === 'Cancelled'))) {
      const stock = await getStock(dateStr);
      await sbFetch('daily_stock', {
        method: 'POST',
        body: order.items.map(item => ({ date_iso: dateStr, product_id: item.productId, qty: stock[item.productId] ?? 0 })),
        prefer: 'resolution=merge-duplicates'
      });
    }
    const rows = await sbFetch(`orders?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: { status: to, history: nextHistory },
      prefer: 'return=representation'
    });
    return { ok: true, order: rows?.length ? rowToOrder(rows[0]) : { ...order, status: to, history: nextHistory } };
  }

  const orders = read(KEYS.orders, []);
  const i = orders.findIndex(o => o.id === id);
  orders[i].status = to;
  orders[i].history = nextHistory;
  write(KEYS.orders, orders);
  return { ok: true, order: orders[i] };
}

/* ---------------- customer auth (client-side demo only) ---------------- */

export function b64ToBuf(b64) {
  const bin = atob(b64);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return buf;
}

export function bufToB64(buf) {
  let bin = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export function randomSaltB64(bytes = 16) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return bufToB64(arr.buffer);
}

/** SHA-256(password + salt) via SubtleCrypto. Returns {salt, hash} base64. */
export async function hashPassword(password, saltB64) {
  const salt = b64ToBuf(saltB64);
  const data = new TextEncoder().encode(password + bufToB64(salt));
  const digest = await crypto.subtle.digest('SHA-256', data);
  return { salt: saltB64, hash: bufToB64(digest) };
}

export async function customerSignup({ name, contact, password }) {
  await initStore();
  const users = read(KEYS.users, []);
  const key = contact.trim().toLowerCase();
  if (users.some(u => u.contact.toLowerCase() === key)) {
    return { ok: false, error: 'An account with this mobile/email already exists.' };
  }
  const salt = randomSaltB64();
  const { hash } = await hashPassword(password, salt);
  const user = { id: 'u' + Date.now().toString(36), name: name.trim(), contact: key, salt, hash, createdAt: Date.now() };
  users.push(user);
  write(KEYS.users, users);
  return { ok: true, user: publicUser(user) };
}

export async function customerLogin({ contact, password }) {
  await initStore();
  const users = read(KEYS.users, []);
  const key = (contact || '').trim().toLowerCase();
  const user = users.find(u => u.contact.toLowerCase() === key);
  if (!user) return { ok: false, error: 'No account found for this mobile/email.' };
  const { hash } = await hashPassword(password, user.salt);
  if (hash !== user.hash) return { ok: false, error: 'Incorrect password.' };
  write(KEYS.session, { userId: user.id, at: Date.now() });
  return { ok: true, user: publicUser(user) };
}

function publicUser(u) {
  return { id: u.id, name: u.name, contact: u.contact };
}

export function getSession() {
  return read(KEYS.session, null);
}

export async function getSessionUser() {
  const s = getSession();
  if (!s) return null;
  const users = read(KEYS.users, []);
  const u = users.find(x => x.id === s.userId);
  return u ? publicUser(u) : null;
}

export function logoutCustomer() {
  try { localStorage.removeItem(KEYS.session); } catch { /* noop */ }
}

/* ---------------- saved addresses ---------------- */

export function getSavedAddresses(userId) {
  return read(KEYS.addresses + userId, []);
}

export function saveAddress(userId, address) {
  const list = read(KEYS.addresses + userId, []);
  const entry = { id: 'a' + Date.now().toString(36), ...address };
  list.push(entry);
  write(KEYS.addresses + userId, list);
  return entry;
}

export function deleteAddress(userId, addressId) {
  const list = read(KEYS.addresses + userId, []).filter(a => a.id !== addressId);
  write(KEYS.addresses + userId, list);
}

/* ---------------- admin auth (client-side demo only) ---------------- */

// Demo credentials — CHANGE BEFORE GOING LIVE (see README.md).
const ADMIN_USER = 'admin';
const ADMIN_DEMO_PASSWORD = 'changeme';
const ADMIN_SALT = 'ZGFtbXlzYWx0ZGFtbXlzYWx0';       // base64("dammysaltdammysalt")

export async function adminLogin(username, password) {
  await initStore();
  if (username.trim() !== ADMIN_USER) return { ok: false, error: 'Unknown admin user.' };
  const { hash } = await hashPassword(password, ADMIN_SALT);
  const { hash: expectedHash } = await hashPassword(ADMIN_DEMO_PASSWORD, ADMIN_SALT);
  if (hash !== expectedHash) return { ok: false, error: 'Incorrect password.' };
  write(KEYS.adminSession, { at: Date.now(), lastActive: Date.now() });
  return { ok: true };
}

/** Admin session expires after 2 hours of inactivity. */
const ADMIN_TTL_MS = 2 * 60 * 60 * 1000;

export function getAdminSession() {
  const s = read(KEYS.adminSession, null);
  if (!s) return null;
  if (Date.now() - s.lastActive > ADMIN_TTL_MS) {
    try { localStorage.removeItem(KEYS.adminSession); } catch { /* noop */ }
    return null;
  }
  s.lastActive = Date.now();
  write(KEYS.adminSession, s);
  return s;
}

export function touchAdminSession() {
  const s = getAdminSession();
  if (s) write(KEYS.adminSession, s);
}

export function adminLogout() {
  try { localStorage.removeItem(KEYS.adminSession); } catch { /* noop */ }
}

/* ---------------- pricing helpers ---------------- */

export function formatINR(amount) {
  const n = Number(amount) || 0;
  return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

/** Haversine straight-line distance in km between two lat/lng pairs. */
export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371.0088;
  const toRad = deg => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export async function getOrders(filter = {}) { return listOrders(filter); }
export function getLastLocation() {
  try { const r = localStorage.getItem('ak:lastLocation'); return r ? JSON.parse(r) : null; } catch { return null; }
}
export const getSavedLocation = getLastLocation;

/** Delivery fee per settings: ceil(distance_km) × feePerKm, optional max radius. */
export function deliveryFee(km, settings) {
  const perKm = settings?.delivery?.feePerKm ?? 12;
  const rounding = settings?.delivery?.rounding || 'ceil';
  const max = settings?.delivery?.maxRadiusKm;
  if (max != null && km > max) return null; // out of range
  const billable = rounding === 'ceil' ? Math.ceil(km) : Math.round(km);
  return billable * perKm;
}
