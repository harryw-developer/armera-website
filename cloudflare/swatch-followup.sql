-- Swatch requests: when the samples went out, and whether the customer said
-- they are happy to be contacted about them afterwards.
alter table swatch_requests add column sent_at text;
alter table swatch_requests add column follow_up integer not null default 0;
