import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser, Roles } from '../auth/decorators';
import { Role } from '../generated/prisma/client';
import { PushKeyDto, PushSubscriptionDto } from './dto/push.dto';
import { PushSender } from './push-sender';
import { RemindersService } from './reminders.service';

@ApiTags('push')
@ApiBearerAuth()
@Roles(Role.OWNER)
@Controller('push')
export class PushController {
  constructor(
    private readonly sender: PushSender,
    private readonly reminders: RemindersService,
  ) {}

  @Get('key')
  @ApiOperation({ summary: 'Javni ključ za naročnino na obvestila' })
  key(): PushKeyDto {
    return { publicKey: this.sender.publicKey };
  }

  @Post('subscriptions')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Naroči brskalnik na opomnike',
    description:
      'Odjavi se brskalnik sam, zaledje naročnino izbriše ob naslednjem pošiljanju.',
  })
  subscribe(
    @CurrentUser() user: AuthUser,
    @Body() dto: PushSubscriptionDto,
  ): Promise<void> {
    return this.reminders.subscribe(user, dto);
  }
}
