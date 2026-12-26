"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.multerCloud = exports.MaxFileSize = void 0;
const multer_1 = __importDefault(require("multer"));
const node_os_1 = require("node:os");
const globalErrorHandling_js_1 = require("../utils/globalErrorHandling.js");
const multer_enum_js_1 = require("../enum/multer.enum.js");
const MB = 1024 * 1024;
exports.MaxFileSize = {
    [multer_enum_js_1.StoreEnum.memory]: 5 * MB,
    [multer_enum_js_1.StoreEnum.disk]: 50 * MB,
};
const multerCloud = ({ customTypes = multer_enum_js_1.MulterEnum.image, storeType = multer_enum_js_1.StoreEnum.memory, maxFileSize = exports.MaxFileSize[storeType], maxFiles = 10, }) => {
    const storage = storeType === multer_enum_js_1.StoreEnum.memory
        ? multer_1.default.memoryStorage()
        : multer_1.default.diskStorage({
            destination: (0, node_os_1.tmpdir)(),
            filename: (req, file, cb) => {
                cb(null, Date.now() + "-" + Math.random() + "-" + file.originalname);
            },
        });
    function fileFilter(req, file, cb) {
        if (customTypes?.includes(file.mimetype)) {
            cb(null, true);
        }
        else {
            cb(new globalErrorHandling_js_1.AppError("invalid file type", 400));
        }
    }
    return (0, multer_1.default)({
        storage,
        fileFilter,
        limits: { fileSize: maxFileSize, files: maxFiles },
    });
};
exports.multerCloud = multerCloud;
