const express = require("express");
const router = express.Router();
const { v4: uuidv4 } = require("uuid");
const fs = require("fs");
const path = require("path");
const products = require("../data/products");
const { getCart, buildCartResponse } = require("../utils/cartUtils");

const ORDERS_FILE = path.join(__dirname, "..", "data", "orders.json");

function readOrders() {
  if (!fs.existsSync(ORDERS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(ORDERS_FILE, "utf-8"));
  } catch (e) {
    return [];
  }
}

function writeOrders(orders) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
}

// Helper: sanitize string input
function sanitize(str) {
  if (typeof str !== "string") return "";
  return str.trim().replace(/<[^>]*>/g, "").slice(0, 200);
}

// Helper: validate email
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Helper: validate Indian phone (10 digits)
function isValidPhone(phone) {
  return /^[6-9]\d{9}$/.test(phone.replace(/[\s\-()]/g, ""));
}

// Helper: validate PIN code (6 digits)
function isValidPin(pin) {
  return /^\d{6}$/.test(pin);
}

// POST /api/orders  { customer, paymentMethod }
router.post("/", (req, res) => {
  const { customer, paymentMethod } = req.body;
  const cart = getCart(req);
  const promo = req.session.promo || null;

  if (!cart.length) {
    return res.status(400).json({ error: "Cart is empty." });
  }

  // ─── Validate & sanitize customer fields ────────────────────────────────────
  if (!customer || typeof customer !== "object") {
    return res.status(400).json({ error: "Customer information is required." });
  }

  const name    = sanitize(customer.name || "");
  const email   = sanitize(customer.email || "");
  const phone   = sanitize(customer.phone || "");
  const address = sanitize(customer.address || "");
  const city    = sanitize(customer.city || "");
  const state   = sanitize(customer.state || "");
  const zip     = sanitize(customer.zip || "");

  if (!name || name.length < 2) {
    return res.status(400).json({ error: "Full name must be at least 2 characters." });
  }
  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ error: "A valid email address is required." });
  }
  if (!phone || !isValidPhone(phone)) {
    return res.status(400).json({ error: "A valid 10-digit Indian mobile number is required." });
  }
  if (!address || address.length < 5) {
    return res.status(400).json({ error: "Street address is required." });
  }
  if (!city || city.length < 2) {
    return res.status(400).json({ error: "City is required." });
  }
  if (!state || state.length < 2) {
    return res.status(400).json({ error: "State is required." });
  }
  if (!zip || !isValidPin(zip)) {
    return res.status(400).json({ error: "A valid 6-digit PIN code is required." });
  }

  const allowedMethods = ["cod", "card", "upi"];
  const payment = allowedMethods.includes(paymentMethod) ? paymentMethod : "cod";

  // ─── Validate stock ──────────────────────────────────────────────────────────
  for (const item of cart) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) {
      return res.status(400).json({ error: `Product ${item.productId} no longer exists.` });
    }
    if (item.qty > product.stock) {
      return res.status(400).json({ error: `Insufficient stock for ${product.name}.` });
    }
  }

  const cartSummary = buildCartResponse(cart, promo);
  const shipping = cartSummary.subtotal >= 2000 ? 0 : 99;
  const tax = Math.round(cartSummary.subtotal * 0.18);

  const order = {
    id: uuidv4(),
    orderNumber: "ORD-" + Date.now().toString().slice(-8),
    items: cartSummary.items,
    subtotal: cartSummary.subtotal,
    discount: cartSummary.discount || 0,
    discountedSubtotal: cartSummary.discountedSubtotal || cartSummary.subtotal,
    shipping,
    tax,
    total: (cartSummary.discountedSubtotal || cartSummary.subtotal) + shipping + tax,
    promo: promo ? { code: promo.code, label: promo.label } : null,
    customer: { name, email, phone, address, city, state, zip },
    paymentMethod: payment,
    status: "confirmed",
    createdAt: new Date().toISOString(),
  };

  // Persist order
  const orders = readOrders();
  orders.push(order);
  writeOrders(orders);

  // Reduce stock (in-memory; resets on server restart — use a real DB in prod)
  cart.forEach((item) => {
    const product = products.find((p) => p.id === item.productId);
    if (product) product.stock -= item.qty;
  });

  // Clear cart and promo after successful order
  req.session.cart = [];
  req.session.promo = null;
  req.session.lastOrderId = order.id;

  res.status(201).json(order);
});

// GET /api/orders/:id
router.get("/:id", (req, res) => {
  const orders = readOrders();
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found." });
  res.json(order);
});

module.exports = router;
