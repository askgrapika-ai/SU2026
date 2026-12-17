import {
  ModuleName,
  PermissionAction,
  RoleName,
  PermissionMatrix,
  UserProfile,
  UserPermissionOverride,
} from "@/types/auth";

export const MODULE_NAMES: ModuleName[] = [
  "Dashboard",
  "Institutions",
  "Students",
  "Registrations",
  "Teachers",
  "Competitions",
  "Event Management",
  "Live Management",
  "Attendance",
  "Reports & Analytics",
  "User Management",
  "Settings",
  "Token Management",
  "Activity Logs",
];

export const PERMISSION_ACTIONS: PermissionAction[] = [
  "view",
  "create",
  "edit",
  "delete",
  "import",
  "export",
  "manage",
  "assign",
  "print",
  "reassign",
  "void",
  "configure",
];

/**
 * Generate an empty permission matrix (all false)
 */
export function createEmptyPermissionMatrix(): PermissionMatrix {
  const matrix: Partial<PermissionMatrix> = {};
  for (const mod of MODULE_NAMES) {
    matrix[mod] = {
      view: false,
      create: false,
      edit: false,
      delete: false,
      import: false,
      export: false,
      manage: false,
      assign: false,
      print: false,
      reassign: false,
      void: false,
      configure: false,
    };
  }
  return matrix as PermissionMatrix;
}

/**
 * Default role-based permission templates
 */
