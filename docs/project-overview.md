# Project Overview — Bharatiya Samskruti Utsav 2026

**Event Name:** భారతీయ సంస్కృతి ఉత్సవ్ - 2026 (Bharatiya Samskruti Utsav - 2026)  
**Organizing Body:** Akondi Simhachalam Services Trust  
**Official Website:** [www.akonditrust.com](https://www.akonditrust.com)  
**Official Phone:** 98854 50524  
**Event Dates:** 17, 18, 19 December 2026 (Thursday, Friday, Saturday)  
**Timezone:** Indian Standard Time (IST, UTC +5:30 / Asia/Kolkata)  

---

## 1. Project Purpose

The Bharatiya Samskruti Utsav 2026 is a premier 3-day cultural and traditional competitions festival organized to foster, celebrate, and preserve Indian art, literature, music, and cultural heritage among students ranging from Lower Kindergarten (LKG) to Post-Graduation (PG).

The web-based management system provides a modern, unified, internal platform to manage:
- Institution onboarding (Schools and Colleges across Visakhapatnam and Andhra Pradesh)
- Master student enrollment with permanent, unique IDs (`STU-2026-XXXXX`)
- Teacher and coordinator assignments
- Dynamic management of 14 traditional competitions across 5 age/grade categories
- Multi-venue scheduling across auditoriums, stages, and halls with conflict prevention
- Pre-registration and high-throughput on-ground spot registrations
- Automatic 10-minute registration cutoffs enforced via backend timestamps
- Live stage management and competition state progression
- A standalone, real-time public LED display board protected by a strict privacy shield
- Attendance registers and multi-format reporting (Excel, CSV, PDF)

---

## 2. Core Application Interfaces

The application is structured into three primary operational interfaces:

### A. Central Admin Dashboard
- Central command console for the Super Administrator and Admins.
- Unrestricted management of institutions, master students, competitions, schedules, and user permissions.
- Operational controls for starting, pausing, and concluding competitions.
- Real-time event analytics and exportable reports.

### B. Organization Member Portal
- Tailored workspaces for event staff according to Role-Based Access Control (RBAC):
  - **Registration Team:** Student enrollment, pre-registration batch verification, and high-speed spot registration counters.
  - **Venue Coordinators:** Assigned venue monitoring, live progress tracking, and participant roll calls.
  - **Data Entry Operators:** Student data entry and bulk Excel file imports.
  - **Viewers:** Read-only visibility for reporting.

### C. Public Live LED Display Board
- Dedicated standalone route (`/display/main`) designed for full-screen landscape operation on large venue LED boards and monitors.
- Synchronized instantaneously via Supabase Realtime WebSocket events.
- Features: "Happening Now", "Up Next Today", "Venue Status", and "Important Announcements".
- **Strict Privacy Shield:** Never renders student names, parent contact numbers, teacher phone numbers, or private institution records. Operates on a public-sanitized view without authentication.

---

## 3. Main Functional Modules

1. **Dashboard & Analytics:** Real-time KPI summaries, competition schedules, and operational health.
2. **Institution Management:** Directory of participating schools and colleges with multi-branch support.
3. **Student Management:** Master student database with category auto-derivation and atomic ID sequences.
4. **Registration Engine:** Pre-registration and spot registration counters with strict duplicate collision detection.
5. **Teacher & Coordinator Management:** Faculty tracking and multi-competition venue assignments.
6. **Competition Catalog:** 14 traditional cultural competitions with dynamic category eligibility rules.
7. **Event & Venue Management:** 3-day timeline matrix across multiple stages and halls with overlap prevention.
8. **Registration Cutoff Automation:** Formula-driven closure (`Closing Time = Start Time - 10 Minutes`) with admin override.
9. **Live Stage Control:** Stage manager console with 10 competition states and timestamp auditing.
10. **Central LED Board:** Public real-time screen with instant updates and zero PII exposure.
11. **Attendance Register:** Participant and team roll calls per competition session.
12. **Reporting & Data Export:** Filtered Excel, CSV, and printable PDF documents.
13. **Bulk Excel Processing:** Template upload with row-by-row validation before database commit.
14. **User & RBAC Management:** Secure access controls, role hierarchy, and immutable audit logs.
