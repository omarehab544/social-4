"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.incrWithTtl = exports.incr = exports.keys = exports.deleteKey = exports.expire = exports.exists = exports.ttl = exports.getValue = exports.update = exports.setValue = void 0;
const redis_connection_js_1 = __importDefault(require("../../DB/redis.connection.js"));
const redis_client = redis_connection_js_1.default.redis_client;
const setValue = async ({ key, value, ttl }) => {
    const data = typeof value === "string" ? value : JSON.stringify(value);
    return ttl ? redis_client.set(key, data, { EX: ttl }) : redis_client.set(key, data);
};
exports.setValue = setValue;
const update = async ({ key, value, ttl }) => {
    if (!(await redis_client.exists(key)))
        return 0;
    return (0, exports.setValue)(ttl ? { key, value, ttl } : { key, value });
};
exports.update = update;
const getValue = async (key) => {
    const data = await redis_client.get(key);
    if (data === null)
        return null;
    try {
        return JSON.parse(data);
    }
    catch {
        return data;
    }
};
exports.getValue = getValue;
const ttl = (key) => redis_client.ttl(key);
exports.ttl = ttl;
const exists = (key) => redis_client.exists(key);
exports.exists = exists;
const expire = ({ key, ttl }) => redis_client.expire(key, ttl);
exports.expire = expire;
const deleteKey = (...keys) => {
    if (!keys.length)
        return Promise.resolve(0);
    return redis_client.del(keys);
};
exports.deleteKey = deleteKey;
const keys = (prefix) => redis_client.keys(`${prefix}*`);
exports.keys = keys;
const incr = (key) => redis_client.incr(key);
exports.incr = incr;
const incrWithTtl = async ({ key, ttl }) => {
    const count = await redis_client.incr(key);
    if (count === 1)
        await redis_client.expire(key, ttl);
    return count;
};
exports.incrWithTtl = incrWithTtl;
