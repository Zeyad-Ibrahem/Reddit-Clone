const UPLOAD_MESSAGES = {
  LIMIT_FILE_SIZE: 'That file is too large',
  LIMIT_UNEXPECTED_FILE: 'Too many files, or a file sent in the wrong field'
};

function firstValidationMessage(error) {
  return Object.values(error.errors)[0].message;
}

function duplicateKeyMessage(error) {
  const field = Object.keys(error.keyValue || {})[0] || 'value';
  return `That ${field} is already taken`;
}

function isRejectedUpload(error) {
  return error.http_code === 400;
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.name === 'CastError') return res.status(400).json({ message: `Invalid ${error.path}` });
  if (error.name === 'ValidationError') return res.status(400).json({ message: firstValidationMessage(error) });
  if (error.name === 'MulterError') return res.status(400).json({ message: UPLOAD_MESSAGES[error.code] ?? error.message });
  if (isRejectedUpload(error)) return res.status(400).json({ message: error.message });
  if (error.code === 11000) return res.status(409).json({ message: duplicateKeyMessage(error) });
  if (error.expose && error.status) return res.status(error.status).json({ message: error.message });

  console.error(error);
  res.status(500).json({ message: 'Something went wrong' });
}

module.exports = errorHandler;
