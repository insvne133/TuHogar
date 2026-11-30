-- TuHogar: proposte di spesa da approvare, approvazioni e commenti.
alter table public.tuhogar_items drop constraint tuhogar_items_kind_check;
alter table public.tuhogar_items add constraint tuhogar_items_kind_check
  check (kind in ('members','tasks','shopping','pantry','recipes','plan','transactions','recurring','notes','messages','proposals','approvals','comments','meta'));
