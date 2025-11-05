const express = require("express");
const auth = require("../middleware/auth");
const {
  createGroup,
  listGroups,
  getGroup,
  searchGroups,
  requestJoin,
  cancelJoin,
  listIncomingForGroup,
  respondJoin,
  leaveGroup,
  deleteGroup,
  groupPosts
} = require("../controllers/groupsController");

const router = express.Router();

router.get("/search", searchGroups);
router.post("/", auth, createGroup);
router.get("/", auth, listGroups);
router.get("/:id", auth, getGroup);
router.get("/:id/posts", auth, groupPosts);
router.post("/:id/request", auth, requestJoin);
router.post("/requests/:reqId/cancel", auth, cancelJoin);
router.get("/:id/requests", auth, listIncomingForGroup);
router.post("/requests/:reqId/respond", auth, respondJoin);
router.post("/:id/leave", auth, leaveGroup);
router.delete("/:id", auth, deleteGroup);

module.exports = router;