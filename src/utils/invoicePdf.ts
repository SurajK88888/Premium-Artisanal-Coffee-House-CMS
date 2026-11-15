import { jsPDF } from 'jspdf';
import type { Order, WebsiteContent } from '../types';
import type { OrderTaxSummary } from '../hooks/useTaxCalculation';
import { computeTaxBreakdown, formatTaxRateLabel, resolveOrderTaxRate } from './tax';

export interface OrderInvoiceMath {
  invoiceNumber: string;
  itemsSubtotal: number;
  taxRatePercent: number;
  taxAmount: number;
  grandTotal: number;
  isMemberOrder: boolean;
}

export function computeOrderInvoiceMath(
  order: Order | null,
  storeContent?: Partial<WebsiteContent>
): OrderInvoiceMath {
  if (!order) {
    return {
      invoiceNumber: '',
      itemsSubtotal: 0,
      taxRatePercent: resolveOrderTaxRate(null, storeContent),
      taxAmount: 0,
      grandTotal: 0,
      isMemberOrder: false,
    };
  }

  const lineSum = order.items.reduce(
    (sum, item) => sum + (Number(item.product.price) || 0) * (Number(item.quantity) || 0),
    0
  );
  const rawSubtotal = lineSum > 0 ? lineSum : Number(order.totalAmount) || 0;
  const effectiveRate = resolveOrderTaxRate(order, storeContent);
  const breakdown = computeTaxBreakdown(rawSubtotal, effectiveRate);
  const isMemberOrder =
    order.customerRole === 'Member' || order.isGuest === false || Boolean(order.customerId);

  return {
    invoiceNumber: `INV-${order.id}`,
    itemsSubtotal: breakdown.subtotal,
    taxRatePercent: breakdown.taxRatePercent,
    taxAmount: breakdown.taxAmount,
    grandTotal: breakdown.grandTotal,
    isMemberOrder,
  };
}

export interface DownloadOrderInvoicePdfOptions {
  taxSummary?: OrderTaxSummary;
  footerNote?: string;
}

