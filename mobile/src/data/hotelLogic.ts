import type { IconName } from '../components/ui';
import type { Lang } from '../lib/speech';
import type { Tone } from '../theme';
import { EmergencyType, Scenario, Staff, STAFF, TRANSLATIONS } from './hotelData';

export const EMERGENCY_META: Record<EmergencyType, { label: string; icon: IconName; tone: Tone }> = {
  fire: { label: 'Fire', icon: 'flame-outline', tone: 'red' },
  medical: { label: 'Medical', icon: 'medkit-outline', tone: 'green' },
  earthquake: { label: 'Earthquake', icon: 'pulse-outline', tone: 'amber' },
  suspicious: { label: 'Suspicious', icon: 'eye-outline', tone: 'violet' },
};

export const ROLE_TONE: Record<Staff['role'], Tone> = { security: 'amber', medical: 'green', manager: 'blue' };

export function assignStaff(event: Scenario) {
  return [
    { staff: STAFF[0], task: `Respond to ${event.zone} — secure the area`, priority: 'CRITICAL' },
    { staff: STAFF[1], task: `Medical standby — Floor ${event.floor}`, priority: event.type === 'medical' ? 'CRITICAL' : 'HIGH' },
    { staff: STAFF[2], task: 'Manage lobby — control guest flow', priority: 'HIGH' },
    { staff: STAFF[3], task: `Evacuate ${event.zone} Wing`, priority: 'HIGH' },
  ];
}

const ROLE_EMERGENCY_TASKS: Record<Staff['role'], Record<EmergencyType, string>> = {
  security: {
    fire: 'Evacuate guests · Block re-entry',
    medical: 'Secure perimeter · Guide paramedics',
    earthquake: 'Check structural damage · Control access',
    suspicious: 'Locate & contain threat',
  },
  medical: {
    fire: 'Set up triage at assembly point',
    medical: 'Respond immediately to patient',
    earthquake: 'Treat injuries at assembly point',
    suspicious: 'Standby for casualties',
  },
  manager: {
    fire: 'Coordinate evacuation · Call fire brigade',
    medical: 'Contact ambulance · Clear path',
    earthquake: 'Account for all guests & staff',
    suspicious: 'Lock down hotel · Alert police',
  },
};

export function staffTaskForEmergency(staff: Staff, emergency: Scenario | null) {
  if (!emergency) return staff.assignedZone;
  return ROLE_EMERGENCY_TASKS[staff.role]?.[emergency.type] || staff.assignedZone;
}

export type StaffTask = { icon: IconName; title: string; desc: string; status: string; tone: Tone };
export function routineTasks(s: Staff): StaffTask[] {
  const map: Record<Staff['role'], StaffTask[]> = {
    security: [
      { icon: 'lock-closed-outline', title: 'Zone patrol', desc: 'Patrol assigned zone every 30 mins', status: 'Active', tone: 'amber' },
      { icon: 'videocam-outline', title: 'CCTV monitoring', desc: 'Monitor camera feeds for anomalies', status: 'Ongoing', tone: 'amber' },
      { icon: 'key-outline', title: 'Access control', desc: 'Check guest ID at restricted zones', status: 'Standby', tone: 'neutral' },
    ],
    medical: [
      { icon: 'medkit-outline', title: 'Medical bay ready', desc: 'Ensure first aid kit is stocked', status: 'Active', tone: 'green' },
      { icon: 'flask-outline', title: 'Medication check', desc: 'Verify emergency medications', status: 'Done', tone: 'green' },
      { icon: 'clipboard-outline', title: 'Guest health log', desc: 'Update any reported medical incidents', status: 'Pending', tone: 'amber' },
    ],
    manager: [
      { icon: 'swap-horizontal-outline', title: 'Shift handover', desc: 'Brief incoming shift on open issues', status: 'Pending', tone: 'blue' },
      { icon: 'business-outline', title: 'Floor inspection', desc: 'Check all guest floors for compliance', status: 'Active', tone: 'blue' },
      { icon: 'call-outline', title: 'Guest requests', desc: 'Resolve pending guest service calls', status: 'Ongoing', tone: 'neutral' },
    ],
  };
  return map[s.role] || [{ icon: 'checkmark-outline', title: 'General duty', desc: 'Report to supervisor for assignments', status: 'Active', tone: 'neutral' }];
}

export function floorFromZone(zone: string) {
  const m = zone.match(/Floor\s*(\d+)/);
  if (m) return parseInt(m[1], 10);
  if (zone.includes('Conference')) return 3;
  if (zone.includes('Rooftop')) return 6;
  return 1;
}

