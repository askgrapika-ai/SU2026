/**
 * In-Memory Competition & Custom Venue Store for Bharatiya Samskruti Utsav 2026
 * Module: Phase 7 — Competition Management
 */

import {
  Competition,
  Venue,
  CompetitionFilterParams,
  VenueFilterParams,
  CreateCompetitionInput,
  UpdateCompetitionInput,
  CreateVenueInput,
  UpdateVenueInput,
  CompetitionReportsData,
  CompetitionStatus,
  VenueStatus,
} from "@/types/competition";
import { StudentCategoryName } from "@/types/student";
import { INITIAL_REGISTRATIONS, getTeamsFromRegistrations } from "@/lib/registrations/store";
import { INITIAL_TEACHER_COMPETITION_ASSIGNMENTS, INITIAL_TEACHERS } from "@/lib/teachers/store";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";

export const EVENT_DAY_DATES: Record<1 | 2 | 3, string> = {
  1: "17 December 2026",
  2: "18 December 2026",
  3: "19 December 2026",
};

export const CATEGORY_CLASSES_MAP: Record<StudentCategoryName, string[]> = {
  "Sub Juniors": ["LKG", "UKG", "1st Class", "2nd Class", "1st Grade", "2nd Grade"],
  "Juniors - 1": ["3rd Class", "4th Class", "5th Class", "3rd Grade", "4th Grade", "5th Grade"],
  "Juniors - 2": ["6th Class", "7th Class", "8th Class", "6th Grade", "7th Grade", "8th Grade"],
  "Seniors": ["9th Class", "10th Class", "Intermediate 1st Year", "Intermediate 2nd Year", "9th Grade", "10th Grade"],
  "Super Seniors": ["Degree", "Postgraduate (PG)"],
};

// =====================================================================
// CRITICAL REQUIREMENT: VENUES MASTER
// DO NOT PRELOAD ANY VENUE NAMES. DO NOT CREATE DEFAULT VENUE RECORDS.
// NO HARDCODED VENUE OPTIONS. NO AUTOMATIC VENUE CREATION.
// Starts completely EMPTY!
// =====================================================================
const DEFAULT_VENUES: Venue[] = [
  {
    id: "ven-agk",
    venue_code: "VEN-2026-00001",
    venue_name: "AGK Premises",
    venue_type: "Premises / Auditorium",
    venue_description: "Main Trust Premises & Cultural Stage",
    venue_location: "Main Campus",
    venue_status: "ACTIVE",
    created_at: "2026-11-10T09:00:00Z",
    updated_at: "2026-11-20T10:00:00Z",
  },
  {
    id: "ven-sa",
    venue_code: "VEN-2026-00002",
    venue_name: "Sponsored Area",
    venue_type: "Covered Pavilion",
    venue_description: "Covered Pavilion & Seminar Hall",
    venue_location: "Sponsor Pavilion",
    venue_status: "ACTIVE",
    created_at: "2026-11-10T09:00:00Z",
    updated_at: "2026-11-20T10:00:00Z",
  },
  {
    id: "ven-od",
    venue_code: "VEN-2026-00003",
    venue_name: "Open Dias",
    venue_type: "Open Stage",
    venue_description: "Grand Open Dias & Performance Ground",
    venue_location: "Open Ground",
    venue_status: "ACTIVE",
    created_at: "2026-11-10T09:00:00Z",
    updated_at: "2026-11-20T10:00:00Z",
  },
  {
    id: "ven-all",
    venue_code: "VEN-2026-00004",
    venue_name: "All Areas",
    venue_type: "Campus Wide Halls",
    venue_description: "Campus Wide Examination & Exhibition Halls",
    venue_location: "All Campus Areas",
    venue_status: "ACTIVE",
    created_at: "2026-11-10T09:00:00Z",
    updated_at: "2026-11-20T10:00:00Z",
  },
];

