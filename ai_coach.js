// ============================================================================
// ROCKY HIJAB - AI COACH PRIBADI STAFF (0 READ SUPABASE + MODE HYBRID)
// ============================================================================

let staffCtx = null;

const staffAiState = {
  username: "",
  statusLoadedAt: 0,
  statusBusy: false,
  analyzeBusy: false,
  enabled: false,
  lastKnownEnabled: false,
  ready: false,
  mode: "hybrid",
  dailyLimit: 3,
  remainingManualToday: 3,
  provider: "",
  model: "",
  lastAnswer: "",
  lastAnswerDate: "",
  lastSlot: "",
  lastGeneratedAtMs: 0,
  autoOpenDoneDate: "",
  autoTriedKeys: new Set(),
  chatHistory: [],
  errorMsg: "",
  cardExpanded: false,
  storeInfo: null,
};

function storageKeyForStaff(username) {
  return "rocky_staff_ai_coach_v1_" + String(username || "guest").toLowerCase();
}

function loadStaffAiLocal(username) {
  const uname = String(username || "").trim().toLowerCase();
  if (!uname || staffAiState.username === uname) return;
  staffAiState.username = uname;
  staffAiState.statusLoadedAt = 0;
  staffAiState.autoTriedKeys = new Set();
  staffAiState.errorMsg = "";
  try {
    const raw = localStorage.getItem(storageKeyForStaff(uname));
    if (!raw) {
      staffAiState.lastAnswer = "";
      staffAiState.lastAnswerDate = "";
      staffAiState.lastKnownEnabled = false;
      staffAiState.enabled = false;
      staffAiState.chatHistory = [];
      staffAiState.autoOpenDoneDate = "";
      staffAiState.storeInfo = null;
      return;
    }
    const p = JSON.parse(raw);
    staffAiState.lastAnswer = String(p.lastAnswer || "");
    staffAiState.lastAnswerDate = String(p.lastAnswerDate || "");
    staffAiState.lastKnownEnabled = p.lastKnownEnabled !== undefined ? Boolean(p.lastKnownEnabled) : Boolean(p.lastAnswer);
    staffAiState.enabled = staffAiState.lastKnownEnabled;
    staffAiState.lastSlot = String(p.lastSlot || "");
    staffAiState.lastGeneratedAtMs = Number(p.lastGeneratedAtMs || 0) || 0;
    staffAiState.autoOpenDoneDate = String(p.autoOpenDoneDate || "");
    staffAiState.provider = String(p.provider || "");
    staffAiState.model = String(p.model || "");
    staffAiState.chatHistory = Array.isArray(p.chatHistory) ? p.chatHistory.slice(-8) : [];
    staffAiState.storeInfo = p.storeInfo && typeof p.storeInfo === "object" ? p.storeInfo : null;
  } catch {}
}

function saveStaffAiLocal() {
  if (!staffAiState.username) return;
  try {
    localStorage.setItem(
      storageKeyForStaff(staffAiState.username),
      JSON.stringify({
        lastAnswer: staffAiState.lastAnswer,
        lastAnswerDate: staffAiState.lastAnswerDate,
        lastKnownEnabled: staffAiState.lastKnownEnabled,
        lastSlot: staffAiState.lastSlot,
        lastGeneratedAtMs: staffAiState.lastGeneratedAtMs,
        autoOpenDoneDate: staffAiState.autoOpenDoneDate,
        provider: staffAiState.provider,
        model: staffAiState.model,
        chatHistory: staffAiState.chatHistory.slice(-8),
        storeInfo: staffAiState.storeInfo || null,
      })
    );
  } catch {}
}

function formatStaffMarkdown(rawText) {
  const safe = staffCtx.esc(String(rawText || ""));
  const lines = safe.split(/\r?\n/);
  const html = [];
  let inList = false;
  const closeList = () => {
    if (inList) {
      html.push("</ul>");
      inList = false;
    }
  };
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || /^[-*_]{3,}$/.test(line)) {
      closeList();
      html.push('<div style="height:5px"></div>');
      continue;
    }
    const inline = line.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    if (/^#{1,3}\s+/.test(line)) {
      closeList();
      html.push(`<div style="font-weight:850;font-size:13.5px;color:#0284c7;margin:8px 0 3px">${inline.replace(/^#{1,3}\s+/, "")}</div>`);
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      closeList();
      html.push(`<div style="font-weight:750;margin:6px 0 2px;line-height:1.45">${inline}</div>`);
      continue;
    }
    if (/^[-*•]\s+/.test(line)) {
      if (!inList) {
        html.push('<ul style="margin:3px 0 6px 17px;padding:0;line-height:1.5">');
        inList = true;
      }
      html.push(`<li style="margin-bottom:3px">${inline.replace(/^[-*•]\s+/, "")}</li>`);
      continue;
    }
    closeList();
    html.push(`<div style="margin-bottom:4px;line-height:1.5">${inline}</div>`);
  }
  closeList();
  return html.join("");
}

