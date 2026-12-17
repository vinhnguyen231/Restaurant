# 🍜 Quản lý nhà hàng Thuỷ Tạ – Hồ Hoàn Kiếm

Ứng dụng web mô phỏng một nhà hàng có **nhiều đầu bếp cùng nấu song song**. Bạn đóng vai quản lý: mở cửa nhà hàng, đặt món cho từng đầu bếp (hoặc cho hàng đợi chung), theo dõi tiến độ nấu theo thời gian thực, xem nhật ký giờ nấu và thống kê.

Ứng dụng viết bằng HTML, CSS và JavaScript thuần, **không cần cài đặt gì** và không cần kết nối mạng.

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
- Chọn **1–10 đầu bếp** khi mở cửa nhà hàng.
- **Đầu bếp chỉ nấu khi có món được đặt**, chưa đặt thì đứng chờ, không tự nhận món.
- Đặt món qua **popup thực đơn** gồm 22 món Việt, chọn số lượng từng món (0–20 phần) và chỉ định đầu bếp, rồi thêm vào hàng đợi một lượt.
- Đặt **ngẫu nhiên** từ 1 đến 50 món, có thể giao cho một đầu bếp cụ thể hoặc cho hàng đợi chung.
- **Đổi tên** đầu bếp ngay trên thẻ.
- Bấm vào một đầu bếp để xem **bảng thống kê riêng** chia thành 3 tab.
- **Nhật ký thời gian** từng món (giờ bắt đầu, giờ kết thúc, thời gian nấu), mặc định hiện 20 món đầu và có nút mở rộng.
- **Thống kê cả bếp**: tổng số món, tổng thời gian nấu, thời gian thực tế, đầu bếp bận nhất.
- Giao diện tự đổi **sáng / tối** theo cài đặt hệ thống, dùng được trên máy tính và điện thoại.
- Hiệu ứng mượt cho popup, màn hình đăng nhập và thẻ đầu bếp (tự tắt nếu hệ điều hành bật chế độ giảm chuyển động).

---

## 2. Cách chạy ứng dụng

1. Đặt **4 thứ** sau vào cùng một thư mục:
   - `index.html`
   - `style.css`
   - `script.js`
   - `anh-bia.jpg` (ảnh bìa nhà hàng, kích thước khuyến nghị 2048 × 939)
2. Nhấp đúp vào `index.html` để mở bằng trình duyệt (Chrome, Edge, Firefox, Safari bản mới).

> **Dùng VS Code:** có thể cài extension **Live Server**, bấm chuột phải vào `index.html` rồi chọn **Open with Live Server**. Trang sẽ tự tải lại mỗi khi bạn sửa code.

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
- Tải lại trang (F5) **không** phải đăng nhập lại. Đóng tab hoặc đóng trình duyệt thì phải đăng nhập lại.

### Đăng xuất

Bấm nút **Đăng xuất** ở góc trên bên phải của trang.

- Nếu nhà hàng **đang mở cửa**, một popup xác nhận hiện ra. Chọn **Đăng xuất** để dừng phiên hiện tại (đơn, nhật ký, thống kê sẽ bị xóa) và quay về màn hình đăng nhập, hoặc chọn **Hủy** để ở lại.
- Nếu chưa bấm "Mở cửa nhà hàng" thì đăng xuất ngay, không hỏi.

---

## 4. Hướng dẫn sử dụng từng bước

### Bước 1: Mở cửa nhà hàng

1. Ở khung đầu trang, nhập **Số đầu bếp** (từ 1 đến 10, mặc định 3).
2. Bấm **Mở cửa nhà hàng**.

Các khung mới hiện ra: Đặt món, Hàng đợi chung, Khu bếp, Nhật ký và Thống kê. Lúc này các đầu bếp đã sẵn sàng nhưng **chưa nấu gì** vì chưa có món nào được đặt.

