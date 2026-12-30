# Datum Website Backend (MERN Stack)

This is the backend for the Datum Data Science Community website, built using Node.js, Express, and MongoDB.

## Tech Stack
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB (Mongoose)
- **Authentication:** JSON Web Tokens (JWT) + bcryptjs
- **File Uploads:** Multer

## Setup Instructions

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Environment Variables**
   Create a `.env` file in the root of the backend folder:
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/datum_website
   JWT_SECRET=your_jwt_secret_key_here
   ```

3. **Start the Development Server**
   ```bash
   npm run dev
   ```
   The server will run with nodemon and automatically restart on file changes.

4. **Initial Setup (Admin User)**
   When starting with a fresh database, you can create the first superadmin user by POSTing to the setup endpoint:
   ```bash
   curl -X POST http://localhost:5000/api/auth/setup -H "Content-Type: application/json" -d '{"name":"Admin", "email":"admin@datum.org", "password":"password123"}'
   ```

## Directory Structure
- `/models`: Mongoose database schemas (User, Event, GalleryImage, TeamMember, Achievement)
- `/controllers`: Request handlers for API endpoints
- `/routes`: Express route definitions
- `/middleware`: Auth and file upload middlewares
- `/config`: Database connection configuration
- `/uploads`: Locally stored image files (events, gallery, team photos)
