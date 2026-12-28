# Trâu Việt

**Long Ngo dựng mô phỏng Trâu Việt để phục vụ học tập.** Phần mã và thiết kế riêng của Trâu Việt tại `index.html` và `trau/` dùng [giấy phép MIT](../LICENSE-MIT). Giữ nguyên giấy phép của real2Dsim (MPL-2.0 và Apache-2.0), GrandTour (CC BY-SA 4.0), Three.js và các phông chữ. Xem NOTICE để biết nguồn tài nguyên.

Tại thư mục gốc, chạy `python3 -m http.server 8080` rồi mở http://localhost:8080/. Để dùng GitHub Pages, chọn main và / (root). Trình mô phỏng gốc vẫn ở site/. Kiểm thử bằng `node trau/test.mjs`.

Trang này dùng Three.js và IBM Plex Sans có sẵn trong site/. Bốn tuyến Việt Nam dài 50 m là cảnh tổng hợp.

## Địa hình GrandTour

Nguồn [GrandTour, Robotic Systems Lab, ETH Zurich](https://huggingface.co/datasets/leggedrobotics/grand_tour_dataset), trích đoạn do real2Dsim xử lý trong `site/data`. Dữ liệu và bản dựng địa hình phái sinh theo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Xem NOTICE và LICENSE-GROUNDS.

Mở #duong-nhua, #cong-truong, #loi-la-rung, #loi-da, #doc-rung hoặc #bai-go-rung. Đọc tệp cao độ và điểm màu nén, dựng lưới 5 cm với các ô đo hoặc nội suy có dữ liệu, phủ ảnh bề mặt. Các điểm quỹ đạo cách nhau trên 15 cm được nối thành đường gấp khúc. Quãng đường là chiều dài ngang tính lại nên có thể khác thống kê gốc. Độ dốc dọc lấy trên khoảng ±0,65 m, mỗi móng lấy cao độ theo vị trí ngang, dùng độ dốc thân khi thiếu ô. Quỹ đạo là của thiết bị thu thập, không phải thử nghiệm trâu thật. Không mô phỏng va chạm với mọi điểm cảnh. Nếu thiếu WebGL 2, trình duyệt chiếu mô hình bằng CPU với mật độ điểm giảm và nền giả lập giản lược.

## Giả định

Các hằng số ở model.js là giả định để thử độ nhạy, chưa hiệu chỉnh từ dữ liệu Việt Nam. Đây là mô hình gần tĩnh riêng, không chạy bộ giải MuJoCo của site/.

Với góc dốc θ và khối lượng m, tải pháp tuyến N = mg cos θ. Lực kéo khả dụng là min(μN, 5200 N). Lực cần là mg sin θ + cN + 300hv² với h là độ sâu (m), v là vận tốc theo kiểu bước (m/s). Mưa nhân μ với 0,62 và sức chịu nền với 0,72. Áp suất trung bình N/(3A) dùng A bằng 350 hoặc 650 cm² mỗi chân. Bước thích nghi giảm tốc theo độ sâu, độ dốc và chiều cao vật cản. Chỉ tuyến suối cho đổi độ sâu, mặt nước nằm ngang.

Mô hình dừng khi vượt ngưỡng, không mô phỏng quá trình ngã, lún hoặc trượt. Khớp chỉ minh họa bước đi. Không dùng kết quả để chọn động cơ, tải vận hành hay xác định độ sâu lội nước thực tế. Muốn hiệu chỉnh cần đo lực kéo và tải chân, độ lún theo nền, khả năng chống nước, mô-men từng khớp và ổn định ngang.
