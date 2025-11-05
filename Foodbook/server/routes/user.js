const express = require("express");
const auth = require("../middleware/auth");
const { me, deleteMe, search, getPublic, getUserPosts } = require("../controllers/usersController");

const router = express.Router();

router.get("/me", auth, me);
router.delete("/me", auth, deleteMe);
router.get("/search", auth, search);
router.get("/:id/posts", auth, getUserPosts);
router.get("/:id", auth, getPublic);

module.exports = router;