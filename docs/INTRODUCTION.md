# Introduction: Smart Expense Tracker (MoneyWise)

Welcome to the official documentation for the **Smart Expense Tracker (MoneyWise)**. MoneyWise is a modern, full-stack personal finance application designed to help individuals track their income, monitor expenses, set budgets, and gain deep insights into their financial health.

This documentation serves as an overview of the system architecture, core capabilities, technology stack, and structure of the application.

---

## 📖 Project Overview

MoneyWise is built using a decoupled client-server architecture:
1. **Frontend Client**: An interactive, responsive Angular (v19) single-page application (SPA).
2. **Backend Server**: A lightweight, high-performance Node.js/Express API server.
3. **Database**: A cloud-hosted MongoDB Atlas instance managed via the Mongoose ODM.

The system is designed with secure, role-based access control, allowing both regular users to manage their private finances and administrators to manage system configurations, categories, and users.

---

## ✨ Core Features

### 👤 User Features
*   **Secure Authentication**: User registration and login protected by JSON Web Tokens (JWT) and bcrypt password hashing.
*   **Income & Target Tracking**: Log income streams and define monthly targets to stay on top of earnings.
*   **Expense Management**: Easy-to-use logging of individual expenses with descriptions, dates, amounts, and tags.
*   **Budgeting**: Custom budget setup for specific categories with warnings when approaching limits.
*   **Interactive Reports**: Graphical charts and analytical dashboards showing cash flow (Income vs. Expenses) over custom timeframes.
*   **Profile Settings**: Manage user details, security settings, and profile info.

### 🛡️ Administrative Features
*   **Admin Dashboard**: Manage and audit registered users.
*   **Global Category Management**: Create, edit, and curate standard expense and income categories used across the app.
*   **Access Protection**: Route guards to prevent unauthorized access to sensitive administrative portals.

---

## 🛠️ Technology Stack

### Frontend (Client)
*   **Framework**: [Angular 19](https://angular.dev/)
*   **Routing**: Angular Router (dynamic component loading and guards)
*   **Styling**: Vanilla CSS (modern layouts, custom variables, responsive design)
*   **Icons**: FontAwesome icons

### Backend (Server)
*   **Runtime Environment**: [Node.js](https://nodejs.org/)
*   **Web Framework**: [Express.js](https://expressjs.com/)
*   **Security & Auth**: `bcryptjs` for passwords, `jsonwebtoken` (JWT) for session management
*   **Email Services**: `nodemailer` for notifications and account-related alerts

### Database & Hosting
*   **Database**: [MongoDB Atlas](https://www.mongodb.com/atlas) (NoSQL cloud database)
*   **Object Modeling**: [Mongoose](https://mongoosejs.com/)

---

## 📁 Repository Structure

Below is a high-level view of the project files:

```text
smart-expense-tracker/
├── backend/                  # Express API Server
│   ├── middleware/           # Authentication and authorization guards
│   ├── models/               # MongoDB/Mongoose schemas (User, Expense, Income, etc.)
│   ├── routes/               # API endpoints (auth, users, expenses, categories, etc.)
│   ├── utils/                # Helper utilities
│   └── server.js             # Main server entrypoint
├── src/                      # Angular Frontend
│   ├── app/                  # Application components, services, and routing
│   │   ├── admin/            # Admin dashboard components
│   │   ├── auth/             # Login and Registration components
│   │   ├── expense/          # Expense tracking UI
│   │   ├── guards/           # Route authorization guards
│   │   ├── pages/            # Feature pages (Income, Budget, Reports)
│   │   └── services/         # API services for communicating with the backend
│   ├── index.html            # Main HTML layout
│   └── main.ts               # Angular bootstrapper
└── README.md                 # Angular CLI default guide
```

---

## 🚀 Quick Start Preview

### Prerequisites
*   Node.js (v18 or higher recommended)
*   MongoDB Atlas account or a local MongoDB database

### 1. Launching the Backend Server
```bash
cd backend
npm install
node server.js
```
The server will boot on `http://localhost:5000` and automatically connect to the MongoDB Atlas cluster.

### 2. Launching the Angular Client
```bash
npm install
ng serve
```
Open your browser and navigate to `http://localhost:4200` to interact with the application.
