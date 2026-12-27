import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators';
import { Role } from '../generated/prisma/client';
import { CatalogService } from './catalog.service';
import { SaveServiceTypeDto } from './dto/save-service-type.dto';
import { ServiceTypeDto } from './dto/service-type.dto';

@ApiTags('catalog')
@ApiBearerAuth()
@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('service-types')
  @ApiOperation({ summary: 'Vrste posegov s priporočenimi intervali' })
  serviceTypes(): Promise<ServiceTypeDto[]> {
    return this.catalog.findServiceTypes();
  }

  @Post('service-types')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Doda vrsto posega' })
  create(@Body() dto: SaveServiceTypeDto): Promise<ServiceTypeDto> {
    return this.catalog.createServiceType(dto);
  }

  @Put('service-types/:id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Zamenja podatke vrste posega' })
  update(
    @Param('id') id: string,
    @Body() dto: SaveServiceTypeDto,
  ): Promise<ServiceTypeDto> {
    return this.catalog.updateServiceType(id, dto);
  }
}
