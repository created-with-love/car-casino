import { IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';

export class CredentialsDto {
  @IsString()
  @Length(3, 20)
  @Matches(/^[a-zA-Z0-9_]+$/, { message: 'username: лише латиниця, цифри та _' })
  username!: string;

  @IsString()
  @Length(8, 72)
  password!: string;

  /** Токен Cloudflare Turnstile (обов’язковий, коли Turnstile налаштовано). */
  @IsOptional()
  @IsString()
  @MaxLength(4096)
  captcha?: string;
}

export class GoogleLoginDto {
  /** ID token від Google Identity Services. */
  @IsString()
  @Length(20, 8192)
  credential!: string;
}
