<div align="center">

# 💰 Lifeline Finance

**A modern, AI-powered personal finance manager built for clarity, privacy, and control.**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

</div>

---

## ✨ Overview

**Lifeline Finance** is a full-stack personal finance dashboard that gives you a complete picture of your financial health — all in one place. Track income and expenses, set budgets, manage debts, visualize savings goals, and let AI do the heavy lifting with smart analysis and natural-language transaction entry.

---

## 🚀 Key Features

| Feature | Description |
|---|---|
| **📊 Smart Dashboard** | Real-time net worth, monthly income/expense breakdown, and a 30-day cash flow runway projection |
| **✨ Magic Add** | Paste or type anything (e.g., *"Coffee 150, groceries 800 yesterday"*) and AI auto-parses it into structured transactions |
| **🤖 AI Advisor** | On-demand spending analysis and personalized savings tips powered by Mistral AI |
| **🔄 Recurring Rules** | Define daily, weekly, monthly, or yearly recurring transactions — income or expense — that auto-apply to your runway |
| **🎯 Savings Goals** | Visual progress cards with quick-add shortcuts to reach your targets faster |
| **📅 Budget Tracker** | Per-category monthly budgets with live progress bars and over-budget alerts |
| **💳 Debt Manager** | Track who owes you and what you owe, with full debt lifecycle management |
| **📈 Analytics** | Deep-dive into your spending patterns, category breakdowns, and historical trends |
| **🗓️ Calendar View** | See transactions distributed over time in a calendar layout |
| **⏱️ Timeline View** | A chronological story of your financial activity |
| **🔐 App Lock** | Optional PIN-based app lock with idle auto-lock and cross-tab synchronization |
| **👁️ Privacy Mode** | Toggleable blur on all sensitive amounts, across the entire app |
| **💾 Data Portability** | Export to **JSON**, **CSV**, or **Excel**. Import from JSON backup or via AI-powered CSV/XLSX parsing |
| **🌗 Dark / Light / System Theme** | Full theme support out of the box |

---

## 🛠️ Tech Stack

