import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import api from '../../lib/api';
import { matchesSearchQuery } from '../../lib/searchUtils';
import { useAuthStore } from '@/store/useAuthStore';
import { toast } from 'sonner';
import ProtectedAmount, { PinAmountsToggle } from '../../components/ProtectedAmount';
import { 
  Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter 
} from '@/components/ui/card';
import { 
  Tabs, TabsContent, TabsList, TabsTrigger 
} from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Plus, Search, Users, IndianRupee, Clock, TrendingUp, CheckCircle2, 
  Trash2, Edit, Activity, Phone, AlertTriangle, Eye, X, RefreshCw 
} from 'lucide-react';
import { format } from 'date-fns';
import RenewPlanDialog from '@/components/RenewPlanDialog';
import {
  buildMemberPrimarySubscriptionMap,
  evaluateSubscriptionRenewal,
  shouldShowSubscriptionRenewButton,
} from '@/lib/renewalUtils';

const getPlanMonths = (plan) => Number(plan?.durationInMonths || plan?.durationMonths || 1);

const getMemberFullName = (member) => {
  if (member?.firstName) {
    const last = member.lastName && member.lastName !== '-' ? ` ${member.lastName}` : '';
    return `${member.firstName}${last}`.trim();
  }
  return member?.name || 'Unknown Member';
};

const getCallablePhone = (member) => {
  const mobile = member?.mobile ? String(member.mobile).trim() : '';
  if (mobile && !mobile.startsWith('LEGACY-')) return mobile;
  const alt = member?.altMobile ? String(member.altMobile).trim() : '';
  return alt && !alt.startsWith('LEGACY-') ? alt : '';
};

const parseMemberSerial = (memberId) => {
  const m = String(memberId || '').match(/(\d+)$/);
  return m ? parseInt(m[1], 10) : Number.MAX_SAFE_INTEGER;
};

const isSubscriptionExpired = (sub) => {
  if (!sub) return false;
  if (sub.status === 'CANCELLED') return false;
  if (sub.status === 'EXPIRED') return true;
  return Boolean(sub.endDate && new Date(sub.endDate) < new Date());
};

