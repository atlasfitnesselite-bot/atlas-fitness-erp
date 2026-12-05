import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Download, ZoomIn, ZoomOut, ImageOff } from 'lucide-react';

export function ImagePreviewDialog({
  open,
  onOpenChange,
  src,
  alt = 'Full image preview',
  title = 'Photo Preview',
  subtitle = '',
}) {
  const [zoomed, setZoomed] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    setZoomed(false);
    setLoadError(false);
  }, [src, open]);

  if (!src) return null;

  const handleDownload = () => {
    try {
      const link = document.createElement('a');
      link.href = src;
      const safeName = String(title || 'photo')
        .trim()
        .replace(/[^a-z0-9_-]+/gi, '_')
        .replace(/^_+|_+$/g, '');
      link.download = `${safeName || 'photo'}.jpg`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      window.open(src, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-w-[95vw] p-3 sm:p-5 bg-card border-border">
        <DialogHeader className="pr-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <DialogTitle className="text-base sm:text-lg font-semibold">
                {title}
              </DialogTitle>
              {subtitle ? (
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {subtitle}
                </DialogDescription>
              ) : (
                <DialogDescription className="sr-only">
                  Full size image preview
                </DialogDescription>
              )}
            </div>
            {!loadError && (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 px-2.5 text-xs gap-1"
                  onClick={() => setZoomed((z) => !z)}
                >
                  {zoomed ? (
                    <>
                      <ZoomOut className="h-3.5 w-3.5" /> Fit
                    </>
                  ) : (
                    <>
                      <ZoomIn className="h-3.5 w-3.5" /> Zoom
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 px-2.5 text-xs gap-1"
                  onClick={handleDownload}
                >
                  <Download className="h-3.5 w-3.5" /> Save
                </Button>
              </div>
            )}
          </div>
        </DialogHeader>

        <div className="mt-1 rounded-lg bg-black/90 border border-border/60 overflow-auto max-h-[78vh] flex items-center justify-center p-2 sm:p-4">
          {loadError ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
              <ImageOff className="h-10 w-10 opacity-50" />
              <p className="text-sm">Unable to load full image</p>
            </div>
          ) : (
            <img
              src={src}
              alt={alt}
              onClick={() => setZoomed((z) => !z)}
              onError={() => setLoadError(true)}
              className={
                zoomed
                  ? 'max-w-none w-auto min-w-[min(85vw,560px)] h-auto object-contain rounded-md cursor-zoom-out transition-all duration-200'
                  : 'max-h-[72vh] w-auto min-h-[240px] max-w-full object-contain rounded-md cursor-zoom-in transition-all duration-200'
              }
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