### Frontend
- **[Next.js 16](https://nextjs.org)** — App Router, Server Components, Route Handlers
- **[React 19](https://react.dev)** — with React Compiler for automatic memoization
- **[Tailwind CSS v4](https://tailwindcss.com)** — CSS-first configuration
- **[shadcn/ui](https://ui.shadcn.com)** + **[Radix UI](https://www.radix-ui.com)** — Accessible, composable primitives
- **[Recharts](https://recharts.org)** — Responsive, animated data visualizations
- **[React Hook Form](https://react-hook-form.com)** + **[Zod](https://zod.dev)** — Type-safe form validation

### Backend
- **[NextAuth.js v4](https://next-auth.js.org)** — Authentication with credential-based sessions
- **[Mongoose](https://mongoosejs.com)** — MongoDB ODM with typed schemas
- **[Vercel AI SDK](https://sdk.vercel.ai)** + **[@ai-sdk/mistral](https://github.com/vercel/ai)** — Streaming AI integrations
- **[bcryptjs](https://github.com/kelektiv/node.bcrypt.js)** — Secure password hashing
- **[xlsx](https://sheetjs.com)** — Excel file generation and parsing

---

## 📁 Project Structure

```
src/
├── app/
│   ├── (pages)/
│   │   ├── page.tsx              # Dashboard
│   │   ├── analytics/            # Spending analytics
│   │   ├── transactions/         # Transaction log
│   │   ├── debts/                # Debt management
│   │   ├── calendar/             # Calendar view
│   │   ├── timeline/             # Timeline view
│   │   ├── management/           # Category & recurring rules
│   │   └── settings/             # App settings & data management
│   └── api/
│       ├── ai/                   # AI analyze & magic-input endpoints
│       ├── auth/                 # NextAuth configuration
│       ├── transactions/         # CRUD + filters
│       ├── budgets/              # Budget management
│       ├── goals/                # Savings goals
│       ├── debts/                # Debt management
│       ├── recurring/            # Recurring transaction rules
│       ├── categories/           # Custom categories
│       ├── restore/              # Backup restore endpoint
│       └── wipe/                 # Data wipe / archive endpoint
├── components/                   # Reusable UI components
├── context/                      # React Context providers (Auth, Finance, etc.)
├── models/                       # Mongoose models (Transaction, Budget, Debt, etc.)
├── services/                     # Typed API client
├── types/                        # Shared TypeScript types
└── lib/                          # Utility functions
```

---

## ⚙️ Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **pnpm** ≥ 8 (recommended) or npm/yarn
- **MongoDB** running locally or a [MongoDB Atlas](https://www.mongodb.com/atlas) URI
- A **[Mistral AI](https://mistral.ai)** API key for AI features

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/lifeline-finance.git
cd lifeline-finance
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Configure Environment Variables

Create a `.env.local` file in the project root:

```env
# Authentication
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_strong_random_secret_here

# Database
MONGODB_URI=mongodb://localhost:27017/finance_manager

# AI Features (optional — disables Magic Add & AI Advisor if omitted)
MISTRAL_API_KEY=your_mistral_api_key_here
```

> **Tip:** Generate a strong `NEXTAUTH_SECRET` with `openssl rand -base64 32`.

### 4. Run the Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Register a new account and start tracking.

---

## 📦 Available Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start the development server with hot reload |
| `pnpm build` | Create an optimized production build |
| `pnpm start` | Start the production server |
| `pnpm lint` | Run ESLint across the codebase |

---

## 🗄️ Database Models

| Model | Description |
|---|---|
| `User` | Auth credentials (hashed password, name, email) |
| `Transaction` | Core financial records (income, expense, asset adjustment) |
| `RecurringTransaction` | Recurring rules with frequency (daily / weekly / monthly / yearly) |
| `Budget` | Per-category monthly spending limits |
| `SavingsGoal` | Named goals with target amounts, deadlines, and progress |
| `Debt` | Tracked debts with creditor/debtor info and settlement status |
| `Category` | User-defined custom categories |

---

## 🔒 Privacy & Security

- **App Lock** — Optional PIN protection with idle auto-lock and cross-tab sync
- **Privacy Mode** — Blurs all financial figures across the entire UI
- **Secure Sessions** — JWT-backed sessions via NextAuth
- **Password Hashing** — bcryptjs with salt rounds
- **Soft Wipe** — "Reset Dashboard" archives data rather than permanently deleting it

---

## 🤖 AI Features

### Magic Add
Type or paste any natural-language description of your spending:
> *"Zomato 340, petrol 1200 yesterday, Netflix sub 649"*

The AI parses dates, amounts, categories, and descriptions automatically — even for multiple transactions at once.

### AI Advisor
Generates a financial summary and a personalized savings tip based on your current month's transaction data. Powered by Mistral AI.

---

## 📤 Export & Import

| Format | Export | Import |
|---|---|---|
| JSON (Full Backup) | ✅ | ✅ |
| CSV | ✅ | ✅ (via AI parsing) |
| Excel (.xlsx) | ✅ | ✅ (via AI parsing) |

---

## 🚢 Deployment

### Deploying to Vercel

The easiest way to deploy is with [Vercel](https://vercel.com):

1. Push your repository to GitHub
2. Import the project on [vercel.com/new](https://vercel.com/new)
3. Add your environment variables in the Vercel dashboard
4. Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

### Manual Deployment

```bash
pnpm build
pnpm start
```

Ensure all environment variables are set in your production environment before starting.

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Commit your changes: `git commit -m 'feat: add your feature'`
4. Push to the branch: `git push origin feat/your-feature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for details.

---

<div align="center">

Built with ❤️ using Next.js, React, and MongoDB.

</div>
