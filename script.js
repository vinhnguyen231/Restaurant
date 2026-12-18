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
  rid: null, // mã ca làm việc trên máy chủ (đổi khi mở ca mới)
  rows: new Map(), // các dòng nhật ký đã vẽ, theo số định danh của phần món
  srv0: 0, // giờ máy chủ lúc nhận trạng thái gần nhất
  perf0: 0, // mốc performance.now() tương ứng
  nhap: null, // danh sách món đang xem lại: { nguon: "menu" | "rand", token }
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
    `<tr><td><span class="ma">M${String(k + 1).padStart(2, "0")}</span>${t}</td><td><div class="qty"><button type="button" class="ghost" data-k="${k}" data-d="-1" aria-label="Giảm" disabled>−</button><input type="number" min="0" max="20" value="0" data-k="${k}" aria-label="Số lượng ${t}"><button type="button" class="ghost" data-k="${k}" data-d="1" aria-label="Tăng">+</button></div></td></tr>`,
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
  $("mclr").disabled = !tong;
  return q;
};

// ---------- Vẽ giao diện từ trạng thái do máy chủ gửi ----------
const giam = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Hàng đợi món (thanh kẹp phiếu): giữ nguyên phiếu cũ, thêm phiếu mới ở cuối.
// Phiếu được đầu bếp lấy thì "bay" vào thẻ của đầu bếp đó, chỗ trống thu lại để các phiếu sau tiến lên.
function veHang(el, items) {
  const cu = new Map(
    [...el.querySelectorAll(".chip:not(.lay)")].map((c) => [c.dataset.id, c]),
  );
  const moi = new Set(items.map((m) => String(m.id)));
  cu.forEach((c, id) => {
    if (moi.has(id)) return;
    const db = C.st && C.st.chefs.find((x) => x.cur && String(x.cur.id) === id);
    const the = db && document.querySelector(`.chef[data-i="${db.id}"]`);
    c.style.setProperty("--w", c.offsetWidth + "px");
    if (the && bay(c, the)) c.classList.add("di"); // phiếu gốc ẩn, chỉ còn bản đang bay
    c.classList.add("lay");
    setTimeout(() => c.remove(), giam() ? 0 : 700);
  });
  items.forEach((m) => {
    if (cu.has(String(m.id))) return;
    const c = document.createElement("span");
    c.className = "chip";
    c.dataset.id = m.id;
    c.style.setProperty("--r", ((m.id * 7) % 5) - 2 + "deg"); // phiếu kẹp hơi lệch cho tự nhiên
    c.innerHTML = `<span class="tk-ma">${m.ma}</span><span class="tk-ten">${m.ten}</span><span class="tk-s">${m.s} giây</span>`;
    el.appendChild(c);
  });
}

