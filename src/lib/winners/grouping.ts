/**
 * Shared sorting, sectioning, and display formatting helpers for competition winners.
 */

export const WINNER_RANK_ORDER: Record<string, number> = {
  "1ST_PRIZE": 1,
  "2ND_PRIZE": 2,
  "3RD_PRIZE": 3,
  "4TH_PRIZE": 4,
  "CONSOLATION": 5,
  "SPECIAL_ENCOURAGEMENT": 6,
  "SPECIAL_APPRECIATION": 7,
};

export const WINNER_CATEGORY_ORDER: Record<string, number> = {
  "Sub Juniors": 1,
  "Juniors - 1": 2,
  "Juniors - 2": 3,
  "Seniors": 4,
  "Super Seniors": 5,
};

export interface WinnerSectionInput {
  id: string;
  competition_code?: string;
  competition_name_english: string;
  category_name: string;
  class_name?: string | null;
  prize_rank: string;
  student_name: string;
  remarks?: string | null;
}

export interface WinnerSectionInfo {
  sectionKey: string;
  sectionLabel: string;
  sectionOrder: number;
  showSectionHeader: boolean;
  hideCategoryLabel: boolean;
  displayClassOrType: string;
}

function isJanapadaGroup(w: WinnerSectionInput): boolean {
  const name = w.student_name.toLowerCase();
  const rem = (w.remarks || "").toLowerCase();
  return (
    rem.includes("group") ||
    rem.includes("duet") ||
    name.includes("group") ||
    name.includes("(duet)")
  );
}

function isPreranaGroup(w: WinnerSectionInput): boolean {
  const name = w.student_name.toLowerCase();
  const cls = (w.class_name || "").toLowerCase();
  const rem = (w.remarks || "").toLowerCase();
  return (
    name.includes("group") ||
    cls === "team" ||
    rem.includes("group")
  );
}

/**
 * Returns unified display section & metadata for a winner entry across
 * the public winners portal and the main LED display board.
 */
export function getWinnerSectionInfo(w: WinnerSectionInput): WinnerSectionInfo {
  const code = (w.competition_code || "").toUpperCase();
  const compName = w.competition_name_english.toLowerCase();

  // COMP-09: Janapada Nrutyalu — separate Groups vs Solos, and Solos by Juniors - 1 (3-5) & Juniors - 2 (6-8)
  if (code === "COMP-09" || compName.includes("janapada") || compName.includes("folk dance")) {
    if (isJanapadaGroup(w)) {
      return {
        sectionKey: "GROUPS",
        sectionLabel: "Groups",
        sectionOrder: 1,
        showSectionHeader: true,
        hideCategoryLabel: true,
        displayClassOrType: w.class_name || "Group",
      };
    }
    if (w.category_name === "Juniors - 1") {
      return {
        sectionKey: "SOLOS_J1",
        sectionLabel: "Solos • Juniors - 1 (Classes 3, 4 & 5)",
        sectionOrder: 2,
        showSectionHeader: true,
        hideCategoryLabel: true,
        displayClassOrType: w.class_name || "3rd–5th",
      };
    }
    if (w.category_name === "Juniors - 2") {
      return {
        sectionKey: "SOLOS_J2",
        sectionLabel: "Solos • Juniors - 2 (Classes 6, 7 & 8)",
        sectionOrder: 3,
        showSectionHeader: true,
        hideCategoryLabel: true,
        displayClassOrType: w.class_name || "6th–8th",
      };
    }
    return {
      sectionKey: `SOLOS_${w.category_name}`,
      sectionLabel: `Solos • ${w.category_name}`,
      sectionOrder: 4,
      showSectionHeader: true,
      hideCategoryLabel: true,
      displayClassOrType: w.class_name || w.category_name,
    };
  }

  // COMP-14: Inspirational Song Dances (Prerana) — separate Groups & Solos, not by category
  if (
    code === "COMP-14" ||
    compName.includes("inspirational") ||
    compName.includes("prerana")
  ) {
    if (isPreranaGroup(w)) {
      return {
        sectionKey: "GROUPS",
        sectionLabel: "Groups",
        sectionOrder: 1,
        showSectionHeader: true,
        hideCategoryLabel: true,
        displayClassOrType: "Group",
      };
    }
    return {
      sectionKey: "SOLOS",
      sectionLabel: "Solos",
      sectionOrder: 2,
      showSectionHeader: true,
      hideCategoryLabel: true,
      displayClassOrType: "Solo",
    };
  }

  // COMP-11: Craft Work — strictly prize order, no category grouping or category mention
  if (code === "COMP-11" || compName.includes("craft")) {
    return {
      sectionKey: "PRIZE_ORDER",
      sectionLabel: "",
      sectionOrder: 1,
      showSectionHeader: false,
      hideCategoryLabel: true,
      displayClassOrType: w.class_name || "—",
    };
  }

  // Default: grouped by category (Sub Juniors -> Juniors - 1 -> Juniors - 2 -> Seniors -> Super Seniors)
  return {
    sectionKey: w.category_name,
    sectionLabel: w.category_name,
    sectionOrder: WINNER_CATEGORY_ORDER[w.category_name] || 99,
    showSectionHeader: true,
    hideCategoryLabel: false,
    displayClassOrType: w.class_name || w.category_name,
  };
}

export function compareWinnersWithinCompetition<T extends WinnerSectionInput>(a: T, b: T): number {
  const secA = getWinnerSectionInfo(a);
  const secB = getWinnerSectionInfo(b);
  if (secA.sectionOrder !== secB.sectionOrder) {
    return secA.sectionOrder - secB.sectionOrder;
  }
  const rankA = WINNER_RANK_ORDER[a.prize_rank] || 99;
  const rankB = WINNER_RANK_ORDER[b.prize_rank] || 99;
  if (rankA !== rankB) {
    return rankA - rankB;
  }
  return a.id.localeCompare(b.id, undefined, { numeric: true });
}
