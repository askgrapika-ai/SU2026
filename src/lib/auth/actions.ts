"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { UserProfile, AccountStatus, RoleName, PermissionMatrix } from "@/types/auth";
import {
  INITIAL_MEMBERS,
  INITIAL_ROLES,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_VOLUNTEERS,
  VolunteerMember,
} from "@/lib/auth/store";
import { getCurrentUser } from "@/lib/auth/server";

const SESSION_COOKIE_NAME = "bsu_auth_session";

/**
 * Login action: authenticates email against registered organization accounts.
 * Enforces account status rules (ACTIVE vs INACTIVE vs SUSPENDED).
 */
export async function loginAction(
  email: string,
  password?: string
): Promise<{ success: boolean; error?: string; user?: UserProfile }> {
  const cleanInput = email.trim().toLowerCase();

  // Find user by full email, username prefix, name, or role alias
  const user = INITIAL_MEMBERS.find((m) => {
    const emailMatch = m.email.toLowerCase() === cleanInput;
    const usernameMatch = m.email.toLowerCase().split("@")[0] === cleanInput;
    const nameMatch = m.full_name.toLowerCase() === cleanInput;
    const aliasMatch =
      ((cleanInput === "printing@akonditrust.com" ||
        cleanInput === "printer@akonditrust.com" ||
        cleanInput === "printing" ||
        cleanInput === "printer") &&
        m.role === "printing_desk") ||
      ((cleanInput === "live@akonditrust.com" || cleanInput === "live") &&
        m.role === "live_manager") ||
      ((cleanInput === "teju" || cleanInput === "teju@akonditrust.com") &&
        m.id === "usr-tejaswi") ||
      (cleanInput === "admin" && m.role === "admin");
    return emailMatch || usernameMatch || nameMatch || aliasMatch;
  });

  if (!user) {
    return {
      success: false,
      error: "Invalid account name or email address. Please check your credentials.",
    };
  }

  // Password Enforcement:
  // Admin (Chanakya) and all organization accounts require password "SU2026"
  const requiredPassword = "SU2026";
  if (!password || password.trim() !== requiredPassword) {
    return {
      success: false,
      error: user.role === "admin"
        ? "Invalid Admin password. The authorized Admin password is required."
        : "Invalid password. Please enter the authorized festival system password.",
    };
  }

  // Account Status Enforcement
  if (user.account_status === "INACTIVE") {
    return {
      success: false,
      error: "Your account is currently inactive. Please contact Admin Chanakya.",
    };
  }

  if (user.account_status === "SUSPENDED") {
    return {
      success: false,
      error: "Your account access has been suspended. Please contact the Trust committee.",
    };
  }

  // Set session cookie
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, JSON.stringify(user), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });

  // Log sign-in activity
  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: user.id,
    user_name: `${user.full_name} (${user.role_display_name})`,
    action: "User Sign In",
    module: "Authentication",
    record_id: user.id,
    description: `User authenticated successfully with SU2026 credentials`,
    created_at: new Date().toISOString(),
  });

  return { success: true, user };
}

/**
 * Logout action: removes session cookie and invalidates session
 */
export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  revalidatePath("/");
}

/**
 * Quick switch session action: requires authorized festival password
 */
export async function switchDevRoleAction(
  roleName: RoleName,
  password?: string
): Promise<{ success: boolean; error?: string; user?: UserProfile }> {
  const requiredPassword = "SU2026";
  if (!password || password.trim() !== requiredPassword) {
    return {
      success: false,
      error: "Access Denied: Incorrect or missing password. Authorized password required to switch roles.",
    };
  }

  const user =
    INITIAL_MEMBERS.find((m) => m.role === roleName && m.account_status === "ACTIVE") ||
    INITIAL_MEMBERS[0];

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, JSON.stringify(user), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  revalidatePath("/");
  return { success: true, user };
}

/**
 * Password recovery request action
 */
export async function requestPasswordResetAction(
  email: string
): Promise<{ success: boolean; message: string }> {
  // Generic safe message that avoids revealing account existence
  return {
    success: true,
    message: "If an active organization account matches this email address, password recovery instructions have been dispatched.",
  };
}

/**
 * Updates user account status (ACTIVE, INACTIVE, SUSPENDED)
 */
export async function updateUserStatusAction(
  userId: string,
  newStatus: AccountStatus
): Promise<{ success: boolean; error?: string }> {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "super_admin") {
    return { success: false, error: "Only the Super Administrator can change account statuses." };
  }

  const target = INITIAL_MEMBERS.find((m) => m.id === userId);
  if (!target) {
    return { success: false, error: "Target organization member not found." };
  }

  // Prevent deactivating own Super Admin account
  if (target.id === currentUser.id && newStatus !== "ACTIVE") {
    return { success: false, error: "You cannot deactivate or suspend your own Super Admin account." };
  }

  target.account_status = newStatus;
  target.updated_at = new Date().toISOString();

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: currentUser.id,
    user_name: `${currentUser.full_name} (Super Admin)`,
    action: `Account ${newStatus}`,
    module: "User Management",
    record_id: target.id,
    description: `Changed account status of ${target.full_name} (${target.email}) to ${newStatus}`,
    created_at: new Date().toISOString(),
  });

  revalidatePath("/users");
  return { success: true };
}

