"""
Quản lý nhà hàng Thuỷ Tạ – Hồ Hoàn Kiếm: máy chủ Python.

Toàn bộ logic nấu ăn dùng đúng các thư viện của đề bài:
  - threading.Thread : mỗi đầu bếp là một luồng
  - queue.Queue      : hàng đợi món ăn (FIFO)
  - time.sleep       : mô phỏng thời gian nấu
  - threading.Lock   : bảo vệ thống kê / nhật ký dùng chung
  - Thread.join      : chờ tất cả đầu bếp xong việc khi đóng cửa
Giao diện web (index.html, style.css, script.js) gọi máy chủ này qua các API JSON.

Chạy:  py app.py  (trình duyệt tự mở trang ứng dụng)
Bản Windows: nhấp đúp NhaHangThuyTa.exe (đóng gói bằng PyInstaller, xem README)
"""

import itertools
import logging
import os
import queue
import random
import secrets
import socket
import sys
import threading
import time
import webbrowser
from datetime import datetime

from flask import Flask, abort, jsonify, request, send_from_directory

if getattr(sys, "frozen", False):  # đang chạy từ file .exe đóng gói bằng PyInstaller
    THU_MUC_GIAO_DIEN = sys._MEIPASS  # index.html, style.css, script.js được đóng gói kèm
    THU_MUC_GHI = os.path.dirname(sys.executable)  # nhật ký ghi cạnh file .exe
else:
    THU_MUC_GIAO_DIEN = THU_MUC_GHI = os.path.dirname(os.path.abspath(__file__))
LOG_FILE = os.path.join(THU_MUC_GHI, "restaurant_log.txt")
FILE_TINH = {"style.css", "script.js", "anh-bia.jpg"}
TIEU_DE_LOG = "Mã | Tên món | Đầu bếp | Bắt đầu | Kết thúc | Thời gian nấu (giây)"
TEN_MON = [
    "Phở bò", "Bún chả", "Chả cá Lã Vọng", "Bún đậu mắm tôm", "Nem rán",
    "Bún thang", "Bún ốc", "Bánh cuốn", "Xôi xéo", "Miến lươn", "Cá kho tộ",
    "Thịt kho tàu", "Canh chua cá lóc", "Gà luộc", "Rau muống xào tỏi",
    "Bánh tôm Hồ Tây", "Bún riêu cua", "Bánh mì pate", "Giò chả",
    "Cơm rang dưa bò", "Bò lúc lắc", "Gỏi cuốn",
]

MA_MON = {ten: f"M{i:02d}" for i, ten in enumerate(TEN_MON, 1)}  # mã cố định của từng món ăn

app = Flask(__name__)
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


