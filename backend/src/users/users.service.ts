import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type { UserDto } from '../contracts/user.contract';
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

  async updateDisplayName(
    id: string,
    displayName: string | null,
  ): Promise<User> {
    await this.users.update({ id }, { displayName });
    return this.users.findOneOrFail({ where: { id } });
  }
}
