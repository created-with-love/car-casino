export const SESSION_COOKIE = 'sid';
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const SIGNUP_BONUS = 10_000n;
export const DAILY_BONUS = 1_000n;
export const DAILY_BONUS_COOLDOWN_MS = 24 * 60 * 60 * 1000;
/** Для фіктивного scrypt, щоб час відповіді на неіснуючого користувача не відрізнявся. */
export const DUMMY_PASSWORD_HASH =
  'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$' + Buffer.alloc(64).toString('base64');
