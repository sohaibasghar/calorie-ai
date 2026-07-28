import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';

/**
 * Records method, path, status, and duration. Nothing else.
 *
 * **No bodies, no tokens, no email addresses.** A log line is the easiest place
 * to leak a credential or a person's address, and logs are routinely shipped to
 * third-party aggregators where the audience is wider than the database's. The
 * path is recorded as the matched route pattern where available, so an id in a
 * URL does not become a log of who did what.
 */
@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const method = request.method;
    // route.path is the pattern ('/users/:id'); originalUrl would embed the id
    // and turn every log line into a record of who did what. Express types
    // `route` as `any`, so narrow it explicitly rather than propagate that.
    const route: unknown = (request as { route?: unknown }).route;
    const pattern =
      typeof route === 'object' && route !== null && 'path' in route
        ? (route as { path?: unknown }).path
        : undefined;
    const path: string = typeof pattern === 'string' ? pattern : request.path;
    const startedAt = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          this.logger.log(
            `${method} ${path} ${response.statusCode} ${Date.now() - startedAt}ms`,
          );
        },
        error: () => {
          // The exception filter owns the status; log the duration and let it
          // report the outcome, so a failure is not counted twice.
          this.logger.warn(
            `${method} ${path} failed ${Date.now() - startedAt}ms`,
          );
        },
      }),
    );
  }
}
