"use server";

import { randomUUID } from "crypto";
import { ensureAppStateHydrated, persistAppState } from "@/lib/persistence/state-sync";
import { getPersistenceMode } from "@/lib/persistence/cloud-store";
import { getTokenAdminClient } from "@/lib/tokens/database";
import {
  getRegistrationsSnapshot,
  getRegistrationById,
  ensureCompetitionTokenCounterAtLeast,
  setRegistrationTokenNumber,
} from "@/lib/registrations/store";
import { getCompetitionsSnapshot } from "@/lib/competitions/store";
import { INITIAL_CATEGORIES } from "@/lib/students/store";
import { EVENT_DAYS_LIST } from "@/lib/schedules/store";
import { getCurrentUser } from "@/lib/auth/server";
import { hasTokenPermission } from "@/lib/tokens/access";
import {
  appendTokenAssignmentEvent,
  appendTokenPrintEvent,
  createLocalTokens,
  DEFAULT_TOKEN_PRINT_SETTINGS,
  ensureAssignedTokensInLocalStore,
  getTokenStateSnapshot,
  runTokenStoreTransaction,
  updateLocalTokenSettings,
} from "@/lib/tokens/store";
import {
  TokenAssignmentEvent,
  TokenInventoryRecord,
  TokenManagementData,
  TokenManagementRegistration,
  TokenManagementSettings,
  TokenPrintEvent,
} from "@/types/token-management";

type OperationResult =
  | { success: true; message: string }
  | { success: false; error: string };

function failure(error: unknown, fallback: string): { success: false; error: string } {
  console.error(fallback, error);
  return {
    success: false,
    error: error instanceof Error ? error.message : fallback,
  };
}

async function authorize(action: "view" | "create" | "assign" | "reassign" | "void" | "configure" | "print") {
  const user = await getCurrentUser();
  if (!hasTokenPermission(user, action)) {
    throw new Error("You are not authorized to perform this token-management action.");
  }
  if (getPersistenceMode() === "EPHEMERAL_MEMORY" && action !== "view") {
    throw new Error("Token changes require a configured persistent application database.");
  }
  await ensureAppStateHydrated();
  return user!;
}

function getLocalRegistrations(): TokenManagementRegistration[] {
  const competitions = getCompetitionsSnapshot();
  const byId = new Map(competitions.competitions.map((item) => [item.id, item]));
  const byCode = new Map(
    competitions.competitions.map((item) => [item.competition_code, item])
  );
  return getRegistrationsSnapshot().registrations.map((registration) => {
    const competition =
      byId.get(registration.competition_id) || byCode.get(registration.competition_code);
    return {
      registrationId: registration.id,
      registrationCode: registration.registration_code,
      competitionId: registration.competition_id,
      competitionCode: registration.competition_code,
      competitionNameEnglish:
        competition?.name_english || registration.competition_name_english,
      competitionNameTelugu: competition?.name_telugu || registration.competition_name_telugu,
      categoryId: registration.category_id,
      categoryName: registration.category_name,
      eventDay: registration.event_day,
      venueName: registration.venue_name || "",
      tokenNumber: registration.token_number || null,
      status: registration.registration_status === "CANCELLED" ? "CANCELLED" : "CONFIRMED",
      participants: (registration.students || []).map((student) => ({
        studentId: student.student_id,
        studentCode: student.student_code,
        participantName: student.student_name,
        institutionName: student.institution_name,
      })),
    };
  });
}

function buildDashboard(
  registrations: TokenManagementRegistration[],
  tokens: TokenInventoryRecord[],
  printRequests: number
): TokenManagementData["dashboard"] {
  const eligible = registrations.filter((item) => item.status === "CONFIRMED");
  const groups = new Map<string, TokenInventoryRecord[]>();
  const eligibleGroups = new Map<string, TokenManagementRegistration[]>();

  for (const token of tokens) {
    const key = `${token.competitionCode}\u0000${token.categoryName}`;
    groups.set(key, [...(groups.get(key) || []), token]);
  }
  for (const registration of eligible) {
    const key = `${registration.competitionCode}\u0000${registration.categoryName}`;
    eligibleGroups.set(key, [...(eligibleGroups.get(key) || []), registration]);
  }

  const keys = new Set([...groups.keys(), ...eligibleGroups.keys()]);
  const byCompetition = Array.from(keys, (key) => {
    const [competitionCode, categoryName] = key.split("\u0000");
    const groupTokens = groups.get(key) || [];
    const groupRegistrations = eligibleGroups.get(key) || [];
    const competition = getCompetitionsSnapshot().competitions.find(
      (item) => item.competition_code === competitionCode
    );
    const generated = groupTokens.length;
    const assigned = groupTokens.filter((item) => item.status === "ASSIGNED").length;
    const available = groupTokens.filter((item) => item.status === "AVAILABLE").length;
    const pending = groupRegistrations.filter((item) => !item.tokenNumber).length;
    return {
      competitionCode,
      competitionNameEnglish: competition?.name_english || groupTokens[0]?.competitionNameEnglish || competitionCode,
      competitionNameTelugu: competition?.name_telugu || groupTokens[0]?.competitionNameTelugu || "",
      eventDay: competition?.event_day || groupRegistrations[0]?.eventDay || groupTokens[0]?.eventDay || 1,
      categoryName,
      eligibleRegistrations: groupRegistrations.length,
      tokensGenerated: generated,
      tokensAssigned: assigned,
      tokensAvailable: available,
      registrationsWithoutTokens: pending,
      pendingAssignments: pending,
    };
  }).sort((a, b) => a.competitionCode.localeCompare(b.competitionCode) || a.categoryName.localeCompare(b.categoryName));

  const byCategoryMap = new Map<string, TokenManagementData["dashboard"]["byCategory"][number]>();
  for (const row of byCompetition) {
    const current = byCategoryMap.get(row.categoryName) || {
      categoryName: row.categoryName,
      eligibleRegistrations: 0,
      tokensGenerated: 0,
      tokensAssigned: 0,
      tokensAvailable: 0,
      registrationsWithoutTokens: 0,
    };
    current.eligibleRegistrations += row.eligibleRegistrations;
    current.tokensGenerated += row.tokensGenerated;
    current.tokensAssigned += row.tokensAssigned;
    current.tokensAvailable += row.tokensAvailable;
    current.registrationsWithoutTokens += row.registrationsWithoutTokens;
    byCategoryMap.set(row.categoryName, current);
  }

  const byDay = [1, 2, 3].map((eventDay) => {
    const dayTokens = tokens.filter((item) => item.eventDay === eventDay);
    return {
      eventDay,
      generated: dayTokens.length,
      assigned: dayTokens.filter((item) => item.status === "ASSIGNED").length,
      available: dayTokens.filter((item) => item.status === "AVAILABLE").length,
      pending: eligible.filter((item) => item.eventDay === eventDay && !item.tokenNumber).length,
    };
  });

  return {
    totalEligibleRegistrations: eligible.length,
    totalTokensGenerated: tokens.length,
    totalTokensAssigned: tokens.filter((item) => item.status === "ASSIGNED").length,
    availableTokens: tokens.filter((item) => item.status === "AVAILABLE").length,
    registrationsWithoutTokens: eligible.filter((item) => !item.tokenNumber).length,
    voidedTokens: tokens.filter((item) => item.status === "VOID").length,
    printRequests,
    byCategory: Array.from(byCategoryMap.values()).sort((a, b) => a.categoryName.localeCompare(b.categoryName)),
    byCompetition,
    byDay,
  };
}

