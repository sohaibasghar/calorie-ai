import { createZodDto } from 'nestjs-zod';

import { updateMeSchema, userSchema } from '../../contracts/user.contract';

/**
 * Derived from the zod schemas in src/contracts, so one definition drives request
 * validation, the OpenAPI document, and the app's generated types (Principle VI).
 */
export class UpdateMeDto extends createZodDto(updateMeSchema) {}

/** Response DTO, so the document describes what comes back and not only what goes in. */
export class UserResponseDto extends createZodDto(userSchema) {}
