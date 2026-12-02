import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class RenewSubscriptionDto {
  @IsNotEmpty()
  @IsString()
  memberId: string;

  @IsNotEmpty()
  @IsString()
  planId: string;

  @IsOptional()
  @IsIn(['EXTEND_EXPIRY', 'IMMEDIATE_CHANGE', 'CUSTOM_DATE'])
  mode?: 'EXTEND_EXPIRY' | 'IMMEDIATE_CHANGE' | 'CUSTOM_DATE';

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  customDurationMonths?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  amount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discount?: number;

  @IsOptional()
  @IsIn(['AMOUNT', 'PERCENTAGE'])
  discountType?: 'AMOUNT' | 'PERCENTAGE';

  @IsOptional()
  @IsNumber()
  @Min(0)
  gstRate?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  lateFee?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  paidAmount?: number;

  @IsOptional()
  @IsIn(['PAID', 'PENDING', 'PARTIAL'])
  paymentStatus?: 'PAID' | 'PENDING' | 'PARTIAL';

  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @IsOptional()
  @IsString()
  transactionReference?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsBoolean()
  createInvoice?: boolean;

  @IsOptional()
  @IsBoolean()
  sendEmail?: boolean;

  @IsOptional()
  @IsString()
  trainerId?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  commissionPercentage?: number;
}
