// Modelo del loteo Calle Roma, Opción 3 por etapas (Manzana B primero, Manzana A después) — USD sin IVA, trimestres desde 2027 T1.
// Las cantidades y precios unitarios replican la planilla "Presupuesto_Infraestructura_Loteo_Calle_Roma.xlsx".
(function (root) {
  const Q = 16;
  const qLabel = (q) => `${2027 + Math.floor(q / 4)} T${(q % 4) + 1}`;
  const LOTS = [{"id":"A1","man":"A","a":450.2},{"id":"A2","man":"A","a":450.0},{"id":"A3","man":"A","a":451.5},{"id":"A4","man":"A","a":451.5},{"id":"A5","man":"A","a":450.0},{"id":"A6","man":"A","a":450.0},{"id":"A7","man":"A","a":451.5},{"id":"A8","man":"A","a":451.5},{"id":"A9","man":"A","a":450.0},{"id":"A10","man":"A","a":626.5},{"id":"A11","man":"A","a":511.2},{"id":"A12","man":"A","a":450.6},{"id":"A13","man":"A","a":451.1},{"id":"A14","man":"A","a":450.1},{"id":"A15","man":"A","a":451.1},{"id":"B1","man":"B","a":712.8},{"id":"B2","man":"B","a":696.3},{"id":"B3","man":"B","a":644.4},{"id":"B4","man":"B","a":592.6},{"id":"B5","man":"B","a":789.7},{"id":"B6","man":"B","a":451.2},{"id":"B7","man":"B","a":450.8},{"id":"B8","man":"B","a":450.8},{"id":"B9","man":"B","a":634.1},{"id":"B10","man":"B","a":450.4},{"id":"B11","man":"B","a":450.8},{"id":"B12","man":"B","a":450.8},{"id":"B13","man":"B","a":490.9},{"id":"B14","man":"B","a":450.4},{"id":"B15","man":"B","a":450.9},{"id":"B16","man":"B","a":534.9}];
  const BASE = {
    // Etapa 1 (Manzana B): calles B-Norte y B-Sur desde Calle Roma. Etapa 2 (Manzana A): pasillo 102 + vado + calle A.
    geo: { bn: 68, bs: 62, pasillo: 45, calleA: 176, traza: 12, calzada: 7, trazaPas: 6, calzadaPas: 5, ripioE: 0.15, vadoLen: 13 },
    pu: {
      relev: 3500, proyLoteo: 8000, mojon: 150, proyRedes: 6000, hidraulico: 6000, tasas: 5000,
      limpieza: 1.5, perfilado: 3, ripio: 30, cuneta: 4, alcant: 1500, nAlcant: 2, vado: 9000,
      empalme: 1500, nEmpalme: 2, redAgua: 32, valv: 600, nValv: 6, conexAgua: 260, factAgua: 4000,
      set: 28000, conSET: 1, poste: 550, distPoste: 35, conductor: 12, montaje: 10, acometida: 180, alumbrado: 350, conAlumbrado: 0,
    },
    dirTec: 0.06, imprev: 0.1, margenIntegra: 0.12,
    costF: 1,
    price: 24000, priceUpTo: 520, priceExtra: 25, priceF: 1,
    comm: 0.03, taxSales: 0.04,
    integraFee: 4000,
    approvalQ: 2,          // trimestres de aprobación antes de vender (venta desde 2027 T3)
    obraQ0: 2, obraQ1: 3,   // etapa 1 (Manzana B): obra 2027 T3–T4
    obra2Q0: 4, obra2Q1: 5, // etapa 2 (Manzana A): obra 2028 T1–T2, pagada con las ventas de la Manzana B
    startA: 6,             // venta de la Manzana A desde 2028 T3
    pace: 4,               // lotes vendidos por trimestre
    ant: 0.4, cuotas: 4,   // 40 % de anticipo y 4 cuotas trimestrales
    delay: 0,
    rate: 0.12,
    mode: "A",             // A: Daniel paga la infraestructura y le paga USD 4.000/lote a INTEGRA · B: INTEGRA pone la infraestructura y cobra en lotes
    daniel40: { lots: 40, price: 24000 },
  };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const zeros = () => new Array(Q).fill(0);
  const spread = (arr, amt, a, b) => { a = Math.max(0, Math.min(Q - 1, a)); b = Math.max(a, Math.min(Q - 1, b)); for (let q = a; q <= b; q++) arr[q] += amt / (b - a + 1); };

  function budget(p) {
    const g = p.geo, u = p.pu, nB = LOTS.filter((l) => l.man === 'B').length, nA = LOTS.length - nB, n = LOTS.length;
    const street = (L, tz, cz) => [L * tz * u.limpieza, L * (cz + 2) * u.perfilado, L * cz * g.ripioE * u.ripio, L * 2 * u.cuneta];
    const postes = (runs) => runs.reduce((a, L) => a + Math.ceil(L / u.distPoste) + 1, 0);
    const pre = [
      ["Relevamiento planialtimétrico", u.relev],
      ["Proyecto de loteo, mensura y subdivisión", u.proyLoteo],
      ["Amojonamiento de " + n + " lotes", n * u.mojon],
      ["Proyecto ejecutivo de redes y factibilidades", u.proyRedes],
      ["Estudio hidráulico y visación APRHI", u.hidraulico],
      ["Tasas y derechos municipales de loteo", u.tasas],
      ["Derechos de factibilidad de agua", u.factAgua],
    ];
    const L1 = g.bn + g.bs, sB = street(L1, g.traza, g.calzada), p1 = postes([g.bn, g.bs]);
    const e1 = {
      calles: [["Calles B-Norte y B-Sur: apertura de traza (" + L1 + " m × 12 m)", sB[0]], ["Perfilado y compactación", sB[1]], ["Enripiado 7 m × 15 cm (" + Math.round(L1 * g.calzada * g.ripioE) + " m³)", sB[2]], ["Cunetas", sB[3]], ["Alcantarillas en Calle Roma (2)", 2 * u.alcant]],
      agua: [["Empalmes a la red de Calle Roma (2)", 2 * u.empalme], ["Red PEAD Ø 63–75 mm (" + L1 + " ml)", L1 * u.redAgua], ["Válvulas e hidrantes (3)", 3 * u.valv], ["Conexiones con nicho (" + nB + ")", nB * u.conexAgua]],
      luz: [["Postes de HºAº de 9 m (" + p1 + ")", p1 * u.poste], ["Red BT preensamblada 3×95/50 + montaje (" + L1 + " ml)", L1 * (u.conductor + u.montaje)], ["Acometidas a pilar (" + nB + ")", nB * u.acometida]],
      vado: [],
    };
    const sP = street(g.pasillo, g.trazaPas, g.calzadaPas), sA = street(g.calleA, g.traza, g.calzada), L2 = g.pasillo + g.vadoLen + g.calleA, p2 = postes([g.pasillo + g.vadoLen, g.calleA]);
    const e2 = {
      calles: [["Pasillo 102: enripiado de 5 m (" + g.pasillo + " m)", sP.reduce((a, x) => a + x, 0)], ["Calle A: apertura de traza (" + g.calleA + " m × 12 m)", sA[0]], ["Calle A: perfilado y compactación", sA[1]], ["Calle A: enripiado 7 m × 15 cm (" + Math.round(g.calleA * g.calzada * g.ripioE) + " m³)", sA[2]], ["Calle A: cunetas", sA[3]]],
      vado: [["Vado de HºAº según plano N° 1/1 (13 × 3 m)", u.vado]],
      agua: [["Empalme a la red de Calle Roma (pasillo)", u.empalme], ["Red PEAD Ø 63–75 mm (" + L2 + " ml, cruza embebida en el vado)", L2 * u.redAgua], ["Válvulas e hidrantes (3)", 3 * u.valv], ["Conexiones con nicho (" + nA + ")", nA * u.conexAgua]],
      luz: [["Subestación aérea 160 kVA y extensión de MT", u.set * u.conSET], ["Postes de HºAº de 9 m (" + p2 + ")", p2 * u.poste], ["Red BT preensamblada 3×95/50 + montaje (" + L2 + " ml)", L2 * (u.conductor + u.montaje)], ["Acometidas a pilar (" + nA + ")", nA * u.acometida], ["Alumbrado público LED (opcional)", (p1 + p2) * u.alumbrado * u.conAlumbrado]],
    };
    const f = p.costF, S = (arr) => arr.reduce((a, x) => a + x[1], 0) * f;
    const tot = (e) => { const calles = S(e.calles), vado = S(e.vado), agua = S(e.agua), luz = S(e.luz), obra = calles + vado + agua + luz; return { calles, vado, agua, luz, obra, dt: obra * p.dirTec, im: obra * p.imprev, mg: obra * p.margenIntegra, total: obra * (1 + p.dirTec + p.imprev + p.margenIntegra) }; };
    const sPre = S(pre), E1 = tot(e1), E2 = tot(e2);
    const obra = E1.obra + E2.obra, dt = E1.dt + E2.dt, im = E1.im + E2.im, mg = E1.mg + E2.mg, total = sPre + E1.total + E2.total;
    return { groups: { pre, e1, e2 }, E1, E2, sPre, sCal: E1.calles + E2.calles, sVad: E1.vado + E2.vado, sAg: E1.agua + E2.agua, sLuz: E1.luz + E2.luz, obra, dt, im, mg, total, perLot: total / n, f, nA, nB, L1, L2: g.pasillo + g.calleA };
  }
  const lotPrice = (p, a) => (p.price + p.priceExtra * Math.max(0, a - p.priceUpTo)) * p.priceF;

  function run(pp) {
    const p = pp || clone(BASE), Bg = budget(p), n = LOTS.length;
    // orden de venta: primero frente a Calle Roma, luego Lote 101, luego Lote 100
    const order = LOTS.filter((l) => l.man === 'B').concat(LOTS.filter((l) => l.man === 'A'));
    const prices = order.map((l) => lotPrice(p, l.a));
    const salesTot = prices.reduce((a, x) => a + x, 0);
    const sold = zeros(), coll = zeros(), saleQ = [];
    // puerta: la obra de la etapa 2 arranca recién cuando se vendieron 8 lotes de la Manzana B
    let q = p.approvalQ + p.delay, k = 0, q8 = null, o2 = null, o2end = null, startA = null;
    order.forEach((l, i) => {
      if (l.man === 'A' && startA === null) { o2 = Math.max(p.obra2Q0 + p.delay, (q8 === null ? q : q8) + 1); o2end = o2 + (p.obra2Q1 - p.obra2Q0); startA = Math.max(p.startA + p.delay, o2end + 1); }
      if (l.man === 'A' && q < startA) { q = startA; k = 0; }
      if (k >= p.pace) { q++; k = 0; } k++;
      const qq = Math.min(Q - 1, q); saleQ.push(qq); sold[qq] += prices[i];
      if (l.man === 'B' && i === 7) q8 = qq;
      coll[qq] += prices[i] * p.ant; spread(coll, prices[i] * (1 - p.ant), qq + 1, qq + p.cuotas); });
    const lastSale = Math.max(...saleQ);
    // egresos
    const infra = zeros(), fee = zeros(), ct = zeros();
    spread(infra, Bg.sPre * 0.6, 0, 1); spread(infra, Bg.sPre * 0.4, 2, 3);
    spread(infra, Bg.E1.total, p.obraQ0 + p.delay, p.obraQ1 + p.delay);
    spread(infra, Bg.E2.total, Math.min(Q - 2, o2), Math.min(Q - 1, o2end));
    let cnt = zeros(); saleQ.forEach((qq) => cnt[qq]++);
    cnt.forEach((c, qq) => (fee[qq] = c * p.integraFee));
    coll.forEach((c, qq) => (ct[qq] = c * (p.comm + p.taxSales)));
    // ---- opción A: el terreno (Daniel) paga infraestructura y fee ----
    const rowsA = []; let cum = 0, minc = 0;
    for (let i = 0; i < Q; i++) { const cf = coll[i] - infra[i] - fee[i] - ct[i]; cum += cf; minc = Math.min(minc, cum); rowsA.push({ q: i, label: qLabel(i), coll: coll[i], infra: infra[i], fee: fee[i], ct: ct[i], cf, cum }); }
    const danA = cum;
    const integraA = fee.reduce((a, x) => a + x, 0) + Bg.mg;
    // ---- opción B: INTEGRA pone la infraestructura y cobra en lotes a precio de lista ----
    const integraValue = Bg.total + p.integraFee * n; // lo que INTEGRA "cobra"
    const avgP = salesTot / n;
    const lotsB = Math.round(integraValue / (avgP * (1 - p.comm - p.taxSales)));
    // INTEGRA recibe lotes repartidos (uno de cada n/lotsB) y los vende al mismo ritmo
    const share = lotsB / n;
    const intCF = zeros(), danCF = zeros(), cashShare = 1 - Bg.mg / Bg.total;
    for (let i = 0; i < Q; i++) { const net = coll[i] - ct[i]; intCF[i] = net * share - infra[i] * cashShare; danCF[i] = net * (1 - share); }
    const intB = intCF.reduce((a, x) => a + x, 0), danB = danCF.reduce((a, x) => a + x, 0);
    let ci = 0, mi = 0; intCF.forEach((x) => { ci += x; mi = Math.min(mi, ci); });
    const qr = Math.pow(1 + p.rate, 0.25) - 1;
    const npv = (cf) => cf.reduce((a, c, i) => a + c / Math.pow(1 + qr, i), 0);
    return {
      p, Bg, n, order, o2, o2end, startA, prices, salesTot, avgP, sold, coll, saleQ, lastSale, rowsA, peakA: minc, danA, integraA, npvA: npv(rowsA.map((r) => r.cf)),
      lotsB, share, intCF, danCF, intB, danB, peakB: mi, irrIntB: annual(irrQ(intCF)), npvIntB: npv(intCF),
      danPerLot: danA / n,
    };
  }
  function irrQ(cf) {
    const f = (r) => cf.reduce((a, c, i) => a + c / Math.pow(1 + r, i), 0);
    if (!cf.some((c) => c < 0) || !cf.some((c) => c > 0)) return NaN;
    const bis = (lo, hi) => { for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; } return (lo + hi) / 2; };
    const f0 = f(0);
    for (let k = 1; k <= 300; k++) { const up = k * 0.005, dn = -k * 0.003; if (f0 * f(up) <= 0) return bis(up - 0.005, up); if (dn > -0.9 && f0 * f(dn) <= 0) return bis(dn, dn + 0.003); }
    return NaN;
  }
  const annual = (r) => (isNaN(r) ? NaN : Math.pow(1 + r, 4) - 1);
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function tri(u, a, m, b) { const F = (m - a) / (b - a); return u < F ? a + Math.sqrt(u * (b - a) * (m - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - m)); }
  function monteCarlo(N = 3000, base = BASE) {
    const R = rng(20261209), res = [];
    for (let i = 0; i < N; i++) {
      const p = clone(base);
      p.costF *= 1 + tri(R(), -0.1, 0.05, 0.35);
      p.priceF *= 1 + tri(R(), -0.2, 0, 0.1);
      p.pace = Math.max(1, Math.round(tri(R(), 1.5, 3.5, 6)));
      const u = R(); p.delay += u < 0.4 ? 0 : u < 0.75 ? 1 : u < 0.93 ? 2 : 3;
      const r = run(p); res.push({ dan: r.danA, perLot: r.danPerLot, irrB: r.irrIntB, intB: r.intB, peak: r.peakA, last: r.lastSale });
    }
    const sorted = (k) => res.map((r) => r[k]).filter((x) => !isNaN(x)).sort((a, b) => a - b);
    const q = (a, x) => a[Math.min(a.length - 1, Math.max(0, Math.floor(x * a.length)))];
    const dan = sorted("dan"), irr = sorted("irrB"), intB = sorted("intB"), last = sorted("last"), peak = sorted("peak");
    return { N, dan, q, danMean: dan.reduce((a, x) => a + x, 0) / dan.length, danP5: q(dan, 0.05), danP50: q(dan, 0.5), danP95: q(dan, 0.95), irrP10: q(irr, 0.1), irrP50: q(irr, 0.5), irrP90: q(irr, 0.9), intBLoss: intB.filter((x) => x < 0).length / intB.length, lastP50: q(last, 0.5), lastP90: q(last, 0.9), peakP5: q(peak, 0.05) };
  }
  function tornado(base = BASE) {
    const b = run(clone(base)).danA;
    const vars = [
      ["Precio de los lotes", (p, s) => (p.priceF *= 1 + s)],
      ["Costo de infraestructura", (p, s) => (p.costF *= 1 + s)],
      ["Pago a INTEGRA por lote", (p, s) => (p.integraFee *= 1 + s)],
      ["Comercialización e impuestos", (p, s) => { p.comm *= 1 + s; p.taxSales *= 1 + s; }],
    ];
    return vars.map(([k, f]) => { const lo = clone(base), hi = clone(base); f(lo, -0.1); f(hi, 0.1); return { k, lo: run(lo).danA - b, hi: run(hi).danA - b }; }).sort((a, z) => Math.max(Math.abs(z.lo), Math.abs(z.hi)) - Math.max(Math.abs(a.lo), Math.abs(a.hi)));
  }
  root.LTModel = { BASE, LOTS, clone, budget, run, monteCarlo, tornado, lotPrice, qLabel, Q };
})(typeof window !== "undefined" ? window : globalThis);
