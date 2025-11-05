import React, { useEffect, useState } from "react";
import { fetchFeed } from "../api";
import RecipeForm from "../components/RecipeForm";
import PostCard from "../components/PostCard";

export default function Home() {
  const [feed, setFeed] = useState([]);

  async function load() {
    const j = await fetchFeed(1, 10);
    setFeed(j.items || []);
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    function onRefresh() { load(); }
    window.addEventListener("feed:refresh", onRefresh);
    return () => window.removeEventListener("feed:refresh", onRefresh);
  }, []);

  function removeFromLocal(id) {
    setFeed(prev => prev.filter(x => String(x._id) !== String(id)));
  }

  return (
    <div>
      <h3 className="title">HOME</h3>
      <div className="card">
        <h4 className="subtitle">Publish recipe</h4>
        <RecipeForm onPosted={load} />
      </div>
      <div className="card">
        <div className="row" style={{ justifyContent:"space-between", alignItems:"center" }}>
          <h4 className="subtitle" style={{ margin:0 }}>Feed</h4>
        </div>
        <div className="posts">
          {feed.length ? feed.map(p => <PostCard key={p._id} p={p} onDeleted={removeFromLocal} />) : <div className="muted">No posts</div>}
        </div>
      </div>
    </div>
  );
}