def thoi_gian_thuc(s):
    """Thời gian nấu thực tế của món dự kiến s giây: lệch dưới 0,2 giây, luôn trong khoảng 1–5 giây."""
    return min(4.95, max(1.02, s + random.uniform(-0.19, 0.19)))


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
        self.uid = 0                                 # số định danh từng phần món (nội bộ)
        self.so_thu_tu = 0                           # số thứ tự bắt đầu nấu
        self.dang_ban = 0                            # số đầu bếp đang cầm một món
        self.t0 = self.t1 = None                     # món đầu bắt đầu / món cuối kết thúc
        self.dong = False                            # đang đóng cửa: không nhận món mới
        self.da_dong = False                         # tất cả đầu bếp đã join xong
        self.dung = False                            # bị hủy (Làm lại / Đăng xuất)
        self.da_bao = False                          # đã thông báo "tất cả món đã xong"
        self.nhap = None                             # danh sách món đang chờ xác nhận
        self.t_mo = time.time()                      # lúc bắt đầu ca làm
        self.t_dong = None                           # lúc ca làm kết thúc (sau join)
        self.pb = self.rid = next(_phien_ban)        # rid: mã ca làm việc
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
    def tao_nhap(self, ds_ten, den):
        """Tạo danh sách món chờ xác nhận: mỗi phần có mã, tên và thời gian dự kiến.
        Chưa đưa vào hàng đợi; người dùng xem lại trên bảng rồi mới xác nhận."""
        mon = []
        for ten in ds_ten:
            s = random.randint(1, 5)  # thời gian dự kiến (giây)
            mon.append({"ma": MA_MON[ten], "ten": ten, "s": s, "t": thoi_gian_thuc(s)})
        with self.khoa:
            if self.dong or self.dung:
                return None
            self.nhap = {"token": secrets.token_hex(8), "den": den, "mon": mon}
            return self.nhap

    def xac_nhan(self, token):
        """Đưa đúng danh sách đã xem lại vào hàng đợi (den = 0: hàng chung), giữ nguyên thứ tự FIFO."""
        with self.khoa:
            n = self.nhap
            if self.dong or self.dung or not n or n["token"] != token:
                return False
            hang = self.chung if n["den"] == 0 else self.rieng[n["den"]]
            for m in n["mon"]:
                self.uid += 1
                hang.put({"id": self.uid, **m})
            noi_nhan = "hàng đợi chung" if n["den"] == 0 else f"hàng đợi riêng của đầu bếp {n['den']}"
            # in danh sách trước khi đầu bếp kịp lấy món (đầu bếp cần khóa này để lấy món)
            noi(f"Danh sách {len(n['mon'])} món vừa thêm vào {noi_nhan}:")
            for m in n["mon"]:
                noi(f"  {m['ma']} | {m['ten']} | {m['s']} giây")
            self.nhap = None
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
                        ban_ghi = {"no": self.so_thu_tu, "id": mon["id"], "ma": mon["ma"], "ten": mon["ten"],
                                   "cb": i, "s": mon["s"], "bd": bd, "kt": None, "d": None}
                        self.nhat_ky.append(ban_ghi)
                        self.dang_nau[i] = {"id": mon["id"], "ma": mon["ma"], "ten": mon["ten"],
                                            "s": mon["s"], "t": mon["t"], "bd": bd}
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
            time.sleep(mon["t"])  # nấu theo thời gian thực tế; KHÔNG giữ khóa nào trong lúc ngủ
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
            self.t_dong = time.time()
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
                "open": True, "rid": self.rid, "ver": self.pb, "now": time.time(),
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
                "t_open": self.t_mo, "t_closed": self.t_dong,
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


@app.after_request
def khong_nho_api(resp):
    if request.path.startswith("/api/"):
        resp.headers["Cache-Control"] = "no-store"
    return resp


# ---------- trang tĩnh ----------
@app.get("/")
def trang_chu():
    return send_from_directory(THU_MUC_GIAO_DIEN, "index.html")


@app.get("/<name>")
def tep_tinh(name):
    if name in FILE_TINH:
        return send_from_directory(THU_MUC_GIAO_DIEN, name)
    abort(404)


# ---------- nhà hàng ----------
@app.get("/api/state")
def trang_thai():
    r = nha_hang
    if r is None:
        return jsonify(open=False)
    if request.args.get("ver", type=int) == r.pb:
        return jsonify(open=True, same=True)
    return jsonify(r.chup())


@app.post("/api/open")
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


@app.post("/api/preview")
def xem_truoc():
    """Tạo danh sách món để xem lại: từ thực đơn (items) hoặc ngẫu nhiên (count)."""
    r, d = nha_hang, du_lieu()
    if r is None:
        return jsonify(error="Nhà hàng chưa mở cửa."), 409
    den = so_nguyen(d.get("to", 0), 0, len(r.ten))
    if den is None:
        return jsonify(error="Nơi nhận món không hợp lệ."), 400
    if "count" in d:
        k = so_nguyen(d.get("count"), 1, 50)
        if k is None:
            return jsonify(error="Số món ngẫu nhiên phải là số nguyên từ 1 đến 50."), 400
        ds = []
        while len(ds) < k:
            xao = TEN_MON[:]
            random.shuffle(xao)
            ds += xao
        ds = ds[:k]
    else:
        items = d.get("items")
        if not isinstance(items, list) or not 0 < len(items) <= len(TEN_MON):
            return jsonify(error="Đơn đặt món không hợp lệ."), 400
        ds = []
        for it in items:
            ten = it.get("ten") if isinstance(it, dict) else None
            so = so_nguyen(it.get("qty"), 1, 20) if isinstance(it, dict) else None
            if ten not in TEN_MON or so is None:
                return jsonify(error="Món ăn hoặc số lượng (1–20) không hợp lệ."), 400
            ds += [ten] * so
    n = r.tao_nhap(ds, den)
    if n is None:
        return jsonify(error="Nhà hàng đã đóng cửa, không nhận thêm món."), 409
    return jsonify(ok=True, token=n["token"],
                   items=[{"ma": m["ma"], "ten": m["ten"], "s": m["s"]} for m in n["mon"]])


