import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import KPI from "../components/KPI";
import axios from "axios";

export default function DashboardHome() {
  const storedUser = sessionStorage.getItem("user");
  const user = storedUser ? JSON.parse(storedUser) : null;
  const email = user?.email;

  const [totalSales, setTotalSales] = useState(0);
  const [totalProfit, setTotalProfit] = useState(0);

  useEffect(() => {
    if (!email) return;

    const fetchOrders = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/orders/${email}`);
        const orders = res.data.orders || [];

        // Total Sales: sum of totalAmount
        const sales = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
        setTotalSales(sales);

        // Total Profit: sum of (bankSettlementPrice - productPrice)
        const profit = orders.reduce(
          (sum, o) => sum + ((o.bankSettlementPrice || 0) - (o.productPrice || 0)),
          0
        );
        setTotalProfit(profit);
      } catch (err) {
        console.error("Failed to fetch orders:", err);
      }
    };

    fetchOrders();
  }, [email]);

  if (!user) return <p style={{ color: "red", padding: 20 }}>Please login again.</p>;

  return (
    <div style={styles.wrapper}>
      <Sidebar />

      <main style={styles.main}>
        <h1 style={styles.title}>Dashboard Overview</h1>

        <div style={styles.kpiGrid}>
          <KPI title="Total Sales" value={`₹${totalSales}`} />
          <KPI title="Total Profit" value={`₹${totalProfit}`} />
          <KPI title="Total Stock Value" value="₹0" />
          <KPI title="Total Returns" value="₹0" />
        </div>

        <div style={styles.graphNotice}>
          🔵 Sales & Profit Charts will load here...
        </div>
      </main>
    </div>
  );
}

const styles = {
  wrapper: {
    display: "flex",
    width: "100%",
    minHeight: "100vh",
    background: "#0D1117",
  },

  main: {
    marginLeft: 220,
    width: "100%",
    padding: 40,
    color: "#e8faff",
    background: "#111823",
  },

  title: {
    fontSize: 28,
    marginBottom: 30,
    color: "#50BFFF",
    textShadow: "0 0 10px rgba(0,150,255,0.5)",
  },

  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))",
    gap: 20,
    marginBottom: 40,
  },

  graphNotice: {
    marginTop: 40,
    padding: 60,
    textAlign: "center",
    background: "#1A2332",
    borderRadius: 14,
    color: "#80d4ff",
    border: "1px dashed rgba(80,191,255,0.4)",
    boxShadow: "0 0 10px rgba(0,150,255,0.2)",
  },
};
