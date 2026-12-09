import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { QrCode, Download, Printer, Copy, Check } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export default function OfficeQrDialog({ open, onOpenChange }) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const portalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/portal`
      : 'https://atlasadmin.in/portal';

  useEffect(() => {
    if (!open) return;
    QRCode.toDataURL(portalUrl, {
      width: 480,
      margin: 2,
      color: { dark: '#111111', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [open, portalUrl]);

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = 'Atlas_Fitness_Elite_Office_QR.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handlePrintPoster = () => {
    if (!qrDataUrl) return;
    const w = window.open('', '_blank', 'width=720,height=920');
    if (!w) return;
    w.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>Atlas Fitness Elite — Office QR Poster</title>
  <style>
    @page { size: A4 portrait; margin: 16mm; }
    body { font-family: 'Segoe UI', Arial, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 92vh; margin: 0; background: #fff; color: #111; }
    .poster { border: 3px solid #c0001a; border-radius: 20px; padding: 36px 40px; text-align: center; max-width: 480px; width: 100%; }
    .brand { font-size: 28px; font-weight: 900; letter-spacing: 1px; margin-bottom: 4px; }
    .brand span { color: #c0001a; }
    .sub { font-size: 14px; color: #555; margin-bottom: 24px; font-weight: 600; }
    .qr-wrap { display: inline-block; padding: 16px; border: 2px solid #e5e7eb; border-radius: 16px; background: #fff; }
    .qr-wrap img { width: 290px; height: 290px; display: block; }
    .cta { margin-top: 22px; font-size: 20px; font-weight: 800; color: #c0001a; }
    .steps { margin-top: 10px; font-size: 13px; color: #444; line-height: 1.6; }
    .url { margin-top: 16px; font-size: 11px; color: #777; font-family: monospace; }
  </style>
</head>
<body>
  <div class="poster">
    <div class="brand">ATLAS <span>FITNESS ELITE</span></div>
    <div class="sub">SELF-SERVICE MEMBERSHIP &amp; RENEWAL PORTAL</div>
    <div class="qr-wrap"><img src="${qrDataUrl}" alt="Atlas QR Code" /></div>
    <div class="cta">SCAN TO RENEW OR JOIN NOW</div>
    <div class="steps">
      1. Scan this QR with your phone camera<br/>
      2. Enter your Email ID or Mobile Number<br/>
      3. Renew your plan or register &amp; pay online via Razorpay
    </div>
    <div class="url">${portalUrl}</div>
  </div>
</body>
</html>`);
    w.document.close();
    w.focus();
    setTimeout(() => {
      w.print();
      w.close();
    }, 250);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-red-500" />
            Office Self-Service QR Code
          </DialogTitle>
          <DialogDescription>
            Display this QR at your reception desk. Members &amp; new walk-ins can scan it to check details, register, or renew &amp; pay online.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center space-y-4 py-2">
          <div className="bg-white p-4 rounded-2xl border shadow-sm">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="Office QR Code" className="w-56 h-56 object-contain" />
            ) : (
              <div className="w-56 h-56 flex items-center justify-center text-xs text-muted-foreground">
                Generating QR...
              </div>
            )}
          </div>
          <div className="w-full flex items-center gap-2 bg-muted/40 border rounded-lg px-3 py-2 text-xs">
            <span className="truncate flex-1 font-mono text-muted-foreground">{portalUrl}</span>
            <Button type="button" variant="ghost" size="sm" className="h-7 px-2" onClick={handleCopy}>
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2 w-full">
            <Button type="button" variant="outline" onClick={handleDownload} className="gap-1.5">
              <Download className="h-4 w-4" /> Download PNG
            </Button>
            <Button type="button" onClick={handlePrintPoster} className="gap-1.5 bg-red-600 hover:bg-red-700 text-white">
              <Printer className="h-4 w-4" /> Print Poster
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
