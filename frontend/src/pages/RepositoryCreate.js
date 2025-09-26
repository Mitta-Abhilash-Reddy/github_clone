import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useMutation } from 'react-query';
import { toast } from 'react-hot-toast';
import { FolderOpen, Lock, Eye, Tag, X } from 'lucide-react';
import api from '../services/api';

const RepositoryCreate = () => {
  const navigate = useNavigate();
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch
  } = useForm({
    defaultValues: {
      name: '',
      description: '',
      isPrivate: false,
      tags: []
    }
  });

  const isPrivate = watch('isPrivate');

  // Create repository mutation
  const createRepoMutation = useMutation(
    async (repoData) => {
      const response = await api.post('/repos', repoData);
      return response.data;
    },
    {
      onSuccess: (data) => {
        toast.success('Repository created successfully!');
        navigate(`/repo/${data.repository.owner.username}/${data.repository.name}`);
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to create repository');
      }
    }
  );

  const onSubmit = (data) => {
    const repoData = {
      ...data,
      tags
    };
    createRepoMutation.mutate(repoData);
  };

  const addTag = (e) => {
    e.preventDefault();
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-lg p-6 text-white">
        <div className="flex items-center space-x-3 mb-2">
          <FolderOpen className="h-8 w-8" />
          <h1 className="text-2xl font-bold">Create New Repository</h1>
        </div>
        <p className="text-primary-100">
          Create a new repository to start managing your code and collaborating with others.
        </p>
      </div>

      {/* Form */}
      <div className="card p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Repository Name */}
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
              Repository Name *
            </label>
            <input
              {...register('name', {
                required: 'Repository name is required',
                minLength: {
                  value: 1,
                  message: 'Repository name cannot be empty'
                },
                maxLength: {
                  value: 100,
                  message: 'Repository name cannot exceed 100 characters'
                },
                pattern: {
                  value: /^[a-zA-Z0-9._-]+$/,
                  message: 'Repository name can only contain letters, numbers, dots, underscores, and hyphens'
                }
              })}
              type="text"
              className="input"
              placeholder="my-awesome-repository"
            />
            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              {...register('description', {
                maxLength: {
                  value: 500,
                  message: 'Description cannot exceed 500 characters'
                }
              })}
              rows={3}
              className="input"
              placeholder="A brief description of your repository..."
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
            )}
          </div>

          {/* Visibility */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Visibility
            </label>
            <div className="space-y-3">
              <label className="flex items-start space-x-3 p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  {...register('isPrivate')}
                  type="radio"
                  value="false"
                  className="mt-1"
                />
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <Eye className="h-5 w-5 text-gray-400" />
                    <span className="font-medium">Public</span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    Anyone can see this repository. You choose who can commit.
                  </p>
                </div>
              </label>

              <label className="flex items-start space-x-3 p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  {...register('isPrivate')}
                  type="radio"
                  value="true"
                  className="mt-1"
                />
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <Lock className="h-5 w-5 text-gray-400" />
                    <span className="font-medium">Private</span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    You choose who can see and commit to this repository.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tags
            </label>
            <div className="space-y-3">
              <form onSubmit={addTag} className="flex space-x-2">
                <div className="flex-1 relative">
                  <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    className="input pl-10"
                    placeholder="Add a tag..."
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-outline"
                >
                  Add
                </button>
              </form>

              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag, index) => (
                    <span
                      key={index}
                      className="badge badge-primary inline-flex items-center space-x-1"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="hover:text-red-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="btn btn-outline"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createRepoMutation.isLoading}
              className="btn btn-primary"
            >
              {createRepoMutation.isLoading ? (
                <div className="flex items-center">
                  <div className="loading-spinner h-4 w-4 mr-2"></div>
                  Creating...
                </div>
              ) : (
                'Create Repository'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RepositoryCreate;
