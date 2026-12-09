import React, { useEffect, useMemo, useRef, useState } from 'react';
import api from '../lib/api';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  CreditCard,
  Mail,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

const formatDateShort = (value) => {
  if (!value) return 'N/A';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const toDateInput = (value) => {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const addCalendarMonthsUtc = (baseDate, months = 1) => {
  const src = new Date(baseDate);
  const safeMonths = Math.max(1, Math.round(Number(months || 1)));
  const targetDay = src.getUTCDate();
  const res = new Date(
    Date.UTC(src.getUTCFullYear(), src.getUTCMonth() + safeMonths, 1),
  );
  const daysInTarget = new Date(
    Date.UTC(res.getUTCFullYear(), res.getUTCMonth() + 1, 0),
  ).getUTCDate();
  res.setUTCDate(Math.min(targetDay, daysInTarget));
  return res;
};

const formatInr = (num) =>
  `₹${Math.round(Number(num || 0)).toLocaleString('en-IN')}`;

const RenewPlanDialog = ({
  open,
  onOpenChange,
  member,
  currentSubscription = null,
  plans: externalPlans = null,
  initialPlanId = '',
  onSuccess,
}) => {
  const [plans, setPlans] = useState(externalPlans || []);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [mode, setMode] = useState('EXTEND_EXPIRY');
  const [customStartDate, setCustomStartDate] = useState(toDateInput(new Date()));
  const [customDurationMonths, setCustomDurationMonths] = useState('1');

  const [createInvoice, setCreateInvoice] = useState(true);
  const [amount, setAmount] = useState('');
  const [discount, setDiscount] = useState('0');
  const [discountType, setDiscountType] = useState('PERCENTAGE');
  const [gstRate, setGstRate] = useState('5');
  const [lateFee, setLateFee] = useState('0');
  const [paymentStatus, setPaymentStatus] = useState('PAID');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paidAmount, setPaidAmount] = useState('');
  const [transactionReference, setTransactionReference] = useState('');
  const [notes, setNotes] = useState('');
  const [sendEmail, setSendEmail] = useState(true);

  const resolvedCurrentSub = useMemo(() => {
    if (currentSubscription) return currentSubscription;
    if (!member?.subscriptions?.length) return null;
    const sorted = [...member.subscriptions].sort(
      (a, b) => new Date(b.endDate) - new Date(a.endDate),
    );
    return (
      sorted.find((s) => s.status === 'ACTIVE' || s.status === 'FROZEN') ||
      sorted[0] ||
      null
    );
  }, [member, currentSubscription]);

  const remainingProration = useMemo(() => {
    if (!resolvedCurrentSub?.endDate) {
      return {
        isUnexpired: false,
        daysDelta: 0,
        remainingDays: 0,
        totalDays: 0,
        remainingValue: 0,
      };
    }
    const now = new Date();
    const startOfToday = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const endDate = new Date(resolvedCurrentSub.endDate);
    const startDate = new Date(resolvedCurrentSub.startDate || endDate);
    const dayMs = 1000 * 60 * 60 * 24;
    const isUnexpired =
      (resolvedCurrentSub.status === 'ACTIVE' ||
        resolvedCurrentSub.status === 'FROZEN') &&
      endDate >= startOfToday;
    const daysDelta = Math.ceil((endDate.getTime() - now.getTime()) / dayMs);
    const remainingDays = isUnexpired ? Math.max(0, daysDelta) : 0;
    const totalDays = Math.max(
      1,
      Math.round((endDate.getTime() - startDate.getTime()) / dayMs),
    );
    const oldPrice = Number(resolvedCurrentSub.plan?.price || 0);
    const remainingValue = isUnexpired
      ? Math.round((oldPrice * remainingDays) / totalDays)
      : 0;

    return {
      isUnexpired,
      daysDelta,
      remainingDays,
      totalDays,
      remainingValue,
    };
  }, [resolvedCurrentSub]);

  useEffect(() => {
    if (externalPlans && externalPlans.length > 0) {
      setPlans(externalPlans);
      return;
    }
    if (!open) return;
    let active = true;
    setLoadingPlans(true);
    api
      .get('/api/subscriptions/plans')
      .then((res) => {
        if (active && Array.isArray(res.data)) {
          setPlans(res.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingPlans(false);
      });
    return () => {
      active = false;
    };
  }, [open, externalPlans]);

  // Initialize form whenever dialog opens or target member changes
  useEffect(() => {
    if (!open || !member) return;
    const defaultPlanId =
      initialPlanId ||
      resolvedCurrentSub?.planId ||
      resolvedCurrentSub?.plan?.id ||
      plans[0]?.id ||
      '';
    const matchedPlan = plans.find((p) => p.id === defaultPlanId) || plans[0];

    setSelectedPlanId(matchedPlan?.id || defaultPlanId);
    setAmount(matchedPlan ? String(matchedPlan.price ?? 0) : '0');
    setCustomDurationMonths(
      String(matchedPlan?.durationInMonths || 1),
    );
    setMode(remainingProration.isUnexpired ? 'EXTEND_EXPIRY' : 'IMMEDIATE_CHANGE');
    setCustomStartDate(toDateInput(new Date()));
    setCreateInvoice(true);
    setDiscount('0');
    setDiscountType('PERCENTAGE');
    setGstRate('5');
    setLateFee('0');
    setPaymentStatus('PAID');
    setPaymentMethod('UPI');
    setPaidAmount('');
    setTransactionReference('');
    setNotes('');
    setSendEmail(Boolean(member?.email));
  }, [open, member?.id, initialPlanId, resolvedCurrentSub?.id, plans.length]);

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) || null,
    [plans, selectedPlanId],
  );

  const handlePlanSelect = (plan) => {
    setSelectedPlanId(plan.id);
    setAmount(String(plan.price ?? 0));
    setCustomDurationMonths(String(plan.durationInMonths || 1));
  };

  const previewPeriod = useMemo(() => {
    const today = new Date();
    const todayUtc = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
    );
    let startObj = todayUtc;

    if (mode === 'CUSTOM_DATE' && customStartDate) {
      startObj = new Date(`${customStartDate}T00:00:00.000Z`);
    } else if (mode === 'EXTEND_EXPIRY' && remainingProration.isUnexpired) {
      startObj = new Date(resolvedCurrentSub.endDate);
    }

    const months = Math.max(
      1,
      parseInt(customDurationMonths, 10) ||
        selectedPlan?.durationInMonths ||
        1,
    );
    const endObj = addCalendarMonthsUtc(startObj, months);
    return { startObj, endObj, months };
  }, [
    mode,
    customStartDate,
    customDurationMonths,
    selectedPlan,
    remainingProration.isUnexpired,
    resolvedCurrentSub,
  ]);

  const totals = useMemo(() => {
    const base = Math.max(0, Number(amount || 0));
    const disc = Math.max(0, Number(discount || 0));
    const fee = Math.max(0, Number(lateFee || 0));
    const gstPct = Math.max(0, Number(gstRate === '' ? 5 : gstRate));

    const discountVal =
      discountType === 'PERCENTAGE' ? (base * disc) / 100 : disc;
    const taxable = Math.max(0, base - discountVal);
    const gstAmount = (taxable * gstPct) / 100;
    const totalAmount = taxable + gstAmount + fee;

    return { base, discountVal, taxable, gstPct, gstAmount, fee, totalAmount };
  }, [amount, discount, discountType, gstRate, lateFee]);

  const isPlanChange = Boolean(
    resolvedCurrentSub?.plan &&
      selectedPlan &&
      resolvedCurrentSub.plan.id !== selectedPlan.id,
  );

  const applyProrationCredit = () => {
    if (remainingProration.remainingValue <= 0) return;
    setDiscountType('AMOUNT');
    setDiscount(String(remainingProration.remainingValue));
    if (!notes) {
      setNotes(
        `Applied ₹${remainingProration.remainingValue} unused credit (${remainingProration.remainingDays}d left on ${resolvedCurrentSub?.plan?.name || 'previous plan'})`,
      );
    }
    toast.success(
      `Applied ₹${remainingProration.remainingValue} proration discount`,
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;
    if (!member?.id || !selectedPlanId) {
      toast.error('Please select a membership plan');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const payload = {
        memberId: member.id,
        planId: selectedPlanId,
        mode,
        startDate:
          mode === 'CUSTOM_DATE'
            ? `${customStartDate}T00:00:00.000Z`
            : undefined,
        customDurationMonths: Math.max(
          1,
          parseInt(customDurationMonths, 10) ||
            selectedPlan?.durationInMonths ||
            1,
        ),
        createInvoice,
        amount: Math.max(0, Number(amount || 0)),
        discount: Math.max(0, Number(discount || 0)),
        discountType,
        gstRate: Math.max(0, Number(gstRate === '' ? 5 : gstRate)),
        lateFee: Math.max(0, Number(lateFee || 0)),
        paymentStatus,
        paymentMethod,
        paidAmount:
          paymentStatus === 'PARTIAL'
            ? Math.max(0, Number(paidAmount || 0))
            : undefined,
        transactionReference: transactionReference.trim() || undefined,
        notes: notes.trim() || undefined,
        sendEmail: Boolean(createInvoice && sendEmail && member?.email),
      };

      const res = await api.post('/api/subscriptions/renew', payload);
      const actionText = isPlanChange
        ? `Switched to ${selectedPlan?.name}`
        : `Renewed ${selectedPlan?.name}`;
      const invText = res.data?.invoice?.invoiceNumber
        ? ` • Invoice ${res.data.invoice.invoiceNumber} created`
        : '';

      toast.success(`${actionText} for ${member.firstName}${invText}`);
      api.invalidateCache?.('/api/subscriptions');
      api.invalidateCache?.('/api/members');
      api.invalidateCache?.('/api/billing');
      api.invalidateCache?.('/api/analytics');
      onOpenChange(false);
      if (onSuccess) onSuccess(res.data);
    } catch (error) {
      const msg = error.response?.data?.message;
      toast.error(
        Array.isArray(msg) ? msg.join(', ') : msg || 'Failed to renew plan',
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (!member) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <RefreshCw className="h-5 w-5 text-red-500" />
            Renew or Change Membership Plan
          </DialogTitle>
          <DialogDescription>
            Extend the member's current plan seamlessly, upgrade/downgrade to another package, and generate a GST invoice in one step.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 pt-1">
          {/* Member & Current Plan Status Banner */}
          <div className="rounded-xl border border-border bg-secondary/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-base text-foreground">
                  {member.firstName} {member.lastName !== '-' ? member.lastName : ''}
                </span>
                <Badge variant="outline" className="font-mono text-xs">
                  {member.memberId}
                </Badge>
                {resolvedCurrentSub ? (
                  remainingProration.isUnexpired ? (
                    <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30">
                      Active • {remainingProration.remainingDays}d left
                    </Badge>
                  ) : (
                    <Badge className="bg-red-500/15 text-red-400 border-red-500/30">
                      Expired{' '}
                      {Math.abs(remainingProration.daysDelta) > 0
                        ? `${Math.abs(remainingProration.daysDelta)}d ago`
                        : ''}
                    </Badge>
                  )
                ) : (
                  <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30">
                    No Plan Assigned
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {resolvedCurrentSub
                  ? `Last/Current Plan: ${resolvedCurrentSub.plan?.name || 'Custom'} (${formatDateShort(resolvedCurrentSub.startDate)} → ${formatDateShort(resolvedCurrentSub.endDate)})`
                  : 'Assign an initial membership package and invoice.'}
              </p>
            </div>
            <div className="text-left sm:text-right text-xs text-muted-foreground">
              {member.mobile && !String(member.mobile).startsWith('LEGACY-') && (
                <div>Phone: {member.mobile}</div>
              )}
              {member.email && <div>{member.email}</div>}
            </div>
          </div>

          {/* Step 1: Visual Plan Cards (Renew Same OR Change Plan) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">
                1. Choose Plan (Renew Same or Upgrade / Switch)
              </Label>
              {isPlanChange ? (
                <Badge className="bg-blue-500/15 text-blue-400 border-blue-500/30">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Plan Change: {resolvedCurrentSub?.plan?.name} → {selectedPlan?.name}
                </Badge>
              ) : selectedPlan ? (
                <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Renewing Same Plan
                </Badge>
              ) : null}
            </div>

            {loadingPlans ? (
              <div className="py-6 text-center text-sm text-muted-foreground">
                Loading membership plans...
              </div>
            ) : plans.length === 0 ? (
              <div className="p-4 rounded-lg border border-dashed text-sm text-muted-foreground text-center">
                No membership plans found. Please create a plan in Subscriptions first.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {plans.map((plan) => {
                  const isSelected = plan.id === selectedPlanId;
                  const isCurrent =
                    resolvedCurrentSub?.plan?.id === plan.id ||
                    resolvedCurrentSub?.planId === plan.id;
                  const oldDuration = resolvedCurrentSub?.plan?.durationInMonths || 0;
                  const isUpgrade =
                    resolvedCurrentSub?.plan &&
                    !isCurrent &&
                    plan.durationInMonths > oldDuration;
                  const perMonth = Math.round(
                    Number(plan.price || 0) / Math.max(1, plan.durationInMonths || 1),
                  );

                  return (
                    <button
                      type="button"
                      key={plan.id}
                      onClick={() => handlePlanSelect(plan)}
                      className={`text-left rounded-xl border p-3 transition-all ${
                        isSelected
                          ? 'border-red-500 bg-red-500/10 ring-1 ring-red-500'
                          : 'border-border bg-background/50 hover:border-muted-foreground/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-sm text-foreground leading-tight">
                          {plan.name}
                        </span>
                        {isCurrent ? (
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1.5 py-0 border-emerald-500/40 text-emerald-400 shrink-0"
                          >
                            Current
                          </Badge>
                        ) : isUpgrade ? (
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1.5 py-0 border-blue-500/40 text-blue-400 shrink-0"
                          >
                            Upgrade
                          </Badge>
                        ) : null}
                      </div>
                      <div className="mt-2 flex items-baseline justify-between">
                        <span className="text-lg font-extrabold text-foreground">
                          {formatInr(plan.price)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {plan.durationInMonths} mo • {formatInr(perMonth)}/mo
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 2: Timing Mode & Date Preview */}
          <div className="space-y-3 rounded-xl border border-border bg-secondary/20 p-4">
            <Label className="text-sm font-semibold flex items-center gap-2">
              <Calendar className="h-4 w-4 text-red-500" />
              2. Start Timing & Validity Cycle
            </Label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setMode('EXTEND_EXPIRY')}
                className={`p-2.5 rounded-lg border text-left transition-all ${
                  mode === 'EXTEND_EXPIRY'
                    ? 'border-red-500 bg-red-500/10'
                    : 'border-border bg-background/40 hover:bg-background/70'
                }`}
              >
                <div className="text-xs font-bold text-foreground">
                  {remainingProration.isUnexpired
                    ? 'Extend After Expiry'
                    : 'Start Today'}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  {remainingProration.isUnexpired
                    ? `Starts ${formatDateShort(resolvedCurrentSub?.endDate)} (0 lost days)`
                    : 'Activates immediately from today'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('IMMEDIATE_CHANGE')}
                className={`p-2.5 rounded-lg border text-left transition-all ${
                  mode === 'IMMEDIATE_CHANGE'
                    ? 'border-red-500 bg-red-500/10'
                    : 'border-border bg-background/40 hover:bg-background/70'
                }`}
              >
                <div className="text-xs font-bold text-foreground">
                  Switch Immediately
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Starts today & replaces current cycle
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('CUSTOM_DATE')}
                className={`p-2.5 rounded-lg border text-left transition-all ${
                  mode === 'CUSTOM_DATE'
                    ? 'border-red-500 bg-red-500/10'
                    : 'border-border bg-background/40 hover:bg-background/70'
                }`}
              >
                <div className="text-xs font-bold text-foreground">
                  Custom Start Date
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Choose any backdated or future start
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-1">
              {mode === 'CUSTOM_DATE' && (
                <div className="space-y-1">
                  <Label className="text-xs">Custom Start Date</Label>
                  <Input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    required
                  />
                </div>
              )}
              <div className="space-y-1">
                <Label className="text-xs">Duration (Months)</Label>
                <Input
                  type="number"
                  min="1"
                  max="60"
                  value={customDurationMonths}
                  onChange={(e) => setCustomDurationMonths(e.target.value)}
                />
              </div>
              <div
                className={`${
                  mode === 'CUSTOM_DATE' ? 'sm:col-span-1' : 'sm:col-span-2'
                } rounded-lg border border-border bg-background/60 px-3 py-2 flex items-center justify-between text-xs`}
              >
                <div>
                  <div className="text-muted-foreground">New Validity Window</div>
                  <div className="font-bold text-sm text-foreground flex items-center gap-1.5 mt-0.5">
                    <span>{formatDateShort(previewPeriod.startObj)}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-red-500" />
                    <span className="text-emerald-400">
                      {formatDateShort(previewPeriod.endObj)}
                    </span>
                  </div>
                </div>
                <Badge variant="outline" className="text-xs">
                  {previewPeriod.months} mo
                </Badge>
              </div>
            </div>

            {/* Proration Credit Assistant when switching immediately with days left */}
            {mode === 'IMMEDIATE_CHANGE' &&
              remainingProration.isUnexpired &&
              remainingProration.remainingValue > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
                  <div className="flex items-start gap-2">
                    <Sparkles className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-amber-300">
                        {remainingProration.remainingDays} unused days remaining
                      </span>{' '}
                      on {resolvedCurrentSub?.plan?.name || 'current plan'} (~
                      {formatInr(remainingProration.remainingValue)} value).
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={applyProrationCredit}
                    className="border-amber-500/40 text-amber-300 hover:bg-amber-500/20 h-7 text-xs shrink-0"
                  >
                    Apply {formatInr(remainingProration.remainingValue)} Credit
                  </Button>
                </div>
              )}
          </div>

          {/* Step 3: Billing & Invoice Options */}
          <div className="space-y-3 rounded-xl border border-border bg-secondary/20 p-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <Label className="text-sm font-semibold flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-red-500" />
                3. Billing, GST & Payment Collection
              </Label>
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={createInvoice}
                  onChange={(e) => setCreateInvoice(e.target.checked)}
                  className="h-4 w-4 accent-red-600 rounded"
                />
                Generate sequential GST Invoice
              </label>
            </div>

            {createInvoice && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Plan Price (₹)</Label>
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">
                      Discount ({discountType === 'PERCENTAGE' ? '%' : '₹'})
                    </Label>
                    <div className="flex gap-1">
                      <Input
                        type="number"
                        min="0"
                        max={discountType === 'PERCENTAGE' ? '100' : undefined}
                        step="0.1"
                        value={discount}
                        onChange={(e) => setDiscount(e.target.value)}
                        className="w-full"
                      />
                      <select
                        value={discountType}
                        onChange={(e) => setDiscountType(e.target.value)}
                        className="px-2 rounded-md border border-input bg-background text-xs font-semibold"
                      >
                        <option value="PERCENTAGE">%</option>
                        <option value="AMOUNT">₹</option>
                      </select>
                    </div>
                    {discountType === 'PERCENTAGE' && Number(discount || 0) > 0 && (
                      <p className="text-[11px] text-emerald-400">
                        {discount}% = -{formatInr(totals.discountVal)}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">GST %</Label>
                    <select
                      value={gstRate}
                      onChange={(e) => setGstRate(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-md border border-input bg-background text-sm"
                    >
                      <option value="5">5% (2.5% CGST + 2.5% SGST)</option>
                      <option value="0">0% (Exempt)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Late Fee (₹)</Label>
                    <Input
                      type="number"
                      min="0"
                      value={lateFee}
                      onChange={(e) => setLateFee(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Payment Status</Label>
                    <select
                      value={paymentStatus}
                      onChange={(e) => setPaymentStatus(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-md border border-input bg-background text-sm"
                    >
                      <option value="PAID">PAID (Full)</option>
                      <option value="PARTIAL">PARTIAL</option>
                      <option value="PENDING">PENDING</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Payment Method</Label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-md border border-input bg-background text-sm"
                    >
                      <option value="UPI">UPI</option>
                      <option value="CASH">Cash</option>
                      <option value="CARD">Card</option>
                      <option value="BANK_TRANSFER">Bank Transfer</option>
                      <option value="RAZORPAY">Razorpay</option>
                      <option value="CHEQUE">Cheque</option>
                    </select>
                  </div>
                  {paymentStatus === 'PARTIAL' ? (
                    <div className="space-y-1">
                      <Label className="text-xs">Paid Now (₹)</Label>
                      <Input
                        type="number"
                        min="0"
                        value={paidAmount}
                        onChange={(e) => setPaidAmount(e.target.value)}
                        placeholder="0"
                        required
                      />
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Label className="text-xs">Ref / UTR (Optional)</Label>
                      <Input
                        value={transactionReference}
                        onChange={(e) => setTransactionReference(e.target.value)}
                        placeholder="UPI / Card ref"
                      />
                    </div>
                  )}
                  <div className="space-y-1">
                    <Label className="text-xs">Notes (Optional)</Label>
                    <Input
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Offer, upgrade reason..."
                    />
                  </div>
                </div>

                {/* Summary Strip & Auto Email Option */}
                <div className="rounded-lg border border-border bg-background/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>Base: {formatInr(totals.base)}</span>
                    {totals.discountVal > 0 && (
                      <span className="text-emerald-400">
                        Discount: -{formatInr(totals.discountVal)}
                      </span>
                    )}
                    <span>
                      GST ({totals.gstPct}%): {formatInr(totals.gstAmount)}
                    </span>
                    {totals.fee > 0 && <span>Late Fee: {formatInr(totals.fee)}</span>}
                    <span className="text-sm font-extrabold text-foreground">
                      Total Payable: {formatInr(totals.totalAmount)}
                    </span>
                  </div>

                  <label
                    className={`flex items-center gap-1.5 text-xs ${
                      member?.email
                        ? 'cursor-pointer text-foreground'
                        : 'opacity-50 cursor-not-allowed text-muted-foreground'
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={!member?.email}
                      checked={Boolean(sendEmail && member?.email)}
                      onChange={(e) => setSendEmail(e.target.checked)}
                      className="h-3.5 w-3.5 accent-red-600 rounded"
                    />
                    <Mail className="h-3.5 w-3.5 text-red-400" />
                    <span>
                      {member?.email
                        ? 'Email 2-page PDF Invoice'
                        : 'No email on profile'}
                    </span>
                  </label>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || !selectedPlanId}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <RefreshCw
                className={`h-4 w-4 mr-2 ${submitting ? 'animate-spin' : ''}`}
              />
              {submitting
                ? 'Processing...'
                : isPlanChange
                  ? 'Confirm Plan Change'
                  : 'Confirm Renewal'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default RenewPlanDialog;
