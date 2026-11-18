import { LucideIcon } from "lucide-react";

export interface NavSubItem {
  title: string;
  href: string;
  badge?: string;
}

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  subItems?: NavSubItem[];
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

export interface KPICardData {
  title: string;
  value: string | number;
  note: string;
  icon: LucideIcon;
  colorClass?: string;
}
