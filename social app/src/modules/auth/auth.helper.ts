import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import type { Types } from "mongoose";
import { ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET } from "../../config/config.service.js";
import { Hash } from "../../common/middleware/security/hash.js";
import { generateOtp } from "../../common/service/sendEmail.js";
import { emailTemplate } from "../../common/utils/email.template.js";
import { eventEmitter } from "../../common/utils/event.js";
import { AppError } from "../../common/utils/globalErrorHandling.js";
import userModel from "../../DB/models/userModel.js";
import { getValue, incrWithTtl, setValue, ttl } from "../../common/service/redis.service.js";


export const ACCESS_EXPIRES_IN = 15 * 60;
export const REFRESH_EXPIRES_IN = 7 * 24 * 60 * 60;

export const createTokens = (user: { _id: Types.ObjectId; email: string }) => {
  const payload = { id: user._id, email: user.email };
  const jwtid = randomUUID();

  return {
    access_token: jwt.sign(payload, ACCESS_TOKEN_SECRET, { expiresIn: ACCESS_EXPIRES_IN, jwtid }),
    refresh_token: jwt.sign(payload, REFRESH_TOKEN_SECRET, { expiresIn: REFRESH_EXPIRES_IN, jwtid }),
  };
};

export const sendEmailOtp = async ({
  email,
  isConfirmed,
  subject = "Confirm Email",
}: {
  email: string;
  isConfirmed: boolean;
  subject?: string;
}) => {
  const isBlocked = await ttl(`otp::block::${email}`);
  if (isBlocked > 0) throw new AppError(`you are blocked, you can resend otp after ${isBlocked} seconds`, 429);

  const ttlOtp = await ttl(`otp::${email}`);
  if (ttlOtp > 0) throw new AppError(`you can resend otp after ${ttlOtp} seconds`, 429);

  const maxOtp = Number(await getValue(`otp::max::${email}`)) || 0;
  if (maxOtp >= 3) {
    await setValue({ key: `otp::block::${email}`, value: 1, ttl: 5 * 60 });
    throw new AppError("you have exceeded the maximum number of tries", 429);
  }

  const user = await userModel.findOne({ email, isConfirmed } as any)
  if (!user) throw new AppError("email not exist or already confirmed", 404);

  const otp = generateOtp();
  await setValue({ key: `otp::${email}`, value: await Hash(otp), ttl: 10 * 60 });

  eventEmitter.emit("send-email", { to: email, subject, html: emailTemplate(otp) });

  await incrWithTtl({ key: `otp::max::${email}`, ttl: 5 * 60 });
};