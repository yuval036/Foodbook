const express = require("express");
const auth = require("../middleware/auth");
const ChatMessage = require('../models/ChatMessage');

const router = express.Router();

router.get('/:friendId', auth, async (req, res) => {
  try {
    const me = req.userId;
    const friend = req.params.friendId;
    const limit = Math.min(parseInt(req.query.limit || '50'), 100);
    const before = req.query.before ? new Date(req.query.before) : new Date();

    const items = await ChatMessage.find({
      $or: [{ from: me, to: friend }, { from: friend, to: me }],
      createdAt: { $lt: before }
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    res.json({ items: items.reverse() });
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;