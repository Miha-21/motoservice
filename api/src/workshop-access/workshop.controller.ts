import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser, Roles } from '../auth/decorators';
import { Role } from '../generated/prisma/client';
import { WorkshopMotorcycleDto } from './dto/workshop-access.dto';
import { WorkshopAccessService } from './workshop-access.service';

@ApiTags('workshop-access')
@ApiBearerAuth()
@Roles(Role.WORKSHOP)
@Controller('workshop/motorcycles')
export class WorkshopController {
  constructor(private readonly accesses: WorkshopAccessService) {}

  @Get()
  @ApiOperation({ summary: 'Motocikli, do katerih ima delavnica dostop' })
  findMotorcycles(
    @CurrentUser() user: AuthUser,
  ): Promise<WorkshopMotorcycleDto[]> {
    return this.accesses.findMotorcycles(user);
  }
}
