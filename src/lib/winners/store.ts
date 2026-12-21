/**
 * Winners In-Memory Store & Management Engine
 * Bharatiya Samskruti Utsav 2026
 */

import {
  Winner,
  DeclareWinnerInput,
  WinnerFilterParams,
  WinnerStats,
  PrizeRank,
  UpdateWinnerInput,
  WhatsAppDeliveryStatus,
} from "@/types/winner";
import { getCompetitions, getCompetitionById, getRegistrations } from "@/lib/registrations/store";
import { sendWinnerWhatsAppFast2SMS } from "@/lib/whatsapp/fast2sms";
import { compareWinnersWithinCompetition } from "@/lib/winners/grouping";

const PRIZE_TITLES: Record<PrizeRank, { english: string; telugu: string }> = {
  "1ST_PRIZE": { english: "1st Prize", telugu: "ప్రథమ బహుమతి" },
  "2ND_PRIZE": { english: "2nd Prize", telugu: "ద్వితీయ బహుమతి" },
  "3RD_PRIZE": { english: "3rd Prize", telugu: "తృతీయ బహుమతి" },
  "4TH_PRIZE": { english: "4th Prize", telugu: "చతుర్థ బహుమతి" },
  "CONSOLATION": { english: "Consolation Prize", telugu: "ప్రోత్సాహక బహుమతి" },
  "SPECIAL_ENCOURAGEMENT": { english: "Special Encouragement", telugu: "ప్రత్యేక ప్రోత్సాహకం" },
  "SPECIAL_APPRECIATION": { english: "Special Appreciation", telugu: "ప్రత్యేక అభినందన" },
};

// Initial winners start empty so organizers can assign winners manually from judges evaluation sheets
const INITIAL_WINNERS: Winner[] = [];

interface GlobalWinnersStore {
  winners: Winner[];
  winnerSequence: number;
}

const gWin = globalThis as unknown as { __BSU_WINNERS_STORE__?: GlobalWinnersStore };
if (!gWin.__BSU_WINNERS_STORE__) {
  gWin.__BSU_WINNERS_STORE__ = {
    winners: [...INITIAL_WINNERS],
    winnerSequence: 0,
  };
}

const winnersStore = gWin.__BSU_WINNERS_STORE__!;
const winners = winnersStore.winners;

export function getWinnersSnapshot() {
  return {
    winners: [...winnersStore.winners],
    winnerSequence: winnersStore.winnerSequence,
  };
}

export function hydrateWinnersSnapshot(snap: {
  winners?: Winner[];
  winnerSequence?: number;
}) {
  if (Array.isArray(snap.winners)) {
    winnersStore.winners.splice(0, winnersStore.winners.length, ...snap.winners);
  }
  if (typeof snap.winnerSequence === "number") {
    winnersStore.winnerSequence = snap.winnerSequence;
  }
}

export function resetWinnersStore() {
  winnersStore.winners.splice(0, winnersStore.winners.length);
  winnersStore.winnerSequence = 0;
}

export function getWinners(params: WinnerFilterParams = {}): {
  data: Winner[];
  total: number;
} {
  let list = [...winners];

  if (params.query && params.query.trim()) {
    const q = params.query.trim().toLowerCase();
    list = list.filter(
      (w) =>
        w.student_name.toLowerCase().includes(q) ||
        w.token_number.toLowerCase().includes(q) ||
        w.registration_code.toLowerCase().includes(q) ||
        w.institution_name.toLowerCase().includes(q) ||
        w.parent_phone.includes(q) ||
        w.competition_name_english.toLowerCase().includes(q)
    );
  }

  if (params.competitionId && params.competitionId !== "ALL") {
    list = list.filter((w) => w.competition_id === params.competitionId);
  }

  if (params.institutionId && params.institutionId !== "ALL") {
    const targetInst = params.institutionId.trim().toLowerCase();
    list = list.filter(
      (w) =>
        w.institution_id === params.institutionId ||
        w.institution_name.trim().toLowerCase() === targetInst
    );
  }

  if (params.categoryName && params.categoryName !== "ALL") {
    list = list.filter((w) => w.category_name === params.categoryName);
  }

  if (params.prizeRank && params.prizeRank !== "ALL") {
    list = list.filter((w) => w.prize_rank === params.prizeRank);
  }

  if (params.eventDay && params.eventDay !== "ALL") {
    list = list.filter((w) => w.event_day === Number(params.eventDay));
  }

  if (params.whatsappStatus && params.whatsappStatus !== "ALL") {
    list = list.filter((w) => w.whatsapp_status === params.whatsappStatus);
  }

  // Sort by Day, Competition Code, then Section/Category & Prize Rank
  list.sort((a, b) => {
    if (a.event_day !== b.event_day) return a.event_day - b.event_day;
    if (a.competition_code !== b.competition_code) {
      return a.competition_code.localeCompare(b.competition_code, undefined, { numeric: true });
    }
    return compareWinnersWithinCompetition(a, b);
  });

  return {
    data: list,
    total: list.length,
  };
}

