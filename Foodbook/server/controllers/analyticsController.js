const Post = require("../models/Post");
const Group = require("../models/Group");

exports.topActiveGroups = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit || "5"), 20);
    const agg = await Post.aggregate([
      { $match: { group: { $ne: null } } },
      { $group: { _id: "$group", posts: { $sum: 1 } } },
      { $sort: { posts: -1 } },
      { $limit: limit }
    ]);
    const ids = agg.map(a => a._id);
    const groups = await Group.find({ _id: { $in: ids } }).select("name");
    const map = {};
    groups.forEach(g => { map[String(g._id)] = g.name; });
    const items = agg.map(a => ({ groupId: a._id, name: map[String(a._id)] || "Group", posts: a.posts }));
    res.json({ items });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};

exports.postsPerMonth = async (req, res) => {
  try {
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    const data = await Post.aggregate([
      { $match: { createdAt: { $gte: from } } },
      {
        $group: {
          _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" } },
          count: { $sum: 1 }
        }
      },
      { $sort: { "_id.y": 1, "_id.m": 1 } }
    ]);
    const out = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const key = data.find(x => x._id.y === y && x._id.m === m);
      out.push({ year: y, month: m, count: key ? key.count : 0 });
    }
    res.json({ items: out });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
};