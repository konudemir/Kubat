import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { fetchAll } from '@/lib/db';
import { useQueue } from '@/lib/queue/store';
import { supabase } from '@/lib/supabase';
import { BUILD_LABEL } from '@/lib/version';
import { buildExport, EXPORT_TABLES, exportFileName, serializeExport, type ExportTable, type KubatExport } from './logic';

export type PreparedExport = { doc: KubatExport; json: string; fileName: string };

/** Fetch every table (paged), overlay unsynced local changes, serialize. */
export async function prepareExport(userId: string): Promise<PreparedExport> {
  const rows: Partial<Record<ExportTable, ({ id: string } & Record<string, unknown>)[]>> = {};
  for (const tv of EXPORT_TABLES) {
    rows[tv] = await fetchAll<{ id: string } & Record<string, unknown>>((from, to) =>
      supabase.from(tv).select('*').eq('user_id', userId).order('created_at').order('id').range(from, to),
    );
  }
  const now = new Date();
  const doc = buildExport({ userId, rows, pending: useQueue.getState().ops, exportedAt: now, appBuild: BUILD_LABEL });
  return { doc, json: serializeExport(doc), fileName: exportFileName(now) };
}

/** Write the .json to the cache folder and open the system share sheet with the file (web: download it). */
export async function shareExport(p: PreparedExport): Promise<void> {
  if (Platform.OS === 'web') return downloadOnWeb(p);
  const file = new File(Paths.cache, p.fileName);
  if (file.exists) file.delete();
  file.create();
  file.write(p.json);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: p.fileName, UTI: 'public.json' });
}

/** Let the user pick a folder and write the .json file there. Returns false if cancelled. */
export async function saveExportToFolder(p: PreparedExport): Promise<boolean> {
  if (Platform.OS === 'web') {
    downloadOnWeb(p);
    return true;
  }
  let dir: Directory;
  try {
    dir = await Directory.pickDirectoryAsync();
  } catch {
    return false; // picker dismissed
  }
  const file = dir.createFile(p.fileName, 'application/json');
  await file.write(p.json);
  return true;
}

function downloadOnWeb(p: PreparedExport) {
  const g = globalThis as unknown as {
    document?: { createElement: (tv: string) => { href: string; download: string; click: () => void } };
    URL: { createObjectURL: (b: Blob) => string; revokeObjectURL: (u: string) => void };
  };
  if (!g.document) return;
  const url = g.URL.createObjectURL(new Blob([p.json], { type: 'application/json' }));
  const a = g.document.createElement('a');
  a.href = url;
  a.download = p.fileName;
  a.click();
  g.URL.revokeObjectURL(url);
}
