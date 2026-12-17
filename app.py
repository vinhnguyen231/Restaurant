"""
Quản lý nhà hàng Thuỷ Tạ – Hồ Hoàn Kiếm: máy chủ Python.

Toàn bộ logic nấu ăn dùng đúng các thư viện của đề bài:
  - threading.Thread : mỗi đầu bếp là một luồng
  - queue.Queue      : hàng đợi món ăn (FIFO)
  - time.sleep       : mô phỏng thời gian nấu
  - threading.Lock   : bảo vệ thống kê / nhật ký dùng chung
  - Thread.join      : chờ tất cả đầu bếp xong việc khi đóng cửa
Giao diện web (index.html, style.css, script.js) gọi máy chủ này qua các API JSON.

Chạy:  python app.py   rồi mở trình duyệt tại  http://127.0.0.1:5000
"""

import hmac
import itertools
import os
import queue
import random
import sys
import threading
import time
from datetime import datetime
from functools import wraps

from flask import Flask, abort, jsonify, request, send_from_directory, session

BASE = os.path.dirname(os.path.abspath(__file__))
LOG_FILE = os.path.join(BASE, "restaurant_log.txt")
TAI_KHOAN = ("admin", "admin")  # (tên đăng nhập, mật khẩu)
FILE_TINH = {"style.css", "script.js", "anh-bia.jpg"}
TIEU_DE_LOG = "Mã | Tên món | Đầu bếp | Bắt đầu | Kết thúc | Thời gian nấu (giây)"
TEN_MON = [
    "Phở bò", "Bún chả", "Chả cá Lã Vọng", "Bún đậu mắm tôm", "Nem rán",
    "Bún thang", "Bún ốc", "Bánh cuốn", "Xôi xéo", "Miến lươn", "Cá kho tộ",
    "Thịt kho tàu", "Canh chua cá lóc", "Gà luộc", "Rau muống xào tỏi",
    "Bánh tôm Hồ Tây", "Bún riêu cua", "Bánh mì pate", "Giò chả",
    "Cơm rang dưa bò", "Bò lúc lắc", "Gỏi cuốn",
]

app = Flask(__name__)
app.secret_key = os.urandom(24)  # đổi mỗi lần khởi động máy chủ, nên phiên cũ hết hiệu lực
app.json.ensure_ascii = False

_phien_ban = itertools.count(1)  # số tăng dần: giúp trình duyệt biết khi nào dữ liệu thay đổi
khoa_in = threading.Lock()       # khóa riêng cho việc in, tránh các luồng in lẫn dòng


def noi(thong_bao):
    """In một dòng thông báo ra cửa sổ dòng lệnh."""
    with khoa_in:
        try:
            print(f"[{datetime.now():%H:%M:%S}] {thong_bao}", flush=True)
        except Exception:
            pass


def gio(ts):
    return datetime.fromtimestamp(ts).strftime("%H:%M:%S.%f")[:-3]


def dong_log(b, ten_dau_bep):
    return f"{b['ma']} | {b['ten']} | {ten_dau_bep} | {gio(b['bd'])} | {gio(b['kt'])} | {b['d']:.2f}"


def so_nguyen(v, thap, cao):
    """Trả về số nguyên trong [thap, cao], hoặc None nếu dữ liệu không hợp lệ."""
    s = str(v).strip()
    return int(s) if s.isascii() and s.isdigit() and thap <= int(s) <= cao else None


