# flow-devtools

Dùng Claude Code điều khiển **Google Flow** (Nano Banana, Veo) trong một Chrome riêng qua **Chrome DevTools MCP**: tạo ảnh, clip, tải bản chất lượng cao nhất về máy, không bao giờ tự bấm lượt tốn tín dụng.

## Vì sao không làm tay hay dùng Claude in Chrome

| | Làm tay | Claude in Chrome | Chrome DevTools MCP (repo này) |
|---|---|---|---|
| Đọc trang | mắt người | chụp màn hình từng bước | cây DOM, chạy JS ngay trong trang |
| Gõ prompt | gõ | gõ từng phím | chèn cả đoạn một lệnh |
| Bấm nút | chuột | chuột theo ảnh chụp | chuột thật qua CDP, tọa độ lấy bằng JS |
| Tải kết quả | bấm từng ảnh | bấm từng ảnh | script tự chọn mức cao nhất, lưu thẳng vào thư mục |
| Chạy song song | không | dùng trình duyệt chính | mỗi việc một Chrome riêng, chạy nền |

## Cài đặt (một lần)

1. Cài [Claude Code](https://claude.com/claude-code), Node 22+, Google Chrome.
2. Chép `mau/mo-chrome-flow.cmd` vào thư mục làm việc, bấm đúp để mở Chrome riêng (hồ sơ `%USERPROFILE%\chrome-flow`, cổng 9500, chỉ nghe trên máy). **Tự đăng nhập Google** trong cửa sổ đó.
3. Chép `mau/.mcp.json` vào thư mục làm việc. Mở phiên Claude Code mới ở đó để MCP `chrome-flow` được nạp.
4. Chép `skill/flow-tao-anh` vào `.claude/skills/` của thư mục làm việc (hoặc `~/.claude/skills/`).

## Dùng

Nói với Claude: "tạo 2 ảnh 9:16 trên Flow: <mô tả>, tải về thư mục tai-ve".

Hoặc chạy script trực tiếp (Chrome đã mở, đang ở trang Flow):

```powershell
node scripts/cdp.js status
node scripts/cdp.js tap "/Dự án mới/"
node scripts/cdp.js type "Một cô gái mặc áo sơ mi linen trắng đứng cạnh cửa sổ, ánh nắng sáng, ảnh dọc"
node scripts/cdp.js credit
node scripts/cdp.js download tai-ve 0
```

`credit` đọc giá Flow báo và báo lỗi (thoát mã 2) nếu giá trên 0. Đã duyệt tạo clip thì đặt mức trần: `node scripts/cdp.js credit --max-credits 10`. Sửa video và Agent mode của Flow không báo giá, nên `credit` không bảo vệ được hai việc đó.

Mã thoát của `cdp.js`: `0` xong, `1` lỗi khác (Chrome chưa mở, mất kết nối), `2` chặn vì tín dụng, `3` giao diện Flow khác dự kiến (câu báo lỗi liệt kê nút, menu đang hiện để sửa bộ chọn). Mỗi lỗi ghi `da ton tin dung: khong` hoặc `co the`.

## Chạy thử không tốn tín dụng

1. Mở Chrome riêng, vào Flow, tạo dự án mới.
2. Bảng model: chọn Hình ảnh, Nano Banana, 9:16, x1. Chạy `node scripts/cdp.js credit`: phải báo `OK: 0 tin dung`.
3. Gửi một prompt ngắn, chờ ảnh, chạy `node scripts/cdp.js download tai-ve 0`.
4. Kiểm tệp tải về: kích thước lớn hơn ảnh xem trước 768x1376.

## Giới hạn và trách nhiệm

- Đây là tự động hoá giao diện web: Google đổi giao diện thì bộ chọn có thể hỏng, cần sửa `scripts/cdp.js`.
- Chỉ dùng tài khoản của chính bạn. Không xoay nhiều tài khoản, không proxy, không vượt captcha, không gọi API nội bộ bằng cookie phiên. Bạn tự chịu trách nhiệm với điều khoản sử dụng của Google.
- Không đưa thư mục hồ sơ Chrome (cookie đăng nhập) vào git hay gửi cho ai.
