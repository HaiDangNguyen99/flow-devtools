@echo off
rem Mở một Chrome RIÊNG cho Flow: hồ sơ riêng (không đụng Chrome bạn đang dùng), cổng CDP chỉ nghe trên máy này.
rem Sửa HOSO và CONG nếu cần. Lần đầu: tự đăng nhập Google trong cửa sổ này.
set HOSO=%USERPROFILE%\chrome-flow
set CONG=9500
start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --user-data-dir="%HOSO%" --remote-debugging-port=%CONG% --remote-debugging-address=127.0.0.1 --no-first-run --disable-background-timer-throttling --disable-backgrounding-occluded-windows --disable-renderer-backgrounding https://labs.google/fx/tools/flow
