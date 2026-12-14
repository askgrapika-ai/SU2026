"use server";

import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";
import { getRegistrationsSnapshot } from "@/lib/registrations/store";
import { getCompetitionsSnapshot } from "@/lib/competitions/store";
import { INITIAL_CATEGORIES } from "@/lib/students/store";
import { getCurrentUser } from "@/lib/auth/server";
import { canPrintTokens } from "@/lib/tokens/access";
import { EVENT_DAYS_LIST } from "@/lib/schedules/store";
import { TokenPrintData } from "@/types/token-printing";

export async function getTokenPrintDataAction(): Promise<
  { success: true; data: TokenPrintData } | { success: false; error: string }
> {
  try {
    const user = await getCurrentUser();
    if (!canPrintTokens(user)) {
      return { success: false, error: "You are not authorized to print participant tokens." };
    }

    await ensureAppStateHydrated();

    const registrations = getRegistrationsSnapshot().registrations;
    const competitionSnapshot = getCompetitionsSnapshot();
    const competitionsById = new Map(
      competitionSnapshot.competitions.map((competition) => [competition.id, competition])
    );
    const competitionsByCode = new Map(
      competitionSnapshot.competitions.map((competition) => [
        competition.competition_code.toLowerCase(),
        competition,
      ])
    );
    const venuesById = new Map(
      competitionSnapshot.venues.map((venue) => [venue.id, venue.venue_name])
    );
    const datesByDay = new Map<number, string>(
      EVENT_DAYS_LIST.map((eventDay) => [eventDay.day_number, eventDay.formatted_date])
    );

    const seenTokens = new Set<string>();
    const records = registrations.flatMap((registration) => {
      const tokenNumber = registration.token_number?.trim();
      const students = registration.students || [];
      if (
        !tokenNumber ||
        registration.registration_status !== "CONFIRMED" ||
        students.length === 0
      ) {
        return [];
      }

      const tokenKey = `${registration.competition_id}:${tokenNumber.toLowerCase()}`;
      if (seenTokens.has(tokenKey)) return [];
      seenTokens.add(tokenKey);

      const competition =
        competitionsById.get(registration.competition_id) ||
        competitionsByCode.get(registration.competition_code.toLowerCase());
      const competitionNameEnglish =
        competition?.name_english || registration.competition_name_english;
      const competitionNameTelugu =
        competition?.name_telugu || registration.competition_name_telugu;
      const eventDate =
        datesByDay.get(registration.event_day) || `Day ${registration.event_day}`;
      const venueName =
        registration.venue_name ||
        (competition?.venue_id ? venuesById.get(competition.venue_id) : "") ||
        "";

      const records = students.map((student) => ({
        recordId: `${registration.id}:${student.student_id}`,
        registrationId: registration.id,
        tokenNumber,
        participantName: student.student_name.trim(),
        studentIds: student.student_id,
        registrationCode: registration.registration_code,
        competitionId: registration.competition_id,
        competitionCode: registration.competition_code,
        competitionNameEnglish,
        competitionNameTelugu,
        categoryId: student.category_id || registration.category_id,
        categoryName: student.category_name || registration.category_name,
        eventDay: registration.event_day,
        eventDate,
        venueName,
      }));

      const knownParticipantNames = new Set(
        students.map((student) => student.student_name.trim().toLocaleLowerCase())
      );
      const additionalNames = Array.from(
        new Set(
          (registration.team_member_names || [])
            .map((name) => name.trim())
            .filter((name) => name && !knownParticipantNames.has(name.toLocaleLowerCase()))
        )
      );
      additionalNames.forEach((participantName, index) => {
        records.push({
          recordId: `${registration.id}:additional:${index}`,
          registrationId: registration.id,
          tokenNumber,
          participantName,
          studentIds: "",
          registrationCode: registration.registration_code,
          competitionId: registration.competition_id,
          competitionCode: registration.competition_code,
          competitionNameEnglish,
          competitionNameTelugu,
          categoryId: registration.category_id,
          categoryName: registration.category_name,
          eventDay: registration.event_day,
          eventDate,
          venueName,
        });
      });

      return records;
    });

    return {
      success: true,
      data: {
        records,
        options: {
          competitions: competitionSnapshot.competitions
            .map((competition) => ({
              id: competition.id,
              code: competition.competition_code,
              nameEnglish: competition.name_english,
              nameTelugu: competition.name_telugu,
            }))
            .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true })),
          categories: INITIAL_CATEGORIES
            .map((category) => ({ id: category.id, name: category.category_name }))
            .sort((a, b) => a.name.localeCompare(b.name)),
        },
      },
    };
  } catch (error) {
    console.error("getTokenPrintDataAction error:", error);
    return { success: false, error: "Failed to load assigned participant tokens." };
  }
}
