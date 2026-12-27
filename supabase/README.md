# Supabase setup

1. Create a Supabase project and apply `migrations/0001_init.sql` in the SQL editor.
2. Create a staff user in Supabase Auth.
3. Grant that user access to the seeded clinic:

   ```sql
   insert into public.clinic_members (clinic_id, user_id)
   values (
     '00000000-0000-0000-0000-000000000001',
     '<supabase-auth-user-uuid>'
   );
   ```

4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env`, restart the app, and sign in through the Cloud sign-in screen before using cloud mode.

The migration enables RLS on clinics, memberships, and appointments. Anonymous roles have no access policies. The database also has chair and doctor exclusion constraints to prevent concurrent double-booking. Without both environment variables, SmileSlot automatically uses its zero-config LocalStorage demo instead.
