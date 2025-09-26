import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from 'react-query';
import { 
  ArrowLeft, 
  Settings, 
  Trash2, 
  AlertTriangle, 
  Shield, 
  Eye,
  Lock,
  Users,
  GitBranch
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import CollaboratorManagement from '../components/CollaboratorManagement';

const RepositorySettings = () => {
  const { owner, name } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('general');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  // Fetch repository details
  const { data: repoData, isLoading: repoLoading, error: repoError } = useQuery(
    ['repository', owner, name],
    async () => {
      const response = await api.get(`/repos/${owner}/${name}`);
      return response.data;
    }
  );

  // Delete repository mutation
  const deleteRepoMutation = useMutation(
    async () => {
      const response = await api.delete(`/repos/${repoData.repository._id}`);
      return response.data;
    },
    {
      onSuccess: () => {
        toast.success('Repository deleted successfully');
        navigate('/dashboard');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to delete repository');
      }
    }
  );

  const repository = repoData?.repository;

  const tabs = [
    { id: 'general', label: 'General', icon: Settings },
    { id: 'collaborators', label: 'Collaborators', icon: Users },
    { id: 'branches', label: 'Branches', icon: GitBranch },
    { id: 'danger', label: 'Danger Zone', icon: AlertTriangle }
  ];

  const handleDeleteRepository = () => {
    if (deleteConfirmText !== repository.name) {
      toast.error('Repository name does not match');
      return;
    }

    deleteRepoMutation.mutate();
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

  // Check if user is owner or admin
  const isOwner = user?._id === repository.owner._id;
  const canManage = isOwner || repository.collaborators?.some(collab => 
    collab.user._id === user?._id && collab.permission === 'admin'
  );

  if (!canManage) {
    return (
      <div className="text-center py-12">
        <Shield className="h-16 w-16 text-gray-400 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h2>
        <p className="text-gray-600 mb-6">
          You don't have permission to manage this repository.
        </p>
        <button
          onClick={() => navigate(`/repo/${owner}/${name}`)}
          className="btn btn-primary"
        >
          Back to Repository
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <button
          onClick={() => navigate(`/repo/${owner}/${name}`)}
          className="p-2 text-gray-400 hover:text-gray-600"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Repository Settings</h1>
          <p className="text-gray-600">{repository.name}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <div className="lg:col-span-1">
          <nav className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                    activeTab === tab.id
                      ? 'bg-primary-100 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  <Icon className="h-4 w-4 mr-3" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content */}
        <div className="lg:col-span-3">
          <div className="card">
            {/* General Settings */}
            {activeTab === 'general' && (
              <div className="p-6 space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">General Settings</h3>
                  
                  <div className="space-y-4">
                    {/* Repository Name */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Repository Name
                      </label>
                      <input
                        type="text"
                        value={repository.name}
                        disabled
                        className="input bg-gray-50 text-gray-500"
                      />
                      <p className="mt-1 text-sm text-gray-500">
                        Repository name cannot be changed after creation.
                      </p>
                    </div>

                    {/* Description */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Description
                      </label>
                      <textarea
                        value={repository.description || ''}
                        disabled
                        rows={3}
                        className="input bg-gray-50 text-gray-500"
                      />
                      <p className="mt-1 text-sm text-gray-500">
                        Edit description in the repository edit page.
                      </p>
                    </div>

                    {/* Visibility */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Visibility
                      </label>
                      <div className="flex items-center space-x-3">
                        {repository.isPrivate ? (
                          <Lock className="h-5 w-5 text-gray-400" />
                        ) : (
                          <Eye className="h-5 w-5 text-gray-400" />
                        )}
                        <span className="text-sm text-gray-900">
                          {repository.isPrivate ? 'Private' : 'Public'}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-gray-500">
                        Change visibility in the repository edit page.
                      </p>
                    </div>

                    {/* Created Date */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Created
                      </label>
                      <p className="text-sm text-gray-900">
                        {new Date(repository.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Collaborators */}
            {activeTab === 'collaborators' && (
              <div className="p-6">
                <CollaboratorManagement
                  repositoryId={repository._id}
                  repositoryOwner={repository.owner}
                  currentUser={user}
                />
              </div>
            )}

            {/* Branches */}
            {activeTab === 'branches' && (
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Branches</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <GitBranch className="h-5 w-5 text-gray-400" />
                      <span className="font-medium">main</span>
                      <span className="badge badge-primary">Default</span>
                    </div>
                    <div className="text-sm text-gray-500">
                      Latest commit
                    </div>
                  </div>
                </div>
                <p className="text-sm text-gray-500 mt-4">
                  Branch management features coming soon.
                </p>
              </div>
            )}

            {/* Danger Zone */}
            {activeTab === 'danger' && (
              <div className="p-6">
                <h3 className="text-lg font-semibold text-red-600 mb-4">Danger Zone</h3>
                
                <div className="space-y-6">
                  {/* Delete Repository */}
                  <div className="border border-red-200 rounded-lg p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-red-600 mb-1">
                          Delete Repository
                        </h4>
                        <p className="text-sm text-gray-600 mb-3">
                          Once you delete a repository, there is no going back. Please be certain.
                        </p>
                        
                        {!showDeleteConfirm ? (
                          <button
                            onClick={() => setShowDeleteConfirm(true)}
                            className="btn bg-red-600 text-white hover:bg-red-700"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete Repository
                          </button>
                        ) : (
                          <div className="space-y-3">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Type <code className="bg-gray-100 px-1 rounded">{repository.name}</code> to confirm:
                              </label>
                              <input
                                type="text"
                                value={deleteConfirmText}
                                onChange={(e) => setDeleteConfirmText(e.target.value)}
                                className="input"
                                placeholder={repository.name}
                              />
                            </div>
                            <div className="flex space-x-3">
                              <button
                                onClick={handleDeleteRepository}
                                disabled={deleteConfirmText !== repository.name || deleteRepoMutation.isLoading}
                                className="btn bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                              >
                                {deleteRepoMutation.isLoading ? (
                                  <LoadingSpinner size="sm" />
                                ) : (
                                  'I understand, delete this repository'
                                )}
                              </button>
                              <button
                                onClick={() => {
                                  setShowDeleteConfirm(false);
                                  setDeleteConfirmText('');
                                }}
                                className="btn btn-outline"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RepositorySettings;

