import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Button, Card, Divider, Label, ListItem, Segmented, Sheet, Text } from '@/components';
import { ExportSheet } from '@/features/export/ExportSheet';
import { WhatsNewSheet } from '@/features/whatsnew/WhatsNew';
import { router } from 'expo-router';
import { seedOnboarding } from '@/features/onboarding/seed';
import { formatDuration } from '@/lib/dates';
import { useQueue } from '@/lib/queue/store';
import { flushQueue } from '@/lib/queue/sync';
import { RELEASE_NOTES } from '@/lib/releaseNotes';
import { useSettings, type ThemePref } from '@/lib/settings';
import { toast } from '@/lib/toast';
import type { DistanceUnit, WaterUnit, WeightUnit } from '@/lib/units';
import { applyUpdate, checkAndFetchUpdate, getUpdateInfo, useUpdateState } from '@/lib/updates';
import { radius, spacing, useTheme } from '@/theme';
import { WorkoutSection } from './SettingsSections';

function Section({ title, children, enterIndex }: { title: string; children: React.ReactNode; enterIndex?: number }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <Label style={{ marginLeft: spacing.xs }}>{title}</Label>
      <Card padded={false} enterIndex={enterIndex} style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.xs }}>
        {children}
      </Card>
    </View>
  );
}

function InlineRow({ icon, tint, title, children, side }: { icon: keyof typeof Ionicons.glyphMap; tint: 'tintBlue' | 'tintPurple' | 'tintGreen' | 'tintOrange'; title: string; children: React.ReactNode; side?: boolean }) {
  if (side) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <ListItem icon={icon} tint={tint} tinted title={title} />
        </View>
        <View style={{ width: 150 }}>{children}</View>
      </View>
    );
  }
  return (
    <View style={{ gap: spacing.sm, paddingVertical: spacing.sm }}>
      <ListItem icon={icon} tint={tint} tinted title={title} />
      <View style={{ marginTop: -spacing.sm }}>{children}</View>
    </View>
  );
}

