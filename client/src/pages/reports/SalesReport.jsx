import api from '../../lib/api';
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  TrendingUp,
  IndianRupee,
  CreditCard,
  Users,
  Download,
  Printer,
  Calendar,
  FileSpreadsheet,
  FileText,
  FileType2,
  Loader2,
  Lock,
} from "lucide-react";
import Chart from "react-apexcharts";
import { toast } from "sonner";
import RevenuePinGate from "../../components/RevenuePinGate";

const RANGE_PRESETS = [
  { key: 'ALL', label: 'Since Start (All Months)' },
  { key: '6M', label: 'Last 6 Months' },
  { key: '7M', label: 'Last 7 Months' },
  { key: '12M', label: 'Last 12 Months' },
  { key: 'FY', label: 'Financial Year (Apr–Mar)' },
  { key: 'THIS_YEAR', label: 'This Year (Jan–Dec)' },
  { key: 'CUSTOM', label: 'Custom Dates' },
];

const formatInr = (val) =>
  `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function SalesReport() {
  return (
    <RevenuePinGate
      title="Sales Report"
      subtitle="Enter your Revenue PIN to unlock sales revenue, charts, and downloads."
    >
      {({ lock }) => <SalesReportContent onLock={lock} />}
    </RevenuePinGate>
  );
}

function SalesReportContent({ onLock }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exportingType, setExportingType] = useState(null);

  const [range, setRange] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));

  const fetchSalesReport = useCallback(
    async (selectedRange = range, fromDate = startDate, toDate = endDate) => {
      setLoading(true);
      try {
        const params = { range: selectedRange };
        if (selectedRange === 'CUSTOM' && fromDate && toDate) {
          params.startDate = fromDate;
          params.endDate = toDate;
        }
        const res = await api.get('/api/reports/sales', { params });
        setReport(res.data);
        if (!fromDate && res.data?.rangeInfo?.earliestDate) {
          setStartDate(res.data.rangeInfo.earliestDate.slice(0, 10));
        }
      } catch (err) {
        console.error('Error fetching sales', err);
        toast.error('Failed to load sales report');
      } finally {
        setLoading(false);
      }
    },
    [range, startDate, endDate],
  );

  useEffect(() => {
    fetchSalesReport('ALL');
  }, []);

  const handlePresetClick = (presetKey) => {
    setRange(presetKey);
    if (presetKey !== 'CUSTOM') {
      fetchSalesReport(presetKey, startDate, endDate);
    } else if (startDate && endDate) {
      fetchSalesReport('CUSTOM', startDate, endDate);
    }
  };

  const handleApplyCustomDates = (e) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      toast.error('Please select both From and To dates');
      return;
    }
    setRange('CUSTOM');
    fetchSalesReport('CUSTOM', startDate, endDate);
  };

  const handleDownloadSheet = async (formatType) => {
    setExportingType(formatType);
    try {
      const params = { range };
      if (range === 'CUSTOM' && startDate && endDate) {
        params.startDate = startDate;
        params.endDate = endDate;
      }
      const endpoint =
        formatType === 'docx'
          ? '/api/reports/sales/export/docx'
          : formatType === 'pdf'
            ? '/api/reports/sales/export/pdf'
            : '/api/reports/sales/export/csv';

      const res = await api.get(endpoint, {
        params,
        responseType: 'blob',
      });

      const disp = res.headers?.['content-disposition'] || '';
      const match = disp.match(/filename=([^;]+)/i);
      const defaultName =
        formatType === 'docx'
          ? `Atlas_Sales_Sheet_${range}.docx`
          : formatType === 'pdf'
            ? `Atlas_Sales_Sheet_${range}.pdf`
            : `Atlas_Sales_Sheet_${range}.csv`;
      const filename = match ? match[1].replace(/['"]/g, '').trim() : defaultName;

      const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);

      toast.success(
        formatType === 'docx'
          ? 'Word Sales Sheet (.docx) downloaded'
          : formatType === 'pdf'
            ? 'PDF Sales Sheet downloaded'
            : 'Excel / CSV Sales Sheet downloaded',
      );
    } catch (err) {
      console.error('Export failed', err);
      toast.error('Failed to download sales sheet');
    } finally {
      setExportingType(null);
    }
  };

  const chartOptions = {
    chart: {
      type: 'area',
      fontFamily: 'Inter, sans-serif',
      toolbar: { show: false },
      background: 'transparent',
    },
    theme: { mode: 'dark' },
    colors: ['#6366f1'],
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth', width: 2.5 },
    grid: { borderColor: 'rgba(148, 163, 184, 0.14)' },
    xaxis: {
      categories: report?.trendMonths || [],
      labels: { style: { colors: '#94a3b8', fontSize: '11px' } },
      axisBorder: { color: 'rgba(148, 163, 184, 0.2)' },
    },
    yaxis: {
      labels: {
        style: { colors: '#94a3b8', fontSize: '11px' },
        formatter: (val) => `₹${Math.round(val || 0).toLocaleString('en-IN')}`,
      },
    },
    tooltip: {
      theme: 'dark',
      y: {
        formatter: (val) => formatInr(val),
      },
    },
    fill: {
      type: 'gradient',
      gradient: { shadeIntensity: 1, opacityFrom: 0.42, opacityTo: 0.04 },
    },
  };

  if (!report && loading) {
    return <div className="p-8 text-muted-foreground">Loading sales data...</div>;
  }
  if (!report) {
    return <div className="p-8 text-muted-foreground">Unable to load sales data.</div>;
  }

  const total = Number(report.totalRevenue || 0);
  const cafeSales = Number(report.merchandiseSales || 0);
  const avgRevenuePerUser = Number(report.avgRevenuePerUser || 0);
  const monthlyBreakdown = report.monthlyBreakdown || [];
  const monthCount = monthlyBreakdown.length;
  const periodRangeText =
    monthlyBreakdown.length > 0
      ? `${monthlyBreakdown[0].label} – ${monthlyBreakdown[monthlyBreakdown.length - 1].label} (${monthCount} ${monthCount === 1 ? 'Month' : 'Months'})`
      : report.rangeInfo?.label || 'Current Period';

  return (
    <div className="space-y-6 p-6 md:p-8 text-foreground bg-background min-h-[calc(100vh-64px)] font-sans -m-4 md:-m-6 lg:-m-8">
      {/* Header + Export Controls */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Sales Report</h1>
            <Badge variant="outline" className="border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
              {periodRangeText}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Full revenue analytics from day one, custom multi-year date filtering, and instant sheet downloads.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" className="flex gap-2 bg-card border-amber-500/30 text-amber-400 hover:bg-amber-500/10" onClick={onLock}>
            <Lock className="h-4 w-4" /> Lock
          </Button>
          <Button variant="outline" className="flex gap-2 bg-card" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print
          </Button>
          <Button
            variant="outline"
            className="flex gap-2 bg-card border-blue-500/30 text-blue-400 hover:bg-blue-500/10"
            disabled={exportingType === 'docx'}
            onClick={() => handleDownloadSheet('docx')}
          >
            {exportingType === 'docx' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileType2 className="h-4 w-4" />
            )}
            Download Word (.docx)
          </Button>
          <Button
            variant="outline"
            className="flex gap-2 bg-card border-red-500/30 text-red-400 hover:bg-red-500/10"
            disabled={exportingType === 'pdf'}
            onClick={() => handleDownloadSheet('pdf')}
          >
            {exportingType === 'pdf' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            Download PDF Sheet
          </Button>
          <Button
            className="bg-indigo-600 hover:bg-indigo-700 text-white flex gap-2"
            disabled={exportingType === 'csv'}
            onClick={() => handleDownloadSheet('csv')}
          >
            {exportingType === 'csv' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-4 w-4" />
            )}
            Download Excel / CSV Sheet
          </Button>
        </div>
      </div>

      {/* Period & Date Range Filter Bar */}
      <Card className="bg-card border-border">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mr-1">
              <Calendar className="h-3.5 w-3.5 text-indigo-400" />
              Period Sheet:
            </span>
            {RANGE_PRESETS.map((p) => (
              <Button
                key={p.key}
                type="button"
                size="sm"
                variant={range === p.key ? 'default' : 'outline'}
                onClick={() => handlePresetClick(p.key)}
                className={
                  range === p.key
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white h-8 text-xs'
                    : 'bg-background/60 h-8 text-xs'
                }
              >
                {p.label}
              </Button>
            ))}
          </div>

          {range === 'CUSTOM' && (
            <form
              onSubmit={handleApplyCustomDates}
              className="flex flex-wrap items-end gap-3 pt-2 border-t border-border/60"
            >
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground block">From Date</label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-9 w-44 bg-background"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground block">To Date</label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-9 w-44 bg-background"
                  required
                />
              </div>
              <Button type="submit" size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white h-9">
                Apply Date Range
              </Button>
              {report.rangeInfo?.earliestDate && (
                <span className="text-xs text-muted-foreground pb-2">
                  Earliest record: {new Date(report.rangeInfo.earliestDate).toLocaleDateString('en-IN')}
                </span>
              )}
            </form>
          )}
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Total Revenue</p>
                <h3 className="text-2xl font-bold text-foreground">{formatInr(total)}</h3>
              </div>
              <div className="h-10 w-10 bg-indigo-500/15 text-indigo-400 border border-indigo-500/20 rounded-lg flex items-center justify-center">
                <IndianRupee className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">
                  {range === 'ALL' ? 'Total Memberships' : 'Memberships in Period'}
                </p>
                <h3 className="text-2xl font-bold text-foreground">{report.newMemberships}</h3>
              </div>
              <div className="h-10 w-10 bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 rounded-lg flex items-center justify-center">
                <Users className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Avg Revenue / User</p>
                <h3 className="text-2xl font-bold text-foreground">{formatInr(avgRevenuePerUser)}</h3>
              </div>
              <div className="h-10 w-10 bg-amber-500/15 text-amber-400 border border-amber-500/20 rounded-lg flex items-center justify-center">
                <CreditCard className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Cafe Sales</p>
                <h3 className="text-2xl font-bold text-foreground">{formatInr(cafeSales)}</h3>
              </div>
              <div className="h-10 w-10 bg-rose-500/15 text-rose-400 border border-rose-500/20 rounded-lg flex items-center justify-center">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Chart & Sales by Category */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-border">
          <CardHeader>
            <CardTitle className="flex items-center justify-between flex-wrap gap-2">
              <span>Revenue Trend ({periodRangeText})</span>
              {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
            </CardTitle>
            <CardDescription>
              Monthly recurring revenue and one-off collections across the selected timeframe.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <Chart
                options={chartOptions}
                series={[{ name: 'Revenue', data: report.trendData || [] }]}
                type="area"
                height="100%"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader>
            <CardTitle>Sales by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-5 max-h-80 overflow-y-auto pr-1">
              {(report.categories || []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No collections in this date range.</p>
              ) : (
                (report.categories || []).map((item, i) => (
                  <div key={i}>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="font-medium text-foreground">{item.name}</span>
                      <span className="font-bold text-foreground">{item.val}</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div className="bg-indigo-500 h-2 rounded-full" style={{ width: item.pct }}></div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Month-by-Month Downloadable Sheet Preview */}
      <Card className="border-border">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle>Month-by-Month Revenue Sheet</CardTitle>
            <CardDescription>
              Every active month from start ({monthlyBreakdown[0]?.label || 'N/A'}) through{' '}
              {monthlyBreakdown[monthlyBreakdown.length - 1]?.label || 'N/A'} — use Export above to download full itemized Excel/CSV or PDF.
            </CardDescription>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleDownloadSheet('csv')}
            disabled={exportingType === 'csv'}
            className="border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10"
          >
            <Download className="h-3.5 w-3.5 mr-1.5" />
            Download This Sheet
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-muted-foreground text-xs uppercase">
                  <th className="text-left py-3 px-4 font-semibold">Month</th>
                  <th className="text-right py-3 px-4 font-semibold">Memberships</th>
                  <th className="text-right py-3 px-4 font-semibold">Personal Training</th>
                  <th className="text-right py-3 px-4 font-semibold">Other Bills</th>
                  <th className="text-right py-3 px-4 font-semibold">Cafe / Merch</th>
                  <th className="text-right py-3 px-4 font-semibold">Bills</th>
                  <th className="text-right py-3 px-4 font-semibold">Total Revenue</th>
                </tr>
              </thead>
              <tbody>
                {monthlyBreakdown.map((m) => (
                  <tr key={m.monthKey} className="border-b border-border/60 hover:bg-muted/20">
                    <td className="py-3 px-4 font-semibold text-foreground">{m.label}</td>
                    <td className="py-3 px-4 text-right text-muted-foreground">{formatInr(m.membershipRevenue)}</td>
                    <td className="py-3 px-4 text-right text-muted-foreground">{formatInr(m.ptRevenue)}</td>
                    <td className="py-3 px-4 text-right text-muted-foreground">{formatInr(m.otherRevenue)}</td>
                    <td className="py-3 px-4 text-right text-muted-foreground">{formatInr(m.cafeSales)}</td>
                    <td className="py-3 px-4 text-right text-muted-foreground">{m.collectionCount}</td>
                    <td className="py-3 px-4 text-right font-bold text-foreground">{formatInr(m.totalRevenue)}</td>
                  </tr>
                ))}
              </tbody>
              {monthlyBreakdown.length > 0 && (
                <tfoot>
                  <tr className="bg-muted/40 font-bold text-foreground">
                    <td className="py-3 px-4">Total ({monthCount} Months)</td>
                    <td className="py-3 px-4 text-right">
                      {formatInr(monthlyBreakdown.reduce((s, r) => s + r.membershipRevenue, 0))}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {formatInr(monthlyBreakdown.reduce((s, r) => s + r.ptRevenue, 0))}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {formatInr(monthlyBreakdown.reduce((s, r) => s + r.otherRevenue, 0))}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {formatInr(monthlyBreakdown.reduce((s, r) => s + r.cafeSales, 0))}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {monthlyBreakdown.reduce((s, r) => s + r.collectionCount, 0)}
                    </td>
                    <td className="py-3 px-4 text-right text-indigo-400">{formatInr(total)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
