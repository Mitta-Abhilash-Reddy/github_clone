const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Repository = require('../models/Repository');
const User = require('../models/User');
const { authenticateToken, optionalAuth, checkRepositoryPermission } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/repos
// @desc    Get repositories (user's repos or public repos)
// @access  Private/Public
router.get('/', [
  optionalAuth,
  query('type')
    .optional()
    .isIn(['all', 'public', 'private', 'starred'])
    .withMessage('Type must be one of: all, public, private, starred'),
  query('search')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Search term cannot exceed 100 characters'),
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

    const { type = 'all', search, page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    let query = {};

    // If user is authenticated, show their repos or public repos
    if (req.user) {
      switch (type) {
        case 'public':
          query = { isPrivate: false };
          break;
        case 'private':
          query = { 
            $or: [
              { owner: req.user._id, isPrivate: true },
              { 'collaborators.user': req.user._id, isPrivate: true }
            ]
          };
          break;
        case 'starred':
          query = { stars: req.user._id };
          break;
        case 'all':
        default:
          query = {
            $or: [
              { owner: req.user._id },
              { 'collaborators.user': req.user._id },
              { isPrivate: false }
            ]
          };
          break;
      }
    } else {
      // For unauthenticated users, only show public repos
      query = { isPrivate: false };
    }

    // Add search functionality
    if (search) {
      query.$and = [
        {
          $or: [
            { name: { $regex: search, $options: 'i' } },
            { description: { $regex: search, $options: 'i' } },
            { tags: { $in: [new RegExp(search, 'i')] } }
          ]
        }
      ];
    }

    const repositories = await Repository.find(query)
      .populate('owner', 'username fullName avatar')
      .populate('lastCommit', 'message hash createdAt')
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
    console.error('Get repositories error:', error);
    res.status(500).json({
      message: 'Failed to fetch repositories',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/repos/:id
// @desc    Get single repository
// @access  Private/Public
router.get('/:id', [
  optionalAuth
], async (req, res) => {
  try {
    const repository = await Repository.findById(req.params.id)
      .populate('owner', 'username fullName avatar bio location website')
      .populate('collaborators.user', 'username fullName avatar')
      .populate('lastCommit', 'message hash createdAt author')
      .populate('lastCommit.author', 'username fullName avatar');

    if (!repository) {
      return res.status(404).json({
        message: 'Repository not found'
      });
    }

    // Check if user has access to private repository
    if (repository.isPrivate && (!req.user || !repository.hasPermission(req.user._id))) {
      return res.status(403).json({
        message: 'Access denied. This is a private repository.'
      });
    }

    res.json({ repository });
  } catch (error) {
    console.error('Get repository error:', error);
    res.status(500).json({
      message: 'Failed to fetch repository',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   POST /api/repos
// @desc    Create new repository
// @access  Private
router.post('/', [
  authenticateToken,
  body('name')
    .isLength({ min: 1, max: 100 })
    .withMessage('Repository name must be between 1 and 100 characters')
    .matches(/^[a-zA-Z0-9._-]+$/)
    .withMessage('Repository name can only contain letters, numbers, dots, underscores, and hyphens'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('isPrivate')
    .optional()
    .isBoolean()
    .withMessage('isPrivate must be a boolean value'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('tags.*')
    .isLength({ max: 30 })
    .withMessage('Each tag cannot exceed 30 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { name, description = '', isPrivate = false, tags = [] } = req.body;

    // Check if repository name already exists for this user
    const existingRepo = await Repository.findOne({
      name,
      owner: req.user._id
    });

    if (existingRepo) {
      return res.status(400).json({
        message: 'Repository with this name already exists'
      });
    }

    const repository = new Repository({
      name,
      description,
      owner: req.user._id,
      isPrivate,
      tags
    });

    await repository.save();

    await repository.populate('owner', 'username fullName avatar');

    res.status(201).json({
      message: 'Repository created successfully',
      repository
    });
  } catch (error) {
    console.error('Create repository error:', error);
    res.status(500).json({
      message: 'Failed to create repository',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   PUT /api/repos/:id
// @desc    Update repository
// @access  Private (Owner or Admin)
router.put('/:id', [
  authenticateToken,
  checkRepositoryPermission('write'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('isPrivate')
    .optional()
    .isBoolean()
    .withMessage('isPrivate must be a boolean value'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('tags.*')
    .isLength({ max: 30 })
    .withMessage('Each tag cannot exceed 30 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { description, isPrivate, tags } = req.body;
    const updateData = {};

    if (description !== undefined) updateData.description = description;
    if (isPrivate !== undefined) updateData.isPrivate = isPrivate;
    if (tags !== undefined) updateData.tags = tags;

    const repository = await Repository.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('owner', 'username fullName avatar');

    res.json({
      message: 'Repository updated successfully',
      repository
    });
  } catch (error) {
    console.error('Update repository error:', error);
    res.status(500).json({
      message: 'Failed to update repository',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   DELETE /api/repos/:id
// @desc    Delete repository
// @access  Private (Owner only)
router.delete('/:id', [
  authenticateToken,
  checkRepositoryPermission('admin')
], async (req, res) => {
  try {
    await Repository.findByIdAndDelete(req.params.id);

    res.json({
      message: 'Repository deleted successfully'
    });
  } catch (error) {
    console.error('Delete repository error:', error);
    res.status(500).json({
      message: 'Failed to delete repository',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   POST /api/repos/:id/star
// @desc    Star/Unstar repository
// @access  Private
router.post('/:id/star', [
  authenticateToken
], async (req, res) => {
  try {
    const repository = await Repository.findById(req.params.id);
    
    if (!repository) {
      return res.status(404).json({
        message: 'Repository not found'
      });
    }

    // Check if user has access to private repository
    if (repository.isPrivate && !repository.hasPermission(req.user._id)) {
      return res.status(403).json({
        message: 'Access denied. This is a private repository.'
      });
    }

    const result = repository.toggleStar(req.user._id);
    await repository.save();

    res.json({
      message: result.starred ? 'Repository starred' : 'Repository unstarred',
      starred: result.starred,
      starCount: repository.starCount
    });
  } catch (error) {
    console.error('Star repository error:', error);
    res.status(500).json({
      message: 'Failed to star repository',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/repos/:id/collaborators
// @desc    Get repository collaborators
// @access  Private (Repository access required)
router.get('/:id/collaborators', [
  authenticateToken,
  checkRepositoryPermission('read')
], async (req, res) => {
  try {
    const repository = await Repository.findById(req.params.id)
      .populate('collaborators.user', 'username fullName avatar');

    res.json({
      collaborators: repository.collaborators
    });
  } catch (error) {
    console.error('Get collaborators error:', error);
    res.status(500).json({
      message: 'Failed to fetch collaborators',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   POST /api/repos/:id/collaborators
// @desc    Add collaborator to repository
// @access  Private (Write permission required)
router.post('/:id/collaborators', [
  authenticateToken,
  checkRepositoryPermission('write'),
  body('username')
    .notEmpty()
    .withMessage('Username is required'),
  body('permission')
    .isIn(['read', 'write', 'admin'])
    .withMessage('Permission must be one of: read, write, admin')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { username, permission } = req.body;

    // Find user by username
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    // Check if user is already a collaborator
    const existingCollaborator = req.repository.collaborators.find(collab => 
      collab.user.toString() === user._id.toString()
    );

    if (existingCollaborator) {
      return res.status(400).json({
        message: 'User is already a collaborator'
      });
    }

    // Add collaborator
    await req.repository.addCollaborator(user._id, permission);

    res.json({
      message: 'Collaborator added successfully',
      collaborator: {
        user: {
          id: user._id,
          username: user.username,
          fullName: user.fullName,
          avatar: user.avatar
        },
        permission,
        addedAt: new Date()
      }
    });
  } catch (error) {
    console.error('Add collaborator error:', error);
    res.status(500).json({
      message: 'Failed to add collaborator',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   PUT /api/repos/:id/collaborators/:userId
// @desc    Update collaborator permission
// @access  Private (Write permission required)
router.put('/:id/collaborators/:userId', [
  authenticateToken,
  checkRepositoryPermission('write'),
  body('permission')
    .isIn(['read', 'write', 'admin'])
    .withMessage('Permission must be one of: read, write, admin')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { permission } = req.body;

    // Find the collaborator
    const collaborator = req.repository.collaborators.find(collab => 
      collab.user.toString() === req.params.userId
    );

    if (!collaborator) {
      return res.status(404).json({
        message: 'Collaborator not found'
      });
    }

    // Update permission
    collaborator.permission = permission;
    await req.repository.save();

    res.json({
      message: 'Collaborator permission updated successfully',
      collaborator: {
        user: collaborator.user,
        permission: collaborator.permission,
        addedAt: collaborator.addedAt
      }
    });
  } catch (error) {
    console.error('Update collaborator permission error:', error);
    res.status(500).json({
      message: 'Failed to update collaborator permission',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   DELETE /api/repos/:id/collaborators/:userId
// @desc    Remove collaborator from repository
// @access  Private (Write permission required)
router.delete('/:id/collaborators/:userId', [
  authenticateToken,
  checkRepositoryPermission('write')
], async (req, res) => {
  try {
    await req.repository.removeCollaborator(req.params.userId);

    res.json({
      message: 'Collaborator removed successfully'
    });
  } catch (error) {
    console.error('Remove collaborator error:', error);
    res.status(500).json({
      message: 'Failed to remove collaborator',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

module.exports = router;