function getTokenOptions() {
  const competitionSnapshot = getCompetitionsSnapshot();
  const categories = INITIAL_CATEGORIES.map((category) => ({
    id: category.id,
    name: category.category_name,
  }));
  return {
    categories,
    venues: competitionSnapshot.venues.map((venue) => ({
      id: venue.id,
      name: venue.venue_name,
    })),
    competitions: competitionSnapshot.competitions.map((competition) => ({
      id: competition.id,
      code: competition.competition_code,
      nameEnglish: competition.name_english,
      nameTelugu: competition.name_telugu,
      eventDay: competition.event_day,
      venueName:
        competitionSnapshot.venues.find((venue) => venue.id === competition.venue_id)?.venue_name || "",
      eligibleCategories: competition.eligible_categories.map((name) => ({
        id: categories.find((category) => category.name === name)?.id || name,
        name,
      })),
    })),
  };
}

function throwDatabaseError(error: { message?: string } | null, operation: string): void {
  if (error) throw new Error(`${operation}: ${error.message || "Database request failed."}`);
}

function splitIntoBatches<T>(values: T[], size: number): T[][] {
  const batches: T[][] = [];
  for (let index = 0; index < values.length; index += size) {
    batches.push(values.slice(index, index + size));
  }
  return batches;
}

function getSnapshotParticipants(snapshot: Record<string, unknown> | null | undefined) {
  const rawStudents = Array.isArray(snapshot?.students) ? snapshot.students : [];
  const participants = rawStudents.map((item) => {
    const student = item as Record<string, unknown>;
    return {
      studentId: String(student.student_id || student.studentId || ""),
      studentCode: String(student.student_code || student.studentCode || ""),
      participantName: String(student.student_name || student.participantName || ""),
      institutionName: String(student.institution_name || student.institutionName || ""),
    };
  }).filter((participant) => participant.participantName);
  const names = new Set(participants.map((item) => item.participantName.trim().toLocaleLowerCase()));
  const teamNames = Array.isArray(snapshot?.team_member_names)
    ? snapshot.team_member_names
    : [];
  for (const rawName of teamNames) {
    if (typeof rawName !== "string") continue;
    const name = rawName.trim();
    const key = name.toLocaleLowerCase();
    if (!name || names.has(key)) continue;
    names.add(key);
    participants.push({
      studentId: "",
      studentCode: "",
      participantName: name,
      institutionName: String(snapshot?.institution_name || ""),
    });
  }
  return participants;
}

