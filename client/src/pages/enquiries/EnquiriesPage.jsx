import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PhoneCall,
  UserPlus,
  Search,
  Calendar,
  Clock,
  MessageSquare,
  CheckCircle2,
  XCircle,
  PhoneOff,
  Trash2,
  Edit3,
  Plus,
  ArrowRight,
  X,
  Dumbbell,
} from 'lucide-react';
import api from '@/lib/api';
import {
  CALL_STATUS_META,
  ENQUIRY_PURPOSE_OPTIONS,
  formatDisplayDate,
  toLocalDateInput,
  toTelHref,
} from '@/lib/enquiries';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { CustomSelect } from '@/components/ui/custom-select';
import { useToast } from '@/hooks/use-toast';

const EMPTY_FORM = () => ({
  name: '',
  phone: '',
  purposeChoice: '',
  customPurpose: '',
  entryDate: toLocalDateInput(),
  preferredDate: '',
  callStatus: 'PENDING',
  callNotes: '',
});

export default function EnquiriesPage() {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Add New Enquiry Form
  const [form, setForm] = useState(EMPTY_FORM);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [purposeFilter, setPurposeFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('ALL'); // ALL | TODAY | UPCOMING

  // Inline Call Note / Edit state
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    callStatus: 'PENDING',
    callNotes: '',
    preferredDate: '',
    entryDate: '',
    purpose: '',
  });
  const [savingId, setSavingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const fetchEnquiries = async () => {
    try {
      const res = await api.get('/api/visitors', { noCache: true });
      setEnquiries(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast({
        title: 'Failed to load enquiries',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEnquiries();
  }, []);

  const todayKey = toLocalDateInput();

  const handleCreateEnquiry = async (e) => {
    e.preventDefault();
    const cleanName = form.name.trim();
    const cleanPhone = form.phone.trim();
    if (!cleanName || !cleanPhone) {
      toast({
        title: 'Name and Phone Required',
        description: 'Please enter both visitor name and phone number.',
        variant: 'destructive',
      });
      return;
    }

    const resolvedPurpose =
      form.purposeChoice === 'Others'
        ? form.customPurpose.trim() || 'Others'
        : form.purposeChoice || null;

    setSubmitting(true);
    try {
      const payload = {
        name: cleanName,
        phone: cleanPhone,
        purpose: resolvedPurpose,
        entryDate: form.entryDate || todayKey,
        preferredDate: form.preferredDate || null,
        callStatus: form.callStatus || 'PENDING',
        callNotes: form.callNotes.trim() || null,
      };
      const res = await api.post('/api/visitors', payload);
      setEnquiries((prev) => [res.data, ...prev]);
      setForm(EMPTY_FORM());
      toast({
        title: 'Enquiry Saved',
        description: `${cleanName} (${cleanPhone}) added to Enquiries.`,
      });
    } catch (err) {
      toast({
        title: 'Could not save enquiry',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickStatus = async (enquiry, nextStatus) => {
    setSavingId(enquiry.id);
    try {
      const res = await api.patch(`/api/visitors/${enquiry.id}`, {
        callStatus: nextStatus,
      });
      setEnquiries((prev) =>
        prev.map((item) => (item.id === enquiry.id ? res.data : item)),
      );
      if (editingId === enquiry.id) {
        setEditDraft((d) => ({ ...d, callStatus: nextStatus }));
      }
      const label = CALL_STATUS_META[nextStatus]?.label || nextStatus;
      toast({
        title: 'Call Status Updated',
        description: `${enquiry.name} marked as ${label}.`,
      });
    } catch (err) {
      toast({
        title: 'Update Failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      });
    } finally {
      setSavingId(null);
    }
  };

  const startEditing = (item) => {
    setEditingId(item.id);
    setEditDraft({
      callStatus: item.callStatus || 'PENDING',
      callNotes: item.callNotes || '',
      preferredDate: item.preferredDate ? toLocalDateInput(item.preferredDate) : '',
      entryDate: item.checkIn ? toLocalDateInput(item.checkIn) : todayKey,
      purpose: item.purpose || '',
    });
  };

  const handleSaveEdit = async (id) => {
    setSavingId(id);
    try {
      const res = await api.patch(`/api/visitors/${id}`, {
        callStatus: editDraft.callStatus,
        callNotes: editDraft.callNotes,
        preferredDate: editDraft.preferredDate || '',
        entryDate: editDraft.entryDate || undefined,
        purpose: editDraft.purpose,
      });
      setEnquiries((prev) =>
        prev.map((item) => (item.id === id ? res.data : item)),
      );
      setEditingId(null);
      toast({
        title: 'Enquiry Updated',
        description: 'Follow-up note and dates saved.',
      });
    } catch (err) {
      toast({
        title: 'Save Failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (id) => {
    setSavingId(id);
    try {
      await api.delete(`/api/visitors/${id}`);
      setEnquiries((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
      toast({ title: 'Enquiry Removed' });
    } catch (err) {
      toast({
        title: 'Delete Failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      });
    } finally {
      setSavingId(null);
    }
  };

  const stats = useMemo(() => {
    let todayCount = 0;
    let pending = 0;
    let answering = 0;
    let notAnswering = 0;
    let notInterested = 0;
    let joined = 0;

    for (const item of enquiries) {
      if (toLocalDateInput(item.checkIn) === todayKey) todayCount++;
      const s = item.callStatus || 'PENDING';
      if (s === 'PENDING') pending++;
      else if (s === 'ANSWERING') answering++;
      else if (s === 'NOT_ANSWERING') notAnswering++;
      else if (s === 'NOT_INTERESTED') notInterested++;
      else if (s === 'JOINED') joined++;
    }

    return {
      total: enquiries.length,
      todayCount,
      pending,
      answering,
      notAnswering,
      notInterested,
      joined,
    };
  }, [enquiries, todayKey]);

  const filteredEnquiries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (statusFilter !== 'ALL' && (item.callStatus || 'PENDING') !== statusFilter) {
        return false;
      }
      if (purposeFilter !== 'ALL') {
        const p = (item.purpose || '').trim().toLowerCase();
        if (purposeFilter === 'Others') {
          if (!p || p === 'fat loss' || p === 'strength training') return false;
        } else if (p !== purposeFilter.toLowerCase()) {
          return false;
        }
      }
      if (dateFilter === 'TODAY' && toLocalDateInput(item.checkIn) !== todayKey) {
        return false;
      }
      if (dateFilter === 'UPCOMING') {
        const pref = item.preferredDate ? toLocalDateInput(item.preferredDate) : '';
        if (!pref || pref < todayKey) return false;
      }
      if (q) {
        const haystack = [item.name, item.phone, item.purpose, item.callNotes]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [enquiries, search, statusFilter, purposeFilter, dateFilter, todayKey]);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setPurposeFilter('ALL');
    setDateFilter('ALL');
  };

  return (
    <div className="space-y-6 p-4 md:p-6 bg-background min-h-screen text-foreground">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <PhoneCall className="w-7 h-7 text-primary" />
            Walk-In Enquiries &amp; Follow-Ups
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Log walk-in gym enquiries, call leads directly, track referring come-back dates, and record call notes.
          </p>
        </div>
      </div>

      {/* Quick Entry Form */}
      <Card className="bg-card border-border rounded-xl shadow-md">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-primary" />
            Add New Enquiry
          </CardTitle>
          <CardDescription>
            Enter Name &amp; Phone Number, optional Purpose, Gym Visit Date, and optional Referring Come Date.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateEnquiry} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="enq-name">Visitor Name *</Label>
                <Input
                  id="enq-name"
                  placeholder="Enter full name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="enq-phone">Phone Number *</Label>
                <Input
                  id="enq-phone"
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="enq-entry-date">Date Entered in Gym</Label>
                <Input
                  id="enq-entry-date"
                  type="date"
                  value={form.entryDate}
                  onChange={(e) => setForm((f) => ({ ...f, entryDate: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="enq-pref-date">Referring Date to Come (Optional)</Label>
                <Input
                  id="enq-pref-date"
                  type="date"
                  value={form.preferredDate}
                  onChange={(e) => setForm((f) => ({ ...f, preferredDate: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
              {/* Purpose Selector (Optional) */}
              <div className="space-y-2">
                <Label>Purpose (Optional)</Label>
                <div className="flex flex-wrap gap-2">
                  {ENQUIRY_PURPOSE_OPTIONS.map((opt) => {
                    const active = form.purposeChoice === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            purposeChoice: active ? '' : opt,
                            customPurpose: active ? '' : f.customPurpose,
                          }))
                        }
                        className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                          active
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-muted/40 text-muted-foreground border-border hover:text-foreground hover:border-foreground/30'
                        }`}
                      >
                        <Dumbbell className="w-3.5 h-3.5" />
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {form.purposeChoice === 'Others' && (
                  <Input
                    placeholder="Specify other purpose (optional, e.g. Cardio / Rehab)"
                    value={form.customPurpose}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, customPurpose: e.target.value }))
                    }
                    className="mt-2"
                  />
                )}
              </div>

              {/* Optional Initial Call Status & Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="enq-status">Initial Status</Label>
                  <CustomSelect
                    id="enq-status"
                    value={form.callStatus}
                    onChange={(e) => setForm((f) => ({ ...f, callStatus: e.target.value }))}
                  >
                    <option value="PENDING">Pending Call</option>
                    <option value="ANSWERING">Answering</option>
                    <option value="NOT_ANSWERING">Not Answering</option>
                    <option value="NOT_INTERESTED">Not Interested</option>
                    <option value="JOINED">Joined</option>
                  </CustomSelect>
                </div>

                <div className="sm:col-span-3 space-y-1.5">
                  <Label htmlFor="enq-notes">Note (Optional)</Label>
                  <Input
                    id="enq-notes"
                    placeholder="e.g. Wants 3-month plan details"
                    value={form.callNotes}
                    onChange={(e) => setForm((f) => ({ ...f, callNotes: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={submitting}
                className="bg-primary hover:bg-primary/90 text-primary-foreground px-6"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                {submitting ? 'Saving Enquiry...' : 'Save Enquiry'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Summary KPI Cards (Clickable quick filters) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => {
            setStatusFilter('ALL');
            setDateFilter('ALL');
          }}
          className={`text-left p-3.5 rounded-xl border transition-colors ${
            statusFilter === 'ALL' && dateFilter === 'ALL'
              ? 'bg-primary/10 border-primary'
              : 'bg-card border-border hover:border-primary/40'
          }`}
        >
          <p className="text-xs text-muted-foreground">Total Enquiries</p>
          <p className="text-2xl font-bold mt-1">{stats.total}</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter('ALL');
            setDateFilter((d) => (d === 'TODAY' ? 'ALL' : 'TODAY'));
          }}
          className={`text-left p-3.5 rounded-xl border transition-colors ${
            dateFilter === 'TODAY'
              ? 'bg-cyan-500/15 border-cyan-500'
              : 'bg-card border-border hover:border-cyan-500/40'
          }`}
        >
          <p className="text-xs text-muted-foreground">Today&apos;s Walk-ins</p>
          <p className="text-2xl font-bold text-cyan-400 mt-1">{stats.todayCount}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter((s) => (s === 'PENDING' ? 'ALL' : 'PENDING'))}
          className={`text-left p-3.5 rounded-xl border transition-colors ${
            statusFilter === 'PENDING'
              ? 'bg-slate-500/20 border-slate-400'
              : 'bg-card border-border hover:border-slate-500/40'
          }`}
        >
          <p className="text-xs text-muted-foreground">Pending Call</p>
          <p className="text-2xl font-bold text-slate-300 mt-1">{stats.pending}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter((s) => (s === 'ANSWERING' ? 'ALL' : 'ANSWERING'))}
          className={`text-left p-3.5 rounded-xl border transition-colors ${
            statusFilter === 'ANSWERING'
              ? 'bg-emerald-500/15 border-emerald-500'
              : 'bg-card border-border hover:border-emerald-500/40'
          }`}
        >
          <p className="text-xs text-muted-foreground">Answering</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1">{stats.answering}</p>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((s) => (s === 'NOT_INTERESTED' ? 'ALL' : 'NOT_INTERESTED'))
          }
          className={`text-left p-3.5 rounded-xl border transition-colors ${
            statusFilter === 'NOT_INTERESTED'
              ? 'bg-red-500/15 border-red-500'
              : 'bg-card border-border hover:border-red-500/40'
          }`}
        >
          <p className="text-xs text-muted-foreground">Not Interested</p>
          <p className="text-2xl font-bold text-red-400 mt-1">{stats.notInterested}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter((s) => (s === 'JOINED' ? 'ALL' : 'JOINED'))}
          className={`text-left p-3.5 rounded-xl border transition-colors ${
            statusFilter === 'JOINED'
              ? 'bg-blue-500/15 border-blue-500'
              : 'bg-card border-border hover:border-blue-500/40'
          }`}
        >
          <p className="text-xs text-muted-foreground">Joined</p>
          <p className="text-2xl font-bold text-blue-400 mt-1">{stats.joined}</p>
        </button>
      </div>

      {/* Search & Filters */}
      <Card className="bg-card border-border rounded-xl">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search by name, phone, purpose, or call note..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="md:col-span-2">
              <CustomSelect
                value={purposeFilter}
                onChange={(e) => setPurposeFilter(e.target.value)}
              >
                <option value="ALL">All Purposes</option>
                <option value="Fat Loss">Fat Loss</option>
                <option value="Strength Training">Strength Training</option>
                <option value="Others">Others</option>
              </CustomSelect>
            </div>

            <div className="md:col-span-2">
              <CustomSelect
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Call Statuses</option>
                <option value="PENDING">Pending Call</option>
                <option value="ANSWERING">Answering</option>
                <option value="NOT_ANSWERING">Not Answering</option>
                <option value="NOT_INTERESTED">Not Interested</option>
                <option value="JOINED">Joined</option>
              </CustomSelect>
            </div>

            <div className="md:col-span-2">
              <CustomSelect
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              >
                <option value="ALL">All Dates</option>
                <option value="TODAY">Entered Today</option>
                <option value="UPCOMING">Has Coming Date</option>
              </CustomSelect>
            </div>

            <div className="md:col-span-1 flex justify-end">
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Reset
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Enquiries List */}
      <div className="space-y-3">
        {loading ? (
          <Card className="bg-card border-border p-8 text-center text-muted-foreground">
            Loading enquiries...
          </Card>
        ) : filteredEnquiries.length === 0 ? (
          <Card className="bg-card border-border p-8 text-center text-muted-foreground">
            No enquiries match the current filter.
          </Card>
        ) : (
          filteredEnquiries.map((item) => {
            const statusKey = item.callStatus || 'PENDING';
            const statusMeta = CALL_STATUS_META[statusKey] || CALL_STATUS_META.PENDING;
            const telHref = toTelHref(item.phone);
            const prefKey = item.preferredDate ? toLocalDateInput(item.preferredDate) : '';
            const isComingToday = prefKey && prefKey === todayKey;
            const isPastFollowUp =
              prefKey && prefKey < todayKey && statusKey !== 'JOINED' && statusKey !== 'NOT_INTERESTED';
            const isEditing = editingId === item.id;
            const isBusy = savingId === item.id;

            return (
              <Card
                key={item.id}
                className="bg-card border-border rounded-xl hover:border-primary/40 transition-colors"
              >
                <CardContent className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Left: Identity + Dates + Phone */}
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-foreground">
                          {item.name}
                        </h3>
                        <Badge variant="outline" className={statusMeta.badgeClass}>
                          {statusMeta.label}
                        </Badge>
                        {item.purpose && (
                          <Badge
                            variant="outline"
                            className="bg-primary/10 text-primary border-primary/30"
                          >
                            {item.purpose}
                          </Badge>
                        )}
                        {item.preferredDate && (
                          <Badge
                            variant="outline"
                            className={
                              isComingToday
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                                : isPastFollowUp
                                  ? 'bg-red-500/15 text-red-300 border-red-500/40'
                                  : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                            }
                          >
                            <Calendar className="w-3 h-3 mr-1" />
                            Coming: {formatDisplayDate(item.preferredDate)}
                            {isComingToday ? ' (Today)' : ''}
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        {telHref ? (
                          <a
                            href={telHref}
                            className="text-sm font-medium text-emerald-400 hover:underline inline-flex items-center gap-1"
                          >
                            <PhoneCall className="w-3.5 h-3.5" />
                            {item.phone}
                          </a>
                        ) : (
                          <span>{item.phone}</span>
                        )}

                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Entered Gym: {formatDisplayDate(item.checkIn, true)}
                        </span>

                        {item.lastCalledAt && (
                          <span className="inline-flex items-center gap-1">
                            Last Updated: {formatDisplayDate(item.lastCalledAt, true)}
                          </span>
                        )}
                      </div>

                      {item.callNotes && !isEditing && (
                        <div className="pt-1 flex items-start gap-1.5 text-xs text-slate-300 bg-muted/40 border border-border/60 rounded-md px-2.5 py-1.5 max-w-2xl">
                          <MessageSquare className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                          <span>{item.callNotes}</span>
                        </div>
                      )}
                    </div>

                    {/* Right: Direct Call + 1-Tap Answering/Not Interested + Note + Join */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {telHref && (
                        <a
                          href={telHref}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          Call
                        </a>
                      )}

                      <Button
                        size="sm"
                        variant={statusKey === 'ANSWERING' ? 'default' : 'outline'}
                        disabled={isBusy}
                        onClick={() => handleQuickStatus(item, 'ANSWERING')}
                        className={`h-8 text-xs ${
                          statusKey === 'ANSWERING'
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'hover:border-emerald-500/60 hover:text-emerald-400'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        Answering
                      </Button>

                      <Button
                        size="sm"
                        variant={statusKey === 'NOT_ANSWERING' ? 'default' : 'outline'}
                        disabled={isBusy}
                        onClick={() => handleQuickStatus(item, 'NOT_ANSWERING')}
                        className={`h-8 text-xs ${
                          statusKey === 'NOT_ANSWERING'
                            ? 'bg-amber-600 hover:bg-amber-700 text-white'
                            : 'hover:border-amber-500/60 hover:text-amber-400'
                        }`}
                      >
                        <PhoneOff className="w-3.5 h-3.5 mr-1" />
                        No Answer
                      </Button>

                      <Button
                        size="sm"
                        variant={statusKey === 'NOT_INTERESTED' ? 'default' : 'outline'}
                        disabled={isBusy}
                        onClick={() => handleQuickStatus(item, 'NOT_INTERESTED')}
                        className={`h-8 text-xs ${
                          statusKey === 'NOT_INTERESTED'
                            ? 'bg-red-600 hover:bg-red-700 text-white'
                            : 'hover:border-red-500/60 hover:text-red-400'
                        }`}
                      >
                        <XCircle className="w-3.5 h-3.5 mr-1" />
                        Not Interested
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => (isEditing ? setEditingId(null) : startEditing(item))}
                        className="h-8 text-xs"
                      >
                        <Edit3 className="w-3.5 h-3.5 mr-1" />
                        {isEditing ? 'Close' : item.callNotes ? 'Edit Note' : 'Add Note'}
                      </Button>

                      {statusKey !== 'JOINED' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            navigate(
                              `/members/new?name=${encodeURIComponent(item.name)}&phone=${encodeURIComponent(item.phone)}`,
                            )
                          }
                          className="h-8 text-xs border-blue-500/40 text-blue-400 hover:bg-blue-500/10"
                        >
                          Join <ArrowRight className="w-3.5 h-3.5 ml-1" />
                        </Button>
                      )}

                      {confirmDeleteId === item.id ? (
                        <div className="inline-flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={isBusy}
                            onClick={() => handleDelete(item.id)}
                            className="h-8 text-xs px-2"
                          >
                            Confirm
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-8 text-xs px-2"
                          >
                            <X className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-red-500"
                          title="Delete enquiry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Inline Follow-Up Note & Date Editor */}
                  {isEditing && (
                    <div className="pt-3 mt-3 border-t border-border/70 bg-muted/20 rounded-lg p-3 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs">Call Outcome</Label>
                          <CustomSelect
                            value={editDraft.callStatus}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, callStatus: e.target.value }))
                            }
                          >
                            <option value="PENDING">Pending</option>
                            <option value="ANSWERING">Answering</option>
                            <option value="NOT_ANSWERING">Not Answering</option>
                            <option value="NOT_INTERESTED">Not Interested</option>
                            <option value="JOINED">Joined</option>
                          </CustomSelect>
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs">Purpose</Label>
                          <Input
                            placeholder="Fat Loss / Strength Training / Others"
                            value={editDraft.purpose}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, purpose: e.target.value }))
                            }
                          />
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs">Entered Gym Date</Label>
                          <Input
                            type="date"
                            value={editDraft.entryDate}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, entryDate: e.target.value }))
                            }
                          />
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs">Referring Come Date</Label>
                          <Input
                            type="date"
                            value={editDraft.preferredDate}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, preferredDate: e.target.value }))
                            }
                          />
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <Input
                          placeholder="Call follow-up note (e.g. Answering - coming Friday, Not interested due to timings)..."
                          value={editDraft.callNotes}
                          onChange={(e) =>
                            setEditDraft((d) => ({ ...d, callNotes: e.target.value }))
                          }
                          className="flex-1"
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleSaveEdit(item.id)}
                            className="bg-primary hover:bg-primary/90 text-primary-foreground"
                          >
                            {isBusy ? 'Saving...' : 'Save Note'}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
