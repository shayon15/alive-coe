# Virtualization Manager - Local Setup Guide

This guide will help you run the Virtualization Manager application on your local machine.

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

1. **Python 3.8+**
   ```bash
   python --version  # Should be 3.8 or higher
   ```

2. **Node.js 16+** and **npm** or **yarn**
   ```bash
   node --version  # Should be 16 or higher
   npm --version   # or yarn --version
   ```

3. **MongoDB**
   - Install MongoDB Community Edition: https://www.mongodb.com/try/download/community
   - Or use Docker: `docker run -d -p 27017:27017 mongo:latest`

## 📁 Project Structure

```
virtualization-manager/
├── backend/                    # FastAPI backend
│   ├── server.py              # Main application file
│   ├── requirements.txt       # Python dependencies
│   └── .env                   # Backend configuration
├── frontend-src/              # React frontend source
│   ├── App.js                 # Main React component
│   ├── App.css                # Styles
│   └── components/            # UI components
├── package.json               # Frontend dependencies
├── ansible_playbooks_examples/# Example Ansible playbooks
└── LOCAL_SETUP_GUIDE.md      # This file
```

## 🚀 Setup Instructions

### Step 1: Setup Backend

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Create Python virtual environment:**
   ```bash
   python -m venv venv
   
   # Activate virtual environment
   # On Windows:
   venv\Scripts\activate
   
   # On Mac/Linux:
   source venv/bin/activate
   ```

3. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure environment variables:**
   
   Edit `backend/.env` file (or create if it doesn't exist):
   ```env
   MONGO_URL="mongodb://localhost:27017"
   DB_NAME="vmware_migration_db"
   CORS_ORIGINS="http://localhost:3000"
   JWT_SECRET_KEY="your-secret-key-change-in-production"
   
   # Ansible Configuration (for real integration)
   ANSIBLE_HOST="ansible-control.example.com"
   ANSIBLE_USER="ansible"
   ANSIBLE_PLAYBOOK_PATH="/opt/ansible/playbooks"
   
   # OpenShift Configuration (for real integration)
   OPENSHIFT_API_URL="https://api.openshift.example.com"
   OPENSHIFT_TOKEN=""
   ```

5. **Start MongoDB** (if not already running):
   ```bash
   # If installed locally:
   mongod
   
   # Or using Docker:
   docker run -d -p 27017:27017 --name mongodb mongo:latest
   ```

6. **Start the backend server:**
   ```bash
   # From backend directory
   uvicorn server:app --host 0.0.0.0 --port 8001 --reload
   ```

   The backend will be running at: `http://localhost:8001`

### Step 2: Setup Frontend

1. **Open a new terminal** and navigate to project root:
   ```bash
   cd virtualization-manager
   ```

2. **Install frontend dependencies:**
   ```bash
   # Using npm:
   npm install
   
   # Or using yarn:
   yarn install
   ```

3. **Create React app structure** (if needed):
   
   If you don't have the complete React setup, create these files:
   
   **Create `public/index.html`:**
   ```html
   <!DOCTYPE html>
   <html lang="en">
     <head>
       <meta charset="utf-8" />
       <meta name="viewport" content="width=device-width, initial-scale=1" />
       <meta name="theme-color" content="#000000" />
       <meta name="description" content="Virtualization Manager - VMware to OpenShift Migration" />
       <title>Virtualization Manager</title>
     </head>
     <body>
       <noscript>You need to enable JavaScript to run this app.</noscript>
       <div id="root"></div>
     </body>
   </html>
   ```

   **Create `src/index.js`:**
   ```javascript
   import React from 'react';
   import ReactDOM from 'react-dom/client';
   import './index.css';
   import App from './App';

   const root = ReactDOM.createRoot(document.getElementById('root'));
   root.render(
     <React.StrictMode>
       <App />
     </React.StrictMode>
   );
   ```

   **Create `src/index.css`:**
   ```css
   @tailwind base;
   @tailwind components;
   @tailwind utilities;
   ```

4. **Configure frontend environment:**
   
   Create `frontend/.env` file:
   ```env
   REACT_APP_BACKEND_URL=http://localhost:8001
   ```

5. **Copy the src files:**
   ```bash
   # Copy all files from frontend-src to src directory
   cp -r frontend-src/* src/
   ```

6. **Install Shadcn UI components:**
   
   The app uses Shadcn UI components. You need to set them up:
   
   ```bash
   # Install dependencies
   npm install @radix-ui/react-accordion @radix-ui/react-alert-dialog \
     @radix-ui/react-aspect-ratio @radix-ui/react-avatar \
     @radix-ui/react-checkbox @radix-ui/react-collapsible \
     @radix-ui/react-dialog @radix-ui/react-dropdown-menu \
     @radix-ui/react-hover-card @radix-ui/react-label \
     @radix-ui/react-popover @radix-ui/react-progress \
     @radix-ui/react-scroll-area @radix-ui/react-select \
     @radix-ui/react-separator @radix-ui/react-slider \
     @radix-ui/react-switch @radix-ui/react-tabs \
     @radix-ui/react-toast lucide-react class-variance-authority \
     clsx tailwind-merge sonner
   ```

7. **Setup Tailwind CSS:**
   
   Ensure you have `tailwind.config.js` and `postcss.config.js` in the root directory (already copied).

8. **Start the frontend development server:**
   ```bash
   npm start
   # Or with yarn:
   yarn start
   ```

   The frontend will be running at: `http://localhost:3000`

## 🎯 Default Login Credentials

Once the application is running, you can log in with:

**Admin Account:**
- Username: `admin`
- Password: `admin123`

**Regular User Account:**
- Username: `user`  
- Password: `user123`

## ✅ Verify Installation

1. **Backend Health Check:**
   ```bash
   curl http://localhost:8001/api/
   ```
   Should return: `{"message":"VMware to OpenShift Migration Center API"}`

2. **Frontend:**
   Open browser to `http://localhost:3000`
   You should see the dark-themed login page

3. **Login:**
   Use the credentials above to test the application

## 🔧 Troubleshooting

### Backend Issues

**MongoDB Connection Error:**
```bash
# Check if MongoDB is running
mongosh  # or mongo

# Restart MongoDB
# On Mac with Homebrew:
brew services restart mongodb-community

# On Linux:
sudo systemctl restart mongod

# Or restart Docker container:
docker restart mongodb
```

**Port Already in Use:**
```bash
# Find and kill process on port 8001
# On Mac/Linux:
lsof -ti:8001 | xargs kill -9

# On Windows:
netstat -ano | findstr :8001
taskkill /PID <PID> /F
```

**Missing Dependencies:**
```bash
cd backend
pip install -r requirements.txt
```

### Frontend Issues

**Module Not Found:**
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

**Port 3000 Already in Use:**
```bash
# Run on different port
PORT=3001 npm start
# Update .env: REACT_APP_BACKEND_URL=http://localhost:3001
```

**Tailwind Not Working:**
```bash
# Rebuild Tailwind
npm run build:css  # if configured
# or restart dev server
```

### Path Alias Issues

If you get import errors with `@/`, configure `jsconfig.json` in root:
```json
{
  "compilerOptions": {
    "baseUrl": "src",
    "paths": {
      "@/*": ["*"]
    }
  }
}
```

## 📦 Production Build

### Backend Production

1. **Use Gunicorn or similar:**
   ```bash
   pip install gunicorn
   gunicorn -w 4 -k uvicorn.workers.UvicornWorker server:app --bind 0.0.0.0:8001
   ```

2. **Set production environment variables:**
   - Change `JWT_SECRET_KEY` to a strong secret
   - Update `CORS_ORIGINS` to your frontend domain
   - Configure real Ansible and OpenShift URLs

### Frontend Production

1. **Build the frontend:**
   ```bash
   npm run build
   ```

2. **Serve the build:**
   ```bash
   # Using serve package
   npm install -g serve
   serve -s build -p 3000
   
   # Or use Nginx, Apache, etc.
   ```

## 🐳 Docker Setup (Alternative)

If you prefer Docker:

**Backend Dockerfile:**
```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8001"]
```

**Frontend Dockerfile:**
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install
COPY . .
RUN yarn build
CMD ["yarn", "start"]
```

**Docker Compose:**
```yaml
version: '3.8'
services:
  mongodb:
    image: mongo:latest
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db

  backend:
    build: ./backend
    ports:
      - "8001:8001"
    environment:
      - MONGO_URL=mongodb://mongodb:27017
      - DB_NAME=vmware_migration_db
    depends_on:
      - mongodb

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - REACT_APP_BACKEND_URL=http://localhost:8001
    depends_on:
      - backend

volumes:
  mongodb_data:
```

Run with: `docker-compose up`

## 📚 Additional Resources

- **Backend API Documentation:** `http://localhost:8001/docs` (Swagger UI)
- **Ansible Playbooks:** See `ansible_playbooks_examples/` directory
- **Integration Guides:** See `MIGRATION_CENTER_README.md`
- **Quick Start:** See `QUICK_START_GUIDE.md`

## 🆘 Need Help?

If you encounter issues:

1. Check the console logs (browser and terminal)
2. Verify all services are running (MongoDB, Backend, Frontend)
3. Ensure all dependencies are installed
4. Check firewall/antivirus settings
5. Review the error messages carefully

## 🎉 You're All Set!

Your Virtualization Manager should now be running locally. You can:
- View VMs from different environments
- Apply search and filters
- Login as admin or regular user
- Start migration tasks
- Track migration progress

Happy coding! 🚀