async function getCloudTokenManagementData(user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>) {
  const client = getTokenAdminClient();
  const [inventoryResponse, assignmentsResponse, historyResponse, jobsResponse, itemsResponse, settingsResponse] =
    await Promise.all([
      client.from("token_inventory").select("*").order("token_number"),
      client.from("token_active_assignments").select("*").order("assigned_at", { ascending: false }),
      client.from("token_assignment_history").select("*").order("occurred_at", { ascending: false }).limit(2000),
      client.from("token_print_jobs").select("*").order("requested_at", { ascending: false }).limit(2000),
      client.from("token_print_job_items").select("*").order("item_number"),
      client.from("token_settings").select("settings").eq("user_id", "global").maybeSingle(),
    ]);
  throwDatabaseError(inventoryResponse.error, "Loading token inventory failed");
  throwDatabaseError(assignmentsResponse.error, "Loading token assignments failed");
  throwDatabaseError(historyResponse.error, "Loading token history failed");
  throwDatabaseError(jobsResponse.error, "Loading print requests failed");
  throwDatabaseError(itemsResponse.error, "Loading printed items failed");
  throwDatabaseError(settingsResponse.error, "Loading token settings failed");

  const inventory = inventoryResponse.data || [];
  const assignments = assignmentsResponse.data || [];
  const activeByTokenId = new Map(assignments.map((item) => [item.token_id, item]));
  const activeByRegistration = new Map(assignments.map((item) => [item.registration_id, item]));
  const history = historyResponse.data || [];
  const jobsById = new Map((jobsResponse.data || []).map((item) => [item.id, item]));
  const items = itemsResponse.data || [];
  const competitionSnapshot = getCompetitionsSnapshot();
  const options = getTokenOptions();
  const registrations = getLocalRegistrations().map((registration) => {
    const assignment = activeByRegistration.get(registration.registrationId);
    return {
      ...registration,
      tokenNumber: assignment?.token_number || registration.tokenNumber,
    };
  });

  const tokens: TokenInventoryRecord[] = inventory.map((row) => {
    const assignment = activeByTokenId.get(row.token_id);
    const competition = competitionSnapshot.competitions.find(
      (item) => item.competition_code === row.competition_code
    );
    const matchingHistory = history.filter((event) => event.token_id === row.token_id);
    const assignedHistory = matchingHistory.find(
      (event) => event.action === "ASSIGNED" || event.action === "REASSIGNED"
    );
    const snapshot = assignment?.participant_snapshot as Record<string, unknown> | undefined;
    return {
      tokenId: String(row.token_id),
      tokenNumber: String(row.token_number),
      competitionCode: String(row.competition_code),
      competitionNameEnglish: competition?.name_english || String(row.competition_code),
      competitionNameTelugu: competition?.name_telugu || "",
      categoryId: String(row.category_id || ""),
      categoryName: String(row.category_name || ""),
      eventDay: Number(row.event_day || competition?.event_day || 1),
      eventDate:
        EVENT_DAYS_LIST.find((item) => item.day_number === Number(row.event_day))?.formatted_date ||
        `Day ${row.event_day || competition?.event_day || 1}`,
      venueName: String(row.venue_name || ""),
      registrationId: assignment?.registration_id || null,
      registrationCode: assignment?.registration_code || null,
      participants: getSnapshotParticipants(snapshot),
      status: row.status,
      generatedBy: String(row.created_by_name || row.created_by || "System"),
      generatedAt: String(row.created_at),
      assignedBy: assignedHistory?.actor_name
        ? `${assignedHistory.actor_name}${assignedHistory.actor_id ? ` (${assignedHistory.actor_id})` : ""}`
        : null,
      assignedAt: assignment?.assigned_at || null,
    };
  });

  const assignmentHistory: TokenAssignmentEvent[] = history.map((event) => ({
    id: String(event.id),
    tokenId: String(event.token_id),
    registrationCode: String(event.registration_code || event.registration_id || ""),
    action: event.action === "VOID" ? "VOIDED" : event.action,
    reason: event.reason || null,
    performedBy: String(event.actor_id || ""),
    performedByName: String(event.actor_name || ""),
    occurredAt: String(event.occurred_at),
  }));
  const printHistory: TokenPrintEvent[] = items.flatMap((item) => {
    const job = jobsById.get(item.job_id);
    if (!job) return [];
    return [{
      id: String(item.id),
      jobId: String(job.id),
      tokenId: String(item.token_id),
      printType: job.print_type,
      result: "REQUESTED" as const,
      requestedBy: String(job.requested_by),
      requestedByName: String(job.requested_by_name),
      requestedAt: String(job.requested_at),
    }];
  });
  const savedSettings = settingsResponse.data?.settings;
  const settings = savedSettings && typeof savedSettings === "object"
    ? { ...DEFAULT_TOKEN_PRINT_SETTINGS, ...savedSettings }
    : { ...DEFAULT_TOKEN_PRINT_SETTINGS };

  return {
    tokens,
    registrations,
    dashboard: buildDashboard(registrations, tokens, (jobsResponse.data || []).length),
    assignmentHistory,
    printHistory,
    settings,
    ...options,
  } satisfies TokenManagementData;
}

export async function getTokenManagementDataAction(): Promise<
  | { success: true; data: TokenManagementData }
  | { success: false; error: string }
> {
  try {
    const user = await authorize("view");
    if (getPersistenceMode() === "SUPABASE_CLOUD") {
      return { success: true, data: await getCloudTokenManagementData(user) };
    }
    const before = getTokenStateSnapshot().tokens.length;
    const tokens = ensureAssignedTokensInLocalStore();
    if (tokens.length !== before) await persistAppState(["tokens"]);
    const snapshot = getTokenStateSnapshot();
    const registrations = getLocalRegistrations();
    const options = getTokenOptions();
    const mappedTokens = snapshot.tokens.map((token) => ({
      ...token,
      eventDate:
        token.eventDate ||
        EVENT_DAYS_LIST.find((item) => item.day_number === token.eventDay)?.formatted_date ||
        `Day ${token.eventDay}`,
    }));

    return {
      success: true,
      data: {
        tokens: mappedTokens,
        registrations,
        dashboard: buildDashboard(registrations, mappedTokens, snapshot.printHistory.length),
        assignmentHistory: snapshot.assignmentHistory,
        printHistory: snapshot.printHistory,
        settings: snapshot.settings,
        ...options,
      },
    };
  } catch (error) {
    return failure(error, "Failed to load token-management records.");
  }
}

function getRegistrationForAssignment(registrationCode: string) {
  const registration = getRegistrationById(registrationCode);
  if (!registration || registration.registration_status !== "CONFIRMED") {
    throw new Error("A confirmed registration is required.");
  }
  if (
    !registration.students?.length &&
    !registration.team_member_names?.length &&
    !registration.team?.members?.length
  ) {
    throw new Error("The registration has no mapped participant records.");
  }
  if (registration.token_number) {
    throw new Error("This registration already has an assigned token.");
  }
  return registration;
}

