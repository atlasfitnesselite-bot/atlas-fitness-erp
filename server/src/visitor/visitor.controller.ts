import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Patch,
  Delete,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { VisitorService } from './visitor.service';
import { CreateVisitorDto } from './dto/create-visitor.dto';
import { UpdateVisitorDto } from './dto/update-visitor.dto';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../rbac/guards/roles.guard';
import { Roles } from '../rbac/decorators/roles.decorator';

@Controller('visitors')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class VisitorController {
  constructor(private readonly visitorService: VisitorService) {}

  @Post()
  @Roles('OWNER', 'MANAGER', 'RECEPTION')
  create(@Body() createVisitorDto: CreateVisitorDto, @Request() req: any) {
    return this.visitorService.create(createVisitorDto, req.user.id);
  }

  @Get()
  @Roles('OWNER', 'MANAGER', 'RECEPTION')
  findAll(
    @Query('status') status?: string,
    @Query('purpose') purpose?: string,
    @Query('search') search?: string,
  ) {
    return this.visitorService.findAll({ status, purpose, search });
  }

  @Get('today')
  @Roles('OWNER', 'MANAGER', 'RECEPTION')
  findToday() {
    return this.visitorService.findToday();
  }

  @Patch(':id')
  @Roles('OWNER', 'MANAGER', 'RECEPTION')
  updatePatch(@Param('id') id: string, @Body() updateVisitorDto: UpdateVisitorDto) {
    return this.visitorService.update(id, updateVisitorDto);
  }

  @Put(':id')
  @Roles('OWNER', 'MANAGER', 'RECEPTION')
  updatePut(@Param('id') id: string, @Body() updateVisitorDto: UpdateVisitorDto) {
    return this.visitorService.update(id, updateVisitorDto);
  }

  @Put(':id/checkout')
  @Roles('OWNER', 'MANAGER', 'RECEPTION')
  checkout(@Param('id') id: string) {
    return this.visitorService.checkout(id);
  }

  @Delete(':id')
  @Roles('OWNER', 'MANAGER', 'RECEPTION')
  remove(@Param('id') id: string) {
    return this.visitorService.remove(id);
  }
}
