/**
 * Event Days, Scheduling, Multi-Venue Conflict Prevention Store
 * Module: Phase 8 — Bharatiya Samskruti Utsav 2026
 *
 * Implements:
 * - 3 Festival Days Management (17, 18, 19 Dec 2026, Asia/Kolkata)
 * - Custom Venue Schedule Binding (Phase 7 venues)
 * - Automated Conflict Prevention Engine:
 *   - VENUE_COLLISION (Half-open intervals [start, end) — Strict Blocking)
 *   - STUDENT_OVERLAP (Dual-registered student warning)
 *   - COORDINATOR_OVERLAP (Faculty coordinator advisory)
 * - Multi-session competition support
 * - Schedule Rescheduling with Registration preservation
 * - Participant & Team Allocation (Token sequence 1..N)
 * - Teacher Integration (Schedule assignments)
 * - Timetable generation (Day-wise, Venue-wise, Timeline)
 * - Schedule Reports & Analytics
 */

import {
  EventDayConfig,
  CompetitionSchedule,
  ParticipantAllocation,
  ScheduleTeacherAssignment,
  ScheduleConflict,
  ConflictDetectionResult,
  CreateScheduleInput,
  UpdateScheduleInput,
  RescheduleInput,
  ScheduleFilterParams,
  TimelineMatrixData,
  ScheduleSession,
  ScheduleReportsSummary,
} from "@/types/schedule";
import { INITIAL_COMPETITIONS_CATALOG, getVenues, getCompetitionById } from "@/lib/competitions/store";
import { INITIAL_REGISTRATIONS } from "@/lib/registrations/store";
import { INITIAL_TEACHERS } from "@/lib/teachers/store";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";

// ==========================================
// 1. EVENT DAYS CONFIGURATION (3 Official Days)
// ==========================================
export const EVENT_DAYS_LIST: EventDayConfig[] = [
  {
    id: "day-01-2026-12-17",
    day_number: 1,
    day_label: "Day 1",
    event_date: "2026-12-17",
    formatted_date: "17 December 2026",
    day_of_week: "Thursday",
    theme_telugu: "భక్తి సంగీతం మరియు ప్రాచీన సాహిత్యం",
    theme_english: "Spiritual Vocal & Classical Literature",
    gates_open_time: "07:30",
    start_time: "08:30",
    end_time: "19:00",
    is_active: true,
    notes: "Inaugural ceremonies, Vedic chanting, Stotra parayanam, and spiritual discourses.",
    total_competitions_count: 5,
    total_slots_count: 5,
  },
  {
    id: "day-02-2026-12-18",
    day_number: 2,
    day_label: "Day 2",
    event_date: "2026-12-18",
    formatted_date: "18 December 2026",
    day_of_week: "Friday",
    theme_telugu: "శాస్త్రీయ నృత్యం మరియు జానపద కళలు",
    theme_english: "Classical Dance & Regional Folk Arts",
    gates_open_time: "07:30",
    start_time: "08:30",
    end_time: "19:00",
    is_active: true,
    notes: "Classical dance competitions (Kuchipudi, Bharatanatyam), patriotic singing, and folk presentations.",
    total_competitions_count: 5,
    total_slots_count: 5,
  },
  {
    id: "day-03-2026-12-19",
    day_number: 3,
    day_label: "Day 3",
    event_date: "2026-12-19",
    formatted_date: "19 December 2026",
    day_of_week: "Saturday",
    theme_telugu: "సంస్కృత వైభవం, మేధస్సు మరియు యువజన ప్రేరణ",
    theme_english: "Sanskrit Heritage, Intellectual Discourse & Youth Inspiration",
    gates_open_time: "07:30",
    start_time: "08:30",
    end_time: "19:00",
    is_active: true,
    notes: "Sanskrit quiz, essay writing, youth oratory (Swami Vivekananda Prerana). Grand Award Ceremony on 21 December 2026.",
    total_competitions_count: 4,
    total_slots_count: 4,
  },
];

interface GlobalScheduleStore {
  schedules: CompetitionSchedule[];
  participantAllocations: ParticipantAllocation[];
  scheduleTeacherAssignments: ScheduleTeacherAssignment[];
  scheduleCounter: number;
}

const gSched = globalThis as unknown as { __BSU_SCHED_STORE__?: GlobalScheduleStore };
if (!gSched.__BSU_SCHED_STORE__) {
  gSched.__BSU_SCHED_STORE__ = {
    schedules: [],
    participantAllocations: [],
    scheduleTeacherAssignments: [],
    scheduleCounter: 14,
  };
}

const schedStore = gSched.__BSU_SCHED_STORE__!;

export function generateScheduleCode(): string {
  schedStore.scheduleCounter += 1;
  return `SCH-2026-${String(schedStore.scheduleCounter).padStart(5, "0")}`;
}

export function generateSlotCode(): string {
  return generateScheduleCode();
}

// Time helpers (24h format HH:MM)
export function timeToMinutes(timeStr: string): number {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60)
    .toString()
    .padStart(2, "0");
  const m = (minutes % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}

export function computeCutoffTime(startTimeStr: string): string {
  const mins = timeToMinutes(startTimeStr);
  const cutoffMins = mins - 10;
  return minutesToTime(cutoffMins < 0 ? cutoffMins + 24 * 60 : cutoffMins);
}

export function computeReportingTime(startTimeStr: string): string {
  const mins = timeToMinutes(startTimeStr);
  const repMins = mins - 30;
  return minutesToTime(repMins < 0 ? repMins + 24 * 60 : repMins);
}

export function deriveSession(startTimeStr: string): ScheduleSession {
  const mins = timeToMinutes(startTimeStr);
  if (mins < 13 * 60) return "MORNING";
  if (mins < 17 * 60) return "AFTERNOON";
  return "EVENING";
}

// Global-backed store for schedules, participant allocations, and teacher assignments
const schedules: CompetitionSchedule[] = schedStore.schedules;
const participantAllocations: ParticipantAllocation[] = schedStore.participantAllocations;
const scheduleTeacherAssignments: ScheduleTeacherAssignment[] = schedStore.scheduleTeacherAssignments;

/**
 * Initialize default realistic schedule slots
 */