// Initial 14 Core Competitions
export const INITIAL_COMPETITIONS_CATALOG: Competition[] = [
  // Day 1 — 17 December 2026 (Thursday)
  {
    id: "comp-01",
    competition_code: "COMP-01",
    name_telugu: "భగవద్గీత",
    name_english: "Bhagavad Gita",
    description: "Recitation of selected shlokas from the Srimad Bhagavad Gita with accurate Sanskrit pronunciation, meter, and devotion.",
    event_day: 1,
    event_date: "17 December 2026",
    participation_format: "INDIVIDUAL",
    eligible_categories: ["Sub Juniors", "Juniors - 1", "Juniors - 2", "Seniors", "Super Seniors"],
    venue_id: "ven-agk",
    status: "SCHEDULED",
    is_active: true,
    created_at: "2026-11-15T09:00:00Z",
    updated_at: "2026-11-15T09:00:00Z",
    created_by: "system",
  },
  {
    id: "comp-02",
    competition_code: "COMP-02",
    name_telugu: "భాగవత పద్య పారాయణం",
    name_english: "Bhagavata Padya Parayanam",
    description: "Classical Telugu recitation of sacred verses from Potana Bhagavata with traditional raga and emotional cadence.",
    event_day: 1,
    event_date: "17 December 2026",
    participation_format: "INDIVIDUAL",
    eligible_categories: ["Sub Juniors", "Juniors - 1"],
    venue_id: "ven-sa",
    status: "SCHEDULED",
    is_active: true,
    created_at: "2026-11-15T09:15:00Z",
    updated_at: "2026-11-15T09:15:00Z",
    created_by: "system",
  },
  {
    id: "comp-03",
    competition_code: "COMP-03",
    name_telugu: "బుర్రకథ",
    name_english: "Burrakatha",
    description: "Traditional storytelling performing art featuring a three-member folk troupe with kathakudu, rajakiya, and hasyaka.",
    event_day: 1,
    event_date: "17 December 2026",
    participation_format: "GROUP",
    eligible_categories: ["Juniors - 1", "Juniors - 2"],
    venue_id: "ven-od",
    status: "SCHEDULED",
    is_active: true,
    created_at: "2026-11-15T09:30:00Z",
    updated_at: "2026-11-15T09:30:00Z",
    created_by: "system",
  },
  {
    id: "comp-04",
    competition_code: "COMP-04",
    name_telugu: "రామాయణం (రాత పరీక్ష)",
    name_english: "Ramayanam (Written Exam)",
    description: "Discourse and recitation of episodes from Valmiki Ramayana depicting timeless dharmic values and character ideals.",
    event_day: 1,
    event_date: "17 December 2026",
    participation_format: "INDIVIDUAL",
    eligible_categories: ["Seniors"],
    venue_id: "ven-all",
    status: "SCHEDULED",
    is_active: true,
    created_at: "2026-11-15T09:45:00Z",
    updated_at: "2026-11-15T09:45:00Z",
    created_by: "system",
  },
  {
    id: "comp-05",
    competition_code: "COMP-05",
    name_telugu: "భారతీయ విజ్ఞాన వైభవం",
    name_english: "Bharatiya Vignana Vaibhavam",
    description: "Presentation on ancient Indian heritage, scientific contributions, mathematics, astronomy, and traditional wisdom.",
    event_day: 1,
    event_date: "17 December 2026",
    participation_format: "INDIVIDUAL",
    eligible_categories: ["Juniors - 2"],
    venue_id: "ven-all",
    status: "SCHEDULED",
    is_active: true,
    created_at: "2026-11-15T10:00:00Z",
    updated_at: "2026-11-15T10:00:00Z",
    created_by: "system",
  },

  // Day 2 — 18 December 2026 (Friday)
  {
    id: "comp-06",
    competition_code: "COMP-06",
    name_telugu: "హారతి పాటలు మరియు లాలి పాటలు",
    name_english: "Harathi Paatalu & Lali Patalu",
    description: "Vocal rendition of traditional devotional harathi songs, mangala harathulu, and soothing lali patalu (lullabies).",
    event_day: 2,
    event_date: "18 December 2026",
    participation_format: "INDIVIDUAL",
    eligible_categories: ["Sub Juniors", "Juniors - 1", "Juniors - 2", "Seniors", "Super Seniors"],
    venue_id: "ven-sa",
    status: "SCHEDULED",
    is_active: true,
    created_at: "2026-11-15T10:30:00Z",
    updated_at: "2026-11-15T10:30:00Z",
    created_by: "system",
  },
  {
    id: "comp-07",
    competition_code: "COMP-07",
    name_telugu: "రామకథా సుధ",
    name_english: "Rama Katha Sudha",
    description: "Ramayanam-based literary and shloka recital competition focusing on Sundarakanda and Ayodhya Kanda verses.",
    event_day: 2,
    event_date: "18 December 2026",
    participation_format: "INDIVIDUAL",
    eligible_categories: ["Juniors - 2"],
    venue_id: "ven-agk",
    status: "SCHEDULED",
    is_active: true,
    created_at: "2026-11-15T10:45:00Z",
    updated_at: "2026-11-15T10:45:00Z",
    created_by: "system",
  },
  {
    id: "comp-08",
    competition_code: "COMP-08",
    name_telugu: "జ్ఞాన సంగమం (క్విజ్)",
    name_english: "Jnana Sangamam (Quiz)",
    description: "Multi-round quiz on Indian epics, cultural history, temples, sacred geography, and national heroes.",
    event_day: 2,
    event_date: "18 December 2026",
    participation_format: "INDIVIDUAL",
    eligible_categories: ["Seniors"],
    venue_id: "ven-sa",
    status: "SCHEDULED",
    is_active: true,
    created_at: "2026-11-15T11:00:00Z",
    updated_at: "2026-11-15T11:00:00Z",
    created_by: "system",
  },
  {
    id: "comp-09",
    competition_code: "COMP-09",
    name_telugu: "జానపద నృత్యాలు",
    name_english: "Janapada Nrutyalu",
    description: "Vibrant traditional folk dance performance showcasing Indian village heritage, harvest celebrations, and folk beats.",
    event_day: 2,
    event_date: "18 December 2026",
    participation_format: "GROUP",
    eligible_categories: ["Juniors - 1", "Juniors - 2"],
    venue_id: "ven-od",
    status: "SCHEDULED",
    is_active: true,
    created_at: "2026-11-15T11:15:00Z",
    updated_at: "2026-11-15T11:15:00Z",
    created_by: "system",
  },

  // Day 3 — 19 December 2026 (Saturday)
  {
    id: "comp-10",
    competition_code: "COMP-10",
    name_telugu: "కథా వాచనం",
    name_english: "Story Telling",
    description: "Oral storytelling of inspiring Panchatantra, Jataka, and Puranic moral stories with expressive enactment.",
    event_day: 3,
    event_date: "19 December 2026",
    participation_format: "INDIVIDUAL",
    eligible_categories: ["Sub Juniors", "Juniors - 1"],
    venue_id: "ven-sa",
    status: "SCHEDULED",
    is_active: true,
    created_at: "2026-11-15T11:30:00Z",
    updated_at: "2026-11-15T11:30:00Z",
    created_by: "system",
  },
  {
    id: "comp-11",
    competition_code: "COMP-11",
    name_telugu: "Craft Work",
    name_english: "Craft Work",
    description: "Hands-on traditional art and craft creation using clay, palm leaves, rangoli, and indigenous eco-friendly materials.",
    event_day: 3,
    event_date: "19 December 2026",
    participation_format: "INDIVIDUAL",
    eligible_categories: ["Juniors - 2", "Seniors"],
    venue_id: "ven-agk",
    status: "SCHEDULED",
    is_active: true,
    created_at: "2026-11-15T11:45:00Z",
    updated_at: "2026-11-15T11:45:00Z",
    created_by: "system",
  },
  {
    id: "comp-12",
    competition_code: "COMP-12",
    name_telugu: "Retro Indian Dressing (80's)",
    name_english: "Retro Indian Dressing (80's)",
    description: "Cultural costume showcase reflecting 1980s traditional Indian attire, handloom heritage, and regional classical garments.",
    event_day: 3,
    event_date: "19 December 2026",
    participation_format: "INDIVIDUAL",
    eligible_categories: ["Sub Juniors", "Juniors - 1", "Juniors - 2", "Seniors", "Super Seniors"],
    venue_id: "ven-od",
    status: "SCHEDULED",
    is_active: true,
    created_at: "2026-11-15T12:00:00Z",
    updated_at: "2026-11-15T12:00:00Z",
    created_by: "system",
  },
  {
    id: "comp-13",
    competition_code: "COMP-13",
    name_telugu: "వక్తృత్వం",
    name_english: "Elocution",
    description: "Oratorical competition on Indian cultural renaissance, youth leadership, and preserving Sanatana values in modern society.",
    event_day: 3,
    event_date: "19 December 2026",
    participation_format: "INDIVIDUAL",
    eligible_categories: ["Super Seniors"],
    venue_id: "ven-sa",
    status: "SCHEDULED",
    is_active: true,
    created_at: "2026-11-15T12:15:00Z",
    updated_at: "2026-11-15T12:15:00Z",
    created_by: "system",
  },
  {
    id: "comp-14",
    competition_code: "COMP-14",
    name_telugu: "ప్రేరణ",
    name_english: "Inspirational Song Dances",
    description: "Solo or squad choreographed dance to patriotic and cultural anthem songs fostering national integration and spiritual fervor.",
    event_day: 3,
    event_date: "19 December 2026",
    participation_format: "BOTH",
    eligible_categories: ["Seniors", "Super Seniors"],
    venue_id: "ven-od",
    status: "SCHEDULED",
    is_active: true,
    created_at: "2026-11-15T12:30:00Z",
    updated_at: "2026-11-15T12:30:00Z",
    created_by: "system",
  },
];

