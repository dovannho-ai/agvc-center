-- Chức năng xóa tài khoản giáo viên (chỉ Quản trị dùng được)
-- Chạy một lần trong Supabase > SQL Editor. Chạy lại nhiều lần vẫn an toàn.
create or replace function public.admin_delete_user(uid uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then
    raise exception 'Chỉ Quản trị mới được xóa tài khoản';
  end if;
  if uid = auth.uid() then
    raise exception 'Không thể xóa chính tài khoản của bạn';
  end if;
  if exists (select 1 from public.profiles where id = uid and role = 'admin') then
    raise exception 'Không thể xóa tài khoản Quản trị';
  end if;
  delete from auth.users where id = uid;   -- tự xóa hồ sơ và các buổi đăng ký liên quan
end $$;

revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;