function getRegistrationParticipants(
  registration: NonNullable<ReturnType<typeof getRegistrationById>>
) {
  const participants = (registration.students || []).map((student) => ({
    studentId: student.student_id,
    studentCode: student.student_code,
    participantName: student.student_name,
    institutionName: student.institution_name,
  }));
  const participantNames = new Set(
    participants.map((participant) => participant.participantName.trim().toLocaleLowerCase())
  );
  const teamNames = [
    ...(registration.team_member_names || []),
    ...(registration.team?.members || []).map((member) => member.student_name),
  ];
  for (const name of teamNames) {
    const normalized = name.trim().toLocaleLowerCase();
    if (!normalized || participantNames.has(normalized)) continue;
    participantNames.add(normalized);
    participants.push({
      studentId: "",
      studentCode: "",
      participantName: name.trim(),
      institutionName: registration.institution_name,
    });
  }
  return participants;
}

function getRegistrationRpcDetails(
  registration: NonNullable<ReturnType<typeof getRegistrationById>>
) {
  const competitionSnapshot = getCompetitionsSnapshot();
  const competition = competitionSnapshot.competitions.find(
    (item) => item.competition_code === registration.competition_code
  );
  const venue = competitionSnapshot.venues.find(
    (item) => item.venue_name === registration.venue_name
  ) || competitionSnapshot.venues.find((item) => item.id === competition?.venue_id);
  const students = getRegistrationParticipants(registration).map((participant) => ({
    student_id: participant.studentId,
    student_code: participant.studentCode,
    student_name: participant.participantName,
    institution_name: participant.institutionName,
  }));
  return {
    id: registration.id,
    registration_code: registration.registration_code,
    registration_status: registration.registration_status,
    competition_code: registration.competition_code,
    category_id: registration.category_id,
    category_name: registration.category_name,
    event_day: registration.event_day,
    venue_id: venue?.id || null,
    venue_name: registration.venue_name || venue?.venue_name || null,
    institution_name: registration.institution_name,
    students,
    team_member_names: registration.team_member_names || [],
  };
}

function getPrintParticipant(registration: {
  id: string;
  students?: Array<{ student_id: string; student_code: string; student_name: string; institution_name: string }>;
  team_member_names?: string[];
}, recordId: string) {
  const student = (registration.students || []).find(
    (item) => recordId === `${registration.id}:${item.student_id}`
  );
  if (student) {
    return {
      studentId: student.student_id,
      studentCode: student.student_code,
      participantName: student.student_name,
      institutionName: student.institution_name,
    };
  }
  const knownNames = new Set(
    (registration.students || []).map((item) => item.student_name.trim().toLocaleLowerCase())
  );
  const additionalNames = Array.from(
    new Set(
      (registration.team_member_names || [])
        .map((name) => name.trim())
        .filter((name) => name && !knownNames.has(name.toLocaleLowerCase()))
    )
  );
  const prefix = `${registration.id}:additional:`;
  const suffix = recordId.startsWith(prefix) ? recordId.slice(prefix.length) : "";
  const index = /^\d+$/.test(suffix) ? Number(suffix) : -1;
  if (index < 0 || index >= additionalNames.length) return null;
  return {
    studentId: "",
    studentCode: "",
    participantName: additionalNames[index],
    institutionName: "",
  };
}

function assertTokenMatchesRegistration(
  token: TokenInventoryRecord,
  registration: ReturnType<typeof getRegistrationForAssignment>
) {
  const competition = getCompetitionsSnapshot().competitions.find(
    (item) => item.competition_code === registration.competition_code
  );
  const venue = getCompetitionsSnapshot().venues.find(
    (item) => item.id === competition?.venue_id
  );
  const registrationVenue = registration.venue_name || venue?.venue_name || "";
  if (
    token.competitionCode !== registration.competition_code ||
    (token.categoryId && token.categoryId !== registration.category_id) ||
    token.categoryName !== registration.category_name ||
    token.eventDay !== registration.event_day ||
    token.venueName !== registrationVenue
  ) {
    throw new Error("The token does not match the registration's competition, category, event day, or venue.");
  }
}

function assertTokensMatch(left: TokenInventoryRecord, right: TokenInventoryRecord) {
  if (
    left.competitionCode !== right.competitionCode ||
    left.categoryId !== right.categoryId ||
    left.categoryName !== right.categoryName ||
    left.eventDay !== right.eventDay ||
    left.venueName !== right.venueName
  ) {
    throw new Error("The replacement token must match the assigned token's competition, category, event day, and venue.");
  }
}

async function syncLegacyRegistrationToken(
  registrationId: string,
  tokenNumber: string | undefined
): Promise<string | null> {
  const result = setRegistrationTokenNumber(registrationId, tokenNumber);
  if (!result.success) {
    return result.error || "Registration cache could not be updated.";
  }
  try {
    await persistAppState(["registrations"]);
    return null;
  } catch (error) {
    console.error("Token assignment is saved, but legacy registration state sync failed:", error);
    return "The token operation succeeded, but the legacy registration view could not be synchronized.";
  }
}

function createAssignmentEvent(
  tokenId: string,
  registrationCode: string,
  action: TokenAssignmentEvent["action"],
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>,
  reason?: string
): TokenAssignmentEvent {
  return {
    id: randomUUID(),
    tokenId,
    registrationCode,
    action,
    reason: reason || null,
    performedBy: user.id,
    performedByName: user.full_name,
    occurredAt: new Date().toISOString(),
  };
}

