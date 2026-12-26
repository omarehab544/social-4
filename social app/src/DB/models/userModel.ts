import mongoose, { type HydratedDocument } from "mongoose";
import { GenderEnum, RoleEnum } from "../../common/enum/user.enum.js";
import { Hash } from "../../common/middleware/security/hash.js";
import { Encrypt } from "../../common/middleware/security/encrypt.js";
import { generateOtp } from "../../common/service/sendEmail.js";
import { emailTemplate } from "../../common/utils/email.template.js";
import { eventEmitter } from "../../common/utils/event.js";
import { AppError } from "../../common/utils/globalErrorHandling.js";
import { setValue } from "../../common/service/redis.service.js";



export interface IUser {
  fName: string,
  lName: string,
  email: string,
  password: string,
  gender?: GenderEnum,
  role?: RoleEnum,
  isConfirmed?: boolean,
  phone?: string,
  profileImage?: string,
  isPrivate?: boolean,
}

type UserDoc = HydratedDocument<IUser>;

const userScheme = new mongoose.Schema<IUser>({
  fName: { type: String, trim: true, minLength: 3, maxLength: 20, required: true },
  lName: { type: String, trim: true, minLength: 3, maxLength: 20, required: true },
  email: { type: String, trim: true, unique: true, required: true },
  password: { type: String, trim: true, required: true },
  gender: { type: String, enum: [GenderEnum.female, GenderEnum.male], default: GenderEnum.male },
  role: { type: String, enum: [RoleEnum.user, RoleEnum.admin], default: RoleEnum.user },
  phone: String,
  profileImage: String,
  isConfirmed: Boolean,
  isPrivate: { type: Boolean, default: false },
}, {
  timestamps: true,
  strictQuery: true
})


//------------------------------- document middleware: validate -------------------------------


userScheme.pre("validate", (function (this: UserDoc) {
  if (this.email) this.email = this.email.toLowerCase();
}) as any);

//------------------------------- document middleware: save -------------------------------


userScheme.pre("save", (async function (this: UserDoc) {
  
  this.$locals.wasNew = this.isNew;

  if (this.isModified("password")) this.password = await Hash(this.password);
  if (this.phone && this.isModified("phone")) this.phone = Encrypt(this.phone);
}) as any);


userScheme.post("save", (async function (doc: UserDoc) {
  if (!doc.$locals.wasNew || doc.isConfirmed) return;

  try {
    const otp = generateOtp();

    await setValue({ key: `otp::${doc.email}`, value: await Hash(otp), ttl: 10 * 60 });
    await setValue({ key: `otp::max::${doc.email}`, value: 1, ttl: 5 * 60 });

    eventEmitter.emit("send-email", {
      to: doc.email,
      subject: "Confirm Email",
      html: emailTemplate(otp),
    });
  } catch (error) {
    
    console.error(`Failed to send confirmation otp to ${doc.email}:`, (error as Error).message);
  }
}) as any);


userScheme.post("save", (function (error: any, _doc: any, next: (err?: Error) => void) {
  if (error?.name === "MongoServerError" && error.code === 11000) {
    return next(new AppError("email already exist", 409));
  }
  next(error);
}) as any);

//------------------------------- query middleware -------------------------------


userScheme.pre("findOneAndUpdate", (async function (this: any) {
  const update = this.getUpdate() as any;
  if (!update || Array.isArray(update)) return;

  const next = { ...update };
  if (update.$set) next.$set = { ...update.$set };

  for (const target of [next, next.$set]) {
    if (!target) continue;
    if (typeof target.password === "string") target.password = await Hash(target.password);
    if (typeof target.phone === "string") target.phone = Encrypt(target.phone);
  }

  this.setUpdate(next);
}) as any);

//------------------------------- model middleware -------------------------------


userScheme.pre("insertMany", (async function (...args: any[]) {
  const input = args.find((arg) => arg && typeof arg === "object");
  if (!input) return;

  const docs: Partial<IUser>[] = Array.isArray(input) ? input : [input];

  for (const doc of docs) {
    if (doc.email) doc.email = doc.email.toLowerCase();
    if (doc.password) doc.password = await Hash(doc.password);
    if (doc.phone) doc.phone = Encrypt(doc.phone);
  }
}) as any);

const userModel = mongoose.models.User || mongoose.model<IUser>("User", userScheme)
export default userModel
