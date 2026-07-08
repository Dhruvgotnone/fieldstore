const products = require("../data/products");

function getCart(req) {
  if (!req.session.cart) req.session.cart = [];
  return req.session.cart;
}

function buildCartResponse(cart, promo = null) {
  const items = cart.map((item) => {
    const product = products.find((p) => p.id === item.productId);
    if (!product) return null;
    return {
      productId: item.productId,
      name: product.name,
      image: product.image,
      price: product.price,
      qty: item.qty,
      stock: product.stock,
      lineTotal: product.price * item.qty,
    };
  }).filter(Boolean);

  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const totalItems = items.reduce((sum, i) => sum + i.qty, 0);

  // Apply promo discount
  let discount = 0;
  if (promo && subtotal > 0) {
    if (promo.type === "percent") {
      discount = Math.round(subtotal * (promo.value / 100));
    } else if (promo.type === "flat") {
      discount = Math.min(promo.value, subtotal);
    }
    // "shipping" type handled on frontend (sets shipping to 0)
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);

  return {
    items,
    subtotal,
    discount,
    discountedSubtotal,
    totalItems,
    promo: promo ? { code: promo.code, label: promo.label, type: promo.type } : null,
  };
}

module.exports = { getCart, buildCartResponse };