export default function SubscriptionsDashboard() {
  const { token } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialUrlStatus = (searchParams.get('status') || '').toUpperCase();
  const initialUrlPlanId = searchParams.get('planId') || '';

  // State
  const [plans, setPlans] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(initialUrlStatus || initialUrlPlanId ? 'active' : 'active');
  const [statusFilter, setStatusFilter] = useState(initialUrlStatus || 'ALL'); // ALL, ACTIVE, EXPIRED, EXPIRING
  const [selectedPlanFilter, setSelectedPlanFilter] = useState(initialUrlPlanId || '');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Dialog states
  const [isPlanDialogOpen, setIsPlanDialogOpen] = useState(false);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [isRenewDialogOpen, setIsRenewDialogOpen] = useState(false);
  const [renewTarget, setRenewTarget] = useState(null);
  const [sortOrder, setSortOrder] = useState(
    initialUrlStatus === 'EXPIRED' || initialUrlStatus === 'EXPIRING'
      ? 'EXPIRY_ASC'
      : 'SERIAL_ASC',
  );
  
  // Forms state
  const [planForm, setPlanForm] = useState({
    name: '',
    description: '',
    durationMonths: 1,
    price: '',
    features: ''
  });
  
  const [assignForm, setAssignForm] = useState({
    memberId: '',
    planId: '',
    startDate: format(new Date(), 'yyyy-MM-dd'),
    paymentAmount: '',
    paymentMethod: 'UPI'
  });

  // Using global api instance from @/lib/api (handles auth automatically)

  useEffect(() => {
    const urlStatus = (searchParams.get('status') || '').toUpperCase();
    const urlPlanId = searchParams.get('planId') || '';
    if (urlStatus) {
      setStatusFilter(urlStatus);
      setActiveTab('active');
    }
    if (urlPlanId) {
      setSelectedPlanFilter(urlPlanId);
      setActiveTab('active');
    }
  }, [searchParams]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [plansRes, subsRes, membersRes] = await Promise.all([
        api.get('/api/subscriptions/plans'),
        api.get('/api/subscriptions'),
        api.get('/api/members?limit=all')
      ]);
      setPlans(Array.isArray(plansRes.data) ? plansRes.data : plansRes.data?.data || []);
      setSubscriptions(Array.isArray(subsRes.data) ? subsRes.data : subsRes.data?.data || []);
      setMembers(Array.isArray(membersRes.data) ? membersRes.data : membersRes.data?.data || []);
    } catch (error) {
      toast.error('Failed to load subscription data');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const openPlanMembers = (plan, filterStatus = 'ACTIVE') => {
    setSelectedPlanFilter(plan ? plan.id : '');
    setStatusFilter(filterStatus);
    setSortOrder(
      filterStatus === 'EXPIRED' || filterStatus === 'EXPIRING'
        ? 'EXPIRY_ASC'
        : 'SERIAL_ASC',
    );
    setActiveTab('active');
    const nextParams = {};
    if (filterStatus && filterStatus !== 'ALL') nextParams.status = filterStatus;
    if (plan?.id) nextParams.planId = plan.id;
    setSearchParams(nextParams, { replace: true });
  };

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    try {
      const durationInMonths = parseInt(planForm.durationMonths, 10) || 1;
      const payload = {
        name: planForm.name,
        description: planForm.description || undefined,
        durationInMonths,
        price: parseFloat(planForm.price) || 0,
      };
      
      const res = await api.post('/api/subscriptions/plans', payload);
      if (res.data?.id) {
        setPlans((prev) => [...prev, res.data]);
      }
      toast.success('Membership plan created successfully');
      setIsPlanDialogOpen(false);
      setPlanForm({ name: '', description: '', durationMonths: 1, price: '', features: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create plan');
    }
  };

  const handleDeletePlan = async (id) => {
    if (!window.confirm('Are you sure you want to delete this plan?')) return;
    const prevPlans = plans;
    setPlans((prev) => prev.filter((p) => p.id !== id));
    try {
      await api.delete(`/api/subscriptions/plans/${id}`);
      toast.success('Plan deleted successfully');
    } catch (error) {
      setPlans(prevPlans);
      toast.error('Failed to delete plan');
    }
  };

  const handleAssignPlan = async (e) => {
    e.preventDefault();
    try {
      const matchedPlan = plans.find((p) => p.id.toString() === assignForm.planId);
      const months = getPlanMonths(matchedPlan);
      const startObj = new Date(assignForm.startDate);
      const endObj = new Date(startObj);
      endObj.setMonth(endObj.getMonth() + months);

      const payload = {
        memberId: assignForm.memberId,
        planId: assignForm.planId,
        startDate: startObj.toISOString(),
        endDate: endObj.toISOString(),
        status: 'ACTIVE',
      };
      const res = await api.post('/api/subscriptions/assign', payload);
      if (res.data?.id) {
        const matchedMember = members.find((m) => m.id === assignForm.memberId);
        setSubscriptions((prev) => [
          {
            ...res.data,
            member: res.data.member || matchedMember,
            plan: res.data.plan || matchedPlan,
          },
          ...prev,
        ]);
      }
      toast.success('Plan assigned successfully');
      setIsAssignDialogOpen(false);
      setAssignForm({
        memberId: '',
        planId: '',
        startDate: format(new Date(), 'yyyy-MM-dd'),
        paymentAmount: '',
        paymentMethod: 'UPI'
      });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to assign plan');
    }
  };

  const getStatusBadge = (sub) => {
    const expired = isSubscriptionExpired(sub);
    const displayStatus = expired && sub.status !== 'CANCELLED' ? 'EXPIRED' : sub.status;
    switch (displayStatus) {
      case 'ACTIVE': return <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20">Active</Badge>;
      case 'EXPIRED': return <Badge className="bg-red-500/10 text-red-500 hover:bg-red-500/20">Expired</Badge>;
      case 'CANCELLED': return <Badge className="bg-background/50 text-muted-foreground">Cancelled</Badge>;
      case 'PENDING': return <Badge className="bg-amber-500/10 text-amber-500 hover:bg-amber-500/20">Pending</Badge>;
      default: return <Badge variant="outline">{displayStatus}</Badge>;
    }
  };

  const activeMemberIds = useMemo(
    () =>
      new Set(
        subscriptions
          .filter(
            (s) =>
              (s.status === 'ACTIVE' || s.status === 'FROZEN') &&
              !isSubscriptionExpired(s),
          )
          .map((s) => s.memberId),
      ),
    [subscriptions],
  );

  const activeSubsList = useMemo(
    () =>
      subscriptions.filter(
        (s) => s.status === 'ACTIVE' && !isSubscriptionExpired(s),
      ),
    [subscriptions],
  );

  const expiredSubsList = useMemo(
    () =>
      subscriptions.filter(
        (s) => isSubscriptionExpired(s) && !activeMemberIds.has(s.memberId),
      ),
    [subscriptions, activeMemberIds],
  );

  const memberPrimarySubById = useMemo(
    () => buildMemberPrimarySubscriptionMap(subscriptions),
    [subscriptions],
  );

  const expiringSoonList = useMemo(
    () =>
      subscriptions.filter(
        (s) => evaluateSubscriptionRenewal(s).state === 'EXPIRING_SOON',
      ),
    [subscriptions],
  );

  const selectedPlanObj = plans.find((p) => p.id === selectedPlanFilter) || null;

  const subMatchesSearch = (sub, query) =>
    matchesSearchQuery(query, [
      getMemberFullName(sub.member),
      sub.member?.memberId,
      getCallablePhone(sub.member),
      sub.member?.mobile,
      sub.member?.altMobile,
      sub.member?.email,
      sub.plan?.name,
    ]);

  const filteredSubs = useMemo(() => {
    const list = subscriptions.filter((sub) => {
      if (selectedPlanFilter && sub.planId !== selectedPlanFilter) return false;

      if (statusFilter === 'ACTIVE' && (sub.status !== 'ACTIVE' || isSubscriptionExpired(sub))) return false;
      if (statusFilter === 'EXPIRED' && (!isSubscriptionExpired(sub) || activeMemberIds.has(sub.memberId))) return false;
      if (statusFilter === 'EXPIRING') {
        if (evaluateSubscriptionRenewal(sub).state !== 'EXPIRING_SOON') return false;
      }

      if (!searchTerm.trim()) return true;
      return subMatchesSearch(sub, searchTerm);
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'EXPIRY_DESC') {
        const diff = new Date(b.endDate || 0) - new Date(a.endDate || 0);
        if (diff !== 0) return diff;
        return parseMemberSerial(a.member?.memberId) - parseMemberSerial(b.member?.memberId);
      }
      if (sortOrder === 'EXPIRY_ASC') {
        const diff = new Date(a.endDate || 0) - new Date(b.endDate || 0);
        if (diff !== 0) return diff;
        return parseMemberSerial(a.member?.memberId) - parseMemberSerial(b.member?.memberId);
      }
      const serialA = parseMemberSerial(a.member?.memberId);
      const serialB = parseMemberSerial(b.member?.memberId);
      if (serialA !== serialB) return serialA - serialB;
      return new Date(b.endDate || 0) - new Date(a.endDate || 0);
    });
  }, [subscriptions, selectedPlanFilter, statusFilter, searchTerm, sortOrder, activeMemberIds]);

  const unfilteredSearchMatchCount = useMemo(() => {
    if (!searchTerm.trim() || (!selectedPlanFilter && statusFilter === 'ALL')) return 0;
    return subscriptions.filter((sub) => subMatchesSearch(sub, searchTerm)).length;
  }, [subscriptions, searchTerm, selectedPlanFilter, statusFilter]);

  return (
    <div className="p-4 sm:p-8 space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Subscriptions</h1>
          <p className="text-muted-foreground mt-1">Manage membership packages, active members by month plan, and expired renewals.</p>
        </div>
      </div>

      {/* Summary Stats (Clickable Quick Filters) */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card
          onClick={() => openPlanMembers(null, 'ACTIVE')}
          className="bg-card border-border cursor-pointer hover:border-emerald-500/50 transition-colors"
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Subscriptions</CardTitle>
            <Users className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {activeSubsList.length}
            </div>
            <p className="text-xs text-emerald-400 mt-1">Click to view all active →</p>
          </CardContent>
        </Card>

        <Card
          onClick={() => openPlanMembers(null, 'EXPIRED')}
          className="bg-card border-red-500/30 cursor-pointer hover:border-red-500 transition-colors"
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Expired Memberships</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">
              {expiredSubsList.length}
            </div>
            <p className="text-xs text-red-400 mt-1">Click to view expired & call →</p>
          </CardContent>
        </Card>

        <Card
          onClick={() => openPlanMembers(null, 'EXPIRING')}
          className="bg-card border-border cursor-pointer hover:border-amber-500/50 transition-colors"
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Expiring Soon</CardTitle>
            <Clock className="h-4 w-4 text-amber-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {expiringSoonList.length}
            </div>
            <p className="text-xs text-amber-400 mt-1">Within next 7 days →</p>
          </CardContent>
        </Card>

        <Card
          onClick={() => setActiveTab('plans')}
          className="bg-card border-border cursor-pointer hover:border-purple-500/50 transition-colors"
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Packages by Months</CardTitle>
            <TrendingUp className="h-4 w-4 text-purple-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {plans.length} Plans
            </div>
            <p className="text-xs text-purple-400 mt-1">Click a plan's Active count →</p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-muted/40 p-1">
          <TabsTrigger value="active" className="data-[state=active]:bg-card">Member Subscriptions</TabsTrigger>
          <TabsTrigger value="plans" className="data-[state=active]:bg-card">Membership Plans</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4 outline-none">
          <Card className="border-border shadow-sm">
            <CardHeader className="space-y-4 border-b pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <span>Member Subscriptions</span>
                    <Badge variant="secondary">{filteredSubs.length} shown</Badge>
                  </CardTitle>
                  <CardDescription>
                    Filter by month package or status, or call members directly
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-3">
                  <PinAmountsToggle />
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="Search name, ID, mobile, or plan..." 
                      className="pl-9 w-[230px] bg-background/50" 
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="h-9 rounded-md border border-border bg-background/50 px-2.5 text-xs font-medium text-foreground"
                  >
                    <option value="SERIAL_ASC">Serial Order (001, 002...)</option>
                    <option value="EXPIRY_DESC">Latest Expiry First</option>
                    <option value="EXPIRY_ASC">Earliest Expiry First</option>
                  </select>
                
                <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-card hover:bg-slate-800">
                      <Plus className="h-4 w-4 mr-2" /> Assign Plan
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>Assign Membership Plan</DialogTitle>
                      <DialogDescription>
                        Enroll a member into a new subscription plan.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleAssignPlan} className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <Label>Member</Label>
                        <Select 
                          value={assignForm.memberId} 
                          onValueChange={(val) => setAssignForm({...assignForm, memberId: val})}
                          required
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select a member" />
                          </SelectTrigger>
                          <SelectContent>
                            {(Array.isArray(members) ? members : []).map(m => (
                              <SelectItem key={m.id} value={m.id.toString()}>{m.firstName} {m.lastName} ({m.memberId})</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Plan</Label>
                        <Select 
                          value={assignForm.planId} 
                          onValueChange={(val) => {
                            const plan = plans.find(p => p.id.toString() === val);
                            setAssignForm({
                              ...assignForm, 
                              planId: val,
                              paymentAmount: plan ? plan.price.toString() : ''
                            })
                          }}
                          required
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select a plan" />
                          </SelectTrigger>
                          <SelectContent>
                            {plans.map(p => (
                              <SelectItem key={p.id} value={p.id.toString()}>{p.name} - ₹{p.price}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Start Date</Label>
                          <Input 
                            type="date" 
                            value={assignForm.startDate}
                            onChange={(e) => setAssignForm({...assignForm, startDate: e.target.value})}
                            required 
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Amount (₹)</Label>
                          <Input 
                            type="number" 
                            placeholder="0.00" 
                            value={assignForm.paymentAmount}
                            onChange={(e) => setAssignForm({...assignForm, paymentAmount: e.target.value})}
                            required 
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Payment Method</Label>
                        <Select 
                          value={assignForm.paymentMethod} 
                          onValueChange={(val) => setAssignForm({...assignForm, paymentMethod: val})}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select method" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="UPI">UPI</SelectItem>
                            <SelectItem value="CASH">Cash</SelectItem>
                            <SelectItem value="CARD">Card</SelectItem>
                            <SelectItem value="RAZORPAY">Online / Razorpay</SelectItem>
                            <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <DialogFooter className="pt-4">
                        <Button type="button" variant="outline" onClick={() => setIsAssignDialogOpen(false)}>Cancel</Button>
                        <Button type="submit" className="bg-card hover:bg-slate-800">Assign & Collect Payment</Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
                </div>
              </div>

              {/* Status + Package (Months) Quick Filter Pills */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {[
                  { key: 'ALL', label: `All (${subscriptions.length})` },
                  { key: 'ACTIVE', label: `Active (${activeSubsList.length})` },
                  { key: 'EXPIRED', label: `Expired (${expiredSubsList.length})` },
                  { key: 'EXPIRING', label: `Expiring Soon (${expiringSoonList.length})` },
                ].map((tab) => (
                  <Button
                    key={tab.key}
                    type="button"
                    size="sm"
                    variant={statusFilter === tab.key ? 'default' : 'outline'}
                    className={
                      statusFilter === tab.key && tab.key === 'EXPIRED'
                        ? 'bg-red-600 hover:bg-red-700 text-white h-7 text-xs'
                        : 'h-7 text-xs'
                    }
                    onClick={() => openPlanMembers(selectedPlanObj, tab.key)}
                  >
                    {tab.label}
                  </Button>
                ))}
              </div>

              {plans.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground font-medium mr-1">Package:</span>
                  <Button
                    type="button"
                    size="sm"
                    variant={!selectedPlanFilter ? 'secondary' : 'ghost'}
                    className="h-7 text-xs"
                    onClick={() => openPlanMembers(null, statusFilter)}
                  >
                    All Packages
                  </Button>
                  {plans.map((plan) => {
                    const count = subscriptions.filter((s) => {
                      if (s.planId !== plan.id) return false;
                      if (statusFilter === 'ACTIVE') return s.status === 'ACTIVE' && !isSubscriptionExpired(s);
                      if (statusFilter === 'EXPIRED') return isSubscriptionExpired(s) && !activeMemberIds.has(s.memberId);
                      if (statusFilter === 'EXPIRING') return evaluateSubscriptionRenewal(s).state === 'EXPIRING_SOON';
                      return true;
                    }).length;
                    const months = getPlanMonths(plan);
                    const isSelected = selectedPlanFilter === plan.id;
                    return (
                      <Button
                        key={plan.id}
                        type="button"
                        size="sm"
                        variant={isSelected ? 'default' : 'outline'}
                        className="h-7 text-xs"
                        onClick={() => openPlanMembers(plan, statusFilter)}
                      >
                        {plan.name || `${months} ${months === 1 ? 'Month' : 'Months'}`} ({count})
                      </Button>
                    );
                  })}
                  {(selectedPlanFilter || statusFilter !== 'ALL') && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs text-red-400 hover:text-red-300"
                      onClick={() => {
                        setSelectedPlanFilter('');
                        setStatusFilter('ALL');
                        setSearchParams({}, { replace: true });
                      }}
                    >
                      <X className="h-3 w-3 mr-1" /> Clear Filter
                    </Button>
                  )}
                </div>
              )}
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-background/50">
                  <TableRow>
                    <TableHead className="pl-6 w-16">S.No.</TableHead>
                    <TableHead>Member</TableHead>
                    <TableHead>Plan / Months</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead className="text-right pr-6">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSubs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        <div className="flex flex-col items-center gap-3">
                          <span>No subscriptions found matching current filters.</span>
                          {unfilteredSearchMatchCount > 0 && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10"
                              onClick={() => openPlanMembers(null, 'ALL')}
                            >
                              Show {unfilteredSearchMatchCount}{' '}
                              {unfilteredSearchMatchCount === 1 ? 'match' : 'matches'} in All Subscriptions
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredSubs.map((sub, idx) => {
                      const callablePhone = getCallablePhone(sub.member);
                      const months = getPlanMonths(sub.plan);
                      const serialNo = String(idx + 1).padStart(3, '0');
                      return (
                      <TableRow key={sub.id} className="hover:bg-background/50">
                        <TableCell className="pl-6 font-mono text-xs text-muted-foreground font-semibold">
                          {serialNo}
                        </TableCell>
                        <TableCell className="font-medium">
                          <div className="flex flex-col gap-0.5">
                            <span className="font-semibold text-foreground">
                              {getMemberFullName(sub.member)}
                              {sub.member?.memberId ? ` (${sub.member.memberId})` : ''}
                            </span>
                            {callablePhone ? (
                              <a
                                href={`tel:${callablePhone}`}
                                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300 hover:underline w-fit"
                                title={`Call ${callablePhone}`}
                              >
                                <Phone className="h-3 w-3" />
                                <span>{callablePhone}</span>
                              </a>
                            ) : (
                              <span className="text-xs text-muted-foreground">No phone</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col whitespace-nowrap">
                            <span className="font-medium text-foreground">
                              {sub.plan?.name || `${months} ${months === 1 ? 'Month' : 'Months'}`}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {months} {months === 1 ? 'Month' : 'Months'} · Expires: {sub.endDate ? format(new Date(sub.endDate), 'MMM d, yyyy') : '—'}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center text-sm text-muted-foreground whitespace-nowrap">
                            <Activity className="mr-2 h-4 w-4 text-muted-foreground shrink-0" />
                            {format(new Date(sub.startDate), 'MMM d, yyyy')} - {format(new Date(sub.endDate), 'MMM d, yyyy')}
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(sub)}</TableCell>
                        <TableCell className="font-medium">
                          <ProtectedAmount
                            value={sub.paymentAmount ?? sub.plan?.price ?? 0}
                            decimals={0}
                          />
                          {sub.paymentMethod && (
                            <div className="text-[10px] text-muted-foreground mt-0.5 uppercase">{sub.paymentMethod}</div>
                          )}
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {shouldShowSubscriptionRenewButton(
                              sub,
                              memberPrimarySubById.get(sub.memberId || sub.member?.id),
                            ) && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 px-2.5 text-amber-400 border-amber-500/30 hover:bg-amber-500/10"
                                title="Plan expires within 7 days or is expired — Renew now"
                                onClick={() => {
                                  setRenewTarget({
                                    member: sub.member,
                                    subscription: sub,
                                  });
                                  setIsRenewDialogOpen(true);
                                }}
                              >
                                <RefreshCw className="h-3.5 w-3.5 mr-1" />
                                Renew
                              </Button>
                            )}
                            {callablePhone && (
                              <Button
                                asChild
                                variant="outline"
                                size="sm"
                                className="h-8 px-2 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10"
                              >
                                <a href={`tel:${callablePhone}`} title={`Call ${callablePhone}`}>
                                  <Phone className="h-3.5 w-3.5 mr-1" />
                                  Call
                                </a>
                              </Button>
                            )}
                            {sub.memberId && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                title="View Member Profile"
                                onClick={() => navigate(`/members/${sub.memberId}`)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="plans" className="space-y-4 outline-none">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-xl font-semibold">Available Plans</h2>
              <p className="text-sm text-muted-foreground">Manage your gym's membership packages</p>
            </div>
            
            <Dialog open={isPlanDialogOpen} onOpenChange={setIsPlanDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-card hover:bg-slate-800">
                  <Plus className="h-4 w-4 mr-2" /> Create Plan
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Create Membership Plan</DialogTitle>
                  <DialogDescription>
                    Add a new subscription package to your offerings.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreatePlan} className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label>Plan Name</Label>
                    <Input 
                      placeholder="e.g. Pro Annual" 
                      value={planForm.name}
                      onChange={(e) => setPlanForm({...planForm, name: e.target.value})}
                      required 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Input 
                      placeholder="Brief description of the plan" 
                      value={planForm.description}
                      onChange={(e) => setPlanForm({...planForm, description: e.target.value})}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Duration (Months)</Label>
                      <Input 
                        type="number" 
                        min="1" 
                        value={planForm.durationMonths}
                        onChange={(e) => setPlanForm({...planForm, durationMonths: e.target.value})}
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Price (₹)</Label>
                      <Input 
                        type="number" 
                        placeholder="0.00" 
                        value={planForm.price}
                        onChange={(e) => setPlanForm({...planForm, price: e.target.value})}
                        required 
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Features (One per line)</Label>
                    <textarea 
                      className="flex min-h-[100px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      placeholder="24/7 Access&#10;Free Personal Training session&#10;Locker included"
                      value={planForm.features}
                      onChange={(e) => setPlanForm({...planForm, features: e.target.value})}
                    />
                  </div>

                  <DialogFooter className="pt-4">
                    <Button type="button" variant="outline" onClick={() => setIsPlanDialogOpen(false)}>Cancel</Button>
                    <Button type="submit" className="bg-card hover:bg-slate-800">Save Plan</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {plans.map(plan => {
              const months = getPlanMonths(plan);
              const activeCount = subscriptions.filter(s => s.planId === plan.id && s.status === 'ACTIVE' && !isSubscriptionExpired(s)).length;
              const expiredCount = subscriptions.filter(s => s.planId === plan.id && isSubscriptionExpired(s) && !activeMemberIds.has(s.memberId)).length;
              return (
              <Card key={plan.id} className="relative overflow-hidden group border-border transition-all hover:shadow-md">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-slate-800 to-slate-600" />
                <CardHeader className="pb-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <Badge variant="outline" className="mb-2 bg-background">
                        {months} {months === 1 ? 'Month' : 'Months'}
                      </Badge>
                      <CardTitle className="text-xl">{plan.name}</CardTitle>
                      <CardDescription className="mt-1.5 h-10 line-clamp-2">{plan.description}</CardDescription>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold tracking-tight text-foreground">₹{Number(plan.price || 0).toLocaleString('en-IN')}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        ₹{Math.round((Number(plan.price) || 0) / months).toLocaleString('en-IN')}/mo
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="text-sm font-medium text-foreground">Features included:</div>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      {plan.features?.length > 0 ? (
                        plan.features.map((feature, idx) => (
                          <li key={idx} className="flex items-start">
                            <CheckCircle2 className="h-4 w-4 mr-2 mt-0.5 text-emerald-500 shrink-0" />
                            <span>{feature}</span>
                          </li>
                        ))
                      ) : (
                        <li className="text-muted-foreground italic">No specific features listed.</li>
                      )}
                    </ul>
                  </div>
                </CardContent>
                <CardFooter className="pt-4 border-t flex justify-between items-center gap-2 bg-background/50">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs font-semibold border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                      onClick={() => openPlanMembers(plan, 'ACTIVE')}
                      title={`View ${activeCount} active members in ${plan.name}`}
                    >
                      <Users className="h-3.5 w-3.5 mr-1.5" />
                      {activeCount} Active
                    </Button>
                    {expiredCount > 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs font-semibold border-red-500/30 text-red-400 hover:bg-red-500/10"
                        onClick={() => openPlanMembers(plan, 'EXPIRED')}
                        title={`View ${expiredCount} expired members in ${plan.name}`}
                      >
                        {expiredCount} Expired
                      </Button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="icon" className="h-8 w-8 bg-card" onClick={() => handleDeletePlan(plan.id)}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </CardFooter>
              </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      <RenewPlanDialog
        open={isRenewDialogOpen}
        onOpenChange={setIsRenewDialogOpen}
        member={renewTarget?.member || null}
        currentSubscription={renewTarget?.subscription || null}
        plans={plans}
        onSuccess={fetchData}
      />
    </div>
  );
}