export function getWinnerById(id: string): Winner | undefined {
  return winners.find((w) => w.id === id || w.winner_code === id);
}

/**
 * Returns eligible participants for a competition and category.
 * Prioritizes contestants marked PRESENT at the pre-registration desk!
 */
export function getEligibleParticipantsForWinner(
  competitionId: string,
  categoryName: string
) {
  const allRegs = getRegistrations({ pageSize: 5000 }).data;
  const targetCat = categoryName.trim().toLowerCase();

  return allRegs
    .filter((r) => {
      const matchComp = r.competition_id === competitionId || r.competition_code === competitionId;
      const matchCat =
        r.category_name.trim().toLowerCase() === targetCat ||
        r.students?.[0]?.category_name?.trim().toLowerCase() === targetCat ||
        Boolean(r.team?.members?.some((m) => m.category_name.trim().toLowerCase() === targetCat));
      const isConfirmed = r.registration_status === "CONFIRMED";
      return matchComp && matchCat && isConfirmed;
    })
    .sort((a, b) => {
      // Prioritize PRESENT contestants first
      if (a.attendance_status === "PRESENT" && b.attendance_status !== "PRESENT") return -1;
      if (a.attendance_status !== "PRESENT" && b.attendance_status === "PRESENT") return 1;
      return (a.token_number || "").localeCompare(b.token_number || "", undefined, { numeric: true });
    });
}

/**
 * Declares a winner and optionally triggers the Fast2SMS WhatsApp dispatch
 */
export async function declareWinner(
  input: DeclareWinnerInput,
  actorName: string = "Stage Incharge"
): Promise<{ success: boolean; data?: Winner; error?: string }> {
  // 1. Verify Competition
  const comp = getCompetitionById(input.competitionId);
  if (!comp) {
    return { success: false, error: "Competition not found." };
  }

  // 2. Verify Registration
  const allRegs = getRegistrations({ pageSize: 5000 }).data;
  const reg = allRegs.find((r) => r.id === input.registrationId || r.registration_code === input.registrationId);
  if (!reg) {
    return { success: false, error: "Contestant registration record not found." };
  }

  // 3. Prevent duplicate assignment of the same prize rank to the exact same registration (ties and multiple consolations are allowed)
  const alreadyWonSamePrize = winners.find(
    (w) =>
      w.competition_id === comp.id &&
      w.registration_id === reg.id &&
      w.prize_rank === input.prizeRank
  );
  if (alreadyWonSamePrize) {
    return {
      success: false,
      error: `${reg.team?.team_name || reg.students[0]?.student_name || "Contestant"} already holds ${alreadyWonSamePrize.prize_title_english} in this competition.`,
    };
  }

  winnersStore.winnerSequence += 1;
  const winnerCode = `WIN-2026-${String(winnersStore.winnerSequence).padStart(5, "0")}`;
  const student = reg.students[0];
  const displayName = reg.team
    ? `${reg.team.team_name}${reg.team.members?.length ? ` (${reg.team.members.map((m) => m.student_name).join(", ")})` : ""}`
    : student?.student_name || "Contestant";

  const newWinner: Winner = {
    id: `win-${Date.now()}`,
    winner_code: winnerCode,
    competition_id: comp.id,
    competition_code: comp.competition_code,
    competition_name_english: comp.name_english,
    competition_name_telugu: comp.name_telugu,
    event_day: comp.event_day,
    category_name: reg.category_name,
    category_code: reg.category_code,
    prize_rank: input.prizeRank,
    prize_title_english: PRIZE_TITLES[input.prizeRank].english,
    prize_title_telugu: PRIZE_TITLES[input.prizeRank].telugu,
    registration_id: reg.id,
    registration_code: reg.registration_code,
    token_number: reg.token_number || "TOK",
    student_id: student?.student_id || `stu-${Date.now()}`,
    student_name: displayName,
    class_name: student?.class_name || reg.category_name,
    institution_id: reg.institution_id,
    institution_name: reg.institution_name,
    parent_phone: student?.parent_phone || "",
    score: input.score || null,
    remarks: input.remarks?.trim() || null,
    judge_names: input.judgeNames?.trim() || null,
    declared_at: new Date().toISOString(),
    declared_by: "Admin",
    declared_by_name: actorName,
    whatsapp_status: "PENDING",
  };

  // 4. Optionally dispatch WhatsApp immediately via Fast2SMS
  if (input.dispatchWhatsAppImmediately) {
    const sendRes = await sendWinnerWhatsAppFast2SMS(newWinner);
    if (sendRes.success) {
      newWinner.whatsapp_status = "SENT";
      newWinner.whatsapp_sent_at = new Date().toISOString();
      newWinner.whatsapp_request_id = sendRes.requestId;
    } else {
      newWinner.whatsapp_status = "FAILED";
      newWinner.whatsapp_error = sendRes.error;
    }
  }

  winners.push(newWinner);

  return { success: true, data: newWinner };
}

