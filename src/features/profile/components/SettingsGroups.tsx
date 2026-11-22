import { useState } from 'react';
import { Switch, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Button, Card, Icon, Label, ListItem, Rows, Segmented, Sheet, Text, type IconName } from '@/components';
import { ExportSheet } from '@/features/export/ExportSheet';
import { paletteById } from '@/theme/palettes';
import { WhatsNewSheet } from '@/features/whatsnew/WhatsNew';
import { router } from 'expo-router';
import { seedOnboarding } from '@/features/onboarding/seed';
import { formatDayLabel, formatDuration } from '@/lib/dates';
import { CreatineSetupSheet } from '@/features/creatine/CreatineSetupSheet';
import { WeighReminderRow } from '@/features/body/components/WeighReminder';
import { useQueue } from '@/lib/queue/store';
import { flushQueue } from '@/lib/queue/sync';
import { RELEASE_NOTES } from '@/lib/releaseNotes';
import { useSettings, type ThemePref } from '@/lib/settings';
import { toast } from '@/lib/toast';
import type { DistanceUnit, WaterUnit, WeightUnit } from '@/lib/units';
import { applyUpdate, checkAndFetchUpdate, getUpdateInfo, useUpdateState } from '@/lib/updates';
import { control, icon, motion, spacing, useTheme } from '@/theme';
import { WorkoutSection } from './SettingsSections';
import { HealthDisclaimer } from '@/features/legal/components/HealthDisclaimer';

/** Settings group: small label above a card of rows (no icon tiles, no tints). */
function Section({ title, children, sheets }: { title: string; children: React.ReactNode; enterIndex?: number; sheets?: React.ReactNode }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <Label style={{ paddingHorizontal: spacing.lg }}>{title}</Label>
      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <Rows inset>{children}</Rows>
      </Card>
      {sheets}
    </View>
  );
}

/** A row with a control (segmented) — beside the title, or below it when `side` is false. */
function InlineRow({ icon, title, children, side }: { icon: IconName; title: string; children: React.ReactNode; side?: boolean }) {
  if (side) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <ListItem icon={icon} title={title} />
        </View>
        <View style={{ width: control.md * 3 }}>{children}</View>
      </View>
    );
  }
  return (
    <View style={{ paddingBottom: spacing.md }}>
      <ListItem icon={icon} title={title} />
      {children}
    </View>
  );
}

/** Units, theme, rest timer (+ optional extra rows like "Redo setup"). */
export function PreferencesSection({ enterIndex, extra, latestWeightKg }: { enterIndex?: number; extra?: React.ReactNode; latestWeightKg?: number | null }) {
  const units = useSettings((s) => s.units);
  const theme = useSettings((s) => s.theme);
  const rest = useSettings((s) => s.defaultRestSeconds);
  const clip = useSettings((s) => s.clipboardAccess);
  const paletteId = useSettings((s) => s.paletteId);
  const set = useSettings((s) => s.set);
  const [restOpen, setRestOpen] = useState(false);
  const [creatineOpen, setCreatineOpen] = useState(false);
  const creatine = useSettings((s) => s.creatine);
  const { c } = useTheme();
  return (
    <Section
      title="Preferences"
      enterIndex={enterIndex}
      sheets={
        <>
          <Sheet visible={restOpen} onClose={() => setRestOpen(false)} title="Default rest timer">
            <WorkoutSection bare />
          </Sheet>
          <CreatineSetupSheet visible={creatineOpen} onClose={() => setCreatineOpen(false)} />
        </>
      }>
      <ListItem
        icon="palette"
        title="Palettes (preview)"
        subtitle={paletteId ? `Trying ${paletteById(paletteId)?.name ?? paletteId} · overrides Theme` : 'Try 10 new color palettes'}
        onPress={() => router.push('/palettes')}
      />
      <InlineRow icon="palette" title="Theme">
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
      <InlineRow icon="weight" title="Weight & body" side>
        <Segmented<WeightUnit> value={units.weight} onChange={(weight) => set({ units: { ...units, weight } })} options={[{ value: 'kg', label: 'kg·cm' }, { value: 'lb', label: 'lb·in' }]} />
      </InlineRow>
      <InlineRow icon="map" title="Distance" side>
        <Segmented<DistanceUnit> value={units.distance} onChange={(distance) => set({ units: { ...units, distance } })} options={[{ value: 'km', label: 'km' }, { value: 'mi', label: 'mi' }]} />
      </InlineRow>
      <InlineRow icon="droplet" title="Water" side>
        <Segmented<WaterUnit> value={units.water} onChange={(water) => set({ units: { ...units, water } })} options={[{ value: 'ml', label: 'ml' }, { value: 'floz', label: 'fl oz' }]} />
      </InlineRow>
      <ListItem icon="timer" title="Default rest timer" value={formatDuration(rest)} onPress={() => setRestOpen(true)} />
      <ListItem
        icon="pill"
        title="Creatine"
        subtitle={creatine.setupDone ? `${creatine.doseG ?? 5} g · since ${creatine.since ? formatDayLabel(creatine.since) : '—'}` : 'Not set up'}
        onPress={() => setCreatineOpen(true)}
      />
      <WeighReminderRow />
      <ListItem
        icon="clipboard"
        title="Read AI answers from clipboard"
        subtitle={clip === 'ask' ? 'Asks the next time you copy a prompt' : 'After you copy the AI prompt'}
        right={
          <Switch
            value={clip === 'allow'}
            onValueChange={(on) => set({ clipboardAccess: on ? 'allow' : 'never' })}
            trackColor={{ true: c.accent, false: c.surfaceRaised }}
            thumbColor={c.white}
          />
        }
      />
      <ListItem
        icon="reset"
        title="Redo setup"
        subtitle="Recalculate your targets from your goal and body"
        onPress={() => {
          seedOnboarding(latestWeightKg ?? null, true);
          router.push('/onboarding');
        }}
      />
      {extra}
    </Section>
  );
}

