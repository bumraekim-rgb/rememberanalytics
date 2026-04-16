import { parse, isValid } from 'date-fns';

export interface RawRow {
  [key: string]: string;
}

export interface AnalyticsData {
  id: string;
  source: string;
  medium: string;
  campaign: string;
  visitDate: Date | null;
  scrollDate: Date | null;
  scrollView: number;
  ctaDate: Date | null;
  applyDate: Date | null;
  completeDate: Date | null;
  stayTime: number;
  industryL1: string;
  industryL2: string;
  industryL3: string;
  jobL1: string;
  jobL2: string;
  position: string;
  companySize: string;
}

export function parseRawData(rows: RawRow[]): AnalyticsData[] {
  return rows.map((row, index) => {
    const parseDate = (d: any) => {
      if (!d || String(d).trim() === '') return null;
      const parsed = parse(String(d).trim(), 'yyyy-MM-dd HH:mm:ss', new Date());
      return isValid(parsed) ? parsed : null;
    };

    const parsePercent = (p: any) => {
      if (!p) return 0;
      return parseFloat(String(p).replace('%', '').trim()) || 0;
    };

    const parseStayTime = (s: any) => {
      if (!s) return 0;
      return parseFloat(String(s).replace('s', '').trim()) || 0;
    };

    const getValue = (val: any) => {
      const s = String(val || '').trim();
      return s === '' ? '(not set)' : s;
    };

    return {
      id: index.toString(),
      source: getValue(row['campaign source']),
      medium: getValue(row['campaign medium']),
      campaign: getValue(row['campaign name']),
      visitDate: parseDate(row['visit']),
      scrollDate: parseDate(row['scroll']),
      scrollView: parsePercent(row['scroll view']),
      ctaDate: parseDate(row['cta _btn']),
      applyDate: parseDate(row['apply_btn']),
      completeDate: parseDate(row['complete_btn']),
      stayTime: parseStayTime(row['stay time']),
      industryL1: getValue(row['company_industries_v2.label']),
      industryL2: getValue(row['company_industries_v2.label_2']),
      industryL3: getValue(row['company_industries_v2.label_3']),
      jobL1: getValue(row['job_categories.main_job_category.label']),
      jobL2: getValue(row['job_categories.main_job_category.label_2']),
      position: getValue(row['last_career.position_level']),
      companySize: getValue(row['company size']),
    };
  });
}

export interface AggregatedMetrics {
  visits: number;
  scrolls: number;
  ctas: number;
  applies: number;
  completes: number;
  visitToScrollRate: number;
  visitToCtaRate: number;
  ctaToApplyRate: number;
  applyToCompleteRate: number;
  visitToApplyRate: number;
  avgScrollView: number;
  avgStayTime: number;
}

export function aggregateData(data: AnalyticsData[]): AggregatedMetrics {
  const visits = data.filter(d => d.visitDate).length;
  const scrolls = data.filter(d => d.scrollDate).length;
  const ctas = data.filter(d => d.ctaDate).length;
  const applies = data.filter(d => d.applyDate).length;
  const completes = data.filter(d => d.completeDate).length;

  const sumScrollView = data.reduce((acc, d) => acc + d.scrollView, 0);
  const sumStayTime = data.reduce((acc, d) => acc + d.stayTime, 0);

  return {
    visits,
    scrolls,
    ctas,
    applies,
    completes,
    visitToScrollRate: visits > 0 ? (scrolls / visits) * 100 : 0,
    visitToCtaRate: visits > 0 ? (ctas / visits) * 100 : 0,
    ctaToApplyRate: ctas > 0 ? (applies / ctas) * 100 : 0,
    applyToCompleteRate: applies > 0 ? (completes / applies) * 100 : 0,
    visitToApplyRate: visits > 0 ? (applies / visits) * 100 : 0,
    avgScrollView: data.length > 0 ? sumScrollView / data.length : 0,
    avgStayTime: data.length > 0 ? sumStayTime / data.length : 0,
  };
}
