export const API = "http://localhost:5500";

export function token() {
  return localStorage.getItem("foodbook_token") || "";
}

export function setAuth(t, id) {
  if (t) localStorage.setItem("foodbook_token", t);
  if (id) localStorage.setItem("foodbook_user_id", id);
}

export function isAuthed() {
  return !!token();
}

export async function login(email, password) {
  const r = await fetch(API + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  return r.json();
}

export async function registerUser(name, email, password) {
  const r = await fetch(API + "/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password })
  });
  return r.json();
}

export async function uploadFile(file) {
  const fd = new FormData();
  fd.append("file", file);
  const r = await fetch(API + "/api/upload", {
    method: "POST",
    headers: { Authorization: "Bearer " + token() },
    body: fd
  });
  return r.json();
}

export async function createPost(payload) {
  const r = await fetch(API + "/api/posts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token()
    },
    body: JSON.stringify(payload)
  });
  return r.json();
}

export function logout() {
  localStorage.removeItem("foodbook_token");
  localStorage.removeItem("foodbook_user_id");
}

export async function fetchFeed(page = 1, limit = 10) {
  const r = await fetch(API + `/api/posts/feed?page=${page}&limit=${limit}`, {
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function searchGroups(q, page = 1, limit = 20) {
  const r = await fetch(API + `/api/groups/search?q=${encodeURIComponent(q)}&page=${page}&limit=${limit}`);
  return r.json();
}

export async function getGroup(id) {
  const r = await fetch(API + `/api/groups/${id}`, {
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function createGroupApi(name, description = "") {
  const r = await fetch(API + "/api/groups", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() },
    body: JSON.stringify({ name, description })
  });
  return r.json();
}

export async function getMyOwnedGroups() {
  const r = await fetch(API + "/api/groups?mine=true", {
    headers: { Authorization: "Bearer " + token() }
  });
  const all = await r.json();
  const me = localStorage.getItem("foodbook_user_id") || "";
  return (Array.isArray(all) ? all : []).filter(g => String(g.owner?._id || g.owner) === String(me));
}

export async function getMyGroups() {
  const r = await fetch((import.meta.env.VITE_API || "http://localhost:5500") + "/api/groups?mine=true", {
    headers: { Authorization: "Bearer " + (localStorage.getItem("foodbook_token") || "") }
  });
  return r.json();
}

export async function getGroupRequests(groupId) {
  const r = await fetch(API + `/api/groups/${groupId}/requests`, {
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function respondGroupRequest(reqId, action) {
  const r = await fetch(API + `/api/groups/requests/${reqId}/respond`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() },
    body: JSON.stringify({ action })
  });
  return r.json();
}

export async function sendFriendRequest(toId) {
  const r = await fetch(API + `/api/friends/requests/${toId}`, {
    method: "POST",
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function getGroupInfo(id) {
  const r = await fetch(API + `/api/groups/${id}`, {
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function requestJoinGroup(id) {
  const r = await fetch(API + `/api/groups/${id}/request`, {
    method: "POST",
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function leaveGroup(groupId) {
  const r = await fetch(API + `/api/groups/${groupId}/leave`, {
    method: "POST",
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function getMyFriends() {
  const r = await fetch(API + "/api/friends", {
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function unfriend(userId) {
  const r = await fetch(API + `/api/friends/${userId}`, {
    method: "DELETE",
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function likePost(id) {
  const r = await fetch(`${API}/api/posts/${id}/like`, {
    method: "POST",
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function addComment(postId, text) {
  const r = await fetch(`${API}/api/posts/${postId}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() },
    body: JSON.stringify({ text })
  });
  return r.json();
}

export async function deleteComment(postId, commentId) {
  const r = await fetch(`${API}/api/posts/${postId}/comments/${commentId}`, {
    method: "DELETE",
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function deletePost(id) {
  const r = await fetch(`${API}/api/posts/${id}`, {
    method: "DELETE",
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function getGroupPosts(id) {
  const r = await fetch(API + `/api/groups/${id}/posts`, {
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function deleteGroupApi(id) {
  const r = await fetch(API + `/api/groups/${id}`, {
    method: "DELETE",
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function getUserPublic(id) {
  const r = await fetch(API + `/api/users/${id}`, {
    headers: { Authorization: "Bearer " + token() }
  });
  const j = await r.json();
  return j?.user || j;
}

export async function getPostsByAuthor(authorId, page = 1, limit = 20) {
  const r = await fetch(API + `/api/posts?author=${encodeURIComponent(authorId)}&page=${page}&limit=${limit}`, {
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function searchPosts({ q="", ingredient="", minPrep="", maxPrep="", difficulty="" } = {}) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (ingredient) params.set("ingredient", ingredient);
  if (minPrep !== "" && minPrep != null) params.set("minPrep", String(minPrep));
  if (maxPrep !== "" && maxPrep != null) params.set("maxPrep", String(maxPrep));
  if (["קל","בינוני","קשה"].includes(difficulty)) params.set("difficulty", difficulty);
  const r = await fetch(API + "/api/posts/search?" + params.toString(), {
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function searchUsers(q, page = 1, limit = 20) {
  const r = await fetch(API + `/api/users/search?q=${encodeURIComponent(q)}&page=${page}&limit=${limit}`, {
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function getUserPosts(userId) {
  const r = await fetch(API + `/api/posts/user/${userId}`, {
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function getTopGroups(limit = 5) {
  const r = await fetch(API + `/api/analytics/top-groups?limit=${limit}`, {
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}

export async function getPostsPerMonth() {
  const r = await fetch(API + "/api/analytics/posts-per-month", {
    headers: { Authorization: "Bearer " + token() }
  });
  return r.json();
}