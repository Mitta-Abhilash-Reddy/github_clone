import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, File, X, Plus, GitBranch } from 'lucide-react';
import { useMutation } from 'react-query';
import { toast } from 'react-hot-toast';
import api from '../services/api';

const FileUpload = ({ repositoryId, onUploadSuccess }) => {
  const [files, setFiles] = useState([]);
  const [commitMessage, setCommitMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // File upload mutation
  const uploadMutation = useMutation(
    async (uploadData) => {
      const formData = new FormData();
      
      // Add files
      files.forEach((file) => {
        formData.append('files', file);
      });
      
      // Add commit message
      formData.append('commitMessage', commitMessage);

      const response = await api.post(`/files/${repositoryId}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    },
    {
      onSuccess: (data) => {
        toast.success(`${files.length} file(s) uploaded successfully!`);
        setFiles([]);
        setCommitMessage('');
        onUploadSuccess?.(data);
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Upload failed');
      },
    }
  );

  const onDrop = useCallback((acceptedFiles) => {
    const newFiles = acceptedFiles.map((file) => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      name: file.name,
      size: file.size,
      type: file.type,
    }));
    
    setFiles((prev) => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/*': ['.txt', '.md', '.json', '.xml', '.csv'],
      'application/javascript': ['.js', '.jsx'],
      'application/typescript': ['.ts', '.tsx'],
      'text/css': ['.css'],
      'text/html': ['.html', '.htm'],
      'application/json': ['.json'],
      'text/x-python': ['.py'],
      'text/x-java': ['.java'],
      'text/x-c': ['.c', '.cpp', '.h'],
      'text/x-php': ['.php'],
      'text/x-ruby': ['.rb'],
      'text/x-go': ['.go'],
      'text/x-rust': ['.rs'],
      'text/x-swift': ['.swift'],
      'text/x-kotlin': ['.kt'],
      'text/x-scala': ['.scala'],
      'text/x-sql': ['.sql'],
      'text/x-yaml': ['.yml', '.yaml'],
      'text/x-shellscript': ['.sh', '.bash'],
    },
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  const removeFile = (fileId) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleUpload = () => {
    if (files.length === 0) {
      toast.error('Please select files to upload');
      return;
    }
    
    if (!commitMessage.trim()) {
      toast.error('Please enter a commit message');
      return;
    }

    uploadMutation.mutate();
  };

  return (
    <div className="space-y-4">
      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
          isDragActive
            ? 'border-primary-500 bg-primary-50'
            : 'border-gray-300 hover:border-gray-400'
        }`}
      >
        <input {...getInputProps()} />
        <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        {isDragActive ? (
          <p className="text-primary-600 font-medium">Drop the files here...</p>
        ) : (
          <div>
            <p className="text-gray-600 mb-2">
              Drag & drop files here, or click to select files
            </p>
            <p className="text-sm text-gray-500">
              Supports: JS, TS, Python, Java, C++, HTML, CSS, JSON, YAML, and more
            </p>
          </div>
        )}
      </div>

      {/* Selected Files */}
      {files.length > 0 && (
        <div className="space-y-2">
          <h4 className="font-medium text-gray-900">Selected Files:</h4>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {files.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <File className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {file.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => removeFile(file.id)}
                  className="p-1 text-gray-400 hover:text-red-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Commit Message */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Commit Message *
        </label>
        <div className="relative">
          <GitBranch className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={commitMessage}
            onChange={(e) => setCommitMessage(e.target.value)}
            placeholder="Describe the changes you're making..."
            className="input pl-10"
          />
        </div>
      </div>

      {/* Upload Button */}
      <div className="flex justify-end space-x-3">
        <button
          onClick={() => {
            setFiles([]);
            setCommitMessage('');
          }}
          className="btn btn-outline"
          disabled={isUploading}
        >
          Cancel
        </button>
        <button
          onClick={handleUpload}
          disabled={isUploading || files.length === 0 || !commitMessage.trim()}
          className="btn btn-primary inline-flex items-center"
        >
          {isUploading ? (
            <>
              <div className="loading-spinner h-4 w-4 mr-2"></div>
              Uploading...
            </>
          ) : (
            <>
              <Upload className="h-4 w-4 mr-2" />
              Upload {files.length} file(s)
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default FileUpload;

