/* ==========================================================================
   Shared header, footer, and mini cart drawer.
   Injected into #header-root / #footer-root on every page so markup
   only lives in one place. Set data-active="shop" etc. on the <body>
   tag to highlight the current nav link.
   ========================================================================== */

const CART_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 4h2l2.4 12.4a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.6L21 8H6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="20.5" r="1.4"/><circle cx="17.5" cy="20.5" r="1.4"/></svg>`;
const USER_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.6-3.6 4.4-5.4 7.5-5.4s5.9 1.8 7.5 5.4" stroke-linecap="round"/></svg>`;
const SEARCH_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.3-4.3" stroke-linecap="round"/></svg>`;
const MENU_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 6h16M4 12h16M4 18h16" stroke-linecap="round"/></svg>`;
const CLOSE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 6l12 12M18 6L6 18" stroke-linecap="round"/></svg>`;
const TRASH_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m-8 0 1 13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1l1-13" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function headerTemplate(active) {
  const link = (href, label, key) =>
    `<a href="${href}" class="${key === active ? "active" : ""}">${label}</a>`;

  return `
  <div class="announce-bar">Free shipping on orders above ₹999 · Clean beauty, cruelty-free, always</div>
  <div class="header-row">
    <a href="index.html" class="logo">AM<em>á</em></a>
    <nav class="main-nav">
      ${link("index.html", "Home", "home")}
      ${link("shop.html", "Shop All", "shop")}
      ${link("shop.html?category=skincare", "Skincare", "skincare")}
      ${link("shop.html?category=makeup", "Makeup", "makeup")}
      ${link("shop.html?category=hair", "Hair", "hair")}
    </nav>
    <div class="header-actions">
      <button class="icon-btn" id="search-toggle" aria-label="Search">${SEARCH_ICON}</button>
      <a href="account.html" class="icon-btn" aria-label="Account">${USER_ICON}</a>
      <button class="icon-btn" id="cart-toggle" aria-label="Open cart">
        ${CART_ICON}
        <span class="cart-badge" data-cart-count>0</span>
      </button>
      <button class="icon-btn nav-toggle" id="mobile-nav-toggle" aria-label="Menu">${MENU_ICON}</button>
    </div>
  </div>
  <div id="mobile-nav" style="display:none; border-top:1px solid var(--line); padding:14px 32px;">
    <nav style="display:flex; flex-direction:column; gap:14px;">
      ${link("index.html", "Home", "home")}
      ${link("shop.html", "Shop All", "shop")}
      ${link("shop.html?category=skincare", "Skincare", "skincare")}
      ${link("shop.html?category=makeup", "Makeup", "makeup")}
      ${link("shop.html?category=hair", "Hair", "hair")}
      ${link("account.html", "My Account", "account")}
    </nav>
  </div>
  <div id="search-bar" style="display:none; border-top:1px solid var(--line); padding:16px 32px;">
    <form id="search-form" style="max-width:520px; margin:0 auto; display:flex; gap:10px;">
      <input type="search" id="search-input" placeholder="Search for serums, lipstick, shampoo…" style="flex:1; padding:12px 16px; border-radius:999px; border:1px solid var(--line-strong);">
      <button class="btn btn-primary" type="submit">Search</button>
    </form>
  </div>`;
}

function footerTemplate() {
  const year = new Date().getFullYear();
  return `
  <div class="container footer-grid">
    <div>
      <div class="footer-logo">AM<em>á</em></div>
      <p>Clean, considered beauty essentials — formulated with real actives, tested honestly, made to be used up to the very last drop.</p>
      <form class="newsletter-form" id="newsletter-form">
        <input type="email" placeholder="Your email" required>
        <button type="submit">Join</button>
      </form>
    </div>
    <div>
      <h4>Shop</h4>
      <ul>
        <li><a href="shop.html?category=skincare">Skincare</a></li>
        <li><a href="shop.html?category=makeup">Makeup</a></li>
        <li><a href="shop.html?category=hair">Hair</a></li>
        <li><a href="shop.html?category=bath-body">Bath &amp; Body</a></li>
      </ul>
    </div>
    <div>
      <h4>Help</h4>
      <ul>
        <li><a href="#">Shipping &amp; Returns</a></li>
        <li><a href="#">Track Order</a></li>
        <li><a href="#">Contact Us</a></li>
        <li><a href="#">FAQs</a></li>
      </ul>
    </div>
    <div>
      <h4>Company</h4>
      <ul>
        <li><a href="#">Our Story</a></li>
        <li><a href="#">Ingredients Policy</a></li>
        <li><a href="#">Sustainability</a></li>
      </ul>
    </div>
  </div>
  <div class="container footer-bottom">
    <span>© ${year} AMÁ Beauty. All rights reserved.</span>
    <span>Payments secured by Razorpay</span>
  </div>`;
}

