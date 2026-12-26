import type { Request } from "express";
import multer from "multer";
import { tmpdir } from "node:os";
import { AppError } from "../utils/globalErrorHandling.js";
import { MulterEnum, StoreEnum } from "../enum/multer.enum.js";

const MB = 1024 * 1024;

export const MaxFileSize = {
  [StoreEnum.memory]: 5 * MB,
  [StoreEnum.disk]: 50 * MB,
};

export const multerCloud = ({
  customTypes = MulterEnum.image,
  storeType = StoreEnum.memory,
  maxFileSize = MaxFileSize[storeType],
  maxFiles = 10,
}: {
  customTypes?: string[];
  storeType?: StoreEnum;
  maxFileSize?: number;
  maxFiles?: number;
}) => {
  const storage =
    storeType === StoreEnum.memory
      ? multer.memoryStorage()
      : multer.diskStorage({
          destination: tmpdir(),
          filename: (req, file, cb) => {
            cb(null, Date.now() + "-" + Math.random() + "-" + file.originalname);
          },
        });

  function fileFilter(req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) {
    if (customTypes?.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError("invalid file type", 400));
    }
  }

  return multer({
    storage,
    fileFilter,
    limits: { fileSize: maxFileSize, files: maxFiles },
  });
};
