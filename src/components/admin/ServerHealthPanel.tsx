import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Send,
  Mail,
  Server,
  KeyRound,
  Eye,
  ExternalLink,
} from 'lucide-react';
import type {
  EmailNotificationLog,
  ResendKeyValidity,
  ServerHealthReport,
  WebsiteContent,
} from '../../types';
import { fetchServerHealthApi } from '../../services/emailApi';

interface ServerHealthPanelProps {
  adminEmail: string;
  adminName?: string;
  storeContent: WebsiteContent;
  isSendingHelloWorld: boolean;
  onSendHelloWorld: (recipientEmail: string, adminName?: string) => Promise<EmailNotificationLog | null>;
  onOpenEmailLogs?: () => void;
  onPreviewLog?: (log: EmailNotificationLog) => void;
}

function getKeyValidityMeta(validity: ResendKeyValidity): {
  label: string;
  sublabel: string;
  badgeClass: string;
  cardClass: string;
  tone: 'success' | 'warning' | 'error';
} {
  switch (validity) {
    case 'valid_full':
      return {
        label: 'Valid (Full Access)',
        sublabel: 'Live Resend read-only check passed',
        badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-500/40',
        cardClass: 'border-emerald-500/30 bg-emerald-950/20',
        tone: 'success',
      };
    case 'valid_sending':
      return {
        label: 'Valid (Sending Scope)',
        sublabel: 'Authenticated sending-only Resend key',
        badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-500/40',
        cardClass: 'border-emerald-500/30 bg-emerald-950/20',
        tone: 'success',
      };
    case 'malformed':
      return {
        label: 'Invalid Key Format',
        sublabel: 'Key present but fails re_ format check',
        badgeClass: 'bg-rose-950 text-rose-300 border-rose-500/40',
        cardClass: 'border-rose-500/30 bg-rose-950/20',
        tone: 'error',
      };
    case 'invalid':
      return {
        label: 'Rejected by Resend',
        sublabel: 'Live Resend API rejected the key',
        badgeClass: 'bg-rose-950 text-rose-300 border-rose-500/40',
        cardClass: 'border-rose-500/30 bg-rose-950/20',
        tone: 'error',
      };
    case 'unreachable':
      return {
        label: 'Resend Unreachable',
        sublabel: 'Network or upstream verification failure',
        badgeClass: 'bg-amber-950 text-amber-300 border-amber-500/40',
        cardClass: 'border-amber-500/30 bg-amber-950/20',
        tone: 'warning',
      };
    case 'missing':
    default:
      return {
        label: 'Key Missing (Preview Mode)',
        sublabel: 'RESEND_API_KEY not found in server environment',
        badgeClass: 'bg-amber-950 text-amber-300 border-amber-500/40',
        cardClass: 'border-amber-500/30 bg-amber-950/20',
        tone: 'warning',
      };
  }
}

