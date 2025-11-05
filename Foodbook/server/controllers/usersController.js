const User = require("../models/User");
const Group = require("../models/Group");
const Post = require("../models/Post");
const GroupRequest = require("../models/GroupRequest");
const FriendRequest = require("../models/FriendRequest");

exports.me = async (req, res) => {
  try {
    const u = await User.findById(req.userId).select("_id name email avatarUrl createdAt friends");
    if (!u) return res.status(404).json({ error: "Not found" });
    res.json({
      id: String(u._id),
      name: u.name,
      email: u.email,
      avatarUrl: u.avatarUrl || "",
      createdAt: u.createdAt,
      friends: u.friends || [],
      friendsCount: (u.friends || []).length
    });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.deleteMe = async (req, res) => {
  try {
    const me = await User.findById(req.userId);
    if (!me) return res.status(404).json({ error: "User not found" });

    const ownedGroups = await Group.find({ owner: req.userId }).select("_id");
    const ownedGroupIds = ownedGroups.map(g => g._id);

    if (ownedGroupIds.length) {
      await Post.deleteMany({ group: { $in: ownedGroupIds } });
      if (GroupRequest) await GroupRequest.deleteMany({ group: { $in: ownedGroupIds } });
      await Group.deleteMany({ _id: { $in: ownedGroupIds } });
    }

    await Group.updateMany({ members: req.userId }, { $pull: { members: req.userId } });
    await Post.deleteMany({ author: req.userId });
    await Post.updateMany({ "comments.author": req.userId }, { $pull: { comments: { author: req.userId } } });
    if (GroupRequest) await GroupRequest.deleteMany({ from: req.userId });

    await me.deleteOne();
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.search = async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    const page = Math.max(parseInt(req.query.page || "1"), 1);
    const limit = Math.min(parseInt(req.query.limit || "20"), 50);
    const skip = (page - 1) * limit;
    if (!q) return res.json({ items: [], total: 0, page, limit });

    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const me = req.userId || null;

    const [items, total] = await Promise.all([
      User.find({ $or: [{ name: rx }, { email: rx }] })
        .select("_id name email avatarUrl friends createdAt")
        .skip(skip)
        .limit(limit),
      User.countDocuments({ $or: [{ name: rx }, { email: rx }] })
    ]);

    const filtered = items.filter(u => String(u._id) !== String(me));
    res.json({ items: filtered, total, page, limit });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.getPublic = async (req, res) => {
  try {
    const targetId = req.params.id;
    const me = req.userId;

    const u = await User.findById(targetId).select("_id name email avatarUrl friends createdAt");
    if (!u) return res.status(404).json({ error: "Not found" });

    const isFriend = (u.friends || []).some(f => String(f) === String(me));
    const pending = await FriendRequest.findOne({
      $or: [
        { from: me, to: targetId, status: "pending" },
        { from: targetId, to: me, status: "pending" }
      ]
    }).select("_id");

    res.json({
      user: {
        id: String(u._id),
        name: u.name,
        email: u.email || "",
        avatarUrl: u.avatarUrl || "",
        friendsCount: (u.friends || []).length,
        createdAt: u.createdAt
      },
      relation: {
        isFriend,
        pending: !!pending,
        pendingId: pending ? String(pending._id) : null
      }
    });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.getUserPosts = async (req, res) => {
  try {
    const userId = String(req.params.id);
    if (!userId) return res.status(400).json({ error: "Missing user id" });

    // לבדוק אם זה אני או חבר שלי — אחרת אין הרשאה לראות את הקיר
    if (userId !== String(req.userId)) {
      const me = await User.findById(req.userId).select("friends");
      const isFriend = (me?.friends || []).some(f => String(f) === userId);
      if (!isFriend) return res.status(403).json({ error: "Not friends" });
    }

    const items = await Post.find({
      $or: [{ author: userId }, { targetUser: userId }]
    })
      .sort({ createdAt: -1 })
      .populate("author", "name avatarUrl")
      .populate("comments.author", "name avatarUrl")
      .lean();

    res.json({ items });
  } catch (e) {
    res.status(500).json({ error: "Server error" });
  }
}