const mongoose = require('mongoose');

const ListingSchema = new mongoose.Schema({
    listingId: { type: Number, required: true, unique: true },
    tokenId: { type: Number, required: true },
    seller: { type: String, required: true, lowercase: true },
    quantity: { type: Number, required: true },
    price: { type: String, required: true }, // Store as string to handle ETH decimals safely
    active: { type: Boolean, default: true },
    metadata: { type: Object }, // Snapshot of credit metadata for display
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Listing', ListingSchema);
