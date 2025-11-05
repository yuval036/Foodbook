const mongoose = require("mongoose");

const groupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    nameLower: { type: String, unique: true, index: true },
    description: { type: String, default: "", trim: true, maxlength: 500 },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }]
  },
  { timestamps: true }
);

groupSchema.index({ name: 1 }, { unique: false });

groupSchema.pre('save', function(next){
  if (this.name) this.nameLower = this.name.trim().toLowerCase();
  next();
});

groupSchema.pre('findOneAndUpdate', function(next){
  const update = this.getUpdate() || {};
  if (update.name) {
    update.nameLower = update.name.trim().toLowerCase();
    this.setUpdate(update);
  }
  next();
});

module.exports = mongoose.model("Group", groupSchema);