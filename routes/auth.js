const express = require("express");
const router = express.Router();

// Simulated In-Memory Users Database
const users = [
  {
    id: "u1",
    email: "user@fieldstore.com",
    name: "Dhruv Sharma",
    password: "password123", // In a real app, use bcrypt hashing
    phone: "9876543210",
    address: "123, MG Road, Apartment 4B",
    city: "Mumbai",
    state: "Maharashtra",
    zip: "400001",
  }
];

// Helper to find a user by ID
const getUserById = (id) => users.find(u => u.id === id);

// Register Route
router.post("/register", (req, res) => {
  const { email, password, name, phone, address, city, state, zip } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ error: "Email, password, and name are required." });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: "Invalid email format." });
  }

  const existingUser = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    return res.status(400).json({ error: "Email is already registered." });
  }

  const newUser = {
    id: "u" + (users.length + 1),
    email: email.toLowerCase(),
    password, // Plain text for mock project simulation
    name,
    phone: phone || "",
    address: address || "",
    city: city || "",
    state: state || "",
    zip: zip || "",
  };

  users.push(newUser);
  req.session.userId = newUser.id;

  // Return user without password
  const { password: _, ...userWithoutPassword } = newUser;
  res.status(201).json({ success: true, user: userWithoutPassword });
});

// Login Route
router.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const user = users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
  );

  if (!user) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  req.session.userId = user.id;

  const { password: _, ...userWithoutPassword } = user;
  res.json({ success: true, user: userWithoutPassword });
});

// Logout Route
router.post("/logout", (req, res) => {
  req.session.userId = null;
  res.json({ success: true });
});

// Me (Self Session Check) Route
router.get("/me", (req, res) => {
  if (!req.session.userId) {
    return res.json({ user: null });
  }

  const user = getUserById(req.session.userId);
  if (!user) {
    req.session.userId = null;
    return res.json({ user: null });
  }

  const { password: _, ...userWithoutPassword } = user;
  res.json({ user: userWithoutPassword });
});

module.exports = router;
