/**
 * Winner & Prize Management Types for Bharatiya Samskruti Utsav 2026
 */

import { StudentCategoryCode, StudentCategoryName } from "@/types/student";

export type PrizeRank =
  | "1ST_PRIZE"
  | "2ND_PRIZE"
  | "3RD_PRIZE"
  | "4TH_PRIZE"
  | "CONSOLATION"
  | "SPECIAL_ENCOURAGEMENT"
  | "SPECIAL_APPRECIATION";

export type WhatsAppDeliveryStatus = "PENDING" | "SENT" | "FAILED" | "MANUAL_SENT";

export interface Winner {
  id: string;
  winner_code: string; // e.g. "WIN-2026-00001"
  competition_id: string;
  competition_code: string;
  competition_name_english: string;
  competition_name_telugu: string;
  event_day: number;
  category_name: StudentCategoryName;
  category_code: StudentCategoryCode;
  prize_rank: PrizeRank;
  prize_title_english: string;
  prize_title_telugu: string;
  registration_id: string;
  registration_code: string;
  token_number: string;
  student_id: string;
  student_name: string;
  class_name?: string | null;
  institution_id: string;
  institution_name: string;
  parent_phone: string;
  score?: number | null;
  remarks?: string | null;
  judge_names?: string | null;
  declared_at: string;
  declared_by: string;
  declared_by_name: string;
  whatsapp_status: WhatsAppDeliveryStatus;
  whatsapp_sent_at?: string | null;
  whatsapp_error?: string | null;
  whatsapp_request_id?: string | null;
}

export interface DeclareWinnerInput {
  competitionId: string;
  categoryName: StudentCategoryName;
  registrationId: string;
  prizeRank: PrizeRank;
  score?: number;
  remarks?: string;
  judgeNames?: string;
  dispatchWhatsAppImmediately?: boolean;
}

export interface UpdateWinnerInput {
  student_name: string;
  prize_rank: PrizeRank;
  class_name: string;
  institution_name: string;
}

export interface WinnerFilterParams {
  query?: string;
  competitionId?: string | "ALL";
  institutionId?: string | "ALL";
  categoryName?: string | "ALL";
  prizeRank?: PrizeRank | "ALL";
  eventDay?: number | "ALL";
  whatsappStatus?: WhatsAppDeliveryStatus | "ALL";
}

export interface WinnerStats {
  totalWinners: number;
  firstPrizes: number;
  secondPrizes: number;
  thirdPrizes: number;
  fourthPrizes?: number;
  consolationPrizes: number;
  specialEncouragements?: number;
  specialAppreciations?: number;
  whatsappSent: number;
  whatsappPending: number;
  whatsappFailed: number;
}
