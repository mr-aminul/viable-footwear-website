-- Per-product editable size chart table (overrides global site size chart when set).
alter table public.products
  add column if not exists size_chart_table jsonb;

comment on column public.products.size_chart_table is
  'Optional size chart table { columns: string[], rows: string[][] }. Null = use global site chart.';