class NhaHang:
    """Một ca làm việc: các đầu bếp (luồng), hàng đợi, thống kê và nhật ký."""

    def __init__(self, so_dau_bep):
        ds = range(1, so_dau_bep + 1)
        self.khoa = threading.Lock()                 # bảo vệ MỌI dữ liệu dùng chung bên dưới
        self.chuong = threading.Condition()          # "chuông" báo có món mới / đóng cửa
        self.chung = queue.Queue()                   # hàng đợi chung (FIFO)
        self.rieng = {i: queue.Queue() for i in ds}  # hàng đợi riêng của từng đầu bếp
        self.ten = {i: f"Đầu bếp {i}" for i in ds}
        self.tk = {i: {"so": 0, "tg": 0.0} for i in ds}  # thống kê: số món, tổng thời gian nấu
        self.dang_nau = {i: None for i in ds}        # món mỗi đầu bếp đang nấu
        self.cuoi = {i: None for i in ds}            # món vừa hoàn thành gần nhất
        self.ket_thuc = {i: False for i in ds}       # đầu bếp đã kết thúc ca (khi đóng cửa)
        self.nhat_ky = []                            # nhật ký: mỗi món một bản ghi
        self.ma_cuoi = 0                             # bộ đếm mã món
        self.so_thu_tu = 0                           # số thứ tự bắt đầu nấu
        self.dang_ban = 0                            # số đầu bếp đang cầm một món
        self.t0 = self.t1 = None                     # món đầu bắt đầu / món cuối kết thúc
        self.dong = False                            # đang đóng cửa: không nhận món mới
        self.da_dong = False                         # tất cả đầu bếp đã join xong
        self.dung = False                            # bị hủy (Làm lại / Đăng xuất)
        self.da_bao = False                          # đã thông báo "tất cả món đã xong"
        self.pb = next(_phien_ban)
        try:
            with open(LOG_FILE, "w", encoding="utf-8-sig") as f:
                f.write(TIEU_DE_LOG + "\n")
        except OSError:
            pass
        self.luong = [
            threading.Thread(target=self.dau_bep, args=(i,), name=f"DauBep-{i}", daemon=True)
            for i in ds
        ]
        for t in self.luong:  # khởi động tất cả các luồng cùng lúc
            t.start()

    # ---------- đặt món ----------
    def dat_mon(self, ten, den, so_phan=1):
        """Đặt so_phan phần vào hàng đợi chung (den = 0) hoặc hàng riêng của đầu bếp `den`."""
        with self.khoa:
            if self.dong or self.dung:
                return False
            hang = self.chung if den == 0 else self.rieng[den]
            for _ in range(so_phan):
                self.ma_cuoi += 1
                hang.put({"ma": f"M{self.ma_cuoi:03d}", "ten": ten, "s": random.randint(1, 5)})
            self.da_bao = False
            self.pb = next(_phien_ban)
        with self.chuong:
            self.chuong.notify_all()  # đánh thức các đầu bếp đang chờ
        return True

    def doi_ten(self, i, ten):
        with self.khoa:
            self.ten[i] = ten or f"Đầu bếp {i}"
            self.pb = next(_phien_ban)

    # ---------- luồng đầu bếp ----------
    def lay_mon(self, i):
        """Lấy món tiếp theo (hàng riêng trước, rồi hàng chung); chưa có thì chờ.
        Trả về (món, bản ghi nhật ký), hoặc None khi đầu bếp cần kết thúc ca."""
        with self.chuong:
            while not self.dung:
                with self.khoa:
                    for hang in (self.rieng[i], self.chung):
                        try:
                            mon = hang.get_nowait()  # mỗi món chỉ được lấy đúng một lần
                        except queue.Empty:
                            continue
                        bd = time.time()
                        self.dang_ban += 1
                        self.so_thu_tu += 1
                        ban_ghi = {"no": self.so_thu_tu, "ma": mon["ma"], "ten": mon["ten"],
                                   "cb": i, "s": mon["s"], "bd": bd, "kt": None, "d": None}
                        self.nhat_ky.append(ban_ghi)
                        self.dang_nau[i] = {"ma": mon["ma"], "ten": mon["ten"], "s": mon["s"], "bd": bd}
                        if self.t0 is None:
                            self.t0 = bd
                        self.pb = next(_phien_ban)
                        return mon, ban_ghi
                if self.dong:  # hết việc và đã đóng cửa
                    return None
                self.chuong.wait(timeout=0.5)
        return None

    def dau_bep(self, i):
        """Luồng của một đầu bếp: lấy món -> nấu -> báo xong -> lấy món tiếp, đến khi hết việc."""
        while True:
            lay = self.lay_mon(i)
            if lay is None:
                break
            mon, ban_ghi = lay
            noi(f"Đầu bếp {i} đang nấu món {mon['ten']} trong {mon['s']} giây...")
            t = time.perf_counter()
            time.sleep(mon["s"])  # mô phỏng nấu: KHÔNG giữ khóa nào trong lúc ngủ
            d = time.perf_counter() - t
            kt = time.time()
            noi(f"Đầu bếp {i} đã hoàn thành món {mon['ten']}!")
            with self.khoa:  # cập nhật dữ liệu dùng chung dưới khóa
                if self.dung:
                    return
                ban_ghi["kt"], ban_ghi["d"] = kt, d
                self.tk[i]["so"] += 1
                self.tk[i]["tg"] += d
                self.cuoi[i] = {"ma": mon["ma"], "ten": mon["ten"]}
                self.dang_nau[i] = None
                self.dang_ban -= 1
                self.t1 = kt
                self.pb = next(_phien_ban)
                try:
                    with open(LOG_FILE, "a", encoding="utf-8") as f:
                        f.write(dong_log(ban_ghi, self.ten[i]) + "\n")
                except OSError:
                    pass
                bao = self.dang_ban == 0 and self._dang_cho() == 0 and not self.dong and not self.da_bao
                if bao:
                    self.da_bao = True
            if bao:
                noi("Tất cả các món ăn đã được chế biến xong!")
                self.in_thong_ke()
        with self.khoa:
            if self.dung:
                return
            self.ket_thuc[i] = True
            self.pb = next(_phien_ban)
        noi(f"Đầu bếp {i} đã hết việc, kết thúc ca.")

    def _dang_cho(self):
        """Số món còn nằm trong các hàng đợi (gọi khi đang giữ self.khoa)."""
        return self.chung.qsize() + sum(q.qsize() for q in self.rieng.values())

    # ---------- đóng cửa / dừng ----------
    def dong_cua(self):
        """Ngừng nhận món; các đầu bếp nấu nốt rồi kết thúc, một luồng riêng join() chờ tất cả."""
        with self.khoa:
            if self.dong or self.dung:
                return False
            self.dong = True
            self.pb = next(_phien_ban)
        with self.chuong:
            self.chuong.notify_all()
        threading.Thread(target=self._cho_ket_thuc, daemon=True).start()
        return True

    def _cho_ket_thuc(self):
        for t in self.luong:
            t.join()  # join(): chờ từng đầu bếp xong việc
        with self.khoa:
            if self.dung:
                return
            self.da_dong = True
            self.pb = next(_phien_ban)
        noi("Tất cả các món ăn đã được chế biến xong!")
        self.in_thong_ke()

    def dung_lai(self):
        """Hủy ca làm việc (Làm lại / Đăng xuất); các luồng tự thoát."""
        with self.khoa:
            self.dung = True
        with self.chuong:
            self.chuong.notify_all()

    # ---------- thống kê ----------
    def in_thong_ke(self):
        with self.khoa:
            dong = [
                (self.ten[i], v["so"], v["tg"],
                 [f"{b['ten']} ({b['ma']})" for b in self.nhat_ky if b["cb"] == i and b["kt"]])
                for i, v in self.tk.items()
            ]
        noi("THỐNG KÊ THEO ĐẦU BẾP")
        for ten, so, tg, ds in dong:
            noi(f"  {ten}: {so} món | tổng thời gian nấu {tg:.2f} giây | {', '.join(ds) or '-'}")

    def chup(self):
        """Ảnh chụp trạng thái để gửi cho trình duyệt."""
        with self.khoa:
            tong = sum(v["so"] for v in self.tk.values())
            cho = self._dang_cho()
            return {
                "open": True, "ver": self.pb, "now": time.time(),
                "closing": self.dong, "closed": self.da_dong,
                "shared": [dict(m) for m in list(self.chung.queue)],
                "chefs": [
                    {"id": i, "name": self.ten[i], "so": self.tk[i]["so"], "tg": self.tk[i]["tg"],
                     "queue": [dict(m) for m in list(self.rieng[i].queue)],
                     "cur": self.dang_nau[i], "last": self.cuoi[i], "ended": self.ket_thuc[i]}
                    for i in sorted(self.ten)
                ],
                "log": [dict(b) for b in self.nhat_ky],
                "so": tong, "busy": self.dang_ban, "pending": cho,
                "t0": self.t0, "t1": self.t1,
                "all_done": self.da_dong or (tong > 0 and self.dang_ban == 0 and cho == 0),
            }

    def van_ban_log(self):
        with self.khoa:
            dong = [dong_log(b, self.ten[b["cb"]]) for b in self.nhat_ky if b["kt"]]
        return "\n".join([TIEU_DE_LOG] + dong + [f"Tổng số món: {len(dong)}"]) + "\n"


