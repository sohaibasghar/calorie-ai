import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JwtAuthModule } from '../common/guards/jwt-auth.module';
import { User } from '../database/entities/user.entity';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

/**
 * Entity files live centrally in database/entities, but each module still
 * declares which tables it is responsible for through forFeature. That keeps
 * ownership of behaviour with the module even though the schema is described in
 * one place.
 */
@Module({
  imports: [TypeOrmModule.forFeature([User]), JwtAuthModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService, TypeOrmModule],
})
export class UsersModule {}
