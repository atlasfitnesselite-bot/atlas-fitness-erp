import { useAuthStore } from '@/store/useAuthStore';
import api from '../../lib/api';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Users, Search, Filter, Plus, Download, Printer, MoreVertical, 
  Eye, Edit, Trash, Activity, Archive, Phone, RefreshCw 
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from '@/components/ui/table';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';

import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { CustomSelect } from '@/components/ui/custom-select';
import RenewPlanDialog from '@/components/RenewPlanDialog';
import { ImagePreviewDialog } from '@/components/ui/image-preview-dialog';
import { isMemberRenewalDue, evaluateSubscriptionRenewal } from '@/lib/renewalUtils';

const resolveAvatarSrc = (src) => {
  if (!src) return '';
  if (/^(https?:|data:|blob:)/i.test(src)) return src;
  const base = (api.defaults.baseURL || '').replace(/\/+$/, '');
  return `${base}${src.startsWith('/') ? src : `/${src}`}`;
};

const getCallablePhone = (member) => {
  const mobile = member?.mobile ? String(member.mobile).trim() : '';
  if (mobile && !mobile.startsWith('LEGACY-')) return mobile;
  const alt = member?.altMobile ? String(member.altMobile).trim() : '';
  return alt && !alt.startsWith('LEGACY-') ? alt : '';
};

const getPendingDuesSummary = (member) => {
  const unpaidInvoices = Array.isArray(member?.invoices) ? member.invoices : [];
  const dueAmount = unpaidInvoices.reduce((sum, inv) => {
    const balance = Math.max(0, Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0));
    return sum + balance;
  }, 0);
  return {
    count: unpaidInvoices.length,
    dueAmount,
    hasOverdue: unpaidInvoices.some((inv) => inv.status === 'OVERDUE'),
  };
};

const DIRECTORY_FILTERS_KEY = 'atlas_member_directory_filters';