export function initializeSchedules() {
  const currentVenues = getVenues({ limit: 100 }).venues;
  if (currentVenues.length === 0) return;

  const mainAuditorium = currentVenues[0]; // e.g. Sri Krishna Auditorium
  const seminarHall = currentVenues.length > 1 ? currentVenues[1] : currentVenues[0];

  const initialSeedData: Array<{
    code: string;
    comp_code: string;
    venue_id: string;
    event_day: 1 | 2 | 3;
    session: ScheduleSession;
    start: string;
    end: string;
    status: CompetitionSchedule["status"];
    notes: string;
  }> = [
    // Day 1 — 17 Dec 2026
    {
      code: "SCH-2026-00001",
      comp_code: "COMP-01",
      venue_id: "ven-agk",
      event_day: 1,
      session: "MORNING",
      start: "09:00",
      end: "11:30",
      status: "SCHEDULED",
      notes: "Bhagavad Gita recitation at AGK Premises. Dual audio podiums.",
    },
    {
      code: "SCH-2026-00002",
      comp_code: "COMP-02",
      venue_id: "ven-sa",
      event_day: 1,
      session: "MORNING",
      start: "10:00",
      end: "12:30",
      status: "SCHEDULED",
      notes: "Bhagavata Padya Patanam at Sponsored Area. Acoustic setup.",
    },
    {
      code: "SCH-2026-00003",
      comp_code: "COMP-03",
      venue_id: "ven-od",
      event_day: 1,
      session: "MORNING",
      start: "10:00",
      end: "12:30",
      status: "SCHEDULED",
      notes: "Burrakatha folk troupe at Open Dias. Stage microphones.",
    },
    {
      code: "SCH-2026-00004",
      comp_code: "COMP-04",
      venue_id: "ven-all",
      event_day: 1,
      session: "AFTERNOON",
      start: "14:00",
      end: "16:00",
      status: "SCHEDULED",
      notes: "Ramayanam Written Exam (Ramayanam pai Vratha Pariksha) across All Areas halls.",
    },
    {
      code: "SCH-2026-00005",
      comp_code: "COMP-05",
      venue_id: "ven-all",
      event_day: 1,
      session: "AFTERNOON",
      start: "14:00",
      end: "16:30",
      status: "SCHEDULED",
      notes: "Bharatiya Vignana Vaibhavam (BVV) presentations across All Areas.",
    },
    // Day 2 — 18 Dec 2026
    {
      code: "SCH-2026-00006",
      comp_code: "COMP-06",
      venue_id: "ven-sa",
      event_day: 2,
      session: "MORNING",
      start: "09:00",
      end: "11:30",
      status: "SCHEDULED",
      notes: "Harathi Paatalu & Lali Patalu at Sponsored Area.",
    },
    {
      code: "SCH-2026-00007",
      comp_code: "COMP-07",
      venue_id: "ven-agk",
      event_day: 2,
      session: "MORNING",
      start: "10:00",
      end: "12:30",
      status: "SCHEDULED",
      notes: "Rama Katha Sudha recitation at AGK Premises.",
    },
    {
      code: "SCH-2026-00008",
      comp_code: "COMP-08",
      venue_id: "ven-sa",
      event_day: 2,
      session: "AFTERNOON",
      start: "14:00",
      end: "16:30",
      status: "SCHEDULED",
      notes: "Jnana Sangamam / Quiz competition at Sponsored Area.",
    },
    {
      code: "SCH-2026-00009",
      comp_code: "COMP-09",
      venue_id: "ven-od",
      event_day: 2,
      session: "EVENING",
      start: "17:00",
      end: "19:30",
      status: "SCHEDULED",
      notes: "Janapada Nrityalu traditional folk dances at Open Dias.",
    },
    // Day 3 — 19 Dec 2026
    {
      code: "SCH-2026-00010",
      comp_code: "COMP-10",
      venue_id: "ven-sa",
      event_day: 3,
      session: "MORNING",
      start: "10:00",
      end: "12:30",
      status: "SCHEDULED",
      notes: "Story Telling (Katha Vachanam) at Sponsored Area.",
    },
    {
      code: "SCH-2026-00011",
      comp_code: "COMP-11",
      venue_id: "ven-agk",
      event_day: 3,
      session: "MORNING",
      start: "09:00",
      end: "11:30",
      status: "SCHEDULED",
      notes: "Craft Work indigenous craft competition at AGK Premises.",
    },
    {
      code: "SCH-2026-00012",
      comp_code: "COMP-12",
      venue_id: "ven-od",
      event_day: 3,
      session: "MORNING",
      start: "10:00",
      end: "12:30",
      status: "SCHEDULED",
      notes: "Retro Indian Dressing 1980 cultural showcase at Open Dias.",
    },
    {
      code: "SCH-2026-00013",
      comp_code: "COMP-13",
      venue_id: "ven-sa",
      event_day: 3,
      session: "AFTERNOON",
      start: "14:00",
      end: "16:30",
      status: "SCHEDULED",
      notes: "Vakthruthvam (Elocution) competition at Sponsored Area.",
    },
    {
      code: "SCH-2026-00014",
      comp_code: "COMP-14",
      venue_id: "ven-od",
      event_day: 3,
      session: "EVENING",
      start: "17:00",
      end: "19:30",
      status: "SCHEDULED",
      notes: "Prerna Inspirational Songs Dances grand celebration at Open Dias.",
    },
  ];

  schedules.splice(0, schedules.length);
  participantAllocations.splice(0, participantAllocations.length);
  scheduleTeacherAssignments.splice(0, scheduleTeacherAssignments.length);

  for (const item of initialSeedData) {
    const comp = INITIAL_COMPETITIONS_CATALOG.find((c) => c.competition_code === item.comp_code);
    const venue = currentVenues.find((v) => v.id === item.venue_id) || currentVenues[0];
    if (!comp || !venue) continue;

    const startMins = timeToMinutes(item.start);
    const endMins = timeToMinutes(item.end);
    const duration = endMins - startMins;

    const newSlot: CompetitionSchedule = {
      id: `sched-${item.code.toLowerCase()}`,
      schedule_code: item.code,
      slot_code: item.code,
      competition_id: comp.id,
      competition_code: comp.competition_code,
      competition_name_english: comp.name_english,
      competition_name_telugu: comp.name_telugu,
      participation_format: comp.participation_format,
      venue_id: venue.id,
      venue_code: venue.venue_code,
      venue_name: venue.venue_name,
      venue_type: venue.venue_type,
      venue_location: venue.venue_location,
      event_day: item.event_day,
      event_date: item.event_day === 1 ? "2026-12-17" : item.event_day === 2 ? "2026-12-18" : "2026-12-19",
      session: item.session,
      start_time: item.start,
      end_time: item.end,
      expected_duration_minutes: duration,
      buffer_minutes: 15,
      reporting_time: computeReportingTime(item.start),
      registration_cutoff_time: computeCutoffTime(item.start),
      status: item.status,
      schedule_notes: item.notes,
      stage_manager_notes: item.notes,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    schedules.push(newSlot);

    // Auto allocate participants for this schedule from Phase 5 registrations
    const matchingRegs = INITIAL_REGISTRATIONS.filter(
      (r: any) =>
        (r.competition_id === comp.id || r.competition_code === comp.competition_code) &&
        r.registration_status === "CONFIRMED"
    );

    matchingRegs.forEach((reg: any, idx: number) => {
      const isTeam = reg.registration_type === "GROUP";
      const alloc: ParticipantAllocation = {
        id: `alloc-${newSlot.id}-${idx + 1}`,
        schedule_id: newSlot.id,
        slot_code: newSlot.schedule_code,
        schedule_code: newSlot.schedule_code,
        competition_code: newSlot.competition_code,
        competition_name: newSlot.competition_name_english,
        registration_id: reg.id,
        registration_code: reg.registration_code,
        participant_type: isTeam ? "TEAM" : "INDIVIDUAL",
        student_id: !isTeam ? reg.student_id : null,
        student_name: !isTeam ? reg.student_name : undefined,
        student_code: !isTeam ? reg.student_code : undefined,
        team_id: isTeam ? reg.team_id : null,
        team_name: isTeam ? reg.team_name : undefined,
        team_code: isTeam ? reg.team_code : undefined,
        institution_name: reg.institution_name || "Kendriya Vidyalaya",
        slot_number: idx + 1,
        allocated_start_time: minutesToTime(startMins + idx * 15),
        allocation_status: idx === 0 ? "PERFORMING" : idx === 1 ? "CALLED" : "ALLOCATED",
        allocated_at: new Date().toISOString(),
      };
      participantAllocations.push(alloc);
    });

    // Seed teacher assignments
    if (INITIAL_TEACHERS.length > 0) {
      const teacher = INITIAL_TEACHERS[item.event_day % INITIAL_TEACHERS.length];
      if (teacher) {
        scheduleTeacherAssignments.push({
          id: `sta-${newSlot.id}-${teacher.id}`,
          schedule_id: newSlot.id,
          schedule_code: newSlot.schedule_code,
          teacher_id: teacher.id,
          teacher_code: teacher.teacher_code,
          teacher_name: teacher.teacher_name,
          institution_name: teacher.institution_name,
          phone_number: teacher.contact_number,
          assignment_type: "STAGE_COORDINATOR",
          assigned_by: "Super Administrator",
          assigned_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        });
      }
    }
  }
}

function ensureInitialized() {
  if (schedules.length === 0) {
    initializeSchedules();
  }
}

// Auto initialize once on load
ensureInitialized();

// ==========================================
// 2. COLLISION & CONFLICT DETECTION ENGINE
// ==========================================
export function detectScheduleConflicts(params: {
  venue_id: string;
  event_day: 1 | 2 | 3;
  start_time: string;
  end_time: string;
  competition_id: string;
  exclude_slot_id?: string;
}): ConflictDetectionResult {
  ensureInitialized();

  const proposedStart = timeToMinutes(params.start_time);
  const proposedEnd = timeToMinutes(params.end_time);

  const conflicts: ScheduleConflict[] = [];

  // A. Check 1: Venue Collision (CRITICAL - BLOCKING)
  // Half-open interval intersection: proposedStart < existingEnd AND proposedEnd > existingStart
  const venueCollisions = schedules.filter((s) => {
    if (s.venue_id !== params.venue_id) return false;
    if (s.event_day !== params.event_day) return false;
    if (s.status === "CANCELLED") return false;
    if (params.exclude_slot_id && (s.id === params.exclude_slot_id || s.schedule_code === params.exclude_slot_id)) {
      return false;
    }

    const existingStart = timeToMinutes(s.start_time);
    const existingEnd = timeToMinutes(s.end_time);

    // Half-open interval overlap check
    return proposedStart < existingEnd && proposedEnd > existingStart;
  });

  for (const coll of venueCollisions) {
    conflicts.push({
      type: "VENUE_COLLISION",
      severity: "ERROR",
      title: `Venue Collision at ${coll.venue_name}`,
      description: `Venue is already booked by ${coll.competition_name_english} (${coll.schedule_code}) from ${coll.start_time} to ${coll.end_time}.`,
      conflicting_slot_code: coll.schedule_code,
      conflicting_schedule_code: coll.schedule_code,
      conflicting_competition_code: coll.competition_code,
      time_overlap: `${Math.max(proposedStart, timeToMinutes(coll.start_time))}m - ${Math.min(
        proposedEnd,
        timeToMinutes(coll.end_time)
      )}m`,
    });
  }

  // B. Check 2: Student Double-Booking Warning
  const thisComp = INITIAL_COMPETITIONS_CATALOG.find((c) => c.id === params.competition_id);
  if (thisComp) {
    const studentIdsInThisComp = new Set(
      INITIAL_REGISTRATIONS.filter(
        (r: any) =>
          (r.competition_id === thisComp.id || r.competition_code === thisComp.competition_code) &&
          r.registration_status === "CONFIRMED"
      ).map((r: any) => r.student_id || (r.students && r.students[0]?.student_id))
    );

    const concurrentSchedules = schedules.filter((s) => {
      if (s.event_day !== params.event_day) return false;
      if (s.competition_id === params.competition_id) return false;
      if (s.status === "CANCELLED") return false;
      if (params.exclude_slot_id && s.id === params.exclude_slot_id) return false;

      const sStart = timeToMinutes(s.start_time);
      const sEnd = timeToMinutes(s.end_time);
      return proposedStart < sEnd && proposedEnd > sStart;
    });

    for (const cSched of concurrentSchedules) {
      const overlappingRegistrations = INITIAL_REGISTRATIONS.filter(
        (r: any) =>
          (r.competition_id === cSched.competition_id ||
            r.competition_code === cSched.competition_code) &&
          studentIdsInThisComp.has(r.student_id || (r.students && r.students[0]?.student_id))
      );

      if (overlappingRegistrations.length > 0) {
        conflicts.push({
          type: "STUDENT_OVERLAP",
          severity: "WARNING",
          title: `Student Concurrent Schedule Warning`,
          description: `${overlappingRegistrations.length} student(s) registered in this competition are also participating in concurrent contest ${cSched.competition_name_english} (${cSched.schedule_code}).`,
          conflicting_slot_code: cSched.schedule_code,
          conflicting_schedule_code: cSched.schedule_code,
          conflicting_competition_code: cSched.competition_code,
          time_overlap: `${cSched.start_time} - ${cSched.end_time}`,
        });
      }
    }
  }

  // C. Check 3: Coordinator Overlap Advisory
  const concurrentVenues = schedules.filter((s) => {
    if (s.event_day !== params.event_day) return false;
    if (s.status === "CANCELLED") return false;
    if (params.exclude_slot_id && s.id === params.exclude_slot_id) return false;
    const sStart = timeToMinutes(s.start_time);
    const sEnd = timeToMinutes(s.end_time);
    return proposedStart < sEnd && proposedEnd > sStart;
  });

  const assignedTeachersInInterval = scheduleTeacherAssignments.filter((sta) =>
    concurrentVenues.some((cv) => cv.id === sta.schedule_id)
  );

  if (assignedTeachersInInterval.length > 1) {
    const teacherIds = new Set<string>();
    for (const a of assignedTeachersInInterval) {
      if (teacherIds.has(a.teacher_id)) {
        conflicts.push({
          type: "COORDINATOR_OVERLAP",
          severity: "WARNING",
          title: `Faculty Coordinator Overlap Advisory`,
          description: `Teacher ${a.teacher_name} is assigned to multiple concurrent sessions during this time block.`,
          time_overlap: `${params.start_time} - ${params.end_time}`,
        });
        break;
      }
      teacherIds.add(a.teacher_id);
    }
  }

  return {
    hasConflicts: conflicts.length > 0,
    hasBlockingErrors: conflicts.some((c) => c.severity === "ERROR"),
    conflicts,
  };
}

// ==========================================
// 3. SCHEDULE CRUD & RETRIEVAL OPERATIONS
// ==========================================
export function getSchedules(params: ScheduleFilterParams = {}): {
  schedules: CompetitionSchedule[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  ensureInitialized();

  let filtered = [...schedules];

  if (params.event_day && params.event_day !== "ALL") {
    filtered = filtered.filter((s) => s.event_day === params.event_day);
  }

  if (params.venue_id && params.venue_id !== "ALL") {
    filtered = filtered.filter((s) => s.venue_id === params.venue_id);
  }

  if (params.competition_id && params.competition_id !== "ALL") {
    filtered = filtered.filter(
      (s) => s.competition_id === params.competition_id || s.competition_code === params.competition_id
    );
  }

  if (params.session && params.session !== "ALL") {
    filtered = filtered.filter((s) => s.session === params.session);
  }

  if (params.status && params.status !== "ALL") {
    filtered = filtered.filter((s) => s.status === params.status);
  }

  if (params.query && params.query.trim()) {
    const q = params.query.toLowerCase().trim();
    filtered = filtered.filter(
      (s) =>
        s.schedule_code.toLowerCase().includes(q) ||
        s.slot_code.toLowerCase().includes(q) ||
        s.competition_name_english.toLowerCase().includes(q) ||
        s.competition_name_telugu.toLowerCase().includes(q) ||
        s.competition_code.toLowerCase().includes(q) ||
        s.venue_name.toLowerCase().includes(q) ||
        s.venue_code.toLowerCase().includes(q)
    );
  }

  // Sort chronologically by day then start time
  filtered.sort((a, b) => {
    if (a.event_day !== b.event_day) return a.event_day - b.event_day;
    return timeToMinutes(a.start_time) - timeToMinutes(b.start_time);
  });

  // Attach live computed counts from confirmed registrations & manual allocations
  const enriched = filtered.map((s) => {
    const manualAllocCount = participantAllocations.filter((a) => a.schedule_id === s.id).length;
    const compRegs = INITIAL_REGISTRATIONS.filter(
      (r) =>
        r.registration_status === "CONFIRMED" &&
        (r.competition_id === s.competition_id || r.competition_code === s.competition_code)
    );
    const liveHeadcount = compRegs.reduce((sum, r) => sum + (r.team?.members?.length || 1), 0);
    const liveIndCount = compRegs.filter((r) => r.participation_type === "INDIVIDUAL").length;
    const liveTeamCount = compRegs.filter((r) => r.participation_type === "GROUP").length;
    const effectiveTotal = Math.max(liveHeadcount, manualAllocCount);
    const teacherCount = scheduleTeacherAssignments.filter((sta) => sta.schedule_id === s.id).length;
    return {
      ...s,
      allocated_participants_count: effectiveTotal,
      registered_students_count: Math.max(liveIndCount, manualAllocCount),
      registered_teams_count: liveTeamCount,
      assigned_teachers_count: teacherCount,
      coordinators_count: teacherCount,
    };
  });

  const page = params.page || 1;
  const limit = params.limit || 50;
  const total = enriched.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const paginated = enriched.slice((page - 1) * limit, page * limit);

  return {
    schedules: paginated,
    total,
    page,
    limit,
    totalPages,
  };
}

export function getScheduleById(idOrCode: string): {
  schedule?: CompetitionSchedule;
  allocations: ParticipantAllocation[];
  teachers: ScheduleTeacherAssignment[];
  conflicts: ScheduleConflict[];
} {
  ensureInitialized();

  const schedule = schedules.find(
    (s) => s.id === idOrCode || s.schedule_code === idOrCode || s.slot_code === idOrCode
  );
  if (!schedule) {
    return { allocations: [], teachers: [], conflicts: [] };
  }

  let allocations = participantAllocations.filter((a) => a.schedule_id === schedule.id);
  const compRegs = INITIAL_REGISTRATIONS.filter(
    (r) =>
      r.registration_status === "CONFIRMED" &&
      (r.competition_id === schedule.competition_id || r.competition_code === schedule.competition_code)
  );
  if (allocations.length === 0 && compRegs.length > 0) {
    allocations = [...compRegs]
      .sort((a, b) =>
        (a.token_number || a.registration_code).localeCompare(
          b.token_number || b.registration_code,
          undefined,
          { numeric: true }
        )
      )
      .map((r, idx) => ({
        id: `alloc-live-${r.id}`,
        schedule_id: schedule.id,
        slot_code: schedule.slot_code,
        schedule_code: schedule.schedule_code,
        competition_code: schedule.competition_code,
        competition_name: schedule.competition_name_english,
        participant_type: (r.participation_type === "GROUP" ? "TEAM" : "INDIVIDUAL") as "INDIVIDUAL" | "TEAM",
        registration_id: r.id,
        registration_code: r.registration_code,
        student_id: r.students?.[0]?.student_id || null,
        student_name: r.team ? `${r.team.team_name} (${r.team.team_leader_name || "Lead"})` : r.students?.[0]?.student_name || "Participant",
        student_code: r.students?.[0]?.student_code,
        team_id: r.team?.id || null,
        team_name: r.team?.team_name,
        institution_name: r.institution_name,
        slot_number: idx + 1,
        allocation_status: "ALLOCATED" as const,
        allocated_at: r.registered_at,
      }));
  }
  allocations.sort((a, b) => a.slot_number - b.slot_number);

  const teachers = scheduleTeacherAssignments.filter((sta) => sta.schedule_id === schedule.id);

  const conflictCheck = detectScheduleConflicts({
    venue_id: schedule.venue_id,
    event_day: schedule.event_day,
    start_time: schedule.start_time,
    end_time: schedule.end_time,
    competition_id: schedule.competition_id,
    exclude_slot_id: schedule.id,
  });

  const liveIndCount = compRegs.filter((r) => r.participation_type === "INDIVIDUAL").length;
  const liveTeamCount = compRegs.filter((r) => r.participation_type === "GROUP").length;

  const enrichedSchedule: CompetitionSchedule = {
    ...schedule,
    allocated_participants_count: allocations.length,
    registered_students_count: compRegs.length > 0 ? liveIndCount : allocations.filter((a) => a.participant_type === "INDIVIDUAL").length,
    registered_teams_count: compRegs.length > 0 ? liveTeamCount : allocations.filter((a) => a.participant_type === "TEAM").length,
    assigned_teachers_count: teachers.length,
    coordinators_count: teachers.length,
  };

  return {
    schedule: enrichedSchedule,
    allocations,
    teachers,
    conflicts: conflictCheck.conflicts,
  };
}

export function createSchedule(
  input: CreateScheduleInput,
  actor: { id: string; name: string }
): {
  success: boolean;
  schedule?: CompetitionSchedule;
  error?: string;
} {
  ensureInitialized();

  // 1. Validate Competition
  const comp = getCompetitionById(input.competition_id).competition;
  if (!comp) {
    return { success: false, error: "Selected competition does not exist." };
  }

  // 2. Validate Venue existence and active status (CRITICAL RULE)
  const currentVenues = getVenues({ limit: 100 }).venues;
  const venue = currentVenues.find((v) => v.id === input.venue_id);
  if (!venue) {
    return {
      success: false,
      error: "Nonexistent venue reference rejected. Please select an active venue from Venue Management.",
    };
  }
  if (venue.venue_status === "INACTIVE") {
    return {
      success: false,
      error: "Inactive venues cannot be selected for new competition schedules.",
    };
  }

  // 3. Validate Time Interval
  const startMins = timeToMinutes(input.start_time);
  const endMins = timeToMinutes(input.end_time);

  if (endMins <= startMins) {
    return { success: false, error: "End time must be strictly later than start time." };
  }

  // 4. Run Rigorous Collision Detection
  const conflictResult = detectScheduleConflicts({
    venue_id: input.venue_id,
    event_day: input.event_day,
    start_time: input.start_time,
    end_time: input.end_time,
    competition_id: input.competition_id,
  });

  if (conflictResult.hasBlockingErrors) {
    const blockingError = conflictResult.conflicts.find((c) => c.severity === "ERROR");
    return {
      success: false,
      error:
        blockingError?.description ||
        "Venue scheduling conflict. This venue already has another competition scheduled during the selected time.",
    };
  }

  const duration = endMins - startMins;
  const buffer = input.buffer_minutes ?? 15;
  const scheduleCode = generateScheduleCode();
  const slotId = `sched-${scheduleCode.toLowerCase()}`;

  const eventDate =
    input.event_day === 1
      ? "2026-12-17"
      : input.event_day === 2
      ? "2026-12-18"
      : "2026-12-19";

  const newSchedule: CompetitionSchedule = {
    id: slotId,
    schedule_code: scheduleCode,
    slot_code: scheduleCode,
    competition_id: comp.id,
    competition_code: comp.competition_code,
    competition_name_english: comp.name_english,
    competition_name_telugu: comp.name_telugu,
    participation_format: comp.participation_format,
    venue_id: venue.id,
    venue_code: venue.venue_code,
    venue_name: venue.venue_name,
    venue_type: venue.venue_type,
    venue_location: venue.venue_location,
    event_day: input.event_day,
    event_date: eventDate,
    session: input.session || deriveSession(input.start_time),
    start_time: input.start_time,
    end_time: input.end_time,
    expected_duration_minutes: duration,
    buffer_minutes: buffer,
    reporting_time: computeReportingTime(input.start_time),
    registration_cutoff_time: computeCutoffTime(input.start_time),
    status: "SCHEDULED",
    schedule_notes: input.schedule_notes || input.stage_manager_notes || null,
    stage_manager_notes: input.stage_manager_notes || input.schedule_notes || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    created_by: actor.name,
    updated_by: actor.name,
  };

  schedules.unshift(newSchedule);

  // Auto-allocate existing registrations if available
  const existingRegs = INITIAL_REGISTRATIONS.filter(
    (r: any) =>
      (r.competition_id === comp.id || r.competition_code === comp.competition_code) &&
      r.registration_status === "CONFIRMED"
  );

  existingRegs.forEach((reg: any, idx: number) => {
    const isTeam = reg.registration_type === "GROUP";
    participantAllocations.push({
      id: `alloc-${slotId}-${idx + 1}`,
      schedule_id: slotId,
      schedule_code: scheduleCode,
      slot_code: scheduleCode,
      competition_code: comp.competition_code,
      competition_name: comp.name_english,
      registration_id: reg.id,
      registration_code: reg.registration_code,
      participant_type: isTeam ? "TEAM" : "INDIVIDUAL",
      student_id: !isTeam ? reg.student_id : null,
      student_name: !isTeam ? reg.student_name : undefined,
      student_code: !isTeam ? reg.student_code : undefined,
      team_id: isTeam ? reg.team_id : null,
      team_name: isTeam ? reg.team_name : undefined,
      team_code: isTeam ? reg.team_code : undefined,
      institution_name: reg.institution_name || "Kendriya Vidyalaya",
      slot_number: idx + 1,
      allocated_start_time: minutesToTime(startMins + idx * 15),
      allocation_status: "ALLOCATED",
      allocated_at: new Date().toISOString(),
    });
  });

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "create",
    module: "Event Management",
    record_id: newSchedule.id,
    description: `Created schedule ${newSchedule.schedule_code} for ${newSchedule.competition_name_english} at ${newSchedule.venue_name}`,
    created_at: new Date().toISOString(),
  });

  return { success: true, schedule: newSchedule };
}

