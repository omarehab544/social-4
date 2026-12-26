"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_crypto_1 = require("node:crypto");
const mongoose_1 = __importDefault(require("mongoose"));
const notification_enum_js_1 = require("../../common/enum/notification.enum.js");
const notificationSchema = new mongoose_1.default.Schema({
    notification_id: { type: String, default: () => (0, node_crypto_1.randomUUID)(), unique: true, immutable: true, required: true },
    recipient_id: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User", immutable: true, required: true },
    sender_id: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User", immutable: true, required: true },
    type: { type: String, enum: Object.values(notification_enum_js_1.NotificationTypeEnum), immutable: true, required: true },
    target_id: { type: mongoose_1.default.Schema.Types.ObjectId, immutable: true, required: true },
    comment_id: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "Comment", immutable: true },
    is_seen: { type: Boolean, default: false, required: true },
    created_at: { type: Date, default: Date.now, immutable: true, required: true },
}, { collection: "notifications", versionKey: false });
notificationSchema.index({ recipient_id: 1, created_at: -1 });
notificationSchema.index({ recipient_id: 1, is_seen: 1, created_at: -1 });
notificationSchema.index({ target_id: 1, type: 1 });
notificationSchema.index({ comment_id: 1 }, { sparse: true });
const notificationModel = mongoose_1.default.model("Notification", notificationSchema);
exports.default = notificationModel;
