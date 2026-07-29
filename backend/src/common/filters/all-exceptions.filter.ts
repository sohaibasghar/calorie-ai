import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import type { Response } from 'express';
import { ZodValidationException } from 'nestjs-zod';
import { ZodError } from 'zod';

import {
  HTTP_STATUS_BY_CODE,
  type ErrorCode,
  type ErrorResponse,
} from '../../contracts/error.contract';
import { DomainError } from '../errors/domain-error';

/**
 * The one place a failure becomes an HTTP response (FR-027).
 *
 * Every response has the same shape, so the app can switch on a stable code
 * rather than parse a message. An unrecognised throwable becomes
 * `internal_error` with a generic message — the real detail is logged, never
 * returned, so an internal path or SQL fragment cannot leak to a client.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { code, message, details } = this.classify(exception);

    if (code === 'internal_error') {
      // Log the real cause; return none of it.
      this.logger.error(
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const body: ErrorResponse = {
      error: { code, message, ...(details ? { details } : {}) },
    };

    response.status(HTTP_STATUS_BY_CODE[code]).json(body);
  }

  private classify(exception: unknown): {
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown>;
  } {
    if (exception instanceof DomainError) {
      return {
        code: exception.code,
        message: exception.message,
        details: exception.details,
      };
    }

    // nestjs-zod wraps the ZodError in a ZodValidationException, so a bare
    // `instanceof ZodError` check misses every request-validation failure and it
    // falls through to a generic 422 with no field detail. Unwrap first.
    const zodError =
      exception instanceof ZodValidationException
        ? exception.getZodError()
        : exception;

    if (zodError instanceof ZodError) {
      const issues = zodError.issues.map(issue => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));

      // FR-002 requires a rejected password to explain itself. `password_too_weak`
      // is a documented code (contracts/endpoints.md), so surface it rather than a
      // generic validation error the app cannot give specific wording for.
      const passwordIssue = issues.find(issue => issue.path === 'password');
      if (passwordIssue) {
        return {
          code: 'password_too_weak',
          message: passwordIssue.message,
          details: { field: 'password' },
        };
      }

      return {
        code: 'validation_failed',
        message: 'Some of those values are not valid.',
        details: { issues },
      };
    }

    if (exception instanceof ThrottlerException) {
      return {
        code: 'rate_limited',
        message: 'Too many attempts. Please wait and try again.',
      };
    }

    if (exception instanceof HttpException) {
      // getStatus() returns number, HttpStatus members are enum values; compare
      // as numbers rather than across the two types.
      const status: number = exception.getStatus();

      // Every status Nest itself raises must map to a code. Falling through to
      // internal_error would turn an unknown route into a 500 and log it as a
      // server fault — which is how a routing typo comes to look like an outage.
      const byStatus: Record<number, { code: ErrorCode; message: string }> = {
        [Number(HttpStatus.UNAUTHORIZED)]: {
          code: 'unauthenticated',
          message: 'You need to be signed in to do that.',
        },
        [Number(HttpStatus.UNPROCESSABLE_ENTITY)]: {
          code: 'validation_failed',
          message: 'Some of those values are not valid.',
        },
        [Number(HttpStatus.BAD_REQUEST)]: {
          code: 'validation_failed',
          message: 'Some of those values are not valid.',
        },
        [Number(HttpStatus.NOT_FOUND)]: {
          code: 'not_found',
          message: 'That resource does not exist.',
        },
        [Number(HttpStatus.TOO_MANY_REQUESTS)]: {
          code: 'rate_limited',
          message: 'Too many attempts. Please wait and try again.',
        },
      };

      const mapped = byStatus[status];
      if (mapped) {
        return mapped;
      }
    }

    return {
      code: 'internal_error',
      message: 'Something went wrong. Please try again.',
    };
  }
}
