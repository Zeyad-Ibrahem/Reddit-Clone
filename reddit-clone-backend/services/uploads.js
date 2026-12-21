const multer = require('multer');
const os = require('node:os');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { unlink } = require('node:fs/promises');
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const MEGABYTE = 1024 * 1024;
const TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'video/mp4': ['.mp4'],
  'video/quicktime': ['.mov']
};
const storage = multer.diskStorage({
  destination: os.tmpdir(),
  filename(req, file, callback) {
    callback(null, `reddit-clone-${randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
  }
});

function rejectedFile(message) {
  return Object.assign(new Error(message), { status: 400, expose: true });
}

function fileFilter(allowVideo) {
  return (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const allowed = TYPES[file.mimetype]?.includes(extension);
    if (!allowed || (!allowVideo && file.mimetype.startsWith('video/'))) {
      callback(rejectedFile('Only JPG and PNG images or MP4 and MOV videos are allowed'));
    } else {
      callback(null, true);
    }
  };
}

const avatarUpload = multer({ storage, fileFilter: fileFilter(false), limits: { fileSize: 5 * MEGABYTE } });
const postMediaUpload = multer({ storage, fileFilter: fileFilter(true), limits: { fileSize: 50 * MEGABYTE } });

async function uploadFile(file, folder) {
  const type = file.mimetype.startsWith('video/') ? 'video' : 'image';
  if (type === 'image' && file.size > 10 * MEGABYTE && folder === 'reddit-clone-posts') {
    throw rejectedFile('Images must be 10 MB or smaller');
  }
  const result = await cloudinary.uploader.upload(file.path, {
    folder,
    resource_type: type,
    allowed_formats: type === 'video' ? ['mp4', 'mov'] : ['jpg', 'jpeg', 'png']
  });
  return { type, url: result.secure_url, publicId: result.public_id };
}

function uploadPostFile(file) { return uploadFile(file, 'reddit-clone-posts'); }
function uploadAvatarFile(file) { return uploadFile(file, 'reddit-clone-avatars'); }

async function removeLocalFiles(files = []) {
  await Promise.allSettled(files.filter((file) => file.path).map((file) => unlink(file.path)));
}

function deleteMedia(media) {
  const uploaded = media.filter((item) => item.publicId);
  return Promise.allSettled(
    uploaded.map((item) => cloudinary.uploader.destroy(item.publicId, { resource_type: item.type }))
  );
}

module.exports = { avatarUpload, postMediaUpload, uploadPostFile, uploadAvatarFile, removeLocalFiles, deleteMedia };
