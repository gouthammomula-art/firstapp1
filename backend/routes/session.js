const express = require('express');
const router = express.Router();
const Session = require('../models/Session');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret';

const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Request Session
router.post('/request', authMiddleware, async (req, res) => {
  try {
    const { providerId, skill, scheduledAt } = req.body;
    const session = new Session({
      requester: req.userId,
      provider: providerId,
      skill,
      scheduledAt
    });
    await session.save();
    res.json(session);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update Session Status
router.put('/:id/status', authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const isProvider = session.provider.toString() === req.userId;
    const isRequester = session.requester.toString() === req.userId;

    if (!isProvider && !isRequester) {
      return res.status(403).json({ error: 'Not authorized to update this session' });
    }

    if (isProvider) {
      // Provider can accept, reject, or complete
      if (['accepted', 'rejected', 'completed'].includes(status)) {
        session.status = status;
      } else {
        return res.status(400).json({ error: 'Invalid status update for provider' });
      }
    } else if (isRequester) {
      // Requester can cancel (set to rejected) or complete (if accepted)
      if (status === 'rejected') {
        session.status = 'rejected';
      } else if (status === 'completed' && session.status === 'accepted') {
        session.status = 'completed';
      } else {
        return res.status(400).json({ error: 'Invalid status update for requester' });
      }
    }

    await session.save();

    const populatedSession = await Session.findById(session._id)
      .populate('requester', 'name email rating reviews')
      .populate('provider', 'name email rating reviews');

    res.json(populatedSession);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get User Sessions
router.get('/', authMiddleware, async (req, res) => {
  try {
    const sessions = await Session.find({
      $or: [{ requester: req.userId }, { provider: req.userId }]
    })
    .populate('requester', 'name email rating reviews')
    .populate('provider', 'name email rating reviews')
    .sort({ createdAt: -1 });
    
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