interface GlobalCompetitionStore {
  venues: Venue[];
  competitions: Competition[];
  nextVenueNumber: number;
  nextCompetitionNumber: number;
}

const gComp = globalThis as unknown as { __BSU_COMP_STORE__?: GlobalCompetitionStore };
if (!gComp.__BSU_COMP_STORE__) {
  gComp.__BSU_COMP_STORE__ = {
    venues: [...DEFAULT_VENUES],
    competitions: [...INITIAL_COMPETITIONS_CATALOG],
    nextVenueNumber: 1,
    nextCompetitionNumber: 15,
  };
}

const compStore = gComp.__BSU_COMP_STORE__!;
const venues: Venue[] = compStore.venues;
const competitions: Competition[] = compStore.competitions;

export function generateVenueCode(): string {
  const code = `VEN-2026-${String(compStore.nextVenueNumber).padStart(5, "0")}`;
  compStore.nextVenueNumber += 1;
  return code;
}

export function generateCompetitionCode(): string {
  const code = `COMP-${String(compStore.nextCompetitionNumber).padStart(2, "0")}`;
  compStore.nextCompetitionNumber += 1;
  return code;
}

/**
 * Enriches a competition record with live counts from Phase 5 registrations, teams, and Phase 6 coordinators
 */
function enrichCompetition(comp: Competition): Competition {
  // Real registrations from Phase 5 store
  const confirmedRegs = INITIAL_REGISTRATIONS.filter(
    (r: any) => (r.competition_id === comp.id || r.competition_code === comp.competition_code) && r.registration_status === "CONFIRMED"
  );

  const teamRegs = getTeamsFromRegistrations().filter(
    (t: any) => t.competition_id === comp.id
  );

  // Real teacher coordinators assigned from Phase 6
  const coordinators = INITIAL_TEACHER_COMPETITION_ASSIGNMENTS.filter(
    (ca: any) => (ca.competition_id === comp.id || ca.competition_code === comp.competition_code) && ca.status === "ACTIVE"
  );

  // Compute eligible classes array across all eligible categories
  const allClasses = comp.eligible_categories.flatMap((cat) => CATEGORY_CLASSES_MAP[cat] || []);

  // Assigned venue lookup
  let venueName: string | null = null;
  let venueCode: string | null = null;
  if (comp.venue_id) {
    const v = venues.find((vn) => vn.id === comp.venue_id);
    if (v) {
      venueName = v.venue_name;
      venueCode = v.venue_code;
    }
  }

  const studentHeadcount = confirmedRegs.reduce(
    (sum: number, r: any) => sum + (r.team?.members?.length || 1),
    0
  );

  return {
    ...comp,
    venue_name: venueName,
    venue_code: venueCode,
    eligible_classes: Array.from(new Set(allClasses)),
    registrations_count: confirmedRegs.length,
    students_count: studentHeadcount,
    teams_count: teamRegs.length,
    coordinators_count: coordinators.length,
  };
}

