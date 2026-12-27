import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser, Roles } from '../auth/decorators';
import { Role } from '../generated/prisma/client';
import { CostsService } from './costs.service';
import { CostsDto, CostsQueryDto } from './dto/costs.dto';

@ApiTags('costs')
@ApiBearerAuth()
@Roles(Role.OWNER)
@Controller('motorcycles/:id/costs')
export class CostsController {
  constructor(private readonly costs: CostsService) {}

  @Get()
  @ApiOperation({ summary: 'Stroški leta po mesecih in vrstah posegov' })
  find(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Query() query: CostsQueryDto,
  ): Promise<CostsDto> {
    return this.costs.find(user, id, query.year);
  }
}
