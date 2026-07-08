# Mobi HR — Premium Employee Management System

**Mobi HR** is a production-grade, best-in-class Employee Management System (EMS) designed for modern Indian enterprises. Built with a robust MERN stack and styled with the premium `shadcn/ui` violet/indigo theme, the system implements strict role-based access, passwordless email OTP logins, itemized PDF payslip generation, and contextual AI features.

---

## 🚀 Key Features

1. **Role-Scoped Operations**: Enforced securely both on the client via `usePermissions()` and on the backend via Express permissions middleware.
   - **Admin**: Full system configurations, payroll disbursements, and employee management.
   - **Manager**: Department-locked view of team logs, leave request approval actions with conflict logs, and read-only team payrolls.
   - **Employee**: Punch station check-in/out (with Geolocation radius verification), leave balance trackers, payslip libraries, and profile edits.
2. **AI HR Assistant**: A floating chat widget available to all users. Integrates Google Gemini API to answer inquiries using context from `server/config/policies.md` (office timings, remote check-ins, WFH allowances). Includes an offline rules engine fallback.
3. **Smart Leave-Conflict Detection**: Flags overlapping same-department team leaves during reviews, generating an AI operational risk summary.
4. **Attendance Anomaly Bulletins**: Provides weekly aggregate reports of late entries and absences, analyzed by AI.
5. **Dynamic Notification Center**: Live in-app alerts generated when leaves are approved/rejected or payslips are generated. Handled via popover bell badge.
6. **System-Wide Dark Mode**: Sleek dark/light appearance toggle persisted inside browser `localStorage`.
7. **Holiday Calendar & Weekend Exclusions**: Deducts 5 gazetted Indian holidays (Republic Day, Holi, Independence Day, Gandhi Jayanti, Christmas) alongside weekend exclusion filters to correctly calculate leaves.
8. **Security & Input Validation**: Strict `zod` schema body checks on login, OTP, leaves, and payroll paths. Protects Gemini API tokens via a 20 request/hour rate limiter.
9. **Audit Trail Logging**: Database-backed trail mapping actor ID, action names, modified collections, and timestamps for sensitive corporate actions (deletion, role change, payroll disbursal).
10. **Secure Auth**: Rate-limited logins, passwordless 6-digit OTPs via SMTP, and silent session refreshes using secure `HttpOnly` cookie-based JWTs.
11. **Print-Ready Payroll**: Generates styled itemized payslips (HRA, PF, TDS) using `pdfkit` for immediate direct downloads or attachments in automated salary emails.
12. **Documents & Policy Acknowledgment**: Allows uploading employee contracts/IDs (base64) and publishing regulatory policies. Tracks digital signature confirmations in a compliance tracker, with CSV exporters.
13. **Communication Hub**: NOTICE board with pinned notices, target audience filters (all vs. department-specific), and threaded inline comments with author deletes.
14. **Goals & Performance (OKRs)**: Assigns objectives, descriptions, target dates, progress percentages, and check-in logs. Triggers alerts between managers and employees on feedback additions.
15. **Team Tasks (Kanban)**: Operations task board featuring Kanban columns (`To Do`, `In Progress`, `Done`), card priority badges (`Low`, `Medium`, `High`), and status dropdown menus. Dispatches alerts on task completions.
16. **Hiring / ATS Pipeline**: Job postings listings and applicant Kanban boards. Details candidate reviews, resume base64 downloads, stage dropdown selectors, and a one-click CTA (Admin-only) converting hired candidates into employee registers, pre-filling names and emails.

---

## 🛠️ Tech Stack

- **Frontend**: React (Vite) + Tailwind CSS + `shadcn/ui` + Lucide icons + Recharts + React Router 6
- **Backend**: Node.js + Express.js + Mongoose + JWT
- **PDF Generation**: `pdfkit`
- **Email Transmission**: `nodemailer` (SMTP)
- **AI Analytics**: Google Gemini API REST
- **Database**: MongoDB (Atlas or local instance)

---

## 📂 Project Structure

