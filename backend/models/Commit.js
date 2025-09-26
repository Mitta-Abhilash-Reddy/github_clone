const mongoose = require('mongoose');

const commitSchema = new mongoose.Schema({
  repository: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Repository',
    required: true
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  message: {
    type: String,
    required: [true, 'Commit message is required'],
    trim: true,
    maxlength: [500, 'Commit message cannot exceed 500 characters']
  },
  hash: {
    type: String,
    required: true,
    unique: true,
    length: 40 // SHA-1 hash length
  },
  parentHashes: [{
    type: String,
    length: 40
  }],
  files: [{
    filename: {
      type: String,
      required: true
    },
    fileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'File'
    },
    status: {
      type: String,
      enum: ['added', 'modified', 'deleted', 'renamed'],
      required: true
    },
    additions: {
      type: Number,
      default: 0
    },
    deletions: {
      type: Number,
      default: 0
    },
    size: {
      type: Number,
      default: 0
    }
  }],
  stats: {
    additions: {
      type: Number,
      default: 0
    },
    deletions: {
      type: Number,
      default: 0
    },
    total: {
      type: Number,
      default: 0
    }
  },
  branch: {
    type: String,
    default: 'main'
  },
  isMerge: {
    type: Boolean,
    default: false
  },
  mergeFrom: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Commit'
  }
}, {
  timestamps: true
});

// Index for repository queries
commitSchema.index({ repository: 1, createdAt: -1 });

// Index for author queries
commitSchema.index({ author: 1, createdAt: -1 });

// Index for hash lookups
commitSchema.index({ hash: 1 });

// Index for branch queries
commitSchema.index({ repository: 1, branch: 1, createdAt: -1 });

// Pre-save middleware to calculate stats
commitSchema.pre('save', function(next) {
  if (this.files && this.files.length > 0) {
    this.stats.additions = this.files.reduce((sum, file) => sum + (file.additions || 0), 0);
    this.stats.deletions = this.files.reduce((sum, file) => sum + (file.deletions || 0), 0);
    this.stats.total = this.stats.additions + this.stats.deletions;
  }
  next();
});

// Method to get commit diff (simplified)
commitSchema.methods.getDiff = function() {
  return {
    additions: this.stats.additions,
    deletions: this.stats.deletions,
    total: this.stats.total,
    files: this.files.map(file => ({
      filename: file.filename,
      status: file.status,
      additions: file.additions,
      deletions: file.deletions
    }))
  };
};

// Static method to generate commit hash
commitSchema.statics.generateHash = function() {
  const crypto = require('crypto');
  return crypto.randomBytes(20).toString('hex');
};

// Method to check if commit is on branch
commitSchema.methods.isOnBranch = function(branchName) {
  return this.branch === branchName;
};

module.exports = mongoose.model('Commit', commitSchema);
