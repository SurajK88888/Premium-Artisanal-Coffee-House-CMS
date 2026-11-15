import { useCallback, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import type { Order, WebsiteContent } from '../types';
import {
  computeTaxBreakdown,
  formatTaxRateLabel,
  normalizeTaxRatePercent,
  resolveOrderTaxRate,
} from '../utils/tax';

export interface TaxSubtotalBreakdown {
  subtotal: number;
  taxRatePercent: number;
  taxRateLabel: string;
  taxAmount: number;
  deliveryFee: number;
  grandTotal: number;
}

export interface OrderTaxSummary {
  invoiceNumber: string;
  itemsSubtotal: number;
  taxRatePercent: number;
  taxRateLabel: string;
  taxAmount: number;
  deliveryFee: number;
  grandTotal: number;
  isMemberOrder: boolean;
}

export interface UseTaxCalculationOptions {
  deliveryFee?: number;
  overrideSubtotal?: number;
  storeContentOverride?: Partial<WebsiteContent>;
}

export interface UseTaxCalculationResult extends TaxSubtotalBreakdown {
  calculateForSubtotal: (subtotal: number, fee?: number) => TaxSubtotalBreakdown;
  calculateForOrder: (
    order: Order | null | undefined,
    fee?: number
  ) => OrderTaxSummary;
}

export function useTaxCalculation(
  options?: UseTaxCalculationOptions
): UseTaxCalculationResult {
  const { content, cartTotal } = useApp();
  const activeContent = options?.storeContentOverride || content;

  const taxRatePercent = normalizeTaxRatePercent(activeContent?.taxRatePercent);
  const taxRateLabel = formatTaxRateLabel(taxRatePercent);
  const effectiveSubtotal =
    typeof options?.overrideSubtotal === 'number' && Number.isFinite(options.overrideSubtotal)
      ? options.overrideSubtotal
      : cartTotal;
  const effectiveDeliveryFee =
    typeof options?.deliveryFee === 'number' && Number.isFinite(options.deliveryFee)
      ? options.deliveryFee
      : 0;

  const activeBreakdown = useMemo(() => {
    const computed = computeTaxBreakdown(
      effectiveSubtotal,
      taxRatePercent,
      effectiveDeliveryFee
    );
    return {
      ...computed,
      taxRateLabel: formatTaxRateLabel(computed.taxRatePercent),
    };
  }, [effectiveSubtotal, taxRatePercent, effectiveDeliveryFee]);

  const calculateForSubtotal = useCallback(
    (subtotal: number, fee = 0): TaxSubtotalBreakdown => {
      const computed = computeTaxBreakdown(subtotal, taxRatePercent, fee);
      return {
        ...computed,
        taxRateLabel: formatTaxRateLabel(computed.taxRatePercent),
      };
    },
    [taxRatePercent]
  );

  const calculateForOrder = useCallback(
    (order: Order | null | undefined, fee?: number): OrderTaxSummary => {
      if (!order) {
        return {
          invoiceNumber: '',
          itemsSubtotal: 0,
          taxRatePercent,
          taxRateLabel,
          taxAmount: 0,
          deliveryFee: 0,
          grandTotal: 0,
          isMemberOrder: false,
        };
      }

      const items = Array.isArray(order.items) ? order.items : [];
      const lineSum = items.reduce(
        (sum, item) =>
          sum + (Number(item?.product?.price) || 0) * (Number(item?.quantity) || 0),
        0
      );
      const rawSubtotal = lineSum > 0 ? lineSum : Number(order.totalAmount) || 0;
      const effectiveOrderRate = resolveOrderTaxRate(order, activeContent);
      const orderDeliveryFee =
        typeof fee === 'number' && Number.isFinite(fee) ? fee : 0;
      const computed = computeTaxBreakdown(
        rawSubtotal,
        effectiveOrderRate,
        orderDeliveryFee
      );
      const isMemberOrder =
        order.customerRole === 'Member' ||
        order.isGuest === false ||
        Boolean(order.customerId);

      return {
        invoiceNumber: `INV-${order.id}`,
        itemsSubtotal: computed.subtotal,
        taxRatePercent: computed.taxRatePercent,
        taxRateLabel: formatTaxRateLabel(computed.taxRatePercent),
        taxAmount: computed.taxAmount,
        deliveryFee: computed.deliveryFee,
        grandTotal: computed.grandTotal,
        isMemberOrder,
      };
    },
    [activeContent, taxRatePercent, taxRateLabel]
  );

  return {
    ...activeBreakdown,
    calculateForSubtotal,
    calculateForOrder,
  };
}
