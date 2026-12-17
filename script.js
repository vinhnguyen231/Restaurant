const TEN = [
  "Phở bò",
  "Bún chả",
  "Chả cá Lã Vọng",
  "Bún đậu mắm tôm",
  "Nem rán",
  "Bún thang",
  "Bún ốc",
  "Bánh cuốn",
  "Xôi xéo",
  "Miến lươn",
  "Cá kho tộ",
  "Thịt kho tàu",
  "Canh chua cá lóc",
  "Gà luộc",
  "Rau muống xào tỏi",
  "Bánh tôm Hồ Tây",
  "Bún riêu cua",
  "Bánh mì pate",
  "Giò chả",
  "Cơm rang dưa bò",
  "Bò lúc lắc",
  "Gỏi cuốn",
];
const $ = (id) => document.getElementById(id);
const PANELS = ["p1", "p2", "p3", "p4", "p5"];
const fmt = (ts) => {
  const d = new Date(ts * 1000);
  return (
    d.toTimeString().slice(0, 8) +
    "." +
    String(d.getMilliseconds()).padStart(3, "0")
  );
};
const esc = (t) =>
  String(t).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
// Kiểm tra số nguyên hợp lệ trong khoảng [a, b]
const hopLe = (v, a, b) =>
  /^\d+$/.test(String(v).trim()) && +v >= a && +v <= b;
const loi = (id, msg) => {
  $(id).textContent = msg;
  $(id).hidden = false;
};

// Trạng thái phía trình duyệt. Dữ liệu thật (đầu bếp, hàng đợi, nhật ký) nằm ở máy chủ Python.
const C = {
  st: null, // ảnh chụp trạng thái mới nhất từ máy chủ
  ver: -1, // phiên bản trạng thái đã vẽ
  gen: 0, // số thứ tự vòng hỏi máy chủ (để không chạy hai vòng cùng lúc)
  timer: 0,
  open: false, // nhà hàng đang mở cửa?
  n: 0, // số thẻ đầu bếp đã dựng
  sel: null,
  tab: "a",
  all: false,
  nm: {}, // tên đầu bếp theo mã
};

// Popup: mở có hiệu ứng nảy vào, đóng có hiệu ứng mờ dần rồi mới ẩn
const moPopup = (el) => {
  clearTimeout(el.t);
  el.classList.remove("dong");
  el.hidden = false;
};
const dongPopup = (el) => {
  if (el.hidden || el.classList.contains("dong")) return;
  el.classList.add("dong");
  const ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 220;
  el.t = setTimeout(() => {
    el.hidden = true;
    el.classList.remove("dong");
  }, ms);
};
// Lắc nhẹ khi nhập sai
const lac = (el) => {
  el.classList.remove("lac");
  void el.offsetWidth; // khởi động lại hiệu ứng
  el.classList.add("lac");
};

// Gọi máy chủ Python: GET khi không có body, POST (JSON) khi có body
const api = async (url, body) => {
  try {
    const r = await fetch(
      url,
      body === undefined
        ? {}
        : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          },
    );
    const d = await r.json().catch(() => ({}));
    if (r.status === 401 && url !== "/api/login") veDangNhap();
    return { ...d, ok: r.ok, status: r.status };
  } catch (e) {
    return {
      ok: false,
      error:
        "Không kết nối được máy chủ. Hãy kiểm tra cửa sổ đang chạy app.py.",
    };
  }
};

// Thực đơn (popup đặt món): mỗi món có bộ chọn số lượng 0–20
$("mb").innerHTML = TEN.map(
  (t, k) =>
    `<tr><td>${t}</td><td><div class="qty"><button type="button" class="ghost" data-k="${k}" data-d="-1" aria-label="Giảm" disabled>−</button><input type="number" min="0" max="20" value="0" data-k="${k}" aria-label="Số lượng ${t}"><button type="button" class="ghost" data-k="${k}" data-d="1" aria-label="Tăng">+</button></div></td></tr>`,
).join("");

// Thực đơn: số phần của từng món (0–20) và tổng số đã chọn
const setM = (k, v) => {
  const q = Math.min(20, Math.max(0, parseInt(v) || 0));
  const row = $("mb").children[k];
  row.querySelector("input").value = q;
  row.querySelector('[data-d="-1"]').disabled = q <= 0;
  row.querySelector('[data-d="1"]').disabled = q >= 20;
  row.classList.toggle("on", q > 0);
  const qs = [...document.querySelectorAll("#mb input")].map((x) => +x.value);
  const tong = qs.reduce((a, x) => a + x, 0);
  $("mtot").textContent = tong
    ? `Đã chọn ${qs.filter((x) => x > 0).length} món · ${tong} phần`
    : "Chưa chọn món nào";
  $("madd").disabled = !tong;
  return q;
};

