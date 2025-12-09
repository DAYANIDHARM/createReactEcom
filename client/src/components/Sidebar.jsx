import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

export default function Sidebar() {
  const [userName, setUserName] = useState("VEERA");
  const navigate = useNavigate();
  const location = useLocation();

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
    navigate("/");
  };

  return (
    <aside style={styles.sidebar}>
      <h2 style={styles.logo}>{userName}</h2>

      <nav style={styles.menu}>
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;

          return (
            <Link
              key={item.name}
              to={item.path}
              style={{
                ...styles.item,
                ...(isActive ? styles.activeItem : {}),
              }}
            >
              {item.name}
            </Link>
          );
        })}

        <button
          onClick={handleLogout}
          style={{
            ...styles.item,
            marginTop: 40,
            color: "#FF7070",
            background: "rgba(255, 112, 112, 0.08)",
            border: "1px solid rgba(255, 112, 112, 0.25)",
            cursor: "pointer",
          }}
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
    background: "#0D1117",
    borderRight: "1px solid rgba(0,150,255,0.25)",
    boxShadow: "0 0 15px rgba(0,150,255,0.15)",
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
    marginBottom: 45,
    letterSpacing: 3,
    textShadow: "0 0 10px rgba(80,191,255,0.6)",
    fontWeight: 700,
  },

  menu: { display: "flex", flexDirection: "column", gap: 12 },

  item: {
    color: "#d5eeff",
    textDecoration: "none",
    padding: "11px 14px",
    borderRadius: 8,
    transition: "0.25s",
    background: "rgba(0,0,0,0.2)",
    border: "1px solid rgba(0,150,255,0.15)",
    fontSize: 15,
  },

  activeItem: {
    background: "rgba(0,150,255,0.20)",
    border: "1px solid rgba(0,150,255,0.55)",
    color: "#50C8FF",
    boxShadow: "0 0 12px rgba(0,150,255,0.4)",
    fontWeight: 600,
  },
};
