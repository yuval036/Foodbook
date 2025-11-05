const express = require("express");
const auth = require("../middleware/auth");
const { upload, handleUpload } = require("../controllers/uploadsController");

const router = express.Router();
router.post("/", auth, upload.single("file"), handleUpload);

module.exports = router;