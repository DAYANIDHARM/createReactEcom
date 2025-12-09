import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import WavesBackground from "../components/WavesBackground";
import axios from "axios";

export default function Login() {
  const [input, setInput] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function handleChange(e) {
    setInput({ ...input, [e.target.name]: e.target.value });
  }

  async function handleLogin() {
    if (!input.email || !input.password) {
      setError("Please fill all fields");
      return;
    }

    try {
      const response = await axios.post("http://localhost:5000/api/login", input);
      const user = response.data.user;

      if (!user) {
        setError("User not found");
        return;
      }

      // ✅ Store full user object in sessionStorage
      sessionStorage.setItem("user", JSON.stringify(user));

      // Navigate to dashboard or products page
      navigate("/dashboard"); 
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    }
  }

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(""), 3000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  return (
    <div style={styles.wrapper}>
      <WavesBackground />
      <div style={styles.pageWrap}>
        <div style={styles.card}>
          <h2 style={styles.title}>LOGIN</h2>

          {error && <div style={styles.errorBox}>{error}</div>}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleLogin();
            }}
          >
            <label style={styles.label}>Email Address</label>
            <input
              style={styles.input}
              name="email"
              type="email"
              placeholder="Enter Email"
              value={input.email}
              onChange={handleChange}
              required
            />

            <label style={styles.label}>Password</label>
            <input
              style={styles.input}
              name="password"
              type="password"
              placeholder="Enter Password"
              value={input.password}
              onChange={handleChange}
              required
            />

            <button style={styles.button} type="submit">
              Login
            </button>
          </form>

          <div style={styles.create}>
            Don't have an account?{" "}
            <Link to="/signup" style={styles.createLink}>
              Create New Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  wrapper: { width: "100%", minHeight: "100vh", backgroundColor: "#1B2D3A", display: "flex", justifyContent: "center", alignItems: "center", position: "relative", overflowX: "hidden", overflowY: "auto" },
  pageWrap: { width: "100%", maxWidth: "420px", zIndex: 2, padding: "20px" },
  card: { width: "100%", maxWidth: "460px", padding: "45px 38px", borderRadius: "22px", background: "rgba(0,0,0,0.55)", backdropFilter: "blur(25px)", color: "#fff", margin: "0 auto", textAlign: "center", boxShadow: "0 0 40px rgba(0,150,255,0.28), inset 0 0 25px rgba(0,150,255,0.18)" },
  title: { fontSize: "30px", marginBottom: "20px", letterSpacing: "3px", color: "#e0faff", textShadow: "0 0 18px rgba(0,255,255,0.4)" },
  label: { display: "block", marginBottom: "6px", color: "#b7eaff" },
  input: { display: "block", width: "100%", boxSizing: "border-box", padding: "15px 18px", marginBottom: "20px", borderRadius: "12px", background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.25)", color: "#eaffff", fontSize: "16px", outline: "none" },
  button: { width: "100%", padding: "12px 14px", borderRadius: "10px", background: "linear-gradient(45deg,#009dff,#0050ff)", color: "#fff", cursor: "pointer", fontSize: "17px", marginTop: "10px", boxShadow: "0 6px 25px rgba(0,120,255,0.3)" },
  errorBox: { background: "rgba(255,0,0,0.18)", border: "1px solid rgba(255,0,0,0.3)", padding: "10px", borderRadius: "10px", marginBottom: "15px", color: "#ffdede" },
  create: { marginTop: "18px", color: "#cfefff" },
  createLink: { color: "#66d0ff", fontWeight: "600" },
};
