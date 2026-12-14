import { apiCall, API_URL, getApiAuthHeaders } from './api';

export interface BackupSnapshot {
  id: string;
  cutoff: string;
  counts: Record<string, number>;
  status: 'ready' | 'clearing' | 'cleared';
  downloaded_at: string | null;
  cleared_at: string | null;
  cleared_counts: Record<string, number> | null;
  created_at: string;
}

export type BackupPhase = 'ok' | 'warn' | 'due' | 'blocked';

export interface BackupAlert {
  storage_enabled?: boolean;
  phase: BackupPhase;
  days_left?: number | null;
  retention_days?: number | null;
  grace_days?: number;
  blocks_in_days?: number | null;
  plan?: string;
}

export interface BackupStatus {
  storage_enabled?: boolean;
  keep_last?: number;
  plan: string;
  retention_days: number | null;
  rows: Record<string, { label: string; count: number; oldest: string | null }>;
  total_rows: number;
  oldest: string | null;
  age_days: number;
  due: boolean;
  days_left: number | null;
  junk_cleanup_days: number;
  phase: BackupPhase;
  grace_days: number;
  blocks_in_days: number | null;
  est_bytes: number;
  snapshots: BackupSnapshot[];
}

export const getBackupStatus = (): Promise<BackupStatus> => apiCall('/api/backup/status');
export const createBackupSnapshot = (): Promise<BackupSnapshot> => apiCall('/api/backup/snapshots', 'POST', {});
export const setStorageEnabled = (enabled: boolean): Promise<{ storage_enabled: boolean; keep_last: number }> => apiCall('/api/backup/storage', 'POST', { enabled });
export const getBackupAlert = (): Promise<BackupAlert> => apiCall('/api/backup/alert');
// Step 1 of delete: email a 6-digit code to the registered email
export const sendBackupClearCode = (id: string): Promise<{ email: string; expires_in: number; resend_after: number }> =>
  apiCall(`/api/backup/snapshots/${encodeURIComponent(id)}/clear-code`, 'POST', {});
// Step 2: delete with the code
export const clearBackupSnapshot = (id: string, code: string): Promise<{ deleted: Record<string, number> }> =>
  apiCall(`/api/backup/snapshots/${encodeURIComponent(id)}/clear`, 'POST', { confirm: true, code });

// Downloads the ZIP and saves it in the browser. Resolves when the whole file was received.
export async function downloadBackupZip(id: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/backup/snapshots/${encodeURIComponent(id)}/download`, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', ...getApiAuthHeaders() },
      body: '{}',
    });
  } catch {
    throw new Error('Server unreachable, try again in 30 seconds');
  }
  if (!res.ok) {
    let msg = 'Download failed';
    try { msg = (await res.json())?.message || msg; } catch { /* ignore */ }
    throw new Error(msg);
  }
  const blob = await res.blob();
  const m = /filename="?([^";]+)"?/.exec(res.headers.get('Content-Disposition') || '');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = m ? m[1] : 'HamroPay-Backup.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
