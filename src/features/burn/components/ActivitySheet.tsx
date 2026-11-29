import { Sheet } from '@/components';
import { t } from '@/lib/i18n';
import type { DistanceUnit } from '@/lib/units';
import type { BurnProfile, Entry } from '../logic/calc';
import { entryName } from '../labels';
import { ActivityPicker } from './ActivityPicker';
import { EntryEditor } from './EntryEditor';

export type SheetState = { mode: 'pick' } | { mode: 'edit'; entry: Entry; isNew: boolean } | null;

type Props = {
  state: SheetState;
  onState: (s: SheetState) => void;
  profile: BurnProfile;
  distanceUnit: DistanceUnit;
  onSave: (e: Entry) => void;
  onRemove: (e: Entry) => void;
};

let seq = 0;

/** Pick from the catalog, then set minutes / effort; or edit an existing row. */
export function ActivitySheet({ state, onState, profile, distanceUnit, onSave, onRemove }: Props) {
  const close = () => onState(null);
  const editing = state?.mode === 'edit' ? state : null;
  return (
    <Sheet visible={!!state} onClose={close} title={editing ? (editing.isNew && !editing.entry.customName && editing.entry.activityId === 'custom' ? t('Something else') : entryName(editing.entry)) : t('Add activity')}>
      {state?.mode === 'pick' ? (
        <ActivityPicker
          profile={profile}
          onPick={(a, customName) =>
            onState({ mode: 'edit', isNew: true, entry: { key: `a:${Date.now()}:${seq++}`, activityId: a.id, customName, minutes: 30, intensity: 'moderate' } })
          }
        />
      ) : editing ? (
        <EntryEditor
          key={editing.entry.key}
          profile={profile}
          initial={editing.entry}
          isNew={editing.isNew}
          distanceUnit={distanceUnit}
          onSave={(e) => {
            onSave(e);
            close();
          }}
          onRemove={
            editing.isNew
              ? undefined
              : () => {
                  onRemove(editing.entry);
                  close();
                }
          }
        />
      ) : null}
    </Sheet>
  );
}