@app.post("/api/confirm")
def xac_nhan_mon():
    r = nha_hang
    if r is None:
        return jsonify(error="Nhà hàng chưa mở cửa."), 409
    if not r.xac_nhan(str(du_lieu().get("token", ""))):
        return jsonify(error="Danh sách này không còn hiệu lực (nhà hàng đã đóng cửa hoặc đã có danh sách mới). Hãy đặt lại."), 409
    return jsonify(ok=True)


@app.post("/api/rename")
def doi_ten():
    r, d = nha_hang, du_lieu()
    i = so_nguyen(d.get("id"), 1, 10)
    if r is None or i is None or i not in r.ten:
        return jsonify(error="Đầu bếp không hợp lệ."), 400
    r.doi_ten(i, str(d.get("name", "")).strip()[:20])
    return jsonify(ok=True)


@app.post("/api/close")
def dong_cua():
    r = nha_hang
    if r is None:
        return jsonify(error="Nhà hàng chưa mở cửa."), 409
    r.dong_cua()
    return jsonify(ok=True)


@app.post("/api/reset")
def lam_lai():
    global nha_hang
    with khoa_nha_hang:
        r, nha_hang = nha_hang, None
    if r:
        r.dung_lai()
    return jsonify(ok=True)


@app.get("/restaurant_log.txt")
def tai_nhat_ky():
    r = nha_hang
    if r is None:
        abort(404)
    resp = app.response_class("\ufeff" + r.van_ban_log(), mimetype="text/plain")
    resp.headers["Content-Type"] = "text/plain; charset=utf-8"
    resp.headers["Content-Disposition"] = "attachment; filename=restaurant_log.txt"
    return resp


def chon_cong(uu_tien):
    """Dùng cổng ưu tiên nếu còn trống; nếu đang bận thì để hệ điều hành chọn một cổng trống khác."""
    for cong in (uu_tien, 0):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(("127.0.0.1", cong))
                return s.getsockname()[1]
            except OSError:
                continue
    raise OSError("Không tìm được cổng trống trên máy.")


def chay():
    try:  # tránh lỗi hiển thị tiếng Việt trên cửa sổ dòng lệnh Windows
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    # cửa sổ dòng lệnh chỉ hiện thông báo của nhà hàng, ẩn dòng log của từng yêu cầu gửi tới Flask
    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    import flask.cli
    flask.cli.show_server_banner = lambda *a, **k: None
    cong = chon_cong(int(os.environ.get("PORT", 5000)))
    dia_chi = f"http://127.0.0.1:{cong}"
    print(f"Quản lý nhà hàng Thuỷ Tạ đang chạy tại {dia_chi}", flush=True)
    print("Trình duyệt sẽ tự mở trang này. Giữ cửa sổ này mở trong lúc dùng;", flush=True)
    print("đóng cửa sổ (hoặc bấm Ctrl+C) để tắt ứng dụng.\n", flush=True)
    if os.environ.get("NO_BROWSER") != "1":  # NO_BROWSER=1: không tự mở trình duyệt (dùng khi kiểm thử)
        threading.Timer(1.2, webbrowser.open, args=(dia_chi,)).start()
    app.run(host="127.0.0.1", port=cong, threaded=True, debug=False)


if __name__ == "__main__":
    try:
        chay()
    except Exception as loi:  # hiện lỗi thay vì để cửa sổ của bản .exe tự tắt ngay
        print(f"\nỨng dụng gặp lỗi và phải dừng: {loi}")
        if getattr(sys, "frozen", False):
            input("Nhấn Enter để đóng cửa sổ...")
        raise
