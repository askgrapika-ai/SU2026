export type TokenStatus = "AVAILABLE" | "ASSIGNED" | "VOID";

export interface TokenInventoryRecord {
  tokenId: string;
  tokenNumber: string;
  competitionCode: string;
  competitionNameEnglish: string;
  competitionNameTelugu: string;
  categoryId: string;
  categoryName: string;
  eventDay: number;
  eventDate: string;
  venueName: string;
  registrationId?: string | null;
  registrationCode?: string | null;
  participants: Array<{
    studentId: string;
    studentCode: string;
    participantName: string;
    institutionName: string;
  }>;
  status: TokenStatus;
  generatedBy: string;
  generatedAt: string;
  assignedBy?: string | null;
  assignedAt?: string | null;
}

export interface TokenAssignmentEvent {
  id: string;
  tokenId: string;
  registrationCode: string;
  action: "ASSIGNED" | "RELEASED" | "REASSIGNED" | "VOIDED";
  reason?: string | null;
  performedBy: string;
  performedByName: string;
  occurredAt: string;
}

export interface TokenPrintEvent {
  id: string;
  jobId: string;
  tokenId: string;
  printType: "ORIGINAL" | "REPRINT";
  result: "REQUESTED" | "UNKNOWN";
  requestedBy: string;
  requestedByName: string;
  requestedAt: string;
}

export interface TokenCategorySummary {
  categoryName: string;
  eligibleRegistrations: number;
  tokensGenerated: number;
  tokensAssigned: number;
  tokensAvailable: number;
  registrationsWithoutTokens: number;
}

export interface TokenCompetitionSummary extends TokenCategorySummary {
  competitionCode: string;
  competitionNameEnglish: string;
  competitionNameTelugu: string;
  eventDay: number;
  pendingAssignments: number;
}

export interface TokenDashboardData {
  totalEligibleRegistrations: number;
  totalTokensGenerated: number;
  totalTokensAssigned: number;
  availableTokens: number;
  registrationsWithoutTokens: number;
  voidedTokens: number;
  printRequests: number;
  byCategory: TokenCategorySummary[];
  byCompetition: TokenCompetitionSummary[];
  byDay: Array<{
    eventDay: number;
    generated: number;
    assigned: number;
    available: number;
    pending: number;
  }>;
}

export interface TokenManagementRegistration {
  registrationId: string;
  registrationCode: string;
  competitionId: string;
  competitionCode: string;
  competitionNameEnglish: string;
  competitionNameTelugu: string;
  categoryId: string;
  categoryName: string;
  eventDay: number;
  venueName: string;
  tokenNumber: string | null;
  status: "CONFIRMED" | "CANCELLED";
  participants: Array<{
    studentId: string;
    studentCode: string;
    participantName: string;
    institutionName: string;
  }>;
}

export interface TokenManagementSettings {
  paperWidth: 58 | 80;
  textSize: number;
  tokenNumberSize: number;
  ticketSpacing: number;
  showVenue: boolean;
  showOrganizer: boolean;
  competitionLanguage: "english" | "telugu" | "both";
}

export interface TokenManagementData {
  tokens: TokenInventoryRecord[];
  registrations: TokenManagementRegistration[];
  dashboard: TokenDashboardData;
  assignmentHistory: TokenAssignmentEvent[];
  printHistory: TokenPrintEvent[];
  settings: TokenManagementSettings;
  competitions: Array<{
    id: string;
    code: string;
    nameEnglish: string;
    nameTelugu: string;
    eventDay: number;
    venueName: string;
    eligibleCategories: Array<{ id: string; name: string }>;
  }>;
  categories: Array<{ id: string; name: string }>;
  venues: Array<{ id: string; name: string }>;
}
