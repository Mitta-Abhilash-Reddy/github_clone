# CodeVault - GitHub-Inspired Repository Platform

A full-stack MERN application that allows users to create, manage, and collaborate on code repositories with commit tracking, file uploads, and activity feeds.

## 🚀 Features

- **Authentication & Authorization**: JWT-based secure authentication with role-based access
- **Repository Management**: Create, delete, edit repositories with public/private options
- **Commit & File Management**: Upload code files and track commit history
- **Collaboration**: Share repos with collaborators and assign permissions
- **Search & Explore**: Search repositories and explore trending public repos
- **Modern UI**: React frontend with TailwindCSS and responsive design

## 🛠️ Tech Stack

- **Frontend**: React + TailwindCSS
- **Backend**: Node.js + Express
- **Database**: MongoDB Atlas
- **Authentication**: JWT + bcrypt
- **File Storage**: GridFS
- **Deployment**: Frontend → Vercel, Backend → Render

## 🚀 Quick Start

### Prerequisites

- Node.js 16+ 
- MongoDB Atlas account (or local MongoDB)
- Git

### Installation

1. **Clone the repository:**
```bash
git clone <repository-url>
cd codevault
```

2. **Run the setup script:**
```bash
npm run setup
```

This will:
- Install all dependencies
- Create environment files
- Set up the project structure

3. **Configure environment variables:**

   **Backend (`backend/.env`):**
   ```env
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/codevault
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   JWT_EXPIRE=7d
   CORS_ORIGIN=http://localhost:3000
   ```

   **Frontend (`frontend/.env`):**
   ```env
   REACT_APP_API_URL=http://localhost:5000/api
   REACT_APP_NAME=CodeVault
   REACT_APP_VERSION=1.0.0
   ```

4. **Start the development servers:**
```bash
npm run dev
```

This will start both frontend (http://localhost:3000) and backend (http://localhost:5000) servers.

## 📋 Available Scripts

- `npm run dev` - Start both frontend and backend in development mode
- `npm run server` - Start only the backend server
- `npm run client` - Start only the frontend server
- `npm run build` - Build the frontend for production
- `npm run start` - Start the backend in production mode
- `npm run install-all` - Install all dependencies
- `npm run setup` - Run the setup script

## 🗄️ Database Setup

### Option 1: MongoDB Atlas (Recommended)

1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create a new cluster
3. Get your connection string
4. Update `MONGODB_URI` in `backend/.env`

### Option 2: Local MongoDB

1. Install MongoDB locally
2. Start MongoDB service
3. Update `MONGODB_URI` to `mongodb://localhost:27017/codevault`

## 🌐 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update user profile

### Repositories
- `GET /api/repos` - Get repositories
- `POST /api/repos` - Create repository
- `GET /api/repos/:id` - Get single repository
- `PUT /api/repos/:id` - Update repository
- `DELETE /api/repos/:id` - Delete repository

### Files
- `GET /api/files/:repoId` - Get repository files
- `POST /api/files/:repoId/upload` - Upload files
- `GET /api/files/:repoId/:fileId` - Get single file

### Commits
- `GET /api/commits/:repoId` - Get repository commits
- `POST /api/commits/:repoId` - Create commit

## 🎨 UI Components

The application includes a comprehensive set of reusable components:

- **Layout**: Sidebar navigation, header, and main content area
- **Authentication**: Login/signup forms with validation
- **Repository**: Repository cards, file browser, commit history
- **Dashboard**: Overview with stats and recent activity
- **Profile**: User profile with repositories and activity

## 🔧 Development

### Project Structure
```
codevault/
├── backend/
│   ├── models/          # MongoDB models
│   ├── routes/          # API routes
│   ├── middleware/      # Custom middleware
│   └── server.js        # Express server
├── frontend/
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── pages/       # Page components
│   │   ├── contexts/    # React contexts
│   │   └── services/    # API services
│   └── public/          # Static files
└── package.json         # Root package.json
```

### Key Features Implemented

✅ **Authentication System**
- JWT-based authentication
- Password hashing with bcrypt
- Protected routes
- User profile management

✅ **Repository Management**
- Create, read, update, delete repositories
- Public/private repository support
- Repository search and filtering
- Star/fork functionality

✅ **File Management**
- File upload and storage
- File content viewing
- File history tracking
- Multiple file format support

✅ **Commit System**
- Commit creation and tracking
- Commit history visualization
- Branch management
- Diff viewing

✅ **User Interface**
- Responsive design with TailwindCSS
- Modern component library
- Dark/light theme support
- Mobile-friendly interface

## 🚀 Deployment

### Frontend (Vercel)

1. Connect your GitHub repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Backend (Render)

1. Connect your GitHub repository to Render
2. Set environment variables in Render dashboard
3. Deploy automatically on push to main branch

### Environment Variables for Production

**Frontend:**
- `REACT_APP_API_URL` - Your backend API URL

**Backend:**
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secure JWT secret
- `CORS_ORIGIN` - Frontend URL for CORS

## 🌐 Live Demo

- Frontend: [Vercel Deployment Link]
- Backend: [Render Deployment Link]

## 📸 Screenshots

*Screenshots will be added after implementation*

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Inspired by GitHub's design and functionality
- Built with modern web technologies
- Open source and community-driven
