import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser, Roles } from '../auth/decorators';
import { Role } from '../generated/prisma/client';
import { NextDueDto } from '../schedule/dto/next-due.dto';
import { CreateMotorcycleDto } from './dto/create-motorcycle.dto';
import { CreateReadingDto } from './dto/create-reading.dto';
import { MotorcycleDto, MotorcycleListItemDto } from './dto/motorcycle.dto';
import { ReadingDto, ReadingListItemDto } from './dto/reading.dto';
import { UpdateMotorcycleDto } from './dto/update-motorcycle.dto';
import { MotorcyclesService } from './motorcycles.service';
import { ReadingsService } from './readings.service';

@ApiTags('motorcycles')
@ApiBearerAuth()
@Roles(Role.OWNER)
@Controller('motorcycles')
export class MotorcyclesController {
  constructor(
    private readonly motorcycles: MotorcyclesService,
    private readonly readings: ReadingsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Lastnikovi motocikli z najnujnejšim posegom' })
  findAll(@CurrentUser() user: AuthUser): Promise<MotorcycleListItemDto[]> {
    return this.motorcycles.findAll(user);
  }

  @Post()
  @ApiOperation({ summary: 'Doda motocikel' })
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateMotorcycleDto,
  ): Promise<MotorcycleDto> {
    return this.motorcycles.create(user, dto);
  }

  @Get(':id')
  @Roles(Role.OWNER, Role.WORKSHOP)
  @ApiOperation({ summary: 'Podrobnosti motocikla' })
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<MotorcycleDto> {
    return this.motorcycles.findOne(user, id);
  }

  @Get(':id/schedule')
  @Roles(Role.OWNER, Role.WORKSHOP)
  @ApiOperation({ summary: 'Naslednji posegi s stanjem, najnujnejši prvi' })
  schedule(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<NextDueDto[]> {
    return this.motorcycles.getSchedule(user, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Uredi motocikel' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateMotorcycleDto,
  ): Promise<MotorcycleDto> {
    return this.motorcycles.update(user, id, dto);
  }

  @Get(':id/readings')
  @ApiOperation({ summary: 'Vpisi števca, najnovejši prvi' })
  findReadings(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<ReadingListItemDto[]> {
    return this.readings.findAll(user, id);
  }

  @Delete(':id/readings/:readingId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Izbriše samostojen vpis števca' })
  removeReading(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('readingId') readingId: string,
  ): Promise<void> {
    return this.readings.remove(user, id, readingId);
  }

  @Post(':id/readings')
  @ApiOperation({ summary: 'Vpiše stanje števca (km in/ali ure motorja)' })
  addReading(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: CreateReadingDto,
  ): Promise<ReadingDto> {
    return this.readings.create(user, id, dto);
  }
}
