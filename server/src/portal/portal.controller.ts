import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../rbac/guards/roles.guard';
import { Roles } from '../rbac/decorators/roles.decorator';
import { PortalService } from './portal.service';
import {
  CreatePromoCodeDto,
  PortalLookupDto,
  PortalRegisterOrderDto,
  PortalRenewOrderDto,
  PortalValidatePromoDto,
  PortalVerifyPaymentDto,
  UpdatePromoCodeDto,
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

  @Post('validate-promo')
  validatePromo(@Body() dto: PortalValidatePromoDto) {
    return this.portalService.validatePromoForPlan(dto.code, dto.planId);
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

@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('OWNER', 'MANAGER')
@Controller('promo-codes')
export class PromoCodesController {
  constructor(private readonly portalService: PortalService) {}

  @Get()
  list() {
    return this.portalService.listPromoCodes();
  }

  @Post()
  create(@Body() dto: CreatePromoCodeDto) {
    return this.portalService.createPromoCode(dto);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePromoCodeDto) {
    return this.portalService.updatePromoCode(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.portalService.deletePromoCode(id);
  }
}
