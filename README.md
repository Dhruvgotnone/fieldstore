# Fieldstore — Simple E-commerce Store

A full-stack e-commerce demo built with **Express.js** (Node.js) on the backend
and vanilla **HTML / CSS / JavaScript** on the frontend.

## Features

- **Product listing** — grid view with category filters, search, and sorting (price, rating)
- **Product details page** — full description, rating, stock level, quantity picker
- **Shopping cart** — add/update/remove items, live totals, stored server-side per session
- **Order processing** — checkout form with shipping + payment method, stock validation,
  tax/shipping calculation, order confirmation page with a receipt
- Orders are persisted to `data/orders.json`; stock decrements after purchase (in-memory demo)

## Tech stack

- **Backend:** Express.js, express-session (cookie-based cart session), uuid
- **Frontend:** Static HTML/CSS/JS, no build step, no framework
- **Storage:** In-memory product catalog + a flat `orders.json` file (swap for a real DB in production)

## Getting started

```bash
cd ecommerce-app
npm install
npm start
```

Then open **http://localhost:3000** in your browser.

(To use a different port: `PORT=4000 npm start`)

## Project structure

```
ecommerce-app/
├── server.js              # Express app entry point
├── data/
│   └── products.js        # Seed product catalog
├── routes/
│   ├── products.js        # GET /api/products, /api/products/:id, /api/products/categories
│   ├── cart.js             # GET/POST/PUT/DELETE /api/cart
│   └── orders.js           # POST /api/orders, GET /api/orders/:id
├── utils/
│   └── cartUtils.js        # Shared cart calculation helpers
└── public/                 # Static frontend
    ├── index.html           # Product listing
    ├── product.html          # Product detail page
    ├── cart.html              # Shopping cart
    ├── checkout.html           # Checkout form
    ├── order-confirmation.html  # Order receipt
    ├── css/style.css
    └── js/ (api.js, index.js, product.js, cart.js, checkout.js, order-confirmation.js)
```

## API reference

| Method | Route                     | Description                          |
|--------|----------------------------|---------------------------------------|
| GET    | `/api/products`            | List products (`?category=&search=&sort=`) |
| GET    | `/api/products/categories` | List available categories             |
| GET    | `/api/products/:id`        | Single product details                |
| GET    | `/api/cart`                 | Get current session's cart            |
| POST   | `/api/cart`                  | Add item `{ productId, qty }`         |
| PUT    | `/api/cart/:productId`        | Update quantity `{ qty }`             |
| DELETE | `/api/cart/:productId`         | Remove one item                       |
| DELETE | `/api/cart`                     | Clear entire cart                     |
| POST   | `/api/orders`                    | Place order `{ customer, paymentMethod }` |
| GET    | `/api/orders/:id`                 | Fetch a placed order                  |

## Notes for extending this into production

- Swap the in-memory `products.js` array and `orders.json` file for a real database (PostgreSQL, MongoDB, etc.)
- Replace `express-session`'s default memory store with Redis or another persistent store
- Integrate a real payment gateway (Razorpay/Stripe) instead of the demo payment-method selector
- Add user accounts/authentication if you want order history per customer
- Add image uploads for products instead of the placeholder `picsum.photos` images
