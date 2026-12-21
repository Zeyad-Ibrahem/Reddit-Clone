const MB = 1024 * 1024;
const LIMIT_MB = { image: 10, video: 50 };
const ALLOWED_TYPES = {
  'image/jpeg': 'image',
  'image/png': 'image',
  'video/mp4': 'video',
  'video/quicktime': 'video'
};

export const ACCEPTED_TYPES = Object.keys(ALLOWED_TYPES).join(',');

function problemWith(file) {
  const kind = ALLOWED_TYPES[file.type];
  if (!kind) return `${file.name} is not a JPG, PNG, MP4 or MOV file`;
  if (file.size > LIMIT_MB[kind] * MB) return `${file.name} is larger than ${LIMIT_MB[kind]} MB`;
  return null;
}

export function checkFiles(files) {
  const problems = files.map(problemWith);
  return {
    accepted: files.filter((file, index) => !problems[index]),
    problems: problems.filter(Boolean)
  };
}
