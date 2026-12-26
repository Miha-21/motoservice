import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshDto {
  @ApiProperty()
  @IsString({ message: 'Žeton za osvežitev je obvezen.' })
  @IsNotEmpty({ message: 'Žeton za osvežitev je obvezen.' })
  refreshToken: string;
}
