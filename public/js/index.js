let activeCategory = "All";
let activeSearch = "";
let activeSort = "";
let searchDebounce;
let allProducts = [];

// ─── Skeleton helpers ─────────────────────────────────────────────────────────
function renderSkeletons(count = 4) {
  return Array.from({ length: count }, () => `
    <div class="skeleton-card" aria-hidden="true">
      <div class="skeleton-thumb"></div>
      <div class="skeleton-body">
        <div class="skeleton-line short"></div>
        <div class="skeleton-line tall medium"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line short"></div>
      </div>
    </div>
  `).join("");
}

// ─── Category chips ───────────────────────────────────────────────────────────
async function loadCategories() {
  const categories = await API.getCategories();
  const chipRow = document.getElementById("categoryChips");
  chipRow.innerHTML = categories
    .map(
      (cat) =>
        `<button class="chip${cat === activeCategory ? " active" : ""}" data-cat="${cat}">${cat}</button>`
    )
    .join("");

  chipRow.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      activeCategory = chip.dataset.cat;
      document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      loadProducts();
    });
  });
}

// ─── Product card ─────────────────────────────────────────────────────────────
function productCard(p, index = 0) {
  const lowStock  = p.stock > 0 && p.stock <= 5;
  const outOfStock = p.stock === 0;
  const inWishlist = Wishlist.has(p.id);
  const savePct = p.originalPrice
    ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
    : 0;

  const badgeHtml = outOfStock
    ? `<span class="product-badge low">Sold out</span>`
    : lowStock
    ? `<span class="product-badge low">Only ${p.stock} left</span>`
    : p.badge === "sale" && savePct
    ? `<span class="product-badge sale">${savePct}% off</span>`
    : p.badge === "new" || p.isNew
    ? `<span class="product-badge new">New</span>`
    : "";

  const priceHtml = p.originalPrice
    ? `<span class="price-tag mono">${formatPrice(p.price)}</span>
       <span class="price-original mono">${formatPrice(p.originalPrice)}</span>
       <span class="price-save">Save ${savePct}%</span>`
    : `<span class="price-tag mono">${formatPrice(p.price)}</span>`;

  return `
    <article class="product-card" style="animation-delay:${index * 60}ms">
      <a href="/product.html?id=${p.id}" aria-label="View ${p.name}">
        <div class="product-thumb">
          ${badgeHtml}
          <img src="${p.image}" alt="${p.name}" loading="lazy" />
        </div>
      </a>
      <button class="wishlist-btn${inWishlist ? " active" : ""}" data-id="${p.id}" aria-label="${inWishlist ? "Remove from" : "Add to"} wishlist" aria-pressed="${inWishlist}">
        ${inWishlist ? "❤️" : "🤍"}
      </button>
      <div class="product-body">
        <span class="product-category">${p.category}</span>
        <a href="/product.html?id=${p.id}">
          <h3 class="product-name">${p.name}</h3>
        </a>
        <p class="product-desc">${p.shortDescription}</p>
        <div class="stars-row">
          <span class="stars" aria-label="${p.rating} out of 5 stars">${renderStars(p.rating)}</span>
          <span class="review-count">(${(p.reviewCount || 0).toLocaleString()})</span>
        </div>
        <div class="product-footer">${priceHtml}</div>
        <span class="stock-tag${lowStock ? " low" : outOfStock ? " out" : ""}">
          ${outOfStock ? "Out of stock" : lowStock ? `Only ${p.stock} left` : "In stock"}
        </span>
        <button class="btn btn-primary add-btn" data-id="${p.id}" ${outOfStock ? "disabled" : ""} aria-label="Add ${p.name} to cart">
          ${outOfStock ? "Sold out" : "Add to cart"}
        </button>
      </div>
    </article>
  `;
}

// ─── Load products ────────────────────────────────────────────────────────────
async function loadProducts() {
  const grid = document.getElementById("productGrid");
  const countEl = document.getElementById("productCount");
  grid.innerHTML = renderSkeletons(4);

  const params = {};
  if (activeCategory && activeCategory !== "All") params.category = activeCategory;
  if (activeSearch) params.search = activeSearch;
  if (activeSort) params.sort = activeSort;

  try {
    const products = await API.getProducts(params);
    allProducts = products;

    if (countEl) countEl.textContent = products.length;

    if (!products.length) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <span class="empty-icon">🔍</span>
          <div class="display">No products found</div>
          <p>Try a different search term or category.</p>
          <button class="btn btn-outline" onclick="clearFilters()">Clear filters</button>
        </div>`;
      return;
    }

    grid.innerHTML = products.map((p, i) => productCard(p, i)).join("");
    attachCardHandlers();
    observeScrollReveal();
  } catch (err) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><span class="empty-icon">⚠️</span><div class="display">Couldn't load products</div><p>${err.message}</p></div>`;
  }
}

function clearFilters() {
  activeCategory = "All";
  activeSearch = "";
  activeSort = "";
  document.getElementById("searchInput").value = "";
  document.getElementById("sortSelect").value = "";
  document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
  document.querySelector('.chip[data-cat="All"]')?.classList.add("active");
  loadProducts();
}

// ─── Card interaction handlers ────────────────────────────────────────────────
function attachCardHandlers() {
  // Add to cart
  document.querySelectorAll(".add-btn").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      const id = btn.dataset.id;
      const origText = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Adding…";
      try {
        await API.addToCart(id, 1);
        await refreshCartBadge();
        btn.textContent = "✓ Added!";
        showToast("Added to cart", "success");
        setTimeout(() => {
          btn.textContent = origText;
          btn.disabled = false;
        }, 1400);
      } catch (err) {
        btn.textContent = origText;
        btn.disabled = false;
        showToast(err.message, "error");
      }
    });
  });

  // Wishlist
  document.querySelectorAll(".wishlist-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const id = btn.dataset.id;
      const added = Wishlist.toggle(id);
      btn.innerHTML = added ? "❤️" : "🤍";
      btn.classList.toggle("active", added);
      btn.setAttribute("aria-pressed", added);
      btn.classList.add("heart-beat");
      setTimeout(() => btn.classList.remove("heart-beat"), 600);
      showToast(added ? "Added to wishlist" : "Removed from wishlist", added ? "success" : "default");
    });
  });
}

// ─── Search ───────────────────────────────────────────────────────────────────
document.getElementById("searchInput")?.addEventListener("input", (e) => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    activeSearch = e.target.value.trim();
    loadProducts();
  }, 280);
});

document.getElementById("sortSelect")?.addEventListener("change", (e) => {
  activeSort = e.target.value;
  loadProducts();
});

// ─── Recently Viewed section ──────────────────────────────────────────────────
function renderRecentlyViewed() {
  const section = document.getElementById("recentSection");
  const grid = document.getElementById("recentGrid");
  if (!section || !grid) return;

  const list = RecentlyViewed.get();
  if (!list.length) { section.style.display = "none"; return; }

  section.style.display = "block";
  grid.innerHTML = list.map((p) => `
    <a href="/product.html?id=${p.id}" class="product-card" style="text-decoration:none;">
      <div class="product-thumb">
        <img src="${p.image}" alt="${p.name}" loading="lazy" />
      </div>
      <div class="product-body">
        <span class="product-category">${p.category}</span>
        <div class="product-name">${p.name}</div>
        <div class="product-footer"><span class="price-tag mono">${formatPrice(p.price)}</span></div>
      </div>
    </a>
  `).join("");
  observeScrollReveal();
}

// ─── Init ─────────────────────────────────────────────────────────────────────
loadCategories();
loadProducts();
renderRecentlyViewed();
