const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: [true, 'Filename is required'],
    trim: true
  },
  originalName: {
    type: String,
    required: true,
    trim: true
  },
  repository: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Repository',
    required: true
  },
  uploader: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  path: {
    type: String,
    required: true,
    trim: true
  },
  size: {
    type: Number,
    required: true,
    min: 0
  },
  mimeType: {
    type: String,
    required: true
  },
  encoding: {
    type: String,
    default: 'utf8'
  },
  content: {
    type: String,
    default: ''
  },
  gridfsId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },
  isBinary: {
    type: Boolean,
    default: false
  },
  Language: {
    type: String,
    default: 'text'
  },
  lastModified: {
    type: Date,
    default: Date.now
  },
  version: {
    type: Number,
    default: 1
  },
  parentFile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'File',
    default: null
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Index for repository queries
fileSchema.index({ repository: 1, path: 1 });

// Index for filename searches
fileSchema.index({ filename: 'text', originalName: 'text' });

// Index for uploader queries
fileSchema.index({ uploader: 1, createdAt: -1 });

// Virtual for file extension
fileSchema.virtual('extension').get(function() {
  const parts = this.filename.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
});

// Virtual for file size in human readable format
fileSchema.virtual('sizeFormatted').get(function() {
  const bytes = this.size;
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
});

// Method to detect file language based on extension
fileSchema.methods.detectLanguage = function() {
  const extension = this.extension;
  const languageMap = {
    'js': 'javascript',
    'jsx': 'javascript',
    'ts': 'typescript',
    'tsx': 'typescript',
    'py': 'python',
    'java': 'java',
    'cpp': 'cpp',
    'c': 'c',
    'cs': 'csharp',
    'php': 'php',
    'rb': 'ruby',
    'go': 'go',
    'rs': 'rust',
    'swift': 'swift',
    'kt': 'kotlin',
    'scala': 'scala',
    'html': 'html',
    'css': 'css',
    'scss': 'scss',
    'sass': 'sass',
    'less': 'less',
    'json': 'json',
    'xml': 'xml',
    'yaml': 'yaml',
    'yml': 'yaml',
    'md': 'markdown',
    'sql': 'sql',
    'sh': 'bash',
    'bash': 'bash',
    'zsh': 'bash',
    'fish': 'bash'
  };
  
  return languageMap[extension] || 'text';
};

// Method to check if file is image
fileSchema.methods.isImage = function() {
  const imageTypes = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp', 'ico'];
  return imageTypes.includes(this.extension);
};

// Method to check if file is code
fileSchema.methods.isCode = function() {
  const codeExtensions = [
    'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'cpp', 'c', 'cs', 'php', 'rb', 'go', 'rs',
    'swift', 'kt', 'scala', 'html', 'css', 'scss', 'sass', 'less', 'json', 'xml',
    'yaml', 'yml', 'md', 'sql', 'sh', 'bash', 'zsh', 'fish'
  ];
  return codeExtensions.includes(this.extension);
};

// Pre-save middleware to set language and detect binary
fileSchema.pre('save', function(next) {
  if (this.isNew) {
    this.language = this.detectLanguage();
    this.isBinary = !this.isCode() && !this.isImage() && this.mimeType !== 'text/plain';
  }
  next();
});

// Method to get file content (for text files)
fileSchema.methods.getContent = function() {
  if (this.isBinary) {
    return null; // Binary files should be served directly
  }
  return this.content;
};

// Method to update file content
fileSchema.methods.updateContent = function(newContent, uploaderId) {
  this.content = newContent;
  this.size = Buffer.byteLength(newContent, 'utf8');
  this.uploader = uploaderId;
  this.lastModified = new Date();
  this.version += 1;
  return this.save();
};

module.exports = mongoose.model('File', fileSchema);