const readSavedDirectoryFilters = () => {
  try {
    const raw = sessionStorage.getItem(DIRECTORY_FILTERS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const MemberDirectory = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = (searchParams.get('status') || '').toUpperCase();
  const initialPlanId = searchParams.get('planId') || '';
  const hasInitialUrlFilter = Boolean(initialStatus || initialPlanId);
  const savedFilters = useMemo(() => readSavedDirectoryFilters(), []);

  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(() => savedFilters.search || '');
  const [sortOption, setSortOption] = useState(() => savedFilters.sortOption || 'memberId:asc');
  const [statusFilter, setStatusFilter] = useState(() => initialStatus || savedFilters.statusFilter || '');
  const [genderFilter, setGenderFilter] = useState(() => savedFilters.genderFilter || '');
  const [planFilter, setPlanFilter] = useState(() => initialPlanId || savedFilters.planFilter || '');
  const [showFilters, setShowFilters] = useState(() =>
    hasInitialUrlFilter ||
    Boolean(
      savedFilters.showFilters ||
        savedFilters.statusFilter ||
        savedFilters.genderFilter ||
        savedFilters.planFilter,
    ),
  );
  const [page, setPage] = useState(() =>
    hasInitialUrlFilter ? 1 : Number(savedFilters.page) > 0 ? Number(savedFilters.page) : 1,
  );
  const [limit, setLimit] = useState(25);
  const prevFiltersRef = useRef({
    search,
    sortOption,
    statusFilter,
    genderFilter,
    planFilter,
    limit,
  });
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [renewTargetMember, setRenewTargetMember] = useState(null);
  const [isRenewOpen, setIsRenewOpen] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState(null);
  
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const urlStatus = (searchParams.get('status') || '').toUpperCase();
    const urlPlanId = searchParams.get('planId') || '';
    if (urlStatus) setStatusFilter(urlStatus);
    if (urlPlanId) setPlanFilter(urlPlanId);
    if (urlStatus || urlPlanId) {
      setShowFilters(true);
    }
  }, [searchParams]);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        DIRECTORY_FILTERS_KEY,
        JSON.stringify({
          search,
          sortOption,
          statusFilter,
          genderFilter,
          planFilter,
          showFilters,
          page,
        }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [search, sortOption, statusFilter, genderFilter, planFilter, showFilters, page]);

  const updateUrlParam = (key, value) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value) {
      nextParams.set(key, value);
    } else {
      nextParams.delete(key);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleStatusChange = (value) => {
    setStatusFilter(value);
    updateUrlParam('status', value);
  };

  const handlePlanChange = (value) => {
    setPlanFilter(value);
    updateUrlParam('planId', value);
  };

  const handleResetFilters = () => {
    setStatusFilter('');
    setPlanFilter('');
    setGenderFilter('');
    setSortOption('memberId:asc');
    setSearch('');
    setPage(1);
    try {
      sessionStorage.removeItem(DIRECTORY_FILTERS_KEY);
    } catch {
      // Ignore storage errors
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('status');
    nextParams.delete('planId');
    setSearchParams(nextParams, { replace: true });
  };

  useEffect(() => {
    api.get('/api/subscriptions/plans')
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
        setPlans(list);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const prev = prevFiltersRef.current;
    if (
      prev.search === search &&
      prev.sortOption === sortOption &&
      prev.statusFilter === statusFilter &&
      prev.genderFilter === genderFilter &&
      prev.planFilter === planFilter &&
      prev.limit === limit
    ) {
      return;
    }
    prevFiltersRef.current = { search, sortOption, statusFilter, genderFilter, planFilter, limit };
    setPage(1);
  }, [search, sortOption, statusFilter, genderFilter, planFilter, limit]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMembers();
    }, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [search, sortOption, statusFilter, genderFilter, planFilter, page, limit]);

  const fetchMembers = async () => {
    try {
      setLoading(true);
      const [sortBy, sortOrder] = sortOption.split(':');
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sortBy,
        sortOrder,
      });
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      if (genderFilter) params.set('gender', genderFilter);
      if (planFilter) params.set('planId', planFilter);

      const res = await api.get(`/api/members?${params.toString()}`);
      if (!res.data) throw new Error("Failed to fetch members");
      const data = res.data;
      setMembers(data.data || []);
      if (data.meta) {
        setMeta({ total: data.meta.total || 0, totalPages: data.meta.totalPages || 1 });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch members",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this member?')) {
      const prevMembers = members;
      setMembers((prev) => prev.filter((m) => m.id !== id));
      setMeta((prev) => ({ ...prev, total: Math.max(0, (prev.total || 0) - 1) }));
      try {
        await api.delete(`/api/members/${id}`);
        toast({
          title: "Success",
          description: "Member deleted successfully"
        });
      } catch (error) {
        setMembers(prevMembers);
        setMeta((prev) => ({ ...prev, total: (prev.total || 0) + 1 }));
        toast({
          title: "Error",
          description: "Failed to delete member",
          variant: "destructive"
        });
      }
    }
  };

  const handleExportCsv = () => {
    const headers = ['Member ID', 'Name', 'Mobile', 'Email', 'Package', 'Branch', 'Join Date', 'Status'];
    const rows = members.map((m) => {
      const latestPlan = m.subscriptions?.[0]?.plan;
      const pkgLabel = latestPlan
        ? `${latestPlan.name} (${latestPlan.durationInMonths}M)`
        : '';
      return [
        m.memberId,
        `${m.firstName}${m.lastName && m.lastName !== '-' ? ' ' + m.lastName : ''}`,
        getCallablePhone(m) || m.mobile || '',
        m.email || '',
        pkgLabel,
        m.branch || '',
        m.joiningDate ? new Date(m.joiningDate).toLocaleDateString() : '',
        m.status,
      ];
    });
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Members_Page_${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Member Directory</h1>
          <p className="text-muted-foreground">Manage gym members, view profiles, and update information.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="hidden sm:flex" onClick={handleExportCsv}>
            <Download className="mr-2 h-4 w-4" /> Export
          </Button>
          <Button onClick={() => navigate('/members/new')}>
            <Plus className="mr-2 h-4 w-4" /> Add Member
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col lg:flex-row justify-between gap-3">
            <div className="relative w-full lg:w-96">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, ID, mobile, or email..."
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-nowrap">
              <div className="w-48 shrink-0">
                <CustomSelect
                  className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm"
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value)}
                >
                  <option value="memberId:asc">Sort: ID (001 → 999)</option>
                  <option value="memberId:desc">Sort: ID (999 → 001)</option>
                  <option value="firstName:asc">Sort: Name (A → Z)</option>
                  <option value="firstName:desc">Sort: Name (Z → A)</option>
                  <option value="joiningDate:desc">Sort: Newest Joined</option>
                  <option value="joiningDate:asc">Sort: Oldest Joined</option>
                </CustomSelect>
              </div>
              <Button
                variant={showFilters ? 'default' : 'outline'}
                className="shrink-0"
                onClick={() => setShowFilters((v) => !v)}
              >
                <Filter className="mr-2 h-4 w-4" /> Filters
              </Button>
              <Button variant="outline" className="shrink-0" onClick={() => window.print()}>
                <Printer className="mr-2 h-4 w-4" /> Print
              </Button>
            </div>
          </div>

          {showFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t">
              <CustomSelect
                className="h-9 rounded-md border border-border bg-card px-3 text-sm"
                value={statusFilter}
                onChange={(e) => handleStatusChange(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="EXPIRED">EXPIRED</option>
                <option value="PENDING">PENDING (Dues)</option>
                <option value="INACTIVE">INACTIVE</option>
              </CustomSelect>
              <CustomSelect
                className="h-9 rounded-md border border-border bg-card px-3 text-sm"
                value={planFilter}
                onChange={(e) => handlePlanChange(e.target.value)}
              >
                <option value="">All Packages</option>
                {plans.map((p) => {
                  const m = p.durationInMonths || 1;
                  return (
                    <option key={p.id} value={p.id}>
                      {p.name} ({m} {m === 1 ? 'Month' : 'Months'})
                    </option>
                  );
                })}
              </CustomSelect>
              <CustomSelect
                className="h-9 rounded-md border border-border bg-card px-3 text-sm"
                value={genderFilter}
                onChange={(e) => setGenderFilter(e.target.value)}
              >
                <option value="">All Genders</option>
                <option value="MALE">MALE</option>
                <option value="FEMALE">FEMALE</option>
                <option value="OTHER">OTHER</option>
              </CustomSelect>
              <CustomSelect
                className="h-9 rounded-md border border-border bg-card px-3 text-sm"
                value={String(limit)}
                onChange={(e) => setLimit(Number(e.target.value))}
              >
                <option value="25">25 per page</option>
                <option value="50">50 per page</option>
                <option value="100">100 per page</option>
                <option value="250">250 per page</option>
              </CustomSelect>
              <Button
                variant="outline"
                size="sm"
                className="h-9"
                onClick={handleResetFilters}
              >
                Reset Filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 whitespace-nowrap">S.No.</TableHead>
                <TableHead className="whitespace-nowrap">Member</TableHead>
                <TableHead className="whitespace-nowrap">Contact</TableHead>
                <TableHead className="whitespace-nowrap">Package / Months</TableHead>
                <TableHead className="whitespace-nowrap">Branch</TableHead>
                <TableHead className="whitespace-nowrap">Join Date</TableHead>
                <TableHead className="whitespace-nowrap">Status</TableHead>
                <TableHead className="text-right whitespace-nowrap">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    Loading members...
                  </TableCell>
                </TableRow>
              ) : members.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    No members found.
                  </TableCell>
                </TableRow>
              ) : (
                members.map((member, idx) => {
                  const callablePhone = getCallablePhone(member);
                  const latestSub = member.subscriptions?.[0];
                  const latestPlan = latestSub?.plan;
                  const months = latestPlan?.durationInMonths;
                  const pendingDues = getPendingDuesSummary(member);
                  const renewalDue = isMemberRenewalDue(member);
                  const renewalEval = evaluateSubscriptionRenewal(latestSub);
                  const serialNo = String((page - 1) * limit + idx + 1).padStart(3, '0');
                  return (
                  <TableRow key={member.id}>
                    <TableCell className="font-mono text-xs font-semibold text-muted-foreground whitespace-nowrap">
                      {serialNo}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        {member.profilePicture ? (() => {
                          const avatarSrc = resolveAvatarSrc(member.profilePicture);
                          return (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewPhoto({
                                src: avatarSrc,
                                title: `${member.firstName}${member.lastName && member.lastName !== '-' ? ` ${member.lastName}` : ''}`,
                                subtitle: member.memberId || `MEM-${String(member.id).padStart(4, '0')}`,
                              });
                            }}
                            className="rounded-full shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            title="Click to view full photo"
                          >
                            <Avatar className="h-8 w-8 shrink-0 cursor-pointer ring-1 ring-transparent hover:ring-primary/60 transition-all">
                              <AvatarImage src={avatarSrc} loading="lazy" className="object-cover" />
                              <AvatarFallback className="text-xs">
                                {member.firstName?.[0]}
                                {member.lastName && member.lastName !== '-' ? member.lastName[0] : ''}
                              </AvatarFallback>
                            </Avatar>
                          </button>
                          );
                        })() : (
                          <Avatar className="h-8 w-8 shrink-0">
                            <AvatarFallback className="text-xs">
                              {member.firstName?.[0]}
                              {member.lastName && member.lastName !== '-' ? member.lastName[0] : ''}
                            </AvatarFallback>
                          </Avatar>
                        )}
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          <span className="text-sm font-medium">
                            {member.firstName}
                            {member.lastName && member.lastName !== '-' ? ` ${member.lastName}` : ''}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            ({member.memberId || `MEM-${String(member.id).padStart(4, '0')}`})
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="flex items-center gap-1.5 whitespace-nowrap text-xs">
                        {callablePhone ? (
                          <a
                            href={`tel:${callablePhone}`}
                            className="inline-flex items-center gap-1 font-medium text-emerald-500 hover:text-emerald-400 hover:underline whitespace-nowrap"
                            title={`Call ${callablePhone}`}
                          >
                            <Phone className="h-3 w-3 shrink-0" />
                            <span>{callablePhone}</span>
                          </a>
                        ) : (
                          <span className="text-muted-foreground">No phone</span>
                        )}
                        <span className="text-muted-foreground/50">•</span>
                        <span
                          className="text-muted-foreground truncate max-w-[165px]"
                          title={member.email || 'No email'}
                        >
                          {member.email || 'No email'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {latestPlan ? (
                        <div className="flex items-center gap-1.5 whitespace-nowrap text-xs">
                          <span className="text-sm font-medium">
                            {latestPlan.name || `${months} ${months === 1 ? 'Month' : 'Months'}`}
                          </span>
                          {latestSub?.endDate && (
                            <span className="text-muted-foreground">
                              · Exp {new Date(latestSub.endDate).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs sm:text-sm">
                      {member.branch}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs sm:text-sm">
                      {new Date(member.joiningDate).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="flex flex-nowrap items-center gap-1.5 whitespace-nowrap">
                        <Badge
                          variant={member.status === 'ACTIVE' ? 'default' : 'secondary'}
                          className="px-2 py-0.5 text-[11px] whitespace-nowrap"
                        >
                          {member.status}
                        </Badge>
                        {pendingDues.count > 0 && (
                          <Badge
                            variant="outline"
                            title={`${pendingDues.count} pending/unpaid invoice(s)`}
                            className={
                              pendingDues.hasOverdue
                                ? 'px-2 py-0.5 text-[11px] whitespace-nowrap border-red-500/40 bg-red-500/10 text-red-400'
                                : 'px-2 py-0.5 text-[11px] whitespace-nowrap border-amber-500/40 bg-amber-500/10 text-amber-400'
                            }
                          >
                            {pendingDues.dueAmount > 0
                              ? `Due ₹${pendingDues.dueAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
                              : `${pendingDues.count} Pending Inv`}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1 whitespace-nowrap">
                        {callablePhone && (
                          <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-xs text-emerald-500 border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-400"
                          >
                            <a href={`tel:${callablePhone}`} title={`Call ${callablePhone}`}>
                              <Phone className="h-3 w-3 mr-1" />
                              Call
                            </a>
                          </Button>
                        )}
                        {renewalDue && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setRenewTargetMember(member);
                              setIsRenewOpen(true);
                            }}
                            className="h-7 px-2 text-xs text-amber-400 border-amber-500/30 hover:bg-amber-500/10"
                            title={
                              renewalEval.state === 'EXPIRING_SOON'
                                ? `Plan expires in ${renewalEval.daysLeft} day(s) — Renew now`
                                : 'Renew membership plan'
                            }
                          >
                            <RefreshCw className="h-3 w-3 mr-1" />
                            Renew
                          </Button>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-7 w-7 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {callablePhone && (
                              <DropdownMenuItem asChild>
                                <a href={`tel:${callablePhone}`} className="flex items-center text-emerald-500">
                                  <Phone className="mr-2 h-4 w-4" /> Call ({callablePhone})
                                </a>
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              onClick={() => {
                                setRenewTargetMember(member);
                                setIsRenewOpen(true);
                              }}
                              className="text-emerald-400"
                            >
                              <RefreshCw className="mr-2 h-4 w-4" />{' '}
                              {renewalDue ? 'Renew Plan' : 'Upgrade / Change Plan'}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => navigate(`/members/${member.id}`)}>
                              <Eye className="mr-2 h-4 w-4" /> View Profile
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => navigate(`/members/${member.id}/edit`)}>
                              <Edit className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-red-600" onClick={() => handleDelete(member.id)}>
                              <Trash className="mr-2 h-4 w-4" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t text-sm text-muted-foreground">
          <div>
            {meta.total > 0 ? (
              <>
                Showing {(page - 1) * limit + 1}–{Math.min(page * limit, meta.total)} of {meta.total} members (Page {page} of {meta.totalPages})
              </>
            ) : (
              'Showing 0 members'
            )}
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            {Array.from({ length: meta.totalPages }, (_, i) => i + 1)
              .filter((pNum) => {
                if (meta.totalPages <= 7) return true;
                return pNum === 1 || pNum === meta.totalPages || Math.abs(pNum - page) <= 1;
              })
              .reduce((acc, pNum, idx, arr) => {
                if (idx > 0 && pNum - arr[idx - 1] > 1) acc.push(`ellipsis-${pNum}`);
                acc.push(pNum);
                return acc;
              }, [])
              .map((item) =>
                typeof item === 'string' ? (
                  <span key={item} className="px-1.5 text-xs">
                    ...
                  </span>
                ) : (
                  <Button
                    key={item}
                    variant={item === page ? 'default' : 'outline'}
                    size="sm"
                    className={item === page ? 'bg-red-600 hover:bg-red-700 text-white min-w-[32px]' : 'min-w-[32px]'}
                    onClick={() => setPage(item)}
                  >
                    {item}
                  </Button>
                ),
              )}
            <Button
              variant="outline"
              size="sm"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      <RenewPlanDialog
        open={isRenewOpen}
        onOpenChange={setIsRenewOpen}
        member={renewTargetMember}
        currentSubscription={renewTargetMember?.subscriptions?.[0] || null}
        plans={plans}
        onSuccess={fetchMembers}
      />

      <ImagePreviewDialog
        open={Boolean(previewPhoto)}
        onOpenChange={(open) => {
          if (!open) setPreviewPhoto(null);
        }}
        src={previewPhoto?.src}
        alt={previewPhoto?.title || 'Member photo'}
        title={previewPhoto?.title || 'Member Photo'}
        subtitle={previewPhoto?.subtitle || ''}
      />
    </div>
  );
};

export default MemberDirectory;
