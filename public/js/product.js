const params = new URLSearchParams(window.location.search);
const productId = params.get("id");

async function loadProduct() {
  const main = document.getElementById("productMain");
  if (!productId) {
    main.innerHTML = `<div class="empty-state"><span class="empty-icon">😕</span><div class="display">No product selected</div><a href="/" class="btn btn-outline">Back to shop</a></div>`;
    return;
  }

  let p;
  try {
    p = await API.getProduct(productId);
  } catch (e) {
    main.innerHTML = `<div class="empty-state"><span class="empty-icon">🔍</span><div class="display">Product not found</div><p>This product may no longer be available.</p><a href="/" class="btn btn-outline">Back to shop</a></div>`;
    return;
  }

  // Track recently viewed
  RecentlyViewed.add(p);

  // Update page title & meta
  document.title = `${p.name} — Fieldstore`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.content = p.shortDescription;

  const outOfStock = p.stock === 0;
  const lowStock   = p.stock > 0 && p.stock <= 5;
  const inWishlist = Wishlist.has(p.id);
  const savePct    = p.originalPrice
    ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
    : 0;

  const images = p.images || [p.image, p.image, p.image];

  const priceHtml = p.originalPrice
    ? `<span class="detail-price-main mono">${formatPrice(p.price)}</span>
       <span class="detail-price-original mono">${formatPrice(p.originalPrice)}</span>
       <span class="detail-price-save">Save ${savePct}%</span>`
    : `<span class="detail-price-main mono">${formatPrice(p.price)}</span>`;

  main.innerHTML = `
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span class="breadcrumb-sep" aria-hidden="true">/</span>
      <a href="/?category=${encodeURIComponent(p.category)}">${p.category}</a>
      <span class="breadcrumb-sep" aria-hidden="true">/</span>
      <span class="breadcrumb-current">${p.name}</span>
    </nav>

    <div class="product-detail">
      <!-- Gallery -->
      <div class="gallery">
        <div class="gallery-main" id="galleryMain">
          <img id="mainImg" src="${images[0]}" alt="${p.name}" />
        </div>
        <div class="gallery-thumbs" id="galleryThumbs" role="tablist" aria-label="Product images">
          ${images.map((img, i) => `
            <button class="gallery-thumb${i === 0 ? " active" : ""}" data-src="${img}" role="tab" aria-selected="${i === 0}" aria-label="Image ${i + 1}">
              <img src="${img}" alt="View ${i + 1}" loading="lazy" />
            </button>
          `).join("")}
        </div>
      </div>

      <!-- Info -->
      <div class="detail-info anim-fade-up">
        <span class="product-category">${p.category}</span>
        <h1>${p.name}</h1>

        <div class="rating-row" aria-label="${p.rating} out of 5">
          <span class="detail-stars">${renderStars(p.rating)}</span>
          <span class="detail-rating-score mono">${p.rating.toFixed(1)} · ${(p.reviewCount || 0).toLocaleString()} reviews</span>
        </div>

        <div class="detail-price">${priceHtml}</div>
        <p class="detail-desc">${p.description}</p>

        <ul class="detail-features">
          <li>Free shipping on orders over ₹2,000</li>
          <li>Easy 30-day returns & exchanges</li>
          <li>18% GST included in price</li>
        </ul>

        <span class="stock-tag${lowStock ? " low" : outOfStock ? " out" : ""}" aria-live="polite">
          ${outOfStock ? "Out of stock" : lowStock ? `Only ${p.stock} left in stock` : `${p.stock} in stock`}
        </span>

        <div class="qty-row" style="margin-top:20px;" ${outOfStock ? 'style="display:none"' : ""}>
          <span class="qty-label">Quantity</span>
          <div class="qty-control" role="group" aria-label="Quantity selector">
            <button id="qtyMinus" type="button" aria-label="Decrease quantity">−</button>
            <input type="text" id="qtyInput" value="1" inputmode="numeric" aria-label="Quantity" />
            <button id="qtyPlus" type="button" aria-label="Increase quantity">+</button>
          </div>
        </div>

        <div class="detail-actions">
          <button class="btn btn-primary btn-lg" id="addToCartBtn" style="flex:1;" ${outOfStock ? "disabled" : ""}>
            ${outOfStock ? "Sold out" : "Add to cart"}
          </button>
          <button class="detail-wishlist-btn${inWishlist ? " active" : ""}" id="wishlistBtn"
            aria-label="${inWishlist ? "Remove from wishlist" : "Add to wishlist"}"
            aria-pressed="${inWishlist}">
            ${inWishlist ? "❤️" : "🤍"}
          </button>
        </div>

        <a href="/" class="back-link">← Back to all products</a>
      </div>
    </div>

    <!-- Related products placeholder -->
    <section class="related-section" id="relatedSection">
      <div class="section-head"><h2>You might also like</h2></div>
      <div class="product-grid" id="relatedGrid" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr));padding-bottom:0;"></div>
    </section>
  `;

  // Gallery switcher
  document.getElementById("galleryThumbs").querySelectorAll(".gallery-thumb").forEach((thumb) => {
    thumb.addEventListener("click", () => {
      document.querySelectorAll(".gallery-thumb").forEach((t) => {
        t.classList.remove("active");
        t.setAttribute("aria-selected", "false");
      });
      thumb.classList.add("active");
      thumb.setAttribute("aria-selected", "true");
      const mainImg = document.getElementById("mainImg");
      mainImg.style.opacity = "0";
      setTimeout(() => {
        mainImg.src = thumb.dataset.src;
        mainImg.style.opacity = "1";
      }, 200);
    });
  });

  // Qty controls
  const qtyInput = document.getElementById("qtyInput");
  document.getElementById("qtyMinus").addEventListener("click", () => {
    qtyInput.value = Math.max(1, parseInt(qtyInput.value || "1") - 1);
  });
  document.getElementById("qtyPlus").addEventListener("click", () => {
    qtyInput.value = Math.min(p.stock, parseInt(qtyInput.value || "1") + 1);
  });
  qtyInput.addEventListener("change", () => {
    let v = parseInt(qtyInput.value) || 1;
    qtyInput.value = Math.max(1, Math.min(p.stock, v));
  });

  // Add to cart
  document.getElementById("addToCartBtn")?.addEventListener("click", async () => {
    const btn = document.getElementById("addToCartBtn");
    const qty = parseInt(qtyInput.value) || 1;
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Adding…";
    try {
      await API.addToCart(p.id, qty);
      await refreshCartBadge();
      btn.textContent = "✓ Added to cart!";
      showToast(`Added ${qty > 1 ? qty + " × " : ""}${p.name} to cart`, "success");
      setTimeout(() => {
        btn.textContent = origText;
        btn.disabled = false;
      }, 1600);
    } catch (err) {
      btn.textContent = origText;
      btn.disabled = false;
      showToast(err.message, "error");
    }
  });

  // Wishlist toggle
  document.getElementById("wishlistBtn")?.addEventListener("click", () => {
    const btn = document.getElementById("wishlistBtn");
    const added = Wishlist.toggle(p.id);
    btn.innerHTML = added ? "❤️" : "🤍";
    btn.classList.toggle("active", added);
    btn.setAttribute("aria-pressed", added);
    showToast(added ? "Added to wishlist" : "Removed from wishlist", "success");
  });

  // Load related products
  loadRelated(p);
}

