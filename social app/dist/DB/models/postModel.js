"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const postSchema = new mongoose_1.default.Schema({
    content: { type: String, trim: true, minLength: 1, maxLength: 5000, required: true },
    createdBy: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });
postSchema.index({ createdBy: 1, createdAt: -1 });
const postModel = mongoose_1.default.model("Post", postSchema);
exports.default = postModel;
