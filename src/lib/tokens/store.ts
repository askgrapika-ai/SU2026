import { EVENT_DAYS_LIST } from "@/lib/schedules/store";
import { COMPETITION_TOKEN_PREFIXES, COMPETITION_TOKEN_COUNTER_FLOORS } from "@/lib/constants";
import {
  ensureCompetitionTokenCounterAtLeast,
  getRegistrationsSnapshot,
} from "@/lib/registrations/store";
import { getCompetitionsSnapshot } from "@/lib/competitions/store";
import { TokenAssignmentEvent, TokenInventoryRecord, TokenManagementSettings, TokenPrintEvent } from "@/types/token-management";

export interface TokenStateSnapshot {
  tokens: TokenInventoryRecord[];
  assignmentHistory: TokenAssignmentEvent[];
  printHistory: TokenPrintEvent[];
  settings: TokenManagementSettings;
}

interface GlobalTokenStore extends TokenStateSnapshot {
  transactionQueue: Promise<void>;
}

const DEFAULT_TOKEN_SETTINGS: TokenManagementSettings = {
  paperWidth: 80,
  textSize: 9,
  tokenNumberSize: 38,
  ticketSpacing: 2,
  showVenue: true,
  showOrganizer: true,
  competitionLanguage: "both",
};

const globalTokenStore = globalThis as unknown as {
  __BSU_TOKEN_STORE__?: GlobalTokenStore;
};

if (!globalTokenStore.__BSU_TOKEN_STORE__) {
  globalTokenStore.__BSU_TOKEN_STORE__ = {
    tokens: [],
    assignmentHistory: [],
    printHistory: [],
    settings: { ...DEFAULT_TOKEN_SETTINGS },
    transactionQueue: Promise.resolve(),
  };
}

const tokenStore = globalTokenStore.__BSU_TOKEN_STORE__!;

export function getTokenStateSnapshot(): TokenStateSnapshot {
  return {
    tokens: [...tokenStore.tokens],
    assignmentHistory: [...tokenStore.assignmentHistory],
    printHistory: [...tokenStore.printHistory],
    settings: { ...tokenStore.settings },
  };
}

export function hydrateTokenStateSnapshot(snapshot: Partial<TokenStateSnapshot>): void {
  if (Array.isArray(snapshot.tokens)) tokenStore.tokens.splice(0, tokenStore.tokens.length, ...snapshot.tokens);
  if (Array.isArray(snapshot.assignmentHistory)) {
    tokenStore.assignmentHistory.splice(0, tokenStore.assignmentHistory.length, ...snapshot.assignmentHistory);
  }
  if (Array.isArray(snapshot.printHistory)) {
    tokenStore.printHistory.splice(0, tokenStore.printHistory.length, ...snapshot.printHistory);
  }
  if (snapshot.settings) tokenStore.settings = { ...DEFAULT_TOKEN_SETTINGS, ...snapshot.settings };
}

export function runTokenStoreTransaction<T>(operation: () => T | Promise<T>): Promise<T> {
  const pending = tokenStore.transactionQueue.then(operation);
  tokenStore.transactionQueue = pending.then(() => undefined, () => undefined);
  return pending;
}

