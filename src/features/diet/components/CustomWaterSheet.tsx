import { useState } from 'react';
import { View } from 'react-native';

import { Button, Chip, Input, Sheet, Text } from '@/components';
import { formatWater, waterToDisplay, trimNumber, type WaterUnit } from '@/lib/units';
import { spacing } from '@/theme';
import { MAX_WATER_ML, parseWaterInput, waterPresets } from '../logic/water';

/** Log any amount of water: type it (in ml / fl oz) or tap a size chip. */
export function CustomWaterSheet({ visible, onClose, unit, onAdd }: { visible: boolean; onClose: () => void; unit: WaterUnit; onAdd: (ml: number) => void }) {
  const [text, setText] = useState('');
  const ml = parseWaterInput(text, unit);
  const close = () => {
    setText('');
    onClose();
  };
  const add = (amount: number) => {
    onAdd(amount);
    close();
  };
  const tooMuch = text.trim() !== '' && ml === null;
  return (
    <Sheet visible={visible} onClose={close} title="Add water" subtitle="Type any amount or pick a size">
      <Input
        value={text}
        onChangeText={setText}
        keyboardType="decimal-pad"
        placeholder={unit === 'ml' ? 'e.g. 330' : 'e.g. 12'}
        suffix={unit === 'ml' ? 'ml' : 'fl oz'}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => ml !== null && add(ml)}
        error={tooMuch ? `Enter between 1 and ${formatWater(MAX_WATER_ML, unit)}` : null}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {waterPresets(unit).chips.map((c) => (
          <Chip key={c} label={unit === 'ml' ? `${c} ml` : `${trimNumber(waterToDisplay(c, unit), 0)} fl oz`} onPress={() => add(c)} />
        ))}
      </View>
      <Button title={ml !== null ? `Add ${formatWater(ml, unit)}` : 'Add'} icon="droplet" disabled={ml === null} onPress={() => ml !== null && add(ml)} />
      <Text size="xs" color="textMuted" align="center">
        Logged to the selected day.
      </Text>
    </Sheet>
  );
}
