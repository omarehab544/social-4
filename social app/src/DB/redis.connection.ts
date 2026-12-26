import { createClient, type RedisClientType } from "redis";
import { REDIS_URI } from "../config/config.service.js";

export class RedisService {
  public readonly redis_client: RedisClientType;

  constructor() {
    this.redis_client = createClient({ url: REDIS_URI });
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

export default new RedisService();
