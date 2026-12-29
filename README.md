# HánNgữ HSK 3.0 — Nền tảng học trọn bộ HSK 1–4 chuẩn mới (Full-Stack BE + FE)

Ứng dụng web full-stack hỗ trợ học toàn diện **HSK 1, HSK 2, HSK 3 và HSK 4 theo chuẩn HSK 3.0 (giáo trình 2025–2026)** với giao diện giấy mực Á Đông dễ nhìn, hỗ trợ chế độ Sáng / Tối dịu mắt, đồng bộ tiến độ thời gian thực qua **Firebase Authentication (Google Sign-In)**, **Firestore Enterprise** và triển khai trên **Google Cloud Run**.

## Tính năng nổi bật

- **Hướng dẫn cách học & Lộ trình chi tiết HSK 1–4 (`/guide`)**:
  - Cẩm nang tự học từng bước từ con số 0 (Pinyin, 4 thanh điệu, 3 quy tắc biến điệu, 7 quy tắc nét & 14 bộ thủ vàng), quy trình 5 bước học chuẩn trên mỗi bài, bộ tính tiến độ tự động theo quỹ thời gian hằng ngày (`30 / 60 / 90 / 120` phút/ngày), lộ trình 4 giai đoạn riêng từng cấp **HSK 1–4**, chiến thuật từng kỹ năng (Nghe/Đọc/Viết/Nói), lỗi sai người Việt hay mắc, checklist sẵn sàng thi lưu cục bộ và kế hoạch nước rút 4 tuần.
- **Lộ trình 67 Bài học theo chủ đề (HSK 1–4)**:
  - **HSK 1**: 12 bài (`300` từ vựng, `48` ngữ pháp, `246` chữ Hán nhận đọc)
  - **HSK 2**: 10 bài (`200` từ vựng, `81` ngữ pháp, `100` chữ Hán viết tay)
  - **HSK 3**: 20 bài (`500` từ vựng, `81` ngữ pháp, `150` chữ Hán viết tay)
  - **HSK 4**: 25 bài (`1.000` từ vựng, `76` ngữ pháp, `150` chữ Hán viết tay)
- **Kho 2.000 Từ vựng chuẩn HSK 3.0 (HSK 1–4)**:
  - Đầy đủ chữ giản thể/phồn thể, Pinyin tô màu 4 thanh điệu, từ loại, nghĩa tiếng Việt & tiếng Anh, câu ví dụ, câu điền từ (cloze), đối chiếu thay đổi **HSK 2.0 → 3.0**, phân tích chữ Hán cấu thành và phát âm `zh-CN` (tốc độ chuẩn & chậm `0.72x`).
- **Hệ thống 286 Điểm Ngữ pháp chuẩn HSK 3.0**:
  - Trọn bộ **48 điểm HSK 1**, **81 điểm HSK 2**, **81 điểm HSK 3** và **76 điểm HSK 4** kèm công thức nổi bật, giải thích tiếng Việt, mẹo tránh lỗi thi, ví dụ có âm thanh, ghi chú cá nhân và **286 bài tập vận dụng nhanh**.
- **1.096 Chữ Hán & Phòng tập viết thứ tự nét (`米字格`)**:
  - Đóng gói sẵn 100% dữ liệu thứ tự nét cho cả **1.096 chữ nhận đọc** và **400 chữ bắt buộc viết tay** (100 HSK 2, 150 HSK 3, 150 HSK 4), hỗ trợ mô phỏng nét và tự viết kiểm tra từng nét bằng `hanzi-writer`.
- **Flashcard SRS thuật toán SM-2 theo từng cấp độ & bài học**:
  - Lên lịch ôn tập ngắt quãng thông minh (`Quên / Khó / Nhớ / Dễ`), hỗ trợ chế độ câu đục lỗ (Cloze), phím tắt (`Space`, `1–4`, `R`), chuỗi ngày học (Streak) và biểu đồ 14 ngày.
- **67 Bài khóa đọc hiểu hấp dẫn sau mỗi bài học (HSK 1–4)**:
  - Mỗi bài học đều có 1 bài khóa nguyên bản giàu bối cảnh đời sống – văn hóa Trung Quốc, tự động chia cụm **3–4 đoạn chữ Hán kẹp ngay khối Pinyin tô màu thanh điệu & dịch nghĩa tiếng Việt** để dễ học và luyện tự đọc; tích hợp nghe cả bài/từng đoạn, nhấn trực tiếp từ vựng trong bài để mở ngăn từ điển, ghi chú văn hóa và câu hỏi đọc hiểu nhanh.
- **Kho 8 Đề thi sát thật chuẩn HSK 3.0 (áp dụng từ 12/2026)**:
  - 2 bộ đề hoàn chỉnh cho mỗi cấp (**HSK 1**: 40 câu / 35p / 200đ; **HSK 2**: 60 câu / 55p / 300đ có phần Viết ghép bộ thủ & điền chữ Hán; **HSK 3**: 70 câu / 78p / 300đ bỏ Pinyin & tự đặt câu; **HSK 4**: 70 câu / 80p / 300đ, Nghe 1 lần, điền câu vào đoạn văn & viết đoạn ≥80 chữ Hán), kèm mẹo phòng thi tổng hợp từ review thí sinh và phiếu điểm chi tiết chấm phía máy chủ.
- **Trung tâm Luyện tập nhanh & Đề 30 câu (HSK 1–4)**:
  - 5 dạng luyện chuyên sâu (Từ vựng, Điền từ Cloze, Nghe hiểu, Ngữ pháp, Sắp xếp câu) + Đề thi thử 30 câu tính giờ cho từng cấp độ, chữa bài chi tiết và lưu lịch sử thi.
- **Đăng nhập Google & Sổ tay cá nhân**:
  - Khách vào học và xem toàn bộ giáo trình ngay lập tức; khi lưu tiến độ/đánh dấu sẽ bật **Đăng nhập bằng Google** (Firebase Auth) để đồng bộ trên mọi thiết bị.

## Kiến trúc công nghệ

| Thành phần | Công nghệ sử dụng |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, React Router, Vanilla CSS Design System, `firebase` Web SDK, `lucide-react`, `hanzi-writer` |
| **Backend** | Node.js 22 (ESM), Express 4, `firebase-admin` (Auth `verifyIdToken` + Firestore Enterprise), Zod |
| **Cơ sở dữ liệu & Bảo mật** | Google Cloud Firestore Enterprise (`hsk3-learning-db`), `firebase-blueprint.json`, quy tắc bảo mật `firestore.rules` |
| **Triển khai** | Google Cloud Run (`asia-east1`) |

## Hướng dẫn chạy dự án trên máy cá nhân

Yêu cầu: **Node.js >= 22** (hoặc Node >= 18).

```bash
# 1. Clone repository
git clone https://github.com/hungnm06ptit-ctrl/hsk3-learning-platform.git
cd hsk3-learning-platform

# 2. Cài đặt toàn bộ dependencies
npm run install:all

# 3. Chạy kiểm thử API Backend
npm test

# 4. Build frontend & chạy đồng thời BE (port 8080) + FE (port 5173)
npm run build
npm run dev
```

Truy cập `http://localhost:5173` (môi trường phát triển) hoặc `http://localhost:8080` (sau khi chạy `npm start`).

## Bản quyền dữ liệu

Xem chi tiết nguồn dữ liệu mở (CC BY 4.0 / CC BY-SA 4.0 / MIT) tại [CREDITS.md](./CREDITS.md).
