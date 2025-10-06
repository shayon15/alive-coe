# 📦 Virtualization Manager - Download & Setup Instructions

## 🎯 Quick Download

The complete source code is available at:
**File:** `/app/virtualization-manager.tar.gz`

## 📥 How to Download

### Option 1: Direct Download from Emergent
If you're viewing this in Emergent, you can download the file directly from the file explorer.

### Option 2: Using Terminal (if you have SSH access)
```bash
# From your local machine
scp user@server:/app/virtualization-manager.tar.gz ./
```

### Option 3: Copy Files Manually
If you can't download the archive, here are all the files you need:

## 📂 Complete File Structure

```
virtualization-manager/
│
├── backend/
│   ├── server.py                 # Main FastAPI application (REQUIRED)
│   ├── requirements.txt          # Python dependencies (REQUIRED)
│   └── .env                      # Backend configuration (REQUIRED)
│
├── frontend-src/
│   ├── App.js                    # Main React component (REQUIRED)
│   ├── App.css                   # Styles (REQUIRED)
│   └── components/               # UI components directory
│       └── ui/                   # Shadcn UI components (REQUIRED)
│           ├── accordion.jsx
│           ├── alert.jsx
│           ├── badge.jsx
│           ├── button.jsx
│           ├── card.jsx
│           ├── checkbox.jsx
│           ├── dialog.jsx
│           ├── input.jsx
│           ├── label.jsx
│           ├── scroll-area.jsx
│           ├── select.jsx
│           ├── separator.jsx
│           ├── table.jsx
│           ├── sonner.jsx
│           └── toast.jsx
│   └── hooks/
│       └── use-toast.js
│
├── package.json                  # Frontend dependencies (REQUIRED)
├── tailwind.config.js            # Tailwind config (REQUIRED)
├── postcss.config.js             # PostCSS config (REQUIRED)
│
├── ansible_playbooks_examples/   # Example playbooks (OPTIONAL)
│   ├── pre_migration.yml
│   ├── migration.yml
│   ├── post_migration.yml
│   └── README.md
│
├── MIGRATION_CENTER_README.md    # Integration guide
├── QUICK_START_GUIDE.md          # Quick start guide
└── LOCAL_SETUP_GUIDE.md          # Setup instructions (THIS FILE)
```

## 🚀 Setup Steps After Download

### 1. Extract the Archive
```bash
tar -xzf virtualization-manager.tar.gz
cd virtualization-manager
```

### 2. Backend Setup
```bash
# Navigate to backend
cd backend

# Create virtual environment
python3 -m venv venv

# Activate it
source venv/bin/activate  # On Mac/Linux
# OR
venv\Scripts\activate     # On Windows

# Install dependencies
pip install -r requirements.txt

# Start MongoDB (in separate terminal)
mongod  # or docker run -d -p 27017:27017 mongo

# Run backend
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

Backend will run at: `http://localhost:8001`

### 3. Frontend Setup
```bash
# From project root
cd virtualization-manager

# Create src directory structure
mkdir -p src/components/ui
mkdir -p src/hooks
mkdir -p public

# Copy frontend files
cp -r frontend-src/* src/

# Create index.html in public/
cat > public/index.html << 'EOF'
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Virtualization Manager</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
EOF

# Create index.js in src/
cat > src/index.js << 'EOF'
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<React.StrictMode><App /></React.StrictMode>);
EOF

# Create index.css in src/
cat > src/index.css << 'EOF'
@tailwind base;
@tailwind components;
@tailwind utilities;
EOF

# Create .env file
echo 'REACT_APP_BACKEND_URL=http://localhost:8001' > .env

# Install dependencies
npm install

# Start frontend
npm start
```

Frontend will run at: `http://localhost:3000`

## 🔑 Default Login Credentials

- **Admin:** `admin` / `admin123`
- **User:** `user` / `user123`

## ✅ Verify It's Working

1. **Backend:** Open `http://localhost:8001/docs` - You should see Swagger API documentation
2. **Frontend:** Open `http://localhost:3000` - You should see the dark login page
3. **Login:** Use admin credentials to log in

## 📋 Required Software

- **Python 3.8+**
- **Node.js 16+**
- **MongoDB**
- **npm or yarn**

## 🆘 Troubleshooting

### Issue: Missing Shadcn Components
If you get import errors for UI components:
```bash
npm install @radix-ui/react-accordion @radix-ui/react-dialog \
  @radix-ui/react-select @radix-ui/react-checkbox \
  lucide-react class-variance-authority clsx tailwind-merge sonner
```

### Issue: Tailwind Not Working
```bash
npm install -D tailwindcss postcss autoprefixer tailwindcss-animate
```

### Issue: MongoDB Connection Failed
Make sure MongoDB is running:
```bash
# Check if MongoDB is running
mongosh  # Should connect successfully

# Or start it
brew services start mongodb-community  # Mac
sudo systemctl start mongod            # Linux
```

### Issue: Port Already in Use
```bash
# Kill process on port 8001 or 3000
lsof -ti:8001 | xargs kill -9  # Mac/Linux
```

## 📖 Full Documentation

- **LOCAL_SETUP_GUIDE.md** - Complete setup instructions
- **MIGRATION_CENTER_README.md** - Integration guide for production
- **QUICK_START_GUIDE.md** - Quick reference

## 🎉 You're Ready!

Once both backend and frontend are running:
1. Open `http://localhost:3000`
2. Login with `admin` / `admin123`
3. Explore VMs, apply filters, and test migrations!

For production deployment and real vCenter/Ansible/OpenShift integration, see `MIGRATION_CENTER_README.md`.

---

**Need Help?** Check the troubleshooting sections in LOCAL_SETUP_GUIDE.md or review the console logs for error messages.
