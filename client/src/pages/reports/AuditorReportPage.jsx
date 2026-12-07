import React from 'react';
import { Button } from '@/components/ui/button';
import { Lock } from 'lucide-react';
import RevenuePinGate from '../../components/RevenuePinGate';
import AuditorReportSection from './AuditorReportSection';

export default function AuditorReportPage() {
  return (
    <RevenuePinGate
      title="CA Auditor & Tax Reports"
      subtitle="Enter your Revenue PIN to unlock GST/IT statements, invoice ledgers, and downloads."
    >
      {({ lock }) => (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
                CA Auditor &amp; Tax Reports (GST / IT)
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Generate and download Monthly GST (GSTR-1/GSTR-3B) and Yearly Income Tax (Apr–Mar Financial Year) statements in Word (.docx), PDF, or Excel/CSV format.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={lock} className="gap-1.5 self-start sm:self-auto">
              <Lock className="h-3.5 w-3.5" /> Lock Report
            </Button>
          </div>
          <AuditorReportSection />
        </div>
      )}
    </RevenuePinGate>
  );
}
