import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createGroupApi, searchGroups } from "../api";

export default function Groups() {
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [q, setQ] = useState("");
  const [items, setItems] = useState([]);
  const nav = useNavigate();

  async function createGroup() {
    if (!name.trim()) { setMsg("Name is required"); return; }
    try {
      setBusy(true);
      setMsg("");
      const j = await createGroupApi(name.trim(), desc.trim());
      setBusy(false);
      if (j?.error) { setMsg(j.error); return; }
      setName(""); setDesc("");
      nav(`/groups/${j._id}`);
    } catch {
      setBusy(false);
      setMsg("Server error");
    }
  }

  async function doSearch() {
    const s = q.trim();
    if (!s) { setItems([]); return; }
    const j = await searchGroups(s, 1, 20);
    setItems(j.items || []);
  }

  return (
    <div>
      <h3 className="title">CREATE GROUP</h3>

      <div className="card">
        <div className="row">
          <input placeholder="Group name" value={name} onChange={e=>setName(e.target.value)} />
          <input placeholder="Description (optional)" value={desc} onChange={e=>setDesc(e.target.value)} />
        </div>
        <div className="row" style={{marginTop:8}}>
          <button className="btn primary" onClick={createGroup} disabled={busy}>{busy ? "..." : "Create"}</button>
          <div className="muted">{msg}</div>
        </div>
      </div>

      <div className="card">
        <h4 className="subtitle">Results</h4>
        <div className="row">
          <input placeholder="Search groups" value={q} onChange={e=>setQ(e.target.value)} />
          <button className="btn" onClick={doSearch}>Search</button>
        </div>
        <div className="posts">
          {items.length ? items.map(g => (
            <div key={g._id} className="post" style={{cursor:"pointer"}} onClick={()=>nav(`/groups/${g._id}`)}>
              <div><b>{g.name}</b></div>
              <div className="muted">{g.description || ""}</div>
            </div>
          )) : <div className="muted">No groups</div>}
        </div>
      </div>
    </div>
  );
}