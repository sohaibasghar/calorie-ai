import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

import type { AuthenticatedRequest } from '../guards/jwt-auth.guard';

/**
 * The authenticated person's id, as attached by JwtAuthGuard.
 *
 * Non-null by construction: the guard throws before a handler runs. The throw
 * below is therefore a programming-error signal — a route used this without the
 * guard — not a runtime condition to defend against.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.userId) {
      throw new Error(
        'CurrentUser used on a route without JwtAuthGuard — add the guard.',
      );
    }
    return request.userId;
  },
);
