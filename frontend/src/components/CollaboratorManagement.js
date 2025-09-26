import React, { useState } from 'react';
import { useMutation, useQuery } from 'react-query';
import { 
  UserPlus, 
  Search, 
  User, 
  Crown, 
  Edit, 
  Trash2, 
  Shield, 
  Eye,
  X,
  Check
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import LoadingSpinner from './LoadingSpinner';

const CollaboratorManagement = ({ repositoryId, repositoryOwner, currentUser }) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedPermission, setSelectedPermission] = useState('read');
  const [isSearching, setIsSearching] = useState(false);

  // Fetch collaborators
  const { data: collaboratorsData, refetch: refetchCollaborators } = useQuery(
    ['collaborators', repositoryId],
    async () => {
      const response = await api.get(`/repos/${repositoryId}/collaborators`);
      return response.data;
    }
  );

  // Search users mutation
  const searchUsersMutation = useMutation(
    async (query) => {
      const response = await api.get(`/users/search?q=${encodeURIComponent(query)}&limit=10`);
      return response.data;
    },
    {
      onSuccess: (data) => {
        setSelectedUser(data.users[0] || null);
      },
      onError: (error) => {
        toast.error('User search failed');
      }
    }
  );

  // Add collaborator mutation
  const addCollaboratorMutation = useMutation(
    async (data) => {
      const response = await api.post(`/repos/${repositoryId}/collaborators`, data);
      return response.data;
    },
    {
      onSuccess: () => {
        toast.success('Collaborator added successfully!');
        setShowAddForm(false);
        setSearchQuery('');
        setSelectedUser(null);
        refetchCollaborators();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to add collaborator');
      }
    }
  );

  // Remove collaborator mutation
  const removeCollaboratorMutation = useMutation(
    async (userId) => {
      const response = await api.delete(`/repos/${repositoryId}/collaborators/${userId}`);
      return response.data;
    },
    {
      onSuccess: () => {
        toast.success('Collaborator removed successfully!');
        refetchCollaborators();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to remove collaborator');
      }
    }
  );

  // Update collaborator permission mutation
  const updatePermissionMutation = useMutation(
    async ({ userId, permission }) => {
      const response = await api.put(`/repos/${repositoryId}/collaborators/${userId}`, {
        permission
      });
      return response.data;
    },
    {
      onSuccess: () => {
        toast.success('Permission updated successfully!');
        refetchCollaborators();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to update permission');
      }
    }
  );

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      toast.error('Please enter a username to search');
      return;
    }

    setIsSearching(true);
    try {
      await searchUsersMutation.mutateAsync(searchQuery);
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddCollaborator = () => {
    if (!selectedUser) {
      toast.error('Please select a user');
      return;
    }

    addCollaboratorMutation.mutate({
      username: selectedUser.username,
      permission: selectedPermission
    });
  };

  const handleRemoveCollaborator = (userId) => {
    if (window.confirm('Are you sure you want to remove this collaborator?')) {
      removeCollaboratorMutation.mutate(userId);
    }
  };

  const handleUpdatePermission = (userId, newPermission) => {
    updatePermissionMutation.mutate({
      userId,
      permission: newPermission
    });
  };

  const getPermissionIcon = (permission) => {
    switch (permission) {
      case 'admin':
        return <Crown className="h-4 w-4 text-yellow-500" />;
      case 'write':
        return <Edit className="h-4 w-4 text-blue-500" />;
      case 'read':
        return <Eye className="h-4 w-4 text-gray-500" />;
      default:
        return <User className="h-4 w-4 text-gray-400" />;
    }
  };

  const getPermissionLabel = (permission) => {
    switch (permission) {
      case 'admin':
        return 'Admin';
      case 'write':
        return 'Write';
      case 'read':
        return 'Read';
      default:
        return permission;
    }
  };

  const collaborators = collaboratorsData?.collaborators || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Collaborators</h3>
          <p className="text-sm text-gray-600">
            Manage who can access this repository
          </p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="btn btn-primary btn-sm inline-flex items-center"
        >
          <UserPlus className="h-4 w-4 mr-2" />
          Add Collaborator
        </button>
      </div>

      {/* Add Collaborator Form */}
      {showAddForm && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-medium text-gray-900">Add New Collaborator</h4>
            <button
              onClick={() => {
                setShowAddForm(false);
                setSearchQuery('');
                setSelectedUser(null);
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-4">
            {/* User Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search User
              </label>
              <div className="flex space-x-2">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Enter username..."
                    className="input pl-10"
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  />
                </div>
                <button
                  onClick={handleSearch}
                  disabled={isSearching || !searchQuery.trim()}
                  className="btn btn-outline"
                >
                  {isSearching ? (
                    <LoadingSpinner size="sm" />
                  ) : (
                    'Search'
                  )}
                </button>
              </div>
            </div>

            {/* Selected User */}
            {selectedUser && (
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                    <User className="h-5 w-5 text-primary-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{selectedUser.fullName}</p>
                    <p className="text-sm text-gray-500">@{selectedUser.username}</p>
                  </div>
                  <button
                    onClick={() => setSelectedUser(null)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Permission Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Permission Level
              </label>
              <div className="space-y-2">
                {[
                  { value: 'read', label: 'Read', description: 'Can view and clone the repository' },
                  { value: 'write', label: 'Write', description: 'Can push to the repository' },
                  { value: 'admin', label: 'Admin', description: 'Can manage collaborators and settings' }
                ].map((permission) => (
                  <label key={permission.value} className="flex items-start space-x-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="radio"
                      name="permission"
                      value={permission.value}
                      checked={selectedPermission === permission.value}
                      onChange={(e) => setSelectedPermission(e.target.value)}
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        {getPermissionIcon(permission.value)}
                        <span className="font-medium">{permission.label}</span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">{permission.description}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Add Button */}
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowAddForm(false);
                  setSearchQuery('');
                  setSelectedUser(null);
                }}
                className="btn btn-outline"
              >
                Cancel
              </button>
              <button
                onClick={handleAddCollaborator}
                disabled={!selectedUser || addCollaboratorMutation.isLoading}
                className="btn btn-primary"
              >
                {addCollaboratorMutation.isLoading ? (
                  <LoadingSpinner size="sm" />
                ) : (
                  'Add Collaborator'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Collaborators List */}
      <div className="space-y-3">
        {/* Repository Owner */}
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
              <Crown className="h-5 w-5 text-primary-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">{repositoryOwner?.fullName}</p>
              <p className="text-sm text-gray-500">@{repositoryOwner?.username}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Crown className="h-4 w-4 text-yellow-500" />
            <span className="text-sm font-medium text-gray-900">Owner</span>
          </div>
        </div>

        {/* Collaborators */}
        {collaborators.map((collaborator) => (
          <div key={collaborator._id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                <User className="h-5 w-5 text-gray-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{collaborator.user?.fullName}</p>
                <p className="text-sm text-gray-500">@{collaborator.user?.username}</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                {getPermissionIcon(collaborator.permission)}
                <span className="text-sm font-medium text-gray-900">
                  {getPermissionLabel(collaborator.permission)}
                </span>
              </div>
              
              <div className="flex items-center space-x-1">
                {/* Permission Dropdown */}
                <select
                  value={collaborator.permission}
                  onChange={(e) => handleUpdatePermission(collaborator.user._id, e.target.value)}
                  className="text-sm border border-gray-300 rounded px-2 py-1"
                  disabled={updatePermissionMutation.isLoading}
                >
                  <option value="read">Read</option>
                  <option value="write">Write</option>
                  <option value="admin">Admin</option>
                </select>
                
                <button
                  onClick={() => handleRemoveCollaborator(collaborator.user._id)}
                  className="p-1 text-gray-400 hover:text-red-500"
                  disabled={removeCollaboratorMutation.isLoading}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}

        {collaborators.length === 0 && (
          <div className="text-center py-8">
            <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No collaborators yet</h3>
            <p className="text-gray-600">
              Add collaborators to give others access to this repository.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CollaboratorManagement;

