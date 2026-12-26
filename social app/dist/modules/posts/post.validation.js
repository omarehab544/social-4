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
exports.userPostsSchema = exports.updatePostSchema = exports.postIdSchema = exports.getMyPostsSchema = exports.createPostSchema = exports.paginationQuery = exports.objectId = void 0;
const z = __importStar(require("zod"));
const mongoose_1 = require("mongoose");
const objectId = (name) => z.string().refine((val) => mongoose_1.Types.ObjectId.isValid(val), `invalid ${name}`);
exports.objectId = objectId;
exports.paginationQuery = z.strictObject({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
});
const content = (max) => z.string().trim().min(1).max(max);
exports.createPostSchema = {
    body: z.strictObject({
        content: content(5000),
    }),
};
exports.getMyPostsSchema = {
    query: exports.paginationQuery,
};
exports.postIdSchema = {
    params: z.strictObject({
        postId: (0, exports.objectId)("post id"),
    }),
};
exports.updatePostSchema = {
    params: exports.postIdSchema.params,
    body: z.strictObject({
        content: content(5000),
    }),
};
exports.userPostsSchema = {
    params: z.strictObject({
        userId: (0, exports.objectId)("user id"),
    }),
    query: exports.paginationQuery,
};
