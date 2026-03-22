import { IsUUID, IsNumber, IsPositive } from 'class-validator';

export class TopUpDto {
  @IsUUID()
  receiverId: string;

  @IsNumber()
  @IsPositive()
  amount: number;
}
