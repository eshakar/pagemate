import { Body, Controller, Patch, UnauthorizedException } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/auth.decorators';
import { UpdateUserDto, UserDto } from './user.dto';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiCookieAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /** Updates the reading preferences. Used by onboarding and the profile page. */
  @Patch('me')
  @ApiOkResponse({ type: UserDto })
  async updateMe(@CurrentUser() userId: string, @Body() changes: UpdateUserDto): Promise<UserDto> {
    const user = await this.users.update(userId, changes);
    if (!user) throw new UnauthorizedException();
    return UserDto.from(user);
  }
}
