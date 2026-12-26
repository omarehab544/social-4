import { config } from 'dotenv';
import { resolve } from "node:path"

const NODE_ENV = process.env.NODE_ENV

const envPath = {
    development: ".env.development",
    production: ".env.production",
}
config({ path: resolve(envPath[NODE_ENV as keyof typeof envPath]) });

export const PORT = +process.env.PORT!
export const DB_URI = process.env.DB_URI!
export const REDIS_URI = process.env.REDIS_URI!
export const EMAIL = process.env.EMAIL!
export const EMAIL_PASSWORD = process.env.EMAIL_PASSWORD!
export const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY!
export const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET!
export const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET!
export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!
export const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY!;
export const AWS_ACCESS_KEY = process.env.AWS_ACCESS_KEY!;
export const AWS_BUCKET_NAME = process.env.AWS_BUCKET_NAME!;
export const AWS_REGION = process.env.AWS_REGION!;