function parseStaffNoteItems(note) {
  const raw = String(note || "").trim();
  if (!raw || /kasir cepat|ppob|zidstore|paket akrab/i.test(raw)) return [];
  const items = [];
  for (const part of raw.split(/[,;\n]+/)) {
    const clean = part.replace(/\(.*?\)/g, "").trim();
    if (!clean || clean.length < 2) continue;
    const m = clean.match(/^(.*?)\s*[x×*]\s*(\d+)$/i) || clean.match(/^(\d+)\s*[x×*]\s*(.*?)$/i);
    if (m) {
      const qtyFirst = /^\d+$/.test(m[1]);
      const name = String(qtyFirst ? m[2] : m[1]).trim();
      const qty = Math.max(1, Number(qtyFirst ? m[1] : m[2]) || 1);
      if (name && !/^\d+$/.test(name)) items.push({ name, qty });
    } else if (!/^\d+$/.test(clean) && !/^rp\s*\d/i.test(clean)) {
      items.push({ name: clean.slice(0, 50), qty: 1 });
    }
  }
  return items;
}

function hourBucketJakarta(msVal) {
  try {
    const h = Number(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jakarta",
        hour: "2-digit",
        hour12: false,
      }).format(new Date(Number(msVal || 0) || Date.now()))
    );
    if (!Number.isFinite(h)) return "";
    const s = Math.floor(h / 2) * 2;
    return `${String(s).padStart(2, "0")}:00-${String(Math.min(24, s + 2)).padStart(2, "0")}:00`;
  } catch {
    return "";
  }
}

