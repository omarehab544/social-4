"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.S3Service = void 0;
const client_s3_1 = require("@aws-sdk/client-s3");
const config_service_1 = require("../../config/config.service");
const node_crypto_1 = require("node:crypto");
const multer_enum_js_1 = require("../enum/multer.enum.js");
const node_fs_1 = require("node:fs");
const lib_storage_1 = require("@aws-sdk/lib-storage");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
class S3Service {
    client;
    constructor() {
        this.client = new client_s3_1.S3Client({
            region: config_service_1.AWS_REGION,
            credentials: {
                accessKeyId: config_service_1.AWS_ACCESS_KEY,
                secretAccessKey: config_service_1.AWS_SECRET_ACCESS_KEY,
            }
        });
    }
    async uploadFile({ ACL = client_s3_1.ObjectCannedACL.private, path = "General", file, store_type = multer_enum_js_1.StoreEnum.memory, }) {
        const command = new client_s3_1.PutObjectCommand({
            Bucket: config_service_1.AWS_BUCKET_NAME,
            ACL,
            Key: `social_media_app/${path}/${(0, node_crypto_1.randomUUID)()}__${file.originalname}`,
            Body: store_type === multer_enum_js_1.StoreEnum.memory ? file.buffer : (0, node_fs_1.createReadStream)(file.path),
            ContentType: file.mimetype,
        });
        await this.client.send(command);
        return command.input.Key;
    }
    async uploadLargeFile({ ACL = client_s3_1.ObjectCannedACL.private, path = "General", file, store_type = multer_enum_js_1.StoreEnum.disk, }) {
        const command = new lib_storage_1.Upload({
            client: this.client,
            params: {
                Bucket: config_service_1.AWS_BUCKET_NAME,
                ACL,
                Key: `social_media_app/${path}/${(0, node_crypto_1.randomUUID)()}__${file.originalname}`,
                Body: store_type === multer_enum_js_1.StoreEnum.memory ? file.buffer : (0, node_fs_1.createReadStream)(file.path),
                ContentType: file.mimetype,
            },
        });
        const result = await command.done();
        return result.Key;
    }
    async uploadFiles({ ACL = client_s3_1.ObjectCannedACL.private, path = "General", files, store_type = multer_enum_js_1.StoreEnum.disk, isLarge = false, }) {
        let keys;
        if (isLarge) {
            keys = await Promise.all(files.map((file) => {
                return this.uploadLargeFile({ file, path, store_type, ACL });
            }));
        }
        else {
            keys = await Promise.all(files.map((file) => {
                return this.uploadFile({ file, path, store_type, ACL });
            }));
        }
        return keys;
    }
    async getFile(Key) {
        const command = new client_s3_1.GetObjectCommand({
            Key,
            Bucket: config_service_1.AWS_BUCKET_NAME,
        });
        return await this.client.send(command);
    }
    async getFiles(folderName) {
        const command = new client_s3_1.ListObjectsCommand({
            Prefix: `social_media_app/${folderName}`,
            Bucket: config_service_1.AWS_BUCKET_NAME
        });
        return await this.client.send(command);
    }
    async deleteFile(Key) {
        const command = new client_s3_1.DeleteObjectCommand({
            Key,
            Bucket: config_service_1.AWS_BUCKET_NAME
        });
        return await this.client.send(command);
    }
    async deleteFiles(Keys) {
        const mappedKeys = Keys.map((k) => {
            return { Key: k };
        });
        const command = new client_s3_1.DeleteObjectsCommand({
            Bucket: config_service_1.AWS_BUCKET_NAME,
            Delete: {
                Objects: mappedKeys
            }
        });
        return await this.client.send(command);
    }
    async deleteFolder(folderName) {
        const { Contents } = await this.getFiles(folderName);
        const mappedData = Contents?.map((k) => k.Key).filter((k) => Boolean(k)) ?? [];
        if (mappedData.length === 0) {
            return { deletedCount: 0, message: "No files found" };
        }
        return await this.deleteFiles(mappedData);
    }
    async createPreSignedUrl({ path, ContentType, fileName, expiresIn = 60 }) {
        const Key = `social_media_app/${path}/${(0, node_crypto_1.randomUUID)()}__${fileName}`;
        const command = new client_s3_1.PutObjectCommand({
            Bucket: config_service_1.AWS_BUCKET_NAME,
            Key,
            ContentType,
        });
        const url = await (0, s3_request_presigner_1.getSignedUrl)(this.client, command, { expiresIn });
        return { url, Key };
    }
    async getPreSignedUrl({ Key, expiresIn = 60, download, }) {
        const command = new client_s3_1.GetObjectCommand({
            Key,
            Bucket: config_service_1.AWS_BUCKET_NAME,
            ResponseContentDisposition: download ? `attachment; filename="${Key.split("/").pop()}"` : undefined,
        });
        const url = await (0, s3_request_presigner_1.getSignedUrl)(this.client, command, { expiresIn });
        return url;
    }
}
exports.S3Service = S3Service;
