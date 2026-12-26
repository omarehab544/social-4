"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userFolder = exports.assertCanRead = exports.assertOwner = exports.isOwner = exports.parseKey = void 0;
const globalErrorHandling_js_1 = require("../../common/utils/globalErrorHandling.js");
const user_repository_js_1 = require("../../DB/repositories/user.repository.js");
const ROOT = "social_media_app";
const userRepo = new user_repository_js_1.UserRepository();
const parseKey = (key) => {
    const parts = key.split("/");
    if (parts.length < 4 || parts[0] !== ROOT)
        return null;
    if (parts.some((part) => !part || part === "." || part === ".."))
        return null;
    return { folder: parts[1], ownerId: parts[2] };
};
exports.parseKey = parseKey;
const isOwner = (key, userId) => (0, exports.parseKey)(key)?.ownerId === userId.toString();
exports.isOwner = isOwner;
const assertOwner = (keys, userId) => {
    for (const key of keys) {
        if (!(0, exports.parseKey)(key))
            throw new globalErrorHandling_js_1.AppError(`invalid file key: ${key}`, 400);
        if (!(0, exports.isOwner)(key, userId))
            throw new globalErrorHandling_js_1.AppError("you can only manage your own files", 403);
    }
};
exports.assertOwner = assertOwner;
const assertCanRead = async (key, userId) => {
    const parsed = (0, exports.parseKey)(key);
    if (!parsed)
        throw new globalErrorHandling_js_1.AppError("invalid file key", 400);
    if (parsed.ownerId === userId.toString())
        return;
    if (parsed.folder === "users") {
        const isProfileImage = await userRepo.model.exists({ profileImage: key, isConfirmed: true });
        if (isProfileImage)
            return;
    }
    throw new globalErrorHandling_js_1.AppError("you don't have access to this file", 403);
};
exports.assertCanRead = assertCanRead;
const userFolder = (folderName, userId) => `${folderName}/${userId}/`;
exports.userFolder = userFolder;
