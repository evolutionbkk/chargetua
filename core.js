// ตรรกะล้วน ไม่แตะหน้าจอ
window.EV = (() => {
  const rad = d => d * Math.PI / 180;
  function distanceKm(a, b) {
    const x = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
    return 12742 * Math.asin(Math.min(1, Math.sqrt(x)));
  }
  // f: {q, op, socket, minKw, unknown} → {list, unknownCount} · unknownCount = สถานีที่อาจตรงแต่ข้อมูลไม่ครบ
  function filterStations(stations, f, opName = () => "") {
    const q = (f.q || "").trim().toLowerCase();
    let unknownCount = 0;
    const list = stations.filter(s => {
      if (f.op && s.op !== f.op) return false;
      if (q && ![s.name, s.brand, opName(s.op), s.district, s.province].some(v => v && v.toLowerCase().includes(q))) return false;
      if (f.socket && s.sockets && !s.sockets.includes(f.socket)) return false;
      if (f.minKw && s.kw && s.kw < f.minKw) return false;
      if ((f.socket && !s.sockets) || (f.minKw && !s.kw)) { unknownCount++; return !!f.unknown; }
      return true;
    });
    return { list, unknownCount };
  }
  // เรียงตามระยะ โดยมีแอปแล้ว = เสมือนใกล้ขึ้น 3 กม. หัวตรง = 2 กม. หัวไม่ตรง = ไกลขึ้น 15 กม.
  function rankStations(stations, origin, car = {}) {
    const apps = car.apps || [], sockets = car.sockets || [];
    return stations.map(s => {
      const km = distanceKm(origin, s);
      const hasApp = apps.includes(s.op);
      const fits = !sockets.length || !s.sockets ? null : s.sockets.some(x => sockets.includes(x));
      const rank = km - (hasApp ? 3 : 0) - (fits === true ? 2 : fits === false ? -15 : 0);
      return { s, km, hasApp, fits, rank };
    }).sort((a, b) => a.rank - b.rank);
  }
  // การชาร์จจำลอง: เวลาเดินเร็ว 60 เท่า ราคาสมมติ
  const demo = {
    price: 8, speed: 60,
    start: (kw, targetKwh, now) => ({ kw, targetKwh, startedAt: now, stoppedAt: null }),
    status(x, now) {
      const sec = Math.max(0, ((x.stoppedAt ?? now) - x.startedAt) / 1000) * demo.speed;
      const kwh = Math.min(x.targetKwh, x.kw * sec / 3600);
      const done = kwh >= x.targetKwh;
      return { kwh, baht: Math.round(kwh * demo.price * 100) / 100, minutes: kwh / x.kw * 60, progress: kwh / x.targetKwh, done, ended: done || x.stoppedAt !== null };
    },
    stop: (x, now) => ({ ...x, stoppedAt: x.stoppedAt ?? now })
  };
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  // ค่ายที่ผู้ใช้กำลังดู: จากตัวกรองค่าย หรือคำค้นที่ตรงชื่อ/ชื่อเรียกของค่ายเดียว
  function focusOperator(f, operators, alias = {}) {
    if (f.op) return f.op;
    const q = (f.q || "").trim().toLowerCase();
    if (q.length < 2) return null;
    const hit = operators.filter(o => (o.name + " " + (alias[o.id] || "")).toLowerCase().includes(q));
    return hit.length === 1 ? hit[0].id : null;
  }
  return { distanceKm, filterStations, rankStations, focusOperator, demo, esc };
})();
