#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 Setting up CodeVault...\n');

// Colors for console output
const colors = {
  green: '\x1b[32m',
  blue: '\x1b[34m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  reset: '\x1b[0m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function runCommand(command, cwd = process.cwd()) {
  try {
    execSync(command, { cwd, stdio: 'inherit' });
    return true;
  } catch (error) {
    log(`❌ Error running command: ${command}`, 'red');
    return false;
  }
}

// Check if Node.js is installed
function checkNodeVersion() {
  try {
    const version = execSync('node --version', { encoding: 'utf8' }).trim();
    log(`✅ Node.js version: ${version}`, 'green');
    return true;
  } catch (error) {
    log('❌ Node.js is not installed. Please install Node.js 16+ from https://nodejs.org/', 'red');
    return false;
  }
}

// Install dependencies
function installDependencies() {
  log('\n📦 Installing dependencies...', 'blue');
  
  // Install root dependencies
  log('Installing root dependencies...');
  if (!runCommand('npm install')) {
    return false;
  }
  
  // Install backend dependencies
  log('Installing backend dependencies...');
  if (!runCommand('npm install', path.join(__dirname, 'backend'))) {
    return false;
  }
  
  // Install frontend dependencies
  log('Installing frontend dependencies...');
  if (!runCommand('npm install', path.join(__dirname, 'frontend'))) {
    return false;
  }
  
  return true;
}

// Create environment files
function createEnvFiles() {
  log('\n🔧 Creating environment files...', 'blue');
  
  // Backend .env
  const backendEnvPath = path.join(__dirname, 'backend', '.env');
  if (!fs.existsSync(backendEnvPath)) {
    const backendEnvContent = `NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/codevault
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d
CORS_ORIGIN=http://localhost:3000`;
    
    fs.writeFileSync(backendEnvPath, backendEnvContent);
    log('✅ Created backend/.env', 'green');
  } else {
    log('⚠️  backend/.env already exists', 'yellow');
  }
  
  // Frontend .env
  const frontendEnvPath = path.join(__dirname, 'frontend', '.env');
  if (!fs.existsSync(frontendEnvPath)) {
    const frontendEnvContent = `REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_NAME=CodeVault
REACT_APP_VERSION=1.0.0`;
    
    fs.writeFileSync(frontendEnvPath, frontendEnvContent);
    log('✅ Created frontend/.env', 'green');
  } else {
    log('⚠️  frontend/.env already exists', 'yellow');
  }
}

// Main setup function
function main() {
  log('🎯 CodeVault Setup Script', 'blue');
  log('========================\n', 'blue');
  
  // Check Node.js
  if (!checkNodeVersion()) {
    process.exit(1);
  }
  
  // Install dependencies
  if (!installDependencies()) {
    log('\n❌ Failed to install dependencies', 'red');
    process.exit(1);
  }
  
  // Create environment files
  createEnvFiles();
  
  // Success message
  log('\n🎉 Setup completed successfully!', 'green');
  log('\n📋 Next steps:', 'blue');
  log('1. Set up MongoDB Atlas or install MongoDB locally', 'yellow');
  log('2. Update backend/.env with your MongoDB connection string', 'yellow');
  log('3. Update backend/.env with a secure JWT secret', 'yellow');
  log('4. Run "npm run dev" to start both frontend and backend', 'yellow');
  log('\n🔗 Useful commands:', 'blue');
  log('• npm run dev          - Start both frontend and backend', 'yellow');
  log('• npm run server       - Start only backend', 'yellow');
  log('• npm run client       - Start only frontend', 'yellow');
  log('• npm run install-all  - Install all dependencies', 'yellow');
  log('\n📚 Documentation: README.md', 'blue');
}

// Run setup
main();

