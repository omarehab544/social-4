"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const globalErrorHandling_js_1 = require("../../common/utils/globalErrorHandling.js");
const hash_js_1 = require("../../common/middleware/security/hash.js");
const redis_service_js_1 = require("../../common/service/redis.service.js");
const auth_helper_js_1 = require("./auth.helper.js");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const node_crypto_1 = require("node:crypto");
const google_auth_library_1 = require("google-auth-library");
const config_service_js_1 = require("../../config/config.service.js");
const user_repository_js_1 = require("../../DB/repositories/user.repository.js");
const s3_service_js_1 = require("../../common/service/s3.service.js");
const googleClient = new google_auth_library_1.OAuth2Client();
class AuthService {
    _userRepo = new user_repository_js_1.UserRepository();
    _S3Service = new s3_service_js_1.S3Service();
    //===============================signUp==========================================
    signUp = async (req, res) => {
        const { fName, lName, email, password, gender, phone } = req.body;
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
    signIn = async (req, res) => {
        const { email, password } = req.body;
        const user = await this._userRepo.findOne({ filter: { email } });
        if (!user || !(await (0, hash_js_1.CompareHash)(password, user.password))) {
            throw new globalErrorHandling_js_1.AppError("invalid email or password", 401);
        }
        if (!user.isConfirmed)
            throw new globalErrorHandling_js_1.AppError("please confirm your email first", 403);
        const tokens = (0, auth_helper_js_1.createTokens)(user);
        res.status(200).json({ message: "done", ...tokens });
    };
    //===============================confirmEmail==========================================
    confirmEmail = async (req, res) => {
        const { email, otp } = req.body;
        const otpValue = await (0, redis_service_js_1.getValue)(`otp::${email}`);
        if (!otpValue)
            throw new globalErrorHandling_js_1.AppError("otp expired", 400);
        if (!(await (0, hash_js_1.CompareHash)(otp, otpValue)))
            throw new globalErrorHandling_js_1.AppError("Invalid otp", 400);
        const user = await this._userRepo.findOneAndUpdate({
            filter: { email, isConfirmed: false },
            update: { isConfirmed: true },
            options: { returnDocument: "after" },
        });
        if (!user)
            throw new globalErrorHandling_js_1.AppError("user not exist or already confirmed", 400);
        await (0, redis_service_js_1.deleteKey)(`otp::${email}`, `otp::max::${email}`);
        res.status(200).json({ message: "email confirmed" });
    };
    //===============================reSendOtp==========================================
    reSendOtp = async (req, res) => {
        const { email } = req.body;
        await (0, auth_helper_js_1.sendEmailOtp)({ email, isConfirmed: false });
        res.status(200).json({ message: "otp sent" });
    };
    //===============================refreshToken==========================================
    refreshToken = async (req, res) => {
        const { refresh_token } = req.body;
        let decode;
        try {
            decode = jsonwebtoken_1.default.verify(refresh_token, config_service_js_1.REFRESH_TOKEN_SECRET);
        }
        catch {
            throw new globalErrorHandling_js_1.AppError("invalid or expired refresh token", 401);
        }
        const user = await this._userRepo.findById({ id: decode.id });
        if (!user || !user.isConfirmed)
            throw new globalErrorHandling_js_1.AppError("user not exist", 401);
        if ((await (0, redis_service_js_1.ttl)(`revoke_token::${user._id}::${decode.jti}`)) > 0) {
            throw new globalErrorHandling_js_1.AppError("revoked token, you should login again", 401);
        }
        const logoutAllAt = Number(await (0, redis_service_js_1.getValue)(`logout_all::${user._id}`)) || 0;
        if (decode.iat < logoutAllAt)
            throw new globalErrorHandling_js_1.AppError("session expired, you should login again", 401);
        await (0, redis_service_js_1.setValue)({
            key: `revoke_token::${user._id}::${decode.jti}`,
            value: 1,
            ttl: decode.exp - Math.floor(Date.now() / 1000),
        });
        const tokens = (0, auth_helper_js_1.createTokens)(user);
        res.status(200).json({ message: "done", ...tokens });
    };
    //===============================logout==========================================
    logout = async (req, res) => {
        const { flag } = req.query;
        const user = req.user;
        const decode = req.decode;
        if (flag === "all") {
            await (0, redis_service_js_1.setValue)({
                key: `logout_all::${user._id}`,
                value: Math.floor(Date.now() / 1000),
                ttl: auth_helper_js_1.REFRESH_EXPIRES_IN,
            });
        }
        else {
            await (0, redis_service_js_1.setValue)({
                key: `revoke_token::${user._id}::${decode.jti}`,
                value: 1,
                ttl: auth_helper_js_1.REFRESH_EXPIRES_IN,
            });
        }
        res.status(200).json({ message: "logged out" });
    };
    //===============================forgetPassword==========================================
    forgetPassword = async (req, res) => {
        const { email } = req.body;
        await (0, auth_helper_js_1.sendEmailOtp)({ email, isConfirmed: true, subject: "Forget Password" });
        res.status(200).json({ message: "otp sent" });
    };
    //===============================resetPassword==========================================
    resetPassword = async (req, res) => {
        const { email, otp, password } = req.body;
        const otpValue = await (0, redis_service_js_1.getValue)(`otp::${email}`);
        if (!otpValue)
            throw new globalErrorHandling_js_1.AppError("otp expired", 400);
        if (!(await (0, hash_js_1.CompareHash)(otp, otpValue)))
            throw new globalErrorHandling_js_1.AppError("Invalid otp", 400);
        const user = await this._userRepo.findOneAndUpdate({
            filter: { email, isConfirmed: true },
            update: { password },
        });
        if (!user)
            throw new globalErrorHandling_js_1.AppError("user not exist", 404);
        await (0, redis_service_js_1.setValue)({
            key: `logout_all::${user._id}`,
            value: Math.floor(Date.now() / 1000),
            ttl: auth_helper_js_1.REFRESH_EXPIRES_IN,
        });
        await (0, redis_service_js_1.deleteKey)(`otp::${email}`, `otp::max::${email}`);
        res.status(200).json({ message: "password reset successfully" });
    };
    //===============================signInWithGoogle==========================================
    signInWithGoogle = async (req, res) => {
        const { idToken } = req.body;
        let payload;
        try {
            const ticket = await googleClient.verifyIdToken({ idToken, audience: config_service_js_1.GOOGLE_CLIENT_ID });
            payload = ticket.getPayload();
        }
        catch {
            throw new globalErrorHandling_js_1.AppError("invalid google token", 401);
        }
        if (!payload?.email || !payload.email_verified) {
            throw new globalErrorHandling_js_1.AppError("google account email not verified", 400);
        }
        const email = payload.email.toLowerCase();
        let user = await this._userRepo.findOne({ filter: { email } });
        if (!user) {
            user = await this._userRepo.create({
                fName: payload.given_name ?? "User",
                lName: payload.family_name ?? "User",
                email,
                password: (0, node_crypto_1.randomUUID)(),
                isConfirmed: true,
                ...(payload.picture && { profileImage: payload.picture }),
            });
        }
        else if (!user.isConfirmed) {
            user.isConfirmed = true;
            await user.save();
        }
        const tokens = (0, auth_helper_js_1.createTokens)(user);
        res.status(200).json({ message: "done", ...tokens });
    };
    //===============================uploadFile==========================================
    uploadFile = async (req, res) => {
        if (!req.file)
            throw new globalErrorHandling_js_1.AppError("attachment is required", 400);
        const key = await this._S3Service.uploadFile({
            file: req.file,
            path: `users/${req.user._id}`,
        });
        res.status(201).json({ message: "done", key });
    };
    //===============================uploadLargeFile==========================================
    uploadLargeFile = async (req, res) => {
        if (!req.file)
            throw new globalErrorHandling_js_1.AppError("attachment is required", 400);
        const key = await this._S3Service.uploadLargeFile({
            file: req.file,
            path: `users/${req.user._id}`,
        });
        res.status(201).json({ message: "done", key });
    };
    //===============================uploadFiles==========================================
    uploadfiles = async (req, res) => {
        const files = req.files;
        if (!files?.length)
            throw new globalErrorHandling_js_1.AppError("attachments are required", 400);
        const keys = await this._S3Service.uploadFiles({
            files,
            path: `attachments/${req.user._id}`,
        });
        res.status(201).json({ message: "done", keys });
    };
    //===============================preSignedUrl==========================================
    preSignedUrl = async (req, res) => {
        const { fileName, ContentType } = req.body;
        const { Key, url } = await this._S3Service.createPreSignedUrl({
            ContentType,
            fileName,
            path: `users/${req.user._id}`,
        });
        const user = req.user;
        user.profileImage = Key;
        await user.save();
        res.status(200).json({ message: "done", Key, url });
    };
}
exports.default = new AuthService();
