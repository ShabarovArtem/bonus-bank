import { Role } from '../enums/role.enum';
import { User } from '../../modules/api/users/entities/user.entity';

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user?: Pick<UserPayload, 'id' | 'email' | 'name'>;
}

export interface JwtPayload {
  id: string;
  email: string;
}

export interface UserPayload extends JwtPayload {
  name: string;
  isEnabled: boolean;
  role?: Role;
  createdAt: Date;
  updatedAt: Date;
}
export type SafeUser = Omit<User, 'password' | 'refreshToken'>;
