/**
 * Bharatiya Samskruti Utsav 2026 — Master Constants
 */

export const EVENT_INFO = {
  name: "భారతీయ సంస్కృతి ఉత్సవ్ - 2026",
  nameEnglish: "Bharatiya Samskruti Utsav - 2026",
  organization: "Akondi Simhachalam Services Trust",
  website: "www.akonditrust.com",
  contact: "98854 50524",
  dates: "17–19 December 2026",
  year: 2026,
  timezone: "Asia/Kolkata",
  days: [
    { day: "Day 1", date: "17 December 2026", dayOfWeek: "Thursday" },
    { day: "Day 2", date: "18 December 2026", dayOfWeek: "Friday" },
    { day: "Day 3", date: "19 December 2026", dayOfWeek: "Saturday" },
  ],
} as const;

export const DEFAULT_FESTIVAL_VENUE = "AGK Premises";
export const DEFAULT_FESTIVAL_TIME = "10:00 AM";

export const STUDENT_CATEGORIES = [
  { id: "sub-juniors", name: "Sub Juniors", classes: "LKG - 2nd Class", order: 1 },
  { id: "juniors-1", name: "Juniors - 1", classes: "3rd - 5th Class", order: 2 },
  { id: "juniors-2", name: "Juniors - 2", classes: "6th - 8th Class", order: 3 },
  { id: "seniors", name: "Seniors", classes: "9th Class - Intermediate", order: 4 },
  { id: "super-seniors", name: "Super Seniors", classes: "Degree - PG", order: 5 },
] as const;

export const COMPETITION_TOKEN_PREFIXES: Record<string, string> = {
  "COMP-01": "BG", // Bhagavad Gita
  "COMP-02": "BP", // Bhagavata Padya Parayanam
  "COMP-03": "BK", // Burrakatha
  "COMP-04": "RM", // Ramayanam
  "COMP-05": "BV", // Bharatiya Vignana Vaibhavam
  "COMP-06": "HP", // Harathi Paatalu & Lali Patalu
  "COMP-07": "RS", // Rama Katha Sudha
  "COMP-08": "QZ", // Quiz (Jnana Sangamam)
  "COMP-09": "FD", // Janapada Nrutyalu (Folk Dance)
  "COMP-10": "ST", // Story Telling
  "COMP-11": "CW", // Craft Work
  "COMP-12": "RD", // Retro Indian Dressing
  "COMP-13": "EL", // Elocution
  "COMP-14": "PR", // Inspirational Song Dances (Prerana)
};

// Minimum starting token sequence per competition (so next issued token starts at floor + 1)
export const COMPETITION_TOKEN_COUNTER_FLOORS: Record<string, number> = {
  "COMP-01": 88, // Next Bhagavad Gita token starts at BG-89
};

export const COMPETITION_DEFAULT_TIMINGS: Record<
  string,
  {
    start: string;
    end: string;
    session: "MORNING" | "AFTERNOON" | "EVENING";
    label: string;
    venueId: string;
    venueName: string;
  }
> = {
  "COMP-01": { start: "09:00", end: "11:30", session: "MORNING", label: "9:00 AM", venueId: "ven-agk", venueName: "AGK Premises" },
  "COMP-02": { start: "10:00", end: "12:30", session: "MORNING", label: "10:00 AM", venueId: "ven-sa", venueName: "Sponsored Area" },
  "COMP-03": { start: "10:00", end: "12:30", session: "MORNING", label: "10:00 AM", venueId: "ven-od", venueName: "Open Dias" },
  "COMP-04": { start: "14:00", end: "16:00", session: "AFTERNOON", label: "2:00 PM", venueId: "ven-all", venueName: "All Areas" },
  "COMP-05": { start: "14:00", end: "16:30", session: "AFTERNOON", label: "2:00 PM", venueId: "ven-all", venueName: "All Areas" },
  "COMP-06": { start: "09:00", end: "11:30", session: "MORNING", label: "9:00 AM", venueId: "ven-sa", venueName: "Sponsored Area" },
  "COMP-07": { start: "10:00", end: "12:30", session: "MORNING", label: "10:00 AM", venueId: "ven-agk", venueName: "AGK Premises" },
  "COMP-08": { start: "14:00", end: "16:30", session: "AFTERNOON", label: "2:00 PM", venueId: "ven-sa", venueName: "Sponsored Area" },
  "COMP-09": { start: "17:00", end: "19:30", session: "EVENING", label: "5:00 PM", venueId: "ven-od", venueName: "Open Dias" },
  "COMP-10": { start: "10:00", end: "12:30", session: "MORNING", label: "10:00 AM", venueId: "ven-sa", venueName: "Sponsored Area" },
  "COMP-11": { start: "09:00", end: "11:30", session: "MORNING", label: "9:00 AM", venueId: "ven-agk", venueName: "AGK Premises" },
  "COMP-12": { start: "10:00", end: "12:30", session: "MORNING", label: "10:00 AM", venueId: "ven-od", venueName: "Open Dias" },
  "COMP-13": { start: "14:00", end: "16:30", session: "AFTERNOON", label: "2:00 PM", venueId: "ven-sa", venueName: "Sponsored Area" },
  "COMP-14": { start: "17:00", end: "19:30", session: "EVENING", label: "5:00 PM", venueId: "ven-od", venueName: "Open Dias" },
};

