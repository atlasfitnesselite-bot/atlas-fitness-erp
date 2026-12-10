import React, { useEffect, useMemo, useState } from 'react';
import api from '../../lib/api';
import { loadRazorpayScript } from '../../lib/razorpay';
import {
  Search,
  UserPlus,
  RefreshCw,
  CreditCard,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Calendar,
  ShieldCheck,
  ArrowLeft,
  Tag,
  X,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

const GST_RATE = 5;

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

function calcTotals(basePrice, discountPercent = 0) {
  const base = Number(basePrice || 0);
  const pct = Math.max(0, Math.min(100, Number(discountPercent || 0)));
  const discount = Number(((base * pct) / 100).toFixed(2));
  const taxable = Math.max(0, Number((base - discount).toFixed(2)));
  const gst = Number(((taxable * GST_RATE) / 100).toFixed(2));
  const total = Number((taxable + gst).toFixed(2));
  return { base, discount, taxable, gst, total, pct };
}

export default function PublicPortal() {
  const [loadingBoot, setLoadingBoot] = useState(true);
  const [plans, setPlans] = useState([]);
  const [gymInfo, setGymInfo] = useState({ name: 'Atlas Fitness Elite', address: 'Mallapur, Hyderabad' });
  const [razorpayReady, setRazorpayReady] = useState(false);

  const [mode, setMode] = useState('LOOKUP'); // 'LOOKUP' | 'MEMBER_RENEW' | 'REGISTER' | 'SUCCESS'
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupNotFound, setLookupNotFound] = useState(false);

  const [foundMember, setFoundMember] = useState(null);
  const [activeSub, setActiveSub] = useState(null);
  const [selectedPlanId, setSelectedPlanId] = useState('');

  const [regForm, setRegForm] = useState({
    firstName: '',
    lastName: '',
    mobile: '',
    email: '',
    gender: 'MALE',
  });

  const [paying, setPaying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState(null);

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [applyingPromo, setApplyingPromo] = useState(false);
  const [promoError, setPromoError] = useState('');

  useEffect(() => {
    api
      .get('/api/public-portal/bootstrap')
      .then((res) => {
        const list = res.data?.plans || [];
        setPlans(list);
        if (list.length > 0) setSelectedPlanId(list[0].id);
        if (res.data?.gym) setGymInfo(res.data.gym);
        setRazorpayReady(Boolean(res.data?.razorpay?.configured));
      })
      .catch(() => {})
      .finally(() => setLoadingBoot(false));
  }, []);

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) || null,
    [plans, selectedPlanId],
  );
  const priceBreakdown = useMemo(
    () => calcTotals(selectedPlan?.price || 0, appliedPromo?.discountPercent || 0),
    [selectedPlan, appliedPromo],
  );

  const handleApplyPromo = async () => {
    const clean = promoInput.trim().toUpperCase().replace(/\s+/g, '');
    if (!clean) return;
    setApplyingPromo(true);
    setPromoError('');
    try {
      const res = await api.post('/api/public-portal/validate-promo', {
        code: clean,
        planId: selectedPlanId || undefined,
      });
      setAppliedPromo({
        code: res.data.code,
        discountPercent: res.data.discountPercent,
        description: res.data.description,
      });
      setPromoInput(res.data.code);
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(err.response?.data?.message || 'Invalid or expired promo code');
    } finally {
      setApplyingPromo(false);
    }
  };

  const renderPromoAndTotals = () => (
    <div className="space-y-3">
      {/* Promo Code Box */}
      <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-3.5 space-y-2">
        <Label className="text-xs text-zinc-300 flex items-center gap-1.5">
          <Tag className="h-3.5 w-3.5 text-red-500" />
          Have a Promo / Coupon Code?
        </Label>
        {appliedPromo ? (
          <div className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2 text-xs">
            <span className="text-emerald-300 font-semibold">
              {appliedPromo.code} applied ({appliedPromo.discountPercent}% OFF)
              {appliedPromo.description ? ` — ${appliedPromo.description}` : ''}
            </span>
            <button
              type="button"
              onClick={() => {
                setAppliedPromo(null);
                setPromoInput('');
                setPromoError('');
              }}
              className="text-zinc-400 hover:text-white ml-2"
              title="Remove promo code"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Input
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value.toUpperCase().replace(/\s+/g, ''))}
              placeholder="Enter promo code (e.g. ATLAS20)"
              className="bg-zinc-900 border-zinc-700 text-white h-9 text-sm"
            />
            <Button
              type="button"
              variant="outline"
              disabled={applyingPromo || !promoInput.trim()}
              onClick={handleApplyPromo}
              className="h-9 border-zinc-700 text-white hover:bg-zinc-800 shrink-0"
            >
              {applyingPromo ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Apply'}
            </Button>
          </div>
        )}
        {promoError && <p className="text-xs text-red-400">{promoError}</p>}
      </div>

      {/* Price Breakdown */}
      {selectedPlan && (
        <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-4 space-y-1.5 text-sm">
          <div className="flex justify-between text-zinc-400">
            <span>Plan Price</span>
            <span>₹{priceBreakdown.base.toFixed(2)}</span>
          </div>
          {priceBreakdown.discount > 0 && (
            <>
              <div className="flex justify-between text-emerald-400">
                <span>Promo Discount ({appliedPromo?.code} • {priceBreakdown.pct}%)</span>
                <span>− ₹{priceBreakdown.discount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Taxable Value</span>
                <span>₹{priceBreakdown.taxable.toFixed(2)}</span>
              </div>
            </>
          )}
          <div className="flex justify-between text-zinc-400">
            <span>GST (5%)</span>
            <span>₹{priceBreakdown.gst.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-white font-bold text-base pt-1.5 border-t border-zinc-800">
            <span>Total Payable Online</span>
            <span className="text-emerald-400">₹{priceBreakdown.total.toFixed(2)}</span>
          </div>
        </div>
      )}
    </div>
  );

  const handleLookup = async (e) => {
    e.preventDefault();
    const q = lookupQuery.trim();
    if (!q) return;
    setLookingUp(true);
    setErrorMsg('');
    setLookupNotFound(false);

    try {
      const res = await api.post('/api/public-portal/lookup', { query: q });
      const data = res.data;
      if (Array.isArray(data?.plans) && data.plans.length > 0) {
        setPlans(data.plans);
        if (!selectedPlanId) setSelectedPlanId(data.plans[0].id);
      }
      setRazorpayReady(Boolean(data?.razorpay?.configured));

      if (data?.found && data?.member) {
        setFoundMember(data.member);
        setActiveSub(data.activeSubscription || null);
        if (data.activeSubscription?.plan?.id) {
          setSelectedPlanId(data.activeSubscription.plan.id);
        }
        setMode('MEMBER_RENEW');
      } else {
        setLookupNotFound(true);
        const isEmail = q.includes('@');
        setRegForm((prev) => ({
          ...prev,
          email: isEmail ? q : prev.email,
          mobile: !isEmail ? q.replace(/\D/g, '').slice(-10) : prev.mobile,
        }));
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Could not look up membership details.');
    } finally {
      setLookingUp(false);
    }
  };

  const launchRazorpayCheckout = async (orderPayload, verifyPayloadBase) => {
    setErrorMsg('');
    setPaying(true);
    try {
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        throw new Error('Could not load Razorpay checkout. Please check your internet connection.');
      }

      const endpoint =
        verifyPayloadBase.flow === 'RENEW'
          ? '/api/public-portal/renew-order'
          : '/api/public-portal/register-order';

      const orderRes = await api.post(endpoint, orderPayload);
      const { order, key, summary } = orderRes.data;

      const options = {
        key,
        amount: order.amount,
        currency: order.currency || 'INR',
        name: gymInfo.name || 'Atlas Fitness Elite',
        description: `${summary.planName} (${summary.durationInMonths} Mo)`,
        order_id: order.id,
        prefill: {
          name:
            verifyPayloadBase.flow === 'RENEW'
              ? `${foundMember?.firstName || ''} ${foundMember?.lastName || ''}`.trim()
              : `${regForm.firstName} ${regForm.lastName}`.trim(),
          email:
            verifyPayloadBase.flow === 'RENEW'
              ? foundMember?.email || undefined
              : regForm.email || undefined,
          contact:
            verifyPayloadBase.flow === 'REGISTER' ? regForm.mobile : undefined,
        },
        theme: { color: '#dc2626' },
        handler: async (response) => {
          try {
            setPaying(true);
            const verifyRes = await api.post('/api/public-portal/verify-payment', {
              ...verifyPayloadBase,
              ...response,
            });
            setReceipt(verifyRes.data);
            setMode('SUCCESS');
          } catch (err) {
            setErrorMsg(
              err.response?.data?.message || 'Payment verification failed. Contact reception if debited.',
            );
          } finally {
            setPaying(false);
          }
        },
        modal: {
          ondismiss: () => setPaying(false),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setErrorMsg(resp?.error?.description || 'Payment failed or cancelled.');
        setPaying(false);
      });
      rzp.open();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Unable to start Razorpay checkout.');
      setPaying(false);
    }
  };

  const handleRenewPay = () => {
    if (!foundMember?.id || !selectedPlanId) return;
    const promoCode = appliedPromo?.code || undefined;
    launchRazorpayCheckout(
      { memberId: foundMember.id, planId: selectedPlanId, promoCode },
      { flow: 'RENEW', memberId: foundMember.id, planId: selectedPlanId, promoCode },
    );
  };

  const handleRegisterPay = (e) => {
    e.preventDefault();
    if (!regForm.firstName.trim() || !regForm.mobile.trim() || !selectedPlanId) {
      setErrorMsg('Please enter your name, mobile number, and select a plan.');
      return;
    }
    const promoCode = appliedPromo?.code || undefined;
    launchRazorpayCheckout(
      { ...regForm, planId: selectedPlanId, promoCode },
      { flow: 'REGISTER', ...regForm, planId: selectedPlanId, promoCode },
    );
  };

  const subExpired = activeSub?.endDate
    ? new Date(activeSub.endDate) < new Date() || activeSub.status === 'EXPIRED'
    : true;

  return (
    <div className="min-h-screen bg-[#070709] text-zinc-100 flex flex-col items-center px-4 py-6 sm:py-10">
      <div className="w-full max-w-xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between bg-zinc-900/90 border border-zinc-800 rounded-2xl px-4 py-3.5 shadow-lg">
          <div className="flex items-center gap-3">
            <img src="/atlas-logo.png?v=3" alt="Atlas Fitness Elite" className="h-11 w-11 object-contain" />
            <div>
              <h1 className="text-base sm:text-lg font-extrabold tracking-wide text-white">
                ATLAS <span className="text-red-500">FITNESS ELITE</span>
              </h1>
              <p className="text-xs text-zinc-400">Self-Service Membership &amp; Renewal Portal</p>
            </div>
          </div>
          <Badge className="bg-red-600/15 text-red-400 border-red-500/30">QR Portal</Badge>
        </div>

        {!loadingBoot && !razorpayReady && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-300 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Online Razorpay payments are currently awaiting setup in Admin Settings. You can still view membership details &amp; plan prices.
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {mode === 'LOOKUP' && (
          <Card className="bg-zinc-900 border-zinc-800 shadow-xl">
            <CardHeader>
              <CardTitle className="text-xl text-white">Check Membership or Join Today</CardTitle>
              <CardDescription className="text-zinc-400">
                Enter your registered Email ID or Mobile Number to view your plan and renew online.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <form onSubmit={handleLookup} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="portal-lookup" className="text-zinc-300">
                    Email ID or Mobile Number
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="portal-lookup"
                      value={lookupQuery}
                      onChange={(e) => setLookupQuery(e.target.value)}
                      placeholder="e.g. name@gmail.com or 9876543210"
                      className="bg-zinc-950 border-zinc-700 text-white"
                      required
                    />
                    <Button
                      type="submit"
                      disabled={lookingUp}
                      className="bg-red-600 hover:bg-red-700 text-white shrink-0"
                    >
                      {lookingUp ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4 mr-1.5" />}
                      {lookingUp ? 'Checking...' : 'Check'}
                    </Button>
                  </div>
                </div>
              </form>

              {lookupNotFound && (
                <div className="rounded-xl border border-zinc-700 bg-zinc-950 p-4 space-y-3">
                  <p className="text-sm text-zinc-300">
                    No existing membership matched <strong className="text-white">{lookupQuery}</strong>. Are you a new member?
                  </p>
                  <Button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setMode('REGISTER');
                    }}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <UserPlus className="h-4 w-4 mr-2" />
                    Register as New Member &amp; Pay Online
                  </Button>
                </div>
              )}

              <div className="pt-2 border-t border-zinc-800 flex items-center justify-between gap-3">
                <span className="text-xs text-zinc-400">New to Atlas Fitness Elite?</span>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setErrorMsg('');
                    setMode('REGISTER');
                  }}
                  className="border-zinc-700 text-white hover:bg-zinc-800"
                >
                  <UserPlus className="h-4 w-4 mr-1.5" /> New User Registration
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {mode === 'MEMBER_RENEW' && foundMember && (
          <Card className="bg-zinc-900 border-zinc-800 shadow-xl">
            <CardHeader className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMode('LOOKUP');
                  setErrorMsg('');
                }}
                className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white w-fit"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Search another account
              </button>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-xl text-white">
                    {foundMember.firstName} {foundMember.lastName !== '-' ? foundMember.lastName : ''}
                  </CardTitle>
                  <CardDescription className="text-zinc-400">
                    ID: {foundMember.memberId}
                    {foundMember.email ? ` • ${foundMember.email}` : ''}
                    {foundMember.mobile ? ` • ${foundMember.mobile}` : ''}
                  </CardDescription>
                </div>
                <Badge
                  className={
                    !subExpired && foundMember.status === 'ACTIVE'
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      : 'bg-red-500/15 text-red-400 border-red-500/30'
                  }
                >
                  {!subExpired && foundMember.status === 'ACTIVE' ? 'ACTIVE' : 'EXPIRED'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs text-zinc-400">Current Plan</div>
                  <div className="font-semibold text-white mt-0.5">
                    {activeSub?.plan?.name || 'No Plan Found'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-zinc-400 flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> Valid Upto
                  </div>
                  <div className="font-semibold text-white mt-0.5">
                    {formatDate(activeSub?.endDate)}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-zinc-300 flex items-center gap-1.5">
                  <RefreshCw className="h-3.5 w-3.5 text-red-500" />
                  Select Plan to Renew / Upgrade
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {plans.map((p) => {
                    const active = p.id === selectedPlanId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPlanId(p.id)}
                        className={`text-left p-3.5 rounded-xl border transition-all ${
                          active
                            ? 'border-red-500 bg-red-500/10'
                            : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                        }`}
                      >
                        <div className="font-semibold text-white text-sm">{p.name}</div>
                        <div className="text-xs text-zinc-400 mt-0.5">
                          {p.durationInMonths} Month{p.durationInMonths > 1 ? 's' : ''}
                        </div>
                        <div className="text-base font-bold text-red-400 mt-1.5">
                          ₹{Number(p.price || 0).toLocaleString('en-IN')} <span className="text-[11px] font-normal text-zinc-400">+ 5% GST</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {renderPromoAndTotals()}

              <Button
                type="button"
                disabled={paying || !selectedPlanId}
                onClick={handleRenewPay}
                className="w-full h-12 text-base font-semibold bg-red-600 hover:bg-red-700 text-white"
              >
                {paying ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" /> Opening Razorpay...
                  </>
                ) : (
                  <>
                    <CreditCard className="h-5 w-5 mr-2" /> Pay ₹{priceBreakdown.total.toFixed(2)} via Razorpay
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {mode === 'REGISTER' && (
          <Card className="bg-zinc-900 border-zinc-800 shadow-xl">
            <CardHeader>
              <button
                type="button"
                onClick={() => {
                  setMode('LOOKUP');
                  setErrorMsg('');
                }}
                className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white w-fit mb-1"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Lookup
              </button>
              <CardTitle className="text-xl text-white">New Member Registration</CardTitle>
              <CardDescription className="text-zinc-400">
                Fill your details, pick a membership plan, and activate instantly via Razorpay.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRegisterPay} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-zinc-300">First Name *</Label>
                    <Input
                      required
                      value={regForm.firstName}
                      onChange={(e) => setRegForm({ ...regForm, firstName: e.target.value })}
                      placeholder="First name"
                      className="bg-zinc-950 border-zinc-700 text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-zinc-300">Last Name</Label>
                    <Input
                      value={regForm.lastName}
                      onChange={(e) => setRegForm({ ...regForm, lastName: e.target.value })}
                      placeholder="Last name"
                      className="bg-zinc-950 border-zinc-700 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-zinc-300">Mobile Number *</Label>
                    <Input
                      required
                      type="tel"
                      value={regForm.mobile}
                      onChange={(e) => setRegForm({ ...regForm, mobile: e.target.value })}
                      placeholder="10-digit mobile number"
                      className="bg-zinc-950 border-zinc-700 text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-zinc-300">Email ID (for invoice PDF)</Label>
                    <Input
                      type="email"
                      value={regForm.email}
                      onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                      placeholder="you@gmail.com"
                      className="bg-zinc-950 border-zinc-700 text-white"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-zinc-300">Choose Membership Plan *</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {plans.map((p) => {
                      const active = p.id === selectedPlanId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedPlanId(p.id)}
                          className={`text-left p-3.5 rounded-xl border transition-all ${
                            active
                              ? 'border-red-500 bg-red-500/10'
                              : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                          }`}
                        >
                          <div className="font-semibold text-white text-sm">{p.name}</div>
                          <div className="text-xs text-zinc-400 mt-0.5">
                            {p.durationInMonths} Month{p.durationInMonths > 1 ? 's' : ''}
                          </div>
                          <div className="text-base font-bold text-red-400 mt-1.5">
                            ₹{Number(p.price || 0).toLocaleString('en-IN')} <span className="text-[11px] font-normal text-zinc-400">+ 5% GST</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {renderPromoAndTotals()}

                <Button
                  type="submit"
                  disabled={paying || !selectedPlanId}
                  className="w-full h-12 text-base font-semibold bg-red-600 hover:bg-red-700 text-white"
                >
                  {paying ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" /> Opening Razorpay...
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-5 w-5 mr-2" /> Pay ₹{priceBreakdown.total.toFixed(2)} &amp; Join
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {mode === 'SUCCESS' && receipt && (
          <Card className="bg-zinc-900 border-emerald-500/40 shadow-xl">
            <CardContent className="p-6 space-y-4 text-center">
              <div className="mx-auto h-14 w-14 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Payment Successful &amp; Active!</h2>
                <p className="text-sm text-zinc-400 mt-1">
                  Your membership is now active on Atlas Fitness Elite.
                </p>
              </div>
              <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-4 text-left text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Member</span>
                  <span className="font-semibold text-white">
                    {receipt.member?.firstName} ({receipt.member?.memberId})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Invoice #</span>
                  <span className="font-semibold text-white">{receipt.invoice?.invoiceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Plan</span>
                  <span className="font-semibold text-white">{receipt.subscription?.plan?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Valid Upto</span>
                  <span className="font-semibold text-emerald-400">
                    {formatDate(receipt.subscription?.endDate)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Amount Paid</span>
                  <span className="font-bold text-white">
                    ₹{Number(receipt.invoice?.totalAmount || 0).toFixed(2)}
                  </span>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setReceipt(null);
                  setFoundMember(null);
                  setLookupQuery('');
                  setMode('LOOKUP');
                }}
                className="w-full border-zinc-700 text-white hover:bg-zinc-800"
              >
                Done
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="text-center text-[11px] text-zinc-500 flex items-center justify-center gap-1.5 pt-2">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          Secured by Razorpay • {gymInfo.address}
        </div>
      </div>
    </div>
  );
}
