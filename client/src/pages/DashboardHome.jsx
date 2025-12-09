import Sidebar from "../components/Sidebar";
import KPI from "../components/KPI";

export default function DashboardHome() {
  return (
    <div style={styles.wrapper}>
      <Sidebar />
      <main style={styles.main}>
        <h1 style={styles.title}>Dashboard Overview</h1>

        <div style={styles.kpiGrid}>
          <KPI title="Total Sales" value="₹0" />
          <KPI title="Total Profit" value="₹0" />
          <KPI title="Total Stock Value" value="₹0" />
          <KPI title="Total Returns" value="₹0" />
        </div>

        <div style={styles.graphNotice}>🔵 Sales & Profit Charts will load here...</div>
      </main>
    </div>
  );
}

const styles = {
  // Use a slightly lighter dark background for the whole wrapper
  wrapper: { display: "flex", width: "100%", minHeight: "100vh", background: "#0D1117" }, 
  // Distinct background for the main content area
  main: { marginLeft: 220, width: "100%", padding: 40, color: "#e8faff", background: "#161B22" }, 
  title: { fontSize: 28, marginBottom: 30, textShadow: "0 0 10px rgba(0,150,255,0.3)" }, // Slightly smaller title and softer shadow
  kpiGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 20, marginBottom: 40 },
  graphNotice: {
    marginTop: 40,
    padding: 60, // Increased padding
    textAlign: "center",
    background: "#1F2937", // Lighter background for the graph area
    borderRadius: 12,
    color: "#80d4ff",
    border: "1px dashed rgba(50, 200, 255, 0.4)", // Dashed border for placeholder
  },
};