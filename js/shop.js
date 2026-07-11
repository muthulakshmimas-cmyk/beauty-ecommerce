/* ==========================================================================
   Shop page controller
   ========================================================================== */

let ALL_CATEGORIES = [];

function currentFilters() {
  const params = new URLSearchParams(window.location.search);
  return {
    categorySlug: params.get("category") || "",
    q: params.get("q") || "",
  };
}

async function loadCategoryFilters() {
  const wrap = document.getElementById("filter-categories");
  const { categorySlug } = currentFilters();
  try {
    ALL_CATEGORIES = await Products.fetchCategories();
  } catch {
    ALL_CATEGORIES = [
      { name: "Skincare", slug: "skincare" },
      { name: "Makeup", slug: "makeup" },
      { name: "Hair", slug: "hair" },
      { name: "Bath & Body", slug: "bath-body" },
      { name: "Fragrance", slug: "fragrance" },
    ];
  }
  wrap.innerHTML =
    `<label class="filter-option"><input type="radio" name="cat" value="" ${!categorySlug ? "checked" : ""}> All</label>` +
    ALL_CATEGORIES
      .map(
        (c) => `<label class="filter-option"><input type="radio" name="cat" value="${c.slug}" ${categorySlug === c.slug ? "checked" : ""}> ${escapeHtml(c.name)}</label>`
      )
      .join("");
}

function updateTitle() {
  const { categorySlug, q } = currentFilters();
  const title = document.getElementById("shop-title");
  if (q) {
    title.textContent = `Results for “${q}”`;
  } else if (categorySlug) {
    const cat = ALL_CATEGORIES.find((c) => c.slug === categorySlug);
    title.textContent = cat ? cat.name : "Shop";
  } else {
    title.textContent = "Shop All";
  }
}

async function loadShopGrid() {
  const grid = document.getElementById("shop-grid");
  const resultsCount = document.getElementById("results-count");
  grid.innerHTML = skeletonCards(8);

  const { categorySlug, q } = currentFilters();
  const minPrice = document.getElementById("min-price").value || null;
  const maxPrice = document.getElementById("max-price").value || null;
  const sort = document.getElementById("sort-select").value;
  const tags = Array.from(document.querySelectorAll(".tag-filter:checked")).map((c) => c.value);

  try {
    const products = await Products.fetchAll({
      categorySlug: categorySlug || undefined,
      q: q || undefined,
      sort,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      tags: tags.length ? tags : undefined,
    });

    if (!products.length) {
      grid.innerHTML = `<div class="center-note" style="grid-column:1/-1;">No products match these filters yet. Try broadening your search.</div>`;
      resultsCount.textContent = "0 products";
      return;
    }
    grid.innerHTML = products.map(productCardHTML).join("");
    wireQuickAdd(grid);
    resultsCount.textContent = `${products.length} product${products.length === 1 ? "" : "s"}`;
  } catch (err) {
    console.error(err);
    grid.innerHTML = `<div class="center-note" style="grid-column:1/-1;">
      Couldn't load products. Make sure your Supabase project is connected — see README.md.
    </div>`;
    resultsCount.textContent = "";
  }
}

function wireShopControls() {
  document.getElementById("apply-filters").addEventListener("click", () => {
    const checked = document.querySelector('input[name="cat"]:checked');
    const params = new URLSearchParams(window.location.search);
    if (checked && checked.value) params.set("category", checked.value);
    else params.delete("category");
    history.replaceState(null, "", `shop.html?${params.toString()}`);
    updateTitle();
    loadShopGrid();
  });

  document.getElementById("clear-filters").addEventListener("click", () => {
    document.getElementById("min-price").value = "";
    document.getElementById("max-price").value = "";
    document.querySelectorAll(".tag-filter").forEach((c) => (c.checked = false));
    history.replaceState(null, "", "shop.html");
    document.querySelector('input[name="cat"][value=""]').checked = true;
    updateTitle();
    loadShopGrid();
  });

  document.getElementById("sort-select").addEventListener("change", loadShopGrid);
}

(async function initShopPage() {
  await loadCategoryFilters();
  updateTitle();
  wireShopControls();
  await loadShopGrid();
})();
