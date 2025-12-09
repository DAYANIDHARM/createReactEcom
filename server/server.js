require("dotenv").config();
// server.js
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bodyParser = require("body-parser");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.json());


// Ensure uploads folder exists
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

// Serve uploaded images statically
app.use("/uploads", express.static(uploadDir));

// Multer setup for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({ storage });

// Connect to MongoDB
const MONGO_URL = process.env.MONGO_URL;

mongoose
  .connect(process.env.MONGO_URL)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log("DB Error:", err));


// ------------------- Schemas -------------------

// Product sub-schema
const productSchema = new mongoose.Schema({
  productName: { type: String, required: true },
  productImage: { type: String },
  productPrice: { type: String }, // storing price as string if you prefer; consider Number
  bankSettlementPrice: { type: String },
  customerReturnPrice: { type: String },
  stock: { type: Number, default: 0 },
}, { timestamps: false });

// Order sub-schema
const orderSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, required: true },
  productName: { type: String, required: true },
  productPrice: { type: Number, required: true }, // product price
  bankSettlementPrice: { type: String }, // <- added this
  quantity: { type: Number, required: true, min: 1 },
  totalAmount: { type: Number, required: true },
  customerName: { type: String, required: true },
  customerPhone: { type: String },
  customerAddress: { type: String },
  status: { type: String, enum: ["pending","confirmed","shipped","delivered","cancelled"], default: "pending" },
  createdAt: { type: Date, default: Date.now },
}, { timestamps: true });


// User schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  products: [productSchema],
  orders: [orderSchema],
}, { 
  timestamps: true,
  collection: "test1" 
});

const User = mongoose.model("User", userSchema);


// ------------------- Helper functions -------------------

/**
 * Find user by email and return or throw error
 */
async function getUserByEmailOrThrow(email) {
  const user = await User.findOne({ email });
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }
  return user;
}

/**
 * Validate product exists in user's product list. Returns product object
 */
function findProductInUser(user, productId) {
  if (!mongoose.Types.ObjectId.isValid(productId)) return null;
  return user.products.id(productId) || null;
}

/**
 * Parse price value stored as string to number safely
 */
const parsePriceToNumber = (price) => {
  if (typeof price === "number") return price;
  if (!price) return 0;
  return Number(String(price).replace(/[^0-9.]/g, "")) || 0;
};

// ------------------- Routes (prefixed with /api) -------------------

// Signup
app.post("/api/signup", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: "Please fill all fields" });

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: "User already exists" });

    const newUser = new User({ name, email, password });
    await newUser.save();
    res.status(201).json({ message: "User created successfully", user: newUser });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Login
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Please fill all fields" });

  try {
    const user = await User.findOne({ email, password });
    if (!user) return res.status(400).json({ message: "Invalid email or password" });

    res.status(200).json({ message: "Login successful", user });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get user info
app.get("/api/user/:email", async (req, res) => {
  const { email } = req.params;
  try {
    const user = await getUserByEmailOrThrow(email);
    res.status(200).json({ user });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message || "Server error" });
  }
});

// Get user's products
app.get("/api/user/:email/products", async (req, res) => {
  const { email } = req.params;
  try {
    const user = await getUserByEmailOrThrow(email);
    res.status(200).json({ products: user.products });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message || "Server error" });
  }
});

// Get user's orders
// Get user's orders with bankSettlementPrice
app.get("/api/user/:email/orders", async (req, res) => {
  const { email } = req.params;
  try {
    const user = await getUserByEmailOrThrow(email);

    const enrichedOrders = user.orders.map(order => {
      const product = user.products.id(order.productId);
      return {
        ...order.toObject(),
        bankSettlementPrice: product ? parsePriceToNumber(product.bankSettlementPrice) : 0
      };
    });

    res.status(200).json({ orders: enrichedOrders });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message || "Server error" });
  }
});



