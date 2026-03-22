import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Transaction } from './entities/transaction.entity';
import { TransactionType } from './enums/transaction-type.enum';

@Injectable()
export class TransactionsService {
  constructor(private dataSource: DataSource) {}

  async transfer(senderId: string, receiverId: string, amount: number) {
    if (senderId === receiverId) {
      throw new BadRequestException('Cannot transfer to yourself');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const [firstId, secondId] = [senderId, receiverId].sort();

      const firstUser = await queryRunner.manager.findOne(User, {
        where: { id: firstId, isEnabled: true },
        lock: { mode: 'pessimistic_write' },
      });

      const secondUser = await queryRunner.manager.findOne(User, {
        where: { id: secondId, isEnabled: true },
        lock: { mode: 'pessimistic_write' },
      });

      if (!firstUser || !secondUser) {
        throw new NotFoundException('User not found or disabled');
      }

      const sender = firstUser.id === senderId ? firstUser : secondUser;
      const receiver = firstUser.id === receiverId ? firstUser : secondUser;

      if (Number(sender.balance) < Number(amount)) {
        throw new BadRequestException('Insufficient funds');
      }

      sender.balance = Number(
        (Number(sender.balance) - Number(amount)).toFixed(2),
      );
      receiver.balance = Number(
        (Number(receiver.balance) + Number(amount)).toFixed(2),
      );

      await queryRunner.manager.save(User, sender);
      await queryRunner.manager.save(User, receiver);

      const transaction = queryRunner.manager.create(Transaction, {
        senderId: sender.id,
        receiverId: receiver.id,
        amount,
        type: TransactionType.TRANSFER,
      });
      await queryRunner.manager.save(Transaction, transaction);

      await queryRunner.commitTransaction();
      return transaction;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async adminTopUp(receiverId: string, amount: number) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const receiver = await queryRunner.manager.findOne(User, {
        where: { id: receiverId, isEnabled: true },
        lock: { mode: 'pessimistic_write' },
      });

      if (!receiver) {
        throw new NotFoundException('User not found or disabled');
      }

      receiver.balance = Number(
        (Number(receiver.balance) + Number(amount)).toFixed(2),
      );
      await queryRunner.manager.save(User, receiver);

      const transaction = queryRunner.manager.create(Transaction, {
        senderId: null,
        receiverId: receiver.id,
        amount,
        type: TransactionType.TOP_UP,
      });
      await queryRunner.manager.save(Transaction, transaction);

      await queryRunner.commitTransaction();
      return transaction;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async getBalance(userId: string): Promise<number> {
    const user = await this.dataSource.manager.findOne(User, {
      where: { id: userId },
      select: ['balance'],
    });
    if (!user) throw new NotFoundException('User not found');
    return Number(user.balance);
  }

  async getHistory(
    userId: string,
    limit: number = 20,
    offset: number = 0,
  ): Promise<{ data: Transaction[]; total: number }> {
    const [data, total] = await this.dataSource.manager.findAndCount(
      Transaction,
      {
        where: [{ senderId: userId }, { receiverId: userId }],
        relations: ['sender', 'receiver'],
        order: { createdAt: 'DESC' },
        take: limit,
        skip: offset,
      },
    );
    return { data, total };
  }
}
