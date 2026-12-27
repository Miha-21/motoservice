import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser, Roles } from '../auth/decorators';
import { Role } from '../generated/prisma/client';
import { GrantAccessDto } from './dto/grant-access.dto';
import { WorkshopAccessDto } from './dto/workshop-access.dto';
import { WorkshopAccessService } from './workshop-access.service';

@ApiTags('workshop-access')
@ApiBearerAuth()
@Roles(Role.OWNER)
@Controller('motorcycles/:id/access')
export class WorkshopAccessController {
  constructor(private readonly accesses: WorkshopAccessService) {}

  @Get()
  @ApiOperation({ summary: 'Delavnice z veljavnim dostopom do motocikla' })
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<WorkshopAccessDto[]> {
    return this.accesses.findAll(user, id);
  }

  @Post()
  @ApiOperation({ summary: 'Dodeli ali podaljša dostop delavnici do datuma' })
  grant(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: GrantAccessDto,
  ): Promise<WorkshopAccessDto> {
    return this.accesses.grant(user, id, dto);
  }

  @Delete(':accessId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Prekliče dostop' })
  revoke(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('accessId') accessId: string,
  ): Promise<void> {
    return this.accesses.revoke(user, id, accessId);
  }
}
