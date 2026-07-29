import { createZodDto } from 'nestjs-zod';

import {
  googleSignInSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
  resetRequestSchema,
  resetSchema,
  sessionSchema,
  tokensSchema,
} from '../../contracts/auth.contract';

/**
 * DTOs derive from the zod schemas in src/contracts, so one definition drives
 * request validation, the OpenAPI document, and — through codegen — the app's
 * types (Principle VI). class-validator cannot do this, which is why the
 * nestjs-best-practices skill's advice to use it is overridden here.
 */
export class RegisterDto extends createZodDto(registerSchema) {}
export class LoginDto extends createZodDto(loginSchema) {}
export class GoogleSignInDto extends createZodDto(googleSignInSchema) {}
export class RefreshDto extends createZodDto(refreshSchema) {}
export class LogoutDto extends createZodDto(logoutSchema) {}
export class ResetRequestDto extends createZodDto(resetRequestSchema) {}
export class ResetDto extends createZodDto(resetSchema) {}

// Response DTOs, so the OpenAPI document describes what comes back and not only
// what goes in — the app's generated types are only as good as this.
export class SessionResponseDto extends createZodDto(sessionSchema) {}
export class TokensResponseDto extends createZodDto(tokensSchema) {}
