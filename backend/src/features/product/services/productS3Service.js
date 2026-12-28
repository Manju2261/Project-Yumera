import {
    PutObjectCommand,
    DeleteObjectCommand,
    GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";
import s3 from "../../../config/s3.js";

//.......................................................
//Upload Multiple Product Image to s3

const uploadProductImagesService = async (files) => {
    const uploadPromises = files.map(async (file) => {
        const ext = file.originalname.split(".").pop() || "jpg";
        const key = `products/${randomUUID()}.${ext}`;
        const command = new PutObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET_NAME,
            Key: key,
            Body: file.buffer,
            ContentType: file.mimetype,
        });
        await s3.send(command);
        return key;
    });
    return await Promise.all(uploadPromises);
};

//----------------------------------------------------
//Generate Signed URL for a product image key

const getProductImageUrlService = async (key) => {
    if (!key) return null;
    if (key.startsWith("http")) return key;

    const command = new GetObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: key,
    });

    return await getSignedUrl(s3, command, { expiresIn: 3600 });
};

//--------------------------------------------------
//Delete images from s3

const deleteProductImagesService = async (keys = []) => {
    const deletePromises = keys
        .filter((key) => key && !key.startsWith("http"))
        .map((key) =>
            s3.send(
                new DeleteObjectCommand({
                    Bucket: process.env.AWS_S3_BUCKET_NAME,
                    Key: key,
                })
            )
        );
    await Promise.all(deletePromises);
};

//-------------------------------------------------
export {
    uploadProductImagesService,
    getProductImageUrlService,
    deleteProductImagesService,
};
