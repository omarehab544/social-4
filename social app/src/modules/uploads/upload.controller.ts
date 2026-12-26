import { Router } from "express";
import UPS from "./upload.service.js";
import { Validation } from "../../common/middleware/validation.js";
import { authentication } from "../../common/middleware/authentication.js";
import { deleteFilesSchema, fileKeySchema, folderSchema } from "./upload.validation.js";

const uploadRouter = Router();

uploadRouter.use(authentication);

uploadRouter.delete("/", Validation(deleteFilesSchema), UPS.deleteFiles);
uploadRouter.delete("/single", Validation(fileKeySchema), UPS.deleteFile);
uploadRouter.delete("/folder", Validation(folderSchema), UPS.deleteFolder);
uploadRouter.get("/files", Validation(folderSchema), UPS.getFiles);
uploadRouter.get("/pre-signed/*path", UPS.getPreSignedUrl);
uploadRouter.get("/*path", UPS.getFile);

export default uploadRouter;
