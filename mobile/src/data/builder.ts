import type { IconName } from '../components/ui';
import type { Tone } from '../theme';

export const ORG_TYPES: { key: string; label: string; icon: IconName; body: string }[] = [
  { key: 'school', label: 'School', icon: 'school-outline', body: 'Classrooms, students and staff drills' },
  { key: 'hospital', label: 'Hospital', icon: 'medkit-outline', body: 'Wards, patients and critical care' },
  { key: 'hostel', label: 'Hotel / Resort', icon: 'bed-outline', body: 'Guests, floors and front-desk coordination' },
  { key: 'college', label: 'College / University', icon: 'library-outline', body: 'Campus buildings, hostels and labs' },
  { key: 'restaurant', label: 'Restaurant / Café', icon: 'restaurant-outline', body: 'Kitchen fire safety and diners' },
  { key: 'other', label: 'Custom', icon: 'construct-outline', body: 'Describe your organisation for an AI template' },
];

export const STAFF_ROLES = [
  { key: 'commander', label: 'Emergency Commander' },
  { key: 'warden', label: 'Floor Warden' },
  { key: 'medical', label: 'Medical Lead' },
  { key: 'coordinator', label: 'Coordinator' },
  { key: 'responder', label: 'First Responder' },
];

export const RISK_TYPES: { key: string; label: string; icon: IconName; body: string }[] = [
  { key: 'fire', label: 'Fire', icon: 'flame-outline', body: 'Smoke, flames, electrical fires' },
  { key: 'flood', label: 'Flood', icon: 'water-outline', body: 'Water ingress and flash floods' },
  { key: 'intruder', label: 'Intruder', icon: 'alert-circle-outline', body: 'Unauthorised access, threats' },
  { key: 'medical', label: 'Medical', icon: 'medkit-outline', body: 'Injuries and health emergencies' },
  { key: 'chemical', label: 'Chemical', icon: 'flask-outline', body: 'Spills, leaks and hazmat' },
  { key: 'earthquake', label: 'Earthquake', icon: 'pulse-outline', body: 'Seismic activity and collapse' },
];

export const EMERGENCY_TYPES: { id: string; label: string; icon: IconName; tone: Tone }[] = [
  { id: 'fire', label: 'Fire', icon: 'flame-outline', tone: 'red' },
  { id: 'medical', label: 'Medical', icon: 'medkit-outline', tone: 'green' },
  { id: 'flood', label: 'Flood', icon: 'water-outline', tone: 'blue' },
  { id: 'intruder', label: 'Intruder', icon: 'alert-circle-outline', tone: 'amber' },
  { id: 'chemical', label: 'Chemical', icon: 'flask-outline', tone: 'violet' },
  { id: 'earthquake', label: 'Earthquake', icon: 'pulse-outline', tone: 'amber' },
];

export const DEFAULT_EVAC_STEPS = ['Activate alarm system', 'Notify all occupants', 'Guide to nearest exits', 'Assemble at muster point', 'Account for all personnel'];

export const ACTIVITY_META: Record<string, { icon: IconName; tone: Tone }> = {
  SYSTEM_CREATED: { icon: 'add-circle-outline', tone: 'green' },
  SYSTEM_UPDATED: { icon: 'create-outline', tone: 'blue' },
  EMERGENCY_SOS: { icon: 'alert-outline', tone: 'red' },
  ALERT_BROADCAST: { icon: 'megaphone-outline', tone: 'amber' },
  AI_ANALYSIS: { icon: 'sparkles-outline', tone: 'violet' },
  SQL_QUERY: { icon: 'server-outline', tone: 'neutral' },
  LAYOUT_ANALYSIS_UPDATED: { icon: 'map-outline', tone: 'blue' },
  INCIDENT_CREATED: { icon: 'document-text-outline', tone: 'amber' },
};

export function emergencyMeta(id: string) {
  return EMERGENCY_TYPES.find((t) => t.id === id) ?? { id, label: id, icon: 'warning-outline' as IconName, tone: 'neutral' as Tone };
}

export type StaffMember = { name: string; role: string; phone?: string };

export type LayoutAnalysis = {
  exits?: { location: string; type?: string; notes?: string }[];
  highRiskZones?: { location: string; risk?: string; severity?: string }[];
  evacuationRoutes?: { from: string; to: string; path?: string; priority?: string }[];
  assemblyPoints?: { location: string; capacity?: string; notes?: string }[];
  equipmentPlacement?: { equipment: string; location: string; reason?: string }[];
  recommendations?: { priority?: string; action: string; reason?: string }[];
  overallSafetyScore?: number | string;
  summary?: string;
  isFallback?: boolean;
  error?: string;
};

/** Normalised view of a system row from GET /api/custom-system/:id or /public/:id. */
export type RescueSystem = {
  id: string;
  name: string;
  orgType: string;
  location: string;
  contactEmail?: string;
  status?: string;
  systemCode?: string;
  accessCode?: string;
  adminId?: string;
  staff: StaffMember[];
  riskTypes: string[];
  structure: { floors?: number; rooms?: number; buildings?: number; notes?: string };
  layoutAnalysis: LayoutAnalysis | null;
  layoutVisible: boolean;
  createdAt?: string;
};

const parse = <T,>(v: any, fb: T): T => {
  if (v == null || v === '') return fb;
  if (typeof v === 'object') return v as T;
  try {
    return JSON.parse(v) as T;
  } catch {
    return fb;
  }
};

export function normalizeSystem(s: any): RescueSystem {
  return {
    id: s.id,
    name: s.organization_name || s.organizationName || s.name || 'Untitled system',
    orgType: s.organization_type || s.organizationType || s.org_type || s.type || 'organization',
    location: s.location || '',
    contactEmail: s.contact_email,
    status: s.status,
    systemCode: s.system_code || s.systemCode,
    accessCode: s.access_code,
    adminId: s.admin_id || s.user_id,
    staff: Array.isArray(s.staff) ? s.staff : parse(s.staff_json, []),
    riskTypes: Array.isArray(s.riskTypes) ? s.riskTypes : parse(s.risk_types_json, []),
    structure: s.structure || parse(s.structure_json, {}),
    layoutAnalysis: parse(s.layoutAnalysis ?? s.layout_analysis, null),
    layoutVisible: s.layout_analysis_visible == null ? true : !!Number(s.layout_analysis_visible),
    createdAt: s.created_at,
  };
}

export function orgLabel(key: string) {
  return ORG_TYPES.find((o) => o.key === key)?.label ?? key;
}
