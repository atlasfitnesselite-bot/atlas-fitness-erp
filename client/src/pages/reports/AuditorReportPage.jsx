import React from 'react';
import AuditorReportSection from './AuditorReportSection';

export default function AuditorReportPage() {
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
          CA Auditor &amp; Tax Reports (GST / IT)
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Generate and download Monthly GST (GSTR-1/GSTR-3B) and Yearly Income Tax (Apr–Mar Financial Year) statements in Word (.docx), PDF, or Excel/CSV format.
        </p>
      </div>
      <AuditorReportSection />
    </div>
  );
}
