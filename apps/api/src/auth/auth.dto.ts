import { IsString, Length, Matches } from 'class-validator';

export class CredentialsDto {
  @IsString()
  @Length(3, 20)
  @Matches(/^[a-zA-Z0-9_]+$/, { message: 'username: лише латиниця, цифри та _' })
  username!: string;

  @IsString()
  @Length(8, 72)
  password!: string;
}
