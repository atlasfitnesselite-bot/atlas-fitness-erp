import React from 'react';
import { Lock, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRevenuePinStore } from '../store/useRevenuePinStore';

export function formatMaskedInr(value, options = {}) {
  const num = Number(value || 0);
  const { decimals = 2 } = options;
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

/**
 * Masks any monetary amount until the session Revenue PIN has been verified.
 * Clicking a masked amount opens the shared Revenue PIN unlock dialog without
 * triggering parent card navigation.
 */
export function ProtectedAmount({
  value,
  decimals = 2,
  prefix = '',
  suffix = '',
  mask = '₹ ••••••',
  showIcon = true,
  iconClassName = 'text-amber-500',
  className = '',
  children,
}) {
  const unlocked = useRevenuePinStore((s) => s.unlocked);
  const openModal = useRevenuePinStore((s) => s.openModal);

  if (unlocked) {
    const formatted =
      children !== undefined && children !== null
        ? children
        : formatMaskedInr(value, { decimals });
    return (
      <span className={className}>
        {prefix}
        {formatted}
        {suffix}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openModal();
      }}
      title="Enter Revenue PIN to view amount"
      className={`inline-flex items-center gap-1.5 font-mono text-current hover:opacity-80 focus:outline-none cursor-pointer group ${className}`}
    >
      <span>
        {prefix}
        {mask}
      </span>
      {showIcon && (
        <Lock className={`h-3.5 w-3.5 shrink-0 group-hover:scale-110 transition-transform ${iconClassName}`} />
      )}
    </button>
  );
}

/**
 * Section/header toggle button to unlock or re-lock all visible amounts.
 */
export function PinAmountsToggle({ className = '' }) {
  const unlocked = useRevenuePinStore((s) => s.unlocked);
  const openModal = useRevenuePinStore((s) => s.openModal);
  const lock = useRevenuePinStore((s) => s.lock);

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (unlocked) {
          lock();
        } else {
          openModal();
        }
      }}
      className={`gap-1.5 ${
        unlocked
          ? 'border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10'
          : 'border-amber-500/40 text-amber-500 hover:bg-amber-500/10'
      } ${className}`}
      title={unlocked ? 'Hide & lock all amounts' : 'Enter PIN to reveal all amounts'}
    >
      {unlocked ? (
        <>
          <EyeOff className="h-3.5 w-3.5" />
          <span>Hide Amounts</span>
        </>
      ) : (
        <>
          <Lock className="h-3.5 w-3.5" />
          <span>Unlock Amounts</span>
        </>
      )}
    </Button>
  );
}

export default ProtectedAmount;
