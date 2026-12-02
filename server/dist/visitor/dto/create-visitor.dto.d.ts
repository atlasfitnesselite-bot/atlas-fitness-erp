export declare const VISITOR_CALL_STATUSES: readonly ["PENDING", "ANSWERING", "NOT_ANSWERING", "NOT_INTERESTED", "JOINED"];
export declare class CreateVisitorDto {
    name: string;
    phone: string;
    purpose?: string | null;
    entryDate?: string | null;
    preferredDate?: string | null;
    callStatus?: (typeof VISITOR_CALL_STATUSES)[number];
    callNotes?: string | null;
}