/** Units, theme, rest timer (+ optional extra rows like "Redo setup"). */
export function PreferencesSection({ enterIndex, extra, latestWeightKg }: { enterIndex?: number; extra?: React.ReactNode; latestWeightKg?: number | null }) {
  const units = useSettings((s) => s.units);
  const theme = useSettings((s) => s.theme);
  const rest = useSettings((s) => s.defaultRestSeconds);
  const clip = useSettings((s) => s.clipboardAccess);
  const set = useSettings((s) => s.set);
  const [restOpen, setRestOpen] = useState(false);
  const { c } = useTheme();
  return (
    <Section title="Preferences" enterIndex={enterIndex}>
      <InlineRow icon="color-palette-outline" tint="tintBlue" title="Theme">
        <Segmented<ThemePref>
          value={theme}
          onChange={(t) => set({ theme: t })}
          options={[
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
      </InlineRow>
      <Divider />
      <InlineRow icon="scale-outline" tint="tintBlue" title="Weight & body" side>
        <Segmented<WeightUnit> value={units.weight} onChange={(weight) => set({ units: { ...units, weight } })} options={[{ value: 'kg', label: 'kg·cm' }, { value: 'lb', label: 'lb·in' }]} />
      </InlineRow>
      <InlineRow icon="map-outline" tint="tintBlue" title="Distance" side>
        <Segmented<DistanceUnit> value={units.distance} onChange={(distance) => set({ units: { ...units, distance } })} options={[{ value: 'km', label: 'km' }, { value: 'mi', label: 'mi' }]} />
      </InlineRow>
      <InlineRow icon="water-outline" tint="tintBlue" title="Water" side>
        <Segmented<WaterUnit> value={units.water} onChange={(water) => set({ units: { ...units, water } })} options={[{ value: 'ml', label: 'ml' }, { value: 'floz', label: 'fl oz' }]} />
      </InlineRow>
      <Divider />
      <ListItem icon="timer-outline" tint="tintBlue" tinted title="Default rest timer" value={formatDuration(rest)} onPress={() => setRestOpen(true)} />
      <ListItem
        icon="clipboard-outline"
        tint="tintBlue"
        tinted
        title="Read AI answers from clipboard"
        subtitle={clip === 'ask' ? 'Asks the next time you copy a prompt' : 'After you copy the AI prompt'}
        right={
          <Switch
            value={clip === 'allow'}
            onValueChange={(on) => set({ clipboardAccess: on ? 'allow' : 'never' })}
            trackColor={{ true: c.accent, false: c.border }}
            thumbColor={c.white}
          />
        }
      />
      <ListItem
        icon="refresh-circle-outline"
        tint="tintBlue"
        tinted
        title="Redo setup"
        subtitle="Recalculate your targets from your goal and body"
        onPress={() => {
          seedOnboarding(latestWeightKg ?? null, true);
          router.push('/onboarding');
        }}
      />
      {extra}
      <Sheet visible={restOpen} onClose={() => setRestOpen(false)} title="Default rest timer">
        <WorkoutSection bare />
      </Sheet>
    </Section>
  );
}

/** Name + e-mail. */
export function AccountSection({ name, email, onEditName, enterIndex }: { name: string; email: string; onEditName: () => void; enterIndex?: number }) {
  return (
    <Section title="Account" enterIndex={enterIndex}>
      <ListItem icon="person-outline" tint="tintPurple" tinted title="Name" value={name || 'Add'} onPress={onEditName} />
      <ListItem icon="mail-outline" tint="tintPurple" tinted title="E-mail" value={email} chevron={false} />
    </Section>
  );
}

const STATUS_TEXT: Record<string, string> = {
  idle: 'Not checked',
  checking: 'Checking…',
  downloading: 'Downloading…',
  ready: 'Restart to update',
  'up-to-date': 'Up to date',
  error: 'Check failed',
  disabled: 'Dev build',
};

/** What's new, updates, sync, technical details (collapsed). */
export function AppSection({ enterIndex }: { enterIndex?: number }) {
  const { c } = useTheme();
  const info = getUpdateInfo();
  const { status, error, lastCheckedAt } = useUpdateState();
  const pending = useQueue((s) => s.ops.length);
  const failed = useQueue((s) => s.failed);
  const lastSync = useQueue((s) => s.lastSyncAt);
  const [notes, setNotes] = useState(false);
  const [tech, setTech] = useState(false);
  const rows: [string, string][] = [
    ['Build label', info.buildLabel],
    ['App version', info.appVersion],
    ['Update ID', info.updateId],
    ['Update message', info.updateMessage],
    ['Created at', info.createdAt],
    ['Channel', info.channel],
    ['Runtime version', info.runtimeVersion],
    ['Commit', info.commit],
    ['Last update check', lastCheckedAt ? new Date(lastCheckedAt).toLocaleTimeString() : '—'],
    ['Sync queue', pending ? `${pending} pending` : 'empty'],
    ['Last sync', lastSync ? new Date(lastSync).toLocaleTimeString() : '—'],
    ['Rejected changes', String(failed.length)],
  ];
  return (
    <Section title="App" enterIndex={enterIndex}>
      <ListItem icon="sparkles-outline" tint="tintGreen" tinted title="What's new" onPress={() => setNotes(true)} />
      <ListItem
        icon={status === 'ready' ? 'refresh' : 'cloud-download-outline'}
        tint="tintGreen"
        tinted
        title={status === 'ready' ? 'Restart to apply update' : 'Check for updates'}
        subtitle={`Build ${info.buildLabel}${error ? ` · ${error}` : ''}`}
        value={STATUS_TEXT[status]}
        onPress={() => (status === 'ready' ? void applyUpdate() : void checkAndFetchUpdate())}
      />
      <ListItem
        icon="sync-outline"
        tint="tintGreen"
        tinted
        title="Sync now"
        subtitle={failed.length ? `${failed.length} change(s) rejected by the server` : undefined}
        value={pending ? `${pending} pending` : 'All synced'}
        onPress={() => void flushQueue().then(() => toast.info('Sync finished'))}
      />
      <Divider />
      <Pressable onPress={() => setTech((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, gap: spacing.md }}>
        <View style={{ width: 34, height: 34, borderRadius: radius.md, backgroundColor: c.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="code-slash-outline" size={18} color={c.textSecondary} />
        </View>
        <Text weight="medium" style={{ flex: 1 }}>
          Technical details
        </Text>
        <Ionicons name={tech ? 'chevron-up' : 'chevron-down'} size={18} color={c.textMuted} />
      </Pressable>
      {tech ? (
        <Animated.View entering={FadeIn.duration(200)} style={{ gap: spacing.xs, paddingBottom: spacing.md }}>
          {rows.map(([k, v]) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
              <Text size="sm" color="textSecondary">
                {k}
              </Text>
              <Text size="sm" weight={k === 'Build label' ? 'bold' : 'regular'} color={k === 'Build label' ? 'accent' : 'text'} style={{ flexShrink: 1, textAlign: 'right' }} selectable>
                {v}
              </Text>
            </View>
          ))}
          {failed.length ? (
            <>
              <Text size="sm" color="danger">
                Last rejection: {failed[failed.length - 1].lastError ?? 'unknown'}
              </Text>
              <Button title="Clear rejected changes" variant="ghost" small onPress={() => useQueue.getState().clearFailed()} />
            </>
          ) : null}
        </Animated.View>
      ) : null}
      <WhatsNewSheet visible={notes} onClose={() => setNotes(false)} notes={RELEASE_NOTES} history />
    </Section>
  );
}

/** Export (one JSON file with all data). */
export function DataSection({ enterIndex }: { enterIndex?: number }) {
  const [open, setOpen] = useState(false);
  return (
    <Section title="Your data" enterIndex={enterIndex}>
      <ListItem icon="download-outline" tint="tintGreen" tinted title="Export my data" subtitle="One JSON file · share or save" onPress={() => setOpen(true)} />
      <ExportSheet visible={open} onClose={() => setOpen(false)} />
    </Section>
  );
}

/** Sign out / delete data (danger zone). */
export function DangerSection({ onSignOut, onDelete, busy, enterIndex }: { onSignOut: () => void; onDelete: () => void; busy: boolean; enterIndex?: number }) {
  return (
    <Section title="Danger zone" enterIndex={enterIndex}>
      <ListItem icon="log-out-outline" title="Sign out" danger tinted onPress={onSignOut} chevron={false} />
      <ListItem icon="trash-outline" title={busy ? 'Deleting…' : 'Delete all my data'} danger tinted onPress={onDelete} chevron={false} />
    </Section>
  );
}
