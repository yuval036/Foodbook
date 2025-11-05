const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["like", "comment"], required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    targetUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Activity", activitySchema);