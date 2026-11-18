# Design System — Bharatiya Samskruti Utsav 2026

## 1. Design Direction & Principles

The application design direction is a **minimal, elegant, and professional SaaS dashboard**.

- **Understated Elegance:** Soft, soothing color tones that ensure comfortable prolonged readability for event staff during long operational days.
- **Subtle Cultural Identity:** Incorporated gracefully through restrained Indian aesthetic tones (soft forest green, warm ivory, lotus brandmark ❀) without resembling an overwhelming festival poster.
- **Clarity & Utility:** High contrast where necessary, clean spacing, clear typographical hierarchy, and predictable interactive states.

---

## 2. Color Palette & Design Tokens

### Core Colors
| Token | Hex Value | Usage |
| :--- | :--- | :--- |
| **Main Background** | `#F8F9F8` | Page canvas background |
| **Card / Surface** | `#FFFFFF` | Elevated cards, tables, modal bodies |
| **Primary Text** | `#292D32` | High-contrast headings and primary values |
| **Secondary Text** | `#737B80` | Subtitles, labels, table descriptions |
| **Muted Text** | `#A0A6AA` | Inactive hints, timestamps, breadcrumbs |
| **Primary Accent** | `#829B91` | Primary interactive elements, focused rings |
| **Secondary Accent** | `#A9B9AE` | Secondary buttons, subtle highlights |
| **Border** | `#E8EAE8` | Clean, minimal borders and dividers |

### Soft Indian Cultural Accents
| Token | Hex Value | Usage |
| :--- | :--- | :--- |
| **Soft Green** | `#E8F0EB` | Active menu pills, success badges, brand background |
| **Soft Blue** | `#EAF0F6` | Informational cards and tags |
| **Soft Beige** | `#F4F0E8` | Cultural category tags, neutral banners |
| **Soft Peach** | `#F7ECE7` | Highlight notices, announcement warnings |

### Status Colors
| State | Text / Accent Hex | Background Hex | Usage |
| :--- | :--- | :--- | :--- |
| **Success** | `#739C83` | `#E9F2EB` | Live events, Present attendance, Active status |
| **Warning** | `#D6A66C` | `#FBF1DF` | Closing soon (T-10m), Upcoming competitions |
| **Error / Closed** | `#CF8585` | `#F8E9E7` | Closed registrations, Absent, Disqualified |
| **Information** | `#829BB5` | `#EAF0F6` | Scheduled sessions, General informational notices |

---

## 3. Typography

- **Primary Font Family:** Inter / System UI sans-serif (`var(--font-sans)`).
- **Headings:** Semibold (`font-semibold`) or Medium (`font-medium`). Avoid heavy or black weights.
- **Body Text:** Regular (`font-normal`), line-height 1.5, sizes ranging from 12px (`text-xs`) to 14px (`text-sm`).
- **Numbers / Metrics:** Bold (`font-bold`) with tabular numerals for countdown timers and serial IDs.

---

## 4. Component Rules

- **Cards:** White surface, border `#E8EAE8`, border-radius 12px (`rounded-xl`), very light shadow (`shadow-subtle`), internal padding 16px to 20px.
- **Buttons:**
  - Primary: `#829B91` with white text.
  - Secondary / Soft: `#E8F0EB` with `#426C5B` text.
  - Outline: White with `#E8EAE8` border and `#292D32` text.
  - Destructive: `#CF8585` with white text.
- **Inputs & Selects:** Height 36px (`h-9`), padding 12px, border `#E8EAE8`, subtle focus ring `#829B91`.
- **Tables:** Header background `#F6F8F5`, uppercase 11px muted headers, row border `#E8EAE8`, comfortable padding 16px.
- **Badges:** Pill-shaped (`rounded-full`), small 10px typography, animated status pulses for live events.
- **Public LED Screen:** Extra high-contrast, bold 24px–36px headings, readable from a 20+ meter viewing distance.
