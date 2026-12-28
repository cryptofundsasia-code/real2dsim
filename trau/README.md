# Trâu Việt

Tại thư mục gốc, chạy `python3 -m http.server 8080` rồi mở http://localhost:8080/. Để dùng GitHub Pages, chọn main và / (root). Trình mô phỏng gốc vẫn ở site/. Kiểm thử bằng `node trau/test.mjs`.

Trang này dùng Three.js và IBM Plex Sans có sẵn trong site/. Các tuyến dài 50 m là cảnh tổng hợp. Các hằng số ở model.js là giả định để thử độ nhạy, chưa hiệu chỉnh từ dữ liệu Việt Nam. Đây là mô hình gần tĩnh riêng, không chạy bộ giải MuJoCo của site/.

Với góc dốc θ và khối lượng m, tải pháp tuyến N = mg cos θ. Lực kéo khả dụng là min(μN, 5200 N). Lực cần là mg sin θ + cN + 300hv² với h là độ sâu (m), v là vận tốc theo kiểu bước (m/s). Mưa nhân μ với 0,62 và sức chịu nền với 0,72. Áp suất trung bình N/(3A) dùng A bằng 350 hoặc 650 cm² mỗi chân. Bước thích nghi giảm tốc theo độ sâu, độ dốc và chiều cao vật cản. Chỉ tuyến suối cho đổi độ sâu, mặt nước nằm ngang.

Mô hình dừng khi vượt ngưỡng, không mô phỏng quá trình ngã, lún hoặc trượt. Khớp chỉ minh họa bước đi. Không dùng kết quả để chọn động cơ, tải vận hành hay xác định độ sâu lội nước thực tế. Muốn hiệu chỉnh cần đo lực kéo và tải chân, độ lún theo nền, khả năng chống nước, mô-men từng khớp và ổn định ngang.
