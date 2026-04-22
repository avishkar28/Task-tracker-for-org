# Freelance Task Manager - Setup & Running Guide

## Project Structure

```
freelance-app/
├── backend/              # Node.js + Express API server
│   ├── .env             # Database credentials (not in git)
│   ├── .env.example     # Template for .env
│   ├── index.js         # Main server file
│   ├── package.json     # Dependencies
│   └── prisma/          # Database schema & migrations
│
├── frontend/            # React + Vite web app
│   ├── src/
│   ├── vite.config.js   # Vite configuration
│   └── package.json     # Dependencies
│
├── start-mysql.bat      # MySQL startup script
├── start-backend.bat    # Backend startup script
└── start-frontend.bat   # Frontend startup script
```

## Prerequisites

- Node.js 16+ ([Download](https://nodejs.org/))
- MySQL 8.0+ ([Download](https://dev.mysql.com/downloads/mysql/))

## Installation

### 1. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Setup Database

Create a MySQL database:
```sql
CREATE DATABASE freelance_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Or import existing database if you have a backup.

### 3. Apply Migrations

```bash
cd backend
npx prisma migrate dev
```

## Running the Application

### Option 1: Using Batch Scripts (Windows)

1. **Start MySQL** - Open and run:
   ```
   start-mysql.bat
   ```

2. **Start Backend** - Open a new terminal and run:
   ```
   start-backend.bat
   ```
   - Backend will run on: **http://localhost:5000**

3. **Start Frontend** - Open a new terminal and run:
   ```
   start-frontend.bat
   ```
   - Frontend will open at: **http://localhost:3000**

### Option 2: Manual Terminal Commands

```bash
# Terminal 1: Start MySQL (if not using start-mysql.bat)
"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe" --console

# Terminal 2: Start Backend
cd backend
node index.js

# Terminal 3: Start Frontend
cd frontend
npm run dev
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/orders` | Create new order |
| GET | `/orders` | Get all orders with tasks |
| POST | `/tasks` | Create new task |
| GET | `/tasks/today` | Get today's & overdue tasks |
| PUT | `/tasks/:id/status` | Update task status |
| PUT | `/tasks/:id` | Edit task details |
| DELETE | `/tasks/:id` | Delete task |
| GET | `/tasks/logs` | Get completed tasks |
| PUT | `/tasks/:id/complete` | Mark task complete (legacy) |

## Task Workflow

Tasks follow this lifecycle:
1. **Pending** (yellow) - Task created, not started
2. **Processing** (blue) - Task in progress
3. **Completed** (green) - Task finished

## Features

✅ Create and manage orders  
✅ Create and track tasks within orders  
✅ Task status workflow (pending → processing → completed)  
✅ Task completion logs  
✅ Dashboard with 3-section layout  
✅ Order details with inline task editing  
✅ Responsive UI with purple gradient theme  

## Troubleshooting

### MySQL Connection Fails
- Ensure MySQL is running on localhost:3306
- Check `.env` file has correct `DATABASE_URL`
- Verify credentials: `root:1234` (or your setup)

### Backend Won't Start
- Check port 5000 is not in use: `netstat -ano | findstr :5000`
- Ensure database migrations are applied: `npx prisma migrate dev`

### Frontend Shows Errors
- Clear browser cache (Ctrl+Shift+Delete)
- Restart Vite dev server
- Check backend is running and accessible

### Port Already in Use
- Change ports in respective config files
- Or kill process using the port

## Environment Variables

Copy `.env.example` to `.env` and update values:

```env
DATABASE_URL="mysql://root:1234@localhost:3306/freelance_db"
```

## Development

### Backend Architecture
- Express.js REST API
- Prisma ORM for database
- Validation & error handling on all endpoints

### Frontend Architecture
- React 19 with Hooks
- Vite for fast development
- React Router for navigation
- Axios for API calls
- Custom CSS with responsive design

## Project Workflow

1. Create an order with vendor details
2. Add tasks to the order
3. Track task progress (pending → processing → completed)
4. View completed tasks in Logs
5. Monitor overall progress on Dashboard

## Support

For issues or questions, check:
- Backend: `backend/index.js`
- Database: `backend/prisma/schema.prisma`
- Frontend: `frontend/src/App.jsx`
