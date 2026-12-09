import { Body, Controller, Get, Post } from '@nestjs/common';
import { PortalService } from './portal.service';
import {
  PortalLookupDto,
  PortalRegisterOrderDto,
  PortalRenewOrderDto,
  PortalVerifyPaymentDto,
} from './portal.dto';

@Controller('public-portal')
export class PortalController {
  constructor(private readonly portalService: PortalService) {}

  @Get('bootstrap')
  bootstrap() {
    return this.portalService.getPublicBootstrap();
  }

  @Post('lookup')
  lookup(@Body() dto: PortalLookupDto) {
    return this.portalService.lookupMember(dto.query);
  }

  @Post('renew-order')
  renewOrder(@Body() dto: PortalRenewOrderDto) {
    return this.portalService.createRenewOrder(dto);
  }

  @Post('register-order')
  registerOrder(@Body() dto: PortalRegisterOrderDto) {
    return this.portalService.createRegisterOrder(dto);
  }

  @Post('verify-payment')
  verifyPayment(@Body() dto: PortalVerifyPaymentDto) {
    return this.portalService.verifyAndCompletePayment(dto);
  }
}
