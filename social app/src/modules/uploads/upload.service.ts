import type { Request, Response } from "express";
import { pipeline } from "node:stream/promises";
import { S3Service } from "../../common/service/s3.service.js";
import { UserRepository } from "../../DB/repositories/user.repository.js";
import { assertCanRead, assertOwner, userFolder } from "./upload.helper.js";
import type { DeleteFilesDto, FileKeyDto, FolderDto } from "./upload.validation.js";

class UploadService {
  private readonly _S3Service = new S3Service();
  private readonly _userRepo = new UserRepository();

  private clearProfileImage = async (req: Request, keys: string[]) => {
    const user = req.user!;
    if (user.profileImage && keys.includes(user.profileImage)) {
      await this._userRepo.model.updateOne({ _id: user._id }, { $unset: { profileImage: 1 } });
    }
  };

  //===============================deleteFiles==========================================

  deleteFiles = async (req: Request, res: Response) => {
    const { keys }: DeleteFilesDto = req.body;
    assertOwner(keys, req.user!._id);

    const data = await this._S3Service.deleteFiles(keys);
    await this.clearProfileImage(req, keys);

    res.status(200).json({ message: "files deleted", data });
  };

  //===============================deleteFile==========================================

  deleteFile = async (req: Request, res: Response) => {
    const { key } = req.query as FileKeyDto;
    assertOwner([key], req.user!._id);

    const data = await this._S3Service.deleteFile(key);
    await this.clearProfileImage(req, [key]);

    res.status(200).json({ message: "file deleted", data });
  };

  //===============================deleteFolder==========================================

  deleteFolder = async (req: Request, res: Response) => {
    const { folderName } = req.query as FolderDto;
    const prefix = userFolder(folderName, req.user!._id);

    const data = await this._S3Service.deleteFolder(prefix);
    if (req.user!.profileImage?.startsWith(`social_media_app/${prefix}`)) {
      await this.clearProfileImage(req, [req.user!.profileImage]);
    }

    res.status(200).json({ message: "folder deleted", data });
  };

  //===============================getFiles==========================================

  getFiles = async (req: Request, res: Response) => {
    const { folderName } = req.query as FolderDto;
    const { Contents } = await this._S3Service.getFiles(userFolder(folderName, req.user!._id));
    const data = Contents?.map((file) => ({ key: file.Key })) ?? [];
    res.status(200).json({ message: "done", data });
  };

  //===============================getPreSignedUrl==========================================

  getPreSignedUrl = async (req: Request, res: Response) => {
    const { path } = req.params as unknown as { path: string[] };
    const { download } = req.query as { download?: string };
    const Key = path.join("/");

    await assertCanRead(Key, req.user!._id);

    const url = await this._S3Service.getPreSignedUrl({ Key, download });
    res.status(200).json({ message: "done", url });
  };

  //===============================getFile==========================================

  getFile = async (req: Request, res: Response) => {
    const { path } = req.params as unknown as { path: string[] };
    const Key = path.join("/");

    await assertCanRead(Key, req.user!._id);

    const result = await this._S3Service.getFile(Key);

    if (result.ContentType) res.setHeader("Content-Type", result.ContentType);
    res.setHeader("cross-origin-resource-policy", "cross-origin");
    if (req.query.download === "true") {
      res.setHeader("Content-Disposition", `attachment; filename="${path.at(-1)}"`);
    }

    await pipeline(result.Body as NodeJS.ReadableStream, res);
  };
}

export default new UploadService();
