import React from 'react';
import { Link } from 'react-router-dom';
import { 
  FolderOpen, 
  Star, 
  GitBranch, 
  Eye, 
  Lock,
  Calendar,
  User
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const RepositoryCard = ({ repository, viewMode = 'grid' }) => {
  const {
    _id,
    name,
    description,
    owner,
    isPrivate,
    starCount = 0,
    forkCount = 0,
    lastCommit,
    updatedAt,
    language = 'Other'
  } = repository;

  const repoUrl = `/repo/${owner?.username}/${name}`;

  if (viewMode === 'list') {
    return (
      <div className="repo-card p-4">
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2 mb-2">
              <Link
                to={repoUrl}
                className="text-lg font-semibold text-primary-600 hover:text-primary-700 truncate"
              >
                {name}
              </Link>
              {isPrivate ? (
                <Lock className="h-4 w-4 text-gray-400" />
              ) : (
                <Eye className="h-4 w-4 text-gray-400" />
              )}
            </div>
            
            {description && (
              <p className="text-gray-600 text-sm mb-2 line-clamp-2">
                {description}
              </p>
            )}
            
            <div className="flex items-center space-x-4 text-sm text-gray-500">
              <div className="flex items-center space-x-1">
                <User className="h-4 w-4" />
                <span>{owner?.username}</span>
              </div>
              <div className="flex items-center space-x-1">
                <GitBranch className="h-4 w-4" />
                <span>{language}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Star className="h-4 w-4" />
                <span>{starCount}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Calendar className="h-4 w-4" />
                <span>Updated {formatDistanceToNow(new Date(updatedAt))} ago</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2 ml-4">
            <button className="p-2 text-gray-400 hover:text-yellow-500 transition-colors">
              <Star className="h-4 w-4" />
            </button>
            <button className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
              <GitBranch className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="repo-card p-6">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2 mb-2">
            <FolderOpen className="h-5 w-5 text-primary-600 flex-shrink-0" />
            <Link
              to={repoUrl}
              className="text-lg font-semibold text-primary-600 hover:text-primary-700 truncate"
            >
              {name}
            </Link>
            {isPrivate ? (
              <Lock className="h-4 w-4 text-gray-400 flex-shrink-0" />
            ) : (
              <Eye className="h-4 w-4 text-gray-400 flex-shrink-0" />
            )}
          </div>
          
          <p className="text-sm text-gray-500 mb-2">
            by {owner?.username}
          </p>
        </div>
      </div>
      
      {description && (
        <p className="text-gray-600 text-sm mb-4 line-clamp-3">
          {description}
        </p>
      )}
      
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center space-x-4 text-gray-500">
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 rounded-full bg-blue-500"></div>
            <span>{language}</span>
          </div>
          <div className="flex items-center space-x-1">
            <Star className="h-4 w-4" />
            <span>{starCount}</span>
          </div>
          <div className="flex items-center space-x-1">
            <GitBranch className="h-4 w-4" />
            <span>{forkCount}</span>
          </div>
        </div>
        
        <div className="text-gray-500">
          {formatDistanceToNow(new Date(updatedAt))} ago
        </div>
      </div>
      
      {lastCommit && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <GitBranch className="h-4 w-4" />
            <span className="truncate">{lastCommit.message}</span>
            <span className="text-xs">
              {formatDistanceToNow(new Date(lastCommit.createdAt))} ago
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default RepositoryCard;
