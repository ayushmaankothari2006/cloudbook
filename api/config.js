const sharedPkg = require('../packages/shared/src/index.js');

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    supabaseUrl: sharedPkg.SUPABASE.url,
    publishableKey: sharedPkg.SUPABASE.publishableKey,
    storageBucket: sharedPkg.SUPABASE.storageBucket,
    quotaBytes: sharedPkg.STORAGE_QUOTA_BYTES
  });
};
