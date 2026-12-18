# 🍜 Quản lý nhà hàng Thuỷ Tạ – Hồ Hoàn Kiếm

Ứng dụng web mô phỏng một nhà hàng có **nhiều đầu bếp cùng nấu song song**. Bạn đóng vai quản lý: mở cửa nhà hàng, đặt món cho từng đầu bếp (hoặc cho hàng đợi chung), theo dõi tiến độ nấu theo thời gian thực, xem nhật ký giờ nấu và thống kê.

Phần xử lý (đầu bếp, hàng đợi, khóa, nhật ký) viết bằng **Python** với đúng các thư viện của đề: `threading.Thread`, `queue.Queue`, `time.sleep`, `threading.Lock` và `join()`. Giao diện là trang web (HTML, CSS, JavaScript) chạy trong trình duyệt và trò chuyện với máy chủ Python qua Flask. Trên **Windows 64-bit**, chỉ cần tải một file `NhaHangThuyTa.exe` và nhấp đúp là chạy, không phải cài Python (xem [mục 2.1](#21-cách-nhanh-nhất-tải-bản-windows-exe)).

---

## Mục lục

1. [Tính năng chính](#1-tính-năng-chính)
2. [Cách chạy ứng dụng](#2-cách-chạy-ứng-dụng)
3. [Vào ứng dụng](#3-vào-ứng-dụng)
4. [Hướng dẫn sử dụng từng bước](#4-hướng-dẫn-sử-dụng-từng-bước)
5. [Quy tắc nấu ăn của đầu bếp](#5-quy-tắc-nấu-ăn-của-đầu-bếp)
6. [Thao tác nhanh và phím tắt](#6-thao-tác-nhanh-và-phím-tắt)
7. [Cách hoạt động bên trong](#7-cách-hoạt-động-bên-trong)
8. [Cấu trúc thư mục](#8-cấu-trúc-thư-mục)
9. [Xử lý sự cố thường gặp](#9-xử-lý-sự-cố-thường-gặp)
10. [Đóng gói bản .exe cho Windows (dành cho nhóm phát triển)](#10-đóng-gói-bản-exe-cho-windows-dành-cho-nhóm-phát-triển)
11. [Bản quyền](#11-bản-quyền)

---

## 1. Tính năng chính

- Đồng hồ **thời gian ca làm** (giờ:phút:giây) ở góc trên bên phải, chạy từng giây theo thời gian thực.
- Bản **Windows 64-bit** đóng gói sẵn thành một file `.exe`: nhấp đúp là chạy, trình duyệt tự mở trang ứng dụng.
- Mỗi đầu bếp là **một luồng Python thật** (`threading.Thread`), các luồng nấu song song.
- Chọn **1–10 đầu bếp** khi mở cửa nhà hàng.
- **Đầu bếp chỉ nấu khi có món được đặt**, chưa đặt thì đứng chờ, không tự nhận món.
- Đặt món qua **popup thực đơn** gồm 22 món Việt, chọn số lượng từng món (0–20 phần) và chỉ định đầu bếp, rồi thêm vào hàng đợi một lượt.
- Đặt **ngẫu nhiên** từ 1 đến 50 món, có thể giao cho một đầu bếp cụ thể hoặc cho hàng đợi chung.
- Trước khi thêm vào hàng đợi, **bảng xem lại** liệt kê từng món (mã, tên, thời gian nấu dự kiến) để xác nhận.
- **Đổi tên** đầu bếp ngay trên thẻ.
- Bấm vào một đầu bếp để xem **bảng thống kê riêng** chia thành 3 tab.
- **Nhật ký thời gian** từng món (giờ bắt đầu, giờ kết thúc, thời gian nấu), mặc định hiện 20 món đầu và có nút mở rộng.
- **Thống kê cả bếp**: tổng số món, tổng thời gian nấu, thời gian thực tế, đầu bếp bận nhất, kèm danh sách món đã hoàn thành của từng đầu bếp.
- Mỗi món ăn có **mã cố định** (ví dụ M01 là Phở bò, M02 là Bún chả), hiển thị ở thực đơn, hàng đợi, nhật ký và thống kê.
- Thời gian nấu thực tế **lệch ngẫu nhiên dưới 0,2 giây** so với thời gian dự kiến cho giống thực tế, nhưng luôn trong khoảng 1–5 giây.
- Nút **Đóng cửa nhà hàng**: ngừng nhận món, chờ mọi đầu bếp nấu xong rồi kết thúc ca, kèm thông báo hoàn tất.
- Nút **Xuất nhật ký (.txt)** để tải về tệp `restaurant_log.txt`.
- **Kiểm tra dữ liệu nhập**: nhập sai số đầu bếp hoặc số món ngẫu nhiên sẽ hiện dòng báo lỗi.
- Giao diện tự đổi **sáng / tối** theo cài đặt hệ thống, dùng được trên máy tính và điện thoại.
- Giao diện theo chủ đề **bếp nhà hàng**: nền inox, món chờ là **phiếu gọi món** kẹp trên thanh kim loại, mỗi đầu bếp là một trạm bếp có bảng tên, món xong được đóng dấu "Xong". Tự đổi sáng/tối theo hệ thống.
- Hiệu ứng sinh động: phiếu bay vào thẻ đầu bếp khi được lấy, chảo lắc và bốc khói khi đang nấu, thanh tiến độ sọc chạy, số liệu nhảy khi tăng, dòng nhật ký mới trượt vào, nút có gợn sóng khi nhấn. Mọi hiệu ứng tự tắt nếu hệ điều hành bật chế độ giảm chuyển động.

---

## 2. Cách chạy ứng dụng

Có hai cách. Người chỉ muốn dùng thử trên **Windows 64-bit** nên chọn mục 2.1: tải một file `.exe`, nhấp đúp là chạy, không phải cài gì. Mục 2.3 dành cho người muốn xem hoặc sửa mã nguồn.

### 2.1. Cách nhanh nhất: tải bản Windows (.exe)

1. Vào trang **[Releases](../../releases/latest)** của repo này (hoặc bấm mục **Releases** ở cột bên phải trang repo).
2. Ở phần **Assets** của bản mới nhất, bấm **NhaHangThuyTa.exe** để tải về.
3. Nhấp đúp vào file vừa tải.
4. Lần đầu mở, Windows có thể hiện khung xanh **"Windows protected your PC"** vì file chưa có chữ ký số. Bấm **More info** rồi **Run anyway**. Những lần sau không hỏi lại.
5. Một cửa sổ dòng lệnh màu đen hiện ra, sau khoảng 1–2 giây **trình duyệt tự mở trang ứng dụng**. Dùng như bình thường (xem [mục 3](#3-vào-ứng-dụng)).
6. Muốn tắt ứng dụng: **đóng cửa sổ dòng lệnh** (hoặc bấm Ctrl + C trong cửa sổ đó).

> Yêu cầu: Windows 10 hoặc 11 bản 64-bit, có trình duyệt (Edge, Chrome, Firefox…). Không cần cài Python hay thư viện nào.

### 2.2. Lưu ý khi dùng

- **Giữ cửa sổ dòng lệnh mở** trong lúc dùng. Cửa sổ này in các thông báo nấu ăn đúng câu của đề, ví dụ "Đầu bếp 1 đang nấu món Phở bò trong 3 giây...", "Đầu bếp 1 đã hoàn thành món Phở bò!" và "Tất cả các món ăn đã được chế biến xong!". Đóng cửa sổ là tắt ứng dụng.
- **Cổng tự chọn:** ứng dụng dùng cổng 5000; nếu cổng này đang bận thì tự chuyển sang một cổng trống khác. Địa chỉ đang dùng luôn hiện ở dòng đầu cửa sổ dòng lệnh, ví dụ `http://127.0.0.1:5000`.
- **Trình duyệt không tự mở?** Chép địa chỉ ở dòng đầu cửa sổ dòng lệnh rồi dán vào trình duyệt.
- **Nhật ký:** tệp `restaurant_log.txt` được tạo **cạnh file `NhaHangThuyTa.exe`** (chạy từ mã nguồn thì cạnh `app.py`) và **ghi đè mỗi lần bấm "Mở cửa nhà hàng"**. Muốn giữ nhật ký của ca cũ thì đổi tên hoặc sao chép tệp trước khi mở ca mới. Nên đặt file `.exe` trong một thư mục riêng, ví dụ `Documents\NhaHangThuyTa`, để tệp nhật ký nằm gọn một chỗ.
- Đơn hàng, nhật ký trên màn hình và thống kê nằm trong bộ nhớ nên **tắt ứng dụng là mất**, chỉ còn tệp `restaurant_log.txt`.

### 2.3. Chạy từ mã nguồn Python (cho người muốn xem hoặc sửa mã)

1. **Cài Python 3.9 trở lên** từ https://www.python.org/downloads/. Ở màn hình đầu tiên của trình cài đặt, **tick ô "Add python.exe to PATH"**.
2. Tải mã nguồn: trên trang repo bấm **Code → Download ZIP** rồi giải nén, hoặc dùng `git clone`.
3. Mở PowerShell **trong thư mục mã nguồn**: mở thư mục trong File Explorer, bấm vào thanh địa chỉ, gõ `powershell` rồi nhấn Enter.
4. Cài thư viện (chỉ làm một lần):

   ```
   py -m pip install -r requirements.txt
   ```

5. Chạy ứng dụng, trình duyệt sẽ tự mở:

   ```
   py app.py
   ```

Nếu máy dùng được lệnh `python` thì có thể gõ `python` thay cho `py`. Trong VS Code: mở thư mục mã nguồn, vào **Terminal → New Terminal** rồi gõ hai lệnh trên, hoặc mở `app.py` và bấm nút ▶ **Run Python File**.

### 2.4. Đổi cổng (khi chạy từ mã nguồn)

Ứng dụng tự tránh cổng đang bận nên thường không cần làm gì. Muốn chọn một cổng cụ thể, đặt biến `PORT` trước khi chạy:

```
# PowerShell
$env:PORT=5001; py app.py

# Command Prompt (cmd)
set PORT=5001 && py app.py
```

---

## 3. Vào ứng dụng

Khi ứng dụng chạy, trình duyệt tự mở trang ứng dụng (thường là **http://127.0.0.1:5000**) và vào thẳng, **không cần tài khoản**. Ứng dụng chỉ nhận kết nối từ chính máy đang chạy nó (địa chỉ `127.0.0.1`), nên máy khác trong mạng không vào được.

Khi nhà hàng đang mở cửa, góc trên bên phải màn hình hiện **Thời gian ca làm** dạng giờ:phút:giây (xem [Bước 7](#bước-7-đọc-nhật-ký-và-thống-kê-cả-bếp)).

---

## 4. Hướng dẫn sử dụng từng bước

### Bước 1: Mở cửa nhà hàng

1. Ở khung đầu trang, nhập **Số đầu bếp** (từ 1 đến 10, mặc định 3).
2. Bấm **Mở cửa nhà hàng**. Nếu số nhập không phải số nguyên từ 1 đến 10 thì hiện dòng báo lỗi màu đỏ và nhà hàng chưa mở.

Các khung mới hiện ra: Đặt món, Hàng đợi chung, Khu bếp, Nhật ký và Thống kê. Lúc này các đầu bếp đã sẵn sàng nhưng **chưa nấu gì** vì chưa có món nào được đặt.

> Sau khi mở cửa, ô "Số đầu bếp" bị khóa. Muốn đổi số đầu bếp, bấm **Làm lại** (xem [Bước 9](#bước-9-làm-lại-từ-đầu)).

### Bước 2: Đặt món bằng thực đơn

1. Trong khung **Đặt món**, bấm **Mở thực đơn để đặt món**. Popup **Thực đơn nhà hàng** hiện ra.
2. Ở ô **Giao cho**, chọn nơi nhận món:
   - **Hàng đợi chung (đầu bếp rảnh sẽ lấy)**: bất kỳ đầu bếp nào rảnh sẽ nhận món.
   - **Tên một đầu bếp**: toàn bộ món bạn chọn sẽ vào hàng đợi riêng của đầu bếp đó.
3. Với mỗi món muốn đặt, dùng bộ chọn số lượng bên phải:
   - Bấm **+** để tăng, **−** để giảm, hoặc gõ trực tiếp số vào ô giữa.
   - Số lượng từ **0 đến 20** phần cho mỗi món. Bằng 0 nghĩa là không đặt món đó.
   - Dòng nào đang được chọn sẽ đổi màu chữ để dễ nhận ra.
4. Dòng phía dưới bảng cho biết tổng kết, ví dụ **Đã chọn 3 món · 7 phần**.
5. Bấm **Thêm vào hàng đợi**. **Bảng xem lại** hiện ra, liệt kê từng phần món theo đúng thứ tự sẽ vào hàng đợi: số thứ tự, mã món, tên món và thời gian nấu dự kiến. Phía trên bảng có dòng tổng kết: số phần, số món, tổng thời gian dự kiến và nơi nhận.
6. Bảng chỉ để xem, **không sửa được món**. Muốn sửa thì bấm **Quay lại thực đơn**. Nếu đúng rồi thì bấm **Xác nhận thêm**: các món vào hàng đợi **một lượt** và thực đơn tự đóng.

Các nút khác trong popup:

| Nút | Tác dụng |
|---|---|
| **Bỏ chọn hết** | Hiện popup xác nhận, đồng ý thì đưa số lượng của mọi món về 0. Nút mờ khi chưa chọn món nào |
| **Đóng** | Đóng popup, các số lượng đã chọn vẫn được giữ lại để lần sau đặt tiếp |

Mỗi món ăn có **mã cố định** hiện ở đầu dòng trong thực đơn (ví dụ M01 là Phở bò), mọi phần của cùng một món đều mang chung mã đó. Mỗi phần món có **thời gian nấu dự kiến ngẫu nhiên 1–5 giây** (con số hiện trên tag, ví dụ `3s`). Thời gian nấu thực tế lệch ngẫu nhiên dưới 0,2 giây so với dự kiến nhưng luôn nằm trong khoảng 1–5 giây.

### Bước 3: Đặt món ngẫu nhiên

Trong khung **Đặt món**, ở hàng thứ hai:

1. Nhập **Số món ngẫu nhiên** (số nguyên từ 1 đến 50, mặc định 15, nhập sai sẽ hiện dòng báo lỗi). Nếu nhập hơn 22 thì tên món sẽ lặp lại.
2. Chọn **Giao cho** hàng đợi chung hoặc một đầu bếp cụ thể.
3. Bấm **Đặt ngẫu nhiên**. Máy chủ chọn sẵn danh sách món cùng thời gian nấu dự kiến rồi hiện **bảng xem lại** như ở Bước 2.
4. Bấm **Xác nhận thêm** để đưa đúng danh sách đó vào hàng đợi, hoặc **Hủy** để bỏ.

Mỗi lần xác nhận là một đợt món mới, thêm tiếp vào phía sau các món đang chờ. Khi xác nhận, cửa sổ dòng lệnh cũng in ra danh sách món vừa thêm.

### Bước 4: Theo dõi khu bếp

Mỗi đầu bếp có một thẻ trong khu **Khu bếp**, gồm:

- **Tên đầu bếp** trên bảng tên (có thể sửa, xem Bước 5).
- **Huy hiệu trạng thái**: "Đang nấu", "Rảnh" hoặc "Hết ca". Khi đang nấu, chiếc chảo trên thẻ lắc nhẹ và bốc khói.
- **Dòng trạng thái**: "đang nấu món … trong … giây..." hoặc "đã hoàn thành món …!" hoặc "Đang chờ khách đặt món...".
- **Thanh tiến độ** chạy theo thời gian nấu của món hiện tại, có sọc chuyển động, đổi từ màu lửa sang màu xanh khi món sắp xong.
- **Bộ đếm**: số món đã nấu và tổng thời gian nấu của đầu bếp đó. Tổng thời gian **chạy tăng dần** ngay trong lúc đầu bếp đang nấu.
- **Danh sách món đang chờ riêng** của đầu bếp (các viên nhỏ ghi tên món và số giây).

Khu **Hàng đợi chung** phía trên hiển thị các món chưa có đầu bếp nhận, dưới dạng **phiếu gọi món** kẹp trên thanh (mã món, tên món, thời gian dự kiến). Món nào được đầu bếp nhận thì phiếu **bay theo đường cong vào thẻ của đầu bếp đó**, các phiếu phía sau tự tiến lại lấp chỗ trống. Hàng đợi riêng trên thẻ đầu bếp cũng vậy.

Rê chuột vào thẻ đầu bếp (trên máy tính) sẽ thấy thẻ nảy nhẹ lên.

### Bước 5: Đổi tên đầu bếp

1. Bấm vào **ô tên** ở đầu thẻ đầu bếp và sửa (tối đa 20 ký tự).
2. Nhấn **Enter** hoặc bấm ra ngoài để lưu.

Tên mới được cập nhật ở mọi nơi: danh sách "Giao cho", nhật ký, bảng thống kê và bảng riêng của đầu bếp. Để trống ô tên thì tên sẽ về mặc định "Đầu bếp N".

### Bước 6: Xem thống kê riêng của một đầu bếp

Bấm vào **thẻ đầu bếp** (không bấm vào ô tên). Thẻ được viền sáng và một khung **Thống kê: tên đầu bếp** hiện ra bên dưới khu bếp, chia thành 3 tab:

| Tab | Nội dung |
|---|---|
| **Tổng quan** | Số món đã nấu, tổng thời gian nấu, trung bình mỗi món, món nấu lâu nhất, món nấu nhanh nhất, tỷ lệ so với cả bếp, số món đang chờ riêng |
| **Món đã nấu** | Danh sách từng món gồm số thứ tự, mã món, tên món, giờ bắt đầu, giờ kết thúc, thời gian nấu |
| **Theo món** | Gộp theo tên món: số phần đã nấu và tổng thời gian, sắp xếp từ món nấu nhiều nhất |

Bảng tự cập nhật mỗi khi đầu bếp nấu xong một món. Bấm **Đóng** để ẩn khung này. Bấm vào thẻ đầu bếp khác để chuyển sang đầu bếp đó.

### Bước 7: Đọc nhật ký và thống kê cả bếp

**Nhật ký thời gian từng món** ghi lại mỗi món theo thứ tự bắt đầu nấu, gồm số thứ tự, mã món, tên món, đầu bếp, giờ bắt đầu, giờ kết thúc và thời gian nấu (giây). Dòng mới trượt vào kèm nền sáng thoáng. Khi món nấu xong, giờ kết thúc và thời gian nấu hiện ra kèm dấu "Xong".

- Bấm **Xuất nhật ký (.txt)** ở góc trên bên phải khung nhật ký để tải về tệp `restaurant_log.txt` gồm các món đã nấu xong. Nút này mờ cho đến khi có ít nhất một món hoàn thành. Ứng dụng cũng tự ghi từng món hoàn thành vào cùng tệp này, đặt cạnh file `.exe` hoặc `app.py` (xem [mục 2.2](#22-lưu-ý-khi-dùng)).

- Mặc định bảng chỉ hiện **20 món đầu**. Khi có nhiều hơn 20 món, cuối bảng có dòng **"… còn N món nữa"** cho biết danh sách chưa hiện hết.
- Dưới bảng, bên trái là dòng "Đang hiển thị 20/N món", bên phải là nút **Mở rộng toàn bộ (N món)**. Bấm vào để hiện toàn bộ nhật ký: bảng **mở ra nhanh dần cho tới khi hiện hết**. Nút đổi thành **Thu nhỏ**, bấm để thu bảng lại êm về 20 món đầu.

**Thống kê cả bếp** gồm bảng số món, tổng thời gian nấu và danh sách các món đã hoàn thành của từng đầu bếp, cùng các dòng tổng kết:

- **Tổng số món đã nấu**: con số nhảy lên mỗi khi tăng.
- **Tổng thời gian nấu cộng dồn**: cộng thời gian nấu của mọi đầu bếp, chạy tăng dần trong lúc các đầu bếp đang nấu.
- **Đầu bếp bận nhất**: đầu bếp có tổng thời gian nấu cao nhất (nếu nhiều người bằng nhau thì hiện tất cả).

Trong bảng, cột tổng thời gian nấu của từng đầu bếp **chạy tăng dần** khi đầu bếp đang nấu, không phải đợi nấu xong mới nhảy số. Món vừa hoàn thành **hiện ra nhẹ nhàng** trong cột "Các món đã hoàn thành".

**Thời gian ca làm** nằm ở góc trên bên phải màn hình, dạng giờ:phút:giây. Đồng hồ chạy từng giây từ lúc bấm "Mở cửa nhà hàng", dấu hai chấm nhấp nháy theo nhịp giây, và đồng hồ dừng (thôi nhấp nháy) khi nhà hàng đóng cửa xong. Đồng hồ trong suốt và chỉ để xem, bấm vào không có tác dụng.

### Bước 8: Đóng cửa nhà hàng

Khi đã đặt đủ món và muốn kết thúc ca, bấm **Đóng cửa nhà hàng** ở khung đầu trang.

- Nhà hàng **ngừng nhận món mới** (hai nút đặt món bị khóa).
- Các đầu bếp nấu nốt toàn bộ món còn lại rồi **kết thúc ca**, trạng thái hiện "Đã hết món, kết thúc ca.".
- Khi tất cả đầu bếp đã xong, thông báo **"Tất cả các món ăn đã được chế biến xong!"** kèm dòng "Nhà hàng đã đóng cửa..." hiện ở đầu khu bếp.
- Muốn mở lại, bấm **Làm lại**.

> Dù chưa đóng cửa, hễ không còn món nào chờ và không đầu bếp nào đang nấu thì thông báo "Tất cả các món ăn đã được chế biến xong!" vẫn hiện, cho đến khi bạn đặt thêm món.

### Bước 9: Làm lại từ đầu

Bấm **Làm lại** ở khung đầu trang.

- Nếu nhà hàng đang mở cửa, popup **Làm lại từ đầu?** hiện ra. Bấm **Làm lại** để xóa toàn bộ đơn đang chờ, nhật ký và thống kê, hoặc **Hủy** để tiếp tục.
- Sau khi làm lại, bạn có thể nhập số đầu bếp mới và bấm **Mở cửa nhà hàng** lần nữa.
- Nếu chưa mở cửa thì bấm "Làm lại" sẽ không hỏi gì.

### Quay lại đầu trang

Khi cuộn xuống quá một đoạn, nút **Quay lại đầu trang** hiện ở góc phải phía dưới. Bấm vào để cuộn mượt về đầu trang.

---

## 5. Quy tắc nấu ăn của đầu bếp

1. Mỗi đầu bếp **ưu tiên món trong hàng đợi riêng** của mình trước.
2. Hết món riêng thì lấy món từ **hàng đợi chung** (món nào đứng đầu thì lấy trước).
3. Hết cả hai thì **đứng chờ**. Khi bạn đặt món mới, đầu bếp tự động nấu tiếp.
4. Mỗi đầu bếp chỉ nấu **một món tại một thời điểm**. Các đầu bếp khác nhau nấu **song song**.
5. Khi bạn bấm **Đóng cửa nhà hàng**, đầu bếp nấu nốt các món còn lại rồi **kết thúc ca** thay vì chờ tiếp.

Ví dụ: có 3 đầu bếp và bạn thêm 9 món vào hàng đợi chung, mỗi món nấu 3 giây. Ba đầu bếp sẽ nhận 3 món đầu cùng lúc, xong thì nhận tiếp 3 món kế, và cả 9 món xong sau khoảng 9 giây thay vì 27 giây nếu chỉ có một đầu bếp.

---

## 6. Thao tác nhanh và phím tắt

| Thao tác | Kết quả |
|---|---|
| **Esc** | Đóng popup đang nằm trên cùng (bảng xem lại, popup xác nhận, thực đơn hoặc popup "Làm lại") |
| Bấm vào **vùng tối** bên ngoài popup | Đóng popup đó |
| Bấm vào **thẻ đầu bếp** | Mở bảng thống kê riêng |
| Bấm vào **ô tên** trên thẻ | Sửa tên đầu bếp |


---

## 7. Cách hoạt động bên trong

Ứng dụng mô phỏng bài toán **nhiều đầu bếp (luồng) cùng lấy món từ hàng đợi** (mô hình producer–consumer) bằng đúng các thư viện của đề, tất cả nằm trong `app.py`:

| Yêu cầu của đề | Cách thực hiện |
|---|---|
| Mỗi đầu bếp là một luồng | `threading.Thread`, mỗi đầu bếp một luồng, tất cả được `start()` cùng lúc |
| Hàng đợi món ăn | `queue.Queue` (FIFO): một hàng đợi chung và một hàng đợi riêng cho mỗi đầu bếp |
| Mỗi món chỉ được lấy một lần | `get_nowait()` của `queue.Queue` lấy hẳn món ra khỏi hàng đợi, an toàn giữa các luồng |
| Hiển thị danh sách món trước khi chế biến | Bảng xem lại trên web (mã, tên, thời gian dự kiến) và danh sách in ra cửa sổ dòng lệnh khi xác nhận |
| Mô phỏng nấu | `time.sleep()` với thời gian dự kiến ngẫu nhiên 1–5 giây, thực tế lệch dưới 0,2 giây (luôn trong 1–5 giây), **không giữ khóa** trong lúc ngủ |
| Bảo vệ dữ liệu dùng chung | `threading.Lock()` bảo vệ thống kê, nhật ký và các bộ đếm |
| Chờ đầu bếp xong việc | `join()` của từng luồng, chạy khi bấm **Đóng cửa nhà hàng** |
| Nhật ký | Ghi vào `restaurant_log.txt` (mỗi món hoàn thành thêm một dòng) và hiển thị trên giao diện |
| Thông báo | In ra cửa sổ dòng lệnh: "Đầu bếp X đang nấu món Y trong Z giây...", "Đầu bếp X đã hoàn thành món Y!", "Tất cả các món ăn đã được chế biến xong!" |

Đầu bếp rảnh không chạy vòng lặp bận mà "ngủ" trên `threading.Condition` cho đến khi có món mới hoặc nhà hàng đóng cửa.

**Giao diện web** chỉ hiển thị và gửi lệnh. Trình duyệt hỏi máy chủ trạng thái khoảng 3 lần mỗi giây (`/api/state`) rồi vẽ lại thẻ đầu bếp, hàng đợi, nhật ký và thống kê. Mọi tính toán nằm ở Python. Riêng các con số chạy tăng dần (tổng thời gian nấu, đồng hồ ca làm) được trình duyệt tính tiếp giữa hai lần hỏi máy chủ cho mượt.

---

## 8. Cấu trúc thư mục

```
nha-hang/
├── app.py              # Máy chủ Flask + toàn bộ logic nấu ăn bằng Python (luồng, hàng đợi, khóa)
├── requirements.txt    # Thư viện cần cài (Flask)
├── .github/workflows/build-windows.yml  # Tự đóng gói NhaHangThuyTa.exe khi tạo bản phát hành
├── index.html          # Cấu trúc trang: các khung, các popup
├── style.css           # Giao diện sáng/tối, bố cục, hiệu ứng
├── script.js           # Giao diện: gọi máy chủ và hiển thị trạng thái
├── anh-bia.jpg         # Ảnh bìa nhà hàng (bạn tự thêm)
├── restaurant_log.txt  # Tự tạo khi chạy: nhật ký các món đã nấu
└── README.md           # Tài liệu này
```

---

## 9. Xử lý sự cố thường gặp

| Vấn đề | Cách xử lý |
|---|---|
| Windows hiện "Windows protected your PC" | File chưa có chữ ký số nên Windows SmartScreen cảnh báo. Bấm **More info → Run anyway**. |
| Phần mềm diệt virus chặn hoặc xóa `NhaHangThuyTa.exe` | Một số phần mềm diệt virus nghi nhầm các file đóng gói bằng PyInstaller. Tải lại từ trang Releases của repo rồi thêm file vào danh sách cho phép, hoặc chạy từ mã nguồn (mục 2.3). |
| Cửa sổ đen hiện ra rồi báo lỗi | Đọc dòng báo lỗi trong cửa sổ (ứng dụng chờ bạn nhấn Enter mới đóng), rồi xem các dòng khác trong bảng này. |
| Trình duyệt không tự mở | Chép địa chỉ ở dòng đầu cửa sổ dòng lệnh (dạng `http://127.0.0.1:5000`) rồi dán vào trình duyệt. |
| `python` báo "Python was not found" hoặc "không nhận ra lệnh python" | Chưa cài Python hoặc chưa tick "Add python.exe to PATH". Cài lại và tick ô này, mở lại PowerShell, hoặc thử `py app.py`. Nếu vẫn báo lỗi, vào **Settings → Apps → Advanced app settings → App execution aliases** và tắt hai mục `python.exe`, `python3.exe`. |
| `ModuleNotFoundError: No module named 'flask'` | Chưa cài thư viện. Chạy `python -m pip install -r requirements.txt` trong thư mục dự án. |
| `pip` không được nhận ra | Dùng `python -m pip install -r requirements.txt` thay cho `pip install ...`. |
| Cổng 5000 đang bận | Ứng dụng tự chuyển sang một cổng trống khác; địa chỉ mới hiện ở dòng đầu cửa sổ dòng lệnh. Muốn chọn cổng cụ thể khi chạy từ mã nguồn, xem [mục 2.4](#24-đổi-cổng-khi-chạy-từ-mã-nguồn). |
| Trình duyệt báo không kết nối được, hoặc hiện "Không kết nối được máy chủ" | Ứng dụng chưa chạy hoặc cửa sổ dòng lệnh đã bị đóng. Mở lại `NhaHangThuyTa.exe` (hoặc chạy `py app.py`). Không mở `index.html` bằng cách nhấp đúp. |
| Không thấy tệp `restaurant_log.txt` | Tệp nằm cạnh `NhaHangThuyTa.exe` (hoặc `app.py`) và được tạo khi bấm "Mở cửa nhà hàng". Nếu file `.exe` nằm trong thư mục không được ghi (như `C:\Program Files`), hãy chuyển nó sang thư mục khác, ví dụ `Documents`. |
| Chữ hiện bằng phông mặc định, không giống thiết kế | Máy không có Internet nên không tải được phông chữ từ Google Fonts (Barlow Condensed, Be Vietnam Pro, Patrick Hand). Ứng dụng vẫn chạy bình thường với phông dự phòng. |
| Không thấy ảnh bìa, chỉ hiện khung trống hoặc chữ "Ảnh bìa nhà hàng" | Kiểm tra file ảnh có tên đúng `anh-bia.jpg` và nằm cùng thư mục với `index.html`. Nếu dùng tên hoặc định dạng khác (`.png`, `.webp`), sửa lại thuộc tính `src` của thẻ `<img class="cover">` trong `index.html`. |
| Trang trắng hoặc không có kiểu dáng | Kiểm tra `style.css`, `script.js` và `index.html` nằm cùng thư mục với `app.py` và đúng tên file. Chỉ ba file này và `anh-bia.jpg` được máy chủ phục vụ. |
| Đặt món rồi mà đầu bếp không nấu | Kiểm tra đã bấm **Mở cửa nhà hàng**. Nếu giao món cho một đầu bếp cụ thể thì chỉ đầu bếp đó nấu các món này. |
| Bấm "Thêm vào hàng đợi" không được | Nút bị khóa khi chưa chọn món nào. Hãy tăng số lượng của ít nhất một món lên trên 0. |
| Nút **Xuất nhật ký (.txt)** bị mờ | Chưa có món nào nấu xong. Khi có ít nhất một món hoàn thành, nút sẽ sáng lên. |
| Chữ tiếng Việt bị lỗi font | Lưu các file ở dạng mã hóa **UTF-8** (trong VS Code: góc dưới bên phải chọn "UTF-8"). |

---

## 10. Đóng gói bản .exe cho Windows (dành cho nhóm phát triển)

File `NhaHangThuyTa.exe` **không cần build bằng tay**: GitHub tự đóng gói mỗi khi nhóm tạo một bản phát hành mới, nhờ tệp `.github/workflows/build-windows.yml`.

### 10.1. Phát hành một bản mới

1. Đẩy (push) toàn bộ mã nguồn mới nhất lên GitHub.
2. Trên trang repo, vào **Releases → Draft a new release** (có nơi ghi **Create a new release**).
3. Bấm **Choose a tag**, gõ tên phiên bản mới, ví dụ `v1.0.0`, rồi chọn **Create new tag: v1.0.0 on publish**.
4. Đặt tiêu đề, ví dụ "Nhà hàng Thuỷ Tạ v1.0.0", rồi bấm **Publish release**.
5. Vào tab **Actions**: quy trình **Đóng gói bản Windows** chạy khoảng 3–5 phút. Nó cài Python và PyInstaller trên một máy Windows của GitHub, đóng gói `app.py` cùng `index.html`, `style.css`, `script.js` (và `anh-bia.jpg` nếu có) thành một file, chạy thử file đó, rồi gắn `NhaHangThuyTa.exe` vào bản phát hành.
6. Khi có dấu ✓ xanh, quay lại **Releases**: file `NhaHangThuyTa.exe` đã nằm trong mục **Assets**.

Muốn phát hành bằng dòng lệnh thì thay bước 2–4 bằng:

```
git tag v1.0.0
git push origin v1.0.0
```

Mỗi lần sửa ứng dụng, chỉ cần push rồi tạo bản phát hành với số phiên bản mới (`v1.0.1`, `v1.1.0`…). Muốn thử đóng gói mà chưa phát hành: vào **Actions → Đóng gói bản Windows → Run workflow**; file `.exe` nằm trong mục **Artifacts** của lần chạy đó.

> Nếu bước "Gắn file .exe vào bản phát hành" báo lỗi quyền (403, "Resource not accessible by integration"), vào **Settings → Actions → General → Workflow permissions**, chọn **Read and write permissions**, bấm **Save**, rồi chạy lại.

### 10.2. Tự đóng gói trên máy (không bắt buộc)

Trong thư mục mã nguồn, mở PowerShell và chạy:

```
py -m pip install -r requirements.txt pyinstaller
py -m PyInstaller --noconfirm --clean --onefile --console --name NhaHangThuyTa --add-data "index.html;." --add-data "style.css;." --add-data "script.js;." --add-data "anh-bia.jpg;." app.py
```

File kết quả nằm ở `dist\NhaHangThuyTa.exe`. Bỏ phần `--add-data "anh-bia.jpg;."` nếu chưa có ảnh bìa.

---

## 11. Bản quyền

© 2026 Nhóm 5: Nguyễn Thanh Tùng, Nguyễn Văn Vịnh, Trần Đức Hùng