export async function generateTokensAction(input: {
  competitionCode: string;
  categoryName: string;
  eventDay: number;
  venueName: string;
  count: number;
}): Promise<OperationResult> {
  try {
    const user = await authorize("create");
    const competition = getCompetitionsSnapshot().competitions.find(
      (item) => item.competition_code === input.competitionCode
    );
    const category = INITIAL_CATEGORIES.find(
      (item) => item.category_name === input.categoryName
    );
    const venue = input.venueName
      ? getCompetitionsSnapshot().venues.find((item) => item.venue_name === input.venueName)
      : undefined;
    if (!competition || !category || !competition.eligible_categories.some((name) => name === input.categoryName)) {
      throw new Error("Select an existing competition and one of its eligible categories.");
    }
    if (competition.event_day !== input.eventDay) {
      throw new Error("The event day does not match the selected competition.");
    }
    if (input.venueName && !venue) {
      throw new Error("Select an existing venue.");
    }
    if (!Number.isInteger(input.count) || input.count < 1 || input.count > 1000) {
      throw new Error("Token generation count must be between 1 and 1,000.");
    }
    if (getPersistenceMode() === "SUPABASE_CLOUD") {
      const { data, error } = await getTokenAdminClient().rpc("token_generate_batch", {
        p_competition_code: input.competitionCode,
        p_category_id: category.id,
        p_category_name: category.category_name,
        p_event_day: input.eventDay,
        p_venue_id: venue?.id || null,
        p_venue_name: venue?.venue_name || null,
        p_quantity: input.count,
        p_created_by: user.id,
        p_created_by_name: user.full_name,
      });
      throwDatabaseError(error, "Token generation failed");
      const generated = (data || []) as Array<{ generated_token: string }>;
      for (const token of generated) {
        ensureCompetitionTokenCounterAtLeast(input.competitionCode, token.generated_token);
      }
      let counterWarning = "";
      try {
        await persistAppState(["registrations"]);
      } catch (persistError) {
        console.error("Tokens were generated, but registration counters could not be persisted:", persistError);
        counterWarning = " Token numbering counters may need database synchronization before registrations continue.";
      }
      return {
        success: true,
        message: `${generated.length} token(s) generated.${counterWarning}`,
      };
    }
    await runTokenStoreTransaction(async () => {
      ensureAssignedTokensInLocalStore();
      createLocalTokens({
        ...input,
        categoryId: category.id,
        actorId: user.id,
        actorName: user.full_name,
      });
    });
    await persistAppState(["tokens", "registrations"]);
    return { success: true, message: `${input.count} token(s) generated.` };
  } catch (error) {
    return failure(error, "Failed to generate tokens.");
  }
}

export async function assignTokenAction(input: {
  tokenId: string;
  registrationCode: string;
}): Promise<OperationResult> {
  try {
    const user = await authorize("assign");
    if (getPersistenceMode() === "SUPABASE_CLOUD") {
      const registration = getRegistrationForAssignment(input.registrationCode);
      const client = getTokenAdminClient();
      const { data: token, error: tokenError } = await client
        .from("token_inventory")
        .select("token_number,status")
        .eq("token_id", input.tokenId)
        .maybeSingle();
      throwDatabaseError(tokenError, "Loading the selected token failed");
      if (!token || token.status !== "AVAILABLE") {
        throw new Error("Select an available token.");
      }
      const { error } = await client.rpc("token_assign", {
        p_registration_details: getRegistrationRpcDetails(registration),
        p_token_number: token.token_number,
        p_actor_id: user.id,
        p_actor_name: user.full_name,
      });
      throwDatabaseError(error, "Token assignment failed");
      const syncWarning = await syncLegacyRegistrationToken(registration.id, token.token_number);
      return {
        success: true,
        message: syncWarning || "Token assigned to the registration.",
      };
    }
    await runTokenStoreTransaction(async () => {
      const token = getTokenStateSnapshot().tokens.find((item) => item.tokenId === input.tokenId);
      if (!token || token.status !== "AVAILABLE") throw new Error("Select an available token.");
      const registration = getRegistrationForAssignment(input.registrationCode);
      assertTokenMatchesRegistration(token, registration);
      if (
        getRegistrationsSnapshot().registrations.some(
          (item) => item.token_number === token.tokenNumber
        )
      ) {
        throw new Error("This token number is already present on a registration.");
      }
      const result = setRegistrationTokenNumber(registration.id, token.tokenNumber);
      if (!result.success) throw new Error(result.error || "Registration could not be updated.");
      token.status = "ASSIGNED";
      token.registrationId = registration.id;
      token.registrationCode = registration.registration_code;
      token.participants = getRegistrationParticipants(registration);
      token.assignedBy = `${user.full_name} (${user.id})`;
      token.assignedAt = new Date().toISOString();
      appendTokenAssignmentEvent(
        createAssignmentEvent(token.tokenId, registration.registration_code, "ASSIGNED", user)
      );
    });
    await persistAppState(["tokens", "registrations"]);
    return { success: true, message: "Token assigned to the registration." };
  } catch (error) {
    return failure(error, "Failed to assign the token.");
  }
}

export async function autoAssignTokenAction(input: {
  registrationCode: string;
}): Promise<OperationResult> {
  try {
    const user = await authorize("assign");
    const registration = getRegistrationForAssignment(input.registrationCode);
    if (getPersistenceMode() === "SUPABASE_CLOUD") {
      const { error } = await getTokenAdminClient().rpc("token_assign_next", {
        p_registration_details: getRegistrationRpcDetails(registration),
        p_actor_id: user.id,
        p_actor_name: user.full_name,
      });
      throwDatabaseError(error, "Automatic token assignment failed");
      const { data: active, error: activeError } = await getTokenAdminClient()
        .from("token_active_assignments")
        .select("token_number")
        .eq("registration_id", registration.id)
        .single();
      throwDatabaseError(activeError, "Loading the new token assignment failed");
      if (!active) throw new Error("The new token assignment could not be found.");
      const syncWarning = await syncLegacyRegistrationToken(registration.id, active.token_number);
      return {
        success: true,
        message: syncWarning || `Token ${active.token_number} assigned automatically.`,
      };
    }
    ensureAssignedTokensInLocalStore();
    const competition = getCompetitionsSnapshot().competitions.find(
      (item) => item.competition_code === registration.competition_code
    );
    const venue = getCompetitionsSnapshot().venues.find(
      (item) => item.id === competition?.venue_id
    );
    const registrationVenue = registration.venue_name || venue?.venue_name || "";
    const token = getTokenStateSnapshot().tokens
      .filter(
        (item) =>
          item.status === "AVAILABLE" &&
          item.competitionCode === registration.competition_code &&
          item.categoryName === registration.category_name &&
          item.eventDay === registration.event_day &&
          item.venueName === registrationVenue
      )
      .sort((a, b) => a.tokenNumber.localeCompare(b.tokenNumber, undefined, { numeric: true }))[0];
    if (!token) throw new Error("No available token matches this registration.");
    return assignTokenAction({ tokenId: token.tokenId, registrationCode: input.registrationCode });
  } catch (error) {
    return failure(error, "Failed to automatically assign a token.");
  }
}

