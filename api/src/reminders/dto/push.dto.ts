import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDefined,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

/**
 * Zaledje na ta naslov pošilja zahteve, zato dovoli samo znane ponudnike
 * obvestil (Chrome, Firefox, Edge, Safari) in ne poljubnega strežnika.
 */
const PUSH_SERVICE =
  /^https:\/\/(fcm\.googleapis\.com|([\w-]+\.)+(push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com))\/[^\s]+$/;

const INVALID = { message: 'Naročnina na obvestila ni veljavna.' };

export class PushKeysDto {
  @ApiProperty()
  @IsString(INVALID)
  @Matches(/^[\w-]{87}=?$/, INVALID)
  p256dh: string;

  @ApiProperty()
  @IsString(INVALID)
  @Matches(/^[\w-]{22}(==)?$/, INVALID)
  auth: string;
}

export class PushSubscriptionDto {
  @ApiProperty({ example: 'https://fcm.googleapis.com/fcm/send/…' })
  @IsString(INVALID)
  @MaxLength(1000, INVALID)
  @Matches(PUSH_SERVICE, INVALID)
  endpoint: string;

  @ApiProperty()
  @IsDefined(INVALID)
  @ValidateNested()
  @Type(() => PushKeysDto)
  keys: PushKeysDto;
}

export class PushKeyDto {
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Javni ključ VAPID; `null`, če so obvestila izklopljena.',
  })
  publicKey: string | null;
}
