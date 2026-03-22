import { FindOptionsSelect } from 'typeorm';
import { User } from '../entities/user.entity';

export const USER_PUBLIC_SELECT: FindOptionsSelect<User> = {
  id: true,
  email: true,
  name: true,
  role: true,
  isEnabled: true,
  createdAt: true,
  updatedAt: true,
};

export const USER_AUTH_SELECT: FindOptionsSelect<User> = {
  ...USER_PUBLIC_SELECT,
  password: true,
};