export async function releaseTokenAction(input: {
  tokenId: string;
  reason: string;
}): Promise<OperationResult> {
  try {
    const user = await authorize("reassign");
    if (!input.reason.trim()) throw new Error("A correction reason is required.");
    if (getPersistenceMode() === "SUPABASE_CLOUD") {
      const client = getTokenAdminClient();
      const { data: assignment, error: assignmentError } = await client
        .from("token_active_assignments")
        .select("registration_id")
        .eq("token_id", input.tokenId)
        .maybeSingle();
      throwDatabaseError(assignmentError, "Loading the current assignment failed");
      if (!assignment) throw new Error("Only an assigned token can be released.");
      const { error } = await client.rpc("token_release", {
        p_registration_id: assignment.registration_id,
        p_reason: input.reason.trim(),
        p_actor_id: user.id,
        p_actor_name: user.full_name,
      });
      throwDatabaseError(error, "Token release failed");
      const syncWarning = await syncLegacyRegistrationToken(assignment.registration_id, undefined);
      return {
        success: true,
        message: syncWarning || "Token assignment released.",
      };
    }
    await runTokenStoreTransaction(async () => {
      const token = getTokenStateSnapshot().tokens.find((item) => item.tokenId === input.tokenId);
      if (!token || token.status !== "ASSIGNED" || !token.registrationId) {
        throw new Error("Only an assigned token can be released.");
      }
      const registrationCode = token.registrationCode || token.registrationId;
      const registration = getRegistrationById(registrationCode);
      if (registration?.token_number === token.tokenNumber) {
        const result = setRegistrationTokenNumber(registration.id, undefined);
        if (!result.success) throw new Error(result.error || "Registration could not be updated.");
      }
      token.status = "AVAILABLE";
      token.registrationId = null;
      token.registrationCode = null;
      token.participants = [];
      token.assignedBy = null;
      token.assignedAt = null;
      appendTokenAssignmentEvent(
        createAssignmentEvent(token.tokenId, registrationCode, "RELEASED", user, input.reason.trim())
      );
    });
    await persistAppState(["tokens", "registrations"]);
    return { success: true, message: "Token assignment released." };
  } catch (error) {
    return failure(error, "Failed to release the token.");
  }
}

export async function reassignTokenAction(input: {
  tokenId: string;
  replacementTokenId: string;
  reason: string;
}): Promise<OperationResult> {
  try {
    const user = await authorize("reassign");
    if (!input.reason.trim()) throw new Error("A correction reason is required.");
    if (getPersistenceMode() === "SUPABASE_CLOUD") {
      const client = getTokenAdminClient();
      const [{ data: assignment, error: assignmentError }, { data: replacement, error: replacementError }] =
        await Promise.all([
          client.from("token_active_assignments").select("registration_id").eq("token_id", input.tokenId).maybeSingle(),
          client.from("token_inventory").select("token_number,status").eq("token_id", input.replacementTokenId).maybeSingle(),
        ]);
      throwDatabaseError(assignmentError, "Loading the current assignment failed");
      throwDatabaseError(replacementError, "Loading the replacement token failed");
      if (!assignment) throw new Error("Only an assigned token can be replaced.");
      if (!replacement || replacement.status !== "AVAILABLE") {
        throw new Error("Select an available replacement token.");
      }
      const { error } = await client.rpc("token_reassign", {
        p_registration_id: assignment.registration_id,
        p_new_token_number: replacement.token_number,
        p_reason: input.reason.trim(),
        p_actor_id: user.id,
        p_actor_name: user.full_name,
      });
      throwDatabaseError(error, "Token reassignment failed");
      const syncWarning = await syncLegacyRegistrationToken(
        assignment.registration_id,
        replacement.token_number
      );
      return {
        success: true,
        message: syncWarning || "Registration moved to the replacement token.",
      };
    }
    await runTokenStoreTransaction(async () => {
      const tokens = getTokenStateSnapshot().tokens;
      const token = tokens.find((item) => item.tokenId === input.tokenId);
      const replacement = tokens.find((item) => item.tokenId === input.replacementTokenId);
      if (!token || token.status !== "ASSIGNED" || !token.registrationId) {
        throw new Error("Only an assigned token can be reassigned.");
      }
      if (!replacement || replacement.status !== "AVAILABLE") {
        throw new Error("Select an available replacement token.");
      }
      assertTokensMatch(replacement, token);
      const registrationCode = token.registrationCode || token.registrationId;
      const registration = getRegistrationById(registrationCode);
      if (!registration || registration.token_number !== token.tokenNumber) {
        throw new Error("The current assignment no longer matches the registration.");
      }
      const update = setRegistrationTokenNumber(registration.id, replacement.tokenNumber);
      if (!update.success) throw new Error(update.error || "Registration could not be updated.");
      replacement.status = "ASSIGNED";
      replacement.registrationId = registration.id;
      replacement.registrationCode = registration.registration_code;
      replacement.participants = getRegistrationParticipants(registration);
      replacement.assignedBy = `${user.full_name} (${user.id})`;
      replacement.assignedAt = new Date().toISOString();
      token.status = "AVAILABLE";
      token.registrationId = null;
      token.registrationCode = null;
      token.participants = [];
      token.assignedBy = null;
      token.assignedAt = null;
      appendTokenAssignmentEvent(
        createAssignmentEvent(token.tokenId, registration.registration_code, "RELEASED", user, input.reason.trim())
      );
      appendTokenAssignmentEvent(
        createAssignmentEvent(replacement.tokenId, registration.registration_code, "REASSIGNED", user, input.reason.trim())
      );
    });
    await persistAppState(["tokens", "registrations"]);
    return { success: true, message: "Registration moved to the replacement token." };
  } catch (error) {
    return failure(error, "Failed to reassign the token.");
  }
}

