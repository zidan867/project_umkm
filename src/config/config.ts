import "dotenv/config";
import { v2 as cloudinary } from "cloudinary";
import multer from "multer";

export const PORT = Number(process.env.PORT || 3000);

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export { cloudinary };

export const JWT_SECRET = process.env.JWT_SECRET ?? "";

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET belum diatur di file .env");
}

const MAX_SIZE = 5 * 1024 * 1024;

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE },
  fileFilter: (_req, file, cb) => {
    const isImageMime = file.mimetype.startsWith("image/");

    const isImageExt = /\.(jpe?g|png|webp|gif|heic|heif|avif|bmp|tiff?)$/i.test(
      file.originalname,
    );

    if (
      isImageMime ||
      (file.mimetype === "application/octet-stream" && isImageExt)
    ) {
      return cb(null, true);
    }

    cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE"));
  },
});

export const uploadFile = imageUpload.single("image");