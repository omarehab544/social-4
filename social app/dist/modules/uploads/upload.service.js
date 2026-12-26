"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const promises_1 = require("node:stream/promises");
const s3_service_js_1 = require("../../common/service/s3.service.js");
const user_repository_js_1 = require("../../DB/repositories/user.repository.js");
const upload_helper_js_1 = require("./upload.helper.js");
class UploadService {
    _S3Service = new s3_service_js_1.S3Service();
    _userRepo = new user_repository_js_1.UserRepository();
    clearProfileImage = async (req, keys) => {
        const user = req.user;
        if (user.profileImage && keys.includes(user.profileImage)) {
            await this._userRepo.model.updateOne({ _id: user._id }, { $unset: { profileImage: 1 } });
        }
    };
    //===============================deleteFiles==========================================
    deleteFiles = async (req, res) => {
        const { keys } = req.body;
        (0, upload_helper_js_1.assertOwner)(keys, req.user._id);
        const data = await this._S3Service.deleteFiles(keys);
        await this.clearProfileImage(req, keys);
        res.status(200).json({ message: "files deleted", data });
    };
    //===============================deleteFile==========================================
    deleteFile = async (req, res) => {
        const { key } = req.query;
        (0, upload_helper_js_1.assertOwner)([key], req.user._id);
        const data = await this._S3Service.deleteFile(key);
        await this.clearProfileImage(req, [key]);
        res.status(200).json({ message: "file deleted", data });
    };
    //===============================deleteFolder==========================================
    deleteFolder = async (req, res) => {
        const { folderName } = req.query;
        const prefix = (0, upload_helper_js_1.userFolder)(folderName, req.user._id);
        const data = await this._S3Service.deleteFolder(prefix);
        if (req.user.profileImage?.startsWith(`social_media_app/${prefix}`)) {
            await this.clearProfileImage(req, [req.user.profileImage]);
        }
        res.status(200).json({ message: "folder deleted", data });
    };
    //===============================getFiles==========================================
    getFiles = async (req, res) => {
        const { folderName } = req.query;
        const { Contents } = await this._S3Service.getFiles((0, upload_helper_js_1.userFolder)(folderName, req.user._id));
        const data = Contents?.map((file) => ({ key: file.Key })) ?? [];
        res.status(200).json({ message: "done", data });
    };
    //===============================getPreSignedUrl==========================================
    getPreSignedUrl = async (req, res) => {
        const { path } = req.params;
        const { download } = req.query;
        const Key = path.join("/");
        await (0, upload_helper_js_1.assertCanRead)(Key, req.user._id);
        const url = await this._S3Service.getPreSignedUrl({ Key, download });
        res.status(200).json({ message: "done", url });
    };
    //===============================getFile==========================================
    getFile = async (req, res) => {
        const { path } = req.params;
        const Key = path.join("/");
        await (0, upload_helper_js_1.assertCanRead)(Key, req.user._id);
        const result = await this._S3Service.getFile(Key);
        if (result.ContentType)
            res.setHeader("Content-Type", result.ContentType);
        res.setHeader("cross-origin-resource-policy", "cross-origin");
        if (req.query.download === "true") {
            res.setHeader("Content-Disposition", `attachment; filename="${path.at(-1)}"`);
        }
        await (0, promises_1.pipeline)(result.Body, res);
    };
}
exports.default = new UploadService();