export function downloadOrderInvoicePdf(
  order: Order,
  storeContent: WebsiteContent,
  options?: DownloadOrderInvoicePdfOptions
): OrderInvoiceMath {
  const invoiceMath: OrderInvoiceMath = options?.taxSummary
    ? {
        invoiceNumber: options.taxSummary.invoiceNumber || `INV-${order.id}`,
        itemsSubtotal: options.taxSummary.itemsSubtotal,
        taxRatePercent: options.taxSummary.taxRatePercent,
        taxAmount: options.taxSummary.taxAmount,
        grandTotal: options.taxSummary.grandTotal,
        isMemberOrder: options.taxSummary.isMemberOrder,
      }
    : computeOrderInvoiceMath(order, storeContent);

  const formattedIssuedDate = new Date(order.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const formattedIssuedTime = new Date(order.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const rightX = pageWidth - margin;
  let y = 50;

  // Brand Header
  doc.setFont('times', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(24, 13, 9);
  doc.text('AROMA HOUSE ROASTERS', margin, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(156, 107, 52);
  doc.text('OFFICIAL ORDER INVOICE', rightX, y, { align: 'right' });

  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90, 72, 58);
  doc.text(storeContent.address || '742 Roastery Lane, Artisan District', margin, y);
  doc.text(`Invoice #: ${invoiceMath.invoiceNumber}`, rightX, y, { align: 'right' });

  y += 13;
  doc.text(
    `${storeContent.contactEmail || 'concierge@aromahouse.com'} | ${storeContent.contactPhone || '+1 (555) 234-8910'}`,
    margin,
    y
  );
  doc.text(`Order Ref: #${order.id}`, rightX, y, { align: 'right' });

  y += 13;
  doc.text(`Issued: ${formattedIssuedDate} at ${formattedIssuedTime}`, rightX, y, {
    align: 'right',
  });

  y += 18;
  doc.setDrawColor(214, 166, 106);
  doc.setLineWidth(1.2);
  doc.line(margin, y, rightX, y);

  // Customer & Fulfillment Details
  y += 22;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(156, 107, 52);
  doc.text('BILLED TO', margin, y);
  doc.text('FULFILLMENT & STATUS', pageWidth / 2 + 12, y);

  y += 15;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(24, 13, 9);
  doc.text(order.customerName, margin, y);
  doc.text(
    `${order.deliveryType === 'delivery' ? 'Eco Delivery' : 'Atelier Bar Pickup'}`,
    pageWidth / 2 + 12,
    y
  );

  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(65, 52, 42);
  doc.text(order.customerEmail, margin, y);
  doc.text(`Order Status: ${order.orderStatus.toUpperCase()}`, pageWidth / 2 + 12, y);

  y += 13;
  doc.text(order.customerPhone, margin, y);
  const destText =
    order.deliveryType === 'delivery'
      ? order.deliveryAddress || 'Address on file'
      : 'Aroma House Atelier Bar Counter';
  const destLines = doc.splitTextToSize(`Destination: ${destText}`, pageWidth / 2 - margin - 12);
  doc.text(destLines, pageWidth / 2 + 12, y);

  y += Math.max(14, destLines.length * 12);
  doc.text(
    `Account Type: ${invoiceMath.isMemberOrder ? 'Registered Member' : 'Guest'}${order.customerId ? ` (${order.customerId})` : ''}`,
    margin,
    y
  );

  if (order.specialNotes) {
    y += 18;
    doc.setFillColor(248, 244, 238);
    const noteLines = doc.splitTextToSize(`Barista Notes: "${order.specialNotes}"`, rightX - margin - 16);
    doc.rect(margin, y - 10, rightX - margin, noteLines.length * 12 + 14, 'F');
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(90, 72, 58);
    doc.text(noteLines, margin + 8, y + 3);
    y += noteLines.length * 12 + 8;
  }

  // Line Items Table Header
  y += 24;
  doc.setFillColor(24, 13, 9);
  doc.rect(margin, y - 14, rightX - margin, 22, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(245, 239, 230);
  doc.text('ITEM & PREPARATION', margin + 10, y);
  doc.text('QTY', rightX - 155, y, { align: 'right' });
  doc.text('UNIT PRICE', rightX - 82, y, { align: 'right' });
  doc.text('LINE TOTAL', rightX - 10, y, { align: 'right' });

  y += 20;
  doc.setFont('helvetica', 'normal');
  order.items.forEach((item, index) => {
    if (y > 720) {
      doc.addPage();
      y = 50;
    }

    const unitPrice = Number(item.product.price) || 0;
    const qty = Number(item.quantity) || 1;
    const lineTotal = unitPrice * qty;

    if (index % 2 === 1) {
      doc.setFillColor(250, 247, 242);
      doc.rect(margin, y - 12, rightX - margin, 28, 'F');
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(24, 13, 9);
    doc.text(item.product.name, margin + 10, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(90, 72, 58);
    const optionsText = `${item.size || 'Grande (12oz)'} · ${item.temperature || 'Hot'}${
      item.specialNotes ? ` · "${item.specialNotes}"` : ''
    }`;
    doc.text(optionsText, margin + 10, y + 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(24, 13, 9);
    doc.text(String(qty), rightX - 155, y + 4, { align: 'right' });
    doc.text(`$${unitPrice.toFixed(2)}`, rightX - 82, y + 4, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(`$${lineTotal.toFixed(2)}`, rightX - 10, y + 4, { align: 'right' });

    y += 30;
  });

  // Totals Summary Block
  y += 10;
  doc.setDrawColor(220, 208, 194);
  doc.line(margin, y, rightX, y);
  y += 20;

  const labelX = rightX - 170;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(80, 65, 52);
  doc.text('Items Subtotal:', labelX, y);
  doc.text(`$${invoiceMath.itemsSubtotal.toFixed(2)}`, rightX - 10, y, { align: 'right' });

  y += 16;
  doc.text(`Estimated Tax (${formatTaxRateLabel(invoiceMath.taxRatePercent)}):`, labelX, y);
  doc.text(`$${invoiceMath.taxAmount.toFixed(2)}`, rightX - 10, y, { align: 'right' });

  y += 12;
  doc.setDrawColor(214, 166, 106);
  doc.line(labelX, y, rightX, y);
  y += 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(24, 13, 9);
  doc.text('Grand Total:', labelX, y);
  doc.setTextColor(156, 107, 52);
  doc.text(`$${invoiceMath.grandTotal.toFixed(2)}`, rightX - 10, y, { align: 'right' });

  // Footer Note
  y += 40;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(120, 100, 84);
  doc.text(
    options?.footerNote ||
      'Thank you for choosing Aroma House Roasters — Official order invoice & customer record.',
    pageWidth / 2,
    y,
    { align: 'center' }
  );

  doc.save(`AromaHouse_Invoice_${order.id}.pdf`);
  return invoiceMath;
}
