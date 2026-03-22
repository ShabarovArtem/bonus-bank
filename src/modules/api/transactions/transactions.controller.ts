import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { TransferDto } from './dto/transfer.dto';
import { TopUpDto } from './dto/top-up.dto';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../../../shared/guards/roles.guard';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { Role } from '../../../shared/enums/role.enum';
import { GetCurrentUser } from '../../../shared/decorators/get-current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('transactions')
@UseInterceptors(ClassSerializerInterceptor)
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post('transfer')
  transfer(@GetCurrentUser() user: User, @Body() dto: TransferDto) {
    return this.transactionsService.transfer(
      user.id,
      dto.receiverId,
      dto.amount,
    );
  }

  @Get('balance')
  getBalance(@GetCurrentUser() user: User) {
    return this.transactionsService.getBalance(user.id);
  }

  @Post('top-up')
  @Roles(Role.Admin)
  topUp(@Body() dto: TopUpDto) {
    return this.transactionsService.adminTopUp(dto.receiverId, dto.amount);
  }

  @Get('history')
  getHistory(
    @GetCurrentUser() user: User,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const parsedLimit = limit ? parseInt(limit, 10) : 20;
    const parsedOffset = offset ? parseInt(offset, 10) : 0;
    return this.transactionsService.getHistory(
      user.id,
      parsedLimit,
      parsedOffset,
    );
  }
}