// 0 READ SUPABASE TAMBAHAN: hanya merangkum state.data milik user yang sedang login
function buildPersonalStaffSnapshot() {
  const {
    state,
    todayKey,
    monthKey,
    todayTx,
    monthTx,
    todayTotal,
    monthTotal,
    todayAtt,
    monthAttendDays,
    totalBonus,
    bonusWithdrawn,
    remainingBonus,
    isDaily,
    isDigitalTxUnsettled,
    settledTxAmount,
    txBonusSum,
    manualBonusToday,
    deleted,
    recordMatchesCurrentAccount,
    ms,
    timeID,
    key,
  } = staffCtx;

  const d = todayKey();
  const yd = staffCtx.yesterdayKey();
  const m = monthKey();
  const txTodaySettled = todayTx().filter((t) => !isDigitalTxUnsettled(t));
  const txMonthSettled = monthTx().filter((t) => !isDigitalTxUnsettled(t));
  const allLive = typeof staffCtx.liveTx === "function" ? staffCtx.liveTx() : txMonthSettled;
  const txYesterdaySettled = allLive.filter((t) => staffCtx.txDate(t) === yd && !isDigitalTxUnsettled(t));
  const todayOmzet = todayTotal();
  const monthOmzet = monthTotal();

  let yesterdayOmzet = 0;
  let yesterdayCash = 0;
  let yesterdayQris = 0;
  const prodYesterday = {};
  const hourYesterday = {};
  for (const t of txYesterdaySettled) {
    const amt = settledTxAmount(t);
    yesterdayOmzet += amt;
    const p = String(t.paymentMethod || t.paymentLabel || t.payment || "").toLowerCase();
    const isQris = p.includes("qris") || p.includes("transfer") || t.isNonCashPayment === true;
    if (isQris) yesterdayQris += amt;
    else yesterdayCash += amt;
    const yb = hourBucketJakarta(t.createdAtMs || t.updatedAtMs);
    if (yb) {
      if (!hourYesterday[yb]) hourYesterday[yb] = { trx: 0, omzet: 0 };
      hourYesterday[yb].trx += 1;
      hourYesterday[yb].omzet += amt;
    }
    for (const it of parseStaffNoteItems(t.note)) {
      prodYesterday[it.name] = (prodYesterday[it.name] || 0) + it.qty;
    }
  }

  const uKey = key(state.user?.username);
  const attYesterdayObj = (state.data.att || []).find(
    (a) => !deleted(a) && recordMatchesCurrentAccount(a) && (typeof staffCtx.attDate === "function" ? staffCtx.attDate(a) : String(a.dateKey || "").slice(0, 10)) === yd
  );

  let cashMonth = 0;
  let qrisMonth = 0;
  const prodMonth = {};
  const prodToday = {};
  const hourMap = {};
  const dailyMap = {};

  for (const t of txMonthSettled) {
    const amt = settledTxAmount(t);
    const p = String(t.paymentMethod || t.paymentLabel || t.payment || "").toLowerCase();
    const isQris = p.includes("qris") || p.includes("transfer") || t.isNonCashPayment === true;
    if (isQris) qrisMonth += amt;
    else cashMonth += amt;

    const dk = staffCtx.txDate(t);
    if (dk) {
      if (!dailyMap[dk]) dailyMap[dk] = { tanggal: dk, trx: 0, omzet: 0 };
      dailyMap[dk].trx += 1;
      dailyMap[dk].omzet += amt;
    }

    const b = hourBucketJakarta(t.createdAtMs || t.updatedAtMs);
    if (b) {
      if (!hourMap[b]) hourMap[b] = { trx: 0, omzet: 0 };
      hourMap[b].trx += 1;
      hourMap[b].omzet += amt;
    }

    for (const it of parseStaffNoteItems(t.note)) {
      prodMonth[it.name] = (prodMonth[it.name] || 0) + it.qty;
      if (dk === d) prodToday[it.name] = (prodToday[it.name] || 0) + it.qty;
    }
  }

  const attTodayObj = todayAtt();

  const unlockMonthCount = (state.data.unlockRequests || []).filter(
    (r) => !deleted(r) && recordMatchesCurrentAccount(r) && String(r.dateKey || "").startsWith(m)
  ).length;

  const drawerAudit = state.data.cashDrawer;
  const drawerDiff = drawerAudit ? Math.round(Number(drawerAudit.differenceAmount ?? drawerAudit.difference_amount ?? 0)) : null;

  const dt = state.data.dailyTarget || {};
  const topMonthProducts = Object.entries(prodMonth)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([nama, qty]) => ({ nama, qty }));
  const topTodayProducts = Object.entries(prodToday)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([nama, qty]) => ({ nama, qty }));
  const topYesterdayProducts = Object.entries(prodYesterday)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([nama, qty]) => ({ nama, qty }));
  const polaJamYesterday = Object.entries(hourYesterday)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([jam, v]) => ({ jam, trx: v.trx, omzet: Math.round(v.omzet) }));
  const recentDays = Object.values(dailyMap)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
    .slice(0, 7);
  const polaJam = Object.entries(hourMap)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([jam, v]) => ({ jam, trx: v.trx, omzet: Math.round(v.omzet) }));

  const activeDaysCount = Object.keys(dailyMap).length;
  const avgDailyOmzetMonth = activeDaysCount > 0 ? Math.round(monthOmzet / activeDaysCount) : 0;
  const vsAvgPct = avgDailyOmzetMonth > 0 && yesterdayOmzet > 0
    ? Number((((yesterdayOmzet - avgDailyOmzetMonth) / avgDailyOmzetMonth) * 100).toFixed(1))
    : null;

  const dailyUser = isDaily();
  const bonusHariIni = dailyUser
    ? Math.round(txBonusSum(txTodaySettled) + manualBonusToday())
    : Math.round(txBonusSum(txTodaySettled));

  return {
    staffName: state.user?.name || state.user?.username || "Staff",
    role: dailyUser ? "harian" : String(state.user?.role || "staff"),
    tanggal: d,
    tanggal_kemarin: yd,
    bulan: m,
    kemarin: {
      tanggal: yd,
      omzet: Math.round(yesterdayOmzet),
      transaksi: txYesterdaySettled.length,
      rata_rata_per_struk: txYesterdaySettled.length ? Math.round(yesterdayOmzet / txYesterdaySettled.length) : 0,
      cash: Math.round(yesterdayCash),
      qris_transfer: Math.round(yesterdayQris),
      perbandingan_vs_rata_harian_bulan_persen: vsAvgPct,
      sudah_absen: Boolean(attYesterdayObj),
      jam_absen: attYesterdayObj ? timeID(ms(attYesterdayObj)) : null,
      produk_terjual_kemarin: topYesterdayProducts,
      pola_jam_kemarin: polaJamYesterday,
    },
    hari_ini: {
      omzet: Math.round(todayOmzet),
      transaksi: txTodaySettled.length,
      rata_rata_per_struk: txTodaySettled.length ? Math.round(todayOmzet / txTodaySettled.length) : 0,
      sudah_absen: Boolean(attTodayObj),
      jam_absen: attTodayObj ? timeID(ms(attTodayObj)) : null,
      estimasi_bonus_atau_gaji_hari_ini: bonusHariIni,
      selisih_laci_tercatat: drawerDiff,
      produk_terjual_hari_ini: topTodayProducts,
    },
    target_harian: {
      target_nominal: Math.round(Number(dt.targetAmount || state.data.targetSettings?.targetAmount || 0)),
      tercapai_nominal: Math.round(Number(dt.currentAmount ?? todayOmzet)),
      sudah_capai: Boolean(dt.achieved),
    },
    bulan_berjalan: {
      total_omzet: Math.round(monthOmzet),
      rata_rata_omzet_per_hari_aktif: avgDailyOmzetMonth,
      total_transaksi: txMonthSettled.length,
      rata_rata_per_struk: txMonthSettled.length ? Math.round(monthOmzet / txMonthSettled.length) : 0,
      pembayaran_cash: Math.round(cashMonth),
      pembayaran_qris_transfer: Math.round(qrisMonth),
      hari_hadir: monthAttendDays(),
      izin_buka_fitur_bulan_ini: unlockMonthCount,
      bonus_terhitung_bulan_ini: dailyUser ? bonusHariIni : Math.round(totalBonus()),
      bonus_sudah_diambil: dailyUser ? 0 : Math.round(bonusWithdrawn()),
      sisa_bonus: dailyUser ? bonusHariIni : Math.round(remainingBonus()),
      top_produk_bulan_ini: topMonthProducts,
      performa_7_hari_terakhir: recentDays,
      pola_jam_transaksi_bulan_ini: polaJam,
    },
  };
}