// Create a new order for an existing product (only for products inside this user's products)
app.post("/api/user/:email/orders", async (req, res) => {
  const { email } = req.params;
  const { productId, quantity = 1, customerName, customerPhone = "", customerAddress = "" } = req.body;

  if (!productId || !customerName) return res.status(400).json({ message: "productId and customerName are required" });

  try {
    const user = await getUserByEmailOrThrow(email);
    const prod = findProductInUser(user, productId);
    if (!prod) return res.status(404).json({ message: "Product not found" });

    const qty = Number(quantity);
    if (qty > prod.stock) return res.status(400).json({ message: `Only ${prod.stock} items in stock` });

    const productPriceNum = parsePriceToNumber(prod.productPrice);
    const bankPriceNum = parsePriceToNumber(prod.bankSettlementPrice);

    const newOrder = {
      productId: prod._id,
      productName: prod.productName,
      productPrice: productPriceNum,
      bankSettlementPrice: bankPriceNum,
      quantity: qty,
      totalAmount: productPriceNum * qty,
      customerName,
      customerPhone,
      customerAddress,
      status: "pending",
      createdAt: new Date(),
    };

    user.orders.push(newOrder);
    prod.stock -= qty;
    await user.save();

    res.status(201).json({ message: "Order created", order: user.orders[user.orders.length - 1] });
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ message: err.message || "Server error" });
  }
});



// Update order (e.g., status or quantity)
app.patch("/api/user/:email/orders/:orderId", async (req, res) => {
  const { email, orderId } = req.params;
  const { status, quantity } = req.body;

  try {
    const user = await getUserByEmailOrThrow(email);

    if (!mongoose.Types.ObjectId.isValid(orderId)) return res.status(400).json({ message: "Invalid order ID" });

    const order = user.orders.id(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });

    // If updating quantity, adjust stock accordingly (increase or decrease)
    if (typeof quantity !== "undefined") {
      const newQty = Number(quantity);
      if (newQty < 1) return res.status(400).json({ message: "Quantity must be at least 1" });

      // find product in user's products
      const prod = findProductInUser(user, order.productId);
      if (!prod) return res.status(404).json({ message: "Associated product not found" });

      const diff = newQty - order.quantity; // positive => need more stock; negative => return stock
      if (diff > 0 && prod.stock < diff) {
        return res.status(400).json({ message: `Insufficient stock to increase quantity. Available: ${prod.stock}` });
      }

      prod.stock = prod.stock - diff;
      order.quantity = newQty;
      order.totalAmount = order.productPrice * newQty;
    }

    if (status) {
      // validate allowed statuses
      const allowed = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
      if (!allowed.includes(status)) return res.status(400).json({ message: "Invalid status value" });
      order.status = status;
    }

    await user.save();
    res.status(200).json({ message: "Order updated", order, products: user.products });
  } catch (err) {
    console.error("Update order error:", err);
    res.status(err.status || 500).json({ message: err.message || "Server error" });
  }
});

// Delete/cancel an order: restore stock and remove order
app.delete("/api/user/:email/orders/:orderId", async (req, res) => {
  const { email, orderId } = req.params;
  try {
    const user = await getUserByEmailOrThrow(email);

    if (!mongoose.Types.ObjectId.isValid(orderId)) return res.status(400).json({ message: "Invalid order ID" });

    const order = user.orders.id(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });

    // restore product stock
    const prod = findProductInUser(user, order.productId);
    if (prod) {
      prod.stock = prod.stock + order.quantity;
    }

    // remove order
    order.remove();

    await user.save();
    res.status(200).json({ message: "Order deleted and stock restored", products: user.products, orders: user.orders });
  } catch (err) {
    console.error("Delete order error:", err);
    res.status(err.status || 500).json({ message: err.message || "Server error" });
  }
});

