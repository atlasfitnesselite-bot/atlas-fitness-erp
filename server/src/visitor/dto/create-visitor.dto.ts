import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export const VISITOR_CALL_STATUSES = [
  'PENDING',
  'ANSWERING',
  'NOT_ANSWERING',
  'NOT_INTERESTED',
  'JOINED',
] as const;

export class CreateVisitorDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  phone: string;

  @IsOptional()
  @IsString()
  purpose?: string | null;

  @IsOptional()
  @IsString()
  entryDate?: string | null;

  @IsOptional()
  @IsString()
  preferredDate?: string | null;

  @IsOptional()
  @IsIn(VISITOR_CALL_STATUSES)
  callStatus?: (typeof VISITOR_CALL_STATUSES)[number];

  @IsOptional()
  @IsString()
  callNotes?: string | null;
}
