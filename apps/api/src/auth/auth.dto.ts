import { IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';
import { tr } from '../common/i18n';

export class CredentialsDto {
  @IsString()
  @Length(3, 20, { message: () => tr('Ім’я має бути від 3 до 20 символів', 'Username must be 3–20 characters long') })
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: () => tr('Ім’я: лише латиниця, цифри та _', 'Username: latin letters, digits and _ only'),
  })
  username!: string;

  @IsString()
  @Length(8, 72, { message: () => tr('Пароль має бути від 8 до 72 символів', 'Password must be 8–72 characters long') })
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
