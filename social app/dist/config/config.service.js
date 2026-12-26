"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AWS_REGION = exports.AWS_BUCKET_NAME = exports.AWS_ACCESS_KEY = exports.AWS_SECRET_ACCESS_KEY = exports.GOOGLE_CLIENT_ID = exports.REFRESH_TOKEN_SECRET = exports.ACCESS_TOKEN_SECRET = exports.ENCRYPTION_KEY = exports.EMAIL_PASSWORD = exports.EMAIL = exports.REDIS_URI = exports.DB_URI = exports.PORT = void 0;
const dotenv_1 = require("dotenv");
const node_path_1 = require("node:path");
const NODE_ENV = process.env.NODE_ENV;
const envPath = {
    development: ".env.development",
    production: ".env.production",
};
(0, dotenv_1.config)({ path: (0, node_path_1.resolve)(envPath[NODE_ENV]) });
exports.PORT = +process.env.PORT;
exports.DB_URI = process.env.DB_URI;
exports.REDIS_URI = process.env.REDIS_URI;
exports.EMAIL = process.env.EMAIL;
exports.EMAIL_PASSWORD = process.env.EMAIL_PASSWORD;
exports.ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;
exports.ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET;
exports.REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET;
exports.GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
exports.AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY;
exports.AWS_ACCESS_KEY = process.env.AWS_ACCESS_KEY;
exports.AWS_BUCKET_NAME = process.env.AWS_BUCKET_NAME;
exports.AWS_REGION = process.env.AWS_REGION;
