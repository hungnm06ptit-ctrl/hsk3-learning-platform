# HánNgữ HSK 3.0 — Nền tảng học trọn bộ HSK 3 chuẩn mới (Full-Stack BE + FE)

Ứng dụng web full-stack hỗ trợ học toàn diện **HSK 3 theo chuẩn HSK 3.0 (giáo trình 2025–2026)** với giao diện giấy mực Á Đông dễ nhìn, hỗ trợ chế độ Sáng / Tối dịu mắt, đồng bộ tiến độ thời gian thực qua **Firebase Authentication (Google Sign-In)**, **Firestore Enterprise** và triển khai trên **Google Cloud Run**.

## Tính năng nổi bật

- **Lộ trình 20 Bài học theo chủ đề**: Phân bổ khoa học toàn bộ **500 từ vựng trọng tâm HSK 3**, **81 điểm ngữ pháp cấp 3** và **150 chữ Hán bắt buộc viết tay** thành 20 bài học thực tế.
- **Kho 1.000 Từ vựng chuẩn HSK 3.0 (HSK 1–3)**:
  - 500 từ HSK 3 trọng tâm + 500 từ nền tảng HSK 1–2.
  - Đầy đủ chữ giản thể/phồn thể, Pinyin tô màu 4 thanh điệu, từ loại, nghĩa tiếng Việt & tiếng Anh, câu ví dụ, câu điền từ (cloze), đối chiếu thay đổi **HSK 2.0 → 3.0** (`186` từ mới), phân tích chữ Hán cấu thành và phát âm `zh-CN` (tốc độ chuẩn & chậm `0.72x`).
- **Hệ thống 208 Điểm Ngữ pháp chuẩn HSK 3.0**:
  - Trọn bộ **81 điểm ngữ pháp cấp 3 (`【三01】–【三81】`)** kèm công thức nổi bật, giải thích tiếng Việt, mẹo tránh lỗi thi, ví dụ có âm thanh và **81 bài tập vận dụng nhanh**.
  - Kèm **127 điểm ngữ pháp nền tảng HSK 1–2** và mục ghi chú cá nhân đồng bộ trên Firestore.
- **655 Chữ Hán & Phòng tập viết thứ tự nét (`米字格`)**:
  - Trọn bộ **150 chữ Hán bắt buộc viết tay HSK 3**, 100 chữ viết HSK 2 và 655 chữ nhận đọc HSK 1–3.
  - Dữ liệu nét chữ đóng gói sẵn offline (`frontend/public/hanzi-data/`), hỗ trợ mô phỏng thứ tự nét chuẩn và tự viết kiểm tra từng nét bằng `hanzi-writer`.
- **Flashcard SRS thuật toán SM-2**:
  - Lên lịch ôn tập ngắt quãng thông minh (`Quên / Khó / Nhớ / Dễ`), hỗ trợ chế độ câu đục lỗ (Cloze), phím tắt (`Space`, `1–4`, `R`), chuỗi ngày học (Streak) và biểu đồ 14 ngày.
- **Trung tâm Luyện tập & Đề thi thử HSK 3.0 (30 câu · 25 phút)**:
  - 5 dạng luyện chuyên sâu (Từ vựng, Điền từ Cloze, Nghe hiểu, Ngữ pháp, Sắp xếp câu) + Đề thi thử 4 kỹ năng tính giờ, chấm điểm tự động trên Backend, chữa bài chi tiết và lưu lịch sử thi.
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