// ---------- Vẽ giao diện từ trạng thái do máy chủ gửi ----------
const chips = (a) =>
  a
    .map((m) => `<span class="chip">${m.ma} · ${m.ten} · ${m.s}s</span>`)
    .join("") || '<span class="note">Trống</span>';

// Dựng thẻ đầu bếp và danh sách "Giao cho" (chỉ khi số đầu bếp thay đổi)
function xayBep(d) {
  C.n = d.chefs.length;
  $("chefs").innerHTML = d.chefs
    .map(
      (c) =>
        `<div class="chef" data-i="${c.id}"><input class="nmi" data-i="${c.id}" value="${esc(c.name)}" maxlength="20" aria-label="Tên đầu bếp ${c.id}"><p id="s${c.id}"></p><div class="bar"><i id="b${c.id}"></i></div><small id="c${c.id}"></small><div class="chips pend" id="q${c.id}"></div></div>`,
    )
    .join("");
  const opts =
    '<option value="0">Hàng đợi chung (đầu bếp rảnh sẽ lấy)</option>' +
    d.chefs.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
  document.querySelectorAll(".who").forEach((x) => (x.innerHTML = opts));
}

// Thanh tiến độ chạy theo thời gian nấu của món hiện tại
function chayBar(c, now) {
  const card = document.querySelector(`.chef[data-i="${c.id}"]`);
  if (!c.cur || card.dataset.cur === c.cur.ma) return;
  card.dataset.cur = c.cur.ma;
  const da = Math.max(0, now - c.cur.bd);
  const bar = $("b" + c.id);
  bar.style.transition = "none";
  bar.style.width = Math.min(100, (da / c.cur.s) * 100) + "%";
  bar.offsetWidth;
  bar.style.transition = `width ${Math.max(0, c.cur.s - da)}s linear`;
  bar.style.width = "100%";
}

function veBep(c, now) {
  const ten = esc(c.name);
  const inp = document.querySelector(`.nmi[data-i="${c.id}"]`);
  if (inp !== document.activeElement && inp.value !== c.name) inp.value = c.name;
  document.querySelectorAll(`.who option[value="${c.id}"]`).forEach((o) => {
    if (o.textContent !== c.name) o.textContent = c.name;
  });
  const xong = c.last ? `${ten} đã hoàn thành món <b>${c.last.ten}</b>! ` : "";
  $("s" + c.id).innerHTML = c.cur
    ? `${ten} đang nấu món <b>${c.cur.ten}</b> trong ${c.cur.s} giây...`
    : xong +
      (c.ended ? "Đã hết món, kết thúc ca." : "Đang chờ khách đặt món...");
  $("c" + c.id).textContent = `${c.so} món · ${c.tg.toFixed(2)} giây`;
  $("q" + c.id).innerHTML = chips(c.queue);
  chayBar(c, now);
}

function veTrangThai(d) {
  C.open = true;
  PANELS.forEach((p) => ($(p).hidden = false));
  $("n").disabled = true;
  $("go").disabled = true;
  ["cl", "om", "rand"].forEach((id) => ($(id).disabled = d.closing));
  C.nm = {};
  d.chefs.forEach((c) => (C.nm[c.id] = c.name));
  if (C.n !== d.chefs.length) xayBep(d);
  $("q0").innerHTML = chips(d.shared);
  d.chefs.forEach((c) => veBep(c, d.now));
  $("tb").innerHTML = d.log
    .map(
      (b) =>
        `<tr><td>${b.no}</td><td>${b.ma}</td><td>${b.ten}</td><td>${esc(C.nm[b.cb])}</td><td>${fmt(b.bd)}</td><td>${b.kt ? fmt(b.kt) : "…"}</td><td>${b.d != null ? b.d.toFixed(2) : "…"}</td></tr>`,
    )
    .join("");
  nk();
  tk(d);
  vd();
}

// Nhật ký: mặc định chỉ hiện 20 món đầu, có nút mở rộng / thu nhỏ
function nk() {
  const n = $("tb").children.length,
    dai = n > 20;
  $("tb").classList.toggle("all", C.all);
  $("lm").hidden = !dai || C.all;
  $("lmt").textContent = `… còn ${n - 20} món nữa`;
  $("lf").hidden = !dai;
  $("li").textContent = C.all
    ? `Đang hiển thị toàn bộ ${n} món`
    : `Đang hiển thị 20/${n} món`;
  $("lb").textContent = C.all ? "Thu nhỏ" : `Mở rộng toàn bộ (${n} món)`;
}

