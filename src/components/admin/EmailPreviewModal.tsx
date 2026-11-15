import React, { useState } from 'react';
import {
  X,
  Mail,
  Send,
  CheckCircle2,
  Eye,
  AlertCircle,
  FileText,
  Code2,
  RefreshCw,
} from 'lucide-react';
import { EmailNotificationLog } from '../../types';

interface EmailPreviewModalProps {
  log: EmailNotificationLog | null;
  onClose: () => void;
  onResend: (orderId: string) => Promise<EmailNotificationLog | null>;
  isResending: boolean;
  canResend?: boolean;
}

export const EmailPreviewModal: React.FC<EmailPreviewModalProps> = ({
  log,
  onClose,
  onResend,
  isResending,
  canResend = true,
}) => {
  const [viewMode, setViewMode] = useState<'html' | 'text'>('html');

  if (!log) return null;

  const formattedSentAt = new Date(log.sentAt).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const triggerLabel =
    log.triggerSource === 'auto-confirm'
      ? 'Auto on Confirm'
      : log.triggerSource === 'test-dispatch'
      ? 'Test Email'
      : 'Manual Resend';

  const statusMeta =
    log.status === 'sent'
      ? {
          label: 'Sent Live',
          icon: CheckCircle2,
          classes: 'bg-emerald-950/80 text-emerald-300 border-emerald-500/35',
        }
      : log.status === 'failed'
      ? {
          label: 'Delivery Failed',
          icon: AlertCircle,
          classes: 'bg-rose-950/80 text-rose-300 border-rose-500/35',
        }
      : {
          label: 'Preview Mode',
          icon: Eye,
          classes: 'bg-amber-950/80 text-[#D6A66A] border-[#D6A66A]/35',
        };

  const StatusIcon = statusMeta.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-sm animate-in fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-[#180D09] border border-[#D6A66A]/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#24150F] border-b border-[#D6A66A]/20 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#D6A66A]/15 border border-[#D6A66A]/30 text-[#D6A66A]">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif text-lg sm:text-xl text-[#F5EFE6]">
                Confirmation Email Preview
              </h3>
              <p className="text-[11px] font-mono text-[#D9C5AE]/70 tabular-nums">
                Order #{log.orderId} · Sent {formattedSentAt}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold border whitespace-nowrap ${statusMeta.classes}`}
            >
              <StatusIcon className="w-3.5 h-3.5" />
              <span>{statusMeta.label}</span>
            </span>

            {canResend && log.triggerSource !== 'test-dispatch' && (
              <button
                type="button"
                onClick={() => onResend(log.orderId)}
                disabled={isResending}
                className="px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] disabled:opacity-60 rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {isResending ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>{isResending ? 'Sending...' : 'Resend Email'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close email preview"
              className="p-2 text-[#D9C5AE] hover:text-[#D6A66A] rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Metadata Strip */}
        <div className="px-6 py-4 bg-[#180D09] border-b border-[#D6A66A]/15 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-wider text-[#D9C5AE]/60 block">
              Recipient
            </span>
            <div className="text-[#F5EFE6] font-semibold truncate">{log.recipientName}</div>
            <div className="text-[#D6A66A] truncate">{log.recipientEmail}</div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-wider text-[#D9C5AE]/60 block">
              Subject &amp; Transport
            </span>
            <div className="text-[#F5EFE6] truncate" title={log.subject}>
              {log.subject}
            </div>
            <div className="text-[#D9C5AE]/70 truncate">
              Mode: <span className="uppercase">{log.deliveryMode}</span> · {triggerLabel}
              {log.providerMessageId ? ` · ID: ${log.providerMessageId}` : ''}
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-wider text-[#D9C5AE]/60 block">
              Financial Summary ({log.itemCount} {log.itemCount === 1 ? 'item' : 'items'})
            </span>
            <div className="text-[#D9C5AE]/80 tabular-nums">
              Subtotal ${log.subtotal.toFixed(2)} + Tax
              {typeof log.taxRatePercent === 'number' ? ` (${Number(log.taxRatePercent.toFixed(2))}%)` : ''}{' '}
              ${log.taxAmount.toFixed(2)}
            </div>
            <div className="text-[#D6A66A] font-bold tabular-nums">
              Grand Total: ${log.grandTotal.toFixed(2)}
            </div>
          </div>
        </div>

        {log.errorMessage && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-950/50 border border-rose-500/30 text-xs font-mono text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>Provider error: {log.errorMessage}</span>
          </div>
        )}

        {/* Format Toggle */}
        <div className="px-6 pt-4 pb-2 flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-[#24150F] border border-[#D6A66A]/20 rounded-xl font-mono text-xs">
            <button
              type="button"
              onClick={() => setViewMode('html')}
              className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'html'
                  ? 'bg-[#D6A66A] text-[#180D09] font-bold'
                  : 'text-[#D9C5AE] hover:text-[#F5EFE6]'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Rendered HTML</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('text')}
              className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'text'
                  ? 'bg-[#D6A66A] text-[#180D09] font-bold'
                  : 'text-[#D9C5AE] hover:text-[#F5EFE6]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Plain Text</span>
            </button>
          </div>

          {log.deliveryMode === 'preview' && (
            <span className="text-[11px] font-mono text-[#D9C5AE]/65">
              Captured in preview mode (configure RESEND_API_KEY or SMTP_* for live inbox delivery)
            </span>
          )}
        </div>

        {/* Email Body Viewport */}
        <div className="p-6 pt-2 flex-1 overflow-y-auto">
          {viewMode === 'html' ? (
            <div className="rounded-xl overflow-hidden border border-[#D6A66A]/25 bg-[#F4EFE8]">
              <iframe
                title={`Email preview for order ${log.orderId}`}
                srcDoc={log.htmlBody}
                sandbox=""
                className="w-full h-[460px] border-0 bg-[#F4EFE8]"
              />
            </div>
          ) : (
            <pre className="p-5 rounded-xl bg-[#24150F] border border-[#D6A66A]/20 text-xs font-mono text-[#F5EFE6] whitespace-pre-wrap leading-relaxed">
              {log.textBody}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
};
