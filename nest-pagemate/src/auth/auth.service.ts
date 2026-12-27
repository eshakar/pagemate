import { HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { compare, hash } from 'bcrypt';
import { type Model, Types } from 'mongoose';
import type { EnvironmentVariables } from '../config/env.validation';
import type { UserDocument } from '../users/user.schema';
import { UsersService } from '../users/users.service';
import type { LoginDto, RegisterDto } from './auth.dto';
import { AuthSession } from './auth-session.schema';
import { LoginAttempts } from './login-attempts.schema';

export const ACCESS_TOKEN_SECONDS = 15 * 60;
export const REFRESH_TOKEN_SECONDS = 30 * 24 * 60 * 60;

/** OWASP's minimum. Each extra round doubles login time, which small servers feel. */
const BCRYPT_ROUNDS = 10;

const LOGIN_ATTEMPTS = 10;
const LOGIN_WINDOW_MINUTES = 15;

type AccessPayload = { sub: string };
type RefreshPayload = { sub: string; sid: string };

export type Tokens = { accessToken: string; refreshToken: string };

@Injectable()
export class AuthService {
  /** Compared against when the email is unknown, so both failures take equally long. */
  private readonly dummyHash = hash('no-such-user', BCRYPT_ROUNDS);

  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<EnvironmentVariables, true>,
    @InjectModel(AuthSession.name) private readonly sessions: Model<AuthSession>,
    @InjectModel(LoginAttempts.name) private readonly loginAttempts: Model<LoginAttempts>,
  ) {}

  async register({ password, ...profile }: RegisterDto): Promise<UserDocument> {
    return this.users.create({ ...profile, passwordHash: await hash(password, BCRYPT_ROUNDS) });
  }

  async validateCredentials({ email, password }: LoginDto): Promise<UserDocument> {
    await this.countLoginAttempt(email);
    const user = await this.users.findByEmailWithPassword(email);
    const matches = await compare(password, user?.passwordHash ?? (await this.dummyHash));
    if (!user || !matches) throw new UnauthorizedException('Wrong email or password');
    await this.loginAttempts.deleteOne({ _id: email });
    return user;
  }

  /**
   * Counted in the database, because several API processes can run at once, and before the
   * password is checked, so that simultaneous guesses count too. Counted per email address:
   * all visitors share the IP address of the web app.
   */
  private async countLoginAttempt(email: string): Promise<void> {
    const now = new Date();
    const windowEnd = new Date(now.getTime() + LOGIN_WINDOW_MINUTES * 60 * 1000);
    const isOpen = { $gt: ['$expiresAt', now] };
    const { count } = await this.loginAttempts.findOneAndUpdate(
      { _id: email },
      [
        {
          $set: {
            count: { $cond: [isOpen, { $add: ['$count', 1] }, 1] },
            expiresAt: { $cond: [isOpen, '$expiresAt', windowEnd] },
          },
        },
      ],
      { upsert: true, returnDocument: 'after', updatePipeline: true },
    );
    if (count > LOGIN_ATTEMPTS) {
      throw new HttpException(
        `Too many login attempts. Try again in ${LOGIN_WINDOW_MINUTES} minutes.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  async startSession(userId: string): Promise<Tokens> {
    const session = await this.sessions.create({
      userId: new Types.ObjectId(userId),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_SECONDS * 1000),
    });
    const payload: RefreshPayload = { sub: userId, sid: session.id };

    return {
      accessToken: await this.signAccessToken(userId),
      refreshToken: await this.jwt.signAsync(payload, {
        secret: this.refreshSecret,
        expiresIn: REFRESH_TOKEN_SECONDS,
      }),
    };
  }

  /** Returns a new access token, or throws 401 if the session was ended or has expired. */
  async refresh(refreshToken: string | undefined): Promise<string> {
    const payload = await this.verifyRefreshToken(refreshToken);
    if (!payload || !(await this.sessions.exists({ _id: payload.sid, userId: payload.sub }))) {
      throw new UnauthorizedException('Session expired');
    }
    return this.signAccessToken(payload.sub);
  }

  async endSession(refreshToken: string | undefined): Promise<void> {
    const payload = await this.verifyRefreshToken(refreshToken);
    if (payload) await this.sessions.deleteOne({ _id: payload.sid });
  }

  /** Returns the user id, or null if the token is missing, forged or expired. */
  async verifyAccessToken(token: string | undefined): Promise<string | null> {
    const payload = await this.verify<AccessPayload>(token, this.accessSecret);
    return payload?.sub ?? null;
  }

  private verifyRefreshToken(token: string | undefined): Promise<RefreshPayload | null> {
    return this.verify<RefreshPayload>(token, this.refreshSecret);
  }

  private async verify<T extends object>(
    token: string | undefined,
    secret: string,
  ): Promise<T | null> {
    if (!token) return null;
    try {
      return await this.jwt.verifyAsync<T>(token, { secret, algorithms: ['HS256'] });
    } catch {
      return null;
    }
  }

  private signAccessToken(userId: string): Promise<string> {
    const payload: AccessPayload = { sub: userId };
    return this.jwt.signAsync(payload, {
      secret: this.accessSecret,
      expiresIn: ACCESS_TOKEN_SECONDS,
    });
  }

  private get accessSecret(): string {
    return this.config.get('JWT_ACCESS_SECRET', { infer: true });
  }

  private get refreshSecret(): string {
    return this.config.get('JWT_REFRESH_SECRET', { infer: true });
  }
}