function cartDrawerTemplate() {
  return `
  <div class="drawer-overlay" id="drawer-overlay"></div>
  <aside class="cart-drawer" id="cart-drawer" aria-label="Shopping cart">
    <div class="drawer-head">
      <h3 class="mb-0">Your Bag</h3>
      <button class="icon-btn" id="drawer-close" aria-label="Close cart">${CLOSE_ICON}</button>
    </div>
    <div class="drawer-body" id="drawer-body"></div>
    <div class="drawer-foot" id="drawer-foot"></div>
  </aside>`;
}

function renderDrawerContents() {
  const items = Cart.getItems();
  const body = document.getElementById("drawer-body");
  const foot = document.getElementById("drawer-foot");
  if (!body) return;

  if (items.length === 0) {
    body.innerHTML = `
      <div class="empty-state">
        ${CART_ICON.replace("currentColor", "var(--ink-faint)")}
        <p>Your bag is empty.</p>
        <a href="shop.html" class="btn btn-outline btn-sm">Start Shopping</a>
      </div>`;
    foot.innerHTML = "";
    return;
  }

  body.innerHTML = items
    .map(
      (i) => `
    <div class="mini-line" data-key="${i.id}__${i.shade || ""}">
      <img src="${resolveImageUrl(i.image)}" alt="${escapeHtml(i.name)}">
      <div style="flex:1;">
        <div class="cart-line-name" style="font-size:.95rem;">${escapeHtml(i.name)}</div>
        <div class="qty-tag">${i.shade ? escapeHtml(i.shade) + " · " : ""}Qty ${i.qty}</div>
      </div>
      <div style="text-align:right;">
        <div class="price" style="font-size:.92rem;">${formatMoney(i.price * i.qty)}</div>
        <button class="remove-line" data-remove="${i.id}__${i.shade || ""}">Remove</button>
      </div>
    </div>`
    )
    .join("");

  foot.innerHTML = `
    <div class="summary-row"><span>Subtotal</span><span>${formatMoney(Cart.subtotal())}</span></div>
    <div class="summary-row"><span>Shipping</span><span>${Cart.shipping() === 0 ? "Free" : formatMoney(Cart.shipping())}</span></div>
    <div class="summary-row total"><span>Total</span><span>${formatMoney(Cart.total())}</span></div>
    <a href="checkout.html" class="btn btn-primary btn-block" style="margin-top:14px;">Checkout</a>
    <a href="cart.html" class="btn btn-ghost btn-block" style="margin-top:10px;">View Bag</a>`;

  body.querySelectorAll("[data-remove]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [id, shade] = btn.dataset.remove.split("__");
      Cart.remove(id, shade || null);
      renderDrawerContents();
      renderPageCartIfPresent();
    });
  });
}

function openDrawer() {
  document.getElementById("cart-drawer").classList.add("open");
  document.getElementById("drawer-overlay").classList.add("open");
  renderDrawerContents();
}
function closeDrawer() {
  document.getElementById("cart-drawer").classList.remove("open");
  document.getElementById("drawer-overlay").classList.remove("open");
}

// Hook other pages (e.g. cart.html) to refresh themselves when the drawer changes cart state.
function renderPageCartIfPresent() {
  if (typeof window.renderCartPage === "function") window.renderCartPage();
}

async function mountHeaderFooter() {
  const headerRoot = document.getElementById("header-root");
  const footerRoot = document.getElementById("footer-root");
  const active = document.body.dataset.active || "";

  if (headerRoot) {
    headerRoot.innerHTML = headerTemplate(active);
    document.body.insertAdjacentHTML("beforeend", cartDrawerTemplate());

    document.getElementById("cart-toggle").addEventListener("click", openDrawer);
    document.getElementById("drawer-close").addEventListener("click", closeDrawer);
    document.getElementById("drawer-overlay").addEventListener("click", closeDrawer);

    document.getElementById("mobile-nav-toggle").addEventListener("click", () => {
      const nav = document.getElementById("mobile-nav");
      nav.style.display = nav.style.display === "none" ? "block" : "none";
    });

    document.getElementById("search-toggle").addEventListener("click", () => {
      const bar = document.getElementById("search-bar");
      bar.style.display = bar.style.display === "none" ? "block" : "none";
      if (bar.style.display === "block") document.getElementById("search-input").focus();
    });

    document.getElementById("search-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const q = document.getElementById("search-input").value.trim();
      window.location.href = `shop.html?q=${encodeURIComponent(q)}`;
    });

    Cart.renderBadge();
  }

  if (footerRoot) {
    footerRoot.innerHTML = footerTemplate();
    const nl = document.getElementById("newsletter-form");
    if (nl) {
      nl.addEventListener("submit", (e) => {
        e.preventDefault();
        showToast("Thanks for subscribing! 🌸");
        nl.reset();
      });
    }
  }

  window.addEventListener("cart:updated", () => {
    if (document.getElementById("cart-drawer")) renderDrawerContents();
  });
}

document.addEventListener("DOMContentLoaded", mountHeaderFooter);
