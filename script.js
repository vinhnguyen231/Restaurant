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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const fmt = (d) =>
  d.toTimeString().slice(0, 8) +
  "." +
  String(d.getMilliseconds()).padStart(3, "0");
const esc = (t) =>
  t.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
// Tên đầu bếp hiển thị bằng span.nm để đổi tên là cập nhật mọi nơi
const tag = (i) => `<span class="nm" data-i="${i}">${esc(S.name[i])}</span>`;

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

// Đăng nhập: lưu trạng thái trong sessionStorage (đóng tab là phải đăng nhập lại)
const daDangNhap = () => {
  try {
    return sessionStorage.getItem("dn") === "1";
  } catch (e) {
    return false;
  }
};
const luuDangNhap = (v) => {
  try {
    if (v) sessionStorage.setItem("dn", "1");
    else sessionStorage.removeItem("dn");
  } catch (e) {}
};

// Mutex: mỗi lần chỉ một tác vụ chạy trong run() (tương đương threading.Lock)
class Mutex {
  constructor() {
    this.p = Promise.resolve();
  }
  async run(fn) {
    const prev = this.p;
    let rel;
    this.p = new Promise((r) => (rel = r));
    await prev;
    try {
      return fn();
    } finally {
      rel();
    }
  }
}

let S = null; // phiên làm việc hiện tại

// Thực đơn (popup đặt món): mỗi món có bộ chọn số lượng 0–20
$("mb").innerHTML = TEN.map(
  (t, k) =>
    `<tr><td>${t}</td><td><div class="qty"><button type="button" class="ghost" data-k="${k}" data-d="-1" aria-label="Giảm" disabled>−</button><input type="number" min="0" max="20" value="0" data-k="${k}" aria-label="Số lượng ${t}"><button type="button" class="ghost" data-k="${k}" data-d="1" aria-label="Tăng">+</button></div></td></tr>`,
).join("");

// Mở cửa: tạo các đầu bếp, họ đứng chờ cho đến khi có món được đặt
function moCua() {
  const n = Math.min(10, Math.max(1, parseInt($("n").value) || 3));
  $("n").value = n;
  const s = (S = {
    lock: new Mutex(),
    shared: [],
    cq: {},
    st: {},
    hist: {},
    name: {},
    last: {},
    wait: [],
    oid: 0,
    stt: 0,
    t0: null,
    t1: null,
    sel: null,
    tab: "a",
    all: false,
  });
  let cards = "",
    opts = '<option value="0">Hàng đợi chung (đầu bếp rảnh sẽ lấy)</option>';
  for (let i = 1; i <= n; i++) {
    s.cq[i] = [];
    s.st[i] = { so: 0, tg: 0 };
    s.hist[i] = [];
    s.name[i] = "Đầu bếp " + i;
    opts += `<option value="${i}">${s.name[i]}</option>`;
    cards += `<div class="chef" data-i="${i}"><input class="nmi" data-i="${i}" value="${s.name[i]}" maxlength="20" aria-label="Tên đầu bếp ${i}"><p id="s${i}">Đang chờ khách đặt món...</p><div class="bar"><i id="b${i}"></i></div><small id="c${i}">0 món · 0.00 giây</small><div class="chips pend" id="q${i}"></div></div>`;
  }
  document.querySelectorAll(".who").forEach((x) => (x.innerHTML = opts));
  $("chefs").innerHTML = cards;
  $("tb").innerHTML = "";
  nk();
  PANELS.forEach((p) => ($(p).hidden = false));
  $("n").disabled = true;
  $("go").disabled = true;
  ve();
  tk();
  for (let i = 1; i <= n; i++) dauBep(s, i);
}

// Đặt k phần: to = "0" là hàng đợi chung, còn lại là số thứ tự đầu bếp
function datMon(ten, to, k = 1) {
  if (!S) return;
  for (let j = 0; j < k; j++)
    (to === "0" ? S.shared : S.cq[to]).push({ id: ++S.oid, ten, s: rnd(1, 5) }); // nấu 1–5 giây
  S.wait.splice(0).forEach((r) => r()); // đánh thức các đầu bếp đang chờ
  ve();
}

function datNgauNhien() {
  const k = Math.min(50, Math.max(1, parseInt($("rn").value) || 15));
  $("rn").value = k;
  let a = [];
  while (a.length < k) a = a.concat([...TEN].sort(() => Math.random() - 0.5));
  a.slice(0, k).forEach((t) => datMon(t, $("wr").value));
}