export function ensureAssignedTokensInLocalStore(): TokenInventoryRecord[] {
  const registrations = getRegistrationsSnapshot().registrations;
  const competitions = getCompetitionsSnapshot();
  const competitionsById = new Map(competitions.competitions.map((item) => [item.id, item]));
  const competitionsByCode = new Map(competitions.competitions.map((item) => [item.competition_code, item]));
  const seen = new Set(tokenStore.tokens.map((token) => `${token.competitionCode}:${token.tokenNumber}`));

  for (const registration of registrations) {
    const tokenNumber = registration.token_number?.trim();
    if (!tokenNumber) continue;
    const key = `${registration.competition_code}:${tokenNumber}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const competition =
      competitionsById.get(registration.competition_id) ||
      competitionsByCode.get(registration.competition_code);
    tokenStore.tokens.push({
      tokenId: `legacy:${registration.id}:${tokenNumber}`,
      tokenNumber,
      competitionCode: registration.competition_code,
      competitionNameEnglish: competition?.name_english || registration.competition_name_english,
      competitionNameTelugu: competition?.name_telugu || registration.competition_name_telugu,
      categoryId: registration.category_id,
      categoryName: registration.category_name,
      eventDay: registration.event_day,
      eventDate:
        EVENT_DAYS_LIST.find((item) => item.day_number === registration.event_day)?.formatted_date ||
        `Day ${registration.event_day}`,
      venueName: registration.venue_name || "",
      registrationId: registration.id,
      registrationCode: registration.registration_code,
      participants: registration.students.map((student) => ({
        studentId: student.student_id,
        studentCode: student.student_code,
        participantName: student.student_name,
        institutionName: student.institution_name,
      })),
      status: "ASSIGNED",
      generatedBy: registration.registered_by_name || "Existing registration",
      generatedAt: registration.registered_at,
      assignedBy: registration.registered_by_name || "Existing registration",
      assignedAt: registration.registered_at,
    });
  }

  return tokenStore.tokens;
}

export function createLocalTokens(input: {
  competitionCode: string;
  categoryId: string;
  categoryName: string;
  eventDay: number;
  venueName: string;
  count: number;
  actorId: string;
  actorName: string;
}): TokenInventoryRecord[] {
  const prefix = COMPETITION_TOKEN_PREFIXES[input.competitionCode];
  if (!prefix) throw new Error("Competition has no configured existing token prefix.");
  if (!Number.isInteger(input.count) || input.count < 1 || input.count > 1000) {
    throw new Error("Token generation count must be between 1 and 1000.");
  }

  const existing = tokenStore.tokens.filter((token) => token.competitionCode === input.competitionCode);
  const existingMaximum = existing.reduce((max, token) => {
    const suffix = Number(token.tokenNumber.match(/(\d+)$/)?.[1] || 0);
    return Math.max(max, suffix);
  }, 0);
  const maximum = Math.max(
    existingMaximum,
    COMPETITION_TOKEN_COUNTER_FLOORS[input.competitionCode] || 0
  );
  const competition = getCompetitionsSnapshot().competitions.find(
    (item) => item.competition_code === input.competitionCode
  );
  const generatedAt = new Date().toISOString();
  const generated: TokenInventoryRecord[] = [];

  for (let index = 1; index <= input.count; index += 1) {
    const tokenNumber = `${prefix}-${String(maximum + index).padStart(2, "0")}`;
    if (tokenStore.tokens.some((token) => token.tokenNumber === tokenNumber)) {
      throw new Error(`Token number ${tokenNumber} already exists; no tokens were generated.`);
    }
    generated.push({
      tokenId: `local-token:${input.competitionCode}:${tokenNumber}`,
      tokenNumber,
      competitionCode: input.competitionCode,
      competitionNameEnglish: competition?.name_english || input.competitionCode,
      competitionNameTelugu: competition?.name_telugu || "",
      categoryId: input.categoryId,
      categoryName: input.categoryName,
      eventDay: input.eventDay,
      eventDate: EVENT_DAYS_LIST.find((day) => day.day_number === input.eventDay)?.formatted_date || "",
      venueName: input.venueName,
      registrationId: null,
      registrationCode: null,
      participants: [],
      status: "AVAILABLE",
      generatedBy: `${input.actorName} (${input.actorId})`,
      generatedAt,
      assignedBy: null,
      assignedAt: null,
    });
  }
  tokenStore.tokens.push(...generated);
  for (const token of generated) {
    ensureCompetitionTokenCounterAtLeast(input.competitionCode, token.tokenNumber);
  }
  return generated;
}

export function appendTokenAssignmentEvent(event: TokenAssignmentEvent): void {
  tokenStore.assignmentHistory.unshift(event);
}

export function appendTokenPrintEvent(event: TokenPrintEvent): void {
  tokenStore.printHistory.unshift(event);
}

export function updateLocalTokenSettings(settings: TokenManagementSettings): void {
  tokenStore.settings = { ...settings };
}

export const DEFAULT_TOKEN_PRINT_SETTINGS = DEFAULT_TOKEN_SETTINGS;
