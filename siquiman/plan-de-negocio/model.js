// Modelo financiero — Les Versants Salud & Vida (USD constantes, sin IVA)
(function (root) {
  const BASE = {
    // ---------- CAPEX: superficies (m2) y costo de obra a costo + fee (USD/m2) ----------
    obras: [
      { id: "salud", n: "Centro de Salud y Dispensario (acceso propio por calle)", m2: 880, usd: 1000, fase: 1 },
      { id: "resid", n: "Residencia de cuidados — 48 habitaciones, edificio de destino exclusivo", m2: 2900, usd: 920, fase: 1 },
      { id: "serv", n: "Edificio de servicios y hotel boutique (cocina central, lavandería, restaurante, 5 suites)", m2: 1100, usd: 880, fase: 1 },
      { id: "semi", n: "Semicubiertos: pórtico de salud, galerías y conectores", m2: 900, usd: 380, fase: 1 },
      { id: "deptos", n: "Departamentos asistidos (12 unidades)", m2: 1344, usd: 800, fase: 1 },
      { id: "casas1", n: "Casas jardín fase 1 (18 unidades + galerías)", m2: 1576, usd: 650, fase: 1 },
      { id: "club", n: "Club de Bienestar: reconversión y pileta climatizada", gl: 240000, fase: 1 },
      { id: "infra", n: "Infraestructura: redes, planta cloacal, subestación, calles, paisajismo, pasarelas", gl: 850000, fase: 1 },
      { id: "casas2", n: "Casas jardín fase 2 (30 unidades + galerías e infraestructura)", m2: 2627, usd: 700, fase: 2 },
    ],
    feeGer: 0.08,          // gerenciamiento y dirección de obra (AZ Integra)
    tech: 480000,          // BMS, domótica, llamado de enfermería, RTLS, CCTV, red, solar, UPS
    techF2: 140000,
    medEq: 500000,         // equipamiento médico + ambulancia
    ffe: 560000,           // mobiliario y equipamiento (cocina, lavandería, habitaciones, suites)
    soft: 0.05,            // proyecto, estudios, habilitaciones (sobre obras)
    conting: 0.07,         // imprevistos
    preop: 480000,         // pre-operativos y capital de trabajo
    land: 1075000,         // terreno: ~43.000 m2 × USD 25/m2
    // ---------- Viviendas: derecho de uso vitalicio + cuota mensual ----------
    fx: 1640,              // ARS por USD (dic-2026)
    // alquiler mensual con expensas y servicios incluidos, en ARS
    units: { A: { n: 14, fee: 0, rentArs: 12e6 }, B: { n: 4, fee: 0, rentArs: 12e6 }, D1: { n: 8, fee: 0, rentArs: 9e6 }, D2: { n: 4, fee: 0, rentArs: 10.5e6 }, A2: { n: 30, fee: 0, rentArs: 12e6 } }, // A2 = fase 2
    rentCostPct: 0.32,     // expensas, mantenimiento, housekeeping, conserjería, seguros y comercialización
    occUnits: 0.9,
    presale: [0.25, 0.4, 0.35, 0],   // cobro de derechos de uso fase 1 (preventa en cuotas durante la obra)
    presale2: [0, 0, 0.35, 0.45, 0.2, 0],
    turnover: 0.11,        // rotación anual de unidades (estadía media ≈ 9 años)
    cuota: 0, cuotaCostPct: 0.62,
    // ---------- Operación (año estabilizado) ----------
    beds: 48, tarifaArs: 6e6, occBeds: 0.9, staffFTE: 48, staffCost: 1150, careOther: 0.30, // otros costos s/ingresos
    diaPlazas: 20, diaTarifa: 600, diaOcc: 0.8, diaMargin: 0.35,
    suites: 5, adr: 115, occHotel: 0.6, restExt: 150000, hotelMargin: 0.24,
    servRev: 420000, servMargin: 0.2,            // viandas, lavandería y limpieza para residentes
    extViandas: 520000, extViandasMargin: 0.22,  // viandas y catering al loteo y a la comunidad (≈ 220/día)
    saludRev: 1200000, saludMargin: 0.16,        // Centro de Salud: consultas, imágenes, laboratorio, guardia
    rehabRev: 560000, rehabMargin: 0.28,         // kinesiología, rehabilitación, odontología y podología (residentes + externos)
    teleN: 120, teleFee: 45, teleMargin: 0.55,   // telemonitoreo para casas del barrio
    clubN: 150, clubFee: 60, clubMargin: 0.35,
    central: 180000,       // estructura central: dirección, administración, marketing, seguros, sistemas
    ramp: [0, 0, 0.55, 0.78, 0.92, 1],           // por año (t0..t5+) sobre el estabilizado
    maint: 0.012,          // mantenimiento de capital s/ capex de obras
    tax: 0.35, dep: 0.035,
    rate: 0.12,            // tasa de descuento USD
    exitMult: 9,           // múltiplo de salida sobre EBITDA + fees de rotación (año 15)
    years: 16,             // t0..t15 (2027–2042)
    investorShare: 0.75, pref: 0.1,
    debtPct: 0.3, debtRate: 0.085, debtAmort: [5, 6, 7, 8], // deuda USD sobre fase 1 (opcional)    // inversor 90 % / dueño del terreno 10 %
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function capex(p) {
    const lines = p.obras.map((o) => ({ ...o, cost: o.gl != null ? o.gl : o.m2 * o.usd }));
    const f1 = lines.filter((l) => l.fase === 1).reduce((a, l) => a + l.cost, 0);
    const f2 = lines.filter((l) => l.fase === 2).reduce((a, l) => a + l.cost, 0);
    const ger1 = f1 * p.feeGer, ger2 = f2 * p.feeGer;
    const soft1 = f1 * p.soft, soft2 = f2 * p.soft;
    const eq1 = p.tech + p.medEq + p.ffe, eq2 = p.techF2;
    const cont1 = (f1 + ger1 + eq1) * p.conting, cont2 = (f2 + ger2 + eq2) * p.conting;
    const F1 = f1 + ger1 + soft1 + eq1 + cont1 + p.preop, F2 = f2 + ger2 + soft2 + eq2 + cont2;
    return { lines, f1, f2, ger1, ger2, soft1, soft2, eq1, eq2, cont1, cont2, F1, F2, total: F1 + F2, obras: f1 + f2 };
  }

  function stabilized(p) {
    const tarifa = p.tarifaArs / p.fx;
    const care = p.beds * p.occBeds * tarifa * 12;
    const careCost = p.staffFTE * p.staffCost * 12 + care * p.careOther;
    const dia = p.diaPlazas * p.diaOcc * p.diaTarifa * 12;
    const hotel = p.suites * p.adr * p.occHotel * 365 + p.restExt;
    const nUnits = Object.values(p.units).reduce((a, u) => a + u.n, 0);
    const rent = Object.values(p.units).reduce((a, u) => a + u.n * (u.rentArs / p.fx) * 12, 0) * p.occUnits;
    const tele = p.teleN * p.teleFee * 12, club = p.clubN * p.clubFee * 12;
    const seg = [
      { k: "Residencia de cuidados", rev: care, ebitda: care - careCost },
      { k: "Centro de Salud", rev: p.saludRev, ebitda: p.saludRev * p.saludMargin },
      { k: "Alquiler de casas y departamentos (con expensas)", rev: rent, ebitda: rent * (1 - p.rentCostPct) },
      { k: "Kinesiología, rehabilitación y odontología", rev: p.rehabRev, ebitda: p.rehabRev * p.rehabMargin },
      { k: "Viandas y catering al barrio y la comunidad", rev: p.extViandas, ebitda: p.extViandas * p.extViandasMargin },
      { k: "Hotel y restaurante", rev: hotel, ebitda: hotel * p.hotelMargin },
      { k: "Viandas, lavandería y limpieza de residentes", rev: p.servRev, ebitda: p.servRev * p.servMargin },
      { k: "Centro de día", rev: dia, ebitda: dia * p.diaMargin },
      { k: "Telemonitoreo del barrio", rev: tele, ebitda: tele * p.teleMargin },
      { k: "Club de Bienestar (abonos)", rev: club, ebitda: club * p.clubMargin },
    ];
    const rev = seg.reduce((a, s) => a + s.rev, 0), e = seg.reduce((a, s) => a + s.ebitda, 0) - p.central;
    return { seg, rev, ebitda: e, nUnits };
  }

  function irr(cf) {
    let lo = -0.9, hi = 1.5;
    const npv = (r) => cf.reduce((a, c, t) => a + c / (1 + r) ** t, 0);
    if (npv(lo) * npv(hi) > 0) return NaN;
    for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (npv(lo) * npv(m) <= 0) hi = m; else lo = m; }
    return (lo + hi) / 2;
  }

  function run(pIn) {
    const p = pIn || BASE;
    const C = capex(p), S = stabilized(p);
    const T = p.years;
    const fees = (k) => p.units[k].n * p.units[k].fee;
    const fees1 = fees("A") + fees("B") + fees("D1") + fees("D2"), fees2 = fees("A2");
    const rows = [];
    let cumFeesBase = 0, depBase = 0;
    for (let t = 0; t < T; t++) {
      const r = { t, year: 2027 + t };
      // capex: fase 1 45 % t0 / 55 % t1 ; fase 2 en t2 (60 %) y t3 (40 %)
      r.capex = -(t === 0 ? C.F1 * 0.45 : t === 1 ? C.F1 * 0.55 : 0) - (t === 2 ? C.F2 * 0.6 : t === 3 ? C.F2 * 0.4 : 0);
      // derechos de uso: fase 1 40 % t1 / 45 % t2 / 15 % t3; fase 2 60 % t3 / 40 % t4
      r.fees = (p.presale[Math.min(t, p.presale.length - 1)] || 0) * fees1 + (p.presale2[Math.min(t, p.presale2.length - 1)] || 0) * fees2;
      cumFeesBase += r.fees;
      r.turn = t >= 5 ? (fees1 + fees2) * p.turnover : 0;
      const ramp = p.ramp[Math.min(t, p.ramp.length - 1)];
      // la fase 2 suma cuotas recién desde t4
      const unitsShare = t >= 4 ? 1 : (S.nUnits - p.units.A2.n) / S.nUnits;
      const cuotaSeg = S.seg[2];
      r.rev = ramp * (S.rev - cuotaSeg.rev * (1 - unitsShare));
      r.ebitda = ramp * (S.ebitda - cuotaSeg.ebitda * (1 - unitsShare));
      if (t === 2) r.ebitda -= 120000; // pérdidas de arranque adicionales
      r.maint = t >= 3 ? -C.obras * p.maint : 0;
      depBase += -r.capex;
      const dep = depBase * p.dep;
      r.tax = -Math.max(0, (r.ebitda + r.fees + r.turn - dep)) * p.tax;
      r.tv = t === T - 1 ? (S.ebitda + (fees1 + fees2) * p.turnover) * p.exitMult : 0;
      r.cf = r.capex + r.fees + r.turn + r.ebitda + r.maint + r.tax + r.tv;
      rows.push(r);
    }
    // deuda opcional: desembolso con la obra de fase 1, intereses anuales, amortización en cuotas iguales
    const D = C.F1 * (p.debtPct || 0);
    let bal = 0;
    rows.forEach((r) => {
      const draw = r.t === 0 ? D * 0.45 : r.t === 1 ? D * 0.55 : 0;
      const int = -bal * p.debtRate * (1 - p.tax);
      const am = p.debtAmort.includes(r.t) ? -D / p.debtAmort.length : 0;
      bal += draw + am;
      r.debt = draw + int + am;
      r.cfEq = r.cf + r.debt;
    });
    const cf = rows.map((r) => r.cf);
    const cfE = rows.map((r) => r.cfEq);
    const irrEq = irr(cfE);
    // cascada: el inversor recupera capital + preferido; luego reparto 75/25 con el sponsor (terreno + desarrollo)
    let acc = 0; const cfInvE = cfE.map((c, t) => {
      acc = acc * (1 + p.pref);
      if (c < 0) { acc += -c; return c; }
      const toPref = Math.min(c, acc); acc -= toPref;
      return toPref + (c - toPref) * p.investorShare;
    });
    const irrInvEq = irr(cfInvE);
    const eqIn = -cfE.filter((c) => c < 0).reduce((a, c) => a + c, 0), eqOut = cfInvE.filter((c) => c > 0).reduce((a, c) => a + c, 0);
    const peakEq = Math.min(...cfE.reduce((acc, c) => { acc.push((acc.length ? acc[acc.length - 1] : 0) + c); return acc; }, []));
    const npv = cf.reduce((a, c, t) => a + c / (1 + p.rate) ** t, 0);
    const pirr = irr(cf);
    // con terreno valorizado como aporte en t0
    const cfLand = cf.map((c, t) => (t === 0 ? c - p.land : c));
    const irrLand = irr(cfLand), npvLand = npv - p.land;
    const cfLandE = cfE.map((c, t) => (t === 0 ? c - p.land : c)); const irrLandEq = irr(cfLandE);
    // inversor: aporta todo el efectivo, recibe su participación
    const cfInv = cf.map((c) => (c < 0 ? c : c * p.investorShare));
    const irrInv = irr(cfInv);
    const invIn = -cf.filter((c) => c < 0).reduce((a, c) => a + c, 0);
    const invOut = cfInv.filter((c) => c > 0).reduce((a, c) => a + c, 0);
    let cum = 0, payback = null;
    for (const r of rows) { const prev = cum; cum += r.cf - r.tv; if (payback === null && cum >= 0 && prev < 0) payback = r.t - 1 + -prev / (r.cf - r.tv); }
    const peak = Math.min(...rows.reduce((acc, r) => { acc.push((acc.length ? acc[acc.length - 1] : 0) + r.cf); return acc; }, []));
    return { p, C, S, rows, cf, cfE, irrEq, irrInvEq, eqIn, moicEq: eqOut / eqIn, peakEq, debt: D, npv, irr: pirr, irrLand, npvLand, irrLandEq, irrInv, moic: invOut / invIn, invIn, payback, peak, fees1, fees2 };
  }

  // ---------- Monte Carlo ----------
  function mulberry(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const tri = (u, a, m, b) => { const f = (m - a) / (b - a); return u < f ? a + Math.sqrt(u * (b - a) * (m - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - m)); };
  function monteCarlo(pIn, n = 4000, seed = 42) {
    const R = mulberry(seed), out = [];
    const base = pIn || BASE;
    for (let i = 0; i < n; i++) {
      const p = clone(base);
      const capF = tri(R(), 0.92, 1.0, 1.22);             // desvío de costo de obra (sesgo a sobrecosto)
      p.obras.forEach((o) => { if (o.gl != null) o.gl *= capF; else o.usd *= capF; });
      p.tech *= capF; p.ffe *= capF;
      const priceF = tri(R(), 0.85, 1.0, 1.12);           // tarifas en USD
      p.tarifaArs *= priceF; p.adr *= priceF; p.diaTarifa *= priceF;
      const rentF = tri(R(), 0.7, 1.0, 1.1); Object.values(p.units).forEach((u) => (u.rentArs *= rentF)); // renta premium: riesgo de precio
      p.occUnits = Math.min(0.97, base.occUnits * tri(R(), 0.7, 1.0, 1.05));
      p.fx *= tri(R(), 0.9, 1.0, 1.25);                  // depreciación del peso vs. tarifas en ARS
      p.extViandas *= tri(R(), 0.5, 1.0, 1.2); p.rehabRev *= tri(R(), 0.6, 1.0, 1.2);
      p.saludRev *= tri(R(), 0.7, 1.0, 1.2);             // demanda del centro de salud
      p.occBeds = Math.min(0.97, base.occBeds * tri(R(), 0.8, 1.0, 1.04));
      p.occHotel *= tri(R(), 0.6, 1.0, 1.25);
      const feeF = tri(R(), 0.85, 1.0, 1.15); Object.values(p.units).forEach((u) => (u.fee *= feeF));
      p.staffCost *= tri(R(), 0.92, 1.0, 1.2);           // costo laboral en USD (apreciación cambiaria)
      p.exitMult = base.exitMult * tri(R(), 0.8, 1.0, 1.15);
      if (R() < 0.2) p.ramp = [0, 0, 0.35, 0.6, 0.8, 0.92, 1]; // demora de un año en llenar
      const r = run(p);
      out.push({ npv: r.npv, irr: r.irr, irrEq: r.irrInvEq });
    }
    const npvs = out.map((o) => o.npv).sort((a, b) => a - b), irrs = out.map((o) => o.irr).filter((x) => !isNaN(x)).sort((a, b) => a - b);
    const q = (arr, x) => arr[Math.floor(x * (arr.length - 1))];
    const mean = npvs.reduce((a, b) => a + b, 0) / npvs.length;
    return { npvs, irrs, mean, p5: q(npvs, 0.05), p50: q(npvs, 0.5), p95: q(npvs, 0.95), probLoss: npvs.filter((x) => x < 0).length / npvs.length,
      var95: mean - q(npvs, 0.05), irrP5: q(irrs, 0.05), irrP50: q(irrs, 0.5), irrP95: q(irrs, 0.95), irrs_all: out.map((o) => o.irr), eqIrrs: out.map((o) => o.irrEq).filter((x) => !isNaN(x)).sort((a, b) => a - b) };
  }

  const api = { BASE, clone, capex, stabilized, run, irr, monteCarlo };
  if (typeof module !== "undefined") module.exports = api; else root.LVModel = api;
})(typeof window !== "undefined" ? window : globalThis);
