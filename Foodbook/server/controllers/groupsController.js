const Group = require("../models/Group");
const GroupRequest = require("../models/GroupRequest");
const Post = require("../models/Post");

exports.createGroup = async (req, res) => {
  try {
    const { name, description } = req.body || {};
    const n = (name || "").trim();
    if (!n) return res.status(400).json({ error: "Group name is required" });
    const exists = await Group.findOne({ nameLower: n.toLowerCase() });
    if (exists) return res.status(409).json({ error: "Group name already exists" });
    const g = await Group.create({
      name: n,
      description: (description || "").trim(),
      owner: req.userId,
      members: [req.userId],
      nameLower: n.toLowerCase()
    });
    const populated = await Group.findById(g._id)
      .populate("owner", "name avatarUrl")
      .populate("members", "name avatarUrl");
    res.status(201).json(populated);
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.listGroups = async (req, res) => {
  try {
    const mine = String(req.query.mine || "").toLowerCase() === "true";
    if (!mine) return res.json([]);
    const items = await Group.find({ members: req.userId })
      .sort({ createdAt: -1 })
      .populate("owner", "name")
      .lean();
    res.json(items);
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.getGroup = async (req, res) => {
  try {
    const g = await Group.findById(req.params.id)
      .populate("owner", "name avatarUrl")
      .populate("members", "name avatarUrl");
    if (!g) return res.status(404).json({ error: "Not found" });
    const isMember = g.members.some(m => String(m._id || m) === req.userId);
    const myPendingReq = await GroupRequest.findOne({
      group: g._id,
      from: req.userId,
      status: "pending"
    }).select("_id status");
    res.json({ group: g, isMember, myPendingReq });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.searchGroups = async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    const page = Math.max(parseInt(req.query.page || "1"), 1);
    const limit = Math.min(parseInt(req.query.limit || "20"), 50);
    const skip = (page - 1) * limit;
    if (!q) return res.json({ items: [], total: 0, page, limit });
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const [items, total] = await Promise.all([
      Group.find({ $or: [{ name: rx }, { description: rx }] })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("name description owner members createdAt")
        .populate("owner", "name"),
      Group.countDocuments({ $or: [{ name: rx }, { description: rx }] })
    ]);
    res.json({ items, total, page, limit });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.requestJoin = async (req, res) => {
  try {
    const g = await Group.findById(req.params.id).select("_id members");
    if (!g) return res.status(404).json({ error: "Not found" });
    if (g.members.some(m => String(m) === req.userId)) return res.status(409).json({ error: "Already a member" });
    const exists = await GroupRequest.findOne({ group: g._id, from: req.userId, status: "pending" });
    if (exists) return res.status(409).json({ error: "Request already pending", requestId: exists._id });
    const gr = await GroupRequest.create({ group: g._id, from: req.userId, status: "pending" });
    res.status(201).json({ ok: true, requestId: gr._id });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.cancelJoin = async (req, res) => {
  try {
    const gr = await GroupRequest.findById(req.params.reqId);
    if (!gr || gr.status !== "pending") return res.status(404).json({ error: "Request not found" });
    if (String(gr.from) !== req.userId) return res.status(403).json({ error: "Forbidden" });
    gr.status = "canceled";
    await gr.save();
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.listIncomingForGroup = async (req, res) => {
  try {
    const g = await Group.findById(req.params.id).select("_id owner");
    if (!g) return res.status(404).json({ error: "Not found" });
    if (String(g.owner) !== req.userId) return res.status(403).json({ error: "Forbidden" });
    const list = await GroupRequest.find({ group: g._id, status: "pending" })
      .sort({ createdAt: -1 })
      .populate("from", "name email avatarUrl");
    res.json(list);
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.respondJoin = async (req, res) => {
  try {
    const action = String((req.body || {}).action || "").toLowerCase();
    if (!["accept", "reject"].includes(action)) return res.status(400).json({ error: "Invalid action" });
    const gr = await GroupRequest.findById(req.params.reqId);
    if (!gr || gr.status !== "pending") return res.status(404).json({ error: "Request not found" });
    const g = await Group.findById(gr.group).select("_id owner members");
    if (!g) return res.status(404).json({ error: "Group not found" });
    if (String(g.owner) !== req.userId) return res.status(403).json({ error: "Forbidden" });
    if (action === "reject") {
      gr.status = "rejected";
      await gr.save();
      return res.json({ ok: true, status: "rejected" });
    }
    gr.status = "accepted";
    await gr.save();
    if (!g.members.some(m => String(m) === String(gr.from))) {
      g.members.push(gr.from);
      await g.save();
    }
    res.json({ ok: true, status: "accepted" });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.leaveGroup = async (req, res) => {
  try {
    const g = await Group.findById(req.params.id);
    if (!g) return res.status(404).json({ error: "Not found" });
    if (String(g.owner) === req.userId) return res.status(400).json({ error: "Owner cannot leave the group" });
    const before = g.members.length;
    g.members = g.members.filter(m => String(m) !== req.userId);
    if (g.members.length !== before) await g.save();
    res.json({ ok: true, membersCount: g.members.length });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.deleteGroup = async (req, res) => {
  try {
    const g = await Group.findById(req.params.id).select("owner");
    if (!g) return res.status(404).json({ error: "Group not found" });
    if (String(g.owner) !== req.userId) return res.status(403).json({ error: "Forbidden" });
    await Post.deleteMany({ group: g._id });
    await GroupRequest.deleteMany({ group: g._id });
    await g.deleteOne();
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.groupPosts = async (req, res) => {
  try {
    const items = await Post.find({ group: req.params.id })
      .sort({ createdAt: -1 })
      .populate("author", "name avatarUrl")
      .populate("comments.author", "name avatarUrl")
      .populate("group", "owner");
    res.json({ items });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};