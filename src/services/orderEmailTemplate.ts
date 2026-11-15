import type { Order, WebsiteContent } from '../types.ts';
import { computeTaxBreakdown, formatTaxRateLabel, resolveOrderTaxRate } from '../utils/tax.ts';

export interface OrderEmailSummary {
  subject: string;
  htmlBody: string;
  textBody: string;
  subtotal: number;
  taxRatePercent: number;
  taxAmount: number;
  grandTotal: number;
  itemCount: number;
}

function escapeHtml(value: unknown): string {
  const str = String(value ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function computeOrderFinancials(
  order: Pick<Order, 'items' | 'totalAmount' | 'taxRatePercent'>,
  storeContent?: Partial<WebsiteContent>
) {
  const items = Array.isArray(order.items) ? order.items : [];
  const lineSum = items.reduce((sum, item) => {
    const unitPrice = Number(item?.product?.price) || 0;
    const qty = Math.max(0, Number(item?.quantity) || 0);
    return sum + unitPrice * qty;
  }, 0);

  const rawSubtotal = lineSum > 0 ? lineSum : Number(order.totalAmount) || 0;
  const effectiveRate = resolveOrderTaxRate(order, storeContent);
  const breakdown = computeTaxBreakdown(rawSubtotal, effectiveRate);
  const itemCount = items.reduce((sum, item) => sum + Math.max(0, Number(item?.quantity) || 0), 0);

  return {
    subtotal: breakdown.subtotal,
    taxRatePercent: breakdown.taxRatePercent,
    taxAmount: breakdown.taxAmount,
    grandTotal: breakdown.grandTotal,
    itemCount,
  };
}

export function buildOrderConfirmationEmail(
  order: Order,
  storeContent?: Partial<WebsiteContent>
): OrderEmailSummary {
  const { subtotal, taxRatePercent, taxAmount, grandTotal, itemCount } = computeOrderFinancials(
    order,
    storeContent
  );
  const taxRateLabel = formatTaxRateLabel(taxRatePercent);
  const items = Array.isArray(order.items) ? order.items : [];

  const brandEmail = storeContent?.contactEmail?.trim() || 'concierge@aromahouse.com';
  const brandPhone = storeContent?.contactPhone?.trim() || '+1 (555) 234-8910';
  const brandAddress = storeContent?.address?.trim() || '742 Roastery Lane, Artisan District';
  const orderDate = order.createdAt ? new Date(order.createdAt) : new Date();
  const formattedDate = Number.isNaN(orderDate.getTime())
    ? new Date().toLocaleString()
    : orderDate.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

  const fulfillmentLabel =
    order.deliveryType === 'delivery' ? 'Courier Delivery' : 'Roastery Bar Pickup';
  const readyEstimate =
    order.deliveryType === 'delivery' ? '30 - 40 minutes' : '12 - 15 minutes';

  const subject = `Order #${order.id} Confirmed — Aroma House Roasters`;

  const htmlItemRows =
    items.length > 0
      ? items
          .map((item) => {
            const name = escapeHtml(item?.product?.name || 'Artisan Beverage');
            const size = escapeHtml(item?.size || 'Grande (12oz)');
            const temperature = escapeHtml(item?.temperature || 'Hot');
            const qty = Math.max(1, Number(item?.quantity) || 1);
            const unitPrice = Number(item?.product?.price) || 0;
            const lineTotal = unitPrice * qty;
            const itemNote = item?.specialNotes?.trim()
              ? `<div style="margin-top:4px;font-size:11px;color:#8A5A2B;font-style:italic;">Note: ${escapeHtml(item.specialNotes.trim())}</div>`
              : '';

            return `
              <tr>
                <td style="padding:12px 10px;border-bottom:1px solid #EAE1D5;vertical-align:top;">
                  <div style="font-size:14px;font-weight:600;color:#180D09;">${name}</div>
                  <div style="margin-top:3px;font-size:12px;color:#6E5A49;">${size} &middot; ${temperature}</div>
                  ${itemNote}
                </td>
                <td style="padding:12px 10px;border-bottom:1px solid #EAE1D5;text-align:center;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:13px;color:#3E2A1E;vertical-align:top;">
                  ${qty}
                </td>
                <td style="padding:12px 10px;border-bottom:1px solid #EAE1D5;text-align:right;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:13px;color:#6E5A49;vertical-align:top;">
                  $${unitPrice.toFixed(2)}
                </td>
                <td style="padding:12px 10px;border-bottom:1px solid #EAE1D5;text-align:right;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:13px;font-weight:600;color:#180D09;vertical-align:top;">
                  $${lineTotal.toFixed(2)}
                </td>
              </tr>
            `;
          })
          .join('')
      : `
        <tr>
          <td colspan="4" style="padding:14px 10px;border-bottom:1px solid #EAE1D5;font-size:13px;color:#6E5A49;">
            Custom Roastery Order (#${escapeHtml(order.id)})
          </td>
        </tr>
      `;

  const baristaNoteSection = order.specialNotes?.trim()
    ? `
      <tr>
        <td style="padding:0 28px 20px;">
          <div style="background-color:#FAF4EA;border:1px solid #E5D3B8;border-radius:10px;padding:12px 16px;">
            <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#9C6B34;margin-bottom:4px;">
              Barista Instructions
            </div>
            <div style="font-size:13px;color:#3E2A1E;font-style:italic;">
              "${escapeHtml(order.specialNotes.trim())}"
            </div>
          </div>
        </td>
      </tr>
    `
    : '';

  const addressRow =
    order.deliveryType === 'delivery' && order.deliveryAddress?.trim()
      ? `
        <tr>
          <td style="padding:6px 0;font-size:12px;color:#6E5A49;">Delivery Address</td>
          <td style="padding:6px 0;font-size:12px;font-weight:600;color:#180D09;text-align:right;">
            ${escapeHtml(order.deliveryAddress.trim())}
          </td>
        </tr>
      `
      : '';

  const htmlBody = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4EFE8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#180D09;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F4EFE8;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E5D8C7;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background-color:#180D09;padding:28px;border-bottom:3px solid #D6A66A;">
              <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#D6A66A;font-weight:700;">
                Aroma House Roasters
              </div>
              <h1 style="margin:8px 0 6px;font-size:24px;line-height:1.25;font-weight:600;color:#F5EFE6;">
                Your order has been confirmed
              </h1>
              <p style="margin:0;font-size:13px;line-height:1.5;color:#D9C5AE;">
                Order <strong style="color:#D6A66A;">#${escapeHtml(order.id)}</strong> is confirmed and queued at our barista bar.
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:24px 28px 16px;">
              <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#3E2A1E;">
                Hello <strong>${escapeHtml(order.customerName || 'Valued Guest')}</strong>, thank you for ordering with Aroma House. Here is your confirmed order summary and itemized receipt.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F2;border:1px solid #EAE1D5;border-radius:10px;padding:12px 16px;">
                <tr>
                  <td style="padding:6px 0;font-size:12px;color:#6E5A49;">Order Reference</td>
                  <td style="padding:6px 0;font-size:12px;font-weight:700;color:#180D09;text-align:right;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;">
                    #${escapeHtml(order.id)}
                  </td>
                </tr>
                <tr>
                  <td style="padding:6px 0;font-size:12px;color:#6E5A49;">Confirmed On</td>
                  <td style="padding:6px 0;font-size:12px;color:#180D09;text-align:right;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;">
                    ${escapeHtml(formattedDate)}
                  </td>
                </tr>
                <tr>
                  <td style="padding:6px 0;font-size:12px;color:#6E5A49;">Fulfillment</td>
                  <td style="padding:6px 0;font-size:12px;font-weight:600;color:#180D09;text-align:right;">
                    ${escapeHtml(fulfillmentLabel)} (${escapeHtml(readyEstimate)})
                  </td>
                </tr>
                ${addressRow}
              </table>
            </td>
          </tr>

          ${baristaNoteSection}

          <tr>
            <td style="padding:4px 28px 24px;">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#9C6B34;margin-bottom:10px;">
                Order Summary (${itemCount} ${itemCount === 1 ? 'item' : 'items'})
              </div>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
                <thead>
                  <tr style="background-color:#FAF7F2;border-top:1px solid #E5D8C7;border-bottom:1px solid #D6A66A;">
                    <th style="padding:10px;text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#6E5A49;">Item</th>
                    <th style="padding:10px;text-align:center;font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#6E5A49;">Qty</th>
                    <th style="padding:10px;text-align:right;font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#6E5A49;">Unit</th>
                    <th style="padding:10px;text-align:right;font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#6E5A49;">Total</th>
                  </tr>
                </thead>
                <tbody>
                  ${htmlItemRows}
                </tbody>
              </table>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:16px;">
                <tr>
                  <td style="width:50%;"></td>
                  <td style="width:50%;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="padding:5px 0;font-size:13px;color:#6E5A49;">Subtotal</td>
                        <td style="padding:5px 0;font-size:13px;color:#180D09;text-align:right;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;">
                          $${subtotal.toFixed(2)}
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:5px 0;font-size:13px;color:#6E5A49;">Estimated Tax (${escapeHtml(taxRateLabel)})</td>
                        <td style="padding:5px 0;font-size:13px;color:#180D09;text-align:right;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;">
                          $${taxAmount.toFixed(2)}
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:10px 0 0;border-top:2px solid #D6A66A;font-size:15px;font-weight:700;color:#180D09;">
                          Grand Total
                        </td>
                        <td style="padding:10px 0 0;border-top:2px solid #D6A66A;font-size:16px;font-weight:700;color:#9C6B34;text-align:right;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;">
                          $${grandTotal.toFixed(2)}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="background-color:#FAF7F2;padding:18px 28px;border-top:1px solid #EAE1D5;font-size:12px;line-height:1.5;color:#6E5A49;">
              <div style="font-weight:600;color:#180D09;">Aroma House Roasters</div>
              <div>${escapeHtml(brandAddress)}</div>
              <div>Questions? Contact ${escapeHtml(brandEmail)} or ${escapeHtml(brandPhone)}</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const textLines = [
    `AROMA HOUSE ROASTERS — ORDER CONFIRMED`,
    `Order Reference: #${order.id}`,
    `Customer: ${order.customerName}`,
    `Fulfillment: ${fulfillmentLabel} (Est. ${readyEstimate})`,
  ];

  if (order.deliveryType === 'delivery' && order.deliveryAddress?.trim()) {
    textLines.push(`Delivery Address: ${order.deliveryAddress.trim()}`);
  }
  if (order.specialNotes?.trim()) {
    textLines.push(`Barista Instructions: "${order.specialNotes.trim()}"`);
  }

  textLines.push('', 'ORDERED ITEMS:');
  if (items.length > 0) {
    for (const item of items) {
      const qty = Math.max(1, Number(item?.quantity) || 1);
      const unitPrice = Number(item?.product?.price) || 0;
      const lineTotal = unitPrice * qty;
      textLines.push(
        `- ${qty}x ${item?.product?.name || 'Artisan Beverage'} (${item?.size || 'Grande (12oz)'}, ${
          item?.temperature || 'Hot'
        }) — $${lineTotal.toFixed(2)}`
      );
    }
  } else {
    textLines.push(`- Custom Roastery Order (#${order.id}) — $${subtotal.toFixed(2)}`);
  }

  textLines.push(
    '',
    `Subtotal: $${subtotal.toFixed(2)}`,
    `Estimated Tax (${taxRateLabel}): $${taxAmount.toFixed(2)}`,
    `Grand Total: $${grandTotal.toFixed(2)}`,
    '',
    `Thank you for brewing with Aroma House Roasters.`,
    `${brandAddress} | ${brandEmail} | ${brandPhone}`
  );

  return {
    subject,
    htmlBody,
    textBody: textLines.join('\n'),
    subtotal,
    taxRatePercent,
    taxAmount,
    grandTotal,
    itemCount,
  };
}
