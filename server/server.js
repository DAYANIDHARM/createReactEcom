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
mongoose.connect("mongodb://localhost:27017/onlinebusiness")
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.error("MongoDB connection error:", err));

// Product sub-schema
const productSchema = new mongoose.Schema({
  productName: { type: String, required: true },
  productImage: { type: String },
  productPrice: { type: String },
  bankSettlementPrice: { type: String },
  customerReturnPrice: { type: String },
  stock: { type: Number, default: 0 },
});

// User schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  products: [productSchema],
});

const User = mongoose.model("test1", userSchema);

// ------------------- Routes -------------------

// Signup
app.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: "Please fill all fields" });

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: "User already exists" });

    const newUser = new User({ name, email, password });
    await newUser.save();
    res.status(201).json({ message: "User created successfully", user: newUser });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Login
app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Please fill all fields" });

  try {
    const user = await User.findOne({ email, password });
    if (!user) return res.status(400).json({ message: "Invalid email or password" });

    res.status(200).json({ message: "Login successful", user });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Get user info
app.get("/user/:email", async (req, res) => {
  const { email } = req.params;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json({ user });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Add a new product for a user
app.post("/add-product/:email", upload.single("productImage"), async (req, res) => {
  const { email } = req.params;
  const { productName, productPrice, bankSettlementPrice, customerReturnPrice, stock } = req.body;
  const productImage = req.file ? `/uploads/${req.file.filename}` : "";

  if (!productName) return res.status(400).json({ message: "Product name is required" });

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    // Add new product
    user.products.push({
      productName,
      productImage,
      productPrice,
      bankSettlementPrice,
      customerReturnPrice,
      stock: Number(stock),
    });

    await user.save();
    res.status(201).json({ message: "Product added successfully", products: user.products });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE PRODUCT
// DELETE PRODUCT by userId
app.delete("/delete-product/:userId/:productId", async (req, res) => {
  const { userId, productId } = req.params;

  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const prodId = new mongoose.Types.ObjectId(productId); // ✅ fixed
    const originalLength = user.products.length;
    user.products = user.products.filter(p => !p._id.equals(prodId));

    if (user.products.length === originalLength) {
      return res.status(404).json({ message: "Product not found" });
    }

    await user.save();
    res.status(200).json({ message: "Product deleted successfully", products: user.products });
  } catch (err) {
    console.error("Delete error:", err);
    res.status(500).json({ message: "Failed to delete product" });
  }
});


// UPDATE PRODUCT
app.patch("/update-product/:userId/:productId", upload.single("productImage"), async (req, res) => {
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
    if (stock) prod.stock = Number(stock);
    if (productImage) prod.productImage = productImage;

    await user.save();
    res.status(200).json({ message: "Product updated successfully", products: user.products });
  } catch (err) {
    console.error("Update error:", err);
    res.status(500).json({ message: "Failed to update product" });
  }
});




// ------------------- Start Server -------------------
const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
