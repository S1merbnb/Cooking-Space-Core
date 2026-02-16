# 🍳 Cooking Space Core - Kitchen Booking & Verification Engine

**24-Hour Technical Challenge - Complete Full-Stack Solution**

A complete full-stack application for kitchen booking and verification with real-time updates, featuring both REST API backend and interactive frontend.

---

## 🎉 Live Features

- ✅ **Complete REST API** with 20+ endpoints
- ✅ **Interactive Frontend** with responsive design
- ✅ **Real-time WebSocket** notifications
- ✅ **Auto Database Setup** - Zero manual configuration
- ✅ **Three Default Accounts** ready to test
- ✅ **Admin Dashboard** with full moderation panel

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 13+

### Installation

```bash
# 1. Clone repository
git clone <your-repo-url>
cd kitchen

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your PostgreSQL credentials

# 4. Start server (auto-creates database & tables)
npm run dev
```

**That's it!** The server automatically:
- ✅ Creates database if not exists
- ✅ Creates all tables (users, kitchens, bookings)
- ✅ Seeds three default accounts for testing
- ✅ Starts backend API on port 3000
- ✅ Serves frontend at http://localhost:3000

**Access the Application:**
- **Frontend**: http://localhost:3000
- **API**: http://localhost:3000/api
- **Health Check**: http://localhost:3000/api/health

---

## 📋 Default Test Accounts

Three accounts are automatically created on first run:

```
👑 Admin:         admin@cookingspace.com / password123
   - Full system access
   - Can verify/reject kitchens
   - Can suspend users
   - View all statistics

🏪 Kitchen Owner: owner@example.com / password123
   - Create and manage kitchens
   - Accept/reject booking requests
   - Edit kitchen details
   - View earnings

👨‍🍳 Chef:          chef@example.com / password123
   - Browse verified kitchens
   - Create bookings
   - View booking status
   - Cancel pending bookings
```

---

## 🎯 Core Features Implemented

### ✅ Authentication & Authorization
- Secure registration & login with JWT
- Role-based access control (CHEF, KITCHEN_OWNER, ADMIN)
- Password hashing with bcrypt (10 rounds)
- Protected routes with middleware
- Session persistence with localStorage

### ✅ Kitchen Management (Owner Features)
- **Create kitchens** with details (name, location, description, hourly rate, availability)
- **Edit kitchens** - Update all kitchen details including time slots
- **Delete kitchens** - Remove listings
- **Awaiting verification** - Admin must approve before going live
- Public listing for verified kitchens
- Private owner dashboard to manage listings

### ✅ Smart Booking Engine
- Browse available verified kitchens
- **Real-time time slot validation**
- **Automatic overlap prevention** - No double bookings
- **Auto-calculation of total price** (duration × hourlyRate)
- Kitchen owner approval/rejection workflow
- Chef can cancel pending bookings
- Status tracking: PENDING → APPROVED/REJECTED/CANCELLED

### ✅ Real-Time Updates (WebSocket - Socket.io)
- **Instant notifications** when bookings are created
- **Live status updates** when bookings are approved/rejected
- **Kitchen verification alerts** for owners
- **New kitchen notifications** for admins
- Automatic UI refresh on updates
- User-specific notifications (only relevant users notified)

### ✅ Admin Moderation Panel
- Complete dashboard with statistics
- View and verify/reject all kitchens
- View all bookings with chef and owner details
- **Suspend/unsuspend users**
- Real-time kitchen creation alerts
- Full system oversight

### ✅ Interactive Frontend
- **Responsive design** - Works on desktop, tablet, mobile
- **Single Page Application** (SPA) with vanilla JavaScript
- Clean, modern UI with smooth animations
- **Scrollable modals** - No content cut-off
- Real-time statistics display
- Toast notifications for all actions
- Error handling with user-friendly messages

---

## 🎨 Frontend Features

### Public Pages
- **Homepage** with kitchen listings
- Kitchen cards with hourly rates and availability
- Search and filter capabilities
- Statistics dashboard

