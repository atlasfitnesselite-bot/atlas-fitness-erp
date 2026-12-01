export declare class PdfService {
    private resolveFontPaths;
    private computeAmounts;
    private resolveDescriptionAndPeriod;
    generateInvoicePdf(invoice: any, companySettings?: any): Promise<Buffer>;
}
