import api from '../../lib/api';
import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { IndianRupee, ArrowUpRight, ArrowDownRight, Download, Printer, Lock } from "lucide-react"
import { useAuthStore } from '@/store/useAuthStore'
import RevenuePinGate from '../../components/RevenuePinGate'

export default function FinanceReport() {
  return (
    <RevenuePinGate
      title="Finance Report"
      subtitle="Enter your Revenue PIN to unlock profit & loss, expense breakdown, and financial exports."
    >
      {({ lock }) => <FinanceReportContent onLock={lock} />}
    </RevenuePinGate>
  );
}

function FinanceReportContent({ onLock }) {
  const { token } = useAuthStore()
  const [report, setReport] = useState(null)

  useEffect(() => {
    api.get('/api/reports/sales')
    .then(res => setReport(res.data))
    .catch(err => console.error('Error fetching finance', err))
  }, [])

  if (!report) return <div className="p-8">Loading financial data...</div>

  // backend totalRevenue already includes invoiceRevenue + merchandiseSales
  const totalRevenue = Number(report.totalRevenue || 0)
  const totalExpenses = Number(report.expenses ?? ((report.operatingExpenses || 0) + (report.payrollExpense || 0)))
  const netIncome = Math.round((totalRevenue - totalExpenses) * 100) / 100
  const profitMargin = totalRevenue > 0 ? Math.round((netIncome / totalRevenue) * 100) : 0
  const expenseRows = Array.isArray(report.expenseBreakdown) ? report.expenseBreakdown : []

  const handleExportCSV = () => {
    const csvRows = []
    csvRows.push(['Finance Report'])
    csvRows.push(['Total Revenue', totalRevenue])
    csvRows.push(['Total Expenses', totalExpenses])
    csvRows.push(['Net Income', netIncome])
    csvRows.push(['Profit Margin', `${profitMargin}%`])
    csvRows.push([])
    csvRows.push(['Category', 'Actual Amount (INR)', 'Share (%)'])
    expenseRows.forEach(row => {
      csvRows.push([`"${String(row.category || '').replace(/"/g, '""')}"`, row.amount, `${row.pct}%`])
    })

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.map(e => e.join(",")).join("\n")
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", "finance_report.csv")
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="space-y-6 p-8 text-foreground bg-background min-h-[calc(100vh-64px)] font-sans -m-4 md:-m-6 lg:-m-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Finance Report</h1>
          <p className="text-sm text-muted-foreground mt-1">Overall P&L, expense tracking, and financial health.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="flex gap-2 bg-card border-amber-500/30 text-amber-400 hover:bg-amber-500/10" onClick={onLock}>
            <Lock className="h-4 w-4" /> Lock
          </Button>
          <Button variant="outline" className="flex gap-2 bg-card" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print
          </Button>
          <Button className="bg-emerald-600 hover:bg-emerald-700 text-white flex gap-2" onClick={handleExportCSV}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground mb-1">Total Revenue</p>
            <h3 className="text-3xl font-bold text-foreground">₹{totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</h3>
            <div className="mt-4 text-xs font-medium text-emerald-500 flex items-center gap-1">
              <ArrowUpRight className="h-4 w-4" /> Collected Invoices + Cafe
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground mb-1">Total Expenses</p>
            <h3 className="text-3xl font-bold text-foreground">₹{totalExpenses.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</h3>
            <div className="mt-4 text-xs font-medium text-rose-500 flex items-center gap-1">
              <ArrowDownRight className="h-4 w-4" /> Operating (₹{Number(report.operatingExpenses || 0).toLocaleString('en-IN')}) + Payroll (₹{Number(report.payrollExpense || 0).toLocaleString('en-IN')})
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-slate-900 to-slate-800 text-white border-0">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-slate-300 mb-1">Net Income</p>
            <h3 className="text-3xl font-bold text-white">₹{netIncome.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</h3>
            <div className={`mt-4 text-sm font-medium flex items-center gap-1 ${netIncome >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              <ArrowUpRight className="h-4 w-4" /> Profit margin: {profitMargin}%
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border">
        <CardHeader>
          <CardTitle>Expense Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-background">
                <tr>
                  <th className="px-6 py-3 rounded-tl-lg">Category</th>
                  <th className="px-6 py-3">Actual Spend</th>
                  <th className="px-6 py-3 rounded-tr-lg">Share of Expenses</th>
                </tr>
              </thead>
              <tbody>
                {expenseRows.length > 0 ? (
                  expenseRows.map((row, i) => (
                    <tr key={i} className="border-b border-border last:border-0">
                      <td className="px-6 py-4 font-medium text-foreground">{row.category}</td>
                      <td className="px-6 py-4 font-semibold text-foreground">
                        ₹{Number(row.amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground font-medium">{row.pct}%</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="3" className="px-6 py-6 text-center text-muted-foreground">
                      No operating expenses or salary slips recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
