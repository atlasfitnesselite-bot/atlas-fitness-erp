import api from '../../../lib/api';
import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { format } from 'date-fns';
import { Receipt, Eye, Download, Printer, Mail, Loader2, MessageCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import InvoiceLivePreview, { printInvoiceElement } from '../../../components/InvoiceLivePreview';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const BillingTab = ({ member }) => {
  const { toast } = useToast();
  const [invoices, setInvoices] = useState([]);
  const [companySettings, setCompanySettings] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [viewInvoice, setViewInvoice] = useState(null);
  const [sendingEmailId, setSendingEmailId] = useState(null);

  useEffect(() => {
    const fetchInvoices = async () => {
      try {
        const [invRes, compRes] = await Promise.allSettled([
          api.get(`/api/members/${member.id}/invoices`),
          api.get('/api/settings/company'),
        ]);
        if (invRes.status === 'fulfilled' && invRes.value.data) {
          setInvoices(Array.isArray(invRes.value.data) ? invRes.value.data : []);
        }
        if (compRes.status === 'fulfilled' && compRes.value.data) {
          setCompanySettings(compRes.value.data);
        }
      } catch (error) {
        console.error('Error fetching invoices:', error);
      } finally {
        setIsLoading(false);
      }
    };
    if (member?.id) {
      fetchInvoices();
    }
  }, [member?.id]);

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

  const handleSendEmail = async (invoice) => {
    try {
      setSendingEmailId(invoice.id);
      const res = await api.post(`/api/billing/invoices/${invoice.id}/send-email`, {}, { timeout: 45000 });
      toast({ title: 'Email Sent', description: res.data?.message || 'Invoice emailed to member' });
    } catch (error) {
      toast({
        title: 'Email Failed',
        description: error.response?.data?.message || error.message || 'Could not send invoice email',
        variant: 'destructive',
      });
    } finally {
      setSendingEmailId(null);
    }
  };

  const handleSendWhatsApp = (invoice) => {
    const rawPhone =
      (member?.mobile && !String(member.mobile).startsWith('LEGACY-') ? member.mobile : member?.altMobile) || '';
    if (!rawPhone) {
      toast({ title: 'No Mobile Number', description: 'This member does not have a phone number saved.', variant: 'destructive' });
      return;
    }
    const digits = String(rawPhone).replace(/\D/g, '');
    const waDigits = digits.length === 10 ? `91${digits}` : digits;
    const invNo = invoice.invoiceNumber || invoice.id?.slice(0, 8).toUpperCase();
    const memberName = `${member?.firstName || ''} ${member?.lastName && member.lastName !== '-' ? member.lastName : ''}`.trim();
    const total = Number(invoice.totalAmount || invoice.amount || 0).toFixed(2);
    const paid = Number(invoice.status === 'PAID' ? total : invoice.paidAmount || 0).toFixed(2);
    const text = [
      `*ATLAS FITNESS ELITE* — Tax Invoice`,
      `Hello *${memberName}*,`,
      `Invoice No: *${invNo}*`,
      `Total: ₹${total} | Paid: ₹${paid} | Status: *${invoice.status}*`,
      `Thank you for training with Atlas Fitness Elite!`,
    ].join('\n');
    window.open(`https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground animate-pulse">Loading billing history...</div>;
  }

  if (invoices.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-12 text-center">
          <Receipt className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold">No Billing History</h3>
          <p className="text-sm text-muted-foreground mt-2 max-w-sm">
            This member does not have any invoices or payment history on record.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Total Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment Method</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((invoice) => {
                const effectiveTotal = invoice.totalAmount > 0 ? invoice.totalAmount : invoice.amount;
                return (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-medium">
                      {invoice.invoiceNumber || invoice.id.substring(0, 8).toUpperCase()}
                    </TableCell>
                    <TableCell>
                      {format(new Date(invoice.createdAt), 'MMM dd, yyyy')}
                    </TableCell>
                    <TableCell>₹{Number(effectiveTotal || 0).toLocaleString('en-IN')}</TableCell>
                    <TableCell>
                      {invoice.status === 'PAID' ? (
                        <Badge className="bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20">PAID</Badge>
                      ) : invoice.status === 'PENDING' ? (
                        <Badge className="bg-amber-500/10 text-amber-500 hover:bg-amber-500/20">PENDING</Badge>
                      ) : (
                        <Badge variant="outline" className="text-destructive border-destructive/30">{invoice.status}</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {invoice.paymentMethod || '-'}
                      {String(invoice.notes || '').startsWith('Office QR Online Payment') && (
                        <span className="ml-1.5 text-xs font-medium text-red-400">(Paid via QR)</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="View Invoice"
                          onClick={() => setViewInvoice({ ...invoice, member: invoice.member || member })}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Download PDF"
                          onClick={() => handleDownloadPdf(invoice)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Send Email"
                          disabled={sendingEmailId === invoice.id}
                          onClick={() => handleSendEmail(invoice)}
                        >
                          {sendingEmailId === invoice.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Mail className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Send on WhatsApp"
                          className="text-green-500 hover:text-green-400"
                          onClick={() => handleSendWhatsApp(invoice)}
                        >
                          <MessageCircle className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={Boolean(viewInvoice)} onOpenChange={() => setViewInvoice(null)}>
        <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <DialogTitle>
                Invoice {viewInvoice?.invoiceNumber || viewInvoice?.id?.slice(0, 8)}
              </DialogTitle>
              {viewInvoice && (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => handleDownloadPdf(viewInvoice)}>
                    <Download className="h-4 w-4" /> Download PDF
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => printInvoiceElement('member-invoice-paper')}>
                    <Printer className="h-4 w-4" /> Print
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    disabled={sendingEmailId === viewInvoice.id}
                    onClick={() => handleSendEmail(viewInvoice)}
                  >
                    {sendingEmailId === viewInvoice.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Mail className="h-4 w-4" />
                    )}
                    {sendingEmailId === viewInvoice.id ? 'Sending...' : 'Email'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-green-500 border-green-500/30 hover:bg-green-500/10"
                    onClick={() => handleSendWhatsApp(viewInvoice)}
                  >
                    <MessageCircle className="h-4 w-4" /> WhatsApp
                  </Button>
                </div>
              )}
            </div>
          </DialogHeader>
          {viewInvoice && (
            <InvoiceLivePreview
              elementId="member-invoice-paper"
              invoice={viewInvoice}
              companySettings={companySettings}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default BillingTab;
