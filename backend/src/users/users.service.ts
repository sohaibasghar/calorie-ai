import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  DisplayNameInvalidError,
  NotFoundError,
} from '../common/errors/domain-error';
import { DISPLAY_NAME_MAX, type UserDto } from '../contracts/user.contract';
import { User } from '../database/entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  /**
   * Maps the persistence model to the public shape.
   *
   * The single place this conversion happens, so a column added to the entity
   * cannot leak into a response by accident — the mapping is explicit rather than
   * a spread.
   */
  toDto(user: User): UserDto {
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      createdAt: user.createdAt.toISOString(),
    };
  }

  async findById(id: string): Promise<User | null> {
    return this.users.findOne({ where: { id } });
  }

  /**
   * Reads a person by id, or fails.
   *
   * Exists so no handler has to remember the null branch. A missing row here
   * means a valid access token for a deleted account, which is `not_found` — not
   * an internal error.
   */
  async getById(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundError('That account no longer exists.');
    }
    return user;
  }

  /**
   * Validates and normalises a display name (FR-036).
   *
   * **Why this exists as well as the zod schema:** the schema guards the HTTP
   * boundary, but a service is callable from anywhere — a future job, a seeder,
   * another module — and this invariant belongs to the data rather than to the
   * transport. Both read `DISPLAY_NAME_MAX`, so they cannot drift apart.
   *
   * `null` is a deliberate value, not a missing one: it means "no display name",
   * which is the state every account starts in. Whitespace-only input is rejected
   * rather than quietly coerced to null, so clearing a name stays an explicit act.
   */
  private normaliseDisplayName(input: string | null): string | null {
    if (input === null) {
      return null;
    }

    const trimmed = input.trim();

    if (trimmed.length === 0) {
      throw new DisplayNameInvalidError(
        'Enter a name, or clear it to use none.',
      );
    }

    if (trimmed.length > DISPLAY_NAME_MAX) {
      throw new DisplayNameInvalidError(
        `Use ${DISPLAY_NAME_MAX} characters or fewer.`,
      );
    }

    return trimmed;
  }

  async updateDisplayName(
    id: string,
    displayName: string | null,
  ): Promise<User> {
    const normalised = this.normaliseDisplayName(displayName);

    // Read first, so a token for a deleted account produces not_found instead of
    // an update that affects zero rows and then returns a misleading read.
    const user = await this.getById(id);

    user.displayName = normalised;
    return this.users.save(user);
  }
}
