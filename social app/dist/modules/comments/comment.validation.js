"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateCommentSchema = exports.commentIdSchema = exports.getCommentRepliesSchema = exports.getPostCommentsSchema = exports.createCommentSchema = exports.createCommentBody = exports.commentBody = void 0;
const z = __importStar(require("zod"));
const post_validation_js_1 = require("../posts/post.validation.js");
const postParams = z.strictObject({
    postId: (0, post_validation_js_1.objectId)("post id"),
});
const commentParams = z.strictObject({
    postId: (0, post_validation_js_1.objectId)("post id"),
    commentId: (0, post_validation_js_1.objectId)("comment id"),
});
exports.commentBody = z.strictObject({
    content: z.string().trim().min(1).max(1000),
});
exports.createCommentBody = exports.commentBody.extend({
    parentId: (0, post_validation_js_1.objectId)("parent id").nullish(),
});
exports.createCommentSchema = {
    params: postParams,
    body: exports.createCommentBody,
};
exports.getPostCommentsSchema = {
    params: postParams,
    query: post_validation_js_1.paginationQuery,
};
exports.getCommentRepliesSchema = {
    params: commentParams,
    query: post_validation_js_1.paginationQuery,
};
exports.commentIdSchema = {
    params: commentParams,
};
exports.updateCommentSchema = {
    params: commentParams,
    body: exports.commentBody,
};