> Sau khi mở cửa, ô "Số đầu bếp" bị khóa. Muốn đổi số đầu bếp, bấm **Làm lại** (xem [Bước 8](#bước-8-làm-lại-từ-đầu)).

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

1. Nhập **Số món ngẫu nhiên** (từ 1 đến 50, mặc định 15). Nếu nhập hơn 22 thì tên món sẽ lặp lại.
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
| **Món đã nấu** | Danh sách từng món gồm số thứ tự, tên món, giờ bắt đầu, giờ kết thúc, thời gian nấu |
| **Theo món** | Gộp theo tên món: số phần đã nấu và tổng thời gian, sắp xếp từ món nấu nhiều nhất |

Bảng tự cập nhật mỗi khi đầu bếp nấu xong một món. Bấm **Đóng** để ẩn khung này. Bấm vào thẻ đầu bếp khác để chuyển sang đầu bếp đó.

### Bước 7: Đọc nhật ký và thống kê cả bếp

**Nhật ký thời gian từng món** ghi lại mỗi món theo thứ tự bắt đầu nấu, gồm số thứ tự, tên món, đầu bếp, giờ bắt đầu, giờ kết thúc và thời gian nấu (giây).

- Mặc định bảng chỉ hiện **20 món đầu**. Khi có nhiều hơn 20 món, cuối bảng có dòng **"… còn N món nữa"** cho biết danh sách chưa hiện hết.
- Dưới bảng, bên trái là dòng "Đang hiển thị 20/N món", bên phải là nút **Mở rộng toàn bộ (N món)**. Bấm vào để hiện toàn bộ nhật ký, nút đổi thành **Thu nhỏ** để quay về 20 món đầu.

**Thống kê cả bếp** gồm bảng số món và tổng thời gian nấu của từng đầu bếp, cùng các dòng tổng kết:

- **Tổng số món đã nấu**
- **Tổng thời gian nấu cộng dồn**: cộng thời gian nấu của mọi đầu bếp.
- **Thời gian thực tế**: từ lúc món đầu tiên bắt đầu đến lúc món vừa nấu xong.
- **Đầu bếp bận nhất**: đầu bếp có tổng thời gian nấu cao nhất (nếu nhiều người bằng nhau thì hiện tất cả).

### Bước 8: Làm lại từ đầu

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

Ứng dụng mô phỏng bài toán **nhiều đầu bếp (luồng) cùng lấy món từ một hàng đợi** (mô hình producer–consumer):

- Mỗi đầu bếp là một hàm `async` chạy xen kẽ nhau. JavaScript trên trình duyệt chạy trên **một luồng**, nên đây là xử lý song song theo kiểu bất đồng bộ chứ không phải đa luồng thật.
- Thời gian nấu được mô phỏng bằng `setTimeout` (tương đương `time.sleep` trong Python).
- Việc **lấy món khỏi hàng đợi** và **cập nhật thống kê** đều đi qua một **Mutex** tự viết, có vai trò giống `threading.Lock()` của Python, để mỗi lần chỉ một tác vụ được thao tác trên dữ liệu dùng chung.
- Đầu bếp chờ món mới bằng cách "ngủ" cho đến khi có đơn được đặt, nên không tốn tài nguyên chạy vòng lặp liên tục.

---

## 8. Cấu trúc thư mục

```
nha-hang/
├── index.html   # Cấu trúc trang: đăng nhập, các khung, các popup
├── style.css    # Giao diện sáng/tối, bố cục, hiệu ứng
├── script.js    # Toàn bộ logic: đăng nhập, đặt món, đầu bếp, thống kê
├── anh-bia.jpg  # Ảnh bìa nhà hàng (bạn tự thêm)
└── README.md    # Tài liệu này
```

---

## 9. Xử lý sự cố thường gặp

| Vấn đề | Cách xử lý |
|---|---|
| Không thấy ảnh bìa, chỉ hiện khung trống hoặc chữ "Ảnh bìa nhà hàng" | Kiểm tra file ảnh có tên đúng `anh-bia.jpg` và nằm cùng thư mục với `index.html`. Nếu dùng tên hoặc định dạng khác (`.png`, `.webp`), sửa lại thuộc tính `src` của thẻ `<img class="cover">` trong `index.html`. |
| Trang trắng hoặc không có kiểu dáng | Kiểm tra `style.css` và `script.js` nằm cùng thư mục với `index.html` và đúng tên file. |
| Nhập đúng `admin` / `admin` vẫn không vào được | Kiểm tra bàn phím không bật Caps Lock, tên đăng nhập và mật khẩu viết thường, không có khoảng trắng ở đầu hoặc cuối mật khẩu. |
| Cứ tải lại trang là phải đăng nhập lại | Trình duyệt đang chặn bộ nhớ phiên (chế độ riêng tư hoặc chặn dữ liệu trang web). Ứng dụng vẫn dùng được, chỉ là không nhớ đăng nhập. |
| Đặt món rồi mà đầu bếp không nấu | Kiểm tra đã bấm **Mở cửa nhà hàng**. Nếu giao món cho một đầu bếp cụ thể thì chỉ đầu bếp đó nấu các món này. |
| Bấm "Thêm vào hàng đợi" không được | Nút bị khóa khi chưa chọn món nào. Hãy tăng số lượng của ít nhất một món lên trên 0. |
| Chữ tiếng Việt bị lỗi font | Lưu các file ở dạng mã hóa **UTF-8** (trong VS Code: góc dưới bên phải chọn "UTF-8"). |

---

## 10. Bản quyền

© 2026 Nguyễn Văn Vịnh · GitHub

> **Lưu ý về đăng nhập:** tài khoản `admin` / `admin` chỉ là rào chắn ở giao diện, được kiểm tra ngay trong `script.js`. Ai mở mã nguồn cũng đọc được nên **không phải cơ chế bảo mật thật**. Chỉ dùng cho bài tập hoặc demo.
