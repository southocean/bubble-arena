/* Xuyên Việt: route building with coloured train cards and destination tickets on an original map of Vietnam
   (plus Viêng Chăn and Phnôm Pênh as border cities). Pure state machine on the room (s.xv).
   Stages: tickets (everyone gets 3 vé, keeps at least 2, all at once) → play (one action per turn: rút 2 thẻ toa,
   chiếm 1 chặng, or rút 3 vé and keep at least 1) → end (a player ends a turn with ≤ 2 toa: everyone, them included,
   gets one last turn). Scoring: chặng 1/2/3/4/5/6 → 1/2/4/7/10/15, finished vé +, unfinished −, Đường Dài Nhất +10.
   Double routes: one side only with 2–3 players; never both sides for one player.
   Browser: window.XuyenViet = make(window.Engine). Node: require(...)(E). */
(function (root) {
  'use strict';

  /* ---------- the maps: real latitude/longitude, projected; a few crowded cities nudged apart ----------
     Each map: cities [id, name, lat, lon, [nudge x, y], label side (r/l/t/b), abroad?], routes [a, b, length, colour or
     [colour, colour] for a double route, bend (units; + bulges right of a→b), 'w' (runs off one edge of the map and in at
     the other)], tickets [a, b, points?] (points follow the shortest way when left out). The rules never change per map. */
  const MAPS = {};
  // the shortest way between two cities on a map (route lengths; cost(r) can close a route with null)
  function dist(M, a, b, cost) {
    const d = {}, done = {}; Object.keys(M.CITIES).forEach(c => { d[c] = Infinity; }); d[a] = 0;
    for (;;) {
      let u = null; Object.keys(d).forEach(c => { if (!done[c] && d[c] < Infinity && (u === null || d[c] < d[u])) u = c; });
      if (u === null || u === b) break;
      done[u] = 1;
      M.ROUTES.forEach(r => {
        if (r.a !== u && r.b !== u) return;
        const w = cost ? cost(r) : r.len; if (w == null) return;
        const v = r.a === u ? r.b : r.a; if (d[u] + w < d[v]) d[v] = d[u] + w;
      });
    }
    return d[b];
  }
  function defMap(d) {
    const pr = d.proj, proj = (lat, lon) => [+((lon - pr[0]) * pr[2]).toFixed(1), +((pr[1] - lat) * pr[3]).toFixed(1)];
    const CITIES = {};
    d.cities.forEach(c => { const p = proj(c[2], c[3]); CITIES[c[0]] = { id: c[0], name: c[1], lat: c[2], lon: c[3], x: +(p[0] + c[4][0]).toFixed(1), y: +(p[1] + c[4][1]).toFixed(1), side: c[5], abroad: !!c[6] }; });
    const ROUTES = [];   // one entry per side: {id, a, b, len, color, twin (the other side's id) or null, k (offset side), bend, wrap}
    d.routes.forEach((r, i) => {
      const base = 'r' + (i + 1), wrap = r[5] === 'w';
      if (Array.isArray(r[3])) {
        ROUTES.push({ id: base + 'a', a: r[0], b: r[1], len: r[2], color: r[3][0], twin: base + 'b', k: -1, bend: r[4] || 0, wrap });
        ROUTES.push({ id: base + 'b', a: r[0], b: r[1], len: r[2], color: r[3][1], twin: base + 'a', k: 1, bend: r[4] || 0, wrap });
      } else ROUTES.push({ id: base, a: r[0], b: r[1], len: r[2], color: r[3], twin: null, k: 0, bend: r[4] || 0, wrap });
    });
    const RT = {}; ROUTES.forEach(r => { RT[r.id] = r; });
    const M = { id: d.id, name: d.name, proj, W: d.W, H: d.H, CITIES, ROUTES, RT };
    // destination tickets: the points follow the shortest way (long ones a little cheaper per car)
    M.TICKETS = d.tickets.map((t, i) => {
      const dd = dist(M, t[0], t[1]);
      return { id: 't' + (i + 1), a: t[0], b: t[1], len: dd, pts: t[2] || (dd <= 12 ? dd : Math.round(12 + (dd - 12) * 0.7)) };
    });
    M.TK = {}; M.TICKETS.forEach(t => { M.TK[t.id] = t; });
    MAPS[d.id] = M;
    return M;
  }

  /* Việt Nam (plus Viêng Chăn and Phnôm Pênh as border cities): 1° lat = 30 units, 1° lon = 30·cos(16°) */
  const VN_CITIES = [
    ['laocai', 'Lào Cai', 22.48, 103.97, [0, 0], 'l'], ['hagiang', 'Hà Giang', 22.82, 104.98, [0, 0], 't'],
    ['caobang', 'Cao Bằng', 22.67, 106.26, [0, 0], 'r'], ['langson', 'Lạng Sơn', 21.85, 106.76, [0, 0], 'r'],
    ['dienbien', 'Điện Biên', 21.39, 103.02, [0, 0], 'b'], ['sonla', 'Sơn La', 21.33, 103.91, [0, 0], 'b'],
    ['thainguyen', 'Thái Nguyên', 21.59, 105.85, [3, -4], 'l'], ['hanoi', 'Hà Nội', 21.03, 105.85, [0, 0], 'l'],
    ['haiphong', 'Hải Phòng', 20.86, 106.68, [1, 3], 'r'], ['halong', 'Hạ Long', 20.95, 107.08, [10, -7], 'r'],
    ['namdinh', 'Nam Định', 20.42, 106.17, [8, 9], 'r'], ['ninhbinh', 'Ninh Bình', 20.25, 105.97, [-6, -2], 'l'],
    ['thanhhoa', 'Thanh Hóa', 19.81, 105.78, [-3, 6], 'l'], ['vinh', 'Vinh', 18.68, 105.68, [0, 0], 'l'],
    ['donghoi', 'Đồng Hới', 17.47, 106.62, [0, 0], 'l'], ['hue', 'Huế', 16.46, 107.59, [0, 0], 'l'],
    ['danang', 'Đà Nẵng', 16.05, 108.20, [-2, -2], 't'], ['hoian', 'Hội An', 15.88, 108.33, [2, 10], 'r'],
    ['quangngai', 'Quảng Ngãi', 15.12, 108.80, [-1, 8], 'r'], ['quynhon', 'Quy Nhơn', 13.78, 109.22, [-3, 0], 'r'],
    ['kontum', 'Kon Tum', 14.35, 108.00, [-5, -5], 'l'], ['pleiku', 'Pleiku', 13.98, 108.00, [1, 3], 'l'],
    ['bmt', 'Buôn Ma Thuột', 12.67, 108.04, [0, 0], 'l'], ['nhatrang', 'Nha Trang', 12.24, 109.19, [-3, 0], 'r'],
    ['dalat', 'Đà Lạt', 11.94, 108.44, [0, 0], 'b'], ['phanthiet', 'Phan Thiết', 10.93, 108.10, [-2, -2], 'r'],
    ['vungtau', 'Vũng Tàu', 10.35, 107.08, [0, 0], 'b'], ['hcm', 'TP.HCM', 10.78, 106.70, [-2, 0], 't'],
    ['tayninh', 'Tây Ninh', 11.31, 106.10, [0, 0], 'l'], ['cantho', 'Cần Thơ', 10.03, 105.78, [0, 0], 'b'],
    ['rachgia', 'Rạch Giá', 10.01, 105.08, [0, 0], 'l'], ['camau', 'Cà Mau', 9.18, 105.15, [0, 0], 'l'],
    ['vientiane', 'Viêng Chăn', 17.97, 102.61, [0, 0], 'b', 1], ['phnompenh', 'Phnôm Pênh', 11.56, 104.92, [0, 0], 'l', 1]
  ];
  // the colours: 8 card colours, xam = any one colour (grey routes), loco = Đầu Máy (wild)
  const COLORS = ['do', 'cam', 'vang', 'luc', 'lam', 'tim', 'trang', 'den'];
  const CNAME = { do: 'Đỏ', cam: 'Cam', vang: 'Vàng', luc: 'Xanh lá', lam: 'Xanh dương', tim: 'Tím', trang: 'Trắng', den: 'Đen', xam: 'Xám', loco: 'Đầu Máy' };
  // [a, b, length, colour or [colour, colour] for a double route, bend (units; + bulges right of a→b)]
  const VN_ROUTES = [
    ['laocai', 'hagiang', 2, 'tim'], ['hagiang', 'caobang', 3, 'cam'], ['caobang', 'langson', 2, 'luc'],
    ['laocai', 'sonla', 2, 'xam'], ['laocai', 'dienbien', 2, 'do'], ['dienbien', 'sonla', 2, 'vang'],
    ['sonla', 'hanoi', 3, 'lam'], ['laocai', 'hanoi', 4, 'trang', 6], ['hagiang', 'thainguyen', 3, 'den'],
    ['caobang', 'thainguyen', 2, 'xam'], ['langson', 'hanoi', 2, 'tim'], ['thainguyen', 'hanoi', 1, 'xam'],
    ['langson', 'thainguyen', 1, 'cam'], ['langson', 'halong', 2, 'lam'], ['hanoi', 'haiphong', 2, 'luc'],
    ['haiphong', 'halong', 1, 'xam'], ['hanoi', 'ninhbinh', 2, ['do', 'den']], ['haiphong', 'namdinh', 1, 'xam'],
    ['namdinh', 'ninhbinh', 1, 'xam'], ['hanoi', 'namdinh', 2, 'cam'], ['ninhbinh', 'thanhhoa', 2, ['lam', 'vang']],
    ['namdinh', 'thanhhoa', 2, 'tim'], ['sonla', 'thanhhoa', 4, 'luc', 16], ['dienbien', 'vientiane', 5, 'trang'],
    ['vinh', 'vientiane', 4, 'den'], ['thanhhoa', 'vinh', 2, ['cam', 'trang']], ['vinh', 'donghoi', 3, ['vang', 'tim']],
    ['donghoi', 'hue', 2, ['den', 'lam']], ['hue', 'danang', 1, ['xam', 'xam']], ['danang', 'hoian', 1, 'xam'],
    ['hoian', 'quangngai', 1, 'cam'], ['danang', 'quangngai', 2, ['do', 'trang'], -9], ['quangngai', 'quynhon', 2, ['luc', 'cam']],
    ['quynhon', 'nhatrang', 3, ['den', 'vang']], ['nhatrang', 'phanthiet', 3, ['lam', 'do'], -5], ['phanthiet', 'hcm', 3, ['tim', 'luc']],
    ['hcm', 'vungtau', 1, 'xam'], ['phanthiet', 'vungtau', 2, 'cam'], ['hcm', 'tayninh', 1, 'xam'],
    ['hcm', 'cantho', 2, ['vang', 'den']], ['cantho', 'rachgia', 1, 'xam'], ['cantho', 'camau', 2, 'trang'],
    ['rachgia', 'camau', 2, 'lam'], ['rachgia', 'phnompenh', 3, 'luc'], ['cantho', 'phnompenh', 3, 'tim'],
    ['tayninh', 'phnompenh', 2, 'do'], ['tayninh', 'bmt', 4, 'vang'], ['hcm', 'dalat', 3, 'do'],
    ['phanthiet', 'dalat', 2, 'den'], ['dalat', 'nhatrang', 2, 'vang'], ['dalat', 'bmt', 2, 'xam'],
    ['bmt', 'nhatrang', 2, 'tim'], ['bmt', 'pleiku', 2, 'trang'], ['pleiku', 'kontum', 1, 'xam'],
    ['pleiku', 'quynhon', 2, 'do'], ['kontum', 'quangngai', 2, 'lam'], ['kontum', 'danang', 3, 'vang', 4],
    ['kontum', 'vientiane', 6, 'den', 14], ['phnompenh', 'pleiku', 5, 'cam'], ['donghoi', 'vientiane', 5, 'vang'],
    ['cantho', 'vungtau', 2, 'tim'], ['hue', 'kontum', 3, 'xam', 8], ['sonla', 'vinh', 4, 'xam', 10]
  ];
  const PTS = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 10, 6: 15 };

  // tickets: three from the brief fixed
  const VN_TICKETS = [
    ['hanoi', 'hcm', 20], ['laocai', 'camau', 22], ['dalat', 'hue', 9], ['hanoi', 'hue'], ['hanoi', 'danang'], ['haiphong', 'nhatrang'],
    ['halong', 'vungtau'], ['caobang', 'vinh'], ['langson', 'ninhbinh'], ['dienbien', 'haiphong'], ['sonla', 'thanhhoa'], ['hagiang', 'halong'],
    ['laocai', 'thainguyen'], ['vientiane', 'hanoi'], ['vientiane', 'danang'], ['vientiane', 'phnompenh'], ['phnompenh', 'hue'], ['phnompenh', 'nhatrang'],
    ['phnompenh', 'camau'], ['cantho', 'dalat'], ['rachgia', 'bmt'], ['camau', 'quynhon'], ['tayninh', 'pleiku'], ['vungtau', 'kontum'],
    ['phanthiet', 'quangngai'], ['nhatrang', 'donghoi'], ['quynhon', 'vinh'], ['hoian', 'hcm'], ['hue', 'cantho'], ['donghoi', 'dalat'],
    ['thanhhoa', 'pleiku'], ['ninhbinh', 'hoian'], ['namdinh', 'bmt'], ['thainguyen', 'donghoi'], ['dienbien', 'vientiane'], ['sonla', 'danang']
  ];
  defMap({ id: 'vn', name: 'Việt Nam', proj: [102.0, 23.6, 28.8, 30], W: 360, H: 456, cities: VN_CITIES, routes: VN_ROUTES, tickets: VN_TICKETS });

  /* Châu Âu: 1° lat = 13 units, 1° lon = 6.56 (stretched up and down so it fills a phone). Thế giới: 1° lat = 3.3 units, 1° lon = 1.36 (squeezed
     sideways so the world fits a phone; the Atlantic in the middle, no route across the Pacific). Colours were dealt
     out so each colour has about the same length on the board (≈ 18 toa each, the rest grey), tickets spread like
     the Việt Nam map's (7 short, 14 medium, 11 long, 4 very long). */
  const EU_CITIES = [
    ['luandon', 'Luân Đôn', 51.51, -0.13, [0, 0], 'b'], ['edinburgh', 'Edinburgh', 55.95, -3.19, [0, 0], 'r'], ['dublin', 'Đu-blin', 53.35, -6.26, [0, 0], 'l'],
    ['paris', 'Pa-ri', 48.86, 2.35, [0, 0], 'l'], ['bordeaux', 'Bordeaux', 44.84, -0.58, [0, 0], 'l'], ['marseille', 'Mác-xây', 43.3, 5.37, [0, 0], 'b'],
    ['madrid', 'Ma-đrít', 40.42, -3.7, [0, 0], 't'], ['lisboa', 'Lít-xbon', 38.72, -9.14, [0, 0], 'b'], ['barcelona', 'Bác-xê-lô-na', 41.39, 2.17, [0, 0], 'b'],
    ['sevilla', 'Sevilla', 37.39, -5.98, [0, 0], 'b'], ['amsterdam', 'Am-xtéc-đam', 52.37, 4.9, [0, 0], 't'], ['bruxelles', 'Brúc-xen', 50.85, 4.35, [0, 0], 'l'],
    ['frankfurt', 'Frankfurt', 50.11, 8.68, [0, 0], 'r'], ['hamburg', 'Hamburg', 53.55, 9.99, [0, 0], 't'], ['berlin', 'Béc-lin', 52.52, 13.4, [0, 0], 't'],
    ['munchen', 'Mu-ních', 48.14, 11.58, [0, 0], 'b'], ['zurich', 'Zürich', 47.37, 8.54, [0, 0], 'l'], ['venezia', 'Venezia', 45.44, 12.32, [0, 0], 'r'],
    ['roma', 'Rô-ma', 41.9, 12.5, [0, 0], 'l'], ['napoli', 'Na-pô-li', 40.85, 14.27, [0, 0], 'r'], ['palermo', 'Palermo', 38.12, 13.36, [0, 0], 'b'],
    ['vien', 'Viên', 48.21, 16.37, [0, 0], 't'], ['praha', 'Pra-ha', 50.08, 14.42, [0, 0], 'r'], ['budapest', 'Bu-đa-pét', 47.5, 19.04, [0, 0], 'r'],
    ['warszawa', 'Vác-sa-va', 52.23, 21.01, [0, 0], 'b'], ['gdansk', 'Gdańsk', 54.35, 18.65, [0, 0], 't'], ['kobenhavn', 'Cô-pen-ha-gen', 55.68, 12.57, [0, 0], 't'],
    ['oslo', 'Ô-xlô', 59.91, 10.75, [0, 0], 't'], ['stockholm', 'Xtốc-khôm', 59.33, 18.07, [0, 0], 't'], ['helsinki', 'Hen-xin-ki', 60.17, 24.94, [0, 0], 't'],
    ['riga', 'Ri-ga', 56.95, 24.11, [0, 0], 'r'], ['peterburg', 'Xanh Pê-téc-bua', 59.94, 30.32, [0, 0], 't'], ['matxcova', 'Mát-xcơ-va', 55.76, 37.62, [0, 0], 'b'],
    ['minsk', 'Min-xcơ', 53.9, 27.56, [0, 0], 'r'], ['kyiv', 'Ki-ép', 50.45, 30.52, [0, 0], 'r'], ['bucharest', 'Bu-ca-rét', 44.43, 26.1, [0, 0], 'r'],
    ['sofia', 'Xô-phi-a', 42.7, 23.32, [0, 0], 'l'], ['beograd', 'Bê-ô-grát', 44.79, 20.46, [0, 0], 'l'], ['athena', 'A-ten', 37.98, 23.73, [0, 0], 'b'],
    ['istanbul', 'I-xtan-bun', 41.01, 28.98, [0, 0], 'b']
  ];
  const EU_ROUTES = [
    ['dublin', 'edinburgh', 2, 'xam'], ['dublin', 'luandon', 2, 'den'], ['edinburgh', 'luandon', 3, 'trang'], ['edinburgh', 'oslo', 6, 'xam'],
    ['luandon', 'amsterdam', 2, 'xam'], ['luandon', 'paris', 2, ['do', 'tim']], ['paris', 'bruxelles', 1, 'trang'], ['amsterdam', 'bruxelles', 1, 'xam'],
    ['amsterdam', 'hamburg', 2, ['trang', 'luc']], ['bruxelles', 'frankfurt', 2, 'do'], ['paris', 'frankfurt', 3, ['luc', 'cam']], ['paris', 'bordeaux', 3, 'lam'],
    ['paris', 'marseille', 4, 'vang'], ['bordeaux', 'madrid', 3, 'vang'], ['bordeaux', 'marseille', 2, 'den'], ['madrid', 'lisboa', 3, 'do'],
    ['madrid', 'sevilla', 2, 'cam'], ['lisboa', 'sevilla', 2, 'xam'], ['madrid', 'barcelona', 3, 'tim'], ['barcelona', 'marseille', 2, ['lam', 'do']],
    ['marseille', 'zurich', 3, 'luc'], ['zurich', 'munchen', 1, 'xam'], ['zurich', 'frankfurt', 2, 'trang'], ['zurich', 'venezia', 2, 'vang'],
    ['munchen', 'frankfurt', 2, 'den'], ['munchen', 'vien', 2, 'luc'], ['munchen', 'venezia', 2, 'cam'], ['frankfurt', 'hamburg', 2, 'tim'],
    ['frankfurt', 'berlin', 3, 'vang'], ['hamburg', 'berlin', 2, ['den', 'do']], ['hamburg', 'kobenhavn', 2, 'vang'], ['berlin', 'praha', 2, 'luc'],
    ['berlin', 'warszawa', 3, ['trang', 'cam']], ['berlin', 'gdansk', 3, 'lam'], ['praha', 'vien', 1, 'cam'], ['vien', 'budapest', 1, ['den', 'trang']],
    ['venezia', 'roma', 2, ['lam', 'trang']], ['roma', 'napoli', 1, 'xam'], ['napoli', 'palermo', 2, 'xam'], ['palermo', 'athena', 5, 'xam'],
    ['budapest', 'beograd', 2, ['cam', 'vang']], ['budapest', 'bucharest', 4, 'luc'], ['beograd', 'sofia', 2, 'lam'], ['sofia', 'bucharest', 2, 'xam'],
    ['sofia', 'athena', 3, 'do'], ['sofia', 'istanbul', 3, 'tim'], ['bucharest', 'istanbul', 3, 'den'], ['athena', 'istanbul', 3, 'xam'],
    ['bucharest', 'kyiv', 5, 'do'], ['warszawa', 'kyiv', 4, 'den'], ['warszawa', 'minsk', 3, ['luc', 'vang']], ['minsk', 'matxcova', 5, 'tim'],
    ['minsk', 'kyiv', 3, 'cam'], ['kyiv', 'matxcova', 5, 'lam'], ['riga', 'peterburg', 4, 'trang'], ['riga', 'gdansk', 3, 'tim'],
    ['gdansk', 'warszawa', 2, 'do'], ['peterburg', 'matxcova', 4, ['cam', 'den']], ['helsinki', 'peterburg', 2, 'tim'], ['stockholm', 'helsinki', 3, 'xam'],
    ['stockholm', 'oslo', 3, 'trang'], ['oslo', 'kobenhavn', 3, 'lam'], ['helsinki', 'riga', 2, 'xam']
  ];
  const EU_TICKETS = [
    ['amsterdam', 'praha'], ['barcelona', 'munchen'], ['berlin', 'beograd'], ['palermo', 'athena'], ['gdansk', 'helsinki'], ['luandon', 'marseille'],
    ['budapest', 'bucharest'], ['riga', 'matxcova'], ['edinburgh', 'kobenhavn'], ['paris', 'venezia'], ['napoli', 'sofia'], ['warszawa', 'oslo'],
    ['vien', 'istanbul'], ['sevilla', 'bruxelles'], ['dublin', 'madrid'], ['frankfurt', 'kyiv'], ['bordeaux', 'hamburg'], ['peterburg', 'minsk'],
    ['sevilla', 'zurich'], ['stockholm', 'matxcova'], ['roma', 'praha'], ['lisboa', 'munchen'], ['roma', 'bucharest'], ['vien', 'helsinki'],
    ['berlin', 'istanbul'], ['barcelona', 'warszawa'], ['bruxelles', 'sofia'], ['zurich', 'athena'], ['paris', 'riga'], ['dublin', 'gdansk'],
    ['edinburgh', 'budapest'], ['stockholm', 'minsk'], ['palermo', 'oslo'], ['madrid', 'kyiv'], ['lisboa', 'napoli'], ['bordeaux', 'peterburg']
  ];
  defMap({ id: 'eu', name: 'Châu Âu', proj: [-12, 64, 6.56, 13], W: 384, H: 468, cities: EU_CITIES, routes: EU_ROUTES, tickets: EU_TICKETS });

  const WORLD_CITIES = [
    ['vancouver', 'Vancouver', 49.28, -123.12, [0, 0], 'r'], ['losangeles', 'Los Angeles', 34.05, -118.24, [0, 0], 'b'], ['chicago', 'Chicago', 41.88, -87.63, [0, 0], 't'],
    ['newyork', 'Niu Oóc', 40.71, -74.01, [0, 0], 'r'], ['miami', 'Mai-a-mi', 25.76, -80.19, [0, 0], 'r'], ['mexico', 'Mê-hi-cô', 19.43, -99.13, [0, 0], 'b'],
    ['bogota', 'Bô-gô-ta', 4.71, -74.07, [0, 0], 'r'], ['lima', 'Li-ma', -12.05, -77.04, [0, 0], 'l'], ['santiago', 'Xan-ti-a-gô', -33.45, -70.67, [0, 0], 'l'],
    ['buenosaires', 'Bu-ê-nốt Ai-rét', -34.6, -58.38, [0, 0], 'r'], ['rio', 'Ri-ô đê Gia-nê-rô', -22.91, -43.17, [0, 0], 'r'], ['recife', 'Recife', -8.05, -34.88, [0, 0], 'r'],
    ['reykjavik', 'Rây-ki-a-vích', 64.15, -21.94, [0, 0], 't'], ['luandon', 'Luân Đôn', 51.51, -0.13, [0, 0], 'l'], ['madrid', 'Ma-đrít', 40.42, -3.7, [0, 0], 'l'],
    ['roma', 'Rô-ma', 41.9, 12.5, [0, 0], 'b'], ['berlin', 'Béc-lin', 52.52, 13.4, [0, 0], 't'], ['matxcova', 'Mát-xcơ-va', 55.76, 37.62, [0, 0], 't'],
    ['istanbul', 'I-xtan-bun', 41.01, 28.98, [0, 0], 'r'], ['cairo', 'Cai-rô', 30.04, 31.24, [0, 0], 'l'], ['dakar', 'Đa-ca', 14.69, -17.44, [0, 0], 'l'],
    ['lagos', 'La-gốt', 6.52, 3.38, [0, 0], 'b'], ['kinshasa', 'Kin-sa-sa', -4.44, 15.27, [0, 0], 'l'], ['nairobi', 'Nai-rô-bi', -1.29, 36.82, [0, 0], 'r'],
    ['capetown', 'Cape Town', -33.92, 18.42, [0, 0], 'r'], ['dubai', 'Đu-bai', 25.2, 55.27, [0, 0], 'b'], ['novosibirsk', 'Nô-vô-xi-biếc', 55.03, 82.92, [0, 0], 't'],
    ['delhi', 'Niu Đê-li', 28.61, 77.21, [0, 0], 't'], ['mumbai', 'Mum-bai', 19.08, 72.88, [0, 0], 'l'], ['bangkok', 'Băng Cốc', 13.76, 100.5, [0, 0], 'l'],
    ['hanoi', 'Hà Nội', 21.03, 105.85, [0, 0], 'r'], ['singapore', 'Xin-ga-po', 1.35, 103.82, [0, 0], 'l'], ['jakarta', 'Gia-các-ta', -6.2, 106.85, [0, 0], 'b'],
    ['thuonghai', 'Thượng Hải', 31.23, 121.47, [0, 0], 'r'], ['backinh', 'Bắc Kinh', 39.9, 116.4, [0, 0], 'l'], ['tokyo', 'Tô-ky-ô', 35.68, 139.69, [0, 0], 'b'],
    ['vladivostok', 'Vla-đi-vô-xtốc', 43.1, 131.9, [0, 0], 't'], ['darwin', 'Darwin', -12.46, 130.84, [0, 0], 'r'], ['perth', 'Perth', -31.95, 115.86, [0, 0], 'l'],
    ['sydney', 'Xít-ni', -33.87, 151.21, [0, 0], 'l']
  ];
  const WORLD_ROUTES = [
    ['vancouver', 'losangeles', 3, 'vang'], ['vancouver', 'chicago', 4, 'den'], ['losangeles', 'chicago', 4, 'trang'], ['losangeles', 'mexico', 3, 'tim'],
    ['chicago', 'newyork', 1, ['luc', 'lam']], ['chicago', 'miami', 3, 'vang'], ['newyork', 'miami', 3, 'tim'], ['mexico', 'miami', 2, 'lam'],
    ['mexico', 'bogota', 4, 'cam'], ['miami', 'bogota', 4, 'den'], ['bogota', 'lima', 3, 'do'], ['bogota', 'recife', 4, 'trang'],
    ['lima', 'santiago', 4, 'cam'], ['santiago', 'buenosaires', 1, ['trang', 'den']], ['buenosaires', 'rio', 2, ['luc', 'do']], ['rio', 'recife', 3, 'cam'],
    ['newyork', 'luandon', 6, 'xam'], ['newyork', 'reykjavik', 5, 'do'], ['reykjavik', 'luandon', 3, 'trang'], ['recife', 'dakar', 4, 'xam'],
    ['rio', 'capetown', 6, 'xam'], ['luandon', 'madrid', 2, ['cam', 'vang']], ['luandon', 'berlin', 1, 'do'], ['berlin', 'matxcova', 3, 'den'],
    ['berlin', 'roma', 2, 'trang'], ['madrid', 'roma', 2, 'do'], ['roma', 'istanbul', 2, 'lam'], ['matxcova', 'istanbul', 3, 'luc'],
    ['madrid', 'dakar', 5, 'tim'], ['roma', 'cairo', 3, 'xam'], ['istanbul', 'cairo', 2, ['tim', 'den']], ['dakar', 'lagos', 2, 'luc'],
    ['lagos', 'kinshasa', 2, 'cam'], ['kinshasa', 'nairobi', 2, 'den'], ['cairo', 'nairobi', 5, 'lam'], ['kinshasa', 'capetown', 5, 'vang'],
    ['nairobi', 'dubai', 5, 'xam'], ['cairo', 'dubai', 3, 'cam'], ['matxcova', 'novosibirsk', 4, 'do'], ['dubai', 'delhi', 2, ['trang', 'tim']],
    ['dubai', 'mumbai', 2, 'xam'], ['delhi', 'mumbai', 2, 'luc'], ['novosibirsk', 'backinh', 4, 'lam'], ['delhi', 'bangkok', 3, 'lam'],
    ['mumbai', 'singapore', 4, 'xam'], ['bangkok', 'hanoi', 1, ['trang', 'luc']], ['bangkok', 'singapore', 2, 'vang'], ['singapore', 'jakarta', 1, ['do', 'lam']],
    ['hanoi', 'thuonghai', 3, 'tim'], ['hanoi', 'backinh', 3, 'vang'], ['thuonghai', 'backinh', 2, ['do', 'cam']], ['thuonghai', 'tokyo', 2, ['lam', 'vang']],
    ['backinh', 'vladivostok', 2, 'tim'], ['vladivostok', 'tokyo', 2, 'xam'], ['novosibirsk', 'vladivostok', 5, 'luc'], ['jakarta', 'darwin', 3, 'den'],
    ['darwin', 'sydney', 4, 'luc'], ['jakarta', 'perth', 5, 'xam'], ['perth', 'sydney', 3, 'trang']
  ];
  const WORLD_TICKETS = [
    ['newyork', 'reykjavik'], ['singapore', 'darwin'], ['novosibirsk', 'thuonghai'], ['roma', 'dubai'], ['mumbai', 'bangkok'], ['berlin', 'istanbul'],
    ['madrid', 'cairo'], ['losangeles', 'miami'], ['delhi', 'backinh'], ['rio', 'dakar'], ['santiago', 'capetown'], ['vancouver', 'bogota'],
    ['jakarta', 'sydney'], ['lima', 'recife'], ['matxcova', 'nairobi'], ['chicago', 'luandon'], ['hanoi', 'perth'], ['cairo', 'lagos'],
    ['buenosaires', 'dakar'], ['matxcova', 'vladivostok'], ['novosibirsk', 'tokyo'], ['roma', 'kinshasa'], ['mexico', 'recife'], ['luandon', 'delhi'],
    ['vladivostok', 'darwin'], ['dubai', 'sydney'], ['berlin', 'thuonghai'], ['kinshasa', 'bangkok'], ['mumbai', 'tokyo'], ['istanbul', 'lagos'],
    ['madrid', 'backinh'], ['miami', 'santiago'], ['bogota', 'reykjavik'], ['capetown', 'hanoi'], ['newyork', 'buenosaires'], ['lima', 'nairobi']
  ];
  defMap({ id: 'world', name: 'Thế giới', proj: [-132, 70, 1.36, 3.3], W: 392, H: 435, cities: WORLD_CITIES, routes: WORLD_ROUTES, tickets: WORLD_TICKETS });

  function make(E) {
    const DEFAULTS = { cars: 40, turnSec: 0, map: 'vn' };
    const OPTS_OK = { cars: [30, 40, 45], turnSec: [0, 45, 60, 90], map: Object.keys(MAPS) };
    // the map this room plays on: every entry point picks it first (one synchronous call at a time, so the Worker and
    // the sims stay deterministic). A running game keeps the map it started with.
    let M = MAPS.vn;
    const mapOf = s => MAPS[(s && s.xv && s.xv.map) || (s && s.xvOpts && s.xvOpts.map)] || MAPS.vn;
    const use = s => { M = mapOf(s); return M; };
    const START_MS = 90000;           // the first ticket choice, when the table plays with a clock
    const DONE_MS = 900;              // a phase completes on screen first: the last ✓ lands before play starts (NAM-NGU §5b)
    // the final move plays out on the board (cards fly, cars drop, the points, a block or a finished ticket) before the end
    const finMs = h => (h && h.k === 'claim' ? 1600 + h.len * 160 + (h.blocked.length ? 1400 : 0) + (h.done.length ? 1600 : 0) : DONE_MS);
    const SEAT_COLORS = ['#ff4fa3', '#22d3ee', '#b6f03c', '#b0703c', '#e9d5ff'];   // outside the route palette: an owned route never reads as a free one
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 40) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.xvOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const cur = s => s.xv.order[s.xv.turn];
    const total = h => COLORS.reduce((a, c) => a + h[c], 0) + h.loco;
    const emptyHand = () => { const h = { loco: 0 }; COLORS.forEach(c => { h[c] = 0; }); return h; };
    const rname = r => M.CITIES[r.a].name + ' – ' + M.CITIES[r.b].name;

    /* ---------- the deck ---------- */
    function newDeck() { const d = []; COLORS.forEach(c => { for (let i = 0; i < 12; i++) d.push(c); }); for (let i = 0; i < 14; i++) d.push('loco'); return shuffle(d); }
    function pull(s) {
      const x = s.xv;
      if (!x.deck.length && x.discard.length) { x.deck = shuffle(x.discard); x.discard = []; }
      return x.deck.length ? x.deck.pop() : null;
    }
    // fill the five face-up cards; three Đầu Máy face up → the row is thrown away and dealt again (a few times at most)
    function fillRow(s) {
      const x = s.xv;
      for (let tries = 0; tries < 4; tries++) {
        for (let i = 0; i < 5; i++) if (!x.row[i]) x.row[i] = pull(s);
        const locos = x.row.filter(c => c === 'loco').length, rest = x.deck.length + x.discard.length;
        if (locos < 3 || rest < 3) return;
        const old = x.row.slice(); x.row.forEach(c => { if (c) x.discard.push(c); }); x.row = [null, null, null, null, null];
        log(s, '🔄 3 Đầu Máy lật ngửa: chia lại hàng thẻ'); ev(s, { type: 'reshuffle', old });
      }
    }

    /* ---------- who owns what ---------- */
    const mine = (s, n) => M.ROUTES.filter(r => s.xv.owner[r.id] === n);
    // can this player claim this side? (free; twin not theirs; with 2–3 players a double route takes one side only)
    function sideOpen(s, n, r) {
      const x = s.xv;
      if (x.owner[r.id]) return 'Chặng này đã có người chiếm';
      if (r.twin && x.owner[r.twin]) {
        if (x.owner[r.twin] === n) return 'Bạn đã chiếm chặng song song';
        if (x.order.length <= 3) return 'Bàn 2–3 người: chặng đôi chỉ dùng một bên';
      }
      return null;
    }
    // every way to pay a route: {color, n, loco}; all Đầu Máy has color null
    function payOptions(h, r) {
      const out = [], seen = {}, cols = r.color === 'xam' ? COLORS : [r.color];
      cols.forEach(c => {
        for (let l = 0; l <= Math.min(h.loco, r.len); l++) {
          const n = r.len - l; if (n > (h[c] || 0)) continue;
          const o = n ? { color: c, n, loco: l } : { color: null, n: 0, loco: l }, k = o.color + ':' + l;
          if (!seen[k]) { seen[k] = 1; out.push(o); }
        }
      });
      return out;
    }
    // the cheapest way: as few Đầu Máy as possible; grey routes use the colour you hold most of
    function bestPay(h, r) {
      const ops = payOptions(h, r); if (!ops.length) return null;
      ops.sort((a, b) => a.loco - b.loco || (h[b.color] || 0) - (h[a.color] || 0));
      return ops[0];
    }
    function connected(s, n, a, b) {
      const adj = {}; mine(s, n).forEach(r => { (adj[r.a] = adj[r.a] || []).push(r.b); (adj[r.b] = adj[r.b] || []).push(r.a); });
      const seen = { [a]: 1 }, q = [a];
      while (q.length) { const u = q.shift(); if (u === b) return true; (adj[u] || []).forEach(v => { if (!seen[v]) { seen[v] = 1; q.push(v); } }); }
      return false;
    }
    // what the rest of a ticket costs this player: own routes free, others' routes closed (extra: pretend claims)
    function need(s, n, t, extra) {
      const x = s.xv, own = id => (extra && extra[id]) || x.owner[id];
      return dist(M, t.a, t.b, r => {
        const o = own(r.id);
        if (o === n) return 0;
        if (o) return null;
        if (r.twin) { const ot = own(r.twin); if (ot === n || (ot && x.order.length <= 3)) return null; }
        return r.len;
      });
    }
    // the longest unbroken line of a player's routes (each route once)
    function longest(s, n) {
      const es = mine(s, n), adj = {};
      es.forEach((r, i) => { (adj[r.a] = adj[r.a] || []).push(i); (adj[r.b] = adj[r.b] || []).push(i); });
      let best = 0; const used = es.map(() => false);
      function go(u, len) {
        if (len > best) best = len;
        (adj[u] || []).forEach(i => { if (used[i]) return; used[i] = true; go(es[i].a === u ? es[i].b : es[i].a, len + es[i].len); used[i] = false; });
      }
      Object.keys(adj).forEach(u => go(u, 0));
      return best;
    }

    /* ---------- start ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 2) return 'Cần ít nhất 2 người';
      if (names.length > 5) return 'Xuyên Việt dành cho 2–5 người';
      const o = opts(s);
      M = MAPS[o.map] || MAPS.vn;
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: 0, alive: true, place: null, hand: [] }));
      const x = s.xv = {
        stage: 'tickets', order: names.slice(), turn: rnd(names.length), turnNo: 0, drew: 0, drewRow: [],
        deck: newDeck(), discard: [], row: [null, null, null, null, null], tdeck: shuffle(M.TICKETS.map(t => t.id)),
        hands: {}, tickets: {}, offer: {}, tsel: {}, minKeep: {}, cars: {}, score: {}, color: {}, done: {}, owner: {},
        last: null, passes: 0, hist: [], deadline: o.turnSec ? Date.now() + START_MS : null, final: null, carsStart: o.cars, map: M.id
      };
      names.forEach((n, i) => {
        x.hands[n] = emptyHand(); for (let k = 0; k < 4; k++) x.hands[n][x.deck.pop()]++;
        x.tickets[n] = []; x.offer[n] = x.tdeck.splice(0, 3); x.minKeep[n] = 2;
        x.cars[n] = o.cars; x.score[n] = 0; x.color[n] = SEAT_COLORS[i % SEAT_COLORS.length]; x.done[n] = {};
      });
      fillRow(s);
      log(s, '🚂 Xuyên Việt · ' + M.name + ' · ' + names.length + ' người · mỗi người ' + o.cars + ' toa');
      ev(s, { type: 'deal' });
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.xv = null; return E.again(s); }

    /* ---------- turns ---------- */
    const canDraw = s => s.xv.deck.length + s.xv.discard.length > 0 || s.xv.row.some(c => c);
    const canClaimAny = (s, n) => M.ROUTES.some(r => r.len <= s.xv.cars[n] && !sideOpen(s, n, r) && payOptions(s.xv.hands[n], r).length);
    const canAnything = (s, n) => canDraw(s) || canClaimAny(s, n) || s.xv.tdeck.length > 0;
    function startTurn(s, now) {
      const x = s.xv, o = opts(s);
      x.drew = 0; x.drewRow = []; x.turnNo++;
      x.deadline = o.turnSec ? now + o.turnSec * 1000 : null;
      ev(s, { type: 'turn', who: cur(s), last: x.last ? x.last.left : null });
      // nothing at all to do: the turn passes by itself (a whole table stuck ends the game)
      if (!canAnything(s, cur(s))) {
        x.passes++; log(s, '⏭ ' + cur(s) + ' không còn nước đi');
        if (x.passes >= x.order.length) { wrapUp(s, now, 'stuck'); return; }
        endTurn(s, now, true);
      }
    }
    function endTurn(s, now, passed) {
      const x = s.xv, n = cur(s);
      if (!passed) x.passes = 0;
      if (x.last) { x.last.left--; if (x.last.left <= 0) { wrapUp(s, now, 'cars'); return; } }
      else if (x.cars[n] <= 2) {
        x.last = { by: n, left: x.order.length };
        log(s, '🏁 ' + n + ' còn ' + x.cars[n] + ' toa');
        ev(s, { type: 'last', who: n, cars: x.cars[n] });
        x.hist.push({ k: 'last', who: n, turn: x.turnNo, cars: x.cars[n] });
      }
      if (x.passes >= x.order.length) { wrapUp(s, now, 'stuck'); return; }
      x.turn = (x.turn + 1) % x.order.length;
      startTurn(s, now);
    }

    function drawCard(s, n, from, now) {
      const x = s.xv;
      let c;
      if (from === 'deck') {
        c = pull(s); if (!c) return 'Hết thẻ trong chồng';
      } else {
        const i = Math.floor(+from);
        if (!(i >= 0 && i < 5) || !x.row[i]) return 'Chọn một thẻ ngửa';
        if (x.row[i] === 'loco' && x.drew) return 'Lá thứ hai không được lấy Đầu Máy ngửa';
        c = x.row[i]; x.row[i] = null; fillRow(s);
      }
      x.hands[n][c]++;
      const wild = from !== 'deck' && c === 'loco';
      ev(s, { type: 'draw', who: n, from: from === 'deck' ? 'deck' : +from, c, k: x.drew + 1, wild });
      x.drew++;
      if (from !== 'deck') x.drewRow.push(c);
      if (wild || x.drew >= 2) { log(s, '🃏 ' + drawLine(n, x.drewRow, x.drew)); endTurn(s, now); return null; }
      // nothing left to take as the second card: the turn ends
      if (!x.deck.length && !x.discard.length && !x.row.some(k => k && k !== 'loco')) { log(s, '🃏 ' + drawLine(n, x.drewRow, x.drew)); endTurn(s, now); }
      return null;
    }
    // the feed line for a draw: face-up cards by colour (public), deck cards only counted ("Mít lấy 1 Vàng ngửa, 1 lá úp")
    function drawLine(n, up, total) {
      const down = total - up.length;
      if (!up.length) return n + ' rút ' + down + ' lá úp';
      const same = up.length === 2 && up[0] === up[1];
      const face = same ? '2 ' + CNAME[up[0]] + ' ngửa' : up.length === 1 ? '1 ' + CNAME[up[0]] + ' ngửa' : '2 lá ngửa: ' + up.map(k => CNAME[k]).join(', ');
      return n + ' lấy ' + face + (down ? ', ' + down + ' lá úp' : '');
    }
    function claim(s, n, rid, pay, now) {
      const x = s.xv, r = M.RT[rid];
      if (!r) return 'Không có chặng này';
      const bad = sideOpen(s, n, r); if (bad) return bad;
      if (x.cars[n] < r.len) return 'Không đủ toa (còn ' + x.cars[n] + ')';
      const h = x.hands[n];
      const p = pay && typeof pay === 'object' ? { color: pay.color || null, n: Math.max(0, Math.floor(+pay.n || 0)), loco: Math.max(0, Math.floor(+pay.loco || 0)) } : bestPay(h, r);
      if (!p) return 'Không đủ thẻ ' + CNAME[r.color];
      if (p.n + p.loco !== r.len) return 'Phải trả đúng ' + r.len + ' thẻ';
      if (p.n && (COLORS.indexOf(p.color) < 0 || (r.color !== 'xam' && p.color !== r.color))) return 'Sai màu thẻ';
      if ((p.n && h[p.color] < p.n) || h.loco < p.loco) return 'Không đủ thẻ';
      if (!p.n) p.color = null;
      if (p.n) { h[p.color] -= p.n; for (let i = 0; i < p.n; i++) x.discard.push(p.color); }
      h.loco -= p.loco; for (let i = 0; i < p.loco; i++) x.discard.push('loco');
      // who loses their cheapest way to finish a ticket because of this claim (worked out before the route changes hands)
      const blocked = [];
      x.order.forEach(o => {
        if (o === n) return;
        x.tickets[o].forEach(id => { if (x.done[o][id]) return; const t = M.TK[id], before = need(s, o, t), after = need(s, o, t, { [r.id]: n }); if (before < Infinity && after > before) blocked.push({ who: o, id, cut: after === Infinity }); });
      });
      x.owner[r.id] = n; x.cars[n] -= r.len; x.score[n] += PTS[r.len];
      const fin = x.tickets[n].filter(id => !x.done[n][id] && connected(s, n, M.TK[id].a, M.TK[id].b));
      fin.forEach(id => { x.done[n][id] = x.turnNo; });
      log(s, '🚆 ' + n + ' chiếm ' + rname(r) + ' · +' + PTS[r.len]);
      ev(s, { type: 'claim', who: n, r: r.id, len: r.len, pts: PTS[r.len], pay: p, blocked: blocked.map(b => ({ who: b.who, id: b.id, cut: b.cut })), done: fin.slice(), cars: x.cars[n] });
      x.hist.push({ k: 'claim', who: n, r: r.id, len: r.len, pts: PTS[r.len], turn: x.turnNo, blocked, done: fin.slice() });
      endTurn(s, now);
      return null;
    }
    function drawTickets(s, n, now) {
      const x = s.xv;
      if (!x.tdeck.length) return 'Hết vé';
      x.offer[n] = x.tdeck.splice(0, 3); x.minKeep[n] = 1; delete x.tsel[n];
      const o = opts(s); x.deadline = o.turnSec ? now + o.turnSec * 1000 : null;
      log(s, '🎫 ' + n + ' rút ' + x.offer[n].length + ' vé');
      ev(s, { type: 'tickets', who: n, k: x.offer[n].length });
      return null;
    }
    function keep(s, n, ids, now) {
      const x = s.xv, off = x.offer[n];
      if (!off) return 'Không có vé để chọn';
      ids = (Array.isArray(ids) ? ids : []).filter((id, i, a) => off.indexOf(id) >= 0 && a.indexOf(id) === i);
      if (ids.length < Math.min(x.minKeep[n], off.length)) return 'Giữ ít nhất ' + x.minKeep[n] + ' vé';
      x.tickets[n] = x.tickets[n].concat(ids);
      off.filter(id => ids.indexOf(id) < 0).forEach(id => x.tdeck.push(id)); // the rest go under the pile
      x.offer[n] = null; delete x.tsel[n];
      ids.forEach(id => { if (connected(s, n, M.TK[id].a, M.TK[id].b)) x.done[n][id] = x.turnNo; });
      ev(s, { type: 'keep', who: n, k: ids.length, of: off.length, stage: x.stage });
      if (x.stage === 'tickets') {
        log(s, '🎫 ' + n + ' giữ ' + ids.length + ' vé');
        // everyone has chosen: every seat shows its ✓ for a beat, then play starts (tick → go)
        if (x.order.every(m => !x.offer[m])) { x.deadline = now + DONE_MS; ev(s, { type: 'allkept' }); }
        return null;
      }
      log(s, '🎫 ' + n + ' giữ ' + ids.length + '/' + off.length + ' vé');
      endTurn(s, now);
      return null;
    }

    function go(s, now) {
      const x = s.xv; x.stage = 'play'; log(s, '▶ ' + cur(s) + ' đi trước'); ev(s, { type: 'go', who: cur(s) }); startTurn(s, now);
    }
    // the game is over, but the last move first plays out on the board (stage 'fin'); the clock (tick) then scores it
    function wrapUp(s, now, why) {
      const x = s.xv, h = x.hist[x.hist.length - 1], last = h && h.k === 'claim' && h.turn === x.turnNo ? h : null, ms = finMs(last);
      x.stage = 'fin'; x.why = why; x.deadline = now + ms;
      ev(s, { type: 'fin', why, ms });
    }

    /* ---------- the end ---------- */
    function finish(s, why) {
      const x = s.xv;
      x.stage = 'end'; x.deadline = null; x.why = why;
      const lens = {}; x.order.forEach(n => { lens[n] = longest(s, n); });
      const top = Math.max(0, ...x.order.map(n => lens[n]));
      const rows = x.order.map(n => {
        const ts = x.tickets[n].map(id => { const ok = connected(s, n, M.TK[id].a, M.TK[id].b); return { id, a: M.TK[id].a, b: M.TK[id].b, pts: M.TK[id].pts, ok }; });
        const tp = ts.reduce((a, t) => a + (t.ok ? t.pts : -t.pts), 0), bonus = top > 0 && lens[n] === top ? 10 : 0;
        return { name: n, color: x.color[n], route: x.score[n], routes: mine(s, n).length, tickets: ts, tix: tp, longest: lens[n], bonus, total: x.score[n] + tp + bonus, cars: x.cars[n] };
      });
      const won = r => r.tickets.filter(t => t.ok).length;
      const ord = rows.slice().sort((a, b) => b.total - a.total || won(b) - won(a) || b.longest - a.longest);
      ord.forEach((r, i) => { r.place = i && ord[i - 1].total === r.total && won(ord[i - 1]) === won(r) && ord[i - 1].longest === r.longest ? ord[i - 1].place : i + 1; });
      x.final = { rows: ord, longest: top, why, at: Date.now() };
      s.phase = 'over'; s.winner = ord[0].name;
      s.players.forEach(p => { const r = rows.find(q => q.name === p.name); p.place = r ? r.place : null; });
      log(s, '🏆 ' + ord.filter(r => r.place === 1).map(r => r.name).join(', ') + ' thắng với ' + ord[0].total + ' điểm');
      ev(s, { type: 'gameover', winner: s.winner, winners: ord.filter(r => r.place === 1).map(r => r.name) });
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const x = s.xv, p = byName(s, name);
      if (!x || s.phase !== 'play') return 'Không có ván nào';
      use(s);
      if (!p) return 'Bạn không ở trong ván';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng kết thúc được'; finish(s, 'host'); return null; }
      if (msg.type === 'keep') return keep(s, name, msg.ids, now);
      // the tickets ticked on the phone right now: the clock keeps exactly these (never a different choice)
      if (msg.type === 'tsel') {
        const off = x.offer[name]; if (!off) return 'Không có vé để chọn';
        x.tsel[name] = (Array.isArray(msg.ids) ? msg.ids : []).filter((id, i, a) => off.indexOf(id) >= 0 && a.indexOf(id) === i); return null;
      }
      if (x.stage === 'fin') return 'Ván đã hết';
      if (x.stage === 'tickets') return 'Chọn vé trước đã';
      if (cur(s) !== name) return 'Chưa tới lượt bạn';
      if (x.offer[name]) return 'Chọn vé trước đã';
      if (msg.type === 'draw') return drawCard(s, name, msg.from, now);
      if (x.drew) return 'Rút thêm một thẻ nữa';
      if (msg.type === 'build') return claim(s, name, msg.r, msg.pay, now);
      if (msg.type === 'tickets') return drawTickets(s, name, now);
      if (msg.type === 'pass') { if (canAnything(s, name)) return 'Bạn vẫn còn nước đi'; x.passes++; endTurn(s, now, true); return null; }
      return 'Not a move';
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const x = s.xv;
      if (s.phase !== 'play' || !x || !x.deadline || now < x.deadline) return false;
      use(s);
      if (x.stage === 'fin') { finish(s, x.why); return true; }
      // a ticket choice ran out: keep what the phone shows ticked (all of them unless the player dropped some)
      const ticked = n => { const t = x.tsel[n], min = Math.min(x.minKeep[n], x.offer[n].length); return t && t.length >= min ? t.slice() : x.offer[n].slice(); };
      if (x.stage === 'tickets') {
        if (x.order.every(n => !x.offer[n])) { go(s, now); return true; }   // the ✓ beat is over
        x.order.slice().forEach(n => { if (s.xv && x.stage === 'tickets' && x.offer[n]) keep(s, n, ticked(n), now); }); return true;
      }
      const n = cur(s);
      if (x.offer[n]) { keep(s, n, ticked(n), now); return true; }
      log(s, '⏰ ' + n + ' hết giờ: tự rút ' + (x.drew ? 'thêm 1' : '2') + ' thẻ');
      for (let k = 0; k < 2 && s.phase === 'play' && cur(s) === n && x.stage === 'play'; k++) {
        const from = x.deck.length + x.discard.length ? 'deck' : x.row.findIndex(c => c && (c !== 'loco' || !x.drew));
        if (from === -1 || drawCard(s, n, from, now)) { if (s.phase === 'play' && cur(s) === n) endTurn(s, now, true); break; }
      }
      return true;
    }
    const due = s => (s.phase === 'play' && s.xv && s.xv.deadline ? [s.xv.deadline] : []);
    function needed(s) {
      const x = s.xv; if (!x || s.phase !== 'play') return [];
      if (x.stage === 'tickets') return x.order.filter(n => x.offer[n]);
      if (x.stage === 'fin') return [];
      return [cur(s)];
    }
    // the cheapest tickets to keep (at least the minimum; a bot with room keeps an easy extra one)
    function pickTickets(s, n) {
      const x = s.xv, off = x.offer[n].slice(), c = {};
      off.forEach(id => { c[id] = need(s, n, M.TK[id]); });
      off.sort((a, b) => c[a] - c[b]);
      let k = Math.min(x.minKeep[n], off.length);
      if (off[k] != null && c[off[k]] <= Math.min(8, x.cars[n] / 3)) k++;
      return off.slice(0, k);
    }
    // the routes a player still wants: the free ones on the cheapest way for each open ticket (value = ticket points)
    function wanted(s, n) {
      const x = s.xv, want = {};
      x.tickets[n].forEach(id => {
        if (x.done[n][id]) return;
        const t = M.TK[id], d = {}, par = {}, done = {};
        Object.keys(M.CITIES).forEach(c2 => { d[c2] = Infinity; }); d[t.a] = 0;
        for (;;) {
          let u = null; Object.keys(d).forEach(c2 => { if (!done[c2] && d[c2] < Infinity && (u === null || d[c2] < d[u])) u = c2; });
          if (u === null || u === t.b) break; done[u] = 1;
          M.ROUTES.forEach(r => {
            if (r.a !== u && r.b !== u) return;
            const o = x.owner[r.id], w = o === n ? 0 : o || sideOpen(s, n, r) ? null : r.len;
            if (w == null) return;
            const v = r.a === u ? r.b : r.a; if (d[u] + w < d[v]) { d[v] = d[u] + w; par[v] = r; }
          });
        }
        if (d[t.b] === Infinity) return;
        for (let v = t.b; v !== t.a && par[v];) { const r = par[v]; if (!x.owner[r.id]) want[r.id] = (want[r.id] || 0) + t.pts; v = r.a === v ? r.b : r.a; }
      });
      return want;
    }
    function botMove(s, name) {
      const x = s.xv; if (!x || s.phase !== 'play') return null;
      use(s);
      if (x.offer[name]) return { type: 'keep', ids: pickTickets(s, name) };
      if (x.stage !== 'play' || cur(s) !== name) return null;
      const h = x.hands[name], want = wanted(s, name);
      const rowPick = () => {
        const need2 = {}; Object.keys(want).forEach(id => { const r = M.RT[id]; if (r.color !== 'xam') need2[r.color] = (need2[r.color] || 0) + r.len; });
        let best = -1, bs = 0;
        x.row.forEach((c, i) => { if (!c || (c === 'loco' && x.drew)) return; const sc = c === 'loco' ? 5 : (need2[c] || 0); if (sc > bs) { bs = sc; best = i; } });
        if (best >= 0 && (bs >= 3 || Math.random() < 0.3)) return best;
        if (x.deck.length + x.discard.length) return 'deck';
        const any = x.row.findIndex(c => c && (c !== 'loco' || !x.drew)); return any >= 0 ? any : null;
      };
      if (x.drew) { const f = rowPick(); return f == null ? null : { type: 'draw', from: f }; }
      const can = r => r.len <= x.cars[name] && !sideOpen(s, name, r) && bestPay(h, r);
      // claim a wanted route when the cards are there (the longest first)
      const ids = Object.keys(want).filter(id => can(M.RT[id])).sort((a, b) => M.RT[b].len - M.RT[a].len || want[b] - want[a]);
      if (ids.length) return { type: 'build', r: ids[0], pay: bestPay(h, M.RT[ids[0]]) };
      const open = Object.keys(want).length, any = M.ROUTES.filter(can).sort((a, b) => b.len - a.len);
      // nothing left to build for: more tickets while there are toa, else spend cards on the longest route
      if (!open && x.tdeck.length && x.cars[name] >= 12 && x.tickets[name].length < 6 && !x.last) return { type: 'tickets' };
      if (any.length && (x.last || total(h) >= 12 || !open || x.cars[name] <= 6 || !canDraw(s))) return { type: 'build', r: any[0].id, pay: bestPay(h, any[0]) };
      if (canDraw(s)) { const f = rowPick(); if (f != null) return { type: 'draw', from: f }; }
      if (any.length) return { type: 'build', r: any[0].id, pay: bestPay(h, any[0]) };
      if (x.tdeck.length) return { type: 'tickets' };
      return { type: 'pass' };
    }
    function kick(s, name) {
      const x = s.xv, p = byName(s, name);
      if (s.phase !== 'play' || !p || !x) return 'Cannot remove';
      use(s);
      const wasCur = x.stage === 'play' && cur(s) === name, i = x.order.indexOf(name);
      s.players = s.players.filter(q => q !== p);
      Object.keys(x.owner).forEach(id => { if (x.owner[id] === name) delete x.owner[id]; });
      const h = x.hands[name]; COLORS.concat('loco').forEach(c => { for (let k = 0; k < h[c]; k++) x.discard.push(c); });
      (x.offer[name] || []).concat(x.tickets[name]).forEach(id => x.tdeck.push(id));
      x.order.splice(i, 1); delete x.offer[name]; delete x.hands[name];
      log(s, '🚪 ' + name + ' rời ván');
      if (x.order.length < 2) { finish(s, 'empty'); return null; }
      if (x.stage === 'tickets') { x.turn = x.turn % x.order.length; if (x.order.every(m => !x.offer[m])) go(s, Date.now()); return null; }
      if (x.stage === 'fin') { x.turn = x.turn % x.order.length; return null; }
      if (x.last && (i - x.turn + x.order.length + 1) % (x.order.length + 1) < x.last.left && --x.last.left <= 0) { wrapUp(s, Date.now(), 'cars'); return null; } // they still had a last turn
      if (i < x.turn) x.turn--;
      x.turn = x.turn % x.order.length;
      if (wasCur) startTurn(s, Date.now());
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const x = s.xv || null, me = name && x && x.hands[name] ? name : null, over = s.phase === 'over', o = opts(s);
      use(s);
      const tix = n => (x.tickets[n] || []).map(id => Object.assign({}, M.TK[id], { done: !!x.done[n][id] }));
      // secrets stay secret until the end: someone else's deck draw, whose ticket a claim cut, which tickets were finished
      const evs = s.events.map(e => {
        if (over) return e;
        if (e.type === 'draw' && e.from === 'deck' && e.who !== me) return Object.assign({}, e, { c: null });
        if (e.type === 'claim') return Object.assign({}, e, { blocked: e.blocked.filter(b => b.who === me), done: e.who === me ? e.done : e.done.map(() => null) });
        return e;
      });
      const turn = x && x.stage === 'play' && !over ? cur(s) : null;
      // a beat (the ✓ after the last ticket choice, the final move playing out) runs on the deadline but is not a clock
      const beat = !!(x && !over && x.deadline && (x.stage === 'fin' || (x.stage === 'tickets' && x.order.every(n => !x.offer[n]))));
      return {
        gameId: 'xuyenviet', map: x ? x.map || 'vn' : M.id, phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map(p => ({ name: p.name, alive: true, place: p.place, chips: 0,
          color: x ? x.color[p.name] : null, score: x ? x.score[p.name] : 0, cars: x ? x.cars[p.name] : 0,
          cards: x && x.hands[p.name] ? total(x.hands[p.name]) : 0, tickets: x ? (x.tickets[p.name] || []).length : 0, choosing: !!(x && x.offer[p.name]) })),
        order: x ? x.order.slice() : [], stage: x ? x.stage : null, turn, turnNo: x ? x.turnNo : 0, drew: x ? x.drew : 0,
        row: x ? x.row.slice() : [], deckN: x ? x.deck.length : 0, discN: x ? x.discard.length : 0, tdeckN: x ? x.tdeck.length : 0,
        hand: me ? Object.assign({}, x.hands[me]) : null, tickets: me ? tix(me) : [],
        offer: me && x.offer[me] ? x.offer[me].map(id => Object.assign({}, M.TK[id], { done: connected(s, me, M.TK[id].a, M.TK[id].b) })) : null, minKeep: me ? x.minKeep[me] : 0,
        tsel: me && x.offer[me] && x.tsel[me] ? x.tsel[me].slice() : null,
        owner: x ? Object.assign({}, x.owner) : {}, last: x && x.last ? Object.assign({}, x.last) : null, carsStart: x ? x.carsStart : o.cars,
        hist: !x ? [] : over ? x.hist.slice() : x.hist.map(h => (h.k === 'claim' ? { k: 'claim', who: h.who, r: h.r, len: h.len, pts: h.pts, turn: h.turn } : h)),
        final: x && over ? x.final : null, why: x ? x.why || null : null, endAgo: x && over && x.final && x.final.at ? Math.max(0, now - x.final.at) : null,
        ms: x && x.deadline && !beat ? Math.max(0, x.deadline - now) : null, beatMs: beat ? Math.max(0, x.deadline - now) : null,
        msTotal: x && x.stage === 'tickets' ? START_MS : o.turnSec * 1000,
        inGame: !!me, canEnd: !!(name && (name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: evs, winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    const V = MAPS.vn;   // the Việt Nam map's tables stay on the engine itself (older callers, the test rigs)
    return { DEFAULTS, OPTS_OK, DONE_MS, finMs, MAPS, mapOf, CITIES: V.CITIES, ROUTES: V.ROUTES, RT: V.RT, TICKETS: V.TICKETS, TK: V.TK, W: V.W, H: V.H, COLORS, CNAME, PTS, SEAT_COLORS, payOptions, bestPay,
      dist: (a, b, cost, m) => dist(m || V, a, b, cost),
      start, again, act, tick, due, needed, botMove, kick, view,
      _need: (s, n, t, ex) => (use(s), need(s, n, t, ex)), _wanted: (s, n) => (use(s), wanted(s, n)), _longest: (s, n) => (use(s), longest(s, n)) };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.XuyenViet = make(root.Engine);
})(this);

