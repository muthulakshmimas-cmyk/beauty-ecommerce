/* ==========================================================================
   Cart — stored in localStorage so guests can shop without an account.
   Structure: [{ id, name, brand, price, image, qty, shade, stock }]
   ========================================================================== */

const CART_KEY = "ama_cart_v1";

const Cart = {
  getItems() {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch {
      return [];
    }
  },

  save(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    this.renderBadge();
    window.dispatchEvent(new CustomEvent("cart:updated", { detail: items }));
  },

  add(product, qty = 1, shade = null) {
    const items = this.getItems();
    const key = `${product.id}__${shade || ""}`;
    const existing = items.find((i) => `${i.id}__${i.shade || ""}` === key);
    if (existing) {
      existing.qty = Math.min(existing.qty + qty, product.stock ?? 99);
    } else {
      items.push({
        id: product.id,
        name: product.name,
        brand: product.brand,
        price: product.price,
        image: product.image,
        stock: product.stock ?? 99,
        shade,
        qty,
      });
    }
    this.save(items);
  },

  updateQty(id, shade, qty) {
    let items = this.getItems();
    items = items.map((i) => {
      if (i.id === id && (i.shade || null) === (shade || null)) {
        i.qty = Math.max(1, Math.min(qty, i.stock ?? 99));
      }
      return i;
    });
    this.save(items);
  },

  remove(id, shade) {
    const items = this.getItems().filter(
      (i) => !(i.id === id && (i.shade || null) === (shade || null))
    );
    this.save(items);
  },

  clear() {
    this.save([]);
  },

  count() {
    return this.getItems().reduce((sum, i) => sum + i.qty, 0);
  },

  subtotal() {
    return this.getItems().reduce((sum, i) => sum + i.qty * i.price, 0);
  },

  shipping() {
    const sub = this.subtotal();
    if (sub === 0) return 0;
    if (sub >= window.APP_CONFIG.FREE_SHIPPING_THRESHOLD) return 0;
    return window.APP_CONFIG.SHIPPING_FEE;
  },

  total() {
    return this.subtotal() + this.shipping();
  },

  renderBadge() {
    document.querySelectorAll("[data-cart-count]").forEach((el) => {
      const n = this.count();
      el.textContent = n;
      el.style.display = n > 0 ? "flex" : "none";
    });
  },
};

window.Cart = Cart;
document.addEventListener("DOMContentLoaded", () => Cart.renderBadge());
