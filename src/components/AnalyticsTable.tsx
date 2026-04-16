'use client';

import React, { useState, useMemo } from 'react';
import { AggregatedMetrics } from '@/lib/analytics';
import { ChevronUp, ChevronDown, ArrowUpDown } from 'lucide-react';

interface TableRowData {
  dimensionValue: string;
  metrics: AggregatedMetrics;
}

interface AnalyticsTableProps {
  data: TableRowData[];
  dimensionLabel: string;
}

type SortConfig = {
  key: keyof AggregatedMetrics | 'dimensionValue';
  direction: 'asc' | 'desc';
} | null;

const AnalyticsTable: React.FC<AnalyticsTableProps> = ({ data, dimensionLabel }) => {
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'visits', direction: 'desc' });

  const sortedData = useMemo(() => {
    if (!sortConfig) return data;
    return [...data].sort((a, b) => {
      let aValue: any;
      let bValue: any;
      if (sortConfig.key === 'dimensionValue') {
        aValue = a.dimensionValue;
        bValue = b.dimensionValue;
      } else {
        aValue = a.metrics[sortConfig.key as keyof AggregatedMetrics];
        bValue = b.metrics[sortConfig.key as keyof AggregatedMetrics];
      }
      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data, sortConfig]);

  const requestSort = (key: keyof AggregatedMetrics | 'dimensionValue') => {
    let direction: 'asc' | 'desc' = 'desc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'desc') {
      direction = 'asc';
    }
    setSortConfig({ key, direction });
  };

  const SortIcon = ({ columnKey }: { columnKey: string }) => {
    if (sortConfig?.key !== columnKey) return <ArrowUpDown size={10} className="text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity" />;
    return sortConfig.direction === 'asc' ? <ChevronUp size={12} className="text-blue-500" /> : <ChevronDown size={12} className="text-blue-500" />;
  };

  // 헤더 명칭 최적화 및 전체 명칭(Tooltip) 추가
  const headers = [
    { key: 'dimensionValue', label: dimensionLabel, fullName: `분석 기준: ${dimensionLabel}`, align: 'text-left' },
    { key: 'visits', label: 'Visit', fullName: '방문 수 (Visit Count)', align: 'text-center' },
    { key: 'scrolls', label: 'Scroll', fullName: '스크롤 시작 수 (Scroll Start Count)', align: 'text-center' },
    { key: 'ctas', label: 'CTA', fullName: 'CTA 버튼 클릭 수 (CTA Click Count)', align: 'text-center' },
    { key: 'applies', label: 'Apply', fullName: '신청서 제출 수 (Application Submit Count)', align: 'text-center' },
    { key: 'completes', label: 'Comp', fullName: '최종 완료 버튼 클릭 수 (Completion Button Click Count)', align: 'text-center' },
    { key: 'visitToScrollRate', label: 'V->S(%)', fullName: '방문 대비 스크롤 전환율 (Visit to Scroll Rate)', align: 'text-center' },
    { key: 'visitToCtaRate', label: 'V->C(%)', fullName: '방문 대비 CTA 클릭 전환율 (Visit to CTA Click Rate)', align: 'text-center' },
    { key: 'visitToApplyRate', label: 'V->A(%)', fullName: '방문 대비 신청서 제출 전환율 (Visit to Application Rate)', align: 'text-center' },
    { key: 'applyToCompleteRate', label: 'A->C(%)', fullName: '신청서 제출 대비 최종 완료 전환율 (Application to Completion Rate)', align: 'text-center' },
    { key: 'avgScrollView', label: 'Scroll(%)', fullName: '평균 스크롤 도달률 (Average Scroll Depth %)', align: 'text-center' },
    { key: 'avgStayTime', label: 'Stay(s)', fullName: '평균 페이지 체류 시간 (Average Stay Time in Seconds)', align: 'text-center' },
  ];

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto no-scrollbar">
        <table className="w-full text-left border-collapse table-fixed lg:table-auto">
          <thead>
            <tr className="bg-gray-50/50 border-b border-gray-200">
              {headers.map((h) => (
                <th 
                  key={h.key}
                  onClick={() => requestSort(h.key as any)}
                  title={h.fullName} // 호버 시 전체 명칭 표시
                  className={`px-3 py-3.5 text-[10px] font-black text-gray-400 uppercase tracking-tighter cursor-pointer hover:bg-gray-100 transition-colors group whitespace-nowrap ${h.align}`}
                >
                  <div className={`flex items-center gap-1.5 ${h.align === 'text-center' ? 'justify-center' : ''}`}>
                    {h.label}
                    <SortIcon columnKey={h.key} />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {sortedData.map((row) => (
              <tr key={row.dimensionValue} className="hover:bg-blue-50/20 transition-colors group">
                <td className="px-3 py-3 text-[11px] font-bold text-gray-800 truncate max-w-[120px]" title={row.dimensionValue}>{row.dimensionValue}</td>
                <td className="px-3 py-3 text-[11px] text-gray-600 font-bold text-center">{row.metrics.visits.toLocaleString()}</td>
                <td className="px-3 py-3 text-[11px] text-gray-600 font-bold text-center">{row.metrics.scrolls.toLocaleString()}</td>
                <td className="px-3 py-3 text-[11px] text-gray-600 font-bold text-center">{row.metrics.ctas.toLocaleString()}</td>
                <td className="px-3 py-3 text-[11px] text-gray-600 font-bold text-center">{row.metrics.applies.toLocaleString()}</td>
                <td className="px-3 py-3 text-[11px] text-gray-600 font-bold text-center">{row.metrics.completes.toLocaleString()}</td>
                <td className="px-3 py-3 text-[11px] text-gray-500 font-bold text-center">{row.metrics.visitToScrollRate.toFixed(1)}%</td>
                <td className="px-3 py-3 text-[11px] text-gray-500 font-bold text-center">{row.metrics.visitToCtaRate.toFixed(1)}%</td>
                <td className="px-3 py-3 text-[11px] text-blue-600 font-black text-center">{row.metrics.visitToApplyRate.toFixed(1)}%</td>
                <td className="px-3 py-3 text-[11px] text-gray-500 font-bold text-center">{row.metrics.applyToCompleteRate.toFixed(1)}%</td>
                <td className="px-3 py-3 text-[11px] text-gray-500 font-bold text-center">{row.metrics.avgScrollView.toFixed(1)}%</td>
                <td className="px-3 py-3 text-[11px] text-gray-500 font-bold text-center">{row.metrics.avgStayTime.toFixed(0)}s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AnalyticsTable;
