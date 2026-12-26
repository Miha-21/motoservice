import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { DueStatus, NextDue } from '../next-due';

export class NextDueDto implements NextDue {
  @ApiProperty({ example: 'chain' })
  serviceTypeId: string;

  @ApiProperty({ example: 'Čiščenje in mazanje verige' })
  name: string;

  @ApiProperty({ enum: ['OK', 'SOON', 'OVERDUE'] })
  status: DueStatus;

  @ApiProperty({
    example: 0.3,
    description: 'Najmanjši preostali delež intervala, negativen = čez rok.',
  })
  worst: number;

  @ApiPropertyOptional({ example: 180, description: 'Negativno = čez rok.' })
  remainingKm?: number;

  @ApiPropertyOptional({ description: 'Negativno = čez rok.' })
  remainingHours?: number;

  @ApiPropertyOptional({ description: 'Negativno = čez rok.' })
  remainingDays?: number;

  @ApiPropertyOptional({ example: 23660 })
  dueKm?: number;

  @ApiPropertyOptional()
  dueHours?: number;

  @ApiPropertyOptional({ example: '2027-09-12' })
  dueDate?: string;
}
