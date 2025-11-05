import React, { useEffect, useMemo, useRef, useState } from "react";
import { getMyFriends } from "../api";
import { getSocket } from "../chat/socket";

const API = import.meta.env.VITE_API || "http://localhost:5500";
const token = () => localStorage.getItem("foodbook_token") || "";
const myId = () => localStorage.getItem("foodbook_user_id") || "";

export default function Chat() {
  const [friends, setFriends] = useState([]);
  const [active, setActive] = useState("");
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const listRef = useRef(null);

  useEffect(() => {
    async function run() {
      const f = await getMyFriends();
      const arr = Array.isArray(f) ? f : [];
      setFriends(arr);
      if (arr.length && !active) setActive(String(arr[0]._id));
    }
    run();
  }, []);

  useEffect(() => {
    const s = getSocket();
    function onPm(msg) {
      if (!active) return;
      if (String(msg.from) === String(active) || String(msg.to) === String(active)) {
        setMessages(prev => [...prev, msg]);
      }
    }
    s.on("pm", onPm);
    return () => { s.off("pm", onPm); };
  }, [active]);

  async function loadHistory(id) {
    const r = await fetch(`${API}/api/messages/${id}`, {
      headers: { Authorization: "Bearer " + token() }
    });
    const j = await r.json();
    setMessages(Array.isArray(j.items) ? j.items : []);
  }

  useEffect(() => {
    if (active) loadHistory(active);
  }, [active]);

    async function send() {
        const t = text.trim();
        if (!t || !active) return;
        const s = getSocket();
        s.emit("pm", { to: active, text: t }, (ack) => {
            if (ack?.error) return alert(ack.error);
            setText("");
        });
    }

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  const friendMap = useMemo(() => {
    const m = {};
    for (const f of friends) m[String(f._id)] = f;
    return m;
  }, [friends]);

  const title = active ? (friendMap[active]?.name || "Friend") : "Chat";

  return (
    <div>
      <h2>Chat</h2>
      <div className="row">
        <div style={{ flex: "0 0 260px" }}>
          <div className="card">
            <h4 className="subtitle">My Friends</h4>
            <div className="posts">
              {friends.length ? friends.map(f => (
                <div
                  key={f._id}
                  className="post"
                  style={{
                    cursor: "pointer",
                    background: String(active) === String(f._id) ? "#eef2ff" : "transparent",
                    borderRadius: 10,
                    padding: 10
                  }}
                  onClick={() => setActive(String(f._id))}
                >
                  <div><b>{f.name}</b></div>
                  <div className="muted">{f.email || ""}</div>
                </div>
              )) : <div className="muted">No friends yet</div>}
            </div>
          </div>
        </div>

        <div style={{ flex: 1 }}>
          <div className="card" style={{ display: "flex", flexDirection: "column", height: "520px" }}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>{title}</div>
            <div
              ref={listRef}
              style={{ flex: 1, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 12, padding: 12, background: "#fff" }}
            >
              {messages.length ? messages.map(m => {
                const mine = String(m.from) === String(myId());
                return (
                  <div key={m._id || m.createdAt + Math.random()} style={{ marginBottom: 8, textAlign: mine ? "right" : "left" }}>
                    <div
                      style={{
                        display: "inline-block",
                        padding: "8px 12px",
                        borderRadius: 12,
                        background: mine ? "#e5f3ff" : "#f3f6fb",
                        maxWidth: "72%",
                        whiteSpace: "pre-wrap"
                      }}
                    >
                      {m.text}
                    </div>
                    <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                      {m.createdAt ? new Date(m.createdAt).toLocaleString() : ""}
                    </div>
                  </div>
                );
              }) : <div className="muted">No messages</div>}
            </div>
            <div className="row" style={{ marginTop: 8 }}>
              <input
                placeholder="Type a message..."
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") send(); }}
              />
              <button className="btn primary" onClick={send}>Send</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}