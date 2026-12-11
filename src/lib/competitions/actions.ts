"use server";

/**
 * Server Actions for Competition and Custom Venue Management
 * Module: Phase 7 — Bharatiya Samskruti Utsav 2026
 */

import { revalidatePath } from "next/cache";
import {
  CompetitionFilterParams,
  VenueFilterParams,
  CreateCompetitionInput,
  UpdateCompetitionInput,
  CreateVenueInput,
  UpdateVenueInput,
  CompetitionStatus,
  VenueStatus,
} from "@/types/competition";
import { StudentCategoryName } from "@/types/student";
import {
  getCompetitions,
  getCompetitionById,
  createCompetition,
  updateCompetition,
  toggleCompetitionStatus,
  updateCompetitionEligibility,
  assignCompetitionVenue,
  getVenues,
  getVenueById,
  createVenue,
  updateVenue,
  toggleVenueStatus,
  getCompetitionReportsData,
} from "./store";
import { ensureAppStateHydrated, persistAppState } from "@/lib/persistence/state-sync";

// Mock/Default fallback actor for administrative actions when unauthenticated in test environment
const DEFAULT_ACTOR = {
  id: "user-super-admin-01",
  name: "Super Administrator",
};

// ==========================================
// COMPETITION SERVER ACTIONS
// ==========================================

export async function getCompetitionsAction(params: CompetitionFilterParams = {}) {
  try {
    await ensureAppStateHydrated();
    const result = getCompetitions(params);
    return { success: true, ...result };
  } catch (error) {
    console.error("getCompetitionsAction error:", error);
    return {
      success: false,
      competitions: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 1,
      error: "Failed to load competitions catalog.",
    };
  }
}

export async function getCompetitionByIdAction(idOrCode: string) {
  try {
    await ensureAppStateHydrated();
    const data = getCompetitionById(idOrCode);
    if (!data.competition) {
      return { success: false, error: "Competition profile not found." };
    }
    return { success: true, ...data };
  } catch (error) {
    console.error("getCompetitionByIdAction error:", error);
    return { success: false, error: "Failed to retrieve competition profile." };
  }
}

export async function createCompetitionAction(input: CreateCompetitionInput) {
  try {
    await ensureAppStateHydrated();
    const result = createCompetition(input, DEFAULT_ACTOR);
    if (result.success) {
      await persistAppState(["competitions"]);
      revalidatePath("/competitions");
      revalidatePath("/competitions/day-1");
      revalidatePath("/competitions/day-2");
      revalidatePath("/competitions/day-3");
      revalidatePath("/competitions/eligibility");
      revalidatePath("/competitions/reports");
    }
    return result;
  } catch (error) {
    console.error("createCompetitionAction error:", error);
    return { success: false, error: "Failed to create competition record." };
  }
}

export async function updateCompetitionAction(id: string, input: UpdateCompetitionInput) {
  try {
    await ensureAppStateHydrated();
    const result = updateCompetition(id, input, DEFAULT_ACTOR);
    if (result.success) {
      await persistAppState(["competitions"]);
      revalidatePath("/competitions");
      revalidatePath(`/competitions/${id}`);
      revalidatePath("/competitions/day-1");
      revalidatePath("/competitions/day-2");
      revalidatePath("/competitions/day-3");
      revalidatePath("/competitions/eligibility");
      revalidatePath("/competitions/reports");
    }
    return result;
  } catch (error) {
    console.error("updateCompetitionAction error:", error);
    return { success: false, error: "Failed to update competition profile." };
  }
}

export async function toggleCompetitionStatusAction(
  id: string,
  newStatus: CompetitionStatus,
  isActive?: boolean
) {
  try {
    await ensureAppStateHydrated();
    const result = toggleCompetitionStatus(id, newStatus, DEFAULT_ACTOR, isActive);
    if (result.success) {
      await persistAppState(["competitions"]);
      revalidatePath("/competitions");
      revalidatePath(`/competitions/${id}`);
      revalidatePath("/competitions/reports");
    }
    return result;
  } catch (error) {
    console.error("toggleCompetitionStatusAction error:", error);
    return { success: false, error: "Failed to update competition status." };
  }
}