nha_hang = None                    # nhà hàng đang mở cửa (None = chưa mở)
khoa_nha_hang = threading.Lock()   # bảo vệ biến nha_hang


def du_lieu():
    d = request.get_json(silent=True)
    return d if isinstance(d, dict) else {}


def can_dang_nhap(f):
    @wraps(f)
    def boc(*a, **k):
        if not session.get("ok"):
            return jsonify(error="Chưa đăng nhập."), 401
        return f(*a, **k)
    return boc


@app.after_request
def khong_nho_api(resp):
    if request.path.startswith("/api/"):
        resp.headers["Cache-Control"] = "no-store"
    return resp


# ---------- trang tĩnh ----------
@app.get("/")
def trang_chu():
    return send_from_directory(BASE, "index.html")


@app.get("/<name>")
def tep_tinh(name):
    if name in FILE_TINH:
        return send_from_directory(BASE, name)
    abort(404)


# ---------- đăng nhập ----------
@app.get("/api/me")
def toi_la_ai():
    return jsonify(login=bool(session.get("ok")))


@app.post("/api/login")
def dang_nhap():
    d = du_lieu()
    ten = str(d.get("username", "")).strip().encode("utf-8")
    mat_khau = str(d.get("password", "")).encode("utf-8")
    dung = hmac.compare_digest(ten, TAI_KHOAN[0].encode()) & hmac.compare_digest(mat_khau, TAI_KHOAN[1].encode())
    if not dung:
        return jsonify(error="Sai tên đăng nhập hoặc mật khẩu"), 401
    session["ok"] = True
    return jsonify(ok=True)


