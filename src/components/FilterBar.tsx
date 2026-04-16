'use client';

import React, { useState } from 'react';
import { Search, Check, LayoutGrid, Filter, RotateCcw, Calendar, Clock } from 'lucide-react';
import { format } from 'date-fns';

interface FilterBoxProps {
  label: string;
  options: string[];
  selected: string[];
  onChange: (values: string[]) => void;
}

const FilterBox: React.FC<FilterBoxProps> = ({ label, options, selected, onChange }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredOptions = options
    .filter((opt) => {
      const displayLabel = opt === '(not set)' ? '미설정' : opt;
      return displayLabel.toLowerCase().includes(searchTerm.toLowerCase());
    });

  const toggleOption = (opt: string) => {
    if (selected.includes(opt)) {
      onChange(selected.filter((s) => s !== opt));
    } else {
      onChange([...selected, opt]);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1 flex justify-between items-center">
        {label}
        {selected.length > 0 && (
          <button 
            onClick={() => onChange([])}
            className="text-blue-600 hover:text-blue-800 lowercase text-[9px] font-black"
          >
            Clear
          </button>
        )}
      </label>
      
      <div className="bg-gray-50/50 border border-gray-200 rounded-2xl overflow-hidden flex flex-col h-[180px] hover:border-blue-200 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/5 transition-all shadow-sm">
        <div className="p-2 border-b border-gray-100 bg-white flex items-center gap-2">
          <Search size={12} className="text-gray-400 shrink-0" />
          <input
            type="text"
            placeholder="검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-[11px] focus:outline-none bg-transparent font-bold"
          />
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-1">
          {filteredOptions.length === 0 ? (
            <div className="py-8 text-center text-[10px] text-gray-400">데이터 없음</div>
          ) : (
            filteredOptions.map((opt) => {
              const isSelected = selected.includes(opt);
              const displayLabel = opt === '(not set)' ? '미설정' : opt;
              return (
                <button
                  key={opt}
                  onClick={() => toggleOption(opt)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-xl text-[11px] flex items-center justify-between transition-all mb-0.5 ${
                    isSelected 
                      ? 'bg-blue-600 text-white font-black shadow-md shadow-blue-100' 
                      : 'text-gray-600 hover:bg-white hover:shadow-sm'
                  }`}
                >
                  <span className="truncate pr-2">{displayLabel}</span>
                  {isSelected && <Check size={10} strokeWidth={4} />}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

interface FilterBarProps {
  dimensions: {
    sources: string[];
    mediums: string[];
    industriesL1: string[];
    industriesL2: string[];
    industriesL3: string[];
    jobsL1: string[];
    jobsL2: string[];
    positions: string[];
    companySizes: string[];
  };
  selectedFilters: Record<string, string[]>;
  onFilterChange: (dimension: string, values: string[]) => void;
  onClearAll: () => void;
  groupBy: string;
  onGroupByChange: (dimension: string) => void;
  // Date and Granularity Props
  startDate: Date;
  endDate: Date;
  onStartDateChange: (date: Date) => void;
  onEndDateChange: (date: Date) => void;
  granularity: 'day' | 'week' | 'month';
  onGranularityChange: (granularity: 'day' | 'week' | 'month') => void;
}

const FilterBar: React.FC<FilterBarProps> = ({
  dimensions,
  selectedFilters,
  onFilterChange,
  onClearAll,
  groupBy,
  onGroupByChange,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  granularity,
  onGranularityChange,
}) => {
  const dimensionKeys = [
    { key: 'source', label: '매체', options: dimensions.sources },
    { key: 'medium', label: '상품', options: dimensions.mediums },
    { key: 'industryL1', label: '산업(L1)', options: dimensions.industriesL1 },
    { key: 'industryL2', label: '산업(L2)', options: dimensions.industriesL2 },
    { key: 'industryL3', label: '산업(L3)', options: dimensions.industriesL3 },
    { key: 'jobL1', label: '직무(L1)', options: dimensions.jobsL1 },
    { key: 'jobL2', label: '직무(L2)', options: dimensions.jobsL2 },
    { key: 'position', label: '직급', options: dimensions.positions },
    { key: 'companySize', label: '회사규모', options: dimensions.companySizes },
  ];

  const hasAnyFilter = Object.values(selectedFilters).some(v => v.length > 0);

  return (
    <div className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
      <div className="max-w-[1600px] mx-auto px-8 py-5 flex flex-col gap-6">
        {/* Date and Granularity Controls */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 pb-6 border-b border-gray-100">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="bg-blue-50 p-2 rounded-lg text-blue-600">
                <Calendar size={18} />
              </div>
              <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-xl border border-gray-200 shadow-inner">
                <div className="flex flex-col px-3 py-1">
                  <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Start Date</span>
                  <input
                    type="date"
                    value={format(startDate, 'yyyy-MM-dd')}
                    onChange={(e) => onStartDateChange(new Date(e.target.value))}
                    className="bg-transparent text-xs font-black text-gray-700 focus:outline-none cursor-pointer"
                  />
                </div>
                <div className="h-6 w-px bg-gray-200"></div>
                <div className="flex flex-col px-3 py-1">
                  <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">End Date</span>
                  <input
                    type="date"
                    value={format(endDate, 'yyyy-MM-dd')}
                    onChange={(e) => onEndDateChange(new Date(e.target.value))}
                    className="bg-transparent text-xs font-black text-gray-700 focus:outline-none cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="bg-emerald-50 p-2 rounded-lg text-emerald-600">
                <Clock size={18} />
              </div>
              <div className="flex bg-gray-50 p-1 rounded-xl border border-gray-200 shadow-inner">
                {(['day', 'week', 'month'] as const).map((id) => (
                  <button
                    key={id}
                    onClick={() => onGranularityChange(id)}
                    className={`px-4 py-1.5 text-[11px] font-black rounded-lg transition-all ${
                      granularity === id
                        ? 'bg-white text-emerald-600 shadow-sm'
                        : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    {id === 'day' ? '일간' : id === 'week' ? '주간' : '월간'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-blue-50 p-2 rounded-lg text-blue-600">
              <LayoutGrid size={18} />
            </div>
            <div className="flex flex-wrap gap-1 bg-gray-50 p-1 rounded-xl border border-gray-200 shadow-inner">
              {dimensionKeys.map((dim) => (
                <button
                  key={dim.key}
                  onClick={() => onGroupByChange(dim.key)}
                  className={`px-3 py-1.5 text-[11px] font-black rounded-lg transition-all ${
                    groupBy === dim.key
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-100'
                      : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  {dim.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Filters Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-xl text-gray-400 text-[10px] font-bold border border-gray-100">
            <Filter size={12} />
            상세 속성 필터링 (Detailed Attributes)
          </div>
          
          {hasAnyFilter && (
            <button 
              onClick={onClearAll}
              className="flex items-center gap-2 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-[10px] font-black border border-rose-100 transition-all shadow-sm shadow-rose-50"
            >
              <RotateCcw size={12} />
              전체 초기화
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-3">
          {dimensionKeys.map((dim) => (
            <FilterBox
              key={dim.key}
              label={dim.label}
              options={dim.options}
              selected={selectedFilters[dim.key] || []}
              onChange={(values) => onFilterChange(dim.key, values)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default FilterBar;
