-- Per-product size chart image + special instructions toggle.
alter table public.products
  add column if not exists size_chart_path text,
  add column if not exists special_instructions_enabled boolean not null default false;

comment on column public.products.size_chart_path is
  'Optional storage path for a product-specific size chart image shown in the PDP popup.';
comment on column public.products.special_instructions_enabled is
  'When true, show products.note as special instructions below size / buy actions.';

-- Keep existing product tips visible under the new toggle + placement.
update public.products
set special_instructions_enabled = true
where note is not null
  and btrim(note) <> ''
  and special_instructions_enabled = false;
