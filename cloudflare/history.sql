-- Safety nets added by the December 2026 audit.
--
-- site_content_history: every time a stored document (a category, the page
-- wording, the retailer list…) is saved, the version it replaces is kept
-- here, with who replaced it. The last 25 versions of each are kept, so a
-- mistaken save or deletion can be put back.
create table if not exists site_content_history (
  id          integer primary key autoincrement,
  key         text not null,
  data        text not null,
  updated_at  text,
  replaced_at text not null,
  replaced_by text
);
create index if not exists history_key_idx on site_content_history (key, id desc);

-- admin_log: who did what in the admin, and when. Kept for about a year.
create table if not exists admin_log (
  id     integer primary key autoincrement,
  at     text not null,
  email  text,
  action text not null,
  detail text
);
create index if not exists admin_log_at_idx on admin_log (at desc);
