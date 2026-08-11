# PayPulse - Digital Wallet Transaction Management System 💳⚡

A complete, production-ready, full-stack **Digital Wallet Transaction Management System** featuring robust financial double-spend protection, atomic database isolation, role-based JWT security, real-time analytics, administrative fraud monitoring, and automated PDF/CSV report generation.

---

## 🌟 Key Features

### 👤 User Capabilities
- **Authentication & Security**: Account registration, secure password hashing (`bcrypt`), JWT session management, role-based access control, and password reset workflows.
- **Digital Wallet Management**: Automatic wallet provision upon signup (`WLT-XXXX-XXXX-XXXX`), balance query, self deposit, bank withdrawal, and real-time balance validation.
- **P2P Money Transfers**: Instant money transfers to other registered users via Email, Phone, or Wallet ID with anti-double-spend guarantees.
- **Transaction Audit Ledger**: Paginated transaction history with live search, type filters (Deposit, Withdrawal, Transfer, Received, Refund), status filters (Completed, Pending, Failed, Cancelled), and date range picker.
- **Financial Statement Exports**: Download personal transaction history in **CSV** or **PDF** format.
- **Notifications Engine**: In-app notifications for deposits, withdrawals, incoming/outgoing money transfers, and security alerts.

### 🛡️ System Admin Capabilities
- **Platform Analytics**: Dashboard metrics for total registered users, active accounts, wallet count, total transaction volume, deposit vs withdrawal totals, failed count, and suspicious transaction alerts.
- **User Governance**: Search users by name/email/wallet ID, view wallet balance, and toggle account activation status (Activate/Deactivate).
- **Transaction Monitoring**: Monitor high-value transactions (> ₹50,000) flagged for anti-money-laundering (AML) audit.
- **Atomic Transaction Reversals**: Revert completed transfer transactions with mandatory administrative audit reason logging and atomic wallet balance refunding.
- **Administrative Exports**: System-wide audit report generation in **CSV** and **PDF**.

---

## 🏗️ Architecture & Technology Stack

- **Backend**: Node.js & Express.js REST API
- **Database**: SQLite with Knex.js Query Builder (atomic `BEGIN IMMEDIATE` transactions, WAL mode, foreign keys, decimal precision math)
- **Frontend**: React.js + Vite, Vanilla CSS (Sleek dark mode glassmorphism theme, Recharts financial analytics, Lucide Icons)
- **Security**: JWT Authentication, Bcrypt password hashing, Helmet headers, Joi schema validation, Express Rate Limiting
- **Testing**: Jest + Supertest integration test suite
- **Documentation**: Swagger / OpenAPI 3.0 specification (`/api/docs`)
- **Containerization**: Docker Compose (`docker-compose.yml`)

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Node.js (v18 or higher)
- npm (v9 or higher)

### 2. Environment Setup
Clone the repository and copy the example environment file:
```bash
cp .env.example .env
```

### 3. Installation & Seeding
Install dependencies for both backend and frontend:

```bash
# Install backend packages & seed database
cd backend
npm install
node src/seed.js
cd ..

# Install frontend packages
cd frontend
npm install
cd ..
```

---

## 💻 Running the Application

### Option 1: Development Mode (Run Backend & Frontend)

**Terminal 1 (Backend API Server):**
```bash
cd backend
npm start
```
> Server runs on: `http://localhost:5000`  
> Swagger Documentation: `http://localhost:5000/api/docs`

**Terminal 2 (Frontend React App):**
```bash
cd frontend
npm run dev
```
> Web Application runs on: `http://localhost:5173`

---

## 🔑 Pre-seeded Demo Credentials

The database comes pre-populated with demo accounts for instant testing:

| Role | Email | Password | Pre-seeded Balance | Description |
| :--- | :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@wallet.com` | `AdminPass123!` | ₹0.00 | Full Admin Governance Access |
| **USER** | `john@example.com` | `Password123!` | ₹15,450.00 | Standard User Account |
| **USER** | `alice@example.com` | `Password123!` | ₹8,200.00 | Standard User Account |
| **USER** | `bob@example.com` | `Password123!` | ₹62,000.00 | Large Volume Account (> ₹50k) |

---

## 🧪 Running Automated Tests

Run the comprehensive Jest & Supertest integration suite (covering Auth, Wallet, Atomic P2P Transfers, Insufficient Balance Rollback, and Admin Security):

```bash
cd backend
npm test
```

---

## 🐳 Docker Deployment

To launch the entire application with Docker Compose:

```bash
docker-compose up --build
```
- Backend REST API: `http://localhost:5000`
- Frontend Web App: `http://localhost:5173`

---

## 📚 API Endpoints Summary

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Register user & initialize wallet
- `POST /api/auth/login` - Authenticate & receive JWT
- `GET /api/auth/me` - Current profile & balance
- `POST /api/auth/forgot-password` - Generate reset token
- `POST /api/auth/reset-password` - Reset password with token

### Wallet (`/api/wallet`)
- `GET /api/wallet` - Fetch wallet balance & details
- `POST /api/wallet/deposit` - Deposit funds
- `POST /api/wallet/withdraw` - Withdraw funds

### Transactions (`/api/transactions`)
- `POST /api/transactions/transfer` - Atomic P2P money transfer
- `GET /api/transactions` - Filtered & paginated transactions
- `GET /api/transactions/:id` - Detailed transaction audit log
- `GET /api/transactions/export?format=csv|pdf` - Export user statement

### Admin (`/api/admin`)
- `GET /api/admin/dashboard` - Platform metric stats & charts
- `GET /api/admin/users` - Search & list users
- `PATCH /api/admin/users/:id/status` - Activate / deactivate user
- `GET /api/admin/transactions` - Transaction audit & flagged items
- `POST /api/admin/transactions/:id/reverse` - Reverse transfer & refund
- `GET /api/admin/reports?format=csv|pdf` - System-wide administrative export

---

## 📄 License
This project is open-source under the MIT License.
