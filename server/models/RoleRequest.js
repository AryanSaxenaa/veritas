const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    requestedRole: {
        type: String,
        enum: ['issuer', 'verifier'],
        required: true
    },
    justification: { type: String, required: true },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },
    walletAddress: { type: String }, // Optional, helpful for Admin review
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('RoleRequest', requestSchema);
