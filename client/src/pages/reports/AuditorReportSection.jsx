import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { CustomSelect } from '@/components/ui/custom-select';
import {
  FileSpreadsheet,
  FileText,
  FileType2,
  Printer,
  Loader2,
  Building2,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../../lib/api';
import ProtectedAmount, { PinAmountsToggle } from '../../components/ProtectedAmount';

const MODE_OPTIONS = [
  { key: 'monthly', purpose: 'GST', label: 'Monthly (GST)' },
  { key: 'fy', purpose: 'IT', label: 'Yearly IT (Apr–Mar)' },
  { key: 'yearly', purpose: 'IT', label: 'Calendar Year' },
  { key: 'all', purpose: 'IT', label: 'Since Start (All Time)' },
  { key: 'custom', purpose: 'GENERAL', label: 'Custom Dates' },
];

const SECTION_TABS = [
  { key: 'summary', label: 'Summary & GSTR-1' },
  { key: 'monthly', label: 'Month-by-Month (IT / GST)' },
  { key: 'invoices', label: 'Invoice Ledger' },
  { key: 'expenses', label: 'Cafe & Expenses' },
];

const fmtInr = (val) =>
  `₹${Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const fmtDate = (val) => {
  if (!val) return '-';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getCurrentMonthStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const getPrevMonthStr = () => {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const getCurrentFyStart = () => {
  const d = new Date();
  return String(d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1);
};

export default function AuditorReportSection() {
  const nowYear = new Date().getFullYear();
  const [timeframe, setTimeframe] = useState('monthly');
  const [purpose, setPurpose] = useState('GST');
  const [month, setMonth] = useState(getCurrentMonthStr());
  const [fy, setFy] = useState(getCurrentFyStart());
  const [year, setYear] = useState(String(nowYear));
  const [startDate, setStartDate] = useState(
    new Date(nowYear, new Date().getMonth(), 1).toISOString().split('T')[0],
  );
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [activeTab, setActiveTab] = useState('summary');

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(null);

  const fyOptions = [0, 1, 2, 3, 4].map((offset) => {
    const startY = Number(getCurrentFyStart()) - offset;
    return {
      value: String(startY),
      label: `FY ${startY}-${String(startY + 1).slice(-2)} (Apr ${startY} – Mar ${startY + 1})`,
    };
  });

  const yearOptions = [0, 1, 2, 3, 4].map((offset) => String(nowYear - offset));

  const buildQuery = useCallback(() => {
    const params = new URLSearchParams({ timeframe, purpose });
    if (timeframe === 'monthly') {
      params.set('month', month);
    } else if (timeframe === 'fy') {
      params.set('fy', fy);
    } else if (timeframe === 'yearly') {
      params.set('year', year);
    } else if (timeframe === 'custom') {
      params.set('startDate', startDate);
      params.set('endDate', endDate);
    }
    return params.toString();
  }, [timeframe, purpose, month, fy, year, startDate, endDate]);

  const fetchAuditorReport = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get(`/api/reports/auditor?${buildQuery()}`);
      setReport(res.data);
    } catch (err) {
      console.error('Failed to load CA auditor report:', err);
      toast.error('Failed to load CA Auditor report');
    } finally {
      setLoading(false);
    }
  }, [buildQuery]);

  useEffect(() => {
    fetchAuditorReport();
  }, [fetchAuditorReport]);

  const handleModeSelect = (opt) => {
    setTimeframe(opt.key);
    setPurpose(opt.purpose);
  };

  const handleDownload = async (type) => {
    setDownloading(type);
    try {
      const endpointMap = {
        docx: '/api/reports/auditor/export/docx',
        pdf: '/api/reports/auditor/export/pdf',
        csv: '/api/reports/auditor/export/csv',
      };
      const res = await api.get(`${endpointMap[type]}?${buildQuery()}`, {
        responseType: 'blob',
      });
      const disp = res.headers?.['content-disposition'] || '';
      const match = disp.match(/filename=([^;]+)/i);
      const fallback = `Atlas_CA_${purpose}_Report.${type}`;
      const filename = match ? match[1].replace(/['"]/g, '').trim() : fallback;

      const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);

      toast.success(
        type === 'docx'
          ? 'Word Document (.docx) downloaded'
          : type === 'pdf'
            ? 'PDF Document downloaded'
            : 'Excel / CSV Sheet downloaded',
      );
    } catch (err) {
      console.error(`Download ${type} failed:`, err);
      toast.error(`Failed to download ${type.toUpperCase()} document`);
    } finally {
      setDownloading(null);
    }
  };

  const s = report?.summary;
  const invLedger = report?.invoiceLedger || [];
  const cafeLedger = report?.cafeLedger || [];
  const expenseLedger = report?.expenseLedger || [];
  const monthlySummary = report?.monthlySummary || [];

  const invTotals = invLedger.reduce(
    (acc, inv) => ({
      base: acc.base + Number(inv.base || 0),
      taxable: acc.taxable + Number(inv.taxable || 0),
      cgst: acc.cgst + Number(inv.cgst || 0),
      sgst: acc.sgst + Number(inv.sgst || 0),
      total: acc.total + Number(inv.total || 0),
      paid: acc.paid + Number(inv.paid || 0),
      due: acc.due + Number(inv.due || 0),
    }),
    { base: 0, taxable: 0, cgst: 0, sgst: 0, total: 0, paid: 0, due: 0 },
  );

  return (
    <Card className="border-border">
      <CardHeader className="space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-xl">
                CA Auditor Statement — Monthly GST &amp; Yearly IT Filing
              </CardTitle>
              {report?.period?.label && (
                <Badge variant="outline" className="border-red-500/30 bg-red-500/10 text-red-500">
                  {report.period.label}
                </Badge>
              )}
              <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-500">
                PT Excluded (Non-Taxable)
              </Badge>
            </div>
            <CardDescription>
              Taxable Value, CGST/SGST (GSTR-1/3B), B2B vs B2C, Payment Mode Reconciliation, Itemized
              Invoice Ledger, Cafe &amp; Expense Schedules for your Chartered Accountant (Personal Training excluded).
            </CardDescription>
            {report?.company && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1 flex-wrap">
                <Building2 className="h-3.5 w-3.5 text-red-500" />
                <span className="font-semibold text-foreground">{report.company.name}</span>
                <span>• GSTIN: {report.company.gstin}</span>
                {report.company.phone && <span>• {report.company.phone}</span>}
              </div>
            )}
          </div>

          {/* Document Download Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              size="sm"
              onClick={() => handleDownload('docx')}
              disabled={downloading === 'docx'}
              className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
            >
              {downloading === 'docx' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileType2 className="h-4 w-4" />
              )}
              Word (.docx)
            </Button>
            <Button
              size="sm"
              onClick={() => handleDownload('pdf')}
              disabled={downloading === 'pdf'}
              className="bg-red-600 hover:bg-red-700 text-white gap-1.5"
            >
              {downloading === 'pdf' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
              PDF Document
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleDownload('csv')}
              disabled={downloading === 'csv'}
              className="gap-1.5"
            >
              {downloading === 'csv' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              )}
              Excel / CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1.5">
              <Printer className="h-4 w-4" />
              Print
            </Button>
            <PinAmountsToggle />
          </div>
        </div>

        {/* Filing Mode & Period Selectors */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pt-2 border-t border-border/70">
          <div className="flex flex-wrap gap-1.5">
            {MODE_OPTIONS.map((opt) => (
              <Button
                key={opt.key}
                type="button"
                size="sm"
                variant={timeframe === opt.key ? 'default' : 'outline'}
                onClick={() => handleModeSelect(opt)}
                className={
                  timeframe === opt.key
                    ? 'bg-red-600 hover:bg-red-700 text-white h-8 text-xs'
                    : 'h-8 text-xs'
                }
              >
                {opt.label}
              </Button>
            ))}
          </div>

          <div className="flex flex-wrap items-end gap-2">
            {timeframe === 'monthly' && (
              <>
                <div>
                  <Label className="text-xs">Select GST Month</Label>
                  <Input
                    type="month"
                    className="h-8 w-40 text-xs"
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  onClick={() => setMonth(getCurrentMonthStr())}
                >
                  This Month
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  onClick={() => setMonth(getPrevMonthStr())}
                >
                  Last Month
                </Button>
              </>
            )}

            {timeframe === 'fy' && (
              <div>
                <Label className="text-xs">Financial Year (IT Audit)</Label>
                <CustomSelect
                  className="flex h-8 rounded-md border border-border bg-card px-2 text-xs"
                  value={fy}
                  onChange={(e) => setFy(e.target.value)}
                >
                  {fyOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </CustomSelect>
              </div>
            )}

            {timeframe === 'yearly' && (
              <div>
                <Label className="text-xs">Calendar Year</Label>
                <CustomSelect
                  className="flex h-8 rounded-md border border-border bg-card px-2 text-xs"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y} (Jan – Dec)
                    </option>
                  ))}
                </CustomSelect>
              </div>
            )}

            {timeframe === 'custom' && (
              <>
                <div>
                  <Label className="text-xs">From</Label>
                  <Input
                    type="date"
                    className="h-8 text-xs"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-xs">To</Label>
                  <Input
                    type="date"
                    className="h-8 text-xs"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {loading || !s ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            Loading CA Auditor Report...
          </p>
        ) : (
          <>
            {/* Key Tax & Financial Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-3.5 rounded-lg border bg-muted/30">
                <p className="text-xs text-muted-foreground">Total Taxable Revenue</p>
                <p className="text-lg font-bold">
                  <ProtectedAmount value={s.totalTaxableRevenue} decimals={2} />
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Mem: <ProtectedAmount value={s.membershipTaxable} decimals={2} showIcon={false} /> | Cafe: <ProtectedAmount value={s.cafeTaxable} decimals={2} showIcon={false} />
                </p>
              </div>
              <div className="p-3.5 rounded-lg border bg-muted/30">
                <p className="text-xs text-muted-foreground">Output GST (CGST + SGST)</p>
                <p className="text-lg font-bold">
                  <ProtectedAmount value={s.totalGstLiability} decimals={2} />
                </p>
                <p className="text-[11px] text-muted-foreground">
                  <ProtectedAmount value={s.totalCgst} decimals={2} showIcon={false} /> + <ProtectedAmount value={s.totalSgst} decimals={2} showIcon={false} />
                </p>
              </div>
              <div className="p-3.5 rounded-lg border bg-muted/30">
                <p className="text-xs text-muted-foreground">Actual Collected / Receivable</p>
                <p className="text-lg font-bold text-green-600">
                  <ProtectedAmount value={s.totalCollected} decimals={2} />
                </p>
                <p className="text-[11px] text-amber-600">
                  Due: <ProtectedAmount value={s.totalReceivable} decimals={2} showIcon={false} />
                </p>
              </div>
              <div className="p-3.5 rounded-lg border bg-muted/30">
                <p className="text-xs text-muted-foreground">Net Accrual Profit (Excl. GST)</p>
                <p
                  className={`text-lg font-bold ${
                    s.netAccrualProfit >= 0 ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  <ProtectedAmount value={s.netAccrualProfit} decimals={2} />
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Outflow: <ProtectedAmount value={s.totalOutflow} decimals={2} showIcon={false} />
                </p>
              </div>
            </div>

            {/* Section View Switcher */}
            <div className="flex flex-wrap gap-2 border-b border-border pb-2">
              {SECTION_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    activeTab === t.key
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {t.label}
                  {t.key === 'invoices' && ` (${invLedger.length})`}
                  {t.key === 'monthly' && ` (${monthlySummary.length})`}
                </button>
              ))}
            </div>

            {activeTab === 'summary' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-md border p-3">
                  <h4 className="font-semibold text-sm mb-2">GSTR-1 Summary (B2B vs B2C)</h4>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Supply</TableHead>
                        <TableHead>Count</TableHead>
                        <TableHead>Taxable</TableHead>
                        <TableHead>GST</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell>B2B (With GSTIN)</TableCell>
                        <TableCell>{report.gstBreakdown.b2b.count}</TableCell>
                        <TableCell>{fmtInr(report.gstBreakdown.b2b.taxable)}</TableCell>
                        <TableCell>
                          {fmtInr(report.gstBreakdown.b2b.cgst + report.gstBreakdown.b2b.sgst)}
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell>B2C (Without GSTIN)</TableCell>
                        <TableCell>{report.gstBreakdown.b2c.count}</TableCell>
                        <TableCell>{fmtInr(report.gstBreakdown.b2c.taxable)}</TableCell>
                        <TableCell>
                          {fmtInr(report.gstBreakdown.b2c.cgst + report.gstBreakdown.b2c.sgst)}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>

                <div className="rounded-md border p-3">
                  <h4 className="font-semibold text-sm mb-2">Payment Mode Reconciliation</h4>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Mode</TableHead>
                        <TableHead>Txns</TableHead>
                        <TableHead className="text-right">Collected</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.paymentModes.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={3} className="text-muted-foreground text-center">
                            No collections in period
                          </TableCell>
                        </TableRow>
                      ) : (
                        report.paymentModes.map((pm) => (
                          <TableRow key={pm.mode}>
                            <TableCell>
                              <Badge variant="outline">{pm.mode}</Badge>
                            </TableCell>
                            <TableCell>{pm.count}</TableCell>
                            <TableCell className="text-right font-medium">
                              {fmtInr(pm.amount)}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {activeTab === 'monthly' && (
              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Month</TableHead>
                      <TableHead className="text-right">Bills</TableHead>
                      <TableHead className="text-right">Mem. Taxable</TableHead>
                      <TableHead className="text-right">Cafe Taxable</TableHead>
                      <TableHead className="text-right">CGST</TableHead>
                      <TableHead className="text-right">SGST</TableHead>
                      <TableHead className="text-right">Gross</TableHead>
                      <TableHead className="text-right">Collected</TableHead>
                      <TableHead className="text-right">Outflow</TableHead>
                      <TableHead className="text-right">Net Profit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {monthlySummary.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={10} className="text-center text-muted-foreground py-6">
                          No transactions recorded for this period
                        </TableCell>
                      </TableRow>
                    ) : (
                      monthlySummary.map((mb) => (
                        <TableRow key={mb.monthKey}>
                          <TableCell className="font-semibold">{mb.label}</TableCell>
                          <TableCell className="text-right">{mb.invoiceCount + mb.cafeCount}</TableCell>
                          <TableCell className="text-right">{fmtInr(mb.membershipTaxable)}</TableCell>
                          <TableCell className="text-right">{fmtInr(mb.cafeTaxable)}</TableCell>
                          <TableCell className="text-right">{fmtInr(mb.cgst)}</TableCell>
                          <TableCell className="text-right">{fmtInr(mb.sgst)}</TableCell>
                          <TableCell className="text-right">{fmtInr(mb.grossTotal)}</TableCell>
                          <TableCell className="text-right text-green-600 font-medium">
                            {fmtInr(mb.collected)}
                          </TableCell>
                          <TableCell className="text-right">{fmtInr(mb.outflow)}</TableCell>
                          <TableCell className="text-right font-bold">{fmtInr(mb.netProfit)}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}

            {activeTab === 'invoices' && (
              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice #</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Member ID</TableHead>
                      <TableHead>Member</TableHead>
                      <TableHead>Plan</TableHead>
                      <TableHead className="text-right">Base</TableHead>
                      <TableHead className="text-right">Taxable</TableHead>
                      <TableHead className="text-right">CGST</TableHead>
                      <TableHead className="text-right">SGST</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Paid</TableHead>
                      <TableHead className="text-right">Due</TableHead>
                      <TableHead>Method</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invLedger.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={13} className="text-center text-muted-foreground py-6">
                          No invoices found in this period
                        </TableCell>
                      </TableRow>
                    ) : (
                      <>
                        {invLedger.map((inv) => (
                          <TableRow key={inv.id}>
                            <TableCell className="font-mono text-xs whitespace-nowrap">
                              {inv.invoiceNumber}
                            </TableCell>
                            <TableCell className="text-xs whitespace-nowrap">
                              {fmtDate(inv.paidDate || inv.invoiceDate)}
                            </TableCell>
                            <TableCell className="text-xs whitespace-nowrap">
                              {inv.memberCode}
                            </TableCell>
                            <TableCell className="text-xs">
                              <div className="font-medium">{inv.memberName}</div>
                              {inv.memberGstin && (
                                <div className="text-[10px] text-muted-foreground">
                                  GSTIN: {inv.memberGstin}
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="text-xs">{inv.planName}</TableCell>
                            <TableCell className="text-right text-xs">{fmtInr(inv.base)}</TableCell>
                            <TableCell className="text-right text-xs">{fmtInr(inv.taxable)}</TableCell>
                            <TableCell className="text-right text-xs">{fmtInr(inv.cgst)}</TableCell>
                            <TableCell className="text-right text-xs">{fmtInr(inv.sgst)}</TableCell>
                            <TableCell className="text-right text-xs font-semibold">
                              {fmtInr(inv.total)}
                            </TableCell>
                            <TableCell className="text-right text-xs text-green-600">
                              {fmtInr(inv.paid)}
                            </TableCell>
                            <TableCell className="text-right text-xs text-amber-600">
                              {fmtInr(inv.due)}
                            </TableCell>
                            <TableCell className="text-xs">
                              <Badge variant="outline" className="text-[10px]">
                                {inv.paymentMethod}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                        <TableRow className="bg-muted/60 font-bold">
                          <TableCell colSpan={5}>
                            TOTALS ({invLedger.length} Invoices)
                          </TableCell>
                          <TableCell className="text-right">{fmtInr(invTotals.base)}</TableCell>
                          <TableCell className="text-right">{fmtInr(invTotals.taxable)}</TableCell>
                          <TableCell className="text-right">{fmtInr(invTotals.cgst)}</TableCell>
                          <TableCell className="text-right">{fmtInr(invTotals.sgst)}</TableCell>
                          <TableCell className="text-right">{fmtInr(invTotals.total)}</TableCell>
                          <TableCell className="text-right text-green-600">
                            {fmtInr(invTotals.paid)}
                          </TableCell>
                          <TableCell className="text-right text-amber-600">
                            {fmtInr(invTotals.due)}
                          </TableCell>
                          <TableCell />
                        </TableRow>
                      </>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}

            {activeTab === 'expenses' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-md border p-3 overflow-x-auto">
                  <h4 className="font-semibold text-sm mb-2">
                    Cafeteria Sales ({cafeLedger.length} Orders)
                  </h4>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order #</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                        <TableHead className="text-right">Paid</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {cafeLedger.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-muted-foreground py-4">
                            No cafeteria orders in period
                          </TableCell>
                        </TableRow>
                      ) : (
                        cafeLedger.map((c) => (
                          <TableRow key={c.orderNumber}>
                            <TableCell className="font-mono text-xs">{c.orderNumber}</TableCell>
                            <TableCell className="text-xs">{fmtDate(c.date)}</TableCell>
                            <TableCell className="text-xs">{c.customerName}</TableCell>
                            <TableCell className="text-right text-xs">{fmtInr(c.total)}</TableCell>
                            <TableCell className="text-right text-xs text-green-600">
                              {fmtInr(c.paid)}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>

                <div className="rounded-md border p-3 overflow-x-auto">
                  <h4 className="font-semibold text-sm mb-2">
                    Operating Expenses ({expenseLedger.length}) + Payroll ({fmtInr(s.payrollExpense)})
                  </h4>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {expenseLedger.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center text-muted-foreground py-4">
                            No operating expenses recorded
                          </TableCell>
                        </TableRow>
                      ) : (
                        expenseLedger.map((exp, idx) => (
                          <TableRow key={`${exp.date}-${idx}`}>
                            <TableCell className="text-xs">{fmtDate(exp.date)}</TableCell>
                            <TableCell className="text-xs">{exp.category}</TableCell>
                            <TableCell className="text-xs">{exp.description || '-'}</TableCell>
                            <TableCell className="text-right text-xs font-medium">
                              {fmtInr(exp.amount)}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                      <TableRow className="bg-muted/60 font-bold">
                        <TableCell colSpan={3}>Total Outflow (Expenses + Payroll)</TableCell>
                        <TableCell className="text-right">{fmtInr(s.totalOutflow)}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
