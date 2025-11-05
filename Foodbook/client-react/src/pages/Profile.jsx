import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getMyFriends,
  getMyGroups,
  getMyOwnedGroups,
  getGroupRequests,
  respondGroupRequest,
  logout,
  unfriend,
  getUserPosts
} from "../api";
import WallPostForm from "../components/WallPostForm";
import PostCard from "../components/PostCard";

const API = import.meta.env.VITE_API || "http://localhost:5500";
const token = () => localStorage.getItem("foodbook_token") || "";

export default function Profile() {
  const [tab, setTab] = useState("wall");
  const [friends, setFriends] = useState([]);
  const [groups, setGroups] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [myPosts, setMyPosts] = useState([]);
  const nav = useNavigate();
  const myId = localStorage.getItem("foodbook_user_id") || "";

  async function delMe() {
    if (!window.confirm("Are you sure you want to delete your account? This cannot be undone.")) return;
    const r = await fetch(`${API}/api/users/me`, {
      method: "DELETE",
      headers: { Authorization: "Bearer " + token() }
    });
    const j = await r.json();
    if (j.error) { alert(j.error); return; }
    alert("Account deleted");
    logout();
    window.location.href = "/";
  }

  function doLogout() {
    logout();
    window.location.href = "/";
  }

  async function loadFriends() {
    const j = await getMyFriends();
    setFriends(Array.isArray(j) ? j : []);
  }

  async function loadGroups() {
    const j = await getMyGroups();
    setGroups(Array.isArray(j) ? j : []);
  }

  async function loadIncoming() {
    const fr = await fetch(`${API}/api/friends/requests/incoming`, {
      headers: { Authorization: "Bearer " + token() }
    });
    const friendReqs = await fr.json();

    const owned = await getMyOwnedGroups();
    let groupReqs = [];
    for (const g of owned) {
      const reqs = await getGroupRequests(g._id);
      const mapped = (Array.isArray(reqs) ? reqs : []).map(r => ({
        kind: "group",
        reqId: r._id,
        groupId: g._id,
        groupName: g.name,
        fromUserName: r.from?.name || "User"
      }));
      groupReqs = groupReqs.concat(mapped);
    }

    const friendMapped = (Array.isArray(friendReqs) ? friendReqs : []).map(r => ({
      kind: "friend",
      reqId: r._id,
      fromUserId: r.from?._id,
      fromUserName: r.from?.name || "User"
    }));

    setIncoming([...groupReqs, ...friendMapped]);
  }

  async function loadUpdates() {
    const r = await fetch(`${API}/api/friends/updates`, {
      headers: { Authorization: "Bearer " + token() }
    });
    const j = await r.json();
    setUpdates(Array.isArray(j) ? j : []);
  }

  async function loadMyWall() {
    if (!myId) return;
    const j = await getUserPosts(myId);
    setMyPosts((j && j.items) || []);
  }

  useEffect(() => {
    if (tab === "friends") loadFriends();
    if (tab === "groups") loadGroups();
    if (tab === "incoming") loadIncoming();
    if (tab === "updates") loadUpdates();
    if (tab === "wall") loadMyWall();
  }, [tab]);

  async function acceptFriend(reqId) {
    const r = await fetch(`${API}/api/friends/requests/${reqId}/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() },
      body: JSON.stringify({ action: "accept" })
    });
    const j = await r.json();
    if (j.error) { alert(j.error); return; }
    await loadIncoming();
    await loadFriends();
  }

  async function rejectFriend(reqId) {
    const r = await fetch(`${API}/api/friends/requests/${reqId}/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() },
      body: JSON.stringify({ action: "reject" })
    });
    const j = await r.json();
    if (j.error) { alert(j.error); return; }
    await loadIncoming();
  }

  async function acceptGroup(reqId) {
    const j = await respondGroupRequest(reqId, "accept");
    if (j.error) { alert(j.error); return; }
    await loadIncoming();
  }

  async function rejectGroup(reqId) {
    const j = await respondGroupRequest(reqId, "reject");
    if (j.error) { alert(j.error); return; }
    await loadIncoming();
  }

  async function handleUnfriend(userId, e) {
    if (e) e.stopPropagation();
    const ok = window.confirm("Unfriend this user?");
    if (!ok) return;
    const j = await unfriend(userId);
    if (j?.error) { alert(j.error); return; }
    await loadFriends();
  }

  return (
    <div>
      <h3 className="title">PROFILE</h3>

      <div className="card">
        <div className="row" style={{ alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn" onClick={() => setTab("friends")}>My Friends</button>
            <button className="btn" onClick={() => setTab("groups")}>My Groups</button>
            <button className="btn" onClick={() => setTab("incoming")}>Incoming</button>
            <button className="btn" onClick={() => setTab("updates")}>Updates</button>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn ghost" onClick={doLogout}>Logout</button>
            <button className="btn" style={{ background: "#ffecec", borderColor: "#f5c2c2" }} onClick={delMe}>
              Delete Account
            </button>
          </div>
        </div>
      </div>

      {tab === "wall" && (
        <>
          <div className="card">
            <h4 className="subtitle">Post on your wall</h4>
            <WallPostForm targetUserId={myId} onPosted={loadMyWall} />
          </div>
          <div className="card">
            <h4 className="subtitle">Your wall</h4>
            <div className="posts">
              {myPosts.length
                ? myPosts.map(p => <PostCard key={p._id} p={p} onDeleted={loadMyWall} />)
                : <div className="muted">No posts yet</div>}
            </div>
          </div>
        </>
      )}

      {tab === "friends" && (
        <div className="card">
          <h4 className="subtitle">My Friends</h4>
          <div className="posts">
            {friends.length ? friends.map(f => (
              <div
                key={f._id}
                className="post"
                style={{ cursor: "pointer" }}
                onClick={() => nav(`/users/${f._id}`)}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <div>
                    <div><b>{f.name}</b></div>
                    <div className="muted">{f.email || ""}</div>
                  </div>
                  <button className="btn" onClick={(e)=>handleUnfriend(f._id, e)}>Unfriend</button>
                </div>
              </div>
            )) : <div className="muted">No friends</div>}
          </div>
        </div>
      )}

      {tab === "groups" && (
        <div className="card">
          <h4 className="subtitle">My Groups</h4>
          <div className="posts">
            {groups.length ? groups.map(g => (
              <div key={g._id} className="post" style={{ cursor: "pointer" }} onClick={() => nav(`/groups/${g._id}`)}>
                <div><b>{g.name}</b></div>
                <div className="muted">{g.description || ""}</div>
              </div>
            )) : <div className="muted">No groups</div>}
          </div>
        </div>
      )}

      {tab === "incoming" && (
        <div className="card">
          <h4 className="subtitle">Incoming</h4>
          <div className="posts">
            {incoming.length ? incoming.map((it, i) => {
              if (it.kind === "group") {
                return (
                  <div key={`g_${it.reqId}_${i}`} className="post">
                    <div><b>{it.fromUserName}</b> wants to join group "{it.groupName}"</div>
                    <div className="actions">
                      <button className="btn primary" onClick={()=>acceptGroup(it.reqId)}>Accept</button>
                      <button className="btn" onClick={()=>rejectGroup(it.reqId)}>Reject</button>
                    </div>
                  </div>
                );
              }
              return (
                <div key={`f_${it.reqId}_${i}`} className="post">
                  <div><b>{it.fromUserName}</b> wants to be your friend</div>
                  <div className="actions">
                    <button className="btn primary" onClick={()=>acceptFriend(it.reqId)}>Accept</button>
                    <button className="btn" onClick={()=>rejectFriend(it.reqId)}>Reject</button>
                  </div>
                </div>
              );
            }) : <div className="muted">No incoming requests</div>}
          </div>
        </div>
      )}

      {tab === "updates" && (
        <div className="card">
          <h4 className="subtitle">Updates</h4>
          <div className="posts">
            {updates.length ? updates.map(u => {
              if (u.type === "friend") {
                return (
                  <div key={u.id} className="post" style={{cursor:"pointer"}} onClick={()=>nav(`/users/${u.userId}`)}>
                    <div><b>{u.name}</b> accepted your friend request</div>
                    <div className="muted">{new Date(u.at).toLocaleString()}</div>
                  </div>
                );
              }
              if (u.type === "group") {
                return (
                  <div key={u.id} className="post" style={{cursor:"pointer"}} onClick={()=>nav(`/groups/${u.groupId}`)}>
                    <div>Your request to join <b>{u.name}</b> was accepted</div>
                    <div className="muted">{new Date(u.at).toLocaleString()}</div>
                  </div>
                );
              }
              if (u.type === "like") {
                return (
                  <div key={u.id} className="post" style={{cursor:"pointer"}} onClick={()=>nav(`/posts/${u.postId}`)}>
                    <div><b>{u.actorName}</b> liked your post</div>
                    <div className="muted">{new Date(u.at).toLocaleString()}</div>
                  </div>
                );
              }
              if (u.type === "comment") {
                return (
                  <div key={u.id} className="post" style={{cursor:"pointer"}} onClick={()=>nav(`/posts/${u.postId}`)}>
                    <div><b>{u.actorName}</b> commented on your post</div>
                    <div className="muted">{new Date(u.at).toLocaleString()}</div>
                  </div>
                );
              }
              return null;
            }) : <div className="muted">No updates</div>}
          </div>
        </div>
      )}
    </div>
  );
}






