# HORIZON SUPREME COFFEE – Multi-Factory Coffee Supply Chain & Operations Management

A modern, role-based Enterprise Resource Planning (ERP) platform designed for multi-station coffee washing factories, cooperatives, and agribusiness operations. It streamlines the end-to-end cherry supply chain from farmer intake and weighing to quality grading, cash disbursements, processing, inventory management, and financial reconciliation.

---

## Key Modules & Features

### 1. Cherry Intake & Weighing

- **Real-Time Intake Recording:** Log cherry batches by grade (Grade A1, Grade A2, Grade B) and processing type (Washed, Natural, Honey).
- 
- **Price Locking:** Intake batches lock in accepted market rates at the moment of delivery to preserve historical financial integrity.
- **Digital Weighbridge Tickets:** Issue instant intake slips with gross, tare, net weight, moisture content, and defect analysis.

### 2. Farmer Registry & Member Ledger
- **Profile & Account Management:** Comprehensive farmer profiles with national ID, mobile money phone numbers, farm location, and cooperative membership IDs.
- **Financial Balance & History:** Track total deliveries, total earnings, cash advances, and live unpaid balances.
- **Deactivation with Audit Logging:** Soft-deactivate farmers with mandatory reasons and notes to prevent unintended intake while retaining all historical transactions.

### 3. Cash Disbursements & Mobile Money
- **Accountant & Cashier Interface:** Disburse full or partial payments directly against farmer accounts.
- **Balance Recalculation:** Automatic reconciliation of remaining balances following partial settlements.
- **Advance Deductions:** Offset pending agricultural input advances against cherry delivery payouts.

### 4. Wet Mill & Dry Mill Production
- **Batch Tracking:** Monitor cherry volume through pulping, fermentation, washing, soaking, and raised-bed drying.
- **Parchment Quality Control:** Track moisture curves down to export standard (10–12%) and conversion ratios (Cherry to Parchment).
- **Milling & Cupping:** Log dry-mill grading, green coffee yields, defect percentages, and cupping scores.

### 5. Multi-Factory Operations & Financial Reconciliation
- **Station-Level Management:** Multi-factory and washing station data segmentation.
- **Daily Cash Float Reconciliation:** Compare physical cash drawer balances against recorded intake slips and accountant disbursements.
- **Role-Based Access Control:** Tailored screens for Station Managers, Intake Officers, Quality Inspectors, Cashiers/Accountants, and Cooperative Admins.
- **Bilingual Interface:** Built-in support for English and Kinyarwanda.

---

## Tech Stack

- **Framework:** React 19, TanStack Start, TanStack Router
- **State & Data Fetching:** TanStack Query
- **Styling & UI:** Tailwind CSS, Radix UI primitives, Lucide Icons
- **Type Safety:** TypeScript
- **Runtime / Deployment:** Cloudflare Workers / Edge Runtime

---

## Getting Started

### Prerequisites

- Node.js (version 20 or higher recommended)
- `npm`, `pnpm`, or `bun`

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Khadette/coffeecompanysystem.git
   cd coffeecompanysystem
