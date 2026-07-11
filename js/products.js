/* ==========================================================================
   Product data helpers — shared by index.html, shop.html, product.html
   ========================================================================== */

const Products = {
  async fetchFeatured(limit = 8) {
    const { data, error } = await window.supabaseClient
      .from("products")
      .select("*, categories(name, slug)")
      .eq("is_featured", true)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data;
  },

  async fetchAll({ categorySlug, q, sort, minPrice, maxPrice, tags } = {}) {
    let query = window.supabaseClient.from("products").select("*, categories(name, slug)");

    if (q) {
      query = query.or(`name.ilike.%${q}%,brand.ilike.%${q}%,description.ilike.%${q}%`);
    }
    if (minPrice != null) query = query.gte("price", minPrice);
    if (maxPrice != null) query = query.lte("price", maxPrice);
    if (tags && tags.length) query = query.overlaps("tags", tags);

    switch (sort) {
      case "price-asc":
        query = query.order("price", { ascending: true });
        break;
      case "price-desc":
        query = query.order("price", { ascending: false });
        break;
      case "rating":
        query = query.order("rating", { ascending: false });
        break;
      default:
        query = query.order("created_at", { ascending: false });
    }

    const { data, error } = await query;
    if (error) throw error;

    // categories.slug filter above only works via inner join in some setups;
    // as a safety net, filter client-side too when a category was requested.
    if (categorySlug) {
      return data.filter((p) => p.categories && p.categories.slug === categorySlug);
    }
    return data;
  },

  async fetchBySlug(slug) {
    const { data, error } = await window.supabaseClient
      .from("products")
      .select("*, categories(name, slug)")
      .eq("slug", slug)
      .single();
    if (error) throw error;
    return data;
  },

  async fetchById(id) {
    const { data, error } = await window.supabaseClient
      .from("products")
      .select("*, categories(name, slug)")
      .eq("id", id)
      .single();
    if (error) throw error;
    return data;
  },

  async fetchCategories() {
    const { data, error } = await window.supabaseClient.from("categories").select("*").order("name");
    if (error) throw error;
    return data;
  },

  async fetchReviews(productId) {
    const { data, error } = await window.supabaseClient
      .from("reviews")
      .select("*, profiles(full_name)")
      .eq("product_id", productId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
};

function renderStars(rating = 0) {
  const full = Math.round(rating);
  return "★".repeat(full) + "☆".repeat(5 - full);
}

function firstImage(product) {
  if (Array.isArray(product.images) && product.images.length) return product.images[0];
  return null;
}

function productCardHTML(p) {
  const img = resolveImageUrl(firstImage(p));
  const onSale = p.compare_at_price && p.compare_at_price > p.price;
  return `
  <div class="product-card">
    <a href="product.html?slug=${encodeURIComponent(p.slug)}">
      <div class="product-thumb">
        ${onSale ? `<span class="product-tag sale">Sale</span>` : p.tags?.includes("new") ? `<span class="product-tag">New</span>` : ""}
        <img src="${img}" alt="${escapeHtml(p.name)}" loading="lazy">
      </div>
    </a>
    <div class="product-info">
      <div class="product-brand">${escapeHtml(p.brand || "AMÁ")}</div>
      <a href="product.html?slug=${encodeURIComponent(p.slug)}"><h3 class="product-name">${escapeHtml(p.name)}</h3></a>
      <div class="product-rating"><span class="stars">${renderStars(p.rating)}</span><span>(${p.reviews_count || 0})</span></div>
      <div class="product-price-row">
        <span class="price">${formatMoney(p.price)}</span>
        ${onSale ? `<span class="price-strike">${formatMoney(p.compare_at_price)}</span>` : ""}
      </div>
    </div>
    <button class="quick-add" aria-label="Add ${escapeHtml(p.name)} to bag" data-quick-add="${p.id}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>
    </button>
  </div>`;
}

function wireQuickAdd(container) {
  container.querySelectorAll("[data-quick-add]").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = btn.dataset.quickAdd;
      const product = await Products.fetchById(id);
      Cart.add(
        { id: product.id, name: product.name, brand: product.brand, price: product.price, image: firstImage(product), stock: product.stock },
        1
      );
      showToast(`${product.name} added to your bag`);
    });
  });
}

function skeletonCards(n = 8) {
  return Array.from({ length: n })
    .map(
      () => `
    <div class="product-card">
      <div class="product-thumb skeleton"></div>
      <div class="product-info">
        <div class="skeleton" style="height:12px; width:40%; margin-bottom:8px;"></div>
        <div class="skeleton" style="height:18px; width:80%; margin-bottom:10px;"></div>
        <div class="skeleton" style="height:14px; width:60%;"></div>
      </div>
    </div>`
    )
    .join("");
}