// Mỗi đầu bếp: nấu món của riêng mình trước, rồi đến hàng đợi chung; hết thì chờ
async function dauBep(s, id) {
  const el = (x) => $(x + id);
  const xong = () =>
    s.last[id] ? `${tag(id)} đã hoàn thành món <b>${s.last[id]}</b>!` : "";
  while (s === S) {
    const m = await s.lock.run(() => {
      const x = s.cq[id].shift() || s.shared.shift();
      ve();
      return x;
    });
    if (s !== S) return;
    if (!m) {
      el("s").innerHTML = xong() + " Đang chờ khách đặt món...";
      await new Promise((r) => s.wait.push(r));
      continue;
    }
    const bd = new Date(),
      p0 = performance.now(),
      no = ++s.stt;
    if (!s.t0) s.t0 = p0;
    el("s").innerHTML =
      `${tag(id)} đang nấu món <b>${m.ten}</b> trong ${m.s} giây...`;
    const bar = el("b");
    bar.style.transition = "none";
    bar.style.width = "0";
    bar.offsetWidth;
    bar.style.transition = `width ${m.s}s linear`;
    bar.style.width = "100%";
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${no}</td><td>${m.ten}</td><td>${tag(id)}</td><td>${fmt(bd)}</td><td>…</td><td>…</td>`;
    $("tb").appendChild(tr);
    nk();

    await sleep(m.s * 1000); // chờ thời gian nấu
    if (s !== S) return;

    const kt = new Date(),
      p1 = performance.now(),
      d = (p1 - p0) / 1000;
    s.last[id] = m.ten;
    el("s").innerHTML = xong();
    tr.children[4].textContent = fmt(kt);
    tr.children[5].textContent = d.toFixed(2);
    await s.lock.run(() => {
      // cập nhật thống kê dưới khóa
      s.st[id].so++;
      s.st[id].tg += d;
      s.t1 = p1;
      s.hist[id].push({ ten: m.ten, bd, kt, d });
      el("c").textContent =
        `${s.st[id].so} món · ${s.st[id].tg.toFixed(2)} giây`;
      tk();
    });
  }
}

// Vẽ các hàng đợi món đang chờ
function ve() {
  const chips = (a) =>
    a.map((m) => `<span class="chip">${m.ten} · ${m.s}s</span>`).join("") ||
    '<span class="note">Trống</span>';
  $("q0").innerHTML = chips(S.shared);
  Object.keys(S.cq).forEach((i) => ($("q" + i).innerHTML = chips(S.cq[i])));
}

// Nhật ký: mặc định chỉ hiện 20 món đầu, có nút mở rộng / thu nhỏ
function nk() {
  const n = $("tb").children.length,
    dai = n > 20;
  $("tb").classList.toggle("all", S.all);
  $("lm").hidden = !dai || S.all;
  $("lmt").textContent = `… còn ${n - 20} món nữa`;
  $("lf").hidden = !dai;
  $("li").textContent = S.all
    ? `Đang hiển thị toàn bộ ${n} món`
    : `Đang hiển thị 20/${n} món`;
  $("lb").textContent = S.all ? "Thu nhỏ" : `Mở rộng toàn bộ (${n} món)`;
}

// Thống kê cả bếp
function tk() {
  const s = S,
    ids = Object.keys(s.st);
  const seq = ids.reduce((a, i) => a + s.st[i].tg, 0);
  const so = ids.reduce((a, i) => a + s.st[i].so, 0);
  const top = Math.max(...ids.map((i) => +s.st[i].tg.toFixed(2)));
  const real = (s.t1 - s.t0) / 1000;
  $("st").innerHTML = ids
    .map(
      (i) =>
        `<tr><td>${tag(i)}</td><td>${s.st[i].so}</td><td>${s.st[i].tg.toFixed(2)}</td></tr>`,
    )
    .join("");
  $("sum").innerHTML = so
    ? `Tổng số món đã nấu: <b>${so}</b><br>Tổng thời gian nấu cộng dồn: <b>${seq.toFixed(2)} giây</b><br>Thời gian thực tế: <b>${real.toFixed(2)} giây</b>` +
      `<br>Đầu bếp bận nhất: <b>${ids
        .filter((i) => +s.st[i].tg.toFixed(2) === top)
        .map((i) => tag(i))
        .join(", ")}</b>`
    : "Chưa có món nào được nấu.";
  vd();
}

// Bảng thống kê riêng của đầu bếp đang chọn (chia tab)
function vd() {
  const s = S,
    i = s && s.sel;
  $("p6").hidden = !i;
  document
    .querySelectorAll(".chef")
    .forEach((c) => c.classList.toggle("sel", c.dataset.i === i));
  if (!i) return;
  document
    .querySelectorAll("#tabs button")
    .forEach((b) => b.classList.toggle("on", b.dataset.t === s.tab));
  $("dt").innerHTML = "Thống kê: " + tag(i);
  const h = s.hist[i],
    st = s.st[i],
    n = h.length;
  let o = "Chưa nấu món nào.";
  if (s.tab === "a") {
    const lon = n && h.reduce((a, b) => (b.d > a.d ? b : a)),
      nho = n && h.reduce((a, b) => (b.d < a.d ? b : a));
    const tong = Object.values(s.st).reduce((a, x) => a + x.so, 0);
    const r = [
      ["Số món đã nấu", n],
      ["Tổng thời gian nấu", st.tg.toFixed(2) + " giây"],
      ["Trung bình mỗi món", n ? (st.tg / n).toFixed(2) + " giây" : "–"],
      ["Món nấu lâu nhất", n ? `${lon.ten} (${lon.d.toFixed(2)} giây)` : "–"],
      ["Món nấu nhanh nhất", n ? `${nho.ten} (${nho.d.toFixed(2)} giây)` : "–"],
      [
        "Tỷ lệ so với cả bếp",
        tong ? ((100 * n) / tong).toFixed(1) + "% số món" : "–",
      ],
      ["Món đang chờ riêng", s.cq[i].length + " món"],
    ];
    o = `<table class="kv"><tbody>${r.map((x) => `<tr><td>${x[0]}</td><td><b>${x[1]}</b></td></tr>`).join("")}</tbody></table>`;
  } else if (s.tab === "b" && n) {
    o = `<table><thead><tr><th>#</th><th>Món</th><th>Bắt đầu</th><th>Kết thúc</th><th>Nấu (giây)</th></tr></thead><tbody>${h.map((x, k) => `<tr><td>${k + 1}</td><td>${x.ten}</td><td>${fmt(x.bd)}</td><td>${fmt(x.kt)}</td><td>${x.d.toFixed(2)}</td></tr>`).join("")}</tbody></table>`;
  } else if (s.tab === "c" && n) {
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

function lamLai() {
  const s = S;
  S = null;
  if (s) s.wait.splice(0).forEach((r) => r());
  PANELS.forEach((p) => ($(p).hidden = true));
  $("p6").hidden = true;
  dongPopup($("mm"));
  TEN.forEach((_, k) => setM(k, 0));
  $("n").disabled = false;
  $("go").disabled = false;
}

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

$("go").addEventListener("click", moCua);
$("reset").addEventListener("click", () => {
  if (S) moPopup($("md"));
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

// Đăng nhập (chỉ chặn ở giao diện): tài khoản admin / admin
const vaoApp = () => {
  document.body.classList.remove("lock");
  $("lgf").reset();
  $("le").hidden = true;
  $("lp").type = "password";
  $("ltg").textContent = "Hiện";
  dongPopup($("lg"));
};
$("lgf").addEventListener("submit", (e) => {
  e.preventDefault();
  if ($("lu").value.trim() === "admin" && $("lp").value === "admin") {
    luuDangNhap(true);
    vaoApp();
  } else {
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

// Đăng xuất: nhà hàng đang chạy thì hỏi xác nhận, rồi dừng phiên và về màn hình đăng nhập
const dangXuat = () => {
  luuDangNhap(false);
  lamLai();
  scrollTo(0, 0);
  $("lgb").classList.remove("lac");
  moPopup($("lg"));
  $("lu").focus();
  setTimeout(() => document.body.classList.add("lock"), 250);
};
$("out").addEventListener("click", () => {
  if (S) moPopup($("mo"));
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
$("rand").addEventListener("click", datNgauNhien);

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
$("madd").addEventListener("click", () => {
  document.querySelectorAll("#mb input").forEach((x, k) => {
    if (+x.value > 0) datMon(TEN[k], $("who").value, +x.value);
  });
  TEN.forEach((_, k) => setM(k, 0));
  dongPopup($("mm"));
});

// Nhật ký: mở rộng / thu nhỏ
$("lb").addEventListener("click", () => {
  if (S) {
    S.all = !S.all;
    nk();
  }
});

// Đổi tên đầu bếp (sửa trực tiếp ở ô tên trên thẻ)
$("chefs").addEventListener("change", (e) => {
  const t = e.target;
  if (!S || !t.classList.contains("nmi")) return;
  const i = t.dataset.i,
    v = t.value.trim().slice(0, 20) || "Đầu bếp " + i;
  S.name[i] = v;
  t.value = v;
  document
    .querySelectorAll(`.nm[data-i="${i}"]`)
    .forEach((x) => (x.textContent = v));
  document
    .querySelectorAll(`.who option[value="${i}"]`)
    .forEach((o) => (o.textContent = v));
});

// Bấm vào thẻ đầu bếp để xem thống kê riêng
$("chefs").addEventListener("click", (e) => {
  const c = e.target.closest(".chef");
  if (!S || !c || e.target.closest("input")) return;
  S.sel = c.dataset.i;
  vd();
  $("p6").scrollIntoView({ behavior: "smooth", block: "nearest" });
});
$("tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (S && b) {
    S.tab = b.dataset.t;
    vd();
  }
});
$("x").addEventListener("click", () => {
  if (S) {
    S.sel = null;
    vd();
  }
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

// Khởi động: đã đăng nhập trong phiên này thì vào thẳng ứng dụng
if (daDangNhap()) {
  document.body.classList.remove("lock");
  $("lg").hidden = true;
} else {
  $("lu").focus();
}
