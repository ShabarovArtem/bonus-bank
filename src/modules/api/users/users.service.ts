import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import { USER_PUBLIC_SELECT, USER_AUTH_SELECT } from './const/user.constants';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const user = this.userRepository.create(createUserDto);
    return this.userRepository.save(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email: email.toLowerCase() },
      select: USER_AUTH_SELECT,
    });
  }

  async findAll(limit: number = 20, offset: number = 0): Promise<{ data: User[], total: number }> {
    const [data, total] = await this.userRepository.findAndCount({
      where: { isEnabled: true },
      select: USER_PUBLIC_SELECT,
      take: limit,
      skip: offset,
    });
    return { data, total };
  }

  async findById(id: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id, isEnabled: true },
      select: USER_PUBLIC_SELECT,
    });
  }

  async findByIdWithRefreshToken(id: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id, isEnabled: true },
      select: {
        ...USER_PUBLIC_SELECT,
        refreshToken: true,
      },
    });
  }

  async updateRefreshToken(
    id: string,
    refreshToken: string | null,
  ): Promise<void> {
    await this.userRepository.update(id, { refreshToken });
  }
}
