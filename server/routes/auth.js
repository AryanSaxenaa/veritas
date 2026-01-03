const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const RoleRequest = require('../models/RoleRequest');
const authMiddleware = require('../middleware/authMiddleware');
const rateLimiter = require('../middleware/rateLimiter');

const { validateRegister, validateLogin } = require('../middleware/validate');

// Register
router.post('/register', rateLimiter, validateRegister, async (req, res) => {
    console.log('Register Request:', req.body.email); // Log minimal info
    try {
        const { name, email, password } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ message: 'User already exists' });

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = new User({
            name,
            email,
            password: hashedPassword
        });

        await user.save();
        console.log('User created:', user._id);

        const token = jwt.sign(
            { userId: user._id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        res.status(201).json({ user, token });
    } catch (error) {
        console.error('Register Error:', error);
        res.status(500).json({ message: 'Something went wrong', error: error.message });
    }
});

// Login
router.post('/login', rateLimiter, validateLogin, async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ message: 'User not found' });

        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) return res.status(400).json({ message: 'Invalid credentials' });

        const token = jwt.sign(
            { userId: user._id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        res.status(200).json({ result: user, token });
    } catch (error) {
        res.status(500).json({ message: 'Something went wrong', error: error.message });
    }
});

// Get User (Protected)
router.get('/me', authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.userData.userId).select('-password');
        res.json(user);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching user' });
    }
});

// Admin: Get All Users
router.get('/users', authMiddleware, async (req, res) => {
    try {
        if (req.userData.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied' });
        }
        const users = await User.find().select('-password');
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Admin: Update Role
router.put('/update-role', authMiddleware, async (req, res) => {
    try {
        if (req.userData.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied' });
        }
        const { userId, role } = req.body;
        const user = await User.findByIdAndUpdate(userId, { role }, { new: true });
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});



// --- Role Request System ---

// User: Submit Application
router.post('/request-role', authMiddleware, async (req, res) => {
    try {
        const { requestedRole, justification, walletAddress } = req.body;

        if (!['issuer', 'verifier'].includes(requestedRole)) {
            return res.status(400).json({ message: 'Invalid role requested' });
        }

        // Check if pending request exists
        const existing = await RoleRequest.findOne({
            userId: req.userData.userId,
            status: 'pending'
        });

        if (existing) {
            return res.status(400).json({ message: 'You already have a pending application.' });
        }

        const request = new RoleRequest({
            userId: req.userData.userId,
            requestedRole,
            justification,
            walletAddress
        });

        await request.save();
        res.status(201).json({ message: 'Application submitted successfully.' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Admin: Get Pending Requests
router.get('/role-requests', authMiddleware, async (req, res) => {
    try {
        if (req.userData.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied' });
        }

        const requests = await RoleRequest.find({ status: 'pending' })
            .populate('userId', 'name email')
            .sort({ createdAt: -1 });

        res.json(requests);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Admin: Approve Request
router.post('/approve-request', authMiddleware, async (req, res) => {
    try {
        if (req.userData.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied' });
        }

        const { requestId } = req.body;
        const request = await RoleRequest.findById(requestId);

        if (!request) return res.status(404).json({ message: 'Request not found' });
        if (request.status !== 'pending') return res.status(400).json({ message: 'Request already processed' });

        // Update Request Status
        request.status = 'approved';
        await request.save();

        // Update User Role
        await User.findByIdAndUpdate(request.userId, { role: request.requestedRole });

        res.json({ message: 'Request approved and user role updated.' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Admin: Reject Request
router.post('/reject-request', authMiddleware, async (req, res) => {
    try {
        if (req.userData.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied' });
        }

        const { requestId } = req.body;
        await RoleRequest.findByIdAndUpdate(requestId, { status: 'rejected' });

        res.json({ message: 'Request rejected.' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