### User Dashboard (Chef)
- Browse verified kitchens
- Book time slots with date/time picker
- View booking history
- See booking status (PENDING/APPROVED/REJECTED)
- Cancel pending bookings
- View kitchen owner details

### Owner Dashboard
- Create new kitchen listings
- **Edit existing kitchens** (fully functional)
- Delete kitchens
- View incoming booking requests
- Approve/reject bookings
- View chef information
- See all bookings for owned kitchens

### Admin Panel
- **Kitchens Tab**: View all kitchens, verify or reject new listings
- **Bookings Tab**: Monitor all bookings, see chef and owner names
- **Users Tab**: View all users, suspend/unsuspend accounts
- **Statistics**: Real-time counts of kitchens, bookings, users
- Real-time updates when new content is added

---

## 📡 API Endpoints

### Authentication
```
POST   /api/auth/register    - Register new user
POST   /api/auth/login       - Login user
GET    /api/auth/profile     - Get user profile (protected)
```

### Kitchens
```
POST   /api/kitchens         - Create kitchen (Kitchen Owner)
GET    /api/kitchens         - List all kitchens (public: verified only)
GET    /api/kitchens/:id     - Get kitchen details
PUT    /api/kitchens/:id     - Update kitchen (Owner only)
DELETE /api/kitchens/:id     - Delete kitchen (Owner only)
```

### Bookings
```
POST   /api/bookings         - Create booking (Chef)
GET    /api/bookings/my      - My bookings (role-based view)
PATCH  /api/bookings/:id/status - Update status (Owner: approve/reject, Chef: cancel)
```

### Admin (Protected - Admin Only)
```
GET    /api/statistics             - Public statistics
GET    /api/admin/kitchens        - All kitchens (including unverified)
PATCH  /api/admin/kitchens/:id/verify - Verify/reject kitchen
GET    /api/admin/bookings        - All bookings with full details
GET    /api/admin/users           - All users
PATCH  /api/admin/users/:id/suspend - Suspend/unsuspend user
```

### WebSocket Events
```
connect                - Client connects to WebSocket
authenticate           - User joins their room for targeted notifications

Emitted Events:
- booking:created      - New booking notification (to kitchen owner)
- booking:statusChanged - Status update (to chef and owner)
- kitchen:verified     - Verification result (to owner)
- kitchen:created      - New kitchen alert (to admin)
```

---

## 🗄️ Database Structure

### Tables
- **users** - User accounts with roles (id, email, name, password, role, is_suspended)
- **kitchens** - Kitchen listings (id, owner_id, name, location, description, hourly_rate, available_from, available_to, is_verified)
- **bookings** - Booking records (id, kitchen_id, chef_id, start_time, end_time, total_price, status)

### Relationships
- `kitchens.owner_id` → `users.id` (Kitchen Owner)
- `bookings.kitchen_id` → `kitchens.id`
- `bookings.chef_id` → `users.id` (Chef)

### Key Features
- Foreign key constraints for data integrity
- Indexes on critical fields (kitchen_id, chef_id, owner_id)
- Automatic timestamps (created_at, updated_at)
- Status enums: PENDING, APPROVED, REJECTED, CANCELLED
- Proper JOINs to fetch related data efficiently

---

## 🔐 Security Features

- ✅ JWT authentication with 7-day expiration
- ✅ Password hashing (bcrypt, 10 rounds)
- ✅ Role-based middleware protection
- ✅ Rate limiting (100 requests per 15 minutes per IP)
- ✅ Helmet.js security headers (XSS, CSRF protection)
- ✅ CORS configuration (configurable origins)
- ✅ Input validation with express-validator
- ✅ SQL injection protection (parameterized queries)
- ✅ User suspension capability for admin

---

## 📦 Project Structure

