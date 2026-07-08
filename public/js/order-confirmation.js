const params = new URLSearchParams(window.location.search);
const orderId = params.get("id");

// ─── Confetti ─────────────────────────────────────────────────────────────────
function launchConfetti() {
  const container = document.getElementById("confettiContainer");
  if (!container) return;

  const colors = ["#E3A857", "#2F6F6B", "#C4553F", "#1B2430", "#E4EAE1", "#FAF8F3", "#3D8C87"];
  const count = 80;

  for (let i = 0; i < count; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti-piece";
    const color = colors[Math.floor(Math.random() * colors.length)];
    const left  = Math.random() * 100;
    const delay = Math.random() * 3;
    const dur   = 2.5 + Math.random() * 2;
    const size  = 6 + Math.random() * 8;
    const rotate = Math.random() > 0.5 ? "2px" : `${size}px`;

    piece.style.cssText = `
      left: ${left}%;
      background: ${color};
      width: ${size}px;
      height: ${size}px;
      border-radius: ${rotate};
      animation-delay: ${delay}s;
      animation-duration: ${dur}s;
    `;
    container.appendChild(piece);
  }

  // Remove pieces after animation
  setTimeout(() => { container.innerHTML = ""; }, 6000);
}

// ─── Estimated delivery ───────────────────────────────────────────────────────
function getEstimatedDelivery() {
  const today = new Date();
  const minDays = 5;
  const maxDays = 7;

  const minDate = new Date(today);
  const maxDate = new Date(today);

  let addedMin = 0, addedMax = 0;
  let cursor = new Date(today);

  while (addedMin < minDays || addedMax < maxDays) {
    cursor.setDate(cursor.getDate() + 1);
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) {
      if (addedMin < minDays) { minDate.setDate(cursor.getDate()); minDate.setMonth(cursor.getMonth()); addedMin++; }
      if (addedMax < maxDays) { maxDate.setDate(cursor.getDate()); maxDate.setMonth(cursor.getMonth()); addedMax++; }
    }
  }

  const fmt = (d) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return `${fmt(minDate)} – ${fmt(maxDate)}`;
}

// ─── Load order ───────────────────────────────────────────────────────────────
async function loadOrder() {
  const card = document.getElementById("confirmCard");

  if (!orderId) {
    card.innerHTML = `<div class="empty-state"><span class="empty-icon">❓</span><div class="display">Order not found</div><a href="/" class="btn btn-outline">Back to shop</a></div>`;
    return;
  }

  let order;
  try {
    order = await API.getOrder(orderId);
  } catch (e) {
    card.innerHTML = `<div class="empty-state"><span class="empty-icon">⚠️</span><div class="display">Couldn't load order</div><p>${e.message}</p><a href="/" class="btn btn-outline">Back to shop</a></div>`;
    return;
  }

  // 🎉 Fire confetti
  launchConfetti();

  const delivery = getEstimatedDelivery();

  // Receipt items
  const itemsHtml = order.items.map((item) => `
    <div class="receipt-item">
      <span class="receipt-item-name">${item.name} <span style="font-weight:400;color:var(--ink-muted);">× ${item.qty}</span></span>
      <span class="mono">${formatPrice(item.lineTotal)}</span>
    </div>
  `).join("");

  const discountRow = (order.discount && order.discount > 0)
    ? `<div class="receipt-item" style="color:var(--success);">
         <span>Discount ${order.promo ? `(${order.promo.code})` : ""}</span>
         <span class="mono">−${formatPrice(order.discount)}</span>
       </div>`
    : "";

  const paymentLabels = { cod: "💵 Cash on delivery", card: "💳 Card", upi: "📱 UPI" };

  card.innerHTML = `
    <div class="confirm-badge" role="img" aria-label="Order confirmed">✓</div>
    <h1>Order Confirmed!</h1>
    <p class="subtitle">Thank you, <strong>${order.customer.name}</strong>! Your order has been placed and is being prepared.</p>

    <div class="order-number" aria-label="Order number">${order.orderNumber}</div>

    <div class="delivery-estimate" aria-label="Estimated delivery">
      📦 Estimated delivery: <strong>${delivery}</strong>
    </div>

    <div class="receipt" role="region" aria-label="Order receipt">
      <h3>Order receipt</h3>
      ${itemsHtml}
      <div class="receipt-item" style="border-top:1px solid var(--line);margin-top:6px;padding-top:12px;">
        <span>Subtotal</span>
        <span class="mono">${formatPrice(order.subtotal)}</span>
      </div>
      ${discountRow}
      <div class="receipt-item"><span>Shipping</span><span class="mono">${order.shipping === 0 ? "Free" : formatPrice(order.shipping)}</span></div>
      <div class="receipt-item"><span>Tax (18% GST)</span><span class="mono">${formatPrice(order.tax)}</span></div>
      <div class="receipt-total">
        <span>Total paid</span>
        <span class="mono">${formatPrice(order.total)}</span>
      </div>
    </div>

    <div class="confirm-customer" role="region" aria-label="Delivery details">
      <h3>Delivery details</h3>
      <p>
        <strong>${order.customer.name}</strong><br>
        ${order.customer.address}, ${order.customer.city}<br>
        ${order.customer.state} — ${order.customer.zip}<br>
        📧 ${order.customer.email}<br>
        📞 ${order.customer.phone}<br>
        <br>
        <strong>Payment:</strong> ${paymentLabels[order.paymentMethod] || order.paymentMethod}
      </p>
    </div>

    <p style="font-size:13px;color:var(--ink-muted);margin-bottom:24px;">
      A confirmation email has been sent to <strong>${order.customer.email}</strong>
    </p>

    <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
      <a href="/" class="btn btn-primary">Continue shopping</a>
      <a href="/" class="btn btn-outline">Browse more items</a>
    </div>
  `;
}

loadOrder();