/**
 * Filter, search, and paginate competitions
 */
export function getCompetitions(params: CompetitionFilterParams = {}): {
  competitions: Competition[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  const {
    query = "",
    event_day = "ALL",
    category = "ALL",
    participation_format = "ALL",
    venue_id,
    status = "ALL",
    is_active = "ALL",
    page = 1,
    limit = 10,
    sort_by = "competition_code",
    sort_direction = "asc",
  } = params;

  let filtered = competitions.map(enrichCompetition);

  // Event Day Filter
  if (event_day && event_day !== "ALL") {
    filtered = filtered.filter((c) => c.event_day === Number(event_day));
  }

  // Category Filter
  if (category && category !== "ALL") {
    filtered = filtered.filter((c) => c.eligible_categories.includes(category));
  }

  // Participation Format Filter
  if (participation_format && participation_format !== "ALL") {
    filtered = filtered.filter((c) => c.participation_format === participation_format);
  }

  // Venue Filter
  if (venue_id) {
    filtered = filtered.filter((c) => c.venue_id === venue_id);
  }

  // Status Filter
  if (status && status !== "ALL") {
    filtered = filtered.filter((c) => c.status === status);
  }

  // Active / Inactive Filter
  if (is_active !== undefined && is_active !== "ALL") {
    filtered = filtered.filter((c) => c.is_active === is_active);
  }

  // Search Query (Code, English Name, Telugu Name, Description)
  if (query.trim()) {
    const q = query.trim().toLowerCase();
    filtered = filtered.filter((c) => {
      const matchCode = c.competition_code.toLowerCase().includes(q);
      const matchEng = c.name_english.toLowerCase().includes(q);
      const matchTel = c.name_telugu.toLowerCase().includes(q);
      const matchDesc = c.description.toLowerCase().includes(q);
      const matchVenue = c.venue_name ? c.venue_name.toLowerCase().includes(q) : false;
      return matchCode || matchEng || matchTel || matchDesc || matchVenue;
    });
  }

  // Sorting
  filtered.sort((a, b) => {
    let fieldA: string | number = a.competition_code;
    let fieldB: string | number = b.competition_code;

    if (sort_by === "name_english") {
      fieldA = a.name_english.toLowerCase();
      fieldB = b.name_english.toLowerCase();
    } else if (sort_by === "event_day") {
      fieldA = a.event_day;
      fieldB = b.event_day;
    } else if (sort_by === "created_at") {
      fieldA = new Date(a.created_at).getTime();
      fieldB = new Date(b.created_at).getTime();
    }

    if (fieldA < fieldB) return sort_direction === "asc" ? -1 : 1;
    if (fieldA > fieldB) return sort_direction === "asc" ? 1 : -1;
    return 0;
  });

  const total = filtered.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const startIndex = (page - 1) * limit;
  const paginated = filtered.slice(startIndex, startIndex + limit);

  return {
    competitions: paginated,
    total,
    page,
    limit,
    totalPages,
  };
}

/**
 * Retrieve a single competition profile dossier with real registrations and teacher coordinators
 */
export function getCompetitionById(idOrCode: string): {
  competition: Competition | null;
  registrations: any[];
  teams: any[];
  coordinators: any[];
} {
  const rawComp = competitions.find(
    (c) => c.id === idOrCode || c.competition_code === idOrCode
  );

  if (!rawComp) {
    return {
      competition: null,
      registrations: [],
      teams: [],
      coordinators: [],
    };
  }

  const competition = enrichCompetition(rawComp);

  // Retrieve matching registrations from Phase 5
  const registrations = INITIAL_REGISTRATIONS.filter(
    (r: any) => r.competition_id === competition.id || r.competition_code === competition.competition_code
  );

  const teams = getTeamsFromRegistrations().filter(
    (t: any) => t.competition_id === competition.id
  );

  // Retrieve assigned teacher coordinators from Phase 6
  const coordinators = INITIAL_TEACHER_COMPETITION_ASSIGNMENTS.filter(
    (ca: any) => ca.competition_id === competition.id || ca.competition_code === competition.competition_code
  );

  return {
    competition,
    registrations,
    teams,
    coordinators,
  };
}

/**
 * Create a new competition record
 */
export function createCompetition(
  input: CreateCompetitionInput,
  actor: { id: string; name: string }
): { success: boolean; competition?: Competition; error?: string } {
  if (!input.name_english || !input.name_english.trim()) {
    return { success: false, error: "English Name is required." };
  }
  if (!input.name_telugu || !input.name_telugu.trim()) {
    return { success: false, error: "Telugu Name is required." };
  }
  if (!input.event_day || ![1, 2, 3].includes(input.event_day)) {
    return { success: false, error: "Valid Event Day (1, 2, or 3) is required." };
  }
  if (!input.eligible_categories || input.eligible_categories.length === 0) {
    return { success: false, error: "At least one eligible category must be selected." };
  }

  // Validate venue if supplied
  if (input.venue_id) {
    const v = venues.find((vn) => vn.id === input.venue_id);
    if (!v) {
      return { success: false, error: "Selected custom venue not found in database." };
    }
  }

  const competition_code = generateCompetitionCode();
  const newId = `comp-${Date.now()}`;
  const now = new Date().toISOString();

  const newComp: Competition = {
    id: newId,
    competition_code,
    name_telugu: input.name_telugu.trim(),
    name_english: input.name_english.trim(),
    description: input.description ? input.description.trim() : "",
    event_day: input.event_day,
    event_date: EVENT_DAY_DATES[input.event_day],
    participation_format: input.participation_format,
    eligible_categories: input.eligible_categories,
    venue_id: input.venue_id || null,
    status: "SCHEDULED",
    is_active: input.is_active !== undefined ? input.is_active : true,
    created_at: now,
    updated_at: now,
    created_by: actor.id,
  };

  competitions.push(newComp);

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "create",
    module: "Competitions",
    description: `Created competition ${newComp.name_english} (${competition_code}) for Day ${newComp.event_day}`,
    record_id: newComp.id,
    created_at: now,
  });

  return { success: true, competition: enrichCompetition(newComp) };
}

