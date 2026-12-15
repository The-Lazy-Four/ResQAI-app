import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api, askAI } from '../lib/api';
import { Coords, FALLBACK_COORDS, getCoords } from '../lib/location';
import { fallbackGuidance, incidentTypeFor, SOS_LABELS, SOS_PROMPTS, SOS_TYPES, SosType } from '../data/crisis';

export type LiveAlert = {
  id: string;
  type: string;
  severity: string;
  title: string;
  description?: string;
  location?: string;
  timestamp?: string;
  source?: string;
  distance?: number;
  lat?: number;
  lng?: number;
  aiExplanation?: string;
  aiSafetySteps?: string[];
  aiReasoning?: string;
  local?: boolean;
};

export type SafeZone = { name: string; lat: number; lng: number; distance?: string; distanceKm?: number; type?: string; address?: string };

export type SosResult = {
  type: SosType;
  label: string;
  confirmed: boolean;
  helplineName: string;
  helplineNumber: string;
  guidance: string;
  coords: Coords;
  at: string;
};

type CrisisState = {
  coords: Coords;
  alerts: LiveAlert[];
  alertsLoading: boolean;
  feedError: string;
  updatedAt?: string;
  safeZones: SafeZone[];
  safeZoneAdvice: string;
  zonesLoading: boolean;
  incidentType: string;
  refresh: () => Promise<void>;
  loadSafeZones: (category?: string) => Promise<void>;
  triggerSOS: (type: SosType) => Promise<SosResult>;
  sosActive: boolean;
  lastSos: SosResult | null;
};

const Ctx = createContext<CrisisState | null>(null);

export function CrisisProvider({ children }: { children: React.ReactNode }) {
  const [coords, setCoords] = useState<Coords>(FALLBACK_COORDS);
  const [alerts, setAlerts] = useState<LiveAlert[]>([]);
  const [localAlerts, setLocalAlerts] = useState<LiveAlert[]>([]);
  const [alertsLoading, setAlertsLoading] = useState(true);
  const [feedError, setFeedError] = useState('');
  const [updatedAt, setUpdatedAt] = useState<string>();
  const [safeZones, setSafeZones] = useState<SafeZone[]>([]);
  const [safeZoneAdvice, setSafeZoneAdvice] = useState('');
  const [zonesLoading, setZonesLoading] = useState(false);
  const [incidentType, setIncidentType] = useState('general');
  const [sosActive, setSosActive] = useState(false);
  const [lastSos, setLastSos] = useState<SosResult | null>(null);
  const coordsRef = useRef(coords);
  coordsRef.current = coords;

  const loadSafeZones = useCallback(async (category = 'all', at?: Coords, type?: string) => {
    const c = at ?? coordsRef.current;
    setZonesLoading(true);
    try {
      const data = await api<{ success: boolean; safe_zones: SafeZone[]; fallback_advice?: string }>('/api/portal/safe-zones', {
        query: { userLat: c.latitude, userLng: c.longitude, incidentType: type ?? incidentType, category },
        allowError: true,
        timeoutMs: 40000,
      });
      setSafeZones(data?.safe_zones || []);
      setSafeZoneAdvice(data?.success ? '' : data?.fallback_advice || 'No verified safe zone found nearby. Move away from visible hazards.');
    } catch (e: any) {
      setSafeZones([]);
      setSafeZoneAdvice(e.message);
    } finally {
      setZonesLoading(false);
    }
  }, [incidentType]);

  const refresh = useCallback(async () => {
    setAlertsLoading(true);
    setFeedError('');
    const c = await getCoords();
    setCoords(c);
    let type = 'general';
    try {
      // Real feeds: NASA EONET, USGS and OpenWeather, enriched by AI on the server.
      const data = await api<{ alerts: LiveAlert[]; updatedAt: string; fallbackMode?: boolean }>('/api/crisis/nearby', {
        query: { lat: c.latitude, lng: c.longitude },
        timeoutMs: 60000,
      });
      setAlerts(data.alerts || []);
      setUpdatedAt(data.updatedAt);
      if (data.fallbackMode) setFeedError('Live hazard feeds are temporarily unavailable.');
      type = incidentTypeFor(data.alerts?.[0]?.type || 'general');
    } catch (e: any) {
      setFeedError(e.message);
    } finally {
      setAlertsLoading(false);
    }
    setIncidentType(type);
    loadSafeZones('all', c, type);
  }, [loadSafeZones]);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 120000); // the web portal refreshes every 2 minutes
    return () => clearInterval(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const triggerSOS = useCallback(async (type: SosType): Promise<SosResult> => {
    setSosActive(true);
    const label = SOS_LABELS[type];
    const c = await getCoords();
    setCoords(c);
    let confirmed = false;
    let helplineName = 'National Emergency';
    let helplineNumber = '112';
    try {
      const backendType = SOS_TYPES.find((s) => s.key === type)?.backend ?? 'custom';
      const data = await api<any>('/api/portal/sos-log', {
        method: 'POST',
        body: { emergencyType: backendType, latitude: c.latitude, longitude: c.longitude, language: 'en' },
      });
      if (data?.success) {
        confirmed = true;
        helplineName = data.helpline_name || helplineName;
        helplineNumber = data.helpline_number || helplineNumber;
      }
    } catch {
      // Dispatch could not be confirmed; the UI tells the user to call 112.
    }
    let guidance = '';
    try {
      guidance = await askAI(SOS_PROMPTS[type]);
    } catch {
      /* fall through */
    }
    if (!guidance) guidance = fallbackGuidance(type === 'quake' ? 'earthquake' : type);

    const result: SosResult = { type, label, confirmed, helplineName, helplineNumber, guidance, coords: c, at: new Date().toISOString() };
    setLastSos(result);
    setLocalAlerts((a) =>
      [
        {
          id: `local-${Date.now()}`,
          type,
          severity: 'critical',
          title: label,
          description: confirmed ? `${helplineName} notified (${helplineNumber}). Your location was logged.` : 'Dispatch not confirmed in-app — call 112 immediately.',
          source: 'Your SOS',
          location: 'Your location',
          lat: c.latitude,
          lng: c.longitude,
          local: true,
        },
        ...a,
      ].slice(0, 3),
    );
    setTimeout(() => setSosActive(false), 30000);
    return result;
  }, []);

  return (
    <Ctx.Provider
      value={{
        coords,
        alerts: [...localAlerts, ...alerts],
        alertsLoading,
        feedError,
        updatedAt,
        safeZones,
        safeZoneAdvice,
        zonesLoading,
        incidentType,
        refresh,
        loadSafeZones: (category) => loadSafeZones(category),
        triggerSOS,
        sosActive,
        lastSos,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useCrisis() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useCrisis must be used inside CrisisProvider');
  return v;
}