async function fetchStaffAiStatus(force = false) {
  const token = staffCtx.getStaffSessionToken();
  const uname = staffCtx.key(staffCtx.state.user?.username);
  if (!token || !uname) return null;
  loadStaffAiLocal(uname);

  if (!force && staffAiState.statusLoadedAt && Date.now() - staffAiState.statusLoadedAt < 3 * 60 * 1000) {
    return staffAiState;
  }
  if (staffAiState.statusBusy) return null;
  staffAiState.statusBusy = true;
  try {
    const res = await fetch(`${staffCtx.ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL}/ai-staff-coach`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action: "status" }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      const prevKnown = staffAiState.lastKnownEnabled;
      const prevStore = JSON.stringify(staffAiState.storeInfo || null);
      staffAiState.enabled = Boolean(data.enabled);
      staffAiState.lastKnownEnabled = Boolean(data.enabled);
      staffAiState.ready = Boolean(data.ready);
      staffAiState.mode = String(data.mode || "hybrid");
      staffAiState.dailyLimit = Number(data.dailyLimit || 3);
      staffAiState.remainingManualToday = Number(data.remainingManualToday ?? 3);
      staffAiState.provider = String(data.provider || "");
      staffAiState.model = String(data.model || "");
      if (data.storeInfo && typeof data.storeInfo === "object") {
        staffAiState.storeInfo = data.storeInfo;
      }
      staffAiState.statusLoadedAt = Date.now();
      saveStaffAiLocal();
      if (prevKnown !== staffAiState.lastKnownEnabled || prevStore !== JSON.stringify(staffAiState.storeInfo || null)) {
        staffCtx.render();
      }
    }
  } catch {} finally {
    staffAiState.statusBusy = false;
  }
  return staffAiState;
}

