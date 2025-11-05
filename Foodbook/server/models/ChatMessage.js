const mongoose = require('mongoose');
const { Schema } = mongoose;

const chatMessageSchema = new Schema({
  from:   { type: Schema.Types.ObjectId, ref: 'User', required: true },
  to:     { type: Schema.Types.ObjectId, ref: 'User', required: true }, 
  text:   { type: String, required: true, trim: true },
}, { timestamps: true });

chatMessageSchema.index({ to: 1, createdAt: -1 });
chatMessageSchema.index({ group: 1, createdAt: -1 });
chatMessageSchema.index({ from: 1, createdAt: -1 });

module.exports = mongoose.model('ChatMessage', chatMessageSchema);