```
kitchen/
├── public/                      # Frontend files
│   ├── index.html              # Single-page application
│   ├── styles.css              # Responsive styling
│   └── app.js                  # Frontend logic & WebSocket
├── src/
│   ├── config/
│   │   ├── database.js          # PostgreSQL connection pool
│   │   └── setup-database.js    # Auto database setup & seeding
│   ├── controllers/             # Request handlers
│   │   ├── authController.js    # Register, login, profile
│   │   ├── kitchenController.js # CRUD operations
│   │   ├── bookingController.js # Booking management
│   │   └── adminController.js   # Admin operations
│   ├── services/                # Business logic layer
│   │   ├── authService.js       # Auth logic
│   │   ├── kitchenService.js    # Kitchen operations
│   │   ├── bookingService.js    # Booking & overlap logic
│   │   └── adminService.js      # Admin operations
│   ├── middleware/              # Auth & validation
│   │   ├── auth.js              # JWT verification & role checks
│   │   └── validator.js         # Express-validator rules
│   ├── routes/                  # API routes
│   │   ├── authRoutes.js
│   │   ├── kitchenRoutes.js
│   │   ├── bookingRoutes.js
│   │   └── adminRoutes.js
│   ├── utils/                   # Helpers
│   │   ├── jwt.js               # Token generation
│   │   └── responses.js         # Standardized responses
│   └── server.js                # App entry point + Socket.io
├── postman_collection.json      # API testing collection
├── Dockerfile                   # Docker support
├── render.yaml                  # One-click deployment config
├── .env.example                 # Environment template
└── package.json
```

### Using Postman

1. Import `postman_collection.json`
2. Set `baseUrl` variable to `http://localhost:3000` or your deployed URL
3. Start with Register/Login requests
4. Token is automatically saved after login
5. Test all protected endpoints

---

## � Deployment

### Render.com (Free Tier - Recommended)

1. **Push to GitHub**:
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-repo-url>
git push -u origin main
```

2. **Deploy on Render**:
   - Go to https://render.com
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Render will auto-detect settings from `render.yaml`
   - Add environment variables
   - Click "Create Web Service"

3. **Environment Variables** (add in Render dashboard):
```
DATABASE_URL=<your-postgres-connection-string>
JWT_SECRET=<generate-random-secret>
NODE_ENV=production
CORS_ORIGIN=*
```

### Other Platforms

- **Railway**: One-click deploy with `railway up`
- **Heroku**: Deploy with `git push heroku main`
- **Docker**: `docker build -t cooking-space . && docker run -p 3000:3000 cooking-space`

---

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=cooking_space
DB_USER=your_username
DB_PASSWORD=your_password

# Authentication
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRES_IN=7d

# Security
CORS_ORIGIN=*
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

---

## 🐛 Troubleshooting

### Database Connection Issues
```bash
# Check PostgreSQL is running
# Windows: Services → PostgreSQL
# Mac: brew services start postgresql
# Linux: sudo systemctl start postgresql

# Test connection
psql -U your_username -d cooking_space
```

### Port Already in Use
```bash
# Find and kill process on port 3000
# Windows
netstat -ano | findstr :3000
taskkill /PID <process_id> /F

# Mac/Linux
lsof -ti:3000 | xargs kill
```

### Database Not Auto-Creating
- Ensure PostgreSQL is running
- Check DB credentials in `.env`
- Verify user has CREATE DATABASE permission
- Check server logs for detailed error messages

---

## 📝 Technical Highlights

### Architecture Decisions

1. **Service Layer Pattern**: Separates business logic from controllers
2. **Middleware Chain**: Authentication → Validation → Controller → Service → Database
3. **Socket.io Integration**: User-specific rooms for targeted real-time updates
4. **Automatic Setup**: Database creation, table setup, and seeding in one script
5. **Time Normalization**: Handles both HH:MM and HH:MM:SS formats
6. **Query Optimization**: Proper JOINs to fetch related data in single queries

### Security Measures

- **JWT Expiration**: 7-day default, configurable
- **Password Strength**: Bcrypt with 10 rounds
- **SQL Injection Protection**: Parameterized queries throughout
- **XSS Protection**: Helmet.js security headers
- **Rate Limiting**: 100 requests per 15 minutes per IP
- **CORS**: Configurable origin restrictions
- **Role Verification**: Middleware checks on every protected route

### Database Optimization

- **Indexes**: Created on foreign keys (chef_id, kitchen_id, owner_id)
- **Constraints**: Foreign key relationships ensure data integrity
- **Proper Joins**: Minimized N+1 query problems
- **Connection Pooling**: Reuses database connections efficiently

---

## 📖 API Response Format

All API responses follow a consistent structure:

### Success Response
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { /* result data */ }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error description"
}
```

