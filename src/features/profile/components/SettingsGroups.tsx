import { useState } from 'react';
import { Switch, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Button, Card, Icon, Label, ListItem, Rows, Segmented, Sheet, Text, type IconName } from '@/components';
import { ExportSheet } from '@/features/export/ExportSheet';
import { WhatsNewSheet } from '@/features/whatsnew/WhatsNew';
import { router } from 'expo-router';
import { seedOnboarding } from '@/features/onboarding/seed';
import { formatDayLabel, formatDuration, formatTime } from '@/lib/dates';
import { CreatineSetupSheet } from '@/features/creatine/CreatineSetupSheet';
import { DailyReminderRow, WaterReminderRow } from '@/features/reminders/components';
import { useQueue } from '@/lib/queue/store';
import { useCrashLog } from '@/lib/crash';
import { flushQueue } from '@/lib/queue/sync';
import { RELEASE_NOTES } from '@/lib/releaseNotes';
import { useSettings, type ThemePref } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { trimNumber, type DistanceUnit, type WaterUnit, type WeightUnit } from '@/lib/units';
import { applyUpdate, checkAndFetchUpdate, getUpdateInfo, useUpdateState } from '@/lib/updates';
import { control, icon, motion, spacing, useTheme } from '@/theme';
import { WorkoutSection } from './SettingsSections';
import { HealthDisclaimer } from '@/features/legal/components/HealthDisclaimer';
import { t, tp, type LangPref, useLangPref } from '@/lib/i18n';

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
  const set = useSettings((s) => s.set);
  const [restOpen, setRestOpen] = useState(false);
  const [creatineOpen, setCreatineOpen] = useState(false);
  const creatine = useSettings((s) => s.creatine);
  const { c } = useTheme();
  const langPref = useLangPref((s) => s.pref);
  const setLangPref = useLangPref((s) => s.setPref);
  return (
    <Section
      title={t('Preferences')}
      enterIndex={enterIndex}
      sheets={
        <>
          <Sheet visible={restOpen} onClose={() => setRestOpen(false)} title={t('Default rest timer')}>
            <WorkoutSection bare />
          </Sheet>
          <CreatineSetupSheet visible={creatineOpen} onClose={() => setCreatineOpen(false)} />
        </>
      }>
      <InlineRow icon="languages" title={t('Language')}>
        <Segmented<LangPref>
          value={langPref}
          onChange={(p) => {
            if (p === langPref) return;
            setLangPref(p);
            // The navigator re-mounts in the new language (root layout); come back here.
            setTimeout(() => router.push('/profile'), 60);
          }}
          options={[
            { value: 'system', label: t('Phone') },
            { value: 'en', label: 'English' },
            { value: 'tr', label: 'Türkçe' },
          ]}
        />
      </InlineRow>
      <InlineRow icon="palette" title={t('Theme')}>
        <Segmented<ThemePref>
          value={theme}
          onChange={(tv) => set({ theme: tv })}
          options={[
            { value: 'light', label: t('Light') },
            { value: 'dark', label: t('Dark') },
          ]}
        />
      </InlineRow>
      <InlineRow icon="weight" title={t('Weight & body')} side>
        <Segmented<WeightUnit> value={units.weight} onChange={(weight) => set({ units: { ...units, weight } })} options={[{ value: 'kg', label: t('kg·cm') }, { value: 'lb', label: t('lb·in') }]} />
      </InlineRow>
      <InlineRow icon="map" title={t('Distance')} side>
        <Segmented<DistanceUnit> value={units.distance} onChange={(distance) => set({ units: { ...units, distance } })} options={[{ value: 'km', label: t('km') }, { value: 'mi', label: t('mi') }]} />
      </InlineRow>
      <InlineRow icon="droplet" title={t('Water')} side>
        <Segmented<WaterUnit> value={units.water} onChange={(water) => set({ units: { ...units, water } })} options={[{ value: 'ml', label: t('ml') }, { value: 'floz', label: t('fl oz') }]} />
      </InlineRow>
      <ListItem icon="timer" title={t('Default rest timer')} value={formatDuration(rest)} onPress={() => setRestOpen(true)} />
      <ListItem
        icon="pill"
        title={t('Creatine')}
        subtitle={creatine.setupDone ? `${trimNumber(creatine.doseG ?? 5, 1)} g · ${t('since {date}', { date: creatine.since ? formatDayLabel(creatine.since) : '—' })}` : t('Not set up')}
        onPress={() => setCreatineOpen(true)}
      />
      <DailyReminderRow kind="weighReminder" icon="bell" title={t('Weigh-in reminder')} />
      <DailyReminderRow kind="creatineReminder" icon="pill" title={t('Creatine reminder')} />
      <WaterReminderRow />
      <ListItem
        icon="clipboard"
        title={t('Read AI answers from clipboard')}
        subtitle={clip === 'ask' ? t('Asks the next time you copy a prompt') : t('After you copy the AI prompt')}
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
        title={t('Redo setup')}
        subtitle={t('Recalculate your targets from your goal and body')}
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
    <Section title={t('Account')} enterIndex={enterIndex}>
      <ListItem icon="user" title={t('Name')} value={name || t('Add')} onPress={onEditName} />
      <ListItem icon="mail" title={t('E-mail')} value={email} chevron={false} />
    </Section>
  );
}

const STATUS_TEXT: Record<string, string> = {
  get idle() { return t('Not checked'); },
  get checking() { return t('Checking…'); },
  get downloading() { return t('Downloading…'); },
  get ready() { return t('Restart to update'); },
  get 'up-to-date'() { return t('Up to date'); },
  get error() { return t('Check failed'); },
  get disabled() { return t('Dev build'); },
};

