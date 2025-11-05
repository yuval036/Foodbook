const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    nameLower: { type: String, unique: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    friends: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    targetUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    avatarUrl: { type: String, default: "" }
  },
  { timestamps: true }
);

userSchema.pre('save', function(next){
  if (this.name) this.nameLower = this.name.trim().toLowerCase();
  next();
});
userSchema.pre('findOneAndUpdate', function(next){
  const u = this.getUpdate() || {};
  if (u.name) {
    u.nameLower = u.name.trim().toLowerCase();
    this.setUpdate(u);
  }
  next();
});

module.exports = mongoose.model("User", userSchema);