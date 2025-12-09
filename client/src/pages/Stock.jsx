import React, { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import axios from "axios";

export default function Stock() {
  const storedUser = sessionStorage.getItem("user");
  const user = storedUser ? JSON.parse(storedUser) : null;
  const email = user?.email;
  const userId = user?._id;

  const [products, setProducts] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [selected, setSelected] = useState(new Set());
  const [bulkValue, setBulkValue] = useState(1);
  const [bulkMode, setBulkMode] = useState("add");
  const [processingBulk, setProcessingBulk] = useState(false);

  const [localStocks, setLocalStocks] = useState({});
  const [search, setSearch] = useState("");

  const productsPerPage = 9;
  const [currentPage, setCurrentPage] = useState(1);

  const [bulkDropdownOpen, setBulkDropdownOpen] = useState(false);

  // fetch products
  const fetchUserProducts = async () => {
    if (!email) return;
    try {
      setLoading(true);
      const res = await axios.get(`http://localhost:5000/user/${email}`);
      const list = res.data?.user?.products || [];
      setProducts(list);
      setFiltered(list);

      const map = {};
      list.forEach((p) => (map[p._id] = Number(p.stock) || 0));
      setLocalStocks(map);

      setSelected(new Set());
      setCurrentPage(1);
    } catch (err) {
      setMessage("Failed to load products");
      setTimeout(() => setMessage(""), 3000);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserProducts();
  }, [email]);

  // search
  useEffect(() => {
    const searchLower = search.toLowerCase();
    const result = products.filter(
      (p) =>
        p.productName.toLowerCase().includes(searchLower) ||
        String(p.productPrice).includes(searchLower) ||
        String(p.stock).includes(searchLower)
    );
    setFiltered(result);
    setCurrentPage(1);
  }, [search, products]);

  // pagination
  const totalPages = Math.max(1, Math.ceil(filtered.length / productsPerPage));
  const idxLast = currentPage * productsPerPage;
  const idxFirst = idxLast - productsPerPage;
  const currentProducts = filtered.slice(idxFirst, idxLast);

  const changePage = (page) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // stock updates
  const updateSingleStock = async (productId, newStock) => {
    if (!userId) return setMessage("User not found");
    setLocalStocks((s) => ({ ...s, [productId]: newStock }));
    try {
      await axios.patch(`http://localhost:5000/update-product/${userId}/${productId}`, { stock: newStock });
      await fetchUserProducts();
      setMessage("Stock updated");
      setTimeout(() => setMessage(""), 2000);
    } catch (err) {
      setMessage("Failed to update stock");
      setTimeout(() => setMessage(""), 3000);
      await fetchUserProducts();
    }
  };

  const changeStockBy = (productId, delta) => {
    const current = Number(localStocks[productId] ?? 0);
    const newStock = Math.max(0, current + delta);
    updateSingleStock(productId, newStock);
  };

  const onStockInputChange = (productId, value) => {
    const val = Number(value);
    if (!isNaN(val) && val >= 0) setLocalStocks((s) => ({ ...s, [productId]: val }));
  };

  const saveEditedStock = (productId) => {
    const newStock = Number(localStocks[productId] ?? 0);
    updateSingleStock(productId, newStock);
  };

  // toggle select
  const toggleSelect = (id) => {
    setSelected((prev) => {
      const copy = new Set(prev);
      copy.has(id) ? copy.delete(id) : copy.add(id);
      return copy;
    });
  };

  // bulk update
  const applyBulkUpdate = async () => {
    if (!userId) return setMessage("User not found");
    if (selected.size === 0) return setMessage("Select products first");

    const updates = Array.from(selected).map((id) => {
      const current = Number(localStocks[id] ?? 0);
      const val = Number(bulkValue) || 0;
      let newStock = current;
      if (bulkMode === "add") newStock = current + val;
      else if (bulkMode === "subtract") newStock = Math.max(0, current - val);
      else newStock = Math.max(0, val);
      return { productId: id, stock: newStock };
    });

    try {
      setProcessingBulk(true);
      await axios.patch(`http://localhost:5000/bulk-update-stock/${userId}`, { updates });
      await fetchUserProducts();
      setMessage("Bulk update applied");
      setSelected(new Set());
      setTimeout(() => setMessage(""), 3000);
    } catch {
      setMessage("Bulk update failed");
      setTimeout(() => setMessage(""), 3000);
    } finally {
      setProcessingBulk(false);
    }
  };

  if (!user) return <p style={{ color: "red", padding: 20 }}>Please login again.</p>;

  return (
    <div style={styles.wrapper}>
      <Sidebar />
      <main style={styles.main}>
        {/* Top Bar */}
        <div style={styles.topBar}>
          <h1 style={styles.title}>Stock</h1>
          <div style={styles.topRightControls}>
            <input
              type="text"
              placeholder="Search product..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={styles.search}
            />
            <input
              type="number"
              value={bulkValue}
              onChange={(e) => setBulkValue(e.target.value)}
              style={styles.bulkInput}
            />
            <div style={{ position: "relative" }}>
  <div
    onClick={() => setBulkDropdownOpen((prev) => !prev)}
    style={{
      padding: "8px 10px",
      borderRadius: 8,
      border: "1px solid rgba(0,150,255,0.18)",
      backgroundColor: "rgba(255,255,255,0.05)",
      color: "#e8faff",
      cursor: "pointer",
      minWidth: 100,
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
    }}
  >
    {bulkMode === "add" ? "+ Add" : bulkMode === "subtract" ? "− Subtract" : "Set"}
    <span style={{ marginLeft: 8 }}>▼</span>
  </div>

  {bulkDropdownOpen && (
    <div
      style={{
        position: "absolute",
        top: "110%",
        left: 0,
        background: "#161B22",
        border: "1px solid rgba(0,150,255,0.18)",
        borderRadius: 8,
        width: "100%",
        zIndex: 10,
        boxShadow: "0 2px 10px rgba(0,150,255,0.2)",
      }}
    >
      {["add", "subtract", "set"].map((mode) => (
        <div
          key={mode}
          onClick={() => {
            setBulkMode(mode);
            setBulkDropdownOpen(false);
          }}
          style={{
            padding: "8px 10px",
            cursor: "pointer",
            color: "#e8faff",
            background: bulkMode === mode ? "rgba(0,150,255,0.25)" : "transparent",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(0,150,255,0.15)")}
          onMouseLeave={(e) =>
            (e.currentTarget.style.background = bulkMode === mode ? "rgba(0,150,255,0.25)" : "transparent")
          }
        >
          {mode === "add" ? "+ Add" : mode === "subtract" ? "− Subtract" : "Set"}
        </div>
      ))}
    </div>
  )}
</div>
            <button
              onClick={applyBulkUpdate}
              disabled={processingBulk || selected.size === 0}
              style={{
                ...styles.addButton,
                opacity: selected.size === 0 ? 0.5 : 1,
              }}
            >
              {processingBulk ? "Applying..." : `Apply (${selected.size})`}
            </button>
          </div>
        </div>

        {message && <p style={styles.message}>{message}</p>}

        {/* Products Grid */}
        {loading ? (
          <p style={{ color: "#9bd1ff" }}>Loading...</p>
        ) : (
          <>
            <div style={styles.productsList}>
              {currentProducts.map((p) => (
                <div key={p._id} style={styles.productCard}>
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    {p.productImage ? (
                      <img
                        src={`http://localhost:5000${p.productImage}`}
                        alt={p.productName}
                        style={{ width: 80, height: 80, objectFit: "cover", borderRadius: 8 }}
                      />
                    ) : (
                      <div style={{ width: 80, height: 80, borderRadius: 8, background: "#0b1b26" }} />
                    )}

                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <p style={{ margin: "4px 0", fontWeight: 700 }}>{p.productName}</p>
                        <label style={styles.checkboxWrapper}>
  <input
    type="checkbox"
    checked={selected.has(p._id)}
    onChange={() => toggleSelect(p._id)}
    style={styles.checkbox}
  />
  <span style={{
    ...styles.checkboxCustom,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  }}>
    {selected.has(p._id) && (
      <span style={{
        width: 10,
        height: 10,
        backgroundColor: "#00ff88",
        borderRadius: 2,
      }}></span>
    )}
  </span>
</label>

                      </div>

                      <div style={{ marginTop: 4, fontSize: 13 }}>
  <p style={{ margin: "2px 0" }}>Price :  ₹{p.productPrice}</p>
  <p style={{ margin: "2px 0" }}>Stock : {localStocks[p._id] ?? 0}</p>
</div>


                      <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6 }}>
                        <button onClick={() => changeStockBy(p._id, -1)} style={styles.smallBtn}>
                          −
                        </button>

                        <input
                          type="number"
                          min={0}
                          value={localStocks[p._id] ?? 0}
                          onChange={(e) => onStockInputChange(p._id, e.target.value)}
                          style={styles.stockInput}
                        />

                        <button onClick={() => changeStockBy(p._id, +1)} style={styles.smallBtn}>
                          +
                        </button>

                        <button onClick={() => saveEditedStock(p._id)} style={styles.submitBtn}>
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 18 }}>
              <button onClick={() => changePage(currentPage - 1)} style={styles.pageBtn} disabled={currentPage === 1}>
                Prev
              </button>
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => changePage(i + 1)}
                  style={{
                    ...styles.pageBtn,
                    background: currentPage === i + 1 ? "#0096ff" : styles.pageBtn.background,
                    color: currentPage === i + 1 ? "#fff" : styles.pageBtn.color,
                  }}
                >
                  {i + 1}
                </button>
              ))}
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

        {!loading && products.length === 0 && (
          <div style={{ marginTop: 30, color: "#9fdcff" }}>No products found. Add some from Products page.</div>
        )}
      </main>
    </div>
  );
}

