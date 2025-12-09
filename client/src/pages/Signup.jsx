import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import LiquidEther from "../components/LiquidEther";
import axios from "axios"; // ✅ Import Axios

export default function Signup() {
  const [input, setInput] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function handleChange(e) {
    setInput({ ...input, [e.target.name]: e.target.value });
  }

  // ✅ Updated to call backend
  async function handleSignup(e) {
    e.preventDefault();

    if (!input.name || !input.email || !input.password) {
      setError("Please fill all fields");
      return;
    }

    try {
      const response = await axios.post("http://localhost:5000/api/signup", input);
      alert(response.data.message); // show success message
      navigate("/"); // redirect to login
    } catch (err) {
      setError(err.response?.data?.message || "Signup failed");
    }
  }

  useEffect(() => {
    if (error) {
      const t = setTimeout(() => setError(""), 3000);
      return () => clearTimeout(t);
    }
  }, [error]);

  return (
    <div style={styles.wrapper}>
      <div style={styles.bgWrap}>
        <LiquidEther />
      </div>

      <div style={styles.pageWrap}>
        <div style={styles.card}>
          <h2 style={styles.title}>SIGN UP</h2>

          {error && <div style={styles.errorBox}>{error}</div>}

          <form onSubmit={handleSignup}>
            <label style={styles.label}>Name</label>
            <input
              style={styles.input}
              name="name"
              placeholder="Enter your name"
              value={input.name}
              onChange={handleChange}
            />

            <label style={styles.label}>Email</label>
            <input
              style={styles.input}
              name="email"
              type="email"
              placeholder="Enter email"
              value={input.email}
              onChange={handleChange}
            />

            <label style={styles.label}>Password</label>
            <input
              style={styles.input}
              name="password"
              type="password"
              placeholder="Enter password"
              value={input.password}
              onChange={handleChange}
            />

            <button style={styles.button} type="submit">
              Sign Up
            </button>
          </form>

          <div style={styles.create}>
            Already have an account?{" "}
            <Link to="/" style={styles.createLink}>
              Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}


// ⭐ Perfect black background + centered card + responsive inputs
const styles = {
  wrapper: {
    width: "100%",
    minHeight: "100vh",
    position: "relative",
    overflow: "hidden",

    display: "flex",
    justifyContent: "center",
    alignItems: "center",

    backgroundColor: "#000", // ⭐ BLACK FIXED
  },

  // Background stays behind
  bgWrap: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    zIndex: 1,
    pointerEvents: "none",
  },

  // Centers the card & makes it stable
  pageWrap: {
    width: "100%",
    maxWidth: "420px",
    padding: "20px",
    zIndex: 2,
    position: "relative",
  },

  // Improved container size + spacing
  card: {
  width: "100%",
  maxWidth: "460px",       // ⭐ Wider and balanced
  padding: "45px 38px",    // ⭐ Correct spacing
  borderRadius: "22px",
  background: "rgba(0,0,0,0.55)",
  backdropFilter: "blur(25px)",
  color: "#fff",
  margin: "0 auto",
  boxShadow:
    "0 0 40px rgba(0,150,255,0.25), inset 0 0 25px rgba(0,150,255,0.18)",
}
,

  title: {
    textAlign: "center",
    fontSize: "30px",
    marginBottom: "22px",
  },

  label: {
    marginBottom: "6px",
    display: "block",
    fontSize: "15px",
  },

  input: {
  display: "block",
  width: "100%",              // ⭐ Full width
  boxSizing: "border-box",    // ⭐ Stops shrinking due to padding
  padding: "15px 18px",
  marginBottom: "20px",
  borderRadius: "12px",
  background: "rgba(255,255,255,0.12)",
  border: "1px solid rgba(255,255,255,0.25)",
  color: "#fff",
  fontSize: "16px",
  outline: "none",
}
,

  button: {
    width: "100%",
    padding: "14px",
    borderRadius: "12px",
    marginTop: "5px",
    background: "linear-gradient(45deg, #00a6ff, #005dff)",
    color: "#fff",
    fontSize: "18px",
    cursor: "pointer",
    border: "none",
    boxShadow: "0 8px 22px rgba(0,120,255,0.35)",
  },

  errorBox: {
    background: "rgba(255,0,0,0.18)",
    padding: "12px",
    borderRadius: "10px",
    marginBottom: "15px",
    color: "#ffdddd",
  },

  create: {
    textAlign: "center",
    marginTop: "18px",
    fontSize: "15px",
  },

  createLink: {
    color: "#67d4ff",
    fontWeight: "600",
  },
};
