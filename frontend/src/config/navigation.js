import {
  LayoutDashboard,
  Building2,
  UserPlus,
  Contact,
  Columns3,
  CalendarDays,
  ListChecks,
  ChartColumn,
  Settings,
} from "lucide-react";

// The 9 CRM pages. Add a page here and in App.jsx; the sidebar updates itself.
export const NAV_ITEMS = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Properties", path: "/properties", icon: Building2 },
  { label: "Leads", path: "/leads", icon: UserPlus },
  { label: "Contacts", path: "/contacts", icon: Contact },
  { label: "Deals Pipeline", path: "/deals", icon: Columns3 },
  { label: "Appointments", path: "/appointments", icon: CalendarDays },
  { label: "Tasks & Follow-ups", path: "/tasks", icon: ListChecks },
  { label: "Analytics & Reports", path: "/analytics", icon: ChartColumn },
  { label: "Team & Settings", path: "/team", icon: Settings },
];