export function updateWinner(
  winnerId: string,
  input: UpdateWinnerInput
): { success: boolean; data?: Winner; error?: string } {
  const index = winners.findIndex((w) => w.id === winnerId || w.winner_code === winnerId);
  if (index === -1) return { success: false, error: "Winner record not found." };

  const studentName = input.student_name.trim();
  const institutionName = input.institution_name.trim();
  const prize = PRIZE_TITLES[input.prize_rank];
  if (!studentName) return { success: false, error: "Student or team name is required." };
  if (!institutionName) return { success: false, error: "School or college name is required." };
  if (!prize) return { success: false, error: "Prize position is invalid." };

  const current = winners[index];
  const duplicate = winners.find(
    (w) =>
      w.id !== current.id &&
      w.competition_id === current.competition_id &&
      w.category_name === current.category_name &&
      w.registration_id === current.registration_id &&
      w.prize_rank === input.prize_rank
  );
  if (duplicate) {
    return {
      success: false,
      error: "This contestant already has a record for that prize in this category.",
    };
  }

  const updated: Winner = {
    ...current,
    student_name: studentName,
    prize_rank: input.prize_rank,
    prize_title_english: prize.english,
    prize_title_telugu: prize.telugu,
    class_name: input.class_name.trim() || null,
    institution_name: institutionName,
  };
  winners[index] = updated;
  return { success: true, data: updated };
}

/**
 * Dispatches WhatsApp for an existing winner
 */
export async function dispatchWinnerWhatsApp(
  winnerId: string
): Promise<{ success: boolean; message: string; directUrl?: string; error?: string }> {
  const winner = winners.find((w) => w.id === winnerId || w.winner_code === winnerId);
  if (!winner) {
    return { success: false, message: "Winner record not found." };
  }

  const res = await sendWinnerWhatsAppFast2SMS(winner);

  if (res.success) {
    winner.whatsapp_status = "SENT";
    winner.whatsapp_sent_at = new Date().toISOString();
    winner.whatsapp_request_id = res.requestId;
    winner.whatsapp_error = null;
    return {
      success: true,
      message: res.message,
      directUrl: res.directUrl,
    };
  } else {
    winner.whatsapp_status = "FAILED";
    winner.whatsapp_error = res.error;
    return {
      success: false,
      message: res.message,
      error: res.error,
      directUrl: res.directUrl,
    };
  }
}

/**
 * Manually mark WhatsApp as sent (for wa.me 1-click fallback)
 */
export function markWinnerWhatsAppManualSent(winnerId: string): boolean {
  const winner = winners.find((w) => w.id === winnerId || w.winner_code === winnerId);
  if (!winner) return false;
  winner.whatsapp_status = "MANUAL_SENT";
  winner.whatsapp_sent_at = new Date().toISOString();
  return true;
}

/**
 * Remove a winner assignment
 */
export function removeWinner(winnerId: string): boolean {
  const idx = winners.findIndex((w) => w.id === winnerId || w.winner_code === winnerId);
  if (idx === -1) return false;
  winners.splice(idx, 1);
  return true;
}

/**
 * Returns summary statistics for winners dashboard
 */
export function getWinnerStats(): WinnerStats {
  return {
    totalWinners: winners.length,
    firstPrizes: winners.filter((w) => w.prize_rank === "1ST_PRIZE").length,
    secondPrizes: winners.filter((w) => w.prize_rank === "2ND_PRIZE").length,
    thirdPrizes: winners.filter((w) => w.prize_rank === "3RD_PRIZE").length,
    fourthPrizes: winners.filter((w) => w.prize_rank === "4TH_PRIZE").length,
    consolationPrizes: winners.filter((w) => w.prize_rank === "CONSOLATION").length,
    specialEncouragements: winners.filter((w) => w.prize_rank === "SPECIAL_ENCOURAGEMENT").length,
    specialAppreciations: winners.filter((w) => w.prize_rank === "SPECIAL_APPRECIATION").length,
    whatsappSent: winners.filter((w) => w.whatsapp_status === "SENT" || w.whatsapp_status === "MANUAL_SENT").length,
    whatsappPending: winners.filter((w) => w.whatsapp_status === "PENDING").length,
    whatsappFailed: winners.filter((w) => w.whatsapp_status === "FAILED").length,
  };
}
