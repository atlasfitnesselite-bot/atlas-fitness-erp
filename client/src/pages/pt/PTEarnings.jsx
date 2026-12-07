import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useAuthStore } from "@/store/useAuthStore"
import api from "../../lib/api"
import { IndianRupee, Clock, CheckCircle, Loader2, Check } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import ProtectedAmount, { PinAmountsToggle } from "@/components/ProtectedAmount"

const formatInr = (val) =>
  `₹${Number(val || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function PTEarnings() {
  const { hasRole } = useAuthStore()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [payingId, setPayingId] = useState(null)

  const [trainers, setTrainers] = useState([])
  const [selectedTrainerId, setSelectedTrainerId] = useState("ALL")

  const isAdmin = hasRole("OWNER") || hasRole("MANAGER")

  useEffect(() => {
    if (isAdmin) {
      fetchTrainers()
    }
    fetchEarnings(isAdmin ? selectedTrainerId : null)
  }, [isAdmin, selectedTrainerId])

  const fetchTrainers = async () => {
    try {
      const res = await api.get("/api/pt/trainers")
      const list = Array.isArray(res.data) ? res.data : res.data?.data || []
      setTrainers(list)
    } catch (error) {
      console.error("Error fetching trainers", error)
    }
  }

  const fetchEarnings = async (trainerId = null) => {
    setLoading(true)
    try {
      const url = isAdmin
        ? `/api/pt/commission/${trainerId || "ALL"}`
        : "/api/pt/trainer/commission"
      const res = await api.get(url)
      setData(res.data)
    } catch (error) {
      console.error("Error fetching earnings", error)
      toast.error(error.response?.data?.message || "Failed to load PT earnings")
    } finally {
      setLoading(false)
    }
  }

  const handleMarkPaid = async (commissionId) => {
    setPayingId(commissionId)
    try {
      await api.put(`/api/pt/commission/${commissionId}/pay`)
      toast.success("Commission marked as Paid")
      fetchEarnings(isAdmin ? selectedTrainerId : null)
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to mark paid")
    } finally {
      setPayingId(null)
    }
  }

  if (loading && !data) {
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-red-600" />
      </div>
    )
  }

  const summary = data?.summary || { totalEarned: 0, totalPending: 0, totalPaid: 0 }
  const commissions = data?.commissions || []

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">PT Earnings</h1>
          <p className="text-muted-foreground">Track trainer commissions, pending payouts, and paid settlements.</p>
        </div>
        {isAdmin && (
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <PinAmountsToggle />
            <div className="w-full sm:w-64">
              <Select value={selectedTrainerId} onValueChange={setSelectedTrainerId}>
                <SelectTrigger className="bg-card border-border">
                  <SelectValue placeholder="Filter by Trainer" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Trainers (Overall)</SelectItem>
                  {trainers.map((t) => (
                    <SelectItem key={t.id} value={t.id.toString()}>
                      {t.firstName} {t.lastName && t.lastName !== "-" ? t.lastName : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
        {!isAdmin && <PinAmountsToggle />}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Earned</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              <ProtectedAmount value={summary.totalEarned} decimals={2} />
            </div>
            <p className="text-xs text-muted-foreground">Lifetime PT commission earnings</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pending Payout</CardTitle>
            <Clock className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-500">
              <ProtectedAmount value={summary.totalPending} decimals={2} />
            </div>
            <p className="text-xs text-muted-foreground">Awaiting payout settlement</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Paid</CardTitle>
            <CheckCircle className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-500">
              <ProtectedAmount value={summary.totalPaid} decimals={2} />
            </div>
            <p className="text-xs text-muted-foreground">Successfully settled</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Earnings History</CardTitle>
          <CardDescription>PT package &amp; session commission records</CardDescription>
        </CardHeader>
        <CardContent>
          {commissions.length === 0 ? (
            <div className="text-center text-muted-foreground py-10">
              No PT commissions recorded yet. Commissions automatically appear here when generating a PT invoice with a Trainer &amp; Commission % or assigning a PT package.
            </div>
          ) : (
            <div className="space-y-3">
              {commissions.map((c) => {
                const trainerName = c.trainer
                  ? `${c.trainer.firstName || ""} ${c.trainer.lastName && c.trainer.lastName !== "-" ? c.trainer.lastName : ""}`.trim()
                  : null
                return (
                  <div
                    key={c.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3 last:border-0"
                  >
                    <div className="space-y-1">
                      <p className="font-medium leading-none text-foreground">
                        {trainerName ? `${trainerName} • ` : ""}PT Commission
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(c.createdAt).toLocaleDateString("en-IN")}
                        {c.month && c.year ? ` • Period ${String(c.month).padStart(2, "0")}/${c.year}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="font-bold text-emerald-500">
                          <ProtectedAmount prefix="+" value={c.amount} decimals={2} />
                        </p>
                        <p
                          className={`text-xs font-medium uppercase ${
                            c.status === "PAID" ? "text-emerald-500" : "text-amber-400"
                          }`}
                        >
                          {c.status}
                        </p>
                      </div>
                      {isAdmin && c.status !== "PAID" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={payingId === c.id}
                          onClick={() => handleMarkPaid(c.id)}
                          className="h-8 text-xs border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10"
                        >
                          <Check className="h-3.5 w-3.5 mr-1" />
                          {payingId === c.id ? "Updating..." : "Mark Paid"}
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
