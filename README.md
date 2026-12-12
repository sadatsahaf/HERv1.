<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/14I1seP7hJLNlYb-6erwrdAcO6cQgUQ0J

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Copy `.env.example` to `.env` and fill in your `VITE_FIREBASE_*` web config and server-side keys (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `DEVICE_KEY_SECRET`, `ALLOWED_ORIGINS`)
3. Run the app:
   `npm run dev` (UI only) or `vercel dev` (UI + `/api/*` serverless functions)