// Thống kê cả bếp + thông báo hoàn tất
function tk(d) {
  const ch = d.chefs;
  const seq = ch.reduce((a, c) => a + c.tg, 0);
  const top = Math.max(...ch.map((c) => +c.tg.toFixed(2)));
  const real = d.t0 && d.t1 ? d.t1 - d.t0 : 0;
  const ds = (id) =>
    d.log
      .filter((b) => b.cb === id && b.kt)
      .map((b) => `${b.ten} (${b.ma})`)
      .join(", ") || "–";
  $("st").innerHTML = ch
    .map(
      (c) =>
        `<tr><td>${esc(c.name)}</td><td>${c.so}</td><td>${c.tg.toFixed(2)}</td><td class="ds">${ds(c.id)}</td></tr>`,
    )
    .join("");
  $("sum").innerHTML = d.so
    ? `Tổng số món đã nấu: <b>${d.so}</b><br>Tổng thời gian nấu cộng dồn: <b>${seq.toFixed(2)} giây</b><br>Thời gian thực tế: <b>${real.toFixed(2)} giây</b><br>Đầu bếp bận nhất: <b>${ch
        .filter((c) => +c.tg.toFixed(2) === top)
        .map((c) => esc(c.name))
        .join(", ")}</b>`
    : "Chưa có món nào được nấu.";
  $("lx").disabled = !d.so;
  $("fin").hidden = !d.all_done;
  $("fs").hidden = !d.closed;
}

// Bảng thống kê riêng của đầu bếp đang chọn (chia tab)
function vd() {
  const d = C.st,
    i = C.sel;
  const c = d && i && d.chefs.find((x) => String(x.id) === i);
  $("p6").hidden = !c;
  document
    .querySelectorAll(".chef")
    .forEach((x) => x.classList.toggle("sel", x.dataset.i === i));
  if (!c) return;
  document
    .querySelectorAll("#tabs button")
    .forEach((b) => b.classList.toggle("on", b.dataset.t === C.tab));
  $("dt").innerHTML = "Thống kê: " + esc(c.name);
  const h = d.log.filter((b) => String(b.cb) === i && b.kt),
    n = h.length;
  let o = "Chưa nấu món nào.";
  if (C.tab === "a") {
    const lon = n && h.reduce((a, b) => (b.d > a.d ? b : a)),
      nho = n && h.reduce((a, b) => (b.d < a.d ? b : a));
    const r = [
      ["Số món đã nấu", n],
      ["Tổng thời gian nấu", c.tg.toFixed(2) + " giây"],
      ["Trung bình mỗi món", n ? (c.tg / n).toFixed(2) + " giây" : "–"],
      ["Món nấu lâu nhất", n ? `${lon.ten} (${lon.d.toFixed(2)} giây)` : "–"],
      ["Món nấu nhanh nhất", n ? `${nho.ten} (${nho.d.toFixed(2)} giây)` : "–"],
      ["Tỷ lệ so với cả bếp", d.so ? ((100 * n) / d.so).toFixed(1) + "% số món" : "–"],
      ["Món đang chờ riêng", c.queue.length + " món"],
    ];
    o = `<table class="kv"><tbody>${r.map((x) => `<tr><td>${x[0]}</td><td><b>${x[1]}</b></td></tr>`).join("")}</tbody></table>`;
  } else if (C.tab === "b" && n) {
    o = `<table><thead><tr><th>#</th><th>Mã</th><th>Món</th><th>Bắt đầu</th><th>Kết thúc</th><th>Nấu (giây)</th></tr></thead><tbody>${h.map((x, k) => `<tr><td>${k + 1}</td><td>${x.ma}</td><td>${x.ten}</td><td>${fmt(x.bd)}</td><td>${fmt(x.kt)}</td><td>${x.d.toFixed(2)}</td></tr>`).join("")}</tbody></table>`;
  } else if (C.tab === "c" && n) {
    const g = {};
    h.forEach((x) => {
      g[x.ten] = g[x.ten] || { so: 0, tg: 0 };
      g[x.ten].so++;
      g[x.ten].tg += x.d;
    });
    const rows = Object.entries(g).sort(
      (a, b) => b[1].so - a[1].so || b[1].tg - a[1].tg,
    );
    o = `<table><thead><tr><th>Món</th><th>Số phần</th><th>Tổng thời gian (giây)</th></tr></thead><tbody>${rows.map(([t, x]) => `<tr><td>${t}</td><td>${x.so}</td><td>${x.tg.toFixed(2)}</td></tr>`).join("")}</tbody></table>`;
  }
  $("dc").innerHTML = `<div class="wrap">${o}</div>`;
}

