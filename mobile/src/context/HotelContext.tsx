import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';
import type { Lang } from '../lib/speech';
import { EmergencyType, Hotel, Room, Scenario, SCENARIOS, Staff } from '../data/hotelData';
import { assignStaff, EMERGENCY_META, fallbackHotelGuidance, guestSimulationSteps, splitSteps } from '../data/hotelLogic';

export type HotelGuest = Room & { guestName: string };
export type LogItem = { id: string; type: EmergencyType | 'info'; text: string; time: string };
export type ChatMessage = { id: string; role: 'guest' | 'staff' | 'admin' | 'system'; from: string; text: string; target: 'all' | 'admin' | 'staff'; ts: number };
export type GuestAlert = { type: EmergencyType; roomNumber: string; floor: number; zone: string; guestName: string; at: number };
export type CctvEvent = { name: string; confidence: number; at: string };

type HotelState = {
  hotel: Hotel | null;
  guest: HotelGuest | null;
  staff: Staff | null;
  adminToken: string | null;
  emergency: Scenario | null;
  emergencyCount: number;
  assignments: ReturnType<typeof assignStaff>;
  adminGuidance: string;
  adminGuidanceLoading: boolean;
  guestSteps: string[];
  guestStepIndex: number;
  guestGuidanceLoading: boolean;
  guestReported: boolean;
  notifications: LogItem[];
  timeline: LogItem[];
  guestAlert: GuestAlert | null;
  chat: ChatMessage[];
  cctv: CctvEvent[];
  selectHotel: (h: Hotel) => void;
  setGuest: (g: HotelGuest | null) => void;
  setStaff: (s: Staff | null) => void;
  setAdminToken: (t: string | null) => void;
  triggerEmergency: (type: EmergencyType, lang: Lang) => void;
  runScenario: (id: string, lang: Lang) => void;
  clearEmergency: () => void;
  guestReport: (type: EmergencyType, lang: Lang) => void;
  setGuestStepIndex: (i: number) => void;
  dismissGuestAlert: () => void;
  sendChat: (m: Omit<ChatMessage, 'id' | 'ts'>) => void;
  addCctv: (e: CctvEvent) => void;
};

