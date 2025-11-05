import React, { useState } from "react";
import { uploadFile, createPost } from "../api";

export default function WallPostForm({ targetUserId, onPosted }) {
  const [text, setText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function handleUploadImage(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true);
    setMsg("");
    const j = await uploadFile(f);
    setBusy(false);
    if (j?.url) setImageUrl(j.url);
    else setMsg(j?.error || "Upload failed");
  }

  async function submit() {
    const t = text.trim();
    if (!t && !imageUrl) { setMsg("Please enter text or image"); return; }
    try {
      setBusy(true);
      setMsg("");
      const payload = {
        text: t,
        imageUrl,
        targetUserId
      };
      const j = await createPost(payload);
      setBusy(false);
      if (j?.error) { setMsg(j.error); return; }
      setText("");
      setImageUrl("");
      onPosted && onPosted(j);
    } catch {
      setBusy(false);
      setMsg("Error");
    }
  }

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <textarea
        placeholder="Write something..."
        rows={3}
        value={text}
        onChange={e=>setText(e.target.value)}
      />
      <div>
        <input type="file" accept="image/*" onChange={handleUploadImage} />
        {imageUrl ? <img alt="" src={imageUrl} style={{ maxWidth: "100%", borderRadius: 8, marginTop: 8 }} /> : null}
      </div>
      <button className="btn primary" disabled={busy} onClick={submit}>
        {busy ? "Posting..." : "Post"}
      </button>
      <div className="muted">{msg}</div>
    </div>
  );
}