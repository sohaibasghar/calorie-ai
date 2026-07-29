import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { AuthService } from './auth.service';
import {
  GoogleSignInDto,
  LoginDto,
  LogoutDto,
  RefreshDto,
  RegisterDto,
  ResetDto,
  ResetRequestDto,
  SessionResponseDto,
  TokensResponseDto,
} from './dto/auth.dto';
import { PasswordResetService } from './password-reset.service';
import { SessionService } from './session.service';

/**
 * Per-route throttles (FR-030). Tighter than the global default because these are
 * the abuse surface: unauthenticated, and each one either creates state or checks
 * a credential.
 */
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
    private readonly resets: PasswordResetService,
  ) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Create an account with an email and password' })
  @ApiResponse({ status: 201, type: SessionResponseDto })
  async register(@Body() body: RegisterDto): Promise<SessionResponseDto> {
    return this.auth.register(body.email, body.password);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Sign in with an email and password' })
  @ApiResponse({ status: 200, type: SessionResponseDto })
  async login(@Body() body: LoginDto): Promise<SessionResponseDto> {
    return this.auth.login(body.email, body.password);
  }

  /**
   * 200 for an existing account, 201 when one was created — so the app can tell
   * a first sign-in from a return without a second request.
   */
  @Post('google')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Sign in with a Google ID token' })
  @ApiResponse({ status: 200, type: SessionResponseDto })
  @ApiResponse({ status: 409, description: 'identity_route_conflict' })
  async google(@Body() body: GoogleSignInDto): Promise<SessionResponseDto> {
    const { session } = await this.auth.signInWithGoogle(body.idToken);
    return session;
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: 'Exchange a refresh token for a new pair' })
  @ApiResponse({ status: 200, type: TokensResponseDto })
  async refresh(@Body() body: RefreshDto): Promise<TokensResponseDto> {
    return this.sessions.rotate(body.refreshToken);
  }

  /** Idempotent: an unknown or already-revoked token still returns 204. */
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoke a session' })
  async logout(@Body() body: LogoutDto): Promise<void> {
    await this.sessions.revokeByToken(body.refreshToken);
  }

  /**
   * 202 always, whether or not the address is registered (FR-010).
   *
   * The throttle is applied by this decorator — that is, **before** the service
   * runs and therefore before any account lookup — and identically for both
   * cases, so the limiter cannot be used to discover which addresses exist
   * (FR-031).
   */
  @Post('password/reset-request')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Request a password reset link' })
  @ApiResponse({
    status: 202,
    description: 'Always, regardless of the address',
  })
  requestReset(@Body() body: ResetRequestDto): Record<string, never> {
    // Not awaited: the service deliberately does its work off the request path so
    // a registered address does not take measurably longer than an unregistered
    // one.
    this.resets.request(body.email);
    return {};
  }

  @Post('password/reset')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Set a new password from a reset token' })
  async reset(@Body() body: ResetDto): Promise<void> {
    await this.resets.reset(body.token, body.password);
  }
}
