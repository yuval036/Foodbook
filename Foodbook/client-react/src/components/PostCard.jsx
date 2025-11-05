import React, { useMemo, useState } from "react";
import { likePost, addComment, deleteComment, deletePost } from "../api";

const API = import.meta.env.VITE_API || "http://localhost:5500";
const absUrl = (u) => (u && /^https?:\/\//i.test(u) ? u : (u ? API + u : ""));

export default function PostCard({ p, onDeleted }) {
  const myId = localStorage.getItem("foodbook_user_id") || "";
  const [likesCount, setLikesCount] = useState((p.likes || []).length);
  const [liked, setLiked] = useState((p.likes || []).some(u => String(u) === String(myId)));
  const [comments, setComments] = useState(p.comments || []);
  const [cText, setCText] = useState("");

  const groupName = (p.group && typeof p.group === "object") ? (p.group.name || "") : "";

  const canDeletePost = useMemo(() => {
    if (String(p.author?._id) === String(myId)) return true;
    if (p.group && typeof p.group === "object" && String(p.group.owner) === String(myId)) return true;
    return false;
  }, [p, myId]);

  async function handleLike() {
    const j = await likePost(p._id);
    if (j && typeof j.liked === "boolean" && typeof j.likesCount === "number") {
      setLiked(j.liked);
      setLikesCount(j.likesCount);
    }
  }

  async function handleSendComment() {
    const t = cText.trim();
    if (!t) return;
    const j = await addComment(p._id, t);
    if (!j?.error) {
      setComments(prev => [...prev, j]);
      setCText("");
    }
  }

  async function handleDeleteComment(cid) {
    const j = await deleteComment(p._id, cid);
    if (!j?.error) {
      setComments(prev => prev.filter(c => String(c._id) !== String(cid)));
    }
  }

  async function handleDeletePost() {
    const ok = window.confirm("Delete this post?");
    if (!ok) return;
    const j = await deletePost(p._id);
    if (!j?.error) {
      if (onDeleted) onDeleted(p._id);
      window.dispatchEvent(new CustomEvent("feed:refresh"));
    }
  }

  const canDeleteComment = (c) => String(c.author?._id || c.author) === String(myId);

  return (
    <div className="post">
      <div>
        <b>{p.author?.name || "User"}</b> ·{" "}
        <span className="muted">{p.createdAt ? new Date(p.createdAt).toLocaleString() : ""}</span>
      </div>
      {groupName ? (
        <div style={{ fontWeight: 700, marginTop: 6 }}>{groupName}</div>
      ) : null}

      {p.recipeTitle ? (
        <div style={{ marginTop: 6 }}>
          <span className="muted">Title:</span> {p.recipeTitle}
        </div>
      ) : null}

      {p.text ? <div style={{ marginTop: 6, whiteSpace: "pre-wrap" }}>{p.text}</div> : null}

      {(p.prepMinutes || p.difficulty) ? (
        <div className="muted" style={{ marginTop: 4 }}>
          {p.prepMinutes ? ` ${p.prepMinutes}m` : ""}
          {p.prepMinutes && p.difficulty ? " · " : ""}
          {p.difficulty ? ` ${p.difficulty}` : ""}
        </div>
      ) : null}

      {p.ingredients?.length ? (
        <div className="muted" style={{ marginTop: 6 }}>
          Ingredients: {p.ingredients.join(" · ")}
        </div>
      ) : null}

      {p.imageUrl ? (
        <div>
          <img src={absUrl(p.imageUrl)} alt="" style={{ maxWidth: "100%", borderRadius: 10, marginTop: 8 }} />
        </div>
      ) : null}

      {p.videoUrl ? (
        <video src={absUrl(p.videoUrl)} controls style={{ width: "100%", borderRadius: 10, marginTop: 8 }} />
      ) : null}

      <div className="actions">
        <button className="btn" onClick={handleLike}>{liked ? "Unlike" : "Like"} ({likesCount})</button>
        <input
          placeholder="Comment..."
          value={cText}
          onChange={e => setCText(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") handleSendComment(); }}
        />
        <button className="btn" onClick={handleSendComment}>Send</button>
        {canDeletePost ? <button className="btn" onClick={handleDeletePost}>Delete</button> : null}
      </div>

      <div style={{ marginTop: 6 }}>
        {comments.map(c => (
          <div className="comment" key={c._id}>
            <b>{c.author?.name || "Someone"}:</b> {c.text}
            {canDeleteComment(c) ? (
              <button
                className="btn"
                style={{ marginInlineStart: 8, padding: "2px 8px" }}
                onClick={() => handleDeleteComment(c._id)}
              >
                Delete
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}