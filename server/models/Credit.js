const mongoose = require('mongoose');

const CreditSchema = new mongoose.Schema({
    tokenId: { type: Number, required: true, index: true },
    owner: { type: String, required: true, lowercase: true, index: true },
    quantity: { type: Number, required: true },
    projectId: { type: String, required: true },
    name: { type: String },
    vintage: { type: String, required: true },
    serialNumber: { type: String },
    registry: { type: String },
    metadataURI: { type: String },
    imageUrl: { type: String },
    isVerified: { type: Boolean, default: false },
    isRetired: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
});

// Compound unique index: allows same tokenId for different owners (ERC-1155 fractional ownership)
CreditSchema.index({ tokenId: 1, owner: 1 }, { unique: true });

module.exports = mongoose.model('Credit', CreditSchema);