export const ROLE_DEFAULT_PERMISSIONS: Record<RoleName, PermissionMatrix> = {
  super_admin: (() => {
    const matrix = createEmptyPermissionMatrix();
    for (const mod of MODULE_NAMES) {
      for (const act of PERMISSION_ACTIONS) {
        matrix[mod][act] = true;
      }
    }
    return matrix;
  })(),

  admin: (() => {
    const matrix = createEmptyPermissionMatrix();
    // Dashboard
    matrix.Dashboard.view = true;
    // Operational Modules: full create/edit/export
    const opModules: ModuleName[] = [
      "Institutions",
      "Students",
      "Registrations",
      "Teachers",
      "Competitions",
      "Attendance",
      "Event Management",
      "Live Management",
    ];
    for (const mod of opModules) {
      matrix[mod].view = true;
      matrix[mod].create = true;
      matrix[mod].edit = true;
      matrix[mod].export = true;
    }
    matrix.Registrations.import = true;
    matrix.Students.import = true;
    matrix["Event Management"].manage = true;
    matrix["Live Management"].manage = true;
    matrix["Reports & Analytics"].view = true;
    matrix["Reports & Analytics"].export = true;
    matrix["Token Management"].view = true;
    matrix["Token Management"].create = true;
    matrix["Token Management"].edit = true;
    matrix["Token Management"].assign = true;
    matrix["Token Management"].print = true;
    matrix["Token Management"].reassign = true;
    matrix["Token Management"].void = true;
    matrix["Token Management"].export = true;
    matrix["Token Management"].manage = true;
    matrix["Token Management"].configure = true;
    matrix["User Management"].view = true;
    matrix["Activity Logs"].view = true;
    matrix.Settings.view = true;
    return matrix;
  })(),

  registration_team: (() => {
    const matrix = createEmptyPermissionMatrix();
    matrix.Dashboard.view = true;
    matrix.Institutions.view = true;
    matrix.Institutions.create = true;
    matrix.Students.view = true;
    matrix.Students.create = true;
    matrix.Students.edit = true;
    matrix.Students.export = true;
    matrix.Registrations.view = true;
    matrix.Registrations.create = true;
    matrix.Registrations.edit = true;
    matrix.Registrations.import = true;
    matrix.Registrations.export = true;
    matrix.Attendance.view = true;
    matrix["Reports & Analytics"].view = true;
    matrix["Token Management"].view = true;
    matrix["Token Management"].assign = true;
    matrix["Token Management"].print = true;
    return matrix;
  })(),

  venue_coordinator: (() => {
    const matrix = createEmptyPermissionMatrix();
    matrix.Dashboard.view = true;
    matrix.Competitions.view = true;
    matrix["Event Management"].view = true;
    matrix["Live Management"].view = true;
    matrix["Live Management"].edit = true;
    matrix.Attendance.view = true;
    matrix.Attendance.create = true;
    matrix.Attendance.edit = true;
    return matrix;
  })(),

  data_entry: (() => {
    const matrix = createEmptyPermissionMatrix();
    matrix.Dashboard.view = true;
    matrix.Institutions.view = true;
    matrix.Institutions.create = true;
    matrix.Students.view = true;
    matrix.Students.create = true;
    matrix.Students.edit = true;
    matrix.Students.import = true;
    matrix.Registrations.view = true;
    matrix.Registrations.create = true;
    matrix.Registrations.import = true;
    return matrix;
  })(),

  viewer: (() => {
    const matrix = createEmptyPermissionMatrix();
    matrix.Dashboard.view = true;
    matrix.Institutions.view = true;
    matrix.Students.view = true;
    matrix.Registrations.view = true;
    matrix.Teachers.view = true;
    matrix.Competitions.view = true;
    matrix["Event Management"].view = true;
    matrix["Reports & Analytics"].view = true;
    matrix["Token Management"].view = true;
    return matrix;
  })(),

  organization_member: (() => {
    const matrix = createEmptyPermissionMatrix();
    matrix.Dashboard.view = true;
    matrix.Institutions.view = true;
    matrix.Students.view = true;
    matrix.Students.create = true;
    matrix.Students.edit = true;
    matrix.Students.export = true;
    matrix.Registrations.view = true;
    matrix.Registrations.create = true;
    matrix.Registrations.edit = true;
    matrix.Registrations.import = true;
    matrix.Registrations.export = true;
    matrix.Attendance.view = true;
    matrix["Reports & Analytics"].view = true;
    matrix["Token Management"].view = true;
    matrix["Token Management"].assign = true;
    matrix["Token Management"].print = true;
    return matrix;
  })(),

  printing_desk: (() => {
    const matrix = createEmptyPermissionMatrix();
    matrix.Dashboard.view = true;
    matrix["Reports & Analytics"].view = true;
    matrix["Token Management"].view = true;
    matrix["Token Management"].print = true;
    return matrix;
  })(),

  live_manager: (() => {
    const matrix = createEmptyPermissionMatrix();
    matrix.Dashboard.view = true;
    matrix["Live Management"].view = true;
    matrix["Live Management"].edit = true;
    matrix["Live Management"].manage = true;
    matrix["Event Management"].view = true;
    matrix["Event Management"].edit = true;
    matrix["Event Management"].manage = true;
    matrix.Competitions.view = true;
    matrix["Reports & Analytics"].view = true;
    return matrix;
  })(),
};

/**
 * Evaluates whether a user is authorized for a specific module and action.
 * Evaluates role defaults first, then applies individual user overrides.
 */
export function hasPermission(
  user: UserProfile | null | undefined,
  moduleName: ModuleName,
  action: PermissionAction,
  overrides?: UserPermissionOverride[]
): boolean {
  if (!user) return false;
  if (user.account_status !== "ACTIVE") return false;
  if (user.role === "super_admin") return true;

  // Check individual override if present
  if (overrides && overrides.length > 0) {
    const key = `${moduleName.toLowerCase().replace(/[\s_]+/g, "_")}.${action}`;
    const override = overrides.find((o) => o.permission_key === key);
    if (override !== undefined) {
      return override.granted;
    }
  }

  // Fall back to role default template
  const roleMatrix = ROLE_DEFAULT_PERMISSIONS[user.role];
  if (!roleMatrix) return false;

  return roleMatrix[moduleName]?.[action] ?? false;
}
