import type { IconName } from '../components/ui';
import type { Tone } from '../theme';

export type SosType = 'sos' | 'fire' | 'medical' | 'safety' | 'child' | 'quake' | 'flood' | 'theft' | 'other';

export const SOS_TYPES: { key: SosType; label: string; icon: IconName; tone: Tone; backend: string }[] = [
  { key: 'fire', label: 'Fire', icon: 'flame-outline', tone: 'red', backend: 'fire' },
  { key: 'medical', label: 'Medical', icon: 'medkit-outline', tone: 'green', backend: 'medical' },
  { key: 'safety', label: 'Women safety', icon: 'woman-outline', tone: 'violet', backend: 'women-safety' },
  { key: 'child', label: 'Child safety', icon: 'happy-outline', tone: 'blue', backend: 'child-safety' },
  { key: 'quake', label: 'Earthquake', icon: 'pulse-outline', tone: 'amber', backend: 'earthquake' },
  { key: 'flood', label: 'Flood', icon: 'water-outline', tone: 'blue', backend: 'flood' },
  { key: 'theft', label: 'Theft / crime', icon: 'shield-outline', tone: 'amber', backend: 'theft' },
  { key: 'other', label: 'Other', icon: 'help-circle-outline', tone: 'neutral', backend: 'custom' },
];

export const SOS_LABELS: Record<SosType, string> = {
  sos: 'SOS',
  fire: 'Fire emergency',
  medical: 'Medical emergency',
  safety: 'Women safety alert',
  child: 'Child safety alert',
  quake: 'Earthquake alert',
  flood: 'Flood emergency',
  theft: 'Theft alert',
  other: 'General emergency',
};

export const SOS_PROMPTS: Record<SosType, string> = {
  fire: 'FIRE emergency. Give 5 immediate numbered survival steps. Be very concise and urgent.',
  medical: 'MEDICAL emergency. Give 5 immediate first aid steps. Be very concise and urgent.',
  safety: 'WOMEN SAFETY emergency. Give immediate safety steps and emergency contacts. Be concise.',
  child: 'CHILD SAFETY emergency. Give immediate protective steps. Be concise.',
  quake: 'EARTHQUAKE emergency. Give DROP COVER HOLD steps and what to do after. Be numbered and concise.',
  flood: 'FLOOD emergency. Give immediate evacuation and safety steps. Be numbered and concise.',
  theft: 'THEFT / CRIME emergency. Give immediate safety steps. Be concise.',
  other: 'General EMERGENCY. Give 5 immediate survival and safety steps. Be concise.',
  sos: 'CRITICAL SOS triggered. Give an immediate emergency checklist: stay safe, call for help, await rescue. Be very concise.',
};

/** Offline guidance used when the AI service is unreachable (ported from the web portal). */
export function fallbackGuidance(msg: string): string {
  const m = msg.toLowerCase();
  const block = (title: string, steps: string[], phones: string) =>
    [`**${title}**`, ...steps.map((s, i) => `${i + 1}. ${s}`), '', phones].join('\n');
  if (m.includes('fire'))
    return block('Fire — immediate steps', ['Activate the nearest fire alarm', 'Call 101 (Fire) or 112', 'Stay low — smoke rises, crawl if needed', 'Touch doors before opening — if hot, do not open', 'Use stairs only — never elevators', 'Exit and go to the assembly point', 'Do not re-enter for any reason'], 'Fire 101 · Emergency 112 · Ambulance 108');
  if (m.includes('medical') || m.includes('ambulance'))
    return block('Medical — immediate steps', ['Call 108 (Ambulance) and stay on the line', 'Keep the person calm and still', 'Do not move them unless in immediate danger', 'If unconscious and not breathing, start CPR', 'CPR: 30 chest compressions, 2 rescue breaths', 'Use an AED if one is nearby', 'Clear the area and wait for paramedics'], 'Ambulance 108 · Emergency 112');
  if (m.includes('flood') || m.includes('water'))
    return block('Flood — immediate steps', ['Move to the highest available floor', 'Do not walk or drive through moving water', 'Avoid storm drains and waterways', 'Call 112 and report your location', 'Turn off electricity at the main breaker', 'Stay away from downed power lines', 'Wait for official evacuation clearance'], 'Emergency 112 · NDRF 011-24363260');
  if (m.includes('earthquake') || m.includes('quake'))
    return block('Earthquake — immediate steps', ['Drop to your hands and knees', 'Cover your head and neck under a sturdy table', 'Hold on until the shaking stops', 'Stay away from windows and heavy furniture', 'If outdoors, move away from buildings', 'After shaking stops, evacuate carefully', 'Expect aftershocks'], 'Emergency 112 · NDMA 1078');
  if (m.includes('theft') || m.includes('crime'))
    return block('Crime / theft — immediate steps', ['Call 100 (Police) or 112', 'Move to a safe, populated, well-lit area', 'Do not confront or chase the suspect', 'Lock doors if you are indoors', 'Note the suspect’s description', 'Do not touch evidence', 'Inform building security'], 'Police 100 · Emergency 112');
  if (m.includes('women') || m.includes('safety'))
    return block('Safety alert — immediate steps', ['Move to a public, populated area', 'Call 112 or 1091 (Women helpline)', 'Call a trusted contact and share your location', 'Make noise to attract attention', 'Approach shop owners, security or police', 'Avoid isolated areas'], 'Women helpline 1091 · Police 100 · Emergency 112');
  if (m.includes('child'))
    return block('Child safety — immediate steps', ['Call 1098 (Childline) or 112', 'Keep the child close at all times', 'Move to a safe, public location', 'Alert nearby adults and security', 'Notify the parent or guardian', 'Give a description to authorities'], 'Childline 1098 · Police 100 · Emergency 112');
  return block('Emergency checklist', ['Make sure you are safe first — stay calm', 'Call 112 now', 'Give your exact location clearly', 'Stay on the line with the operator', 'Move away from immediate danger', 'Stay visible and wait for help'], 'Emergency 112 · Police 100 · Ambulance 108 · Fire 101');
}

