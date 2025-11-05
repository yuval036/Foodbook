const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, default: "" },          
    imageUrl: { type: String, default: "" },
    videoUrl: { type: String, default: "" },      
    group: { type: mongoose.Schema.Types.ObjectId, ref: "Group", default: null },
    targetUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    recipeTitle: { type: String, default: "" },
    ingredients: { type: [String], default: [] },
    steps: { type: [String], default: [] },
    prepMinutes: { type: Number, default: null },
    difficulty: { type: String, enum: ["", "קל", "בינוני", "קשה"], default: "" },

    likes: { type: [mongoose.Schema.Types.ObjectId], ref: "User", default: [] },
    comments: { type: [commentSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Post || mongoose.model("Post", postSchema);