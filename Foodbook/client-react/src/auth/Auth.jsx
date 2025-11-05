import React, { useState } from "react";
import { login, registerUser, setAuth } from "../api";
import { resetSocketAuth } from "../chat/socket";

export default function Auth({ onDone }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  function clean(v) { return (v || "").trim(); }

  async function doLogin(e) {
    e.preventDefault();
    const em = clean(email), pw = clean(pass);
    if (!em || !pw) return setMsg("Missing fields");
    try {
      setBusy(true); setMsg("");
      const j = await login(em, pw);
      setBusy(false);
      if (j?.token) {
        setAuth(j.token, j.user?.id);
        resetSocketAuth();
        onDone && onDone();
      } else setMsg(j?.error || "Login failed");
    } catch {
      setBusy(false); setMsg("Network error");
    }
  }

  async function doRegister(e) {
    e.preventDefault();
    const nm = clean(name), em = clean(email), pw = clean(pass);
    if (!nm || !em || !pw) return setMsg("Missing fields");
    try {
        setBusy(true); setMsg("");
        const j = await registerUser(nm, em, pw);
        if (j?.error) { setBusy(false); setMsg(j.error); return; }
        const l = await login(em, pw);
        setBusy(false);
        if (l?.token) {
            setAuth(l.token, l.user?.id);
            resetSocketAuth();
            onDone && onDone();
        } else {
            setMsg(l?.error || "Registered, but login failed");
            setMode("login");
        }
    } catch {
        setBusy(false); setMsg("Network error");
    }
  }

  return (
    <div style={{ maxWidth: 420, margin: "80px auto", padding: 16, border: "1px solid #e5e7eb", borderRadius: 12 }}>
      <h1 style={{ marginTop: 0, textAlign: "center" }}>Foodbook</h1>

      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 12 }}>
        <button onClick={() => setMode("login")} disabled={mode === "login" || busy}>Login</button>
        <button onClick={() => setMode("register")} disabled={mode === "register" || busy}>Register</button>
      </div>

      {mode === "register" ? (
        <form onSubmit={doRegister} style={{ display: "grid", gap: 8 }}>
          <input placeholder="Name" value={name} onChange={e => setName(e.target.value)} autoComplete="name" disabled={busy} />
          <input placeholder="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" disabled={busy} />
          <input placeholder="Password" type="password" value={pass} onChange={e => setPass(e.target.value)} autoComplete="new-password" disabled={busy} />
          <button type="submit" disabled={busy}>{busy ? "..." : "Create account"}</button>
        </form>
      ) : (
        <form onSubmit={doLogin} style={{ display: "grid", gap: 8 }}>
          <input placeholder="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" disabled={busy} />
          <input placeholder="Password" type="password" value={pass} onChange={e => setPass(e.target.value)} autoComplete="current-password" disabled={busy} />
          <button type="submit" disabled={busy}>{busy ? "..." : "Login"}</button>
        </form>
      )}

      <div style={{ color: "#6b7280", marginTop: 8, textAlign: "center" }}>{msg}</div>
    </div>
  );
}