const BN: Record<string, string> = {
  'Leave your room immediately. Do not collect belongings.': 'অবিলম্বে আপনার রুম ছেড়ে দিন।',
  'Turn left in the corridor toward Exit A.': 'করিডোরে বাম দিকে মোড় নিয়ে এক্সিট এ (Exit A) এর দিকে যান।',
  'Take the stairs down. DO NOT use elevators.': 'সিঁড়ি ব্যবহার করে নিচে যান। লিফট ব্যবহার করবেন না।',
  'Exit the building to the assembly point.': 'বিল্ডিং থেকে বের হয়ে নিরাপদ স্থানে যান।',
  'Drop, cover, and hold on under a sturdy desk.': 'মাটিতে বসে পড়ুন, আড়াল নিন এবং শক্ত করে ধরে রাখুন।',
  'Wait for the shaking to stop completely.': 'ভূমিকম্প না থামা পর্যন্ত অপেক্ষা করুন।',
  'Carefully exit building via stairs. Watch for debris.': 'সাবধানে সিঁড়ি দিয়ে বেরিয়ে যান।',
  'Lock your door and remain inside the room.': 'আপনার দরজা লক করুন এবং ভিতরে থাকুন।',
  'Avoid standing near windows.': 'জানালার পাশে দাঁড়ানো থেকে বিরত থাকুন।',
  'Wait for further instructions from authorities.': 'পরবর্তী নির্দেশের জন্য অপেক্ষা করুন।',
  'Help is on the way. Please stay calm.': 'সাহায্য আসছে। শান্ত থাকুন।',
  'Clear space around the person needing help.': 'আহত ব্যক্তির কাছাকাছি জায়গা ফাঁকা করুন।',
};

/** Step sequence shown when a guest reports an emergency (startGuestSimulation in the web app). */
export function guestSimulationSteps(type: EmergencyType, lang: Lang): string[] {
  const steps: Record<EmergencyType, string[]> = {
    fire: [
      'Leave your room immediately. Do not collect belongings.',
      'Turn left in the corridor toward Exit A.',
      'Take the stairs down. DO NOT use elevators.',
      'Exit the building to the assembly point.',
    ],
    earthquake: ['Drop, cover, and hold on under a sturdy desk.', 'Wait for the shaking to stop completely.', 'Carefully exit building via stairs. Watch for debris.'],
    suspicious: ['Lock your door and remain inside the room.', 'Avoid standing near windows.', 'Wait for further instructions from authorities.'],
    medical: ['Help is on the way. Please stay calm.', 'Unlock your door so responders can enter.', 'Clear space around the person needing help.'],
  };
  if (lang === 'hi') return ['शांत रहें। मदद आ रही है।', 'कृपया निर्देशों का पालन करें।', 'सुरक्षित स्थान पर जाएं।'];
  if (lang === 'bn') return steps[type].map((s) => BN[s] || s);
  return steps[type];
}

/** Offline guidance when /api/ai/emergency-guidance is unreachable (ai-safe.js getFallbackGuidance). */
export function fallbackHotelGuidance(type: EmergencyType, zone?: string) {
  const dir = zone === 'east' ? 'right' : 'left';
  const exit = zone === 'east' ? 'Exit A' : 'Exit B';
  const map: Record<EmergencyType, string[]> = {
    fire: ['Leave your room immediately. Do not collect belongings.', `Turn ${dir} in the corridor toward ${exit}.`, 'Take the stairs down. DO NOT use elevators.', 'Exit the building to the assembly point.'],
    earthquake: ['Drop, cover, and hold on under a sturdy desk.', 'Wait for the shaking to stop completely.', `Carefully exit building via stairs at ${exit}.`],
    suspicious: ['Lock your door and remain inside the room.', 'Avoid standing near windows.', 'Wait for further instructions from authorities.'],
    medical: ['Help is on the way. Please stay calm.', 'Unlock your door so responders can enter.', 'Clear space around the person needing help.'],
  };
  return map[type].join('\n');
}

/** Short status instruction per language (data.js translations). */
export function translatedNotice(type: EmergencyType, near: boolean, lang: Lang) {
  const t: any = (TRANSLATIONS as any)[lang] || TRANSLATIONS.en;
  if (type === 'fire') return near ? t.fire.near : t.fire.far;
  if (type === 'medical') return t.medical.general;
  if (type === 'earthquake') return t.earthquake.general;
  return near ? t.suspicious.nearby : t.suspicious.general;
}

export function splitSteps(text: string): string[] {
  if (text.includes('\n')) return text.split('\n').map((s) => s.replace(/^\s*\d+[.)]\s*/, '').replace(/^[-*•]\s*/, '').trim()).filter(Boolean);
  if (/1[.)]/.test(text) && /2[.)]/.test(text)) return text.split(/\d+[.)]\s*/).map((s) => s.trim()).filter(Boolean);
  return [text];
}