async function callStaffAiAnalyze({ trigger = "manual", triggerSlot = "open", question = "", silent = false } = {}) {
  const token = staffCtx.getStaffSessionToken();
  const uname = staffCtx.key(staffCtx.state.user?.username);
  if (!token || !uname) return false;
  loadStaffAiLocal(uname);
  if (staffAiState.analyzeBusy) return false;

  staffAiState.analyzeBusy = true;
  staffAiState.errorMsg = "";
  if (!silent) renderStaffAiModalOrPage();

  try {
    const snapshot = buildPersonalStaffSnapshot();
    const cleanQ = String(question || "").trim();
    const res = await fetch(`${staffCtx.ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL}/ai-staff-coach`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: "analyze",
        trigger,
        triggerSlot,
        snapshot,
        question: cleanQ,
        history: cleanQ ? staffAiState.chatHistory : [],
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      if (data?.skipped) return false;
      if (res.status === 403 || data?.disabled) {
        staffAiState.enabled = false;
        staffAiState.lastKnownEnabled = false;
        saveStaffAiLocal();
        staffCtx.render();
      }
      throw new Error(data?.error || "Gagal menghubungi AI Coach");
    }

    const d = staffCtx.todayKey();
    if (cleanQ) {
      staffAiState.chatHistory.push({ role: "user", content: cleanQ });
      staffAiState.chatHistory.push({ role: "assistant", content: data.answer });
      if (staffAiState.chatHistory.length > 8) staffAiState.chatHistory = staffAiState.chatHistory.slice(-8);
    } else {
      staffAiState.lastAnswer = data.answer;
      staffAiState.lastAnswerDate = d;
      staffAiState.lastSlot = triggerSlot;
      staffAiState.lastGeneratedAtMs = data.generatedAtMs || Date.now();
      staffAiState.chatHistory = [];
    }

    if (trigger === "auto") {
      staffAiState.autoOpenDoneDate = d;
    }
    if (Number.isFinite(Number(data.remainingManualToday))) {
      staffAiState.remainingManualToday = Number(data.remainingManualToday);
    }
    staffAiState.provider = data.provider || staffAiState.provider;
    staffAiState.model = data.model || staffAiState.model;
    saveStaffAiLocal();

    if (!silent) {
      staffCtx.toast("Evaluasi AI siap!");
    } else {
      staffCtx.render();
    }
    return true;
  } catch (e) {
    staffAiState.errorMsg = e?.message || "Gagal memproses AI Coach";
    if (!silent) staffCtx.toast(staffAiState.errorMsg, true);
    return false;
  } finally {
    staffAiState.analyzeBusy = false;
    renderStaffAiModalOrPage();
  }
}

async function maybeAutoRunStaffAiCoach() {
  if (!staffCtx?.state?.user) return;
  const uname = staffCtx.key(staffCtx.state.user.username);
  loadStaffAiLocal(uname);
  const d = staffCtx.todayKey();
  // Saat ganti hari, paksa cek status terbaru sekali agar mode/limit ikut setting admin terbaru
  const st = await fetchStaffAiStatus(staffAiState.lastAnswerDate !== d);
  if (!st || !st.enabled || !st.ready) return;

  const allLive = typeof staffCtx.liveTx === "function" ? staffCtx.liveTx() : staffCtx.monthTx();
  const hasAnyHistory = allLive.length > 0 || staffCtx.todayTx().length > 0 || (staffCtx.state.data.att || []).length > 0;
  if (!hasAnyHistory) return;

  // Auto evaluasi kemarin setiap ganti hari (mode hybrid)
  if (st.mode !== "manual" && staffAiState.autoOpenDoneDate !== d) {
    const k = `open_${uname}_${d}`;
    if (!staffAiState.autoTriedKeys.has(k)) {
      staffAiState.autoTriedKeys.add(k);
      await callStaffAiAnalyze({ trigger: "auto", triggerSlot: "open", silent: true });
    }
  }
}

