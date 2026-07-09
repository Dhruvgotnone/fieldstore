// ─── API helper functions ────────────────────────────────────────────────────
const API = {
  async getProducts(params = {}) {
    const qs = new URLSearchParams(params).toString();
    const res = await fetch(`/api/products${qs ? "?" + qs : ""}`);
    if (!res.ok) throw new Error("Failed to load products.");
    return res.json();
  },
  async getCategories() {
    const res = await fetch("/api/products/categories");
    if (!res.ok) throw new Error("Failed to load categories.");
    return res.json();
  },
  async getProduct(id) {
    const res = await fetch(`/api/products/${id}`);
    if (!res.ok) throw new Error("Product not found.");
    return res.json();
  },
  async getCart() {
    const res = await fetch("/api/cart");
    if (!res.ok) throw new Error("Failed to load cart.");
    return res.json();
  },
  async addToCart(productId, qty = 1) {
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, qty }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not add to cart.");
    return data;
  },
  async updateCartItem(productId, qty) {
    const res = await fetch(`/api/cart/${productId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qty }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not update cart.");
    return data;
  },
  async removeCartItem(productId) {
    const res = await fetch(`/api/cart/${productId}`, { method: "DELETE" });
    return res.json();
  },
  async applyPromo(code) {
    const res = await fetch("/api/cart/promo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Invalid promo code.");
    return data;
  },
  async removePromo() {
    const res = await fetch("/api/cart/promo", { method: "DELETE" });
    return res.json();
  },
  async placeOrder(payload) {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not place order.");
    return data;
  },
  async getOrder(id) {
    const res = await fetch(`/api/orders/${id}`);
    if (!res.ok) throw new Error("Order not found.");
    return res.json();
  },
  async login(email, password) {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Login failed.");
    return data;
  },
  async register(payload) {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Registration failed.");
    return data;
  },
  async logout() {
    const res = await fetch("/api/auth/logout", { method: "POST" });
    if (!res.ok) throw new Error("Logout failed.");
    return res.json();
  },
  async getMe() {
    const res = await fetch("/api/auth/me");
    if (!res.ok) return null;
    return res.json();
  },
};

// ─── Formatting helpers ───────────────────────────────────────────────────────
function formatPrice(paise) {
  return "₹" + Number(paise).toLocaleString("en-IN");
}

function renderStars(rating) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  return "★".repeat(full) + (half ? "½" : "") + "☆".repeat(empty);
}

// ─── Cart badge ───────────────────────────────────────────────────────────────
async function refreshCartBadge() {
  const badge = document.getElementById("cartCount");
  if (!badge) return;
  try {
    const cart = await API.getCart();
    const count = cart.totalItems || 0;
    const prev = parseInt(badge.textContent) || 0;
    badge.textContent = count;
    if (count !== prev && count > prev) {
      badge.classList.remove("bump");
      void badge.offsetWidth;
      badge.classList.add("bump");
      setTimeout(() => badge.classList.remove("bump"), 500);
    }
  } catch (e) {
    if (badge) badge.textContent = "0";
  }
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function showToast(message, type = "default") {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }

  const icons = { success: "✅", error: "❌", default: "ℹ️" };
  toast.innerHTML = `<span aria-hidden="true">${icons[type] || icons.default}</span> ${message}`;
  toast.className = `toast toast-${type}`;

  toast.classList.add("show");
  clearTimeout(window.__toastTimeout);
  window.__toastTimeout = setTimeout(() => toast.classList.remove("show"), 2600);
}

// ─── Wishlist (localStorage) ──────────────────────────────────────────────────
const Wishlist = {
  getAll() {
    try { return JSON.parse(localStorage.getItem("fs_wishlist") || "[]"); }
    catch { return []; }
  },
  has(id) { return this.getAll().includes(id); },
  toggle(id) {
    const list = this.getAll();
    const idx = list.indexOf(id);
    if (idx === -1) {
      list.push(id);
    } else {
      list.splice(idx, 1);
    }
    localStorage.setItem("fs_wishlist", JSON.stringify(list));
    return idx === -1; // returns true if added
  },
};

// ─── Recently viewed (localStorage) ──────────────────────────────────────────
const RecentlyViewed = {
  _key: "fs_recently_viewed",
  get() {
    try { return JSON.parse(localStorage.getItem(this._key) || "[]"); }
    catch { return []; }
  },
  add(product) {
    const list = this.get().filter((p) => p.id !== product.id);
    list.unshift({ id: product.id, name: product.name, image: product.image, price: product.price, category: product.category });
    localStorage.setItem(this._key, JSON.stringify(list.slice(0, 8)));
  },
};

// ─── Mobile nav ───────────────────────────────────────────────────────────────
function initMobileNav() {
  const toggle = document.getElementById("navToggle");
  const nav    = document.getElementById("mobileNav");
  const close  = document.getElementById("mobileNavClose");
  const backdrop = document.getElementById("mobileNavBackdrop");
  if (!toggle || !nav) return;

  const open = () => {
    nav.classList.add("open");
    toggle.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
  };
  const closeFn = () => {
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  };

  toggle.addEventListener("click", open);
  close?.addEventListener("click", closeFn);
  backdrop?.addEventListener("click", closeFn);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeFn(); });
}

async function initNavbarUser() {
  const container = document.getElementById("navUserArea");
  if (!container) return;

  try {
    const data = await API.getMe();
    if (data && data.user) {
      const u = data.user;
      const initials = u.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
      container.innerHTML = `
        <div class="nav-user-dropdown">
          <button class="nav-user-toggle" aria-haspopup="true" aria-expanded="false">
            <span class="avatar-placeholder">${initials}</span>
            <span style="max-width:80px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${u.name.split(" ")[0]}</span> ▾
          </button>
          <div class="dropdown-menu">
            <a href="/profile.html" class="dropdown-item">My Account</a>
            <div class="dropdown-divider"></div>
            <button class="dropdown-item" id="logoutBtn" style="color:var(--coral);">Log Out</button>
          </div>
        </div>
      `;
      document.getElementById("logoutBtn")?.addEventListener("click", async () => {
        try {
          await API.logout();
          showToast("Logged out successfully", "success");
          setTimeout(() => window.location.href = "/", 1000);
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    }
  } catch (e) {
    console.error("Error checking auth state:", e);
  }
}

// ─── Scroll-triggered animation observer ──────────────────────────────────────
function observeScrollReveal() {
  const cards = document.querySelectorAll(".product-card:not(.reveal-visible)");
  if (!cards.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        // Add a micro-delay for stagger effect
        entry.target.classList.add("reveal-visible");
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.05,
    rootMargin: "0px 0px -20px 0px"
  });

  cards.forEach((card) => observer.observe(card));
}

document.addEventListener("DOMContentLoaded", () => {
  refreshCartBadge();
  initMobileNav();
  initNavbarUser();
  observeScrollReveal();
});
