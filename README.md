# HERCULES — Real-Time Care Monitoring Platform

> **MVP v1.0** — A startup-grade caregiver dashboard for real-time safety monitoring of individuals with autism, Alzheimer's, or age-related memory impairments.

HERCULES connects wearable tracking devices to a web-based caregiver dashboard, enabling continuous location monitoring, vitals tracking, safety alerts, and AI-powered insights — focused on prevention, awareness, and rapid response.

---

## Screenshots & Views

| View | Description |
|---|---|
| Auth Screen | Email/password + Google & Apple OAuth |
| Role Selection | Guardian / Caregiver / Standard User |
| Dashboard | Alert center + family safety circle |
| Patient Detail | Live location, vitals, notes, AI insights |
| Map View | Full-screen map with geofence visualization |
| Devices | Wearable management, battery & signal status |
| Alerts | System-wide alert log with severity classification |
| Settings | Notification preferences, units, profile |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend Framework | React 18 + TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Auth | Firebase Authentication (Email, Google, Apple OAuth) |
| Database | Firebase Firestore (real-time subscriptions) |
| AI Insights | Google Gemini API (`@google/genai`) |
| Package Manager | npm |

---

## Features (MVP)

### Authentication
- Email/password registration and login
- Google OAuth and Apple Sign-In via Firebase
- Role-based onboarding: **Guardian**, **Caregiver**, **Standard User**
- Persistent session management via Firebase `onAuthStateChanged`

### Patient Monitoring
- Monitor multiple individuals per caregiver account
- Per-patient vitals: heart rate, oxygen level, stress level, device battery
- Live location display on interactive map
- Breadcrumb location history with event-tagged points (`NORMAL`, `GEOFENCE_BREACH`, `FALL`, `SOS`)
- Threat level classification: `SAFE`, `WARNING`, `DANGER`

### Geofencing
- Configurable safe zones per patient (Circle or Polygon)
- Automatic geofence breach detection
- Instant alert generation on boundary crossing

### Alert System
- Alert types: `GEOFENCE`, `VITALS`, `FALL`, `SOS`, `SYSTEM`
- Severity levels: `SAFE`, `WARNING`, `DANGER`
- Real-time alert feed with unread badge count
- Mark alerts as resolved
- Unread-first sorting in the alert center

### AI Insights (Gemini)
- Per-patient AI analysis triggered on demand
- Returns: executive summary, threat analysis, and actionable caregiver recommendations
- Powered by Google Gemini API with graceful fallback if API key is missing

### Wearable Device Management
- Device pairing simulation (Bluetooth scan flow)
- Per-device: connection status, signal strength, battery level, firmware version
- Device ping and settings placeholders

### Notes
- Caregiver notes per patient with timestamped history
- Author attribution on each note entry

### Settings
- Toggle push notifications and weekly email reports
- Metric / Imperial unit selector
- Profile management and logout

---

## Project Structure

```
HERv1/
├── components/
│   ├── MapWidget.tsx        # Interactive map with geofence & location history
│   ├── NotesWidget.tsx      # Per-patient caregiver notes
│   ├── PatientCard.tsx      # Summary card for dashboard grid
│   ├── ThreatBadge.tsx      # SAFE / WARNING / DANGER status pill
│   └── VitalsChart.tsx      # Heart rate & stress trend charts (Recharts)
├── services/
│   ├── authService.ts       # Firebase Auth: login, register, OAuth, profile CRUD
│   ├── dataService.ts       # Firestore: real-time subscriptions, patient & alert ops
│   └── geminiService.ts     # Google Gemini AI analysis service
├── App.tsx                  # Root component: all views & global state
├── types.ts                 # TypeScript interfaces & enums
├── constants.tsx            # Seed data, icons
├── firebaseConfig.ts        # Firebase initialization from env vars
├── index.tsx                # React entry point
├── index.html               # HTML shell
├── vite.config.ts           # Vite configuration
└── package.json
```

---

## Getting Started

### Prerequisites

- Node.js >= 18
- A [Firebase](https://firebase.google.com/) project with Firestore and Authentication enabled
- A [Google Gemini API](https://aistudio.google.com/) key

### Installation

```bash
git clone https://github.com/sadatsahaf/HERv1.git
cd HERv1
npm install
```

### Environment Variables

Create a `.env` file in the project root:

```env
# Firebase
FIREBASE_API_KEY=your_firebase_api_key
FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_STORAGE_BUCKET=your_project.appspot.com
FIREBASE_MESSAGING_SENDER_ID=your_sender_id
FIREBASE_APP_ID=your_app_id

# Google Gemini AI
API_KEY=your_gemini_api_key
```

> ⚠️ Never commit `.env` to version control. Add it to `.gitignore`.

### Firebase Setup

1. Enable **Email/Password**, **Google**, and **Apple** sign-in methods in Firebase Console → Authentication
2. Enable **Firestore** in Firebase Console → Firestore Database
3. Deploy Firestore security rules to restrict data access per user

### Run the Dev Server

```bash
npm run dev
```

App runs at `http://localhost:5173`

### Build for Production

```bash
npm run build
```

---

## Data Architecture

All data is stored per-user in Firestore under the following structure:

```
users/{userId}/
  ├── (user profile document)
  ├── patients/{patientId}     — MonitoredIndividual documents
  └── alerts/{alertId}         — Alert documents
```

New users are automatically seeded with demo patient and alert data on first login.

---

## User Roles

| Role | Access |
|---|---|
| **Guardian** | Full access — location, vitals, alerts, device settings, notes |
| **Caregiver** | Vitals, care logs, emergency alerts |
| **User** | Basic status view only; cannot click into patient detail |

---

## Target Users

**Primary:** Parents of children with autism, family members of Alzheimer's patients, elderly caregivers

**Secondary:** Care institutions, assisted living facilities, NGOs and social care organizations

---

## MVP Scope

This repository is the working MVP. It includes:
- One caregiver managing multiple patients
- Real-time location monitoring with geofencing
- Panic / SOS alerts
- AI-powered caregiver insights (Gemini)
- Web-based dashboard (React + Firebase)

**Out of scope for MVP:** SMS notifications, mobile app, medical diagnostics, device firmware, voice/video monitoring.

---

## Roadmap (Post-MVP)

- [ ] SMS alerts via local gateway (e.g., sms.net.bd)
- [ ] Flutter mobile app
- [ ] Push notifications
- [ ] AI-based behavior anomaly detection
- [ ] Multi-caregiver collaboration per patient
- [ ] Analytics dashboard for care institutions
- [ ] MQTT-based wearable integration (EMQX)

---

## Compliance & Ethics

- HERCULES makes **no medical claims**
- Data is used solely for safety monitoring purposes
- Patient data access is restricted by caregiver role
- Explicit caregiver consent required at onboarding

---

## License

Private — Hercules Startup Project. All rights reserved.