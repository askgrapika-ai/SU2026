/**
 * Fast2SMS Official WhatsApp Cloud Dispatch Service
 * Bharatiya Samskruti Utsav 2026
 */

import { Winner } from "@/types/winner";

export interface WhatsAppSendResult {
  success: boolean;
  message: string;
  requestId?: string;
  error?: string;
  directUrl: string;
}

/**
 * Clean and format Indian phone number to 10 digits
 */
export function sanitizeIndianPhoneNumber(rawPhone: string): string {
  if (!rawPhone) return "";
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 10) {
    return digits;
  }
  return digits.slice(-10);
}

/**
 * Generates an instant, zero-cost 1-Click WhatsApp link (wa.me)
 * Pre-filled with culturally authentic Telugu + English announcement
 */
export function getDirectWhatsAppUrl(winner: Winner): string {
  const phone = sanitizeIndianPhoneNumber(winner.parent_phone);
  
  const text = 
`🚩 *భారతీయ సంస్కృతి ఉత్సవ్ - 2026* 🚩
ఆకొండి సింహాచలం పబ్లిక్ ట్రస్ట్, అమలాపురం
━━━━━━━━━━━━━━━━━━━━
🎉 *అభినందనలు! CONGRATULATIONS!* 🎉

ప్రియమైన *${winner.student_name}*,
భారతీయ సంస్కృతి ఉత్సవ్ - 2026 పోటీలలో మీరు విశేష ప్రతిభ కనబరిచి విజేతగా నిలిచారు!

🏆 *బహుమతి / Prize:* ${winner.prize_title_english} (${winner.prize_title_telugu})
🎭 *పోటీ / Event:* ${winner.competition_name_english} (${winner.competition_name_telugu})
📚 *విభాగం / Category:* ${winner.category_name}
🏫 *పాఠశాల / School:* ${winner.institution_name}
🎫 *టోకెన్ / Token:* ${winner.token_number}

✨ *బహుమతి ప్రదానోత్సవ కార్యక్రమం:*
📅 *తేది:* 21 డిసెంబర్ 2026 (సాయంత్రం 04:30 గంటలకు)
📍 *వేదిక:* Open Dias, అమలాపురం

విజేతలకు ప్రశంసా పత్రం మరియు జ్ఞాపిక అందజేయబడును. సకుటుంబ సపరివార సమేతంగా విచ్చేయగలరు.

— నిర్వాహక కమిటీ, ఆకొండి సింహాచలం పబ్లిక్ ట్రస్ట్
📞 వివరాలకు సంప్రదించండి: 98854 50524`;

  return `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`;
}

/**
 * Dispatches WhatsApp message via Fast2SMS Cloud API
 */
export async function sendWinnerWhatsAppFast2SMS(winner: Winner): Promise<WhatsAppSendResult> {
  const phone = sanitizeIndianPhoneNumber(winner.parent_phone);
  const directUrl = getDirectWhatsAppUrl(winner);

  if (!phone || phone.length !== 10) {
    return {
      success: false,
      message: "Invalid recipient phone number.",
      error: `Phone number "${winner.parent_phone}" is not a valid 10-digit mobile number.`,
      directUrl,
    };
  }

  const apiKey =
    process.env.FAST2SMS_API_KEY ||
    "ls3Plr31aGMYbONqFYxTaRLuCVrToxHgtAb0SODZ2urz3zltaZ1udfHdO7vXFuz024limQbBXmGiJ0to";

  // Template variables: {{1}} = Name, {{2}} = Prize, {{3}} = Competition, {{4}} = Category
  const varValues = [
    winner.student_name,
    winner.prize_title_english,
    winner.competition_name_english,
    winner.category_name,
  ].join("|");

  try {
    // 1. Try Fast2SMS WhatsApp GET endpoint
    const endpoint = `https://www.fast2sms.com/dev/whatsapp?numbers=${phone}&variables_values=${encodeURIComponent(
      varValues
    )}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        authorization: apiKey,
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const data = await response.json().catch(() => null);

    if (response.ok && data && (data.return === true || data.status === true)) {
      return {
        success: true,
        message: "WhatsApp message delivered via Fast2SMS successfully!",
        requestId: data.request_id || `req-${Date.now()}`,
        directUrl,
      };
    }

    // In case Fast2SMS returns an error (e.g. sandbox recipient not verified in Meta yet)
    const errorMsg = data?.message?.[0] || data?.message || data?.error || `HTTP ${response.status}`;
    console.warn("Fast2SMS API responded:", errorMsg);

    return {
      success: false,
      message: `Fast2SMS: ${errorMsg}`,
      error: errorMsg,
      directUrl,
    };
  } catch (err: any) {
    console.error("Fast2SMS fetch error:", err);
    return {
      success: false,
      message: "Network or API timeout while contacting Fast2SMS.",
      error: err?.message || "Connection failed",
      directUrl,
    };
  }
}