export async function voidTokenAction(input: {
  tokenId: string;
  reason: string;
}): Promise<OperationResult> {
  try {
    const user = await authorize("void");
    if (!input.reason.trim()) throw new Error("A correction reason is required.");
    if (getPersistenceMode() === "SUPABASE_CLOUD") {
      const client = getTokenAdminClient();
      const [{ data: token, error: tokenError }, { data: assignment, error: assignmentError }] =
        await Promise.all([
          client.from("token_inventory").select("token_number,status").eq("token_id", input.tokenId).maybeSingle(),
          client.from("token_active_assignments").select("registration_id").eq("token_id", input.tokenId).maybeSingle(),
        ]);
      throwDatabaseError(tokenError, "Loading the selected token failed");
      throwDatabaseError(assignmentError, "Loading the token assignment failed");
      if (!token || token.status === "VOID") throw new Error("The selected token is not active.");
      const { error } = await client.rpc("token_void", {
        p_token_number: token.token_number,
        p_reason: input.reason.trim(),
        p_actor_id: user.id,
        p_actor_name: user.full_name,
      });
      throwDatabaseError(error, "Voiding the token failed");
      const syncWarning = assignment
        ? await syncLegacyRegistrationToken(assignment.registration_id, undefined)
        : null;
      return {
        success: true,
        message: syncWarning || "Token marked void; the token number is retained in history.",
      };
    }
    await runTokenStoreTransaction(async () => {
      const token = getTokenStateSnapshot().tokens.find((item) => item.tokenId === input.tokenId);
      if (!token || token.status === "VOID") throw new Error("The selected token is not active.");
      const registrationCode = token.registrationCode || token.registrationId || "";
      if (token.status === "ASSIGNED" && token.registrationId) {
        const registration = getRegistrationById(registrationCode);
        if (registration?.token_number === token.tokenNumber) {
          const result = setRegistrationTokenNumber(registration.id, undefined);
          if (!result.success) throw new Error(result.error || "Registration could not be updated.");
        }
      }
      token.status = "VOID";
      token.registrationId = null;
      token.registrationCode = null;
      token.participants = [];
      token.assignedBy = null;
      token.assignedAt = null;
      appendTokenAssignmentEvent(
        createAssignmentEvent(token.tokenId, registrationCode, "VOIDED", user, input.reason.trim())
      );
    });
    await persistAppState(["tokens", "registrations"]);
    return { success: true, message: "Token marked void; the token number is retained in history." };
  } catch (error) {
    return failure(error, "Failed to void the token.");
  }
}

