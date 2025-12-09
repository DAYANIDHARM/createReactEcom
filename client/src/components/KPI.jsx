export default function KPI({ title, value }) {
  return (
    <div style={styles.card}>
      <h3 style={styles.title}>{title}</h3>
      <p style={styles.value}>{value}</p>
    </div>
  );
}

const styles = {
  card: {
    background: "rgba(0,0,0,0.45)",
    backdropFilter: "blur(14px)",
    borderRadius: 16,
    padding: 20,
    color: "#dff7ff",
    border: "1px solid rgba(0,150,255,0.25)",
    boxShadow: "0 0 25px rgba(0,150,255,0.3)",
    textAlign: "center",
    transition: "0.3s",
    cursor: "pointer",
  },
  title: { fontSize: 15, marginBottom: 8, opacity: 0.8 },
  value: { fontSize: 26, color: "#4ab8ff", textShadow: "0 0 10px rgba(0,150,255,0.5)" },
};