function buildStaffAiModalContent() {
  const d = staffCtx.todayKey();
  const snap = buildPersonalStaffSnapshot();
  const isFreshForToday = staffAiState.lastAnswerDate === d || staffAiState.mode === "manual";
  const hasAnswer = Boolean(staffAiState.lastAnswer && isFreshForToday);
  const timeText = staffAiState.lastGeneratedAtMs
    ? new Date(staffAiState.lastGeneratedAtMs).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
    : "";

  const chatHtml = (staffAiState.chatHistory || []).length
    ? `<div style="margin-top:10px;display:flex;flex-direction:column;gap:7px">
        ${staffAiState.chatHistory
          .map((m) =>
            m.role === "user"
              ? `<div style="align-self:flex-end;max-width:88%;background:#0284c7;color:#fff;padding:8px 11px;border-radius:12px 12px 3px 12px;font-size:12px;font-weight:600">${staffCtx.esc(m.content)}</div>`
              : `<div style="align-self:flex-start;width:100%;background:#f8fafc;border:1px solid #e2e8f0;padding:10px 11px;border-radius:12px;font-size:12.2px;color:#0f172a">${formatStaffMarkdown(m.content)}</div>`
          )
          .join("")}
      </div>`
    : "";

  const quickTips = [
    "Cara naikkan nilai per struk saya hari ini?",
    "Produk apa yang paling cocok saya tawarkan ke pembeli?",
    "Bagaimana cara kejar target bonus saya bulan ini?",
  ];

  return `<div id="staffAiModalBody" style="max-height:70vh;overflow-y:auto;padding-right:2px">
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:10px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;padding:8px">
      <div><div style="font-size:10px;color:#0369a1;font-weight:800">Kemarin (${snap.tanggal_kemarin.slice(5)})</div><div class="num" style="font-size:12px;font-weight:900;color:#0f172a">Rp ${staffCtx.rp(snap.kemarin.omzet)}</div><div style="font-size:9.5px;color:#475569">${snap.kemarin.transaksi} trx</div></div>
      <div><div style="font-size:10px;color:#0369a1;font-weight:800">Hari Ini (${d.slice(5)})</div><div class="num" style="font-size:12px;font-weight:900;color:#0f172a">Rp ${staffCtx.rp(snap.hari_ini.omzet)}</div><div style="font-size:9.5px;color:#475569">${snap.hari_ini.transaksi} trx</div></div>
      <div><div style="font-size:10px;color:#0369a1;font-weight:800">Sisa Tanya/Hr</div><div class="num" style="font-size:12px;font-weight:900;color:#0284c7">${staffAiState.remainingManualToday}/${staffAiState.dailyLimit}x</div><div style="font-size:9.5px;color:#475569">Rata2 Rp ${staffCtx.rp(snap.hari_ini.rata_rata_per_struk || snap.kemarin.rata_rata_per_struk)}</div></div>
    </div>

    ${staffAiState.errorMsg ? `<div style="background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:700;margin-bottom:8px">${staffCtx.esc(staffAiState.errorMsg)}</div>` : ""}

    ${
      hasAnswer
        ? `<div style="background:#ffffff;border:1.5px solid #e2e8f0;border-radius:14px;padding:11px 12px;margin-bottom:10px;color:#0f172a">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <span style="font-size:11px;font-weight:850;color:#0284c7">EVALUASI &amp; SARAN PRIBADI ${timeText ? "• " + timeText : ""}</span>
              <span style="font-size:10px;background:#e0f2fe;color:#0369a1;padding:2px 6px;border-radius:6px;font-weight:800">Evaluasi Kemarin</span>
            </div>
            <div style="font-size:12.5px">${formatStaffMarkdown(staffAiState.lastAnswer)}</div>
          </div>`
        : `<div style="text-align:center;padding:16px 10px;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:12px;margin-bottom:10px;font-size:12px;color:#475569">
            Belum ada evaluasi AI hari ini (${d}). Tekan tombol di bawah untuk minta evaluasi kinerja &amp; tips jualan kamu!
          </div>`
    }

    <button type="button" class="btn primary full" ${staffAiState.analyzeBusy || !staffAiState.enabled ? "disabled" : ""} onclick="runManualStaffAiCoach()" style="width:100%;margin-bottom:10px">
      ${staffAiState.analyzeBusy ? "AI sedang menganalisa kinerja kamu..." : "Update Evaluasi AI Sekarang"}
    </button>

    ${chatHtml}

    <div style="margin-top:10px;border-top:1px solid #e2e8f0;padding-top:10px">
      <div style="font-size:12px;font-weight:800;color:#0369a1;margin-bottom:6px">Tanya Asisten Pribadi (khusus kinerja kamu):</div>
      <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px">
        ${quickTips
          .map((q) => `<button type="button" class="btn sm" ${staffAiState.analyzeBusy || !staffAiState.enabled ? "disabled" : ""} onclick="askQuickStaffAi('${staffCtx.esc(q)}')" style="font-size:10.5px;border-radius:999px;padding:4px 9px">${staffCtx.esc(q)}</button>`)
          .join("")}
      </div>
      <div class="staff-ai-input-box">
        <input id="staffAiQuestionInput" class="input" placeholder="Ketik pertanyaan ke AI di sini..." onkeydown="if(event.key==='Enter'){event.preventDefault();submitStaffAiQuestion();}">
        <button type="button" class="btn primary" style="min-height:44px;padding:0 16px;border-radius:11px;font-weight:800;flex-shrink:0" ${staffAiState.analyzeBusy || !staffAiState.enabled ? "disabled" : ""} onclick="submitStaffAiQuestion()">Kirim</button>
      </div>
    </div>
  </div>`;
}

function renderStaffAiModalOrPage() {
  const host = document.getElementById("staffAiModalBody");
  if (host) {
    const tmp = document.createElement("div");
    tmp.innerHTML = buildStaffAiModalContent();
    if (tmp.firstElementChild) host.replaceWith(tmp.firstElementChild);
  } else if (staffCtx) {
    staffCtx.render();
  }
}

