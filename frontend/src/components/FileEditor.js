import React, { useState, useEffect } from 'react';
import { useMutation } from 'react-query';
import { Save, GitBranch, File, Download, Eye } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../services/api';

const FileEditor = ({ file, repositoryId, onSave }) => {
  const [content, setContent] = useState('');
  const [commitMessage, setCommitMessage] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Load file content
  useEffect(() => {
    if (file && !file.isBinary) {
      loadFileContent();
    }
  }, [file]);

  const loadFileContent = async () => {
    try {
      setIsLoading(true);
      const response = await api.get(`/files/${repositoryId}/${file._id}/content`);
      setContent(response.data.content);
    } catch (error) {
      toast.error('Failed to load file content');
    } finally {
      setIsLoading(false);
    }
  };

  // Save file mutation
  const saveMutation = useMutation(
    async (saveData) => {
      const response = await api.put(`/files/${repositoryId}/${file._id}`, saveData);
      return response.data;
    },
    {
      onSuccess: (data) => {
        toast.success('File saved successfully!');
        setIsEditing(false);
        setCommitMessage('');
        onSave?.(data);
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Save failed');
      },
    }
  );

  const handleSave = () => {
    if (!commitMessage.trim()) {
      toast.error('Please enter a commit message');
      return;
    }

    saveMutation.mutate({
      content,
      commitMessage,
    });
  };

  const handleDownload = () => {
    const blob = new Blob([content], { type: file.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getLanguageFromExtension = (filename) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    const languageMap = {
      js: 'javascript',
      jsx: 'javascript',
      ts: 'typescript',
      tsx: 'typescript',
      py: 'python',
      java: 'java',
      cpp: 'cpp',
      c: 'c',
      cs: 'csharp',
      php: 'php',
      rb: 'ruby',
      go: 'go',
      rs: 'rust',
      swift: 'swift',
      kt: 'kotlin',
      scala: 'scala',
      html: 'html',
      css: 'css',
      scss: 'scss',
      sass: 'sass',
      less: 'less',
      json: 'json',
      xml: 'xml',
      yaml: 'yaml',
      yml: 'yaml',
      md: 'markdown',
      sql: 'sql',
      sh: 'bash',
      bash: 'bash',
    };
    return languageMap[ext] || 'text';
  };

  if (file.isBinary) {
    return (
      <div className="text-center py-12">
        <File className="h-16 w-16 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Binary File</h3>
        <p className="text-gray-600 mb-4">
          This file cannot be edited in the browser.
        </p>
        <button
          onClick={handleDownload}
          className="btn btn-outline inline-flex items-center"
        >
          <Download className="h-4 w-4 mr-2" />
          Download File
        </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="loading-spinner h-8 w-8"></div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center space-x-3">
          <File className="h-5 w-5 text-gray-400" />
          <div>
            <h3 className="font-medium text-gray-900">{file.filename}</h3>
            <p className="text-sm text-gray-500">
              {file.sizeFormatted} • {getLanguageFromExtension(file.filename)}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="btn btn-outline btn-sm inline-flex items-center"
            >
              <Eye className="h-4 w-4 mr-2" />
              Edit
            </button>
          )}
          <button
            onClick={handleDownload}
            className="btn btn-outline btn-sm inline-flex items-center"
          >
            <Download className="h-4 w-4 mr-2" />
            Download
          </button>
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 flex flex-col">
        {isEditing ? (
          <div className="flex-1 flex flex-col">
            {/* Commit Message */}
            <div className="p-4 border-b border-gray-200 bg-gray-50">
              <div className="flex items-center space-x-3">
                <GitBranch className="h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={commitMessage}
                  onChange={(e) => setCommitMessage(e.target.value)}
                  placeholder="Describe your changes..."
                  className="flex-1 input"
                />
                <button
                  onClick={handleSave}
                  disabled={saveMutation.isLoading || !commitMessage.trim()}
                  className="btn btn-primary btn-sm inline-flex items-center"
                >
                  {saveMutation.isLoading ? (
                    <>
                      <div className="loading-spinner h-4 w-4 mr-2"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save
                    </>
                  )}
                </button>
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setCommitMessage('');
                    loadFileContent(); // Reset content
                  }}
                  className="btn btn-outline btn-sm"
                >
                  Cancel
                </button>
              </div>
            </div>

            {/* Text Editor */}
            <div className="flex-1 p-4">
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full h-full font-mono text-sm border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                placeholder="Start editing your file..."
                spellCheck={false}
              />
            </div>
          </div>
        ) : (
          /* Read-only view */
          <div className="flex-1 p-4">
            <pre className="w-full h-full font-mono text-sm text-gray-900 whitespace-pre-wrap overflow-auto">
              {content}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};

export default FileEditor;