/** Name + e-mail. */
export function AccountSection({ name, email, onEditName, enterIndex }: { name: string; email: string; onEditName: () => void; enterIndex?: number }) {
  return (
    <Section title="Account" enterIndex={enterIndex}>
      <ListItem icon="user" title="Name" value={name || 'Add'} onPress={onEditName} />
      <ListItem icon="mail" title="E-mail" value={email} chevron={false} />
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
    <Section title="App" enterIndex={enterIndex} sheets={<WhatsNewSheet visible={notes} onClose={() => setNotes(false)} notes={RELEASE_NOTES} history />}>
      <ListItem icon="sparkles" title="What's new" onPress={() => setNotes(true)} />
      <ListItem
        icon={status === 'ready' ? 'refresh' : 'cloud-download'}
        title={status === 'ready' ? 'Restart to apply update' : 'Check for updates'}
        subtitle={`Build ${info.buildLabel}${error ? ` · ${error}` : ''}`}
        value={STATUS_TEXT[status]}
        onPress={() => (status === 'ready' ? void applyUpdate() : void checkAndFetchUpdate())}
      />
      <ListItem
        icon="refresh"
        title="Sync now"
        subtitle={failed.length ? `${failed.length} change(s) rejected by the server` : undefined}
        value={pending ? `${pending} pending` : 'All synced'}
        onPress={() => void flushQueue().then(() => toast.info('Sync finished'))}
      />
      <View>
      <ListItem icon="code" title="Technical details" chevron={false} right={<Icon name={tech ? 'chevron-up' : 'chevron-down'} size={icon.sm} tone="textMuted" />} onPress={() => setTech((v) => !v)} />
        {tech ? (
          <Animated.View entering={FadeIn.duration(motion.fast)} style={{ gap: spacing.xs, paddingBottom: spacing.md }}>
            {rows.map(([k, v]) => (
              <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
                <Text size="sm" color="textSecondary">
                  {k}
                </Text>
                <Text size="sm" weight={k === 'Build label' ? 'semibold' : 'regular'} style={{ flexShrink: 1, textAlign: 'right' }} selectable>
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
      </View>
    </Section>
  );
}

/** Export, privacy (consents, documents, withdraw, deletion). */
export function DataSection({ enterIndex }: { enterIndex?: number }) {
  const [open, setOpen] = useState(false);
  return (
    <Section title="Your data" enterIndex={enterIndex} sheets={<ExportSheet visible={open} onClose={() => setOpen(false)} />}>
      <ListItem icon="download" title="Export my data" subtitle="One JSON file · share or save" onPress={() => setOpen(true)} />
      <ListItem icon="shield" title="Privacy" subtitle="Consents, documents, withdraw, delete" onPress={() => router.push('/privacy')} />
    </Section>
  );
}

/** About: health disclaimer, legal documents, open-source licences. */
export function AboutSection({ enterIndex }: { enterIndex?: number }) {
  const open = (id: string) => router.push({ pathname: '/legal/[id]', params: { id } });
  return (
    <View style={{ gap: spacing.sm }}>
      <Label style={{ paddingHorizontal: spacing.lg }}>About</Label>
      <HealthDisclaimer />
      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <Rows inset>
          <ListItem icon="file-text" title="Terms of Use" onPress={() => open('terms')} />
          <ListItem icon="shield" title="Privacy Notice" onPress={() => open('privacy')} />
          <ListItem icon="check-circle" title="Health data consent" onPress={() => open('health_consent')} />
          <ListItem icon="book-open" title="Open-source licences" onPress={() => router.push('/licenses')} />
        </Rows>
      </Card>
    </View>
  );
}

/** Sign out / delete account (danger zone). "Delete all data, keep the account" lives in Privacy. */
export function DangerSection({ onSignOut, enterIndex }: { onSignOut: () => void; enterIndex?: number }) {
  return (
    <Section title="Danger zone" enterIndex={enterIndex}>
      <ListItem icon="log-out" title="Sign out" danger onPress={onSignOut} chevron={false} />
      <ListItem icon="trash" title="Delete account" subtitle="Export first, then delete everything for good" danger onPress={() => router.push('/delete-account')} />
    </Section>
  );
}