function staffAiCoachCard(compact = false) {
  if (!staffCtx?.state?.user) return "";
  const uname = staffCtx.key(staffCtx.state.user.username);
  const staffDisplayName = String(staffCtx.state.user?.name || staffCtx.state.user?.username || uname || "Staff").trim();
  loadStaffAiLocal(uname);
  const d = staffCtx.todayKey();
  if (!staffAiState.statusLoadedAt || (staffAiState.autoOpenDoneDate !== d && !staffAiState.autoTriedKeys.has(`open_${uname}_${d}`))) {
    if (!staffAiState.autoTriedKeys.has(`check_${uname}_${d}_${Math.floor(Date.now() / 60000)}`)) {
      staffAiState.autoTriedKeys.add(`check_${uname}_${d}_${Math.floor(Date.now() / 60000)}`);
      setTimeout(() => maybeAutoRunStaffAiCoach(), 800);
    }
  }
  const canShow = staffAiState.statusLoadedAt ? staffAiState.enabled : staffAiState.lastKnownEnabled;
  if (!canShow) return "";

  const isFreshForToday = staffAiState.lastAnswerDate === d || staffAiState.mode === "manual";
  const hasAnswer = Boolean(staffAiState.lastAnswer && isFreshForToday);
  const badgeText = hasAnswer
    ? `Evaluasi Kemarin • ${d.slice(5)}`
    : (staffAiState.analyzeBusy ? "Menyiapkan..." : (staffAiState.mode === "manual" ? "Manual" : "Otomatis Harian"));

  const bodyHtml = hasAnswer
    ? `<div style="font-size:11.5px;color:#0f172a;margin-top:6px;line-height:1.45;background:rgba(255,255,255,.85);border:1px solid #bae6fd;border-radius:10px;padding:8px 10px">${formatStaffMarkdown(staffAiState.lastAnswer)}</div>`
    : `<div style="font-size:11.5px;color:#0c4a6e;margin-top:4px;line-height:1.4">${staffCtx.esc(
        staffAiState.analyzeBusy
          ? "AI Coach sedang mengevaluasi kinerja kemarin & menyusun target hari ini..."
          : staffAiState.errorMsg
            ? `Belum termuat (${staffAiState.errorMsg}). Ketuk untuk coba lagi.`
            : "Evaluasi kemarin otomatis muncul di sini — ketuk untuk lihat atau tanya AI"
      )}</div>`;

  if (compact) {
    return `<div onclick="openStaffAiCoachModal()" style="margin-bottom:10px;background:linear-gradient(135deg,#f0f9ff 0%,#e0f2fe 100%);border:1.5px solid #7dd3fc;border-radius:14px;padding:10px 12px;cursor:pointer;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:900;color:#0369a1;min-width:0;flex-wrap:wrap">
          <span>Asisten Pribadi ${staffCtx.esc(staffDisplayName)}</span>
          <span style="font-size:9.5px;background:#0284c7;color:#fff;padding:1px 7px;border-radius:999px;font-weight:800">${staffCtx.esc(badgeText)}</span>
        </div>
        <span style="background:#0284c7;color:#fff;font-size:10.5px;font-weight:800;padding:4px 10px;border-radius:9px;flex-shrink:0">${hasAnswer ? "Detail / Tanya" : "Buka"}</span>
      </div>
      ${bodyHtml}
    </div>`;
  }

  return `<div class="card" style="margin-top:10px;margin-bottom:10px;background:linear-gradient(135deg,#f0f9ff 0%,#e0f2fe 100%);border:1.5px solid #7dd3fc;border-radius:16px;padding:12px 14px;cursor:pointer;" onclick="openStaffAiCoachModal()">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
      <div style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:900;color:#0369a1;flex-wrap:wrap">
        <span>Asisten Pribadi ${staffCtx.esc(staffDisplayName)}</span>
        <span style="font-size:9.5px;background:#0284c7;color:#fff;padding:1px 7px;border-radius:999px">${staffCtx.esc(badgeText)}</span>
      </div>
      <button type="button" class="btn sm" style="background:#0284c7;color:#fff;border:none;font-weight:800;flex-shrink:0" onclick="event.stopPropagation();openStaffAiCoachModal()">${hasAnswer ? "Detail / Tanya" : "Buka"}</button>
    </div>
    ${bodyHtml}
  </div>`;
}

