const express = require('express');
const multer = require('multer');
const { body, validationResult, query } = require('express-validator');
const File = require('../models/File');
const Repository = require('../models/Repository');
const { authenticateToken, checkRepositoryPermission } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow all file types for now
    cb(null, true);
  }
});

// @route   GET /api/files/:repoId
// @desc    Get files for a repository
// @access  Private (Repository access required)
router.get('/:repoId', [
  authenticateToken,
  checkRepositoryPermission('read'),
  query('path')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Path cannot exceed 500 characters'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { path = '', page = 1, limit = 50 } = req.query;
    const skip = (page - 1) * limit;

    let query = {
      repository: req.params.repoId,
      isDeleted: false
    };

    if (path) {
      query.path = { $regex: `^${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, $options: 'i' };
    }

    const files = await File.find(query)
      .populate('uploader', 'username fullName avatar')
      .sort({ path: 1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await File.countDocuments(query);

    res.json({
      files,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalFiles: total,
        hasNext: skip + files.length < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get files error:', error);
    res.status(500).json({
      message: 'Failed to fetch files',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/files/:repoId/:fileId
// @desc    Get single file
// @access  Private (Repository access required)
router.get('/:repoId/:fileId', [
  authenticateToken,
  checkRepositoryPermission('read')
], async (req, res) => {
  try {
    const file = await File.findOne({
      _id: req.params.fileId,
      repository: req.params.repoId,
      isDeleted: false
    }).populate('uploader', 'username fullName avatar');

    if (!file) {
      return res.status(404).json({
        message: 'File not found'
      });
    }

    res.json({ file });
  } catch (error) {
    console.error('Get file error:', error);
    res.status(500).json({
      message: 'Failed to fetch file',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/files/:repoId/:fileId/content
// @desc    Get file content
// @access  Private (Repository access required)
router.get('/:repoId/:fileId/content', [
  authenticateToken,
  checkRepositoryPermission('read')
], async (req, res) => {
  try {
    const file = await File.findOne({
      _id: req.params.fileId,
      repository: req.params.repoId,
      isDeleted: false
    });

    if (!file) {
      return res.status(404).json({
        message: 'File not found'
      });
    }

    if (file.isBinary) {
      return res.status(400).json({
        message: 'Cannot display binary file content'
      });
    }

    const content = file.getContent();

    res.json({
      content,
      filename: file.filename,
      language: file.language,
      size: file.size,
      mimeType: file.mimeType
    });
  } catch (error) {
    console.error('Get file content error:', error);
    res.status(500).json({
      message: 'Failed to fetch file content',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   POST /api/files/:repoId/upload
// @desc    Upload files to repository with commit tracking
// @access  Private (Write permission required)
router.post('/:repoId/upload', [
  authenticateToken,
  checkRepositoryPermission('write'),
  upload.array('files', 10) // Allow up to 10 files
], async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        message: 'No files uploaded'
      });
    }

    const { commitMessage } = req.body;
    if (!commitMessage || !commitMessage.trim()) {
      return res.status(400).json({
        message: 'Commit message is required'
      });
    }

    const uploadedFiles = [];
    const fileData = [];

    // Process each uploaded file
    for (const file of req.files) {
      const fileRecord = new File({
        filename: file.originalname,
        originalName: file.originalname,
        repository: req.params.repoId,
        uploader: req.user._id,
        path: file.originalname,
        size: file.size,
        mimeType: file.mimetype,
        content: file.buffer.toString('utf8'),
        isBinary: !file.mimetype.startsWith('text/')
      });

      await fileRecord.save();
      uploadedFiles.push(fileRecord);

      // Prepare file data for commit
      fileData.push({
        filename: file.originalname,
        fileId: fileRecord._id,
        status: 'added',
        additions: file.buffer.length,
        deletions: 0,
        size: file.size
      });
    }

    // Create commit
    const Commit = require('../models/Commit');
    const commit = new Commit({
      repository: req.params.repoId,
      author: req.user._id,
      message: commitMessage.trim(),
      hash: Commit.generateHash(),
      files: fileData,
      stats: {
        additions: fileData.reduce((sum, file) => sum + file.additions, 0),
        deletions: 0,
        total: fileData.reduce((sum, file) => sum + file.additions, 0)
      },
      branch: 'main'
    });

    await commit.save();

    // Update repository's last commit
    await Repository.findByIdAndUpdate(req.params.repoId, {
      lastCommit: commit._id
    });

    res.status(201).json({
      message: 'Files uploaded and committed successfully',
      files: uploadedFiles,
      commit: {
        id: commit._id,
        message: commit.message,
        hash: commit.hash,
        createdAt: commit.createdAt
      }
    });
  } catch (error) {
    console.error('Upload files error:', error);
    res.status(500).json({
      message: 'Failed to upload files',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   PUT /api/files/:repoId/:fileId
// @desc    Update file content with commit tracking
// @access  Private (Write permission required)
router.put('/:repoId/:fileId', [
  authenticateToken,
  checkRepositoryPermission('write'),
  body('content')
    .notEmpty()
    .withMessage('File content is required'),
  body('commitMessage')
    .notEmpty()
    .withMessage('Commit message is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { content, commitMessage } = req.body;

    const file = await File.findOne({
      _id: req.params.fileId,
      repository: req.params.repoId,
      isDeleted: false
    });

    if (!file) {
      return res.status(404).json({
        message: 'File not found'
      });
    }

    if (file.isBinary) {
      return res.status(400).json({
        message: 'Cannot update binary file content'
      });
    }

    const oldContent = file.content;
    const oldSize = file.size;
    
    await file.updateContent(content, req.user._id);

    // Create commit for file update
    const Commit = require('../models/Commit');
    const additions = Math.max(0, content.length - oldContent.length);
    const deletions = Math.max(0, oldContent.length - content.length);

    const commit = new Commit({
      repository: req.params.repoId,
      author: req.user._id,
      message: commitMessage.trim(),
      hash: Commit.generateHash(),
      files: [{
        filename: file.filename,
        fileId: file._id,
        status: 'modified',
        additions,
        deletions,
        size: file.size
      }],
      stats: {
        additions,
        deletions,
        total: additions + deletions
      },
      branch: 'main'
    });

    await commit.save();

    // Update repository's last commit
    await Repository.findByIdAndUpdate(req.params.repoId, {
      lastCommit: commit._id
    });

    res.json({
      message: 'File updated and committed successfully',
      file,
      commit: {
        id: commit._id,
        message: commit.message,
        hash: commit.hash,
        createdAt: commit.createdAt
      }
    });
  } catch (error) {
    console.error('Update file error:', error);
    res.status(500).json({
      message: 'Failed to update file',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   DELETE /api/files/:repoId/:fileId
// @desc    Delete file
// @access  Private (Write permission required)
router.delete('/:repoId/:fileId', [
  authenticateToken,
  checkRepositoryPermission('write')
], async (req, res) => {
  try {
    const file = await File.findOne({
      _id: req.params.fileId,
      repository: req.params.repoId,
      isDeleted: false
    });

    if (!file) {
      return res.status(404).json({
        message: 'File not found'
      });
    }

    file.isDeleted = true;
    file.deletedAt = new Date();
    await file.save();

    res.json({
      message: 'File deleted successfully'
    });
  } catch (error) {
    console.error('Delete file error:', error);
    res.status(500).json({
      message: 'Failed to delete file',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/files/:repoId/search
// @desc    Search files in repository
// @access  Private (Repository access required)
router.get('/:repoId/search', [
  authenticateToken,
  checkRepositoryPermission('read'),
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
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { q, page = 1, limit = 50 } = req.query;
    const skip = (page - 1) * limit;

    const query = {
      repository: req.params.repoId,
      isDeleted: false,
      $or: [
        { filename: { $regex: q, $options: 'i' } },
        { originalName: { $regex: q, $options: 'i' } },
        { content: { $regex: q, $options: 'i' } }
      ]
    };

    const files = await File.find(query)
      .populate('uploader', 'username fullName avatar')
      .sort({ filename: 1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await File.countDocuments(query);

    res.json({
      files,
      query: q,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalFiles: total,
        hasNext: skip + files.length < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Search files error:', error);
    res.status(500).json({
      message: 'Failed to search files',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

module.exports = router;
