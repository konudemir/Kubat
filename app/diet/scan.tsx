import { CameraView, useCameraPermissions } from 'expo-camera';
import { Stack } from 'expo-router';
import { useRef, useState } from 'react';
import { Platform, View } from 'react-native';

import { Button, Card, EmptyState, Input, Screen, ShimmerCard, Text } from '@/components';
import { lookupBarcode, type LookupResult } from '@/features/diet/api/barcode';
import { ScannedFoodCard } from '@/features/diet/components/ScannedFoodCard';
import { isBarcode } from '@/features/diet/logic/barcode';
import { toDraftItem, useMealDraft } from '@/features/diet/state/draft';
import { haptic } from '@/lib/haptics';
import { t } from '@/lib/i18n';
import { radius, spacing } from '@/theme';
import { router } from '@/lib/nav';

type State = { kind: 'scanning' } | { kind: 'loading'; code: string } | ({ code: string } & LookupResult);

/** Diet → Add meal → Scan barcode: camera (or typed code) → Open Food Facts → amount → Review. */
export default function ScanBarcode() {
  const [perm, requestPerm] = useCameraPermissions();
  const [state, setState] = useState<State>({ kind: 'scanning' });
  const [typed, setTyped] = useState('');
  const busy = useRef(false);

  const look = async (code: string) => {
    if (busy.current || !isBarcode(code)) return;
    busy.current = true;
    haptic.select();
    setState({ kind: 'loading', code });
    const r = await lookupBarcode(code.trim());
    setState({ code, ...r });
  };
  const again = () => {
    busy.current = false;
    setState({ kind: 'scanning' });
  };

  const camera =
    Platform.OS === 'web' ? null : !perm ? null : !perm.granted ? (
      <Card style={{ gap: spacing.md }}>
        <Text>{t('Kubat needs the camera to read the barcode. Pictures are not saved or sent anywhere.')}</Text>
        <Button title={t('Allow camera')} icon="barcode" onPress={() => void requestPerm()} />
      </Card>
    ) : (
      <View style={{ height: 280, borderRadius: radius.lg, overflow: 'hidden' }}>
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={state.kind === 'scanning' ? (r) => void look(r.data) : undefined}
        />
      </View>
    );

  return (
    <>
      <Stack.Screen options={{ title: t('Scan barcode') }} />
      <Screen>
        {state.kind === 'scanning' ? (
          <>
            {camera}
            <Text size="sm" color="textSecondary">
              {Platform.OS === 'web' ? t('Type the number under the barcode on the package.') : t('Point the camera at the barcode on the package, or type the number.')}
            </Text>
            <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-end' }}>
              <View style={{ flex: 1 }}>
                <Input value={typed} onChangeText={setTyped} keyboardType="number-pad" placeholder={t('Barcode number')} onSubmitEditing={() => void look(typed)} />
              </View>
              <Button title={t('Look up')} variant="secondary" disabled={!isBarcode(typed)} onPress={() => void look(typed)} />
            </View>
          </>
        ) : state.kind === 'loading' ? (
          <View style={{ gap: spacing.sm }}>
            <Text color="textSecondary">{t('Looking up {code}…', { code: state.code })}</Text>
            <ShimmerCard lines={2} height={96} />
          </View>
        ) : state.kind === 'found' ? (
          <ScannedFoodCard
            food={state.food}
            onAdd={(item) => {
              const d = useMealDraft.getState();
              const existing = d.items.filter((i) => i.name.trim() || Number(i.calories) > 0);
              // A packaged product is a typical "My ingredient": pre-ticked to be saved (untick on Review).
              d.set({ items: [...existing, toDraftItem({ ...item, saveIngredient: true })] });
              if (!d.title.trim()) d.set({ title: item.name });
              haptic.success();
              router.replace('/diet/review');
            }}
            onRescan={again}
          />
        ) : (
          <Card>
            <EmptyState
              icon="barcode"
              title={state.kind === 'offline' ? t('Couldn’t reach Open Food Facts') : state.kind === 'no-nutrition' ? t('No nutrition facts for this product') : t('Product not found')}
              message={state.kind === 'offline' ? t('Check your connection and try again.') : t('Barcode {code}. You can scan again or enter the food yourself.', { code: state.code })}
              action={t('Scan again')}
              onAction={again}
            />
          </Card>
        )}
        <Text size="xs" color="textMuted">
          {t('Product data from Open Food Facts (openfoodfacts.org), shared under the Open Database License. Check the label: entries can be wrong.')}
        </Text>
      </Screen>
    </>
  );
}
