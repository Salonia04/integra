// Modelo financiero — Paseo El Sauce, Calle Roma (Villa Carlos Paz). USD constantes, sin IVA.
// Período trimestral: q0 = 2027 T1 … q15 = 2030 T4.
(function (root) {
  const Q = 16;
  const qLabel = (q) => `${2027 + Math.floor(q / 4)} T${(q % 4) + 1}`;
  const BASE = {
    // ---------- Productos (venta) ----------
    loc: { n: 20, m2: 60.5, usd: 1300, from: 1, to: 7, ant: 0.4, cuotas: 6 },        // preventa desde 2027 T2
    ent: { take: 0.5, price: 13000, cost: 8000, q: 6 },                                // entrepisos opcionales
    dup: { n: 24, m2: 92, usd: 1350, from: 4, to: 11, ant: 0.3, deliv: 10 },          // pozo desde 2028 T1, entrega media 2029 T3
    lot: { n: 13, m2: 6664, usd: 70, from: 7, to: 12, ant: 0.4, cuotas: 4 },          // etapa 2 desde 2028 T4
    ramp: 0.08,              // lista escalonada: −8 % al abrir la venta, +8 % al cerrar
    delay: 0,                // trimestres de demora general en ventas
    stretch: 1,              // factor de estiramiento de la ventana de ventas
    keep: 0,                 // locales retenidos para renta (no se venden)
    rentM2: 7, capRate: 0.08,// renta USD/m²/mes y tasa de capitalización para valuar los retenidos
    // ---------- Obra (costo directo) ----------
    obras: [
      { id: "infra1", n: "Infraestructura etapa 1: pavimentos (≈ 4.500 m²), redes, alumbrado, plaza y paisajismo", gl: 450000, q0: 2, q1: 5, et: 1 },
      { id: "pabAB", n: "Pabellones A y B: 10 locales en nave metálica + galerías", m2: 605, usd: 460, extra: 180 * 220, q0: 2, q1: 4, et: 1 },
      { id: "pabCD", n: "Pabellones C y D: 10 locales en nave metálica + galerías", m2: 605, usd: 460, extra: 180 * 220, q0: 4, q1: 6, et: 1 },
      { id: "dup1", n: "Dúplex tanda 1 (12 unidades)", m2: 1104, usd: 740, q0: 4, q1: 9, et: 1 },
      { id: "dup2", n: "Dúplex tanda 2 (12 unidades)", m2: 1104, usd: 740, q0: 6, q1: 11, et: 1 },
      { id: "coch", n: "Pérgolas de cocheras y cocheras de la fila 2", gl: 40000, q0: 8, q1: 10, et: 1 },
      { id: "infra2", n: "Etapa 2: vado de HºAº, calle con rotonda, redes de 13 lotes, club simple y parque lineal", gl: 354000, q0: 5, q1: 8, et: 2 },
    ],
    costF: 1,          // factor sobre costo de obra
    soft: 0.05,        // proyecto, estudios (hidráulico, suelos), aprobaciones, PH
    feeGer: 0.08,      // gerenciamiento y dirección de obra (AZ INTEGRA)
    conting: 0.07,     // imprevistos
    comm: 0.03,        // comercialización (inmobiliaria + marketing), sobre cobros
    taxSales: 0.04,    // impuestos sobre ventas (IIBB, sellos, débitos y créditos), sobre cobros
    tax: 0.35,         // Ganancias sobre la utilidad del proyecto
    land: 500000,      // terreno de Daniel, valor de aporte
    landCash: false,   // si true, el terreno se compra al contado en q0 con capital de los inversores
    promote: 0.2,      // participación de AZ INTEGRA en la utilidad, después de devolver capital y terreno
    rate: 0.12,        // tasa de descuento anual en USD
    l100: "bloque",          // "loteo" (13 lotes) o "bloque" (venta del Lote 100 como macrolote)
    bloque: { m2: 9652, usd: 18, q: 8 },
    // esquema original de Daniel: 40 lotes a USD 24.000; infraestructura estimada por AZ INTEGRA
    original: { lots: 40, price: 24000, integra: 4000, infraLot: 11000, vado: 55000, from: 2, to: 13 },
  };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const zeros = () => new Array(Q).fill(0);
  const spread = (arr, amt, q0, q1) => { q0 = Math.max(0, Math.min(Q - 1, q0)); q1 = Math.max(q0, Math.min(Q - 1, q1)); const n = q1 - q0 + 1; for (let q = q0; q <= q1; q++) arr[q] += amt / n; };

  function capex(p) {
    const lines = p.obras.filter((o) => !(p.l100 === "bloque" && o.et === 2)).map((o) => ({ ...o, cost: (o.gl != null ? o.gl : o.m2 * o.usd + (o.extra || 0)) * p.costF }));
    const obra = lines.reduce((a, l) => a + l.cost, 0);
    const entC = Math.round(p.loc.n * p.ent.take) * p.ent.cost * p.costF;
    const soft = obra * p.soft, ger = obra * p.feeGer, cont = obra * p.conting;
    return { lines, obra, entC, soft, ger, cont, total: obra + entC + soft + ger + cont };
  }

  // unidades vendidas por trimestre en la ventana (repartidas parejo), con demora y estiramiento
  function salesPlan(n, from, to, p) {
    const f = from + p.delay, len = Math.max(1, Math.round((to - from + 1) * p.stretch)), t = f + len - 1;
    const plan = []; let sold = 0;
    for (let i = 0; i < len; i++) { const target = Math.round(((i + 1) * n) / len); const k = target - sold; sold = target; const q = Math.min(Q - 1, f + i); const idx = len === 1 ? 0.5 : i / (len - 1); plan.push({ q, k, idx }); }
    return { plan, f, t };
  }

  function run(pp) {
    const p = pp ? pp : clone(BASE);
    const C = capex(p);
    const inflow = { loc: zeros(), ent: zeros(), dup: zeros(), lot: zeros(), hold: zeros() };
    const out = { obra: zeros(), soft: zeros(), ger: zeros(), cont: zeros(), comm: zeros(), txs: zeros(), land: zeros(), tax: zeros() };
    const sales = { loc: 0, ent: 0, dup: 0, lot: 0 };
    const priceAt = (idx) => 1 - p.ramp + 2 * p.ramp * idx;
    // locales
    const nLoc = p.loc.n - p.keep;
    salesPlan(nLoc, p.loc.from, p.loc.to, p).plan.forEach(({ q, k, idx }) => {
      const v = k * p.loc.m2 * p.loc.usd * priceAt(idx); sales.loc += v;
      inflow.loc[q] += v * p.loc.ant; spread(inflow.loc, v * (1 - p.loc.ant), q + 1, q + p.loc.cuotas);
    });
    const nEnt = Math.round(nLoc * p.ent.take); sales.ent = nEnt * p.ent.price; inflow.ent[Math.min(Q - 1, p.ent.q + p.delay)] += sales.ent;
    // dúplex
    const dDeliv = p.dup.deliv + p.delay;
    salesPlan(p.dup.n, p.dup.from, p.dup.to, p).plan.forEach(({ q, k, idx }) => {
      const v = k * p.dup.m2 * p.dup.usd * priceAt(idx); sales.dup += v;
      inflow.dup[q] += v * p.dup.ant; spread(inflow.dup, v * (1 - p.dup.ant), q + 1, Math.max(dDeliv, q + 1));
    });
    // lotes (o venta en bloque del Lote 100)
    if (p.l100 === "bloque") { const v = p.bloque.m2 * p.bloque.usd; sales.lot = v; inflow.lot[Math.min(Q - 1, p.bloque.q + p.delay)] += v; }
    else salesPlan(p.lot.n, p.lot.from, p.lot.to, p).plan.forEach(({ q, k, idx }) => {
      const v = (k / p.lot.n) * p.lot.m2 * p.lot.usd * priceAt(idx); sales.lot += v;
      inflow.lot[q] += v * p.lot.ant; spread(inflow.lot, v * (1 - p.lot.ant), q + 1, q + p.lot.cuotas);
    });
    // locales retenidos: renta desde la entrega y valor al final
    let holdVal = 0, holdRent = 0;
    if (p.keep > 0) {
      const r = p.keep * p.loc.m2 * p.rentM2 * 3; holdRent = r * 4;
      for (let q = 7 + p.delay; q < Q; q++) inflow.hold[q] += r * 0.9; // 10 % vacancia y gastos
      holdVal = (holdRent * 0.9) / p.capRate; inflow.hold[Q - 1] += holdVal;
    }
    // obra
    // las obras posteriores a la etapa 1A arrancan solo al cumplirse las puertas de preventa: se corren con la demora
    const GATED = ["pabCD", "dup1", "dup2", "coch", "infra2"];
    C.lines.forEach((l) => { const d = GATED.includes(l.id) ? p.delay : 0; spread(out.obra, l.cost, l.q0 + d, l.q1 + d); spread(out.ger, l.cost * p.feeGer, l.q0 + d, l.q1 + d); spread(out.cont, l.cost * p.conting, l.q0 + d, l.q1 + d); });
    out.obra[Math.min(Q - 1, p.ent.q)] += C.entC * (nLoc / p.loc.n);
    spread(out.soft, C.soft * 0.6, 0, 1); spread(out.soft, C.soft * 0.4, 2, 8);
    const coll = inflow.loc.map((_, q) => inflow.loc[q] + inflow.ent[q] + inflow.dup[q] + inflow.lot[q]);
    coll.forEach((c, q) => { out.comm[q] = c * p.comm; out.txs[q] = c * p.taxSales; });
    out.land[0] = p.land;
    // flujos
    const rows = [];
    let cum = 0, cumEx = 0;
    for (let q = 0; q < Q; q++) {
      const inc = coll[q] + inflow.hold[q];
      const cost = out.obra[q] + out.soft[q] + out.ger[q] + out.cont[q] + out.comm[q] + out.txs[q];
      rows.push({ q, label: qLabel(q), inc, coll: coll[q], hold: inflow.hold[q], cost, obra: out.obra[q] + out.cont[q], soft: out.soft[q], ger: out.ger[q], comm: out.comm[q] + out.txs[q], land: out.land[q], tax: 0 });
    }
    // Ganancias sobre la utilidad total (terreno como costo), pagado en el último trimestre con caja
    const totInc = rows.reduce((a, r) => a + r.inc, 0), totCost = rows.reduce((a, r) => a + r.cost, 0);
    const pretax = totInc - totCost - p.land;
    const taxAmt = Math.max(0, pretax) * p.tax;
    // Ganancias: se paga en los trimestres con caja positiva desde 2029 T2, en proporción a esa caja
    const pos = rows.map((r, q) => (q >= 9 ? Math.max(0, r.inc - r.cost) : 0)); const sp = pos.reduce((a, x) => a + x, 0);
    rows.forEach((r, q) => { r.tax = sp > 0 ? (taxAmt * pos[q]) / sp : q === Q - 1 ? taxAmt : 0; });
    rows.forEach((r) => { r.cfEx = r.inc - r.cost - r.tax; r.cf = r.cfEx - r.land; cum += r.cf; cumEx += r.cfEx; r.cum = cum; r.cumEx = cumEx; });
    const profit = pretax - taxAmt;
    const salesTot = sales.loc + sales.ent + sales.dup + sales.lot + holdVal;
    // tasas
    const qr = Math.pow(1 + p.rate, 0.25) - 1;
    const npv = rows.reduce((a, r, i) => a + r.cf / Math.pow(1 + qr, i), 0);
    const irr = annual(irrQ(rows.map((r) => r.cf)));
    const irrPre = annual(irrQ(rows.map((r, i) => r.cf + (i === Q - 1 ? taxAmt : 0))));
    // ---- cascada: inversores fondean la caja negativa (ex terreno), Daniel aporta el terreno ----
    let calls = 0, owedInv = 0, owedLand = p.land, peak = 0, bal = 0;
    if (p.landCash) { owedLand = 0; }
    const inv = zeros(), dan = zeros(), az = zeros();
    // si el terreno se compra al contado, los inversores lo pagan en q0
    rows.forEach((r, q) => {
      let c = r.cfEx - (p.landCash ? r.land : 0);
      if (c < 0) { inv[q] += c; calls += -c; owedInv += -c; bal += c; peak = Math.min(peak, -calls + 0); return; }
      // repago de capital de inversores
      const a = Math.min(c, owedInv); inv[q] += a; owedInv -= a; c -= a;
      const b = Math.min(c, owedLand); dan[q] += b; owedLand -= b; c -= b;
      if (c > 0) { const K = calls, V = p.landCash ? 0 : p.land; az[q] += c * p.promote; const rest = c * (1 - p.promote); inv[q] += rest * (K / (K + V)); dan[q] += rest * (V / (K + V)); }
    });
    // capital máximo: mínimo acumulado de la caja financiada por inversores
    let cc = 0, minc = 0; rows.forEach((r) => { cc += r.cfEx - (p.landCash ? r.land : 0); minc = Math.min(minc, cc); });
    const invOut = inv.filter((x) => x < 0).reduce((a, x) => a - x, 0), invIn = inv.filter((x) => x > 0).reduce((a, x) => a + x, 0);
    const irrInv = annual(irrQ(inv));
    const danTot = dan.reduce((a, x) => a + x, 0), azPromote = az.reduce((a, x) => a + x, 0);
    const danFlows = dan.slice(); danFlows[0] -= p.landCash ? 0 : p.land;
    // pagos al terreno: si se compra, Daniel cobra el contado en q0
    const danAll = p.landCash ? p.land + danTot : danTot;
    return {
      p, C, rows, sales, salesTot, holdVal, holdRent, totInc, totCost, pretax, taxAmt, profit, npv, irr, irrPre,
      margin: profit / salesTot, roc: profit / (C.total + p.land), peakEq: minc, calls, inv, dan, az, irrInv, moicInv: invIn / Math.max(1, invOut),
      danTot: danAll, azFee: C.ger, azPromote, azTot: C.ger + azPromote, nLoc,
    };
  }

  function irrQ(cf) {
    const f = (r) => cf.reduce((a, c, i) => a + c / Math.pow(1 + r, i), 0);
    if (!cf.some((c) => c < 0) || !cf.some((c) => c > 0)) return NaN;
    // raíz más cercana a 0 (evita raíces espurias cuando hay más de un cambio de signo)
    const bis = (lo, hi) => { for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; } return (lo + hi) / 2; };
    const f0 = f(0);
    for (let k = 1; k <= 150; k++) { const up = k * 0.005, dn = -k * 0.003; if (f0 * f(up) <= 0) return bis(up - 0.005, up); if (f0 * f(dn) <= 0) return bis(dn, dn + 0.003); }
    return NaN;
  }
  const annual = (r) => (isNaN(r) ? NaN : Math.pow(1 + r, 4) - 1);

  // ---------- Monte Carlo ----------
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function tri(u, a, m, b) { const F = (m - a) / (b - a); return u < F ? a + Math.sqrt(u * (b - a) * (m - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - m)); }
  function monteCarlo(N = 3000, base = BASE) {
    const R = rng(20261207), res = [];
    for (let i = 0; i < N; i++) {
      const p = clone(base);
      p.costF *= 1 + tri(R(), -0.08, 0.02, 0.25);
      p.loc.usd *= 1 + tri(R(), -0.2, 0, 0.12);
      p.dup.usd *= 1 + tri(R(), -0.15, 0, 0.1);
      p.lot.usd *= 1 + tri(R(), -0.25, 0, 0.2);
      const u = R(); p.delay += u < 0.55 ? 0 : u < 0.85 ? 1 : u < 0.97 ? 2 : 3;
      p.stretch *= 1 + tri(R(), -0.1, 0.05, 0.5);
      const r = run(p); res.push({ irr: r.irr, profit: r.profit, npv: r.npv, peak: r.peakEq, margin: r.margin });
    }
    const pick = (k) => res.map((r) => r[k]).filter((x) => !isNaN(x)).sort((a, b) => a - b);
    const q = (arr, x) => arr[Math.min(arr.length - 1, Math.max(0, Math.floor(x * arr.length)))];
    const irr = pick("irr"), pr = pick("profit"), npv = pick("npv"), pk = pick("peak");
    return { N, irr, profit: pr, q, pLoss: pr.filter((x) => x < 0).length / pr.length, pNpvNeg: npv.filter((x) => x < 0).length / npv.length, mean: pr.reduce((a, x) => a + x, 0) / pr.length, var5: q(pr, 0.05), irrP10: q(irr, 0.1), irrP50: q(irr, 0.5), irrP90: q(irr, 0.9), peakP95: q(pk, 0.05) };
  }

  function tornado(base = BASE) {
    const b = run(clone(base)).npv;
    const vars = [
      ["Precio de los dúplex", (p, s) => (p.dup.usd *= 1 + s)],
      ["Costo de obra", (p, s) => (p.costF *= 1 + s)],
      ["Precio de los locales", (p, s) => (p.loc.usd *= 1 + s)],
      ["Valor del terreno", (p, s) => (p.land *= 1 + s)],
      ["Precio de los lotes", (p, s) => (p.lot.usd *= 1 + s)],
      ["Velocidad de venta (±1 trimestre)", (p, s) => (p.delay += s > 0 ? -0 : 1, p.stretch *= s > 0 ? 0.85 : 1.15)],
    ];
    return vars.map(([k, f]) => { const lo = clone(base), hi = clone(base); f(lo, -0.1); f(hi, 0.1); return { k, lo: run(lo).npv - b, hi: run(hi).npv - b }; }).sort((a, z) => Math.max(Math.abs(z.lo), Math.abs(z.hi)) - Math.max(Math.abs(a.lo), Math.abs(a.hi)));
  }

  function original(p = BASE) {
    const o = p.original, sales = o.lots * o.price;
    const infra = (o.lots * o.infraLot + o.vado) * p.costF, over = infra * (p.soft + p.feeGer + p.conting), ct = sales * (p.comm + p.taxSales);
    const net = sales - infra - over - ct;
    return { sales, infra, over, ct, net, integraOffer: o.lots * o.integra, danielGross: sales - o.lots * o.integra };
  }
  root.PSModel = { original, BASE, clone, run, capex, monteCarlo, tornado, qLabel, Q };
})(typeof window !== "undefined" ? window : globalThis);