export function updateSchedule(
  id: string,
  input: UpdateScheduleInput,
  actor: { id: string; name: string }
): {
  success: boolean;
  schedule?: CompetitionSchedule;
  error?: string;
} {
  ensureInitialized();

  const idx = schedules.findIndex((s) => s.id === id || s.schedule_code === id);
  if (idx === -1) {
    return { success: false, error: "Schedule slot not found." };
  }

  const existing = schedules[idx];
  const targetVenueId = input.venue_id || existing.venue_id;
  const targetDay = input.event_day || existing.event_day;
  const targetStart = input.start_time || existing.start_time;
  const targetEnd = input.end_time || existing.end_time;

  // Validate venue
  const currentVenues = getVenues({ limit: 100 }).venues;
  const venue = currentVenues.find((v) => v.id === targetVenueId);
  if (!venue) {
    return { success: false, error: "Referenced venue does not exist." };
  }

  // Validate times
  const startMins = timeToMinutes(targetStart);
  const endMins = timeToMinutes(targetEnd);
  if (endMins <= startMins) {
    return { success: false, error: "End time must be strictly later than start time." };
  }

  // Collision check excluding self
  const conflictResult = detectScheduleConflicts({
    venue_id: targetVenueId,
    event_day: targetDay,
    start_time: targetStart,
    end_time: targetEnd,
    competition_id: existing.competition_id,
    exclude_slot_id: existing.id,
  });

  if (conflictResult.hasBlockingErrors) {
    const err = conflictResult.conflicts.find((c) => c.severity === "ERROR");
    return {
      success: false,
      error:
        err?.description ||
        "Venue scheduling conflict. This venue already has another competition scheduled during the selected time.",
    };
  }

  const prevValues = {
    event_day: existing.event_day,
    venue_id: existing.venue_id,
    venue_name: existing.venue_name,
    start_time: existing.start_time,
    end_time: existing.end_time,
    status: existing.status,
  };

  const updated: CompetitionSchedule = {
    ...existing,
    venue_id: venue.id,
    venue_code: venue.venue_code,
    venue_name: venue.venue_name,
    venue_type: venue.venue_type,
    venue_location: venue.venue_location,
    event_day: targetDay,
    event_date: targetDay === 1 ? "2026-12-17" : targetDay === 2 ? "2026-12-18" : "2026-12-19",
    start_time: targetStart,
    end_time: targetEnd,
    expected_duration_minutes: endMins - startMins,
    buffer_minutes: input.buffer_minutes ?? existing.buffer_minutes,
    reporting_time: computeReportingTime(targetStart),
    registration_cutoff_time: computeCutoffTime(targetStart),
    session: input.session || deriveSession(targetStart),
    status: input.status || existing.status,
    schedule_notes: input.schedule_notes !== undefined ? input.schedule_notes : existing.schedule_notes,
    stage_manager_notes:
      input.stage_manager_notes !== undefined ? input.stage_manager_notes : existing.stage_manager_notes,
    updated_at: new Date().toISOString(),
    updated_by: actor.name,
  };

  schedules[idx] = updated;

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "edit",
    module: "Event Management",
    record_id: updated.id,
    description: `Updated schedule ${updated.schedule_code} details`,
    created_at: new Date().toISOString(),
  });

  return { success: true, schedule: updated };
}

