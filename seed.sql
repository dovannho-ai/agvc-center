-- Nhập dữ liệu hiện có từ bản claude.ai (tuỳ chọn).
-- Chạy trong SQL Editor SAU KHI 3 giáo viên đã đăng ký tài khoản trên website
-- (thaikimngan@, lethingoctram@, tranquangtuan@ agvc.edu.vn).
-- Buổi của giáo viên chưa đăng ký tài khoản sẽ bị bỏ qua.
insert into public.rooms(name) values ('B2004'),('B2005'),('B3001') on conflict (name) do nothing;

insert into public.bookings(room, ngay, buoi, gio, teacher_id, status)
select v.room, v.ngay::date, v.buoi, v.gio, p.id, v.status
from (values
  ('B2004','2026-12-14','Tối','18h-20h15','thaikimngan@agvc.edu.vn','Đã ký'),
  ('B2004','2026-12-16','Tối','18h-20h15','thaikimngan@agvc.edu.vn','Đã ký'),
  ('B2004','2026-12-21','Tối','18h-21h00','thaikimngan@agvc.edu.vn','Đã đăng ký'),
  ('B2005','2026-12-08','Tối','17h-20h','lethingoctram@agvc.edu.vn','Đã ký'),
  ('B2005','2026-12-09','Tối','17h-20h','lethingoctram@agvc.edu.vn','Đã ký'),
  ('B2005','2026-12-14','Tối','17h-20h','lethingoctram@agvc.edu.vn','Đã ký'),
  ('B2005','2026-12-17','Tối','17h-20h','lethingoctram@agvc.edu.vn','Đã ký'),
  ('B3001','2026-12-21','Tối','18h-21h','tranquangtuan@agvc.edu.vn','Đã đăng ký')
) as v(room, ngay, buoi, gio, email, status)
join public.profiles p on p.email = v.email
on conflict do nothing;