function staffStoreInfoStrip() {
  if (!staffCtx?.state?.user) return "";
  const uname = staffCtx.key(staffCtx.state.user.username);
  loadStaffAiLocal(uname);
  const info = staffAiState.storeInfo;
  if (!info || typeof info !== "object") return "";

  const rows = [];
  const hasBmkg = Boolean(info.bmkgKondisi);
  const weatherLabel = info.bmkgKondisi || info.openMeteoKondisi || "";
  const weatherTemp = info.bmkgSuhuC ?? info.openMeteoSuhuC;
  if (weatherLabel) {
    const srcTag = hasBmkg ? "BMKG" : "Cuaca";
    rows.push(
      `<div style="font-size:10px;font-weight:850;color:#ffffff;line-height:1.3">${staffCtx.esc(srcTag)}: ${staffCtx.esc(weatherLabel)}${weatherTemp != null ? ` ${weatherTemp}°C` : ""}</div>`
    );
    if (info.bmkgBesok) {
      rows.push(
        `<div style="font-size:9.2px;font-weight:700;color:rgba(255,255,255,.86);line-height:1.25">Besok: ${staffCtx.esc(info.bmkgBesok)}</div>`
      );
    }
  }

  let holidayText = "";
  if (info.holidayToday) {
    holidayText = `Libur: ${info.holidayToday.nama}`;
  } else if (info.holidayTomorrow) {
    holidayText = `Libur Besok: ${info.holidayTomorrow.nama}`;
  } else if (info.holidayNext) {
    const dt = String(info.holidayNext.tanggal || "");
    const shortDt = dt.length >= 10 ? `${dt.slice(8, 10)}/${dt.slice(5, 7)}` : dt;
    holidayText = `Libur ${shortDt}: ${info.holidayNext.nama}`;
  }
  if (holidayText) {
    rows.push(
      `<div style="font-size:9.5px;font-weight:850;color:#fef08a;line-height:1.3;margin-top:2px">${staffCtx.esc(holidayText)}</div>`
    );
  }

  if (!rows.length) return "";
  return `<div onclick="event.stopPropagation();showStaffStoreInfoDetail()" style="min-width:0;flex:1;text-align:right;position:relative;z-index:2;cursor:pointer">${rows.join("")}</div>`;
}

export function initStaffAiCoach(deps) {
  staffCtx = deps;

  window.showStaffStoreInfoDetail = () => {
    const info = staffAiState.storeInfo;
    if (!info) return;
    const lines = [];
    if (info.bmkgKondisi || info.openMeteoKondisi) {
      const src = info.bmkgKondisi ? "BMKG" : "Cuaca";
      lines.push(`${src} (${info.wilayah || "Cicurug"}): ${info.bmkgKondisi || info.openMeteoKondisi}${info.bmkgSuhuC != null ? ` ${info.bmkgSuhuC}°C` : ""}`);
    }
    if (info.bmkgBesok) lines.push(`Prakiraan Besok (BMKG): ${info.bmkgBesok}`);
    if (info.bmkgGempa) lines.push(`Gempa Terkini (BMKG): ${info.bmkgGempa}`);
    if (info.holidayToday) lines.push(`Libur Hari Ini: ${info.holidayToday.nama}`);
    else if (info.holidayTomorrow) lines.push(`Libur Besok: ${info.holidayTomorrow.nama}`);
    else if (info.holidayNext) lines.push(`Libur Terdekat (${info.holidayNext.tanggal}): ${info.holidayNext.nama}`);
    if (lines.length) staffCtx.toast(lines.join(" | "));
  };

  window.openStaffAiCoachModal = async () => {
    if (!staffCtx.state.user) return;
    const uname = staffCtx.key(staffCtx.state.user.username);
    const staffDisplayName = String(staffCtx.state.user?.name || staffCtx.state.user?.username || uname || "Staff").trim();
    loadStaffAiLocal(uname);
    await fetchStaffAiStatus(true);
    staffCtx.modal(`Asisten Pribadi ${staffDisplayName}`, buildStaffAiModalContent());
  };
  window.runManualStaffAiCoach = () => callStaffAiAnalyze({ trigger: "manual", triggerSlot: "manual", silent: false });
  window.askQuickStaffAi = (q) => callStaffAiAnalyze({ trigger: "manual", triggerSlot: "manual", question: q, silent: false });
  window.submitStaffAiQuestion = () => {
    const inp = document.getElementById("staffAiQuestionInput");
    const q = String(inp?.value || "").trim();
    if (!q) return staffCtx.toast("Ketik pertanyaan dulu");
    if (inp) inp.value = "";
    callStaffAiAnalyze({ trigger: "manual", triggerSlot: "manual", question: q, silent: false });
  };
  window.maybeAutoRunStaffAiCoach = maybeAutoRunStaffAiCoach;

  return { staffAiCoachCard, staffStoreInfoStrip, maybeAutoRunStaffAiCoach };
}
