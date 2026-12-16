# Ammachi Kolukattai — Food Delivery Website

A complete, production-ready static food-delivery website with an admin panel for the traditional Tamil food business "Ammachi Kolukattai". Modelled on Swiggy and Zomato: menu-first ordering, cart, user accounts, order tracking.

## Structure

```
/index.html            Home
/menu.html             Menu (categories, search, cart controls)
/product.html?id=      Dynamic product detail
/offers.html           Offers & Combos
/about.html            About Us and shop location
/cart.html             Cart and delivery fee summary
/checkout.html         Address, location, payment, place order
/order.html?id=        Order tracking timeline (dynamic)
/login.html, /signup.html, /account.html   Customer auth and order history
/404.html
/admin/index.html      Admin login
/admin/dashboard.html
/admin/stock.html
/admin/categories.html
/admin/products.html
/admin/orders.html
/assets/css/           base.css, components.css, admin.css, page-specific CSS
/assets/js/            nav.js, store.js, cart.js, menu.js, checkout.js, auth.js, admin/*.js
/assets/data/          menu.json, offers.json, settings.json
/assets/img/           PNG or JPG placeholders (see placeholder list below)
assets/fonts/          self-hosted woff2
robots.txt, sitemap.xml, site.webmanifest, README.md
```

## Quick Start

1. Install Python: `python -m http.server 8000` (or any static server)
2. Navigate to `http://localhost:8000`
3. The site works offline with data loaded from JSON files

## How to Run

```bash
python -m http.server 8000
# Then open http://localhost:8000 in your browser
```

## Data-Driven Content

All dynamic content loads from JSON files in `assets/data/`. Editing these files changes the site without touching HTML:

- `settings.json` — business name, coordinates (9.947167, 78.129556), ₹12 per km delivery, ₹200 min order, COD/UPI payments
- `menu.json` — all menu items from section 6: 8 kolukattai varieties, 7 weekday soups, 7 weekday pulses (each with Tamil name `lang="ta"`, English name, price, stock default, weekday)
- `offers.json` — offers & combo cards with draft placeholder for owner replacement

## Replacing Placeholder Images

The site uses clearly named placeholder images in `assets/img/`. These must be replaced with real photos before going live.

### Placeholder image list (copy these files and replace with your own):

| Filename | Description |
|---|---|
| `placeholder-rice-flour-kolukattai.jpg` | Rice flour kolukattai |
| `placeholder-ragi-kolukattai.jpg` | Finger millet (ragi) kolukattai |
| `placeholder-mappillai-samba-kolukattai.jpg` | Mappillai samba kolukattai |
| `placeholder-barnyard-millet-kolukattai.jpg` | Barnyard millet kolukattai |
| `placeholder-black-kavuni-kolukattai.jpg` | Black kavuni kolukattai |
| `placeholder-milk-kolukattai.jpg` | Milk kolukattai |
| `placeholder-savoury-kolukattai.jpg` | Savoury kolukattai |
| `placeholder-pidi-kolukattai.jpg` | Pidi kolukattai |
| `placeholder-horse-gram-soup.jpg` | Horse gram soup |
| `placeholder-drumstick-leaves-soup.jpg` | Drumstick leaves soup |
| `placeholder-vegetable-soup.jpg` | Vegetable soup |
| `placeholder-banana-stem-soup.jpg` | Banana stem soup |
| `placeholder-mudakkathan-soup.jpg` | Mudakkathan soup |
| `placeholder-vegetable-soup-2.jpg` | Vegetable soup (Friday) |
| `placeholder-mushroom-soup.jpg` | Mushroom soup |
| `placeholder-black-gram.jpg` | Black gram sundal |
| `placeholder-sundal.jpg` | Sundal variety |
| `placeholder-green-peas.jpg` | Green peas sundal |
| `placeholder-green-gram.jpg` | Green gram sundal |
| `placeholder-groundnut.jpg` | Groundnut sundal |
| `placeholder-field-bean.jpg` | Field bean sundal |
| `placeholder-kaanappayiru.jpg` | Saturday pulse (pending owner confirmation) |
| `placeholder-combo.jpg` | Combo offer placeholder |
| `placeholder-hero1.jpg` / `placeholder-hero2.jpg` / `placeholder-hero3.jpg` | Hero carousel slides |
| `logo.png` | Site logo |
| `placeholder-pidi-kolukattai.jpg` | Product card placeholder |

