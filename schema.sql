-- AGVC-PMCENTER: cấu trúc dữ liệu + phân quyền cho Supabase
-- Chạy toàn bộ tệp này một lần trong Supabase > SQL Editor.

-- 1. Bảng dữ liệu --------------------------------------------------------
create table if not exists public.profiles (
  id    uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  name  text not null,
  role  text not null default 'gv' check (role in ('gv','admin'))
);

create table if not exists public.rooms (
  id   bigserial primary key,
  name text unique not null
);

create table if not exists public.bookings (
  id            bigserial primary key,
  room          text not null references public.rooms(name) on update cascade on delete cascade,
  ngay          date not null,
  buoi          text not null check (buoi in ('Sáng','Chiều','Tối')),
  gio           text not null,
  teacher_id    uuid not null references public.profiles(id) on delete cascade,
  teacher_name  text,
  status        text not null default 'Đã đăng ký' check (status in ('Đã đăng ký','Đã ký','Báo vắng')),
  signed_at     timestamptz,
  created_at    timestamptz not null default now(),
  adjusted_at   timestamptz
);

-- Mỗi phòng chỉ có một giáo viên cho mỗi buổi trong ngày (buổi Báo vắng được mở lại)
create unique index if not exists bookings_slot
  on public.bookings(room, ngay, buoi) where status <> 'Báo vắng';

-- 2. Hàm hỗ trợ -----------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

-- Tự tạo hồ sơ khi có người đăng ký; chỉ nhận email @agvc.edu.vn
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if lower(new.email) not like '%@agvc.edu.vn' then
    raise exception 'Chỉ chấp nhận email @agvc.edu.vn';
  end if;
  insert into public.profiles(id, email, name, role)
  values (new.id, lower(new.email),
          coalesce(nullif(new.raw_user_meta_data->>'full_name',''), split_part(new.email,'@',1)),
          case when lower(new.email) = 'dovannho@agvc.edu.vn' then 'admin' else 'gv' end);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Đổi tên giáo viên thì cập nhật tên trong các buổi đã đăng ký
create or replace function public.sync_teacher_name() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.bookings set teacher_name = new.name where teacher_id = new.id;
  return new;
end $$;

drop trigger if exists profiles_name_sync on public.profiles;
create trigger profiles_name_sync after update of name on public.profiles
  for each row execute function public.sync_teacher_name();

-- 3. Quy tắc nghiệp vụ kiểm tra ở máy chủ --------------------------------
create or replace function public.bookings_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  lt  timestamp := now() at time zone 'Asia/Ho_Chi_Minh';  -- giờ Việt Nam theo máy chủ
  adm boolean   := public.is_admin();
  hh int; mm int; st timestamp;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null and not adm then
      new.teacher_id := auth.uid();
      new.status := 'Đã đăng ký';
      new.signed_at := null;
      if new.ngay < lt::date then
        raise exception 'Chỉ đăng ký được từ ngày hiện tại trở về sau';
      end if;
    end if;
    select name into new.teacher_name from public.profiles where id = new.teacher_id;
    return new;
  end if;

  if auth.uid() is null then return new; end if;  -- thao tác từ SQL Editor

  if not adm then
    new.teacher_id := old.teacher_id;
    new.teacher_name := old.teacher_name;
    new.room := old.room;
    if old.status = 'Đã ký' then
      raise exception 'Buổi đã Ký số, không thể thay đổi';
    end if;
    if new.ngay <> old.ngay and new.ngay < lt::date then
      raise exception 'Chỉ điều chỉnh sang ngày từ hôm nay trở về sau';
    end if;
  end if;

  if new.status = 'Đã ký' and old.status <> 'Đã ký' then
    if not adm then
      hh := coalesce(substring(new.gio from '^(\d{1,2})h')::int, 0);
      mm := coalesce(substring(new.gio from '^\d{1,2}h(\d{2})')::int, 0);
      st := new.ngay::timestamp + make_interval(hours => hh, mins => mm);
      if lt < st or lt >= new.ngay::timestamp + interval '1 day' then
        raise exception 'Chỉ Ký số được từ giờ giảng dạy đã đăng ký đến hết 23h59 cùng ngày';
      end if;
    end if;
    new.signed_at := now();             -- giờ ký do máy chủ ghi
  elsif new.status <> 'Đã ký' then
    new.signed_at := null;
  end if;
  return new;
end $$;

drop trigger if exists bookings_guard_trg on public.bookings;
create trigger bookings_guard_trg before insert or update on public.bookings
  for each row execute function public.bookings_guard();

-- 4. Phân quyền theo dòng (RLS) ------------------------------------------
alter table public.profiles enable row level security;
alter table public.rooms    enable row level security;
alter table public.bookings enable row level security;

drop policy if exists profiles_select on public.profiles;
drop policy if exists profiles_update on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists rooms_select on public.rooms;
drop policy if exists rooms_admin  on public.rooms;
create policy rooms_select on public.rooms for select to authenticated using (true);
create policy rooms_admin  on public.rooms for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists bookings_select on public.bookings;
drop policy if exists bookings_insert on public.bookings;
drop policy if exists bookings_update on public.bookings;
drop policy if exists bookings_delete on public.bookings;
create policy bookings_select on public.bookings for select to authenticated using (true);
create policy bookings_insert on public.bookings for insert to authenticated
  with check (public.is_admin() or teacher_id = auth.uid());
create policy bookings_update on public.bookings for update to authenticated
  using (public.is_admin() or teacher_id = auth.uid());
create policy bookings_delete on public.bookings for delete to authenticated
  using (public.is_admin() or (teacher_id = auth.uid() and status <> 'Đã ký'));
