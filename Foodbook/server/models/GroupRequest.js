const mongoose = require("mongoose");

const groupRequestSchema = new mongoose.Schema(
  {
    group: { type: mongoose.Schema.Types.ObjectId, ref: "Group", required: true },
    from:  { type: mongoose.Schema.Types.ObjectId, ref: "User",  required: true },
    status:{ type: String, enum: ["pending","accepted","rejected","canceled"], default: "pending" }
  },
  { timestamps: true }
);

groupRequestSchema.index({ group: 1, from: 1, status: 1 });

module.exports = mongoose.model("GroupRequest", groupRequestSchema);