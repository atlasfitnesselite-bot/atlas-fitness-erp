import { CustomSelect } from '@/components/ui/custom-select';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../lib/api';
import { initiateInvoiceRazorpayPayment } from '../../lib/razorpay';
import { matchesSearchQuery } from '../../lib/searchUtils';
import InvoiceLivePreview, {
  printInvoiceElement,
  resolveEffectiveGstRate,
} from '../../components/InvoiceLivePreview';
import ProtectedAmount from '../../components/ProtectedAmount';
import { useRevenuePinStore } from '../../store/useRevenuePinStore';
import RenewPlanDialog from '../../components/RenewPlanDialog';
import OfficeQrDialog from '../../components/OfficeQrDialog';
import { shouldShowInvoiceRenewButton } from '../../lib/renewalUtils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import {
  IndianRupee,
  FileText,
  AlertCircle,
  Search,
  Download,
  Mail,
  Eye,
  EyeOff,
  Lock,
  Trash2,
  Plus,
  CreditCard,
  Pencil,
  Printer,
  Share2,
  RefreshCw,
  Phone,
  UserPlus,
  Loader2,
  QrCode,
  MessageCircle,
  Tag,
} from 'lucide-react';

const getMemberFullName = (inv) => {
  if (inv?.member) {
    return `${inv.member.firstName || ''} ${inv.member.lastName && inv.member.lastName !== '-' ? inv.member.lastName : ''}`.trim() || 'Unknown';
  }
  return inv?.memberName || 'Unknown';
};

const getMemberPhone = (member) => {
  if (!member) return '';
  const mobile = member.mobile ? String(member.mobile) : '';
  if (mobile && !mobile.startsWith('LEGACY-')) return mobile;
  return member.altMobile || member.phone || '';
};

const getEffectiveTotal = (inv) => {
  if (!inv) return 0;
  return inv.totalAmount > 0 ? inv.totalAmount : inv.amount || 0;
};

const getEffectivePaid = (inv) => {
  if (!inv) return 0;
  const total = getEffectiveTotal(inv);
  if (String(inv.status || '').toUpperCase() === 'PAID') return total;
  return Number(inv.paidAmount || 0);
};

const toIstDateInput = (value) => {
  if (!value) return '';
  const str = typeof value === 'string' ? value.trim() : '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};

const addCalendarMonthsToInput = (dateStr, months = 1) => {
  const base = toIstDateInput(dateStr) || toIstDateInput(new Date());
  const [y, m, d] = base.split('-').map(Number);
  if (!y || !m || !d) return base;
  const target = new Date(Date.UTC(y, m - 1 + Math.max(1, Math.round(Number(months || 1))), 1));
  const daysInTarget = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, daysInTarget));
  return target.toISOString().slice(0, 10);
};

const subtractCalendarMonthsFromInput = (dateStr, months = 1) => {
  const base = toIstDateInput(dateStr) || toIstDateInput(new Date());
  const [y, m, d] = base.split('-').map(Number);
  if (!y || !m || !d) return base;
  const target = new Date(Date.UTC(y, m - 1 - Math.max(1, Math.round(Number(months || 1))), 1));
  const daysInTarget = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, daysInTarget));
  return target.toISOString().slice(0, 10);
};

const formatIstDisplayDate = (value) => {
  if (!value) return 'N/A';
  const str = typeof value === 'string' ? value.trim() : '';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(str)
    ? new Date(`${str}T12:00:00.000Z`)
    : new Date(value);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
};

