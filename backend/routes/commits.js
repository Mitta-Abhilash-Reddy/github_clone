const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Commit = require('../models/Commit');
const Repository = require('../models/Repository');
const File = require('../models/File');
const { authenticateToken, checkRepositoryPermission } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/commits/:repoId
// @desc    Get commits for a repository
// @access  Private (Repository access required)
router.get('/:repoId', [
  authenticateToken,
  checkRepositoryPermission('read'),
  query('branch')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Branch name cannot exceed 100 characters'),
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

    const { branch = 'main', page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const query = {
      repository: req.params.repoId,
      branch
    };

    const commits = await Commit.find(query)
      .populate('author', 'username fullName avatar')
      .populate('files.fileId', 'filename path size')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Commit.countDocuments(query);

    res.json({
      commits,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalCommits: total,
        hasNext: skip + commits.length < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get commits error:', error);
    res.status(500).json({
      message: 'Failed to fetch commits',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/commits/:repoId/:commitId
// @desc    Get single commit
// @access  Private (Repository access required)
router.get('/:repoId/:commitId', [
  authenticateToken,
  checkRepositoryPermission('read')
], async (req, res) => {
  try {
    const commit = await Commit.findOne({
      _id: req.params.commitId,
      repository: req.params.repoId
    })
      .populate('author', 'username fullName avatar')
      .populate('files.fileId', 'filename path size content mimeType');

    if (!commit) {
      return res.status(404).json({
        message: 'Commit not found'
      });
    }

    res.json({ commit });
  } catch (error) {
    console.error('Get commit error:', error);
    res.status(500).json({
      message: 'Failed to fetch commit',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   POST /api/commits/:repoId
// @desc    Create new commit
// @access  Private (Write permission required)
router.post('/:repoId', [
  authenticateToken,
  checkRepositoryPermission('write'),
  body('message')
    .isLength({ min: 1, max: 500 })
    .withMessage('Commit message must be between 1 and 500 characters'),
  body('files')
    .isArray()
    .withMessage('Files must be an array'),
  body('files.*.filename')
    .notEmpty()
    .withMessage('Filename is required for each file'),
  body('files.*.status')
    .isIn(['added', 'modified', 'deleted', 'renamed'])
    .withMessage('File status must be one of: added, modified, deleted, renamed'),
  body('branch')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Branch name cannot exceed 100 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { message, files, branch = 'main' } = req.body;

    // Generate commit hash
    const hash = Commit.generateHash();

    // Process files and create file records
    const processedFiles = [];
    let totalAdditions = 0;
    let totalDeletions = 0;

    for (const fileData of files) {
      const { filename, content = '', status, additions = 0, deletions = 0 } = fileData;

      // Create file record for new/modified files
      let fileId = null;
      if (status !== 'deleted' && content) {
        const file = new File({
          filename,
          originalName: filename,
          repository: req.params.repoId,
          uploader: req.user._id,
          path: filename,
          size: Buffer.byteLength(content, 'utf8'),
          mimeType: 'text/plain',
          content,
          language: filename.split('.').pop() || 'text'
        });

        await file.save();
        fileId = file._id;
      }

      processedFiles.push({
        filename,
        fileId,
        status,
        additions,
        deletions,
        size: Buffer.byteLength(content, 'utf8')
      });

      totalAdditions += additions;
      totalDeletions += deletions;
    }

    // Create commit
    const commit = new Commit({
      repository: req.params.repoId,
      author: req.user._id,
      message,
      hash,
      files: processedFiles,
      stats: {
        additions: totalAdditions,
        deletions: totalDeletions,
        total: totalAdditions + totalDeletions
      },
      branch
    });

    await commit.save();

    // Update repository's last commit
    await Repository.findByIdAndUpdate(req.params.repoId, {
      lastCommit: commit._id
    });

    // Populate commit data for response
    await commit.populate('author', 'username fullName avatar');
    await commit.populate('files.fileId', 'filename path size');

    res.status(201).json({
      message: 'Commit created successfully',
      commit
    });
  } catch (error) {
    console.error('Create commit error:', error);
    res.status(500).json({
      message: 'Failed to create commit',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/commits/:repoId/branches
// @desc    Get all branches for a repository
// @access  Private (Repository access required)
router.get('/:repoId/branches', [
  authenticateToken,
  checkRepositoryPermission('read')
], async (req, res) => {
  try {
    const branches = await Commit.distinct('branch', {
      repository: req.params.repoId
    });

    // Get latest commit for each branch
    const branchData = await Promise.all(
      branches.map(async (branch) => {
        const latestCommit = await Commit.findOne({
          repository: req.params.repoId,
          branch
        })
          .populate('author', 'username fullName avatar')
          .sort({ createdAt: -1 });

        return {
          name: branch,
          latestCommit: latestCommit ? {
            id: latestCommit._id,
            message: latestCommit.message,
            hash: latestCommit.hash,
            author: latestCommit.author,
            createdAt: latestCommit.createdAt
          } : null
        };
      })
    );

    res.json({ branches: branchData });
  } catch (error) {
    console.error('Get branches error:', error);
    res.status(500).json({
      message: 'Failed to fetch branches',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/commits/:repoId/diff/:commitId
// @desc    Get commit diff
// @access  Private (Repository access required)
router.get('/:repoId/diff/:commitId', [
  authenticateToken,
  checkRepositoryPermission('read')
], async (req, res) => {
  try {
    const commit = await Commit.findById(req.params.commitId)
      .populate('files.fileId', 'filename path content');

    if (!commit || commit.repository.toString() !== req.params.repoId) {
      return res.status(404).json({
        message: 'Commit not found'
      });
    }

    const diff = commit.getDiff();

    res.json({
      commit: {
        id: commit._id,
        message: commit.message,
        hash: commit.hash,
        author: commit.author,
        createdAt: commit.createdAt
      },
      diff
    });
  } catch (error) {
    console.error('Get commit diff error:', error);
    res.status(500).json({
      message: 'Failed to fetch commit diff',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/commits/:repoId/files/:filename/history
// @desc    Get file history
// @access  Private (Repository access required)
router.get('/:repoId/files/:filename/history', [
  authenticateToken,
  checkRepositoryPermission('read'),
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

    const commits = await Commit.find({
      repository: req.params.repoId,
      'files.filename': req.params.filename
    })
      .populate('author', 'username fullName avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Commit.countDocuments({
      repository: req.params.repoId,
      'files.filename': req.params.filename
    });

    res.json({
      commits,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalCommits: total,
        hasNext: skip + commits.length < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get file history error:', error);
    res.status(500).json({
      message: 'Failed to fetch file history',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

module.exports = router;
