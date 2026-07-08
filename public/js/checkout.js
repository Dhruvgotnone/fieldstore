// ─── Real-time validation helpers ────────────────────────────────────────────
const validators = {
  name:    (v) => v.trim().length >= 2,
  email:   (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),
  phone:   (v) => /^[6-9]\d{9}$/.test(v.replace(/[\s\-()]/g, "")),
  address: (v) => v.trim().length >= 5,
  city:    (v) => v.trim().length >= 2,
  state:   (v) => v.trim().length >= 2,
  zip:     (v) => /^\d{6}$/.test(v.trim()),
};

function setFieldState(fieldId, valid) {
  const input = document.getElementById(fieldId);
  const error = document.getElementById(`${fieldId}Error`);
  if (!input) return;
  input.classList.toggle("field-valid",   valid);
  input.classList.toggle("field-invalid", !valid);
  if (error) error.classList.toggle("visible", !valid);
}

function validateField(fieldId) {
  const input = document.getElementById(fieldId);
  if (!input) return true;
  const ok = validators[fieldId] ? validators[fieldId](input.value) : input.value.trim().length > 0;
  setFieldState(fieldId, ok);
  return ok;
}

function validateAll() {
  const fields = ["name", "email", "phone", "address", "city", "state", "zip"];
  return fields.map(validateField).every(Boolean);
}

// Attach live validation
["name", "email", "phone", "address", "city", "state", "zip"].forEach((id) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener("blur", () => validateField(id));
  el.addEventListener("input", () => {
    if (el.classList.contains("field-invalid")) validateField(id);
  });
});

// ─── Load checkout summary ────────────────────────────────────────────────────
async function loadSummary() {
  let cart;
  try {
    cart = await API.getCart();
  } catch {
    return;
  }

  const summaryEl = document.getElementById("checkoutSummary");
  const btn       = document.getElementById("placeOrderBtn");

  if (!cart.items.length) {
    summaryEl.innerHTML = `
      <h3>Order summary</h3>
      <p style="color:var(--ink-soft);font-size:13px;">
        Your cart is empty. <a href="/" style="color:var(--teal);font-weight:600;">Go shopping →</a>
      </p>`;
    btn.disabled = true;
    btn.style.opacity = "0.45";
    return;
  }

  const effectiveSubtotal = cart.discountedSubtotal ?? cart.subtotal;
  const freeShipping = cart.promo?.type === "shipping";
  const shipping = freeShipping || effectiveSubtotal >= 2000 ? 0 : 99;
  const tax      = Math.round(effectiveSubtotal * 0.18);
  const total    = effectiveSubtotal + shipping + tax;

  const itemsHtml = cart.items.map((i) =>
    `<div class="summary-row">
       <span>${i.name} × ${i.qty}</span>
       <span class="mono">${formatPrice(i.lineTotal)}</span>
     </div>`
  ).join("");

  const discountRow = (cart.discount && cart.discount > 0)
    ? `<div class="summary-row discount"><span>Discount (${cart.promo?.code})</span><span class="mono">−${formatPrice(cart.discount)}</span></div>`
    : "";

  summaryEl.innerHTML = `
    <h3>Order summary</h3>
    ${itemsHtml}
    <div class="summary-row" style="border-top:1px solid var(--line);margin-top:8px;padding-top:12px;">
      <span>Subtotal</span><span class="mono">${formatPrice(cart.subtotal)}</span>
    </div>
    ${discountRow}
    <div class="summary-row"><span>Shipping</span><span class="mono">${shipping === 0 ? "Free" : formatPrice(shipping)}</span></div>
    <div class="summary-row"><span>Tax (18% GST)</span><span class="mono">${formatPrice(tax)}</span></div>
    <div class="summary-row total"><span>Total</span><span class="mono">${formatPrice(total)}</span></div>
    ${cart.promo ? `<div style="font-size:12px;color:var(--success);margin-top:8px;font-weight:500;">🏷 ${cart.promo.code} applied — ${cart.promo.label}</div>` : ""}
  `;
}

// ─── Form submission ──────────────────────────────────────────────────────────
document.getElementById("checkoutForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const errorBanner = document.getElementById("errorBanner");
  const errorText   = document.getElementById("errorText");
  errorBanner.classList.remove("visible");

  // Validate all fields before submitting
  if (!validateAll()) {
    errorBanner.classList.add("visible");
    errorText.textContent = "Please fix the errors above before placing your order.";
    document.querySelector(".field-invalid")?.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const btn = document.getElementById("placeOrderBtn");
  btn.disabled = true;
  btn.textContent = "Placing order…";

  const customer = {
    name:    document.getElementById("name").value.trim(),
    email:   document.getElementById("email").value.trim(),
    phone:   document.getElementById("phone").value.trim(),
    address: document.getElementById("address").value.trim(),
    city:    document.getElementById("city").value.trim(),
    state:   document.getElementById("state").value.trim(),
    zip:     document.getElementById("zip").value.trim(),
  };
  const paymentMethod = document.querySelector('input[name="payment"]:checked').value;

  try {
    const order = await API.placeOrder({ customer, paymentMethod });
    window.location.href = `/order-confirmation.html?id=${order.id}`;
  } catch (err) {
    errorBanner.classList.add("visible");
    errorText.textContent = err.message;
    btn.disabled = false;
    btn.textContent = "Place order →";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
});

loadSummary();