/** What's new, updates, sync, technical details (collapsed). */
export function AppSection({ enterIndex }: { enterIndex?: number }) {
  const info = getUpdateInfo();
  const { status, error, lastCheckedAt } = useUpdateState();
  const pending = useQueue((s) => s.ops.length);
  const failed = useQueue((s) => s.failed);
  const lastSync = useQueue((s) => s.lastSyncAt);
  const crashes = useCrashLog((s) => s.entries.length);
  const [notes, setNotes] = useState(false);
  const [tech, setTech] = useState(false);
  const rows: [string, string][] = [
    [t('Build label'), info.buildLabel],
    [t('App version'), info.appVersion],
    [t('Update ID'), info.updateId],
    [t('Update message'), info.updateMessage],
    [t('Created at'), info.createdAt],
    [t('Channel'), info.channel],
    [t('Runtime version'), info.runtimeVersion],
    [t('Commit'), info.commit],
    [t('Last update check'), lastCheckedAt ? formatTime(lastCheckedAt) : '—'],
    [t('Sync queue'), pending ? t('{n} pending', { n: pending }) : t('empty')],
    [t('Last sync'), lastSync ? formatTime(lastSync) : '—'],
    [t('Rejected changes'), String(failed.length)],
  ];
  return (
    <Section title={t('App')} enterIndex={enterIndex} sheets={<WhatsNewSheet visible={notes} onClose={() => setNotes(false)} notes={RELEASE_NOTES} history />}>
      <ListItem icon="sparkles" title={t('What\'s new')} onPress={() => setNotes(true)} />
      <ListItem
        icon={status === 'ready' ? 'refresh' : 'cloud-download'}
        title={status === 'ready' ? t('Restart to apply update') : t('Check for updates')}
        subtitle={`${t('Build {label}', { label: info.buildLabel })}${error ? ` · ${error}` : ''}`}
        value={STATUS_TEXT[status]}
        onPress={() => (status === 'ready' ? void applyUpdate() : void checkAndFetchUpdate())}
      />
      <ListItem
        icon="refresh"
        title={t('Sync now')}
        subtitle={failed.length ? tp(failed.length, '{n} change rejected by the server', '{n} changes rejected by the server') : undefined}
        value={pending ? t('{n} pending', { n: pending }) : t('All synced')}
        onPress={() => void flushQueue().then(() => toast.info(t('Sync finished')))}
      />
      <ListItem
        icon="alert"
        title={t('Crash log')}
        subtitle={t('Errors saved on this phone, to copy for a fix')}
        value={crashes ? String(crashes) : t('None')}
        onPress={() => router.push('/crash-log')}
      />
      <View>
      <ListItem icon="code" title={t('Technical details')} chevron={false} right={<Icon name={tech ? 'chevron-up' : 'chevron-down'} size={icon.sm} tone="textMuted" />} onPress={() => setTech((v) => !v)} />
        {tech ? (
          <Animated.View entering={FadeIn.duration(motion.fast)} style={{ gap: spacing.xs, paddingBottom: spacing.md }}>
            {rows.map(([k, v]) => (
              <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
                <Text size="sm" color="textSecondary">
                  {k}
                </Text>
                <Text size="sm" weight={k === t('Build label') ? 'semibold' : 'regular'} style={{ flexShrink: 1, textAlign: 'right' }} selectable>
                  {v}
                </Text>
              </View>
            ))}
            {failed.length ? (
              <>
                <Text size="sm" color="danger">
                  {t('Last rejection: {error}', { error: failed[failed.length - 1].lastError ?? t('unknown') })}
                </Text>
                <Button title={t('Clear rejected changes')} variant="ghost" small onPress={() => useQueue.getState().clearFailed()} />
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
    <Section title={t('Your data')} enterIndex={enterIndex} sheets={<ExportSheet visible={open} onClose={() => setOpen(false)} />}>
      <ListItem icon="download" title={t('Export my data')} subtitle={t('One JSON file · share or save')} onPress={() => setOpen(true)} />
      <ListItem icon="shield" title={t('Privacy')} subtitle={t('Consents, documents, withdraw, delete')} onPress={() => router.push('/privacy')} />
    </Section>
  );
}

/** About: health disclaimer, legal documents, open-source licences. */
export function AboutSection({ enterIndex }: { enterIndex?: number }) {
  const open = (id: string) => router.push({ pathname: '/legal/[id]', params: { id } });
  return (
    <View style={{ gap: spacing.sm }}>
      <Label style={{ paddingHorizontal: spacing.lg }}>{t('About')}</Label>
      <HealthDisclaimer />
      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <Rows inset>
          <ListItem icon="file-text" title={t('Terms of Use')} onPress={() => open('terms')} />
          <ListItem icon="shield" title={t('Privacy Notice')} onPress={() => open('privacy')} />
          <ListItem icon="check-circle" title={t('Health data consent')} onPress={() => open('health_consent')} />
          <ListItem icon="book-open" title={t('Open-source licences')} onPress={() => router.push('/licenses')} />
        </Rows>
      </Card>
    </View>
  );
}

/** Sign out / delete account (danger zone). "Delete all data, keep the account" lives in Privacy. */
export function DangerSection({ onSignOut, enterIndex }: { onSignOut: () => void; enterIndex?: number }) {
  return (
    <Section title={t('Danger zone')} enterIndex={enterIndex}>
      <ListItem icon="log-out" title={t('Sign out')} danger onPress={onSignOut} chevron={false} />
      <ListItem icon="trash" title={t('Delete account')} subtitle={t('Export first, then delete everything for good')} danger onPress={() => router.push('/delete-account')} />
    </Section>
  );
}
