const path = require("path");
const fs = require("fs");
const multer = require("multer");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const base = path.basename(file.originalname || "file", ext).replace(/\s+/g, "_");
    const unique = `${Date.now()}_${Math.random().toString(36).slice(2,8)}`;
    cb(null, `${base}-${unique}${ext || ""}`);
  }
});

function isImage(m) { return /image\/(png|jpe?g|gif|webp)/i.test(m); }
function isVideo(m) { return /video\/(mp4|webm|ogg)/i.test(m); }

const fileFilter = (req, file, cb) => {
  const ok = isImage(file.mimetype) || isVideo(file.mimetype);
  cb(ok ? null : new Error("Only image or video files allowed"), ok);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 20 * 1024 * 1024 }
});

exports.upload = upload;

exports.handleUpload = (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file" });
  res.json({ url: `/uploads/${req.file.filename}` });
};