```
mobi-hr/
├── client/                     # Vite + React Client
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/             # shadcn primitives
│   │   │   ├── StatCard.jsx    # stat indicators
│   │   │   ├── DataTable.jsx   # generic grid wrapper
│   │   │   ├── AppLayout.jsx   # desktop & mobile shells (with theme toggles & alerts bell)
│   │   │   ├── AIChatWidget.jsx# floating AI assistant
│   │   │   ├── ErrorBoundary.jsx # React Error boundary card
│   │   │   └── CommandPalette.jsx # shortcut search bar
│   │   ├── context/
│   │   │   └── AuthContext.jsx # JWT session manager
│   │   ├── hooks/
│   │   │   └── usePermissions.js # client permissions
│   │   ├── pages/
│   │   │   ├── auth/           # Login & OTP screens
│   │   │   ├── admin/          # Admin pages
│   │   │   ├── manager/        # Manager dashboard
│   │   │   ├── employee/       # Employee dashboards
│   │   │   └── NotFound.jsx    # branded 404 error page
│   │   └── index.css           # font imports, HSL styles, dark theme
├── server/                     # Express Backend
│   ├── models/                 # Mongoose schemas (User, Employee, Attendance, Holiday, AuditLog, Notification)
│   ├── middleware/             # JWT auth, rate limiters, & Zod validators (validate.js)
│   ├── services/               # email, pdf, & Gemini AI service
│   ├── routes/                 # API routers (auth, employees, leaves, payroll, notifications, etc.)
│   ├── controllers/            # Controller query logic
│   ├── config/
│   │   ├── permissions.js      # permission configurations
│   │   └── policies.md         # WFH, timings, leave manuals context
│   ├── seed/
│   │   └── seed.js             # database cleaner & mock seeder
│   └── tests/
│       └── auth.test.js        # supertest backend integration suite
├── render.yaml                 # Render Blueprint
├── .env.example                # env template
└── README.md
```

---

## 💻 Local Quickstart

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [MongoDB](https://www.mongodb.com/try/download/community) installed locally or a MongoDB Atlas URI

### 1. Installation
Install root orchestrator, backend, and client dependencies:
```bash
# From the root project directory
npm run install-all
```

### 2. Configure Environment Variables
Copy the `.env.example` file to `.env` in the root folder:
```bash
cp .env.example .env
```
Open `.env` and fill in your database, SMTP, and Gemini API settings.
> *Note: If SMTP host details are left blank, Mobi HR triggers a debug console fallback. Emails (and OTP login codes) are printed in large format directly into the server command terminal.*

### 3. Seed Mock Records
Populate the database with departments, designations, history items, and test accounts:
```bash
npm run seed
```

### 4. Start Development Servers
Spin up both the Express server (port `5000`) and Vite dev server (port `5173`) concurrently:
```bash
npm run dev
```
Open your browser and navigate to **`http://localhost:5173`**.

### 5. Run Automated Tests
Execute the integration test suite (covering RBAC protections, OTP authorization steps, request schema verification, and salary recalculation safety checks):
```bash
npm run test
```

---

## 🔐 Credentials for Testing

> [!WARNING]
> **CRITICAL HANDOVER WARNING**:
> The default credentials listed below (`Password123`) are hardcoded inside the seeder script strictly for local debugging and QA review. You **must** change these passwords or remove the seed records completely before client handover or live production deployments.
>
> - *When testing OTP logins, check the Express server terminal to read the generated 6-digit code.*
> - *Password fallback login is also supported for all accounts.*

| Role | Email | Password | Primary Scoped View |
|---|---|---|---|
| **Admin** | `admin@mobihr.com` | `Password123` | Full CRUD, global stats, payroll disburser |
| **Manager** | `manager@mobihr.com` | `Password123` | Engineering department list, leaves reviews |
| **Employee** | `employee@mobihr.com` | `Password123` | Personal Punch clock, leaves form, payslips archive |

---

## ☁️ Production Deployment (Render)

Mobi HR is fully configured for hosting on [Render.com](https://render.com) using the included `render.yaml` Blueprint.

1. Create a new **Blueprint** on Render.com.
2. Link your repository.
3. Configure the following environment secrets in your Render settings:
   - `MONGO_URI`: Your MongoDB Atlas connection string.
   - `GEMINI_API_KEY`: Google Gemini API key (optional, has local fallback).
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`: SMTP credentials.
4. Deploy! The root script installs, compiles Vite static assets into `client/dist`, and starts the server which hosts the API and serves the client assets from a single origin.