export default function BillingDashboard() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState([]);
  const [razorpayStatus, setRazorpayStatus] = useState({ configured: false, mode: 'NOT_CONFIGURED' });
  const [onlineSetupInvoice, setOnlineSetupInvoice] = useState(null);
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [ptPackages, setPtPackages] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [companySettings, setCompanySettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [invoicePage, setInvoicePage] = useState(1);
  const INVOICES_PER_PAGE = 25;

  useEffect(() => {
    setInvoicePage(1);
  }, [search, statusFilter]);

  // Collect Payment Modal
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [amount, setAmount] = useState('');
  const [transactionRef, setTransactionRef] = useState('');

  // Create Invoice Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const creatingRef = useRef(false);
  const [form, setForm] = useState({
    billType: 'MEMBERSHIP',
    memberId: '',
    planId: '',
    ptPackageId: '',
    trainerId: '',
    commissionPercentage: '',
    amount: '',
    gstRate: '5',
    discount: '0',
    discountType: 'PERCENTAGE',
    lateFee: '0',
    invoiceDate: toIstDateInput(new Date()),
    planStartDate: toIstDateInput(new Date()),
    dueDate: toIstDateInput(new Date()),
    status: 'PENDING',
    paymentMethod: 'CASH',
    memberGstNumber: '',
    memberPanNumber: '',
    memberAddress: '',
    notes: '',
  });

  // Details Modal
  const [detailsInvoice, setDetailsInvoice] = useState(null);

  // Email Sending State & Prompt Modal (for members missing an email address)
  const [sendingEmailId, setSendingEmailId] = useState(null);
  const [emailPromptInvoice, setEmailPromptInvoice] = useState(null);
  const [emailAddressInput, setEmailAddressInput] = useState('');
  const [isQrOpen, setIsQrOpen] = useState(false);

  // Edit Modal
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [syncingOld, setSyncingOld] = useState(false);

  // Quick Add Member & Renewal from Billing
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [creatingMember, setCreatingMember] = useState(false);
  const [quickMember, setQuickMember] = useState({
    firstName: '',
    lastName: '',
    mobile: '',
    email: '',
    planId: '',
  });
  const [isRenewOpen, setIsRenewOpen] = useState(false);
  const [renewMember, setRenewMember] = useState(null);
  const [renewSub, setRenewSub] = useState(null);

  const handleQuickAddMember = async (e) => {
    e.preventDefault();
    const cleanMobile = String(quickMember.mobile || '').replace(/\D/g, '');
    if (!quickMember.firstName.trim()) {
      toast({ title: 'Validation', description: 'First name is required', variant: 'destructive' });
      return;
    }
    if (cleanMobile.length !== 10) {
      toast({ title: 'Validation', description: 'Mobile number must be 10 digits', variant: 'destructive' });
      return;
    }
    try {
      setCreatingMember(true);
      const payload = {
        firstName: quickMember.firstName.trim(),
        lastName: quickMember.lastName.trim() || undefined,
        mobile: cleanMobile,
        email: quickMember.email.trim() || undefined,
        planId: quickMember.planId || undefined,
      };
      const res = await api.post('/api/members', payload);
      const created = res.data;
      if (created?.id) {
        setMembers((prev) => [created, ...prev]);
        setForm((prev) => ({
          ...prev,
          memberId: created.id,
        }));
        if (quickMember.planId) {
          handlePlanChange(quickMember.planId);
        }
      }
      toast({
        title: 'Member Added',
        description: `${created.firstName} (${created.memberId || ''}) added and selected for billing!`,
      });
      setIsQuickAddOpen(false);
      setQuickMember({ firstName: '', lastName: '', mobile: '', email: '', planId: '' });
      if (!isCreateOpen) {
        setIsCreateOpen(true);
      }
    } catch (error) {
      const msg = error.response?.data?.message;
      toast({
        title: 'Error',
        description: Array.isArray(msg) ? msg.join(', ') : msg || 'Failed to add member',
        variant: 'destructive',
      });
    } finally {
      setCreatingMember(false);
    }
  };

  // Total Collected & all Billing amounts PIN lock (backed by shared memory store)
  const showTotalCollected = useRevenuePinStore((s) => s.unlocked);
  const openPinModal = useRevenuePinStore((s) => s.openModal);
  const lockAmounts = useRevenuePinStore((s) => s.lock);

  const handleSyncOldDb = async () => {
    try {
      setSyncingOld(true);
      const res = await api.post('/api/billing/sync-old-db');
      const sum = res.data?.summary;
      toast({
        title: 'Old DB Synced',
        description: sum
          ? `Added ${sum.newMembers} members, ${sum.newInvoices} invoices, updated ${sum.updatedInvoices} invoices.`
          : res.data?.message || 'Sync complete',
      });
      fetchAll();
    } catch (error) {
      toast({
        title: 'Sync Failed',
        description: error.response?.data?.message || 'Could not sync old database',
        variant: 'destructive',
      });
    } finally {
      setSyncingOld(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const invoicesPromise = api
        .get('/api/billing/invoices')
        .then((res) => {
          setInvoices(res.data?.invoices || res.data || []);
        })
        .catch(() => {
          toast({
            title: 'Error',
            description: 'Failed to load billing data',
            variant: 'destructive',
          });
        })
        .finally(() => {
          setLoading(false);
        });

      const [memRes, planRes, ptPkgRes, trRes, compRes, rzpRes] = await Promise.allSettled([
        api.get('/api/members?limit=all'),
        api.get('/api/subscriptions/plans'),
        api.get('/api/pt/packages'),
        api.get('/api/pt/trainers'),
        api.get('/api/settings/company'),
        api.get('/api/billing/razorpay/status'),
        invoicesPromise,
      ]);

      if (memRes.status === 'fulfilled') {
        const list = memRes.value.data?.data || memRes.value.data?.members || memRes.value.data || [];
        setMembers(Array.isArray(list) ? list : []);
      }
      if (planRes.status === 'fulfilled') {
        const list = planRes.value.data?.plans || planRes.value.data?.data || planRes.value.data || [];
        const sorted = Array.isArray(list)
          ? [...list].sort((a, b) => (a.durationInMonths ?? 999) - (b.durationInMonths ?? 999) || (a.price ?? 0) - (b.price ?? 0))
          : [];
        setPlans(sorted);
      }
      if (ptPkgRes.status === 'fulfilled') {
        const list = ptPkgRes.value.data?.data || ptPkgRes.value.data || [];
        setPtPackages(Array.isArray(list) ? list : []);
      }
      if (trRes.status === 'fulfilled') {
        const list = trRes.value.data?.data || trRes.value.data || [];
        setTrainers(Array.isArray(list) ? list : []);
      }
      if (compRes.status === 'fulfilled') {
        setCompanySettings(compRes.value.data || null);
      }
      if (rzpRes.status === 'fulfilled' && rzpRes.value.data) {
        setRazorpayStatus(rzpRes.value.data);
      }
    } finally {
      setLoading(false);
    }
  };

  const previewTotals = useMemo(() => {
    const base = parseFloat(form.amount) || 0;
    const gstRate = form.gstRate === '' ? (form.billType === 'PT' ? 0 : 5) : parseFloat(form.gstRate) || 0;
    const discount = parseFloat(form.discount) || 0;
    const lateFee = parseFloat(form.lateFee) || 0;
    const discountVal =
      discount > 0
        ? form.discountType === 'PERCENTAGE'
          ? (base * discount) / 100
          : discount
        : 0;
    const taxable = Math.max(0, base - discountVal);
    const gstAmount = (taxable * gstRate) / 100;
    const total = taxable + gstAmount + lateFee;
    return { taxable, gstAmount, cgst: gstAmount / 2, sgst: gstAmount / 2, gstRate, total };
  }, [form]);

  const editTotals = useMemo(() => {
    if (!editingInvoice) return null;
    const base = parseFloat(editingInvoice.amount) || 0;
    const gstRate =
      editingInvoice.gstRate === '' || editingInvoice.gstRate === undefined || editingInvoice.gstRate === null
        ? 5
        : parseFloat(editingInvoice.gstRate) || 0;
    const discount = parseFloat(editingInvoice.discount) || 0;
    const lateFee = parseFloat(editingInvoice.lateFee) || 0;
    const discountVal =
      discount > 0
        ? editingInvoice.discountType === 'PERCENTAGE'
          ? (base * discount) / 100
          : discount
        : 0;
    const taxable = Math.max(0, base - discountVal);
    const gstAmount = (taxable * gstRate) / 100;
    const total = taxable + gstAmount + lateFee;
    return { taxable, gstRate, gstAmount, cgst: gstAmount / 2, sgst: gstAmount / 2, total };
  }, [editingInvoice]);

  const handleBillTypeChange = (billType) => {
    setForm((prev) => ({
      ...prev,
      billType,
      planId: billType === 'PT' ? '' : prev.planId,
      ptPackageId: billType === 'MEMBERSHIP' ? '' : prev.ptPackageId,
      gstRate: billType === 'PT' ? '0' : '5',
      notes: billType === 'PT' ? (prev.notes || 'Personal Training Fee (No GST)') : '',
    }));
  };

  const handlePtPackageChange = (ptPackageId) => {
    const pkg = ptPackages.find((p) => p.id === ptPackageId);
    setForm((prev) => ({
      ...prev,
      ptPackageId,
      amount: pkg ? String(pkg.price) : prev.amount,
      gstRate: '0',
      notes: pkg ? `Personal Training: ${pkg.name}` : prev.notes,
    }));
  };

  const handleMemberChange = (memberId) => {
    const selected = members.find((m) => m.id === memberId);
    const todayStr = toIstDateInput(new Date());
    const memberSubs = Array.isArray(selected?.subscriptions) ? selected.subscriptions : [];
    const activeSub =
      memberSubs.find((s) => (s.status === 'ACTIVE' || s.status === 'FROZEN') && toIstDateInput(s.endDate) >= todayStr) ||
      null;
    const nextStart = activeSub ? toIstDateInput(activeSub.endDate) : todayStr;
    setForm((prev) => {
      const selectedPlan = plans.find((p) => p.id === prev.planId);
      const nextDue = selectedPlan?.durationInMonths
        ? addCalendarMonthsToInput(nextStart, selectedPlan.durationInMonths)
        : prev.dueDate;
      return {
        ...prev,
        memberId,
        planStartDate: nextStart,
        dueDate: nextDue,
        memberGstNumber: selected?.gstNumber || '',
        memberPanNumber: selected?.panNumber || '',
        memberAddress: selected?.address || '',
      };
    });
  };

  const handlePlanChange = (planId) => {
    const plan = plans.find((p) => p.id === planId);
    setForm((prev) => {
      const startBase = prev.planStartDate || prev.invoiceDate || toIstDateInput(new Date());
      let nextDueDate = prev.dueDate;
      if (plan?.durationInMonths) {
        nextDueDate = addCalendarMonthsToInput(startBase, plan.durationInMonths);
      }
      return {
        ...prev,
        planId,
        amount: plan ? String(plan.price) : prev.amount,
        gstRate: '5',
        planStartDate: startBase,
        dueDate: nextDueDate,
      };
    });
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    if (creatingRef.current) return;
    if (!form.memberId || !form.amount) {
      toast({ title: 'Validation', description: 'Select a member and amount', variant: 'destructive' });
      return;
    }
    try {
      creatingRef.current = true;
      setCreating(true);
      const res = await api.post('/api/billing/invoices', {
        memberId: form.memberId,
        planId: form.billType === 'MEMBERSHIP' ? form.planId || undefined : undefined,
        amount: parseFloat(form.amount),
        gstRate: form.gstRate === '' ? (form.billType === 'PT' ? 0 : 5) : parseFloat(form.gstRate),
        discount: parseFloat(form.discount) || 0,
        discountType: form.discountType,
        lateFee: parseFloat(form.lateFee) || 0,
        invoiceDate: form.invoiceDate || undefined,
        planStartDate: form.billType === 'MEMBERSHIP' && form.planId ? form.planStartDate || undefined : undefined,
        dueDate: form.dueDate,
        status: form.status,
        paymentMethod: form.status === 'PAID' ? form.paymentMethod : undefined,
        memberGstNumber: form.memberGstNumber || undefined,
        memberPanNumber: form.memberPanNumber || undefined,
        memberAddress: form.memberAddress || undefined,
        notes:
          form.notes ||
          (form.billType === 'PT' ? 'Personal Training Fee (No GST)' : undefined),
        trainerId: form.billType === 'PT' ? form.trainerId || undefined : undefined,
        commissionPercentage:
          form.billType === 'PT' && form.commissionPercentage !== ''
            ? parseFloat(form.commissionPercentage)
            : undefined,
      });
      if (res.data?.id) {
        setInvoices((prev) =>
          prev.some((inv) => inv.id === res.data.id) ? prev : [res.data, ...prev],
        );
      }
      api.invalidateCache?.('/api/billing');
      api.invalidateCache?.('/api/members');
      api.invalidateCache?.('/api/subscriptions');
      api.invalidateCache?.('/api/analytics');
      const emailStatus = res.data?._emailStatus;
      if (emailStatus?.sent) {
        toast({
          title: 'Invoice Generated & Emailed',
          description: `Invoice created and sent to ${emailStatus.email}`,
        });
      } else if (emailStatus?.error) {
        toast({
          title: 'Invoice Generated (Email Failed)',
          description: `Bill created, but email to ${emailStatus.email} failed: ${emailStatus.error}`,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Invoice Generated',
          description:
            emailStatus?.reason === 'NO_EMAIL'
              ? 'Invoice created (client has no email saved — use Email to send).'
              : 'Invoice generated successfully',
        });
      }
      setIsCreateOpen(false);
      setForm({
        billType: 'MEMBERSHIP',
        memberId: '',
        planId: '',
        ptPackageId: '',
        trainerId: '',
        commissionPercentage: '',
        amount: '',
        gstRate: '5',
        discount: '0',
        discountType: 'PERCENTAGE',
        lateFee: '0',
        invoiceDate: toIstDateInput(new Date()),
        planStartDate: toIstDateInput(new Date()),
        dueDate: toIstDateInput(new Date()),
        status: 'PENDING',
        paymentMethod: 'CASH',
        memberGstNumber: '',
        memberPanNumber: '',
        memberAddress: '',
        notes: '',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to create invoice',
        variant: 'destructive',
      });
    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  };

  const handleCollectPayment = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/api/billing/payments', {
        invoiceId: selectedInvoice.id,
        amount: parseFloat(amount),
        paymentMethod,
        transactionReference: transactionRef || undefined,
      });
      if (res.data?.id) {
        setInvoices((prev) => prev.map((inv) => (inv.id === res.data.id ? res.data : inv)));
      }
      toast({ title: 'Success', description: 'Payment recorded successfully' });
      setIsPaymentOpen(false);
      setTransactionRef('');
    } catch (error) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to process payment',
        variant: 'destructive',
      });
    }
  };

  const handleRazorpayPay = async (invoice) => {
    await initiateInvoiceRazorpayPayment({
      invoice,
      api,
      onSuccess: () => {
        toast({ title: 'Success', description: 'Online payment verified successfully!' });
        setIsPaymentOpen(false);
        fetchAll();
      },
      onMissingKeys: () => {
        setOnlineSetupInvoice(invoice);
      },
      onError: (msg) => {
        toast({
          title: 'Online Payment Error',
          description: msg || 'Could not initiate online payment',
          variant: 'destructive',
        });
      },
    });
  };

  const handleDownloadPdf = async (invoice) => {
    try {
      const res = await api.get(`/api/billing/invoices/${invoice.id}/download`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Invoice_${invoice.invoiceNumber || invoice.id.slice(0, 8)}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast({ title: 'Error', description: 'Failed to download PDF', variant: 'destructive' });
    }
  };

  const handleSendEmail = async (invoice, overrideEmail = null) => {
    const targetEmail = (overrideEmail || invoice?.member?.email || '').trim();
    if (!targetEmail) {
      setEmailPromptInvoice(invoice);
      setEmailAddressInput('');
      return;
    }
    try {
      setSendingEmailId(invoice.id);
      const res = await api.post(
        `/api/billing/invoices/${invoice.id}/send-email`,
        overrideEmail ? { email: targetEmail, saveToMember: true } : {},
        { timeout: 45000 },
      );
      if (res.data?.savedToMember && invoice.memberId) {
        setInvoices((prev) =>
          prev.map((inv) =>
            inv.memberId === invoice.memberId && inv.member
              ? { ...inv, member: { ...inv.member, email: targetEmail } }
              : inv,
          ),
        );
        setDetailsInvoice((prev) =>
          prev?.memberId === invoice.memberId && prev?.member
            ? { ...prev, member: { ...prev.member, email: targetEmail } }
            : prev,
        );
      }
      setEmailPromptInvoice(null);
      setEmailAddressInput('');
      toast({
        title: 'Email Sent',
        description: res.data?.message || `Invoice emailed to ${targetEmail}`,
      });
    } catch (error) {
      toast({
        title: 'Email Failed',
        description:
          error.response?.data?.message ||
          error.message ||
          'Could not send invoice email',
        variant: 'destructive',
      });
    } finally {
      setSendingEmailId(null);
    }
  };

  const handleSendWhatsApp = (invoice) => {
    const rawPhone = getMemberPhone(invoice?.member);
    if (!rawPhone) {
      toast({
        title: 'No Mobile Number',
        description: 'This client does not have a valid phone number saved.',
        variant: 'destructive',
      });
      return;
    }
    const digits = String(rawPhone).replace(/\D/g, '');
    const waDigits = digits.length === 10 ? `91${digits}` : digits;
    const invNo = invoice.invoiceNumber || invoice.id?.slice(0, 8).toUpperCase();
    const memberName = getMemberFullName(invoice);
    const planTitle = invoice.plan?.name || invoice.notes || 'Gym Membership';
    const total = getEffectiveTotal(invoice).toFixed(2);
    const paid = getEffectivePaid(invoice).toFixed(2);
    const validDate = formatIstDisplayDate(
      String(invoice.status || '').toUpperCase() === 'PAID' && invoice.subscription?.endDate
        ? invoice.subscription.endDate
        : invoice.dueDate,
    );
    const text = [
      `*ATLAS FITNESS ELITE* — Tax Invoice`,
      `Hello *${memberName}*,`,
      `Invoice No: *${invNo}*`,
      `Plan: ${planTitle}`,
      `Valid Upto: ${validDate}`,
      `Total: ₹${total} | Paid: ₹${paid} | Status: *${invoice.status}*`,
      ``,
      `Thank you for training with Atlas Fitness Elite!`,
    ].join('\n');
    window.open(`https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleDeleteInvoice = async (invoice) => {
    if (!window.confirm(`Delete invoice ${invoice.invoiceNumber || invoice.id}?`)) return;
    const prevInvoices = invoices;
    setInvoices((prev) => prev.filter((inv) => inv.id !== invoice.id));
    try {
      await api.delete(`/api/billing/invoices/${invoice.id}`);
      toast({ title: 'Deleted', description: 'Invoice deleted successfully' });
    } catch (error) {
      setInvoices(prevInvoices);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to delete invoice',
        variant: 'destructive',
      });
    }
  };

  const openEditModal = (invoice) => {
    const rawBase = Number(invoice.amount || 0);
    const gstAmt = Number(invoice.gstAmount || 0);
    const total = Number(invoice.totalAmount || 0);
    const late = Number(invoice.lateFee || 0);
    const disc = Number(invoice.discount || 0);
    const isOldNet = total > 0 && Math.abs(total - (rawBase + gstAmt + late)) < 0.1;
    const discVal = isOldNet
      ? 0
      : disc > 0
        ? invoice.discountType === 'PERCENTAGE'
          ? (rawBase * disc) / 100
          : disc
        : 0;
    const effectiveRate = resolveEffectiveGstRate({
      gstRate: invoice.gstRate,
      gstAmount: gstAmt,
      taxableAmount: Math.max(0, rawBase - discVal),
      fallbackRate: gstAmt > 0 ? 5 : 5,
    });
    const resolvedPlanId = invoice.planId || invoice.subscription?.planId || '';
    const resolvedPlan = plans.find((p) => p.id === resolvedPlanId) || invoice.plan || invoice.subscription?.plan || null;
    const isPaidSub = String(invoice.status || '').toUpperCase() === 'PAID' && invoice.subscription?.endDate;
    const resolvedDueInput = toIstDateInput(isPaidSub ? invoice.subscription.endDate : invoice.dueDate);
    const resolvedInvDateInput = toIstDateInput(invoice.createdAt);
    const resolvedStartInput = invoice.subscription?.startDate
      ? toIstDateInput(invoice.subscription.startDate)
      : invoice.planStartDate
        ? toIstDateInput(invoice.planStartDate)
        : resolvedPlan?.durationInMonths && resolvedDueInput
          ? subtractCalendarMonthsFromInput(resolvedDueInput, resolvedPlan.durationInMonths)
          : resolvedInvDateInput;

    setEditingInvoice({
      ...invoice,
      planId: resolvedPlanId,
      invoiceDate: resolvedInvDateInput,
      planStartDate: resolvedStartInput,
      dueDate: resolvedDueInput,
      gstRate: effectiveRate,
      discount: invoice.discount ?? 0,
      discountType: invoice.discountType || 'AMOUNT',
      lateFee: invoice.lateFee ?? 0,
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingInvoice) return;
    try {
      setSavingEdit(true);
      const res = await api.put(`/api/billing/invoices/${editingInvoice.id}`, {
        planId: editingInvoice.planId || undefined,
        amount: parseFloat(editingInvoice.amount),
        gstRate: parseFloat(editingInvoice.gstRate),
        discount: parseFloat(editingInvoice.discount) || 0,
        discountType: editingInvoice.discountType,
        lateFee: parseFloat(editingInvoice.lateFee) || 0,
        invoiceDate: editingInvoice.invoiceDate || undefined,
        planStartDate: editingInvoice.planStartDate || undefined,
        dueDate: editingInvoice.dueDate,
        status: editingInvoice.status,
        memberGstNumber: editingInvoice.memberGstNumber || undefined,
        memberPanNumber: editingInvoice.memberPanNumber || undefined,
        notes: editingInvoice.notes || undefined,
      });
      if (res.data?.id) {
        setInvoices((prev) => prev.map((inv) => (inv.id === res.data.id ? res.data : inv)));
        setDetailsInvoice((prev) => (prev?.id === res.data.id ? res.data : prev));
      }
      api.invalidateCache?.('/api/billing/invoices');
      api.invalidateCache?.('/api/subscriptions');
      toast({ title: 'Updated', description: 'Invoice & dates updated successfully' });
      setEditingInvoice(null);
    } catch (error) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to update invoice',
        variant: 'destructive',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleShareInvoice = async (inv) => {
    const text = `Atlas Fitness Invoice ${inv.invoiceNumber || inv.id}\nMember: ${getMemberFullName(inv)}\nTotal: ₹${getEffectiveTotal(inv).toFixed(2)}\nStatus: ${inv.status}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `Invoice ${inv.invoiceNumber || ''}`, text });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await navigator.clipboard?.writeText(text);
    toast({ title: 'Copied', description: 'Invoice summary copied to clipboard' });
  };

  const openPaymentModal = (invoice) => {
    setSelectedInvoice(invoice);
    const total = getEffectiveTotal(invoice);
    const remaining = Math.max(0, total - getEffectivePaid(invoice));
    setAmount(remaining.toFixed(2));
    setIsPaymentOpen(true);
  };

  const getStatusBadge = (status) => {
    switch (status?.toUpperCase()) {
      case 'PAID':
        return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Paid</Badge>;
      case 'PARTIAL':
        return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">Partial</Badge>;
      case 'OVERDUE':
        return <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Overdue</Badge>;
      case 'PENDING':
        return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">Pending</Badge>;
      default:
        return <Badge variant="outline">{status || 'UNKNOWN'}</Badge>;
    }
  };

  const totalRevenue = invoices.reduce((sum, i) => sum + getEffectivePaid(i), 0);
  const totalPending = invoices
    .filter((i) => i.status === 'PENDING' || i.status === 'PARTIAL')
    .reduce((sum, i) => sum + Math.max(0, getEffectiveTotal(i) - getEffectivePaid(i)), 0);
  const totalOverdue = invoices
    .filter((i) => i.status === 'OVERDUE')
    .reduce((sum, i) => sum + Math.max(0, getEffectiveTotal(i) - getEffectivePaid(i)), 0);

  const latestInvoiceIdByMember = useMemo(() => {
    const map = new Map();
    for (const inv of invoices) {
      const mid = inv.memberId || inv.member?.id;
      if (!mid || map.has(mid)) continue;
      map.set(mid, inv.id);
    }
    return map;
  }, [invoices]);

  const invoiceMatchesSearch = (inv, query) =>
    matchesSearchQuery(query, [
      inv.invoiceNumber,
      getMemberFullName(inv),
      inv.member?.memberId,
      inv.member?.mobile,
      inv.member?.altMobile,
      inv.member?.email,
      inv.plan?.name,
    ]);

  const filteredInvoices = useMemo(
    () =>
      invoices.filter((i) => {
        const matchesStatus = statusFilter === 'ALL' || i.status?.toUpperCase() === statusFilter;
        return matchesStatus && invoiceMatchesSearch(i, search);
      }),
    [invoices, statusFilter, search],
  );

  const totalInvoicePages = Math.max(1, Math.ceil(filteredInvoices.length / INVOICES_PER_PAGE));
  const safeInvoicePage = Math.min(invoicePage, totalInvoicePages);
  const paginatedInvoices = useMemo(
    () =>
      filteredInvoices.slice(
        (safeInvoicePage - 1) * INVOICES_PER_PAGE,
        safeInvoicePage * INVOICES_PER_PAGE,
      ),
    [filteredInvoices, safeInvoicePage],
  );

  const unfilteredInvoiceSearchMatchCount =
    search.trim() && statusFilter !== 'ALL'
      ? invoices.filter((i) => invoiceMatchesSearch(i, search)).length
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Invoices &amp; Bills</h1>
          <p className="text-muted-foreground">GST invoices, partial &amp; Razorpay payments, PDF &amp; email receipts</p>
        </div>
        <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto pb-0.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/settings')}
            className={`h-8 px-2.5 text-xs gap-1.5 whitespace-nowrap ${
              razorpayStatus.configured
                ? 'border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10'
                : 'border-amber-500/40 text-amber-400 hover:bg-amber-500/10'
            }`}
            title="Configure Razorpay Online Payment Gateway"
          >
            <CreditCard className="h-3.5 w-3.5" />
            {razorpayStatus.configured
              ? `Online Pay: ${razorpayStatus.mode}`
              : 'Setup Online Pay'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleSyncOldDb}
            disabled={syncingOld}
            title="Sync Old DB"
            className="h-7 px-2 text-[11px] gap-1 text-muted-foreground whitespace-nowrap"
          >
            <RefreshCw className={`h-3 w-3 ${syncingOld ? 'animate-spin' : ''}`} />
            {syncingOld ? 'Syncing...' : 'Sync DB'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsQuickAddOpen(true)}
            className="h-8 px-2.5 text-xs gap-1.5 whitespace-nowrap border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Add Member
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsQrOpen(true)}
            className="h-8 px-2.5 text-xs gap-1.5 whitespace-nowrap border-red-500/40 text-red-400 hover:bg-red-500/10"
          >
            <QrCode className="h-3.5 w-3.5" />
            Office QR
          </Button>
          <Button
            size="sm"
            onClick={() => setIsCreateOpen(true)}
            className="h-8 px-3 text-xs gap-1.5 whitespace-nowrap bg-red-600 hover:bg-red-700 text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Generate Invoice
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Collected</CardTitle>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                title={showTotalCollected ? 'Hide Total Collected' : 'Enter PIN to view'}
                onClick={() => {
                  if (showTotalCollected) {
                    lockAmounts();
                  } else {
                    openPinModal();
                  }
                }}
              >
                {showTotalCollected ? (
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <Lock className="h-4 w-4 text-amber-500" />
                )}
              </Button>
              <IndianRupee className="h-4 w-4 text-green-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              <ProtectedAmount value={totalRevenue} decimals={2} mask="₹ ••••••••" showIcon={false} />
            </div>
            <p className="text-xs text-muted-foreground">
              {showTotalCollected ? 'Actual paid amounts across all invoices' : 'Click lock icon & enter PIN to view'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Balance</CardTitle>
            <AlertCircle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{totalPending.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Pending &amp; partial dues</p>
          </CardContent>
        </Card>
        <Card className="border-red-200 bg-red-500/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-red-600">Overdue Amount</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">₹{totalOverdue.toFixed(2)}</div>
            <p className="text-xs text-red-500/80">Requires immediate attention</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Invoices</CardTitle>
          <CardDescription>View, download PDF, email, or collect payments</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-4">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search invoice #, member name, ID, or phone..."
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              {['ALL', 'PAID', 'PARTIAL', 'PENDING', 'OVERDUE'].map((st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={statusFilter === st ? 'default' : 'outline'}
                  onClick={() => setStatusFilter(st)}
                >
                  {st}
                </Button>
              ))}
            </div>
          </div>

          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap px-2.5">Invoice #</TableHead>
                  <TableHead className="px-2.5">Member</TableHead>
                  <TableHead className="whitespace-nowrap px-2.5">Plan</TableHead>
                  <TableHead className="whitespace-nowrap px-2.5">Total (incl. GST)</TableHead>
                  <TableHead className="whitespace-nowrap px-2.5">Paid</TableHead>
                  <TableHead className="whitespace-nowrap px-2.5">Due Date</TableHead>
                  <TableHead className="px-2.5 w-[76px]">Status</TableHead>
                  <TableHead className="text-left px-2.5">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      <div className="flex justify-center">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-red-600"></div>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredInvoices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      <div className="flex flex-col items-center gap-3">
                        <span>No invoices found</span>
                        {unfilteredInvoiceSearchMatchCount > 0 && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10"
                            onClick={() => setStatusFilter('ALL')}
                          >
                            Show {unfilteredInvoiceSearchMatchCount}{' '}
                            {unfilteredInvoiceSearchMatchCount === 1 ? 'match' : 'matches'} in All Invoices
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedInvoices.map((invoice) => {
                    const total = getEffectiveTotal(invoice);
                    const callablePhone = getMemberPhone(invoice.member);
                    return (
                      <TableRow key={invoice.id}>
                        <TableCell className="font-medium tabular-nums whitespace-nowrap px-2.5">
                          {invoice.invoiceNumber || invoice.id.slice(0, 8).toUpperCase()}
                        </TableCell>
                        <TableCell className="px-2.5">
                          <div className="font-medium whitespace-nowrap">{getMemberFullName(invoice)}</div>
                          <div className="text-xs text-muted-foreground tabular-nums flex flex-wrap items-center gap-x-2">
                            {invoice.member?.memberId && <span>ID: {invoice.member.memberId}</span>}
                            {callablePhone && (
                              <a
                                href={`tel:${callablePhone}`}
                                className="text-emerald-500 hover:text-emerald-400 hover:underline whitespace-nowrap"
                                title={`Call ${callablePhone}`}
                              >
                                Phone: {callablePhone}
                              </a>
                            )}
                            {!invoice.member?.email && (
                              <span className="text-amber-500/80 whitespace-nowrap">• No Email</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap px-2.5">{invoice.plan?.name || '-'}</TableCell>
                        <TableCell className="whitespace-nowrap px-2.5">₹{total.toFixed(2)}</TableCell>
                        <TableCell className="whitespace-nowrap px-2.5">₹{getEffectivePaid(invoice).toFixed(2)}</TableCell>
                        <TableCell className="whitespace-nowrap px-2.5">
                          {formatIstDisplayDate(
                            String(invoice.status || '').toUpperCase() === 'PAID' && invoice.subscription?.endDate
                              ? invoice.subscription.endDate
                              : invoice.dueDate,
                          )}
                        </TableCell>
                        <TableCell className="px-2.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {getStatusBadge(invoice.status)}
                            {String(invoice.notes || '').startsWith('Office QR Online Payment') && (
                              <span className="text-[11px] font-medium text-red-400 whitespace-nowrap">
                                (Paid via QR)
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-left px-2.5">
                          <div className="inline-flex justify-start items-center gap-1 whitespace-nowrap">
                            {callablePhone && (
                              <Button
                                asChild
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-xs text-emerald-500 border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-400"
                              >
                                <a href={`tel:${callablePhone}`} title={`Call ${callablePhone}`}>
                                  <Phone className="h-3.5 w-3.5 mr-1" />
                                  Call
                                </a>
                              </Button>
                            )}
                            {shouldShowInvoiceRenewButton(
                              invoice,
                              latestInvoiceIdByMember.get(invoice.memberId || invoice.member?.id),
                            ) && (
                              <Button
                                variant="outline"
                                size="sm"
                                title="Plan expires within 7 days or is expired — Renew now"
                                onClick={() => {
                                  setRenewMember(invoice.member);
                                  setRenewSub(invoice.member?.subscriptions?.[0] || invoice.subscription || null);
                                  setIsRenewOpen(true);
                                }}
                                className="h-7 px-2 text-xs text-amber-400 border-amber-500/30 hover:bg-amber-500/10 hover:text-amber-300"
                              >
                                <RefreshCw className="h-3.5 w-3.5 mr-1" />
                                Renew
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              title="View Invoice Details"
                              onClick={() => setDetailsInvoice(invoice)}
                              className="h-7 px-2 text-xs"
                            >
                              <Eye className="h-3.5 w-3.5 mr-1" />
                              View
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              title="Edit Invoice"
                              onClick={() => openEditModal(invoice)}
                              className="h-7 px-2 text-xs"
                            >
                              <Pencil className="h-3.5 w-3.5 mr-1" />
                              Edit
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              title="Download PDF"
                              onClick={() => handleDownloadPdf(invoice)}
                              className="h-7 px-2 text-xs"
                            >
                              <Download className="h-3.5 w-3.5 mr-1" />
                              PDF
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              title={
                                invoice.member?.email
                                  ? `Send Invoice Email to ${invoice.member.email}`
                                  : 'Enter client email & send invoice'
                              }
                              disabled={sendingEmailId === invoice.id}
                              onClick={() => handleSendEmail(invoice)}
                              className="h-7 px-2 text-xs"
                            >
                              {sendingEmailId === invoice.id ? (
                                <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                              ) : (
                                <Mail className="h-3.5 w-3.5 mr-1" />
                              )}
                              {sendingEmailId === invoice.id ? 'Sending...' : 'Email'}
                            </Button>
                            {callablePhone && (
                              <Button
                                variant="outline"
                                size="sm"
                                title={`Send Invoice summary on WhatsApp (${callablePhone})`}
                                onClick={() => handleSendWhatsApp(invoice)}
                                className="h-7 px-2 text-xs text-green-500 border-green-500/30 hover:bg-green-500/10 hover:text-green-400"
                              >
                                <MessageCircle className="h-3.5 w-3.5 mr-1" />
                                WhatsApp
                              </Button>
                            )}
                            {invoice.status !== 'PAID' && (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openPaymentModal(invoice)}
                                  className="h-7 px-2 text-xs text-red-400 border-red-500/30 hover:bg-red-500/10"
                                >
                                  Collect
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  title="Pay via Razorpay"
                                  onClick={() => handleRazorpayPay(invoice)}
                                  className="h-7 px-2 text-xs"
                                >
                                  <CreditCard className="h-3.5 w-3.5 mr-1" />
                                  Pay Online
                                </Button>
                              </>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              title="Delete Invoice"
                              onClick={() => handleDeleteInvoice(invoice)}
                              className="h-7 px-2 text-xs text-red-500 border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5 mr-1" />
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
          {filteredInvoices.length > INVOICES_PER_PAGE && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t mt-3 text-sm text-muted-foreground">
              <div>
                Showing {(safeInvoicePage - 1) * INVOICES_PER_PAGE + 1}–
                {Math.min(safeInvoicePage * INVOICES_PER_PAGE, filteredInvoices.length)} of{' '}
                {filteredInvoices.length} invoices (Page {safeInvoicePage} of {totalInvoicePages})
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safeInvoicePage <= 1}
                  onClick={() => setInvoicePage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                {Array.from({ length: totalInvoicePages }, (_, i) => i + 1)
                  .filter((pNum) => {
                    if (totalInvoicePages <= 7) return true;
                    return (
                      pNum === 1 ||
                      pNum === totalInvoicePages ||
                      Math.abs(pNum - safeInvoicePage) <= 1
                    );
                  })
                  .reduce((acc, pNum, idx, arr) => {
                    if (idx > 0 && pNum - arr[idx - 1] > 1) acc.push(`inv-el-${pNum}`);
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
                        variant={item === safeInvoicePage ? 'default' : 'outline'}
                        size="sm"
                        className={
                          item === safeInvoicePage
                            ? 'bg-red-600 hover:bg-red-700 text-white min-w-[32px]'
                            : 'min-w-[32px]'
                        }
                        onClick={() => setInvoicePage(item)}
                      >
                        {item}
                      </Button>
                    ),
                  )}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safeInvoicePage >= totalInvoicePages}
                  onClick={() => setInvoicePage((p) => Math.min(totalInvoicePages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Collect Payment Dialog */}
      <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Collect Payment</DialogTitle>
          </DialogHeader>
          {selectedInvoice && (
            <form onSubmit={handleCollectPayment} className="space-y-4 pt-2">
              <div className="rounded-lg bg-muted/50 p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Invoice:</span>
                  <span className="font-medium">{selectedInvoice.invoiceNumber || selectedInvoice.id.slice(0, 8)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Member:</span>
                  <span className="font-medium">{getMemberFullName(selectedInvoice)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Balance Due:</span>
                  <span className="font-bold text-red-600">
                    ₹{Math.max(0, getEffectiveTotal(selectedInvoice) - getEffectivePaid(selectedInvoice)).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Amount to Collect (supports partial payment)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Payment Method</Label>
                <CustomSelect
                  className="flex h-10 w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  required
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="CARD">Card</option>
                  <option value="RAZORPAY">Online / Razorpay</option>
                  <option value="NETBANKING">NetBanking</option>
                </CustomSelect>
              </div>

              <div className="space-y-2">
                <Label>Transaction Reference (Optional)</Label>
                <Input
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  placeholder="UPI / Online Ref / Receipt #"
                />
              </div>

              <div className="flex flex-col gap-2">
                <Button type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white">
                  Confirm Payment
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full gap-2 border-indigo-500/40 text-indigo-400 hover:bg-indigo-500/10"
                  onClick={() => handleRazorpayPay(selectedInvoice)}
                >
                  <CreditCard className="h-4 w-4" />
                  Pay Online via Razorpay
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Invoice Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Generate GST / PT Invoice</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
            <div className="lg:col-span-7">
              <form onSubmit={handleCreateInvoice} className="space-y-4">
            <div className="space-y-2">
              <Label>Bill Type *</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={form.billType === 'MEMBERSHIP' ? 'default' : 'outline'}
                  onClick={() => handleBillTypeChange('MEMBERSHIP')}
                  className={form.billType === 'MEMBERSHIP' ? 'bg-red-600 hover:bg-red-700 text-white' : ''}
                >
                  Membership (5% GST)
                </Button>
                <Button
                  type="button"
                  variant={form.billType === 'PT' ? 'default' : 'outline'}
                  onClick={() => handleBillTypeChange('PT')}
                  className={form.billType === 'PT' ? 'bg-red-600 hover:bg-red-700 text-white' : ''}
                >
                  Personal Training (No GST)
                </Button>
              </div>
              {form.billType === 'MEMBERSHIP' && (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                  Marking a Membership Plan invoice as <strong>PAID</strong> automatically activates or extends the member's subscription cycle. For plan upgrades or custom start dates, you can also use <strong>Renew / Change Plan</strong> from Members or Subscriptions.
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Member *</Label>
                  <button
                    type="button"
                    onClick={() => setIsQuickAddOpen(true)}
                    className="text-xs font-medium text-emerald-500 hover:text-emerald-400 flex items-center gap-1"
                  >
                    <UserPlus className="h-3 w-3" /> + New Member
                  </button>
                </div>
                <CustomSelect
                  className="flex h-10 w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
                  value={form.memberId}
                  onChange={(e) => handleMemberChange(e.target.value)}
                  required
                >
                  <option value="">Select Member</option>
                  {members.map((m) => {
                    const phone = getMemberPhone(m);
                    return (
                      <option key={m.id} value={m.id}>
                        {m.firstName} {m.lastName !== '-' ? m.lastName : ''} ({m.memberId})
                        {phone ? ` - ${phone}` : ''}
                      </option>
                    );
                  })}
                </CustomSelect>
              </div>
              {form.billType === 'MEMBERSHIP' ? (
                <div className="space-y-2">
                  <Label>Membership Plan (Optional)</Label>
                  <CustomSelect
                    className="flex h-10 w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
                    value={form.planId}
                    onChange={(e) => handlePlanChange(e.target.value)}
                  >
                    <option value="">Custom / No Plan</option>
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} - ₹{p.price}
                      </option>
                    ))}
                  </CustomSelect>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>PT Package / Custom Amount</Label>
                  <CustomSelect
                    className="flex h-10 w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
                    value={form.ptPackageId}
                    onChange={(e) => handlePtPackageChange(e.target.value)}
                  >
                    <option value="">Custom PT Fee</option>
                    {ptPackages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.numberOfSessions} sessions - ₹{p.price})
                      </option>
                    ))}
                  </CustomSelect>
                </div>
              )}
            </div>

            {form.billType === 'PT' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-md border border-border/60 bg-muted/20 p-3">
                <div className="space-y-1">
                  <Label>Personal Trainer (for Commission)</Label>
                  <CustomSelect
                    className="flex h-10 w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
                    value={form.trainerId}
                    onChange={(e) => {
                      const tId = e.target.value;
                      const t = trainers.find((tr) => tr.id === tId);
                      const pct = t?.ptCommissionPercentage ?? t?.payrollStructure?.ptCommissionPercentage;
                      setForm({
                        ...form,
                        trainerId: tId,
                        commissionPercentage:
                          pct !== undefined && pct !== null
                            ? String(pct)
                            : form.commissionPercentage,
                      });
                    }}
                  >
                    <option value="">Select Trainer (Optional)</option>
                    {trainers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.firstName} {t.lastName !== '-' ? t.lastName : ''} ({t.employeeId})
                      </option>
                    ))}
                  </CustomSelect>
                </div>
                <div className="space-y-1">
                  <Label>PT Commission (%)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    placeholder="e.g. 40"
                    value={form.commissionPercentage}
                    onChange={(e) => setForm({ ...form, commissionPercentage: e.target.value })}
                  />
                  {Number(form.amount || 0) > 0 && Number(form.commissionPercentage || 0) > 0 && (
                    <p className="text-[11px] text-emerald-500">
                      Trainer Commission: ₹{((Number(form.amount) * Number(form.commissionPercentage)) / 100).toFixed(2)}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <Label>Base Amount (₹) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>GST Rate (%)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={form.gstRate}
                  onChange={(e) => setForm({ ...form, gstRate: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Discount</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.discount}
                  onChange={(e) => setForm({ ...form, discount: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Discount Type</Label>
                <CustomSelect
                  className="flex h-10 w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
                  value={form.discountType}
                  onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                >
                  <option value="PERCENTAGE">% Percent</option>
                  <option value="AMOUNT">₹ Amount</option>
                </CustomSelect>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <Label>Late Fee (₹)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.lateFee}
                  onChange={(e) => setForm({ ...form, lateFee: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Invoice Date *</Label>
                <Input
                  type="date"
                  value={form.invoiceDate}
                  onChange={(e) => setForm({ ...form, invoiceDate: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>{form.billType === 'MEMBERSHIP' && form.planId ? 'Plan Start Date *' : 'Cycle Start'}</Label>
                <Input
                  type="date"
                  value={form.planStartDate}
                  onChange={(e) => {
                    const nextStart = e.target.value;
                    const selectedPlan = plans.find((p) => p.id === form.planId);
                    setForm((prev) => ({
                      ...prev,
                      planStartDate: nextStart,
                      dueDate:
                        prev.billType === 'MEMBERSHIP' && selectedPlan?.durationInMonths && nextStart
                          ? addCalendarMonthsToInput(nextStart, selectedPlan.durationInMonths)
                          : prev.dueDate,
                    }));
                  }}
                />
              </div>
              <div className="space-y-1">
                <Label>Valid Upto / Due Date *</Label>
                <Input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Initial Status</Label>
                <CustomSelect
                  className="flex h-10 w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="PENDING">Pending (Unpaid)</option>
                  <option value="PAID">Paid (Collected Now)</option>
                  <option value="OVERDUE">Overdue</option>
                </CustomSelect>
              </div>
              {form.status === 'PAID' && (
                <div className="space-y-1">
                  <Label>Payment Method</Label>
                  <CustomSelect
                    className="flex h-10 w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                  >
                    <option value="CASH">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="CARD">Card</option>
                    <option value="RAZORPAY">Online / Razorpay</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                  </CustomSelect>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Member GSTIN (B2B Optional)</Label>
                <Input
                  value={form.memberGstNumber}
                  onChange={(e) => setForm({ ...form, memberGstNumber: e.target.value })}
                  placeholder="e.g. 36AABCU9603R1ZM"
                />
              </div>
              <div className="space-y-1">
                <Label>Member PAN (Optional)</Label>
                <Input
                  value={form.memberPanNumber}
                  onChange={(e) => setForm({ ...form, memberPanNumber: e.target.value })}
                  placeholder="e.g. ABCDE1234F"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Member Address (Optional)</Label>
              <Input
                value={form.memberAddress}
                onChange={(e) => setForm({ ...form, memberAddress: e.target.value })}
                placeholder="Billing address shown on invoice"
              />
            </div>

            <div className="rounded-lg bg-muted/50 p-3 text-sm space-y-1">
              <div className="flex justify-between">
                <span>Taxable Amount:</span>
                <span>₹{previewTotals.taxable.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>
                  GST ({previewTotals.gstRate}% — CGST {(previewTotals.gstRate / 2).toFixed(1)}% + SGST {(previewTotals.gstRate / 2).toFixed(1)}%):
                </span>
                <span>₹{previewTotals.cgst.toFixed(2)} + ₹{previewTotals.sgst.toFixed(2)} (= ₹{previewTotals.gstAmount.toFixed(2)})</span>
              </div>
              <div className="flex justify-between font-bold text-base pt-1 border-t">
                <span>Grand Total:</span>
                <span>₹{previewTotals.total.toFixed(2)}</span>
              </div>
            </div>

            <Button type="submit" disabled={creating} className="w-full bg-red-600 hover:bg-red-700 text-white">
              {creating ? 'Creating...' : 'Create Invoice'}
            </Button>
          </form>
            </div>
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                Live PDF Preview
              </p>
              <InvoiceLivePreview
                compact
                elementId="create-invoice-preview"
                companySettings={companySettings}
                billType={form.billType}
                member={members.find((m) => m.id === form.memberId) || null}
                planName={plans.find((p) => p.id === form.planId)?.name || ''}
                planDuration={plans.find((p) => p.id === form.planId)?.durationInMonths || null}
                ptPackageName={ptPackages.find((p) => p.id === form.ptPackageId)?.name || ''}
                trainerName={
                  trainers.find((t) => t.id === form.trainerId)
                    ? `${trainers.find((t) => t.id === form.trainerId).firstName}`
                    : ''
                }
                amount={form.amount}
                discount={form.discount}
                discountType={form.discountType}
                gstRate={form.gstRate === '' ? (form.billType === 'PT' ? 0 : 5) : form.gstRate}
                lateFee={form.lateFee}
                createdAt={form.invoiceDate}
                periodStartDate={form.planStartDate}
                dueDate={form.dueDate}
                status={form.status}
                paymentMethod={form.paymentMethod}
                memberGstNumber={form.memberGstNumber}
                memberPanNumber={form.memberPanNumber}
                memberAddress={form.memberAddress}
                notes={form.notes}
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Invoice Details Dialog (Full Atlas Fitness Invoice Paper) */}
      <Dialog open={Boolean(detailsInvoice)} onOpenChange={() => setDetailsInvoice(null)}>
        <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <DialogTitle>
                Invoice {detailsInvoice?.invoiceNumber || detailsInvoice?.id?.slice(0, 8)}
              </DialogTitle>
              {detailsInvoice && (
                <div className="flex gap-2 flex-wrap">
                  {detailsInvoice.status !== 'PAID' && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 border-indigo-500/40 text-indigo-400 hover:bg-indigo-500/10"
                      onClick={() => handleRazorpayPay(detailsInvoice)}
                    >
                      <CreditCard className="h-4 w-4" /> Pay Online
                    </Button>
                  )}
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => handleDownloadPdf(detailsInvoice)}>
                    <Download className="h-4 w-4" /> Download PDF
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => printInvoiceElement('billing-invoice-paper')}>
                    <Printer className="h-4 w-4" /> Print
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    disabled={sendingEmailId === detailsInvoice.id}
                    onClick={() => handleSendEmail(detailsInvoice)}
                  >
                    {sendingEmailId === detailsInvoice.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Mail className="h-4 w-4" />
                    )}
                    {sendingEmailId === detailsInvoice.id ? 'Sending...' : 'Email'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-green-500 border-green-500/30 hover:bg-green-500/10"
                    onClick={() => handleSendWhatsApp(detailsInvoice)}
                  >
                    <MessageCircle className="h-4 w-4" /> WhatsApp
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => handleShareInvoice(detailsInvoice)}>
                    <Share2 className="h-4 w-4" /> Share
                  </Button>
                </div>
              )}
            </div>
          </DialogHeader>
          {detailsInvoice && (
            <InvoiceLivePreview
              elementId="billing-invoice-paper"
              invoice={detailsInvoice}
              companySettings={companySettings}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Invoice Dialog */}
      <Dialog open={Boolean(editingInvoice)} onOpenChange={() => setEditingInvoice(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Invoice {editingInvoice?.invoiceNumber || ''}</DialogTitle>
          </DialogHeader>
          {editingInvoice && (
            <form onSubmit={handleSaveEdit} className="space-y-3 pt-2">
              <div>
                <Label>Membership Plan</Label>
                <CustomSelect
                  className="flex h-10 w-full rounded-md border border-border bg-card px-3 text-sm"
                  value={editingInvoice.planId || ''}
                  onChange={(e) => {
                    const nextPlanId = e.target.value;
                    const plan = plans.find((p) => p.id === nextPlanId);
                    setEditingInvoice((prev) => {
                      const startBase = prev.planStartDate || prev.invoiceDate || toIstDateInput(new Date());
                      return {
                        ...prev,
                        planId: nextPlanId,
                        amount: plan ? String(plan.price) : prev.amount,
                        dueDate: plan?.durationInMonths
                          ? addCalendarMonthsToInput(startBase, plan.durationInMonths)
                          : prev.dueDate,
                      };
                    });
                  }}
                >
                  <option value="">Custom / No Plan</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.durationInMonths}m - ₹{p.price})
                    </option>
                  ))}
                </CustomSelect>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Base Amount (₹)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={editingInvoice.amount}
                    onChange={(e) => setEditingInvoice({ ...editingInvoice, amount: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>GST Rate (%)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={editingInvoice.gstRate}
                    onChange={(e) => setEditingInvoice({ ...editingInvoice, gstRate: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Discount</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={editingInvoice.discount}
                    onChange={(e) => setEditingInvoice({ ...editingInvoice, discount: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Discount Type</Label>
                  <CustomSelect
                    className="flex h-10 w-full rounded-md border border-border bg-card px-3 text-sm"
                    value={editingInvoice.discountType}
                    onChange={(e) => setEditingInvoice({ ...editingInvoice, discountType: e.target.value })}
                  >
                    <option value="AMOUNT">₹ Amount</option>
                    <option value="PERCENTAGE">% Percent</option>
                  </CustomSelect>
                </div>
                <div>
                  <Label>Late Fee (₹)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={editingInvoice.lateFee}
                    onChange={(e) => setEditingInvoice({ ...editingInvoice, lateFee: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Invoice Date *</Label>
                  <Input
                    type="date"
                    value={editingInvoice.invoiceDate || ''}
                    onChange={(e) => setEditingInvoice({ ...editingInvoice, invoiceDate: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Plan Start Date</Label>
                  <Input
                    type="date"
                    value={editingInvoice.planStartDate || ''}
                    onChange={(e) => {
                      const nextStart = e.target.value;
                      const plan = plans.find((p) => p.id === editingInvoice.planId);
                      setEditingInvoice((prev) => ({
                        ...prev,
                        planStartDate: nextStart,
                        dueDate:
                          plan?.durationInMonths && nextStart
                            ? addCalendarMonthsToInput(nextStart, plan.durationInMonths)
                            : prev.dueDate,
                      }));
                    }}
                  />
                </div>
                <div>
                  <Label>Valid Upto / Due Date *</Label>
                  <Input
                    type="date"
                    value={editingInvoice.dueDate || ''}
                    onChange={(e) => setEditingInvoice({ ...editingInvoice, dueDate: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="rounded-md border border-border/60 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                Showing in Invoice &amp; Mail:{' '}
                <strong className="text-foreground">
                  Invoice {formatIstDisplayDate(editingInvoice.invoiceDate)}
                </strong>
                {' • '}
                <strong className="text-foreground">
                  Period {formatIstDisplayDate(editingInvoice.planStartDate)} → {formatIstDisplayDate(editingInvoice.dueDate)}
                </strong>
              </div>
              <div>
                <Label>Status</Label>
                <CustomSelect
                  className="flex h-10 w-full rounded-md border border-border bg-card px-3 text-sm"
                  value={editingInvoice.status}
                  onChange={(e) => setEditingInvoice({ ...editingInvoice, status: e.target.value })}
                >
                  <option value="PENDING">Pending</option>
                  <option value="PARTIAL">Partial</option>
                  <option value="PAID">Paid</option>
                  <option value="OVERDUE">Overdue</option>
                </CustomSelect>
              </div>
              {editTotals && (
                <div className="rounded-lg bg-muted/50 p-3 text-sm space-y-1">
                  <div className="flex justify-between">
                    <span>Taxable Amount:</span>
                    <span>₹{editTotals.taxable.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>
                      GST ({editTotals.gstRate}% — CGST {(editTotals.gstRate / 2).toFixed(1)}% + SGST {(editTotals.gstRate / 2).toFixed(1)}%):
                    </span>
                    <span>₹{editTotals.cgst.toFixed(2)} + ₹{editTotals.sgst.toFixed(2)} (= ₹{editTotals.gstAmount.toFixed(2)})</span>
                  </div>
                  <div className="flex justify-between font-bold text-base pt-1 border-t">
                    <span>Grand Total:</span>
                    <span>₹{editTotals.total.toFixed(2)}</span>
                  </div>
                </div>
              )}
              <Button type="submit" disabled={savingEdit} className="w-full bg-red-600 hover:bg-red-700 text-white">
                {savingEdit ? 'Saving...' : 'Save Invoice Changes'}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Quick Add Member Directly from Billing */}
      <Dialog open={isQuickAddOpen} onOpenChange={setIsQuickAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-emerald-500" />
              Quick Add Member
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleQuickAddMember} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>First Name *</Label>
                <Input
                  required
                  placeholder="First name"
                  value={quickMember.firstName}
                  onChange={(e) => setQuickMember({ ...quickMember, firstName: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Last Name (Optional)</Label>
                <Input
                  placeholder="Optional"
                  value={quickMember.lastName}
                  onChange={(e) => setQuickMember({ ...quickMember, lastName: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Mobile Number *</Label>
                <Input
                  required
                  maxLength={10}
                  placeholder="10-digit mobile"
                  value={quickMember.mobile}
                  onChange={(e) => setQuickMember({ ...quickMember, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                />
              </div>
              <div className="space-y-1">
                <Label>Email (Optional)</Label>
                <Input
                  type="email"
                  placeholder="Optional"
                  value={quickMember.email}
                  onChange={(e) => setQuickMember({ ...quickMember, email: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Initial Membership Plan (Optional)</Label>
              <CustomSelect
                className="flex h-10 w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
                value={quickMember.planId}
                onChange={(e) => setQuickMember({ ...quickMember, planId: e.target.value })}
              >
                <option value="">Assign Later / Select in Invoice</option>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.durationInMonths}m - ₹{p.price})
                  </option>
                ))}
              </CustomSelect>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setIsQuickAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creatingMember} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                {creatingMember ? 'Adding...' : 'Add Member & Bill'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <RenewPlanDialog
        open={isRenewOpen}
        onOpenChange={setIsRenewOpen}
        member={renewMember}
        currentSubscription={renewSub}
        plans={plans}
        onSuccess={fetchAll}
      />

      {/* Online Payment / Razorpay Setup Prompt */}
      <Dialog open={Boolean(onlineSetupInvoice)} onOpenChange={() => setOnlineSetupInvoice(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-indigo-400" />
              Configure Online Payment (Razorpay)
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>
              To accept live online payments (UPI, Cards, NetBanking) via Razorpay on{' '}
              <span className="font-semibold text-foreground">
                {onlineSetupInvoice?.invoiceNumber || 'this invoice'}
              </span>
              , add your Razorpay Key ID &amp; Key Secret in Company Settings.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Button
                type="button"
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white"
                onClick={() => {
                  setOnlineSetupInvoice(null);
                  navigate('/settings');
                }}
              >
                Open Settings to Configure
              </Button>
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  const inv = onlineSetupInvoice;
                  setOnlineSetupInvoice(null);
                  if (inv) {
                    setPaymentMethod('UPI');
                    openPaymentModal(inv);
                  }
                }}
              >
                Record UPI / Online Ref
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Enter Client Email & Send Invoice Dialog */}
      <Dialog
        open={Boolean(emailPromptInvoice)}
        onOpenChange={(open) => {
          if (!open && sendingEmailId !== emailPromptInvoice?.id) {
            setEmailPromptInvoice(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-red-500" />
              Send Invoice Email {emailPromptInvoice?.invoiceNumber || ''}
            </DialogTitle>
          </DialogHeader>
          {emailPromptInvoice && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendEmail(emailPromptInvoice, emailAddressInput);
              }}
              className="space-y-4 pt-2"
            >
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">{getMemberFullName(emailPromptInvoice)}</strong> does not have an email address saved yet. Enter their email below to save it and send the PDF invoice immediately.
              </p>
              <div className="space-y-1.5">
                <Label>Client Email Address *</Label>
                <Input
                  type="email"
                  required
                  autoFocus
                  placeholder="client@example.com"
                  value={emailAddressInput}
                  onChange={(e) => setEmailAddressInput(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={sendingEmailId === emailPromptInvoice.id}
                  onClick={() => setEmailPromptInvoice(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={sendingEmailId === emailPromptInvoice.id}
                  className="bg-red-600 hover:bg-red-700 text-white gap-1.5"
                >
                  {sendingEmailId === emailPromptInvoice.id && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  {sendingEmailId === emailPromptInvoice.id ? 'Sending...' : 'Save & Send Email'}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
      <OfficeQrDialog open={isQrOpen} onOpenChange={setIsQrOpen} />
    </div>
  );
}
