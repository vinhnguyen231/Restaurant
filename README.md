# 🍜 Quản lý nhà hàng Thuỷ Tạ – Hồ Hoàn Kiếm

Ứng dụng web mô phỏng một nhà hàng có **nhiều đầu bếp cùng nấu song song**. Bạn đóng vai quản lý: mở cửa nhà hàng, đặt món cho từng đầu bếp (hoặc cho hàng đợi chung), theo dõi tiến độ nấu theo thời gian thực, xem nhật ký giờ nấu và thống kê.

Phần xử lý (đầu bếp, hàng đợi, khóa, nhật ký) viết bằng **Python** với đúng các thư viện của đề: `threading.Thread`, `queue.Queue`, `time.sleep`, `threading.Lock` và `join()`. Giao diện là trang web (HTML, CSS, JavaScript) chạy trong trình duyệt và trò chuyện với máy chủ Python qua Flask. Ứng dụng chạy hoàn toàn trên máy bạn, không cần Internet sau khi đã cài xong.

---

## Mục lục

1. [Tính năng chính](#1-tính-năng-chính)
2. [Cách chạy ứng dụng](#2-cách-chạy-ứng-dụng)
3. [Đăng nhập và đăng xuất](#3-đăng-nhập-và-đăng-xuất)
4. [Hướng dẫn sử dụng từng bước](#4-hướng-dẫn-sử-dụng-từng-bước)
5. [Quy tắc nấu ăn của đầu bếp](#5-quy-tắc-nấu-ăn-của-đầu-bếp)
6. [Thao tác nhanh và phím tắt](#6-thao-tác-nhanh-và-phím-tắt)
7. [Cách hoạt động bên trong](#7-cách-hoạt-động-bên-trong)
8. [Cấu trúc thư mục](#8-cấu-trúc-thư-mục)
9. [Xử lý sự cố thường gặp](#9-xử-lý-sự-cố-thường-gặp)
10. [Bản quyền](#10-bản-quyền)

---

## 1. Tính năng chính

- Đăng nhập trước khi vào ứng dụng, có nút đăng xuất ở góc trên bên phải.
- Mỗi đầu bếp là **một luồng Python thật** (`threading.Thread`), các luồng nấu song song.
- Chọn **1–10 đầu bếp** khi mở cửa nhà hàng.
- **Đầu bếp chỉ nấu khi có món được đặt**, chưa đặt thì đứng chờ, không tự nhận món.
- Đặt món qua **popup thực đơn** gồm 22 món Việt, chọn số lượng từng món (0–20 phần) và chỉ định đầu bếp, rồi thêm vào hàng đợi một lượt.
- Đặt **ngẫu nhiên** từ 1 đến 50 món, có thể giao cho một đầu bếp cụ thể hoặc cho hàng đợi chung.
- **Đổi tên** đầu bếp ngay trên thẻ.
- Bấm vào một đầu bếp để xem **bảng thống kê riêng** chia thành 3 tab.
- **Nhật ký thời gian** từng món (giờ bắt đầu, giờ kết thúc, thời gian nấu), mặc định hiện 20 món đầu và có nút mở rộng.
- **Thống kê cả bếp**: tổng số món, tổng thời gian nấu, thời gian thực tế, đầu bếp bận nhất, kèm danh sách món đã hoàn thành của từng đầu bếp.
- Mỗi món có **mã món** (M001, M002...) hiển thị ở hàng đợi, nhật ký và thống kê.
- Nút **Đóng cửa nhà hàng**: ngừng nhận món, chờ mọi đầu bếp nấu xong rồi kết thúc ca, kèm thông báo hoàn tất.
- Nút **Xuất nhật ký (.txt)** để tải về tệp `restaurant_log.txt`.
- **Kiểm tra dữ liệu nhập**: nhập sai số đầu bếp hoặc số món ngẫu nhiên sẽ hiện dòng báo lỗi.
- Giao diện tự đổi **sáng / tối** theo cài đặt hệ thống, dùng được trên máy tính và điện thoại.
- Hiệu ứng mượt cho popup, màn hình đăng nhập và thẻ đầu bếp (tự tắt nếu hệ điều hành bật chế độ giảm chuyển động).

---

## 2. Cách chạy ứng dụng

Ứng dụng gồm **máy chủ Python** (`app.py`, xử lý việc nấu ăn bằng luồng thật) và **giao diện web** (`index.html`, `style.css`, `script.js`) mở trong trình duyệt. Bạn phải **bật máy chủ trước**, sau đó mới vào trang web. **Không mở được bằng cách nhấp đúp vào `index.html`.**

### 2.1. Chuẩn bị (chỉ làm một lần)

1. **Cài Python 3.9 trở lên** từ https://www.python.org/downloads/. Ở màn hình đầu tiên của trình cài đặt, **tick vào ô "Add python.exe to PATH"** rồi bấm Install Now.
2. **Đóng hẳn rồi mở lại** PowerShell (hoặc VS Code) để PATH mới có hiệu lực, sau đó kiểm tra:

   ```
   python --version
   ```

   Hiện số phiên bản (ví dụ `Python 3.12.x`) là được. Nếu máy báo không tìm thấy `python`, thử `py --version` và dùng `py` thay cho `python` ở mọi lệnh bên dưới (trên macOS/Linux dùng `python3`).
3. Đặt các file sau vào **cùng một thư mục**:
   - `app.py`
   - `requirements.txt`
   - `index.html`
   - `style.css`
   - `script.js`
   - `anh-bia.jpg` (ảnh bìa nhà hàng, kích thước khuyến nghị 2048 × 939)
4. Mở PowerShell **trong thư mục đó**. Cách nhanh: mở thư mục trong File Explorer, bấm vào thanh địa chỉ, gõ `powershell` rồi nhấn Enter. Hoặc dùng lệnh `cd` (đường dẫn có khoảng trắng phải đặt trong dấu ngoặc kép):

   ```
   cd "c:\Visual Studio\Python projects\nha-hang"
   ```
5. Cài thư viện Flask:

   ```
   python -m pip install -r requirements.txt
   ```

### 2.2. Chạy ứng dụng (mỗi lần dùng)

1. Trong thư mục dự án, chạy:

   ```
   python app.py
   ```

2. Khi cửa sổ hiện dòng `Quản lý nhà hàng: mở trình duyệt và vào http://127.0.0.1:5000`, mở trình duyệt (Chrome, Edge, Firefox, Safari bản mới) và vào địa chỉ **http://127.0.0.1:5000**.
3. Đăng nhập (xem [mục 3](#3-đăng-nhập-và-đăng-xuất)) rồi sử dụng như bình thường.
4. **Giữ nguyên cửa sổ dòng lệnh** trong lúc dùng. Cửa sổ này in ra các thông báo nấu ăn theo thời gian thực, ví dụ "Đầu bếp 1 đang nấu món Phở bò trong 3 giây...", "Đầu bếp 1 đã hoàn thành món Phở bò!" và "Tất cả các món ăn đã được chế biến xong!".
5. Muốn dừng ứng dụng: bấm **Ctrl + C** trong cửa sổ dòng lệnh. Lần sau chỉ cần làm lại bước 1 và 2, không cần cài lại gì.

> Đơn hàng, nhật ký và thống kê nằm trong bộ nhớ của máy chủ nên **tắt `app.py` là mất**. Riêng tệp `restaurant_log.txt` được tạo trong thư mục dự án và **ghi đè mỗi lần bấm "Mở cửa nhà hàng"**. Muốn giữ nhật ký của ca cũ thì đổi tên hoặc sao chép tệp trước khi mở ca mới.

### 2.3. Chạy bằng VS Code

1. Mở thư mục dự án bằng **File → Open Folder**.
2. Vào **Terminal → New Terminal** (cửa sổ dòng lệnh sẽ tự mở đúng thư mục), rồi làm các bước ở 2.1 (bước 5) và 2.2.
3. Hoặc cài extension **Python** của Microsoft, mở `app.py` rồi bấm nút ▶ **Run Python File** ở góc trên bên phải.

### 2.4. Đổi cổng nếu cổng 5000 đang bận

Cổng mặc định là 5000. Nếu bị trùng với chương trình khác, đặt biến `PORT` trước khi chạy rồi vào đúng địa chỉ mới:

```
# PowerShell
$env:PORT=5001; python app.py

# Command Prompt (cmd)
set PORT=5001 && python app.py

# macOS / Linux
PORT=5001 python3 app.py
```

Sau đó vào **http://127.0.0.1:5001**.

---

## 3. Đăng nhập và đăng xuất

### Đăng nhập

Khi mở trang, bạn sẽ thấy màn hình **Quản lý nhà hàng**. Nhập:

| Trường | Giá trị |
|---|---|
| Tên đăng nhập | `admin` |
| Mật khẩu | `admin` |

- Bấm **Hiện** cạnh ô mật khẩu để xem mật khẩu đang gõ, bấm **Ẩn** để giấu lại.
- Nhấn **Enter** hoặc bấm **Đăng nhập** để vào.
- Nhập sai thì hiện dòng báo đỏ "Sai tên đăng nhập hoặc mật khẩu", ô mật khẩu được xóa và khung đăng nhập lắc nhẹ. Dòng báo lỗi tự biến mất khi bạn gõ lại.
- Tài khoản được **máy chủ kiểm tra**. Tải lại trang (F5) **không** phải đăng nhập lại. Đóng trình duyệt hoặc tắt rồi bật lại `app.py` thì phải đăng nhập lại.

### Đăng xuất

Bấm nút **Đăng xuất** ở góc trên bên phải của trang.

- Nếu nhà hàng **đang mở cửa**, một popup xác nhận hiện ra. Chọn **Đăng xuất** để dừng phiên hiện tại (đơn, nhật ký, thống kê sẽ bị xóa) và quay về màn hình đăng nhập, hoặc chọn **Hủy** để ở lại.
- Nếu chưa bấm "Mở cửa nhà hàng" thì đăng xuất ngay, không hỏi.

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
5. Bấm **Thêm vào hàng đợi** để thêm tất cả món đã chọn **một lượt**. Popup tự đóng và các món xuất hiện trong hàng đợi.

Các nút khác trong popup:

| Nút | Tác dụng |
|---|---|
| **Bỏ chọn hết** | Đưa số lượng của mọi món về 0 |
| **Đóng** | Đóng popup, các số lượng đã chọn vẫn được giữ lại để lần sau đặt tiếp |

Mỗi phần món được gán **thời gian nấu ngẫu nhiên từ 1 đến 5 giây**.

### Bước 3: Đặt món ngẫu nhiên

Trong khung **Đặt món**, ở hàng thứ hai:

1. Nhập **Số món ngẫu nhiên** (số nguyên từ 1 đến 50, mặc định 15, nhập sai sẽ hiện dòng báo lỗi). Nếu nhập hơn 22 thì tên món sẽ lặp lại.
2. Chọn **Giao cho** hàng đợi chung hoặc một đầu bếp cụ thể.
3. Bấm **Đặt ngẫu nhiên**.

Mỗi lần bấm là một đợt món mới, thêm tiếp vào phía sau các món đang chờ.

### Bước 4: Theo dõi khu bếp

Mỗi đầu bếp có một thẻ trong khu **Khu bếp**, gồm:

- **Tên đầu bếp** (có thể sửa, xem Bước 5).
- **Dòng trạng thái**: "đang nấu món … trong … giây..." hoặc "đã hoàn thành món …!" hoặc "Đang chờ khách đặt món...".
- **Thanh tiến độ** chạy theo thời gian nấu của món hiện tại.
- **Bộ đếm**: số món đã nấu và tổng thời gian nấu của đầu bếp đó.
- **Danh sách món đang chờ riêng** của đầu bếp (các viên nhỏ ghi tên món và số giây).

Khu **Hàng đợi chung** phía trên hiển thị các món chưa có đầu bếp nhận. Món nào được nhận thì biến mất khỏi danh sách.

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

**Nhật ký thời gian từng món** ghi lại mỗi món theo thứ tự bắt đầu nấu, gồm số thứ tự, mã món, tên món, đầu bếp, giờ bắt đầu, giờ kết thúc và thời gian nấu (giây).

- Bấm **Xuất nhật ký (.txt)** ở góc trên bên phải khung nhật ký để tải về tệp `restaurant_log.txt` gồm các món đã nấu xong. Nút này mờ cho đến khi có ít nhất một món hoàn thành. Máy chủ cũng tự ghi từng món hoàn thành vào cùng tệp này trong thư mục dự án (xem lưu ý ở [mục 2.2](#22-chạy-ứng-dụng-mỗi-lần-dùng)).

- Mặc định bảng chỉ hiện **20 món đầu**. Khi có nhiều hơn 20 món, cuối bảng có dòng **"… còn N món nữa"** cho biết danh sách chưa hiện hết.
- Dưới bảng, bên trái là dòng "Đang hiển thị 20/N món", bên phải là nút **Mở rộng toàn bộ (N món)**. Bấm vào để hiện toàn bộ nhật ký, nút đổi thành **Thu nhỏ** để quay về 20 món đầu.

**Thống kê cả bếp** gồm bảng số món, tổng thời gian nấu và danh sách các món đã hoàn thành của từng đầu bếp, cùng các dòng tổng kết:

- **Tổng số món đã nấu**
- **Tổng thời gian nấu cộng dồn**: cộng thời gian nấu của mọi đầu bếp.
- **Thời gian thực tế**: từ lúc món đầu tiên bắt đầu đến lúc món vừa nấu xong.
- **Đầu bếp bận nhất**: đầu bếp có tổng thời gian nấu cao nhất (nếu nhiều người bằng nhau thì hiện tất cả).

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
| **Enter** ở màn hình đăng nhập | Đăng nhập |
| **Esc** | Đóng popup thực đơn, popup "Làm lại" hoặc popup "Đăng xuất" đang mở |
| Bấm vào **vùng tối** bên ngoài popup | Đóng popup đó |
| Bấm vào **thẻ đầu bếp** | Mở bảng thống kê riêng |
| Bấm vào **ô tên** trên thẻ | Sửa tên đầu bếp |

> Màn hình đăng nhập không đóng được bằng Esc hay bấm ra ngoài, bạn phải đăng nhập để vào ứng dụng.

---

## 7. Cách hoạt động bên trong

Ứng dụng mô phỏng bài toán **nhiều đầu bếp (luồng) cùng lấy món từ hàng đợi** (mô hình producer–consumer) bằng đúng các thư viện của đề, tất cả nằm trong `app.py`:

| Yêu cầu của đề | Cách thực hiện |
|---|---|
| Mỗi đầu bếp là một luồng | `threading.Thread`, mỗi đầu bếp một luồng, tất cả được `start()` cùng lúc |
| Hàng đợi món ăn | `queue.Queue` (FIFO): một hàng đợi chung và một hàng đợi riêng cho mỗi đầu bếp |
| Mỗi món chỉ được lấy một lần | `get_nowait()` của `queue.Queue` lấy hẳn món ra khỏi hàng đợi, an toàn giữa các luồng |
| Mô phỏng nấu | `time.sleep()` với thời gian ngẫu nhiên 1–5 giây, **không giữ khóa** trong lúc ngủ |
| Bảo vệ dữ liệu dùng chung | `threading.Lock()` bảo vệ thống kê, nhật ký và các bộ đếm |
| Chờ đầu bếp xong việc | `join()` của từng luồng, chạy khi bấm **Đóng cửa nhà hàng** |
| Nhật ký | Ghi vào `restaurant_log.txt` (mỗi món hoàn thành thêm một dòng) và hiển thị trên giao diện |
| Thông báo | In ra cửa sổ dòng lệnh: "Đầu bếp X đang nấu món Y trong Z giây...", "Đầu bếp X đã hoàn thành món Y!", "Tất cả các món ăn đã được chế biến xong!" |

Đầu bếp rảnh không chạy vòng lặp bận mà "ngủ" trên `threading.Condition` cho đến khi có món mới hoặc nhà hàng đóng cửa.

**Giao diện web** chỉ hiển thị và gửi lệnh. Trình duyệt hỏi máy chủ trạng thái khoảng 3 lần mỗi giây (`/api/state`) rồi vẽ lại thẻ đầu bếp, hàng đợi, nhật ký và thống kê. Mọi tính toán nằm ở Python, và tài khoản đăng nhập cũng được kiểm tra ở máy chủ.

---

## 8. Cấu trúc thư mục

```
nha-hang/
├── app.py              # Máy chủ Flask + toàn bộ logic nấu ăn bằng Python (luồng, hàng đợi, khóa)
├── requirements.txt    # Thư viện cần cài (Flask)
├── index.html          # Cấu trúc trang: đăng nhập, các khung, các popup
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
| `python` báo "Python was not found" hoặc "không nhận ra lệnh python" | Chưa cài Python hoặc chưa tick "Add python.exe to PATH". Cài lại và tick ô này, mở lại PowerShell, hoặc thử `py app.py`. Nếu vẫn báo lỗi, vào **Settings → Apps → Advanced app settings → App execution aliases** và tắt hai mục `python.exe`, `python3.exe`. |
| `ModuleNotFoundError: No module named 'flask'` | Chưa cài thư viện. Chạy `python -m pip install -r requirements.txt` trong thư mục dự án. |
| `pip` không được nhận ra | Dùng `python -m pip install -r requirements.txt` thay cho `pip install ...`. |
| `Address already in use` hoặc cổng 5000 đang bận | Đóng cửa sổ `app.py` cũ, hoặc đổi cổng như ở [mục 2.4](#24-đổi-cổng-nếu-cổng-5000-đang-bận). |
| Trình duyệt báo không kết nối được, hoặc hiện "Không kết nối được máy chủ" | `app.py` chưa chạy hoặc đã bị tắt. Mở lại cửa sổ dòng lệnh và chạy `python app.py`. Không mở `index.html` bằng cách nhấp đúp. |
| Đang dùng thì bị đưa về màn hình đăng nhập | Máy chủ vừa được khởi động lại nên phiên đăng nhập cũ không còn hiệu lực. Đăng nhập lại. |
| Không thấy tệp `restaurant_log.txt` | Tệp nằm cùng thư mục với `app.py` và được tạo khi bấm "Mở cửa nhà hàng". |
| Không thấy ảnh bìa, chỉ hiện khung trống hoặc chữ "Ảnh bìa nhà hàng" | Kiểm tra file ảnh có tên đúng `anh-bia.jpg` và nằm cùng thư mục với `index.html`. Nếu dùng tên hoặc định dạng khác (`.png`, `.webp`), sửa lại thuộc tính `src` của thẻ `<img class="cover">` trong `index.html`. |
| Trang trắng hoặc không có kiểu dáng | Kiểm tra `style.css`, `script.js` và `index.html` nằm cùng thư mục với `app.py` và đúng tên file. Chỉ ba file này và `anh-bia.jpg` được máy chủ phục vụ. |
| Nhập đúng `admin` / `admin` vẫn không vào được | Kiểm tra bàn phím không bật Caps Lock, tên đăng nhập và mật khẩu viết thường, không có khoảng trắng ở đầu hoặc cuối mật khẩu. |
| Cứ tải lại trang là phải đăng nhập lại | Trình duyệt đang chặn cookie (chế độ riêng tư hoặc chặn dữ liệu trang web) nên không giữ được phiên đăng nhập. Hãy cho phép cookie với địa chỉ `127.0.0.1`. |
| Đặt món rồi mà đầu bếp không nấu | Kiểm tra đã bấm **Mở cửa nhà hàng**. Nếu giao món cho một đầu bếp cụ thể thì chỉ đầu bếp đó nấu các món này. |
| Bấm "Thêm vào hàng đợi" không được | Nút bị khóa khi chưa chọn món nào. Hãy tăng số lượng của ít nhất một món lên trên 0. |
| Nút **Xuất nhật ký (.txt)** bị mờ | Chưa có món nào nấu xong. Khi có ít nhất một món hoàn thành, nút sẽ sáng lên. |
| Chữ tiếng Việt bị lỗi font | Lưu các file ở dạng mã hóa **UTF-8** (trong VS Code: góc dưới bên phải chọn "UTF-8"). |

---

## 10. Bản quyền

© 2026 Nguyễn Văn Vịnh · GitHub

> **Lưu ý về đăng nhập:** tài khoản `admin` / `admin` được kiểm tra ở máy chủ (`app.py`) nên không còn nằm trong mã chạy trên trình duyệt. Tuy vậy đây vẫn là mật khẩu đơn giản, viết sẵn trong mã nguồn và chạy qua kết nối không mã hóa, nên **chỉ dùng cho bài tập hoặc demo trên máy của bạn**.
