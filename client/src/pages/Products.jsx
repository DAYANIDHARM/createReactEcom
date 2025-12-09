import React, { useEffect, useRef, useState } from "react";
import Sidebar from "../components/Sidebar";
import axios from "axios";

export default function Products() {
  const storedUser = sessionStorage.getItem("user");
  const user = storedUser ? JSON.parse(storedUser) : null;
  const email = user?.email;

  const fileInputRef = useRef(null);

  // Data states
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  // Form states
  const [form, setForm] = useState({
    productName: "",
    productImage: null,
    productPrice: "",
    bankSettlementPrice: "",
    customerReturnPrice: "",
    stock: "",
  });
  const [formMode, setFormMode] = useState("add"); // "add" | "update"
  const [updateId, setUpdateId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [hoverSubmitBtn, setHoverSubmitBtn] = useState(false);

  // Delete states
  const [showDeletePopup, setShowDeletePopup] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  // Hover states for product action buttons (prevent sticky issues)
  const [hoveredDeleteId, setHoveredDeleteId] = useState(null);
  const [hoveredUpdateId, setHoveredUpdateId] = useState(null);

  // Search + pagination
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 10;

  // ---------- Fetch products from backend (Option A) ----------
  const fetchUserProducts = async () => {
    if (!email) return;
    try {
      setLoading(true);
      const res = await axios.get(`http://localhost:5000/user/${email}`);
      const serverUser = res.data?.user;
      const list = serverUser?.products || [];
      setProducts(list);
      setFilteredProducts(list);
      setCurrentPage(1);
      // update sessionStorage to keep things consistent
      const updatedUser = { ...serverUser };
      sessionStorage.setItem("user", JSON.stringify(updatedUser));
    } catch (err) {
      console.error("Fetch error:", err);
      setMessage(err.response?.data?.message || "Failed to load products");
      setTimeout(() => setMessage(""), 3000);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [email]);

  // ---------- Search (debounced) ----------
  useEffect(() => {
    const t = setTimeout(() => {
      if (!searchTerm) {
        setFilteredProducts(products);
      } else {
        const term = searchTerm.toLowerCase();
        setFilteredProducts(
          products.filter((p) => {
            const name = (p.productName || "").toLowerCase();
            const price = String(p.productPrice || "");
            const stock = String(p.stock || "");
            return (
              name.includes(term) ||
              price.includes(term) ||
              stock.includes(term)
            );
          })
        );
        setCurrentPage(1); // reset to first page on new search
      }
    }, 300);
    return () => clearTimeout(t);
  }, [searchTerm, products]);

  // ---------- Pagination helpers ----------
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / productsPerPage));
  const indexOfLastProduct = currentPage * productsPerPage;
  const indexOfFirstProduct = indexOfLastProduct - productsPerPage;
  const currentProducts = filteredProducts.slice(indexOfFirstProduct, indexOfLastProduct);

  const changePage = (page) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ---------- Form handlers ----------
  const handleChange = (e) => {
    if (e.target.name === "productImage") {
      setForm({ ...form, productImage: e.target.files[0] });
    } else {
      setForm({ ...form, [e.target.name]: e.target.value });
    }
  };

  // Toggle open add form (closes if already open in add mode)
  const openAddForm = () => {
    if (showForm && formMode === "add") {
      setShowForm(false);
      return;
    }
    setFormMode("add");
    setUpdateId(null);
    setForm({
      productName: "",
      productImage: null,
      productPrice: "",
      bankSettlementPrice: "",
      customerReturnPrice: "",
      stock: "",
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openUpdateForm = (product) => {
    setFormMode("update");
    setUpdateId(product._id);
    setForm({
      productName: product.productName || "",
      productImage: null,
      productPrice: product.productPrice || "",
      bankSettlementPrice: product.bankSettlementPrice || "",
      customerReturnPrice: product.customerReturnPrice || "",
      stock: product.stock || "",
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      setMessage("User email not found! Please login again.");
      return;
    }

    // validation simple
    if (!form.productName || !form.productPrice) {
      setMessage("Please fill required fields.");
      setTimeout(() => setMessage(""), 2500);
      return;
    }

    const formData = new FormData();
    formData.append("productName", form.productName);
    if (form.productImage) formData.append("productImage", form.productImage);
    formData.append("productPrice", form.productPrice);
    formData.append("bankSettlementPrice", form.bankSettlementPrice);
    formData.append("customerReturnPrice", form.customerReturnPrice);
    formData.append("stock", form.stock);

    try {
      let res;
      if (formMode === "add") {
        res = await axios.post(`http://localhost:5000/add-product/${email}`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } else {
        res = await axios.patch(
          `http://localhost:5000/update-product/${user._id}/${updateId}`,
          formData,
          { headers: { "Content-Type": "multipart/form-data" } }
        );
      }

      // refresh from server to keep consistent
      await fetchUserProducts();

      setMessage(res.data?.message || (formMode === "add" ? "Added" : "Updated"));
      setTimeout(() => setMessage(""), 3000);

      setShowForm(false);
      setUpdateId(null);
      setForm({
        productName: "",
        productImage: null,
        productPrice: "",
        bankSettlementPrice: "",
        customerReturnPrice: "",
        stock: "",
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      console.error("Submit error:", err);
      setMessage(err.response?.data?.message || "Failed to submit product");
      setTimeout(() => setMessage(""), 3000);
    }
  };

  // ---------- Delete handlers ----------
  const openDeletePopup = (id) => {
    setDeleteId(id);
    setShowDeletePopup(true);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      const res = await axios.delete(`http://localhost:5000/delete-product/${user._id}/${deleteId}`);
      // refresh list
      await fetchUserProducts();
      setMessage(res.data?.message || "Deleted");
      setTimeout(() => setMessage(""), 3000);
      setShowDeletePopup(false);
      setDeleteId(null);
    } catch (err) {
      console.error("Delete error:", err);
      setMessage(err.response?.data?.message || "Failed to delete product");
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const cancelDelete = () => {
    setShowDeletePopup(false);
    setDeleteId(null);
  };

  // ---------- image preview close handler ----------
  const clearSelectedImage = () => {
    setForm({ ...form, productImage: null });
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  if (!user) {
    return <p style={{ color: "red", padding: 20 }}>User not found. Please login again.</p>;
  }

  // ---------- Render ----------
  return (
    <div style={styles.wrapper}>
      <Sidebar />
      <main style={styles.main}>
        <div style={{ ...styles.topBar, gap: 12 }}>
          <h1 style={styles.title}>Products</h1>

          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12 }}>
            {/* SMALL Search Bar */}
            <input
              type="text"
              placeholder="Search name, price or stock..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: 320,
                padding: "10px 14px",
                borderRadius: 10,
                border: "1px solid rgba(0,150,255,0.35)",
                fontSize: 14,
                outline: "none",
                background: "rgba(255,255,255,0.04)",
                color: "#e8faff",
              }}
            />

            <button
              style={styles.addButton}
              onMouseEnter={(e) => Object.assign(e.target.style, styles.addButtonHover)}
              onMouseLeave={(e) => Object.assign(e.target.style, styles.addButton)}
              onClick={openAddForm}
            >
              {showForm && formMode === "add" ? "Close" : "Add Product"}
            </button>
          </div>
        </div>

        {message && <p style={styles.message}>{message}</p>}

        {/* Form */}
        {showForm && (
          <div style={styles.formCard}>
            <h2 style={styles.formTitle}>
              {formMode === "add" ? "Add New Product" : "Please Update Product Information"}
            </h2>

            <form style={styles.form} onSubmit={handleSubmit}>
              <input
                name="productName"
                placeholder="Product Name"
                value={form.productName}
                onChange={handleChange}
                required
                style={styles.input}
              />

              <label
                style={styles.fileUploadBox}
                onMouseEnter={(e) => Object.assign(e.target.style, styles.fileUploadBoxHover)}
                onMouseLeave={(e) => Object.assign(e.target.style, styles.fileUploadBox)}
              >
                <span style={styles.fileUploadText}>
                  {form.productImage ? form.productImage.name : "Choose Product Image (optional)"}
                </span>
                <input
                  type="file"
                  name="productImage"
                  onChange={handleChange}
                  ref={fileInputRef}
                  style={{ display: "none" }}
                  required={formMode === "add" && !form.productImage}
                />
              </label>

              {form.productImage && (
                <div style={{ position: "relative", display: "inline-block", marginTop: 6 }}>
                  <img
                    src={URL.createObjectURL(form.productImage)}
                    alt="preview"
                    style={{ width: 80, height: 80, objectFit: "cover", borderRadius: 8 }}
                  />
                  {/* blue glowing close circle positioned slightly outside top-right */}
                  <button
                    type="button"
                    onClick={clearSelectedImage}
                    aria-label="Remove selected image"
                    style={{
                      position: "absolute",
                      top: -8,
                      right: -8,
                      background: "#0084ff",
                      color: "#fff",
                      borderRadius: "50%",
                      width: 24,
                      height: 24,
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      cursor: "pointer",
                      fontWeight: "bold",
                      fontSize: 14,
                      boxShadow: "0 0 8px #00e6ff, 0 0 12px #00e6ff",
                      border: "none",
                      padding: 0,
                    }}
                  >
                    ×
                  </button>
                </div>
              )}

              <input
                name="productPrice"
                placeholder="Product Price"
                value={form.productPrice}
                onChange={handleChange}
                required
                style={styles.input}
              />
              <input
                name="bankSettlementPrice"
                placeholder="Bank Settlement Price"
                value={form.bankSettlementPrice}
                onChange={handleChange}
                style={styles.input}
              />
              <input
                name="customerReturnPrice"
                placeholder="Customer Return Price"
                value={form.customerReturnPrice}
                onChange={handleChange}
                style={styles.input}
              />
              <input
                name="stock"
                type="number"
                placeholder="Stock"
                value={form.stock}
                onChange={handleChange}
                required
                style={styles.input}
              />

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="submit"
                  style={{
                    ...styles.submitBtn,
                    ...(hoverSubmitBtn ? styles.submitBtnHover : {}),
                    flex: 1,
                  }}
                  onMouseEnter={() => setHoverSubmitBtn(true)}
                  onMouseLeave={() => setHoverSubmitBtn(false)}
                >
                  {formMode === "add" ? "Add Product" : "Update Product"}
                </button>

                <button
                  type="button"
                  style={{
                    ...styles.cancelBtn,
                    background: "#444",
                    border: "1px solid rgba(255,255,255,0.06)",
                    color: "#fff",
                    flex: 1,
                  }}
                  onClick={() => {
                    setShowForm(false);
                    setUpdateId(null);
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Products grid or skeleton */}
        {loading ? (
          <div style={styles.productsList}>
            {Array.from({ length: productsPerPage }).map((_, i) => (
              <div key={i} style={styles.skeletonCard}>
                <div style={styles.skelImage} />
                <div style={styles.skelLine} />
                <div style={styles.skelLineShort} />
                <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
                  <div style={styles.skelBtn} />
                  <div style={styles.skelBtn} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div style={styles.productsList}>
              {currentProducts.map((p) => (
                <div key={p._id} style={styles.productCard}>
                  {p.productImage && (
                    <img
                      src={`http://localhost:5000${p.productImage}`}
                      alt={p.productName}
                      style={{ width: 80, height: 80, objectFit: "cover", borderRadius: 8 }}
                    />
                  )}

                  <p style={{ margin: "6px 0 2px" }}><strong>{p.productName}</strong></p>
                  <p style={{ margin: "2px 0" }}>Price: ₹{p.productPrice}</p>
                  <p style={{ margin: "2px 0" }}>Bank: ₹{p.bankSettlementPrice}</p>
                  <p style={{ margin: "2px 0" }}>Return: ₹{p.customerReturnPrice}</p>
                  <p style={{ margin: "2px 0 8px" }}>Stock: {p.stock}</p>

                  <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                    <button
                      style={{
                        ...styles.deleteBtn,
                        flex: 1,
                        transform: hoveredDeleteId === p._id ? "scale(1.03)" : "scale(1)",
                        background: hoveredDeleteId === p._id ? "rgba(255,0,0,0.55)" : "rgba(255,0,0,0.3)",
                      }}
                      onMouseEnter={() => setHoveredDeleteId(p._id)}
                      onMouseLeave={() => setHoveredDeleteId(null)}
                      onClick={() => openDeletePopup(p._id)}
                    >
                      Delete
                    </button>

                    <button
                      style={{
                        ...styles.updateBtn,
                        flex: 1,
                        transform: hoveredUpdateId === p._id ? "scale(1.03)" : "scale(1)",
                        background: hoveredUpdateId === p._id ? "#00e676" : "#00c853",
                      }}
                      onMouseEnter={() => setHoveredUpdateId(p._id)}
                      onMouseLeave={() => setHoveredUpdateId(null)}
                      onClick={() => openUpdateForm(p)}
                    >
                      Update
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination controls */}
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 8, marginTop: 18 }}>
              <button
                onClick={() => changePage(currentPage - 1)}
                style={styles.pageBtn}
                disabled={currentPage === 1}
              >
                Prev
              </button>

              {Array.from({ length: totalPages }).map((_, i) => {
                const pageNum = i + 1;
                if (totalPages > 9) {
                  if (
                    pageNum === 1 ||
                    pageNum === totalPages ||
                    (pageNum >= currentPage - 2 && pageNum <= currentPage + 2)
                  ) {
                    return (
                      <button
                        key={pageNum}
                        onClick={() => changePage(pageNum)}
                        style={{
                          ...styles.pageBtn,
                          background: pageNum === currentPage ? "#0096ff" : styles.pageBtn.background,
                          color: pageNum === currentPage ? "#fff" : styles.pageBtn.color,
                        }}
                      >
                        {pageNum}
                      </button>
                    );
                  }
                  if (pageNum === currentPage - 3 || pageNum === currentPage + 3) {
                    return <span key={pageNum} style={{ color: "#9fbfdc", padding: "0 6px" }}>...</span>;
                  }
                  return null;
                } else {
                  return (
                    <button
                      key={pageNum}
                      onClick={() => changePage(pageNum)}
                      style={{
                        ...styles.pageBtn,
                        background: pageNum === currentPage ? "#0096ff" : styles.pageBtn.background,
                        color: pageNum === currentPage ? "#fff" : styles.pageBtn.color,
                      }}
                    >
                      {pageNum}
                    </button>
                  );
                }
              })}

              <button
                onClick={() => changePage(currentPage + 1)}
                style={styles.pageBtn}
                disabled={currentPage === totalPages}
              >
                Next
              </button>
            </div>
          </>
        )}

        {/* Delete confirmation popup */}
        {showDeletePopup && (
          <div style={styles.popupOverlay}>
            <div style={styles.popupBox}>
              <h3 style={{ marginBottom: 10 }}>Are you sure?</h3>
              <p style={{ marginBottom: 20 }}>Do you want to delete this product?</p>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <button style={styles.okBtn} onClick={confirmDelete}>
                  OK
                </button>
                <button style={styles.cancelBtn} onClick={cancelDelete}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

/* ---------------- Styles (kept inline like your project) ---------------- */
const styles = {
  wrapper: { display: "flex", width: "100%", minHeight: "100vh", background: "#020a13" },
  main: { marginLeft: 240, width: "100%", padding: 30, color: "#e8faff" },
  topBar: { display: "flex", alignItems: "center", gap: 12, marginBottom: 20 },
  title: { fontSize: 32, textShadow: "0 0 15px rgba(0,150,255,0.6)" },

  addButton: {
    background: "#0084ff",
    padding: "10px 18px",
    borderRadius: 10,
    border: "none",
    color: "#fff",
    fontSize: 14,
    cursor: "pointer",
    transition: "0.18s ease",
    boxShadow: "0 0 8px rgba(0,150,255,0.35)",
  },
  addButtonHover: { background: "#0094ff", boxShadow: "0 0 12px rgba(0,150,255,0.7)", transform: "scale(1.02)" },

  message: { color: "#00ff88", marginBottom: 15, fontSize: 15 },

  formCard: {
    background: "rgba(0,0,0,0.45)",
    padding: 18,
    borderRadius: 12,
    border: "1px solid rgba(0,150,255,0.20)",
    boxShadow: "0 0 16px rgba(0,150,255,0.18)",
    marginBottom: 18,
  },
  formTitle: { fontSize: 20, marginBottom: 12, color: "#aee8ff" },
  form: { display: "flex", flexDirection: "column", gap: 10 },
  input: {
    padding: 10,
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(0,150,255,0.18)",
    borderRadius: 8,
    color: "#e8faff",
    fontSize: 14,
    outline: "none",
  },
  fileUploadBox: {
    background: "rgba(0,20,40,0.6)",
    border: "1px solid rgba(0,150,255,0.25)",
    padding: "10px 12px",
    borderRadius: 8,
    cursor: "pointer",
    color: "#9fdcff",
    fontSize: 14,
    transition: "0.15s ease",
    width: 260,
  },
  fileUploadText: { pointerEvents: "none" },
  fileUploadBoxHover: {
    border: "1px solid rgba(0,150,255,0.9)",
    boxShadow: "0 0 10px rgba(0,150,255,0.15)",
  },

  submitBtn: {
    padding: "10px",
    background: "rgba(0,150,255,0.35)",
    border: "1px solid rgba(0,150,255,0.6)",
    color: "#e8faff",
    fontSize: 15,
    borderRadius: 8,
    cursor: "pointer",
    transition: "0.18s",
  },
  submitBtnHover: {
    background: "rgba(0,150,255,0.55)",
    transform: "scale(1.03)",
    boxShadow: "0 0 10px rgba(0,150,255,0.16)",
  },
  cancelBtn: {
    padding: "10px",
    background: "gray",
    color: "#fff",
    borderRadius: 8,
    border: "none",
    cursor: "pointer",
  },

  productsList: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
    gap: 18,
  },
  productCard: {
    background: "rgba(0,0,0,0.45)",
    padding: 12,
    borderRadius: 10,
    border: "1px solid rgba(0,150,255,0.15)",
    color: "#d6f6ff",
    boxShadow: "0 0 12px rgba(0,150,255,0.15)",
    minHeight: 160,
  },

  // update button style (same sizing as delete)
  updateBtn: {
    padding: "8px 10px",
    background: "#00c853",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    cursor: "pointer",
    fontSize: 14,
    transition: "0.12s ease",
  },

  deleteBtn: {
    padding: "8px 10px",
    background: "rgba(255,0,0,0.3)",
    border: "1px solid rgba(255,50,50,0.6)",
    borderRadius: 8,
    color: "#ffb3b3",
    cursor: "pointer",
    fontSize: 14,
    transition: "0.12s ease",
  },

  // skeleton styles (glowing blue that matches theme)
  skeletonCard: {
    background: "linear-gradient(135deg, rgba(0,12,20,0.6), rgba(0,12,20,0.4))",
    padding: 12,
    borderRadius: 10,
    border: "1px solid rgba(0,150,255,0.06)",
    minHeight: 140,
    display: "flex",
    flexDirection: "column",
    gap: 8,
    boxShadow: "0 0 18px rgba(0,150,255,0.06)",
    position: "relative",
    overflow: "hidden",
  },
  skelImage: {
    width: 80,
    height: 80,
    background: "linear-gradient(90deg, rgba(0,90,160,0.14), rgba(0,150,255,0.08), rgba(0,90,160,0.14))",
    borderRadius: 8,
    boxShadow: "0 0 12px rgba(0,150,255,0.06)",
  },
  skelLine: {
    height: 12,
    background: "linear-gradient(90deg, rgba(0,120,210,0.06), rgba(0,150,255,0.04))",
    borderRadius: 6,
    width: "80%",
  },
  skelLineShort: {
    height: 12,
    background: "linear-gradient(90deg, rgba(0,120,210,0.06), rgba(0,150,255,0.04))",
    borderRadius: 6,
    width: "40%",
  },
  skelBtn: {
    width: 80,
    height: 32,
    background: "linear-gradient(90deg, rgba(0,120,210,0.05), rgba(0,150,255,0.03))",
    borderRadius: 6,
  },

  // popup
  popupOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    background: "rgba(0,0,0,0.6)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 9999,
  },
  popupBox: {
    background: "#04121f",
    padding: 20,
    width: 340,
    borderRadius: 10,
    border: "1px solid rgba(0,150,255,0.18)",
    textAlign: "center",
    color: "#d6f6ff",
  },
  okBtn: {
    padding: "8px 14px",
    background: "#0084ff",
    color: "#fff",
    borderRadius: 8,
    border: "none",
    cursor: "pointer",
    flex: 1,
  },

  // pagination
  pageBtn: {
    padding: "8px 10px",
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.03)",
    borderRadius: 6,
    cursor: "pointer",
    color: "#e8faff",
  },
};
