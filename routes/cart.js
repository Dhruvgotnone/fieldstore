const express = require("express");
const router = express.Router();
const products = require("../data/products");
const { getCart, buildCartResponse } = require("../utils/cartUtils");

// Valid promo codes (in a real app, store in DB)
const PROMO_CODES = {
  FIELD10: { type: "percent", value: 10, label: "10% off" },
  SAVE50: { type: "flat", value: 50, label: "₹50 off" },
  FREESHIP: { type: "shipping", value: 0, label: "Free shipping" },
};

// Helper: sanitize a string (trim + strip HTML tags)
function sanitizeStr(str) {
  if (typeof str !== "string") return "";
  return str.trim().replace(/<[^>]*>/g, "");
}

// Helper: validate qty is a positive integer
function validateQty(qty, stock) {
  const n = Number(qty);
  if (!Number.isInteger(n) || n < 1) return { ok: false, msg: "Quantity must be a positive whole number." };
  if (n > stock) return { ok: false, msg: `Only ${stock} in stock.` };
  return { ok: true };
}

// GET /api/cart
router.get("/", (req, res) => {
  const cart = getCart(req);
  const promo = req.session.promo || null;
  res.json(buildCartResponse(cart, promo));
});

// POST /api/cart  { productId, qty }
router.post("/", (req, res) => {
  const productId = sanitizeStr(String(req.body.productId || ""));
  const qty = req.body.qty || 1;

  const product = products.find((p) => p.id === productId);
  if (!product) return res.status(404).json({ error: "Product not found." });

  const cart = getCart(req);
  const existing = cart.find((i) => i.productId === productId);
  const requestedQty = (existing ? existing.qty : 0) + Number(qty);

  const check = validateQty(requestedQty, product.stock);
  if (!check.ok) return res.status(400).json({ error: check.msg });

  if (existing) {
    existing.qty = requestedQty;
  } else {
    cart.push({ productId, qty: Number(qty) });
  }

  const promo = req.session.promo || null;
  res.json(buildCartResponse(cart, promo));
});

// PUT /api/cart/:productId  { qty }
router.put("/:productId", (req, res) => {
  const { qty } = req.body;
  const cart = getCart(req);
  const item = cart.find((i) => i.productId === req.params.productId);
  if (!item) return res.status(404).json({ error: "Item not in cart." });

  const product = products.find((p) => p.id === req.params.productId);

  if (Number(qty) <= 0) {
    req.session.cart = cart.filter((i) => i.productId !== req.params.productId);
  } else {
    const check = validateQty(Number(qty), product.stock);
    if (!check.ok) return res.status(400).json({ error: check.msg });
    item.qty = Number(qty);
  }

  const promo = req.session.promo || null;
  res.json(buildCartResponse(getCart(req), promo));
});

// DELETE /api/cart/:productId
router.delete("/:productId", (req, res) => {
  const cart = getCart(req);
  req.session.cart = cart.filter((i) => i.productId !== req.params.productId);
  const promo = req.session.promo || null;
  res.json(buildCartResponse(getCart(req), promo));
});

// DELETE /api/cart  (clear whole cart)
router.delete("/", (req, res) => {
  req.session.cart = [];
  req.session.promo = null;
  res.json(buildCartResponse(getCart(req), null));
});

// POST /api/cart/promo  { code }
router.post("/promo", (req, res) => {
  const code = sanitizeStr(String(req.body.code || "")).toUpperCase();
  const promo = PROMO_CODES[code];

  if (!promo) {
    return res.status(400).json({ error: "Invalid promo code." });
  }

  req.session.promo = { code, ...promo };
  const cart = getCart(req);
  res.json({ success: true, promo: req.session.promo, cart: buildCartResponse(cart, req.session.promo) });
});

// DELETE /api/cart/promo  (remove promo)
router.delete("/promo", (req, res) => {
  req.session.promo = null;
  const cart = getCart(req);
  res.json({ success: true, cart: buildCartResponse(cart, null) });
});

module.exports = router;
