"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.globalErrorHandling = exports.AppError = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const multer_1 = require("multer");
class AppError extends Error {
    statusCode;
    constructor(message, statusCode = 500) {
        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
    }
}
exports.AppError = AppError;
const normalizeError = (err) => {
    if (err instanceof mongoose_1.default.Error.ValidationError || err instanceof mongoose_1.default.Error.CastError) {
        return { statusCode: 400, message: err.message };
    }
    if (err instanceof multer_1.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE")
            return { statusCode: 413, message: "file is too large" };
        if (err.code === "LIMIT_FILE_COUNT")
            return { statusCode: 413, message: "too many files" };
        return { statusCode: 400, message: err.message };
    }
    if (err?.code === 11000)
        return { statusCode: 409, message: "resource already exists" };
    if (err?.name === "NoSuchKey")
        return { statusCode: 404, message: "file not found" };
    if (Number.isInteger(err?.statusCode) && err.statusCode >= 400 && err.statusCode < 600) {
        return { statusCode: err.statusCode, message: err.message };
    }
    return { statusCode: 500, message: "internal server error" };
};
const globalErrorHandling = (err, req, res, next) => {
    if (res.headersSent)
        return next(err);
    const { statusCode, message } = normalizeError(err);
    if (statusCode >= 500)
        console.error(err);
    res.status(statusCode).json({
        message,
        statusCode,
        ...(process.env.NODE_ENV === "development" && { stack: err?.stack }),
    });
};
exports.globalErrorHandling = globalErrorHandling;
