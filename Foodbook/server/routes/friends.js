const express = require("express");
const auth = require("../middleware/auth");
const {
  sendRequest,
  listIncoming,
  listOutgoing,
  respond,
  cancel,
  listFriends,
  unfriend,
  listUpdates
} = require("../controllers/friendsController");

const router = express.Router();

router.post("/requests/:toId", auth, sendRequest);
router.get("/requests/incoming", auth, listIncoming);
router.get("/requests/outgoing", auth, listOutgoing);
router.post("/requests/:id/respond", auth, respond);
router.delete("/requests/:id", auth, cancel);
router.get("/updates", auth, listUpdates);
router.get("/", auth, listFriends);
router.delete("/:friendId", auth, unfriend);

module.exports = router;