export function rescheduleSchedule(
  id: string,
  input: RescheduleInput,
  actor: { id: string; name: string }
): {
  success: boolean;
  schedule?: CompetitionSchedule;
  error?: string;
} {
  ensureInitialized();

  const idx = schedules.findIndex((s) => s.id === id || s.schedule_code === id);
  if (idx === -1) {
    return { success: false, error: "Schedule slot not found." };
  }

  const existing = schedules[idx];

  // Validate venue
  const currentVenues = getVenues({ limit: 100 }).venues;
  const venue = currentVenues.find((v) => v.id === input.venue_id);
  if (!venue) {
    return { success: false, error: "Referenced venue does not exist." };
  }

  // Validate time
  const startMins = timeToMinutes(input.start_time);
  const endMins = timeToMinutes(input.end_time);
  if (endMins <= startMins) {
    return { success: false, error: "End time must be later than start time." };
  }

  // Collision check excluding self
  const conflictResult = detectScheduleConflicts({
    venue_id: input.venue_id,
    event_day: input.event_day,
    start_time: input.start_time,
    end_time: input.end_time,
    competition_id: existing.competition_id,
    exclude_slot_id: existing.id,
  });

  if (conflictResult.hasBlockingErrors) {
    const err = conflictResult.conflicts.find((c) => c.severity === "ERROR");
    return {
      success: false,
      error:
        err?.description ||
        "Venue scheduling conflict. This venue already has another competition scheduled during the selected time.",
    };
  }

  const previousRecord = {
    event_day: existing.event_day,
    venue_id: existing.venue_id,
    venue_name: existing.venue_name,
    start_time: existing.start_time,
    end_time: existing.end_time,
  };

  const rescheduled: CompetitionSchedule = {
    ...existing,
    event_day: input.event_day,
    event_date: input.event_day === 1 ? "2026-12-17" : input.event_day === 2 ? "2026-12-18" : "2026-12-19",
    venue_id: venue.id,
    venue_code: venue.venue_code,
    venue_name: venue.venue_name,
    venue_type: venue.venue_type,
    venue_location: venue.venue_location,
    start_time: input.start_time,
    end_time: input.end_time,
    expected_duration_minutes: endMins - startMins,
    reporting_time: computeReportingTime(input.start_time),
    registration_cutoff_time: computeCutoffTime(input.start_time),
    session: deriveSession(input.start_time),
    status: "RESCHEDULED",
    reschedule_reason: input.reschedule_reason,
    updated_at: new Date().toISOString(),
    updated_by: actor.name,
  };

  schedules[idx] = rescheduled;

  // IMPORTANT: Rescheduling preserves all existing participant registrations and IDs!
  // Re-adjust estimated start times
  participantAllocations.forEach((a, idx) => {
    if (a.schedule_id === rescheduled.id) {
      participantAllocations[idx] = {
        ...a,
        allocated_start_time: minutesToTime(startMins + (a.slot_number - 1) * 15),
      };
    }
  });

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "edit",
    module: "Event Management",
    record_id: rescheduled.id,
    description: `Rescheduled ${rescheduled.schedule_code} (${rescheduled.competition_name_english}) to Day ${rescheduled.event_day} at ${rescheduled.venue_name} (${rescheduled.start_time} - ${rescheduled.end_time}). Reason: ${input.reschedule_reason}`,
    created_at: new Date().toISOString(),
  });

  return { success: true, schedule: rescheduled };
}

