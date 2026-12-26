"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getVisiblePost = exports.canViewUserContent = exports.AUTHOR_POPULATE = void 0;
const followModel_js_1 = __importDefault(require("../../DB/models/followModel.js"));
const user_enum_js_1 = require("../../common/enum/user.enum.js");
const globalErrorHandling_js_1 = require("../../common/utils/globalErrorHandling.js");
const post_repository_js_1 = require("../../DB/repositories/post.repository.js");
const user_repository_js_1 = require("../../DB/repositories/user.repository.js");
const postRepo = new post_repository_js_1.PostRepository();
const userRepo = new user_repository_js_1.UserRepository();
exports.AUTHOR_POPULATE = { path: "createdBy", select: "fName lName profileImage" };
const canViewUserContent = async (viewerId, authorId) => {
    if (viewerId.equals(authorId))
        return true;
    const author = await userRepo.findById({ id: authorId, projection: { isPrivate: 1 } });
    if (!author)
        return false;
    if (!author.isPrivate)
        return true;
    const follow = await followModel_js_1.default.exists({
        follower: viewerId,
        following: authorId,
        status: user_enum_js_1.FollowStatusEnum.accepted,
    });
    return !!follow;
};
exports.canViewUserContent = canViewUserContent;
const getVisiblePost = async (postId, viewerId) => {
    const post = await postRepo.findById({ id: postId });
    if (!post)
        throw new globalErrorHandling_js_1.AppError("post not found", 404);
    if (!(await (0, exports.canViewUserContent)(viewerId, post.createdBy))) {
        throw new globalErrorHandling_js_1.AppError("this account is private", 403);
    }
    return post;
};
exports.getVisiblePost = getVisiblePost;
