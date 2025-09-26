# CodeVault Deployment Guide

This guide will help you deploy CodeVault to production using Vercel (frontend) and Render (backend).

## 🚀 Prerequisites

- GitHub repository with your CodeVault code
- MongoDB Atlas account
- Vercel account
- Render account

## 📦 Frontend Deployment (Vercel)

### Step 1: Prepare Frontend for Production

1. **Update environment variables** in `frontend/.env`:
```env
REACT_APP_API_URL=https://your-backend-url.onrender.com/api
REACT_APP_NAME=CodeVault
REACT_APP_VERSION=1.0.0
```

2. **Build the frontend** locally to test:
```bash
cd frontend
npm run build
```

### Step 2: Deploy to Vercel

1. **Connect to Vercel:**
   - Go to [vercel.com](https://vercel.com)
   - Sign in with your GitHub account
   - Click "New Project"
   - Import your CodeVault repository

2. **Configure the project:**
   - **Framework Preset**: Create React App
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `build`

3. **Set environment variables** in Vercel dashboard:
   - `REACT_APP_API_URL`: Your backend API URL
   - `REACT_APP_NAME`: CodeVault
   - `REACT_APP_VERSION`: 1.0.0

4. **Deploy:**
   - Click "Deploy"
   - Wait for deployment to complete
   - Your frontend will be available at `https://your-project.vercel.app`

## 🔧 Backend Deployment (Render)

### Step 1: Prepare Backend for Production

1. **Update environment variables** in `backend/.env`:
```env
NODE_ENV=production
PORT=10000
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/codevault
JWT_SECRET=your-super-secure-jwt-secret-for-production
JWT_EXPIRE=7d
CORS_ORIGIN=https://your-frontend.vercel.app
```

2. **Test locally** with production settings:
```bash
cd backend
npm start
```

### Step 2: Deploy to Render

1. **Connect to Render:**
   - Go to [render.com](https://render.com)
   - Sign in with your GitHub account
   - Click "New +" → "Web Service"
   - Connect your CodeVault repository

2. **Configure the service:**
   - **Name**: codevault-backend
   - **Root Directory**: `backend`
   - **Environment**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`

3. **Set environment variables** in Render dashboard:
   - `NODE_ENV`: production
   - `PORT`: 10000
   - `MONGODB_URI`: Your MongoDB Atlas connection string
   - `JWT_SECRET`: A secure random string
   - `JWT_EXPIRE`: 7d
   - `CORS_ORIGIN`: Your Vercel frontend URL

4. **Deploy:**
   - Click "Create Web Service"
   - Wait for deployment to complete
   - Your backend will be available at `https://your-service.onrender.com`

## 🗄️ Database Setup (MongoDB Atlas)

### Step 1: Create MongoDB Atlas Cluster

1. **Sign up** at [MongoDB Atlas](https://www.mongodb.com/atlas)
2. **Create a new project** called "CodeVault"
3. **Create a free cluster** (M0 Sandbox)
4. **Set up database access:**
   - Create a database user
   - Set a strong password
   - Note down the username and password

### Step 2: Configure Network Access

1. **Add IP address** to whitelist:
   - For development: Add your current IP
   - For production: Add `0.0.0.0/0` (allows all IPs)

### Step 3: Get Connection String

1. **Click "Connect"** on your cluster
2. **Choose "Connect your application"**
3. **Copy the connection string**
4. **Replace `<password>`** with your database user password
5. **Replace `<dbname>`** with `codevault`

Example connection string:
```
mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/codevault?retryWrites=true&w=majority
```

## 🔄 Update Frontend with Backend URL

After deploying the backend, update your frontend environment variables:

1. **In Vercel dashboard:**
   - Go to your project settings
   - Navigate to "Environment Variables"
   - Update `REACT_APP_API_URL` with your Render backend URL
   - Redeploy the frontend

2. **Or update locally and push:**
   - Update `frontend/.env`
   - Commit and push to trigger automatic deployment

## ✅ Post-Deployment Checklist

- [ ] Frontend loads without errors
- [ ] Backend API responds to health check
- [ ] User registration works
- [ ] User login works
- [ ] Repository creation works
- [ ] File upload works
- [ ] CORS is properly configured
- [ ] Environment variables are set correctly
- [ ] MongoDB connection is working
- [ ] SSL certificates are valid

## 🐛 Troubleshooting

### Common Issues

1. **CORS Errors:**
   - Ensure `CORS_ORIGIN` in backend matches your frontend URL
   - Check that the frontend URL doesn't have trailing slashes

2. **Database Connection Issues:**
   - Verify MongoDB Atlas cluster is running
   - Check IP whitelist includes Render's IPs
   - Verify connection string format

3. **Build Failures:**
   - Check that all dependencies are in `package.json`
   - Ensure build commands are correct
   - Check for TypeScript errors

4. **Environment Variables:**
   - Verify all required variables are set
   - Check for typos in variable names
   - Ensure values don't have extra spaces

### Debugging Steps

1. **Check logs:**
   - Vercel: Project → Functions → View Function Logs
   - Render: Service → Logs

2. **Test API endpoints:**
   - Use Postman or curl to test backend endpoints
   - Check health endpoint: `GET /api/health`

3. **Verify environment variables:**
   - Print environment variables in your application
   - Check that sensitive data is not exposed

## 🔒 Security Considerations

1. **JWT Secret:**
   - Use a strong, random secret
   - Don't commit secrets to version control
   - Rotate secrets regularly

2. **CORS:**
   - Only allow necessary origins
   - Don't use wildcard (*) in production

3. **Database:**
   - Use strong passwords
   - Enable IP whitelisting
   - Regular backups

4. **Environment Variables:**
   - Never commit `.env` files
   - Use different secrets for different environments
   - Regularly rotate secrets

## 📊 Monitoring

### Vercel Analytics
- Enable Vercel Analytics for frontend monitoring
- Monitor performance and errors

### Render Monitoring
- Use Render's built-in monitoring
- Set up alerts for downtime
- Monitor resource usage

### MongoDB Atlas Monitoring
- Enable MongoDB Atlas monitoring
- Set up alerts for database issues
- Monitor query performance

## 🚀 Scaling

### Frontend Scaling
- Vercel automatically scales
- Use CDN for static assets
- Optimize bundle size

### Backend Scaling
- Upgrade Render plan for more resources
- Use multiple instances
- Implement caching

### Database Scaling
- Upgrade MongoDB Atlas cluster
- Implement read replicas
- Optimize queries

## 📝 Maintenance

### Regular Tasks
- [ ] Update dependencies
- [ ] Monitor error logs
- [ ] Backup database
- [ ] Review security settings
- [ ] Update documentation

### Updates
- Test updates in staging environment
- Use feature flags for gradual rollouts
- Monitor performance after updates

## 🆘 Support

If you encounter issues:

1. Check the logs first
2. Verify environment variables
3. Test API endpoints manually
4. Check MongoDB Atlas status
5. Review this deployment guide
6. Check Vercel/Render status pages

For additional help, create an issue in the GitHub repository.

