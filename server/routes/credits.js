const express = require('express');
const router = express.Router();
const Credit = require('../models/Credit');
const auth = require('../middleware/authMiddleware');

// Get credits (optional filter by owner)
router.get('/', async (req, res) => {
    try {
        const { owner } = req.query;
        let query = {};
        if (owner) {
            query.owner = owner.toLowerCase();
        }
        const credits = await Credit.find(query);
        res.json({ credits });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get ALL credits (for Verifier/Admin dashboards)
router.get('/all', async (req, res) => {
    try {
        // Return ALL credits so verifier can filter pending ones
        const credits = await Credit.find({});
        res.json(credits); // Return ARRAY directly to match Verifier.tsx expectation
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get PENDING (unverified) credits only - for Verifier dashboard
router.get('/pending', async (req, res) => {
    try {
        const credits = await Credit.find({ isVerified: false, isRetired: false });
        res.json(credits);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get VERIFIED credits only - for marketplace eligibility
router.get('/verified', async (req, res) => {
    try {
        const { owner } = req.query;
        let query = { isVerified: true, isRetired: false };
        if (owner) {
            query.owner = owner.toLowerCase();
        }
        const credits = await Credit.find(query);
        res.json({ credits });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Update credit metadata (name, imageUrl) after issuance
router.post('/update-metadata', auth, async (req, res) => {
    try {
        const { projectId, name, imageUrl } = req.body;
        
        if (!projectId) {
            return res.status(400).json({ message: 'Project ID is required' });
        }

        const updateData = {};
        if (name) updateData.name = name;
        if (imageUrl) updateData.imageUrl = imageUrl;

        // Update all credits with this projectId
        const result = await Credit.updateMany(
            { projectId },
            { $set: updateData }
        );

        res.json({ message: 'Metadata updated', modifiedCount: result.modifiedCount });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Sync Routes REMOVED: Replaced by Blockchain Indexer
// The indexer listens to contract events and updates the DB automatically.

module.exports = router;
