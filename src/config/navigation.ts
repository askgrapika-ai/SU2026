import {
  LayoutDashboard,
  Building2,
  Users,
  ClipboardList,
  GraduationCap,
  Trophy,
  CalendarDays,
  Radio,
  UserCheck,
  BarChart3,
  ShieldCheck,
  Settings,
} from "lucide-react";
import { NavItem } from "@/types/common";

export const NAVIGATION_ITEMS: NavItem[] = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Institutions",
    href: "/institutions",
    icon: Building2,
    subItems: [
      { title: "All Institutions", href: "/institutions" },
      { title: "Schools", href: "/institutions/schools" },
      { title: "Colleges", href: "/institutions/colleges" },
      { title: "Branch Management", href: "/institutions/branches" },
      { title: "Institution Reports", href: "/institutions/reports" },
    ],
  },
  {
    title: "Student Management",
    href: "/students",
    icon: Users,
    subItems: [
      { title: "All Students", href: "/students" },
      { title: "Add Student", href: "/students/add" },
      { title: "Bulk Import", href: "/students/import" },
      { title: "Student Search", href: "/students/search" },
      { title: "Student Reports", href: "/students/reports" },
    ],
  },
  {
    title: "Registration Management",
    href: "/registrations",
    icon: ClipboardList,
    subItems: [
      { title: "All Registrations", href: "/registrations" },
      { title: "Pre-Registrations", href: "/registrations/pre" },
      { title: "Spot Registrations", href: "/registrations/spot" },
      { title: "Individual Registration", href: "/registrations/individual" },
      { title: "Group Registration", href: "/registrations/group" },
      { title: "Duplicate Records", href: "/registrations/duplicates" },
      { title: "Registration Reports", href: "/registrations/reports" },
    ],
  },
  {
    title: "Teacher Management",
    href: "/teachers",
    icon: GraduationCap,
    subItems: [
      { title: "All Teachers", href: "/teachers" },
      { title: "Add Teachers", href: "/teachers/add" },
      { title: "Teacher Assignments", href: "/teachers/assignments" },
    ],
  },
  {
    title: "Competition Management",
    href: "/competitions",
    icon: Trophy,
    subItems: [
      { title: "All Competitions", href: "/competitions" },
      { title: "Day 1 Competitions", href: "/competitions/day-1" },
      { title: "Day 2 Competitions", href: "/competitions/day-2" },
      { title: "Day 3 Competitions", href: "/competitions/day-3" },
      { title: "Categories", href: "/competitions/categories" },
      { title: "Eligibility Management", href: "/competitions/eligibility" },
    ],
  },
  {
    title: "Event Management",
    href: "/event",
    icon: CalendarDays,
    subItems: [
      { title: "Event Days", href: "/event/days" },
      { title: "Venue Management", href: "/event/venues" },
      { title: "Competition Scheduling", href: "/event/schedules" },
      { title: "Participant Allocation", href: "/event/participants" },
    ],
  },
  {
    title: "Live Management",
    href: "/live",
    icon: Radio,
    subItems: [
      { title: "Live Competition Control", href: "/live/control" },
      { title: "Registration Status", href: "/live/registration-status" },
      { title: "Live Announcements", href: "/live/announcements" },
      { title: "Display Settings", href: "/live/display-settings" },
    ],
  },
  {
    title: "Attendance",
    href: "/attendance",
    icon: UserCheck,
    subItems: [
      { title: "Student Attendance", href: "/attendance/students" },
      { title: "Team Attendance", href: "/attendance/teams" },
      { title: "Teacher Attendance", href: "/attendance/teachers" },
    ],
  },
  {
    title: "Reports & Analytics",
    href: "/reports",
    icon: BarChart3,
    subItems: [
      { title: "Student Reports", href: "/reports/students" },
      { title: "Institution Reports", href: "/reports/institutions" },
      { title: "Competition Reports", href: "/reports/competitions" },
      { title: "Day-wise Reports", href: "/reports/day-wise" },
      { title: "Registration Analytics", href: "/reports/analytics" },
    ],
  },
  {
    title: "User Management",
    href: "/users",
    icon: ShieldCheck,
    subItems: [
      { title: "Organization Members", href: "/users/members" },
      { title: "Roles & Permissions", href: "/users/roles" },
      { title: "Activity Logs", href: "/users/activity-logs" },
    ],
  },
  {
    title: "Settings",
    href: "/settings",
    icon: Settings,
    subItems: [
      { title: "Event Settings", href: "/settings/event" },
      { title: "Registration Settings", href: "/settings/registration" },
      { title: "Display Settings", href: "/settings/display" },
      { title: "Database & Backup", href: "/settings/database" },
    ],
  },
];
