const express = require('express');
const { query, validationResult } = require('express-validator');
const User = require('../models/User');
const Repository = require('../models/Repository');
const { authenticateToken, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/users/search
// @desc    Search users
// @access  Public
router.get('/search', [
  query('q')
    .notEmpty()
    .withMessage('Search query is required')
    .isLength({ max: 100 })
    .withMessage('Search query cannot exceed 100 characters'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { q, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const query = {
      $or: [
        { username: { $regex: q, $options: 'i' } },
        { fullName: { $regex: q, $options: 'i' } }
      ]
    };

    const users = await User.find(query)
      .select('-password -email')
      .sort({ username: 1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(query);

    res.json({
      users,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalUsers: total,
        hasNext: skip + users.length < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({
      message: 'Failed to search users',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/users/:username
// @desc    Get user profile
// @access  Public
router.get('/:username', [
  optionalAuth
], async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username })
      .select('-password');

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    // Get user's public repositories
    const repositories = await Repository.find({
      owner: user._id,
      isPrivate: false
    })
      .populate('lastCommit', 'message hash createdAt')
      .populate('lastCommit.author', 'username fullName avatar')
      .sort({ updatedAt: -1 })
      .limit(10);

    // Get repository statistics
    const stats = await Promise.all([
      Repository.countDocuments({ owner: user._id }),
      Repository.countDocuments({ owner: user._id, isPrivate: false }),
      Repository.countDocuments({ stars: user._id })
    ]);

    const [totalRepos, publicRepos, starredRepos] = stats;

    res.json({
      user: {
        id: user._id,
        username: user.username,
        fullName: user.fullName,
        avatar: user.avatar,
        bio: user.bio,
        location: user.location,
        website: user.website,
        createdAt: user.createdAt,
        lastActive: user.lastActive
      },
      repositories,
      stats: {
        totalRepositories: totalRepos,
        publicRepositories: publicRepos,
        starredRepositories: starredRepos
      }
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({
      message: 'Failed to fetch user profile',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/users/:username/repos
// @desc    Get user's repositories
// @access  Public
router.get('/:username/repos', [
  optionalAuth,
  query('type')
    .optional()
    .isIn(['all', 'public', 'private'])
    .withMessage('Type must be one of: all, public, private'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { type = 'public', page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const user = await User.findOne({ username: req.params.username });
    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    let query = { owner: user._id };

    // Check if requesting user can see private repos
    const canSeePrivate = req.user && (
      req.user._id.toString() === user._id.toString() ||
      req.user.role === 'admin'
    );

    if (type === 'public') {
      query.isPrivate = false;
    } else if (type === 'private' && !canSeePrivate) {
      return res.status(403).json({
        message: 'Access denied. Cannot view private repositories.'
      });
    } else if (type === 'private') {
      query.isPrivate = true;
    }

    const repositories = await Repository.find(query)
      .populate('owner', 'username fullName avatar')
      .populate('lastCommit', 'message hash createdAt')
      .populate('lastCommit.author', 'username fullName avatar')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Repository.countDocuments(query);

    res.json({
      repositories,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalRepositories: total,
        hasNext: skip + repositories.length < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get user repositories error:', error);
    res.status(500).json({
      message: 'Failed to fetch user repositories',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/users/:username/starred
// @desc    Get user's starred repositories
// @access  Public
router.get('/:username/starred', [
  optionalAuth,
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const user = await User.findOne({ username: req.params.username });
    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    const repositories = await Repository.find({
      stars: user._id,
      isPrivate: false // Only show public starred repos
    })
      .populate('owner', 'username fullName avatar')
      .populate('lastCommit', 'message hash createdAt')
      .populate('lastCommit.author', 'username fullName avatar')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Repository.countDocuments({
      stars: user._id,
      isPrivate: false
    });

    res.json({
      repositories,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalRepositories: total,
        hasNext: skip + repositories.length < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get starred repositories error:', error);
    res.status(500).json({
      message: 'Failed to fetch starred repositories',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/users/:username/activity
// @desc    Get user's activity (recent commits)
// @access  Public
router.get('/:username/activity', [
  optionalAuth,
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const user = await User.findOne({ username: req.params.username });
    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    // Get user's commits from public repositories
    const Commit = require('../models/Commit');
    const commits = await Commit.find({
      author: user._id
    })
      .populate('repository', 'name isPrivate')
      .populate('author', 'username fullName avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Filter out commits from private repositories if user is not the owner
    const canSeePrivate = req.user && (
      req.user._id.toString() === user._id.toString() ||
      req.user.role === 'admin'
    );

    const filteredCommits = commits.filter(commit => 
      !commit.repository.isPrivate || canSeePrivate
    );

    const total = await Commit.countDocuments({
      author: user._id
    });

    res.json({
      commits: filteredCommits,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalCommits: total,
        hasNext: skip + filteredCommits.length < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get user activity error:', error);
    res.status(500).json({
      message: 'Failed to fetch user activity',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

module.exports = router;