export async function updateTokenSettingsAction(
  settings: TokenManagementSettings
): Promise<OperationResult> {
  try {
    const user = await authorize("configure");
    if (
      ![58, 80].includes(settings.paperWidth) ||
      settings.textSize < 6 ||
      settings.textSize > 20 ||
      settings.tokenNumberSize < 20 ||
      settings.tokenNumberSize > 60 ||
      settings.ticketSpacing < 0 ||
      settings.ticketSpacing > 10
    ) {
      throw new Error("One or more token print settings are outside the allowed range.");
    }
    if (getPersistenceMode() === "SUPABASE_CLOUD") {
      const { error } = await getTokenAdminClient().from("token_settings").upsert(
        {
          user_id: "global",
          user_name: user.full_name,
          settings,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );
      throwDatabaseError(error, "Saving token settings failed");
      return { success: true, message: "Token settings saved." };
    }
    updateLocalTokenSettings(settings);
    await persistAppState(["tokens"]);
    return { success: true, message: "Token settings saved." };
  } catch (error) {
    return failure(error, "Failed to save token settings.");
  }
}

export async function getTokenPrintSettingsAction(): Promise<
  | { success: true; settings: TokenManagementSettings; canConfigure: boolean }
  | { success: false; error: string }
> {
  try {
    const user = await getCurrentUser();
    if (!hasTokenPermission(user, "view")) {
      throw new Error("You are not authorized to view token print settings.");
    }
    if (!user) throw new Error("An authenticated user is required.");
    await ensureAppStateHydrated();
    let settings = getTokenStateSnapshot().settings;
    if (getPersistenceMode() === "SUPABASE_CLOUD") {
      const { data, error } = await getTokenAdminClient()
        .from("token_settings")
        .select("settings")
        .eq("user_id", "global")
        .maybeSingle();
      throwDatabaseError(error, "Loading token print settings failed");
      const stored = data?.settings;
      if (stored && typeof stored === "object") {
        settings = { ...DEFAULT_TOKEN_PRINT_SETTINGS, ...stored };
      }
    }
    return {
      success: true,
      settings,
      canConfigure:
        getPersistenceMode() !== "EPHEMERAL_MEMORY" &&
        hasTokenPermission(user, "configure"),
    };
  } catch (error) {
    return failure(error, "Failed to load token print settings.");
  }
}

export async function recordTokenPrintJobAction(input: {
  records: Array<{ recordId: string; registrationId: string; tokenNumber: string }>;
  printType: "ORIGINAL" | "REPRINT";
}): Promise<OperationResult> {
  try {
    const user = await authorize("print");
    if (!input.records.length || input.records.length > 5000) {
      throw new Error("Print jobs must contain between 1 and 5,000 participant slips.");
    }
    const recordIds = new Set<string>();
    for (const record of input.records) {
      if (recordIds.has(record.recordId)) {
        throw new Error("A participant record appears more than once in this print job.");
      }
      recordIds.add(record.recordId);
    }
    if (getPersistenceMode() === "SUPABASE_CLOUD") {
      const registrations = getRegistrationsSnapshot().registrations;
      const registrationById = new Map(registrations.map((item) => [item.id, item]));
      const selectedRegistrations = input.records.map((record) => {
        const registration = registrationById.get(record.registrationId);
        const participant = registration && getPrintParticipant(registration, record.recordId);
        if (
          !registration ||
          registration.registration_status !== "CONFIRMED" ||
          !participant ||
          registration.token_number && registration.token_number !== record.tokenNumber
        ) {
          throw new Error("Every printed slip must map to a confirmed participant record.");
        }
        return { record, registration, participant };
      });
      const registrationIds = Array.from(new Set(input.records.map((item) => item.registrationId)));
      const client = getTokenAdminClient();
      const activeResponses = await Promise.all(
        splitIntoBatches(registrationIds, 200).map((batch) =>
          client
            .from("token_active_assignments")
            .select("registration_id,token_id,token_number,registration_status")
            .in("registration_id", batch)
        )
      );
      for (const response of activeResponses) {
        throwDatabaseError(response.error, "Checking assigned print tokens failed");
      }
      const activeAssignments = activeResponses.flatMap((response) => response.data || []);
      const activeByRegistration = new Map(
        activeAssignments.map((item) => [item.registration_id, item])
      );
      const uniqueTokenNumbers = Array.from(new Set(input.records.map((item) => item.tokenNumber)));
      const printItemResponses = await Promise.all(
        splitIntoBatches(uniqueTokenNumbers, 200).map((batch) =>
          client.from("token_print_job_items").select("token_number").in("token_number", batch)
        )
      );
      for (const response of printItemResponses) {
        throwDatabaseError(response.error, "Checking prior print requests failed");
      }
      const previouslyPrinted = new Set(
        printItemResponses.flatMap((response) => response.data || []).map((item) => item.token_number)
      );
      const printType = previouslyPrinted.size ? "REPRINT" : input.printType;
      const items = selectedRegistrations.map(({ record, registration, participant }) => {
        const assignment = activeByRegistration.get(registration.id);
        if (
          !assignment ||
          assignment.registration_status !== "CONFIRMED" ||
          assignment.token_number !== record.tokenNumber
        ) {
          throw new Error("Every printed slip must reference its current assigned token.");
        }
        return {
          registrationId: registration.id,
          tokenId: assignment.token_id,
          tokenNumber: assignment.token_number,
          recordId: record.recordId,
          participantName: participant.participantName,
          studentId: participant.studentId,
          studentCode: participant.studentCode,
          categoryName: registration.category_name,
          eventDay: registration.event_day,
          competitionCode: registration.competition_code,
        };
      });
      const { error } = await client.rpc("token_request_print", {
        p_print_type: printType,
        p_requested_by: user.id,
        p_requested_by_name: user.full_name,
        p_criteria: {},
        p_items: items,
      });
      throwDatabaseError(error, "Recording the print request failed");
      return {
        success: true,
        message: `Print request recorded for ${items.length} participant slip(s).`,
      };
    }
    const tokenCountBeforeSync = getTokenStateSnapshot().tokens.length;
    ensureAssignedTokensInLocalStore();
    if (getTokenStateSnapshot().tokens.length !== tokenCountBeforeSync) {
      await persistAppState(["tokens"]);
    }
    if (!input.records.length || input.records.length > 5000) {
      throw new Error("Print jobs must contain between 1 and 5,000 participant slips.");
    }
    const registrations = getRegistrationsSnapshot().registrations;
    const snapshot = getTokenStateSnapshot();
    const byTokenNumber = new Map(
      snapshot.tokens.filter((token) => token.status === "ASSIGNED").map((token) => [token.tokenNumber, token])
    );
    const events: TokenPrintEvent[] = [];

    for (const record of input.records) {
      const registration = registrations.find((item) => item.id === record.registrationId);
      const participant = registration && getPrintParticipant(registration, record.recordId);
      const token = byTokenNumber.get(record.tokenNumber);
      if (
        !registration ||
        registration.registration_status !== "CONFIRMED" ||
        !participant ||
        registration.token_number !== record.tokenNumber ||
        !token ||
        token.registrationId !== registration.id
      ) {
        throw new Error("Every printed slip must map to an existing assigned token and confirmed participant.");
      }
      events.push({
        id: randomUUID(),
        jobId: events[0]?.jobId || randomUUID(),
        tokenId: token.tokenId,
        printType:
          input.printType === "REPRINT" ||
          snapshot.printHistory.some((event) => event.tokenId === token.tokenId)
            ? "REPRINT"
            : "ORIGINAL",
        result: "REQUESTED",
        requestedBy: user.id,
        requestedByName: user.full_name,
        requestedAt: new Date().toISOString(),
      });
    }

    for (const event of events) appendTokenPrintEvent(event);
    await persistAppState(["tokens"]);
    return {
      success: true,
      message: `Print request recorded for ${events.length} individual participant slip(s).`,
    };
  } catch (error) {
    return failure(error, "Failed to record the token print request.");
  }
}

