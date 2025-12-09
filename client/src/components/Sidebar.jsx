import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function Sidebar() {
  const [userName, setUserName] = useState("VEERA");
  const navigate = useNavigate();

  useEffect(() => {
    const storedUser = sessionStorage.getItem("user");
    if (storedUser) {
      const user = JSON.parse(storedUser);
      setUserName(user.name || "VEERA");
    }
  }, []);

  const menuItems = [
    { name: "Dashboard", path: "/dashboard" },
    { name: "Products", path: "/products" },
    { name: "Stock", path: "/stock" },
    { name: "Orders", path: "/orders" },
    { name: "Profit", path: "/profit" },
    { name: "Reports", path: "/reports" },
  ];

  const handleLogout = () => {
    sessionStorage.removeItem("user");
    navigate("/"); // redirect to login
  };

  return (
    <aside style={styles.sidebar}>
      <h2 style={styles.logo}>{userName}</h2>
      <nav style={styles.menu}>
        {menuItems.map((item) => (
          <Link key={item.name} to={item.path} style={styles.item}>
            {item.name}
          </Link>
        ))}
        <button
          onClick={handleLogout}
          style={{ ...styles.item, marginTop: "40px", color: "#FF7070", background: "rgba(255, 112, 112, 0.1)", border: "none", cursor: "pointer" }}
        >
          Logout
        </button>
      </nav>
    </aside>
  );
}

const styles = {
  sidebar: {
    width: 220,
    height: "100vh",
    background: "rgba(0,0,0,0.45)",
    backdropFilter: "blur(8px)",
    boxShadow: "0 0 15px rgba(0,150,255,0.2)",
    borderRight: "1px solid rgba(0,150,255,0.15)",
    padding: "30px 15px",
    position: "fixed",
    top: 0,
    left: 0,
    display: "flex",
    flexDirection: "column",
    zIndex: 100,
  },
  logo: {
    color: "#50BFFF",
    fontSize: 24,
    textAlign: "center",
    marginBottom: 50,
    letterSpacing: 4,
    textShadow: "0 0 10px rgba(80,191,255,0.6)",
  },
  menu: { display: "flex", flexDirection: "column", gap: 12 },
  item: {
    color: "#d5eeff",
    textDecoration: "none",
    padding: "10px 12px",
    borderRadius: 6,
    transition: "0.25s",
    background: "transparent",
    border: "1px solid transparent",
    textAlign: "left",
  },
};
