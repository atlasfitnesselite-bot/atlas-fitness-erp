import { useEffect, useMemo, useState } from 'react';
import {
  Droplets,
  Plus,
  CheckCircle2,
  Clock,
  Trash2,
  Calendar,
  Minus,
  RotateCcw,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

function todayDateInput() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(
    new Date(),
  );
}

function formatDateShort(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getCurrentWeekStartKey() {
  const now = new Date();
  const day = now.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  const mon = new Date(now);
  mon.setDate(now.getDate() + diff);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(mon);
}

export default function WaterCansTracker() {
  const { token, hasRole } = useAuthStore();
  const canDelete = hasRole('OWNER') || hasRole('MANAGER');

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [cansOrdered, setCansOrdered] = useState(7);
  const [orderDate, setOrderDate] = useState(todayDateInput);
  const [notes, setNotes] = useState('');

  // Per-row completion date draft (defaults to today)
  const [completionDates, setCompletionDates] = useState({});

  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/tasks/water-cans', {
        ...authHeaders,
        noCache: true,
      });
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load water can orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    const qty = Number(cansOrdered);
    if (!Number.isFinite(qty) || qty < 1) {
      toast.error('Please enter at least 1 water can');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post(
        '/api/tasks/water-cans',
        {
          cansOrdered: Math.round(qty),
          orderDate: orderDate || todayDateInput(),
          notes: notes.trim() || null,
        },
        authHeaders,
      );
      setOrders((prev) => [res.data, ...prev]);
      setNotes('');
      toast.success(`Logged weekly order for ${Math.round(qty)} water cans`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to log water order');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleCompleted = async (order, nextCompleted) => {
    setBusyId(order.id);
    try {
      const chosenDate = completionDates[order.id] || todayDateInput();
      const res = await api.patch(
        `/api/tasks/water-cans/${order.id}`,
        {
          isCompleted: nextCompleted,
          completedDate: nextCompleted ? chosenDate : null,
          cansDelivered: nextCompleted
            ? order.cansDelivered > 0
              ? order.cansDelivered
              : order.cansOrdered
            : order.cansDelivered,
        },
        authHeaders,
      );
      setOrders((prev) => prev.map((o) => (o.id === order.id ? res.data : o)));
      toast.success(
        nextCompleted
          ? `Ticked completed on ${formatDateShort(res.data.completedAt || chosenDate)}`
          : 'Marked as pending delivery',
      );
    } catch (err) {
      toast.error('Failed to update water can order');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdjustDelivered = async (order, delta) => {
    const nextVal = Math.max(0, (order.cansDelivered || 0) + delta);
    setBusyId(order.id);
    try {
      const res = await api.patch(
        `/api/tasks/water-cans/${order.id}`,
        { cansDelivered: nextVal },
        authHeaders,
      );
      setOrders((prev) => prev.map((o) => (o.id === order.id ? res.data : o)));
    } catch (err) {
      toast.error('Failed to update delivered count');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this drinking water order entry?')) return;
    setBusyId(id);
    try {
      await api.delete(`/api/tasks/water-cans/${id}`, authHeaders);
      setOrders((prev) => prev.filter((o) => o.id !== id));
      toast.success('Water order deleted');
    } catch (err) {
      toast.error('Failed to delete entry');
    } finally {
      setBusyId(null);
    }
  };

  const summary = useMemo(() => {
    const currentWeekKey = getCurrentWeekStartKey();
    let thisWeekOrdered = 0;
    let thisWeekDelivered = 0;
    let totalOrdered = 0;
    let completedCount = 0;
    let pendingCount = 0;

    for (const o of orders) {
      totalOrdered += o.cansOrdered || 0;
      if (o.isCompleted) completedCount++;
      else pendingCount++;

      const wsKey = o.weekStart
        ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(
            new Date(o.weekStart),
          )
        : '';
      if (wsKey === currentWeekKey) {
        thisWeekOrdered += o.cansOrdered || 0;
        thisWeekDelivered += o.cansDelivered || 0;
      }
    }

    return {
      thisWeekOrdered,
      thisWeekDelivered,
      totalOrdered,
      completedCount,
      pendingCount,
    };
  }, [orders]);

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Ordered This Week</p>
              <p className="text-2xl font-bold text-cyan-500 mt-1">
                {summary.thisWeekOrdered} Cans
              </p>
            </div>
            <Droplets className="w-7 h-7 text-cyan-500/80" />
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Delivered This Week</p>
              <p className="text-2xl font-bold text-emerald-500 mt-1">
                {summary.thisWeekDelivered} Cans
              </p>
            </div>
            <CheckCircle2 className="w-7 h-7 text-emerald-500/80" />
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Pending Deliveries</p>
              <p className="text-2xl font-bold text-amber-500 mt-1">
                {summary.pendingCount}
              </p>
            </div>
            <Clock className="w-7 h-7 text-amber-500/80" />
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Completed Orders</p>
              <p className="text-2xl font-bold text-foreground mt-1">
                {summary.completedCount}{' '}
                <span className="text-xs font-normal text-muted-foreground">
                  ({summary.totalOrdered} total cans)
                </span>
              </p>
            </div>
            <Calendar className="w-7 h-7 text-primary/80" />
          </CardContent>
        </Card>
      </div>

      {/* Add Weekly Water Cans Order */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Droplets className="w-5 h-5 text-cyan-500" />
            Log Weekly Drinking Water Cans Order
          </CardTitle>
          <CardDescription>
            Record how many cans/bottles are ordered this week and tick completed with the exact delivery date.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleCreateOrder}
            className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
          >
            <div className="md:col-span-3 space-y-1.5">
              <Label htmlFor="water-cans-qty">Cans / Bottles Ordered *</Label>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-10 w-10 shrink-0"
                  onClick={() => setCansOrdered((c) => Math.max(1, Number(c || 1) - 1))}
                >
                  <Minus className="w-4 h-4" />
                </Button>
                <Input
                  id="water-cans-qty"
                  type="number"
                  min={1}
                  value={cansOrdered}
                  onChange={(e) => setCansOrdered(e.target.value)}
                  className="text-center font-bold"
                  required
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-10 w-10 shrink-0"
                  onClick={() => setCansOrdered((c) => Number(c || 0) + 1)}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex gap-1.5 pt-1">
                {[5, 7, 10, 14].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCansOrdered(preset)}
                    className={`px-2 py-0.5 text-[11px] rounded border transition-colors ${
                      Number(cansOrdered) === preset
                        ? 'bg-cyan-500/20 border-cyan-500 text-cyan-400 font-semibold'
                        : 'border-border text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {preset} cans
                  </button>
                ))}
              </div>
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <Label htmlFor="water-order-date">Order Date (Week Reference)</Label>
              <Input
                id="water-order-date"
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                required
              />
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <Label htmlFor="water-notes">Notes (Optional)</Label>
              <Input
                id="water-notes"
                placeholder="e.g. 20L cans for Main Floor & Reception"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="md:col-span-2">
              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-cyan-600 hover:bg-cyan-700 text-white"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                {submitting ? 'Adding...' : 'Add Order'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Weekly Orders Checklist */}
      <div className="space-y-3">
        {loading ? (
          <Card className="p-8 text-center text-muted-foreground">
            Loading drinking water orders...
          </Card>
        ) : orders.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground border-dashed">
            No weekly water can orders logged yet. Add your weekly order (for example, 7 cans) above.
          </Card>
        ) : (
          orders.map((order) => {
            const isBusy = busyId === order.id;
            const dateInputVal = completionDates[order.id] || todayDateInput();
            return (
              <Card
                key={order.id}
                className={`border transition-colors ${
                  order.isCompleted
                    ? 'bg-emerald-950/15 border-emerald-500/30'
                    : 'bg-card border-border'
                }`}
              >
                <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Qty, Week, Order Date, Completion Details */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="outline"
                        className="bg-cyan-500/15 text-cyan-400 border-cyan-500/30 font-semibold text-sm px-2.5 py-0.5"
                      >
                        <Droplets className="w-3.5 h-3.5 mr-1" />
                        {order.cansOrdered} Cans Ordered
                      </Badge>

                      {order.isCompleted ? (
                        <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white">
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                          Completed on {formatDateShort(order.completedAt)}
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="bg-amber-500/15 text-amber-400 border-amber-500/30"
                        >
                          <Clock className="w-3.5 h-3.5 mr-1" />
                          Pending Completion
                        </Badge>
                      )}

                      <span className="text-xs text-muted-foreground">
                        Week: {formatDateShort(order.weekStart)}
                        {order.weekEnd ? ` – ${formatDateShort(order.weekEnd)}` : ''}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>Ordered: {formatDateShort(order.orderDate)}</span>
                      <span>
                        Received / Checked:{' '}
                        <strong className="text-foreground">
                          {order.cansDelivered || 0} / {order.cansOrdered}
                        </strong>{' '}
                        cans
                      </span>
                      {order.completedByName && order.isCompleted && (
                        <span>Checked by: {order.completedByName}</span>
                      )}
                    </div>

                    {order.notes && (
                      <p className="text-xs text-muted-foreground italic">
                        Note: {order.notes}
                      </p>
                    )}
                  </div>

                  {/* Right: Delivered +/- counter + Completion Date + Tick Completed */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="inline-flex items-center gap-1 border border-border rounded-md px-2 py-1 bg-background/50">
                      <span className="text-[11px] text-muted-foreground mr-1">
                        Received:
                      </span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAdjustDelivered(order, -1)}
                        className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                        title="Decrease received cans"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-bold px-1.5 min-w-[20px] text-center">
                        {order.cansDelivered || 0}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAdjustDelivered(order, 1)}
                        className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                        title="Increase received cans"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {!order.isCompleted ? (
                      <>
                        <Input
                          type="date"
                          value={dateInputVal}
                          onChange={(e) =>
                            setCompletionDates((prev) => ({
                              ...prev,
                              [order.id]: e.target.value,
                            }))
                          }
                          title="Completion date"
                          className="h-9 w-[142px] text-xs"
                        />
                        <Button
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleToggleCompleted(order, true)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          <CheckCircle2 className="w-4 h-4 mr-1.5" />
                          Tick Completed
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => handleToggleCompleted(order, false)}
                      >
                        <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                        Undo Tick
                      </Button>
                    )}

                    {canDelete && (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={isBusy}
                        onClick={() => handleDelete(order.id)}
                        className="h-9 w-9 p-0 text-muted-foreground hover:text-red-500"
                        title="Delete water order"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