@app.post("/api/logout")
def dang_xuat():
    global nha_hang
    with khoa_nha_hang:
        r, nha_hang = nha_hang, None
    if r:
        r.dung_lai()
    session.clear()
    return jsonify(ok=True)


# ---------- nhà hàng ----------
@app.get("/api/state")
@can_dang_nhap
def trang_thai():
    r = nha_hang
    if r is None:
        return jsonify(open=False)
    if request.args.get("ver", type=int) == r.pb:
        return jsonify(open=True, same=True)
    return jsonify(r.chup())


@app.post("/api/open")
@can_dang_nhap
def mo_cua():
    global nha_hang
    n = so_nguyen(du_lieu().get("n"), 1, 10)
    if n is None:
        return jsonify(error="Số đầu bếp phải là số nguyên từ 1 đến 10."), 400
    with khoa_nha_hang:
        if nha_hang is not None:
            return jsonify(error="Nhà hàng đang mở cửa."), 409
        nha_hang = NhaHang(n)
    return jsonify(ok=True)


@app.post("/api/order")
@can_dang_nhap
def dat_mon():
    r, d = nha_hang, du_lieu()
    if r is None:
        return jsonify(error="Nhà hàng chưa mở cửa."), 409
    den = so_nguyen(d.get("to", 0), 0, len(r.ten))
    items = d.get("items")
    if den is None or not isinstance(items, list) or not 0 < len(items) <= len(TEN_MON):
        return jsonify(error="Đơn đặt món không hợp lệ."), 400
    don = []
    for it in items:
        ten = it.get("ten") if isinstance(it, dict) else None
        so = so_nguyen(it.get("qty"), 1, 20) if isinstance(it, dict) else None
        if ten not in TEN_MON or so is None:
            return jsonify(error="Món ăn hoặc số lượng (1–20) không hợp lệ."), 400
        don.append((ten, so))
    for ten, so in don:
        if not r.dat_mon(ten, den, so):
            return jsonify(error="Nhà hàng đã đóng cửa, không nhận thêm món."), 409
    return jsonify(ok=True)


@app.post("/api/random")
@can_dang_nhap
def dat_ngau_nhien():
    r, d = nha_hang, du_lieu()
    if r is None:
        return jsonify(error="Nhà hàng chưa mở cửa."), 409
    k = so_nguyen(d.get("count"), 1, 50)
    den = so_nguyen(d.get("to", 0), 0, len(r.ten))
    if k is None:
        return jsonify(error="Số món ngẫu nhiên phải là số nguyên từ 1 đến 50."), 400
    if den is None:
        return jsonify(error="Nơi nhận món không hợp lệ."), 400
    ds = []
    while len(ds) < k:
        xao = TEN_MON[:]
        random.shuffle(xao)
        ds += xao
    for ten in ds[:k]:
        if not r.dat_mon(ten, den):
            return jsonify(error="Nhà hàng đã đóng cửa, không nhận thêm món."), 409
    return jsonify(ok=True)


@app.post("/api/rename")
@can_dang_nhap
def doi_ten():
    r, d = nha_hang, du_lieu()
    i = so_nguyen(d.get("id"), 1, 10)
    if r is None or i is None or i not in r.ten:
        return jsonify(error="Đầu bếp không hợp lệ."), 400
    r.doi_ten(i, str(d.get("name", "")).strip()[:20])
    return jsonify(ok=True)


@app.post("/api/close")
@can_dang_nhap
def dong_cua():
    r = nha_hang
    if r is None:
        return jsonify(error="Nhà hàng chưa mở cửa."), 409
    r.dong_cua()
    return jsonify(ok=True)


@app.post("/api/reset")
@can_dang_nhap
def lam_lai():
    global nha_hang
    with khoa_nha_hang:
        r, nha_hang = nha_hang, None
    if r:
        r.dung_lai()
    return jsonify(ok=True)


@app.get("/restaurant_log.txt")
@can_dang_nhap
def tai_nhat_ky():
    r = nha_hang
    if r is None:
        abort(404)
    resp = app.response_class("\ufeff" + r.van_ban_log(), mimetype="text/plain")
    resp.headers["Content-Type"] = "text/plain; charset=utf-8"
    resp.headers["Content-Disposition"] = "attachment; filename=restaurant_log.txt"
    return resp


if __name__ == "__main__":
    try:  # tránh lỗi hiển thị tiếng Việt trên cửa sổ dòng lệnh Windows
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    cong = int(os.environ.get("PORT", 5000))
    print(f"Quản lý nhà hàng: mở trình duyệt và vào http://127.0.0.1:{cong}  (bấm Ctrl+C để dừng)")
    app.run(host="127.0.0.1", port=cong, threaded=True, debug=False)
