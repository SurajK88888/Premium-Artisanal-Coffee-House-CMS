import React, { useMemo, useState } from 'react';
import { X, Printer, Download, Coffee, FileText } from 'lucide-react';
import { Order, WebsiteContent } from '../../types';
import { downloadOrderInvoicePdf } from '../../utils/invoicePdf';
import { useTaxCalculation } from '../../hooks/useTaxCalculation';

interface OrderInvoiceModalProps {
  order: Order | null;
  storeContent: WebsiteContent;
  onClose: () => void;
  onNotify?: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export const OrderInvoiceModal: React.FC<OrderInvoiceModalProps> = ({
  order,
  storeContent,
  onClose,
  onNotify,
}) => {
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const { calculateForOrder } = useTaxCalculation({
    storeContentOverride: storeContent,
  });

  const invoiceMath = useMemo(() => calculateForOrder(order), [calculateForOrder, order]);

  if (!order) return null;

  const formattedIssuedDate = new Date(order.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const formattedIssuedTime = new Date(order.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleBrowserPrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    if (isDownloadingPdf || !order) return;
    setIsDownloadingPdf(true);

    try {
      const result = downloadOrderInvoicePdf(order, storeContent, { taxSummary: invoiceMath });
      onNotify?.(`Downloaded PDF invoice ${result.invoiceNumber}`, 'success');
    } catch (err: any) {
      console.error('PDF invoice generation error:', err);
      onNotify?.('Could not generate PDF file. Try using Print Invoice instead.', 'error');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="invoice-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl glass-panel rounded-3xl border border-[#D6A66A]/35 shadow-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
      >
        {/* Top Control Bar (Excluded from Print Sheet) */}
        <div className="px-6 py-4 border-b border-[#D6A66A]/20 flex flex-wrap items-center justify-between gap-3 bg-[#180D09]/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#D6A66A]/20 text-[#D6A66A] border border-[#D6A66A]/30">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#D6A66A] block">
                Accounting &amp; Order Record
              </span>
              <h3 id="invoice-modal-title" className="font-serif text-lg text-[#F5EFE6]">
                Invoice {invoiceMath.invoiceNumber}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleBrowserPrint}
              className="px-3.5 py-2 text-xs font-mono font-semibold uppercase tracking-wider text-[#F5EFE6] bg-[#38251D] hover:bg-[#4b3228] border border-[#D6A66A]/35 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5 text-[#D6A66A]" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider text-[#180D09] bg-[#D6A66A] hover:bg-[#c99557] rounded-xl transition-all shadow-md cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloadingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice preview"
              className="p-2 text-[#D9C5AE] hover:text-[#D6A66A] rounded-xl cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable White-Paper Invoice Sheet */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-8 bg-[#120906]/70">
          <div
            id="invoice-print-sheet"
            className="bg-white text-[#180D09] rounded-2xl p-6 sm:p-10 shadow-2xl border border-[#D6A66A]/40 space-y-7 max-w-2xl mx-auto"
          >
            {/* Invoice Store & Reference Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b-2 border-[#D6A66A]/40">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Coffee className="w-5 h-5 text-[#9C6B34]" />
                  <h4 className="font-serif text-2xl font-bold tracking-wide text-[#180D09]">
                    AROMA HOUSE
                  </h4>
                </div>
                <p className="text-[11px] font-mono uppercase tracking-widest text-[#9C6B34] font-semibold">
                  Specialty Coffee Roasters &amp; Atelier
                </p>
                <div className="text-xs text-[#4A3B31] pt-1 space-y-0.5">
                  <p>{storeContent.address || '742 Roastery Lane, Artisan District'}</p>
                  <p>
                    {storeContent.contactEmail || 'concierge@aromahouse.com'} ·{' '}
                    {storeContent.contactPhone || '+1 (555) 234-8910'}
                  </p>
                </div>
              </div>

              <div className="sm:text-right font-mono space-y-1">
                <div className="text-xs uppercase tracking-widest text-[#9C6B34] font-bold">
                  Tax Invoice
                </div>
                <div className="text-lg font-bold text-[#180D09]">{invoiceMath.invoiceNumber}</div>
                <div className="text-xs text-[#4A3B31]">Order Ref: #{order.id}</div>
                <div className="text-xs text-[#4A3B31]">
                  Issued: {formattedIssuedDate} · {formattedIssuedTime}
                </div>
                <div className="pt-1">
                  <span className="inline-block px-2.5 py-0.5 rounded text-[10px] uppercase font-bold bg-[#F6EFE6] text-[#7A5124] border border-[#D6A66A]/50">
                    Status: {order.orderStatus}
                  </span>
                </div>
              </div>
            </div>

            {/* Customer & Fulfillment Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#9C6B34] font-bold block">
                  Billed To
                </span>
                <div className="font-semibold text-sm text-[#180D09] flex items-center gap-2">
                  <span>{order.customerName}</span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-mono uppercase font-bold bg-[#F6EFE6] text-[#7A5124] border border-[#D6A66A]/40">
                    {invoiceMath.isMemberOrder ? 'Member' : 'Guest'}
                  </span>
                </div>
                <p className="font-mono text-[#4A3B31]">{order.customerEmail}</p>
                <p className="font-mono text-[#4A3B31]">{order.customerPhone}</p>
                {order.customerId && (
                  <p className="font-mono text-[11px] text-[#7A6658]">
                    Member ID: {order.customerId}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 sm:text-right">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#9C6B34] font-bold block">
                  Fulfillment Details
                </span>
                <p className="font-semibold text-sm text-[#180D09] capitalize">
                  {order.deliveryType === 'delivery' ? 'Eco Courier Delivery' : 'Atelier Bar Pickup'}
                </p>
                <p className="font-mono text-[#4A3B31]">
                  {order.deliveryType === 'delivery'
                    ? order.deliveryAddress || 'Address on file'
                    : 'Aroma House Atelier Bar Counter'}
                </p>
              </div>
            </div>

            {order.specialNotes && (
              <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#D6A66A]/35 text-xs">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#9C6B34] font-bold block">
                  Barista Instructions
                </span>
                <p className="text-[#4A3B31] italic mt-0.5">"{order.specialNotes}"</p>
              </div>
            )}

            {/* Itemized Line Items Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-y border-[#180D09]/20 bg-[#FAF6F0] text-[#7A5124] font-mono uppercase text-[10px] tracking-wider">
                    <th className="py-2.5 px-3">Item &amp; Preparation</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-3 text-right">Unit Price</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#180D09]/10">
                  {order.items.map((item, idx) => {
                    const unitPrice = Number(item.product.price) || 0;
                    const qty = Number(item.quantity) || 1;
                    return (
                      <tr key={idx}>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[#180D09]">{item.product.name}</div>
                          <div className="text-[11px] font-mono text-[#6B5749]">
                            {item.size || 'Grande (12oz)'} · {item.temperature || 'Hot'}
                            {item.specialNotes ? ` · "${item.specialNotes}"` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-[#180D09]">{qty}</td>
                        <td className="py-3 px-3 text-right font-mono text-[#4A3B31]">
                          ${unitPrice.toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold text-[#180D09]">
                          ${(unitPrice * qty).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Financial Breakdown */}
            <div className="flex justify-end pt-2">
              <div className="w-full sm:w-72 space-y-2 font-mono text-xs bg-[#FAF6F0] p-4 rounded-xl border border-[#D6A66A]/35">
                <div className="flex justify-between text-[#4A3B31]">
                  <span>Items Subtotal</span>
                  <span>${invoiceMath.itemsSubtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#4A3B31]">
                  <span>Estimated Tax ({invoiceMath.taxRateLabel})</span>
                  <span>${invoiceMath.taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-[#180D09] pt-2 border-t border-[#D6A66A]/40">
                  <span>Grand Total</span>
                  <span className="text-[#9C6B34]">${invoiceMath.grandTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-4 border-t border-[#180D09]/10 text-center text-[11px] font-mono text-[#7A6658]">
              Thank you for choosing Aroma House Roasters · Official Accounting &amp; Order Record
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
