# Foodbook — Backend

Node.js + Express + MongoDB server for the Foodbook app.
Provides user auth, posts with media uploads, and real-time updates.

## Features
- JWT authentication (login/register), password hashing with bcrypt
- CRUD for posts (text + image/file via Multer)
- Real-time events with Socket.IO (likes/comments/notifications)
- MongoDB with Mongoose models
- CORS + dotenv configuration

## Tech Stack
Node.js, Express, MongoDB (Mongoose), JWT, bcrypt, Multer, Socket.IO, dotenv, CORS

## Getting Started
### Prerequisites
- Node.js 18+
- MongoDB connection string (Atlas or local)

### Environment Variables
Create a `.env` file in the project root:
MONGODB_URI=your-mongodb-uri
JWT_SECRET=your-secret
PORT=5500

### Installation
npm install

### Run
# development (with nodemon)
npm run dev
# production
npm start

Server default: http://localhost:5500
