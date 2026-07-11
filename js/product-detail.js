/* ==========================================================================
   Product detail page controller
   ========================================================================== */

let CURRENT_PRODUCT = null;
let SELECTED_SHADE = null;
let SELECTED_QTY = 1;

function galleryHTML(product) {
  const images = Array.isArray(product.images) && product.images.length ? product.images : [null];
  const main = resolveImageUrl(images[0]);
  return `
    <div>
      <div class="product-thumb" style="border-radius:22px; aspect-ratio:1;">
        <img id="main-image" src="${main}" alt="${escapeHtml(product.name)}">
      </div>
      ${
        images.length > 1
          ? `<div style="display:flex; gap:10px; margin-top:12px;">
              ${images
                .map(
                  (img, i) => `
                <button class="thumb-btn" data-img="${resolveImageUrl(img)}" style="width:64px;height:64px;border-radius:10px;overflow:hidden;border:2px solid ${i === 0 ? "var(--ink)" : "var(--line)"};padding:0;">
                  <img src="${resolveImageUrl(img)}" style="width:100%;height:100%;object-fit:cover;">
                </button>`
                )
                .join("")}
            </div>`
          : ""
      }
    </div>`;
}

function shadesHTML(product) {
  if (!Array.isArray(product.shades) || !product.shades.length) return "";
  return `
    <div class="field">
      <label>Shade${SELECTED_SHADE ? ` — ${escapeHtml(SELECTED_SHADE)}` : ""}</label>
      <div class="shade-strip" style="margin:6px 0;">
        ${product.shades
          .map(
            (s, i) => `
          <button class="shade-swatch-btn ${i === 0 ? "selected" : ""}" style="background:${s.hex}" data-shade="${escapeHtml(s.name)}" title="${escapeHtml(s.name)}" aria-label="${escapeHtml(s.name)}"></button>`
          )
          .join("")}
      </div>
    </div>`;
}

function renderProduct(product) {
  CURRENT_PRODUCT = product;
  SELECTED_SHADE = Array.isArray(product.shades) && product.shades.length ? product.shades[0].name : null;
  document.title = `${product.name} — AMÁ Beauty`;

  const onSale = product.compare_at_price && product.compare_at_price > product.price;
  const outOfStock = (product.stock ?? 0) <= 0;

  const root = document.getElementById("product-root");
  root.innerHTML = `
    <nav style="font-size:.82rem; color:var(--ink-soft); margin-bottom:26px;">
      <a href="index.html">Home</a> / <a href="shop.html">Shop</a>
      ${product.categories ? ` / <a href="shop.html?category=${product.categories.slug}">${escapeHtml(product.categories.name)}</a>` : ""}
      / <span style="color:var(--ink);">${escapeHtml(product.name)}</span>
    </nav>
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:50px;" class="product-detail-grid">
      ${galleryHTML(product)}
      <div>
        <div class="product-brand">${escapeHtml(product.brand || "AMÁ")}</div>
        <h1 style="font-size:2rem; margin:6px 0 10px;">${escapeHtml(product.name)}</h1>
        <div class="product-rating" style="margin-bottom:16px;">
          <span class="stars">${renderStars(product.rating)}</span>
          <span>${(product.rating || 0).toFixed(1)} · ${product.reviews_count || 0} reviews</span>
        </div>
        <div class="product-price-row" style="margin-bottom:22px;">
          <span class="price" style="font-size:1.5rem;">${formatMoney(product.price)}</span>
          ${onSale ? `<span class="price-strike">${formatMoney(product.compare_at_price)}</span>` : ""}
        </div>
        <p style="color:var(--ink-soft);">${escapeHtml(product.description || "")}</p>

        ${shadesHTML(product)}

        <div class="field">
          <label>Quantity</label>
          <div class="qty-stepper" id="qty-stepper">
            <button type="button" data-step="-1">−</button>
            <span id="qty-value">1</span>
            <button type="button" data-step="1">+</button>
          </div>
          <span style="margin-left:14px; font-size:.82rem; color:var(--ink-soft);">
            ${outOfStock ? "Out of stock" : `${product.stock} in stock`}
          </span>
        </div>

        <div class="hero-cta-row" style="margin-top:20px;">
          <button class="btn btn-primary" id="add-to-cart-btn" ${outOfStock ? "disabled" : ""}>Add to Bag</button>
          <button class="btn btn-outline" id="buy-now-btn" ${outOfStock ? "disabled" : ""}>Buy Now</button>
        </div>

        <div class="shade-strip" style="margin-top:30px;">
          <span class="shade-dot" style="background:var(--sage)"></span>
          <span style="font-size:.82rem; color:var(--ink-soft);">Cruelty-free · Dermatologist tested</span>
        </div>
      </div>
    </div>

    <section class="section" style="padding-bottom:20px;">
      <div class="section-head"><h2>Reviews</h2></div>
      <div id="reviews-list"><p class="center-note">Loading reviews…</p></div>
    </section>

    <section class="section section-alt" style="border-radius:22px;">
      <div class="section-head"><h2>You may also <span class="serif-italic">like</span></h2></div>
      <div class="product-grid" id="related-grid">${skeletonCards(4)}</div>
    </section>
  `;

  wireProductInteractions();
  loadReviews(product.id);
  loadRelated(product);
}

