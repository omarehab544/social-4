import * as z from "zod";

export const deleteFilesSchema = {
  body: z.strictObject({
    keys: z.array(z.string().min(1)).min(1).max(1000),
  }),
};

export const fileKeySchema = {
  query: z.strictObject({
    key: z.string().min(1),
  }),
};

export const folderSchema = {
  query: z.strictObject({
    folderName: z
      .string()
      .trim()
      .regex(/^[\w-]{1,50}$/, "folderName must be a single folder name like users or attachments"),
  }),
};

export type DeleteFilesDto = z.infer<typeof deleteFilesSchema.body>;
export type FileKeyDto = z.infer<typeof fileKeySchema.query>;
export type FolderDto = z.infer<typeof folderSchema.query>;
