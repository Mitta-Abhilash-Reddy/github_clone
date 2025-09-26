import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useQuery, useMutation } from 'react-query';
import { toast } from 'react-hot-toast';
import { FolderOpen, Tag, X, Save, ArrowLeft } from 'lucide-react';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const RepositoryEdit = () => {
  const { owner, name } = useParams();
  const navigate = useNavigate();
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch
  } = useForm();

  const isPrivate = watch('isPrivate');

  // Fetch repository details
  const { data: repoData, isLoading: repoLoading, error: repoError } = useQuery(
    ['repository', owner, name],
    async () => {
      const response = await api.get(`/repos/${owner}/${name}`);
      return response.data;
    }
  );

  // Update form when repository data loads
  useEffect(() => {
    if (repoData?.repository) {
      const repo = repoData.repository;
      reset({
        name: repo.name,
        description: repo.description || '',
        isPrivate: repo.isPrivate
      });
      setTags(repo.tags || []);
    }
  }, [repoData, reset]);

  // Update repository mutation
  const updateRepoMutation = useMutation(
    async (repoData) => {
      const response = await api.put(`/repos/${repoData.repository._id}`, {
        description: repoData.description,
        isPrivate: repoData.isPrivate,
        tags: repoData.tags
      });
      return response.data;
    },
    {
      onSuccess: (data) => {
        toast.success('Repository updated successfully!');
        navigate(`/repo/${owner}/${name}`);
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to update repository');
      }
    }
  );

  const onSubmit = (data) => {
    if (!repoData?.repository) return;
    
    const updateData = {
      repository: repoData.repository,
      description: data.description,
      isPrivate: data.isPrivate,
      tags
    };
    updateRepoMutation.mutate(updateData);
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

  if (repoLoading) {
    return <LoadingSpinner size="xl" className="min-h-96" />;
  }

  if (repoError || !repoData?.repository) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Repository not found</h2>
        <p className="text-gray-600 mb-6">
          The repository you're trying to edit doesn't exist or you don't have access to it.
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

  const repository = repoData.repository;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-lg p-6 text-white">
        <div className="flex items-center space-x-3 mb-2">
          <button
            onClick={() => navigate(`/repo/${owner}/${name}`)}
            className="p-1 hover:bg-white/20 rounded"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <FolderOpen className="h-8 w-8" />
          <h1 className="text-2xl font-bold">Edit Repository</h1>
        </div>
        <p className="text-primary-100">
          Update your repository settings and information.
        </p>
      </div>

      {/* Form */}
      <div className="card p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Repository Name (Read-only) */}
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
              onClick={() => navigate(`/repo/${owner}/${name}`)}
              className="btn btn-outline"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateRepoMutation.isLoading}
              className="btn btn-primary inline-flex items-center"
            >
              {updateRepoMutation.isLoading ? (
                <div className="flex items-center">
                  <div className="loading-spinner h-4 w-4 mr-2"></div>
                  Saving...
                </div>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RepositoryEdit;
