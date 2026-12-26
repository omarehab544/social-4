"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const globalErrorHandling_js_1 = require("../../common/utils/globalErrorHandling.js");
const post_repository_js_1 = require("../../DB/repositories/post.repository.js");
const comment_repository_js_1 = require("../../DB/repositories/comment.repository.js");
const post_helper_js_1 = require("./post.helper.js");
const user_repository_js_1 = require("../../DB/repositories/user.repository.js");
const notification_helper_js_1 = require("../notifications/notification.helper.js");
const notification_enum_js_1 = require("../../common/enum/notification.enum.js");
const followModel_js_1 = __importDefault(require("../../DB/models/followModel.js"));
const user_enum_js_1 = require("../../common/enum/user.enum.js");
const post_validation_js_1 = require("./post.validation.js");
class PostService {
    _postRepo = new post_repository_js_1.PostRepository();
    _commentRepo = new comment_repository_js_1.CommentRepository();
    _userRepo = new user_repository_js_1.UserRepository();
    //===============================createPost==========================================
    createPost = async (req, res) => {
        const { content } = post_validation_js_1.createPostSchema.body.parse(req.body);
        const post = await this._postRepo.create({ content, createdBy: req.user._id });
        res.status(201).json({ message: "post created", post });
    };
    //===============================getMyPosts==========================================
    getMyPosts = async (req, res) => {
        const { page, limit } = post_validation_js_1.paginationQuery.parse(req.query);
        const filter = { createdBy: req.user._id };
        const [posts, total] = await Promise.all([
            this._postRepo.find({
                filter,
                options: { sort: { createdAt: -1 }, skip: (page - 1) * limit, limit, populate: post_helper_js_1.AUTHOR_POPULATE },
            }),
            this._postRepo.countDocuments({ filter }),
        ]);
        res.status(200).json({
            message: "done",
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            posts,
        });
    };
    //===============================getFeed==========================================
    getFeed = async (req, res) => {
        const { page, limit } = post_validation_js_1.paginationQuery.parse(req.query);
        const me = req.user._id;
        const following = await followModel_js_1.default
            .find({ follower: me, status: user_enum_js_1.FollowStatusEnum.accepted })
            .distinct("following");
        const filter = { createdBy: { $in: [me, ...following] } };
        const [posts, total] = await Promise.all([
            this._postRepo.find({
                filter,
                options: { sort: { createdAt: -1, _id: -1 }, skip: (page - 1) * limit, limit, populate: post_helper_js_1.AUTHOR_POPULATE },
            }),
            this._postRepo.countDocuments({ filter }),
        ]);
        res.status(200).json({
            message: "done",
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            posts,
        });
    };
    //===============================getUserPosts==========================================
    getUserPosts = async (req, res) => {
        const { userId } = req.params;
        const { page, limit } = post_validation_js_1.paginationQuery.parse(req.query);
        const author = await this._userRepo.findOne({
            filter: { _id: userId, isConfirmed: true },
            projection: { _id: 1 },
        });
        if (!author)
            throw new globalErrorHandling_js_1.AppError("user not exist", 404);
        if (!(await (0, post_helper_js_1.canViewUserContent)(req.user._id, author._id))) {
            throw new globalErrorHandling_js_1.AppError("this account is private", 403);
        }
        const filter = { createdBy: author._id };
        const [posts, total] = await Promise.all([
            this._postRepo.find({
                filter,
                options: { sort: { createdAt: -1, _id: -1 }, skip: (page - 1) * limit, limit, populate: post_helper_js_1.AUTHOR_POPULATE },
            }),
            this._postRepo.countDocuments({ filter }),
        ]);
        res.status(200).json({
            message: "done",
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            posts,
        });
    };
    //===============================getPost==========================================
    getPost = async (req, res) => {
        const { postId } = req.params;
        const post = await (0, post_helper_js_1.getVisiblePost)(postId, req.user._id);
        await post.populate(post_helper_js_1.AUTHOR_POPULATE);
        res.status(200).json({ message: "done", post });
    };
    //===============================updatePost==========================================
    updatePost = async (req, res) => {
        const { postId } = req.params;
        const { content } = post_validation_js_1.updatePostSchema.body.parse(req.body);
        const post = await this._postRepo.findById({ id: postId });
        if (!post)
            throw new globalErrorHandling_js_1.AppError("post not found", 404);
        if (!post.createdBy.equals(req.user._id)) {
            throw new globalErrorHandling_js_1.AppError("only the post owner can update this post", 403);
        }
        post.content = content;
        await post.save();
        res.status(200).json({ message: "post updated", post });
    };
    //===============================deletePost==========================================
    deletePost = async (req, res) => {
        const { postId } = req.params;
        const post = await this._postRepo.findById({ id: postId });
        if (!post)
            throw new globalErrorHandling_js_1.AppError("post not found", 404);
        if (!post.createdBy.equals(req.user._id)) {
            throw new globalErrorHandling_js_1.AppError("only the post owner can delete this post", 403);
        }
        await post.deleteOne();
        await this._commentRepo.deleteMany({ filter: { postId: post._id } });
        await (0, notification_helper_js_1.removeNotifications)({
            target_id: post._id,
            type: { $in: [notification_enum_js_1.NotificationTypeEnum.comment, notification_enum_js_1.NotificationTypeEnum.reply] },
        });
        res.status(200).json({ message: "post deleted" });
    };
}
exports.default = new PostService();
