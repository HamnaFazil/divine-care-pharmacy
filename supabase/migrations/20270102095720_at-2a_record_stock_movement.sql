create or replace function public.record_stock_movement(
  p_product_id uuid,
  p_type text,
  p_change integer,
  p_reason text default null,
  p_reference text default null
) returns void
language plpgsql
set search_path = public
as $$
declare
  current_total integer;
begin
  if not public.is_active_staff() then
    raise exception 'not_allowed';
  end if;

  if p_type = 'stock_in' and p_change <= 0 then
    raise exception 'stock_in must be positive';
  end if;

  if p_type = 'stock_out' and p_change >= 0 then
    raise exception 'stock_out must be negative';
  end if;

  perform 1
  from public.products
  where id = p_product_id
  for update;

  if not found then
    raise exception 'product_not_found';
  end if;

  select coalesce(sum(quantity_change), 0)
  into current_total
  from public.stock_movements
  where product_id = p_product_id;

  if current_total + p_change < 0 then
    raise exception 'insufficient_stock: only % in stock', current_total;
  end if;

  insert into public.stock_movements (
    product_id,
    movement_type,
    quantity_change,
    reason,
    reference,
    created_by
  )
  values (
    p_product_id,
    p_type,
    p_change,
    p_reason,
    p_reference,
    auth.uid()
  );
end;
$$;