import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { RegisterDto } from './dto/register.dto';
import {
  JwtPayload,
  LoginResponse,
  UserPayload,
} from '../../../shared/types/auth.interface';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import {
  BCRYPT_SALT_ROUNDS,
  JWT_REFRESH_EXPIRES_IN,
} from './const/auth.constants';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async signUp(dto: RegisterDto): Promise<LoginResponse> {
    const existUser = await this.usersService.findByEmail(dto.email);
    if (existUser) throw new ConflictException('User already exists');

    const hashedPassword = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);
    const user = await this.usersService.create({
      ...dto,
      password: hashedPassword,
    });

    const fullUser = await this.usersService.findById(user.id);
    return this.login(fullUser as UserPayload);
  }

  async validateUser(email: string, pass: string): Promise<User> {
    const dbUser = await this.usersService.findByEmail(email);
    if (!dbUser || !(await bcrypt.compare(pass, dbUser.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return dbUser;
  }

  private getTokens(user: JwtPayload | UserPayload): {
    access_token: string;
    refresh_token: string;
  } {
    const payload = { email: user.email, sub: user.id };
    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.getOrThrow('JWT_REFRESH_SECRET'),
      expiresIn: JWT_REFRESH_EXPIRES_IN,
    });
    return { access_token: accessToken, refresh_token: refreshToken };
  }

  private buildLoginResponse(
    tokens: { access_token: string; refresh_token: string },
    user?: User | UserPayload,
  ): LoginResponse {
    const response: LoginResponse = {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
    };
    if (user) {
      response.user = user as Pick<UserPayload, 'id' | 'email' | 'name'>;
    }
    return response;
  }

  async login(user: JwtPayload | UserPayload): Promise<LoginResponse> {
    const tokens = this.getTokens(user);
    const hashedRefreshToken = await bcrypt.hash(
      tokens.refresh_token,
      BCRYPT_SALT_ROUNDS,
    );
    await this.usersService.updateRefreshToken(user.id, hashedRefreshToken);
    return this.buildLoginResponse(tokens, user as UserPayload);
  }

  async logout(userId: string): Promise<void> {
    await this.usersService.updateRefreshToken(userId, null);
  }

  async refreshTokens(dto: RefreshTokenDto): Promise<LoginResponse> {
    const refreshToken = dto.refreshToken;
    try {
      const payload: { sub: string; email: string } =
        await this.jwtService.verifyAsync(refreshToken, {
          secret: this.configService.getOrThrow('JWT_REFRESH_SECRET'),
        });
      const user = await this.usersService.findByIdWithRefreshToken(
        payload.sub,
      );
      if (!user || !user.refreshToken) {
        throw new UnauthorizedException('Invalid refresh token');
      }
      const refreshMatches = await bcrypt.compare(
        refreshToken,
        user.refreshToken,
      );
      if (!refreshMatches) {
        throw new UnauthorizedException('Invalid refresh token');
      }
      const tokens = this.getTokens({
        id: user.id,
        email: user.email,
      });
      const hashedRefreshToken = await bcrypt.hash(
        tokens.refresh_token,
        BCRYPT_SALT_ROUNDS,
      );
      await this.usersService.updateRefreshToken(user.id, hashedRefreshToken);
      return this.buildLoginResponse(tokens, user);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }
}