// Nhà hàng chưa mở (hoặc vừa Làm lại): đưa giao diện về trạng thái ban đầu
function veKhongMo() {
  C.open = false;
  C.n = 0;
  C.st = null;
  C.sel = null;
  C.all = false;
  C.ver = -1;
  PANELS.forEach((p) => ($(p).hidden = true));
  $("p6").hidden = true;
  $("fin").hidden = true;
  $("chefs").innerHTML = "";
  dongPopup($("mm"));
  TEN.forEach((_, k) => setM(k, 0));
  $("n").disabled = false;
  $("go").disabled = false;
  $("cl").disabled = true;
}

// ---------- Hỏi máy chủ trạng thái khoảng 3 lần mỗi giây ----------
async function hoi(g) {
  if (g !== C.gen) return;
  const d = await api("/api/state?ver=" + C.ver);
  if (g !== C.gen) return;
  if (d.ok && !d.same) {
    if (d.open) {
      C.ver = d.ver;
      C.st = d;
      veTrangThai(d);
    } else if (C.open) veKhongMo();
  }
  C.timer = setTimeout(() => hoi(g), 300);
}
const batDauHoi = () => {
  C.gen++;
  C.ver = -1;
  clearTimeout(C.timer);
  hoi(C.gen);
};
const dungHoi = () => {
  C.gen++;
  clearTimeout(C.timer);
};

// ---------- Hành động gửi lên máy chủ ----------
async function moCua() {
  if (!hopLe($("n").value, 1, 10)) {
    loi("ne", "Số đầu bếp phải là số nguyên từ 1 đến 10.");
    return;
  }
  $("ne").hidden = true;
  $("go").disabled = true;
  const r = await api("/api/open", { n: +$("n").value });
  if (!r.ok) {
    $("go").disabled = false;
    loi("ne", r.error || "Không mở được nhà hàng.");
    return;
  }
  batDauHoi();
}

async function datNgauNhien() {
  if (!hopLe($("rn").value, 1, 50)) {
    loi("re", "Số món ngẫu nhiên phải là số nguyên từ 1 đến 50.");
    return;
  }
  $("re").hidden = true;
  const r = await api("/api/random", { count: +$("rn").value, to: $("wr").value });
  if (!r.ok) loi("re", r.error || "Không đặt được món.");
  else batDauHoi();
}

async function lamLai() {
  await api("/api/reset", {});
  veKhongMo();
}

// ---------- Đăng nhập / đăng xuất (máy chủ kiểm tra admin / admin) ----------
function veDangNhap() {
  dungHoi();
  veKhongMo();
  document.body.classList.add("lock");
  moPopup($("lg"));
}
const vaoApp = () => {
  document.body.classList.remove("lock");
  $("lgf").reset();
  $("le").hidden = true;
  $("lp").type = "password";
  $("ltg").textContent = "Hiện";
  dongPopup($("lg"));
  batDauHoi();
};
const dangXuat = async () => {
  dungHoi();
  await api("/api/logout", {});
  veKhongMo();
  scrollTo(0, 0);
  $("lgb").classList.remove("lac");
  moPopup($("lg"));
  $("lu").focus();
  setTimeout(() => document.body.classList.add("lock"), 250);
};

$("lgf").addEventListener("submit", async (e) => {
  e.preventDefault();
  const r = await api("/api/login", {
    username: $("lu").value.trim(),
    password: $("lp").value,
  });
  if (r.ok) vaoApp();
  else {
    $("le").textContent = r.error || "Sai tên đăng nhập hoặc mật khẩu";
    $("le").hidden = false;
    $("lp").value = "";
    $("lp").focus();
    lac($("lgb"));
  }
});
$("lgf").addEventListener("input", () => {
  $("le").hidden = true;
});
$("ltg").addEventListener("click", () => {
  const an = $("lp").type === "password";
  $("lp").type = an ? "text" : "password";
  $("ltg").textContent = an ? "Ẩn" : "Hiện";
});
$("out").addEventListener("click", () => {
  if (C.open) moPopup($("mo"));
  else dangXuat();
});
$("oyes").addEventListener("click", () => {
  dongPopup($("mo"));
  dangXuat();
});
$("ono").addEventListener("click", () => dongPopup($("mo")));
$("mo").addEventListener("click", (e) => {
  if (e.target === $("mo")) dongPopup($("mo"));
});

