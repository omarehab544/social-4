"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const upload_service_js_1 = __importDefault(require("./upload.service.js"));
const validation_js_1 = require("../../common/middleware/validation.js");
const authentication_js_1 = require("../../common/middleware/authentication.js");
const upload_validation_js_1 = require("./upload.validation.js");
const uploadRouter = (0, express_1.Router)();
uploadRouter.use(authentication_js_1.authentication);
uploadRouter.delete("/", (0, validation_js_1.Validation)(upload_validation_js_1.deleteFilesSchema), upload_service_js_1.default.deleteFiles);
uploadRouter.delete("/single", (0, validation_js_1.Validation)(upload_validation_js_1.fileKeySchema), upload_service_js_1.default.deleteFile);
uploadRouter.delete("/folder", (0, validation_js_1.Validation)(upload_validation_js_1.folderSchema), upload_service_js_1.default.deleteFolder);
uploadRouter.get("/files", (0, validation_js_1.Validation)(upload_validation_js_1.folderSchema), upload_service_js_1.default.getFiles);
uploadRouter.get("/pre-signed/*path", upload_service_js_1.default.getPreSignedUrl);
uploadRouter.get("/*path", upload_service_js_1.default.getFile);
exports.default = uploadRouter;
