"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RedisService = void 0;
const redis_1 = require("redis");
const config_service_js_1 = require("../config/config.service.js");
class RedisService {
    redis_client;
    constructor() {
        this.redis_client = (0, redis_1.createClient)({ url: config_service_js_1.REDIS_URI });
        this.handleEvent();
    }
    handleEvent() {
        this.redis_client.on("error", (error) => {
            console.log(`Redis error:${error.message}`);
        });
    }
    async connect() {
        await this.redis_client.connect();
        console.log("Redis connected Successfully");
    }
}
exports.RedisService = RedisService;
exports.default = new RedisService();