export const SAFETY_TIPS: { icon: IconName; title: string; body: string }[] = [
  { icon: 'cloud-outline', title: 'Smoke inhalation', body: 'Stay low to the floor. Cover nose and mouth with a damp cloth and crawl to the exit.' },
  { icon: 'flame-outline', title: 'Extinguisher: PASS', body: 'Pull the pin, Aim low, Squeeze the handle, Sweep side to side — only if it is safe.' },
  { icon: 'water-outline', title: 'Flood safety', body: 'Never walk in moving water. Move to higher ground and avoid storm drains.' },
  { icon: 'pulse-outline', title: 'Earthquake', body: 'Drop to your hands and knees, take cover under a desk, hold on until shaking stops.' },
  { icon: 'heart-outline', title: 'CPR basics', body: 'Call 108. Push hard and fast in the centre of the chest, 100–120 compressions a minute.' },
];

export type Unit = { id: string; name: string; sector: string; status: 'ON SCENE' | 'EN ROUTE' | 'STANDBY' | 'DEPLOYED' };
export const INITIAL_UNITS: Unit[] = [
  { id: 'U-01', name: 'Fire Unit Alpha', sector: '0.8 km SW of you', status: 'ON SCENE' },
  { id: 'U-02', name: 'Ambulance Delta', sector: '1.1 km NE of you', status: 'EN ROUTE' },
  { id: 'U-03', name: 'Police Unit 7', sector: '0.6 km NW of you', status: 'STANDBY' },
  { id: 'U-04', name: 'Rescue Team Gamma', sector: '0.9 km E of you', status: 'DEPLOYED' },
];

export type Signal = { time: string; from: string; message: string; type: 'critical' | 'warning' | 'info' };
export const INITIAL_SIGNALS: Signal[] = [
  { time: '14:38', from: 'Unit Alpha', message: 'Fire contained in west wing. Requesting backup for east.', type: 'critical' },
  { time: '14:29', from: 'Dispatch HQ', message: 'All units: threat level elevated to MEDIUM. Stay alert.', type: 'warning' },
  { time: '14:15', from: 'Unit Delta', message: 'Ambulance arrived on scene. 8 casualties confirmed.', type: 'info' },
  { time: '13:55', from: 'Sector 4', message: 'Power restored. Grid stable.', type: 'info' },
];

export const ARCHIVE = [
  { date: '2025-01-10', type: 'Fire', title: 'Structural fire — Zone B', summary: 'Fire contained after 2 hours. 3 units deployed. No casualties.' },
  { date: '2025-01-08', type: 'Medical', title: 'Road accident — Highway 7', summary: '4 casualties, 2 critical. All transported to Central Hospital.' },
  { date: '2025-01-05', type: 'Flood', title: 'Flash flood — Sector 3', summary: '20 residents evacuated. Sector 3 road closed for 6 hours.' },
];

export function hazardIcon(type: string): IconName {
  const t = type.toLowerCase();
  if (t.includes('fire')) return 'flame-outline';
  if (t.includes('flood') || t.includes('water')) return 'water-outline';
  if (t.includes('quake')) return 'pulse-outline';
  if (t.includes('storm') || t.includes('weather') || t.includes('cyclone')) return 'thunderstorm-outline';
  if (t.includes('volcano')) return 'triangle-outline';
  if (t.includes('medical')) return 'medkit-outline';
  return 'warning-outline';
}

export function incidentTypeFor(type: string) {
  const t = type.toLowerCase();
  if (t.includes('fire')) return 'fire';
  if (t.includes('flood')) return 'flood';
  if (t.includes('quake')) return 'earthquake';
  return 'general';
}
