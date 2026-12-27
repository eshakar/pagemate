import { ApiProperty } from '@nestjs/swagger';

export class EditionDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ description: 'Show this page in a frame' })
  url: string;

  @ApiProperty({ description: 'True when the publisher shows only some of the pages' })
  isPreview: boolean;

  @ApiProperty()
  title: string;

  @ApiProperty({ type: String, nullable: true })
  author: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'ben' })
  language: string | null;

  @ApiProperty({ type: Number, nullable: true })
  year: number | null;
}

export class ArticleDto {
  @ApiProperty()
  title: string;

  @ApiProperty({ description: 'The article on the newspaper’s own site' })
  url: string;

  @ApiProperty({ type: String, nullable: true })
  author: string | null;

  @ApiProperty()
  summary: string;

  @ApiProperty({ type: Date, nullable: true })
  publishedAt: Date | null;

  @ApiProperty({ type: [String], description: 'The whole article, if its licence allows that' })
  paragraphs: string[];
}

export class NewsDto {
  @ApiProperty({ example: 'bn' })
  language: string;

  @ApiProperty({ type: String, nullable: true, description: 'Set when articles are complete' })
  licence: string | null;

  @ApiProperty({ type: [ArticleDto] })
  articles: ArticleDto[];
}
