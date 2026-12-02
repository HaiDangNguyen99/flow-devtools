---
name: flow-tao-anh
description: Tạo ảnh và clip trên Google Flow (Nano Banana, Veo) bằng Chrome riêng qua Chrome DevTools MCP, chặn mọi lượt tốn tín dụng, tải bản chất lượng cao nhất về máy. Dùng khi người dùng nói "tạo ảnh trên Flow", "tạo clip Veo", "dùng Flow qua devtools".
---

# Tạo ảnh và clip trên Google Flow

## Trước khi làm
- Chrome riêng phải đang mở bằng `mo-chrome-flow.cmd`, MCP `chrome-flow` đã nạp (MCP chỉ nạp khi mở phiên mới; phiên đang chạy thì dùng `scripts/cdp.js`, đặt `CDP_PORT`).
- Kiểm tra đăng nhập: vào Flow mà không bị đẩy sang trang giới thiệu `/about`. Chưa đăng nhập thì dừng, nhờ người dùng tự đăng nhập. Không nhập mật khẩu, không chấp nhận điều khoản hộ.
- Mở tab bằng `new_page` với `background: true`, không chiếm cửa sổ người dùng đang xem.

## Các bước
1. Bấm "Dự án mới" (hộp giới thiệu thì bấm "Bắt đầu").
2. Bấm nút model cạnh mũi tên gửi: chọn Hình ảnh hoặc Video, tỉ lệ (9:16...), số lượng x1-x4. Ảnh ưu tiên Nano Banana.
3. **Cổng tín dụng:** đọc dòng "Quá trình tạo sẽ tốn N tín dụng". N > 0 thì dừng và hỏi người dùng. Không bao giờ tự bấm lượt tốn tín dụng. Esc đóng bảng.
4. Ảnh tham chiếu: `upload_file` đúng số lượng, đúng thứ tự. Clip: gắn khung đầu rồi khung cuối, kiểm lại thứ tự hai ô trước khi gửi.
5. Prompt: bấm vào ô một lần (ô là DIV contenteditable), rồi chèn cả đoạn bằng **một lệnh** `Input.insertText` (`cdp.js type "..."`), không gõ từng phím.
6. Kiểm trước khi gửi: đủ ảnh, đúng thứ tự, prompt đã vào ô, đúng tỉ lệ, vẫn 0 tín dụng.
7. Gửi: **chuột thật** (`click` của MCP theo mã phần tử trong snapshot, hoặc `cdp.js tap "/chữ trên nút/"`). Lệnh `.click()` của JS không được Flow nhận.
8. Chờ kết quả: ảnh là thẻ `img` có `naturalWidth >= 200` mới xuất hiện (Nano Banana khoảng 20 giây); clip là thẻ `video` mới.
9. Tải: `cdp.js download <thư mục> 0` (rê chuột lên thẻ › Tuỳ chọn khác › Tải xuống › mức cao nhất 4K > 2K > 1K; clip lấy kích thước gốc). Script bỏ qua mục nào ghi tín dụng. Không dùng `fetch(img.src)`: đó chỉ là ảnh xem trước.

## Sau khi tạo
- Soát từng ảnh: chữ méo, logo lạ, tay, mặt. Ảnh Flow có dấu sao Gemini góc dưới phải.
- Tải nhiều ảnh thì so md5 để chắc không trùng.
- Ghi nhật ký: prompt, tệp, mức tải, tín dụng đã dùng (phải là 0 nếu chưa được duyệt).

## Luật nhịp và an toàn
- Nghỉ 3-8 giây giữa các thao tác, ít nhất 15 giây giữa các lần mở trang.
- Gặp captcha: dừng, báo người dùng, không tự giải.
- Thẻ "nhận thấy có hoạt động bất thường" là lỗi phía Flow: nghỉ 10 phút, không thử lại liên tục.
- Một cảnh hỏng 2 lần thì dừng và báo. Mỗi Chrome chỉ một việc chạy tại một lúc.