export const ServerHealthPanel: React.FC<ServerHealthPanelProps> = ({
  adminEmail,
  adminName,
  storeContent,
  isSendingHelloWorld,
  onSendHelloWorld,
  onOpenEmailLogs,
  onPreviewLog,
}) => {
  const [health, setHealth] = useState<ServerHealthReport | null>(null);
  const [isChecking, setIsChecking] = useState<boolean>(true);
  const [lastHelloLog, setLastHelloLog] = useState<EmailNotificationLog | null>(null);

  const runHealthCheck = useCallback(async () => {
    setIsChecking(true);
    try {
      const report = await fetchServerHealthApi(storeContent.contactEmail);
      setHealth(report);
    } finally {
      setIsChecking(false);
    }
  }, [storeContent.contactEmail]);

  useEffect(() => {
    runHealthCheck();
  }, [runHealthCheck]);

  const handleQuickHelloWorld = async () => {
    if (!adminEmail || isSendingHelloWorld) return;
    const log = await onSendHelloWorld(adminEmail, adminName);
    if (log) {
      setLastHelloLog(log);
    }
  };

  const validityMeta = health
    ? getKeyValidityMeta(health.keyValidity)
    : getKeyValidityMeta('missing');

  const checkedTimeLabel = health?.checkedAt
    ? new Date(health.checkedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '--:--:--';

  return (
    <section
      aria-label="Server Health"
      className="glass-panel p-6 rounded-2xl border border-[#D6A66A]/20 space-y-5"
    >
      {/* Panel Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-[#D6A66A]/15 border border-[#D6A66A]/30 text-[#D6A66A] shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="font-serif text-lg text-[#F5EFE6]">Server Health</h3>
              {health && (
                <span
                  className={`px-2.5 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider font-semibold border ${validityMeta.badgeClass}`}
                >
                  {isChecking ? 'Checking...' : validityMeta.label}
                </span>
              )}
            </div>
            <p className="text-xs text-[#D9C5AE]/80 font-light">
              Read-only server diagnostic verifying <code className="text-[#D6A66A]">RESEND_API_KEY</code> presence and live Resend API validity without exposing secrets.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={runHealthCheck}
            disabled={isChecking}
            className="px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#D6A66A] hover:text-[#F5EFE6] bg-[#38251D]/60 hover:bg-[#38251D] border border-[#D6A66A]/30 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
            <span>{isChecking ? 'Checking...' : 'Re-check Health'}</span>
          </button>

          <button
            type="button"
            onClick={handleQuickHelloWorld}
            disabled={isSendingHelloWorld || !adminEmail}
            title={
              adminEmail
                ? `Send Hello World test email to ${adminEmail}`
                : 'No administrator email available'
            }
            className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all cursor-pointer shadow-md flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {isSendingHelloWorld ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>{isSendingHelloWorld ? 'Sending...' : "Send 'Hello World' Email"}</span>
          </button>
        </div>
      </div>

      {/* 3-Column Read-Only Diagnostic Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Column 1: Express Server Status */}
        <div
          className={`p-4 rounded-xl border space-y-2 ${
            health?.serverOk
              ? 'bg-emerald-950/20 border-emerald-500/25'
              : 'bg-[#24150F]/70 border-[#D6A66A]/15'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#D9C5AE]/70 flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5 text-[#D6A66A]" />
              <span>Express Server</span>
            </span>
            {health?.serverOk ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            )}
          </div>
          <div className="font-serif text-base font-semibold text-[#F5EFE6]">
            {isChecking && !health ? 'Verifying...' : health?.serverOk ? 'Online & Responsive' : 'Offline'}
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-[#D9C5AE]/70 tabular-nums pt-1 border-t border-[#D6A66A]/10">
            <span>Env: {health?.environment || 'unknown'}</span>
            <span>{checkedTimeLabel}</span>
          </div>
        </div>

        {/* Column 2: RESEND_API_KEY Presence & Validity */}
        <div className={`p-4 rounded-xl border space-y-2 ${health ? validityMeta.cardClass : 'bg-[#24150F]/70 border-[#D6A66A]/15'}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#D9C5AE]/70 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-[#D6A66A]" />
              <span>RESEND_API_KEY</span>
            </span>
            {validityMeta.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : validityMeta.tone === 'error' ? (
              <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            )}
          </div>
          <div className="font-serif text-base font-semibold text-[#F5EFE6]">
            {isChecking && !health ? 'Validating...' : validityMeta.label}
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-[#D9C5AE]/70 tabular-nums pt-1 border-t border-[#D6A66A]/10">
            <span>
              Present: {health?.keyPresent ? 'Yes' : 'No'} · Format:{' '}
              {health?.keyFormatValid ? 'Valid (re_)' : health?.keyPresent ? 'Invalid' : 'N/A'}
            </span>
            {typeof health?.verifiedDomainsCount === 'number' && (
              <span>{health.verifiedDomainsCount} verified</span>
            )}
          </div>
        </div>

        {/* Column 3: Sender & Admin Target */}
        <div className="p-4 rounded-xl bg-[#24150F]/70 border border-[#D6A66A]/15 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#D9C5AE]/70 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#D6A66A]" />
              <span>Admin Test Target</span>
            </span>
            <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#38251D] text-[#D6A66A] border border-[#D6A66A]/20">
              {health?.provider || 'preview'}
            </span>
          </div>
          <div className="font-mono text-xs font-semibold text-[#F5EFE6] truncate" title={adminEmail}>
            {adminEmail || 'No admin email signed in'}
          </div>
          <div
            className="text-[11px] font-mono text-[#D9C5AE]/70 truncate pt-1 border-t border-[#D6A66A]/10"
            title={health?.fromAddress}
          >
            From: {health?.fromAddress || `Aroma House <${storeContent.contactEmail || 'concierge@aromahouse.com'}>`}
          </div>
        </div>
      </div>

      {/* Diagnostic Detail Banner */}
      {health && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            validityMeta.tone === 'success'
              ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-200'
              : validityMeta.tone === 'error'
              ? 'bg-rose-950/50 border-rose-500/40 text-rose-200'
              : 'bg-amber-950/40 border-amber-500/30 text-amber-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {validityMeta.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : validityMeta.tone === 'error' ? (
              <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span>{health.detailMessage}</span>
          </div>
          {onOpenEmailLogs && (
            <button
              type="button"
              onClick={onOpenEmailLogs}
              className="text-[11px] font-mono text-[#D6A66A] hover:underline flex items-center gap-1 shrink-0 cursor-pointer self-start sm:self-auto"
            >
              <span>Open Email Logs</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Last 'Hello World' Dispatch Result Bar */}
      {lastHelloLog && (
        <div className="p-3.5 rounded-xl bg-[#24150F]/80 border border-[#D6A66A]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#F5EFE6]">Last &apos;Hello World&apos; Dispatch:</span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold border ${
                  lastHelloLog.status === 'sent'
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-500/40'
                    : lastHelloLog.status === 'failed'
                    ? 'bg-rose-950 text-rose-300 border-rose-500/40'
                    : 'bg-amber-950 text-amber-300 border-amber-500/40'
                }`}
              >
                {lastHelloLog.status} ({lastHelloLog.deliveryMode})
              </span>
              <span className="font-mono text-[11px] text-[#D9C5AE]/80">
                To: {lastHelloLog.recipientEmail}
              </span>
            </div>
            <div className="text-[11px] font-mono text-[#D9C5AE]/70">
              {lastHelloLog.providerMessageId
                ? `Resend Message ID: ${lastHelloLog.providerMessageId}`
                : lastHelloLog.errorMessage || `Ref: ${lastHelloLog.orderId}`}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onPreviewLog && (
              <button
                type="button"
                onClick={() => onPreviewLog(lastHelloLog)}
                className="px-3 py-1.5 rounded-lg glass-card text-[11px] font-mono text-[#D6A66A] hover:text-[#F5EFE6] border border-[#D6A66A]/25 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview Email</span>
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
