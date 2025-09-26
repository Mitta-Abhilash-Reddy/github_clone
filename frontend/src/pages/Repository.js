import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from 'react-query';
import { 
  Star, 
  GitBranch, 
  Eye, 
  Download, 
  MoreVertical,
  Plus,
  Upload,
  History,
  Settings,
  Users,
  FileText,
  Folder,
  Lock,
  Code,
  File,
  X
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import FileUpload from '../components/FileUpload';
import FileEditor from '../components/FileEditor';
import CollaboratorManagement from '../components/CollaboratorManagement';

const Repository = () => {
  const { owner, name } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('files');
  const [branches, setBranches] = useState(['main']);
  const [selectedFile, setSelectedFile] = useState(null);
  const [showUpload, setShowUpload] = useState(false);

  // Fetch repository details
  const { data: repoData, isLoading: repoLoading, error: repoError } = useQuery(
    ['repository', owner, name],
    async () => {
      const response = await api.get(`/repos/${owner}/${name}`);
      return response.data;
    }
  );

  // Fetch repository files
  const { data: filesData, isLoading: filesLoading, refetch: refetchFiles } = useQuery(
    ['repository-files', repoData?.repository?._id],
    async () => {
      if (!repoData?.repository?._id) return null;
      const response = await api.get(`/files/${repoData.repository._id}`);
      return response.data;
    },
    {
      enabled: !!repoData?.repository?._id
    }
  );

  // Fetch commits
  const { data: commitsData, isLoading: commitsLoading } = useQuery(
    ['repository-commits', repoData?.repository?._id],
    async () => {
      if (!repoData?.repository?._id) return null;
      const response = await api.get(`/commits/${repoData.repository._id}`);
      return response.data;
    },
    {
      enabled: !!repoData?.repository?._id
    }
  );

  const repository = repoData?.repository;
  const files = filesData?.files || [];
  const commits = commitsData?.commits || [];

  const tabs = [
    { id: 'files', label: 'Files', icon: Folder },
    { id: 'commits', label: 'Commits', icon: History },
    { id: 'branches', label: 'Branches', icon: GitBranch },
    { id: 'collaborators', label: 'Collaborators', icon: Users }
  ];

  const handleFileUploadSuccess = () => {
    refetchFiles();
    setShowUpload(false);
  };

  const handleFileSave = () => {
    refetchFiles();
  };

  if (repoLoading) {
    return <LoadingSpinner size="xl" className="min-h-96" />;
  }

  if (repoError || !repository) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Repository not found</h2>
        <p className="text-gray-600 mb-6">
          The repository you're looking for doesn't exist or you don't have access to it.
        </p>
        <button
          onClick={() => navigate('/dashboard')}
          className="btn btn-primary"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Repository Header */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2 mb-2">
              <h1 className="text-2xl font-bold text-gray-900">{repository.name}</h1>
              {repository.isPrivate ? (
                <Lock className="h-5 w-5 text-gray-400" />
              ) : (
                <Eye className="h-5 w-5 text-gray-400" />
              )}
            </div>
            <p className="text-gray-600 mb-4">{repository.description || 'No description provided'}</p>
            
            <div className="flex items-center space-x-4 text-sm text-gray-500">
              <div className="flex items-center space-x-1">
                <span>Owner:</span>
                <span className="font-medium">{repository.owner?.username}</span>
              </div>
              <div className="flex items-center space-x-1">
                <GitBranch className="h-4 w-4" />
                <span>{repository.defaultBranch}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Star className="h-4 w-4" />
                <span>{repository.starCount || 0}</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2 ml-4">
            <button className="btn btn-outline btn-sm inline-flex items-center">
              <Star className="h-4 w-4 mr-2" />
              Star
            </button>
            <button className="btn btn-outline btn-sm inline-flex items-center">
              <GitBranch className="h-4 w-4 mr-2" />
              Fork
            </button>
            <button className="btn btn-outline btn-sm inline-flex items-center">
              <Download className="h-4 w-4 mr-2" />
              Download
            </button>
            <button className="btn btn-outline btn-sm">
              <MoreVertical className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center space-x-2 pt-4 border-t border-gray-200">
          <button 
            onClick={() => setShowUpload(true)}
            className="btn btn-primary btn-sm inline-flex items-center"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add File
          </button>
          <button 
            onClick={() => setShowUpload(true)}
            className="btn btn-outline btn-sm inline-flex items-center"
          >
            <Upload className="h-4 w-4 mr-2" />
            Upload Files
          </button>
          <button 
            onClick={() => navigate(`/repo/${owner}/${name}/settings`)}
            className="btn btn-outline btn-sm inline-flex items-center"
          >
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border border-gray-200 rounded-lg">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-primary-500 text-primary-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-6">
          {/* Files Tab */}
          {activeTab === 'files' && (
            <div>
              {showUpload ? (
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-medium text-gray-900">Upload Files</h3>
                    <button
                      onClick={() => setShowUpload(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <FileUpload
                    repositoryId={repository._id}
                    onUploadSuccess={handleFileUploadSuccess}
                  />
                </div>
              ) : selectedFile ? (
                <div className="h-96">
                  <div className="flex items-center justify-between p-4 border-b border-gray-200">
                    <div className="flex items-center space-x-3">
                      <File className="h-5 w-5 text-gray-400" />
                      <span className="font-medium">{selectedFile.filename}</span>
                    </div>
                    <button
                      onClick={() => setSelectedFile(null)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <FileEditor
                    file={selectedFile}
                    repositoryId={repository._id}
                    onSave={handleFileSave}
                  />
                </div>
              ) : filesLoading ? (
                <LoadingSpinner size="sm" />
              ) : files.length === 0 ? (
                <div className="text-center py-12">
                  <Folder className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No files yet</h3>
                  <p className="text-gray-600 mb-4">This repository is empty. Add some files to get started.</p>
                  <button 
                    onClick={() => setShowUpload(true)}
                    className="btn btn-primary"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add First File
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {files.map((file) => (
                    <div 
                      key={file._id} 
                      className="flex items-center space-x-3 p-3 hover:bg-gray-50 rounded-lg cursor-pointer"
                      onClick={() => setSelectedFile(file)}
                    >
                      {file.isBinary ? (
                        <File className="h-5 w-5 text-gray-400" />
                      ) : (
                        <Code className="h-5 w-5 text-gray-400" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {file.filename}
                        </p>
                        <p className="text-xs text-gray-500">
                          {file.sizeFormatted} • {file.language}
                        </p>
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(file.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Commits Tab */}
          {activeTab === 'commits' && (
            <div>
              {commitsLoading ? (
                <LoadingSpinner size="sm" />
              ) : commits.length === 0 ? (
                <div className="text-center py-12">
                  <History className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No commits yet</h3>
                  <p className="text-gray-600">Commits will appear here once you start making changes.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {commits.map((commit) => (
                    <div key={commit._id} className="flex items-start space-x-3 p-4 border border-gray-200 rounded-lg">
                      <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <GitBranch className="h-4 w-4 text-primary-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 mb-1">
                          {commit.message}
                        </p>
                        <div className="flex items-center space-x-4 text-xs text-gray-500">
                          <span>{commit.author?.username}</span>
                          <span>{new Date(commit.createdAt).toLocaleString()}</span>
                          <span className="font-mono">{commit.hash.substring(0, 7)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Branches Tab */}
          {activeTab === 'branches' && (
            <div>
              <div className="space-y-2">
                {branches.map((branch) => (
                  <div key={branch} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <GitBranch className="h-4 w-4 text-gray-400" />
                      <span className="font-medium">{branch}</span>
                      {branch === repository.defaultBranch && (
                        <span className="badge badge-primary">Default</span>
                      )}
                    </div>
                    <div className="text-sm text-gray-500">
                      Latest commit
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Collaborators Tab */}
          {activeTab === 'collaborators' && (
            <div>
              <CollaboratorManagement
                repositoryId={repository._id}
                repositoryOwner={repository.owner}
                currentUser={user}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Repository;
