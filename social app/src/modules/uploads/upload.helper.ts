import type { Types } from "mongoose";
import { AppError } from "../../common/utils/globalErrorHandling.js";
import { UserRepository } from "../../DB/repositories/user.repository.js";

const ROOT = "social_media_app";

const userRepo = new UserRepository();

export const parseKey = (key: string) => {
  const parts = key.split("/");
  if (parts.length < 4 || parts[0] !== ROOT) return null;
  if (parts.some((part) => !part || part === "." || part === "..")) return null;
  return { folder: parts[1]!, ownerId: parts[2]! };
};

export const isOwner = (key: string, userId: Types.ObjectId) => parseKey(key)?.ownerId === userId.toString();

export const assertOwner = (keys: string[], userId: Types.ObjectId) => {
  for (const key of keys) {
    if (!parseKey(key)) throw new AppError(`invalid file key: ${key}`, 400);
    if (!isOwner(key, userId)) throw new AppError("you can only manage your own files", 403);
  }
};

export const assertCanRead = async (key: string, userId: Types.ObjectId) => {
  const parsed = parseKey(key);
  if (!parsed) throw new AppError("invalid file key", 400);
  if (parsed.ownerId === userId.toString()) return;

  if (parsed.folder === "users") {
    const isProfileImage = await userRepo.model.exists({ profileImage: key, isConfirmed: true });
    if (isProfileImage) return;
  }

  throw new AppError("you don't have access to this file", 403);
};

export const userFolder = (folderName: string, userId: Types.ObjectId) => `${folderName}/${userId}/`;
