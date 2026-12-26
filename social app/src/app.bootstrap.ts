import express, { type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { PORT } from "./config/config.service.js";
import { AppError, globalErrorHandling } from "./common/utils/globalErrorHandling.js";
import authRouter from "./modules/auth/auth.controller.js";
import userRouter from "./modules/users/user.controller.js";
import postRouter from "./modules/posts/post.controller.js";
import notificationRouter from "./modules/notifications/notification.controller.js";
import uploadRouter from "./modules/uploads/upload.controller.js";
import ConnectionDB from "./DB/connectionDB.js";
import RedisService from "./DB/redis.connection.js";

const app = express();
const port = PORT || 3000;

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
});

const bootstrap = async () => {
  app.use(express.json(), cors(), helmet(), limiter);

  await ConnectionDB();
  await RedisService.connect();

  app.use("/auth", authRouter);
  app.use("/users", userRouter);
  app.use("/posts", postRouter);
  app.use("/notifications", notificationRouter);
  app.use("/upload", uploadRouter);

  app.get("/", (req: Request, res: Response) => {
    res.status(200).json({ message: "hello on my app" });
  });

  app.use("{/*demo}", (req: Request) => {
    throw new AppError(`Url:${req.originalUrl} with method:${req.method} not found`, 404);
  });

  app.use(globalErrorHandling);

  app.listen(port, () => console.log(`Example app listening on port ${port}!`));
};

export default bootstrap;
