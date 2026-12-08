import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Lock, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import api from '../lib/api';
import { useAuthStore } from '../store/useAuthStore';
import { useRevenuePinStore } from '../store/useRevenuePinStore';

export default function RevenuePinModalHost() {
  const { toast } = useToast();
  const modalOpen = useRevenuePinStore((s) => s.modalOpen);
  const closeModal = useRevenuePinStore((s) => s.closeModal);
  const markUnlocked = useRevenuePinStore((s) => s.markUnlocked);
  const hasRole = useAuthStore((s) => s.hasRole);

  const canChangePin = hasRole('OWNER') || hasRole('MANAGER');

  const [pinMode, setPinMode] = useState('VERIFY'); // VERIFY | CHANGE
  const [pinInput, setPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!modalOpen) {
      setPinMode('VERIFY');
      setPinInput('');
      setNewPinInput('');
      setErrorMsg('');
    }
  }, [modalOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pinInput.trim()) {
      setErrorMsg('Please enter your PIN.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      if (pinMode === 'CHANGE') {
        await api.post('/api/billing/change-pin', {
          currentPin: pinInput,
          newPin: newPinInput,
        });
        toast({ title: 'PIN Updated', description: 'Revenue PIN updated successfully.' });
        setPinMode('VERIFY');
        setPinInput('');
        setNewPinInput('');
      } else {
        await api.post('/api/billing/verify-pin', { pin: pinInput });
        toast({ title: 'Unlocked', description: 'Payment & total amounts unlocked for this session.' });
        setPinInput('');
        markUnlocked();
      }
    } catch (error) {
      const rawMsg = error.response?.data?.message || 'Incorrect PIN. Please try again.';
      const msg = Array.isArray(rawMsg) ? rawMsg.join(', ') : rawMsg;
      setErrorMsg(msg);
      toast({ title: 'Invalid PIN', description: msg, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={modalOpen} onOpenChange={(open) => !open && closeModal()}>
      <DialogContent className="sm:max-w-sm" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {pinMode === 'CHANGE' ? (
              <KeyRound className="h-4 w-4 text-amber-500" />
            ) : (
              <Lock className="h-4 w-4 text-amber-500" />
            )}
            {pinMode === 'CHANGE' ? 'Change Revenue PIN' : 'Enter PIN to View Amounts'}
          </DialogTitle>
          <DialogDescription>
            {pinMode === 'CHANGE'
              ? 'Update the PIN used to protect payment and revenue figures.'
              : 'Enter your Revenue PIN to unlock payment amounts and totals across this session.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <Label htmlFor="global-pin-input">
              {pinMode === 'CHANGE' ? 'Current PIN' : 'Enter Revenue PIN'}
            </Label>
              <Input
                id="global-pin-input"
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                required
                placeholder="4-digit PIN (••••)"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
              />
          </div>

          {pinMode === 'CHANGE' && (
            <div className="space-y-1.5">
                <Label htmlFor="global-new-pin-input">New 4-Digit PIN</Label>
                <Input
                  id="global-new-pin-input"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  minLength={4}
                  required
                  placeholder="••••"
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                />
            </div>
          )}

          {errorMsg && (
            <p className="text-xs font-medium text-red-500">{errorMsg}</p>
          )}

          <div className="flex flex-col gap-2">
            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-red-600 hover:bg-red-700 text-white gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : pinMode === 'CHANGE' ? (
                'Update PIN'
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Unlock &amp; View Amounts
                </>
              )}
            </Button>

            {canChangePin && (
              <Button
                type="button"
                variant="link"
                size="sm"
                className="text-xs text-muted-foreground"
                onClick={() => {
                  setPinMode((m) => (m === 'CHANGE' ? 'VERIFY' : 'CHANGE'));
                  setPinInput('');
                  setNewPinInput('');
                  setErrorMsg('');
                }}
              >
                {pinMode === 'CHANGE' ? 'Back to Unlock' : 'Change PIN'}
              </Button>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
