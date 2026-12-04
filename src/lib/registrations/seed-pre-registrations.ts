import { Registration } from "@/types/registration";
import { Student } from "@/types/student";

/**
 * Clean empty initial arrays for production upload readiness.
 * All participants, institutions, and registrations are populated via
 * Bulk Excel Import (/registrations/import) or Spot Registration Desks.
 */
export const SEED_PRE_STUDENTS: Student[] = [];

export const SEED_PRE_REGISTRATIONS: Registration[] = [];
