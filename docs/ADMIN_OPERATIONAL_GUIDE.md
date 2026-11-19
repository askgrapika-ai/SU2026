# Administrator Operational Handbook — Bharatiya Samskruti Utsav 2026

**Organizer:** Akondi Simhachalam Services Trust (`akonditrust.com` • `98854 50524`)  
**Target Audience:** Trust Trustees, Festival Directors, Stage Coordinators, and Registration Desk Operators  
**Event Dates:** 17, 18, and 19 December 2026 (Thursday, Friday, Saturday)  
**Location:** Visakhapatnam, Andhra Pradesh  

---

## 1. Quick Access Command Center Links

| Function | Primary Route | Permitted Roles | Notes |
| :--- | :--- | :--- | :--- |
| **System Overview** | [`/dashboard`](file:///E:/anti%20gravity/SU2026/src/app/(dashboard)/dashboard/page.tsx) | All Authenticated Roles | Live KPI summary, countdown timers, and quick links |
| **Spot Registration Kiosk** | [`/registrations/spot`](file:///E:/anti%20gravity/SU2026/src/app/(dashboard)/registrations/spot/page.tsx) | Super Admin, Admin, Registration Team | Issue tokens for walk-in participants |
| **Cutoff Control Desk** | [`/registrations/control`](file:///E:/anti%20gravity/SU2026/src/app/(dashboard)/registrations/control/page.tsx) | Super Admin, Admin, Registration Team | Manage automatic T-10m deadlines & extensions |
| **Student Roll Call** | [`/attendance/students`](file:///E:/anti%20gravity/SU2026/src/app/(dashboard)/attendance/students/page.tsx) | Super Admin, Admin, Venue Coordinators | Mark student presence/absence with check-in time |
| **Troupe Roll Call** | [`/attendance/teams`](file:///E:/anti%20gravity/SU2026/src/app/(dashboard)/attendance/teams/page.tsx) | Super Admin, Admin, Venue Coordinators | Roll call for group dance/drama troupes |
| **Stage Operations Desk** | [`/live/control`](file:///E:/anti%20gravity/SU2026/src/app/(dashboard)/live/control/page.tsx) | Super Admin, Admin, Assigned Stage Coordinators | Start, Pause, Resume, and Complete stage sessions |
| **Public Live Screen** | [`/display/main`](file:///E:/anti%20gravity/SU2026/src/app/display/main/page.tsx) | Public Access (No Login Required) | Project on LED walls, TVs, and monitors |
| **Display Control Desk** | [`/settings/display`](file:///E:/anti%20gravity/SU2026/src/app/(dashboard)/settings/display/page.tsx) | Super Admin, Admin | Broadcast power toggle, announcements, active day |
| **Universal Export Station** | [`/reports/export`](file:///E:/anti%20gravity/SU2026/src/app/(dashboard)/reports/export/page.tsx) | Super Admin, Admin, Registration Team | Download Excel workbooks and CSV spreadsheets |

---

## 2. Event-Day Routine & Timetable Protocol

```
06:30 AM ─ Boot admin laptops, connect displays to /display/main, verify IST clock
07:30 AM ─ Open Spot Registration Kiosks; verify token printer connectivity
08:00 AM ─ Stage Coordinators report to venues; launch Attendance Roll Call
08:20 AM ─ Automatic Cutoff (T-10m) locks morning registrations
08:30 AM ─ Stage Coordinator verifies judges & contestants -> clicks START
01:00 PM ─ Pause morning competitions for Lunch Intermission; post alert banner
02:00 PM ─ Afternoon sessions resume; restart active competition timers
06:30 PM ─ Final contestants perform; mark sessions as COMPLETED
07:30 PM ─ Export end-of-day Excel/CSV backup archives; review attendance statistics
```

---

## 3. Registration Desk Operator Guidelines

### A. Walk-in Spot Registrations
1. Navigate to **Registration Management &rarr; Spot Registrations** (`/registrations/spot`).
2. Search for the student by name or phone number. If already registered in a previous contest, select their master profile to avoid re-entering details.
3. If new student, enter First Name, Last Name, Institution, Class, and Parent Phone Number. The system automatically derives their official Category (`Sub Juniors`, `Juniors 1`, etc.).
4. Select the target Competition.
5. If the competition is within 10 minutes of scheduled start ($T - 10\text{m}$), the submit button is locked automatically. Contact the Registration Lead if an official extension is authorized.
6. Click **Confirm Spot Registration**.
7. Print or hand the participant their sequential registration token slip (`REG-2026-XXXXX`).

### B. Duplicate Detection Policy
- If the system displays an amber warning banner: *"Duplicate Registration Warning"*, check whether the student is registering for the **SAME competition**.
- If registering for the same competition, verify whether it is an accidental double-entry.
- If the student is participating in a **DIFFERENT competition**, this is 100% permitted. Click **Proceed with Registration**.

---

## 4. Stage Manager & Venue Coordinator Guidelines

### A. Starting a Competition
1. Navigate to **Live Management &rarr; Competition Control** (`/live/control`).
2. Filter by your assigned Venue (e.g. *Sri Krishna Auditorium*).
3. Verify that participants are checked in via **Attendance Desk** and judges are seated.
4. Click **Start Competition**.
5. Confirm the action in the prompt. The status changes to `LIVE` with a ticking net performance duration timer.

### B. Pausing a Competition
- If an interruption occurs (audio adjustment, VIP arrival, judge deliberation), click **Pause Competition**.
- Enter a mandatory reason (e.g., *"Microphone battery replacement"*).
- The timer freezes immediately and public screens display the reason banner.

### C. Resuming & Completing
- When ready to proceed, click **Resume Competition**. The net active timer resumes from where it paused.
- When the final contestant finishes, click **Complete Competition**. The total active duration and pause intervals are permanently locked into the event history ledger.

---

## 5. Public Screen Display Deployment

1. On the display computer or smart TV browser, navigate to:  
   `http://<local-ip-or-domain>:3000/display/main`
2. Press **F11** or click the **Fullscreen icon** in the top-right header, or press **F** on the keyboard.
3. The display operates autonomously:
   - Synchronizes every second with IST clock.
   - Automatically rotates Section C (Full Schedule) every 20 seconds.
   - Background polls the server every 12 seconds for real-time status updates.
   - Exhibits an unobtrusive *"RECONNECTING"* indicator if WiFi temporarily disconnects.
