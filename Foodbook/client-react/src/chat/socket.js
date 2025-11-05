import { io } from "socket.io-client";

const API = import.meta.env.VITE_API || "http://localhost:5500";
let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(API, {
      autoConnect: false,
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      timeout: 10000,
    });

    socket.on("connect", () => console.log("socket connected", socket.id));
    socket.on("disconnect", (reason) => console.log("socket disconnected:", reason));
    socket.on("connect_error", (err) => console.error("socket error:", err?.message));
  }

  socket.auth = { token: localStorage.getItem("foodbook_token") || "" };
  if (!socket.connected) socket.connect();

  return socket;
}

export function resetSocketAuth() {
  if (!socket) return;
  socket.auth = { token: localStorage.getItem("foodbook_token") || "" };
  socket.disconnect();
  socket.connect();
}