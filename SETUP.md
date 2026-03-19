# OutreachHQ — Setup Guide

Follow these steps in order. Takes about 20-30 minutes total.

---

## Step 1 — Install Node.js

If you don't have it already:
1. Go to https://nodejs.org
2. Download the **LTS** version
3. Install it (just click through the installer)
4. Open Terminal and run: `node --version` — you should see a version number

---

## Step 2 — Install dependencies

Open Terminal, navigate to this folder, and run:

```
npm install
```

This downloads all the code libraries needed. Takes 1-2 minutes.

---

## Step 3 — Set up Supabase (your database)

1. Go to https://supabase.com and create a free account
2. Click **New Project** — give it any name (e.g. "email-tool"), choose a region close to you
3. Wait ~2 minutes for the project to set up
4. Go to **Settings → API** in the left sidebar
5. Copy these values (you'll need them in Step 5):
   - **Project URL** (looks like `https://abc123.supabase.co`)
   - **anon/public** key (long string starting with `eyJ...`)
   - **service_role** key (another long string — keep this secret)
6. Now go to **SQL Editor** in the left sidebar
7. Click **New query**
8. Open the file `supabase/schema.sql` from this project, copy ALL of it, paste it in, and click **Run**
9. You should see "Success. No rows returned" — your base tables are created
10. Click **New query** again
11. Open the file `supabase/migrations.sql`, copy ALL of it, paste it in, and click **Run**
12. You should see "Success. No rows returned" again — this adds the remaining columns needed (lead lists, A/B testing, personalization, etc.)

---

## Step 4 — Get your Gmail App Password

> This is a special password just for this app. You do NOT use your real Gmail password.

1. Go to your Google Account: https://myaccount.google.com
2. Click **Security** in the left sidebar
3. Make sure **2-Step Verification** is turned ON (required for App Passwords)
4. Search for "App passwords" in the search bar at the top, or go to:
   https://myaccount.google.com/apppasswords
5. Under "App name", type: `Sendy`
6. Click **Create**
7. Google will show you a 16-character password like `xxxx xxxx xxxx xxxx`
8. **Copy it immediately** — you won't be able to see it again

---

## Step 5 — Create your config file

1. In the `email-tool` folder, find the file `.env.local.example`
2. Make a copy of it and rename the copy to `.env.local`
3. Open `.env.local` in any text editor and fill in your values:

```
NEXT_PUBLIC_SUPABASE_URL=https://abc123.supabase.co        ← from Step 3
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...                   ← from Step 3
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...                       ← from Step 3

GMAIL_USER=you@yourdomain.com                              ← your email address
GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx                     ← from Step 4
GMAIL_FROM_NAME=Your Name                                  ← how your name appears

CRON_SECRET=make-something-up-like-this-abc123xyz          ← make up any random string
```

---

## Step 6 — Run it locally

In Terminal, from the `email-tool` folder:

```
npm run dev
```

Open your browser and go to: **http://localhost:3000**

You should see the dashboard! Go to **Settings** and click **Test Connection** to verify your Gmail is working.

---

## Step 7 — Deploy to Vercel (to make it live)

1. Go to https://github.com and create a free account if you don't have one
2. Create a new repository called `email-tool` (make it Private)
3. Follow GitHub's instructions to push this folder to that repo
4. Go to https://vercel.com and sign in with GitHub
5. Click **Add New Project** and import your `email-tool` repo
6. Before deploying, click **Environment Variables** and add all the variables from your `.env.local` file (one by one)
7. Click **Deploy**

Once deployed, Vercel will automatically run the sending cron every hour.

---

## Using the tool

### Workflow
1. **Import leads** → go to Leads, click "Import CSV"
   - Your CSV needs at minimum an `email` column
   - Optional columns: `first_name`, `last_name`, `company`

2. **Create a campaign** → go to Campaigns → New Campaign
   - Write your email (use `{{first_name}}`, `{{company}}` etc. for personalisation)
   - Set daily limit (max 50 recommended)
   - Set send window (e.g. 9am–5pm)

3. **Add leads to campaign** → open the campaign → click "Add Leads"

4. **Activate** → click "Activate" on the campaign — it will now send automatically

5. **Monitor** → Dashboard shows sent/replied counts, campaign page shows per-lead status

### How sending works
- The cron runs every hour
- It checks if you're within the send window
- It sends a batch of emails (daily limit ÷ send window hours)
- Replies are detected automatically by checking your inbox every hour

### Tips for deliverability
- Keep daily limit at 50 or below
- Use a send window that looks like human hours (9am-5pm)
- Make your emails look personal, not like marketing blasts
- Always include a way to unsubscribe (e.g. "Reply 'stop' to unsubscribe")