// Styles
const styles = {
  wrapper: { display: "flex", width: "100%", minHeight: "100vh", background: "#0D1117" },
  main: {
  marginLeft: 250,  // more space from sidebar
  width: "calc(100% - 250px)", // adjust width
  padding: 30,
  color: "#e8faff",
  background: "#161B22",
  minHeight: "100vh",
}
,
  topBar: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  title: { fontSize: 28, textShadow: "0 0 8px rgba(0,150,255,0.3)" },
  topRightControls: { display: "flex", alignItems: "center", gap: 10 },

  search: {
    padding: "10px 14px",
    width: 220,
    borderRadius: 8,
    border: "1px solid rgba(0,150,255,0.18)",
    background: "rgba(255,255,255,0.05)",
    color: "#e8faff",
  },

  bulkInput: {
    padding: "8px 10px",
    borderRadius: 8,
    border: "1px solid rgba(0,150,255,0.18)",
    background: "rgba(255,255,255,0.05)",
    color: "#e8faff",
    width: 80,
  },

  addButton: {
    background: "#0084ff",
    padding: "10px 14px",
    borderRadius: 8,
    border: "none",
    color: "#fff",
    cursor: "pointer",
    boxShadow: "0 0 8px rgba(0,150,255,0.25)",
  },

  message: { color: "#00ff88", marginBottom: 12 },

  productsList: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
    gap: 18,
  },

  productCard: {
    background: "rgba(0,0,0,0.45)",
    padding: 14,
    borderRadius: 12,
    border: "1px solid rgba(0,150,255,0.15)",
    color: "#d6f6ff",
    boxShadow: "0 0 12px rgba(0,150,255,0.08)",
    minHeight: 140,
  },

  smallBtn: {
    padding: "6px 10px",
    borderRadius: 8,
    border: "none",
    background: "rgba(255,255,255,0.03)",
    color: "#e8faff",
    cursor: "pointer",
  },

  stockInput: {
    width: 80,
    padding: "6px 8px",
    borderRadius: 8,
    border: "1px solid rgba(0,150,255,0.12)",
    background: "rgba(255,255,255,0.02)",
    color: "#e8faff",
  },

  submitBtn: {
    padding: "6px 12px",
    background: "rgba(0,150,255,0.35)",
    border: "1px solid rgba(0,150,255,0.5)",
    color: "#e8faff",
    borderRadius: 8,
    cursor: "pointer",
    fontSize: 13,
  },

  pageBtn: {
    padding: "8px 10px",
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.03)",
    borderRadius: 6,
    cursor: "pointer",
    color: "#e8faff",
  },

  // Custom checkbox
  checkboxWrapper: { position: "relative", display: "inline-block", width: 18, height: 18 },
  checkbox: { opacity: 0, width: 0, height: 0, position: "absolute" },
  checkboxCustom: {
    position: "absolute",
    top: 0,
    left: 0,
    height: 18,
    width: 18,
    backgroundColor: "rgba(0,150,255,0.15)",
    borderRadius: 4,
    border: "1px solid rgba(0,150,255,0.5)",
  },
  
};
