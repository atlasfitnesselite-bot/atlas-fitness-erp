let razorpayLoaderPromise = null;

/**
 * Dynamically loads Razorpay Checkout SDK once when needed.
 */
export function loadRazorpayScript() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (razorpayLoaderPromise) return razorpayLoaderPromise;

  razorpayLoaderPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener('error', () => {
        razorpayLoaderPromise = null;
        resolve(false);
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      razorpayLoaderPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return razorpayLoaderPromise;
}

/**
 * Initiates an online Razorpay payment for a pending/partial invoice
 * and verifies the payment signature on completion.
 */
export async function initiateInvoiceRazorpayPayment({
  invoice,
  api,
  onSuccess,
  onError,
  onMissingKeys,
}) {
  try {
    const [sdkReady, orderRes] = await Promise.all([
      loadRazorpayScript(),
      api.post('/api/billing/razorpay/create', { invoiceId: invoice.id }),
    ]);

    if (!sdkReady || !window.Razorpay) {
      throw new Error('Could not load Razorpay Checkout SDK. Check internet connection.');
    }

    const data = orderRes.data;
    const memberName = invoice.member
      ? `${invoice.member.firstName || ''} ${invoice.member.lastName && invoice.member.lastName !== '-' ? invoice.member.lastName : ''}`.trim()
      : '';
    const rawContact = String(invoice.member?.mobile || invoice.member?.altMobile || '');
    const cleanContact = rawContact.startsWith('LEGACY-') ? '' : rawContact.replace(/\D/g, '').slice(-10);

    const options = {
      key: data.key,
      amount: data.order.amount,
      currency: data.order.currency || 'INR',
      name: 'ATLAS',
      description: `Invoice ${invoice.invoiceNumber || ''}`.trim(),
      order_id: data.order.id,
      prefill: {
        name: memberName || undefined,
        email: invoice.member?.email || undefined,
        contact: cleanContact || undefined,
      },
      theme: { color: '#dc2626' },
      handler: async (response) => {
        try {
          const verifyRes = await api.post('/api/billing/razorpay/verify', {
            invoiceId: invoice.id,
            ...response,
          });
          onSuccess?.(verifyRes.data);
        } catch (err) {
          onError?.(err.response?.data?.message || err.message || 'Payment verification failed');
        }
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', (resp) => {
      onError?.(resp?.error?.description || 'Online payment failed or cancelled');
    });
    rzp.open();
  } catch (error) {
    const msg = error.response?.data?.message || error.message || 'Could not initiate online payment';
    if (/not configured/i.test(String(msg)) && onMissingKeys) {
      onMissingKeys(invoice, msg);
      return;
    }
    onError?.(msg);
  }
}
