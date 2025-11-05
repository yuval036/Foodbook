require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const jwt = require("jsonwebtoken");
const http = require("http");

const ChatMessage = require("./models/ChatMessage");

const app = express();
app.use(cors()); // אם צריך, אפשר לשים: cors({ origin: "http://localhost:5173" })
app.use(express.json());

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/api/health", (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.use("/api/messages", require("./routes/messages"));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/users", require("./routes/user"));
app.use("/api/posts", require("./routes/posts"));
app.use("/api/upload", require("./routes/upload"));
app.use("/api/groups", require("./routes/groups"));
app.use("/api/friends", require("./routes/friends"));
app.use("/api/analytics", require("./routes/analytics"));

const server = http.createServer(app);
const { Server } = require("socket.io");
const io = new Server(server, {
  cors: { origin: "*" },           
  pingInterval: 20000,
  pingTimeout: 30000,
});

io.use((socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace(/^Bearer\s+/, "");

    if (!token) {
      console.error("[socket auth] no token");
      return next(new Error("no token"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = String(decoded.uid || decoded.id || "");
    if (!socket.userId) {
      console.error("[socket auth] bad token payload");
      return next(new Error("bad token"));
    }

    console.log("[socket auth OK] userId:", socket.userId);
    next();
  } catch (e) {
    console.error("[socket auth FAIL]", e.message);
    next(new Error("bad token"));
  }
});

io.on("connection", (socket) => {
  if (!socket.userId) {
    socket.disconnect(true);
    return;
  }

  const uid = String(socket.userId);
  socket.join(uid);
  console.log("socket connected:", socket.id, "as", uid);

  socket.on("pm", async (payload, cb) => {
    try {
      if (!socket.userId) {
        cb && cb({ error: "not authenticated" });
        return;
      }

      const to = String(payload?.to || "");
      const text = String(payload?.text || "").trim();
      if (!to || !text) {
        cb && cb({ error: "missing to/text" });
        return;
      }

      const msg = await ChatMessage.create({ from: uid, to, text });

      const out = {
        _id: String(msg._id),
        from: uid,
        to,
        text,
        createdAt: msg.createdAt,
      };

      io.to(uid).emit("pm", out);
      io.to(to).emit("pm", out);

      cb && cb({ ok: true, id: String(msg._id) });
    } catch (e) {
      console.error("pm error:", e);
      cb && cb({ error: "server error" });
    }
  });

  socket.on("disconnect", (reason) => {
    console.log("socket disconnected:", socket.id, reason);
  });
});

async function start() {
  try {
    if (!process.env.MONGO_URI) throw new Error("Missing MONGO_URI");
    if (!process.env.JWT_SECRET) throw new Error("Missing JWT_SECRET");

    await mongoose.connect(process.env.MONGO_URI);
    console.log("[mongo] connected");

    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () =>
      console.log(`Server listening on http://localhost:${PORT}`)
    );
  } catch (err) {
    console.error("Failed to start:", err);
    process.exit(1);
  }
}

process.on("unhandledRejection", (r) => console.error("unhandledRejection:", r));
process.on("uncaughtException", (e) => console.error("uncaughtException:", e));

start();