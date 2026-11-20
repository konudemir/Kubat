import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button, Label, Sheet, Text } from '@/components';
import { RELEASE_NOTES, type ReleaseNote } from '@/lib/releaseNotes';
import { BUILD_LABEL } from '@/lib/version';
import { radius, spacing, useTheme } from '@/theme';
import { notesToShow } from './logic';
import { useWhatsNew } from './store';

function NoteBlock({ note, showLabel }: { note: ReleaseNote; showLabel: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      {showLabel ? (
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm }}>
          <Text weight="bold" size="lg" style={{ flexShrink: 1 }}>
            {note.title}
          </Text>
          <Label>{note.label}</Label>
        </View>
      ) : null}
      {note.notes.map((line, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' }}>
          <View style={{ width: 24, height: 24, borderRadius: radius.pill, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
            <Ionicons name="sparkles" size={13} color={c.accent} />
          </View>
          <Text style={{ flex: 1 }}>{line}</Text>
        </View>
      ))}
    </View>
  );
}

/** Sheet listing release notes. `history` = all entries (Profile → About). */
export function WhatsNewSheet({ visible, onClose, notes, history }: { visible: boolean; onClose: () => void; notes: readonly ReleaseNote[]; history?: boolean }) {
  return (
    <Sheet visible={visible} onClose={onClose} title={history ? 'Release notes' : "What's new in Kubat"} subtitle={history ? undefined : notes.length === 1 ? notes[0].title : `${notes.length} updates since you last looked`} hideClose={!history}>
      {notes.map((n, i) => (
        <View key={n.label} style={{ gap: spacing.md, marginTop: i ? spacing.md : 0 }}>
          <NoteBlock note={n} showLabel={history || notes.length > 1} />
        </View>
      ))}
      {history ? null : <Button title="Got it" large onPress={onClose} style={{ marginTop: spacing.md }} />}
    </Sheet>
  );
}

/**
 * Mount once for signed-in users: after an update, the first launch on a new
 * build label shows the notes since the last label this device saw.
 * `blocked` defers it (e.g. while onboarding is on screen).
 */
export function WhatsNewHost({ blocked }: { blocked?: boolean }) {
  const lastSeen = useWhatsNew((s) => s.lastSeen);
  const markSeen = useWhatsNew((s) => s.markSeen);
  const [hydrated, setHydrated] = useState(useWhatsNew.persist.hasHydrated());
  const [visible, setVisible] = useState(false);
  const [shown, setShown] = useState<ReleaseNote[]>([]);
  useEffect(() => {
    if (hydrated) return undefined;
    return useWhatsNew.persist.onFinishHydration(() => setHydrated(true));
  }, [hydrated]);
  const notes = useMemo(() => (hydrated ? notesToShow(lastSeen, BUILD_LABEL, RELEASE_NOTES) : []), [hydrated, lastSeen]);

  useEffect(() => {
    if (!hydrated || blocked) return;
    if (notes.length) {
      const t = setTimeout(() => {
        setShown(notes);
        setVisible(true);
      }, 900);
      return () => clearTimeout(t);
    }
    if (lastSeen !== BUILD_LABEL) markSeen(BUILD_LABEL);
    return undefined;
  }, [hydrated, blocked, notes, lastSeen, markSeen]);

  const close = () => {
    setVisible(false);
    markSeen(BUILD_LABEL);
  };
  return <WhatsNewSheet visible={visible} onClose={close} notes={shown} />;
}
