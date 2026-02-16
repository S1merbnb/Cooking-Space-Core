# 🚀 Deployment Guide

## Render (Recommended - Free Tier)

### One-Click Deploy

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin <your-github-repo>
   git push -u origin main
   ```

2. **Deploy on Render**
   - Go to [render.com](https://render.com)
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Render will auto-detect the `render.yaml` file
   - Click "Apply"
   
3. **Add Environment Variables** (in Render dashboard)
   ```
   DB_HOST=<provided-by-render>
   DB_PORT=5432
   DB_NAME=cooking_space
   DB_USER=<provided-by-render>
   DB_PASSWORD=<provided-by-render>
   JWT_SECRET=<generate-random-64-char-string>
   NODE_ENV=production
   CORS_ORIGIN=*
   ```

4. **Database Setup** (Render also provides free PostgreSQL)
   - Go to "New +" → "PostgreSQL"
   - Copy connection details
   - Paste into your web service environment variables

**Done!** Your API will be live at `https://your-app.onrender.com`

---

## Railway (Alternative Free Option)

1. Push code to GitHub
2. Go to [railway.app](https://railway.app)
3. "New Project" → "Deploy from GitHub repo"
4. Add PostgreSQL database
5. Add environment variables
6. Deploy automatically

---

## Environment Variables Reference

```env
# Required
PORT=3000
NODE_ENV=production
DB_HOST=<your-postgres-host>
DB_PORT=5432
DB_NAME=cooking_space
DB_USER=<your-db-user>
DB_PASSWORD=<your-db-password>
JWT_SECRET=<random-64-char-string>

# Optional
CORS_ORIGIN=*
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

---

## Testing Deployed API

1. Update Postman collection `baseUrl` to your deployed URL
2. Test health endpoint: `GET https://your-app.onrender.com/api/health`
3. Register and login with sample credentials
4. Test all endpoints

---

## Database Auto-Setup

The server **automatically**:
- ✅ Creates the database if it doesn't exist
- ✅ Creates all tables on first run
- ✅ Seeds sample data for testing

No manual migration needed!

---

## Troubleshooting

**Database Connection Issues:**
- Check that PostgreSQL service is running
- Verify environment variables are correct
- Check database allows connections from your app's IP

**Port Already in Use:**
- Make sure PORT environment variable is set correctly
- For cloud platforms, they usually auto-assign the port

**Build Fails:**
- Ensure all dependencies in package.json
- Check Node.js version (needs 18+)

---

## Health Check

After deployment, verify your API:

```bash
curl https://your-app.onrender.com/api/health
```

Expected response:
```json
{
  "success": true,
  "message": "API is healthy",
  "timestamp": "2026-02-16T10:30:00.000Z"
}
```

---

**Your API is now live and ready for the 24-hour challenge submission! 🎉**
