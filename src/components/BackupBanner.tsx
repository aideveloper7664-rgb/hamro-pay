import React, { useEffect, useState } from 'react';
import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { BackupAlert, getBackupAlert } from '../services/backup.service';

interface BackupBannerProps {
  onOpen: () => void;
}

// Shows only when a backup is near / due / overdue. Quietly stays hidden on any error.
export default function BackupBanner({ onOpen }: BackupBannerProps) {
  const [a, setA] = useState<BackupAlert | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () => getBackupAlert().then((r) => { if (alive) setA(r); }).catch(() => { /* ignore */ });
    load();
    const t = setInterval(load, 30 * 60 * 1000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  if (!a || a.storage_enabled === false || a.phase === 'ok' || !a.phase) return null;
  const blocked = a.phase === 'blocked';
  const days = a.days_left != null ? Math.max(Math.ceil(a.days_left), 0) : null;
  const text = blocked
    ? 'New orders are paused because your data backup is overdue. Download your backup and clear it to continue.'
    : a.phase === 'due'
      ? `Your data limit is over. Back up and clear within ${a.blocks_in_days != null ? Math.max(Math.ceil(a.blocks_in_days), 1) : a.grace_days} day(s), or new orders will be paused.`
      : `Data backup needed in ${days === 0 ? 'less than a day' : `${days} day(s)`}. Download a backup and clear it.`;
  const Icon = blocked ? ShieldAlert : AlertTriangle;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-[12.5px] font-semibold cursor-pointer border-b ${blocked ? 'bg-[rgba(255,30,75,0.16)] border-[rgba(255,30,75,0.4)] text-[#ffb3c0]' : 'bg-[rgba(255,184,52,0.12)] border-[rgba(255,184,52,0.35)] text-[#ffd98a]'}`}
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span className="flex-1 min-w-0">{text}</span>
      <span className="shrink-0 underline font-bold">Open Data Backup</span>
    </button>
  );
}
