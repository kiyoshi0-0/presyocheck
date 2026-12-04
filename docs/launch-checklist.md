# PresyoCheck launch checklist

Tick each box before releasing to the public. Nothing here is optional unless marked.

## 1. Security
- [ ] Turn on two-factor authentication (an authenticator app) for the GitHub account used for Supabase.
- [ ] Add multi-factor sign-in for admin accounts (planned task: the dashboard does not have it yet).
- [ ] Re-run the database audit queries (Audit 1 to 10) and fix anything unexpected.
- [ ] Supabase "Security Advisor": no errors.
- [ ] Secret key (sb_secret_...) has never been placed in the app, the dashboard, GitHub, or a chat.
- [ ] Delete all test accounts (@example.com etc.) in Authentication -> Users.
- [ ] Admin accounts: unique long passwords stored in a password manager. Only real administrators have role = 'admin'.
- [ ] Consider a bot check (CAPTCHA) on sign-up if fake accounts appear.

## 2. Email (accounts, confirmation, password reset)
- [ ] Set up custom SMTP with a real email provider. The built-in sender only emails project members and is limited to a few emails per hour.
- [ ] Verify the sending domain or address (SPF/DKIM) so emails do not land in spam.
- [ ] Edit the email templates (confirm signup, reset password) with the PresyoCheck name and a plain explanation.
- [ ] Supabase -> Authentication -> URL Configuration: REMOVE exp://** from Redirect URLs.
- [ ] Set the Site URL to the real website address (the privacy policy page works).
- [ ] Test confirm-email and reset-password links on a REAL installed build (not Expo Go), on at least two phones.

## 3. Data and content
- [ ] Remove ALL development sample data: run the CLEANUP lines at the bottom of database/012_dev_sample_catalog.sql (products with description = 'DEVELOPMENT SAMPLE', and their prices and list items).
- [ ] Enter real products and prices (only prices actually seen in store, or from official sources).
- [ ] Use only photos you own or have permission to use. No images copied from store or brand websites.
- [ ] Remove the amber "SAMPLE DATA" notes from Home, Compare, Product, and Store totals screens.
- [ ] Check that every price shows a date and a status, and that nothing says "real-time" or "live".
- [ ] Decide who keeps prices fresh and how often (suggested weekly routine: Review queue -> Add prices -> Current prices).

## 4. Legal and store requirements
- [ ] Publish a privacy policy at a public web address, matching what the app really does (name, email, lists, submitted prices).
- [ ] Publish a page explaining how users can request account and data deletion (Google Play asks for a web link as well as the in-app option).
- [ ] Review the "not affiliated with DALI, Alfamart, or 7-Eleven" wording. Consider legal advice about using store names.
- [ ] Complete the Google Play "Data safety" form accurately.
- [ ] Complete the content rating questionnaire.
- [ ] Google Play developer account (one-time registration fee; check the current amount).

## 5. Infrastructure
- [ ] Upgrade Supabase to the Pro plan before launch (the free plan pauses inactive projects and has limited backups).
- [ ] Check backups and know how to restore them.
- [ ] Host the admin dashboard on a static host with HTTPS. Keep its address private. Add the dashboard address to Supabase redirect settings only if needed.
- [ ] Set up spending/usage alerts in Supabase.
- [ ] Keep the SQL scripts in /database up to date with every database change.

## 6. The app itself
- [ ] Final app name, icon, splash screen, and description.
- [ ] Unique Android package name (for example com.yourname.presyocheck) and a version number.
- [ ] Build a release app bundle (AAB) with EAS and test the installed build, not just Expo Go.
- [ ] Test on at least two different Android phones and one with a small screen. Test large text and offline use.
- [ ] Optional: crash reporting (for example Sentry) so problems are visible.
- [ ] Run `npm test` in mobile and admin. All green.

## 7. After launch
- [ ] Monitor Supabase usage and the review queue weekly.
- [ ] Back up the database before big changes.
- [ ] Plan a second release: price history, barcode scanning, notifications (see the project notes "LATER" list).