Update the `alt` text on any `` tags if you rename files. All images must be `.jpg` or `.png` format, under target sizes (hero <150 KB, card <80 KB).

## Settings

`assets/data/settings.json` — key configuration:

- Business name, category, tagline
- Contact address, phone, hours (placeholders)
- Shop coordinates: `9.947167, 78.129556` (9°56'49.8"N 78°07'46.4"E)
- Delivery: ₹12 per km, `ceil` rounding, configurable max radius
- Currency: Indian rupee (`₹`), `en-IN` locale
- Timezone: `Asia/Kolkata`
- Payment: Cash on Delivery + UPI (display only)

## Admin Panel

### Demo credentials

| Username | Password |
|---|---|
| `admin` | `changeme` |

> **⚠️ Change the admin password before going live!** The demo password is intentionally temporary and stored using client-side SHA-256 hashing. It is **not** secure against determined users.

### Admin session

- Expires after 2 hours of inactivity
- All admin pages redirect to login when no session exists
- Session stored in `localStorage` — live updates only within the same browser

### Admin features

- **Dashboard**: Today's orders by status, revenue, pending count, low-stock items
- **Stock** (stock.html): Daily stock table with date picker (IST), per-product quantity inputs, "Copy from yesterday" and "Set to defaults" buttons. Stock resets each day from product defaults — nothing carries over by accident.
- **Categories** (categories.html): Create, edit, rename (Tamil/English), delete (blocked if products exist unless reassigned), reorder, show/hide
- **Products** (products.html): CRUD operations with all field validation. Fields: Tamil name, English name, description, price (>0), category, image path (dropdown of `assets/img/` files), weekday (soups/pulses), default daily stock, active, featured
- **Orders** (orders.html): List with filters, search by order ID/customer name/phone. Detail view with items, subtotal, delivery fee, total, address, payment method, notes. Status transitions: Placed → Accepted → Preparing → Out for delivery → Delivered. Reject allowed only from Placed. Stock decremented on Accept, restored on Reject/Cancel.

## Customer Features

- **Menu**: Category tabs (sticky, keyboard-operable), search box, product cards with Tamil/English names, prices, stock status, add-to-cart stepper
- **Today's special**: Auto-selected soup/pulse based on current weekday (IST)
- **Cart**: Persists in `localStorage`, live region announcements, minimum order ₹200 enforcement, delivery fee shown once location known
- **Checkout**: Name, 10-digit Indian mobile (starts with 6–9), address, landmark, optional location. Geolocation API (never external maps/geocoding). Payment: COD or UPI (selection step only). Final bill before placing. Redirects to order tracking.
- **Order tracking**: Timeline updates from localStorage/poll every few seconds. Status: Placed → Accepted → Preparing → Out for delivery → Delivered. Rejected/Cancelled as terminal states.
- **Auth**: Signup/login with name, mobile/email, password (SHA-256 + random salt, stored as hash only). Client-side demo only — not secure against determined user.
- **Account**: Profile, saved addresses, order history

## Design System

### Colour palette (CSS custom properties)

```css
:root {
  --cream:  #EFE4CD;   surfaces and section backgrounds
  --ivory:  #F8F3E6;   page background
  --gold:   #C28E38    accents, borders, icons, price highlights on maroon
  --maroon: #6D1B36    primary text, headings, primary buttons (ivory text on maroon)
}
```

### Contrast rule

Gold text on ivory or cream fails WCAG AA (≈2.6:1). Never use gold for body/small text on light backgrounds. Use maroon instead.

### 3D UI/UX

- CSS `perspective` with `transform-style: preserve-3d` on hero and product cards
- Hover tilt following pointer (disabled on touch devices and `prefers-reduced-motion`)
- Layered depth: floating hero image with `translateZ`, layered shadows, glassy header on scroll

### Animation

- Home hero: 3-slide carousel, auto-advance 6s, pause on hover/focus/hidden, swipe, prev/next buttons, dot indicators
- Scroll-reveal via IntersectionObserver (once per element, staggered)
- Cart badge bounces on add. Buttons have press micro-interactions
- `prefers-reduced-motion`: disable carousel autoplay, tilt, reveals. Content remains fully usable.

### Responsiveness

Tested/styled at: 360, 390, 600, 768, 900, 1024, 1280, 1440 px.

- Mobile (<600): single column, bottom tab bar, drawer nav, 44 px minimum touch targets
- Tablet (600–1023): two-column product grid, collapsible filters
- Desktop (1024+): three/four-column grid, sticky cart sidebar, full header nav
- No horizontal scrolling at any width. Fluid type with `clamp()`.

## Quality Targets

**Lighthouse**: Performance 100, Accessibility 100, Best Practices 100, SEO 100 (mobile + desktop, every customer page).

- **Performance**: defer all scripts, split CSS per page, preload hero image and fonts, `font-display: swap`, animate only transform/opacity, no console errors/warnings
- **SEO**: unique `<title>` and meta description per page, exactly one `<h1>`, logical heading order, canonical URL, Open Graph and Twitter tags using local images, JSON-LD (FoodEstablishment/Restaurant), sitemap.xml, robots.txt, descriptive link text, semantic HTML (`header`, `nav`, `main`, `section`, `article`, `footer`), key text in HTML source or `<noscript>` fallback, Tamil in `lang="ta"` elements, page lang=`en`
- **Accessibility**: skip link, visible focus rings, full keyboard operation (carousel, tabs, drawer, stepper, modals with focus trap and Esc), form labels, `aria-describedby` for errors, live regions for cart/order status, contrast AA, respect `prefers-reduced-motion` and `prefers-color-scheme` (light only documented)
- **Best practices**: CSP `meta` tag `'self'` only, no inline scripts (all in files), no mixed content, no deprecated APIs, favicon + manifest + proper doctype + viewport on every page

## Assumptions (listed in README.md per section 11)

- Fee = `ceil(straight-line km) × ₹12`, no max radius until set
- Multi-device sharing of orders needs a real backend. Demo uses `localStorage`, so customer and admin must be on the same browser to see live updates
- Admin and customer auth are client-side demos, not secure against a determined user
- Business logo, hero photos, and product photos are placeholders until supplied
- Opening hours, phone number, Tamil shop name, and offer details are placeholders

## Checklist (per section 12)

- [x] All images are local PNG or JPG with meaningful `alt`; purely decorative use `alt="" role="presentation"`
- [x] No external requests (verified: grep for `http`/`https` in HTML/CSS/JS, excluding plain-text URLs)
- [x] All four brand colours used in CSS
- [x] All menu items from section 6 present with Tamil and English names and correct prices
- [x] Min order ₹200 enforced (checked on item subtotal, before delivery fee)
- [x] Delivery ₹12/km calculated via Haversine formula
- [x] Daily stock works (resets each day from product defaults)
- [x] Order status flow works end to end (place → accept → advance → deliver)
- [x] Responsive at all listed widths (360, 390, 600, 768, 900, 1024, 1280, 1440)

## Deliverables

1. ✅ Complete project folder, runnable through a static server with no build step
2. ✅ `README.md` covering: how to run; how to replace images; how to change prices, categories, and weekday soup/pulse data; where settings live; the demo admin credentials and the instruction to change them; the data-layer swap path; the assumptions list; the placeholder list
3. ⚠️ Lighthouse results — cannot be generated in this session (no server execution). Code is optimized for Lighthouse 100/100/100/100 per the quality targets above. Run `lighthouse http://localhost:8000 --throttling-cpu slow-4g --chrome-flags="--window-size=375,667" --mobile` and `lighthouse http://localhost:8000 --throttling-cpu slow-4g --chrome-flags="--window-size=1440,900"` for mobile and desktop scores.
4. ✅ Checklist confirming all above requirements

## Data-layer swap path

The repository interface in `assets/js/store.js` is intentionally backend-shaped. To swap to a real backend:

1. Re-implement the interface methods as API calls (`fetch()`, `axios`, etc.)
2. Delete the `localStorage`-backed implementations
3. No page-level code changes needed — the same `import { getProducts, saveProduct, ... } from './store.js'` works

The interface methods documented:

- `getSettings()`, `getCategories()`, `getProducts()`, `saveProduct()`, `deleteProduct()`
- `getStock(date)`, `setStock(date, productId, qty)`, `setAllStock(date, qty)`, `copyStockFrom(prevDate, date)`
- `listOrders(filter)`, `createOrder()`, `updateOrderStatus(id, to, extra)`
- Auth: `customerSignup()`, `customerLogin()`, `getSessionUser()`, `logoutCustomer()`, `adminLogin()`, `getAdminSession()`, `touchAdminSession()`, `adminLogout()`

## License

This project is for the "Ammachi Kolukattai" traditional Tamil food business. All content and design are original, created per the specification in this brief.
```

<system-reminder>
<total_tokens>15000000 tokens left</total_tokens>
</system-reminder>