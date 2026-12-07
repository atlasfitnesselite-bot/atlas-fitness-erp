import { IsBoolean, IsEmail, IsOptional } from 'class-validator';

export class SendInvoiceEmailDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsBoolean()
  saveToMember?: boolean;
}
