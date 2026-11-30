import { BET_OPTIONS } from '@car-casino/slot-engine';
import { IsIn, IsInt, IsString, Length, Matches } from 'class-validator';

export class SpinDto {
  @IsInt()
  @IsIn(BET_OPTIONS as unknown as number[])
  bet!: number;

  /** Генерується клієнтом на кожен оберт; повтор запиту з тим самим ключем не створює нову ставку. */
  @IsString()
  @Length(8, 64)
  @Matches(/^[A-Za-z0-9_-]+$/)
  idempotencyKey!: string;
}
