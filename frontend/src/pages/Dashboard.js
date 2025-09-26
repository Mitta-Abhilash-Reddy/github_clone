import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from 'react-query';
import { 
  Plus, 
  FolderOpen, 
  Star, 
  GitBranch, 
  Clock, 
  Eye,
  Search,
  Filter,
  Grid,
  List
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import RepositoryCard from '../components/RepositoryCard';

const Dashboard = () => {
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState('grid');
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch repositories
  const { data: reposData, isLoading: reposLoading, error: reposError } = useQuery(
    ['repositories', filter, searchQuery],
    async () => {
      const params = new URLSearchParams();
      if (filter !== 'all') params.append('type', filter);
      if (searchQuery) params.append('search', searchQuery);
      
      const response = await api.get(`/repos?${params.toString()}`);
      return response.data;
    }
  );

  // Fetch recent activity
  const { data: activityData, isLoading: activityLoading } = useQuery(
    'recent-activity',
    async () => {
      const response = await api.get('/commits?limit=5');
      return response.data;
    }
  );

  const repositories = reposData?.repositories || [];
  const recentCommits = activityData?.commits || [];

  const filterOptions = [
    { value: 'all', label: 'All Repositories', count: repositories.length },
    { value: 'public', label: 'Public', count: repositories.filter(r => !r.isPrivate).length },
    { value: 'private', label: 'Private', count: repositories.filter(r => r.isPrivate).length },
    { value: 'starred', label: 'Starred', count: repositories.filter(r => r.stars?.includes(user?._id)).length }
  ];

  if (reposLoading) {
    return <LoadingSpinner size="xl" className="min-h-96" />;
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-lg p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">
          Welcome back, {user?.fullName || user?.username}!
        </h1>
        <p className="text-primary-100">
          Here's what's happening with your repositories today.
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="flex items-center">
            <FolderOpen className="h-8 w-8 text-primary-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Total Repositories</p>
              <p className="text-2xl font-bold text-gray-900">{repositories.length}</p>
            </div>
          </div>
        </div>
        
        <div className="card p-4">
          <div className="flex items-center">
            <Star className="h-8 w-8 text-yellow-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Starred</p>
              <p className="text-2xl font-bold text-gray-900">
                {repositories.reduce((acc, repo) => acc + (repo.starCount || 0), 0)}
              </p>
            </div>
          </div>
        </div>
        
        <div className="card p-4">
          <div className="flex items-center">
            <GitBranch className="h-8 w-8 text-green-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Commits Today</p>
              <p className="text-2xl font-bold text-gray-900">
                {recentCommits.filter(commit => 
                  new Date(commit.createdAt).toDateString() === new Date().toDateString()
                ).length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="card p-4">
          <div className="flex items-center">
            <Eye className="h-8 w-8 text-blue-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Public Repos</p>
              <p className="text-2xl font-bold text-gray-900">
                {repositories.filter(r => !r.isPrivate).length}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Repositories Section */}
        <div className="lg:col-span-2">
          <div className="card">
            <div className="card-header">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Your Repositories</h2>
                <Link
                  to="/repo/create"
                  className="btn btn-primary btn-sm inline-flex items-center"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New Repository
                </Link>
              </div>
            </div>

            {/* Filters and Search */}
            <div className="px-6 pb-4">
              <div className="flex flex-col sm:flex-row gap-4">
                {/* Search */}
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search repositories..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="input pl-10"
                    />
                  </div>
                </div>

                {/* Filter */}
                <div className="flex items-center space-x-2">
                  <Filter className="h-4 w-4 text-gray-400" />
                  <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="input"
                  >
                    {filterOptions.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label} ({option.count})
                      </option>
                    ))}
                  </select>
                </div>

                {/* View Mode */}
                <div className="flex items-center space-x-1 border border-gray-300 rounded-md">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 ${viewMode === 'grid' ? 'bg-primary-100 text-primary-600' : 'text-gray-400'}`}
                  >
                    <Grid className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 ${viewMode === 'list' ? 'bg-primary-100 text-primary-600' : 'text-gray-400'}`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Repositories List */}
            <div className="card-content">
              {repositories.length === 0 ? (
                <div className="text-center py-12">
                  <FolderOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No repositories found</h3>
                  <p className="text-gray-600 mb-4">
                    {searchQuery ? 'Try adjusting your search terms.' : 'Get started by creating your first repository.'}
                  </p>
                  {!searchQuery && (
                    <Link
                      to="/repo/create"
                      className="btn btn-primary btn-md inline-flex items-center"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Create Repository
                    </Link>
                  )}
                </div>
              ) : (
                <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-4'}>
                  {repositories.map((repo) => (
                    <RepositoryCard key={repo._id} repository={repo} viewMode={viewMode} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Activity Sidebar */}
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
                  {recentCommits.map((commit) => (
                    <div key={commit._id} className="commit-item">
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                          <GitBranch className="h-4 w-4 text-primary-600" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {commit.message}
                        </p>
                        <div className="flex items-center text-xs text-gray-500 mt-1">
                          <span>{commit.author?.username}</span>
                          <span className="mx-1">•</span>
                          <Clock className="h-3 w-3 mr-1" />
                          <span>{new Date(commit.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-semibold">Quick Actions</h3>
            </div>
            <div className="card-content space-y-3">
              <Link
                to="/repo/create"
                className="flex items-center p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
              >
                <Plus className="h-5 w-5 text-primary-600 mr-3" />
                <span className="font-medium">Create Repository</span>
              </Link>
              <Link
                to="/explore"
                className="flex items-center p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
              >
                <Search className="h-5 w-5 text-primary-600 mr-3" />
                <span className="font-medium">Explore Repositories</span>
              </Link>
              <Link
                to={`/profile/${user?.username}`}
                className="flex items-center p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
              >
                <FolderOpen className="h-5 w-5 text-primary-600 mr-3" />
                <span className="font-medium">View Profile</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