export function deleteSchedule(
  id: string,
  actor: { id: string; name: string }
): {
  success: boolean;
  error?: string;
} {
  ensureInitialized();

  const idx = schedules.findIndex((s) => s.id === id || s.schedule_code === id);
  if (idx === -1) {
    return { success: false, error: "Schedule slot not found." };
  }

  const existing = schedules[idx];
  // Mark as CANCELLED to preserve historical records
  existing.status = "CANCELLED";
  existing.updated_at = new Date().toISOString();
  existing.updated_by = actor.name;

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "edit",
    module: "Event Management",
    record_id: existing.id,
    description: `Cancelled schedule slot ${existing.schedule_code} (${existing.competition_name_english}) at ${existing.venue_name}`,
    created_at: new Date().toISOString(),
  });

  return { success: true };
}

// ==========================================
// 4. TIMELINE & TIMETABLE MATRIX BUILDERS
// ==========================================
export function getTimelineMatrixData(eventDay: 1 | 2 | 3 = 1): TimelineMatrixData {
  ensureInitialized();

  const currentVenues = getVenues({ limit: 100 }).venues;
  const dayConfig = EVENT_DAYS_LIST.find((d) => d.day_number === eventDay) || EVENT_DAYS_LIST[0];

  const columns = currentVenues.map((v) => {
    const venueSlots = schedules.filter(
      (s) => s.venue_id === v.id && s.event_day === eventDay && s.status !== "CANCELLED"
    );
    venueSlots.sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));

    const enrichedSlots = venueSlots.map((s) => {
      const manualCount = participantAllocations.filter((a) => a.schedule_id === s.id).length;
      const compRegs = INITIAL_REGISTRATIONS.filter(
        (r) =>
          r.registration_status === "CONFIRMED" &&
          (r.competition_id === s.competition_id || r.competition_code === s.competition_code)
      );
      const liveCount = compRegs.reduce((sum, r) => sum + (r.team?.members?.length || 1), 0);
      return {
        ...s,
        allocated_participants_count: Math.max(liveCount, manualCount),
      };
    });

    return {
      venue: {
        id: v.id,
        venue_code: v.venue_code,
        venue_name: v.venue_name,
        venue_type: v.venue_type,
        venue_location: v.venue_location,
      },
      slots: enrichedSlots,
    };
  });

  const totalSlots = columns.reduce((acc, col) => acc + col.slots.length, 0);

  return {
    event_day: eventDay,
    formatted_date: dayConfig.formatted_date,
    venues: columns,
    total_slots: totalSlots,
    total_venues: columns.length,
  };
}

