import type { Request, Response } from "express";
import { AppError } from "../../common/utils/globalErrorHandling.js";
import { CompareHash } from "../../common/middleware/security/hash.js";
import { deleteKey, getValue, setValue, ttl } from "../../common/service/redis.service.js";
import { createTokens, REFRESH_EXPIRES_IN, sendEmailOtp } from "./auth.helper.js";
import type {
  ConfirmEmailDto,
  ForgetPasswordDto,
  PreSignedUrlDto,
  RefreshTokenDto,
  ResendOtpDto,
  ResetPasswordDto,
  SignInDto,
  SignInWithGoogleDto,
  SignUpDto,
} from "./auth.validation.js";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { GOOGLE_CLIENT_ID, REFRESH_TOKEN_SECRET } from "../../config/config.service.js";
import { UserRepository } from "../../DB/repositories/user.repository.js";
import { S3Service } from "../../common/service/s3.service.js";

const googleClient = new OAuth2Client();

class AuthService {
  private readonly _userRepo = new UserRepository();
  private readonly _S3Service = new S3Service();

  //===============================signUp==========================================

  signUp = async (req: Request, res: Response) => {
    const { fName, lName, email, password, gender, phone }: SignUpDto = req.body;

    const user = await this._userRepo.create({
      fName,
      lName,
      email,
      password,
      isConfirmed: false,
      ...(gender && { gender }),
      ...(phone && { phone }),
    });

    res.status(201).json({ message: "done", user: { _id: user._id, fName, lName, email: user.email } });
  };

  //===============================signIn==========================================

  signIn = async (req: Request, res: Response) => {
    const { email, password }: SignInDto = req.body;

    const user = await this._userRepo.findOne({ filter: { email } });
    if (!user || !(await CompareHash(password, user.password))) {
      throw new AppError("invalid email or password", 401);
    }

    if (!user.isConfirmed) throw new AppError("please confirm your email first", 403);

    const tokens = createTokens(user);

    res.status(200).json({ message: "done", ...tokens });
  };

  //===============================confirmEmail==========================================

  confirmEmail = async (req: Request, res: Response) => {
    const { email, otp }: ConfirmEmailDto = req.body;

    const otpValue = await getValue(`otp::${email}`);
    if (!otpValue) throw new AppError("otp expired", 400);

    if (!(await CompareHash(otp, otpValue))) throw new AppError("Invalid otp", 400);

    const user = await this._userRepo.findOneAndUpdate({
      filter: { email, isConfirmed: false },
      update: { isConfirmed: true },
      options: { returnDocument: "after" },
    });
    if (!user) throw new AppError("user not exist or already confirmed", 400);

    await deleteKey(`otp::${email}`, `otp::max::${email}`);

    res.status(200).json({ message: "email confirmed" });
  };

  //===============================reSendOtp==========================================

  reSendOtp = async (req: Request, res: Response) => {
    const { email }: ResendOtpDto = req.body;
    await sendEmailOtp({ email, isConfirmed: false });
    res.status(200).json({ message: "otp sent" });
  };

  //===============================refreshToken==========================================

  refreshToken = async (req: Request, res: Response) => {
    const { refresh_token }: RefreshTokenDto = req.body;

    let decode: JwtPayload;
    try {
      decode = jwt.verify(refresh_token, REFRESH_TOKEN_SECRET) as JwtPayload;
    } catch {
      throw new AppError("invalid or expired refresh token", 401);
    }

    const user = await this._userRepo.findById({ id: decode.id });
    if (!user || !user.isConfirmed) throw new AppError("user not exist", 401);

    if ((await ttl(`revoke_token::${user._id}::${decode.jti}`)) > 0) {
      throw new AppError("revoked token, you should login again", 401);
    }

    const logoutAllAt = Number(await getValue(`logout_all::${user._id}`)) || 0;
    if (decode.iat! < logoutAllAt) throw new AppError("session expired, you should login again", 401);

    await setValue({
      key: `revoke_token::${user._id}::${decode.jti}`,
      value: 1,
      ttl: decode.exp! - Math.floor(Date.now() / 1000),
    });

    const tokens = createTokens(user);

    res.status(200).json({ message: "done", ...tokens });
  };

  //===============================logout==========================================

