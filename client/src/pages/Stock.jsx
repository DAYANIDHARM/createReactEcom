import Sidebar from "../components/Sidebar";

export default function Stock() {
  return (
    <div style={styles.wrapper}>
      <Sidebar />
      <div style={styles.main}>
        <h1 style={styles.title}>Stock</h1>
        <p style={styles.text}>Manage your stock and inventory here.</p>
        <div style={styles.box}>
          🔵 Stock table or inventory data will appear here.
        </div>
      </div>
    </div>
  );
}

const styles = {
  wrapper: { display: "flex", width: "100%", minHeight: "100vh", background: "#020a13" },
  main: { marginLeft: "240px", width: "100%", padding: "30px", color: "#e8faff" },
  title: { fontSize: "32px", marginBottom: "20px", textShadow: "0 0 15px rgba(0,150,255,0.6)" },
  text: { marginBottom: "20px" },
  box: {
    background: "rgba(0,0,0,0.45)",
    borderRadius: "16px",
    padding: "20px",
    color: "#80d4ff",
    border: "1px solid rgba(0,150,255,0.25)",
    textAlign: "center",
  },
};
