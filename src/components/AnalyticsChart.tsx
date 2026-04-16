'use client';

import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { format } from 'date-fns';

interface ChartDataPoint {
  date: string;
  [key: string]: any;
}

interface AnalyticsChartProps {
  data: ChartDataPoint[];
  metricLabel: string;
  dimensionValues: string[];
  isPercentage?: boolean;
}

const AnalyticsChart: React.FC<AnalyticsChartProps> = ({ 
  data, 
  metricLabel, 
  dimensionValues, 
  isPercentage = false 
}) => {
  const colors = [
    '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', 
    '#ec4899', '#06b6d4', '#f97316', '#6366f1', '#14b8a6',
  ];

  return (
    <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm h-[450px] transition-all">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest">{metricLabel}</h3>
        {isPercentage && (
          <span className="px-2 py-1 bg-blue-50 text-blue-600 text-[10px] font-bold rounded-md tracking-tighter">Percent (%)</span>
        )}
      </div>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
          <XAxis 
            dataKey="date" 
            tickFormatter={(date) => {
              try {
                const d = new Date(date);
                if (isNaN(d.getTime())) return date; // Return as-is if invalid
                return format(d, 'MM/dd');
              } catch {
                return date;
              }
            }}
            tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }}
            axisLine={false}
            tickLine={false}
            dy={10}
          />
          <YAxis 
            tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(val) => isPercentage ? `${val}%` : val.toLocaleString()}
          />
          <Tooltip 
            labelFormatter={(date) => {
              try {
                const d = new Date(date);
                if (isNaN(d.getTime())) return date;
                return format(d, 'yyyy년 MM월 dd일');
              } catch {
                return date;
              }
            }}
            contentStyle={{ 
              borderRadius: '16px', 
              border: 'none', 
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
              padding: '16px',
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(4px)'
            }}
            itemStyle={{ fontSize: '12px', fontWeight: '800', padding: '4px 0' }}
            cursor={{ stroke: '#e2e8f0', strokeWidth: 2 }}
            formatter={(value: any, name: any) => [
              isPercentage ? `${value}%` : (typeof value === 'number' ? value.toLocaleString() : value),
              name // 항목 명칭(Text) 표시
            ]}
          />
          <Legend 
            verticalAlign="top" 
            align="right" 
            iconType="circle"
            wrapperStyle={{ paddingBottom: '30px', fontSize: '11px', fontWeight: '800', color: '#64748b' }}
          />
          {dimensionValues.map((value, index) => (
            <Line
              key={value}
              type="monotone"
              dataKey={value}
              stroke={colors[index % colors.length]}
              strokeWidth={4}
              dot={{ r: 4, strokeWidth: 2, fill: '#fff' }}
              activeDot={{ r: 6, strokeWidth: 0 }}
              name={value}
              animationDuration={1500}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default AnalyticsChart;
