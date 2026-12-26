import { Router } from "express";
import AS from "./auth.service.js";
import { Validation } from "../../common/middleware/validation.js";
import { authentication } from "../../common/middleware/authentication.js";
import {
  confirmEmailSchema,
  forgetPasswordSchema,
  preSignedUrlSchema,
  refreshTokenSchema,
  resendOtpSchema,
  resetPasswordSchema,
  signInSchema,
  signInWithGoogleSchema,
  signUpSchema,
} from "./auth.validation.js";
import { multerCloud } from "../../common/middleware/multer.cloud.js";
import { StoreEnum } from "../../common/enum/multer.enum.js";

const authRouter = Router();

authRouter.post("/signup", Validation(signUpSchema), AS.signUp);
authRouter.patch("/confirmEmail", Validation(confirmEmailSchema), AS.confirmEmail);
authRouter.patch("/resendOtp", Validation(resendOtpSchema), AS.reSendOtp);
authRouter.post("/signin", Validation(signInSchema), AS.signIn);
authRouter.post("/signin/google", Validation(signInWithGoogleSchema), AS.signInWithGoogle);
authRouter.post("/refresh-token", Validation(refreshTokenSchema), AS.refreshToken);
authRouter.patch("/logout", authentication, AS.logout);
authRouter.patch("/forgetPassword", Validation(forgetPasswordSchema), AS.forgetPassword);
authRouter.patch("/resetPassword", Validation(resetPasswordSchema), AS.resetPassword);
authRouter.post("/uploads", authentication, multerCloud({}).single("attachment"), AS.uploadFile);
authRouter.post("/upload-large-file", authentication, multerCloud({ storeType: StoreEnum.disk }).single("attachment"), AS.uploadLargeFile);
authRouter.post("/upload-files", authentication, multerCloud({ storeType: StoreEnum.disk }).array("attachments"), AS.uploadfiles);
authRouter.post("/pre-signed-url", authentication, Validation(preSignedUrlSchema), AS.preSignedUrl);

export default authRouter;