  logout = async (req: Request, res: Response) => {
    const { flag } = req.query;
    const user = req.user!;
    const decode = req.decode!;

    if (flag === "all") {
      await setValue({
        key: `logout_all::${user._id}`,
        value: Math.floor(Date.now() / 1000),
        ttl: REFRESH_EXPIRES_IN,
      });
    } else {
      await setValue({
        key: `revoke_token::${user._id}::${decode.jti}`,
        value: 1,
        ttl: REFRESH_EXPIRES_IN,
      });
    }

    res.status(200).json({ message: "logged out" });
  };

  //===============================forgetPassword==========================================

  forgetPassword = async (req: Request, res: Response) => {
    const { email }: ForgetPasswordDto = req.body;
    await sendEmailOtp({ email, isConfirmed: true, subject: "Forget Password" });
    res.status(200).json({ message: "otp sent" });
  };

  //===============================resetPassword==========================================

  resetPassword = async (req: Request, res: Response) => {
    const { email, otp, password }: ResetPasswordDto = req.body;

    const otpValue = await getValue(`otp::${email}`);
    if (!otpValue) throw new AppError("otp expired", 400);

    if (!(await CompareHash(otp, otpValue))) throw new AppError("Invalid otp", 400);

    const user = await this._userRepo.findOneAndUpdate({
      filter: { email, isConfirmed: true },
      update: { password },
    });
    if (!user) throw new AppError("user not exist", 404);

    await setValue({
      key: `logout_all::${user._id}`,
      value: Math.floor(Date.now() / 1000),
      ttl: REFRESH_EXPIRES_IN,
    });

    await deleteKey(`otp::${email}`, `otp::max::${email}`);

    res.status(200).json({ message: "password reset successfully" });
  };

  //===============================signInWithGoogle==========================================

  signInWithGoogle = async (req: Request, res: Response) => {
    const { idToken }: SignInWithGoogleDto = req.body;

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({ idToken, audience: GOOGLE_CLIENT_ID });
      payload = ticket.getPayload();
    } catch {
      throw new AppError("invalid google token", 401);
    }

    if (!payload?.email || !payload.email_verified) {
      throw new AppError("google account email not verified", 400);
    }

    const email = payload.email.toLowerCase();

    let user = await this._userRepo.findOne({ filter: { email } });

    if (!user) {
      user = await this._userRepo.create({
        fName: payload.given_name ?? "User",
        lName: payload.family_name ?? "User",
        email,
        password: randomUUID(),
        isConfirmed: true,
        ...(payload.picture && { profileImage: payload.picture }),
      });
    } else if (!user.isConfirmed) {
      user.isConfirmed = true;
      await user.save();
    }

    const tokens = createTokens(user);

    res.status(200).json({ message: "done", ...tokens });
  };

  //===============================uploadFile==========================================

  uploadFile = async (req: Request, res: Response) => {
    if (!req.file) throw new AppError("attachment is required", 400);

    const key = await this._S3Service.uploadFile({
      file: req.file,
      path: `users/${req.user!._id}`,
    });

    res.status(201).json({ message: "done", key });
  };

  //===============================uploadLargeFile==========================================

  uploadLargeFile = async (req: Request, res: Response) => {
    if (!req.file) throw new AppError("attachment is required", 400);

    const key = await this._S3Service.uploadLargeFile({
      file: req.file,
      path: `users/${req.user!._id}`,
    });

    res.status(201).json({ message: "done", key });
  };

  //===============================uploadFiles==========================================

  uploadfiles = async (req: Request, res: Response) => {
    const files = req.files as Express.Multer.File[] | undefined;
    if (!files?.length) throw new AppError("attachments are required", 400);

    const keys = await this._S3Service.uploadFiles({
      files,
      path: `attachments/${req.user!._id}`,
    });

    res.status(201).json({ message: "done", keys });
  };

  //===============================preSignedUrl==========================================

  preSignedUrl = async (req: Request, res: Response) => {
    const { fileName, ContentType }: PreSignedUrlDto = req.body;

    const { Key, url } = await this._S3Service.createPreSignedUrl({
      ContentType,
      fileName,
      path: `users/${req.user!._id}`,
    });

    const user = req.user!;
    user.profileImage = Key;
    await user.save();

    res.status(200).json({ message: "done",Key ,url });
  };
}

export default new AuthService();