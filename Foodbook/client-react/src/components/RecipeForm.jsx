import React, { useState } from "react";
import { uploadFile, createPost } from "../api";

export default function RecipeForm({ groupId, onPosted }) {
  const [title, setTitle] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [steps, setSteps] = useState("");
  const [prep, setPrep] = useState("");
  const [diff, setDiff] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function handleUploadImage(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true);
    const j = await uploadFile(f);
    setBusy(false);
    if (j.url) setImageUrl(j.url);
  }

  async function handleUploadVideo(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true);
    const j = await uploadFile(f);
    setBusy(false);
    if (j.url) setVideoUrl(j.url);
  }

  function validate() {
    if (!title.trim()) return "כותרת חובה";
    const ings = ingredients.split(",").map(s => s.trim()).filter(Boolean);
    if (!ings.length) return "מצרכים חובה";
    const n = Number(prep);
    if (!Number.isFinite(n) || n <= 0) return "זמן הכנה חובה";
    if (!diff) return "רמת קושי חובה";
    return "";
  }

  async function submit() {
    const err = validate();
    if (err) { setMsg(err); return; }
    try {
      setBusy(true);
      setMsg("");
      const payload = {
        text: "",
        imageUrl: imageUrl || "",
        videoUrl: videoUrl || "",
        groupId: groupId || undefined,
        targetUserId: targetUserId || undefined,
        recipeTitle: title.trim(),
        ingredients: ingredients.split(",").map(s => s.trim()).filter(Boolean),
        steps: steps.split(/\r?\n/).map(s => s.trim()).filter(Boolean),
        prepMinutes: Number(prep),
        difficulty: diff
      };
      const j = await createPost(payload);
      setBusy(false);
      if (j.error) { setMsg(j.error); return; }
      setTitle(""); setIngredients(""); setSteps(""); setPrep("");
      setDiff(""); setImageUrl(""); setVideoUrl("");
      setMsg("פורסם");
      onPosted && onPosted(j);
    } catch {
      setBusy(false);
      setMsg("שגיאה");
    }
  }

  return (
    <div style={{ border: "1px solid #e5e7eb", borderRadius: 12, padding: 16, background: "#fff" }}>
      <h3 style={{ marginTop: 0 }}>פרסום מתכון</h3>
      <div style={{ display: "grid", gap: 8 }}>
        <input placeholder="כותרת" value={title} onChange={e => setTitle(e.target.value)} />
        <input placeholder="מצרכים (מופרדים בפסיקים)" value={ingredients} onChange={e => setIngredients(e.target.value)} />
        <textarea placeholder="שלבים (כל שורה שלב)" rows={4} value={steps} onChange={e => setSteps(e.target.value)} />
        <div style={{ display: "flex", gap: 8 }}>
          <input type="number" min="1" placeholder="זמן הכנה בדקות" value={prep} onChange={e => setPrep(e.target.value)} />
          <select value={diff} onChange={e => setDiff(e.target.value)}>
            <option value="">רמת קושי</option>
            <option>קל</option>
            <option>בינוני</option>
            <option>קשה</option>
          </select>
        </div>
        <div style={{ display: "grid", gap: 8 }}>
          <label>תמונה</label>
          <input type="file" accept="image/*" onChange={handleUploadImage} />
          {imageUrl ? <img alt="" src={imageUrl} style={{ maxWidth: "100%", borderRadius: 8 }} /> : null}
        </div>
        <div style={{ display: "grid", gap: 8 }}>
          <label>וידאו</label>
          <input type="file" accept="video/mp4,video/webm,video/ogg" onChange={handleUploadVideo} />
          {videoUrl ? <video src={videoUrl} controls style={{ width: "100%", borderRadius: 8 }} /> : null}
        </div>
        <button disabled={busy} onClick={submit}>{busy ? "מעלה..." : "פרסום"}</button>
        <div style={{ color: "#6b7280" }}>{msg}</div>
      </div>
    </div>
  );
}