-- Run this in Supabase SQL Editor to add the new features

-- Lead lists (named groups of leads)
create table lead_lists (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  created_at timestamptz default now()
);

-- Add list assignment + personalization to leads
alter table leads add column lead_list_id uuid references lead_lists(id) on delete set null;
alter table leads add column personalization text default '';

-- Add A/B testing + send interval to campaigns
alter table campaigns add column send_interval_minutes integer default 60;
alter table campaigns add column last_batch_sent_at timestamptz;
alter table campaigns add column ab_enabled boolean default false;
alter table campaigns add column subject_b text default '';
alter table campaigns add column body_b text default '';

-- Add variant tracking to campaign_leads
alter table campaign_leads add column variant text default 'a' check (variant in ('a', 'b'));

-- Index for lead list lookups
create index on leads(lead_list_id);

-- Dynamic custom fields: store any extra CSV columns as key/value pairs
alter table leads add column custom_fields jsonb default '{}';

-- Track which variable columns are available in each lead list
alter table lead_lists add column columns jsonb default '[]';
