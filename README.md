# Thao's Engineering Lab

Portfolio dạng căn phòng pixel. HTML, CSS và JavaScript thuần, không cần cài gì và không có bước build.

## Chạy thử

Mở thư mục này trong VS Code. Cách nhanh nhất là cài extension **Live Server**, rồi bấm chuột phải vào `index.html` và chọn **Open with Live Server**. Hoặc gõ trong Terminal:

    python3 -m http.server 8000

rồi mở http://localhost:8000.

## Các file

| File | Dùng để |
|---|---|
| `assets/dark/*.png` | Hình của từng đồ vật, bản tối |
| `assets/light/*.png` | Hình của từng đồ vật, bản sáng |
| `assets/*/hero.png` | Các frame của nhân vật |
| `data.js` | Toàn bộ chữ: project, học vấn, kinh nghiệm, liên hệ. Cũng ghi đồ vật nào mở nội dung nào |
| `sprites.js` | Thứ tự vẽ, từ sau ra trước |
| `game.js` | Đi lại, va chạm, bấm đồ vật, sáng/tối, cử động |
| `style.css` | Màu và chữ của thanh trên cùng và khung thông tin |

## Thay hình tạm bằng hình bạn vẽ

Mỗi đồ vật là một PNG **640×360 px, nền trong suốt**, và đồ vật nằm đúng chỗ của nó trong phòng.

1. Mở `assets/dark/robros.png` trong Aseprite hoặc Pixelorama, đặt làm layer tham khảo.
2. Vẽ hình mới trên canvas 640×360, xung quanh để trong suốt.
3. Xuất PNG cỡ 100%, ghi đè lên file cũ, giữ nguyên tên.
4. Làm tương tự với `assets/light/robros.png`.
5. Tải lại trang.

Bạn có thể thay từng món một, những món còn lại vẫn dùng hình tạm.

## Nhân vật: `hero.png`

Một dải ngang 11 frame, mỗi frame **64×108 px**, cả file là 704×108. Gót chân nằm ở dòng y = 100 của mỗi frame.

| Frame | Động tác |
|---|---|
| 1–4 | Đi, nhìn từ phía trước, mặt hướng phải (frame 1 cũng là đứng yên) |
| 5–8 | Đi, nhìn từ phía sau (frame 5 cũng là đứng yên) |
| 9 | Ngồi làm việc, nhìn từ phía sau |
| 10 | Ngủ trên sofa |
| 11 | Đọc sách |

Hướng trái được lật tự động, bạn không cần vẽ thêm.
