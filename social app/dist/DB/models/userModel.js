"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const user_enum_js_1 = require("../../common/enum/user.enum.js");
const hash_js_1 = require("../../common/middleware/security/hash.js");
const encrypt_js_1 = require("../../common/middleware/security/encrypt.js");
const sendEmail_js_1 = require("../../common/service/sendEmail.js");
const email_template_js_1 = require("../../common/utils/email.template.js");
const event_js_1 = require("../../common/utils/event.js");
const globalErrorHandling_js_1 = require("../../common/utils/globalErrorHandling.js");
const redis_service_js_1 = require("../../common/service/redis.service.js");
const userScheme = new mongoose_1.default.Schema({
    fName: { type: String, trim: true, minLength: 3, maxLength: 20, required: true },
    lName: { type: String, trim: true, minLength: 3, maxLength: 20, required: true },
    email: { type: String, trim: true, unique: true, required: true },
    password: { type: String, trim: true, required: true },
    gender: { type: String, enum: [user_enum_js_1.GenderEnum.female, user_enum_js_1.GenderEnum.male], default: user_enum_js_1.GenderEnum.male },
    role: { type: String, enum: [user_enum_js_1.RoleEnum.user, user_enum_js_1.RoleEnum.admin], default: user_enum_js_1.RoleEnum.user },
    phone: String,
    profileImage: String,
    isConfirmed: Boolean,
    isPrivate: { type: Boolean, default: false },
}, {
    timestamps: true,
    strictQuery: true
});
//------------------------------- document middleware: validate -------------------------------
userScheme.pre("validate", (function () {
    if (this.email)
        this.email = this.email.toLowerCase();
}));
//------------------------------- document middleware: save -------------------------------
userScheme.pre("save", (async function () {
    this.$locals.wasNew = this.isNew;
    if (this.isModified("password"))
        this.password = await (0, hash_js_1.Hash)(this.password);
    if (this.phone && this.isModified("phone"))
        this.phone = (0, encrypt_js_1.Encrypt)(this.phone);
}));
userScheme.post("save", (async function (doc) {
    if (!doc.$locals.wasNew || doc.isConfirmed)
        return;
    try {
        const otp = (0, sendEmail_js_1.generateOtp)();
        await (0, redis_service_js_1.setValue)({ key: `otp::${doc.email}`, value: await (0, hash_js_1.Hash)(otp), ttl: 10 * 60 });
        await (0, redis_service_js_1.setValue)({ key: `otp::max::${doc.email}`, value: 1, ttl: 5 * 60 });
        event_js_1.eventEmitter.emit("send-email", {
            to: doc.email,
            subject: "Confirm Email",
            html: (0, email_template_js_1.emailTemplate)(otp),
        });
    }
    catch (error) {
        console.error(`Failed to send confirmation otp to ${doc.email}:`, error.message);
    }
}));
userScheme.post("save", (function (error, _doc, next) {
    if (error?.name === "MongoServerError" && error.code === 11000) {
        return next(new globalErrorHandling_js_1.AppError("email already exist", 409));
    }
    next(error);
}));
//------------------------------- query middleware -------------------------------
userScheme.pre("findOneAndUpdate", (async function () {
    const update = this.getUpdate();
    if (!update || Array.isArray(update))
        return;
    const next = { ...update };
    if (update.$set)
        next.$set = { ...update.$set };
    for (const target of [next, next.$set]) {
        if (!target)
            continue;
        if (typeof target.password === "string")
            target.password = await (0, hash_js_1.Hash)(target.password);
        if (typeof target.phone === "string")
            target.phone = (0, encrypt_js_1.Encrypt)(target.phone);
    }
    this.setUpdate(next);
}));
//------------------------------- model middleware -------------------------------
userScheme.pre("insertMany", (async function (...args) {
    const input = args.find((arg) => arg && typeof arg === "object");
    if (!input)
        return;
    const docs = Array.isArray(input) ? input : [input];
    for (const doc of docs) {
        if (doc.email)
            doc.email = doc.email.toLowerCase();
        if (doc.password)
            doc.password = await (0, hash_js_1.Hash)(doc.password);
        if (doc.phone)
            doc.phone = (0, encrypt_js_1.Encrypt)(doc.phone);
    }
}));
const userModel = mongoose_1.default.models.User || mongoose_1.default.model("User", userScheme);
exports.default = userModel;
