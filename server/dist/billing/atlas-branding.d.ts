export declare const ATLAS_DEFAULT_BRANDING: {
    companyName: string;
    address: string;
    addressLine1: string;
    addressLine2: string;
    companyContact: string;
    email: string;
    gstNumber: string;
    hsnCode: string;
};
export declare const ATLAS_GYM_RULES: {
    n: string;
    label: string;
    text: string;
}[];
export declare const ATLAS_FULL_REGULATIONS: {
    title: string;
    subtitle: string;
    tagline: string;
    rules: {
        n: string;
        label: string;
        text: string;
    }[];
    importantNoticeTitle: string;
    importantNoticeParagraphs: string[];
    acknowledgementTitle: string;
    acknowledgementText: string;
};
export declare function resolveCompanyBranding(companySettings?: any): {
    companyName: string;
    address: string;
    companyContact: string;
    email: string;
    gstNumber: string;
    hsnCode: string;
};
export declare function resolveAssetFile(filename: string, uploadedRelativePath?: string | null): string | undefined;
export declare function formatInrCurrency(amount: number): string;
export declare function formatInvoiceDate(dateVal: string | Date | null | undefined): string;
export declare function numberToWords(rawNum: number): string;
