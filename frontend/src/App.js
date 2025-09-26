import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Repository from './pages/Repository';
import RepositoryCreate from './pages/RepositoryCreate';
import RepositoryEdit from './pages/RepositoryEdit';
import RepositorySettings from './pages/RepositorySettings';
import Explore from './pages/Explore';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <div className="App">
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/profile/:username" element={<Profile />} />
            
            {/* Protected routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/repo/:owner/:name" element={
              <ProtectedRoute>
                <Layout>
                  <Repository />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/repo/create" element={
              <ProtectedRoute>
                <Layout>
                  <RepositoryCreate />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/repo/:owner/:name/edit" element={
              <ProtectedRoute>
                <Layout>
                  <RepositoryEdit />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/repo/:owner/:name/settings" element={
              <ProtectedRoute>
                <Layout>
                  <RepositorySettings />
                </Layout>
              </ProtectedRoute>
            } />
            
            {/* 404 route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