### Validation Error
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Please provide a valid email"
    }
  ]
}
```

---

## 🎓 Learning Points

This project demonstrates:

- Clean REST API architecture
- Real-time WebSocket communication
- Role-based authorization
- Database design with relationships
- Frontend-backend integration
- Automated database setup
- Production deployment readiness
- Security best practices

---

## 📞 Support & Contact

For questions, issues, or improvements:
- Check the Postman collection for API examples
- Review server logs for detailed error messages
- Test with default accounts first
- Ensure all dependencies are installed

---

## 📄 License

This project was created as part of a 24-hour technical challenge.

---

**Built with ❤️ for the Cooking Space Platform**

---

## 🎯 Challenge Requirements - Complete ✅

| Requirement | Status | Implementation |
|------------|--------|----------------|
| ✅ Secure Authentication | **Complete** | JWT + bcrypt, role-based access |
| ✅ JWT & Roles | **Complete** | CHEF, KITCHEN_OWNER, ADMIN |
| ✅ Kitchen Management | **Complete** | Full CRUD with owner verification |
| ✅ Kitchen Editing | **Complete** | Update all fields including time slots |
| ✅ Booking Engine | **Complete** | Time slots, validation, status workflow |
| ✅ Overlap Prevention | **Complete** | Smart query prevents double bookings |
| ✅ Price Auto-calculation | **Complete** | Duration × hourly rate |
| ✅ Real-time WebSocket | **Complete** | Socket.io with targeted notifications |
| ✅ Admin Moderation | **Complete** | Verify kitchens, suspend users |
| ✅ PostgreSQL Database | **Complete** | Proper relations, indexes, constraints |
| ✅ Clean Architecture | **Complete** | MVC pattern, service layer |
| ✅ Security | **Complete** | Rate limiting, Helmet, validation |
| ✅ Frontend | **Complete** | Responsive SPA with all features |
| ✅ Deployment Ready | **Complete** | Docker + Render config included |
| ✅ Documentation | **Complete** | README + Postman collection |

---

## 🌟 Bonus Features Delivered

Beyond the requirements, we've implemented:

- ✅ **Complete Frontend UI** - Fully functional web interface
- ✅ **Responsive Design** - Mobile, tablet, desktop support
- ✅ **Real-time Statistics** - Live dashboard updates
- ✅ **User-specific Notifications** - Only relevant users get notified
- ✅ **Scrollable Modals** - No content cut-off issues
- ✅ **Edit Kitchen Feature** - Full update functionality
- ✅ **Toast Notifications** - User-friendly feedback
- ✅ **Error Handling** - Graceful error messages throughout
- ✅ **Auto Database Seeding** - Three accounts ready on first run
- ✅ **Time Format Flexibility** - Accepts HH:MM and HH:MM:SS
- ✅ **Console Logging** - Debug-friendly output

---

## 🧪 Testing Guide

### Using the Frontend (Recommended)

1. **Start the server**: `npm run dev`
2. **Open browser**: http://localhost:3000
3. **Test as Admin**:
   - Login: admin@cookingspace.com / password123
   - Go to Admin Panel
   - Verify kitchens
   - Suspend/unsuspend users
   - View statistics

4. **Test as Kitchen Owner**:
   - Login: owner@example.com / password123
   - Create a new kitchen
   - Edit existing kitchen
   - View booking requests
   - Approve/reject bookings

5. **Test as Chef**:
   - Login: chef@example.com / password123
   - Browse kitchens
   - Book a time slot
   - View booking status
   - Cancel pending bookings

6. **Test Real-time Features**:
   - Open two browser windows
   - Login as chef in one, owner in another
   - Make a booking as chef
   - See instant notification for owner
   - Approve booking as owner
   - See instant update for chef

### Using Postman