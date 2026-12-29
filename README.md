# HánNgữ HSK 3.0 — Nền tảng học trọn bộ HSK 3 chuẩn mới (Full-Stack BE + FE)

Ứng dụng web full-stack hỗ trợ học toàn diện **HSK 3 theo chuẩn HSK 3.0 (giáo trình 2025–2026)** với giao diện giấy mực Á Đông dễ nhìn, hỗ trợ chế độ Sáng / Tối dịu mắt, lưu tiến độ đồng bộ trên Backend SQLite.

## Tính năng nổi bật

- **Lộ trình 20 Bài học theo chủ đề**: Phân bổ khoa học toàn bộ **500 từ vựng trọng tâm HSK 3**, **81 điểm ngữ pháp cấp 3** và **150 chữ Hán bắt buộc viết tay** thành 20 bài học (Đời sống, Ẩm thực, Học tập, Công việc, Du lịch, Tự nhiên – Môi trường, Sức khỏe, Thể thao, Văn hóa, Công nghệ & Lập luận).
- **Kho 1.000 Từ vựng chuẩn HSK 3.0 (HSK 1–3)**:
  - Đầy đủ 500 từ HSK 3 trọng tâm + 500 từ nền tảng HSK 1–2.
  - Có chữ giản thể, phồn thể, Pinyin tô màu 4 thanh điệu, từ loại, nghĩa tiếng Việt & tiếng Anh, câu ví dụ, câu điền từ (cloze), đối chiếu thay đổi **HSK 2.0 → 3.0** (đánh dấu 186 từ mới), phân tích chữ Hán cấu thành và phát âm Web Speech API (`zh-CN`, tốc độ chuẩn & chậm 0.72x).
- **Hệ thống 208 Điểm Ngữ pháp chuẩn HSK 3.0**:
  - Trọn bộ **81 điểm ngữ pháp cấp 3 (`【三01】–【三81】`)** biên soạn từ tài liệu *HSK 3.0 Grammar* kèm công thức nổi bật, giải thích tiếng Việt, mẹo tránh lỗi thi, ví dụ có âm thanh và **81 bài tập vận dụng nhanh**.
  - Kèm **127 điểm ngữ pháp nền tảng HSK 1–2** và mục ghi chú cá nhân lưu vào cơ sở dữ liệu.
- **655 Chữ Hán & Phòng tập viết thứ tự nét (`米字格`)**:
  - Bao gồm trọn bộ **150 chữ Hán bắt buộc viết tay HSK 3**, 100 chữ viết HSK 2 và 655 chữ nhận đọc HSK 1–3.
  - Dữ liệu nét chữ đóng gói sẵn offline (`public/hanzi-data/`), hỗ trợ mô phỏng thứ tự nét chuẩn và chế độ **Tự tập viết chấm nét trực tiếp** bằng `hanzi-writer`.
- **Flashcard SRS thuật toán SM-2**:
  - Lên lịch ôn tập ngắt quãng thực sự trên Backend (`Quên / Khó / Nhớ / Dễ`), hỗ trợ chế độ câu đục lỗ (Cloze), phím tắt (`Space`, `1–4`, `R`) và theo dõi chuỗi ngày học (Streak) + biểu đồ 14 ngày.
- **Trung tâm Luyện tập & Đề thi thử HSK 3.0 (30 câu · 25 phút)**:
  - 5 dạng luyện chuyên sâu (Từ vựng, Điền từ Cloze, Nghe hiểu, Ngữ pháp, Sắp xếp câu) + Đề thi thử tổng hợp 4 phần có đồng hồ đếm ngược, chấm điểm theo từng kỹ năng, chữa bài chi tiết và lưu lịch sử thi.
- **Tài khoản & Sổ tay cá nhân**:
  - Đăng ký / Đăng nhập JWT (`bcryptjs`), tài khoản Demo dùng thử 1 chạm (`demo@hsk3.vn` / `hsk3demo123`), lưu mục yêu thích, tổng hợp từ hay nhầm và tùy chỉnh mục tiêu học mỗi ngày.

## Kiến trúc công nghệ

