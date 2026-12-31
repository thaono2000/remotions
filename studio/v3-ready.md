# Studio V3 — render sớm theo nhóm cảnh

Đây là luồng chạy riêng qua dòng lệnh. Nó nhận dữ liệu đã duyệt, không gọi model tạo cử động, không gọi đạo diễn AI và không sửa cấu hình Studio. Bản này chưa thay đổi nút duyệt kịch bản trong giao diện. Chỉ truyền nhóm khi đã chốt tranh, lời và các chuyển động phụ thuộc vào cảnh bên cạnh.

## Xem demo

Chạy từ thư mục gốc của repo. Cần Node.js 22 trở lên, FFmpeg có libx264, ffprobe và thư viện Canvas. Ví dụ trên macOS hoặc Linux, dùng npm để cài riêng Canvas bên ngoài workspace của Bun.

```sh
deps="$(mktemp -d)"
npm install --prefix "$deps" @napi-rs/canvas@0.1.100
export NODE_PATH="$deps/node_modules"
node studio/v3-fast-demo.mjs
```

File xem thử nằm ở `studio/projects/V3-Vote-Demo/renders/ready-preview/episode_1080p.mp4`. Chạy mặc định có track im lặng. Có thể thêm đường dẫn file âm thanh dài ít nhất 36 giây sau tên script. Bản nhạc trong MP4 xem thử không có trong Git. Nếu muốn dùng đúng nhạc, lấy WAV gốc của bản dựng. Bộ ghép áp dụng chỉnh âm lượng của Studio nên kiểm tra lại nếu thay nguồn nhạc.

Demo gồm sáu cảnh minh họa một cuộc bỏ phiếu giả định. Tay, nét mặt, bảng điểm và chuyển cảnh được vẽ riêng bằng code. Các nhóm đến theo thứ tự 1, 3, 2, 4, 6, 5. Video cuối phải chạy từ 1 đến 6, đủ 1.080 khung hình ở 30 fps. Chạy lại cùng đầu vào để kiểm tra sáu lần tái sử dụng cache.

## Render khi có tranh và giọng

Đặt tranh PNG hoặc JPEG 16:9 vào `studio/projects/PROJECT/assets/`, mỗi đoạn giọng WAV PCM 16 bit mono 24 kHz vào `studio/projects/PROJECT/audio/`. Thay PROJECT bằng mã tập. Gửi một nhóm JSON trên mỗi dòng qua stdin ngay khi nhóm được duyệt. Ví dụ nội dung `ready.ndjson` cho hai cảnh đến ngược thứ tự:

```jsonl
{"approved":true,"shots":[{"id":"SC02","image":"b.png","wav":"b.wav","pullBack":true}]}
{"approved":true,"shots":[{"id":"SC01","image":"a.png","wav":"a.wav","zoom":1.10,"focus":[0.35,0.5]}]}
```

```sh
node studio/v3-flat.mjs PROJECT SC01,SC02 < ready.ndjson
```

Danh sách ID trên dòng lệnh quyết định thứ tự phát. Có thể nối stdout của công cụ duyệt tranh vào stdin của lệnh này để nhóm đầu render trong lúc chuẩn bị nhóm tiếp theo. Đóng stdin khi xong. Lệnh dừng nếu có cảnh thiếu, lặp, lạ hoặc chưa duyệt. Kiểm tra mã thoát trước khi mở file vì lần chạy thất bại có thể để lại bản xem thử cũ.

Tranh phẳng mặc định chỉ chuyển động camera. Tùy chọn `--remotion` sau danh sách ID dùng trình render Remotion của repo và cần cài các dependency của repo. Mỗi nhóm Remotion khởi động một worker và browser riêng. Nên gom nhiều cảnh vào một nhóm. Mỗi lần chỉ có một nhóm được render.

## Giọng Ryan và tư thế người dẫn

Studio đọc từng bản thu WAV của tập theo đúng thứ tự phát. Mỗi khung hình dùng 800 mẫu ở 24 kHz. Host có ba mức khẩu hình theo âm lượng, gồm khép, hé và mở. Đây là đồng bộ theo nhịp giọng, chưa phân biệt nguyên âm và phụ âm. Hãy dùng track lời đọc riêng trước khi trộn nhạc.

