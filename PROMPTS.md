# Prompts cho Claude Code

Mở Terminal trong VS Code tại thư mục này, gõ `claude`, rồi dán từng prompt. Claude Code tự đọc `CLAUDE.md` nên đã biết cách dự án hoạt động. Thay phần trong `<...>` trước khi gửi.

## 1. Bắt đầu

    Đọc CLAUDE.md và README.md, chạy trang trên localhost, rồi tóm tắt ngắn cho tôi các phần chính. Chưa sửa gì.

## 2. Sau khi tôi vẽ xong một đồ vật

    Tôi vừa thay assets/dark/<robros>.png và assets/light/<robros>.png bằng hình tôi vẽ. Kiểm tra giúp tôi: đúng cỡ 640x360, nền trong suốt, cạnh không bị mờ, hai bản sáng và tối khớp nhau từng pixel về hình dáng. Chạy trang và xem viền chọn, cử động, vùng nhân vật không đi vào được còn đúng với hình mới không. Nếu lệch thì sửa code, không sửa hình của tôi.

## 3. Sau khi tôi vẽ lại nhân vật

    Tôi vừa thay hero.png ở cả assets/dark và assets/light. Kiểm tra cỡ 704x108, 11 frame, gót chân ở y = 100. Chạy trang và xem đi 4 hướng, ngồi làm việc, ngủ trên sofa và đọc sách có bị lệch không. Chỉ sửa code nếu cần.

## 4. Thêm đồ vật mới

    Thêm một đồ vật mới tên <coffee-phin>, đặt <trên bàn thấp cạnh sofa>. Hình đã có sẵn ở assets/dark và assets/light. Khi bấm vào thì <mở phần About>. Cập nhật sprites.js và data.js, và cho nhân vật đứng ở chỗ đi tới được.

## 5. Thêm hoặc sửa project

    Thêm project <tên> vào data.js, nhóm <Robotics>. Thông tin: <thời gian, công nghệ, kết quả, link>. Chỉ dùng thông tin tôi đưa, thiếu gì thì hỏi tôi. Gắn project này vào đồ vật <tên đồ vật>.

## 6. Chỉnh cử động ở chế độ sáng

    Ở chế độ sáng, tôi muốn <RobROS chạy hết một vòng quanh các cọc rồi dừng 2 giây>. Giữ cử động nhẹ, đúng theo pixel, và tắt khi người xem bật giảm chuyển động.

## 7. Kiểm tra trước khi đăng

    Kiểm tra toàn bộ trang: mọi đồ vật đều mở đúng nội dung, mọi link hoạt động, dùng được bằng bàn phím và trên màn hình điện thoại 390 px, không có lỗi console. Liệt kê vấn đề theo mức quan trọng trước, chờ tôi đồng ý rồi mới sửa.

## 8. Đăng lên GitHub Pages

    Giúp tôi đăng trang này lên GitHub Pages trong một repo mới tên <thao-lab>. Không đụng vào repo portfolioThao hiện tại. Cho tôi xem các lệnh sẽ chạy và hỏi tôi trước khi push.
