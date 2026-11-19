# Technical Architecture — Bharatiya Samskruti Utsav 2026

## 1. System Overview & Technology Stack

The Bharatiya Samskruti Utsav 2026 application is architected as a high-performance, real-time web platform utilizing the Next.js App Router and Supabase / PostgreSQL.

```
+-----------------------------------------------------------------------------------+
|                                 CLIENT BROWSERS                                   |
|   Admin Dashboard (Desktop)   |   Spot Desks (Laptop/Tablet)   |   LED Board      |
+-------------------------------+--------------------------------+------------------+
                                        |                                  |
                                        v HTTP / Server Actions            v WebSockets
+-----------------------------------------------------------------------------------+
|                        APPLICATION LAYER (Next.js 15+ App Router)                 |
|  - React 19 Server & Client Components                                            |
|  - TypeScript (Strict Type Safety, zero unnecessary 'any')                        |
|  - Tailwind CSS + Shadcn UI Component System                                      |
|  - Middleware Route Protection & RBAC Evaluation                                  |
|  - Server-Side Registration Cutoff Validation (IST Timezone)                      |
+-----------------------------------------------------------------------------------+
                                        |
                                        v REST / Supabase Client SDK
+-----------------------------------------------------------------------------------+
|                         BACKEND & DATA LAYER (Supabase)                           |
|  - PostgreSQL Relational Database                                                 |
|  - Row Level Security (RLS) Policies                                              |
|  - Atomic Sequences for Formatted IDs (STU-2026-XXXXX, REG-2026-XXXXX)            |
|  - Supabase Realtime Channels for Live Broadcasts                                 |
|  - Supabase Auth (JWT with Role Claims)                                           |
|  - Supabase Storage (XLSX Templates, Uploads & PDF Reports)                       |
+-----------------------------------------------------------------------------------+
```

### Complete Technology Stack Matrix
- **Framework:** Next.js (App Router, React, TypeScript)
- **Styling:** Tailwind CSS, PostCSS, Autoprefixer, tailwindcss-animate
- **UI Primitives:** Radix UI (`@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-select`, `@radix-ui/react-tabs`, `@radix-ui/react-tooltip`, `@radix-ui/react-slot`)
- **Iconography:** Lucide React
- **Data Visualizations:** Recharts
- **Database:** PostgreSQL via Supabase
- **Backend SDKs:** `@supabase/supabase-js`, `@supabase/ssr`
- **Timezone Management:** Standardized on `Asia/Kolkata` (IST)
- **Deployment & Hosting:** Vercel / Cloud Container

---

## 2. Frontend Architecture

### Route Structure
```
src/app/
├── (dashboard)/
│   ├── dashboard/page.tsx               # Main executive overview
│   ├── institutions/page.tsx            # Institution directory
│   │   ├── schools/page.tsx             # Schools filter
│   │   ├── colleges/page.tsx            # Colleges filter
│   │   ├── branches/page.tsx            # Branch management
│   │   └── reports/page.tsx             # Institution reports
│   ├── students/page.tsx                # Master student catalog
│   │   ├── add/page.tsx                 # Student enrollment form
│   │   ├── import/page.tsx              # Bulk Excel import
│   │   ├── search/page.tsx              # Advanced search
│   │   └── reports/page.tsx             # Student reports
│   ├── registrations/page.tsx           # Registration operations
│   │   ├── pre/page.tsx                 # Pre-registration
│   │   ├── spot/page.tsx                # High-speed spot registration
│   │   ├── individual/page.tsx          # Single entry
│   │   ├── group/page.tsx               # Group squad entry
│   │   ├── duplicates/page.tsx          # Collision audit
│   │   └── reports/page.tsx             # Registration reports
│   ├── teachers/page.tsx                # Teacher coordinators
│   │   ├── add/page.tsx                 # Add teacher
│   │   └── assignments/page.tsx         # Venue assignments
│   ├── competitions/page.tsx            # 14 Competitions catalog
│   │   ├── day-1/page.tsx               # Day 1 events
│   │   ├── day-2/page.tsx               # Day 2 events
│   │   ├── day-3/page.tsx               # Day 3 events
│   │   ├── categories/page.tsx          # 5 Student categories
│   │   └── eligibility/page.tsx         # Eligibility matrix
│   ├── event/page.tsx                   # Event & venues
│   │   ├── days/page.tsx                # 3 Event days
│   │   ├── venues/page.tsx              # Venues directory
│   │   ├── schedules/page.tsx           # Timeline schedules
│   │   └── participants/page.tsx        # Participant allocation
│   ├── live/page.tsx                    # Live management
│   │   ├── control/page.tsx             # Live stage control
│   │   ├── registration-status/page.tsx # Cutoff automation & overrides
│   │   ├── announcements/page.tsx       # Live ticker broadcast
│   │   └── display-settings/page.tsx    # Display configuration
│   ├── attendance/page.tsx              # Attendance register
│   │   ├── students/page.tsx            # Student roll call
│   │   ├── teams/page.tsx               # Team check-in
│   │   └── teachers/page.tsx            # Teacher presence
│   ├── reports/page.tsx                 # Analytics & exports
│   ├── users/page.tsx                   # User management & RBAC
│   └── settings/page.tsx                # System configuration
├── display/
│   └── main/page.tsx                    # Public LED board (Privacy Shielded)
├── login/page.tsx                       # Internal login portal
├── globals.css                          # Design tokens & styles
└── layout.tsx                           # Root HTML shell
```

---

## 3. Backend & Supabase Integration

### Browser vs. Server Client Isolation
- **Browser Client (`src/lib/supabase/client.ts`):** Initialized via `createBrowserClient` with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Safe for client-side queries protected by RLS.
- **Server Client (`src/lib/supabase/server.ts`):** Initialized via `createServerClient` with Next.js cookie handling (`next/headers`). Handles authenticated Server Actions and route handlers.
- **Service-Role Key Security:** As mandated by instructions, the Supabase service-role key is **never** bundled or exposed to frontend code.

---

## 4. Deployment Architecture

- **Static Assets & Serverless Functions:** Hosted on Vercel with automatic edge SSL and CDN caching.
- **Database & Storage:** Hosted on Supabase (PostgreSQL with automated daily point-in-time backups).
- **Environment Management:** Configuration provided via environment variables with `.env.example` reference.


---

## 5. Phase 3 Architecture: Institution & Branch Management Module

### Module Data Flow & Precedence
1. **Master Directory Engine (src/components/institutions/institution-directory.tsx):**
   - Centralized, multi-mode directory servicing /institutions (All), /institutions/schools (Schools), and /institutions/colleges (Colleges).
   - Real-time debounced query processing against institution code, name, contact, email, and location.
   - Comprehensive multi-faceted filtering (Type, Status, City, District, Branch structure).
2. **Atomic Entity Code Generation:**
   - Dedicated PostgreSQL sequences ins_id_seq_2026 and rn_id_seq_2026 guarantee collision-free, gapless ID allocation (INS-2026-XXXXX and BRN-2026-XXXXX).
   - Immutability enforced: Institution and branch codes can never be altered or reassigned once issued.
3. **Branch Network Relation:**
   - Independent institution_branches entity maintaining strict 1:N foreign-key relationship to parent institutions(id) with cascading rules.
   - Automated sync_institution_has_branches() trigger dynamically updates the parent institution's branch presence indicator.
4. **Soft Deactivation & Historical Preservation:**
   - Strict business rule: Physical deletions are blocked for active Trust participants.
   - Deactivating an institution or campus branch toggles status to INACTIVE while preserving all linked historical records.
