import { config } from 'dotenv';
import { resolve } from 'node:path';

// .env лежить у корені монорепо; змінні середовища (прод) мають пріоритет.
config({ path: resolve(__dirname, '../../../.env'), quiet: true });