// Add a new product for a user
app.post("/api/add-product/:email", upload.single("productImage"), async (req, res) => {
  const { email } = req.params;
  const { productName, productPrice, bankSettlementPrice, customerReturnPrice, stock } = req.body;
  const productImage = req.file ? `/uploads/${req.file.filename}` : "";

  if (!productName) return res.status(400).json({ message: "Product name is required" });

  try {
    const user = await getUserByEmailOrThrow(email);

    // Add new product
    user.products.push({
      productName,
      productImage,
      productPrice,
      bankSettlementPrice,
      customerReturnPrice,
      stock: Number(stock) || 0,
    });

    await user.save();
    res.status(201).json({ message: "Product added successfully", products: user.products });
  } catch (err) {
    console.error("Add product error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE PRODUCT by userId
app.delete("/api/delete-product/:userId/:productId", async (req, res) => {
  const { userId, productId } = req.params;

  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const prodId = new mongoose.Types.ObjectId(productId);

    // Before deleting product, also remove any orders related to it or handle them
    // Here we'll fail the deletion if there are orders referencing this product (you can change this behavior)
    const hasOrders = user.orders.some(o => o.productId && o.productId.equals(prodId));
    if (hasOrders) {
      return res.status(400).json({ message: "Cannot delete product with existing orders. Cancel/remove related orders first." });
    }

    const originalLength = user.products.length;
    user.products = user.products.filter(p => !p._id.equals(prodId));

    if (user.products.length === originalLength) {
      return res.status(404).json({ message: "Product not found" });
    }

    await user.save();
    res.status(200).json({ message: "Product deleted successfully", products: user.products });
  } catch (err) {
    console.error("Delete product error:", err);
    res.status(500).json({ message: "Failed to delete product" });
  }
});

// UPDATE PRODUCT (existing)
app.patch("/api/update-product/:userId/:productId", upload.single("productImage"), async (req, res) => {
  const { userId, productId } = req.params;
  const { productName, productPrice, bankSettlementPrice, customerReturnPrice, stock } = req.body;
  const productImage = req.file ? `/uploads/${req.file.filename}` : null;

  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Find product in user's products
    const prod = user.products.find(p => p._id.toString() === productId);
    if (!prod) return res.status(404).json({ message: "Product not found" });

    // Update product fields
    if (productName) prod.productName = productName;
    if (productPrice) prod.productPrice = productPrice;
    if (bankSettlementPrice) prod.bankSettlementPrice = bankSettlementPrice;
    if (customerReturnPrice) prod.customerReturnPrice = customerReturnPrice;
    if (stock !== undefined) prod.stock = Number(stock);
    if (productImage) prod.productImage = productImage;

    await user.save();
    res.status(200).json({ message: "Product updated successfully", products: user.products });
  } catch (err) {
    console.error("Update product error:", err);
    res.status(500).json({ message: "Failed to update product" });
  }
});

/*
  BULK STOCK UPDATE
  Request:
    PATCH /api/bulk-update-stock/:userId
    Body: { updates: [ { productId: "...", stock: 123 }, ... ] }
  Response: { message, products }
*/
app.patch("/api/bulk-update-stock/:userId", async (req, res) => {
  const { userId } = req.params;
  const { updates } = req.body;

  if (!Array.isArray(updates)) {
    return res.status(400).json({ message: "Invalid updates payload" });
  }

  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Build a map for quick lookup
    const updatesMap = {};
    updates.forEach((u) => {
      if (u.productId && typeof u.stock !== "undefined") {
        updatesMap[u.productId] = Number(u.stock);
      }
    });

    // Apply updates
    let applied = 0;
    user.products.forEach((p) => {
      if (updatesMap.hasOwnProperty(p._id.toString())) {
        p.stock = updatesMap[p._id.toString()];
        applied += 1;
      }
    });

    await user.save();
    res.status(200).json({ message: `Bulk update applied to ${applied} product(s)`, products: user.products });
  } catch (err) {
    console.error("Bulk update error:", err);
    res.status(500).json({ message: "Failed to apply bulk update" });
  }
});

// ------------------- Start Server -------------------
const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