async function loadRelated(p) {
  const grid = document.getElementById("relatedGrid");
  const section = document.getElementById("relatedSection");
  if (!grid) return;
  try {
    const all = await API.getProducts({ category: p.category });
    const related = all.filter((x) => x.id !== p.id).slice(0, 4);
    if (!related.length) { section.style.display = "none"; return; }
    grid.innerHTML = related.map((r, i) => {
      const inWL = Wishlist.has(r.id);
      return `
        <article class="product-card" style="animation-delay:${i * 60}ms">
          <a href="/product.html?id=${r.id}">
            <div class="product-thumb">
              <img src="${r.image}" alt="${r.name}" loading="lazy" />
            </div>
          </a>
          <button class="wishlist-btn${inWL ? " active" : ""}" data-id="${r.id}" aria-label="Wishlist">
            ${inWL ? "❤️" : "🤍"}
          </button>
          <div class="product-body">
            <span class="product-category">${r.category}</span>
            <a href="/product.html?id=${r.id}"><h3 class="product-name">${r.name}</h3></a>
            <div class="stars-row"><span class="stars">${renderStars(r.rating)}</span></div>
            <div class="product-footer"><span class="price-tag mono">${formatPrice(r.price)}</span></div>
            <button class="btn btn-primary add-btn" data-id="${r.id}" ${r.stock === 0 ? "disabled" : ""}>
              ${r.stock === 0 ? "Sold out" : "Add to cart"}
            </button>
          </div>
        </article>`;
    }).join("");

    // Attach add-to-cart on related cards
    grid.querySelectorAll(".add-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await API.addToCart(btn.dataset.id, 1);
          await refreshCartBadge();
          showToast("Added to cart", "success");
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    });
    grid.querySelectorAll(".wishlist-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const added = Wishlist.toggle(btn.dataset.id);
        btn.innerHTML = added ? "❤️" : "🤍";
        btn.classList.toggle("active", added);
        showToast(added ? "Added to wishlist" : "Removed from wishlist", "success");
      });
    });
    observeScrollReveal();
  } catch {
    section.style.display = "none";
  }
}

loadProduct();
