(() => {
const $ = s => document.querySelector(s), { esc } = EV, body = document.body;
const OP = Object.fromEntries(OPERATORS.map(o => [o.id, o])), opName = id => OP[id]?.name;
const ALIAS = window.OP_ALIAS || {}, NET = window.OP_NETWORK || {}, opSearch = id => id ? [opName(id), ALIAS[id]].filter(Boolean).join(" ") : "";
const ST = Object.fromEntries(STATIONS.map(s => [s.id, s]));
const mark = n => (n.match(/[A-Za-z0-9ก-ฮ]/g) || ["?"]).slice(0, 2).join("").toUpperCase();
const provinceOf = q => PROVINCES.find(p => { const t = q.trim().toLowerCase(); return t.length > 1 && (p[0].includes(t) || p[1].toLowerCase().startsWith(t)) || (/^(กทม\.?|กรุงเทพฯ?)$/.test(t) && p[1] === "Bangkok"); });
let car = { name: "", sockets: [], apps: [] };
try { car = { ...car, ...JSON.parse(localStorage.getItem("ev-car") || "{}") }; } catch {}
const saveCar = () => { try { localStorage.setItem("ev-car", JSON.stringify(car)); return true; } catch { return false; } };
let me = null, unknown = false, session = null, timer = null, map = null, layer = null, pins = {};
let center = { lat: 13.7563, lon: 100.5018 };

const title = s => s.name || (s.op ? `สถานี ${opName(s.op)}` : s.brand ? `สถานี ${s.brand}` : "สถานีชาร์จ (ไม่ระบุค่าย)");
const place = s => [s.district, s.province].filter(Boolean).join(" ");
const km = d => d < 1 ? `${Math.round(d * 1000)} ม.` : `${d < 10 ? d.toFixed(1) : Math.round(d).toLocaleString("th")} กม.`;
const chip = s => `<span class="mark" style="--c:${OP[s.op]?.color || "#5c6b64"}" aria-hidden="true">${esc(s.op ? mark(opName(s.op)) : "?")}</span>`;

function filtered() {
  const q = $("#q").value, p = provinceOf(q);
  return EV.filterStations(STATIONS, { q: p ? p[0] : q, op: $("#f-op").value, socket: $("#f-socket").value, minKw: +$("#f-kw").value, unknown }, opSearch);
}
function drawPins(list) {
  if (!map) return;
  const ids = new Set(list.map(s => s.id));
  for (const s of STATIONS) {
    if (!pins[s.id]) pins[s.id] = L.marker([s.lat, s.lon], { title: title(s), icon: L.divIcon({ className: "pin", iconSize: [30, 30], html: s.op ? esc(mark(opName(s.op))) : "?" }) })
      .on("add", e => e.target.getElement().style.setProperty("--c", OP[s.op]?.color || "#5c6b64")).on("click", () => location.hash = "s/" + s.id);
    ids.has(s.id) ? pins[s.id].addTo(layer) : pins[s.id].remove();
  }
  selectPin();
}
function selectPin() { const id = location.hash.slice(3); for (const k in pins) pins[k].getElement()?.classList.toggle("sel", k === id); }

function showList() {
  const { list, unknownCount } = filtered(), rows = EV.rankStations(list, me || center, car).slice(0, 40);
  const none = !rows.length;
  $("#view").innerHTML = `<h2>${none ? "ไม่พบสถานีที่ตรง" : `พบ ${list.length} สถานี`}</h2>
  <p class="sub">${none ? "ลองลดตัวกรอง หรือค้นด้วยชื่อจังหวัด" : `ระยะทางตรงจาก${me ? "ตำแหน่งของคุณ" : "กลางแผนที่"}`}</p>
  ${coverage()}
  ${unknownCount ? `<div class="note">อีก ${unknownCount} สถานีไม่ระบุหัวชาร์จหรือกำลังไฟ จึงอาจตรงหรือไม่ตรงก็ได้<br><button class="link" id="unk" type="button">${unknown ? "ซ่อนสถานีเหล่านี้" : "แสดงสถานีเหล่านี้ด้วย"}</button></div>` : ""}
  <ul class="rows">${rows.map(r => `<li><a class="row" href="#s/${r.s.id}">${chip(r.s)}<span><b>${esc(title(r.s))}</b>
    <span class="sub">${esc([place(r.s), r.s.sockets?.join(", "), r.s.kw && r.s.kw + " kW"].filter(Boolean).join(" · ") || "ยังไม่มีรายละเอียด")}</span>
    ${r.hasApp ? '<span class="tag"> มีแอปแล้ว</span>' : ""}${r.fits === true ? '<span class="tag"> ใช้กับรถได้</span>' : r.fits === false ? '<span class="tag no"> หัวไม่ตรงกับรถ</span>' : ""}</span><span class="km">${km(r.km)}</span></a></li>`).join("")}</ul>
  ${list.length > 40 ? `<p class="sub">แสดง 40 แห่งแรก เลื่อนแผนที่เพื่อดูบริเวณอื่น</p>` : ""}`;
  if ($("#unk")) $("#unk").onclick = () => { unknown = !unknown; refresh(); };
}
// บอกตรง ๆ ว่าแผนที่มีสาขาของค่ายนี้เท่าไร และให้ไปดูครบในแอปของค่าย
function coverage() {
  const id = EV.focusOperator && EV.focusOperator({ op: $("#f-op").value, q: $("#q").value }, OPERATORS, ALIAS), o = OP[id];
  if (!o) return "";
  const n = STATIONS.filter(s => s.op === id).length, net = NET[id];
  return `<div class="note">แผนที่มี ${esc(o.name)} ${n} แห่ง จากข้อมูลเปิด (OpenStreetMap, Open Charge Map)${net ? ` แต่ค่ายประกาศว่ามี${esc(net.n)} (<a href="${net.src}" ${ext}>ข่าว ${esc(net.asof)}</a>)` : " อาจยังไม่ครบทุกสาขา"} ดูครบทุกสาขาได้ในแอปของค่าย<br>${appButtons(o)}</div>`;
}
function refresh() {
  for (const e of document.querySelectorAll("#filters select")) e.classList.toggle("on", !!e.value);
  drawPins(filtered().list);
  if (!location.hash.slice(1)) showList();
}
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), android = /Android/.test(navigator.userAgent);
const iosUrl = o => o.ios ? `https://apps.apple.com/th/app/id${o.ios}` : `https://apps.apple.com/th/iphone/search?term=${encodeURIComponent(o.name)}`;
const droidUrl = o => `https://play.google.com/store/search?c=apps&gl=TH&q=${encodeURIComponent(o.name + (/EV|charge/i.test(o.name) ? "" : " EV charge"))}`;
const ext = 'target="_blank" rel="noopener"';
function appButtons(o) {
  const a = (url, text, main) => `<a class="btn ${main ? "main" : ""}" href="${url}" ${ext}>${text}</a>`;
  if (ios) return a(iosUrl(o), `${o.ios ? "ไปแอป" : "ค้นแอป"} ${esc(o.name)}`, 1);
  if (android) return a(droidUrl(o), `ค้นแอป ${esc(o.name)} ใน Play Store`, 1);
  return a(iosUrl(o), `แอป ${esc(o.name)} สำหรับ iPhone`, 1) + a(droidUrl(o), "ค้นใน Play Store สำหรับ Android");
}
function showStation(s) {
  const o = OP[s.op], dd = (v, none = "ไม่มีข้อมูล") => v ? `<dd>${esc(v)}</dd>` : `<dd class="q">${none}</dd>`;
  const hours = s.hours === "24/7" ? "ตลอด 24 ชั่วโมง" : s.hours, fits = s.sockets && car.sockets.length ? s.sockets.some(x => car.sockets.includes(x)) : null;
  $("#view").innerHTML = `<div class="head">${chip(s)}<div><h2>${esc(title(s))}</h2><p class="sub">${esc([place(s), me && `ห่างจากคุณ ${km(EV.distanceKm(me, s))} (ระยะตรง)`].filter(Boolean).join(" · "))}</p></div><a class="close" href="#" aria-label="ปิด">×</a></div>
  ${fits === false ? '<p class="note tag no">หัวชาร์จที่ระบุไว้ไม่ตรงกับรถของคุณ</p>' : ""}
  ${o ? appButtons(o) + `<p class="sub">${s.sure ? "" : `คาดว่าเป็นของ ${esc(o.name)} จากชื่อ “${esc(s.brand || s.name)}” โปรดดูป้ายที่ตู้อีกครั้ง `}ถ้ามีแอปแล้ว กด “เปิด” ในหน้าสโตร์</p>`
    : `<p class="note">ยังไม่ทราบว่าต้องใช้แอปไหน ดูชื่อค่ายที่ตู้แล้วเลือกจาก<a href="#apps">แอปทุกค่าย</a></p>`}
  <a class="btn" href="https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}" ${ext}>นำทางด้วย Google Maps</a>
  <dl><dt>หัวชาร์จ</dt>${dd(s.sockets?.join(", "))}<dt>กำลังไฟสูงสุด</dt>${dd(s.kw && s.kw + " kW")}<dt>จำนวนช่อง</dt>${dd(s.cap)}<dt>เวลาเปิด</dt>${dd(hours)}
  <dt>ค่าบริการ</dt>${dd(s.cost || { yes: "มีค่าบริการ", no: "ไม่มีค่าบริการ" }[s.fee])}${s.access === "customers" ? "<dt>การเข้าใช้</dt><dd>เฉพาะลูกค้าของสถานที่</dd>" : ""}<dt>ว่างหรือไม่</dt><dd class="q">ต้องดูในแอปของค่าย</dd></dl>
  <a class="btn" href="#demo/${s.id}">ลองชาร์จแบบจำลอง</a>
  <p class="sub" style="margin-top:12px">${sources(s)} อาจไม่ตรงกับปัจจุบัน</p>`;
}
function sources(s) {
  const osm = s.id[0] !== "c" && `<a href="https://www.openstreetmap.org/${{ n: "node", w: "way", r: "relation" }[s.id[0]]}/${s.id.slice(1)}" ${ext}>OpenStreetMap</a>${s.checked ? ` (ตรวจ ${esc(s.checked)})` : ""}`;
  const ocm = s.ocm && `<a href="https://openchargemap.org/site/poi/details/${+s.ocm}" ${ext}>Open Charge Map</a>${s.ocmBy && !/open charge map/i.test(s.ocmBy) ? ` ผ่าน ${esc(s.ocmBy)}` : ""}${s.verified ? ` (ตรวจ ${esc(s.verified)})` : ""}`;
  return "ข้อมูลจาก " + [osm, ocm].filter(Boolean).join(" และ ");
}
function showApps() {
  const have = car.apps.length;
  $("#view").innerHTML = `<h1>แอปทุกค่าย</h1><p class="sub">รวม ${OPERATORS.length} ค่าย แตะชื่อเพื่อไปหน้าแอป${have ? ` · คุณมีแล้ว ${have} แอป` : ""}</p>
  <label class="field"><span>ค้นชื่อค่าย</span><input id="aq" type="search" autocomplete="off"></label><ul class="rows" id="alist"></ul>`;
  const draw = () => { const q = $("#aq").value.trim().toLowerCase(), l = OPERATORS.filter(o => opSearch(o.id).toLowerCase().includes(q)).sort((a, b) => car.apps.includes(b.id) - car.apps.includes(a.id));
    $("#alist").innerHTML = l.map(o => `<li><a class="row" href="${android ? droidUrl(o) : iosUrl(o)}" ${ext}><span class="mark" style="--c:${o.color}" aria-hidden="true">${mark(o.name)}</span><span><b>${esc(o.name)}</b><span class="sub">${android || !o.ios ? "ค้นชื่อในสโตร์" : "หน้าแอปใน App Store"}</span>${car.apps.includes(o.id) ? '<span class="tag"> มีแอปแล้ว</span>' : ""}</span></a></li>`).join("") || '<li class="note">ไม่พบค่ายนี้</li>'; };
  $("#aq").oninput = draw; draw();
}
function showCar() {
  const box = (n, v, t, on) => `<label><input type="checkbox" name="${n}" value="${v}" ${on ? "checked" : ""}>${esc(t)}</label>`;
  $("#view").innerHTML = `<h1>รถของฉัน</h1><p class="sub">เมื่อระยะใกล้เคียงกัน ตู้ที่คุณใช้ได้จะขึ้นก่อน ข้อมูลเก็บไว้ในเครื่องนี้เท่านั้น</p>
  <form id="carf"><label class="field"><span>รุ่นรถ</span><input name="name" maxlength="60" value="${esc(car.name)}" placeholder="เช่น BYD Dolphin"></label>
  <fieldset><legend>หัวชาร์จที่รถใช้ได้</legend><div class="checks">${["CCS2", "Type 2", "CHAdeMO"].map(x => box("sockets", x, x, car.sockets.includes(x))).join("")}</div></fieldset>
  <fieldset><legend>แอปที่มีในเครื่อง</legend><div class="checks">${OPERATORS.map(o => box("apps", o.id, o.name, car.apps.includes(o.id))).join("")}</div></fieldset></form><p class="sub" id="saved" role="status" style="margin-top:16px"></p>`;
  $("#carf").onsubmit = e => e.preventDefault();
  $("#carf").oninput = e => { const d = new FormData(e.currentTarget); car = { name: d.get("name"), sockets: d.getAll("sockets"), apps: d.getAll("apps") }; $("#saved").textContent = saveCar() ? "บันทึกแล้ว" : "เบราว์เซอร์นี้ไม่ยอมให้บันทึก ข้อมูลจะหายเมื่อปิดหน้า"; };
}

// ---------- โหมดสาธิต ----------
const SIM = '<div class="sim">จำลองเท่านั้น ไม่ได้สั่งตู้จริงและไม่ตัดเงิน</div>';
function demoPage(html, cls = "") { const d = $("#demo"); d.className = cls; d.innerHTML = SIM + html; d.hidden = false; d.scrollTop = 0; (d.querySelector("h1") || d).setAttribute("tabindex", "-1"); d.querySelector("h1")?.focus({ preventScroll: true }); }
function endDemo() { clearInterval(timer); session = null; $("#demo").hidden = true; }
function demoStart(s) {
  clearInterval(timer);
  const kw = s.kw || 50;
  demoPage(`<form class="demo-in"><h1>ชาร์จที่ ${esc(title(s))}</h1><p class="sub">เมื่อเชื่อมกับค่ายนี้แล้ว การสแกน QR ที่ตู้จะพามาหน้านี้</p>
  <dl><dt>กำลังไฟ</dt><dd>${kw} kW${s.kw ? "" : " (สมมติ)"}</dd><dt>ราคา</dt><dd>${EV.demo.price} บาท/หน่วย (สมมติ)</dd></dl>
  <fieldset><legend>ต้องการชาร์จเท่าไร</legend><div class="opts">${[10, 20, 40].map(n => `<label><input type="radio" name="n" value="${n}" ${n === 20 ? "checked" : ""}><span>${n} kWh</span></label>`).join("")}</div></fieldset>
  <p class="note" id="est"></p><div class="push"><button class="btn main">เริ่มชาร์จจำลอง</button><a class="btn" href="#s/${s.id}">ยกเลิก</a></div></form>`);
  const f = $("#demo form"), n = () => +new FormData(f).get("n"), est = () => $("#est").textContent = `ประมาณ ${n() * EV.demo.price} บาท ใช้เวลาราว ${Math.ceil(n() / kw * 60)} นาที ในการจำลองนี้เวลาเดินเร็วขึ้น ${EV.demo.speed} เท่า`;
  f.oninput = est; est();
  f.onsubmit = e => { e.preventDefault(); session = EV.demo.start(kw, n(), Date.now()); demoRun(s); };
}
function demoRun(s) {
  demoPage(`<div id="fill"></div><div class="demo-in"><h1>กำลังชาร์จ</h1><p>${esc(title(s))}</p><p class="big" style="margin-top:auto"><span id="kwh">0.0</span><small>kWh</small></p><div class="stats"><div><small>ค่าไฟ</small><span id="baht"></span></div><div><small>เวลา</small><span id="min"></span></div><div><small>เป้าหมาย</small>${session.targetKwh} kWh</div></div><div class="push"><button class="btn" type="button" id="stop">หยุดชาร์จ</button></div></div>`, "charging");
  const tick = () => { const x = EV.demo.status(session, Date.now()); $("#kwh").textContent = x.kwh.toFixed(1); $("#baht").textContent = x.baht.toFixed(2) + " บาท"; $("#min").textContent = Math.floor(x.minutes) + " นาที"; $("#fill").style.transform = `scaleY(${x.progress})`; if (x.done) demoBill(s); };
  $("#stop").onclick = () => { session = EV.demo.stop(session, Date.now()); demoBill(s); };
  timer = setInterval(tick, 200); tick();
}
function demoBill(s) {
  clearInterval(timer);
  const x = EV.demo.status(session, Date.now()), zero = x.baht === 0;
  demoPage(`<div class="demo-in"><h1>ชาร์จเสร็จแล้ว</h1><p class="sub">${esc(title(s))}</p><p class="big">${x.baht.toFixed(2)}<small>บาท</small></p>
  <dl><dt>พลังงาน</dt><dd>${x.kwh.toFixed(2)} kWh</dd><dt>เวลา</dt><dd>${Math.round(x.minutes)} นาที</dd><dt>ราคา</dt><dd>${EV.demo.price} บาท/หน่วย (สมมติ)</dd></dl>
  <div class="push">${zero ? "" : '<button class="btn main" type="button" id="pay">จ่ายแบบจำลอง</button>'}<a class="btn" href="#s/${s.id}">${zero ? "กลับไปหน้าสถานี" : "ออกจากการสาธิต"}</a></div></div>`);
  if (!zero) $("#pay").onclick = () => demoPage(`<div class="demo-in"><h1>จบการสาธิต</h1><p style="margin-top:8px">ในระบบจริง ใบเสร็จ ${x.baht.toFixed(2)} บาทจะอยู่ตรงนี้ ไม่ว่าจะชาร์จกับค่ายไหน</p><div class="push"><a class="btn main" href="#s/${s.id}">กลับไปหน้าสถานี</a><a class="btn" href="#">ดูสถานีอื่น</a></div></div>`);
}

// ---------- เส้นทาง ----------
function route() {
  const [p, id] = location.hash.slice(1).split("/"), s = ST[id];
  if (p !== "demo") endDemo();
  if ((p === "s" || p === "demo") && !s) return location.replace("#");
  const full = p === "apps" || p === "car";
  body.classList.toggle("full", full);
  for (const a of document.querySelectorAll("#tabs a")) a.getAttribute("href") === (full ? "#" + p : "#") ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  if (p === "demo") return demoStart(s);
  $("#view").scrollTop = 0;
  if (p === "s") { setSmall(false); showStation(s); if (map) { map.setView([s.lat, s.lon], Math.max(map.getZoom(), 14)); } }
  else if (p === "apps") showApps(); else if (p === "car") showCar(); else showList();
  selectPin();
}
function setSmall(v) { body.classList.toggle("small", v); $("#grip").setAttribute("aria-expanded", !v); map?.invalidateSize({ pan: false }); }

const counts = {}; STATIONS.forEach(s => counts[s.op] = (counts[s.op] || 0) + 1);
$("#f-op").innerHTML = '<option value="">ทุกค่าย</option>' + OPERATORS.filter(o => counts[o.id]).map(o => `<option value="${o.id}">${esc(o.name)} (${counts[o.id]})</option>`).join("");
if (window.L) {
  map = L.map("map", { zoomControl: false, maxZoom: 19 }).setView([center.lat, center.lon], 11);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
  layer = L.layerGroup().addTo(map);
  const zoomed = () => $("#map").classList.toggle("far", map.getZoom() < 11); map.on("zoomend", zoomed); zoomed();
  map.on("moveend", () => { const c = map.getCenter(); center = { lat: c.lat, lon: c.lng }; if (!me && !location.hash.slice(1)) showList(); });
} else $("#map").innerHTML = '<p class="fallback">โหลดแผนที่ไม่ได้ ตรวจอินเทอร์เน็ตแล้วเปิดใหม่ ระหว่างนี้ยังใช้รายการด้านล่างได้</p>';
for (const e of document.querySelectorAll("#filters select")) e.onchange = () => { unknown = false; refresh(); };
let wait; $("#q").oninput = () => { clearTimeout(wait); wait = setTimeout(refresh, 200); };
$("#search").onsubmit = e => {
  e.preventDefault(); $("#q").blur(); clearTimeout(wait); refresh(); setSmall(false);
  const p = provinceOf($("#q").value), l = filtered().list; if (!map || !$("#q").value.trim()) return;
  if (l.length) map.fitBounds(l.map(s => [s.lat, s.lon]), { maxZoom: 14, paddingTopLeft: [30, innerWidth < 800 ? 130 : 30], paddingBottomRight: [30, 30] }); else if (p) map.setView([p[2], p[3]], 9);
};
$("#grip").onclick = () => setSmall(!body.classList.contains("small"));
let dot; $("#locate").onclick = () => {
  const fail = m => { $("#view .sub") && !location.hash.slice(1) && ($("#view .sub").textContent = m); };
  if (!navigator.geolocation) return fail("เครื่องนี้ไม่รองรับการหาตำแหน่ง ใช้กลางแผนที่แทน");
  navigator.geolocation.getCurrentPosition(g => { me = { lat: g.coords.latitude, lon: g.coords.longitude }; $("#locate").classList.add("on");
    if (map) { dot?.remove(); dot = L.marker([me.lat, me.lon], { interactive: false, icon: L.divIcon({ className: "me", iconSize: [20, 20] }) }).addTo(map); map.setView([me.lat, me.lon], 13); } refresh(); },
    () => fail("หาตำแหน่งไม่ได้ ตรวจสิทธิ์ตำแหน่งของเบราว์เซอร์ ตอนนี้วัดจากกลางแผนที่"), { timeout: 10000, maximumAge: 60000 });
};
addEventListener("hashchange", route); refresh(); route();
})();
