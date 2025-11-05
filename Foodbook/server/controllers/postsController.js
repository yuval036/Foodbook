const Post  = require("../models/Post");
const Group = require("../models/Group");
const User  = require("../models/User");

function rxEsc(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

exports.create = async (req, res) => {
  try {
    const {
      text,
      imageUrl,
      videoUrl,
      groupId,
      targetUserId,
      recipeTitle,
      ingredients,
      steps,
      prepMinutes,
      difficulty
    } = req.body || {};

    if (groupId && targetUserId) {
      return res.status(400).json({ error: "Choose either groupId or targetUserId" });
    }

    if (targetUserId) {
      let targetRef = null;
      if (String(targetUserId) === String(req.userId)) {
        targetRef = req.userId;
      } else {
        const target = await User.findById(targetUserId).select("_id friends");
        if (!target) return res.status(404).json({ error: "User not found" });
        const isFriend = (target.friends || []).some(id => String(id) === String(req.userId));
        if (!isFriend) return res.status(403).json({ error: "Not friends with this user" });
        targetRef = target._id;
      }

      const cleanText = String(text || "").trim();
      const pic = imageUrl ? String(imageUrl) : "";
      const vid = videoUrl ? String(videoUrl) : "";
      if (!cleanText && !pic && !vid) {
        return res.status(400).json({ error: "Text or media is required" });
      }

      const doc = await Post.create({
        author: req.userId,
        text: cleanText,
        imageUrl: pic,
        videoUrl: vid,
        targetUser: targetRef,
        recipeTitle: "",
        ingredients: [],
        steps: [],
        prepMinutes: null,
        difficulty: ""
      });

      const saved = await Post.findById(doc._id)
        .populate("author", "name avatarUrl")
        .populate("comments.author", "name avatarUrl")
        .populate("group", "name owner");

      return res.status(201).json(saved);
    }

    const title = String(recipeTitle || "").trim();
    const ing = Array.isArray(ingredients) ? ingredients.map(x => String(x).trim()).filter(Boolean) : [];
    const prep = prepMinutes !== undefined && prepMinutes !== null && String(prepMinutes) !== "" ? Number(prepMinutes) : NaN;
    const diffOk = ["קל","בינוני","קשה"].includes(difficulty);

    if (!title) return res.status(400).json({ error: "Title is required" });
    if (!ing.length) return res.status(400).json({ error: "Ingredients are required" });
    if (!Number.isFinite(prep) || prep < 1) return res.status(400).json({ error: "Preparation time (minutes) is required" });
    if (!diffOk) return res.status(400).json({ error: "Difficulty is required" });

    let groupRef = null;
    if (groupId) {
      const g = await Group.findById(groupId).select("_id members");
      if (!g) return res.status(404).json({ error: "Group not found" });
      const isMember = (g.members || []).some(m => String(m) === String(req.userId));
      if (!isMember) return res.status(403).json({ error: "Join the group to post" });
      groupRef = g._id;
    }

    const normSteps = Array.isArray(steps) ? steps.map(x => String(x).trim()).filter(Boolean) : [];

    let finalText = String(text || "").trim();
    if (!finalText) {
      const parts = [];
      if (title) parts.push(`כותרת: ${title}`);
      if (ing.length) parts.push(`מצרכים:\n• ${ing.join("\n• ")}`);
      if (normSteps.length) parts.push(`שלבים:\n${normSteps.map((st,i)=>`${i+1}. ${st}`).join("\n")}`);
      if (Number.isFinite(prep) || diffOk) {
        parts.push(`זמן הכנה: ${Number.isFinite(prep) ? (prep + " דק") : ""}${Number.isFinite(prep) && diffOk ? " | " : ""}${diffOk ? ("קושי: " + difficulty) : ""}`);
      }
      finalText = parts.join("\n\n");
    }
    if (!finalText) return res.status(400).json({ error: "Missing text" });

    const doc = await Post.create({
      author: req.userId,
      text: finalText,
      imageUrl: imageUrl || "",
      videoUrl: videoUrl || "",
      group: groupRef,
      recipeTitle: title,
      ingredients: ing,
      steps: normSteps,
      prepMinutes: prep,
      difficulty
    });

    const saved = await Post.findById(doc._id)
      .populate("author", "name avatarUrl")
      .populate("comments.author", "name avatarUrl")
      .populate("group", "name owner");

    res.status(201).json(saved);
  } catch (e) {
    console.error("create post error:", e);
    res.status(500).json({ error: "Server error" });
  }
};

exports.list = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit || "20"), 50);
    const page  = Math.max(parseInt(req.query.page  || "1"), 1);
    const skip  = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Post.find({})
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("author", "name avatarUrl")
        .populate("comments.author", "name avatarUrl")
        .populate("group", "name owner"),
      Post.countDocuments({})
    ]);
    res.json({ items, page, limit, total });
  } catch (e) {
    console.error("list error:", e);
    res.status(500).json({ error: "Server error" });
  }
};