// ==========================================
// 5. PARTICIPANT STAGE ALLOCATIONS
// ==========================================
export function getParticipantAllocations(params: {
  schedule_id?: string;
  competition_id?: string;
  query?: string;
}): ParticipantAllocation[] {
  ensureInitialized();

  let list = [...participantAllocations];

  if (params.schedule_id && params.schedule_id !== "ALL") {
    list = list.filter(
      (a) => a.schedule_id === params.schedule_id || a.schedule_code === params.schedule_id
    );
  }

  if (params.competition_id && params.competition_id !== "ALL") {
    list = list.filter((a) => a.competition_code === params.competition_id);
  }

  if (params.query && params.query.trim()) {
    const q = params.query.toLowerCase().trim();
    list = list.filter(
      (a) =>
        a.registration_code.toLowerCase().includes(q) ||
        (a.student_name && a.student_name.toLowerCase().includes(q)) ||
        (a.team_name && a.team_name.toLowerCase().includes(q)) ||
        a.institution_name.toLowerCase().includes(q)
    );
  }

  list.sort((a, b) => a.slot_number - b.slot_number);
  return list;
}

export function reorderAllocation(
  allocationId: string,
  direction: "UP" | "DOWN",
  actor: { id: string; name: string }
): {
  success: boolean;
  allocations: ParticipantAllocation[];
} {
  ensureInitialized();

  const idx = participantAllocations.findIndex((a) => a.id === allocationId);
  if (idx === -1) {
    return { success: false, allocations: participantAllocations };
  }

  const target = participantAllocations[idx];
  const group = participantAllocations.filter((a) => a.schedule_id === target.schedule_id);
  group.sort((a, b) => a.slot_number - b.slot_number);

  const groupIdx = group.findIndex((a) => a.id === allocationId);
  if (direction === "UP" && groupIdx > 0) {
    const swapWith = group[groupIdx - 1];
    const tempNum = target.slot_number;
    target.slot_number = swapWith.slot_number;
    swapWith.slot_number = tempNum;
  } else if (direction === "DOWN" && groupIdx < group.length - 1) {
    const swapWith = group[groupIdx + 1];
    const tempNum = target.slot_number;
    target.slot_number = swapWith.slot_number;
    swapWith.slot_number = tempNum;
  }

  return {
    success: true,
    allocations: getParticipantAllocations({ schedule_id: target.schedule_id }),
  };
}

