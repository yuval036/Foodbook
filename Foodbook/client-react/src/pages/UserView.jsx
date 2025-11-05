import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  getUserPublic,
  getMyFriends,
  sendFriendRequest,
  unfriend,
  getUserPosts,
} from "../api";
import WallPostForm from "../components/WallPostForm";
import PostCard from "../components/PostCard";

export default function UserView() {
  const { id } = useParams();
  const myId = localStorage.getItem("foodbook_user_id") || "";

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFriend, setIsFriend] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [feed, setFeed] = useState([]);

  const safeName = (data?.name) || (data?.user?.name) || "User";

  async function load() {
    setLoading(true);
    setMsg("");
    try {
      const u = await getUserPublic(id);
      setData(u || null);
    } catch {
      setData(null);
    }

    try {
      const list = await getMyFriends();
      const found = Array.isArray(list) && list.some(f => String(f._id) === String(id));
      setIsFriend(!!found);
      if (found) {
        const j = await getUserPosts(id);
        setFeed((j && j.items) || []);
      } else {
        setFeed([]);
      }
    } catch {
      setIsFriend(false);
      setFeed([]);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (id && String(id) !== String(myId)) load();
  }, [id]);

  async function addFriend() {
    if (!id) return;
    setBusy(true);
    setMsg("");
    const j = await sendFriendRequest(id);
    setBusy(false);
    setMsg(j?.error ? j.error : "Friend request sent");
  }

  async function removeFriend() {
    if (!id) return;
    if (!window.confirm("Unfriend this user?")) return;
    setBusy(true);
    setMsg("");
    const j = await unfriend(id);
    setBusy(false);
    if (j?.error) setMsg(j.error);
    else { setMsg("Unfriended"); load(); }
  }

  const refreshFeed = () => load();

  if (!id) return null;
  if (String(id) === String(myId)) return <div className="muted">This is your profile.</div>;
  if (loading) return <div className="muted">Loading...</div>;
  if (!data) return <div className="muted">User not found</div>;

  return (
    <div>
      <h3 className="title">{safeName}</h3>

      <div className="card">
        <div className="muted" style={{ marginBottom: 8 }}>{data.email || data?.user?.email || ""}</div>
        {!isFriend ? (
          <button className="btn primary" disabled={busy} onClick={addFriend}>
            {busy ? "..." : "Add Friend"}
          </button>
        ) : (
          <button className="btn" disabled={busy} onClick={removeFriend}>
            {busy ? "..." : "Unfriend"}
          </button>
        )}
        <div className="muted" style={{ marginTop: 8 }}>{msg}</div>
      </div>

      {isFriend ? (
        <>
          <div className="card">
            <h4 className="subtitle">Post on {safeName}'s wall</h4>
            <WallPostForm targetUserId={id} onPosted={refreshFeed} />
          </div>

          <div className="card">
            <h4 className="subtitle">{safeName}'s wall</h4>
            <div className="posts">
              {feed.length ? feed.map(p => (
                <PostCard key={p._id} p={p} onDeleted={refreshFeed} />
              )) : <div className="muted">No posts yet</div>}
            </div>
          </div>
        </>
      ) : (
        <div className="card">
          <div className="muted">You must be friends to view and post on this wall.</div>
        </div>
      )}
    </div>
  );
}