exports.getOne = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate("author", "name avatarUrl")
      .populate("comments.author", "name avatarUrl")
      .populate("group", "name owner");
    if (!post) return res.status(404).json({ error: "Not found" });
    res.json(post);
  } catch (e) {
    console.error("getOne error:", e);
    res.status(500).json({ error: "Server error" });
  }
};

exports.search = async (req, res) => {
  try {
    const page  = Math.max(parseInt(req.query.page  || "1"), 1);
    const limit = Math.min(parseInt(req.query.limit || "20"), 50);
    const skip  = (page - 1) * limit;

    const q           = (req.query.q || "").trim();
    const ingredientQ = (req.query.ingredient || "").trim();
    const difficulty  = (req.query.difficulty || "").trim();
    const minPrep     = req.query.minPrep !== undefined ? Number(req.query.minPrep) : null;
    const maxPrep     = req.query.maxPrep !== undefined ? Number(req.query.maxPrep) : null;

    const filter = {};

    if (ingredientQ) {
      const parts = ingredientQ.split(",").map(s => s.trim()).filter(Boolean);
      if (parts.length) {
        filter.ingredients = { $all: parts.map(p => new RegExp(rxEsc(p), "i")) };
      }
    }

    if (["קל","בינוני","קשה"].includes(difficulty)) {
      filter.difficulty = difficulty;
    }

    if (Number.isFinite(minPrep) || Number.isFinite(maxPrep)) {
      filter.prepMinutes = {};
      if (Number.isFinite(minPrep)) filter.prepMinutes.$gte = minPrep;
      if (Number.isFinite(maxPrep)) filter.prepMinutes.$lte = maxPrep;
    }

    if (q) {
      const rx = new RegExp(rxEsc(q), "i");
      filter.$or = [{ recipeTitle: rx }, { steps: rx }, { text: rx }];
    }

    const [items, total] = await Promise.all([
      Post.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("author", "name avatarUrl")
        .populate("comments.author", "name avatarUrl")
        .populate("group", "name owner"),
      Post.countDocuments(filter)
    ]);

    res.json({ items, page, limit, total });
  } catch (e) {
    console.error("search error:", e);
    res.status(500).json({ error: "Server error" });
  }
};

exports.feed = async (req, res) => {
  try {
    const page  = Math.max(parseInt(req.query.page  || "1"), 1);
    const limit = Math.min(parseInt(req.query.limit || "10"), 50);
    const skip  = (page - 1) * limit;

    const me = req.userId;
    const meDoc  = await User.findById(me).select("friends");
    const friendIds = (meDoc?.friends || []).map(String);

    const groups = await Group.find({ members: me }).select("_id");
    const groupIds = groups.map(g => g._id);

    const filter = {
      $or: [
        { author: { $in: [me, ...friendIds] } },
        { group:  { $in: groupIds } }
      ]
    };

    const [items, total] = await Promise.all([
      Post.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("author", "name avatarUrl")
        .populate("comments.author", "name avatarUrl")
        .populate("group", "name owner"),
      Post.countDocuments(filter)
    ]);

    res.json({ items, page, limit, total });
  } catch (e) {
    console.error("feed error:", e);
    res.status(500).json({ error: "Server error" });
  }
};

