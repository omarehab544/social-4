"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const commentSchema = new mongoose_1.default.Schema({
    content: { type: String, trim: true, minLength: 1, maxLength: 1000, required: true },
    postId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "Post", required: true },
    parentId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "Comment", default: null, immutable: true },
    createdBy: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true, id: false, toJSON: { virtuals: true }, toObject: { virtuals: true } });
commentSchema.index({ postId: 1, parentId: 1, createdAt: -1 });
commentSchema.index({ parentId: 1, createdAt: 1 });
commentSchema.virtual("repliesCount", {
    ref: "Comment",
    localField: "_id",
    foreignField: "parentId",
    count: true,
});
const commentModel = mongoose_1.default.model("Comment", commentSchema);
exports.default = commentModel;
