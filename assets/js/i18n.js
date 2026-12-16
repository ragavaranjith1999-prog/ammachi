/**
 * i18n.js — tiny string table + escape helper used across the site.
 * UI chrome is English; Tamil product names come from data (lang="ta").
 */

export const UI = {
  rupees: n => '₹' + Number(n).toLocaleString('en-IN'),
  add: 'Add',
  today: 'Today',
  soldOut: 'Sold out',
  onlyLeft: n => `Only ${n} left`,
  minOrderMsg: n => `Add ₹${n} more to place this order`,
  minOrderOk: 'Minimum order met — you can check out',
  subtotal: 'Subtotal',
  delivery: 'Delivery fee',
  total: 'Total',
  checkout: 'Checkout',
  viewCart: 'View cart',
  emptyCart: 'Your cart is empty',
  emptyCartHint: 'Browse the menu and add some fresh kolukattai!',
  skipToContent: 'Skip to main content',
  openMenu: 'Open navigation menu',
  closeMenu: 'Close navigation menu',
  cart: 'Cart',
  account: 'Account',
  home: 'Home',
  menu: 'Menu',
  orders: 'Orders',
  decreaseQty: name => `Decrease quantity of ${name}`,
  increaseQty: name => `Increase quantity of ${name}`,
  addToCart: name => `Add ${name} to cart`,
  remove: name => `Remove ${name} from cart`
};

/** Escape user-supplied text before inserting into HTML (XSS protection). */
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const WEEKDAYS_TA = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];
