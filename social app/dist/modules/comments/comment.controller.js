"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const comment_service_js_1 = __importDefault(require("./comment.service.js"));
const validation_js_1 = require("../../common/middleware/validation.js");
const authentication_js_1 = require("../../common/middleware/authentication.js");
const comment_validation_js_1 = require("./comment.validation.js");
const commentRouter = (0, express_1.Router)({ mergeParams: true });
commentRouter.post("/", authentication_js_1.authentication, (0, validation_js_1.Validation)(comment_validation_js_1.createCommentSchema), comment_service_js_1.default.createComment);
commentRouter.get("/", authentication_js_1.authentication, (0, validation_js_1.Validation)(comment_validation_js_1.getPostCommentsSchema), comment_service_js_1.default.getPostComments);
commentRouter.get("/:commentId", authentication_js_1.authentication, (0, validation_js_1.Validation)(comment_validation_js_1.commentIdSchema), comment_service_js_1.default.getComment);
commentRouter.get("/:commentId/replies", authentication_js_1.authentication, (0, validation_js_1.Validation)(comment_validation_js_1.getCommentRepliesSchema), comment_service_js_1.default.getCommentReplies);
commentRouter.patch("/:commentId", authentication_js_1.authentication, (0, validation_js_1.Validation)(comment_validation_js_1.updateCommentSchema), comment_service_js_1.default.updateComment);
commentRouter.delete("/:commentId", authentication_js_1.authentication, (0, validation_js_1.Validation)(comment_validation_js_1.commentIdSchema), comment_service_js_1.default.deleteComment);
exports.default = commentRouter;
