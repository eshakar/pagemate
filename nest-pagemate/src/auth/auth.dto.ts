import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsByteLength,
  IsEmail,
  IsNotEmpty,
  IsString,
  IsTimeZone,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IfProvided, Trim } from '../common/validation';

const NormalizeEmail = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );

export class LoginDto {
  @ApiProperty({ example: 'asha@example.com' })
  @NormalizeEmail()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  password: string;
}

export class RegisterDto {
  @ApiProperty({ example: 'Asha' })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name: string;

  @ApiProperty({ example: 'asha@example.com' })
  @NormalizeEmail()
  @IsEmail()
  email: string;

  /** bcrypt ignores everything after 72 bytes, so longer passwords are rejected instead. */
  @ApiProperty({ minLength: 8, description: 'At most 72 bytes' })
  @IsString()
  @MinLength(8)
  @IsByteLength(0, 72, { message: 'password is too long' })
  password: string;

  @ApiPropertyOptional({ example: 'Asia/Kolkata' })
  @IfProvided()
  @IsTimeZone()
  timezone?: string;
}
