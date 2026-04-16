'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  parseRawData, 
  aggregateData, 
  AnalyticsData, 
} from '@/lib/analytics';
import FilterBar from './FilterBar';
import AnalyticsChart from './AnalyticsChart';
import AnalyticsTable from './AnalyticsTable';
import { format, subDays, isWithinInterval, startOfDay, endOfDay, startOfWeek, startOfMonth } from 'date-fns';
import { TrendingUp, Users, MousePointer2, ClipboardCheck, CheckCircle2 } from 'lucide-react';

type MetricType = 'visits' | 'scrolls' | 'ctas' | 'applies' | 'completes' | 'visitToScrollRate' | 'visitToCtaRate' | 'visitToApplyRate';
type GranularityType = 'day' | 'week' | 'month';

interface Campaign {
  name: string;
  spreadsheetId: string;
  sheetName: string;
}

const AnalyticsDashboard: React.FC = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [rawData, setRawData] = useState<AnalyticsData[]>([]);
  const [loading, setLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({});
  const [groupBy, setGroupBy] = useState<string>('source');
  const [activeMetric, setActiveMetric] = useState<MetricType>('visits');
  
  const [startDate, setStartDate] = useState<Date>(subDays(new Date(), 30));
  const [endDate, setEndDate] = useState<Date>(new Date());
  const [granularity, setGranularity] = useState<GranularityType>('day');

  // 1. 초기 캠페인 리스트 가져오기
  useEffect(() => {
    async function fetchCampaigns() {
      try {
        const response = await fetch('/api/analytics');
        const json = await response.json();
        if (json.error) throw new Error(json.error);
        
        if (json.campaigns && json.campaigns.length > 0) {
          setCampaigns(json.campaigns);
          setSelectedCampaign(json.campaigns[0]); // 첫 번째 캠페인을 기본 선택
        } else {
          throw new Error('등록된 캠페인이 없습니다. (tmp)campaign list 시트를 확인해주세요.');
        }
      } catch (err: any) {
        setError(err.message);
        setLoading(false);
      }
    }
    fetchCampaigns();
  }, []);

  // 2. 선택된 캠페인이 바뀔 때마다 데이터 가져오기
  useEffect(() => {
    if (!selectedCampaign) return;

    async function fetchData() {
      setDataLoading(true);
      try {
        const url = `/api/analytics?spreadsheetId=${selectedCampaign?.spreadsheetId}&sheetName=${selectedCampaign?.sheetName}`;
        const response = await fetch(url);
        const json = await response.json();
        if (json.error) throw new Error(json.error);
        const parsed = parseRawData(json.data);
        setRawData(parsed);
      } catch (err: any) {
        console.error('Data Fetch Error:', err);
        // 전체 에러가 아닌 데이터 로딩 에러로 처리
      } finally {
        setDataLoading(false);
        setLoading(false);
      }
    }
    fetchData();
  }, [selectedCampaign]);

  const filteredData = useMemo(() => {
    return rawData.filter((item) => {
      // Date Filter
      if (item.visitDate) {
        const isWithin = isWithinInterval(item.visitDate, {
          start: startOfDay(startDate),
          end: endOfDay(endDate)
        });
        if (!isWithin) return false;
      } else {
        return false; // Skip items without visit date when filtering by range
      }

      // Dimension Filters
      for (const [key, values] of Object.entries(selectedFilters)) {
        if (values && values.length > 0) {
          const itemValue = (item as any)[key] || '(not set)';
          if (!values.includes(itemValue)) {
            return false;
          }
        }
      }
      return true;
    });
  }, [rawData, selectedFilters, startDate, endDate]);

  const dimensions = useMemo(() => {
    const getDistinct = (key: keyof AnalyticsData) => {
      return Array.from(new Set(rawData.map((item) => (item[key] as string) || '(not set)')))
        .filter(v => v !== null && v !== undefined)
        .sort();
    };
    return {
      sources: getDistinct('source'),
      mediums: getDistinct('medium'),
      industriesL1: getDistinct('industryL1'),
      industriesL2: getDistinct('industryL2'),
      industriesL3: getDistinct('industryL3'),
      jobsL1: getDistinct('jobL1'),
      jobsL2: getDistinct('jobL2'),
      positions: getDistinct('position'),
      companySizes: getDistinct('companySize'),
    };
  }, [rawData]);

  const tableData = useMemo(() => {
    const grouped: Record<string, AnalyticsData[]> = {};
    filteredData.forEach((item) => {
      const val = (item as any)[groupBy] || '(not set)';
      if (!grouped[val]) grouped[val] = [];
      grouped[val].push(item);
    });

    return Object.entries(grouped)
      .map(([value, items]) => ({
        dimensionValue: value === '(not set)' ? '미설정' : value,
        metrics: aggregateData(items),
      }))
      .sort((a, b) => b.metrics.visits - a.metrics.visits);
  }, [filteredData, groupBy]);

  const chartData = useMemo(() => {
    const groupedByDateAndDim: Record<string, Record<string, AnalyticsData[]>> = {};
    const dimensionValues = new Set<string>();

    filteredData.forEach((item) => {
      if (!item.visitDate) return;
      
      let dateKey: string;
      if (granularity === 'month') {
        dateKey = format(startOfMonth(item.visitDate), 'yyyy-MM');
      } else if (granularity === 'week') {
        dateKey = format(startOfWeek(item.visitDate), 'yyyy-MM-dd') + ' (Week)';
      } else {
        dateKey = format(item.visitDate, 'yyyy-MM-dd');
      }

      const dimVal = (item as any)[groupBy] || '(not set)';
      const label = dimVal === '(not set)' ? '미설정' : dimVal;
      dimensionValues.add(label);

      if (!groupedByDateAndDim[dateKey]) groupedByDateAndDim[dateKey] = {};
      if (!groupedByDateAndDim[dateKey][label]) groupedByDateAndDim[dateKey][label] = [];
      groupedByDateAndDim[dateKey][label].push(item);
    });

    const sortedDates = Object.keys(groupedByDateAndDim).sort();
    const points = sortedDates.map((date) => {
      const row: any = { date };
      Object.entries(groupedByDateAndDim[date]).forEach(([label, items]) => {
        const metrics = aggregateData(items);
        let value: number = 0;
        if (activeMetric === 'visits') value = metrics.visits;
        else if (activeMetric === 'scrolls') value = metrics.scrolls;
        else if (activeMetric === 'ctas') value = metrics.ctas;
        else if (activeMetric === 'applies') value = metrics.applies;
        else if (activeMetric === 'completes') value = metrics.completes;
        else if (activeMetric === 'visitToScrollRate') value = metrics.visitToScrollRate;
        else if (activeMetric === 'visitToCtaRate') value = metrics.visitToCtaRate;
        else if (activeMetric === 'visitToApplyRate') value = metrics.visitToApplyRate;
        row[label] = parseFloat(value.toFixed(2));
      });
      return row;
    });

    return {
      points,
      values: Array.from(dimensionValues),
    };
  }, [filteredData, groupBy, activeMetric, granularity]);

  const onFilterChange = (dimension: string, values: string[]) => {
    setSelectedFilters((prev) => ({
      ...prev,
      [dimension]: values,
    }));
  };

  const onClearAll = () => {
    setSelectedFilters({});
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 gap-4">
      <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      <p className="text-sm font-black text-gray-500 animate-pulse">데이터 동기화 중...</p>
    </div>
  );
  
  if (error) return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 gap-4 p-8 text-center">
      <h2 className="text-xl font-black text-gray-800">오류 발생</h2>
      <p className="text-gray-500 max-w-md">{error}</p>
      <button onClick={() => window.location.reload()} className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">새로고침</button>
    </div>
  );

  const totalMetrics = aggregateData(filteredData);
  const metricLabelMap: Record<MetricType, string> = {
    visits: '방문 수',
    scrolls: '스크롤 수',
    ctas: 'CTA 클릭 수',
    applies: '신청서 제출 수',
    completes: '완료 버튼 클릭 수',
    visitToScrollRate: '방문 대비 스크롤 전환율',
    visitToCtaRate: '방문 대비 CTA 전환율',
    visitToApplyRate: '방문 대비 신청 전환율',
  };

  const dimensionLabelMap: Record<string, string> = {
    source: '매체',
    medium: '상품',
    industryL1: '산업(L1)',
    industryL2: '산업(L2)',
    industryL3: '산업(L3)',
    jobL1: '직무(L1)',
    jobL2: '직무(L2)',
    position: '직급',
    companySize: '규모',
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#f8f9fa] font-sans text-gray-900">
      <header className="bg-white border-b border-gray-200 px-8 py-5 flex items-center justify-between shadow-sm z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-200">
            <TrendingUp size={24} />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight uppercase">REMEMBER ANALYTICS</h1>
            <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Performance Insight</p>
          </div>
        </div>
        <div className="text-right">
           <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Current Session</p>
           <p className="text-xs font-bold text-gray-600">{format(new Date(), 'yyyy.MM.dd HH:mm')}</p>
        </div>
      </header>

      {/* 캠페인 선택 탭 */}
      <div className="bg-white border-b border-gray-100 px-8 py-2 overflow-x-auto whitespace-nowrap scrollbar-hide">
        <div className="flex gap-2 max-w-[1600px] mx-auto w-full">
          {campaigns.map((campaign) => (
            <button
              key={campaign.name}
              onClick={() => setSelectedCampaign(campaign)}
              className={`px-4 py-2 rounded-full text-xs font-black transition-all ${
                selectedCampaign?.name === campaign.name
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-100'
                  : 'text-gray-400 hover:bg-gray-100'
              }`}
            >
              {campaign.name}
            </button>
          ))}
        </div>
      </div>

      <FilterBar
        dimensions={dimensions}
        selectedFilters={selectedFilters}
        onFilterChange={onFilterChange}
        onClearAll={onClearAll}
        groupBy={groupBy}
        onGroupByChange={setGroupBy}
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        granularity={granularity}
        onGranularityChange={setGranularity}
      />

      <main className="flex-1 p-8 space-y-8 max-w-[1600px] mx-auto w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {[
            { id: 'visits', label: 'Visits', value: totalMetrics.visits, icon: <Users size={20} />, color: 'bg-blue-500', active: activeMetric === 'visits' },
            { id: 'scrolls', label: 'Scrolls', value: totalMetrics.scrolls, icon: <TrendingUp size={20} />, color: 'bg-emerald-500', active: activeMetric === 'scrolls' },
            { id: 'ctas', label: 'CTA Clicks', value: totalMetrics.ctas, icon: <MousePointer2 size={20} />, color: 'bg-amber-500', active: activeMetric === 'ctas' },
            { id: 'applies', label: 'Applications', value: totalMetrics.applies, icon: <ClipboardCheck size={20} />, color: 'bg-indigo-500', active: activeMetric === 'applies' },
            { id: 'completes', label: 'Completions', value: totalMetrics.completes, icon: <CheckCircle2 size={20} />, color: 'bg-rose-500', active: activeMetric === 'completes' },
          ].map((m) => (
            <button 
              key={m.label} 
              onClick={() => setActiveMetric(m.id as MetricType)}
              className={`bg-white p-6 rounded-2xl border transition-all flex items-start justify-between group text-left ${
                m.active ? 'border-blue-500 ring-4 ring-blue-500/5 shadow-xl' : 'border-gray-200 shadow-sm hover:border-blue-200 hover:shadow-md'
              }`}
            >
              <div>
                <p className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1 group-hover:text-blue-500">{m.label}</p>
                <p className="text-3xl font-black text-gray-900 leading-none tracking-tight">{m.value.toLocaleString()}</p>
              </div>
              <div className={`${m.active ? m.color : 'bg-gray-100 text-gray-300'} p-3 rounded-xl transition-all shadow-lg ${m.active ? 'shadow-gray-200 scale-110' : 'shadow-none group-hover:bg-gray-200 group-hover:text-gray-500'}`}>
                {m.icon}
              </div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
           <div className="lg:col-span-3">
              <AnalyticsChart 
                data={chartData.points} 
                metricLabel={metricLabelMap[activeMetric]} 
                dimensionValues={chartData.values.slice(0, 10)}
                isPercentage={activeMetric.includes('Rate')}
              />
           </div>
           <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6 flex flex-col justify-center">
              <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest px-1">Conversion Analysis</h3>
              <div className="space-y-3">
                 {[
                   { id: 'visitToScrollRate', label: '방문 → 스크롤', rate: totalMetrics.visitToScrollRate, color: 'text-blue-600' },
                   { id: 'visitToCtaRate', label: '방문 → CTA', rate: totalMetrics.visitToCtaRate, color: 'text-blue-700' },
                   { id: 'visitToApplyRate', label: '최종 전환율', rate: totalMetrics.visitToApplyRate, color: 'text-rose-600' },
                 ].map((metric) => (
                   <button 
                      key={metric.label}
                      onClick={() => setActiveMetric(metric.id as MetricType)}
                      className={`w-full p-4 rounded-xl border text-left transition-all ${
                        activeMetric === metric.id ? 'border-blue-500 bg-blue-50/50 shadow-sm ring-1 ring-blue-500/10' : 'border-gray-100 hover:bg-gray-50 hover:border-gray-200'
                      }`}
                   >
                      <div className="flex justify-between text-[11px] font-black mb-2 uppercase tracking-tighter">
                        <span className={activeMetric === metric.id ? 'text-blue-800' : 'text-gray-500'}>{metric.label}</span>
                        <span className={metric.color}>{metric.rate.toFixed(1)}%</span>
                      </div>
                      <div className="w-full h-2 bg-gray-200/50 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-1000 ${activeMetric === metric.id ? 'bg-blue-600' : 'bg-gray-400'}`} 
                          style={{ width: `${Math.min(metric.rate, 100)}%` }} 
                        />
                      </div>
                   </button>
                 ))}
              </div>
              <div className="pt-5 border-t border-gray-100 grid grid-cols-2 gap-4 text-center">
                 <div>
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Avg Scroll</p>
                    <p className="text-xl font-black text-gray-900 leading-none">{totalMetrics.avgScrollView.toFixed(0)}%</p>
                 </div>
                 <div>
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Avg Stay</p>
                    <p className="text-xl font-black text-gray-900 leading-none">{totalMetrics.avgStayTime.toFixed(0)}s</p>
                 </div>
              </div>
           </div>
        </div>

        <div className="space-y-4 pt-4">
          <h3 className="text-xl font-black text-gray-800 tracking-tight">세부 데이터 분석 (Data Breakdown)</h3>
          <AnalyticsTable 
            data={tableData} 
            dimensionLabel={dimensionLabelMap[groupBy] || groupBy} 
          />
        </div>
      </main>

      <footer className="p-8 text-center text-gray-400 text-[10px] font-black uppercase tracking-[0.2em]">
        Remember Analytics Dashboard &bull; 2026 Powered by Next.js
      </footer>
    </div>
  );
};

export default AnalyticsDashboard;