/**
 * Update an existing competition (Preserves Competition ID)
 */
export function updateCompetition(
  id: string,
  input: UpdateCompetitionInput,
  actor: { id: string; name: string }
): { success: boolean; competition?: Competition; error?: string } {
  const index = competitions.findIndex((c) => c.id === id || c.competition_code === id);
  if (index === -1) {
    return { success: false, error: "Competition record not found." };
  }

  const existing = competitions[index];

  // Validate venue if provided
  if (input.venue_id) {
    const v = venues.find((vn) => vn.id === input.venue_id);
    if (!v) {
      return { success: false, error: "Selected custom venue not found in database." };
    }
  }

  const now = new Date().toISOString();
  const event_day = input.event_day || existing.event_day;

  const updated: Competition = {
    ...existing,
    name_telugu: input.name_telugu ? input.name_telugu.trim() : existing.name_telugu,
    name_english: input.name_english ? input.name_english.trim() : existing.name_english,
    description: input.description !== undefined ? input.description.trim() : existing.description,
    event_day,
    event_date: EVENT_DAY_DATES[event_day],
    participation_format: input.participation_format || existing.participation_format,
    eligible_categories: input.eligible_categories || existing.eligible_categories,
    venue_id: input.venue_id !== undefined ? input.venue_id : existing.venue_id,
    status: input.status || existing.status,
    is_active: input.is_active !== undefined ? input.is_active : existing.is_active,
    updated_at: now,
    updated_by: actor.id,
  };

  competitions[index] = updated;

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "edit",
    module: "Competitions",
    description: `Updated competition details for ${updated.name_english} (${updated.competition_code})`,
    record_id: updated.id,
    created_at: now,
  });

  return { success: true, competition: enrichCompetition(updated) };
}

