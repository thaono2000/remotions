# Mẫu nhập cho /video-moi

Sửa phần trong `< >`, rồi dán vào Claude Code (hoặc Codex):

```text
/video-moi
Nội dung: <kịch bản hoặc các ý chính>
Thời lượng: <ví dụ: 3 phút>
Nhân vật:
- britain-officer → vai <Caesar>; trang phục: <toga đỏ, vòng nguyệt quế>; biểu cảm: <tự tin, tức giận>; hành động: <phát biểu, chỉ tay>
- france-officer → vai <Brutus>; trang phục: <toga trắng, dao găm>; biểu cảm: <lo lắng, quyết tâm>; hành động: <rút dao>
Bối cảnh: <Forum La Mã, Viện Nguyên lão>
Chữ trên màn hình: <tiếng Việt>
Âm thanh: <không>
```

Nhân vật có sẵn (giữ nguyên khuôn mặt):

| Mã nhân vật | Biểu cảm có sẵn |
|---|---|
| `britain-officer` | nghiêm, hoài nghi, hốt hoảng, đang nói |
| `germany-officer` | nghiêm, đang nói, quát |
| `germany-officer-b` | tự mãn |
| `france-officer` | nghiêm, ngạc nhiên |
| `austria-hungary-officer` | nghiêm, dè chừng |

Nhân vật mới hoặc biểu cảm mới thì phải vẽ thêm. Bước 1 sẽ liệt kê chính xác cần vẽ những gì.

Quy trình có 4 điểm dừng, ở mỗi điểm bạn duyệt rồi mới làm tiếp:

1. **Kế hoạch:** danh sách cảnh, những gì dùng lại, những gì cần vẽ.
2. **Hình vẽ mới:** so sánh với nhân vật gốc trước khi dùng.
3. **Ảnh tĩnh** của từng cảnh.
4. **Video xem trước 540p** kèm báo cáo tự kiểm tra.