const Ctx = createContext<HotelState | null>(null);
const nowTime = () => new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export function HotelProvider({ children }: { children: React.ReactNode }) {
  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [guest, setGuestState] = useState<HotelGuest | null>(null);
  const [staff, setStaff] = useState<Staff | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [emergency, setEmergency] = useState<Scenario | null>(null);
  const [emergencyCount, setEmergencyCount] = useState(0);
  const [adminGuidance, setAdminGuidance] = useState('No active emergency. All systems nominal.');
  const [adminGuidanceLoading, setAdminGuidanceLoading] = useState(false);
  const [guestSteps, setGuestSteps] = useState<string[]>([]);
  const [guestStepIndex, setGuestStepIndex] = useState(0);
  const [guestGuidanceLoading, setGuestGuidanceLoading] = useState(false);
  const [guestReported, setGuestReported] = useState(false);
  const [notifications, setNotifications] = useState<LogItem[]>([]);
  const [timeline, setTimeline] = useState<LogItem[]>([]);
  const [guestAlert, setGuestAlert] = useState<GuestAlert | null>(null);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [cctv, setCctv] = useState<CctvEvent[]>([]);
  const guestRef = useRef(guest);
  guestRef.current = guest;

  const notify = (type: LogItem['type'], text: string) => setNotifications((n) => [{ id: uid(), type, text, time: nowTime() }, ...n].slice(0, 30));
  const log = (type: LogItem['type'], text: string) => setTimeline((t) => [{ id: uid(), type, text, time: nowTime() }, ...t].slice(0, 50));

  /** POST /api/ai/emergency-guidance — same payload as ai-safe.js. */
  const fetchGuidance = async (scenario: Scenario, lang: Lang, g: HotelGuest | null) => {
    const guestContext = g ? { isNearby: g.floor === scenario.floor, floor: g.floor, zone: g.zone } : null;
    try {
      const data = await api<{ guidance?: string }>('/api/ai/emergency-guidance', {
        method: 'POST',
        allowError: true, // the server returns fallback guidance with a 500
        timeoutMs: 30000,
        body: {
          emergencyType: scenario.type,
          floor: scenario.floor,
          roomNumber: scenario.roomNumber || 'Unknown',
          severity: scenario.severity || 'medium',
          description: scenario.description,
          guestContext,
          language: lang,
          params: { maxTokens: 300, temperature: 0.7, tone: 'calm, reassuring, authoritative', instructionType: 'directional_safety_tips' },
        },
      });
      if (data?.guidance) return data.guidance;
    } catch {
      /* fall back below */
    }
    return fallbackHotelGuidance(scenario.type, g?.zone);
  };

  const activate = useCallback((scenario: Scenario, lang: Lang, timelineText: string) => {
    setEmergency(scenario);
    setEmergencyCount((c) => c + 1);
    setGuestReported(false);
    log(scenario.type, timelineText);
    notify(scenario.type, `${scenario.type.toUpperCase()}: ${scenario.description}`);

    setAdminGuidanceLoading(true);
    fetchGuidance(scenario, lang, null)
      .then(setAdminGuidance)
      .finally(() => setAdminGuidanceLoading(false));

    const g = guestRef.current;
    if (g) {
      setGuestGuidanceLoading(true);
      setGuestSteps([]);
      setGuestStepIndex(0);
      fetchGuidance(scenario, lang, g)
        .then((text) => setGuestSteps(splitSteps(text)))
        .finally(() => setGuestGuidanceLoading(false));
    }
  }, []);

  const triggerEmergency = useCallback(
    (type: EmergencyType, lang: Lang) => {
      const scenario: Scenario =
        SCENARIOS.find((s) => s.type === type) ?? {
          id: `adm-${Date.now()}`,
          type,
          floor: 2,
          roomNumber: '201',
          zone: 'west',
          severity: 'high',
          description: `${type} emergency detected in hotel.`,
          recommendedAction: 'Follow emergency protocols immediately.',
        };
      activate(scenario, lang, `${EMERGENCY_META[type].label} triggered — Floor ${scenario.floor}`);
    },
    [activate],
  );

  const runScenario = useCallback(
    (id: string, lang: Lang) => {
      const sc = SCENARIOS.find((s) => s.id === id);
      if (sc) activate(sc, lang, `${sc.name} — Severity: ${sc.severity}`);
    },
    [activate],
  );

  const clearEmergency = useCallback(() => {
    setEmergency(null);
    setGuestSteps([]);
    setGuestStepIndex(0);
    setGuestReported(false);
    setGuestAlert(null);
    setAdminGuidance('No active emergency. All systems nominal.');
    log('info', 'All-clear declared');
    notify('info', 'All clear — emergency protocols deactivated');
  }, []);

  const guestReport = useCallback((type: EmergencyType, lang: Lang) => {
    const g = guestRef.current;
    if (!g) return;
    const scenario: Scenario = {
      id: `guest_${Date.now()}`,
      type,
      floor: g.floor,
      roomNumber: g.roomNumber,
      zone: g.zone,
      severity: 'critical',
      name: `Guest reported ${EMERGENCY_META[type].label.toLowerCase()}`,
      description: `A guest in room ${g.roomNumber} reported a ${type} emergency.`,
    };
    setEmergency(scenario);
    setEmergencyCount((c) => c + 1);
    setGuestReported(true);
    setGuestSteps(guestSimulationSteps(type, lang));
    setGuestStepIndex(0);
    notify(type, `${type.toUpperCase()} reported from room ${g.roomNumber}. Help is on the way.`);
    log(type, `Guest in room ${g.roomNumber} reported ${type}`);
    setAdminGuidance(`Guest-reported ${type} in room ${g.roomNumber}, floor ${g.floor}. Dispatch the nearest staff and verify on CCTV.`);
    // Non-medical reports sound the siren on admin and staff panels.
    if (type !== 'medical') setGuestAlert({ type, roomNumber: g.roomNumber, floor: g.floor, zone: g.zone, guestName: g.guestName, at: Date.now() });
  }, []);

  const value = useMemo<HotelState>(
    () => ({
      hotel,
      guest,
      staff,
      adminToken,
      emergency,
      emergencyCount,
      assignments: emergency ? assignStaff(emergency) : [],
      adminGuidance,
      adminGuidanceLoading,
      guestSteps,
      guestStepIndex,
      guestGuidanceLoading,
      guestReported,
      notifications,
      timeline,
      guestAlert,
      chat,
      cctv,
      selectHotel: setHotel,
      setGuest: (g) => {
        setGuestState(g);
        if (!g) {
          setGuestSteps([]);
          setGuestStepIndex(0);
        }
      },
      setStaff,
      setAdminToken,
      triggerEmergency,
      runScenario,
      clearEmergency,
      guestReport,
      setGuestStepIndex,
      dismissGuestAlert: () => setGuestAlert(null),
      sendChat: (m) => setChat((c) => [...c, { ...m, id: uid(), ts: Date.now() }].slice(-100)),
      addCctv: (e) => {
        setCctv((c) => [e, ...c].slice(0, 30));
        notify('fire', `CCTV: ${e.name} detected (${Math.round(e.confidence * 100)}%)`);
        log('fire', `CCTV AI detected ${e.name}`);
      },
    }),
    [hotel, guest, staff, adminToken, emergency, emergencyCount, adminGuidance, adminGuidanceLoading, guestSteps, guestStepIndex, guestGuidanceLoading, guestReported, notifications, timeline, guestAlert, chat, cctv, triggerEmergency, runScenario, clearEmergency, guestReport],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useHotel() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useHotel must be used inside HotelProvider');
  return v;
}