export const INITIAL_COMPETITIONS = [
  // Day 1
  {
    code: "COMP-01",
    day: "Day 1",
    teluguName: "భగవద్గీత",
    englishName: "Bhagavad Gita",
    eligibleCategories: ["Sub Juniors", "Juniors - 1", "Juniors - 2", "Seniors", "Super Seniors"],
  },
  {
    code: "COMP-02",
    day: "Day 1",
    teluguName: "భాగవత పద్య పారాయణం",
    englishName: "Bhagavata Padya Parayanam",
    eligibleCategories: ["Sub Juniors", "Juniors - 1"],
  },
  {
    code: "COMP-03",
    day: "Day 1",
    teluguName: "బుర్రకథ",
    englishName: "Burrakatha",
    eligibleCategories: ["Juniors - 1", "Juniors - 2"],
  },
  {
    code: "COMP-04",
    day: "Day 1",
    teluguName: "రామాయణం (రాత పరీక్ష)",
    englishName: "Ramayanam (Written Exam)",
    eligibleCategories: ["Seniors"],
  },
  {
    code: "COMP-05",
    day: "Day 1",
    teluguName: "భారతీయ విజ్ఞాన వైభవం",
    englishName: "Bharatiya Vignana Vaibhavam",
    eligibleCategories: ["Juniors - 2"],
  },
  // Day 2
  {
    code: "COMP-06",
    day: "Day 2",
    teluguName: "హారతి పాటలు మరియు లాలి పాటలు",
    englishName: "Harathi Paatalu & Lali Patalu",
    eligibleCategories: ["Sub Juniors", "Juniors - 1", "Juniors - 2", "Seniors", "Super Seniors"],
  },
  {
    code: "COMP-07",
    day: "Day 2",
    teluguName: "రామకథా సుధ",
    englishName: "Rama Katha Sudha",
    eligibleCategories: ["Juniors - 2"],
  },
  {
    code: "COMP-08",
    day: "Day 2",
    teluguName: "జ్ఞాన సంగమం (క్విజ్)",
    englishName: "Jnana Sangamam (Quiz)",
    eligibleCategories: ["Seniors"],
  },
  {
    code: "COMP-09",
    day: "Day 2",
    teluguName: "జానపద నృత్యాలు",
    englishName: "Janapada Nrutyalu",
    eligibleCategories: ["Juniors - 1", "Juniors - 2"],
  },
  // Day 3
  {
    code: "COMP-10",
    day: "Day 3",
    teluguName: "కథా వాచనం",
    englishName: "Story Telling",
    eligibleCategories: ["Sub Juniors", "Juniors - 1"],
  },
  {
    code: "COMP-11",
    day: "Day 3",
    teluguName: "క్రాఫ్ట్ వర్క్",
    englishName: "Craft Work",
    eligibleCategories: ["Juniors - 2", "Seniors"],
  },
  {
    code: "COMP-12",
    day: "Day 3",
    teluguName: "రెట్రో ఇండియన్ డ్రెస్సింగ్ (80's)",
    englishName: "Retro Indian Dressing (80's)",
    eligibleCategories: ["Sub Juniors", "Juniors - 1", "Juniors - 2", "Seniors", "Super Seniors"],
  },
  {
    code: "COMP-13",
    day: "Day 3",
    teluguName: "వక్తృత్వం",
    englishName: "Elocution",
    eligibleCategories: ["Super Seniors"],
  },
  {
    code: "COMP-14",
    day: "Day 3",
    teluguName: "ప్రేరణ",
    englishName: "Inspirational Song Dances",
    eligibleCategories: ["Seniors", "Super Seniors"],
  },
] as const;

export const USER_ROLES = [
  { id: "super_admin", label: "Super Admin", description: "Complete application control" },
  { id: "admin", label: "Admin", description: "Manage registrations, competitions, schedules" },
  { id: "registration_team", label: "Registration Team", description: "Institutions, students, and desks" },
  { id: "venue_coordinator", label: "Venue Coordinator", description: "Assigned venue and live monitor" },
  { id: "data_entry", label: "Data Entry Operator", description: "Student entry and bulk import" },
  { id: "viewer", label: "Viewer", description: "Read-only access" },
] as const;
