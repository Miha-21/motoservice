import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser, Roles } from '../auth/decorators';
import { Role } from '../generated/prisma/client';
import { CreateServiceDto } from './dto/create-service.dto';
import { ServiceDto } from './dto/service.dto';
import { ServicesService } from './services.service';

@ApiTags('services')
@ApiBearerAuth()
@Roles(Role.OWNER, Role.WORKSHOP)
@Controller('motorcycles/:id/services')
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get()
  @ApiOperation({ summary: 'Zgodovina servisov, najnovejši prvi' })
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<ServiceDto[]> {
    return this.services.findAll(user, id);
  }

  @Post()
  @ApiOperation({
    summary: 'Vpiše servis s postavkami in hkrati stanje števca',
  })
  create(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: CreateServiceDto,
  ): Promise<ServiceDto> {
    return this.services.create(user, id, dto);
  }
}
