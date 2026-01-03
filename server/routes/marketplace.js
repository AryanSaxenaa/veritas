const express = require('express');
const router = express.Router();
const Listing = require('../models/Listing');
const auth = require('../middleware/authMiddleware');

// Get all active listings
router.get('/listings', async (req, res) => {
    try {
        const listings = await Listing.find({ active: true }).sort({ createdAt: -1 });
        res.json({ listings });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Create new listing (Sync from frontend)
router.post('/create', auth, async (req, res) => {
    try {
        const { listingId, tokenId, seller, quantity, price, metadata } = req.body;

        const newListing = new Listing({
            listingId,
            tokenId,
            seller: seller.toLowerCase(),
            quantity,
            price,
            metadata
        });

        await newListing.save();
        res.status(201).json(newListing);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Mark listing as sold/inactive
router.post('/sold', auth, async (req, res) => {
    try {
        const { listingId } = req.body;
        const listing = await Listing.findOne({ listingId });
        if (!listing) return res.status(404).json({ message: 'Listing not found' });

        listing.active = false;
        await listing.save();
        res.json({ message: 'Listing closed' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
