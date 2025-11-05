import React, { useEffect, useState, useMemo } from "react";
import { useParams } from "react-router-dom";
import { getGroupInfo, getGroupPosts, requestJoinGroup, leaveGroup as leaveGroupApi } from "../api";
import RecipeForm from "../components/RecipeForm";
import PostCard from "../components/PostCard";

export default function GroupView() {
  const { id } = useParams();
  const [info, setInfo] = useState(null);
  const [feed, setFeed] = useState([]);
  const [joining, setJoining] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const myId = useMemo(() => localStorage.getItem("foodbook_user_id") || "", []);

  async function load() {
    const j = await getGroupInfo(id);
    setInfo(j || null);
    if (j && j.isMember) {
      const p = await getGroupPosts(id);
      setFeed((p && p.items) || []);
    } else {
      setFeed([]);
    }
  }

  useEffect(() => {
    if (id) load();
  }, [id]);

  async function join() {
    try {
      setJoining(true);
      const j = await requestJoinGroup(id);
      if (j?.error) alert(j.error);
      await load();
    } finally {
      setJoining(false);
    }
  }

  async function leave() {
    const ok = window.confirm("Leave this group?");
    if (!ok) return;
    try {
      setLeaving(true);
      const j = await leaveGroupApi(id);
      if (j?.error) {
        alert(j.error);
      } else {
        await load();
      }
    } finally {
      setLeaving(false);
    }
  }

  async function onPosted() {
    await load();
  }

  if (!info) return <div className="muted">Loading...</div>;

  const g = info.group || {};
  const isMember = !!info.isMember;
  const amOwner = g.owner && String(g.owner._id) === String(myId);
  const pendingReqId = info.myPendingReq?._id || "";

  return (
    <div>
      <h2 className="title">{g?.name || "Group"}</h2>
      {g?.description ? <div className="muted" style={{ marginBottom: 8 }}>{g.description}</div> : null}
      <div className="muted" style={{ marginBottom: 12 }}>{(g?.members?.length || 0)} members</div>

      <div className="actions" style={{ marginBottom: 12 }}>
        {isMember ? (
          !amOwner ? (
            <button className="btn" onClick={leave} disabled={leaving}>{leaving ? "Leaving..." : "Leave Group"}</button>
          ) : null
        ) : pendingReqId ? (
          <span className="pill">Join request pending</span>
        ) : (
          <button className="btn primary" onClick={join} disabled={joining}>{joining ? "Sending..." : "Join"}</button>
        )}
      </div>

      {isMember ? (
        <>
          <div className="card">
            <h4 className="subtitle">Publish recipe</h4>
            <RecipeForm groupId={id} onPosted={onPosted} />
          </div>

          <div className="card">
            <h4 className="subtitle">Group posts</h4>
            <div className="posts">
              {feed.length ? feed.map(p => (
                <PostCard key={p._id} p={p} onDeleted={onPosted} />
              )) : <div className="muted">No posts</div>}
            </div>
          </div>
        </>
      ) : (
        <div className="card">
          <div className="muted">You must join this group to view and post content.</div>
        </div>
      )}
    </div>
  );
}