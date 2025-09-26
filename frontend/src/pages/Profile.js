import React from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from 'react-query';
import { 
  User, 
  MapPin, 
  Globe, 
  Calendar, 
  GitBranch, 
  Star, 
  Eye,
  Activity,
  FolderOpen
} from 'lucide-react';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import RepositoryCard from '../components/RepositoryCard';

const Profile = () => {
  const { username } = useParams();

  // Fetch user profile
  const { data: profileData, isLoading: profileLoading, error: profileError } = useQuery(
    ['user-profile', username],
    async () => {
      const response = await api.get(`/users/${username}`);
      return response.data;
    }
  );

  // Fetch user repositories
  const { data: reposData, isLoading: reposLoading } = useQuery(
    ['user-repos', username],
    async () => {
      const response = await api.get(`/users/${username}/repos?type=public`);
      return response.data;
    }
  );

  // Fetch user activity
  const { data: activityData, isLoading: activityLoading } = useQuery(
    ['user-activity', username],
    async () => {
      const response = await api.get(`/users/${username}/activity`);
      return response.data;
    }
  );

  const user = profileData?.user;
  const repositories = reposData?.repositories || [];
  const recentCommits = activityData?.commits || [];

  if (profileLoading) {
    return <LoadingSpinner size="xl" className="min-h-96" />;
  }

  if (profileError || !user) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">User not found</h2>
        <p className="text-gray-600">
          The user you're looking for doesn't exist.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Profile Header */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <div className="flex items-start space-x-4">
            {/* Avatar */}
            <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.fullName}
                  className="w-20 h-20 rounded-full"
                />
              ) : (
                <User className="h-10 w-10 text-primary-600" />
              )}
            </div>

            {/* User Info */}
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-gray-900">{user.fullName}</h1>
              <p className="text-lg text-gray-600">@{user.username}</p>
              
              {user.bio && (
                <p className="text-gray-700 mt-2">{user.bio}</p>
              )}

              <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-gray-500">
                {user.location && (
                  <div className="flex items-center space-x-1">
                    <MapPin className="h-4 w-4" />
                    <span>{user.location}</span>
                  </div>
                )}
                {user.website && (
                  <div className="flex items-center space-x-1">
                    <Globe className="h-4 w-4" />
                    <a 
                      href={user.website} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="hover:text-primary-600"
                    >
                      {user.website}
                    </a>
                  </div>
                )}
                <div className="flex items-center space-x-1">
                  <Calendar className="h-4 w-4" />
                  <span>Joined {new Date(user.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="mt-6 md:mt-0 grid grid-cols-3 gap-6 text-center">
            <div>
              <div className="text-2xl font-bold text-gray-900">
                {profileData?.stats?.totalRepositories || 0}
              </div>
              <div className="text-sm text-gray-600">Repositories</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900">
                {profileData?.stats?.starredRepositories || 0}
              </div>
              <div className="text-sm text-gray-600">Starred</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900">
                {recentCommits.length}
              </div>
              <div className="text-sm text-gray-600">Commits</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Repositories */}
        <div className="lg:col-span-2">
          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-semibold">Repositories</h2>
            </div>
            <div className="card-content">
              {reposLoading ? (
                <LoadingSpinner size="sm" />
              ) : repositories.length === 0 ? (
                <div className="text-center py-8">
                  <FolderOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No repositories yet</h3>
                  <p className="text-gray-600">
                    {user.username} hasn't created any public repositories yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {repositories.map((repo) => (
                    <RepositoryCard key={repo._id} repository={repo} viewMode="list" />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Activity Sidebar */}
        <div className="space-y-6">
          {/* Recent Activity */}
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-semibold">Recent Activity</h3>
            </div>
            <div className="card-content">
              {activityLoading ? (
                <LoadingSpinner size="sm" />
              ) : recentCommits.length === 0 ? (
                <p className="text-gray-500 text-sm">No recent activity</p>
              ) : (
                <div className="space-y-4">
                  {recentCommits.slice(0, 5).map((commit) => (
                    <div key={commit._id} className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <GitBranch className="h-3 w-3 text-primary-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {commit.message}
                        </p>
                        <div className="flex items-center text-xs text-gray-500 mt-1">
                          <span>{commit.repository?.name}</span>
                          <span className="mx-1">•</span>
                          <span>{new Date(commit.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Skills/Languages */}
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-semibold">Languages</h3>
            </div>
            <div className="card-content">
              <div className="space-y-2">
                {repositories
                  .map(repo => repo.language)
                  .filter((lang, index, arr) => arr.indexOf(lang) === index)
                  .slice(0, 5)
                  .map((language, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">{language}</span>
                      <div className="w-16 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-primary-600 h-2 rounded-full" 
                          style={{ width: `${Math.random() * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
