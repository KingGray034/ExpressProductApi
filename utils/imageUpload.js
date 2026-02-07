import cloudinary from "../config/cloudinary.js";
import { Readable } from 'stream';


const uploadToCloudinary = (fileBuffer, folder = 'products') => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: folder,
                resource_type: 'auto'
            },
            (error, result) => {
                if (error) {
                    reject(error);
                } else {
                    resolve(result.secure_url);
                }
            }
        );

        Readable.from(fileBuffer).pipe(stream);
    });
};

export default uploadToCloudinary; 