Trong luồng chính, `speaking()` xử lý timeline sau khi biên dịch và trước khi duyệt hình. Khi render sớm, Studio tính lại khẩu hình từ WAV đã kiểm tra mã SHA-256 trước khi tra cache. Nếu tư thế hoặc chuỗi mức mở miệng thay đổi, video cảnh đó được dựng lại. Khi chỉ âm thanh thay đổi và hình vẫn giống nhau, Studio có thể ghép lời mới vào video cũ.

- Chỉ vai `host` nói. Từng PNG dùng vị trí miệng đã đo theo SHA-256. Studio cảnh báo khi gặp tư thế chưa đo và giữ nguyên tranh đó. Cần đo lại nếu thay PNG.
- Với timeline có sẵn, Studio ưu tiên thay cử chỉ thuyết minh lặp gần nhau bằng tư thế trung tính đã đăng ký, cùng nhân vật và phong cách, vừa khung hình. Nếu không có phương án phù hợp, Studio giữ nguyên tư thế. Cảnh mở đầu theo mẫu signature, động tác tương tác, cảnh có đạo cụ và góc cận được giữ nguyên. Có thể đặt `poseLocked: true` trên host trong beat đã biên dịch để giữ nguyên chỉ đạo. Studio vẫn đồng bộ môi.
- Cảnh có host đến trước cảnh còn thiếu sẽ chờ để xác định lịch sử cử chỉ đúng thứ tự dựng. Cảnh không có host vẫn render ngay. Nếu đã sắp xếp pose trong lần biên dịch trước, Studio giữ nguyên kết quả khi render lại.

### Thêm host vào tranh nền trống

Với `v3-flat.mjs`, bỏ trường `host` hoặc đặt `false` nếu tranh đã chứa nhân vật. Studio không tự nhận diện khuôn mặt trên tranh phẳng. Đặt `host: true` để dùng PNG đã duyệt của kênh từ `asset-library/channel-characters/registry.json`. Studio kiểm tra mã ảnh và lưu bản sao vào thư mục assets của tập. Cả Canvas và tùy chọn `--remotion` dùng cùng lịch tư thế và khẩu hình.

```jsonl
{"approved":true,"shots":[{"id":"SC01","image":"hall.png","wav":"intro.wav","host":true}]}
{"approved":true,"shots":[{"id":"SC02","image":"chart.png","wav":"numbers.wav","host":{"x":0.76,"ground":0.92,"height":0.64,"flip":true,"pose":"point"}}]}
```

Chạy lệnh với danh sách `SC01,SC02` như trên. Các giá trị `x`, `ground` và `height` lần lượt là vị trí ngang, vị trí chân và chiều cao theo tỉ lệ khung hình. Kiểm tra khoảng trống khi zoom. Bỏ `pose` để chọn tự động giữa idle, talk và explain-open-hand theo khoảng ngắt trong giọng và các cử chỉ vừa dùng. Chỉ định `pose` để giữ một tư thế đã duyệt trong cả cảnh. Ví dụ trên giữ động tác chỉ tay cho biểu đồ. Trình vẽ riêng của demo bỏ phiếu không phải đường dựng host của Studio.

## Dùng timeline đầy đủ của Studio

Để giữ chuyển động đã lập trình như miệng, đạo cụ và lớp phủ, chuyển từng nhóm đã biên dịch cho `renderReady` trong `v3-ready.mjs`. Mỗi nhóm có `approved: true`, `plan` gồm `motionVersion: 3`, `assets`, `scenes` và `audio` ở cấp nhóm theo định dạng `factory/audio.json`. Mỗi scene dùng mốc khung hình tương đối cho beats và audio. Mỗi đoạn giọng có ID riêng. Hoặc chạy với timeline đã được người dùng duyệt:

```sh
node studio/v3-ready.mjs PROJECT --approved-timeline
```

Cờ trên là xác nhận của người chạy. Lệnh đọc `timeline.json` và `factory/audio.json` trong project. Với timeline có sẵn, lệnh nhận toàn bộ cảnh một lượt. Nó không thể rút ngắn thời gian tạo asset đã diễn ra trước đó.

Các luồng dùng cache video từng cảnh của V3. Studio kiểm tra lại nguồn, ghép video không mã hóa lại, ghép âm thanh và kiểm tra giải mã. Luôn xem lại nội dung, điểm nối và đồng bộ môi trước khi phát hành. File xem thử không thay thế quy trình duyệt xuất bản.
