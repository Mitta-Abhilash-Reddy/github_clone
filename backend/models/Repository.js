const mongoose = require('mongoose');

const repositorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Repository name is required'],
    trim: true,
    minlength: [1, 'Repository name cannot be empty'],
    maxlength: [100, 'Repository name cannot exceed 100 characters']
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters'],
    default: ''
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isPrivate: {
    type: Boolean,
    default: false
  },
  collaborators: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    permission: {
      type: String,
      enum: ['read', 'write', 'admin'],
      default: 'read'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  tags: [{
    type: String,
    trim: true,
    maxlength: [30, 'Tag cannot exceed 30 characters']
  }],
  repoLanguage: {
    type: String,
    default: 'Other'
  },
  stars: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  forks: [{
    originalRepo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Repository'
    },
    forkedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    forkedAt: {
      type: Date,
      default: Date.now
    }
  }],
  defaultBranch: {
    type: String,
    default: 'main'
  },
  size: {
    type: Number,
    default: 0 // in bytes
  },
  lastCommit: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Commit',
    default: null
  },
  isArchived: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for search functionality
repositorySchema.index({ 
  name: 'text', 
  description: 'text', 
  tags: 'text' 
});

// Index for owner queries
repositorySchema.index({ owner: 1 });

// Index for public repositories
repositorySchema.index({ isPrivate: 1, createdAt: -1 });

// Virtual for star count
repositorySchema.virtual('starCount').get(function() {
  return this.stars.length;
});

// Virtual for fork count
repositorySchema.virtual('forkCount').get(function() {
  return this.forks.length;
});

// Method to check if user has permission
repositorySchema.methods.hasPermission = function(userId, requiredPermission = 'read') {
  // Owner has all permissions
  if (this.owner.toString() === userId.toString()) {
    return true;
  }
  
  // Check collaborator permissions
  const collaborator = this.collaborators.find(collab => 
    collab.user.toString() === userId.toString()
  );
  
  if (!collaborator) return false;
  
  const permissionLevels = { read: 1, write: 2, admin: 3 };
  return permissionLevels[collaborator.permission] >= permissionLevels[requiredPermission];
};

// Method to add collaborator
repositorySchema.methods.addCollaborator = function(userId, permission = 'read') {
  const existingCollaborator = this.collaborators.find(collab => 
    collab.user.toString() === userId.toString()
  );
  
  if (existingCollaborator) {
    existingCollaborator.permission = permission;
  } else {
    this.collaborators.push({ user: userId, permission });
  }
  
  return this.save();
};

// Method to remove collaborator
repositorySchema.methods.removeCollaborator = function(userId) {
  this.collaborators = this.collaborators.filter(collab => 
    collab.user.toString() !== userId.toString()
  );
  return this.save();
};

// Method to star repository
repositorySchema.methods.toggleStar = function(userId) {
  const starIndex = this.stars.findIndex(star => 
    star.toString() === userId.toString()
  );
  
  if (starIndex > -1) {
    this.stars.splice(starIndex, 1);
    return { starred: false };
  } else {
    this.stars.push(userId);
    return { starred: true };
  }
};

module.exports = mongoose.model('Repository', repositorySchema);