function wireProductInteractions() {
  document.querySelectorAll(".thumb-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById("main-image").src = btn.dataset.img;
      document.querySelectorAll(".thumb-btn").forEach((b) => (b.style.borderColor = "var(--line)"));
      btn.style.borderColor = "var(--ink)";
    });
  });

  document.querySelectorAll("[data-shade]").forEach((btn) => {
    btn.addEventListener("click", () => {
      SELECTED_SHADE = btn.dataset.shade;
      document.querySelectorAll("[data-shade]").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      document.querySelector(".field label").textContent = `Shade — ${SELECTED_SHADE}`;
    });
  });

  document.querySelectorAll("#qty-stepper [data-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const delta = Number(btn.dataset.step);
      SELECTED_QTY = Math.max(1, Math.min(SELECTED_QTY + delta, CURRENT_PRODUCT.stock ?? 99));
      document.getElementById("qty-value").textContent = SELECTED_QTY;
    });
  });

  document.getElementById("add-to-cart-btn").addEventListener("click", () => {
    addCurrentToCart();
    showToast(`${CURRENT_PRODUCT.name} added to your bag`);
  });

  document.getElementById("buy-now-btn").addEventListener("click", () => {
    addCurrentToCart();
    window.location.href = "checkout.html";
  });
}

function addCurrentToCart() {
  Cart.add(
    {
      id: CURRENT_PRODUCT.id,
      name: CURRENT_PRODUCT.name,
      brand: CURRENT_PRODUCT.brand,
      price: CURRENT_PRODUCT.price,
      image: firstImage(CURRENT_PRODUCT),
      stock: CURRENT_PRODUCT.stock,
    },
    SELECTED_QTY,
    SELECTED_SHADE
  );
}

async function loadReviews(productId) {
  const wrap = document.getElementById("reviews-list");
  try {
    const reviews = await Products.fetchReviews(productId);
    if (!reviews.length) {
      wrap.innerHTML = `<p class="center-note">No reviews yet — be the first to share your thoughts.</p>`;
      return;
    }
    wrap.innerHTML = reviews
      .map(
        (r) => `
      <div class="panel" style="margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>${escapeHtml(r.profiles?.full_name || "Verified Buyer")}</strong>
          <span class="stars" style="color:var(--gold);">${renderStars(r.rating)}</span>
        </div>
        <p style="color:var(--ink-soft); margin:8px 0 0;">${escapeHtml(r.comment || "")}</p>
      </div>`
      )
      .join("");
  } catch {
    wrap.innerHTML = `<p class="center-note">Reviews will appear once your Supabase project is connected.</p>`;
  }
}

async function loadRelated(product) {
  const grid = document.getElementById("related-grid");
  try {
    const related = await Products.fetchAll({ categorySlug: product.categories?.slug });
    const filtered = related.filter((p) => p.id !== product.id).slice(0, 4);
    if (!filtered.length) throw new Error("empty");
    grid.innerHTML = filtered.map(productCardHTML).join("");
    wireQuickAdd(grid);
  } catch {
    grid.innerHTML = `<p class="center-note" style="grid-column:1/-1;">More products coming soon.</p>`;
  }
}

async function initProductPage() {
  const slug = qs("slug");
  const id = qs("id");
  try {
    const product = slug ? await Products.fetchBySlug(slug) : await Products.fetchById(id);
    renderProduct(product);
  } catch (err) {
    console.error(err);
    document.getElementById("product-root").innerHTML = `
      <div class="empty-state">
        <h2>We couldn't find that product</h2>
        <p style="color:var(--ink-soft);">It may have sold out or the link may be broken. Make sure your Supabase project is seeded — see README.md.</p>
        <a href="shop.html" class="btn btn-primary">Back to Shop</a>
      </div>`;
  }
}

initProductPage();
