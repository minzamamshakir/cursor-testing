"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.upload = void 0;
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const env_1 = require("../config/env");
const uploadDir = env_1.env.FILE_UPLOAD_DIR;
if (!fs_1.default.existsSync(uploadDir)) {
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
const storage = multer_1.default.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, uploadDir);
    },
    filename: (_req, file, cb) => {
        const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        const ext = path_1.default.extname(file.originalname);
        cb(null, `${unique}${ext}`);
    }
});
function fileFilter(_req, file, cb) {
    const allowed = [
        "image/png",
        "image/jpeg",
        "image/jpg",
        "application/pdf",
        "video/mp4",
        "video/quicktime",
        "text/plain"
    ];
    if (!allowed.includes(file.mimetype)) {
        return cb(new Error("Unsupported file type"));
    }
    cb(null, true);
}
exports.upload = (0, multer_1.default)({ storage, fileFilter, limits: { fileSize: 20 * 1024 * 1024 } });
//# sourceMappingURL=upload.js.map