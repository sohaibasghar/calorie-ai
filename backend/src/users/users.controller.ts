import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { UpdateMeDto, UserResponseDto } from './dto/users.dto';
import { UsersService } from './users.service';

/**
 * The person's own record (FR-035, FR-036).
 *
 * `@UseGuards` on the class, not on each handler: a route added here is protected
 * by default, so the failure mode of forgetting the decorator does not exist
 * (FR-034). There is deliberately no `:id` route — a person reads and writes
 * their own record only, so there is no authorisation decision to get wrong.
 */
@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: "Read the signed-in person's profile" })
  @ApiResponse({ status: 200, type: UserResponseDto })
  @ApiResponse({ status: 401, description: 'unauthenticated' })
  async me(@CurrentUser() userId: string): Promise<UserResponseDto> {
    return this.users.toDto(await this.users.getById(userId));
  }

  /**
   * Returns the saved record rather than 204, so the app can replace its cache
   * with what the server actually stored — the trimmed name, not the submitted
   * one (FR-036).
   */
  @Patch('me')
  @ApiOperation({ summary: "Update the signed-in person's display name" })
  @ApiResponse({ status: 200, type: UserResponseDto })
  @ApiResponse({ status: 401, description: 'unauthenticated' })
  @ApiResponse({ status: 422, description: 'validation_failed' })
  async updateMe(
    @CurrentUser() userId: string,
    @Body() body: UpdateMeDto,
  ): Promise<UserResponseDto> {
    const user = await this.users.updateDisplayName(userId, body.displayName);
    return this.users.toDto(user);
  }
}