/**
 * Assigns or updates a member's role
 */
export async function updateUserRoleAction(
  userId: string,
  newRole: RoleName
): Promise<{ success: boolean; error?: string }> {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "super_admin") {
    return { success: false, error: "Only the Super Administrator can assign or modify member roles." };
  }

  const target = INITIAL_MEMBERS.find((m) => m.id === userId);
  if (!target) {
    return { success: false, error: "Member not found." };
  }

  const roleMeta = INITIAL_ROLES.find((r) => r.role_name === newRole);
  target.role = newRole;
  target.role_display_name = roleMeta?.display_name || newRole;
  target.updated_at = new Date().toISOString();

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: currentUser.id,
    user_name: `${currentUser.full_name} (Super Admin)`,
    action: "Role Assigned",
    module: "User Management",
    record_id: target.id,
    description: `Assigned role ${target.role_display_name} to ${target.full_name}`,
    created_at: new Date().toISOString(),
  });

  revalidatePath("/users");
  return { success: true };
}

/**
 * Creates a new organization member account
 */
export async function createMemberAction(data: {
  fullName: string;
  email: string;
  phone: string;
  role: RoleName;
  accountStatus: AccountStatus;
  assignedVenues?: string[];
}): Promise<{ success: boolean; error?: string; member?: UserProfile }> {
  const currentUser = await getCurrentUser();
  if (!currentUser || (currentUser.role !== "super_admin" && currentUser.role !== "admin")) {
    return { success: false, error: "Unauthorized. Admin privileges required to invite organization members." };
  }

  // Prevent non-super-admins from assigning the super_admin role
  if (data.role === "super_admin" && currentUser.role !== "super_admin") {
    return { success: false, error: "Only a Super Admin can create another Super Admin account." };
  }

  const cleanEmail = data.email.trim().toLowerCase();
  const existing = INITIAL_MEMBERS.find((m) => m.email.toLowerCase() === cleanEmail);
  if (existing) {
    return { success: false, error: "An organization account with this email address already exists." };
  }

  const roleMeta = INITIAL_ROLES.find((r) => r.role_name === data.role);
  const newMember: UserProfile = {
    id: `usr-2026-${String(INITIAL_MEMBERS.length + 1).padStart(4, "0")}`,
    full_name: data.fullName.trim(),
    email: cleanEmail,
    phone_number: data.phone.trim() || null,
    role: data.role,
    role_display_name: roleMeta?.display_name || data.role,
    account_status: data.accountStatus,
    assigned_venues: data.assignedVenues || [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    last_login_at: null,
  };

  INITIAL_MEMBERS.push(newMember);

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: currentUser.id,
    user_name: `${currentUser.full_name} (${currentUser.role_display_name})`,
    action: "User Created",
    module: "User Management",
    record_id: newMember.id,
    description: `Created new organization member: ${newMember.full_name} (${newMember.role_display_name})`,
    created_at: new Date().toISOString(),
  });

  revalidatePath("/users");
  return { success: true, member: newMember };
}

/**
 * Get current authenticated user session on demand
 */
export async function getCurrentUserAction(): Promise<UserProfile | null> {
  return await getCurrentUser();
}

/**
 * Get the list of all on-ground volunteers
 */
export async function getVolunteersAction(): Promise<VolunteerMember[]> {
  return [...INITIAL_VOLUNTEERS];
}

/**
 * Assign a volunteer to a specific event and venue
 */
export async function assignVolunteerAction(
  volunteerId: string,
  eventName: string,
  venueName: string,
  eventDay: 1 | 2 | 3 = 1
): Promise<{ success: boolean; error?: string; volunteers: VolunteerMember[] }> {
  const vol = INITIAL_VOLUNTEERS.find((v) => v.id === volunteerId);
  if (!vol) {
    return { success: false, error: "Volunteer not found", volunteers: INITIAL_VOLUNTEERS };
  }

  vol.assigned_event_name = eventName;
  vol.assigned_venue_name = venueName;
  vol.event_day = eventDay;

  revalidatePath("/event/schedules");
  return { success: true, volunteers: [...INITIAL_VOLUNTEERS] };
}

/**
 * Add a new volunteer by name only (no site login or access)
 */
export async function addVolunteerAction(
  name: string
): Promise<{ success: boolean; volunteer?: VolunteerMember; volunteers: VolunteerMember[] }> {
  const cleanName = name.trim();
  if (!cleanName) {
    return { success: false, volunteers: INITIAL_VOLUNTEERS };
  }

  const newVol: VolunteerMember = {
    id: `vol-${Date.now()}`,
    name: cleanName,
  };

  INITIAL_VOLUNTEERS.push(newVol);
  return { success: true, volunteer: newVol, volunteers: [...INITIAL_VOLUNTEERS] };
}
