import React, { useState, useEffect } from "react";
import axios from "axios";
import Sidebar from "../components/Sidebar";

export default function Order() {
  const storedUser = sessionStorage.getItem("user");
  const user = storedUser ? JSON.parse(storedUser) : null;
  const email = user?.email;

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
    customerAddress: "",
    productId: "",
    quantity: 1,
  });

  const fetchUserData = async () => {
    if (!email) return;
    try {
      const encodedEmail = encodeURIComponent(email);

      const res = await axios.get(`http://localhost:5000/api/user/${encodedEmail}`);
      const serverUser = res.data?.user;
      if (serverUser) {
        setProducts(serverUser.products || []);
        setOrders(serverUser.orders || []);
        sessionStorage.setItem("user", JSON.stringify(serverUser));
      }
    } catch (err) {
      console.error("Failed to fetch user data:", err);
    }
  };

  useEffect(() => {
    fetchUserData();
  }, [email]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const selectedProduct = products.find((p) => p._id === form.productId);
    if (!selectedProduct) return alert("Select a valid product");

    if (form.quantity > selectedProduct.stock) {
      return alert(`Only ${selectedProduct.stock} items in stock`);
    }

    try {
      const orderData = {
        ...form,
        quantity: Number(form.quantity),
        productName: selectedProduct.productName,
        price: Number(selectedProduct.productPrice),
        totalAmount: Number(selectedProduct.productPrice) * Number(form.quantity),
        bankSettlementPrice: Number(selectedProduct.bankSettlementPrice),
        date: new Date(),
      };

      const encodedEmail = encodeURIComponent(email);
      const res = await axios.post(
        `http://localhost:5000/api/user/${encodedEmail}/orders`,
        orderData
      );

      setOrders([...orders, res.data.order]);
      alert("Order added successfully!");

      setForm({
        customerName: "",
        customerPhone: "",
        customerAddress: "",
        productId: "",
        quantity: 1,
      });

      fetchUserData();
    } catch (err) {
      console.error("Add order error:", err.response?.data || err);
      alert(err.response?.data?.message || "Failed to add order");
    }
  };

  if (!user) return <p style={{ color: "red", padding: 20 }}>Please login again.</p>;

  const selectedProduct = products.find((p) => p._id === form.productId);

  return (
    <div style={styles.wrapper}>
      <Sidebar />
      <main style={styles.main}>
        <div style={styles.topBar}>
          <h1 style={styles.title}>Orders</h1>
        </div>

        {/* Order Form */}
        <form onSubmit={handleSubmit} style={styles.cardGrid}>
          <input
            name="customerName"
            value={form.customerName}
            onChange={handleChange}
            placeholder="Customer Name"
            style={styles.input}
          />
          <input
            name="customerPhone"
            value={form.customerPhone}
            onChange={handleChange}
            placeholder="Phone Number"
            style={styles.input}
          />
          <textarea
            name="customerAddress"
            value={form.customerAddress}
            onChange={handleChange}
            placeholder="Address"
            style={{ ...styles.input, height: 80, resize: "none" }}
          />

          {/* Product Dropdown */}
          <select
            name="productId"
            value={form.productId}
            onChange={handleChange}
            style={styles.input}
          >
            <option value="">Select Product</option>
            {products.map((p) => (
              <option key={p._id} value={p._id}>
                {p.productName} (₹{p.productPrice})
              </option>
            ))}
          </select>

          {/* Display Bank Settlement Price */}
          {selectedProduct && (
            <input
              type="text"
              value={`Bank Price: ₹${selectedProduct.bankSettlementPrice}`}
              disabled
              style={{ ...styles.input, background: "#222", color: "#76C8FF" }}
            />
          )}

          <input
            type="number"
            min="1"
            max={selectedProduct?.stock || 1000}
            name="quantity"
            value={form.quantity}
            onChange={handleChange}
            style={styles.input}
          />

          <button
            style={styles.submitBtn}
            disabled={!form.productId || !form.customerName}
          >
            Add Order
          </button>
        </form>

        {/* Orders Table */}
        <h3 style={styles.subtitle}>All Orders</h3>
        <div style={styles.card}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ color: "#76C8FF" }}>
                <th style={styles.th}>Customer</th>
                <th style={styles.th}>Product</th>
                <th style={styles.th}>Qty</th>
                <th style={styles.th}>Total</th>
                <th style={styles.th}>Bank Price</th>
                <th style={styles.th}>Date</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o, i) => (
                <tr key={i} style={{ borderTop: "1px solid rgba(0,150,255,0.22)" }}>
                  <td style={styles.td}>{o.customerName}</td>
                  <td style={styles.td}>{o.productName}</td>
                  <td style={styles.td}>{o.quantity}</td>
                  <td style={styles.td}>₹{o.totalAmount}</td>
                  <td style={styles.td}>₹{o.bankSettlementPrice}</td>
                  <td style={styles.td}>{new Date(o.date).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

// Styles (same as your old Order.jsx)
const styles = {
  wrapper: { display: "flex", width: "100%", minHeight: "100vh", background: "#0D1117" },
  main: {
    marginLeft: 250,
    width: "calc(100% - 250px)",
    padding: 30,
    color: "#e8faff",
    background: "#161B22",
    minHeight: "100vh",
  },
  topBar: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  title: { fontSize: 28, textShadow: "0 0 8px rgba(0,150,255,0.3)" },
  subtitle: { fontSize: 22, fontWeight: 600, marginBottom: 15, color: "#50BFFF", textShadow: "0 0 6px rgba(80,191,255,0.5)" },
  cardGrid: {
    background: "#111823",
    padding: 25,
    borderRadius: 14,
    border: "1px solid rgba(0,150,255,0.35)",
    boxShadow: "0 0 15px rgba(0,150,255,0.20)",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(250px,1fr))",
    gap: 18,
    marginBottom: 40,
  },
  input: {
    padding: "12px",
    borderRadius: 10,
    background: "#0D1117",
    border: "1px solid rgba(0,150,255,0.40)",
    color: "#E8FAFF",
    outline: "none",
    fontSize: 14,
    boxShadow: "0 0 8px rgba(0,150,255,0.15)",
  },
  submitBtn: {
    background: "#0096FF",
    color: "#fff",
    padding: "12px",
    borderRadius: 10,
    border: "1px solid rgba(0,150,255,0.4)",
    cursor: "pointer",
    fontWeight: "bold",
    transition: "0.25s",
    boxShadow: "0 0 10px rgba(0,150,255,0.45)",
  },
  card: {
    background: "#111823",
    padding: 25,
    borderRadius: 14,
    border: "1px solid rgba(0,150,255,0.35)",
    boxShadow: "0 0 15px rgba(0,150,255,0.20)",
  },
  th: { padding: "12px", textAlign: "left", fontSize: 15, fontWeight: 600 },
  td: { padding: "12px", fontSize: 14, color: "#dcefff" },
};