// ---------- Các nút trong ứng dụng ----------
$("go").addEventListener("click", moCua);
$("reset").addEventListener("click", () => {
  if (C.open) moPopup($("md"));
  else lamLai();
});
$("yes").addEventListener("click", () => {
  dongPopup($("md"));
  lamLai();
});
$("no").addEventListener("click", () => dongPopup($("md")));
$("md").addEventListener("click", (e) => {
  if (e.target === $("md")) dongPopup($("md"));
});
addEventListener("keydown", (e) => {
  if (e.key === "Escape") ["md", "mm", "mo"].forEach((id) => dongPopup($(id)));
});
$("rand").addEventListener("click", datNgauNhien);

// Đóng cửa: máy chủ ngừng nhận món, chờ (join) mọi đầu bếp nấu xong rồi kết thúc ca
$("cl").addEventListener("click", async () => {
  if (!C.open) return;
  $("cl").disabled = true;
  await api("/api/close", {});
  batDauHoi();
});

// Xuất nhật ký: tải tệp restaurant_log.txt từ máy chủ
$("lx").addEventListener("click", () => {
  location.href = "/restaurant_log.txt";
});

// Ẩn dòng báo lỗi khi người dùng gõ lại
$("n").addEventListener("input", () => ($("ne").hidden = true));
$("rn").addEventListener("input", () => ($("re").hidden = true));

// Thực đơn: mở popup, chọn số lượng từng món rồi thêm vào hàng đợi một lượt
$("om").addEventListener("click", () => moPopup($("mm")));
$("mx").addEventListener("click", () => dongPopup($("mm")));
$("mm").addEventListener("click", (e) => {
  if (e.target === $("mm")) dongPopup($("mm"));
});
$("mb").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const k = b.dataset.k;
  setM(k, +$("mb").children[k].querySelector("input").value + +b.dataset.d);
});
$("mb").addEventListener("change", (e) => {
  if (e.target.matches("input")) setM(e.target.dataset.k, e.target.value);
});
$("mclr").addEventListener("click", () => TEN.forEach((_, k) => setM(k, 0)));
$("madd").addEventListener("click", async () => {
  const items = [...document.querySelectorAll("#mb input")]
    .map((x, k) => ({ ten: TEN[k], qty: +x.value }))
    .filter((x) => x.qty > 0);
  const r = await api("/api/order", { to: $("who").value, items });
  if (!r.ok) {
    $("mtot").textContent = r.error || "Không đặt được món.";
    return;
  }
  TEN.forEach((_, k) => setM(k, 0));
  dongPopup($("mm"));
  batDauHoi();
});

// Nhật ký: mở rộng / thu nhỏ
$("lb").addEventListener("click", () => {
  C.all = !C.all;
  nk();
});

// Đổi tên đầu bếp (sửa trực tiếp ở ô tên trên thẻ)
$("chefs").addEventListener("change", async (e) => {
  const t = e.target;
  if (!C.open || !t.classList.contains("nmi")) return;
  const v = t.value.trim().slice(0, 20);
  if (!v) t.value = "Đầu bếp " + t.dataset.i;
  await api("/api/rename", { id: +t.dataset.i, name: v });
  batDauHoi();
});

// Bấm vào thẻ đầu bếp để xem thống kê riêng
$("chefs").addEventListener("click", (e) => {
  const c = e.target.closest(".chef");
  if (!C.open || !c || e.target.closest("input")) return;
  C.sel = c.dataset.i;
  vd();
  $("p6").scrollIntoView({ behavior: "smooth", block: "nearest" });
});
$("tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (C.open && b) {
    C.tab = b.dataset.t;
    vd();
  }
});
$("x").addEventListener("click", () => {
  C.sel = null;
  vd();
});

// Nút về đầu trang
addEventListener(
  "scroll",
  () => {
    $("up").hidden = scrollY < 300;
  },
  { passive: true },
);
$("up").addEventListener("click", () =>
  scrollTo({ top: 0, behavior: "smooth" }),
);

// Khởi động: hỏi máy chủ xem đã đăng nhập chưa (phiên đăng nhập lưu bằng cookie)
(async () => {
  const me = await api("/api/me");
  if (me.login) {
    document.body.classList.remove("lock");
    $("lg").hidden = true;
    batDauHoi();
  } else $("lu").focus();
})();