export async function updateCompetitionEligibilityAction(
  id: string,
  categories: StudentCategoryName[]
) {
  try {
    await ensureAppStateHydrated();
    const result = updateCompetitionEligibility(id, categories, DEFAULT_ACTOR);
    if (result.success) {
      await persistAppState(["competitions"]);
      revalidatePath("/competitions");
      revalidatePath(`/competitions/${id}`);
      revalidatePath("/competitions/eligibility");
      revalidatePath("/competitions/reports");
    }
    return result;
  } catch (error) {
    console.error("updateCompetitionEligibilityAction error:", error);
    return { success: false, error: "Failed to update eligibility matrix." };
  }
}

export async function assignCompetitionVenueAction(
  competitionId: string,
  venueId: string | null
) {
  try {
    await ensureAppStateHydrated();
    const result = assignCompetitionVenue(competitionId, venueId, DEFAULT_ACTOR);
    if (result.success) {
      await persistAppState(["competitions"]);
      revalidatePath("/competitions");
      revalidatePath(`/competitions/${competitionId}`);
      revalidatePath("/competitions/venues");
      revalidatePath("/competitions/reports");
    }
    return result;
  } catch (error) {
    console.error("assignCompetitionVenueAction error:", error);
    return { success: false, error: "Failed to assign venue to competition." };
  }
}

// ==========================================
// CUSTOM VENUE SERVER ACTIONS
// ==========================================

export async function getVenuesAction(params: VenueFilterParams = {}) {
  try {
    await ensureAppStateHydrated();
    const result = getVenues(params);
    return { success: true, ...result };
  } catch (error) {
    console.error("getVenuesAction error:", error);
    return {
      success: false,
      venues: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 1,
      error: "Failed to retrieve venues catalog.",
    };
  }
}

export async function getVenueByIdAction(id: string) {
  try {
    await ensureAppStateHydrated();
    const data = getVenueById(id);
    if (!data.venue) {
      return { success: false, error: "Custom venue profile not found." };
    }
    return { success: true, ...data };
  } catch (error) {
    console.error("getVenueByIdAction error:", error);
    return { success: false, error: "Failed to retrieve venue details." };
  }
}

export async function createVenueAction(input: CreateVenueInput) {
  try {
    await ensureAppStateHydrated();
    const result = createVenue(input, DEFAULT_ACTOR);
    if (result.success) {
      await persistAppState(["competitions"]);
      revalidatePath("/competitions/venues");
      revalidatePath("/competitions/new");
      revalidatePath("/competitions/reports");
      revalidatePath("/settings/display");
    }
    return result;
  } catch (error) {
    console.error("createVenueAction error:", error);
    return { success: false, error: "Failed to create custom venue." };
  }
}

export async function updateVenueAction(id: string, input: UpdateVenueInput) {
  try {
    await ensureAppStateHydrated();
    const result = updateVenue(id, input, DEFAULT_ACTOR);
    if (result.success) {
      await persistAppState(["competitions"]);
      revalidatePath("/competitions/venues");
      revalidatePath(`/competitions/venues/${id}`);
      revalidatePath("/competitions/reports");
      revalidatePath("/settings/display");
    }
    return result;
  } catch (error) {
    console.error("updateVenueAction error:", error);
    return { success: false, error: "Failed to update custom venue." };
  }
}

export async function toggleVenueStatusAction(id: string, newStatus: VenueStatus) {
  try {
    await ensureAppStateHydrated();
    const result = toggleVenueStatus(id, newStatus, DEFAULT_ACTOR);
    if (result.success) {
      await persistAppState(["competitions"]);
      revalidatePath("/competitions/venues");
      revalidatePath("/competitions/reports");
      revalidatePath("/settings/display");
    }
    return result;
  } catch (error) {
    console.error("toggleVenueStatusAction error:", error);
    return { success: false, error: "Failed to update venue status." };
  }
}

// ==========================================
// REPORTS & ANALYTICS
// ==========================================

export async function getCompetitionReportsAction() {
  try {
    await ensureAppStateHydrated();
    const data = getCompetitionReportsData();
    return { success: true, data };
  } catch (error) {
    console.error("getCompetitionReportsAction error:", error);
    return { success: false, data: null, error: "Failed to generate competition reports." };
  }
}