// ==========================================
// 6. TEACHER SCHEDULE INTEGRATION
// ==========================================
export function getScheduleTeachers(scheduleId: string): ScheduleTeacherAssignment[] {
  ensureInitialized();
  return scheduleTeacherAssignments.filter((sta) => sta.schedule_id === scheduleId);
}

export function assignTeacherToSchedule(
  input: {
    schedule_id: string;
    teacher_id: string;
    assignment_type: ScheduleTeacherAssignment["assignment_type"];
  },
  actor: { id: string; name: string }
): {
  success: boolean;
  assignment?: ScheduleTeacherAssignment;
  error?: string;
} {
  ensureInitialized();

  const schedule = schedules.find((s) => s.id === input.schedule_id || s.schedule_code === input.schedule_id);
  if (!schedule) {
    return { success: false, error: "Schedule not found." };
  }

  const teacher = INITIAL_TEACHERS.find((t) => t.id === input.teacher_id);
  if (!teacher) {
    return { success: false, error: "Teacher not found." };
  }

  // Prevent duplicate active assignment
  const exists = scheduleTeacherAssignments.some(
    (sta) => sta.schedule_id === schedule.id && sta.teacher_id === teacher.id
  );
  if (exists) {
    return { success: false, error: "This faculty member is already assigned to this schedule." };
  }

  const newAssignment: ScheduleTeacherAssignment = {
    id: `sta-${schedule.id}-${teacher.id}-${Date.now()}`,
    schedule_id: schedule.id,
    schedule_code: schedule.schedule_code,
    teacher_id: teacher.id,
    teacher_code: teacher.teacher_code,
    teacher_name: teacher.teacher_name,
    institution_name: teacher.institution_name,
    phone_number: teacher.contact_number,
    assignment_type: input.assignment_type,
    assigned_by: actor.name,
    assigned_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  };

  scheduleTeacherAssignments.push(newAssignment);

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "create",
    module: "Event Management",
    record_id: schedule.id,
    description: `Assigned faculty coordinator ${teacher.teacher_name} to schedule ${schedule.schedule_code} as ${input.assignment_type}`,
    created_at: new Date().toISOString(),
  });

  return { success: true, assignment: newAssignment };
}

