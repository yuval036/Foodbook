const express = require("express");
const auth = require("../middleware/auth");
const {
  create,
  list,
  getOne,
  search,
  feed,
  toggleLike,
  addComment,
  deleteComment,
  deletePost,
  listForUserWall, 
} = require("../controllers/postsController");

const router = express.Router();
router.post("/", auth, create);
router.get("/", auth, list);
router.get("/feed", auth, feed);
router.get("/search", search);
router.get("/user/:userId", auth, listForUserWall);
router.get("/:id", auth, getOne);
router.post("/:id/like", auth, toggleLike);
router.post("/:id/comments", auth, addComment);
router.delete("/:postId/comments/:commentId", auth, deleteComment);
router.delete("/:id", auth, deletePost);

module.exports = router;