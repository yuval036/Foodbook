const User = require("../models/User");
const FriendRequest = require("../models/FriendRequest");
const GroupRequest = require("../models/GroupRequest");

exports.sendRequest = async (req, res) => {
  try {
    const fromId = req.userId;
    const toId = req.params.toId;
    if (fromId === toId) return res.status(400).json({ error: "Cannot send request to yourself" });
    const [fromUser, toUser] = await Promise.all([
      User.findById(fromId).select("_id friends"),
      User.findById(toId).select("_id friends")
    ]);
    if (!toUser) return res.status(404).json({ error: "User not found" });
    const alreadyFriends =
      fromUser.friends.some(id => String(id) === toId) ||
      toUser.friends.some(id => String(id) === fromId);
    if (alreadyFriends) return res.status(409).json({ error: "Already friends" });
    const exists = await FriendRequest.findOne({
      $or: [
        { from: fromId, to: toId, status: "pending" },
        { from: toId, to: fromId, status: "pending" }
      ]
    });
    if (exists) return res.status(409).json({ error: "Request already pending" });
    const reqDoc = await FriendRequest.create({ from: fromId, to: toId, status: "pending" });
    const populated = await FriendRequest.findById(reqDoc._id)
      .populate("from", "name avatarUrl")
      .populate("to", "name avatarUrl");
    res.status(201).json(populated);
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.listIncoming = async (req, res) => {
  try {
    const list = await FriendRequest.find({ to: req.userId, status: "pending" })
      .sort({ createdAt: -1 })
      .populate("from", "name avatarUrl");
    res.json(list);
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.listOutgoing = async (req, res) => {
  try {
    const list = await FriendRequest.find({ from: req.userId, status: "pending" })
      .sort({ createdAt: -1 })
      .populate("to", "name avatarUrl");
    res.json(list);
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.respond = async (req, res) => {
  try {
    const fr = await FriendRequest.findById(req.params.id);
    if (!fr || fr.status !== "pending") return res.status(404).json({ error: "Request not found" });
    if (String(fr.to) !== req.userId) return res.status(403).json({ error: "Not your incoming request" });
    const action = (req.body.action || "").toLowerCase();
    if (!["accept", "reject"].includes(action)) return res.status(400).json({ error: "Invalid action" });
    if (action === "reject") {
      fr.status = "rejected";
      await fr.save();
      return res.json({ ok: true, status: fr.status });
    }
    fr.status = "accepted";
    await fr.save();
    await Promise.all([
      User.updateOne({ _id: fr.from }, { $addToSet: { friends: fr.to } }),
      User.updateOne({ _id: fr.to }, { $addToSet: { friends: fr.from } })
    ]);
    res.json({ ok: true, status: fr.status });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.cancel = async (req, res) => {
  try {
    const fr = await FriendRequest.findById(req.params.id);
    if (!fr || fr.status !== "pending") return res.status(404).json({ error: "Request not found" });
    if (String(fr.from) !== req.userId) return res.status(403).json({ error: "Not your outgoing request" });
    await fr.deleteOne();
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.listFriends = async (req, res) => {
  try {
    const me = await User.findById(req.userId).populate("friends", "name email avatarUrl");
    res.json(me?.friends || []);
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.unfriend = async (req, res) => {
  try {
    const a = req.userId;
    const b = req.params.friendId;
    if (a === b) return res.status(400).json({ error: "Invalid friend id" });
    await Promise.all([
      User.updateOne({ _id: a }, { $pull: { friends: b } }),
      User.updateOne({ _id: b }, { $pull: { friends: a } })
    ]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.listUpdates = async (req, res) => {
  try {
    const FriendRequest = require("../models/FriendRequest");
    const GroupRequest  = require("../models/GroupRequest");
    let Activity;
    try { Activity = require("../models/Activity"); } catch {}

    const friendAcc = await FriendRequest.find({
      from: req.userId,
      status: "accepted"
    })
      .sort({ updatedAt: -1 })
      .limit(100)
      .populate("to", "name email avatarUrl");

    const groupAcc = await GroupRequest.find({
      from: req.userId,
      status: "accepted"
    })
      .sort({ updatedAt: -1 })
      .limit(100)
      .populate("group", "name");

    const friendItems = friendAcc.map(fr => ({
      type: "friend",
      id: String(fr._id),
      at: fr.updatedAt,
      userId: String(fr.to?._id || ""),
      name: fr.to?.name || "User"
    }));

    const groupItems = groupAcc.map(gr => ({
      type: "group",
      id: String(gr._id),
      at: gr.updatedAt,
      groupId: String(gr.group?._id || ""),
      name: gr.group?.name || "Group"
    }));

    let activityItems = [];
    if (Activity) {
      const acts = await Activity.find({ targetUser: req.userId })
        .sort({ createdAt: -1 })
        .limit(100)
        .populate("actor", "name")
        .populate("post", "_id");
      activityItems = acts.map(a => ({
        type: a.type,
        id: String(a._id),
        at: a.createdAt,
        actorId: String(a.actor?._id || ""),
        actorName: a.actor?.name || "User",
        postId: String(a.post?._id || "")
      }));
    }

    const items = [...friendItems, ...groupItems, ...activityItems]
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, 50);

    res.json(items);
  } catch (err) {
    console.error("listUpdates error:", err);
    res.status(500).json({ error: "Server error" });
  }
};