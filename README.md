# Car Rental Admin System

This project consists of a React frontend and a Node.js/Express backend with PostgreSQL.

## Prerequisites
- Node.js installed
- PostgreSQL installed and running

## Setup Instructions

### 1. Database Setup
1. Open your `.env` file in the `server` directory.
2. Update `DB_NAME`, `DB_USER`, and `DB_PASSWORD` with your PostgreSQL credentials.
3. Run the initialization script:
   ```bash
   cd server
   node initDb.js
   ```
   This will create the `car_rental` database (if permissions allow), create tables, and seed an admin user:
   - **Email:** admin@carrental.com
   - **Password:** admin123

### 2. Backend Setup
```bash
cd server
npm install
npm start (or nodemon index.js)
```

### 3. Frontend Setup
```bash
cd client
npm install
npm run dev
```
The frontend will be available at `http://localhost:3000`.

## Features
- **Dashboard:** Overview of fleet and bookings.
- **Car Management:** CRUD operations for the car fleet.
- **Booking Management:** Review and status updates for car rentals.
- **Authentication:** Admin-only login.