// Phiếu bay theo đường cong từ thanh kẹp vào thẻ đầu bếp
function bay(c, the) {
  const g = c.cloneNode(true);
  if (giam() || !g.animate) return false;
  const a = c.getBoundingClientRect(),
    b = the.getBoundingClientRect();
  g.classList.add("bay");
  Object.assign(g.style, {
    left: a.left + "px",
    top: a.top + "px",
    width: a.width + "px",
    height: a.height + "px",
  });
  document.body.appendChild(g);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2),
    dy = b.top + 24 - (a.top + a.height / 2);
  g.animate(
    [
      { transform: "none", opacity: 1 },
      {
        transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 70}px) rotate(-10deg) scale(0.95)`,
        opacity: 1,
        offset: 0.45,
      },
      {
        transform: `translate(${dx}px, ${dy}px) rotate(8deg) scale(0.3)`,
        opacity: 0,
      },
    ],
    { duration: 800, easing: "cubic-bezier(0.45, 0, 0.25, 1)" },
  ).onfinish = () => g.remove();
  return true;
}

// Số "nhảy" lên khi tăng
const nhay = (el) => {
  el.classList.remove("nhay");
  void el.offsetWidth; // khởi động lại hiệu ứng
  el.classList.add("nhay");
};

// Dựng thẻ đầu bếp và danh sách "Giao cho" (chỉ khi số đầu bếp thay đổi)
function xayBep(d) {
  C.n = d.chefs.length;
  $("chefs").innerHTML = d.chefs
    .map(
      (c) =>
        `<div class="chef" data-i="${c.id}"><div class="chef-hd"><input class="nmi" data-i="${c.id}" value="${esc(c.name)}" maxlength="20" aria-label="Tên đầu bếp ${c.id}"><span class="chao" aria-hidden="true"><i></i><i></i><i></i><svg viewBox="0 0 34 18"><path d="M1 7h22v2.5A7.5 7.5 0 0 1 15.5 17h-7A7.5 7.5 0 0 1 1 9.5z"/><rect x="22" y="8" width="11" height="2.6" rx="1.3"/></svg></span><span class="hh ranh" id="h${c.id}">Rảnh</span></div><p id="s${c.id}"></p><div class="bar"><i id="b${c.id}"></i></div><small id="c${c.id}"></small><div class="chips pend" id="q${c.id}"></div></div>`,
    )
    .join("");
  $("st").innerHTML = d.chefs
    .map(
      (c) =>
        `<tr><td id="tn${c.id}"></td><td id="ts${c.id}">0</td><td id="tt${c.id}">0.00</td><td class="ds" id="td${c.id}"></td></tr>`,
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
  bar.classList.remove("sap");
  bar.style.transition = "none";
  bar.style.width = Math.min(100, (da / c.cur.t) * 100) + "%";
  bar.offsetWidth;
  bar.style.transition = `width ${Math.max(0, c.cur.t - da)}s linear, background-color 0.5s ease`;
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
  // huy hiệu trạng thái và hiệu ứng chảo lắc / khói khi đang nấu
  const tt = c.cur ? "dang" : c.ended ? "het" : "ranh";
  document.querySelector(`.chef[data-i="${c.id}"]`).classList.toggle("dang", tt === "dang");
  const hh = $("h" + c.id);
  if (hh.dataset.tt !== tt) {
    hh.dataset.tt = tt;
    hh.className = "hh " + tt;
    hh.textContent = { dang: "Đang nấu", ranh: "Rảnh", het: "Hết ca" }[tt];
  }
  veHang($("q" + c.id), c.queue);
  chayBar(c, now);
}

function veTrangThai(d) {
  C.open = true;
  if (C.rid !== d.rid) {
    // ca làm việc mới: xóa dữ liệu đã vẽ của ca cũ
    C.rid = d.rid;
    C.n = 0;
    C.rows.clear();
    $("tb").innerHTML = "";
    $("q0").innerHTML = "";
  }
  PANELS.forEach((p) => ($(p).hidden = false));
  $("ca").hidden = false;
  $("n").disabled = true;
  $("go").disabled = true;
  ["cl", "om", "rand"].forEach((id) => ($(id).disabled = d.closing));
  C.nm = {};
  d.chefs.forEach((c) => (C.nm[c.id] = c.name));
  if (C.n !== d.chefs.length) xayBep(d);
  veHang($("q0"), d.shared);
  d.chefs.forEach((c) => veBep(c, d.now));
  veLog(d);
  nk();
  tk(d);
  vd();
  tick();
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

// Nhật ký: giữ nguyên dòng cũ, thêm dòng mới; món vừa xong thì giờ kết thúc và thời gian nấu hiện ra nhẹ nhàng
function veLog(d) {
  const dau = C.rows.size === 0; // lần vẽ đầu (mở trang giữa ca): không chạy hiệu ứng cho cả loạt
  d.log.forEach((b) => {
    let tr = C.rows.get(b.id);
    if (!tr) {
      tr = document.createElement("tr");
      tr.innerHTML = `<td>${b.no}</td><td>${b.ma}</td><td>${b.ten}</td><td></td><td>${fmt(b.bd)}</td><td>…</td><td>…</td>`;
      if (!dau) tr.className = "moi-dong"; // dòng mới trượt vào kèm nền sáng thoáng
      $("tb").appendChild(tr);
      C.rows.set(b.id, tr);
    }
    if (tr.children[3].textContent !== C.nm[b.cb])
      tr.children[3].textContent = C.nm[b.cb];
    if (b.kt && !tr.dataset.xong) {
      tr.dataset.xong = "1";
      tr.children[5].textContent = fmt(b.kt);
      tr.children[6].innerHTML = `${b.d.toFixed(2)} <span class="dau">Xong</span>`;
      tr.children[5].classList.add("moi");
      tr.children[6].classList.add("moi");
    }
  });
}

// Mở rộng / thu nhỏ nhật ký: mở ra nhanh dần cho tới khi mở hết, thu lại chậm dần cho êm
function moRong(mo) {
  const w = $("tb").closest(".wrap");
  const h0 = w.offsetHeight;
  C.all = mo;
  nk();
  const h1 = w.offsetHeight;
  if (h0 === h1 || giam()) return;
  const ms = mo ? 900 : 500;
  clearTimeout(w.t);
  w.style.transition = "none";
  w.style.overflow = "hidden";
  w.style.height = h0 + "px";
  void w.offsetHeight;
  w.style.transition = `height ${ms}ms ${mo ? "cubic-bezier(0.55, 0, 1, 0.45)" : "cubic-bezier(0, 0.55, 0.45, 1)"}`;
  w.style.height = h1 + "px";
  w.t = setTimeout(() => {
    w.style.height = w.style.overflow = w.style.transition = "";
  }, ms + 50);
}

// Thống kê cả bếp + thông báo hoàn tất (tổng thời gian nấu do tick() cho chạy tăng dần)
function tk(d) {
  const ch = d.chefs;
  const top = Math.max(...ch.map((c) => +c.tg.toFixed(2)));
  ch.forEach((c) => {
    $("tn" + c.id).textContent = c.name;
    const ts = $("ts" + c.id);
    if (ts.textContent !== String(c.so)) {
      const tang = +ts.textContent < c.so;
      ts.textContent = c.so;
      if (tang) nhay(ts);
    }
    const box = $("td" + c.id);
    d.log
      .filter((b) => b.cb === c.id && b.kt)
      .slice(box.children.length)
      .forEach((b) => {
        const s = document.createElement("span");
        s.className = "dm moi"; // món vừa hoàn thành hiện ra nhẹ nhàng
        s.textContent = `${b.ten} (${b.ma})`;
        box.appendChild(s);
      });
  });
  const chay = d.so > 0 || ch.some((c) => c.cur);
  if (!chay) $("sum").textContent = "Chưa có món nào được nấu.";
  else {
    if (!$("tso"))
      $("sum").innerHTML = `Tổng số món đã nấu: <b id="tso" class="so">0</b><br>Tổng thời gian nấu cộng dồn: <b><span id="tsum">0.00</span> giây</b><span id="tbn"></span>`;
    if (+$("tso").textContent < d.so) nhay($("tso")); // số tổng món nhảy lên khi tăng
    $("tso").textContent = d.so;
    $("tbn").innerHTML = d.so
      ? `<br>Đầu bếp bận nhất: <b>${ch
          .filter((c) => +c.tg.toFixed(2) === top)
          .map((c) => esc(c.name))
          .join(", ")}</b>`
      : "";
  }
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
      ["Tổng thời gian nấu", `<span id="dtt">${c.tg.toFixed(2)}</span> giây`],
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
  $("st").innerHTML = "";
  $("tb").innerHTML = "";
  $("q0").innerHTML = "";
  C.rows.clear();
  C.rid = null;
  C.nhap = null;
  $("ca").hidden = true;
  $("cat").textContent = "00:00:00";
  delete $("cat").dataset.v;
  ["mm", "mc1", "mc2"].forEach((id) => dongPopup($(id)));
  TEN.forEach((_, k) => setM(k, 0));
  $("n").disabled = false;
  $("go").disabled = false;
  $("cl").disabled = true;
}

// Chạy 20 lần mỗi giây: tổng thời gian nấu tăng dần khi đầu bếp đang nấu,
// đồng hồ ca làm (giờ:phút:giây) chạy theo thời gian thực
const p2 = (n) => String(n).padStart(2, "0");
function tick() {
  const d = C.st;
  if (!C.open || !d) return;
  const now = C.srv0 + (performance.now() - C.perf0) / 1000; // giờ máy chủ ước tính
  let seq = 0;
  d.chefs.forEach((c) => {
    const dang = c.cur ? Math.min(c.cur.t, Math.max(0, now - c.cur.bd)) : 0;
    if (c.cur) $("b" + c.id).classList.toggle("sap", dang >= c.cur.t * 0.8); // sắp xong: đổi màu
    const t = (c.tg + dang).toFixed(2);
    seq += c.tg + dang;
    $("tt" + c.id).textContent = t;
    $("c" + c.id).textContent = `${c.so} món · ${t} giây`;
    if (C.sel === String(c.id) && $("dtt")) $("dtt").textContent = t;
  });
  if ($("tsum")) $("tsum").textContent = seq.toFixed(2);
  const g = Math.max(0, Math.floor((d.t_closed || now) - d.t_open));
  const ca = `${p2(Math.floor(g / 3600))}:${p2(Math.floor(g / 60) % 60)}:${p2(g % 60)}`;
  if ($("cat").dataset.v !== ca) {
    $("cat").dataset.v = ca;
    $("cat").innerHTML = ca.replace(/:/g, '<span class="hc">:</span>'); // dấu hai chấm nhấp nháy theo giây
  }
  $("ca").classList.toggle("dung", !!d.t_closed);
}
setInterval(tick, 50);

// ---------- Hỏi máy chủ trạng thái khoảng 3 lần mỗi giây ----------
async function hoi(g) {
  if (g !== C.gen) return;
  const d = await api("/api/state?ver=" + C.ver);
  if (g !== C.gen) return;
  if (d.ok && !d.same) {
    if (d.open) {
      C.ver = d.ver;
      C.st = d;
      C.srv0 = d.now;
      C.perf0 = performance.now();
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
  const r = await api("/api/preview", { count: +$("rn").value, to: $("wr").value });
  if (!r.ok) loi("re", r.error || "Không đặt được món.");
  else moNhap("rand", r, $("wr").selectedOptions[0].textContent);
}

// Bảng xem lại: liệt kê từng phần món sẽ thêm (mã, tên, thời gian dự kiến) theo đúng thứ tự vào hàng đợi.
// Bảng chỉ để xem, không sửa món; muốn sửa thì quay lại thực đơn.
function moNhap(nguon, r, dich) {
  C.nhap = { nguon, token: r.token };
  const tong = r.items.reduce((a, m) => a + m.s, 0);
  const loai = new Set(r.items.map((m) => m.ma)).size;
  $("mc2h").textContent =
    nguon === "menu" ? "Xem lại món sẽ thêm" : "Xem lại món đặt ngẫu nhiên";
  $("mc2t").innerHTML = `<b>${r.items.length}</b> phần (${loai} món) · tổng thời gian dự kiến <b>${tong}</b> giây · giao cho <b>${esc(dich)}</b>`;
  $("mc2b").innerHTML = r.items
    .map(
      (m, k) =>
        `<tr style="--i: ${k}"><td>${k + 1}</td><td>${m.ma}</td><td>${m.ten}</td><td>${m.s} giây</td></tr>`,
    )
    .join("");
  $("mc2b").closest(".mscroll").scrollTop = 0;
  $("mc2n").textContent = nguon === "menu" ? "Quay lại thực đơn" : "Hủy";
  $("mc2e").hidden = true;
  $("mc2y").disabled = false;
  moPopup($("mc2"));
}

async function lamLai() {
  await api("/api/reset", {});
  veKhongMo();
}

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
  if (e.key !== "Escape") return;
  // đóng cửa sổ nằm trên cùng trước (popup xác nhận nằm trên thực đơn)
  const tren = ["mc2", "mc1", "md", "mm"].find(
    (id) => !$(id).hidden && !$(id).classList.contains("dong"),
  );
  if (tren) dongPopup($(tren));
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
// Bỏ chọn hết / Thêm vào hàng đợi: hỏi lại bằng popup trước khi làm
$("mclr").addEventListener("click", () => moPopup($("mc1")));
$("mc1n").addEventListener("click", () => dongPopup($("mc1")));
$("mc1y").addEventListener("click", () => {
  TEN.forEach((_, k) => setM(k, 0));
  dongPopup($("mc1"));
});
$("madd").addEventListener("click", async () => {
  const items = [...document.querySelectorAll("#mb input")]
    .map((x, k) => ({ ten: TEN[k], qty: +x.value }))
    .filter((x) => x.qty > 0);
  $("madd").disabled = true;
  const r = await api("/api/preview", { to: $("who").value, items });
  $("madd").disabled = false;
  if (!r.ok) {
    $("mtot").textContent = r.error || "Không đặt được món.";
    return;
  }
  moNhap("menu", r, $("who").selectedOptions[0].textContent);
});
$("mc2n").addEventListener("click", () => dongPopup($("mc2")));
$("mc2y").addEventListener("click", async () => {
  if (!C.nhap) return;
  $("mc2y").disabled = true;
  const r = await api("/api/confirm", { token: C.nhap.token });
  $("mc2y").disabled = false;
  if (!r.ok) {
    loi("mc2e", r.error || "Không thêm được món.");
    return;
  }
  dongPopup($("mc2"));
  if (C.nhap.nguon === "menu") {
    TEN.forEach((_, k) => setM(k, 0));
    dongPopup($("mm"));
  }
  C.nhap = null;
  batDauHoi();
});
["mc1", "mc2"].forEach((id) =>
  $(id).addEventListener("click", (e) => {
    if (e.target === $(id)) dongPopup($(id));
  }),
);

// Nhật ký: mở rộng / thu nhỏ
$("lb").addEventListener("click", () => moRong(!C.all));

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

// Gợn sóng khi nhấn nút
document.addEventListener("pointerdown", (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled || giam()) return;
  const r = b.getBoundingClientRect(),
    k = Math.max(r.width, r.height);
  const g = document.createElement("span");
  g.className = "gon";
  Object.assign(g.style, {
    width: k + "px",
    height: k + "px",
    left: e.clientX - r.left - k / 2 + "px",
    top: e.clientY - r.top - k / 2 + "px",
  });
  b.appendChild(g);
  setTimeout(() => g.remove(), 600);
});

// Khởi động: bắt đầu hỏi máy chủ trạng thái
batDauHoi();
