# AGVC-PMCENTER – Đăng ký phòng máy (GitHub Pages + Supabase)

Giao diện chạy trên GitHub Pages (miễn phí, công khai). Dữ liệu và đăng nhập nằm ở Supabase.
Giáo viên chỉ cần mở link và đăng nhập, không cần tài khoản claude.ai.

Bộ tệp: `index.html`, `config.js`, `schema.sql`, `seed.sql` (tuỳ chọn), `README.md`.

> Lưu ý: bộ mã này chưa được chạy thử với một dự án Supabase thật. Hãy làm đủ các bước và kiểm tra ở Bước 7 trước khi phát hành cho giáo viên.

## Bước 1. Tạo dự án Supabase
1. Vào https://supabase.com, đăng ký và chọn **New project**. Đặt tên (ví dụ `agvc-pmcenter`), chọn vùng gần Việt Nam (Singapore), đặt mật khẩu cơ sở dữ liệu và lưu lại.
2. Chờ dự án khởi tạo xong.

## Bước 2. Tạo bảng và quy tắc
1. Vào **SQL Editor** > **New query**.
2. Mở tệp `schema.sql`, sao chép toàn bộ nội dung, dán vào và bấm **Run**. Chạy lại nhiều lần vẫn an toàn.

## Bước 3. Cấu hình đăng nhập
Vào **Authentication**:
1. **Providers > Email**: bật Email. Có thể tắt **Confirm email** nếu muốn giáo viên đăng nhập ngay sau khi đăng ký. Nếu để bật, giáo viên phải bấm link xác nhận trong email.
2. **URL Configuration**: đặt **Site URL** là địa chỉ GitHub Pages của bạn (có sau Bước 5), và thêm cùng địa chỉ đó vào **Redirect URLs**. Bước này cần để chức năng Quên mật khẩu hoạt động.
3. Hệ thống chỉ nhận email `@agvc.edu.vn`. Tài khoản `dovannho@agvc.edu.vn` tự động là **Quản trị** khi đăng ký.

## Bước 4. Điền thông tin vào config.js
Vào **Project Settings > API**, sao chép:
- **Project URL** dán vào `SUPABASE_URL`.
- Khóa **anon / publishable** dán vào `SUPABASE_ANON_KEY`.

Khóa này công khai, được phép đưa lên GitHub. **Không bao giờ** đưa khóa `service_role` hay mật khẩu cơ sở dữ liệu lên GitHub.

## Bước 5. Đưa lên GitHub Pages
1. Đăng ký/đăng nhập https://github.com. Tên người dùng (username) của GitHub khác với email. Username của bạn là `dovannho-ai`, địa chỉ trang sẽ dùng username này.
2. Chọn **New repository**, đặt tên (ví dụ `agvc-pmcenter`), chọn **Public**, bấm Create.
3. Bấm **uploading an existing file**, kéo thả `index.html`, `config.js`, `schema.sql`, `seed.sql`, `README.md` rồi **Commit changes**.
4. Vào **Settings > Pages**. Ở **Build and deployment**, chọn **Deploy from a branch**, nhánh `main`, thư mục `/ (root)`, bấm Save.
5. Sau 1–2 phút, trang có địa chỉ `https://dovannho-ai.github.io/agvc-pmcenter/`. Quay lại Bước 3 để điền địa chỉ này vào Site URL.

## Bước 6. Tạo tài khoản
1. Mở trang, chọn **Đăng ký tài khoản giáo viên**, đăng ký `dovannho@agvc.edu.vn` (tài khoản này tự thành Quản trị).
2. Các giáo viên tự đăng ký bằng email `@agvc.edu.vn` của mình.
3. (Tuỳ chọn) Sau khi ba giáo viên cũ đã đăng ký, chạy `seed.sql` trong SQL Editor để nhập phòng và lịch hiện có.

## Bước 7. Kiểm tra trước khi phát hành
- Mở trang bằng cửa sổ ẩn danh, đăng nhập bằng một tài khoản giáo viên.
- Đăng ký một buổi, thử **Ký số** (chỉ được từ giờ bắt đầu đến hết 23h59 cùng ngày), thử **Điều chỉnh** và **Báo vắng**.
- Đăng nhập tài khoản Quản trị, kiểm tra tab **Phòng máy**, **Giáo viên** và xuất Excel.
- Thử Quên mật khẩu và xem email có về không.

## Các quy tắc được máy chủ kiểm tra
Giờ Ký số lấy theo giờ máy chủ (Việt Nam), nên đổi đồng hồ thiết bị không ký lách được. Máy chủ cũng chặn: sửa buổi của người khác, sửa hoặc xóa buổi đã Ký số (trừ Quản trị), đăng ký lùi ngày, và trùng phòng cùng buổi. Danh sách tài khoản giáo viên chỉ Quản trị xem được.

## Khác biệt so với bản trên claude.ai
- Giáo viên **tự đăng ký** tài khoản và tự đặt mật khẩu. Không còn mật khẩu mặc định `123456` và không còn bước ép đổi mật khẩu lần đầu. Quản trị không đặt lại mật khẩu thay giáo viên được, giáo viên dùng **Quên mật khẩu**.
- Tài khoản cũ dùng tên đăng nhập (không phải email) không chuyển sang được.
- Ô **Ghi nhớ tài khoản** ghi nhớ email. Phiên đăng nhập do Supabase giữ. Mật khẩu do trình duyệt của giáo viên gợi ý lưu.
- Danh sách tự làm mới mỗi 30 giây, không cập nhật tức thời.
- Quản trị chỉ đổi được tên hiển thị của giáo viên. Xóa tài khoản làm trong Supabase > Authentication > Users.
- Thông báo chưa Ký số chỉ hiện khi đang mở trang. Muốn tự gửi email nhắc, cần thêm cấu hình lịch chạy và gửi thư của Supabase, làm sau khi bản này chạy ổn.
- Gói miễn phí của Supabase có giới hạn và có thể tạm dừng dự án khi lâu không dùng. Hãy xem chính sách hiện hành trên trang của họ.
