/*
 * Hamle configuration.
 *
 * Leave the values empty to run in guest mode: everything stays on the device.
 * To let people create accounts (sync, leaderboard, share links):
 *   1. create a free project at https://supabase.com
 *   2. run docs/supabase/schema.sql in its SQL editor
 *   3. paste the "Project URL" and the "anon public" key below
 * Both values are public by design; the data is protected by row-level security.
 * Step-by-step instructions: README.md, "Accounts" (Turkish: KURULUM.md).
 */
window.HAMLE_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: '',
  googleAuth: false, // set to true after enabling Google under Authentication → Providers
  siteUrl: ''        // optional: your GitHub Pages address, used in e-mail links
};