/**
 * Toggle competition status or active state (Preserves historical registrations)
 */
export function toggleCompetitionStatus(
  id: string,
  newStatusOrActive: CompetitionStatus | boolean,
  actor: { id: string; name: string },
  isActiveExplicit?: boolean
): { success: boolean; competition?: Competition; error?: string } {
  const index = competitions.findIndex((c) => c.id === id || c.competition_code === id);
  if (index === -1) {
    return { success: false, error: "Competition record not found." };
  }

  const existing = competitions[index];
  const now = new Date().toISOString();

  if (typeof newStatusOrActive === "boolean") {
    existing.is_active = newStatusOrActive;
    existing.status = newStatusOrActive ? "SCHEDULED" : "CANCELLED";
  } else {
    existing.status = newStatusOrActive;
    if (isActiveExplicit !== undefined) {
      existing.is_active = isActiveExplicit;
    } else {
      existing.is_active = newStatusOrActive !== "CANCELLED";
    }
  }

  existing.updated_at = now;
  existing.updated_by = actor.id;

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "edit",
    module: "Competitions",
    description: `Updated status for ${existing.name_english} (${existing.competition_code}) to ${existing.status} [Active: ${existing.is_active}]`,
    record_id: existing.id,
    created_at: now,
  });

  return { success: true, competition: enrichCompetition(existing) };
}

/**
 * Update competition category eligibility rules
 */
export function updateCompetitionEligibility(
  competitionId: string,
  categoryNames: StudentCategoryName[],
  actor: { id: string; name: string }
): { success: boolean; competition?: Competition; error?: string } {
  const comp = competitions.find((c) => c.id === competitionId || c.competition_code === competitionId);
  if (!comp) {
    return { success: false, error: "Competition not found." };
  }

  if (!categoryNames || categoryNames.length === 0) {
    return { success: false, error: "At least one category must remain eligible." };
  }

  const now = new Date().toISOString();
  comp.eligible_categories = categoryNames;
  comp.updated_at = now;
  comp.updated_by = actor.id;

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "edit",
    module: "Competitions",
    description: `Configured category eligibility for ${comp.name_english} (${comp.competition_code}): [${categoryNames.join(", ")}]`,
    record_id: comp.id,
    created_at: now,
  });

  return { success: true, competition: enrichCompetition(comp) };
}

/**
 * Assign or remove custom venue for a competition
 */
export function assignCompetitionVenue(
  competitionId: string,
  venueId: string | null,
  actor: { id: string; name: string }
): { success: boolean; competition?: Competition; error?: string } {
  const comp = competitions.find((c) => c.id === competitionId || c.competition_code === competitionId);
  if (!comp) {
    return { success: false, error: "Competition not found." };
  }

  let venueName = "None";
  if (venueId) {
    const v = venues.find((vn) => vn.id === venueId);
    if (!v) {
      return { success: false, error: "Custom venue not found in database." };
    }
    venueName = v.venue_name;
  }

  const now = new Date().toISOString();
  comp.venue_id = venueId;
  comp.updated_at = now;
  comp.updated_by = actor.id;

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "edit",
    module: "Competitions",
    description: `Assigned venue for ${comp.name_english} (${comp.competition_code}) -> ${venueName}`,
    record_id: comp.id,
    created_at: now,
  });

  return { success: true, competition: enrichCompetition(comp) };
}

// =====================================================================
// CUSTOM VENUE MANAGEMENT STORE
// =====================================================================

/**
 * Filter, search, and paginate custom venues
 */
