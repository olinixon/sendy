-- Run this entire file in your Supabase SQL editor

-- Leads table
create table leads (
  id uuid default gen_random_uuid() primary key,
  email text unique not null,
  first_name text default '',
  last_name text default '',
  company text default '',
  status text default 'active' check (status in ('active', 'replied', 'unsubscribed', 'bounced')),
  created_at timestamptz default now()
);

-- Campaigns table
create table campaigns (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  subject text not null,
  body text not null,
  status text default 'draft' check (status in ('draft', 'active', 'paused', 'completed')),
  daily_limit integer default 50,
  send_start_hour integer default 9,
  send_end_hour integer default 17,
  created_at timestamptz default now()
);

-- Campaign leads (tracks which leads are in which campaign and their status)
create table campaign_leads (
  id uuid default gen_random_uuid() primary key,
  campaign_id uuid references campaigns(id) on delete cascade,
  lead_id uuid references leads(id) on delete cascade,
  status text default 'pending' check (status in ('pending', 'sent', 'replied', 'failed', 'unsubscribed')),
  sent_at timestamptz,
  replied_at timestamptz,
  message_id text,
  created_at timestamptz default now(),
  unique(campaign_id, lead_id)
);

-- Email logs (full audit trail)
create table email_logs (
  id uuid default gen_random_uuid() primary key,
  campaign_id uuid references campaigns(id),
  lead_id uuid references leads(id),
  campaign_lead_id uuid references campaign_leads(id),
  subject text,
  status text check (status in ('sent', 'failed', 'bounced')),
  error_message text,
  message_id text,
  sent_at timestamptz default now()
);

-- Indexes for performance
create index on campaign_leads(campaign_id);
create index on campaign_leads(status);
create index on campaign_leads(message_id);
create index on email_logs(campaign_id);
create index on email_logs(sent_at);
