# ServiceHub — Full-Stack Repair & Service Management System

A full-stack repair shop management platform for tracking customers, device intake requests, repair statuses, and technician assignments with JWT authentication and role-based access control (`admin` and `technician`).

## Project Structure

```text
ServiceHub/
├── Backend/                 # Node.js, Express 5, Mongoose, JWT REST API (port 3000)
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── Frontend/                # React, Vite, Tailwind CSS, Framer Motion, Recharts (port 5173)
│   ├── src/
│   │   ├── assets/images/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Running Locally

### 1. Start the Backend (port 3000)

Make sure MongoDB is running locally (default `mongodb://127.0.0.1:27017/servicehub`), copy `Backend/.env.example` to `Backend/.env` with your real values if needed, then run:

```powershell
cd Backend
npm install
npm start
```

### 2. Start the Frontend (port 5173)

In a second terminal:

```powershell
cd Frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Unauthenticated visitors are redirected straight to `/login`.

- **Default dev API routing**: `Frontend/.env` uses `VITE_API_BASE_URL=/api` paired with the Vite proxy in `Frontend/vite.config.js` (`/api` → `http://localhost:3000`), so no backend CORS edits are required for local development.
- **Direct cross-origin setup (optional)**: If you prefer calling `http://localhost:3000/api` directly without a proxy (or in separate production hosting), install `cors` in `Backend/` and enable it for `http://localhost:5173`.

### 3. Production Build

```powershell
cd Frontend
npm run build
```

## Implemented API Integration & Limitations

- **Auth**: `POST /api/auth/login`, `POST /api/auth/register` (public registration always creates `technician` accounts).
- **Customers**: `GET /api/customers`, `POST /api/customers`, `GET /api/customers/:id`, `PATCH /api/customers/:id`, `DELETE /api/customers/:id` (admin only). Phone validation enforces `/^[6-9]\d{9}$/`.
- **Users**: `GET /api/users/me` (authenticated profile), `GET /api/users/technicians` (admin only — returns `_id`, `name`, `email` for registered `technician` users; excludes admins and passwords).
- **Repairs**:
  - `GET /api/repairs/my-repairs` (strictly JWT-scoped to logged-in user's `technicianId`; supports `status`, `scope=active|completed`, `search`, `sort=newest|oldest`, `completedFrom`, `completedTo`, `page`, `limit`; returns personalized `stats`).
  - `GET /api/repairs` (admin only — optional `technicianId` filter including `unassigned` / `legacy`, `status`, `search`, `sort`, `page`, `limit`).
  - `POST /api/customers/:customerId/repairs` (admin only — records initial `created` activity entry).
  - `GET /api/customers/:customerId/repairs?status=&page=&limit=` (admins see all; technicians only see their own assigned repairs for that customer).
  - `GET /api/repairs/:repairId`, `PATCH /api/repairs/:repairId/status`, `PATCH /api/repairs/:repairId/notes` (ownership-enforced — technicians receive `403` for repairs not assigned to them; server logs `activityHistory` with authenticated actor and timestamp).
  - `PATCH /api/repairs/:repairId/technician` (admin only — accepts validated `{ technicianId }`, sets `assignedAt`, appends assignment timeline entry, revokes previous technician access).
  - `DELETE /api/repairs/:repairId` (admin only server-side and client-side).
- **Notes**:
  - Existing legacy repair records with only a text `technician` field remain intact and readable; technicians cannot view unassigned or legacy unlinked repairs.
  - Historical status changes are not fabricated for older repairs.
