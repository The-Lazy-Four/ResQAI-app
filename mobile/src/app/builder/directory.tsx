import { router } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Group, PageHero } from '../../components/layout';
import { Badge, EmptyState, Input, ListItem, Loading, Screen } from '../../components/ui';
import { orgLabel } from '../../data/builder';
import { api } from '../../lib/api';

type Row = { id: string; name: string; org_type: string; location: string; staff_count: number; alert_count: number };

/** Public list of rescue systems (user-home.html). */
export default function Directory() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api<{ systems: Row[] }>('/api/custom-system/public/all');
      setRows(d.systems || []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const query = q.trim().toLowerCase();
  const list = rows.filter((r) => !query || `${r.name} ${r.location} ${r.org_type}`.toLowerCase().includes(query));

  return (
    <Screen onRefresh={load}>
      <PageHero title="Rescue systems" subtitle="Open any organisation’s public emergency portal." />
      <Input value={q} onChangeText={setQ} placeholder="Search by name, type or location" style={{ borderRadius: 999 }} />
      {loading ? <Loading label="Loading systems…" /> : null}
      {!loading && !list.length ? <EmptyState icon="business-outline" title="No rescue systems available yet" /> : null}
      {list.length ? (
        <Group>
          {list.map((r) => (
            <ListItem
              key={r.id}
              icon="business-outline"
              title={r.name || 'Untitled system'}
              subtitle={[orgLabel(r.org_type), r.location, `${r.staff_count} staff`].filter(Boolean).join(' · ')}
              right={r.alert_count ? <Badge label={`${r.alert_count} alerts`} tone="amber" /> : undefined}
              onPress={() => router.push({ pathname: '/builder/portal/[code]', params: { code: r.id } })}
            />
          ))}
        </Group>
      ) : null}
    </Screen>
  );
}
