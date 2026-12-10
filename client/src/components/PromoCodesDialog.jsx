import React, { useEffect, useState } from 'react';
import api from '../lib/api';
import { Tag, Plus, Trash2, Loader2, Power, Clock } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

export default function PromoCodesDialog({ open, onOpenChange }) {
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
    if (open) fetchPromos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase().replace(/\s+/g, '');
    const pct = parseFloat(discountPercent);
    if (!cleanCode || Number.isNaN(pct) || pct <= 0 || pct > 100) {
      toast({ title: 'Invalid Input', description: 'Enter a valid promo code and discount % (1–100).', variant: 'destructive' });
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
      toast({ title: 'Promo Code Added', description: `${res.data.code} (${res.data.discountPercent}% OFF) is now active for QR payments.` });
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="h-5 w-5 text-red-500" />
            QR Portal Promo Codes
          </DialogTitle>
          <DialogDescription>
            Create discount coupon codes that walk-in members &amp; new users can apply directly when paying via the Office QR scanner.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreate} className="rounded-xl border bg-muted/20 p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label htmlFor="promo-code-input">Promo Code *</Label>
              <Input
                id="promo-code-input"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                placeholder="e.g. ATLAS20"
              />
            </div>
            <div className="space-y-1">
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
            <div className="space-y-1">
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="promo-expiry-input">Expiry Date &amp; Time (Optional)</Label>
              <Input
                id="promo-expiry-input"
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
              />
            </div>
            <div className="space-y-1">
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

        <div className="space-y-2 pt-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Configured Promo Codes ({promos.length})
          </div>
          {loading ? (
            <div className="py-6 text-center text-sm text-muted-foreground">Loading promo codes...</div>
          ) : promos.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground border rounded-lg">
              No promo codes created yet. Add one above!
            </div>
          ) : (
            <div className="divide-y border rounded-xl overflow-hidden">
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
                <div key={promo.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-card">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold tracking-wide text-foreground">{promo.code}</span>
                      <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30">
                        {promo.discountPercent}% OFF
                      </Badge>
                      {isExpired ? (
                        <Badge variant="destructive" className="text-[10px]">
                          EXPIRED
                        </Badge>
                      ) : (
                        <Badge variant={promo.isActive ? 'default' : 'secondary'} className="text-[10px]">
                          {promo.isActive ? 'ACTIVE' : 'PAUSED'}
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>
                        Used: {promo.usageCount}
                        {promo.maxUses ? ` / ${promo.maxUses}` : ''}
                      </span>
                      {expiryLabel ? (
                        <span className={`inline-flex items-center gap-1 ${isExpired ? 'text-red-400' : ''}`}>
                          <Clock className="h-3 w-3" />
                          {isExpired ? 'Expired:' : 'Expires:'} {expiryLabel}
                        </span>
                      ) : (
                        <span>• No expiry</span>
                      )}
                      {promo.description ? <span>• {promo.description}</span> : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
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
                </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
