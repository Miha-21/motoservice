import { ApiProperty } from '@nestjs/swagger';

export class AccessTokenDto {
  @ApiProperty({ description: 'Velja 15 minut.' })
  accessToken: string;
}

export class TokensDto extends AccessTokenDto {
  @ApiProperty({ description: 'Velja 7 dni.' })
  refreshToken: string;
}
