const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const MEGABYTE = 1024 * 1024;

function cloudinaryUpload(params, maxFileBytes) {
  return multer({ storage: new CloudinaryStorage({ cloudinary, params }), limits: { fileSize: maxFileBytes } });
}

const avatarUpload = cloudinaryUpload({
  folder: 'reddit-clone-avatars',
  allowed_formats: ['jpg', 'jpeg', 'png']
}, 5 * MEGABYTE);

const postMediaUpload = cloudinaryUpload({
  folder: 'reddit-clone-posts',
  allowed_formats: ['jpg', 'jpeg', 'png', 'mp4', 'mov'],
  resource_type: 'auto'
}, 50 * MEGABYTE);

function mediaFromFiles(files = []) {
  return files.map((file) => ({
    type: file.mimetype.startsWith('video/') ? 'video' : 'image',
    url: file.path,
    publicId: file.filename
  }));
}

function deleteMedia(media) {
  const uploaded = media.filter((item) => item.publicId);
  return Promise.allSettled(
    uploaded.map((item) => cloudinary.uploader.destroy(item.publicId, { resource_type: item.type }))
  );
}

module.exports = { avatarUpload, postMediaUpload, mediaFromFiles, deleteMedia };
