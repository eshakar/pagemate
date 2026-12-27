import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiProduces,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { Types } from 'mongoose';
import { CurrentUser } from '../auth/auth.decorators';
import { AskDto, ChatMessageDto, CompanionDto, RecapDto, RecapRequestDto } from './companion.dto';
import { CompanionService } from './companion.service';
import { CompanionThrottlerGuard } from './companion-throttler.guard';

@ApiTags('companion')
@ApiCookieAuth()
@ApiNotFoundResponse({ description: 'Book or recap not found' })
@Controller('companion')
export class CompanionController {
  constructor(private readonly companion: CompanionService) {}

  @Get('books/:bookId')
  @ApiParam({ name: 'bookId', type: String })
  @ApiOkResponse({ type: CompanionDto })
  async get(
    @CurrentUser() userId: string,
    @Param('bookId', ParseObjectIdPipe) bookId: Types.ObjectId,
  ): Promise<CompanionDto> {
    const { recap, messages } = await this.companion.get(userId, bookId);
    return { recap: recap && RecapDto.from(recap), messages: messages.map(ChatMessageDto.from) };
  }

  @Post('recap')
  @UseGuards(CompanionThrottlerGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({
    type: RecapDto,
    description: 'In the language of the user. The last recap again when nothing was read since',
  })
  @ApiBadRequestResponse({ description: 'Nothing was read yet' })
  @ApiUnprocessableEntityResponse({ description: 'The model refused' })
  @ApiTooManyRequestsResponse()
  @ApiServiceUnavailableResponse()
  async recap(@CurrentUser() userId: string, @Body() dto: RecapRequestDto): Promise<RecapDto> {
    return RecapDto.from(await this.companion.recap(userId, new Types.ObjectId(dto.bookId)));
  }

  @Post('recap/:id/audio')
  @UseGuards(CompanionThrottlerGuard)
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: 'id', type: String })
  @ApiProduces('audio/mpeg', 'audio/wav')
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  @ApiTooManyRequestsResponse()
  @ApiServiceUnavailableResponse()
  async audio(
    @CurrentUser() userId: string,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<StreamableFile> {
    const { audio, type } = await this.companion.audio(userId, id);
    return new StreamableFile(audio, { type });
  }

  @Post('ask')
  @UseGuards(CompanionThrottlerGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: ChatMessageDto })
  @ApiUnprocessableEntityResponse({ description: 'The model refused' })
  @ApiTooManyRequestsResponse()
  @ApiServiceUnavailableResponse()
  async ask(@CurrentUser() userId: string, @Body() dto: AskDto): Promise<ChatMessageDto> {
    const bookId = new Types.ObjectId(dto.bookId);
    return ChatMessageDto.from(await this.companion.ask(userId, bookId, dto.question));
  }
}
