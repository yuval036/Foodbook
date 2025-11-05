import React, { useRef, useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

export default function HeaderSearch() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const nav = useNavigate();
  const loc = useLocation();

  useEffect(() => {
    function onDocClick(e) {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus();
  }, [open]);

  function submit() {
    const term = q.trim();
    if (!term) return;
    if (!loc.pathname.startsWith("/search")) nav("/search");
    nav(`/search?q=${encodeURIComponent(term)}`);
    setQ("");
    setOpen(false);
  }

  function onKeyDown(e) {
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    }
  }

  return (
    <div className="searchWrap" ref={wrapRef}>
      <button className="btn" onClick={() => setOpen(v => !v)} title="Search">🔍</button>
      <div className="search" style={{ display: open ? "block" : "none" }}>
        <input
          ref={inputRef}
          value={q}
          onChange={e=>setQ(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Search groups\recipes\people..."
        />
      </div>
    </div>
  );
}