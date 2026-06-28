const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret';

// Middleware for Auth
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

// Update Profile
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { bio, taughtSkills, wantedSkills, location } = req.body; // location: [lng, lat]
    
    const updateData = { bio, taughtSkills, wantedSkills };
    if (location) {
      updateData.location = { type: 'Point', coordinates: location };
    }

    const user = await User.findByIdAndUpdate(req.userId, updateData, { new: true }).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Find Nearby Users with Matching Skills
router.get('/nearby', authMiddleware, async (req, res) => {
  try {
    const { lng, lat, distance = 10000 } = req.query; // default 10km
    const user = await User.findById(req.userId);

    const matches = await User.find({
      _id: { $ne: req.userId },
      taughtSkills: { $in: user.wantedSkills },
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: parseInt(distance)
        }
      }
    }).select('name bio taughtSkills wantedSkills location rating');

    res.json(matches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Rate / Review a User
router.post('/:id/rate', authMiddleware, async (req, res) => {
  try {
    const { rating } = req.body;
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Calculate new average rating
    const currentReviewsCount = user.reviews || 0;
    const currentRating = user.rating || 0;

    const newReviewsCount = currentReviewsCount + 1;
    const newRating = ((currentRating * currentReviewsCount) + parseFloat(rating)) / newReviewsCount;

    user.reviews = newReviewsCount;
    user.rating = newRating;

    await user.save();
    res.json({ rating: user.rating, reviews: user.reviews });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
