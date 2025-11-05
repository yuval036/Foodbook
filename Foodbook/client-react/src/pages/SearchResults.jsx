import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { API, token, searchGroups, searchUsers, sendFriendRequest } from "../api";
import PostCard from "../components/PostCard";

export default function SearchResults() {
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();

  const q = sp.get("q") || "";

  const [groups, setGroups] = useState([]);
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);

  const [ingredient, setIngredient] = useState(sp.get("ingredient") || "");
  const [minPrep, setMinPrep] = useState(sp.get("minPrep") || "");
  const [maxPrep, setMaxPrep] = useState(sp.get("maxPrep") || "");
  const [difficulty, setDifficulty] = useState(sp.get("difficulty") || "");

  const [sentReq, setSentReq] = useState({});

  const hasFilters = useMemo(
    () => !!(ingredient || minPrep || maxPrep || difficulty),
    [ingredient, minPrep, maxPrep, difficulty]
  );

  async function loadGroups() {
    if (!q.trim()) { setGroups([]); return; }
    const j = await searchGroups(q.trim(), 1, 20);
    setGroups(j.items || []);
  }

  async function loadUsers() {
    if (!q.trim()) { setUsers([]); return; }
    const j = await searchUsers(q.trim(), 1, 20);
    setUsers(Array.isArray(j.items) ? j.items : []);
  }

  async function loadPosts() {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (ingredient.trim()) params.set("ingredient", ingredient.trim());
    if (minPrep) params.set("minPrep", String(minPrep));
    if (maxPrep) params.set("maxPrep", String(maxPrep));
    if (["קל", "בינוני", "קשה"].includes(difficulty)) params.set("difficulty", difficulty);

    const r = await fetch(`${API}/api/posts/search?` + params.toString(), {
      headers: { Authorization: "Bearer " + token() }
    });
    const j = await r.json();
    setPosts(j.items || []);
  }

  function applyFilters() {
    const next = new URLSearchParams(sp.toString());
    if (ingredient) next.set("ingredient", ingredient); else next.delete("ingredient");
    if (minPrep) next.set("minPrep", String(minPrep)); else next.delete("minPrep");
    if (maxPrep) next.set("maxPrep", String(maxPrep)); else next.delete("maxPrep");
    if (difficulty) next.set("difficulty", difficulty); else next.delete("difficulty");
    setSp(next, { replace: true });
  }

  function clearFilters() {
    setIngredient("");
    setMinPrep("");
    setMaxPrep("");
    setDifficulty("");
    const next = new URLSearchParams(sp.toString());
    next.delete("ingredient");
    next.delete("minPrep");
    next.delete("maxPrep");
    next.delete("difficulty");
    setSp(next, { replace: true });
  }

  async function onAddFriend(userId) {
    try {
      const j = await sendFriendRequest(userId);
      if (!j.error) {
        setSentReq(prev => ({ ...prev, [userId]: true }));
      } else {
        alert(j.error);
      }
    } catch {
      alert("Error");
    }
  }

  useEffect(() => {
    loadGroups();
    loadUsers();
    loadPosts();
  }, [sp]);

  return (
    <div>
      <h3 className="title">Results for: {q || "—"}</h3>

      <div className="card">
        <h4 className="subtitle">Filters (recipes)</h4>
        <div className="row">
          <input placeholder="Ingredient(s)" value={ingredient} onChange={e => setIngredient(e.target.value)} />
          <input type="number" min="0" placeholder="Min prep (min)" value={minPrep} onChange={e => setMinPrep(e.target.value)} />
          <input type="number" min="0" placeholder="Max prep (min)" value={maxPrep} onChange={e => setMaxPrep(e.target.value)} />
          <select value={difficulty} onChange={e => setDifficulty(e.target.value)}>
            <option value="">Difficulty</option>
            <option>קל</option>
            <option>בינוני</option>
            <option>קשה</option>
          </select>
        </div>
        <div className="row">
          <button className="btn primary" onClick={applyFilters}>Apply</button>
          <button className="btn" onClick={clearFilters}>Clear</button>
          <span className="muted">{hasFilters ? "Filters applied" : "No filters"}</span>
        </div>
      </div>

      <div className="card">
        <h4 className="subtitle">Users</h4>
        <div className="posts">
          {users.length ? users.map(u => (
            <div key={u._id} className="post" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ cursor: "pointer" }} onClick={() => nav(`/users/${u._id}`)}>
                <div><b>{u.name}</b></div>
                <div className="muted">{u.email || ""}</div>
              </div>
              <div className="actions">
                <button
                  className="btn"
                  disabled={!!sentReq[u._id]}
                  onClick={() => onAddFriend(u._id)}
                >
                  {sentReq[u._id] ? "Requested" : "Add Friend"}
                </button>
              </div>
            </div>
          )) : <div className="muted">No users found</div>}
        </div>
      </div>

      <div className="card">
        <h4 className="subtitle">Groups</h4>
        <div className="posts">
          {groups.length ? groups.map(g => (
            <div key={g._id} className="post" style={{ cursor: "pointer" }} onClick={() => nav(`/groups/${g._id}`)}>
              <div><b>{g.name}</b></div>
              <div className="muted">{g.description || ""}</div>
            </div>
          )) : <div className="muted">No groups found</div>}
        </div>
      </div>

      <div className="card">
        <h4 className="subtitle">Recipes</h4>
        <div className="posts">
          {posts.length ? posts.map(p => <PostCard key={p._id} p={p} />) : <div className="muted">No recipes found</div>}
        </div>
      </div>
    </div>
  );
}