| Thành phần | Công nghệ sử dụng |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, React Router, Vanilla CSS Design System, `lucide-react`, `hanzi-writer` |
| **Backend** | Node.js (ESM), Express 4, SQLite (`sql.js` — chạy ổn định không cần biên dịch C++ trên Windows/macOS/Linux), JWT, `bcryptjs`, Zod |
| **Cơ sở dữ liệu** | SQLite quan hệ (`backend/data/hsk3.db`) với 11 bảng (`users`, `lessons`, `vocabulary`, `grammar_points`, `characters`, `user_vocab_progress`, `user_grammar_progress`, `user_char_progress`, `user_bookmarks`, `quiz_attempts`, `study_logs`) |

## Hướng dẫn cài đặt & chạy dự án

Yêu cầu: **Node.js >= 18** (khuyến nghị Node 20/22 LTS).

```bash
# 1. Clone repository
git clone https://github.com/hungnm06ptit-ctrl/hsk3-learning-platform.git
cd hsk3-learning-platform

# 2. Cài đặt toàn bộ dependencies (root, backend và frontend)
npm install
npm run install:all

# 3. Khởi tạo & nạp dữ liệu HSK 3.0 vào SQLite (tự động chạy khi khởi động BE)
npm run seed

# 4. Chạy đồng thời Backend (port 4000) và Frontend (port 5173)
npm run dev
```

Sau khi chạy `npm run dev`, truy cập:
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:4000/api/health`

### Chạy kiểm thử & Build production

```bash
# Chạy bộ test tích hợp Backend API
npm test

# Build production Frontend (Express sẽ tự phục vụ frontend/dist khi chạy npm start)
npm run build
npm start
```

## Tài khoản Demo sẵn có

- **Email**: `demo@hsk3.vn`
- **Mật khẩu**: `hsk3demo123`
- (Hoặc bấm nút **"Vào nhanh tài khoản Demo"** ngay trên giao diện đăng nhập)

## Danh mục REST API chính

| Nhóm | Endpoint | Mô tả |
| :--- | :--- | :--- |
| Hệ thống | `GET /api/health` | Kiểm tra trạng thái server và số lượng dữ liệu đã nạp |
| Tài khoản | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/demo`, `GET /api/auth/me`, `PATCH /api/auth/profile` | Xác thực JWT & hồ sơ người học |
| Tổng quan | `GET /api/overview` | Thống kê tiến độ, mục tiêu ngày, biểu đồ 14 ngày & bài học đề xuất |
| Bài học | `GET /api/lessons`, `GET /api/lessons/:slugOrId` | Danh sách 20 bài học và nội dung từ vựng/ngữ pháp/chữ viết từng bài |
| Từ vựng | `GET /api/vocabulary`, `GET /api/vocabulary/:id`, `POST /api/vocabulary/:id/status` | Tra cứu, lọc 1.000 từ HSK 1–3 & cập nhật trạng thái thuộc |
| Ngữ pháp | `GET /api/grammar`, `GET /api/grammar/:id`, `POST /api/grammar/:id/progress` | Tra cứu 208 điểm ngữ pháp, đánh dấu tiến độ & lưu ghi chú |
| Chữ Hán | `GET /api/characters`, `GET /api/characters/:char`, `POST /api/characters/:char/practice` | Kho 655 chữ Hán, lọc 150 chữ viết tay & lưu kết quả tập viết |
| Flashcard | `GET /api/flashcards/due`, `POST /api/flashcards/review`, `GET /api/flashcards/stats` | Lấy bộ thẻ đến hạn và cập nhật lịch lặp lại ngắt quãng SM-2 |
| Sổ tay | `GET /api/bookmarks`, `POST /api/bookmarks/toggle` | Quản lý mục đã lưu, từ hay quên và ghi chú ngữ pháp |
| Luyện thi | `POST /api/quiz/generate`, `POST /api/quiz/submit`, `GET /api/quiz/history` | Sinh đề 6 chế độ (gồm thi thử HSK 3.0), chấm điểm & lưu lịch sử |

## Bản quyền dữ liệu

Xem chi tiết nguồn dữ liệu mở (CC BY 4.0 / CC BY-SA 4.0 / MIT) tại [CREDITS.md](./CREDITS.md).
