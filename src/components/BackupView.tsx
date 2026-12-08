import React, { useCallback, useEffect, useState } from 'react';
import { DatabaseBackup, Download, Trash2, RefreshCw, ShieldCheck, AlertTriangle, CheckCircle2, Loader2, Clock, FileText } from 'lucide-react';
import {
  BackupStatus, BackupSnapshot, getBackupStatus, createBackupSnapshot, downloadBackupZip, clearBackupSnapshot
} from '../services/backup.service';
import { ShowToastFn } from '../services/plans.service';

interface BackupViewProps {
  showToast: ShowToastFn;
  onViewChange?: (view: string) => void;
}

const fmtDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const n = (v: number) => Number(v || 0).toLocaleString('en-IN');

const card = 'rounded-2xl border border-[rgba(255,45,85,0.14)] bg-white/[0.03] p-4 sm:p-5';

export default function BackupView({ showToast, onViewChange }: BackupViewProps) {
  const [status, setStatus] = useState<BackupStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'download' | 'clear' | null>(null);
  const [pending, setPending] = useState<BackupSnapshot | null>(null);   // downloaded, waiting for "delete from DB?"
  const [confirming, setConfirming] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const s = await getBackupStatus();
      setStatus(s);
      // a downloaded-but-not-cleared backup stays available for "Delete now"
      const open = s.snapshots.find((x) => x.status === 'ready' && x.downloaded_at);
      setPending((p) => p || open || null);
    } catch (e: any) {
      setError(e?.code === 'MIGRATION_NEEDED' ? 'Backup is not set up yet on the server (migration 006 pending).' : e?.message || 'Could not load backup status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDownload = async () => {
    if (busy) return;
    setBusy('download');
    try {
      const snap = await createBackupSnapshot();
      await downloadBackupZip(snap.id);
      setPending({ ...snap, downloaded_at: new Date().toISOString() });
      setConfirming(false);
      showToast('Backup downloaded. Check the ZIP before deleting.', 'success');
      load();
    } catch (e: any) {
      showToast(e?.message || 'Backup failed', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleClear = async () => {
    if (!pending || busy) return;
    setBusy('clear');
    try {
      const r = await clearBackupSnapshot(pending.id);
      const total = (Object.values(r.deleted || {}) as number[]).reduce((a, b) => a + b, 0);
      showToast(`${n(total)} records deleted from the database.`, 'success');
      setPending(null);
      setConfirming(false);
      load();
    } catch (e: any) {
      showToast(e?.message || 'Delete failed', 'error');
    } finally {
      setBusy(null);
    }
  };

  const retention = status?.retention_days ?? null;
  const pct = status && retention ? Math.min(100, Math.round((status.age_days / retention) * 100)) : 0;
  const total = status?.total_rows ?? 0;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-5 text-[#fff2f4]">
      <div className="flex items-start gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[rgba(255,45,85,0.14)] text-[#ff4d6d] border border-[rgba(255,45,85,0.3)] shrink-0">
          <DatabaseBackup className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-extrabold leading-tight">Data Backup</h1>
          <p className="text-[12.5px] text-[#a39498] mt-0.5">Download your payments, transactions and orders as PDF + CSV, then free up space.</p>
        </div>
        <button type="button" onClick={() => { setLoading(true); load(); }} className="p-2 rounded-lg text-[#a39498] hover:text-white hover:bg-white/5 cursor-pointer" title="Refresh">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && (
        <div className={`${card} flex items-start gap-3 border-[rgba(255,184,52,0.35)]`}>
          <AlertTriangle className="w-5 h-5 text-[#ffb834] shrink-0 mt-0.5" />
          <p className="text-sm text-[#ffd98a]">{error}</p>
        </div>
      )}

      {!error && loading && !status && (
        <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-24 rounded-2xl bg-white/5 animate-pulse" />)}</div>
      )}

      {status && (
        <div className="space-y-4">
          {/* Plan + retention */}
          <div className={card}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#83686e]">Your plan</div>
                <div className="text-lg font-extrabold">{status.plan}</div>
              </div>
              <div className="text-right">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#83686e]">Data kept in database</div>
                <div className="text-lg font-extrabold">{retention == null ? 'No limit' : `${retention} days`}</div>
              </div>
            </div>
            {retention != null && (
              <div className="mt-4">
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div className={`h-full rounded-full ${status.due ? 'bg-[#ffb834]' : 'bg-[#2bf29a]'}`} style={{ width: `${total ? pct : 0}%` }} />
                </div>
                <div className="flex justify-between text-[11px] text-[#a39498] mt-1.5">
                  <span>Oldest data: {fmtDate(status.oldest)}</span>
                  <span>{status.due ? 'Backup due' : status.days_left != null && total ? `${status.days_left} day(s) left` : ''}</span>
                </div>
              </div>
            )}
            {status.due && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-[rgba(255,184,52,0.1)] border border-[rgba(255,184,52,0.3)] p-3">
                <AlertTriangle className="w-4 h-4 text-[#ffb834] shrink-0 mt-0.5" />
                <p className="text-[12.5px] text-[#ffd98a]">Your data is older than the {retention} days your plan keeps. Download a backup and clear it. You can do this any time, even before the limit.</p>
              </div>
            )}
            <button type="button" onClick={() => onViewChange && onViewChange('pricing')} className="mt-3 text-[12px] font-bold text-[#ff4d6d] hover:underline cursor-pointer">
              Need longer storage? See plans
            </button>
          </div>

          {/* What is stored */}
          <div className={card}>
            <div className="text-sm font-extrabold mb-3">Stored right now</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(Object.entries(status.rows) as [string, { label: string; count: number }][]).map(([k, r]) => (
                <div key={k} className="rounded-xl bg-white/[0.04] border border-white/10 p-3">
                  <div className="text-[11px] text-[#a39498] truncate">{r.label}</div>
                  <div className="text-lg font-extrabold font-mono">{n(r.count)}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Download */}
          <div className={card}>
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-[#ff4d6d] shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-extrabold">Download backup</div>
                <p className="text-[12.5px] text-[#a39498] mt-1">ZIP with month-wise PDF reports (Hamro Pay logo and watermark on every page) and the same data as CSV for Excel. Payments that are still in progress are not included.</p>
              </div>
            </div>
            <button
              type="button"
              disabled={!!busy || total === 0}
              onClick={handleDownload}
              className="mt-4 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-[#ff2d55] to-[#ff5a3c] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {busy === 'download' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {busy === 'download' ? 'Preparing your backup…' : total === 0 ? 'Nothing to back up' : 'Download backup (ZIP)'}
            </button>
          </div>

          {/* After download: delete? */}
          {pending && (
            <div className={`${card} border-[rgba(43,242,154,0.3)]`}>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#2bf29a] shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-extrabold">Backup downloaded ({fmtDate(pending.downloaded_at)})</div>
                  <p className="text-[12.5px] text-[#a39498] mt-1">
                    Open the ZIP and make sure you saved it. Then you can clear this data from our database. Only records included in this backup are deleted; newer data is not touched. Your daily totals are kept.
                  </p>
                </div>
              </div>
              {!confirming ? (
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button type="button" onClick={() => setConfirming(true)} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm text-white bg-[#c81e45] hover:bg-[#e0234f] cursor-pointer">
                    <Trash2 className="w-4 h-4" /> Clear this data from database
                  </button>
                  <button type="button" onClick={() => setPending(null)} className="px-4 py-2.5 rounded-xl font-bold text-sm text-[#a39498] bg-white/5 hover:bg-white/10 cursor-pointer">Keep it for now</button>
                </div>
              ) : (
                <div className="mt-4 rounded-xl bg-[rgba(255,30,75,0.08)] border border-[rgba(255,30,75,0.3)] p-3.5">
                  <p className="text-[12.5px] text-[#ffb3c0] font-semibold">This cannot be undone. Are you sure you saved the ZIP?</p>
                  <div className="mt-3 flex gap-2.5">
                    <button type="button" disabled={busy === 'clear'} onClick={handleClear} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm text-white bg-[#c81e45] hover:bg-[#e0234f] disabled:opacity-60 cursor-pointer">
                      {busy === 'clear' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />} Yes, delete
                    </button>
                    <button type="button" disabled={busy === 'clear'} onClick={() => setConfirming(false)} className="px-4 py-2 rounded-lg font-bold text-sm text-[#a39498] bg-white/5 hover:bg-white/10 cursor-pointer">Cancel</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Rules */}
          <div className={card}>
            <div className="flex items-center gap-2 text-sm font-extrabold mb-2"><ShieldCheck className="w-4 h-4 text-[#2bf29a]" /> How it works</div>
            <ul className="text-[12.5px] text-[#a39498] space-y-1.5 list-disc pl-5">
              <li>Unpaid checkouts (expired, cancelled, failed) are removed automatically after {status.junk_cleanup_days} days. No backup needed, there is no money in them.</li>
              <li>Day-wise totals (number of payments and amount) are kept forever, even after details are deleted.</li>
              <li>Store orders of the current month stay, because your monthly store-order limit is counted from them.</li>
              <li>Payment links and your settings are never deleted.</li>
            </ul>
          </div>

          {/* History */}
          {status.snapshots.length > 0 && (
            <div className={card}>
              <div className="flex items-center gap-2 text-sm font-extrabold mb-3"><Clock className="w-4 h-4 text-[#ff4d6d]" /> Recent backups</div>
              <div className="divide-y divide-white/10">
                {status.snapshots.map((s) => (
                  <div key={s.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                    <div>
                      <div className="font-bold">{fmtDate(s.created_at)}</div>
                      <div className="text-[11px] text-[#83686e]">{n((Object.values(s.counts || {}) as number[]).reduce((a, b) => a + b, 0))} records</div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border ${s.status === 'cleared' ? 'bg-white/5 text-[#a39498] border-white/15' : s.downloaded_at ? 'bg-[rgba(43,242,154,0.12)] text-[#2bf29a] border-[rgba(43,242,154,0.3)]' : 'bg-[rgba(255,184,52,0.12)] text-[#ffb834] border-[rgba(255,184,52,0.3)]'}`}>
                      {s.status === 'cleared' ? 'Cleared from DB' : s.downloaded_at ? 'Downloaded' : 'Not downloaded'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