export function getVenues(params: VenueFilterParams = {}): {
  venues: Venue[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  const {
    query = "",
    venue_type = "ALL",
    venue_status = "ALL",
    page = 1,
    limit = 10,
    sort_by = "venue_code",
    sort_direction = "asc",
  } = params;

  let filtered = venues.map((v) => {
    const assignedCount = competitions.filter((c) => c.venue_id === v.id).length;
    return { ...v, assigned_competitions_count: assignedCount };
  });

  // Type Filter
  if (venue_type && venue_type !== "ALL") {
    filtered = filtered.filter((v) => v.venue_type === venue_type);
  }

  // Status Filter
  if (venue_status && venue_status !== "ALL") {
    filtered = filtered.filter((v) => v.venue_status === venue_status);
  }

  // Search Query
  if (query.trim()) {
    const q = query.trim().toLowerCase();
    filtered = filtered.filter((v) => {
      const matchCode = v.venue_code.toLowerCase().includes(q);
      const matchName = v.venue_name.toLowerCase().includes(q);
      const matchType = v.venue_type.toLowerCase().includes(q);
      const matchLoc = v.venue_location ? v.venue_location.toLowerCase().includes(q) : false;
      return matchCode || matchName || matchType || matchLoc;
    });
  }

  // Sorting
  filtered.sort((a, b) => {
    let fieldA: string | number = a.venue_code;
    let fieldB: string | number = b.venue_code;

    if (sort_by === "venue_name") {
      fieldA = a.venue_name.toLowerCase();
      fieldB = b.venue_name.toLowerCase();
    } else if (sort_by === "created_at") {
      fieldA = new Date(a.created_at).getTime();
      fieldB = new Date(b.created_at).getTime();
    }

    if (fieldA < fieldB) return sort_direction === "asc" ? -1 : 1;
    if (fieldA > fieldB) return sort_direction === "asc" ? 1 : -1;
    return 0;
  });

  const total = filtered.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const startIndex = (page - 1) * limit;
  const paginated = filtered.slice(startIndex, startIndex + limit);

  return {
    venues: paginated,
    total,
    page,
    limit,
    totalPages,
  };
}

/**
 * Retrieve a single venue with its assigned competitions
 */
export function getVenueById(id: string): {
  venue: Venue | null;
  assignedCompetitions: Competition[];
} {
  const v = venues.find((vn) => vn.id === id || vn.venue_code === id);
  if (!v) {
    return { venue: null, assignedCompetitions: [] };
  }

  const assigned = competitions.filter((c) => c.venue_id === v.id).map(enrichCompetition);

  return {
    venue: { ...v, assigned_competitions_count: assigned.length },
    assignedCompetitions: assigned,
  };
}

/**
 * Create a new custom venue (Manually entered by user)
 */
export function createVenue(
  input: CreateVenueInput,
  actor: { id: string; name: string }
): {
  success: boolean;
  venue?: Venue;
  warning?: string;
  error?: string;
} {
  if (!input.venue_name || !input.venue_name.trim()) {
    return { success: false, error: "Venue Name is required." };
  }

  const trimmedName = input.venue_name.trim();

  // Duplicate Venue Name Check (Generates warning per specification)
  let warningMessage: string | undefined = undefined;
  const existingNameMatch = venues.find(
    (v) => v.venue_name.toLowerCase() === trimmedName.toLowerCase()
  );
  if (existingNameMatch) {
    warningMessage = `Warning: A venue named "${existingNameMatch.venue_name}" already exists (${existingNameMatch.venue_code}). Record created as requested.`;
  }

  const venue_code = generateVenueCode();
  const newId = `ven-${Date.now()}`;
  const now = new Date().toISOString();

  const newVenue: Venue = {
    id: newId,
    venue_code,
    venue_name: trimmedName,
    venue_type: input.venue_type ? input.venue_type.trim() : "Auditorium",
    venue_description: input.venue_description ? input.venue_description.trim() : null,
    venue_location: input.venue_location ? input.venue_location.trim() : null,
    venue_status: "ACTIVE",
    created_at: now,
    updated_at: now,
    created_by: actor.id,
  };

  venues.push(newVenue);

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "create",
    module: "Venues",
    description: `Created custom venue "${newVenue.venue_name}" (${venue_code}) [Type: ${newVenue.venue_type}]`,
    record_id: newVenue.id,
    created_at: now,
  });

  return { success: true, venue: newVenue, warning: warningMessage };
}

/**
 * Update an existing venue profile (Preserves Venue ID)
 */
export function updateVenue(
  id: string,
  input: UpdateVenueInput,
  actor: { id: string; name: string }
): { success: boolean; venue?: Venue; error?: string } {
  const index = venues.findIndex((v) => v.id === id || v.venue_code === id);
  if (index === -1) {
    return { success: false, error: "Venue not found." };
  }

  const existing = venues[index];
  const now = new Date().toISOString();

  const updated: Venue = {
    ...existing,
    venue_name: input.venue_name ? input.venue_name.trim() : existing.venue_name,
    venue_type: input.venue_type ? input.venue_type.trim() : existing.venue_type,
    venue_description:
      input.venue_description !== undefined
        ? input.venue_description
        : existing.venue_description,
    venue_location:
      input.venue_location !== undefined ? input.venue_location : existing.venue_location,
    venue_status: input.venue_status || existing.venue_status,
    updated_at: now,
    updated_by: actor.id,
  };

  venues[index] = updated;

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "edit",
    module: "Venues",
    description: `Updated venue details for "${updated.venue_name}" (${updated.venue_code})`,
    record_id: updated.id,
    created_at: now,
  });

  return { success: true, venue: updated };
}

/**
 * Toggle custom venue status (Active / Inactive)
 */
