import { NextRequest, NextResponse } from "next/server";
import { createExternalPreRegistration } from "@/lib/registrations/store";
import { ExternalRegistrationPayload } from "@/types/registration";
import { ensureAppStateHydrated, persistAppState } from "@/lib/persistence/state-sync";

export const dynamic = "force-dynamic";

const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || "BSU2026_AKONDI_SECURE_TOKEN";

/**
 * Health check & developer instructions for webhook integration
 */
export async function GET(request: NextRequest) {
  return NextResponse.json({
    status: "online",
    service: "Bharatiya Samskruti Utsav 2026 - Pre-Registration Webhook Receiver",
    method: "POST",
    headers_required: {
      "Content-Type": "application/json",
      "X-Webhook-Secret": WEBHOOK_SECRET,
    },
    sample_payload: {
      student_name: "K. Srinivas",
      dob: "15-08-2012",
      gender: "Male",
      class_name: "7th Class",
      institution_name: "Delhi Public School",
      institution_type: "School",
      city: "Amalapuram",
      phone: "9885450524",
      email: "parent@example.com",
      category_name: "Juniors - 1",
      competition_name: "Bhagavad Gita",
      external_reference_id: "AKONDI-REC-1042",
      audio_url: "",
    },
  });
}

/**
 * Handle incoming registration webhook from external website (akonditrust.com)
 */
export async function POST(request: NextRequest) {
  try {
    // 1. Verify Secret Header (if sent)
    const secretHeader =
      request.headers.get("x-webhook-secret") ||
      request.headers.get("authorization")?.replace("Bearer ", "");

    if (secretHeader && secretHeader !== WEBHOOK_SECRET) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Invalid webhook secret token." },
        { status: 401 }
      );
    }

    // 2. Parse Body
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Invalid JSON body provided." },
        { status: 400 }
      );
    }

    // 3. Normalize fields to handle common naming variations
    const studentName = body.student_name || body.studentName || body.name || "";
    const phone =
      body.phone || body.mobile || body.contact_number || body.phoneNumber || body.mobile_number || "";
    const institutionName =
      body.institution_name ||
      body.school_name ||
      body.college_name ||
      body.schoolName ||
      body.collegeName ||
      body.institute_name ||
      body.institution ||
      "";

    if (!studentName.trim()) {
      return NextResponse.json(
        { success: false, error: "Missing required field: student_name" },
        { status: 400 }
      );
    }

    if (!phone.trim()) {
      return NextResponse.json(
        { success: false, error: "Missing required field: phone (mobile number)" },
        { status: 400 }
      );
    }

    if (!institutionName.trim()) {
      return NextResponse.json(
        { success: false, error: "Missing required field: institution_name or school_name" },
        { status: 400 }
      );
    }

    const payload: ExternalRegistrationPayload = {
      student_name: studentName.trim(),
      phone: phone.trim(),
      institution_name: institutionName.trim(),
      dob: body.dob || body.date_of_birth,
      gender: body.gender,
      class_name: body.class_name || body.className || body.class || body.qualification || "General",
      institution_type: body.institution_type || body.institutionType || "School",
      city: body.city || body.village || body.city_village || "Amalapuram",
      email: body.email,
      category_name: body.category_name || body.category || body.section || body.age_section,
      competition_name: body.competition_name || body.competition || body.comp_name,
      competition_code: body.competition_code || body.competitionCode || body.comp_code,
      audio_url: body.audio_url || body.song_file || body.audio_file,
      external_reference_id:
        body.external_reference_id || body.receipt_id || body.registration_id || body.id,
      notes: body.notes,
    };

    // 4. Save into Pre-Registration Database
    await ensureAppStateHydrated();
    const result = createExternalPreRegistration(payload);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || "Failed to process pre-registration." },
        { status: 422 }
      );
    }

    if (!result.is_existing) {
      await persistAppState(["registrations"]);
    }

    return NextResponse.json(
      {
        success: true,
        message: result.message || "Pre-registration received and token assigned successfully.",
        data: {
          registration_code: result.registration_code,
          token_number: result.token_number,
          student_name: result.student_name,
          competition: result.competition,
          event_day: result.event_day,
          attendance_status: result.attendance_status,
          is_existing: result.is_existing || false,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Webhook processing error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error processing registration webhook.",
        details: error?.message || "Unknown error",
      },
      { status: 500 }
    );
  }
}
