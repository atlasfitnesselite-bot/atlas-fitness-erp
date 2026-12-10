import React, { useEffect, useState } from 'react';
import api from '../../lib/api';
import { Tag, Plus, Trash2, Loader2, Power, Clock, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

export default function PromoCodesPage() {
  const { toast } = useToast();
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [code, setCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState('');
  const [description, setDescription] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [expiresAt, setExpiresAt] = useState('');

  const fetchPromos = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/promo-codes', { noCache: true });
      setPromos(Array.isArray(res.data) ? res.data : []);
    } catch {
      toast({ title: 'Error', description: 'Failed to load promo codes', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPromos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase().replace(/\s+/g, '');
    const pct = parseFloat(discountPercent);
    if (!cleanCode || Number.isNaN(pct) || pct <= 0 || pct > 100) {
      toast({
        title: 'Invalid Input',
        description: 'Enter a valid promo code and discount % (1–100).',
        variant: 'destructive',
      });
      return;
    }
    setSaving(true);
    try {
      const res = await api.post('/api/promo-codes', {
        code: cleanCode,
        discountPercent: pct,
        description: description.trim() || undefined,
        maxUses: maxUses ? parseInt(maxUses, 10) : undefined,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : undefined,
      });
      setPromos((prev) => [res.data, ...prev]);
      setCode('');
      setDiscountPercent('');
      setDescription('');
      setMaxUses('');
      setExpiresAt('');
      toast({
        title: 'Promo Code Added',
        description: `${res.data.code} (${res.data.discountPercent}% OFF) is now active for QR payments.`,
      });
    } catch (err) {
      toast({
        title: 'Failed',
        description: err.response?.data?.message || 'Could not create promo code',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (promo) => {
    try {
      const res = await api.put(`/api/promo-codes/${promo.id}`, { isActive: !promo.isActive });
      setPromos((prev) => prev.map((p) => (p.id === promo.id ? res.data : p)));
    } catch {
      toast({ title: 'Error', description: 'Failed to update status', variant: 'destructive' });
    }
  };

  const handleDelete = async (promo) => {
    if (!window.confirm(`Delete promo code ${promo.code}?`)) return;
    try {
      await api.delete(`/api/promo-codes/${promo.id}`);
      setPromos((prev) => prev.filter((p) => p.id !== promo.id));
      toast({ title: 'Deleted', description: `${promo.code} removed.` });
    } catch {
      toast({ title: 'Error', description: 'Failed to delete promo code', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Tag className="h-6 w-6 text-red-500" />
            QR Portal Promo Codes
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Create discount coupon codes for the Office QR self-service payment portal and manage existing codes.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchPromos}
          disabled={loading}
          className="gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Create New Promo Code</CardTitle>
          <CardDescription>
            Users scanning the Office QR code can apply these codes before paying via Razorpay.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="promo-code-input">Promo Code *</Label>
                <Input
                  id="promo-code-input"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                  placeholder="e.g. ATLAS20"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="promo-pct-input">Discount (%) *</Label>
                <Input
                  id="promo-pct-input"
                  type="number"
                  min="1"
                  max="100"
                  step="0.5"
                  required
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  placeholder="e.g. 20"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="promo-max-input">Max Uses (Optional)</Label>
                <Input
                  id="promo-max-input"
                  type="number"
                  min="1"
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                  placeholder="Unlimited"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="promo-expiry-input">Expiry Date &amp; Time (Optional)</Label>
                <Input
                  id="promo-expiry-input"
                  type="datetime-local"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="promo-desc-input">Note / Offer Name (Optional)</Label>
                <Input
                  id="promo-desc-input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. 6 Months Anniversary Offer"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving} className="bg-red-600 hover:bg-red-700 text-white gap-1.5">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add Promo Code
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Configured Promo Codes ({promos.length})</CardTitle>
          <CardDescription>
            All previously created promo codes, their discount %, expiry status, and usage count.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-10 text-center text-sm text-muted-foreground">Loading promo codes...</div>
          ) : promos.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground border rounded-lg">
              No promo codes created yet. Add one above!
            </div>
          ) : (
            <div className="rounded-lg border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Discount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Usage</TableHead>
                    <TableHead>Expiry Date &amp; Time</TableHead>
                    <TableHead>Offer Note</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {promos.map((promo) => {
                    const isExpired = Boolean(promo.expiresAt && new Date(promo.expiresAt) <= new Date());
                    const expiryLabel = promo.expiresAt
                      ? new Date(promo.expiresAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : null;

                    return (
                      <TableRow key={promo.id}>
                        <TableCell className="font-bold tracking-wide">{promo.code}</TableCell>
                        <TableCell>
                          <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30">
                            {promo.discountPercent}% OFF
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {isExpired ? (
                            <Badge variant="destructive" className="text-[10px]">
                              EXPIRED
                            </Badge>
                          ) : (
                            <Badge variant={promo.isActive ? 'default' : 'secondary'} className="text-[10px]">
                              {promo.isActive ? 'ACTIVE' : 'PAUSED'}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {promo.usageCount}
                          {promo.maxUses ? ` / ${promo.maxUses}` : ' / ∞'}
                        </TableCell>
                        <TableCell className="text-sm">
                          {expiryLabel ? (
                            <span className={`inline-flex items-center gap-1 ${isExpired ? 'text-red-400' : 'text-muted-foreground'}`}>
                              <Clock className="h-3.5 w-3.5" />
                              {expiryLabel}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">No expiry</span>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {promo.description || '—'}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              title={promo.isActive ? 'Pause promo code' : 'Activate promo code'}
                              onClick={() => handleToggle(promo)}
                            >
                              <Power className={`h-4 w-4 ${promo.isActive ? 'text-emerald-500' : 'text-muted-foreground'}`} />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              title="Delete promo code"
                              className="h-8 px-2.5 text-red-500 border-red-500/30 hover:bg-red-500/10 hover:text-red-400 gap-1"
                              onClick={() => handleDelete(promo)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
