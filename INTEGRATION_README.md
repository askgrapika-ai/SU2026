# Bharatiya Samskruti Utsav 2026 (SU2026)
## Festival Operations & Registration Management System

Welcome to the **Bharatiya Samskruti Utsav 2026** management application codebase.
This system powers the festival desks (Pre-Registration, Spot Registration, Attendance Check-In, Judging Calls, Stage Announcer Calling Sheets, and Winner Declarations) for December 17–19, 2026 in Amalapuram.

---

### 1. Key Routes & Capabilities
| Route | Access / Role | Description |
|---|---|---|
| `/api/registrations/webhook` | Public API | **Webhook Endpoint** receiving registrations from `akonditrust.com/samskrutiutsav/individualreg/manage_contact.php`. Generates chest tokens (e.g., `BG-07`), protects against duplicate submissions, and queues records with `NOT_ARRIVED` status. |
| `/dashboard` | Protected (Pass: `SU2026`) | Real-time festival executive KPI dashboard, arrival counts, and competition rosters. |
| `/attendance` | Protected (Pass: `SU2026`) | Pre-Registration Desk: Volunteers search participant by name or phone, verify details, and check them in ("Present"). |
| `/winners` | Protected (Pass: `SU2026`) | Winner declaration console with stage announcer print sheets and 1-click WhatsApp notification dispatch. |
| `/m` | Public | Mobile live schedule, ongoing competition status, and official winner feed for parents & attendees. |

---

### 2. Quick Start for Developers

#### Prerequisites
- Node.js 18+ or 20+ installed
- npm or pnpm

#### Installation & Running
```bash
# 1. Install dependencies
npm install

# 2. Run the development server
npm run dev

# 3. Open in your browser
http://localhost:3000
```

Master Password for protected festival desk pages: `SU2026`

---

### 3. Webhook Integration Details

The webhook handler is located at:
📁 `src/app/api/registrations/webhook/route.ts`

- **HTTP Method:** `POST`
- **Required Header:** `X-Webhook-Secret: BSU2026_AKONDI_SECURE_TOKEN`
- **Content-Type:** `application/json`

Refer to the included PDF guide:  
📄 **`Akondi_Trust_SU2026_Webhook_API_Integration_Guide.pdf`**  
for copy-paste PHP functions, field mappings, and non-blocking cURL instructions.
