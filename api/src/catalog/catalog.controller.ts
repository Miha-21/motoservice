import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CatalogService } from './catalog.service';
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
}
