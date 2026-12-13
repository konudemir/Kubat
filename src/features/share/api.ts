/** Export the share card as a PNG and share it (phone: share sheet; web: Web Share with a file, else download). */
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import type Svg from 'react-native-svg';

import { CARD_H, CARD_W } from './ShareCardSvg';

const FILE = 'kubat-progress.png';

export async function shareCardImage(svg: Svg | null, webContainerId: string): Promise<'shared' | 'downloaded' | 'failed'> {
  if (Platform.OS === 'web') return shareOnWeb(webContainerId);
  if (!svg) return 'failed';
  const base64 = await new Promise<string>((resolve) => svg.toDataURL((b) => resolve(b), { width: CARD_W, height: CARD_H }));
  if (!base64) return 'failed';
  const file = new File(Paths.cache, FILE);
  if (file.exists) file.delete();
  file.create();
  file.write(base64, { encoding: 'base64' });
  await Sharing.shareAsync(file.uri, { mimeType: 'image/png', dialogTitle: 'Kubat', UTI: 'public.png' });
  return 'shared';
}

async function shareOnWeb(containerId: string): Promise<'shared' | 'downloaded' | 'failed'> {
  const el = document.getElementById(containerId)?.querySelector('svg');
  if (!el) return 'failed';
  const clone = el.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('width', String(CARD_W));
  clone.setAttribute('height', String(CARD_H));
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise<void>((ok, fail) => {
      img.onload = () => ok();
      img.onerror = () => fail(new Error('image'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    canvas.getContext('2d')?.drawImage(img, 0, 0, CARD_W, CARD_H);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'));
    if (!blob) return 'failed';
    const file = new globalThis.File([blob], FILE, { type: 'image/png' });
    const nav = navigator as Navigator & { canShare?: (d: { files: globalThis.File[] }) => boolean };
    if (nav.canShare?.({ files: [file] })) {
      try {
        await nav.share({ files: [file] });
        return 'shared';
      } catch {
        // cancelled or not allowed: fall back to a download
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = FILE;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return 'downloaded';
  } catch {
    return 'failed';
  } finally {
    URL.revokeObjectURL(url);
  }
}
