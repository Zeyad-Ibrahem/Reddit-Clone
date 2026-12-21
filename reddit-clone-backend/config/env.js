const REQUIRED_SETTINGS = ['MONGO_URI', 'JWT_SECRET'];

function assertRequiredEnv(env) {
  const missing = REQUIRED_SETTINGS.filter((name) => !env[name]);
  if (missing.length > 0) throw new Error(`Missing environment variables: ${missing.join(', ')}`);
}

module.exports = { assertRequiredEnv };
