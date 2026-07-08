const FREE_SHIPPING_THRESHOLD = 2000;

async function renderCart() {
  const container = document.getElementById("cartContent");
  let cart;
  try {
    cart = await API.getCart();
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><span class="empty-icon">⚠️</span><div class="display">Couldn't load cart</div><p>${err.message}</p></div>`;
    return;
  }

  if (!cart.items.length) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">🛒</span>
        <div class="display">Your cart is empty</div>
        <p>Looks like you haven't added anything yet.</p>
        <a href="/" class="btn btn-primary">Browse products</a>
      </div>`;
    return;
  }

  // Determine effective subtotal (after promo discount if applicable)
  const effectiveSubtotal = cart.discountedSubtotal ?? cart.subtotal;
  const freeShipping = cart.promo?.type === "shipping";
  const shipping = freeShipping || effectiveSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 99;
  const tax = Math.round(effectiveSubtotal * 0.18);
  const total = effectiveSubtotal + shipping + tax;

  // Free shipping progress
  const toFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - cart.subtotal);
  const progress = Math.min(100, (cart.subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  const shippingProgressHtml = freeShipping
    ? `<div class="shipping-progress" style="background:var(--success-light);border-color:var(--success);">
        🎉 <strong>Free shipping applied!</strong>
       </div>`
    : toFreeShip <= 0
    ? `<div class="shipping-progress">
        🎉 <strong>You've unlocked free shipping!</strong>
        <div class="shipping-progress-bar-wrap"><div class="shipping-progress-bar" style="width:100%"></div></div>
       </div>`
    : `<div class="shipping-progress">
        🚚 Add <strong>${formatPrice(toFreeShip)}</strong> more for free shipping
        <div class="shipping-progress-bar-wrap"><div class="shipping-progress-bar" style="width:${progress}%"></div></div>
       </div>`;

  const itemsHtml = cart.items.map((item) => `
    <div class="cart-item" data-id="${item.productId}">
      <img src="${item.image}" alt="${item.name}" loading="lazy" />
      <div>
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">${formatPrice(item.price)} each</div>
        <button class="remove-link" data-id="${item.productId}" aria-label="Remove ${item.name} from cart">
          🗑 Remove
        </button>
      </div>
      <div class="qty-control" role="group" aria-label="Quantity for ${item.name}">
        <button type="button" class="qty-minus" data-id="${item.productId}" data-qty="${item.qty}" aria-label="Decrease">−</button>
        <input type="text" class="qty-input" data-id="${item.productId}" value="${item.qty}" inputmode="numeric" aria-label="Quantity" />
        <button type="button" class="qty-plus" data-id="${item.productId}" data-qty="${item.qty}" data-stock="${item.stock}" aria-label="Increase">+</button>
      </div>
      <div class="mono" style="font-weight:600;font-size:15px;">${formatPrice(item.lineTotal)}</div>
    </div>
  `).join("");

  // Promo code section
  const promoHtml = cart.promo
    ? `<div class="promo-applied">
        <span>🏷 <strong>${cart.promo.code}</strong> — ${cart.promo.label}</span>
        <span class="promo-remove" id="removePromoBtn" role="button" tabindex="0">Remove</span>
       </div>`
    : `<div class="promo-input-row">
        <input type="text" class="promo-input" id="promoInput" placeholder="PROMO CODE" maxlength="20" aria-label="Promo code" />
        <button class="promo-apply-btn" id="promoApplyBtn" type="button">Apply</button>
       </div>`;

  // Discount row
  const discountRowHtml = (cart.discount && cart.discount > 0)
    ? `<div class="summary-row discount">
         <span>Discount (${cart.promo?.code || ""})</span>
         <span class="mono">−${formatPrice(cart.discount)}</span>
       </div>`
    : "";

  container.innerHTML = `
    <div class="cart-layout">
      <div class="cart-items">
        ${shippingProgressHtml}
        <div class="cart-header" aria-hidden="true">
          <span></span><span>Product</span><span>Quantity</span><span>Total</span>
        </div>
        ${itemsHtml}
        <div style="margin-top:20px;">
          <a href="/" class="btn btn-ghost btn-sm">← Continue shopping</a>
        </div>
      </div>

      <div class="summary-card">
        <h3>Order summary</h3>
        <div class="summary-row"><span>Subtotal (${cart.totalItems} item${cart.totalItems !== 1 ? "s" : ""})</span><span class="mono">${formatPrice(cart.subtotal)}</span></div>
        ${discountRowHtml}
        <div class="summary-row"><span>Shipping</span><span class="mono">${shipping === 0 ? "Free" : formatPrice(shipping)}</span></div>
        <div class="summary-row"><span>Tax (18% GST)</span><span class="mono">${formatPrice(tax)}</span></div>
        <div class="summary-row total"><span>Total</span><span class="mono">${formatPrice(total)}</span></div>

        <a href="/checkout.html" class="btn btn-primary btn-block" style="margin-top:18px;">Proceed to checkout →</a>

        <div class="promo-section">
          <div class="promo-label">🏷 Promo code</div>
          ${promoHtml}
          <div style="font-size:11px;color:var(--ink-muted);margin-top:8px;">Try: <strong style="font-family:'IBM Plex Mono',monospace;">FIELD10</strong>, <strong style="font-family:'IBM Plex Mono',monospace;">SAVE50</strong>, <strong style="font-family:'IBM Plex Mono',monospace;">FREESHIP</strong></div>
        </div>
      </div>
    </div>
  `;

  attachCartHandlers();
}

function attachCartHandlers() {
  document.querySelectorAll(".qty-minus").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const newQty = parseInt(btn.dataset.qty) - 1;
      await updateQty(btn.dataset.id, newQty);
    });
  });

  document.querySelectorAll(".qty-plus").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const stock = parseInt(btn.dataset.stock);
      const newQty = Math.min(stock, parseInt(btn.dataset.qty) + 1);
      await updateQty(btn.dataset.id, newQty);
    });
  });

  document.querySelectorAll(".qty-input").forEach((input) => {
    input.addEventListener("change", async () => {
      const newQty = parseInt(input.value) || 1;
      await updateQty(input.dataset.id, newQty);
    });
  });

  document.querySelectorAll(".remove-link").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await API.removeCartItem(btn.dataset.id);
      await refreshCartBadge();
      showToast("Item removed", "default");
      renderCart();
    });
  });

  // Promo apply
  document.getElementById("promoApplyBtn")?.addEventListener("click", async () => {
    const code = document.getElementById("promoInput")?.value?.trim();
    if (!code) return;
    const btn = document.getElementById("promoApplyBtn");
    btn.disabled = true;
    btn.textContent = "Applying…";
    try {
      await API.applyPromo(code);
      showToast("Promo code applied!", "success");
      renderCart();
    } catch (err) {
      showToast(err.message, "error");
      btn.disabled = false;
      btn.textContent = "Apply";
    }
  });

  // Promo remove
  document.getElementById("removePromoBtn")?.addEventListener("click", async () => {
    await API.removePromo();
    showToast("Promo code removed", "default");
    renderCart();
  });

  // Enter key on promo input
  document.getElementById("promoInput")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") document.getElementById("promoApplyBtn")?.click();
  });
}

async function updateQty(id, qty) {
  try {
    await API.updateCartItem(id, qty);
    await refreshCartBadge();
    renderCart();
  } catch (err) {
    showToast(err.message, "error");
    renderCart();
  }
}

renderCart();