exports.toggleLike = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).select("likes author");
    if (!post) return res.status(404).json({ error: "Not found" });
    const i = post.likes.findIndex(u => String(u) === String(req.userId));
    let liked = false;
    if (i >= 0) {
      post.likes.splice(i, 1);
      liked = false;
    } else {
      post.likes.push(req.userId);
      liked = true;
    }
    await post.save();

    if (liked && String(post.author) !== String(req.userId)) {
      try {
        const Activity = require("../models/Activity");
        await Activity.create({
          type: "like",
          actor: req.userId,
          targetUser: post.author,
          post: post._id
        });
      } catch {}
    }

    res.json({ likesCount: post.likes.length, liked });
  } catch (e) {
    console.error("toggleLike error:", e);
    res.status(500).json({ error: "Server error" });
  }
};

exports.addComment = async (req, res) => {
  try {
    const text = String(req.body.text || "").trim();
    if (!text) return res.status(400).json({ error: "Missing text" });
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: "Not found" });
    const comment = { author: req.userId, text };
    post.comments.push(comment);
    await post.save();

    if (String(post.author) !== String(req.userId)) {
      try {
        const Activity = require("../models/Activity");
        await Activity.create({
          type: "comment",
          actor: req.userId,
          targetUser: post.author,
          post: post._id
        });
      } catch {}
    }

    const populated = await Post.findById(post._id)
      .populate("comments.author", "name avatarUrl")
      .select("comments");
    res.status(201).json(populated.comments[populated.comments.length - 1]);
  } catch (e) {
    console.error("addComment error:", e);
    res.status(500).json({ error: "Server error" });
  }
};

exports.deleteComment = async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ error: "Not found" });
    const idx = post.comments.findIndex(c => String(c._id) === String(req.params.commentId));
    if (idx === -1) return res.status(404).json({ error: "Comment not found" });
    if (String(post.comments[idx].author) !== String(req.userId)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    post.comments.splice(idx, 1);
    await post.save();
    res.json({ ok: true });
  } catch (e) {
    console.error("deleteComment error:", e);
    res.status(500).json({ error: "Server error" });
  }
};

exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).populate("group", "owner");
    if (!post) return res.status(404).json({ error: "Post not found" });

    const isAuthor     = String(post.author) === String(req.userId);
    const isGroupOwner = post.group && String(post.group.owner) === String(req.userId);
    if (!isAuthor && !isGroupOwner) {
      return res.status(403).json({ error: "Not allowed to delete this post" });
    }

    await post.deleteOne();
    res.json({ ok: true });
  } catch (e) {
    console.error("deletePost error:", e);
    res.status(500).json({ error: "Server error" });
  }
};

exports.listForUserWall = async (req, res) => {
  try {
    const userId = req.params.userId;                 // תואם ל-route
    const page   = Math.max(parseInt(req.query.page  || "1"), 1);
    const limit  = Math.min(parseInt(req.query.limit || "20"), 50);
    const skip   = (page - 1) * limit;

    const filter = { targetUser: userId };            // רק פוסטים לקיר

    const [items, total] = await Promise.all([
      Post.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("author", "name avatarUrl")
        .populate("comments.author", "name avatarUrl")
        .populate("group", "name owner"),
      Post.countDocuments(filter)
    ]);

    res.json({ items, page, limit, total });
  } catch (e) {
    console.error("listForUserWall error:", e);
    res.status(500).json({ error: "Server error" });
  }
};