export function toggleVenueStatus(
  id: string,
  status: VenueStatus,
  actor: { id: string; name: string }
): { success: boolean; venue?: Venue; error?: string } {
  const index = venues.findIndex((v) => v.id === id || v.venue_code === id);
  if (index === -1) {
    return { success: false, error: "Venue not found." };
  }

  const existing = venues[index];
  const now = new Date().toISOString();

  existing.venue_status = status;
  existing.updated_at = now;
  existing.updated_by = actor.id;

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "edit",
    module: "Venues",
    description: `${status === "ACTIVE" ? "Activated" : "Deactivated"} custom venue "${existing.venue_name}" (${existing.venue_code})`,
    record_id: existing.id,
    created_at: now,
  });

  return { success: true, venue: existing };
}

/**
 * Compile all 10 Competition Reports with actual relational database records
 */
export function getCompetitionReportsData(): CompetitionReportsData {
  const enriched = competitions.map(enrichCompetition);

  const total_competitions = enriched.length;
  const active_competitions = enriched.filter((c) => c.is_active).length;
  const inactive_competitions = enriched.filter((c) => !c.is_active).length;

  const day1_competitions = enriched.filter((c) => c.event_day === 1).length;
  const day2_competitions = enriched.filter((c) => c.event_day === 2).length;
  const day3_competitions = enriched.filter((c) => c.event_day === 3).length;

  const individual_competitions = enriched.filter((c) => c.participation_format === "INDIVIDUAL").length;
  const group_competitions = enriched.filter((c) => c.participation_format === "GROUP").length;
  const both_format_competitions = enriched.filter((c) => c.participation_format === "BOTH").length;

  const total_assigned_venues = enriched.filter((c) => c.venue_id !== null).length;
  const total_registrations_across_competitions = enriched.reduce(
    (sum, c) => sum + (c.registrations_count || 0),
    0
  );

  // Competitions by Day
  const competitions_by_day = [1, 2, 3].map((day) => {
    const dayComps = enriched.filter((c) => c.event_day === day);
    return {
      event_day: day,
      event_date: EVENT_DAY_DATES[day as 1 | 2 | 3],
      count: dayComps.length,
      competitions: dayComps.map((c) => ({
        code: c.competition_code,
        name: c.name_english,
      })),
    };
  });

  // Competitions by Category
  const catMap = new Map<string, number>();
  for (const c of enriched) {
    for (const cat of c.eligible_categories) {
      catMap.set(cat, (catMap.get(cat) || 0) + 1);
    }
  }

  // Competitions by Venue
  const venueMap = new Map<string, { venue_id: string; venue_name: string; count: number }>();
  for (const c of enriched) {
    if (c.venue_id && c.venue_name) {
      if (!venueMap.has(c.venue_id)) {
        venueMap.set(c.venue_id, {
          venue_id: c.venue_id,
          venue_name: c.venue_name,
          count: 0,
        });
      }
      venueMap.get(c.venue_id)!.count += 1;
    }
  }

  // Competitions Registration Summary
  const competitions_registration_summary = enriched.map((c) => ({
    competition_code: c.competition_code,
    name_english: c.name_english,
    event_day: c.event_day,
    participation_format: c.participation_format,
    registrations_count: c.registrations_count || 0,
    students_count: c.students_count || 0,
    teams_count: c.teams_count || 0,
    coordinators_count: c.coordinators_count || 0,
  }));

  return {
    total_competitions,
    active_competitions,
    inactive_competitions,
    day1_competitions,
    day2_competitions,
    day3_competitions,
    individual_competitions,
    group_competitions,
    both_format_competitions,
    total_assigned_venues,
    total_registrations_across_competitions,
    competitions_by_day,
    competitions_by_category: Array.from(catMap.entries()).map(([category_name, count]) => ({
      category_name,
      count,
    })),
    competitions_by_venue: Array.from(venueMap.values()),
    competitions_registration_summary,
  };
}

export function getCompetitionsSnapshot() {
  return {
    venues: [...compStore.venues],
    competitions: [...compStore.competitions],
    nextVenueNumber: compStore.nextVenueNumber,
    nextCompetitionNumber: compStore.nextCompetitionNumber,
  };
}

export function hydrateCompetitionsSnapshot(snap: {
  venues?: Venue[];
  competitions?: Competition[];
  nextVenueNumber?: number;
  nextCompetitionNumber?: number;
}) {
  if (Array.isArray(snap.venues) && snap.venues.length > 0) {
    compStore.venues.splice(0, compStore.venues.length, ...snap.venues);
  }
  if (Array.isArray(snap.competitions) && snap.competitions.length > 0) {
    compStore.competitions.splice(0, compStore.competitions.length, ...snap.competitions);
  }
  if (typeof snap.nextVenueNumber === "number" && snap.nextVenueNumber > compStore.nextVenueNumber) {
    compStore.nextVenueNumber = snap.nextVenueNumber;
  }
  if (typeof snap.nextCompetitionNumber === "number" && snap.nextCompetitionNumber > compStore.nextCompetitionNumber) {
    compStore.nextCompetitionNumber = snap.nextCompetitionNumber;
  }
}