export function removeTeacherFromSchedule(
  assignmentId: string,
  actor: { id: string; name: string }
): {
  success: boolean;
  error?: string;
} {
  ensureInitialized();

  const idx = scheduleTeacherAssignments.findIndex((sta) => sta.id === assignmentId);
  if (idx === -1) {
    return { success: false, error: "Teacher assignment not found." };
  }

  const removed = scheduleTeacherAssignments.splice(idx, 1)[0];

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "delete",
    module: "Event Management",
    record_id: removed.schedule_id,
    description: `Removed teacher assignment (${removed.teacher_name}) from schedule ${removed.schedule_code}`,
    created_at: new Date().toISOString(),
  });

  return { success: true };
}

// ==========================================
// 7. SCHEDULE REPORTS & ANALYTICS
// ==========================================
export function getScheduleReportsData(): ScheduleReportsSummary {
  ensureInitialized();

  const currentVenues = getVenues({ limit: 100 }).venues;
  const activeSchedules = schedules.filter((s) => s.status !== "CANCELLED");

  const day1 = activeSchedules.filter((s) => s.event_day === 1).length;
  const day2 = activeSchedules.filter((s) => s.event_day === 2).length;
  const day3 = activeSchedules.filter((s) => s.event_day === 3).length;

  const scheduledCompIds = new Set(activeSchedules.map((s) => s.competition_id));
  const unscheduled = INITIAL_COMPETITIONS_CATALOG.filter((c) => !scheduledCompIds.has(c.id)).length;

  const venueUtilization = currentVenues.map((v) => {
    const vSlots = activeSchedules.filter((s) => s.venue_id === v.id);
    const totalMins = vSlots.reduce((acc, s) => acc + s.expected_duration_minutes, 0);
    return {
      venue_code: v.venue_code,
      venue_name: v.venue_name,
      sessions_count: vSlots.length,
      total_hours: Number((totalMins / 60).toFixed(1)),
    };
  });

  const liveAllocatedTotal = INITIAL_REGISTRATIONS.filter(
    (r) => r.registration_status === "CONFIRMED"
  ).reduce((sum, r) => sum + (r.team?.members?.length || 1), 0);

  return {
    total_scheduled_sessions: activeSchedules.length,
    day1_sessions_count: day1,
    day2_sessions_count: day2,
    day3_sessions_count: day3,
    active_venues_count: currentVenues.length,
    venue_utilization: venueUtilization,
    unscheduled_competitions_count: unscheduled,
    cancelled_schedules_count: schedules.filter((s) => s.status === "CANCELLED").length,
    rescheduled_schedules_count: schedules.filter((s) => s.status === "RESCHEDULED").length,
    individual_schedules_count: activeSchedules.filter((s) => s.participation_format === "INDIVIDUAL").length,
    group_schedules_count: activeSchedules.filter((s) => s.participation_format === "GROUP").length,
    total_participants_allocated: Math.max(liveAllocatedTotal, participantAllocations.length),
  };
}

export function getSchedulesSnapshot() {
  ensureInitialized();
  return {
    schedules: [...schedStore.schedules],
    participantAllocations: [...schedStore.participantAllocations],
    scheduleTeacherAssignments: [...schedStore.scheduleTeacherAssignments],
    scheduleCounter: schedStore.scheduleCounter,
  };
}

export function hydrateSchedulesSnapshot(snap: {
  schedules?: CompetitionSchedule[];
  participantAllocations?: ParticipantAllocation[];
  scheduleTeacherAssignments?: ScheduleTeacherAssignment[];
  scheduleCounter?: number;
}) {
  if (Array.isArray(snap.schedules) && snap.schedules.length > 0) {
    schedStore.schedules.splice(0, schedStore.schedules.length, ...snap.schedules);
  }
  if (Array.isArray(snap.participantAllocations)) {
    schedStore.participantAllocations.splice(0, schedStore.participantAllocations.length, ...snap.participantAllocations);
  }
  if (Array.isArray(snap.scheduleTeacherAssignments)) {
    schedStore.scheduleTeacherAssignments.splice(0, schedStore.scheduleTeacherAssignments.length, ...snap.scheduleTeacherAssignments);
  }
  if (typeof snap.scheduleCounter === "number" && snap.scheduleCounter > schedStore.scheduleCounter) {
    schedStore.scheduleCounter = snap.scheduleCounter;
  }
}
