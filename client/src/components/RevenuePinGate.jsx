import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Lock, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import api from '../lib/api';
import { useAuthStore } from '../store/useAuthStore';

/**
 * Reusable Revenue PIN gate for sensitive financial reports.
 * Mounts children only after `/api/billing/verify-pin` succeeds.
 */
export default function RevenuePinGate({
  title = 'Protected Report',
  subtitle = 'Enter your Revenue PIN to unlock and view financial details.',
  children,
}) {
  const { toast } = useToast();
  const hasRole = useAuthStore((s) => s.hasRole);
  const canChangePin = hasRole('OWNER') || hasRole('MANAGER');
  const [unlocked, setUnlocked] = useState(false);
  const [pinMode, setPinMode] = useState('VERIFY'); // VERIFY | CHANGE
  const [pinInput, setPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const lock = () => {
    setUnlocked(false);
    setPinInput('');
    setNewPinInput('');
    setErrorMsg('');
    setPinMode('VERIFY');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pinInput.trim()) {
      setErrorMsg('Please enter your PIN.');
      toast({ title: 'PIN Required', description: 'Please enter your PIN', variant: 'destructive' });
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
        toast({ title: 'PIN Updated', description: 'PIN updated successfully. Use your new PIN to unlock.' });
        setPinMode('VERIFY');
        setPinInput('');
        setNewPinInput('');
      } else {
        await api.post('/api/billing/verify-pin', { pin: pinInput });
        setPinInput('');
        setUnlocked(true);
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

  if (unlocked) {
    return typeof children === 'function' ? children({ lock }) : children;
  }

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-border shadow-xl bg-card">
        <CardHeader className="text-center space-y-2 pb-4">
          <div className="mx-auto h-12 w-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500 mb-1">
            {pinMode === 'CHANGE' ? (
              <KeyRound className="h-6 w-6" />
            ) : (
              <Lock className="h-6 w-6" />
            )}
          </div>
          <CardTitle className="text-xl">
            {pinMode === 'CHANGE' ? 'Change Revenue PIN' : `${title} Locked`}
          </CardTitle>
          <CardDescription>{subtitle}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="report-pin-input">
                {pinMode === 'CHANGE' ? 'Current PIN' : 'Enter Revenue PIN'}
              </Label>
              <Input
                id="report-pin-input"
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
                <Label htmlFor="report-new-pin-input">New 4-Digit PIN</Label>
                <Input
                  id="report-new-pin-input"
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
                  Unlock &amp; View {title}
                </>
              )}
            </Button>

            {canChangePin && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  className="text-xs text-muted-foreground hover:text-foreground underline"
                  onClick={() => {
                    setPinMode((m) => (m === 'CHANGE' ? 'VERIFY' : 'CHANGE'));
                    setPinInput('');
                    setNewPinInput('');
                  }}
                >
                  {pinMode === 'CHANGE' ? 'Back to Unlock' : 'Change Revenue PIN'}
                </button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
