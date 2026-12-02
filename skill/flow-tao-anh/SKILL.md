---
name: flow-tao-anh
description: Tạo ảnh và clip trên Google Flow (Nano Banana, Veo) bằng Chrome riêng qua Chrome DevTools MCP, chặn mọi lượt tốn tín dụng, tải bản chất lượng cao nhất về máy. Dùng khi người dùng nói "tạo ảnh trên Flow", "tạo clip Veo", "dùng Flow qua devtools".
---

# Tạo ảnh và clip trên Google Flow

## Trước khi làm
- Chrome riêng phải đang mở bằng `mo-chrome-flow.cmd`, MCP `chrome-flow` đã nạp (MCP chỉ nạp khi mở phiên mới; phiên đang chạy thì dùng `scripts/cdp.js`, đặt `CDP_PORT`).
- Kiểm tra phiên trước tiên: `cdp.js status` (đã đăng nhập chưa, số dư tín dụng nếu trang có hiện). Bị đẩy sang `/about` là chưa đăng nhập: dừng, nhờ người dùng tự đăng nhập. Không nhập mật khẩu, không chấp nhận điều khoản hộ.
- Mở tab bằng `new_page` với `background: true`, không chiếm cửa sổ người dùng đang xem.

## Các bước
1. Bấm "Dự án mới" (hộp giới thiệu thì bấm "Bắt đầu").
2. Bấm nút model cạnh mũi tên gửi: chọn Hình ảnh hoặc Video, tỉ lệ (9:16...), số lượng x1-x4. Ảnh ưu tiên Nano Banana.
3. **Cổng tín dụng:** chạy `cdp.js credit` (đọc dòng "Quá trình tạo sẽ tốn N tín dụng"). Lệnh báo LOI thì dừng và hỏi người dùng. Người dùng đã duyệt tạo clip với mức tối đa N thì dùng `cdp.js credit --max-credits N`. Không bao giờ tự bấm lượt tốn tín dụng. Esc đóng bảng.
   - **Sửa video và Agent mode không báo giá** (đo được một clip 4 giây tốn 20 tín dụng), nên cổng này không chặn được: chỉ làm khi người dùng duyệt rõ từng lần.
4. Ảnh tham chiếu: `upload_file` đúng số lượng, đúng thứ tự. Clip: gắn khung đầu rồi khung cuối, kiểm lại thứ tự hai ô trước khi gửi.
5. Prompt: bấm vào ô một lần (ô là DIV contenteditable), rồi chèn cả đoạn bằng **một lệnh** `Input.insertText` (`cdp.js type "..."`), không gõ từng phím.
6. Kiểm trước khi gửi: đủ ảnh, đúng thứ tự, prompt đã vào ô, đúng tỉ lệ, vẫn 0 tín dụng.
7. Gửi: **chuột thật** (`click` của MCP theo mã phần tử trong snapshot, hoặc `cdp.js tap "/chữ trên nút/"`). Lệnh `.click()` của JS không được Flow nhận.
8. Chờ kết quả: ảnh là thẻ `img` có `naturalWidth >= 200` mới xuất hiện (Nano Banana khoảng 20 giây); clip là thẻ `video` mới.
9. Tải: `cdp.js download <thư mục> 0` (rê chuột lên thẻ › Tuỳ chọn khác › Tải xuống › mức cao nhất 4K > 2K > 1K; clip lấy kích thước gốc). Script bỏ qua mục nào ghi tín dụng. Không dùng `fetch(img.src)`: đó chỉ là ảnh xem trước. Bản 4K được dựng lúc bấm nên lệnh chờ tối đa 10 phút. Lệnh báo lỗi thì đọc danh sách nút hoặc mục menu Flow đang hiện (có sẵn trong câu báo lỗi) để sửa bộ chọn.

## Giữ nhân vật và nối clip
- **Khóa nhân vật:** viết mô tả nhân vật một lần (mặt, tóc, đồ, màu) vào tệp `nhan-vat/<tên>.txt`, rồi chép nguyên văn vào mọi prompt có nhân vật đó, kèm ảnh chân dung làm ảnh tham chiếu. Đổi đồ thì sửa tệp, không vá thêm câu vào cuối prompt.
- **Nối clip:** lấy khung cuối clip trước làm khung đầu clip sau, để cảnh liền mạch:
  `ffmpeg -sseof -0.1 -i canh-1.mp4 -frames:v 1 -update 1 canh-2-dau.png`
- **Làm ảnh trước, clip sau:** ảnh tĩnh 0 tín dụng, nên chỉnh cho đúng ý ở bước ảnh rồi mới đem làm khung đầu và cuối cho clip.

## Sau khi tạo
- Soát từng ảnh: chữ méo, logo lạ, tay, mặt. Ảnh Flow có dấu sao Gemini góc dưới phải.
- Tải nhiều ảnh thì so md5 để chắc không trùng.
- Ghi nhật ký: prompt, tệp, mức tải, tín dụng đã dùng (phải là 0 nếu chưa được duyệt).

## Luật nhịp và an toàn
- Nghỉ 3-8 giây giữa các thao tác, ít nhất 15 giây giữa các lần mở trang.
- Gặp captcha: dừng, báo người dùng, không tự giải.
- Thẻ "nhận thấy có hoạt động bất thường" là lỗi phía Flow: nghỉ 10 phút, không thử lại liên tục.
- Mã thoát `cdp.js`: 2 = chặn vì tín dụng (hỏi người dùng), 3 = giao diện đổi (đọc danh sách nút, menu trong câu lỗi rồi sửa bộ chọn), 1 = lỗi khác.
- **Không tự gửi lại lượt đã gửi.** Lỗi ghi `da ton tin dung: co the`, hoặc lỗi xảy ra sau khi đã bấm gửi, thì mở thư viện dự án Flow xem kết quả đã có chưa trước. Có rồi thì tải về, không tạo lại.
- Một cảnh hỏng 2 lần thì dừng và báo. Mỗi Chrome chỉ một việc chạy tại một lúc.
