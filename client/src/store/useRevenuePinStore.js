import { create } from 'zustand';

/**
 * Memory-only store controlling visibility of all payment, revenue, and salary amounts.
 * Intentionally NOT persisted to localStorage/sessionStorage so refreshing, closing,
 * or logging out immediately re-locks all financial figures.
 */
export const useRevenuePinStore = create((set, get) => ({
  unlocked: false,
  modalOpen: false,
  pendingCallback: null,

  openModal: (onSuccess) =>
    set({
      modalOpen: true,
      pendingCallback: typeof onSuccess === 'function' ? onSuccess : null,
    }),

  closeModal: () => set({ modalOpen: false, pendingCallback: null }),

  markUnlocked: () => {
    const cb = get().pendingCallback;
    set({ unlocked: true, modalOpen: false, pendingCallback: null });
    if (cb) {
      try {
        cb();
      } catch {
        // ignore callback errors
      }
    }
  },

  lock: () => set({ unlocked: false, modalOpen: false, pendingCallback: null }),
}));
