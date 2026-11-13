import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { Order } from '../types';

interface MonthlySpendingChartProps {
  orders: Order[];
}

interface MonthlySpendDatum {
  monthKey: string;
  monthLabel: string;
  fullLabel: string;
  totalSpent: number;
  orderCount: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value?: number;
    payload?: MonthlySpendDatum;
  }>;
}

const SpendingTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) {
    return null;
  }

  const item = payload[0].payload;
  return (
    <div className="rounded-xl bg-[#180D09]/95 border border-[#D6A66A]/45 px-3.5 py-2.5 shadow-xl backdrop-blur-md text-xs font-mono space-y-1">
      <div className="text-[#D6A66A] font-semibold">{item.fullLabel}</div>
      <div className="text-[#F5EFE6] font-bold text-sm">
        ${item.totalSpent.toFixed(2)}
      </div>
      <div className="text-[11px] text-[#D9C5AE]/75">
        {item.orderCount} {item.orderCount === 1 ? 'order' : 'orders'}
      </div>
    </div>
  );
};

export const MonthlySpendingChart: React.FC<MonthlySpendingChartProps> = ({ orders }) => {
  const { chartData, totalSpentAll, activeOrdersCount, peakMonth } = useMemo(() => {
    const validOrders = orders.filter((o) => o.orderStatus !== 'cancelled');
    const totalsByMonth = new Map<string, { spent: number; count: number }>();

    let latestDate = new Date();
    let earliestDate: Date | null = null;

    for (const order of validOrders) {
      const parsed = new Date(order.createdAt);
      if (Number.isNaN(parsed.getTime())) continue;

      if (parsed > latestDate) latestDate = parsed;
      if (!earliestDate || parsed < earliestDate) earliestDate = parsed;

      const key = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}`;
      const prev = totalsByMonth.get(key) || { spent: 0, count: 0 };
      totalsByMonth.set(key, {
        spent: Number((prev.spent + (Number(order.totalAmount) || 0)).toFixed(2)),
        count: prev.count + 1,
      });
    }

    const endMonth = new Date(latestDate.getFullYear(), latestDate.getMonth(), 1);
    const sixMonthsAgo = new Date(endMonth.getFullYear(), endMonth.getMonth() - 5, 1);
    const twelveMonthsAgo = new Date(endMonth.getFullYear(), endMonth.getMonth() - 11, 1);

    let startMonth = sixMonthsAgo;
    if (earliestDate) {
      const earliestFirst = new Date(earliestDate.getFullYear(), earliestDate.getMonth(), 1);
      if (earliestFirst < sixMonthsAgo) {
        startMonth = earliestFirst > twelveMonthsAgo ? earliestFirst : twelveMonthsAgo;
      }
    }

    const data: MonthlySpendDatum[] = [];
    const cursor = new Date(startMonth);
    while (cursor <= endMonth) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
      const entry = totalsByMonth.get(key) || { spent: 0, count: 0 };
      data.push({
        monthKey: key,
        monthLabel: cursor.toLocaleDateString(undefined, { month: 'short' }),
        fullLabel: cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
        totalSpent: entry.spent,
        orderCount: entry.count,
      });
      cursor.setMonth(cursor.getMonth() + 1);
    }

    const totalSpent = Number(
      validOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0).toFixed(2)
    );

    let topMonth: MonthlySpendDatum | null = null;
    for (const d of data) {
      if (d.totalSpent > 0 && (!topMonth || d.totalSpent > topMonth.totalSpent)) {
        topMonth = d;
      }
    }

    return {
      chartData: data,
      totalSpentAll: totalSpent,
      activeOrdersCount: validOrders.length,
      peakMonth: topMonth,
    };
  }, [orders]);

  const maxSpend = useMemo(
    () => Math.max(...chartData.map((d) => d.totalSpent), 0),
    [chartData]
  );

  if (orders.length === 0) return null;

  return (
    <div className="glass-card rounded-2xl border border-[#D6A66A]/20 p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#D6A66A]">
            <TrendingUp className="w-4 h-4" />
            <span>Monthly Coffee Spending</span>
          </div>
          <p className="text-xs text-[#D9C5AE]/75 font-light">
            Spending trend across {chartData.length} months ({activeOrdersCount}{' '}
            {activeOrdersCount === 1 ? 'order' : 'orders'})
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-[#180D09]/70 border border-[#D6A66A]/20">
            <span className="text-[10px] text-[#D9C5AE]/60 uppercase block">Total Spend</span>
            <span className="text-sm font-bold text-[#D6A66A]">${totalSpentAll.toFixed(2)}</span>
          </div>
          {peakMonth && (
            <div className="px-3 py-1.5 rounded-xl bg-[#180D09]/70 border border-[#D6A66A]/20">
              <span className="text-[10px] text-[#D9C5AE]/60 uppercase block">Peak Month</span>
              <span className="text-sm font-bold text-[#F5EFE6]">
                {peakMonth.monthLabel} (${peakMonth.totalSpent.toFixed(2)})
              </span>
            </div>
          )}
        </div>
      </div>

      {activeOrdersCount === 0 ? (
        <div className="h-44 flex items-center justify-center rounded-xl bg-[#180D09]/40 border border-[#D6A66A]/10 text-xs font-mono text-[#D9C5AE]/60">
          No active non-cancelled orders in this period yet.
        </div>
      ) : (
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(214, 166, 106, 0.14)"
              />
              <XAxis
                dataKey="monthLabel"
                tick={{ fill: '#D9C5AE', fontSize: 11, fontFamily: 'monospace' }}
                axisLine={{ stroke: 'rgba(214, 166, 106, 0.2)' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `$${v}`}
                tick={{ fill: '#D9C5AE', fontSize: 11, fontFamily: 'monospace' }}
                axisLine={false}
                tickLine={false}
                width={54}
              />
              <Tooltip
                cursor={{ fill: 'rgba(214, 166, 106, 0.08)' }}
                content={<SpendingTooltip />}
              />
              <Bar dataKey="totalSpent" radius={[8, 8, 2, 2]} maxBarSize={44}>
                {chartData.map((entry) => {
                  const isPeak = maxSpend > 0 && entry.totalSpent === maxSpend;
                  return (
                    <Cell
                      key={entry.monthKey}
                      fill={isPeak ? '#E5BA80' : '#D6A66A'}
                      fillOpacity={entry.totalSpent > 0 ? (isPeak ? 1 : 0.78) : 0.25}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
