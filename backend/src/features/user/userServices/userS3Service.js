import {
    PutObjectCommand,
    DeleteObjectCommand,
    GetObjectCommand,
} from "@aws-sdk/client-s3";

import { randomUUID } from "crypto";
import s3 from "../../../config/s3.js";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

//---------------------------------------------------------
//Upload Image - User Profile

const uploadUserProfileImageService = async (file) => {
    if (!file || !file.buffer || !file.originalname || !file.mimetype) {
        throw new Error("Invalid image file");
    }
    const fileExtension = file.originalname.split(".").pop();
    const key = `profile-images/${randomUUID()}.${fileExtension}`;

    const command = new PutObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
    });

    await s3.send(command);

    return key;
};

//---------------------------------------------------
//Delete Image - User Profile

const deleteUserProfileImageService = async (key) => {
    if (!key) return;

    const command = new DeleteObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: key,
    });

    await s3.send(command);
};

//----------------------------------------------------
//Get Image - User Profile

const getUserProfileImageUrlService = async (key) => {
    if (!key) return null;

    const command = new GetObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: key,
    });

    return getSignedUrl(s3, command, {
        expiresIn: 3600,
    });
};

//------------------------------------------------------------

export {
    uploadUserProfileImageService,
    deleteUserProfileImageService,
    getUserProfileImageUrlService,
};
