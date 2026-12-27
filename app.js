import { createClient as createSupabaseClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const ROCKY_STORE_INFO_CACHE_KEY = "rocky_staff_store_info_v1";
const staffStoreInfoState = { loadedAt: 0, busy: false, info: null };
try {
  const savedStore = JSON.parse(localStorage.getItem(ROCKY_STORE_INFO_CACHE_KEY) || "null");
  if (savedStore && typeof savedStore === "object") staffStoreInfoState.info = savedStore;
} catch {}

const ROCKY_WEATHER_ALERT_DISMISSED_KEY = "rocky_weather_alert_dismissed_v1";

function dismissStaffWeatherAlert() {
  const alertId = staffStoreInfoState.info?.weatherAlert?.id || "";
  if (alertId) {
    try { localStorage.setItem(ROCKY_WEATHER_ALERT_DISMISSED_KEY, alertId); } catch {}
  }
  render();
}
window.dismissStaffWeatherAlert = dismissStaffWeatherAlert;

function staffWeatherAlertBanner() {
  const alert = staffStoreInfoState.info?.weatherAlert;
  if (!alert || !alert.active || !alert.id) return "";
  try {
    if (localStorage.getItem(ROCKY_WEATHER_ALERT_DISMISSED_KEY) === alert.id) return "";
  } catch {}
  const isHigh = alert.severity === "high";
  const displaySource = String(alert.source || "")
    .split("+")
    .map((s) => s.trim())
    .filter((s) => s && !/open-meteo/i.test(s))
    .join(" + ");
  return `
    <div class="weather-alert-banner ${isHigh ? "is-high" : "is-medium"}" role="alert" onclick="showStaffStoreInfoDetail()">
      <div class="weather-alert-main">
        <div class="weather-alert-title">⚠ ${esc(alert.title || "Peringatan Cuaca Ekstrem")} <span class="weather-alert-pill">${esc(alert.timing || "Waspada")}</span></div>
        <div class="weather-alert-detail">${esc(alert.detail || "")}${displaySource ? ` <span class="weather-alert-src">(${esc(displaySource)})</span>` : ""}</div>
      </div>
      <button type="button" class="weather-alert-close" onclick="event.stopPropagation();dismissStaffWeatherAlert()" aria-label="Tutup peringatan cuaca">OK</button>
    </div>
  `;
}

async function refreshStaffStoreInfo(force = false) {
  if (staffStoreInfoState.busy) return;
  if (!force && staffStoreInfoState.loadedAt && Date.now() - staffStoreInfoState.loadedAt < 15 * 60 * 1000) return;
  staffStoreInfoState.busy = true;
  try {
    const res = await fetch(`${ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL}/store-info`);
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok && data.storeInfo) {
      const prev = JSON.stringify(staffStoreInfoState.info || null);
      staffStoreInfoState.info = data.storeInfo;
      staffStoreInfoState.loadedAt = Date.now();
      try { localStorage.setItem(ROCKY_STORE_INFO_CACHE_KEY, JSON.stringify(data.storeInfo)); } catch {}
      if (prev !== JSON.stringify(data.storeInfo)) render();
    }
  } catch {
  } finally {
    staffStoreInfoState.busy = false;
  }
}

function weatherIconSvg(label, size = 13, onLight = false, isWindy = false) {
  const s = String(label || "").toLowerCase();
  const sz = Number(size) || 13;
  const sun = onLight ? "#f59e0b" : "#facc15";
  const cloudMain = onLight ? "#94a3b8" : "#e2e8f0";
  const cloudDark = onLight ? "#64748b" : "#cbd5e1";
  const rain = onLight ? "#0284c7" : "#38bdf8";
  const drizzle = onLight ? "#38bdf8" : "#7dd3fc";
  const bolt = onLight ? "#d97706" : "#facc15";
  const wind = onLight ? "#0d9488" : "#5eead4";
  const windy = Boolean(isWindy) || s.includes("angin");

  let inner = "";
  if (s.includes("petir") || s.includes("badai")) {
    inner = windy
      ? `<path d="M7 13h9a3.2 3.2 0 0 0 .3-6.4A4.6 4.6 0 0 0 7.2 5.7a3.5 3.5 0 0 0-.2 7.3Z" fill="${cloudDark}"/><path d="M3 16h7.5M14.5 16H21" stroke="${wind}" stroke-width="1.9" stroke-linecap="round"/><path d="M12.3 12 10 17h2.4l-.8 4.2 3.6-5.3h-2.3L13.8 12Z" fill="${bolt}"/>`
      : `<path d="M7 15h9.5a3.5 3.5 0 0 0 .3-7A5 5 0 0 0 7.2 7a3.8 3.8 0 0 0-.2 8Z" fill="${cloudDark}"/><path d="M12.5 13 10 18h2.6l-.8 4 3.7-5.5h-2.5L14 13Z" fill="${bolt}"/>`;
  } else if (s.includes("hujan") || s.includes("gerimis")) {
    if (windy) {
      inner = `<path d="M6.5 12.5h9.2a3.2 3.2 0 0 0 .3-6.4A4.6 4.6 0 0 0 6.8 5.2a3.4 3.4 0 0 0-.3 7.3Z" fill="${cloudMain}"/><path d="M3 15h10M15.5 15H21" stroke="${wind}" stroke-width="1.8" stroke-linecap="round"/><path d="M8 17.2 5.5 21M12.8 17.2 10.3 21M17.5 17.2 15 21" stroke="${rain}" stroke-width="1.9" stroke-linecap="round"/>`;
    } else if (s.includes("hujan")) {
      inner = `<path d="M7 14h9.5a3.5 3.5 0 0 0 .3-7A5 5 0 0 0 7.2 6a3.8 3.8 0 0 0-.2 8Z" fill="${cloudMain}"/><path d="M8.5 16.5 7 20.5M12.5 16.5 11 20.5M16.5 16.5 15 20.5" stroke="${rain}" stroke-width="2" stroke-linecap="round"/>`;
    } else {
      inner = `<path d="M7 14h9.5a3.5 3.5 0 0 0 .3-7A5 5 0 0 0 7.2 6a3.8 3.8 0 0 0-.2 8Z" fill="${cloudMain}"/><path d="M9.5 16.8 8.7 19.2M14.5 16.8 13.7 19.2" stroke="${drizzle}" stroke-width="2" stroke-linecap="round"/>`;
    }
  } else if (windy) {
    if (s.includes("cerah")) {
      inner = `<circle cx="8" cy="8.5" r="3.5" fill="${sun}"/><path d="M8 2.5v1.6M2.5 8.5h1.6M4.2 4.7l1.1 1.1M11.8 4.7l-1.1 1.1" stroke="${sun}" stroke-width="1.6" stroke-linecap="round"/><path d="M3 14.5h12.5a2.3 2.3 0 1 0-2.2-3M3 18.5h14.5a2.3 2.3 0 1 1-2.2 3" stroke="${wind}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (s.includes("berawan") || s.includes("mendung") || s.includes("kabut") || s.includes("awan")) {
      inner = `<path d="M6.5 13h9.5a3.2 3.2 0 0 0 .3-6.4A4.6 4.6 0 0 0 6.8 5.7a3.4 3.4 0 0 0-.3 7.3Z" fill="${cloudDark}"/><path d="M3 16h13a2 2 0 1 0-1.8-2.6M3 19.5h10.5" stroke="${wind}" stroke-width="1.9" stroke-linecap="round"/>`;
    } else {
      inner = `<path d="M3 9h11.5a2.5 2.5 0 1 0-2.4-3.2M3 13h15a2.8 2.8 0 1 1-2.6 3.8M3 17h8" stroke="${wind}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  } else if (s.includes("cerah berawan") || s === "berawan") {
    inner = `<circle cx="9.2" cy="9.2" r="3.8" fill="${sun}"/><path d="M8 17h9.2a3.3 3.3 0 0 0 .2-6.6 4.5 4.5 0 0 0-8.6-.9A3.5 3.5 0 0 0 8 17Z" fill="${cloudMain}"/>`;
  } else if (s.includes("mendung") || s.includes("kabut") || s.includes("awan")) {
    inner = `<path d="M6.5 17h10.5a3.8 3.8 0 0 0 .3-7.6A5.2 5.2 0 0 0 7.2 8.2a4.1 4.1 0 0 0-.7 8.8Z" fill="${cloudDark}"/>`;
  } else {
    inner = `<circle cx="12" cy="12" r="4.5" fill="${sun}"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" stroke="${sun}" stroke-width="2" stroke-linecap="round"/>`;
  }
  return `<svg class="wx-ico" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" aria-hidden="true">${inner}</svg>`;
}

function showStaffStoreInfoDetail() {
  const info = staffStoreInfoState.info;
  if (!info) return;
  const p = info.todayParts && typeof info.todayParts === "object" ? info.todayParts : null;
  const windBits = [];
  if (info.currentWindKmj != null) windBits.push(`Angin ${info.currentWindKmj} km/j`);
  if (info.currentGustKmj != null) windBits.push(`hembusan ${info.currentGustKmj} km/j`);
  const rawSrcLabel = String(info.weatherSource || "").trim();
  const srcLabel = /open-meteo/i.test(rawSrcLabel) ? "" : rawSrcLabel;

  if (typeof modal === "function") {
    const alertHtml = info.weatherAlert?.active
      ? `<div class="wx-modal-alert ${info.weatherAlert.severity === "high" ? "is-high" : "is-medium"}">
          <div class="wx-modal-alert-t">⚠ ${esc(info.weatherAlert.title)} (${esc(info.weatherAlert.timing || "Waspada")})</div>
          <div class="wx-modal-alert-d">${esc(info.weatherAlert.detail || "")}</div>
        </div>`
      : "";
    const partsHtml = p
      ? `<div class="wx-modal-grid">
          ${["pagi", "siang", "sore", "malam"].map((k) => {
            const s = p[k];
            if (!s || !s.kondisi) return "";
            const sub = [s.suhu_c != null ? `${s.suhu_c}°C` : "", s.peluang_hujan != null ? `${s.peluang_hujan}%` : "", s.is_angin && s.gust_kmj ? `${s.gust_kmj} km/j` : ""].filter(Boolean).join(" · ");
            return `<div class="wx-modal-cell">
              <div class="wx-modal-cell-k">${esc(s.label || k)}</div>
              <div class="wx-modal-cell-v">${weatherIconSvg(s.kondisi, 18, true, s.is_angin === true)}</div>
              <div class="wx-modal-cell-c">${esc(s.short || s.kondisi)}</div>
              ${sub ? `<div class="wx-modal-cell-s">${esc(sub)}</div>` : ""}
            </div>`;
          }).join("")}
        </div>`
      : "";
    const extras = [];
    if (info.bmkgBesok) {
      extras.push(`<div class="wx-modal-row"><span>Besok</span><b>${weatherIconSvg(info.bmkgBesok, 14, true)} ${esc(info.bmkgBesok)}</b></div>`);
    }
    if (info.bmkgGempa) {
      extras.push(`<div class="wx-modal-row"><span>Gempa (BMKG)</span><b>${esc(info.bmkgGempa)}</b></div>`);
    }
    if (info.holidayToday) {
      extras.push(`<div class="wx-modal-row"><span>Libur Hari Ini</span><b>${esc(info.holidayToday.nama)}</b></div>`);
    } else if (info.holidayTomorrow) {
      extras.push(`<div class="wx-modal-row"><span>Libur Besok</span><b>${esc(info.holidayTomorrow.nama)}</b></div>`);
    } else if (info.holidayNext) {
      extras.push(`<div class="wx-modal-row"><span>Libur (${esc(info.holidayNext.tanggal)})</span><b>${esc(info.holidayNext.nama)}</b></div>`);
    }
    const body = `
      ${alertHtml}
      <div class="wx-modal-now">
        <div class="wx-modal-now-ico">${weatherIconSvg(info.bmkgKondisi || "Berawan", 34, true)}</div>
        <div>
          <div class="wx-modal-now-main">${esc(info.bmkgKondisi || "-")}${info.bmkgSuhuC != null ? ` · ${info.bmkgSuhuC}°C` : ""}</div>
          <div class="wx-modal-now-sub">${esc(info.wilayah || "Cicurug, Sukabumi")}${srcLabel ? ` · ${esc(srcLabel)}` : ""}${windBits.length ? ` · ${esc(windBits.join(", "))}` : ""}</div>
        </div>
      </div>
      ${partsHtml}
      ${extras.length ? `<div class="wx-modal-extras">${extras.join("")}</div>` : ""}
    `;
    const actions = `<button type="button" class="btn primary" onclick="closeModal(true)">Tutup</button>`;
    modal("Info Cuaca & Toko", body, actions, "tx-modal weather-detail-modal");
    return;
  }

  const lines = [];
  if (info.bmkgKondisi) lines.push(`${info.bmkgKondisi}${info.bmkgSuhuC != null ? ` ${info.bmkgSuhuC}°C` : ""}`);
  if (info.bmkgBesok) lines.push(`Besok: ${info.bmkgBesok}`);
  if (lines.length) toast(lines.join(" | "));
}
window.showStaffStoreInfoDetail = showStaffStoreInfoDetail;

function currentWibHour() {
  try {
    const h = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      hour12: false,
    }).format(new Date());
    const n = Number(h);
    if (Number.isFinite(n)) return n % 24;
  } catch {}
  return new Date().getHours();
}

function staffStoreInfoStrip() {
  const info = staffStoreInfoState.info;
  if (!info || typeof info !== "object") return "";
  const rows = [];
  if (info.bmkgKondisi) {
    rows.push(
      `<div class="wx-strip-cur"><span>${esc(info.bmkgKondisi)}${info.bmkgSuhuC != null ? ` ${info.bmkgSuhuC}°C` : ""}</span></div>`
    );
    const p = info.todayParts;
    if (p && typeof p === "object") {
      const wibHour = currentWibHour();
      const segDefs = [
        { key: "pagi", label: "Pagi", endHour: 10 },
        { key: "siang", label: "Siang", endHour: 14 },
        { key: "sore", label: "Sore", endHour: 17 },
        { key: "malam", label: "Malam", endHour: 23 },
      ];
      const segs = segDefs
        .filter((d) => wibHour <= d.endHour && p[d.key]?.kondisi)
        .slice(0, 3)
        .map((d) => `<span class="wx-seg" title="${d.label}: ${esc(p[d.key].kondisi)}${p[d.key].is_angin ? " · Angin kencang" : ""}">${d.label} ${weatherIconSvg(p[d.key].kondisi, 12, false, p[d.key].is_angin === true)}</span>`);
      if (segs.length) {
        rows.push(`<div class="wx-strip-parts">${segs.join('<span class="wx-dot">·</span>')}</div>`);
      }
    }
  }
  let holidayText = "";
  if (info.holidayToday) holidayText = `Libur: ${info.holidayToday.nama}`;
  else if (info.holidayTomorrow) holidayText = `Libur Besok: ${info.holidayTomorrow.nama}`;
  else if (info.holidayNext) {
    const dt = String(info.holidayNext.tanggal || "");
    const shortDt = dt.length >= 10 ? `${dt.slice(8, 10)}/${dt.slice(5, 7)}` : dt;
    holidayText = `Libur ${shortDt}: ${info.holidayNext.nama}`;
  }
  if (holidayText) {
    rows.push(`<div class="wx-strip-holiday">${esc(holidayText)}</div>`);
  }
  if (!rows.length) return "";
  return `<div class="wx-strip" onclick="event.stopPropagation();showStaffStoreInfoDetail()">${rows.join("")}</div>`;
}

// === SUPABASE MIGRATION CONFIG ===
// Disamakan dengan Server Pusat. Jangan taruh service_role / sb_secret di frontend.
const SUPABASE_URL = "https://ismjupxoiywttkrekmfg.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlzbWp1cHhvaXl3dHRrcmVrbWZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkyNzc4MDEsImV4cCI6MjA5NDg1MzgwMX0.WVwqEdkPQ_x9NWR8QXTm85mIAvN8d9V2FaMJ2NiAMC0";
const supabaseConfig = { projectId: "ismjupxoiywttkrekmfg" };
const supabase = createSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const db = { type: "supabase", client: supabase };
const app = db;
const firebaseConfig = supabaseConfig; // alias lama agar logic lama tetap jalan.

// === FIRESTORE COMPAT LAYER DI ATAS SUPABASE ===
// Menjaga logic staff tetap sama: collection/doc/query/where/limit/getDoc/getDocs/setDoc/addDoc/onSnapshot/serverTimestamp.
const SUPABASE_FALLBACK_POLL_MS = 15 * 1000;
const SUPABASE_REALTIME_DEBOUNCE_MS = 450;
const SUPABASE_UNCHANGED_NOTIFY_MS = 60000;
const SERVER_TIMESTAMP_SENTINEL = { __supabaseServerTimestamp: true };
const serverTimestamp = () => SERVER_TIMESTAMP_SENTINEL;
const doc = (_db, collectionName, id) => ({
  kind: "doc",
  collectionName,
  id: String(id || ""),
});
const collection = (_db, collectionName) => ({
  kind: "collection",
  collectionName,
});
const where = (field, op, value) => ({ kind: "where", field, op, value });
const limit = (count) => ({ kind: "limit", count: Number(count || 0) });
const query = (base, ...constraints) => ({
  kind: "query",
  collectionName: base.collectionName,
  constraints,
});
function makeId(prefix = "") {
  return `${prefix}${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}
function deepCloneCompat(value) {
  if (value === null || value === undefined) return value;
  if (value === SERVER_TIMESTAMP_SENTINEL || value?.__supabaseServerTimestamp)
    return new Date().toISOString();
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(deepCloneCompat);
  if (typeof value === "object") {
    if (typeof value.toDate === "function") return value.toDate().toISOString();
    const out = {};
    Object.entries(value).forEach(([k, v]) => {
      if (v !== undefined) out[k] = deepCloneCompat(v);
    });
    return out;
  }
  return value;
}
function normalizeRow(row) {
  const data = row?.data && typeof row.data === "object" ? row.data : {};
  return { id: row?.id, ...data };
}
function docSnapshot(id, data) {
  return {
    id,
    exists: () => !!data,
    data: () => (data ? { ...data } : undefined),
  };
}
function querySnapshot(rows) {
  const docs = rows.map((row) => ({ id: row.id, data: () => ({ ...row }) }));
  return {
    docs,
    size: docs.length,
    empty: docs.length === 0,
    forEach(cb) {
      docs.forEach(cb);
    },
    docChanges() {
      return docs.map((doc) => ({ type: "added", doc }));
    },
  };
}
function snapshotSignature(snap) {
  try {
    if (snap && Array.isArray(snap.docs)) {
      return snap.docs
        .map((d) => `${d.id}:${JSON.stringify(d.data())}`)
        .join("|");
    }
    return `${snap?.exists?.() ? "1" : "0"}:${JSON.stringify(snap?.data?.() || null)}`;
  } catch (e) {
    return String(Date.now());
  }
}
function snapshotIds(snap) {
  try {
    if (snap && Array.isArray(snap.docs))
      return new Set(snap.docs.map((d) => String(d.id)));
    return snap?.id ? new Set([String(snap.id)]) : new Set();
  } catch (e) {
    return new Set();
  }
}
function getFieldValue(row, field) {
  return String(field || "")
    .split(".")
    .reduce((acc, key) => (acc == null ? undefined : acc[key]), row);
}
function compareWhere(row, c) {
  const a = getFieldValue(row, c.field),
    b = c.value;
  if (c.op === "==") return String(a) === String(b);
  if (c.op === "!=") return String(a) !== String(b);
  if (c.op === ">=") return String(a) >= String(b);
  if (c.op === "<=") return String(a) <= String(b);
  if (c.op === ">") return String(a) > String(b);
  if (c.op === "<") return String(a) < String(b);
  if (c.op === "in")
    return Array.isArray(b) && b.map(String).includes(String(a));
  return true;
}
function rowMatchesQuery(row, refOrQuery) {
  if (!row) return false;
  if (refOrQuery.kind === "doc")
    return String(row.id || "") === String(refOrQuery.id || "");
  const constraints = refOrQuery.constraints || [];
  return constraints
    .filter((c) => c.kind === "where")
    .every((c) => compareWhere(row, c));
}
function realtimePayloadRow(payload) {
  const raw =
    payload?.new && Object.keys(payload.new).length
      ? payload.new
      : payload?.old;
  return raw ? normalizeRow(raw) : null;
}
function realtimeChannelName(refOrQuery) {
  const table = String(refOrQuery.collectionName || "data").replace(
    /[^a-zA-Z0-9_]/g,
    "_",
  );
  const scope =
    refOrQuery.kind === "doc"
      ? String(refOrQuery.id || "doc")
      : Math.random().toString(36).slice(2, 10);
  return `staff_${table}_${scope.replace(/[^a-zA-Z0-9_]/g, "_")}_${Date.now().toString(36)}`;
}
function realtimeFilter(refOrQuery) {
  if (refOrQuery.kind !== "doc") return null;
  const id = String(refOrQuery.id || "");
  return id ? `id=eq.${id.replace(/[,()]/g, "")}` : null;
}
function isRealtimePayloadRelevant(refOrQuery, payload, lastIds) {
  const row = realtimePayloadRow(payload);
  if (!row) return true;
  if (refOrQuery.kind === "doc")
    return String(row.id || "") === String(refOrQuery.id || "");
  if (lastIds && lastIds.has(String(row.id || ""))) return true;
  return rowMatchesQuery(row, refOrQuery);
}
async function getDoc(ref) {
  const { data, error } = await supabase
    .from(ref.collectionName)
    .select("id,data")
    .eq("id", ref.id)
    .maybeSingle();
  if (error) throw error;
  return docSnapshot(ref.id, data ? normalizeRow(data) : null);
}
const getDocFromServer = getDoc;
async function getDocs(qy) {
  const collectionName = qy.collectionName;
  const constraints = qy.constraints || [];
  const hardLimit = constraints.find((c) => c.kind === "limit")?.count || 1000;
  const wheres = constraints.filter((c) => c.kind === "where");
  let req = supabase.from(collectionName).select("id,data");
  let canServerFilter = true;
  for (const c of wheres) {
    // Supabase menyimpan field aplikasi di kolom JSONB `data`.
    // Filter langsung di server supaya transaksi terbaru tidak hilang dari riwayat
    // saat tabel sudah ramai. Fallback filter browser tetap dipakai di bawah.
    const field = String(c.field || "");
    const safeField = /^[a-zA-Z0-9_]+$/.test(field);
    const path = `data->>${field}`;
    if (safeField && c.op === "==") {
      req = req.eq(path, String(c.value));
    } else if (safeField && c.op === "!=") {
      req = req.neq(path, String(c.value));
    } else if (safeField && c.op === ">=") {
      req = req.gte(path, String(c.value));
    } else if (safeField && c.op === "<=") {
      req = req.lte(path, String(c.value));
    } else if (safeField && c.op === ">") {
      req = req.gt(path, String(c.value));
    } else if (safeField && c.op === "<") {
      req = req.lt(path, String(c.value));
    } else if (safeField && c.op === "in" && Array.isArray(c.value)) {
      req = req.in(path, c.value.map(String));
    } else {
      canServerFilter = false;
    }
  }
  // Untuk transaksi, ambil buffer lebih besar dan urutkan id DESC karena id transaksi
  // mengandung timestamp: stafftx_user_171... Ini mencegah polling menimpa riwayat
  // dengan hasil query parsial ketika data server sudah banyak.
  const fetchLimit = canServerFilter
    ? hardLimit
    : collectionName === "transactions"
      ? Math.min(Math.max(hardLimit * 50, 1000), 5000)
      : Math.min(Math.max(hardLimit * 3, hardLimit), 5000);
  if (collectionName === "transactions")
    req = req.order("id", { ascending: false });
    
  let allData = [];
  let from = 0;
  const pageSize = 1000;
  let error = null;

  while (allData.length < fetchLimit) {
    let to = Math.min(from + pageSize - 1, fetchLimit - 1);
    let res = await req.range(from, to);
    if (res.error) {
      error = res.error;
      break;
    }
    if (res.data && res.data.length > 0) {
      allData.push(...res.data);
    }
    if (!res.data || res.data.length < (to - from + 1)) {
      break;
    }
    from += (to - from + 1);
  }

  if (error) throw error;
  let rows = (allData || []).map(normalizeRow);
  // Tetap filter ulang di browser untuk keamanan dan operator selain ==.
  wheres.forEach((c) => {
    rows = rows.filter((row) => compareWhere(row, c));
  });
  rows = sortDesc(rows);
  return querySnapshot(rows.slice(0, hardLimit));
}
const getDocsFromServer = getDocs;
async function setDoc(ref, payload, options = {}) {
  const nextData = deepCloneCompat(payload || {});
  let finalData = nextData;
  if (options?.merge) {
    const oldSnap = await getDoc(ref).catch(() => docSnapshot(ref.id, null));
    finalData = { ...(oldSnap.exists() ? oldSnap.data() : {}), ...nextData };
    delete finalData.id;
  }
  const { error } = await supabase
    .from(ref.collectionName)
    .upsert({ id: ref.id, data: finalData }, { onConflict: "id" });
  if (error) throw error;
  return ref;
}
async function addDoc(colRef, payload) {
  const ref = doc(db, colRef.collectionName, makeId());
  await setDoc(ref, payload || {});
  return ref;
}
async function deleteDoc(ref) {
  const { error } = await supabase
    .from(ref.collectionName)
    .delete()
    .eq("id", ref.id);
  if (error) throw error;
}
function onSnapshot(refOrQuery, next, errorCb) {
  let stopped = false;
  let lastSignature = "";
  let lastNotifyMs = 0;
  let lastIds = new Set();
  let realtimeChannel = null;
  let queuedTimer = 0;
  const run = async ({ force = false } = {}) => {
    try {
      const snap =
        refOrQuery.kind === "doc"
          ? await getDoc(refOrQuery)
          : await getDocs(refOrQuery);
      const sig = snapshotSignature(snap);
      const now = Date.now();
      lastIds = snapshotIds(snap);
      if (
        !force &&
        sig === lastSignature &&
        now - lastNotifyMs < SUPABASE_UNCHANGED_NOTIFY_MS
      )
        return;
      lastSignature = sig;
      lastNotifyMs = now;
      if (!stopped) next(snap);
    } catch (e) {
      lastSignature = "";
      console.warn("Supabase snapshot error:", e?.message || e);
      if (!stopped && errorCb) errorCb(e);
    }
  };
  const queueRun = () => {
    if (stopped) return;
    clearTimeout(queuedTimer);
    queuedTimer = setTimeout(() => run(), SUPABASE_REALTIME_DEBOUNCE_MS);
  };
  run({ force: true });
  try {
    const table = String(refOrQuery.collectionName || "");
    if (table && supabase?.channel) {
      const config = { event: "*", schema: "public", table };
      const filter = realtimeFilter(refOrQuery);
      if (filter) config.filter = filter;
      realtimeChannel = supabase
        .channel(realtimeChannelName(refOrQuery))
        .on("postgres_changes", config, (payload) => {
          if (isRealtimePayloadRelevant(refOrQuery, payload, lastIds))
            queueRun();
        })
        .subscribe((status) => {
          if (
            !stopped &&
            (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
          ) {
            console.warn("Supabase realtime fallback:", table, status);
          }
        });
    }
  } catch (e) {
    console.warn("Supabase realtime init skipped:", e?.message || e);
  }
  const timer = setInterval(run, SUPABASE_FALLBACK_POLL_MS);
  return () => {
    stopped = true;
    clearInterval(timer);
    clearTimeout(queuedTimer);
    if (realtimeChannel) {
      try {
        supabase.removeChannel(realtimeChannel).catch(() => {});
      } catch (e) {}
    }
  };
}

const OFFICE_LOC = { lat: -6.786168, lng: 106.780918 };
const RADIUS_LIMIT = 200,
  MEMBER_URL = "https://idhamkhalid24.github.io/kode-khusus-member/";
const SESSION = "rocky_firebase_session_v1",
  LEGACY_SESSION = "rocky_staff_compact_manual_v1",
  PENDING_KEY = "rocky_staff_pending_sync_v2",
  MANUAL_BONUS_SEEN = "rocky_staff_manual_bonus_seen_v1",
  BONUS_WITHDRAWAL_SEEN = "rocky_staff_bonus_withdrawal_seen_v1",
  TARGET_NOTICE_SEEN = "rocky_staff_target_notice_seen_v1",
  FIRST_TX_PARTY_SEEN = "rocky_staff_first_tx_party_seen_v1",
  DEVICE_ID_KEY = "rocky_staff_device_id_v1",
  DEVICE_USER_KEY = "rocky_staff_device_user_v1",
  ADMIN = ["admin"];
const DEFAULT_BONUS = {
  transactionBonusRate: 0.015,
  transactionBonusPercent: 1.5,
  closingBonusPerMinute: 100,
  closingDeadlineTime: "18:00",
  closingDeadlineHour: 18,
  closingDeadlineMinute: 0,
  closingDeadlineMinutes: 1080,
};
const DAILY_TARGET_AMOUNT = 2500000;
const BONUS_TARGET_AMOUNT = 10000;
const TARGET_SETTINGS_TABLE = "targetSettings";
const DAILY_TARGETS_TABLE = "dailyTargets";
const TARGET_BONUS_REWARDS_TABLE = "targetBonusRewards";
const TARGET_NOTIFICATIONS_TABLE = "targetNotifications";
const BONUS_WITHDRAWAL_TYPE = "bonus_withdrawal";
const HEADER_GUIDE_NOTE_DOC_ID = "__header_icon_guide_note";
const DEFAULT_HEADER_GUIDE_NOTE =
  "Bonus adalah apresiasi tambahan dan dapat berubah sewaktu-waktu. Fokus utama tetap pada penjualan, kinerja, pelayanan, dan tanggung jawab kerja.";
const STAFF_DAILY_NOTE_DOC_ID = "__staff_daily_home_note";
const DEFAULT_STAFF_DAILY_NOTE =
  "Semangat bekerja hari ini. Pastikan transaksi dicatat dengan benar dan refresh jika data belum masuk.";
const RECEIPT_TEXT_DOC_ID = "__receipt_text_settings";
const DEFAULT_RECEIPT_TEXT_SETTINGS = {
  storeName: "ROCKY HIJAB",
  storeSubtext: "",
  dailyTitle: "TRANSAKSI HARI INI",
  dateLabel: "Tanggal",
  cashierLabel: "Kasir",
  productLabel: "Produk",
  totalLabel: "Total",
  countLabel: "Jumlah",
  footerText: "Terima kasih",
  bottomFeedLines: 6,
};
const STAFF_UNLOCK_TABLE = "staff_leave_requests";
const LIMITS = {
  txToday: 120,
  attMonth: 90,
  manualToday: 80,
  closingsToday: 80,
  unlockRequests: 160,
  txBonusAll: 2000,
  manualBonusAll: 1000,
  closingsAll: 1500,
  targetTxToday: 5000,
  targetUsers: 1000,
  targetAttToday: 2000,
};
const INITIAL_LEGACY_LIMITS = { tx: 300, att: 90, manual: 200 };
const ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL =
  "https://ulxirpihvpgcgmkontnp.supabase.co/functions/v1/rocky-notif";
const ROCKY_ADMIN_NOTIFY_WORKER_URL =
  ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL + "/notify-transaction";
const ROCKY_ADMIN_NOTIFY_ATTENDANCE_URL =
  ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL + "/notify-attendance";
const ROCKY_ADMIN_NOTIFY_TRANSACTION_DELETE_URL =
  ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL + "/notify-transaction-delete";
const ROCKY_ADMIN_NOTIFY_UNLOCK_URL =
  ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL + "/notify-feature-unlock";
const ROCKY_ADMIN_NOTIFY_TARGET_URL =
  ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL + "/notify-target-achieved";
const ROCKY_ADMIN_NOTIFY_KEMBALIAN_URL =
  ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL + "/notify-kembalian-besok";
const ROCKY_STAFF_NOTIFY_MANUAL_BONUS_URL =
  ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL + "/notify-staff-manual-bonus";
const ROCKY_INVESTOR_NOTIFY_URL =
  ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL + "/notify-investor-transaction";
const ROCKY_TELEGRAM_NOTIFY_URL = ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL + "/notify-telegram";
const ROCKY_WA_NOTIFY_URL = ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL + "/notify-whatsapp";
function getStaffSessionToken() {
  return String(state?.user?.sessionToken || "").trim();
}
function staffAuthHeaders(extra = {}) {
  const headers = { ...extra };
  const token = getStaffSessionToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}
async function verifyStaffPinOnServer(pin, { mode = "user", fallbackError = "PIN salah" } = {}) {
  const cleanPin = String(pin || "").trim();
  const token = getStaffSessionToken();
  if (!cleanPin) return { ok: false, error: "PIN wajib diisi" };
  if (!token) {
    if (typeof clearSessionAndRender === "function") {
      clearSessionAndRender("Sesi login lama. Silakan login ulang.");
    }
    return { ok: false, error: "Sesi tidak valid" };
  }
  try {
    const res = await fetch(`${ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL}/auth-verify-pin`, {
      method: "POST",
      headers: staffAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ pin: cleanPin, mode }),
    });
    const data = await res.json().catch(() => null);
    if (res.status === 401 && /sesi/i.test(String(data?.error || ""))) {
      if (typeof clearSessionAndRender === "function") {
        clearSessionAndRender("Sesi berakhir. Silakan login ulang.");
      }
      return { ok: false, error: data?.error || "Sesi berakhir" };
    }
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || fallbackError };
    }
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: "Gagal verifikasi PIN ke server: " + (e?.message || e) };
  }
}
const REFRESH_COOLDOWN_MS = 30000;
const KAS_PRIBADI_SUPABASE_URL = "https://myxrvipyodadnldtomzs.supabase.co";
const KAS_PRIBADI_SUPABASE_ANON_KEY =
  "sb_publishable_aG-kyasJNCEk2U9fN5T4qg_GfY0FpPH";
const KAS_PRIBADI_OWNER_ID = "rocky-hijab";
const CASH_DRAWER_TABLE = "cash_drawer_audits";
const cashDrawerClient = createSupabaseClient(
  KAS_PRIBADI_SUPABASE_URL,
  KAS_PRIBADI_SUPABASE_ANON_KEY,
);

// Bridge ke aplikasi Belanjaku: staff bisa lapor barang kosong (nama barang + warna).
const BELANJAKU_BRIDGE_KEY = "stafku_to_belanjaku_barang_kosong_v1";
const BELANJAKU_SUPABASE_URL = "https://phuzgriglgovzcwgbehr.supabase.co";
const BELANJAKU_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBodXpncmlnbGdvdnpjd2diZWhyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg1OTQ3ODUsImV4cCI6MjA5NDE3MDc4NX0.gf-cfo8Vos8uYgZRHG0KUB4xMhXAld2oTYv-wNiKneE";
// Kunci di atas adalah anon-public Supabase untuk tabel Belanjaku, bukan service role.
const BELANJAKU_SUPABASE_ITEMS_TABLE = "belanja_items";

// HYBRID HEMAT READ: realtime tetap aktif, tapi polling cek device diperlambat.
const DEVICE_SESSION_CHECK_MS = 5 * 60 * 1000; // sebelumnya 15 detik, sekarang 5 menit
const DEVICE_SESSION_ACTION_CACHE_MS = 30 * 1000;
let lastManualRefreshAt = 0;
let lastDeviceSessionCheckAt = 0;
let staffRealtimeUnsubs = [];
let staffRealtimeStartedFor = "";
function defaultDailyTargetState(dateKey = todayKey()) {
  return {
    dateKey,
    targetAmount: DAILY_TARGET_AMOUNT,
    bonusAmount: BONUS_TARGET_AMOUNT,
    totalAmount: 0,
    progressPercent: 0,
    reached: false,
    bonusApplied: false,
    activeUsers: [],
    rewardedUsers: [],
    updatedAtMs: 0,
  };
}
const state = {
  user: null,
  page: "home",
  pos: null,
  busy: false,
  lastSyncMs: 0,
  syncing: false,
  syncError: "",
  data: {
    tx: [],
    att: [],
    closings: [],
    manual: [],
    unlockRequests: [],
    targetTx: [],
    targetUsers: [],
    targetAtt: [],
    targetSettings: {
      targetAmount: DAILY_TARGET_AMOUNT,
      bonusAmount: BONUS_TARGET_AMOUNT,
    },
    dailyTarget: defaultDailyTargetState(),
    targetNotification: null,
    bonus: { ...DEFAULT_BONUS },
    headerGuideNote: DEFAULT_HEADER_GUIDE_NOTE,
    staffDailyNote: { note: DEFAULT_STAFF_DAILY_NOTE, enabled: true },
    receiptSettings: { ...DEFAULT_RECEIPT_TEXT_SETTINGS },
    cashDrawer: null,
    drawerWithdrawals: [],
    samdexRemoteAllowed: null,
  },
};
let dailyTargetApplyTimer = 0;
let dailyTargetApplying = false;
let targetNoticeAnnounced = new Set();
let bonusWithdrawalAnnounced = new Set();
let clockInInFlight = false;
let deviceSessionTimer = null;
const $ = (id) => document.getElementById(id),
  page = $("page");

function updateVisualViewportForKeyboard() {
  const vv = window.visualViewport;
  const h = Math.max(260, Math.round(vv ? vv.height : window.innerHeight));
  const top = Math.max(0, Math.round(vv ? vv.offsetTop : 0));
  document.documentElement.style.setProperty("--app-vvh", h + "px");
  document.documentElement.style.setProperty("--app-vvtop", top + "px");
}
updateVisualViewportForKeyboard();
if (window.visualViewport) {
  window.visualViewport.addEventListener(
    "resize",
    updateVisualViewportForKeyboard,
  );
  window.visualViewport.addEventListener(
    "scroll",
    updateVisualViewportForKeyboard,
  );
}
window.addEventListener("resize", updateVisualViewportForKeyboard);
window.addEventListener("orientationchange", () =>
  setTimeout(updateVisualViewportForKeyboard, 120),
);
function keepLoginInputVisible() {
  setTimeout(() => {
    const el = document.activeElement;
    if (el && el.closest && el.closest(".login")) {
      try {
        el.scrollIntoView({
          block: "nearest",
          inline: "nearest",
        });
      } catch (e) {
        el.scrollIntoView(false);
      }
    }
  }, 90);
}
document.addEventListener("focusin", keepLoginInputVisible, true);
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", () => {
    const el = document.activeElement;
    if (el && el.closest && el.closest(".login")) keepLoginInputVisible();
  });
}

function esc(v) {
  return String(v ?? "").replace(
    /[&<>'"]/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[
        c
      ],
  );
}
function escAttr(v) {
  return esc(v);
}
function normalizeStaffNoteUrl(rawUrl) {
  const url = String(rawUrl || "").trim();
  if (/^https?:\/\//i.test(url)) return url;
  if (/^www\./i.test(url)) return "https://" + url;
  return url;
}
function openStaffNoteLink(e, rawUrl) {
  if (e) e.preventDefault();
  const url = normalizeStaffNoteUrl(rawUrl);
  if (!/^https?:\/\//i.test(url)) return false;
  try {
    const bridge = window.Android,
      methods = [
        "openExternalUrl",
        "openExternalLink",
        "openUrl",
        "openBrowser",
      ];
    if (bridge) {
      for (const m of methods) {
        if (typeof bridge[m] === "function") {
          bridge[m](url);
          return false;
        }
      }
    }
  } catch (err) {
    console.warn("open external link bridge failed", err);
  }
  const opened = window.open(url, "_blank", "noopener,noreferrer");
  if (!opened) window.location.href = url;
  return false;
}
function shortStaffNoteLinkLabel(rawUrl) {
  let clean = String(rawUrl || "").trim(),
    label = clean.replace(/^https?:\/\//i, "").replace(/^www\./i, "");
  try {
    const u = new URL(normalizeStaffNoteUrl(clean));
    const host = u.hostname.replace(/^www\./i, ""),
      path = u.pathname.replace(/\/+$/, "");
    const last = decodeURIComponent(
      path.split("/").filter(Boolean).pop() || "",
    ).replace(/[-_]+/g, " ");
    label = last ? `${host}/…/${last}` : host;
  } catch (e) {}
  return label.length > 42
    ? label.slice(0, 25) + "…" + label.slice(-12)
    : label;
}
function linkText(v) {
  const text = String(v || ""),
    rx = /((?:https?:\/\/|www\.)[^\s<>"']+)/gi;
  let html = "",
    last = 0;
  text.replace(rx, (match, url, offset) => {
    html += esc(text.slice(last, offset));
    let raw = url,
      trailing = "";
    const tm = raw.match(/[),.;!?]+$/);
    if (tm) {
      trailing = tm[0];
      raw = raw.slice(0, -trailing.length);
    }
    const href = normalizeStaffNoteUrl(raw);
    if (/^https?:\/\//i.test(href)) {
      const label = shortStaffNoteLinkLabel(raw);
      html += `<a class="staff-note-link" href="${esc(href)}" title="${esc(href)}" target="_blank" rel="noopener noreferrer" onclick="return openStaffNoteLink(event, this.href)">${esc(label)}</a>${esc(trailing)}`;
    } else {
      html += esc(match);
    }
    last = offset + match.length;
    return match;
  });
  html += esc(text.slice(last));
  return html;
}
function key(v) {
  return String(v || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_\-.]/g, "");
}
function getDeviceId() {
  let id = localStorage.getItem(DEVICE_ID_KEY) || "";
  if (!id) {
    const rnd = crypto?.randomUUID
      ? crypto.randomUUID()
      : Date.now().toString(36) + "_" + Math.random().toString(36).slice(2);
    id =
      "dev_" +
      String(rnd)
        .replace(/[^a-zA-Z0-9_-]/g, "")
        .slice(0, 48);
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}
function localDeviceUser() {
  return key(localStorage.getItem(DEVICE_USER_KEY) || "");
}
function bindLocalDeviceUser(username) {
  try {
    localStorage.setItem(DEVICE_USER_KEY, key(username));
  } catch (e) {}
}
function clearLocalDeviceUser() {
  try {
    localStorage.removeItem(DEVICE_USER_KEY);
  } catch (e) {}
}
function shortDevice(id) {
  return (
    String(id || "")
      .slice(-6)
      .toUpperCase() || "-"
  );
}
async function isLocalDeviceStillOwnedBy(boundUser, deviceId) {
  const bound = key(boundUser);
  if (!bound) return false;
  try {
    const snap = await getDocFromServer(doc(db, "users", bound));
    if (!snap.exists()) return false;
    const raw = snap.data() || {};
    const data = { id: snap.id, username: raw.username || snap.id, ...raw };
    if (isDeviceFreeUser(data) || data.active === false || deleted(data))
      return false;
    return (
      String(data.deviceId || "").trim() === deviceId &&
      data.deviceLocked !== false
    );
  } catch (e) {
    console.warn("device owner check skipped", e?.code || e?.message || e);
    return true;
  }
}
async function verifyDeviceLockForLogin(userData, username) {
  const u = key(username || userData?.username || userData?.id),
    deviceId = getDeviceId(),
    bound = localDeviceUser();
  if (isDeviceFreeUser(userData)) {
    const deviceLabel = isTrialUser(userData)
      ? "Dummy bebas login"
      : isRismaSpecialUser(userData)
        ? "Risma bebas login"
        : isAjiSpecialUser(userData)
          ? "Aji bebas login"
          : "Harian bebas login";
    try {
      await setDoc(
        doc(db, "users", u),
        {
          deviceId: "",
          deviceLocked: false,
          deviceUser: "",
          deviceApp: "staff",
          deviceLabel,
          devicePolicy: "open_any_device",
          deviceLastLoginAt: serverTimestamp(),
          deviceLastLoginAtMs: Date.now(),
        },
        { merge: true },
      );
    } catch (e) {
      console.warn("open device free update skipped", e?.code || e);
    }
    if (isTrialUser(userData)) clearLocalDeviceUser();
    return { ok: true, deviceId: "", exempt: true };
  }
  if (bound && bound !== u) {
    const stillOwned = await isLocalDeviceStillOwnedBy(bound, deviceId);
    if (stillOwned)
      return {
        ok: false,
        msg: `Perangkat ini masih terdaftar untuk user ${bound}. Reset device user tersebut dulu dari admin.`,
      };
    clearLocalDeviceUser();
  }
  const serverDeviceId = String(userData?.deviceId || "").trim();
  if (serverDeviceId && serverDeviceId !== deviceId)
    return {
      ok: false,
      msg: "Akun ini sudah terdaftar di perangkat lain. Hubungi admin untuk reset device.",
    };
  try {
    await setDoc(
      doc(db, "users", u),
      {
        deviceId,
        deviceLocked: true,
        deviceUser: u,
        deviceApp: "staff",
        deviceLabel: "Staff App " + shortDevice(deviceId),
        deviceUserAgent: String(navigator.userAgent || "").slice(0, 180),
        devicePlatform: String(navigator.platform || "").slice(0, 80),
        deviceLastLoginAt: serverTimestamp(),
        deviceLastLoginAtMs: Date.now(),
        deviceLockedAt: serverDeviceId
          ? userData?.deviceLockedAt || serverTimestamp()
          : serverTimestamp(),
        deviceLockedAtMs: Number(userData?.deviceLockedAtMs || Date.now()),
      },
      { merge: true },
    );
    bindLocalDeviceUser(u);
    return { ok: true, deviceId };
  } catch (e) {
    console.error("device lock failed", e);
    return {
      ok: false,
      msg: isPermissionError(e)
        ? "Akses Firebase menolak kunci perangkat. Hubungi admin."
        : "Gagal mengunci perangkat. Pastikan internet aktif.",
    };
  }
}

function clearSessionAndRender(msg) {
  try {
    localStorage.removeItem(SESSION);
    localStorage.removeItem(LEGACY_SESSION);
  } catch (e) {}
  stopDeviceSessionWatch();
  clearStaffRealtime();
  clearAndroidStaffSession();
  targetNoticeAnnounced = new Set();
  bonusWithdrawalAnnounced = new Set();
  state.user = null;
  state.pos = null;
  state.syncError = "";
  state.lastSyncMs = 0;
  state.data = {
    tx: [],
    att: [],
    closings: [],
    manual: [],
    unlockRequests: [],
    targetTx: [],
    targetUsers: [],
    targetAtt: [],
    targetSettings: {
      targetAmount: DAILY_TARGET_AMOUNT,
      bonusAmount: BONUS_TARGET_AMOUNT,
    },
    dailyTarget: defaultDailyTargetState(),
    targetNotification: null,
    bonus: { ...DEFAULT_BONUS },
    headerGuideNote: DEFAULT_HEADER_GUIDE_NOTE,
    staffDailyNote: { note: DEFAULT_STAFF_DAILY_NOTE, enabled: true },
    receiptSettings: { ...DEFAULT_RECEIPT_TEXT_SETTINGS },
    cashDrawer: null,
    samdexRemoteAllowed: null,
  };
  if (msg) toast(msg);
  renderLogin();
}
function isDeviceSessionInvalid(fresh) {
  if (!fresh || isDeviceFreeUser(fresh) || isDeviceFreeUser(state.user))
    return "";
  const serverReset = Number(fresh.deviceResetAtMs || 0),
    localReset = Number(state.user?.deviceResetAtMs || 0);
  if (serverReset && serverReset > localReset)
    return "Device akun ini sudah direset admin. Silakan login ulang.";
  const serverDeviceId = String(fresh.deviceId || "").trim(),
    localDeviceId = getDeviceId();
  if (serverDeviceId && serverDeviceId !== localDeviceId)
    return "Akun ini sudah pindah ke perangkat lain. Silakan hubungi admin.";
  return "";
}
async function validateCurrentDeviceSession({
  silent = true,
  force = false,
} = {}) {
  if (!state.user || isDeviceFreeUser(state.user)) return true;
  const nowMs = Date.now();
  if (
    !force &&
    lastDeviceSessionCheckAt &&
    nowMs - lastDeviceSessionCheckAt < DEVICE_SESSION_ACTION_CACHE_MS
  )
    return true;
  try {
    const u = key(state.user.username),
      snap = await getDocFromServer(doc(db, "users", u));
    lastDeviceSessionCheckAt = Date.now();
    if (!snap.exists()) {
      clearSessionAndRender("Akun sudah tidak valid");
      return false;
    }
    const raw = snap.data() || {},
      fresh = { id: snap.id, username: raw.username || snap.id, ...raw };
    if (isAdmin(fresh) || fresh.active === false || deleted(fresh)) {
      clearSessionAndRender("Akun sudah nonaktif / tidak valid");
      return false;
    }
    const reason = isDeviceSessionInvalid(fresh);
    if (reason) {
      clearSessionAndRender(reason);
      return false;
    }
    return true;
  } catch (e) {
    lastDeviceSessionCheckAt = Date.now();
    if (!silent)
      console.warn("device session check skipped", e?.code || e?.message || e);
    return true;
  }
}
function startDeviceSessionWatch() {
  stopDeviceSessionWatch();
  if (!state.user || isDeviceFreeUser(state.user)) return;
  deviceSessionTimer = setInterval(
    () => validateCurrentDeviceSession({ silent: true }),
    DEVICE_SESSION_CHECK_MS,
  );
}
function stopDeviceSessionWatch() {
  if (deviceSessionTimer) {
    clearInterval(deviceSessionTimer);
    deviceSessionTimer = null;
  }
}
function rp(v) {
  return Number(v || 0).toLocaleString("id-ID");
}
function parts(d = new Date()) {
  return Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
}
function todayKey(d = new Date()) {
  const p = parts(d);
  return `${p.year}-${p.month}-${p.day}`;
}
function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return todayKey(d);
}
function monthKey(d = new Date()) {
  return todayKey(d).slice(0, 7);
}
function monthStartKey(m = monthKey()) {
  return `${String(m || monthKey()).slice(0, 7)}-01`;
}
function monthEndKey(m = monthKey()) {
  const [y, mo] = String(m || monthKey())
    .slice(0, 7)
    .split("-")
    .map(Number);
  const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  return `${String(y).padStart(4, "0")}-${String(mo).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
}
function timeNow() {
  const p = parts();
  return `${p.hour}:${p.minute}`;
}
function dateID(k) {
  if (!k) return "-";
  const [y, m, d] = String(k).split("-");
  return `${d}/${m}/${y}`;
}
function monthID(k) {
  if (!k) return "-";
  const [y, m] = String(k).split("-");
  return `${m}/${y}`;
}
function ms(r) {
  const n = Number(r?.createdAtMs || r?.updatedAtMs || r?.deletedAtMs || 0);
  if (n) return n;
  const t = r?.createdAt || r?.updatedAt || r?.deletedAt;
  if (t?.toMillis) return t.toMillis();
  if (t?.seconds) return t.seconds * 1000;
  return 0;
}
function timeID(m) {
  if (!m) return "--:--";
  const p = parts(new Date(m));
  return `${p.hour}:${p.minute}`;
}
function deleted(x) {
  return x?.deleted === true || x?.deleted === "true";
}
function sortDesc(a) {
  return [...(a || [])].sort((x, y) => ms(y) - ms(x));
}
function isAdmin(u) {
  return key(u?.role) === "admin" || ADMIN.includes(key(u?.username || u?.id));
}
function isDailyUser(user = state.user) {
  const r = key(user?.role);
  return r === "harian" || r === "daily" || r === "karyawan_harian";
}
function isDaily() {
  return isDailyUser(state.user);
}
function isStaffBiasa(user = state.user) {
  if (!user) return false;
  if (isAdmin(user)) return false;
  if (isDailyUser(user)) return false;
  if (isTrialUser(user)) return false;
  const r = String(user.role || "").toLowerCase().trim();
  return r === "staff" || r === "staff biasa" || r === "staff_biasa";
}
function truthyFlag(value) {
  return (
    value === true ||
    value === 1 ||
    String(value || "").toLowerCase() === "true" ||
    String(value || "") === "1"
  );
}
function isTrialUser(user = state.user) {
  const value = String(
      user?.accountType || user?.mode || user?.type || "",
    ).toLowerCase(),
    role = String(user?.role || "").toLowerCase(),
    username = key(user?.username || user?.id || user?.user || "");
  return (
    !!user &&
    (truthyFlag(user.isDummy) ||
      truthyFlag(user.trialMode) ||
      truthyFlag(user.dummy) ||
      truthyFlag(user.dummyMode) ||
      truthyFlag(user.isTrial) ||
      truthyFlag(user.trial) ||
      truthyFlag(user.excludeFromReports) ||
      truthyFlag(user.excludeFromReport) ||
      value === "dummy" ||
      value === "dumy" ||
      value === "trial" ||
      role === "dummy" ||
      role === "dumy" ||
      role === "trial" ||
      username === "dummy" ||
      username.startsWith("dummy_") ||
      username.includes("_dummy") ||
      username === "dumy" ||
      username.startsWith("dumy_") ||
      username.includes("_dumy") ||
      username === "trial" ||
      username.startsWith("trial_") ||
      username.includes("_trial"))
  );
}
function isRismaSpecialUser(user = state.user) {
  return key(user?.username || user?.id || user?.user) === "risma";
}
function isAjiSpecialUser(user = state.user) {
  return key(user?.username || user?.id || user?.user) === "aji";
}
function isDeviceFreeUser(user = state.user) {
  return (
    !!user &&
    (isDailyUser(user) || isTrialUser(user) || isRismaSpecialUser(user) || isAjiSpecialUser(user))
  );
}
function isAttendanceFreeUser(user = state.user) {
  return (
    !!user &&
    (isDailyUser(user) || isTrialUser(user) || isRismaSpecialUser(user) || isAjiSpecialUser(user))
  );
}
function trialRecordFlags(user = state.user) {
  return isTrialUser(user)
    ? {
        isDummy: true,
        trialMode: true,
        accountType: "dummy",
        excludeFromReports: true,
      }
    : {
        isDummy: false,
        trialMode: false,
        accountType: "normal",
        excludeFromReports: false,
      };
}
function isTrialRecord(rec) {
  if (!rec) return false;
  if (
    truthyFlag(rec.isDummy) ||
    truthyFlag(rec.trialMode) ||
    truthyFlag(rec.excludeFromReports) ||
    String(rec.accountType || "").toLowerCase() === "dummy"
  )
    return true;
  const u = key(rec.user || rec.username || rec.targetUsername || "");
  if (!u) return false;
  if (key(state.user?.username) === u) return isTrialUser(state.user);
  const found = (state.data.targetUsers || []).find(
    (x) => key(x.username || x.id) === u,
  );
  return isTrialUser(found);
}
function recordMatchesCurrentAccount(rec) {
  return isTrialUser() ? isTrialRecord(rec) : !isTrialRecord(rec);
}
function trialSessionFields(data = {}) {
  const dummy = isTrialUser(data);
  return {
    isDummy: dummy,
    trialMode: dummy,
    accountType: dummy ? "dummy" : "normal",
    excludeFromReports: dummy,
    trialTargetAmount: dummy ? Number(data.trialTargetAmount || 10000) : 0,
    trialBonusAmount: dummy ? Number(data.trialBonusAmount || 1000) : 0,
  };
}
function hasBonusValue(value) {
  return value !== undefined && value !== null && String(value).trim() !== "";
}
function globalTransactionBonusRate() {
  const r = Number(state.data.bonus?.transactionBonusRate);
  return Number.isFinite(r) && r >= 0 ? r : DEFAULT_BONUS.transactionBonusRate;
}
function globalClosingBonusPerMinute() {
  const n = Number(state.data.bonus?.closingBonusPerMinute);
  return Number.isFinite(n) && n >= 0 ? n : DEFAULT_BONUS.closingBonusPerMinute;
}
function normalizeClosingDeadlineParts(
  value = null,
  fallback = { hour: 18, minute: 0 },
) {
  const fb = fallback || { hour: 18, minute: 0 };
  if (value && typeof value === "object") {
    const direct =
      value.deadlineTime ??
      value.closingDeadlineTime ??
      value.deadline ??
      value.jamClosing ??
      value.jam_closing ??
      value.label ??
      null;
    if (direct !== null && direct !== undefined && String(direct).trim() !== "")
      return normalizeClosingDeadlineParts(direct, fb);
    const h = Number(
        value.deadlineHour ?? value.closingDeadlineHour ?? value.hour,
      ),
      m = Number(
        value.deadlineMinute ?? value.closingDeadlineMinute ?? value.minute,
      );
    if (
      Number.isInteger(h) &&
      Number.isInteger(m) &&
      h >= 0 &&
      h <= 23 &&
      m >= 0 &&
      m <= 59
    )
      return { hour: h, minute: m };
    const total = Number(
      value.deadlineMinutes ?? value.closingDeadlineMinutes ?? NaN,
    );
    if (Number.isFinite(total) && total >= 0)
      return {
        hour: Math.floor(total / 60) % 24,
        minute: Math.floor(total % 60),
      };
    return fb;
  }
  const raw = String(value ?? "")
    .trim()
    .replace(".", ":")
    .replace(/\s*WIB$/i, "");
  const match = raw.match(/^(\d{1,2}):(\d{2})/);
  if (match) {
    const h = Number(match[1]),
      m = Number(match[2]);
    if (
      Number.isInteger(h) &&
      Number.isInteger(m) &&
      h >= 0 &&
      h <= 23 &&
      m >= 0 &&
      m <= 59
    )
      return { hour: h, minute: m };
  }
  return fb;
}
function normalizeBonusSettings(data = {}) {
  const d = data || {},
    parts = normalizeClosingDeadlineParts(d, { hour: 18, minute: 0 }),
    label = `${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`,
    rate = Number.isFinite(Number(d.transactionBonusRate))
      ? Number(d.transactionBonusRate)
      : DEFAULT_BONUS.transactionBonusRate,
    pct = Number.isFinite(Number(d.transactionBonusPercent))
      ? Number(d.transactionBonusPercent)
      : Number((rate * 100).toFixed(3)),
    closing = Number.isFinite(Number(d.closingBonusPerMinute))
      ? Number(d.closingBonusPerMinute)
      : DEFAULT_BONUS.closingBonusPerMinute;
  return {
    ...DEFAULT_BONUS,
    ...d,
    transactionBonusRate: rate,
    transactionBonusPercent: pct,
    closingBonusPerMinute: closing,
    closingDeadlineTime: label,
    closingDeadlineHour: parts.hour,
    closingDeadlineMinute: parts.minute,
    closingDeadlineMinutes: parts.hour * 60 + parts.minute,
    withdrawalBonusEnabled: d.withdrawalBonusEnabled !== false,
  };
}
function closingDeadlineTimeLabel(source = null) {
  const parts = normalizeClosingDeadlineParts(
    source || state.data.bonus || DEFAULT_BONUS,
    { hour: 18, minute: 0 },
  );
  return `${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
}
function closingDeadlineMinutes(source = null) {
  const parts = normalizeClosingDeadlineParts(
    source || state.data.bonus || DEFAULT_BONUS,
    { hour: 18, minute: 0 },
  );
  return parts.hour * 60 + parts.minute;
}
function userTransactionBonusRate(user = state.user) {
  const u = user || {};
  if (hasBonusValue(u.transactionBonusRate)) {
    const r = Number(u.transactionBonusRate);
    if (Number.isFinite(r) && r > 0) return r;
  }
  if (hasBonusValue(u.transactionBonusPercent)) {
    const p = Number(u.transactionBonusPercent);
    if (Number.isFinite(p) && p >= 0) return p / 100;
  }
  if (hasBonusValue(u.transactionBonusRate)) {
    const r = Number(u.transactionBonusRate);
    if (Number.isFinite(r) && r >= 0) return r;
  }
  if (isDailyUser(u)) {
    const hasDailyRate = hasBonusValue(u.dailyBonusRate),
      hasDailyPercent = hasBonusValue(u.dailyBonusPercent);
    if (hasDailyRate) {
      const r = Number(u.dailyBonusRate);
      if (Number.isFinite(r) && r > 0) return r;
    }
    if (hasDailyPercent) {
      const p = Number(u.dailyBonusPercent);
      if (Number.isFinite(p) && p >= 0) return p / 100;
    }
    if (hasDailyRate) {
      const r = Number(u.dailyBonusRate);
      if (Number.isFinite(r) && r >= 0) return r;
    }
  }
  return globalTransactionBonusRate();
}
function userTransactionBonusPercent(user = state.user) {
  return Number((userTransactionBonusRate(user) * 100).toFixed(3));
}
function userClosingBonusPerMinute(user = state.user) {
  const u = user || {};
  if (isDailyUser(u)) return 0;
  if (hasBonusValue(u.closingBonusPerMinute)) {
    const n = Number(u.closingBonusPerMinute);
    if (Number.isFinite(n) && n >= 0) return n;
  }
  return globalClosingBonusPerMinute();
}
function txBonusRate(t) {
  if (t) {
    if (t.isPpob === true || t.type === "ppob" || t.isZidstore === true || t.type === "zidstore" || t.provider === "zidstore" || t.bonusExempt === true || t.category === "ppob") return 0;
    if (hasBonusValue(t.bonusRate)) {
      const r = Number(t.bonusRate);
      if (Number.isFinite(r) && r >= 0) return r;
    }
    if (hasBonusValue(t.transactionBonusRate)) {
      const r = Number(t.transactionBonusRate);
      if (Number.isFinite(r) && r >= 0) return r;
    }
    if (hasBonusValue(t.bonusPercent)) {
      const p = Number(t.bonusPercent);
      if (Number.isFinite(p) && p >= 0) return p / 100;
    }
    if (hasBonusValue(t.transactionBonusPercent)) {
      const p = Number(t.transactionBonusPercent);
      if (Number.isFinite(p) && p >= 0) return p / 100;
    }
  }
  return userTransactionBonusRate();
}
function txBonusValue(t) {
  if (t?.isPpob === true || t?.type === "ppob" || t?.isZidstore === true || t?.type === "zidstore" || t?.provider === "zidstore" || t?.bonusExempt === true || t?.category === "ppob") return 0;
  return Math.round(Number(t?.amount || 0) * txBonusRate(t));
}
function txBonusSum(list) {
  return (list || []).reduce((sum, t) => sum + txBonusValue(t), 0);
}
function roleLabel() {
  return isDaily() ? "Karyawan Harian" : "Karyawan Staff";
}
function roleCard() {
  const trial = isTrialUser(),
    free = isAttendanceFreeUser(),
    lock = free ? null : missedAttendanceLockForDate();
  const locked = trial
    ? false
    : !!lock || isClosedToday() || (!free && !todayAtt());
  const label = locked ? "Terkunci" : "Terbuka";
  const cls = trial ? "amber" : locked ? "red" : "green";
  const note = trial
    ? "mode trial siap transaksi"
    : lock
      ? `tidak absen ${dateID(lock.missedDate)}`
      : isClosedToday()
        ? "sudah closing"
        : isRismaSpecialUser()
          ? "risma bebas absen"
          : isAjiSpecialUser()
            ? "aji bebas absen"
            : isDaily()
            ? "siap transaksi"
            : todayAtt()
              ? "sudah absen"
              : "belum absen";
  const ico = locked ? "!" : "OK";
  return `<div class="role-card ${locked ? "locked" : "open"}"><div class="between"><div><div class="role-title">Status Transaksi</div><div class="hint" style="margin-top:3px">${note}</div></div><div class="lock-status ${locked ? "locked" : "open"}"><span class="lock-ico">${ico}</span><span class="pill ${cls}">${label}</span></div></div></div>`;
}
function headerTxStatus() {
  if (!state.user) return "";
  const free = isAttendanceFreeUser();
  const locked = isTrialUser()
    ? false
    : !!missedAttendanceLockForDate() ||
      isClosedToday() ||
      (!free && !todayAtt());
  const label = locked ? "Terkunci" : "Terbuka";
  const ico = locked ? "!" : "OK";
  return `<span class="trx-head-status ${locked ? "locked" : "open"}"><span class="lock-ico">${ico}</span>${label}</span>`;
}
function txDate(t) {
  return String(t.dateKey || (ms(t) ? todayKey(new Date(ms(t))) : "")).slice(
    0,
    10,
  );
}
function txMonth(t) {
  return String(t.monthKey || txDate(t).slice(0, 7));
}
function attDate(a) {
  return String(a.dateKey || (ms(a) ? todayKey(new Date(ms(a))) : "")).slice(
    0,
    10,
  );
}
function attendanceDocId(user, dateKey = todayKey()) {
  return (
    "staffatt_" + key(user) + "_" + String(dateKey || todayKey()).slice(0, 10)
  );
}
function dedupeAttendanceRows(rows) {
  const map = new Map();
  sortDesc((rows || []).filter((a) => a && !deleted(a))).forEach((a) => {
    const u = key(a.user || state.user?.username),
      d = attDate(a),
      k = u + "_" + d;
    if (!u || !d) return;
    if (!map.has(k)) map.set(k, a);
  });
  return sortDesc([...map.values()]);
}
let nativeSplashActive = Boolean(
  window.AndroidStaff && typeof window.AndroidStaff.dismissSplash === "function"
);
function dismissNativeSplash() {
  if (!nativeSplashActive) return;
  nativeSplashActive = false;
  try {
    $("loading").style.display = "none";
    window.AndroidStaff.dismissSplash();
  } catch (e) {}
}
function showLoad(v) {
  state.busy = !!v;
  if (v && nativeSplashActive) {
    $("loading").style.display = "none";
    return;
  }
  $("loading").style.display = v ? "flex" : "none";
}
const setBusy = (v) => showLoad(v);
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.className = "toast show";
  setTimeout(() => (t.className = "toast"), 2100);
}
function manualSeenKey() {
  return MANUAL_BONUS_SEEN + "_" + key(state.user?.username || "guest");
}
function getManualSeen() {
  try {
    const raw = JSON.parse(localStorage.getItem(manualSeenKey()) || "[]");
    return new Set(Array.isArray(raw) ? raw.map(String) : []);
  } catch (e) {
    return new Set();
  }
}
function saveManualSeen(set) {
  try {
    localStorage.setItem(manualSeenKey(), JSON.stringify([...set].slice(-600)));
  } catch (e) {}
}
function manualBonusDate(b) {
  const raw = String(b?.dateKey || b?.bonusDate || b?.date || "").slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const fromId = String(
    b?.id || b?.docId || b?._docId || b?.clientId || "",
  ).match(/(\d{4}-\d{2}-\d{2})/);
  if (fromId) return fromId[1];
  const n = ms(b);
  // Jangan fallback ke hari ini, karena bonus lama tanpa dateKey bisa ikut muncul lagi saat hari/bulan berganti.
  return n ? todayKey(new Date(n)) : "";
}
function manualBonusMonth(b) {
  const raw = String(b?.monthKey || b?.bonusMonth || b?.month || "").slice(
    0,
    7,
  );
  if (/^\d{4}-\d{2}$/.test(raw)) return raw;
  const d = manualBonusDate(b);
  return d ? d.slice(0, 7) : "";
}
function manualBonusFallbackId(b) {
  return `${key(b?.user)}_${manualBonusDate(b)}_${Number(b?.amount || 0)}_${ms(b) || ""}`;
}
function manualBonusId(b) {
  return String(b?.id || b?.docId || b?.clientId || manualBonusFallbackId(b));
}
function manualBonusTargetUsername(b) {
  return key(
    b?.targetUsername ||
      b?.user ||
      b?.username ||
      b?.staffUsername ||
      b?.staff ||
      "",
  );
}
function manualBonusIsSeen(b, seen) {
  return seen.has(manualBonusId(b)) || seen.has(manualBonusFallbackId(b));
}
function markManualBonusesSeen(rows) {
  const seen = getManualSeen();
  (rows || []).forEach((b) => {
    seen.add(manualBonusId(b));
    seen.add(manualBonusFallbackId(b));
  });
  saveManualSeen(seen);
}
function unreadManualBonusRows() {
  if (!state.user) return [];
  const seen = getManualSeen(),
    d = todayKey();
  return sortDesc(
    (state.data.manual || []).filter((b) => {
      if (
        !b ||
        deleted(b) ||
        isTargetAutoBonusRow(b) ||
        isBonusWithdrawalRow(b) ||
        manualBonusDate(b) !== d ||
        Number(b.amount || 0) <= 0 ||
        !canReceiveManualBonusRow(b)
      )
        return false;
      return !manualBonusIsSeen(b, seen);
    }),
  );
}
function canReceiveManualBonusRow(b) {
  const current = key(state.user?.username || "");
  const target = manualBonusTargetUsername(b);
  return !!current && !!target && target === current;
}
function dismissManualBonusNotice() {
  markManualBonusesSeen(unreadManualBonusRows());
  closeModal();
  render();
}
function manualBonusDisplayNote(value, fallback = "") {
  const note = String(value || fallback || "").trim();
  return /bonus\s*manual/i.test(note) ? "" : note;
}
function manualBonusNoticeCard() {
  const rows = unreadManualBonusRows();
  if (!rows.length) return "";
  const latest = rows[0];
  const total = Number(latest.amount || 0);
  const note =
    manualBonusDisplayNote(
      latest.note || latest.description || latest.reason,
      "Bonus dari Mimin",
    ) || "Bonus dari Mimin";
  return `<div class="card manual-bonus-alert"><div class="between"><div style="display:flex;align-items:center;gap:9px;min-width:0"><span class="manual-bonus-ico">🎁</span><div style="min-width:0"><div class="label">Ada Bonus Masuk Nih</div><div class="stat-val">Rp ${rp(total)}</div><div class="hint" style="margin-top:2px">${esc(note)}</div></div></div><button class="btn success" onclick="dismissManualBonusNotice()">OK</button></div></div>`;
}
function notifyNewManualBonuses() {
  const rows = unreadManualBonusRows();
  if (!rows.length) return;
  const latest = rows[0];
  const total = Number(latest.amount || 0);
  const note = manualBonusDisplayNote(
    latest.note || latest.description || latest.reason,
    "",
  );
  // Tandai semua yang sudah kebaca supaya bonus lama hari ini tidak ikut ke popup berikutnya.
  markManualBonusesSeen(rows);
  render();
  try {
    if (navigator.vibrate) navigator.vibrate([80, 40, 80, 40, 110]);
  } catch (e) {}
  playBonusSound();
  toast(`Asik dapet bonus Rp ${rp(total)}`);
  showManualBonusParty(total, note, 1);
}

function bonusWithdrawalSeenKey() {
  return BONUS_WITHDRAWAL_SEEN + "_" + key(state.user?.username || "guest");
}
function getBonusWithdrawalSeen() {
  try {
    const raw = JSON.parse(localStorage.getItem(bonusWithdrawalSeenKey()) || "[]");
    return new Set(Array.isArray(raw) ? raw.map(String) : []);
  } catch (e) {
    return new Set();
  }
}
function saveBonusWithdrawalSeen(set) {
  try {
    localStorage.setItem(
      bonusWithdrawalSeenKey(),
      JSON.stringify([...set].slice(-600)),
    );
  } catch (e) {}
}
function bonusWithdrawalFallbackId(b) {
  return `${key(b?.user)}_${manualBonusDate(b)}_${bonusWithdrawalAmount(b)}_${ms(b) || ""}`;
}
function bonusWithdrawalId(b) {
  return String(b?.id || b?.docId || b?.clientId || bonusWithdrawalFallbackId(b));
}
function bonusWithdrawalIsSeen(b, seen) {
  return seen.has(bonusWithdrawalId(b)) || seen.has(bonusWithdrawalFallbackId(b));
}
function markBonusWithdrawalsSeen(rows) {
  const seen = getBonusWithdrawalSeen();
  (rows || []).forEach((b) => {
    seen.add(bonusWithdrawalId(b));
    seen.add(bonusWithdrawalFallbackId(b));
  });
  saveBonusWithdrawalSeen(seen);
}
function bonusWithdrawalEarned(row = {}) {
  const saved = Number(row.bonusEarned ?? row.earnedBonus ?? row.totalBonus);
  return Number.isFinite(saved) && saved > 0 ? saved : totalBonus();
}
function bonusWithdrawalWithdrawnAfter(row = {}) {
  const saved = Number(row.withdrawnAfter ?? row.bonusWithdrawnAfter);
  return Number.isFinite(saved) && saved >= 0 ? saved : bonusWithdrawn();
}
function bonusWithdrawalRemainingAfter(row = {}) {
  const saved = Number(row.remainingAfter ?? row.remainingBalance ?? row.sisaBonus);
  if (Number.isFinite(saved) && saved >= 0) return saved;
  return Math.max(0, bonusWithdrawalEarned(row) - bonusWithdrawalWithdrawnAfter(row));
}
function unreadBonusWithdrawalRows() {
  if (!state.user) return [];
  const seen = getBonusWithdrawalSeen(),
    d = todayKey();
  return sortDesc(
    (state.data.manual || []).filter((b) => {
      if (
        !b ||
        deleted(b) ||
        !isBonusWithdrawalRow(b) ||
        !recordMatchesCurrentAccount(b) ||
        manualBonusDate(b) !== d ||
        bonusWithdrawalAmount(b) <= 0 ||
        !canReceiveManualBonusRow(b) ||
        b.status === "pending" ||
        b.status === "rejected"
      )
        return false;
      return !bonusWithdrawalIsSeen(b, seen);
    }),
  );
}
function dismissBonusWithdrawalNotice() {
  markBonusWithdrawalsSeen(unreadBonusWithdrawalRows());
  closeModal();
  render();
}
function bonusWithdrawalNoticeCard() {
  const rows = unreadBonusWithdrawalRows();
  if (!rows.length) return "";
  const latest = rows[0];
  const amount = bonusWithdrawalAmount(latest);
  const remaining = bonusWithdrawalRemainingAfter(latest);
  const note = String(latest.note || "Ambil bonus dari uang laci").trim();
  const approver = String(latest.approvedByName || "Admin").trim();
  return `<div class="card bonus-withdrawal-alert" style="border-color:#86efac;background:#f0fdf4"><div class="between" style="align-items:center"><div style="display:flex;align-items:center;gap:12px;min-width:0"><div style="background:#dcfce7;color:#15803d;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-weight:900">${staffSvgIcon("money-bill-wave", 20)}</div><div style="min-width:0"><div class="label" style="color:#15803d;font-size:11px;letter-spacing:0.5px;font-weight:900">TARIK BONUS DI-ACC (${esc(approver)})</div><div class="stat-val" style="color:#111827;font-size:18px;margin-top:2px">Rp ${rp(amount)}</div><div class="hint" style="margin-top:3px;font-weight:700;color:#166534;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">👉 Silakan ambil uang tunai dari laci</div></div></div><div style="text-align:right;flex-shrink:0"><button class="btn" style="background:#15803d;color:#fff;min-height:36px;padding:0 16px;border-radius:12px;font-weight:800" onclick="dismissBonusWithdrawalNotice()">OK</button><div class="hint" style="margin-top:6px;font-size:10px;font-weight:800;color:#9ca3af">Sisa: Rp ${rp(remaining)}</div></div></div></div>`;
}
function showBonusWithdrawalParty(row) {
  document.querySelectorAll(".manual-bonus-party").forEach((el) => el.remove());
  const amount = bonusWithdrawalAmount(row);
  const remaining = bonusWithdrawalRemainingAfter(row);
  const note = String(row?.note || "Ambil bonus dari uang laci").trim();
  const approver = String(row?.approvedByName || "Admin").trim();
  const wrap = document.createElement("div");
  wrap.className = "manual-bonus-party";
  wrap.innerHTML = `<div class="manual-bonus-box" style="background:linear-gradient(135deg,#059669,#10b981)"><div class="manual-bonus-emoji">💵</div><div class="manual-bonus-title" style="margin-top:8px">DISETUJUI ADMIN!</div><div class="manual-bonus-sub" style="opacity:0.95;font-weight:700">Tarik Uang Laci Di-ACC oleh ${esc(approver)}</div><div class="manual-bonus-amount" style="color:#dcfce7;font-size:26px;margin:12px 0">Rp ${rp(amount)}</div><div class="manual-bonus-note" style="background:rgba(255,255,255,0.2);padding:10px 14px;border-radius:12px;display:inline-block;margin:4px 0;font-weight:900;color:#fff;border:1px solid rgba(255,255,255,0.4)">👉 SILAKAN AMBIL UANG DI LACI SEKARANG</div><div style="margin-top:16px;display:flex;flex-direction:column;align-items:center;gap:12px"><div class="manual-bonus-count" style="margin:0;font-size:12px;padding:6px 16px;letter-spacing:0.3px">Sisa bonus kamu: &nbsp;<b style="color:#fff">Rp ${rp(remaining)}</b></div><button class="manual-bonus-close" onclick="closeManualBonusParty()" type="button" style="color:#059669;margin:0;width:100%;font-weight:900">Saya Sudah Ambil Uangnya</button></div></div>`;
  (document.querySelector(".app") || document.body).appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add("show"));
  requestAnimationFrame(() => wrap.classList.add("show"));
}
function notifyNewBonusWithdrawals() {
  const rows = unreadBonusWithdrawalRows();
  if (!rows.length) return;
  const latest = rows[0];
  const id = bonusWithdrawalId(latest);
  if (bonusWithdrawalAnnounced.has(id)) return;
  bonusWithdrawalAnnounced.add(id);
  try {
    if (navigator.vibrate) navigator.vibrate([70, 40, 90]);
  } catch (e) {}
  playBonusSound();
  toast(`Bonus diambil Rp ${rp(bonusWithdrawalAmount(latest))}`);
  showBonusWithdrawalParty(latest);
}

function targetDailyDocId(dateKey = todayKey()) {
  const d = String(dateKey || todayKey()).slice(0, 10);
  return isTrialUser()
    ? `trial_daily_target_${d}_${key(state.user?.username)}`
    : `daily_target_${d}`;
}
function targetBonusDocId(dateKey, username) {
  const d = String(dateKey || todayKey()).slice(0, 10),
    u = key(username);
  return isTrialUser()
    ? `trial_targetbonus_${d}_${u}`
    : `targetbonus_${d}_${u}`;
}
function targetRewardDocId(dateKey, username) {
  const d = String(dateKey || todayKey()).slice(0, 10),
    u = key(username);
  return isTrialUser()
    ? `trial_targetreward_${d}_${u}`
    : `targetreward_${d}_${u}`;
}
function targetNotificationDocId(dateKey = todayKey()) {
  const d = String(dateKey || todayKey()).slice(0, 10);
  return isTrialUser()
    ? `trial_targetnotif_${d}_${key(state.user?.username)}`
    : `targetnotif_${d}`;
}
function targetNoticeSeenKey() {
  return TARGET_NOTICE_SEEN + "_" + key(state.user?.username || "guest");
}
function getTargetNoticeSeen() {
  try {
    const raw = JSON.parse(localStorage.getItem(targetNoticeSeenKey()) || "[]");
    return new Set(Array.isArray(raw) ? raw.map(String) : []);
  } catch (e) {
    return new Set();
  }
}
function saveTargetNoticeSeen(set) {
  try {
    localStorage.setItem(
      targetNoticeSeenKey(),
      JSON.stringify([...set].slice(-180)),
    );
  } catch (e) {}
}
function targetNoticeId(s = state.data.dailyTarget || {}) {
  const d = String(s.dateKey || todayKey()).slice(0, 10),
    u = key(state.user?.username || "");
  return `target_reached_${d}_${u}_${Number(s.targetAmount || 0)}`;
}
function currentUserTargetRewarded(s = state.data.dailyTarget || {}) {
  const u = key(state.user?.username || "");
  if (!u || isDailyUser(state.user)) return false;
  const d = String(s.dateKey || todayKey()).slice(0, 10);
  const savedRewarded = Array.isArray(s.rewardedUsers)
    ? s.rewardedUsers.map(key)
    : [];
  if (savedRewarded.includes(u)) return true;
  return dailyTargetRewardPlan(d).rewardedUsers.map(key).includes(u);
}
function unreadTargetNotice() {
  if (!state.user) return null;
  const s = syncDailyTargetState();
  if (
    String(s.dateKey || "").slice(0, 10) !== todayKey() ||
    !s.reached ||
    !currentUserTargetRewarded(s)
  )
    return null;
  const id = targetNoticeId(s);
  if (getTargetNoticeSeen().has(id)) return null;
  return {
    id,
    dateKey: s.dateKey,
    targetAmount: Number(s.targetAmount || 0),
    totalAmount: Number(s.totalAmount || 0),
    bonusAmount: Number(s.bonusAmount || 0),
  };
}
function markTargetNoticeSeen(notice = unreadTargetNotice()) {
  if (!notice) return;
  const seen = getTargetNoticeSeen();
  seen.add(notice.id);
  saveTargetNoticeSeen(seen);
}
function dismissTargetNotice() {
  markTargetNoticeSeen();
  closeModal();
  render();
}
function targetReachedNoticeCard() {
  const n = unreadTargetNotice();
  if (!n) return "";
  return `<div class="card target-reached-alert"><div class="between"><div style="display:flex;align-items:center;gap:9px;min-width:0"><span class="target-reached-ico">✓</span><div style="min-width:0"><div class="label">Target Hari Ini Tercapai</div><div class="stat-val">Rp ${rp(n.bonusAmount)}</div><div class="hint" style="margin-top:2px">Bonus target otomatis masuk.</div></div></div><button class="btn success" onclick="dismissTargetNotice()">OK</button></div></div>`;
}
function showTargetReachedParty(notice) {
  document.querySelectorAll(".manual-bonus-party").forEach((el) => el.remove());
  const wrap = document.createElement("div");
  wrap.className = "manual-bonus-party";
  const pieces = Array.from(
    { length: 34 },
    () =>
      `<i style="--x:${Math.round(Math.random() * 250 - 125)}px;--y:${Math.round(Math.random() * -190 - 45)}px;--r:${Math.round(Math.random() * 720 - 360)}deg;--d:${(Math.random() * 0.2).toFixed(2)}s"></i>`,
  ).join("");
  wrap.innerHTML = `<div class="manual-bonus-confetti">${pieces}</div><div class="manual-bonus-box"><div class="manual-bonus-emoji">✓</div><div class="manual-bonus-title">TARGET HARI INI TERCAPAI</div><div class="manual-bonus-sub">Bonus target otomatis masuk</div><div class="manual-bonus-amount">Rp ${rp(notice.bonusAmount || 0)}</div><button class="manual-bonus-close" onclick="closeManualBonusParty()" type="button">Tutup</button></div>`;
  (document.querySelector(".app") || document.body).appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add("show"));
}
function notifyTargetReachedInApp() {
  const notice = unreadTargetNotice();
  if (!notice || targetNoticeAnnounced.has(notice.id)) return;
  targetNoticeAnnounced.add(notice.id);
  render();
  try {
    if (navigator.vibrate) navigator.vibrate([90, 45, 90, 45, 130]);
  } catch (e) {}
  playBonusSound();
  toast("Target hari ini tercapai");
  showTargetReachedParty(notice);
}
function targetNumberSetting(data, keys, fallback) {
  for (const k of keys) {
    const n = Number(data?.[k]);
    if (Number.isFinite(n) && n >= 0) return n;
  }
  return fallback;
}
function normalizeTargetSettingDate(value, fallback = todayKey()) {
  const raw = String(value || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw.slice(0, 10))) return raw.slice(0, 10);
  let m = raw.match(/^(\d{1,2})$/);
  if (m) {
    const day = Number(m[1]);
    if (day >= 1 && day <= 31)
      return `${todayKey().slice(0, 7)}-${String(day).padStart(2, "0")}`;
  }
  m = raw.match(/^(\d{1,2})[\/-](\d{1,2})$/);
  if (m) {
    const day = Number(m[1]),
      month = Number(m[2]);
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12)
      return `${todayKey().slice(0, 4)}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }
  return fallback;
}
function targetSettingDocId(dateKey = todayKey()) {
  return `daily_target_${normalizeTargetSettingDate(dateKey, todayKey())}`;
}
function targetSettingDate(row = {}) {
  const idDate = String(row.id || "").match(
    /^daily_target_(\d{4}-\d{2}-\d{2})$/,
  );
  return normalizeTargetSettingDate(
    row.effectiveDate ||
      row.dateKey ||
      row.startDate ||
      row.targetDate ||
      (idDate ? idDate[1] : ""),
    "",
  );
}
function isDailyTargetSettingRow(row = {}) {
  const id = String(row.id || "");
  return (
    id === "daily_target" ||
    id === "__daily_target" ||
    id === "default" ||
    id.startsWith("daily_target_") ||
    String(row.type || "") === "daily_target_setting" ||
    String(row.targetSettingType || "") === "daily_target"
  );
}
function normalizeDailyTargetSettings(data = {}, fallbackDate = todayKey()) {
  const activeDate =
    targetSettingDate(data) ||
    normalizeTargetSettingDate(fallbackDate, todayKey());
  return {
    id: String(data.id || ""),
    dateKey: activeDate,
    effectiveDate: activeDate,
    targetAmount: targetNumberSetting(
      data,
      ["targetAmount", "dailyTargetAmount", "dailyOmzetTarget", "omzetTarget"],
      DAILY_TARGET_AMOUNT,
    ),
    bonusAmount: targetNumberSetting(
      data,
      [
        "bonusAmount",
        "bonusTargetAmount",
        "dailyTargetBonusAmount",
        "targetBonusAmount",
        "BONUS_TARGET_AMOUNT",
      ],
      BONUS_TARGET_AMOUNT,
    ),
    updatedAtMs: Number(data.updatedAtMs || 0),
  };
}
function pickDailyTargetSettings(rows = [], dateKey = todayKey()) {
  const targetDate = normalizeTargetSettingDate(dateKey, todayKey());
  let best = null,
    bestDate = "",
    bestUpdated = 0;
  rows.filter(isDailyTargetSettingRow).forEach((row) => {
    const rowDate = targetSettingDate(row);
    if (rowDate && rowDate > targetDate) return;
    const scoreDate = rowDate || "0000-00-00",
      updated = Number(row.updatedAtMs || 0);
    if (
      !best ||
      scoreDate > bestDate ||
      (scoreDate === bestDate && updated >= bestUpdated)
    ) {
      best = row;
      bestDate = scoreDate;
      bestUpdated = updated;
    }
  });
  return best ? normalizeDailyTargetSettings(best, targetDate) : null;
}
function dailyTargetSettings(dateKey = todayKey()) {
  const settings = normalizeDailyTargetSettings(
    state.data.targetSettings || {},
    dateKey,
  );
  if (isTrialUser()) {
    const target = Number(state.user?.trialTargetAmount || 0),
      bonus = Number(state.user?.trialBonusAmount || 0);
    return {
      targetAmount: target > 0 ? target : 10000,
      bonusAmount: bonus >= 0 ? bonus : 1000,
    };
  }
  return settings;
}
function targetUserKey(user) {
  return key(user?.username || user?.id || user?.user || "");
}
function isTargetDailyRole(user) {
  const r = key(user?.role);
  return r === "harian" || r === "daily" || r === "karyawan_harian";
}
function activeTargetUsers() {
  const rows = (state.data.targetUsers || [])
    .map((u) => ({
      id: u.id || targetUserKey(u),
      username: targetUserKey(u),
      name: u.name || targetUserKey(u),
      role: u.role || "staff",
      ...u,
    }))
    .filter(
      (u) => u.username && u.active !== false && !deleted(u) && !isAdmin(u),
    );
  if (isTrialUser()) {
    const current = {
      id: key(state.user?.username),
      username: key(state.user?.username),
      name: state.user?.name || key(state.user?.username),
      role: state.user?.role || "staff",
      ...state.user,
    };
    const trialRows = rows.filter(
      (u) => isTrialUser(u) && u.username === key(state.user?.username),
    );
    return trialRows.length ? trialRows : [current];
  }
  return rows.filter((u) => !isTrialUser(u));
}
function dailyTargetTransactions(dateKey = todayKey()) {
  const d = String(dateKey || todayKey()).slice(0, 10);
  const active = activeTargetUsers(),
    activeSet = new Set(active.map((u) => u.username));
  return sortDesc(
    (state.data.targetTx || []).filter((t) => {
      if (!t || deleted(t) || isDigitalTxUnsettled(t) || txDate(t) !== d) return false;
      const user = key(t.user);
      if (isTrialUser())
        return isTrialRecord(t) && user === key(state.user?.username);
      return !isTrialRecord(t) && (!activeSet.size || activeSet.has(user));
    }),
  );
}
function dailyTargetSummary(dateKey = todayKey()) {
  const d = String(dateKey || todayKey()).slice(0, 10),
    settings = dailyTargetSettings(d),
    targetAmount = Math.max(
      1,
      Number(settings.targetAmount || DAILY_TARGET_AMOUNT),
    );
  const rows = dailyTargetTransactions(d);
  const totalAmount = rows.reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const rawPercent = (totalAmount / targetAmount) * 100;
  const progressPercent = Number.isFinite(rawPercent)
    ? Number(rawPercent.toFixed(2))
    : 0;
  return {
    dateKey: d,
    targetAmount,
    totalAmount,
    progressPercent,
    reached: totalAmount >= targetAmount,
    remainingAmount: Math.max(0, targetAmount - totalAmount),
    bonusAmount: Number(settings.bonusAmount || 0),
  };
}
function targetAttendanceUsers(dateKey = todayKey()) {
  const d = String(dateKey || todayKey()).slice(0, 10),
    set = new Set();
  if (isTrialUser()) {
    const u = key(state.user?.username);
    if (u) set.add(u);
    return set;
  }
  dedupeAttendanceRows(state.data.targetAtt || []).forEach((a) => {
    if (!deleted(a) && attDate(a) === d) {
      if (isTrialUser()) {
        if (isTrialRecord(a) && key(a.user) === key(state.user?.username))
          set.add(key(a.user));
      } else if (!isTrialRecord(a)) set.add(key(a.user));
    }
  });
  return set;
}
function targetTransactionUsers(dateKey = todayKey()) {
  const set = new Set();
  dailyTargetTransactions(dateKey).forEach((t) => {
    const u = key(t.user);
    if (u) set.add(u);
  });
  return set;
}
function dailyTargetRewardPlan(dateKey = todayKey()) {
  const d = String(dateKey || todayKey()).slice(0, 10),
    attendance = targetAttendanceUsers(d),
    users = activeTargetUsers();
  const activeUsers = users.map((u) => u.username);
  const txUsers = targetTransactionUsers(d);
  const rewardedUsers = users
    .filter((u) =>
      u.username === "risma"
        ? txUsers.has("risma")
        : !isTargetDailyRole(u) && attendance.has(u.username),
    )
    .map((u) => u.username);
  const userMap = new Map(users.map((u) => [u.username, u]));
  return {
    activeUsers,
    rewardedUsers,
    users: rewardedUsers.map((u) => userMap.get(u)).filter(Boolean),
  };
}
function syncDailyTargetState(extra = {}) {
  const summary = dailyTargetSummary();
  const current =
    state.data.dailyTarget || defaultDailyTargetState(summary.dateKey);
  state.data.dailyTarget = {
    ...defaultDailyTargetState(summary.dateKey),
    ...current,
    ...extra,
    ...summary,
    updatedAtMs: Date.now(),
  };
  return state.data.dailyTarget;
}
async function getDailyTargetSettingsFromServer(dateKey = todayKey()) {
  const d = normalizeTargetSettingDate(dateKey, todayKey());
  try {
    const snap = await getDocs(
      query(collection(db, TARGET_SETTINGS_TABLE), limit(1000)),
    );
    const rows = snap.docs.map((x) => ({ id: x.id, ...x.data() }));
    const picked = pickDailyTargetSettings(rows, d);
    if (picked) return picked;
  } catch (e) {
    console.warn(
      "jadwal target harian belum terbaca",
      e?.code || e?.message || e,
    );
  }
  const ids = ["daily_target", "__daily_target", "default"];
  for (const id of ids) {
    try {
      const snap = await getDocFromServer(doc(db, TARGET_SETTINGS_TABLE, id));
      if (snap.exists()) {
        const data = { id: snap.id, ...(snap.data() || {}) };
        const rowDate = targetSettingDate(data);
        if (!rowDate || rowDate <= d)
          return normalizeDailyTargetSettings(data, d);
      }
    } catch (e) {
      if (id === "daily_target")
        console.warn(
          "targetSettings belum terbaca",
          e?.code || e?.message || e,
        );
      break;
    }
  }
  return dailyTargetSettings(d);
}
async function loadDailyTargetData({ apply = true } = {}) {
  const d = todayKey();
  try {
    const [txSnap, userSnap, attSnap, targetSnap, settings] = await Promise.all(
      [
        getDocs(
          query(
            collection(db, "transactions"),
            where("dateKey", "==", d),
            limit(LIMITS.targetTxToday),
          ),
        ).catch(() => querySnapshot([])),
        getDocs(
          query(collection(db, "users"), limit(LIMITS.targetUsers)),
        ).catch(() => querySnapshot([])),
        getDocs(
          query(
            collection(db, "attendance"),
            where("dateKey", "==", d),
            limit(LIMITS.targetAttToday),
          ),
        ).catch(() => querySnapshot([])),
        getDocFromServer(
          doc(db, DAILY_TARGETS_TABLE, targetDailyDocId(d)),
        ).catch(() => null),
        getDailyTargetSettingsFromServer(d),
      ],
    );
    state.data.targetTx = sortDesc(
      txSnap.docs.map((x) => ({ id: x.id, ...x.data() })),
    );
    state.data.targetUsers = userSnap.docs.map((x) => ({
      id: x.id,
      username: key((x.data() || {}).username || x.id),
      ...x.data(),
    }));
    state.data.targetAtt = dedupeAttendanceRows(
      attSnap.docs.map((x) => ({ id: x.id, ...x.data() })),
    );
    state.data.targetSettings = settings;
    const serverTarget = targetSnap?.exists() ? targetSnap.data() : {};
    syncDailyTargetState(serverTarget || {});
    if (apply) scheduleDailyTargetCheck();
  } catch (e) {
    console.warn("target harian gagal dimuat", e?.code || e?.message || e);
    syncDailyTargetState();
  }
}
async function saveDailyTargetStatus(extra = {}) {
  const summary = dailyTargetSummary(),
    plan = dailyTargetRewardPlan(summary.dateKey),
    current = state.data.dailyTarget || {};
  const reachedAtMs = summary.reached
    ? Number(current.reachedAtMs || Date.now())
    : 0;
  const payload = {
    dateKey: summary.dateKey,
    targetAmount: summary.targetAmount,
    totalAmount: summary.totalAmount,
    progressPercent: summary.progressPercent,
    reached: summary.reached,
    reachedAt: summary.reached ? current.reachedAt || serverTimestamp() : null,
    reachedAtMs,
    bonusApplied: summary.reached
      ? Boolean(extra.bonusApplied ?? current.bonusApplied)
      : false,
    bonusAppliedAt: extra.bonusApplied
      ? current.bonusAppliedAt || serverTimestamp()
      : current.bonusAppliedAt || null,
    bonusAppliedAtMs: extra.bonusApplied
      ? Number(current.bonusAppliedAtMs || Date.now())
      : Number(current.bonusAppliedAtMs || 0),
    activeUsers: extra.activeUsers || plan.activeUsers,
    rewardedUsers: extra.rewardedUsers || current.rewardedUsers || [],
    updatedAt: serverTimestamp(),
    updatedAtMs: Date.now(),
  };
  state.data.dailyTarget = {
    ...defaultDailyTargetState(summary.dateKey),
    ...current,
    ...payload,
  };
  try {
    await setDoc(
      doc(db, DAILY_TARGETS_TABLE, targetDailyDocId(summary.dateKey)),
      payload,
      { merge: true },
    );
  } catch (e) {
    console.warn("dailyTargets gagal disimpan", e?.code || e?.message || e);
  }
  return state.data.dailyTarget;
}
async function insertDocIfAbsent(table, id, payload) {
  try {
    const { error } = await supabase
      .from(table)
      .insert({ id, data: deepCloneCompat(payload || {}) });
    if (error) {
      if (error.code === "23505" || /duplicate/i.test(error.message || ""))
        return false;
      throw error;
    }
    return true;
  } catch (e) {
    console.warn(`${table} insert dilewati`, e?.code || e?.message || e);
    return false;
  }
}
function notifyTargetAchievedOnce(summary, plan) {
  try {
    if (!getStaffSessionToken()) return Promise.resolve(null);
    return fetch(ROCKY_ADMIN_NOTIFY_TARGET_URL, {
      method: "POST",
      headers: staffAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        dateKey: summary.dateKey,
        targetAmount: summary.targetAmount,
        totalAmount: summary.totalAmount,
        bonusAmount: summary.bonusAmount,
        activeUsers: plan.activeUsers,
        rewardedUsers: plan.rewardedUsers,
      }),
    }).catch((e) => console.warn("Notif target gagal", e?.message || e));
  } catch (e) {
    console.warn("Notif target gagal", e?.message || e);
    return Promise.resolve(null);
  }
}
async function notifyStaffTargetBonus(row = {}, user = {}) {
  try {
    if (!getStaffSessionToken()) return null;
    const username = key(row.user || row.username || user.username || "");
    const amount = Number(row.amount || 0);
    if (!username || amount <= 0) return null;
    const role = String(row.userRole || row.role || user.role || "staff");
    const res = await fetch(ROCKY_STAFF_NOTIFY_MANUAL_BONUS_URL, {
      method: "POST",
      headers: staffAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        targetUsername: username,
        username,
        user: username,
        name: row.name || user.name || username,
        amount,
        note: row.note || "Bonus target omzet harian tercapai",
        action: "add",
        dateKey: String(row.dateKey || ""),
        monthKey: String(row.monthKey || ""),
        bonusId: String(row.id || row.docId || ""),
        type: "daily_target_bonus",
        source: "daily_target",
        role,
        userRole: role,
        actualRole: role,
        bonusGroup: "staff",
        isDaily: false,
        dailyMode: false,
        actualDaily: false,
        canReceiveStaffNotifications: true,
        notificationAudience: "staff",
        createdByName: "Target Otomatis Rocky",
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || data?.ok === false) {
      console.warn("Notif bonus target staff gagal", data || res.status);
      return null;
    }
    return data || { ok: true };
  } catch (e) {
    console.warn("Notif bonus target staff gagal", e?.message || e);
    return null;
  }
}
function targetBonusPayload(summary, user, amount) {
  const username = targetUserKey(user);
  return {
    user: username,
    targetUsername: username,
    name: user.name || username,
    userRole: user.role || "staff",
    role: user.role || "staff",
    bonusGroup: "staff",
    amount,
    dateKey: summary.dateKey,
    monthKey: summary.dateKey.slice(0, 7),
    type: "daily_target_bonus",
    source: "daily_target",
    note: "Bonus target omzet harian tercapai",
    description: "Bonus otomatis karena target omzet harian gabungan tercapai",
    action: "add",
    ...trialRecordFlags(user),
    deleted: false,
    createdAt: serverTimestamp(),
    createdAtMs: Date.now(),
  };
}
async function ensureStaffTargetBonusNotification(
  bonusId,
  rewardId,
  row,
  user,
  options = {},
) {
  try {
    const force = options.force === true;
    const rewardSnap = await getDocFromServer(
      doc(db, TARGET_BONUS_REWARDS_TABLE, rewardId),
    ).catch(() => null);
    const reward = rewardSnap?.exists() ? rewardSnap.data() || {} : {};
    if (
      !force &&
      (reward.staffNotificationSent === true ||
        Number(reward.staffNotifiedAtMs || 0) > 0)
    )
      return false;

    if (!isTrialUser()) {
      const dedupId = "dedup_fcm_" + rewardId;
      const inserted = await insertDocIfAbsent(
        TARGET_NOTIFICATIONS_TABLE,
        dedupId,
        { type: "fcm_dedup" },
      );
      if (!inserted) return false;
    }

    const result = await notifyStaffTargetBonus(
      { id: bonusId, docId: bonusId, ...row },
      user,
    );
    if (!result) return false;
    await setDoc(
      doc(db, TARGET_BONUS_REWARDS_TABLE, rewardId),
      {
        staffNotificationSent: true,
        staffNotificationStatus: "sent",
        staffNotifiedAt: serverTimestamp(),
        staffNotifiedAtMs: Date.now(),
      },
      { merge: true },
    ).catch((e) =>
      console.warn(
        "target reward notif flag gagal",
        e?.code || e?.message || e,
      ),
    );
    return true;
  } catch (e) {
    console.warn("ensure notif bonus target gagal", e?.code || e?.message || e);
    return false;
  }
}
async function ensureDailyTargetBonusRows(summary, plan, amount) {
  const rewarded = [];
  if (Number(amount || 0) <= 0) return rewarded;
  for (const user of plan.users || []) {
    const username = targetUserKey(user);
    if (!username) continue;
    const bonusId = targetBonusDocId(summary.dateKey, username),
      rewardId = targetRewardDocId(summary.dateKey, username);
    const existingBonus = await getDocFromServer(
      doc(db, "manualBonuses", bonusId),
    ).catch(() => null);
    const existingData = existingBonus?.exists()
      ? existingBonus.data() || {}
      : null;
    const existingActive = !!existingData && !deleted(existingData);
    const payload = targetBonusPayload(summary, user, amount);
    if (!existingActive) {
      await setDoc(doc(db, "manualBonuses", bonusId), payload, {
        merge: false,
      });
      if (username === key(state.user?.username)) {
        state.data.manual = mergeRowsById(state.data.manual, [
          { id: bonusId, docId: bonusId, ...payload },
        ]).filter((b) => !deleted(b));
      }
    } else {
      const repair = {
        targetUsername: username,
        dateKey: summary.dateKey,
        monthKey: summary.dateKey.slice(0, 7),
        type: "daily_target_bonus",
        source: "daily_target",
        action: "add",
        deleted: false,
        amount,
      };
      await setDoc(doc(db, "manualBonuses", bonusId), repair, {
        merge: true,
      }).catch((e) =>
        console.warn("repair bonus target gagal", e?.code || e?.message || e),
      );
      if (username === key(state.user?.username)) {
        state.data.manual = mergeRowsById(state.data.manual, [
          { id: bonusId, docId: bonusId, ...existingData, ...repair },
        ]).filter((b) => !deleted(b));
      }
    }
    rewarded.push(username);
    const notified = await ensureStaffTargetBonusNotification(
      bonusId,
      rewardId,
      existingActive
        ? { ...existingData, ...payload, id: bonusId, docId: bonusId }
        : payload,
      user,
      { force: !existingActive },
    );
    await setDoc(
      doc(db, TARGET_BONUS_REWARDS_TABLE, rewardId),
      {
        id: rewardId,
        dateKey: summary.dateKey,
        user: username,
        targetUsername: username,
        amount,
        manualBonusId: bonusId,
        type: "daily_target_bonus",
        source: "daily_target",
        rewardedAt: serverTimestamp(),
        rewardedAtMs: Date.now(),
        ...(notified
          ? {
              staffNotificationSent: true,
              staffNotificationStatus: "sent",
              staffNotifiedAt: serverTimestamp(),
              staffNotifiedAtMs: Date.now(),
            }
          : {}),
      },
      { merge: true },
    ).catch((e) =>
      console.warn("targetBonusRewards gagal", e?.code || e?.message || e),
    );
  }
  return rewarded;
}
function mergeTargetRewardedUsers(...groups) {
  const set = new Set();
  groups.flat().forEach((u) => {
    const k = key(u);
    if (k) set.add(k);
  });
  return [...set];
}
function isTargetAutoBonusRow(row = {}) {
  return (
    String(row.source || "") === "daily_target" ||
    String(row.type || "") === "daily_target_bonus" ||
    String(row.id || row.docId || "").startsWith("targetbonus_") ||
    String(row.id || row.docId || "").startsWith("trial_targetbonus_")
  );
}
function isBonusWithdrawalRow(row = {}) {
  const type = String(row.type || row.bonusType || "").toLowerCase();
  const action = String(row.action || row.bonusAction || "").toLowerCase();
  const source = String(row.source || "").toLowerCase();
  return (
    type === BONUS_WITHDRAWAL_TYPE ||
    action === "withdraw" ||
    source === BONUS_WITHDRAWAL_TYPE ||
    String(row.id || row.docId || "").startsWith("bonuswd_")
  );
}
function bonusWithdrawalAmount(row = {}) {
  const raw = Number(row.withdrawalAmount ?? row.paidAmount ?? row.amount ?? 0);
  return Number.isFinite(raw) ? Math.abs(raw) : 0;
}
async function revokeDailyTargetBonuses(summary, plan, previous = {}) {
  const d = String(summary?.dateKey || todayKey()).slice(0, 10),
    nowMs = Date.now();
  const users = mergeTargetRewardedUsers(
    plan?.rewardedUsers || [],
    previous?.rewardedUsers || [],
    state.data.dailyTarget?.rewardedUsers || [],
    (plan?.users || []).map((u) => u?.username || u?.id),
  );
  for (const username of users) {
    const bonusId = targetBonusDocId(d, username),
      rewardId = targetRewardDocId(d, username);
    try {
      const snap = await getDocFromServer(
        doc(db, "manualBonuses", bonusId),
      ).catch(() => null);
      const row = snap?.exists()
        ? { id: bonusId, ...(snap.data() || {}) }
        : null;
      if (row && !deleted(row) && isTargetAutoBonusRow(row)) {
        await setDoc(
          doc(db, "manualBonuses", bonusId),
          {
            deleted: true,
            status: "deleted",
            deletedAt: serverTimestamp(),
            deletedAtMs: nowMs,
            deletedBy: "target_auto",
            deletedByName: "Target Otomatis Rocky",
            deleteReason: "Omzet turun di bawah target harian",
            updatedAt: serverTimestamp(),
            updatedAtMs: nowMs,
          },
          { merge: true },
        );
        state.data.manual = state.data.manual
          .map((b) =>
            String(b.id || b.docId) === bonusId
              ? { ...b, deleted: true, status: "deleted", deletedAtMs: nowMs }
              : b,
          )
          .filter((b) => !deleted(b));
      }
      await setDoc(
        doc(db, TARGET_BONUS_REWARDS_TABLE, rewardId),
        {
          deleted: true,
          resetAt: serverTimestamp(),
          resetAtMs: nowMs,
          resetBy: "target_auto",
          resetByName: "Target Otomatis Rocky",
          resetReason: "Omzet turun di bawah target harian",
          staffNotificationSent: false,
          staffNotificationStatus: "reset",
          staffNotifiedAtMs: 0,
          updatedAt: serverTimestamp(),
          updatedAtMs: nowMs,
        },
        { merge: true },
      ).catch(() => {});
    } catch (e) {
      console.warn(
        "rollback bonus target gagal",
        username,
        e?.code || e?.message || e,
      );
    }
  }
  await deleteDoc(
    doc(db, TARGET_NOTIFICATIONS_TABLE, targetNotificationDocId(d)),
  ).catch(() => {});
  state.data.targetNotification = null;
  await saveDailyTargetStatus({ bonusApplied: false, rewardedUsers: [] });
}
async function ensureStaffTargetBonusNotifications(summary, plan, amount) {
  if (Number(amount || 0) <= 0) return [];
  const sent = [];
  for (const user of plan.users || []) {
    const username = targetUserKey(user);
    if (!username) continue;
    const bonusId = targetBonusDocId(summary.dateKey, username),
      rewardId = targetRewardDocId(summary.dateKey, username);
    const fallback = targetBonusPayload(summary, user, amount);
    const existingBonus = await getDocFromServer(
      doc(db, "manualBonuses", bonusId),
    ).catch(() => null);
    const row = existingBonus?.exists()
      ? { ...fallback, ...(existingBonus.data() || {}) }
      : fallback;
    const ok = await ensureStaffTargetBonusNotification(
      bonusId,
      rewardId,
      row,
      user,
    );
    if (ok) sent.push(username);
  }
  return sent;
}
async function ensureTargetNotification(summary, plan) {
  const id = targetNotificationDocId(summary.dateKey),
    payload = {
      dateKey: summary.dateKey,
      type: "daily_target_reached",
      title: "Target omzet harian tercapai",
      message: `Target omzet harian sudah tercapai. Bonus target Rp ${rp(summary.bonusAmount)} otomatis masuk.`,
      targetAmount: summary.targetAmount,
      totalAmount: summary.totalAmount,
      bonusAmount: summary.bonusAmount,
      reachedAt: serverTimestamp(),
      reachedAtMs: Date.now(),
      read: false,
      createdAt: serverTimestamp(),
      createdAtMs: Date.now(),
    };
  const inserted = await insertDocIfAbsent(
    TARGET_NOTIFICATIONS_TABLE,
    id,
    payload,
  );
  if (inserted) state.data.targetNotification = { id, ...payload };
  if (inserted && !isTrialUser()) await notifyTargetAchievedOnce(summary, plan);
}
async function applyDailyTargetBonus() {
  if (dailyTargetApplying || !state.user) return;
  dailyTargetApplying = true;
  try {
    const summary = dailyTargetSummary();
    if (!summary.reached) {
      const plan = dailyTargetRewardPlan(summary.dateKey);
      const latest = await getDocFromServer(
        doc(db, DAILY_TARGETS_TABLE, targetDailyDocId(summary.dateKey)),
      ).catch(() => null);
      const latestData = latest?.exists()
        ? latest.data()
        : state.data.dailyTarget || {};
      await revokeDailyTargetBonuses(summary, plan, latestData);
      return;
    }
    const latest = await getDocFromServer(
      doc(db, DAILY_TARGETS_TABLE, targetDailyDocId(summary.dateKey)),
    ).catch(() => null);
    const latestData = latest?.exists()
      ? latest.data()
      : state.data.dailyTarget || {};
    if (latest?.exists())
      state.data.dailyTarget = { ...state.data.dailyTarget, ...latestData };
    const plan = dailyTargetRewardPlan(summary.dateKey),
      amount = Number(summary.bonusAmount || 0);
    if (latestData?.bonusApplied === true) {
      const rewarded = await ensureDailyTargetBonusRows(summary, plan, amount);
      await saveDailyTargetStatus({
        bonusApplied: true,
        rewardedUsers: mergeTargetRewardedUsers(
          latestData.rewardedUsers || [],
          rewarded,
        ),
      });
      return;
    }
    await saveDailyTargetStatus({});
    if (amount <= 0) {
      await saveDailyTargetStatus({
        activeUsers: plan.activeUsers,
        rewardedUsers: [],
        bonusApplied: false,
      });
      return;
    }
    const rewarded = await ensureDailyTargetBonusRows(summary, plan, amount);
    await saveDailyTargetStatus({
      activeUsers: plan.activeUsers,
      rewardedUsers: rewarded,
      bonusApplied: true,
    });
    await ensureTargetNotification(summary, {
      ...plan,
      rewardedUsers: rewarded,
    });
    notifyTargetReachedInApp();
    if (rewarded.includes(key(state.user?.username))) {
      render();
      notifyNewManualBonuses();
      notifyNewBonusWithdrawals();
    }
  } catch (e) {
    console.warn("bonus target harian gagal", e?.code || e?.message || e);
  } finally {
    dailyTargetApplying = false;
  }
}
function scheduleDailyTargetCheck() {
  clearTimeout(dailyTargetApplyTimer);
  syncDailyTargetState();
  dailyTargetApplyTimer = setTimeout(() => applyDailyTargetBonus(), 650);
}
function dailyTargetCard() {
  const s = syncDailyTargetState(),
    pct = Math.max(0, Math.min(100, s.progressPercent || 0)),
    pctText = (Math.round((s.progressPercent || 0) * 10) / 10).toLocaleString(
      "id-ID",
    ),
    reached = !!s.reached;
  return `<div class="daily-target-line ${reached ? "reached" : ""}"><div class="daily-target-progress"><span style="width:${pct}%"></span></div><span class="daily-target-percent">${pctText}%</span></div>`;
}
function trialModeCard() {
  if (!isTrialUser()) return "";
  return `<div class="card trial-mode-card"><div class="between"><div><div class="label">Mode Trial / Akun Dummy</div><div class="hint" style="margin-top:3px">Data percobaan tidak masuk laporan utama.</div></div><span class="pill amber">TRIAL</span></div></div>`;
}

function firstTxPartyKey() {
  return `${FIRST_TX_PARTY_SEEN}_${key(state.user?.username || "guest")}_${todayKey()}`;
}
function isFirstTxPartyDue() {
  if (!state.user) return false;
  try {
    if (localStorage.getItem(firstTxPartyKey()) === "1") return false;
  } catch (e) {}
  return todayTx().length === 0;
}
function markFirstTxPartySeen() {
  try {
    localStorage.setItem(firstTxPartyKey(), "1");
  } catch (e) {}
}
function closeFirstTxParty() {
  const wrap = document.querySelector(".first-tx-party");
  if (!wrap) return;
  wrap.classList.remove("show");
  setTimeout(() => wrap.remove(), 220);
}
function showFirstTxParty(amount, note) {
  markFirstTxPartySeen();
  try {
    if (navigator.vibrate) navigator.vibrate([70, 35, 90, 35, 120]);
  } catch (e) {}
  document.querySelectorAll(".first-tx-party").forEach((el) => el.remove());
  const wrap = document.createElement("div");
  wrap.className = "first-tx-party";
  const pieces = Array.from(
    { length: 30 },
    () =>
      `<i style="--x:${Math.round(Math.random() * 240 - 120)}px;--y:${Math.round(Math.random() * -180 - 45)}px;--r:${Math.round(Math.random() * 720 - 360)}deg;--d:${(Math.random() * 0.18).toFixed(2)}s"></i>`,
  ).join("");
  wrap.innerHTML = `<div class="first-tx-confetti">${pieces}</div><div class="first-tx-box"><div class="first-tx-emoji">🎉</div><div class="first-tx-title">Transaksi Pertama Hari Ini!</div><div class="first-tx-sub">الحمد لله</div><div class="first-tx-amount">Rp ${rp(amount)}</div><div class="first-tx-sub">${esc(note || "Transaksi")}</div><button class="first-tx-close" onclick="closeFirstTxParty()" type="button">Tutup</button></div>`;
  (document.querySelector(".app") || document.body).appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add("show"));
}

function closeManualBonusParty() {
  const wrap = document.querySelector(".manual-bonus-party");
  if (!wrap) return;
  wrap.classList.remove("show");
  setTimeout(() => wrap.remove(), 220);
}
function showManualBonusParty(amount, note, count = 1, options = {}) {
  document.querySelectorAll(".manual-bonus-party").forEach((el) => el.remove());
  const wrap = document.createElement("div");
  wrap.className = "manual-bonus-party";
  const pieces = Array.from(
    { length: 34 },
    () =>
      `<i style="--x:${Math.round(Math.random() * 250 - 125)}px;--y:${Math.round(Math.random() * -190 - 45)}px;--r:${Math.round(Math.random() * 720 - 360)}deg;--d:${(Math.random() * 0.2).toFixed(2)}s"></i>`,
  ).join("");
  const onlyAmount = options?.amountOnly === true;
  const noteText = manualBonusDisplayNote(note, "");
  const noteHtml = noteText
    ? `<div class="manual-bonus-note">${esc(noteText)}</div>`
    : "";
  wrap.innerHTML = onlyAmount
    ? `<div class="manual-bonus-confetti">${pieces}</div><div class="manual-bonus-box"><div class="manual-bonus-amount">Rp ${rp(amount)}</div><button class="manual-bonus-close" onclick="closeManualBonusParty()" type="button">Tutup</button></div>`
    : `<div class="manual-bonus-confetti">${pieces}</div><div class="manual-bonus-box"><div class="manual-bonus-emoji">🎁</div><div class="manual-bonus-title">BONUS DARI MIMIN</div><div class="manual-bonus-sub">الحمد لله</div><div class="manual-bonus-amount">Rp ${rp(amount)}</div>${noteHtml}<button class="manual-bonus-close" onclick="closeManualBonusParty()" type="button">Tutup</button></div>`;
  (document.querySelector(".app") || document.body).appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add("show"));
}

const STAFF_SVG_ICON_PATHS = {
  "money-bill-wave": '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  "eye": '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  "shield-halved": '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  "paper-plane": '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  "circle-exclamation": '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  "triangle-exclamation": '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/>',
  "ban": '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  "check": '<path d="M20 6 9 17l-5-5"/>',
  "xmark": '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  "lock": '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  "box-open": '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
};
function staffSvgIcon(name, size = 14, style = "", title = "") {
  const body = STAFF_SVG_ICON_PATHS[name];
  if (!body) return "";
  const titleAttr = title ? ` aria-label="${esc(title)}" role="img"` : ' aria-hidden="true"';
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-0.15em;flex-shrink:0;${style}"${titleAttr}>${body}</svg>`;
}
const SUCCESS_SOUND_SRC = "./success.mp3";
const BONUS_SOUND_SRC = "./notifkasi_bonus_masuk.mp3";
let successAudio = null;
let bonusAudio = null;
function primeSuccessSound() {
  try {
    if (!successAudio) {
      successAudio = new Audio(SUCCESS_SOUND_SRC);
      successAudio.preload = "none";
      successAudio.volume = 0.9;
    }
  } catch (e) {}
}
function playSuccessSound() {
  try {
    primeSuccessSound();
    if (!successAudio) return;
    successAudio.pause();
    successAudio.currentTime = 0;
    const p = successAudio.play();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}
function primeBonusSound() {
  try {
    if (!bonusAudio) {
      bonusAudio = new Audio(BONUS_SOUND_SRC);
      bonusAudio.preload = "none";
      bonusAudio.volume = 1;
    }
  } catch (e) {}
}
function playBonusSound() {
  try {
    primeBonusSound();
    if (!bonusAudio) return;
    bonusAudio.pause();
    bonusAudio.currentTime = 0;
    const p = bonusAudio.play();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}
function primeAppSounds() {
  primeSuccessSound();
  primeBonusSound();
}
function onlyDigits(v) {
  return String(v || "").replace(/[^0-9]/g, "");
}
function formatRupiahInput(el) {
  const n = onlyDigits(el.value);
  el.value = n ? "Rp " + rp(Number(n)) : "";
}
function modal(title, body, actions = "", variant = "") {
  const variantText = String(variant || "").trim();
  const isApkMandatoryModal = variantText.includes("apk-update-mandatory");
  if (
    typeof isStaffApkMandatoryBlocked === "function" &&
    isStaffApkMandatoryBlocked() &&
    !isApkMandatoryModal
  ) {
    if (
      !document.querySelector("#modal .apk-update-mandatory") &&
      typeof openStaffApkUpdateModal === "function"
    ) {
      openStaffApkUpdateModal();
    }
    return;
  }
  closeModal(true, isApkMandatoryModal); // bersihkan modal lama dulu supaya popup transaksi tidak dobel
  const r = $("modal");
  const cls = variantText ? ` ${variantText}` : "";
  const isTxModal = variantText.includes("tx-modal");
  const isPaymentPicker = variantText.includes("payment-picker-modal");
  const isQrisModal = variantText.includes("qris-modal");
  const isApkUpdateModal = variantText.includes("apk-update-modal");
  const wrap = `modal-wrap show${isTxModal ? " tx-backdrop" : ""}${isPaymentPicker ? " payment-picker-wrap" : ""}${isQrisModal ? " qris-modal-wrap" : ""}${isApkUpdateModal ? " apk-update-wrap" : ""}`;
  if (!r) return;
  r.removeAttribute("style");
  r.innerHTML = `<div class="modal${cls}" role="dialog" aria-modal="true"><div class="modal-head"><div><div class="modal-title">${esc(title)}</div></div><button type="button" class="icon" onpointerdown="closeModal(true);event.preventDefault()" ontouchstart="closeModal(true);event.preventDefault()" onclick="closeModal(true)">×</button></div>${body}${actions ? `<div class="modal-actions">${actions}</div>` : ""}</div>`;
  r.className = wrap;
}

function closeModal(force = false, allowMandatoryClose = false) {
  if (
    !allowMandatoryClose &&
    typeof isStaffApkMandatoryBlocked === "function" &&
    isStaffApkMandatoryBlocked() &&
    document.querySelector("#modal .apk-update-mandatory")
  ) {
    if (typeof toast === "function")
      toast("Update APK ini wajib dilakukan terlebih dahulu");
    return;
  }
  // Cleanup suggest floater
  try {
    const floater = document.getElementById("txProductSuggestFloater");
    if (floater) { floater.style.display = "none"; floater.innerHTML = ""; }
    txProductSuggestItems = [];
    txProductSuggestActiveIndex = -1;
    txProductSuggestTouching = false;
  } catch(e) {}
  try {
    if (typeof stopRamadhanQrPolling === "function") stopRamadhanQrPolling();
  } catch (e) {}
  try {
    if (typeof stopQrisPolling === "function") stopQrisPolling();
  } catch (e) {}
  try {
    if (typeof stopQrisCountdown === "function") stopQrisCountdown();
  } catch (e) {}
  try {
    if (
      document.activeElement &&
      typeof document.activeElement.blur === "function"
    )
      document.activeElement.blur();
  } catch (e) {}
  const main = $("modal");
  if (main) {
    main.className = "modal-wrap";
    main.innerHTML = "";
    main.style.cssText = "";
  }
  document.querySelectorAll(".modal-wrap").forEach((el) => {
    if (el !== main) el.remove();
  });
  document.querySelectorAll('.modal[role="dialog"]').forEach((el) => {
    if (!main || !main.contains(el)) el.remove();
  });
}
const THEME_KEY = "rocky_staff_theme";
function normalizeTheme() {
  return "light";
}
function getTheme() {
  return "light";
}
function isNeoTheme() {
  return false;
}
function setTheme() {
  document.documentElement.setAttribute("data-theme", "light");
  try { localStorage.setItem(THEME_KEY, "light"); } catch {}
}
function toggleTheme() {
  setTheme("light");
  render();
}
function pendingKey() {
  return PENDING_KEY + "_" + key(state.user?.username || "guest");
}
function getPending() {
  try {
    return JSON.parse(localStorage.getItem(pendingKey()) || "[]");
  } catch (e) {
    return [];
  }
}
function setPending(list) {
  localStorage.setItem(pendingKey(), JSON.stringify(list || []));
}
function pendingForUser() {
  const u = key(state.user?.username);
  return getPending().filter((x) => !u || key(x.user) === u);
}
function addPending(item) {
  const list = getPending().filter((x) => x.id !== item.id);
  list.push({
    ...item,
    tries: Number(item.tries || 0),
    lastTryMs: item.lastTryMs || 0,
  });
  setPending(list);
}
function removePending(id) {
  setPending(getPending().filter((x) => x.id !== id));
}
function isPermissionError(e) {
  return String(e?.code || e?.message || "")
    .toLowerCase()
    .includes("permission");
}
function localTxFromPending(p) {
  return { id: p.id, ...(p.payload || {}), pending: true };
}
function localAttFromPending(p) {
  return { id: p.id, ...(p.payload || {}), pending: true };
}
function localUnlockFromPending(p) {
  return { id: p.id, ...(p.payload || {}), pending: true };
}
function applyPendingToState() {
  const p = pendingForUser();
  p.forEach((x) => {
    if (
      x.type === "tx_add" &&
      !state.data.tx.some((t) => String(t.id) === String(x.id))
    )
      state.data.tx.unshift(localTxFromPending(x));
    if (
      x.type === "att_add" &&
      !state.data.att.some((a) => String(a.id) === String(x.id))
    )
      state.data.att.unshift(localAttFromPending(x));
    if (
      x.type === "feature_unlock_request" &&
      !state.data.unlockRequests.some((t) => String(t.id) === String(x.id))
    )
      state.data.unlockRequests.unshift(localUnlockFromPending(x));
  });
  state.data.att = dedupeAttendanceRows(state.data.att);
  state.data.unlockRequests = sortDesc(state.data.unlockRequests || []);
}
function syncTimeText() {
  if (!state.lastSyncMs) return "Belum sync";
  const diff = Math.max(0, Math.round((Date.now() - state.lastSyncMs) / 1000));
  if (diff < 60) return "baru saja";
  if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`;
  return timeID(state.lastSyncMs);
}
function syncBar() {
  const pc = pendingForUser().length,
    cls = pc ? "syncbar sync-pending" : "syncbar";
  const msg = pc
    ? `<b>${pc} data belum terkirim</b><span> akan dicoba otomatis</span>`
    : `<span>Sync terakhir: <b>${syncTimeText()}</b></span>`;
  const err = state.syncError
    ? `<div class="hint" style="color:var(--red);margin-top:2px">${esc(state.syncError)}</div>`
    : "";
  return `<div class="${cls}"><div>${msg}${err}</div><button class="btn sm" onclick="retrySync()">Sync</button></div>`;
}
function isLowestStaffToday() {
  const currentUserKey = key(state.user?.username);
  if (["risma", "aji", "admin"].includes(currentUserKey)) return false;
  
  const salesByUser = {};
  for (const t of (state.data.targetTx || [])) {
    if (t.pending || deleted(t)) continue;
    const u = key(t.user);
    if (["risma", "aji", "admin"].includes(u)) continue;
    salesByUser[u] = (salesByUser[u] || 0) + Number(t.amount || 0);
  }
  
  const staffKeys = Object.keys(salesByUser);
  if (staffKeys.length <= 1) return false;
  
  let minVal = Infinity;
  for (const u of staffKeys) {
    if (salesByUser[u] < minVal) minVal = salesByUser[u];
  }
  
  return (salesByUser[currentUserKey] !== undefined && salesByUser[currentUserKey] === minVal);
}

function syncHeroLine() {
  const pc = pendingForUser().length;
  const isAttFree = typeof isAttendanceFreeUser === "function" && isAttendanceFreeUser();
  
  let attHtml = "";
  try {
    const a = typeof todayAtt === "function" ? todayAtt() : null;
    const c = typeof todayClosing === "function" ? todayClosing() : null;
    if (!isAttFree || c) {
      const attLabel = c ? "Closing" : "Absen";
      const attTime = c ? closingTimeText(c) : a ? timeID(ms(a)) : "--:--";
      attHtml = `<span style="margin-left:8px; padding-left:8px; border-left:1px solid rgba(255,255,255,0.4); display:inline-flex; align-items:center; gap:4px;"><b>${attLabel}: ${attTime}</b></span>`;
    }
  } catch(e) {}

  let avgHtml = "";
  try {
    if (
      !isAttFree &&
      typeof isDaily === "function" && !isDaily() &&
      typeof monthlyAttendancePerformance === "function"
    ) {
      const p = monthlyAttendancePerformance();
      const avgLabel = p ? p.avgLabel : "--:--";
      const avgExtra = p ? ` (${p.count} hr)` : "";
      avgHtml = `<span style="margin-left:8px; padding-left:8px; border-left:1px solid rgba(255,255,255,0.4); display:inline-flex; align-items:center; gap:4px;">⏱ <b>Rata-rata: ${esc(avgLabel)}${avgExtra}</b></span>`;
    }
  } catch(e) {}

  const msg = pc
    ? `<b>${pc} data belum terkirim</b><span> • dicoba otomatis</span>${attHtml}${avgHtml}`
    : `<span>Sync terakhir: <b>${syncTimeText()}</b></span>${attHtml}${avgHtml}`;
  const err = state.syncError
    ? `<div class="hero-sync-error">${esc(state.syncError)}</div>`
    : "";
    
  return `<div class="hero-sync" style="display:flex; align-items:center; justify-content:space-between; gap:8px;"><div style="display:flex; align-items:center; flex-wrap:wrap; row-gap:4px; min-width:0; flex:1;">${msg}${err}</div><button class="hero-sync-btn" onclick="showForceUpdateConfirm()" aria-label="Update App">Click For Update</button></div>`;
}
function top(title, sub) {
  const back = canAppBack()
    ? '<button class="top-back-btn" onclick="appBack()" aria-label="Kembali">←</button>'
    : "";
  const syncBtn = `<button class="sync-header-btn" id="syncHeaderBtn" aria-label="Sync data"><svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 1-15.2 6.5"/><path d="M3 12A9 9 0 0 1 18.2 5.5"/><path d="M18 2v4h-4"/><path d="M6 22v-4h4"/></svg><span class="longpress-ring"></span></button>`;
  return `<div class="top">${back}<div class="brand"><div class="title">${esc(title)}</div><div class="sub">${esc(sub || state.user?.name || "Staff")}</div></div><div class="row">${syncBtn}<button class="btn sm danger" onclick="logout()">Keluar</button></div></div>`;
}
function headerGuideNoteText() {
  const note = String(state.data.headerGuideNote || "").trim();
  return note || DEFAULT_HEADER_GUIDE_NOTE;
}
function staffDailyHomeNoteData() {
  const raw = state.data.staffDailyNote || {};
  const enabled = raw.enabled !== false;
  const note = String(raw.note || "").trim();
  return {
    enabled,
    note: note || DEFAULT_STAFF_DAILY_NOTE,
    updatedAtMs: Number(raw.updatedAtMs || 0),
    updatedByName: raw.updatedByName || raw.updatedBy || "",
  };
}
function staffDailyNoteRoleLabel() {
  return isDaily() ? "Karyawan Harian" : "Staff";
}
function staffDailyNoteCard() {
  if (!state.user) return "";
  const data = staffDailyHomeNoteData();
  if (!data.enabled || !data.note) return "";
  const updated = data.updatedAtMs
    ? `Update ${dateID(todayKey(new Date(data.updatedAtMs)))} · ${timeID(data.updatedAtMs)}`
    : "Catatan dari admin";
  const by = data.updatedAtMs ? " · Pesan dari Markas" : "";
  return `<div class="card staff-home-note-card"><div class="staff-home-note-main"><span class="staff-home-note-ico">📌</span><div style="min-width:0;flex:1"><div class="staff-home-note-title">PENTING</div><div class="staff-home-note-text">${linkText(data.note)}</div><div class="staff-home-note-meta">${esc(updated + by)}</div></div></div></div>`;
}
function normalizeCashDrawerStatus(value, diff = 0) {
  const raw = String(value || "").toLowerCase();
  if (["minus", "kurang"].includes(raw)) return "minus";
  if (["lebih", "plus"].includes(raw)) return "lebih";
  if (["pas", "sama"].includes(raw)) return "pas";
  const n = Number(diff || 0);
  if (n < 0) return "minus";
  if (n > 0) return "lebih";
  return "pas";
}
function normalizeCashDrawerRow(r = {}) {
  const diff = Number(r.difference_amount ?? r.differenceAmount ?? 0);
  return {
    id: r.id || "",
    dateKey: String(r.date_key || r.dateKey || todayKey()).slice(0, 10),
    status: normalizeCashDrawerStatus(r.status, diff),
    baseAmount: Number(r.base_amount ?? r.baseAmount ?? 0),
    actualAmount: Number(r.actual_amount ?? r.actualAmount ?? 0),
    differenceAmount: diff,
    adjustmentAmount: Number(r.adjustment_amount ?? r.adjustmentAmount ?? 0),
    createdAt: r.created_at || r.createdAt || "",
  };
}
async function loadDrawerWithdrawals(dateKey = todayKey()) {
  try {
    const snap = await getDocs(
      query(
        collection(db, "drawer_withdrawals"),
        where("dateKey", "==", dateKey)
      )
    );
    state.data.drawerWithdrawals = snap.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })).sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
  } catch (e) {
    console.warn("Gagal memuat tarikan laci", e);
    state.data.drawerWithdrawals = [];
  }
  return state.data.drawerWithdrawals;
}
async function loadCashDrawerStatus(dateKey = todayKey()) {
  try {
    const { data, error } = await cashDrawerClient
      .from(CASH_DRAWER_TABLE)
      .select(
        "id,date_key,status,base_amount,actual_amount,difference_amount,adjustment_amount,created_at",
      )
      .eq("owner_id", KAS_PRIBADI_OWNER_ID)
      .eq("date_key", dateKey)
      .order("created_at", { ascending: false })
      .limit(1);
    if (error) throw error;
    state.data.cashDrawer =
      data && data[0] ? normalizeCashDrawerRow(data[0]) : null;
  } catch (e) {
    console.warn("Status cash fisik gagal dimuat", e?.message || e);
    state.data.cashDrawer = null;
  }
  return state.data.cashDrawer;
}
function cashDrawerStaffMessage(row = state.data.cashDrawer) {
  if (!row) return "Belum ada cek cash fisik hari ini.";
  const amount = Math.abs(Number(row.differenceAmount || 0));
  if (row.status === "minus") return `Cash fisik MINUS Rp ${rp(amount)}`;
  if (row.status === "lebih") return `Cash fisik LEBIH Rp ${rp(amount)}`;
  return "Cash fisik PAS. Tidak ada selisih.";
}
function cashDrawerStatusCard() {
  const row = state.data.cashDrawer;
  if (!row || !row.status || row.status === "empty" || row.status === "blank") {
    return "";
  }
  const status = row.status;
  const cardStatus = status;
  const statusLabel =
    status === "minus"
      ? "MINUS"
      : status === "lebih"
        ? "LEBIH"
        : "PAS";
  const message = cashDrawerStaffMessage(row);
  return `<div class="cash-drawer-staff-card ${cardStatus}"><div class="cash-drawer-staff-copy"><span class="cash-drawer-staff-label">Cash Fisik Hari Ini</span><b class="cash-drawer-staff-title">${esc(message)}</b></div><span class="cash-drawer-staff-badge">${esc(statusLabel)}</span></div>`;
}
function headerGuideItems() {
  return `<div class="header-guide-grid"><div class="header-guide-item"><span class="header-guide-ico">↻</span><div><div class="header-guide-title">Refresh</div><div class="header-guide-desc">Muat ulang data, sync pending, dan update bonus terbaru.</div></div></div><div class="header-guide-item"><span class="header-guide-ico">↯</span><div><div class="header-guide-title">↯ Update</div><div class="header-guide-desc">Hapus cache browser & muat ulang dari server. Pakai ini kalau ada update dari GitHub tapi tampilan masih lama.</div></div></div><div class="header-guide-item"><span class="header-guide-ico">⏻</span><div><div class="header-guide-title">Keluar</div><div class="header-guide-desc">Logout dari akun staff di perangkat ini.</div></div></div><div class="header-guide-item"><span class="header-guide-ico">!</span><div><div class="header-guide-title">Catatan Refresh</div><div class="header-guide-desc">Pakai refresh saat data belum masuk, bonus belum berubah, atau transaksi gagal.</div></div></div></div>`;
}
function openHeaderGuideDetail() {
  modal(
    "Panduan Icon Header",
    `<div class="header-guide-modal-note">“${esc(headerGuideNoteText())}”</div>${headerGuideItems()}`,
    `<button class="btn primary" onclick="closeModal()">Tutup</button>`,
  );
}
function headerIconGuide() {
  return "";
}
function headerTopIcon(name) {
  const icons = {
    back: '<svg class="top-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>',
    member:
      '<svg class="top-svg" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h4"/><path d="M7 14h7"/><path d="M16.5 10.5h.01"/></svg>',
    lock: '<svg class="top-svg" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><path d="M12 15v2"/></svg>',
    unlock:
      '<svg class="top-svg" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-1.9"/><path d="M12 15v2"/></svg>',
    refresh:
      '<svg class="top-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 0 1-15.2 6.5"/><path d="M3 12A9 9 0 0 1 18.2 5.5"/><path d="M18 2v4h-4"/><path d="M6 22v-4h4"/></svg>',
    sun: '<svg class="top-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m4.9 19.1 1.4-1.4"/><path d="m17.7 6.3 1.4-1.4"/></svg>',
    moon: '<svg class="top-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A7.5 7.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>',
    neo: '<svg class="top-svg" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 16l3-8 2 8 3-8"/><path d="M7 12h10"/></svg>',
    logout:
      '<svg class="top-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M21 19V5a2 2 0 0 0-2-2h-6"/><path d="M13 21h6a2 2 0 0 0 2-2"/></svg>',
    remoteDisplay:
      '<svg class="top-svg" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 18v3"/></svg>',
    mousePad:
      '<svg class="top-svg" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="5"/><path d="M12 7v3"/></svg>',
    irTv:
      '<svg class="top-svg" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="5" width="10" height="16" rx="3"/><circle cx="12" cy="10" r="1"/><path d="M10 14h4"/><path d="M12 14v3"/><path d="M8.5 2.5a5 5 0 0 1 7 0"/></svg>',
    github:
      '<svg class="top-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12c0 4.42 2.87 8.17 6.84 9.5.5.09.66-.22.66-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02A9.58 9.58 0 0 1 12 6.8c.85.004 1.7.115 2.5.337 1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.16.58.67.48A10.01 10.01 0 0 0 22 12c0-5.52-4.48-10-10-10Z"/></svg>',
  };
  return icons[name] || "";
}
function headerTopAction(label, iconName, attrs = "", extraClass = "") {
  return `<button type="button" class="btn sm top-icon-btn ${extraClass}" ${attrs} aria-label="${esc(label)}" title="${esc(label)}">${headerTopIcon(iconName)}</button>`;
}
function headerTopLink(label, iconName, href, extraClass = "") {
  return `<a class="btn sm top-icon-btn ${extraClass}" href="${esc(href)}" target="_blank" rel="noopener" aria-label="${esc(label)}" title="${esc(label)}">${headerTopIcon(iconName)}</a>`;
}
headerTxStatus = function () {
  if (!state.user) return "";
  const free = isAttendanceFreeUser();
  const locked = isTrialUser()
    ? false
    : !!missedAttendanceLockForDate() ||
      isClosedToday() ||
      (!free && !todayAtt());
  const label = locked ? "Terkunci" : "Terbuka";
  return `<span class="trx-head-status ${locked ? "locked" : "open"}" aria-label="Status transaksi: ${esc(label)}" title="Status transaksi: ${esc(label)}"><span class="lock-ico">${headerTopIcon(locked ? "lock" : "unlock")}</span><span class="trx-head-label">${esc(label)}</span></span>`;
};
function getStaffHeaderWeatherFx() {
  const raw = String(staffStoreInfoState?.info?.bmkgKondisi || "").toLowerCase().trim();
  if (!raw) return { cls: "", html: "" };
  let kind = "";
  if (raw.includes("petir") || raw.includes("badai")) kind = "storm";
  else if (raw.includes("hujan") || raw.includes("gerimis")) kind = "rain";
  else if (raw.includes("awan") || raw.includes("mendung") || raw.includes("kabut")) kind = "cloudy";
  else if (raw.includes("cerah")) kind = "sunny";
  if (!kind) return { cls: "", html: "" };
  if (kind === "rain" || kind === "storm") {
    const drops = kind === "storm" ? 12 : 9;
    const spans = Array.from({ length: drops }, (_, i) => {
      const left = ((i * 83 + 7) % 94) + 3;
      const delay = ((i * 0.27) % 1.4).toFixed(2);
      const dur = (kind === "storm" ? 0.62 + (i % 3) * 0.12 : 0.88 + (i % 4) * 0.14).toFixed(2);
      return `<i style="left:${left}%;animation-delay:${delay}s;animation-duration:${dur}s"></i>`;
    }).join("");
    const flash = kind === "storm" ? `<b class="top-weather-flash"></b>` : "";
    return { cls: `top-wx top-wx-${kind}`, html: `<div class="top-weather-fx" aria-hidden="true">${flash}${spans}</div>` };
  }
  if (kind === "cloudy") {
    const cloudSvg = (cls) =>
      `<svg class="top-wx-cloud ${cls}" viewBox="0 0 88 38" fill="none" aria-hidden="true"><path d="M18 33h50a12 12 0 0 0 1-24A16 16 0 0 0 38 6a12 12 0 0 0-20 8 9.5 9.5 0 0 0 0 19Z" fill="currentColor"/></svg>`;
    return {
      cls: "top-wx top-wx-cloudy",
      html: `<div class="top-weather-fx" aria-hidden="true">${cloudSvg("c1")}${cloudSvg("c2")}</div>`,
    };
  }
  return {
    cls: "top-wx top-wx-sunny",
    html: `<div class="top-weather-fx" aria-hidden="true"><span class="top-wx-sun"></span></div>`,
  };
}
top = function (title, sub) {
  const back = canAppBack()
    ? `<button class="top-back-btn" onclick="appBack()" aria-label="Kembali" title="Kembali">${headerTopIcon("back")}</button>`
    : "";
  const remoteBtns = canUseSamdexRemote()
    ? `${headerTopAction("Remote Display (DeX/HP)", "remoteDisplay", 'onclick="openStaffRemoteSamsung()"', "top-remote")}${headerTopAction("Mouse HP STB", "mousePad", 'onclick="openStaffMousePad()"', "top-mouse")}${headerTopAction("Remote IR TV", "irTv", 'onclick="openStaffIrTvModal()"', "top-irtv")}`
    : "";
  const syncBtn = `<button type="button" class="btn sm top-icon-btn top-refresh top-sync sync-header-btn" aria-label="Sync data" title="Refresh (Tap: reload • Tahan: Pusat Sinkronisasi)">${headerTopIcon("refresh")}<span class="longpress-ring"></span></button>`;
  const wx = getStaffHeaderWeatherFx();
  return `<div class="top${wx.cls ? ` ${wx.cls}` : ""}">${wx.html}${back}<div class="brand"><div class="title">${esc(title)}</div><div class="sub">${esc(sub || state.user?.name || "Staff")}</div></div><div class="row top-actions">${remoteBtns}${syncBtn}${headerTopAction("Keluar", "logout", 'onclick="logout()"', "danger top-logout")}</div></div>`;
};
headerGuideItems = function () {
  return `<div class="header-guide-grid"><div class="header-guide-item"><span class="header-guide-ico">${headerTopIcon("refresh")}</span><div><div class="header-guide-title">Refresh</div><div class="header-guide-desc">Muat ulang data, sync pending, dan update bonus terbaru.</div></div></div><div class="header-guide-item"><span class="header-guide-ico">${headerTopIcon("logout")}</span><div><div class="header-guide-title">Keluar</div><div class="header-guide-desc">Logout dari akun staff di perangkat ini.</div></div></div><div class="header-guide-item"><span class="header-guide-ico">${headerTopIcon("refresh")}</span><div><div class="header-guide-title">Catatan Refresh</div><div class="header-guide-desc">Pakai refresh saat data belum masuk, bonus belum berubah, atau transaksi gagal.</div></div></div></div>`;
};
const PPOB_TABS = [
  { key: "pulsa", label: "Pulsa" },
  { key: "data", label: "Paket Data" },
  { key: "pln", label: "Token PLN" },
  { key: "emoney", label: "E-Money" }
];
const ZIDSTORE_TABS = [
  { key: "akrab", label: "XL/AXIS Akrab" },
  { key: "pulsa", label: "Pulsa" },
  { key: "data", label: "Paket Data" },
  { key: "emoney", label: "E-Money" },
  { key: "digital", label: "Game & Digital" },
  { key: "lainnya", label: "Lainnya" }
];
function normalizeStaffVisibleMenus(raw, tabs) {
  const out = {};
  tabs.forEach(t => {
    out[t.key] = !(raw && typeof raw === "object" && raw[t.key] === false);
  });
  return out;
}
function readCachedVisibleMenus(storageKey, tabs) {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (raw && typeof raw === "object") return normalizeStaffVisibleMenus(raw, tabs);
  } catch (e) {}
  return normalizeStaffVisibleMenus(null, tabs);
}
const digitalVisibleMenusState = {
  ppob: readCachedVisibleMenus("rocky_ppob_visible_menus_v1", PPOB_TABS),
  zidstore: readCachedVisibleMenus("rocky_zidstore_visible_menus_v1", ZIDSTORE_TABS)
};
function getVisiblePpobTabs() {
  const map = (typeof ppobState !== "undefined" && ppobState?.visibleMenus) || digitalVisibleMenusState.ppob;
  return PPOB_TABS.filter(t => map[t.key] !== false);
}
function getVisibleZidStoreTabs() {
  const map = (typeof zidState !== "undefined" && zidState?.visibleMenus) || digitalVisibleMenusState.zidstore;
  return ZIDSTORE_TABS.filter(t => map[t.key] !== false);
}
function canShowDigiflazzMenu() {
  return hasDigiflazzAccess() && getVisiblePpobTabs().length > 0;
}
function canShowZidStoreMenu() {
  return hasZidStoreAccess() && getVisibleZidStoreTabs().length > 0;
}
function getPpobVisibleMenuLabel() {
  const list = getVisiblePpobTabs();
  return list.length ? list.map(t => t.label).join(", ") : "Semua menu dinonaktifkan Admin";
}
function getZidStoreVisibleMenuLabel(akrabCount = 0) {
  const list = getVisibleZidStoreTabs();
  if (!list.length) return "Semua menu dinonaktifkan Admin";
  return list.map(t => (t.key === "akrab" && akrabCount > 0 ? `${t.label} (${akrabCount} paket ready)` : t.label)).join(", ");
}
function getCombinedDigitalMenuLabel() {
  const parts = [];
  if (canShowDigiflazzMenu()) parts.push(getPpobVisibleMenuLabel());
  if (canShowZidStoreMenu()) parts.push(...getVisibleZidStoreTabs().map(t => t.label));
  const unique = [...new Set(parts.join(", ").split(", ").filter(Boolean))];
  return unique.length ? unique.join(", ") : "Semua menu dinonaktifkan Admin";
}
function ensureValidPpobTab() {
  if (typeof ppobState === "undefined") return;
  const visible = getVisiblePpobTabs();
  if (!visible.length || visible.some(t => t.key === ppobState.tab)) return;
  const nextTab = visible[0].key;
  ppobState.tab = nextTab;
  ppobState.search = "";
  if (nextTab === "pln") ppobState.brand = "PLN";
  else if (nextTab === "emoney") ppobState.brand = "";
  else ppobState.brand = detectPhoneBrand(ppobState.customerNo) || "";
}
function ensureValidZidStoreTab() {
  if (typeof zidState === "undefined") return;
  const visible = getVisibleZidStoreTabs();
  if (!visible.length || visible.some(t => t.key === zidState.tab)) return;
  const nextTab = visible[0].key;
  zidState.tab = nextTab;
  zidState.search = "";
  if (nextTab === "emoney") zidState.brand = "";
  else if (nextTab === "akrab") zidState.brand = "XL / AXIS";
  else if (nextTab === "digital" || nextTab === "lainnya") zidState.brand = "";
  else zidState.brand = detectPhoneBrand(zidState.customerNo) || "";
}
function showStaffAbsenFab() {
  return (
    !!state.user &&
    state.page === "home" &&
    !isAttendanceFreeUser() &&
    !todayAtt() &&
    !isClosedToday() &&
    !missedAttendanceLockForDate()
  );
}
function setFabSlot(el, slot) {
  if (!el) return;
  el.classList.remove("fab-pos-1", "fab-pos-2", "fab-pos-3", "fab-pos-4");
  if (slot >= 1 && slot <= 4) el.classList.add("fab-pos-" + slot);
}
function hasInstantOrderAccess() {
  return Boolean(
    state.user &&
    (state.user.instantOrderAccess === true || String(state.user.role || "").toLowerCase() === "admin"),
  );
}
function nav() {
  const n = $("nav"),
    f = $("fab"),
    af = $("absenFab"),
    pf = $("ppobFab"),
    iof = $("instantOrderFab"),
    nQris = $("nav-qris"),
    nRamadhanSetor = $("nav-ramadhan-setor"),
    nHome = $("nav-home");

  if (!state.user) {
    n.style.display = "none";
    if (f) f.style.display = "none";
    if (af) af.style.display = "none";
    if (pf) pf.style.display = "none";
    if (iof) iof.style.display = "none";
    if (nRamadhanSetor) nRamadhanSetor.style.display = "none";
    return;
  }
  n.style.display = "flex";

  const isFast = typeof hasFastOrRamadhanAccess === "function"
    ? hasFastOrRamadhanAccess()
    : (state.user?.ramadhanAccess === true || state.user?.fastCashierAccess === true);
  const showPpobAccess = canShowDigiflazzMenu() || canShowZidStoreMenu();
  const isHomeLike = state.page === "home" || state.page === "fast_cashier" || state.page === "ramadhan_cashier";

  const showPlus = !isFast && state.page === "home" && !missedAttendanceLockForDate();
  const showPpobFab = false;
  const showInstantFab = hasInstantOrderAccess() && state.page === "home";
  const showAbsen = !isFast && showStaffAbsenFab();

  const isRamadhanUser = typeof hasRamadhanAccess === "function"
    ? hasRamadhanAccess()
    : (String(state.user?.role || "staff").toLowerCase() === "staff" && state.user?.ramadhanAccess === true);
  const canUseQris = typeof hasStaffQrisAccess === "function" ? hasStaffQrisAccess() : (state.user?.qrisAccess === true && !isRamadhanUser);
  if (nQris) nQris.style.display = canUseQris ? "flex" : "none";
  if (nRamadhanSetor) {
    nRamadhanSetor.style.display = isRamadhanUser ? "flex" : "none";
    if (isRamadhanUser && typeof syncRamadhanNavSetorButton === "function") {
      syncRamadhanNavSetorButton();
    }
  }
  if (nHome) {
    const span = nHome.querySelector("span");
    if (span) span.textContent = isFast ? "Kasir" : "Home";
  }

  let slot = 1;
  if (f) {
    f.style.display = showPlus ? "flex" : "none";
    setFabSlot(f, showPlus ? slot++ : 0);
  }
  if (pf) {
    pf.style.display = showPpobFab ? "flex" : "none";
    setFabSlot(pf, showPpobFab ? slot++ : 0);
  }
  if (iof) {
    iof.style.display = showInstantFab ? "flex" : "none";
    setFabSlot(iof, showInstantFab ? slot++ : 0);
  }
  if (af) {
    af.style.display = showAbsen ? "flex" : "none";
    setFabSlot(af, showAbsen ? slot++ : 0);
  }

  document
    .querySelectorAll(".nav button")
    .forEach((b) => b.classList.remove("active"));
  if (state.page === "history") {
    $("nav-history")?.classList.add("active");
  } else if (state.page !== "ppob_hub" && state.page !== "ppob" && state.page !== "zidstore" && state.page !== "instant_order") {
    $("nav-home")?.classList.add("active");
  }
}
function renderLogin() {
  try { document.body.classList.remove("is-ramadhan-user"); } catch {}
  nav();
  if (typeof updateStaffApkVersionCornerBadge === "function") updateStaffApkVersionCornerBadge();
  if (typeof checkPendingNativeGeoLocation === "function") {
    setTimeout(() => checkPendingNativeGeoLocation(), 250);
  }
  const wavePath = "M0,0 L390,0 L390,30 C376,20 356,22 344,44 C332,68 310,82 288,74 C266,66 260,34 242,30 C222,26 216,58 194,54 C174,50 166,22 146,28 C126,34 126,76 102,78 C78,80 68,42 46,38 C26,34 14,50 0,46 Z";
  page.innerHTML = `<div class="login login-modern login-wave">
    <div class="wave-shell">
      <div class="wave-hero">
        <div class="wave-hero-inner">
          <h1 class="wave-title">Sign In</h1>
        </div>
        <svg class="wave-svg" viewBox="0 0 390 92" preserveAspectRatio="none" aria-hidden="true">
          <path fill="currentColor" opacity="0.1" transform="translate(0,6)" d="${wavePath}"/>
          <path fill="currentColor" d="${wavePath}"/>
        </svg>
      </div>
      <div class="wave-body">
        <h2 class="wave-welcome">Welcome Back!</h2>
        <div class="wave-sub">Rocky Hijab &middot; Kasir Staff</div>
        <div class="login-form wave-form">
          <label class="login-input-wrap wave-field" for="lu">
            <svg class="login-input-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>
            <input id="lu" autocomplete="username" placeholder="Username Staff" onkeydown="if(event.key==='Enter'){event.preventDefault();document.getElementById('lp')?.focus();}">
          </label>
          <label class="login-input-wrap wave-field" for="lp">
            <svg class="login-input-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>
            <input id="lp" type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code" placeholder="PIN" onkeydown="if(event.key==='Enter'){event.preventDefault();login();}">
            <button type="button" class="wave-eye" aria-label="Lihat PIN" onclick="const i=document.getElementById('lp');if(!i)return;const s=i.type==='password';i.type=s?'text':'password';this.setAttribute('aria-label',s?'Sembunyikan PIN':'Lihat PIN');this.classList.toggle('is-open',s);">
              <svg class="eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.58 10.58a2 2 0 1 0 2.83 2.83"/><path d="M9.88 4.24A10.9 10.9 0 0 1 12 4c5 0 9.27 3.11 11 8-1 2.74-2.8 4.94-5.13 6.26"/><path d="M6.61 6.61A13.5 13.5 0 0 0 1 12c1.73 4.89 6 8 11 8 1.54 0 3-.3 4.35-.84"/><line x1="2" y1="2" x2="22" y2="22"/></svg>
              <svg class="eye-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </label>
          <button type="button" class="login-submit-btn wave-submit" onclick="login()">Masuk</button>
          <div class="login-note wave-note">Login menggunakan username &amp; PIN masing-masing</div>
        </div>
      </div>
    </div>
  </div>`;
  const raf = window.requestAnimationFrame || ((fn) => setTimeout(fn, 16));
  raf(dismissNativeSplash);
}
let androidStaffSessionSignature = "";
function syncAndroidStaffSession() {
  if (!state.user) return;
  try {
    const username = key(state.user.username),
      actualRole = String(state.user.role || "staff"),
      dailyMode = isDaily();
    const staffName = String(state.user.name || state.user.username || "");
    const payload = {
      username,
      user: username,
      staff: username,
      targetUsername: username,
      name: staffName,
      role: actualRole,
      userRole: actualRole,
      actualRole,
      bonusGroup: dailyMode ? "harian" : "staff",
      daily: dailyMode,
      isDaily: dailyMode,
      actualDaily: dailyMode,
      dailyMode,
      mode: dailyMode ? "harian" : "staff",
      notificationAudience: "staff",
      canReceiveStaffNotifications: true,
    };
    const signature = JSON.stringify(payload);
    if (signature === androidStaffSessionSignature) return;
    androidStaffSessionSignature = signature;
    const bridges = [window.AndroidStaff, window.Android].filter(Boolean),
      seen = [];
    bridges.forEach((bridge) => {
      if (seen.includes(bridge)) return;
      seen.push(bridge);
      if (typeof bridge.setStaffSession === "function")
        bridge.setStaffSession(signature);
      if (typeof bridge.registerStaffSession === "function")
        bridge.registerStaffSession(signature);
      if (typeof bridge.setStaffUser === "function") {
        try {
          bridge.setStaffUser(username, staffName, actualRole);
        } catch (e) {
          try {
            bridge.setStaffUser(username);
          } catch (err) {}
        }
      }
    });
  } catch (e) {}
}
function clearAndroidStaffSession() {
  androidStaffSessionSignature = "";
  try {
    const bridges = [window.AndroidStaff, window.Android].filter(Boolean),
      seen = [];
    bridges.forEach((bridge) => {
      if (seen.includes(bridge)) return;
      seen.push(bridge);
      if (typeof bridge.clearStaffSession === "function")
        bridge.clearStaffSession();
      if (typeof bridge.clearStaffUser === "function") bridge.clearStaffUser();
    });
  } catch (e) {}
}
function renderNow() {
  if (!state.user) return renderLogin();
  try {
    document.body.classList.toggle(
      "is-ramadhan-user",
      Boolean(typeof hasRamadhanAccess === "function" && hasRamadhanAccess()),
    );
  } catch {}
  syncAndroidStaffSession();
  if (typeof syncStaffPublicIpToDb === "function") syncStaffPublicIpToDb(false);
  nav();
  if (typeof updateStaffApkVersionCornerBadge === "function") updateStaffApkVersionCornerBadge();
  if (typeof checkPendingNativeGeoLocation === "function") {
    setTimeout(() => checkPendingNativeGeoLocation(), 250);
  }
  if (state.page === "history") {
    // Reset cache kemarin jika sudah ganti hari
    if (state.staffDrawerYesterday && state.staffDrawerYesterday.dk && state.staffDrawerYesterday.dk !== yesterdayKey()) {
      state.staffDrawerYesterday = { dws: null, txList: null, loaded: false };
    }
    return history();
  }
  if (state.page === "unlock") return renderUnlockPage();
  if (state.page === "ppob_hub") {
    if (!hasDigiflazzAccess() && !hasZidStoreAccess()) {
      toast("Anda tidak memiliki izin transaksi PPOB dari Admin!");
      return go("home");
    }
    return renderPpobHub();
  }
  if (state.page === "ppob") {
    if (!hasDigiflazzAccess()) {
      toast("Anda tidak memiliki izin transaksi PPOB dari Admin!");
      return go("home");
    }
    return renderPpob();
  }
  if (state.page === "zidstore") {
    if (!hasZidStoreAccess()) {
      toast("Anda tidak memiliki izin transaksi ZidStore dari Admin!");
      return go("home");
    }
    return renderZidStore();
  }
  if (state.page === "instant_order") {
    if (!hasInstantOrderAccess()) {
      toast("Anda tidak memiliki izin Order Instan dari Admin!");
      return go("home");
    }
    return renderStaffInstantOrderPage();
  }

  // HANYA staff Mode Staff yang diberi akses Mode Ramadhan / Kasir Cepat oleh admin yang masuk ke kasir cepat:
  if (typeof hasRamadhanAccess === "function" && hasRamadhanAccess() && typeof renderRamadhanCashier === "function") {
    return renderRamadhanCashier();
  }
  if (state.user?.fastCashierAccess === true) {
    return renderFastCashier();
  }

  // Staff tanpa akses Kasir Cepat TETAP di tampilan standar (Home Dashboard & Katalog normal):
  return home();
}
let renderFrame = 0;
function render() {
  if (renderFrame) return;
  const schedule = window.requestAnimationFrame || ((fn) => setTimeout(fn, 16));
  renderFrame = schedule(() => {
    renderFrame = 0;
    renderNow();
  });
}
async function getQueryDocs(makePrimary, makeFallback) {
  try {
    return await getDocs(makePrimary());
  } catch (e) {
    console.warn("primary query fallback", e?.code || e);
    return await getDocs(makeFallback());
  }
}
function clearStaffRealtime() {
  staffRealtimeUnsubs.forEach((fn) => {
    try {
      if (typeof fn === "function") fn();
    } catch (e) {
      console.warn("unsub realtime gagal", e);
    }
  });
  staffRealtimeUnsubs = [];
  staffRealtimeStartedFor = "";
}
function replaceScopedRows(listName, rows, matchFn) {
  const keep = (state.data[listName] || []).filter((x) => !matchFn(x));
  state.data[listName] = sortDesc([...keep, ...(rows || [])]);
}
function mergeRowsById(...lists) {
  const map = new Map();
  lists.flat().forEach((x) => {
    if (x && x.id)
      map.set(String(x.id), { ...(map.get(String(x.id)) || {}), ...x });
  });
  return sortDesc([...map.values()]);
}
function mergeScopedRows(listName, rows) {
  const map = new Map();
  (state.data[listName] || []).forEach((x) => {
    if (x && x.id) map.set(String(x.id), x);
  });
  (rows || []).forEach((x) => {
    if (x && x.id)
      map.set(String(x.id), { ...(map.get(String(x.id)) || {}), ...x });
  });
  state.data[listName] = sortDesc([...map.values()]);
}
function handleRealtimeError(label, err) {
  console.warn(label + " realtime gagal", err?.code || err?.message || err);
  if (label === "Ops Access" || label === "User" || label === "Remote Samsung") return;
  state.syncError =
    label + " realtime gagal. Pakai tombol refresh jika data belum masuk.";
  render();
}
function startStaffRealtime() {
  if (!state.user) return;
  const u = key(state.user.username),
    d = todayKey(),
    realtimeKey = u + "_" + d;
  if (staffRealtimeStartedFor === realtimeKey && staffRealtimeUnsubs.length)
    return;
  clearStaffRealtime();
  staffRealtimeStartedFor = realtimeKey;

  staffRealtimeUnsubs.push(
    onSnapshot(
      doc(db, "closings", STAFF_APK_RELEASE_DOC_ID),
      (snap) => {
        if (snap && snap.exists()) {
          applyStaffApkReleaseData(snap.data() || null, { openPrompt: true });
        }
      },
      () => {},
    ),
  );

  const txQ = query(
    collection(db, "transactions"),
    where("user", "==", u),
    where("dateKey", "==", d),
    limit(LIMITS.txToday),
  );
  staffRealtimeUnsubs.push(
    onSnapshot(
      txQ,
      (snap) => {
        const rows = sortDesc(
          snap.docs.map((x) => ({ id: x.id, ...x.data() })),
        );
        // Jangan hapus riwayat lokal hanya karena polling Supabase kebetulan membawa hasil parsial.
        // Server tetap jadi sumber update: row dengan id sama akan dioverwrite, row deleted akan tersaring oleh liveTx().
        mergeScopedRows("tx", rows);
        if (typeof checkRamadhanSettledFromTxRows === "function") {
          checkRamadhanSettledFromTxRows(rows);
        }
        applyPendingToState();
        state.lastSyncMs = Date.now();
        state.syncError = "";
        render();
      },
      (err) => handleRealtimeError("Transaksi hari ini", err),
    ),
  );

  const dwQ = query(
    collection(db, "drawer_withdrawals"),
    where("dateKey", "==", d)
  );
  staffRealtimeUnsubs.push(
    onSnapshot(
      dwQ,
      (snap) => {
        state.data.drawerWithdrawals = snap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })).sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
        if (typeof debouncedRender === 'function') debouncedRender(); else render();
      },
      (err) => handleRealtimeError("Tarik Uang Laci", err),
    ),
  );

  const attQ = query(
    collection(db, "attendance"),
    where("user", "==", u),
    where("dateKey", "==", d),
    limit(10),
  );
  staffRealtimeUnsubs.push(
    onSnapshot(
      attQ,
      (snap) => {
        const rows = snap.docs.map((x) => ({ id: x.id, ...x.data() }));
        replaceScopedRows(
          "att",
          rows,
          (t) => key(t.user) === u && attDate(t) === d,
        );
        state.data.att = dedupeAttendanceRows(state.data.att);
        render();
      },
      (err) => handleRealtimeError("Absen hari ini", err),
    ),
  );

  const manualQ = query(
    collection(db, "manualBonuses"),
    where("user", "==", u),
    where("dateKey", "==", d),
    limit(LIMITS.manualToday),
  );
  staffRealtimeUnsubs.push(
    onSnapshot(
      manualQ,
      (snap) => {
        const rows = sortDesc(
          snap.docs
            .map((x) => ({ ...(x.data() || {}), id: x.id, docId: x.id }))
            .filter((b) => !deleted(b)),
        );
        replaceScopedRows(
          "manual",
          rows,
          (t) => key(t.user) === u && manualBonusDate(t) === d,
        );
        render();
        notifyNewManualBonuses();
        notifyNewBonusWithdrawals();
      },
      (err) => handleRealtimeError("Bonus manual hari ini", err),
    ),
  );

  const prevD = previousDateKey(d);
  if (prevD !== d) {
    const prevAttQ = query(
      collection(db, "attendance"),
      where("user", "==", u),
      where("dateKey", "==", prevD),
      limit(10),
    );
    staffRealtimeUnsubs.push(
      onSnapshot(
        prevAttQ,
        (snap) => {
          const rows = snap.docs.map((x) => ({ id: x.id, ...x.data() }));
          replaceScopedRows(
            "att",
            rows,
            (t) => key(t.user) === u && attDate(t) === prevD,
          );
          state.data.att = dedupeAttendanceRows(state.data.att);
          render();
        },
        (err) => handleRealtimeError("Absen kemarin", err),
      ),
    );
  }

  const unlockQ = query(
    collection(db, STAFF_UNLOCK_TABLE),
    where("requestKind", "==", "unlock"),
    where("user", "==", u),
    limit(LIMITS.unlockRequests),
  );
  staffRealtimeUnsubs.push(
    onSnapshot(
      unlockQ,
      (snap) => {
        const rows = sortDesc(
          snap.docs
            .map((x) => ({ ...(x.data() || {}), id: x.id, docId: x.id }))
            .filter((r) => isFeatureUnlockRequest(r) && !deleted(r)),
        );
        replaceScopedRows(
          "unlockRequests",
          rows,
          (t) => isFeatureUnlockRequest(t) && key(t.user) === u,
        );
        render();
      },
      (err) => handleRealtimeError("Buka fitur", err),
    ),
  );

  const closingQ = query(
    collection(db, "closings"),
    where("dateKey", "==", d),
    limit(LIMITS.closingsToday),
  );
  staffRealtimeUnsubs.push(
    onSnapshot(
      closingQ,
      (snap) => {
        const rows = snap.docs
          .map((x) => ({ id: x.id, ...x.data() }))
          .filter(isRealClosingDoc);
        replaceScopedRows(
          "closings",
          rows,
          (t) => String(t.dateKey || "") === d,
        );
        render();
      },
      (err) => handleRealtimeError("Closing hari ini", err),
    ),
  );

  staffRealtimeUnsubs.push(
    onSnapshot(
      doc(db, "closings", pendingStaffQrisCloudDocId(u)),
      (snap) => {
        if (snap.exists()) {
          applyCloudPendingStaffQrisData(snap.data() || {});
        }
      },
      (err) =>
        console.warn(
          "Pending QRIS realtime gagal",
          err?.code || err?.message || err,
        ),
    ),
  );

  staffRealtimeUnsubs.push(
    onSnapshot(
      doc(db, "closings", "__bonus_settings"),
      async (snap) => {
        if (snap.exists()) {
          state.data.bonus = normalizeBonusSettings(snap.data() || {});
          // Sinkronisasi realtime jika admin ACC / tolak / hapus penarikan bonus laci
          if (window.loadAdminTransactions) await window.loadAdminTransactions().catch(() => {});
          try {
            const u = key(state.user?.username), d = todayKey();
            if (u && d) {
              const freshManual = await getDocs(
                query(
                  collection(db, "manualBonuses"),
                  where("user", "==", u),
                  where("dateKey", "==", d),
                  limit(LIMITS.manualToday || 80)
                )
              );
              const freshRows = sortDesc(
                freshManual.docs
                  .map(x => ({ ...(x.data() || {}), id: x.id, docId: x.id }))
                  .filter(b => !deleted(b) && b.status !== 'deleted' && b.status !== 'canceled')
              );
              replaceScopedRows("manual", freshRows, t => key(t.user) === u && manualBonusDate(t) === d);
            }
          } catch(eM) {}
          if (typeof debouncedRender === "function") debouncedRender();
          else render();
        }
      },
      (err) =>
        console.warn(
          "Bonus settings realtime gagal",
          err?.code || err?.message || err,
        ),
    ),
  );

  const targetTxQ = query(
    collection(db, "transactions"),
    where("dateKey", "==", d),
    limit(LIMITS.targetTxToday),
  );
  staffRealtimeUnsubs.push(
    onSnapshot(
      targetTxQ,
      (snap) => {
        state.data.targetTx = sortDesc(
          snap.docs.map((x) => ({ id: x.id, ...x.data() })),
        );
        syncDailyTargetState();
        render();
        notifyTargetReachedInApp();
        scheduleDailyTargetCheck();
      },
      (err) =>
        console.warn(
          "Target omzet transaksi realtime gagal",
          err?.code || err?.message || err,
        ),
    ),
  );

  const targetAttQ = query(
    collection(db, "attendance"),
    where("dateKey", "==", d),
    limit(LIMITS.targetAttToday),
  );
  staffRealtimeUnsubs.push(
    onSnapshot(
      targetAttQ,
      (snap) => {
        state.data.targetAtt = dedupeAttendanceRows(
          snap.docs.map((x) => ({ id: x.id, ...x.data() })),
        );
        syncDailyTargetState();
        render();
        notifyTargetReachedInApp();
        scheduleDailyTargetCheck();
      },
      (err) =>
        console.warn(
          "Target omzet absen realtime gagal",
          err?.code || err?.message || err,
        ),
    ),
  );

  const targetUsersQ = query(
    collection(db, "users"),
    limit(LIMITS.targetUsers),
  );
  staffRealtimeUnsubs.push(
    onSnapshot(
      targetUsersQ,
      (snap) => {
        state.data.targetUsers = snap.docs.map((x) => ({
          id: x.id,
          username: key((x.data() || {}).username || x.id),
          ...x.data(),
        }));
        syncDailyTargetState();
        render();
        notifyTargetReachedInApp();
        scheduleDailyTargetCheck();
      },
      (err) =>
        console.warn(
          "Target omzet user realtime gagal",
          err?.code || err?.message || err,
        ),
    ),
  );

  staffRealtimeUnsubs.push(
    onSnapshot(
      doc(db, DAILY_TARGETS_TABLE, targetDailyDocId(d)),
      (snap) => {
        if (snap.exists()) syncDailyTargetState(snap.data() || {});
        render();
        notifyTargetReachedInApp();
      },
      (err) =>
        console.warn(
          "Status target harian realtime gagal",
          err?.code || err?.message || err,
        ),
    ),
  );

  staffRealtimeUnsubs.push(
    onSnapshot(
      doc(db, TARGET_NOTIFICATIONS_TABLE, targetNotificationDocId(d)),
      (snap) => {
        state.data.targetNotification = snap.exists()
          ? { id: snap.id, ...(snap.data() || {}) }
          : null;
        notifyTargetReachedInApp();
        render();
      },
      (err) =>
        console.warn(
          "Notifikasi target harian realtime gagal",
          err?.code || err?.message || err,
        ),
    ),
  );

  staffRealtimeUnsubs.push(
    onSnapshot(
      query(collection(db, TARGET_SETTINGS_TABLE), limit(1000)),
      (snap) => {
        const rows = snap.docs.map((x) => ({ id: x.id, ...x.data() }));
        const picked = pickDailyTargetSettings(rows, d);
        if (picked) state.data.targetSettings = picked;
        syncDailyTargetState();
        render();
        scheduleDailyTargetCheck();
      },
      (err) =>
        console.warn(
          "Setting target harian realtime gagal",
          err?.code || err?.message || err,
        ),
    ),
  );

  staffRealtimeUnsubs.push(
    onSnapshot(
      doc(db, "closings", "__bonus_settings"),
      (snap) => {
        state.data.bonus = snap.exists()
          ? normalizeBonusSettings(snap.data())
          : normalizeBonusSettings(DEFAULT_BONUS);
        render();
      },
      (err) => handleRealtimeError("Setting bonus", err),
    ),
  );

  staffRealtimeUnsubs.push(
    onSnapshot(
      doc(db, "closings", HEADER_GUIDE_NOTE_DOC_ID),
      (snap) => {
        state.data.headerGuideNote =
          snap && snap.exists()
            ? String((snap.data() || {}).note || DEFAULT_HEADER_GUIDE_NOTE)
            : DEFAULT_HEADER_GUIDE_NOTE;
        render();
      },
      (err) => handleRealtimeError("Catatan panduan", err),
    ),
  );

  staffRealtimeUnsubs.push(
    onSnapshot(
      doc(db, "closings", STAFF_DAILY_NOTE_DOC_ID),
      (snap) => {
        state.data.staffDailyNote =
          snap && snap.exists()
            ? {
                note: DEFAULT_STAFF_DAILY_NOTE,
                enabled: true,
                ...(snap.data() || {}),
              }
            : {
                note: DEFAULT_STAFF_DAILY_NOTE,
                enabled: true,
                updatedAtMs: 0,
                updatedByName: "",
              };
        render();
      },
      (err) => handleRealtimeError("Catatan staff", err),
    ),
  );

  staffRealtimeUnsubs.push(
    onSnapshot(
      doc(db, "closings", RECEIPT_TEXT_DOC_ID),
      (snap) => {
        state.data.receiptSettings =
          snap && snap.exists()
            ? normalizeReceiptSettings({ ...(snap.data() || {}) })
            : normalizeReceiptSettings(DEFAULT_RECEIPT_TEXT_SETTINGS);
      },
      (err) => handleRealtimeError("Setting struk", err),
    ),
  );

  staffRealtimeUnsubs.push(
    onSnapshot(
      doc(db, "closings", "__ppob_balance"),
      (snap) => {
        if (typeof applyPpobBalanceDoc === "function") applyPpobBalanceDoc("digiflazz", snap);
      },
      (err) => handleRealtimeError("Saldo Digiflazz", err),
    ),
  );

  staffRealtimeUnsubs.push(
    onSnapshot(
      doc(db, "closings", "__zidstore_balance"),
      (snap) => {
        if (typeof applyPpobBalanceDoc === "function") applyPpobBalanceDoc("zidstore", snap);
      },
      (err) => handleRealtimeError("Saldo ZidStore", err),
    ),
  );

  staffRealtimeUnsubs.push(
    onSnapshot(
      doc(db, "closings", "__ppob_settings"),
      (snap) => {
        if (typeof applyPpobSettingsDoc === "function") {
          const data = snap && snap.exists && snap.exists() ? (snap.data() || {}) : {};
          const changed = applyPpobSettingsDoc(data);
          if (changed && ["ppob", "ppob_hub", "home", "fast_cashier", "ramadhan_cashier"].includes(state.page)) {
            if (state.page === "ppob" && typeof renderPpob === "function") renderPpob({ skipFetch: true });
            else debouncedRender();
          }
        }
      },
      (err) => handleRealtimeError("Setting PPOB", err),
    ),
  );

  staffRealtimeUnsubs.push(
    onSnapshot(
      doc(db, "closings", "__zidstore_settings"),
      (snap) => {
        if (typeof applyZidStoreSettingsDoc === "function") {
          const data = snap && snap.exists && snap.exists() ? (snap.data() || {}) : {};
          const changed = applyZidStoreSettingsDoc(data);
          if (changed && ["zidstore", "ppob_hub", "home", "fast_cashier", "ramadhan_cashier"].includes(state.page)) {
            if (state.page === "zidstore" && typeof renderZidStore === "function") renderZidStore({ skipFetch: true });
            else debouncedRender();
          }
        }
      },
      (err) => handleRealtimeError("Setting ZidStore", err),
    ),
  );

  staffRealtimeUnsubs.push(
    onSnapshot(
      doc(db, "ops_access", `ops_access_${u}`),
      (snap) => {
        const wasGranted = !!state.data.opsAccess;
        const data = snap && snap.exists() ? snap.data() : null;
        state.data.opsAccess = (data && data.granted === true) ? data : null;
        if (state.data.opsAccess && !wasGranted) {
          if (window.loadAdminTransactions) window.loadAdminTransactions();
          
          if (!window._adminTxChannel) {
            window._adminTxChannel = cashDrawerClient
              .channel('admin_tx_realtime')
              .on("postgres_changes", { event: "*", schema: "public", table: "transactions" }, () => {
                if (window.loadAdminTransactions) window.loadAdminTransactions();
              })
              .subscribe();
            
            staffRealtimeUnsubs.push(() => {
              if (window._adminTxChannel) {
                cashDrawerClient.removeChannel(window._adminTxChannel).catch(() => {});
                window._adminTxChannel = null;
              }
            });
          }
        } else if (!state.data.opsAccess && wasGranted) {
          if (window._adminTxChannel) {
            cashDrawerClient.removeChannel(window._adminTxChannel).catch(() => {});
            window._adminTxChannel = null;
          }
        }
        debouncedRender();
      },
      (err) => handleRealtimeError("Ops Access", err)
    )
  );

  staffRealtimeUnsubs.push(
    onSnapshot(
      doc(db, "closings", "__samdex_remote_settings"),
      (snap) => {
        const data = snap && snap.exists() ? (snap.data() || {}) : {};
        applySamdexRemoteSettingsDoc(data, u);
        debouncedRender();
      },
      (err) => handleRealtimeError("Remote Samsung", err),
    ),
  );

  staffRealtimeUnsubs.push(
    onSnapshot(
      doc(db, "users", u),
      (snap) => {
        if (!snap.exists()) {
          clearSessionAndRender("Akun sudah tidak valid");
          return;
        }
        const raw = snap.data() || {},
          fresh = { id: snap.id, username: raw.username || snap.id, ...raw };
        if (isAdmin(fresh) || fresh.active === false || deleted(fresh)) {
          clearSessionAndRender("Akun sudah nonaktif / tidak valid");
          return;
        }
        const deviceInvalidReason = isDeviceSessionInvalid(fresh);
        if (deviceInvalidReason) {
          clearSessionAndRender(deviceInvalidReason);
          return;
        }
        state.user = {
          ...state.user,
          qrisAccess: fresh.qrisAccess === true,
          fastCashierAccess: fresh.fastCashierAccess === true,
          ramadhanAccess: fresh.ramadhanAccess === true,
          ppobAccess: fresh.ppobAccess === true,
          zidstoreAccess: fresh.zidstoreAccess === true,
          instantOrderAccess: fresh.instantOrderAccess === true,
          transactionBonusRate: hasBonusValue(fresh.transactionBonusRate)
            ? Number(fresh.transactionBonusRate)
            : null,
          transactionBonusPercent: hasBonusValue(fresh.transactionBonusPercent)
            ? Number(fresh.transactionBonusPercent)
            : null,

          closingBonusPerMinute: isDailyUser(fresh)
            ? 0
            : hasBonusValue(fresh.closingBonusPerMinute)
              ? Number(fresh.closingBonusPerMinute)
              : null,
          dailyBonusRate: hasBonusValue(fresh.dailyBonusRate)
            ? Number(fresh.dailyBonusRate)
            : null,
          dailyBonusPercent: hasBonusValue(fresh.dailyBonusPercent)
            ? Number(fresh.dailyBonusPercent)
            : null,
          active: fresh.active !== false,
          deviceId: isDeviceFreeUser(fresh)
            ? ""
            : String(fresh.deviceId || state.user?.deviceId || ""),
          deviceResetAtMs: Number(
            fresh.deviceResetAtMs || state.user?.deviceResetAtMs || 0,
          ),
          ...trialSessionFields(fresh),
        };
        debouncedRender();
      },
      (err) => handleRealtimeError("User", err),
    ),
  );

  if (!window._staffReserveChannel) {
    window._staffReserveChannel = supabase
      .channel('staff_change_reserve_rt')
      .on("postgres_changes", { event: "*", schema: "public", table: "staff_change_reserve", filter: "date_key=eq." + d }, () => {
        if (typeof loadStaffChangeReserve === 'function') {
          loadStaffChangeReserve().then(() => {
            if (typeof render === 'function') render();
          }).catch(err => {
            console.warn("Gagal realtime loadStaffChangeReserve", err);
          });
        }
      })
      .subscribe();
      
    staffRealtimeUnsubs.push(() => {
      if (window._staffReserveChannel) {
        supabase.removeChannel(window._staffReserveChannel).catch(() => {});
        window._staffReserveChannel = null;
      }
    });
  }
}
async function loadStaffData(opts = {}) {
  if (!state.user) return;
  const u = key(state.user.username),
    silent = opts.silent === true,
    d = todayKey(),
    prevD = previousDateKey(d),
    m = monthKey(),
    monthStart = monthStartKey(m),
    monthEnd = monthEndKey(m);
  const cashDrawerLoad = loadCashDrawerStatus(d);
  const drawerWithdrawalLoad = loadDrawerWithdrawals(d);
  const dailyTargetLoad = loadDailyTargetData({ apply: false }).catch(() => null);
  const reserveLoad =
    typeof loadStaffChangeReserve === "function"
      ? loadStaffChangeReserve().catch(() => null)
      : Promise.resolve(null);
  if (!silent) showLoad(true);
  try {
    // FASE 1 (wajib, bikin app kebuka cepat): cuma query yang sudah difilter
    // pakai index dateKey/monthKey bulan berjalan. Query "susulan" (legacy/tanpa
    // filter tanggal) dipindah ke loadStaffDataSupplemental() dan jalan di
    // belakang layar SETELAH layar utama tampil, supaya tidak ikut menahan buka app.
    // PENTING: tidak ada data yang dihilangkan, cuma urutan ambilnya diatur ulang.
    const [
      tx,
      att,
      prevAtt,
      manual,
      manualMonth,
      unlockReq,
      bs,
      userSnap,
      guideNoteSnap,
      staffDailyNoteSnap,
      receiptTextSnap,
      allClosingsSnap,
    ] = await Promise.all([
      getQueryDocs(
        () =>
          query(
            collection(db, "transactions"),
            where("user", "==", u),
            where("dateKey", ">=", monthStart),
            where("dateKey", "<=", monthEnd),
            limit(LIMITS.txBonusAll),
          ),
        () =>
          query(
            collection(db, "transactions"),
            where("user", "==", u),
            limit(LIMITS.txBonusAll),
          ),
      ),
      getQueryDocs(
        () =>
          query(
            collection(db, "attendance"),
            where("user", "==", u),
            where("dateKey", ">=", monthStart),
            where("dateKey", "<=", monthEnd),
            limit(LIMITS.attMonth),
          ),
        () =>
          query(
            collection(db, "attendance"),
            where("user", "==", u),
            limit(LIMITS.attMonth),
          ),
      ),
      getDocs(
        query(
          collection(db, "attendance"),
          where("user", "==", u),
          where("dateKey", "==", prevD),
          limit(10),
        ),
      ).catch(() => querySnapshot([])),
      getQueryDocs(
        () =>
          query(
            collection(db, "manualBonuses"),
            where("user", "==", u),
            where("dateKey", ">=", monthStart),
            where("dateKey", "<=", monthEnd),
            limit(LIMITS.manualBonusAll),
          ),
        () =>
          query(
            collection(db, "manualBonuses"),
            where("user", "==", u),
            limit(LIMITS.manualBonusAll),
          ),
      ),
      getQueryDocs(
        () =>
          query(
            collection(db, "manualBonuses"),
            where("user", "==", u),
            where("monthKey", "==", m),
            limit(LIMITS.manualBonusAll),
          ),
        () =>
          query(
            collection(db, "manualBonuses"),
            where("user", "==", u),
            limit(LIMITS.manualBonusAll),
          ),
      ),
      getQueryDocs(
        () =>
          query(
            collection(db, STAFF_UNLOCK_TABLE),
            where("requestKind", "==", "unlock"),
            where("user", "==", u),
            limit(LIMITS.unlockRequests),
          ),
        () =>
          query(
            collection(db, STAFF_UNLOCK_TABLE),
            where("requestKind", "==", "unlock"),
            where("user", "==", u),
            limit(LIMITS.unlockRequests),
          ),
      ).catch(() => querySnapshot([])),
      getDocFromServer(doc(db, "closings", "__bonus_settings")),
      getDocFromServer(doc(db, "users", u)),
      getDocFromServer(doc(db, "closings", HEADER_GUIDE_NOTE_DOC_ID)).catch(
        () => null,
      ),
      getDocFromServer(doc(db, "closings", STAFF_DAILY_NOTE_DOC_ID)).catch(
        () => null,
      ),
      getDocFromServer(doc(db, "closings", RECEIPT_TEXT_DOC_ID)).catch(
        () => null,
      ),
      getQueryDocs(
        () =>
          query(
            collection(db, "closings"),
            where("dateKey", ">=", monthStart),
            where("dateKey", "<=", monthEnd),
            limit(LIMITS.closingsAll),
          ),
        () => query(collection(db, "closings"), limit(LIMITS.closingsAll)),
      ).catch((closeErr) => {
        console.warn("closing all query gagal", closeErr?.code || closeErr);
        return querySnapshot([]);
      }),
    ]);

    const closingRows = (allClosingsSnap?.docs || []).map((x) => ({
      id: x.id,
      ...x.data(),
    }));

    const txRows = mergeRowsById(
      tx.docs.map((x) => ({ id: x.id, ...x.data() })),
    ).filter((t) => txMonth(t) === m);
    const attRows = mergeRowsById(
      att.docs.map((x) => ({ id: x.id, ...x.data() })),
      prevAtt.docs.map((x) => ({ id: x.id, ...x.data() })),
    ).filter((a) => attDate(a).startsWith(m) || attDate(a) === prevD);
    const manualRows = mergeRowsById(
      manual.docs.map((x) => ({ ...(x.data() || {}), id: x.id, docId: x.id })),
      manualMonth.docs.map((x) => ({
        ...(x.data() || {}),
        id: x.id,
        docId: x.id,
      })),
    ).filter((b) => manualBonusMonth(b) === m);
    const unlockRows = unlockReq.docs
      .map((x) => ({ ...(x.data() || {}), id: x.id, docId: x.id }))
      .filter((r) => isFeatureUnlockRequest(r));
    state.data.tx = sortDesc(txRows);
    seedTxProductHistoryFromTx(state.data.tx);
    state.data.att = dedupeAttendanceRows(attRows);
    state.data.manual = sortDesc(
      manualRows.filter(
        (b) => !deleted(b) && b.status !== "deleted" && b.status !== "canceled",
      ),
    );
    state.data.unlockRequests = sortDesc(unlockRows.filter((r) => !deleted(r)));
    state.data.closings = sortDesc(closingRows.filter(isRealClosingDoc));
    state.data.headerGuideNote =
      guideNoteSnap && guideNoteSnap.exists()
        ? String((guideNoteSnap.data() || {}).note || DEFAULT_HEADER_GUIDE_NOTE)
        : DEFAULT_HEADER_GUIDE_NOTE;
    state.data.staffDailyNote =
      staffDailyNoteSnap && staffDailyNoteSnap.exists()
        ? {
            note: DEFAULT_STAFF_DAILY_NOTE,
            enabled: true,
            ...(staffDailyNoteSnap.data() || {}),
          }
        : {
            note: DEFAULT_STAFF_DAILY_NOTE,
            enabled: true,
            updatedAtMs: 0,
            updatedByName: "",
          };
    state.data.receiptSettings =
      receiptTextSnap && receiptTextSnap.exists()
        ? normalizeReceiptSettings({ ...(receiptTextSnap.data() || {}) })
        : normalizeReceiptSettings(DEFAULT_RECEIPT_TEXT_SETTINGS);
    state.data.bonus = bs.exists()
      ? normalizeBonusSettings(bs.data())
      : normalizeBonusSettings(DEFAULT_BONUS);
    if (userSnap.exists()) {
      const rawUser = userSnap.data() || {},
        fresh = {
          id: userSnap.id,
          username: rawUser.username || userSnap.id,
          ...rawUser,
        };
      if (isAdmin(fresh) || fresh.active === false || deleted(fresh)) {
        clearSessionAndRender("Akun sudah nonaktif / tidak valid");
        return;
      }
      const deviceInvalidReason = isDeviceSessionInvalid(fresh);
      if (deviceInvalidReason) {
        clearSessionAndRender(deviceInvalidReason);
        return;
      }
      state.user = {
        username: key(fresh.username || u),
        name: fresh.name || u,
        sessionToken: getStaffSessionToken(),
        role: fresh.role || "staff",
        qrisAccess: fresh.qrisAccess === true,
        fastCashierAccess: fresh.fastCashierAccess === true,
        ramadhanAccess: fresh.ramadhanAccess === true,
        ppobAccess: fresh.ppobAccess === true,
        zidstoreAccess: fresh.zidstoreAccess === true,
        instantOrderAccess: fresh.instantOrderAccess === true,
        transactionBonusRate: hasBonusValue(fresh.transactionBonusRate)
          ? Number(fresh.transactionBonusRate)
          : null,
        transactionBonusPercent: hasBonusValue(fresh.transactionBonusPercent)
          ? Number(fresh.transactionBonusPercent)
          : null,
        closingBonusPerMinute: isDailyUser(fresh)
          ? 0
          : hasBonusValue(fresh.closingBonusPerMinute)
            ? Number(fresh.closingBonusPerMinute)
            : null,
        dailyBonusRate: hasBonusValue(fresh.dailyBonusRate)
          ? Number(fresh.dailyBonusRate)
          : null,
        dailyBonusPercent: hasBonusValue(fresh.dailyBonusPercent)
          ? Number(fresh.dailyBonusPercent)
          : null,
        active: fresh.active !== false,
        deviceId: isDeviceFreeUser(fresh)
          ? ""
          : String(fresh.deviceId || state.user?.deviceId || ""),
        deviceResetAtMs: Number(
          fresh.deviceResetAtMs || state.user?.deviceResetAtMs || 0,
        ),
        ...trialSessionFields(fresh),
      };
      const saved = {
        username: state.user.username,
        name: state.user.name,
        sessionToken: state.user.sessionToken,
        role: state.user.role,
        qrisAccess: state.user.qrisAccess === true,
        fastCashierAccess: state.user.fastCashierAccess === true,
        ramadhanAccess: state.user.ramadhanAccess === true,
        ppobAccess: state.user.ppobAccess === true,
        zidstoreAccess: state.user.zidstoreAccess === true,
        instantOrderAccess: state.user.instantOrderAccess === true,
        transactionBonusRate: state.user.transactionBonusRate,
        transactionBonusPercent: state.user.transactionBonusPercent,
        closingBonusPerMinute: isDailyUser(state.user)
          ? 0
          : state.user.closingBonusPerMinute,
        dailyBonusRate: state.user.dailyBonusRate,
        dailyBonusPercent: state.user.dailyBonusPercent,
        active: true,
        deviceId: state.user.deviceId,
        deviceResetAtMs: state.user.deviceResetAtMs,
        ...trialSessionFields(state.user),
      };
      localStorage.setItem(SESSION, JSON.stringify(saved));
    }
    state.lastSyncMs = Date.now();
    state.syncError = "";
    applyPendingToState();
  } catch (e) {
    console.error(e);
    state.syncError = isPermissionError(e)
      ? "Akses Firebase ditolak."
      : "Gagal memuat data. Coba refresh manual.";
    applyPendingToState();
  }
  await Promise.all([
    cashDrawerLoad.catch(() => null),
    drawerWithdrawalLoad.catch(() => null),
    dailyTargetLoad,
    reserveLoad,
    window.loadAdminTransactions
      ? window.loadAdminTransactions().catch(() => null)
      : Promise.resolve(null),
  ]);
  if (typeof scheduleDailyTargetCheck === "function") scheduleDailyTargetCheck();
  if (!silent) showLoad(false);
  render();
  (window.requestAnimationFrame || ((fn) => setTimeout(fn, 16)))(dismissNativeSplash);
  checkStaffApkRelease(false);
  notifyNewManualBonuses();
  notifyNewBonusWithdrawals();
  if (!opts.skipFlush) flushPending();
  syncPendingStaffQrisFromServer().catch(() => {});
  flushExpiredPendingStaffQris().catch(() => {});
  startStaffRealtime();
  setTimeout(() => refreshStaffStoreInfo(false), 600);
  if (
    (state.data.opsAccess || (typeof getTodayReserveDrawerSummary === "function" && getTodayReserveDrawerSummary())) &&
    typeof loadStaffDrawerYesterday === "function" &&
    (!state.staffDrawerYesterday?.loaded || state.staffDrawerYesterday.dk !== yesterdayKey())
  ) {
    loadStaffDrawerYesterday()
      .then(() => {
        if (!state.user || key(state.user.username) !== u) return;
        if (state.page === "home" && !document.querySelector(".modal-wrap.show") && typeof render === "function") render();
      })
      .catch(() => {});
  }

  // FASE 2 (background, TIDAK menahan tampilan): nyusul ambil data "legacy" /
  // tanpa filter tanggal, buat nangkep dokumen lama yang dateKey/monthKey-nya
  // belum lengkap. Ini yang dulu bikin data akhir bulan suka ketinggalan kalau
  // cuma andalin limit kecil. Sekarang tetap jalan tiap buka app, cuma tidak
  // lagi ikut bikin loading awal lama — hasilnya digabung diam-diam ke data
  // yang sudah tampil, dan layar di-refresh otomatis kalau ternyata ada
  // tambahan data.
  loadStaffDataSupplemental(u, m, prevD, monthStart, monthEnd).catch((e) =>
    console.warn("sync susulan gagal", e?.code || e),
  );
}
async function loadStaffDataSupplemental(u, m, prevD, monthStart, monthEnd) {
  if (!state.user || key(state.user.username) !== u) return;
  const [txLegacy, attLegacy, manualTarget, manualTrial, manualLegacy] =
    await Promise.all([
      getDocs(
        query(
          collection(db, "transactions"),
          where("user", "==", u),
          limit(INITIAL_LEGACY_LIMITS.tx),
        ),
      ).catch(() => querySnapshot([])),
      getDocs(
        query(
          collection(db, "attendance"),
          where("user", "==", u),
          limit(INITIAL_LEGACY_LIMITS.att),
        ),
      ).catch(() => querySnapshot([])),
      getDocs(
        query(
          collection(db, "manualBonuses"),
          where("user", "==", u),
          where("id", ">=", `targetbonus_${monthStart}`),
          where("id", "<=", `targetbonus_${monthEnd}\uf8ff`),
          limit(INITIAL_LEGACY_LIMITS.manual),
        ),
      ).catch(() => querySnapshot([])),
      getDocs(
        query(
          collection(db, "manualBonuses"),
          where("user", "==", u),
          where("id", ">=", `trial_targetbonus_${monthStart}`),
          where("id", "<=", `trial_targetbonus_${monthEnd}\uf8ff`),
          limit(INITIAL_LEGACY_LIMITS.manual),
        ),
      ).catch(() => querySnapshot([])),
      getDocs(
        query(
          collection(db, "manualBonuses"),
          where("user", "==", u),
          limit(INITIAL_LEGACY_LIMITS.manual),
        ),
      ).catch(() => querySnapshot([])),
    ]);
  // User bisa saja sudah ganti akun / logout selagi nunggu query susulan ini.
  if (!state.user || key(state.user.username) !== u) return;

  let changed = false;

  const mergedTx = mergeRowsById(
    state.data.tx,
    txLegacy.docs.map((x) => ({ id: x.id, ...x.data() })),
  ).filter((t) => txMonth(t) === m);
  if (mergedTx.length !== state.data.tx.length) {
    state.data.tx = sortDesc(mergedTx);
    seedTxProductHistoryFromTx(state.data.tx);
    changed = true;
  }

  const mergedAtt = dedupeAttendanceRows(
    mergeRowsById(
      state.data.att,
      attLegacy.docs.map((x) => ({ id: x.id, ...x.data() })),
    ).filter((a) => attDate(a).startsWith(m) || attDate(a) === prevD),
  );
  if (mergedAtt.length !== state.data.att.length) {
    state.data.att = mergedAtt;
    changed = true;
  }

  const legacyManualRows = mergeRowsById(
    manualTarget.docs.map((x) => ({
      ...(x.data() || {}),
      id: x.id,
      docId: x.id,
    })),
    manualTrial.docs.map((x) => ({
      ...(x.data() || {}),
      id: x.id,
      docId: x.id,
    })),
    manualLegacy.docs.map((x) => ({
      ...(x.data() || {}),
      id: x.id,
      docId: x.id,
    })),
  ).filter((b) => manualBonusMonth(b) === m && !deleted(b));
  const mergedManual = mergeRowsById(state.data.manual, legacyManualRows);
  if (mergedManual.length !== state.data.manual.length) {
    state.data.manual = sortDesc(mergedManual);
    changed = true;
  }

  if (changed) {
    console.info(
      "[sync susulan] ada data lama tanpa dateKey lengkap yang baru ke-gabung.",
    );
    render();
  }
}

async function flushPending() {
  if (!state.user || state.syncing) return;
  let list = getPending();
  if (!list.length) return;
  state.syncing = true;
  state.syncError = "";
  const remain = [];
  for (const item of list) {
    if (key(item.user) !== key(state.user.username)) {
      remain.push(item);
      continue;
    }
    try {
      if (item.type === "tx_add") {
        const allowed = await verifyTransactionAllowedServer(
          item.payload?.dateKey || todayKey(),
        );
        if (!allowed.ok) {
          item.tries = Number(item.tries || 0) + 1;
          item.lastTryMs = Date.now();
          remain.push(item);
          state.syncError =
            allowed.msg || "Pending transaksi belum bisa diverifikasi.";
          continue;
        }
        await setDoc(
          doc(db, "transactions", item.id),
          {
            ...(item.payload || {}),
            createdAt: serverTimestamp(),
            syncedAt: serverTimestamp(),
            syncedAtMs: Date.now(),
          },
          { merge: true },
        );
      } else if (item.type === "att_add") {
        const payload = item.payload || {};
        const d = String(payload.dateKey || todayKey()).slice(0, 10),
          docId = attendanceDocId(item.user || payload.user, d);
        const existing = await getDocFromServer(doc(db, "attendance", docId));
        if (!existing.exists())
          await setDoc(
            doc(db, "attendance", docId),
            {
              ...payload,
              clientId: docId,
              dateKey: d,
              createdAt: serverTimestamp(),
              syncedAt: serverTimestamp(),
              syncedAtMs: Date.now(),
            },
            { merge: true },
          );
        item.id = docId;
      } else if (item.type === "feature_unlock_request") {
        const payload = item.payload || {};
        await setDoc(
          doc(db, STAFF_UNLOCK_TABLE, item.id),
          {
            ...payload,
            createdAt: serverTimestamp(),
            syncedAt: serverTimestamp(),
            syncedAtMs: Date.now(),
          },
          { merge: true },
        );
        notifyAdminFeatureUnlock({ id: item.id, ...payload, pending: false });
      } else remain.push(item);
    } catch (e) {
      console.warn("pending sync failed", e?.code || e);
      item.tries = Number(item.tries || 0) + 1;
      item.lastTryMs = Date.now();
      remain.push(item);
      if (isPermissionError(e)) {
        state.syncError = "Akses Firebase ditolak. Data belum bisa sync.";
        break;
      } else state.syncError = "Koneksi belum stabil, sync akan dicoba lagi.";
    }
  }
  setPending(remain);
  state.syncing = false;
  applyPendingToState();
  render();
}
async function retrySync() {
  await flushPending();
  if (!pendingForUser().length) {
    toast("Semua data sudah sync");
    await loadStaffData({ silent: true, skipFlush: true });
  } else toast("Masih ada data menunggu sync");
}
function liveTx() {
  return state.data.tx.filter(
    (t) => !deleted(t) && recordMatchesCurrentAccount(t),
  );
}
function todayTx() {
  const d = todayKey();
  return liveTx().filter((t) => txDate(t) === d);
}
// Khusus untuk halaman riwayat Risma
function historyTx() {
  const d = todayKey();
  if (isRismaSpecialUser()) {
    return (state.data.targetTx || []).filter((t) => !deleted(t) && txDate(t) === d);
  }
  return todayTx();
}
function monthTx() {
  const m = monthKey();
  return liveTx().filter((t) => txMonth(t) === m);
}
function todayTotal() {
  return todayTx().reduce((s, t) => s + settledTxAmount(t), 0);
}
function monthTotal() {
  return monthTx().reduce((s, t) => s + settledTxAmount(t), 0);
}
function todayAtt() {
  const d = todayKey(),
    u = key(state.user?.username);
  return dedupeAttendanceRows(state.data.att).find(
    (a) =>
      !deleted(a) &&
      recordMatchesCurrentAccount(a) &&
      attDate(a) === d &&
      (!u || key(a.user) === u),
  );
}
function monthAttendDays() {
  const m = monthKey(),
    set = new Set();
  dedupeAttendanceRows(state.data.att).forEach((a) => {
    if (
      !deleted(a) &&
      recordMatchesCurrentAccount(a) &&
      attDate(a).startsWith(m)
    )
      set.add(attDate(a));
  });
  return set.size;
}
function monthlyAttendancePerformance() {
  const m = monthKey();
  const rows = dedupeAttendanceRows(state.data.att).filter(
    (a) =>
      !deleted(a) && recordMatchesCurrentAccount(a) && attDate(a).startsWith(m),
  );
  if (!rows.length) return null;
  let total = 0,
    count = 0;
  for (const rec of rows) {
    const n = ms(rec);
    if (!n) continue;
    const p = parts(new Date(n));
    total += Number(p.hour || 0) * 60 + Number(p.minute || 0);
    count++;
  }
  if (!count) return null;
  const avg = total / count,
    h = Math.floor(avg / 60),
    mi = Math.floor(avg % 60),
    label = String(h).padStart(2, "0") + ":" + String(mi).padStart(2, "0");
  return { avgLabel: label, isGood: avg <= 440, count };
}
function averageAttendanceCard() {
  return "";
}
function hasAttendOn(dateKey) {
  const u = key(state.user?.username),
    d = String(dateKey || "").slice(0, 10);
  return dedupeAttendanceRows(state.data.att).some(
    (a) =>
      !deleted(a) &&
      recordMatchesCurrentAccount(a) &&
      attDate(a) === d &&
      (!u || key(a.user) === u),
  );
}
function rate() {
  return userTransactionBonusRate();
}
function manualBonusRowsForDate(dateKey = todayKey()) {
  const d = String(dateKey || todayKey()).slice(0, 10);
  return sortDesc(
    (state.data.manual || []).filter(
      (b) =>
        !deleted(b) &&
        !isBonusWithdrawalRow(b) &&
        recordMatchesCurrentAccount(b) &&
        canReceiveManualBonusRow(b) &&
        manualBonusDate(b) === d &&
        Number(b.amount || 0) !== 0,
    ),
  );
}
function manualBonusRowsForMonth(month = monthKey()) {
  const m = String(month || monthKey()).slice(0, 7);
  return sortDesc(
    (state.data.manual || []).filter(
      (b) =>
        !deleted(b) &&
        !isBonusWithdrawalRow(b) &&
        recordMatchesCurrentAccount(b) &&
        canReceiveManualBonusRow(b) &&
        manualBonusMonth(b) === m &&
        Number(b.amount || 0) !== 0,
    ),
  );
}
function manualBonusRowsAll() {
  return sortDesc(
    (state.data.manual || []).filter(
      (b) =>
        !deleted(b) &&
        !isBonusWithdrawalRow(b) &&
        recordMatchesCurrentAccount(b) &&
        canReceiveManualBonusRow(b) &&
        Number(b.amount || 0) !== 0,
    ),
  );
}
function manualBonusToday() {
  return manualBonusRowsForDate(todayKey()).reduce(
    (sum, b) => sum + Number(b.amount || 0),
    0,
  );
}
function manualBonus() {
  return manualBonusRowsForMonth(monthKey()).reduce(
    (sum, b) => sum + Number(b.amount || 0),
    0,
  );
}
function bonusWithdrawalRowsForMonth(month = monthKey()) {
  const m = String(month || monthKey()).slice(0, 7);
  return sortDesc(
    (state.data.manual || []).filter(
      (b) =>
        !deleted(b) &&
        isBonusWithdrawalRow(b) &&
        recordMatchesCurrentAccount(b) &&
        manualBonusMonth(b) === m &&
        bonusWithdrawalAmount(b) > 0 &&
        b.status !== "deleted" &&
        b.status !== "canceled" &&
        (b.status === "approved" || b.status === "success" || (!b.status && b.source === BONUS_WITHDRAWAL_TYPE)),
    ),
  );
}
function bonusWithdrawalDetailList(limit = 3) {
  return "";
}
function bonusWithdrawn() {
  return bonusWithdrawalRowsForMonth(monthKey()).reduce(
    (sum, b) => sum + bonusWithdrawalAmount(b),
    0,
  );
}
function isRealClosingDoc(c) {
  if (!c || typeof c !== "object") return false;
  const id = String(c.id || c.docId || "").trim();
  const dk = String(c.dateKey || "").trim();
  const tp = String(c.type || "").trim().toLowerCase();
  if (id.startsWith("__") || dk.startsWith("__")) return false;
  if (
    [
      "bonus_settings",
      "closing_manual_config",
      "header_guide_note",
      "staff_daily_home_note",
      "receipt_text_settings",
    ].includes(tp)
  ) {
    return false;
  }
  return true;
}
function activeClosings() {
  return state.data.closings.filter(
    (c) => isRealClosingDoc(c) && c.closed === true && c.canceled !== true && !deleted(c),
  );
}
function closingScope(c) {
  return String(c?.scope || (c?.user ? "user" : "global")).toLowerCase();
}
function closingBonusValue(c) {
  if (!c || c.closed !== true) return 0;
  const u = key(state.user?.username),
    map = c.bonusByUser || {},
    scope = closingScope(c);
  if (scope === "user" || c.user) {
    if (Object.keys(map).length) return Number(map[u] || 0);
    return key(c.user) === u ? Number(c.bonusPerUser || c.totalBonus || 0) : 0;
  }
  // Penting: untuk closing GLOBAL, user hanya dapat bonus kalau index menulis bonusByUser[username].
  // Jangan fallback ke bonusPerUser/totalBonus, karena user yang sudah closing per-user bisa terbaca dobel.
  return Number(map[u] || 0);
}
function closingBonusRows(month = monthKey()) {
  if (isDaily()) return [];
  const m = String(month || monthKey()).slice(0, 7);
  const byDate = new Map();
  activeClosings().forEach((c) => {
    const d = String(c.dateKey || "").slice(0, 10);
    if (!d || !d.startsWith(m)) return;
    const val = Math.round(closingBonusValue(c));
    if (!val) return;
    const scope = closingScope(c),
      prev = byDate.get(d);
    // Satu user hanya boleh punya 1 bonus closing per tanggal. Jika ada closing per-user dan global, prioritaskan per-user.
    if (!prev || scope === "user" || c.user) byDate.set(d, { record: c, val });
  });
  return [...byDate.values()];
}
function closingBonus() {
  return closingBonusRows(monthKey()).reduce(
    (sum, x) => sum + Number(x.val || 0),
    0,
  );
}
function closingCount() {
  return closingBonusRows(monthKey()).length;
}
function isDailyRole(role) {
  return String(role || "").trim().toLowerCase() === "harian";
}
function isDailyTransactionRecord(t) {
  const storedRole = String(t?.userRole || t?.role || '').trim().toLowerCase();
  if (storedRole && isDailyRole(storedRole)) return true;
  if (storedRole && !isDailyRole(storedRole)) return false;
  return isDaily();
}
function trxBonus() {
  const tx = monthTx();
  const staffTx = isDaily() ? tx : tx.filter((t) => !isDailyTransactionRecord(t));
  return txBonusSum(staffTx);
}
function totalBonus() {
  return trxBonus() + closingBonus() + manualBonus();
}
function remainingBonus() {
  return Math.max(0, totalBonus() - bonusWithdrawn());
}
function todayClosing() {
  const d = todayKey(),
    u = key(state.user?.username);
  const rows = state.data.closings.filter(
    (c) =>
      c &&
      c.closed === true &&
      c.canceled !== true &&
      !deleted(c) &&
      String(c.dateKey || "") === d,
  );
  const userRows = rows.filter(
    (c) => (closingScope(c) === "user" || c.user) && key(c.user) === u,
  );
  if (userRows.length) return sortDesc(userRows)[0];
  const globalRows = rows.filter(
    (c) => closingScope(c) === "global" || (!c.user && c.scope !== "user"),
  );
  return sortDesc(globalRows)[0] || null;
}
function closingTimeText(c) {
  if (!c) return "--:--";
  const tm = String(c.closingTime || "").match(/^(\d{1,2}):(\d{2})/);
  if (tm) return String(tm[1]).padStart(2, "0") + ":" + tm[2];
  const n = Number(c.closedAtMs || c.createdAtMs || c.updatedAtMs || 0);
  return n ? timeID(n) : "--:--";
}
function isClosedToday() {
  const d = todayKey(),
    u = key(state.user?.username);
  return state.data.closings.some(
    (c) =>
      c &&
      c.closed === true &&
      c.canceled !== true &&
      !deleted(c) &&
      String(c.dateKey || "") === d &&
      ((!c.user && c.scope !== "user") ||
        c.scope === "global" ||
        key(c.user) === u),
  );
}
function delayMin(tm = timeNow(), source = null) {
  const m = String(tm).match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return 0;
  return Math.max(
    0,
    Number(m[1]) * 60 + Number(m[2]) - closingDeadlineMinutes(source),
  );
}
function closingNotice() {
  if (isDaily() || (!todayAtt() && !(isRismaSpecialUser() && todayTx().length)))
    return "";
  const d = delayMin();
  if (!d || isClosedToday()) return "";
  const rate = userClosingBonusPerMinute();
  const est = d * rate;
  return `<div class="card warn" style="margin-bottom:8px"><b>Estimasi bonus closing</b><div class="hint" style="margin-top:4px;color:inherit">Estimasi bonus kamu Rp ${rp(est)} · sejak ${closingDeadlineTimeLabel()} WIB</div></div>`;
}
function todayClosingBonusNotice() {
  if (isDaily()) return "";
  const c = todayClosing();
  if (!c) return "";
  const val = Math.round(closingBonusValue(c));
  if (!val) return "";
  return `<div class="card closing-bonus-card"><div class="between"><div><div class="label">Bonus Closing Hari Ini</div><div class="stat-val" style="font-size:20px;color:var(--green)">Rp ${rp(val)}</div><div class="hint" style="margin-top:3px">Bonus dari closing index hari ini</div></div><span class="pill green">Dapat</span></div></div>`;
}
function todayClosingBonusInline() {
  if (isDaily()) return "";
  const c = todayClosing();
  if (!c) return "";
  const val = Math.round(closingBonusValue(c));
  if (!val) return "";
  return `<div class="bonus-note" style="margin-top:4px;color:var(--green);font-weight:850">Bonus closing hari ini Rp ${rp(val)}</div>`;
}
function validDateKey(v) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(v || "").slice(0, 10));
}
function shiftDateKey(date, days = 0) {
  const d = String(date || todayKey()).slice(0, 10);
  const base = Date.parse(`${d}T12:00:00+07:00`);
  if (!Number.isFinite(base)) return todayKey();
  return todayKey(new Date(base + (Number(days) || 0) * 86400000));
}
function previousDateKey(date = todayKey()) {
  return shiftDateKey(date, -1);
}
function isFeatureUnlockRequest(r) {
  return (
    String(r?.requestKind || "") === "unlock" ||
    String(r?.action || r?.type || "") === "feature_unlock_request" ||
    r?.featureUnlockRequest === true
  );
}
function cleanUnlockText(v, max = 280) {
  return String(v || "")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}
function unlockRows() {
  return sortDesc(
    (state.data.unlockRequests || []).filter(
      (r) => isFeatureUnlockRequest(r) && !deleted(r),
    ),
  );
}
function unlockStatus(r) {
  const s = key(r?.status || "pending");
  if (s === "approved" || s === "diterima") return "approved";
  if (s === "rejected" || s === "ditolak") return "rejected";
  if (s === "cancelled" || s === "batal") return "cancelled";
  return "pending";
}
function unlockStatusText(r) {
  const s = unlockStatus(r);
  if (s === "approved") return "Dibuka";
  if (s === "rejected") return "Ditolak";
  if (s === "cancelled") return "Dibatalkan";
  return "Menunggu";
}
function unlockStatusClass(r) {
  const s = unlockStatus(r);
  if (s === "approved") return "green";
  if (s === "rejected") return "red";
  if (s === "cancelled") return "amber";
  return "blue";
}
function unlockTargetDate(r) {
  return String(r?.targetDate || r?.workDate || r?.dateKey || todayKey()).slice(
    0,
    10,
  );
}
function unlockMissedDate(r) {
  return String(
    r?.missedDate ||
      r?.missingDate ||
      r?.previousDate ||
      previousDateKey(unlockTargetDate(r)),
  ).slice(0, 10);
}
function isMissedAttendanceUnlock(r) {
  const kind = key(r?.lockKind || r?.reasonKind || r?.unlockKind || "");
  return (
    isFeatureUnlockRequest(r) &&
    (r?.missingAttendance === true ||
      kind === "missed_attendance" ||
      kind === "absen_kemarin" ||
      String(r?.source || "") === "staff_app_missed_attendance_unlock")
  );
}
function missedAttendanceUnlockRows() {
  return unlockRows().filter(isMissedAttendanceUnlock);
}
function unlockRequestDocId(u, nowMs = Date.now()) {
  return `staffunlock_${key(u)}_${nowMs}_${Math.random().toString(36).slice(2, 7)}`;
}
function missedAttendanceLockId(u, missedDate, targetDate) {
  return `missed_attendance_${key(u)}_${String(missedDate).slice(0, 10)}_${String(targetDate).slice(0, 10)}`;
}
function approvedUnlockForMissedAttendance(
  targetDate = todayKey(),
  missedDate = previousDateKey(targetDate),
  rows = null,
) {
  const list = (
    Array.isArray(rows) ? rows : missedAttendanceUnlockRows()
  ).filter(isMissedAttendanceUnlock);
  const u = key(state.user?.username),
    target = String(targetDate || todayKey()).slice(0, 10),
    missed = String(missedDate || previousDateKey(target)).slice(0, 10);
  return (
    list.find(
      (r) =>
        key(r.user) === u &&
        unlockStatus(r) === "approved" &&
        (unlockTargetDate(r) === target || unlockMissedDate(r) === missed),
    ) || null
  );
}
function pendingUnlockForMissedAttendance(
  targetDate = todayKey(),
  missedDate = previousDateKey(targetDate),
) {
  const u = key(state.user?.username),
    target = String(targetDate || todayKey()).slice(0, 10),
    missed = String(missedDate || previousDateKey(target)).slice(0, 10);
  return (
    missedAttendanceUnlockRows().find(
      (r) =>
        key(r.user) === u &&
        unlockStatus(r) === "pending" &&
        (unlockTargetDate(r) === target || unlockMissedDate(r) === missed),
    ) || null
  );
}
function latestMissedAttendanceUnlock() {
  return (
    missedAttendanceUnlockRows().find(
      (r) => key(r.user) === key(state.user?.username),
    ) || null
  );
}
function missedAttendanceLockForDate(
  date = todayKey(),
  unlockRowsOverride = null,
) {
  if (!state.user || isAttendanceFreeUser() || todayAtt()) return null;
  const target = String(date || todayKey()).slice(0, 10),
    missed = previousDateKey(target),
    u = key(state.user.username);
  if (!validDateKey(target) || !validDateKey(missed)) return null;
  if (hasAttendOn(missed)) return null;
  if (approvedUnlockForMissedAttendance(target, missed, unlockRowsOverride))
    return null;
  return {
    id: missedAttendanceLockId(u, missed, target),
    user: u,
    missedDate: missed,
    targetDate: target,
    dateKey: target,
    reason: `Tidak ada absen ${dateID(missed)}`,
  };
}
function missedAttendanceLockText(lock, action = "transaksi") {
  const label = action === "absen" ? "Absen" : "Transaksi";
  return `${label} terkunci karena tidak ada absen tanggal ${dateID(lock?.missedDate)}. Minta buka fitur ke admin dulu.`;
}
function txBlockedMessage() {
  if (typeof isStaffApkMandatoryBlocked === "function" && isStaffApkMandatoryBlocked()) {
    const st = getStaffApkUpdateStatus();
    return `Wajib update APK ke v${st.versionName} sebelum lanjut transaksi`;
  }
  if (isTrialUser()) return "Mode trial siap transaksi";
  const lock = missedAttendanceLockForDate();
  if (lock) return missedAttendanceLockText(lock, "transaksi");
  if (isClosedToday()) return "Transaksi sudah closing hari ini";
  if (isRismaSpecialUser()) return "Risma siap transaksi tanpa absen";
  if (isAjiSpecialUser()) return "Aji siap transaksi tanpa absen";
  return "Absen dulu sebelum transaksi";
}
function canTx() {
  if (typeof isStaffApkMandatoryBlocked === "function" && isStaffApkMandatoryBlocked()) return false;
  if (isTrialUser()) return true;
  if (missedAttendanceLockForDate()) return false;
  if (isClosedToday()) return false;
  if (isAttendanceFreeUser()) return true;
  return !!todayAtt();
}
function upsertRows(listName, rows) {
  if (!Array.isArray(rows) || !rows.length) return;
  const map = new Map(
    (state.data[listName] || []).map((x) => [String(x.id || ""), x]),
  );
  rows.forEach((r) => {
    if (r && r.id) map.set(String(r.id), r);
  });
  state.data[listName] = sortDesc([...map.values()]);
}
function serverClosingHit(c, u, d) {
  return (
    c &&
    c.closed === true &&
    c.canceled !== true &&
    !deleted(c) &&
    String(c.dateKey || "") === d &&
    ((!c.user && c.scope !== "user") ||
      c.scope === "global" ||
      key(c.user) === u)
  );
}
async function verifyAbsenceOpenServer(
  dateKeyForWork = todayKey(),
  action = "transaksi",
) {
  const u = key(state.user?.username),
    target = String(dateKeyForWork || todayKey()).slice(0, 10),
    missed = previousDateKey(target);
  if (!u) return { ok: false, msg: "Sesi login tidak valid. Login ulang." };
  if (isAttendanceFreeUser()) return { ok: true };
  try {
    const reads = [
      getDocsFromServer(
        query(
          collection(db, "attendance"),
          where("user", "==", u),
          where("dateKey", "==", missed),
          limit(10),
        ),
      ),
      getDocsFromServer(
        query(
          collection(db, STAFF_UNLOCK_TABLE),
          where("requestKind", "==", "unlock"),
          where("user", "==", u),
          limit(LIMITS.unlockRequests),
        ),
      ),
    ];
    if (action !== "absen")
      reads.push(
        getDocsFromServer(
          query(
            collection(db, "attendance"),
            where("user", "==", u),
            where("dateKey", "==", target),
            limit(10),
          ),
        ),
      );
    const snaps = await Promise.all(reads);
    const missedRows = snaps[0].docs
      .map((x) => ({ id: x.id, ...x.data() }))
      .filter((a) => !deleted(a) && key(a.user) === u && attDate(a) === missed);
    const unlockRowsFresh = snaps[1].docs
      .map((x) => ({ id: x.id, ...x.data() }))
      .filter(
        (r) => isFeatureUnlockRequest(r) && key(r.user) === u && !deleted(r),
      );
    const todayRows =
      action !== "absen"
        ? snaps[2].docs
            .map((x) => ({ id: x.id, ...x.data() }))
            .filter(
              (a) => !deleted(a) && key(a.user) === u && attDate(a) === target,
            )
        : [];
    upsertRows("att", [...missedRows, ...todayRows]);
    upsertRows("unlockRequests", unlockRowsFresh);
    if (
      missedRows.length ||
      todayRows.length ||
      approvedUnlockForMissedAttendance(target, missed, unlockRowsFresh)
    )
      return { ok: true };
    render();
    return {
      ok: false,
      msg: missedAttendanceLockText(
        { missedDate: missed, targetDate: target },
        action,
      ),
    };
  } catch (e) {
    console.error("cek buka fitur staff gagal", e);
    return {
      ok: false,
      msg: isPermissionError(e)
        ? "Akses cek buka fitur ditolak Firebase."
        : "Gagal cek buka fitur. Pastikan internet aktif.",
    };
  }
}
async function verifyTransactionAllowedServer(dateKeyForTx = todayKey()) {
  const u = key(state.user?.username),
    d = String(dateKeyForTx || todayKey()).slice(0, 10);
  if (!u) return { ok: false, msg: "Sesi login tidak valid. Login ulang." };
  if (isTrialUser()) return { ok: true };
  const unlockCheck = await verifyAbsenceOpenServer(d, "transaksi");
  if (!unlockCheck.ok) return unlockCheck;
  try {
    const reads = [
      getDocsFromServer(
        query(collection(db, "closings"), where("dateKey", "==", d), limit(80)),
      ),
    ];
    if (!isAttendanceFreeUser())
      reads.push(
        getDocsFromServer(
          query(
            collection(db, "attendance"),
            where("user", "==", u),
            where("dateKey", "==", d),
            limit(10),
          ),
        ),
      );
    const snaps = await Promise.all(reads);
    const closingRows = snaps[0].docs
      .map((x) => ({ id: x.id, ...x.data() }))
      .filter(isRealClosingDoc);
    upsertRows("closings", closingRows);
    if (closingRows.some((c) => serverClosingHit(c, u, d))) {
      render();
      return { ok: false, msg: "Transaksi sudah closing hari ini." };
    }
    if (!isAttendanceFreeUser()) {
      const attRows = snaps[1].docs.map((x) => ({ id: x.id, ...x.data() }));
      upsertRows("att", attRows);
      const hasAtt = attRows.some(
        (a) => !deleted(a) && key(a.user) === u && attDate(a) === d,
      );
      if (!hasAtt) {
        state.data.att = (state.data.att || []).filter(
          (a) => !(key(a.user) === u && attDate(a) === d),
        );
        render();
        return {
          ok: false,
          msg: "Absen hari ini belum ada / sudah dihapus admin.",
        };
      }
    }
    return { ok: true };
  } catch (e) {
    console.error("cek ulang absen/closing gagal", e);
    return {
      ok: false,
      msg: isPermissionError(e)
        ? "Akses cek absen/closing ditolak Firebase."
        : "Gagal cek ulang absen/closing. Pastikan internet aktif.",
    };
  }
}
async function latestBonusSnapshotForSave() {
  const u = key(state.user?.username);
  if (!u) return { ok: false, msg: "Sesi login tidak valid. Login ulang." };
  try {
    const [userSnap, bonusSnap] = await Promise.all([
      getDocFromServer(doc(db, "users", u)),
      getDocFromServer(doc(db, "closings", "__bonus_settings")),
    ]);
    if (!userSnap.exists())
      return { ok: false, msg: "User tidak ditemukan. Login ulang." };
    const raw = userSnap.data() || {};
    const fresh = {
      id: userSnap.id,
      username: raw.username || userSnap.id,
      ...raw,
    };
    if (isAdmin(fresh) || fresh.active === false || deleted(fresh))
      return { ok: false, msg: "Akun sudah nonaktif / tidak valid." };
    const deviceInvalidReason = isDeviceSessionInvalid(fresh);
    if (deviceInvalidReason) return { ok: false, msg: deviceInvalidReason };
    lastDeviceSessionCheckAt = Date.now();
    const freshUser = {
      username: key(fresh.username || u),
      name: fresh.name || u,
      sessionToken: getStaffSessionToken(),
      role: fresh.role || "staff",
      qrisAccess: (fresh.qrisAccess !== undefined ? fresh.qrisAccess === true : state.user?.qrisAccess === true),
      fastCashierAccess: (fresh.fastCashierAccess !== undefined ? fresh.fastCashierAccess === true : state.user?.fastCashierAccess === true),
      ramadhanAccess: (fresh.ramadhanAccess !== undefined ? fresh.ramadhanAccess === true : state.user?.ramadhanAccess === true),
      ppobAccess: (fresh.ppobAccess !== undefined ? fresh.ppobAccess === true : state.user?.ppobAccess === true),
      zidstoreAccess: (fresh.zidstoreAccess !== undefined ? fresh.zidstoreAccess === true : state.user?.zidstoreAccess === true),
      instantOrderAccess: (fresh.instantOrderAccess !== undefined ? fresh.instantOrderAccess === true : state.user?.instantOrderAccess === true),
      transactionBonusRate: hasBonusValue(fresh.transactionBonusRate)
        ? Number(fresh.transactionBonusRate)
        : null,
      transactionBonusPercent: hasBonusValue(fresh.transactionBonusPercent)
        ? Number(fresh.transactionBonusPercent)
        : null,
      closingBonusPerMinute: isDailyUser(fresh)
        ? 0
        : hasBonusValue(fresh.closingBonusPerMinute)
          ? Number(fresh.closingBonusPerMinute)
          : null,
      dailyBonusRate: hasBonusValue(fresh.dailyBonusRate)
        ? Number(fresh.dailyBonusRate)
        : null,
      dailyBonusPercent: hasBonusValue(fresh.dailyBonusPercent)
        ? Number(fresh.dailyBonusPercent)
        : null,
      active: fresh.active !== false,
      deviceId: isDeviceFreeUser(fresh)
        ? ""
        : String(fresh.deviceId || state.user?.deviceId || ""),
      deviceResetAtMs: Number(
        fresh.deviceResetAtMs || state.user?.deviceResetAtMs || 0,
      ),
      ...trialSessionFields(fresh),
    };
    const freshBonus = bonusSnap.exists()
      ? normalizeBonusSettings(bonusSnap.data())
      : normalizeBonusSettings(DEFAULT_BONUS);
    state.user = freshUser;
    state.data.bonus = freshBonus;
    localStorage.setItem(SESSION, JSON.stringify(freshUser));
    localStorage.removeItem(LEGACY_SESSION);
    const txRate = userTransactionBonusRate(freshUser);
    const txPercent = Number((txRate * 100).toFixed(3));
    const closingSnapshot = userClosingBonusPerMinute(freshUser);
    const userRole = isDailyUser(freshUser) ? "harian" : "staff";
    return {
      ok: true,
      user: freshUser,
      bonus: freshBonus,
      txRate,
      txPercent,
      closingSnapshot,
      userRole,
    };
  } catch (e) {
    console.error("cek bonus terbaru gagal", e);
    return {
      ok: false,
      msg: isPermissionError(e)
        ? "Akses cek bonus ditolak Firebase."
        : "Gagal cek bonus terbaru. Pastikan internet aktif.",
    };
  }
}

function statusPill() {
  if (isTrialUser()) return `<span class="pill amber">Mode Trial</span>`;
  if (isClosedToday()) return `<span class="pill amber">Sudah closing</span>`;
  if (isDaily()) return `<span class="pill blue">Karyawan harian</span>`;
  const a = todayAtt();
  return a
    ? `<span class="pill green">Sudah absen · ${timeID(ms(a))}</span>`
    : `<span class="pill red">Belum absen</span>`;
}
function locText() {
  if (!state.pos)
    return `<button class="pill blue" onclick="updateLocation()">Ambil GPS</button>`;
  const dist = distance(
    state.pos.lat,
    state.pos.lng,
    OFFICE_LOC.lat,
    OFFICE_LOC.lng,
  );
  return dist <= RADIUS_LIMIT
    ? `<span class="pill green">Radius · ${Math.round(dist)}m</span>`
    : `<span class="pill red">Diluar · ${Math.round(dist)}m</span>`;
}
let txProductDraftItems = [];
const TX_PRODUCT_HISTORY_KEY = "stafku_product_name_history_v1";
const TX_PRODUCT_HISTORY_MAX = 300;
let txProductSuggestActiveIndex = -1;
let txProductSuggestItems = [];
let txProductSuggestTouching = false;

let masterProdukList = [];
let masterProdukData = {}; // map { nama_produk: { is_investor, harga_jual } }
async function loadMasterProduk() {
  if (!supabase) return;
  try {
    const { data, error } = await supabase.from('produk').select('nama_produk, is_investor, harga_jual');
    if (!error && data) {
      masterProdukList = data.map(r => String(r.nama_produk || "").toUpperCase().trim());
      data.forEach(r => {
        masterProdukData[String(r.nama_produk || "").toUpperCase().trim()] = {
          is_investor: !!r.is_investor,
          harga_jual: Number(r.harga_jual || 0)
        };
      });
    }
  } catch (err) {
    console.error("Gagal load produk:", err);
  }
}

function recalcCartAmount() {
  const txa = document.getElementById("txa");
  if (!txa) return;
  if (!txProductDraftItems || txProductDraftItems.length === 0) {
    txa.readOnly = false;
    txa.style.background = "";
    return;
  }
  
  let total = 0;
  txProductDraftItems.forEach(item => {
    const parts = item.split(/ qty /i);
    const name = parts[0];
    const q = parseInt(parts[1] || "1", 10) || 1;
    const harga = masterProdukData[name]?.harga_jual || 0;
    total += harga * q;
  });
  
  if (total > 0 && !txa.value) { // Hanya auto-isi jika kosong supaya ketikan manual tidak hilang
    txa.value = total;
  }
  
  txa.readOnly = false;
  txa.style.background = "";
}
setTimeout(loadMasterProduk, 1000);
function getTxProductHistory() {
  try {
    const raw = localStorage.getItem(TX_PRODUCT_HISTORY_KEY);
    const arr = JSON.parse(raw || "[]");
    return Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : [];
  } catch (e) {
    return [];
  }
}
function saveTxProductHistory(list) {
  try {
    localStorage.setItem(
      TX_PRODUCT_HISTORY_KEY,
      JSON.stringify(list.slice(0, TX_PRODUCT_HISTORY_MAX)),
    );
  } catch (e) {}
}
function addTxProductToHistory(name) {
  const value = txProductName(name);
  if (!value) return;
  let list = getTxProductHistory();
  list = list.filter((x) => x !== value);
  list.unshift(value);
  saveTxProductHistory(list);
}
let txProductHistorySeeded = false;
function seedTxProductHistoryFromTx(txRows) {
  if (txProductHistorySeeded) return;
  if (!Array.isArray(txRows) || !txRows.length) return;
  txProductHistorySeeded = true;
  try {
    const existing = getTxProductHistory();
    const seen = new Set(existing);
    const fresh = [];
    for (const t of txRows) {
      const items = txProductItemsFromText(t?.note || "", "");
      for (const name of items) {
        const value = txProductName(name);
        if (!value || value === "TRANSAKSI" || seen.has(value)) continue;
        seen.add(value);
        fresh.push(value);
      }
    }
    if (fresh.length) saveTxProductHistory([...existing, ...fresh]);
  } catch (e) {}
}
function hideTxProductSuggest() {
  if (txProductSuggestTouching) return;
  const floater = document.getElementById("txProductSuggestFloater");
  if (floater) floater.style.display = "none";
  txProductSuggestItems = [];
  txProductSuggestActiveIndex = -1;
}
function renderTxProductSuggestActive() {
  const box = $("txProductSuggest");
  if (!box) return;
  [...box.children].forEach((el, i) => {
    el.classList.toggle("active", i === txProductSuggestActiveIndex);
  });
}
function removeTxProductFromHistory(name) {
  const value = txProductName(name);
  if (!value) return;
  const list = getTxProductHistory().filter((x) => x !== value);
  saveTxProductHistory(list);
}
function deleteTxProductSuggest(index, ev) {
  txProductSuggestTouching = false;
  ev?.stopPropagation?.();
  ev?.preventDefault?.();
  const name = txProductSuggestItems[Number(index)];
  if (!name) return;
  removeTxProductFromHistory(name);
  const input = $("txProductInput");
  const currentVal = input?.value || "";
  setTimeout(() => {
    showTxProductSuggest(currentVal);
    input?.focus?.();
  }, 0);
}
function showTxProductSuggest(query) {
  const input = $("txProductInput");
  if (!input) return hideTxProductSuggest();
  const q = txProductName(query || "");
  if (!q) return hideTxProductSuggest();
  const sourceList = masterProdukList.length > 0 ? masterProdukList : getTxProductHistory();
  const matches = sourceList.filter((x) => x.includes(q)).slice(0, 15);
  if (!matches.length) return hideTxProductSuggest();
  txProductSuggestItems = matches;
  txProductSuggestActiveIndex = -1;

  // Render dropdown langsung ke body agar tidak ter-clip oleh overflow:auto modal
  let floater = document.getElementById("txProductSuggestFloater");
  if (!floater) {
    floater = document.createElement("div");
    floater.id = "txProductSuggestFloater";
    floater.style.cssText = "position:fixed;z-index:9999;background:var(--card,#fff);border:1.5px solid var(--line,#e3e3e3);border-radius:12px;box-shadow:0 10px 24px rgba(0,0,0,.22);overflow:auto;max-height:190px;padding:5px;box-sizing:border-box;";
    document.body.appendChild(floater);
  }

  // Posisi mengikuti input
  const rect = input.getBoundingClientRect();
  floater.style.left = rect.left + "px";
  floater.style.top = (rect.bottom + 4) + "px";
  floater.style.width = rect.width + "px";

  floater.innerHTML = matches
    .map(
      (name, i) =>
        `<div class="tx-product-suggest-item" onclick="pickTxProductSuggest(${i});event.preventDefault();event.stopPropagation()" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 6px 9px 10px;font-size:13px;font-weight:700;border-radius:8px;cursor:pointer;color:var(--text,#111)"><span style="white-space:normal;flex:1;min-width:0;word-wrap:break-word;padding-right:8px">${esc(name)}</span><button type="button" onclick="deleteTxProductSuggest(${i},event);event.preventDefault();event.stopPropagation()" aria-label="Hapus riwayat" style="flex:0 0 auto;width:24px;height:24px;border-radius:50%;border:none;background:transparent;color:var(--muted,#888);font-size:16px;line-height:1;font-weight:900;display:flex;align-items:center;justify-content:center;cursor:pointer">×</button></div>`,
    )
    .join("");
  floater.style.display = "block";
}
function pickTxProductSuggest(index) {
  txProductSuggestTouching = false;
  const name = txProductSuggestItems[Number(index)];
  const input = $("txProductInput");
  if (!name || !input) return;
  
  txProductSuggestItems = [];
  txProductSuggestActiveIndex = -1;
  const floater = document.getElementById("txProductSuggestFloater");
  if (floater) { floater.style.display = "none"; floater.innerHTML = ""; }
  
  const val = txProductName(name);
  if (val) {
    input.value = val;
    updateTxProductAddButton();
  }
  
  const qtyInput = $("txProductQty");
  setTimeout(() => {
    if (qtyInput) {
      qtyInput.focus();
      qtyInput.select();
    }
  }, 0);
}
function moveTxProductSuggestActive(dir) {
  if (!txProductSuggestItems.length) return;
  const max = txProductSuggestItems.length - 1;
  txProductSuggestActiveIndex += dir;
  if (txProductSuggestActiveIndex > max) txProductSuggestActiveIndex = 0;
  if (txProductSuggestActiveIndex < 0) txProductSuggestActiveIndex = max;
  renderTxProductSuggestActive();
}
function txProductName(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}
function forceTxProductUppercaseInput(el) {
  if (!el) return;
  const oldValue = String(el.value || ""),
    nextValue = oldValue.toUpperCase();
  if (oldValue === nextValue) return;
  const start = el.selectionStart,
    end = el.selectionEnd;
  el.value = nextValue;
  try {
    if (typeof start === "number" && typeof end === "number")
      el.setSelectionRange(start, end);
  } catch (e) {}
}
function txProductItemsFromText(text, fallback = "Transaksi") {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map(txProductName)
    .filter(Boolean);
  return lines.length ? lines : [fallback];
}
function txProductTextFromItems(items, fallback = "Transaksi") {
  const lines = (Array.isArray(items) ? items : [])
    .map(txProductName)
    .filter(Boolean);
  return lines.length ? lines.join("\n") : fallback;
}
function txProductDraftText() {
  const inputValue = txProductName($("txProductInput")?.value || "");
  let qty = parseInt($("txProductQty")?.value || "1") || 1;
  const rows = [...txProductDraftItems];
  if (inputValue) rows.push(inputValue + (qty > 1 ? ` qty ${qty}` : ""));
  return txProductTextFromItems(rows, "Transaksi");
}
function txProductItemCount(note) {
  return txProductItemsFromText(note, "Transaksi").length;
}
function txProductDisplayHtml(note) {
  const items = txProductItemsFromText(note, "Transaksi");
  if (items.length === 1) return esc(items[0]);
  return txProductReceiptHtml(items);
}
function txProductDetailHtml(note) {
  const items = txProductItemsFromText(note, "Transaksi");
  return txProductReceiptHtml(items);
}
function txProductReceiptHtml(items) {
  const rows = (Array.isArray(items) ? items : [])
    .map((x) => String(x || "").trim())
    .filter(Boolean);
  const safeRows = rows.length ? rows : ["Transaksi"];
  const sep = "-".repeat(32);
  return `<div class="tx-product-receipt-list">${safeRows.map((x) => `<div class="tx-product-receipt-row">${esc("> " + x)}</div><div class="tx-product-receipt-sep">${sep}</div>`).join("")}</div>`;
}
function renderTxProductDraft() {
  const list = $("txProductList"),
    add = $("txAddProductBtn"),
    input = $("txProductInput");
  forceTxProductUppercaseInput(input);
  if (add) add.disabled = !String(input?.value || "").trim();
  if (!list) return;
  if (!txProductDraftItems.length) {
    list.innerHTML = "";
    return;
  }
  list.innerHTML = txProductDraftItems
    .map((item, i) => {
      const parts = item.split(" qty ");
      const namePart = parts[0] || item;
      const qtyPart = parts[1] || "";
      return `<div class="tx-product-row" style="grid-template-columns: minmax(0,1fr) 50px auto !important; padding-left: 8px;">
        <span class="tx-product-name">${esc(namePart)}</span>
        <span style="text-align:center;font-weight:700;color:var(--primary)">${qtyPart ? esc(qtyPart) : ''}</span>
        <button type="button" class="tx-product-remove" onclick="removeTxProductItem(${i})">Hapus</button>
      </div>`;
    })
    .join("");
  recalcCartAmount();
}
function updateTxProductAddButton() {
  renderTxProductDraft();
  showTxProductSuggest($("txProductInput")?.value || "");
}
function addTxProductItem() {
  const input = $("txProductInput");
  const qtyInput = $("txProductQty");
  const value = txProductName(input?.value || "");
  const qty = parseInt(qtyInput?.value || "1") || 1;
  if (!value) {
    renderTxProductDraft();
    input?.focus?.();
    return;
  }
  
  /* 
  if (masterProdukList.length > 0 && !masterProdukList.includes(value)) {
    toast("Nama barang tidak terdaftar di sistem!");
    input?.focus?.();
    return;
  }
  */

  // Validasi campur produk dihapus

  txProductDraftItems.push(`${value} qty ${qty}`);
  addTxProductToHistory(value);
  if (input) input.value = "";
  if (qtyInput) qtyInput.value = "1";
  hideTxProductSuggest();
  renderTxProductDraft();
  setTimeout(() => input?.focus?.(), 0);
}
function removeTxProductItem(index) {
  const i = Number(index);
  if (Number.isInteger(i) && i >= 0 && i < txProductDraftItems.length)
    txProductDraftItems.splice(i, 1);
  renderTxProductDraft();
  setTimeout(() => $("txProductInput")?.focus?.(), 0);
}
function handleTxProductKey(e) {
  if (e?.key === "Enter" || e?.keyCode === 13) {
    e.preventDefault();
    if (
      txProductSuggestActiveIndex >= 0 &&
      txProductSuggestItems[txProductSuggestActiveIndex]
    ) {
      pickTxProductSuggest(txProductSuggestActiveIndex);
      return;
    }
    addTxProductItem();
  } else if (e?.key === "ArrowDown") {
    if (txProductSuggestItems.length) {
      e.preventDefault();
      moveTxProductSuggestActive(1);
    }
  } else if (e?.key === "ArrowUp") {
    if (txProductSuggestItems.length) {
      e.preventDefault();
      moveTxProductSuggestActive(-1);
    }
  } else if (e?.key === "Escape") {
    hideTxProductSuggest();
  }
}
function txPaymentBadgeHtml(v) {
  const method = normalizeTxPaymentMethod(v);
  if (!method) return "";
  const label = String(txPaymentLabel(method) || "").toUpperCase();
  const cls = method === "cash" ? "cash" : "qris";
  return `<span class="tx-pay-badge ${cls}">${esc(label)}</span>`;
}
const TX_HISTORY_ICONS = {
  receipt:
    '<svg class="tx-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10a2 2 0 0 1 2 2v16l-3-2-3 2-3-2-3 2V5a2 2 0 0 1 2-2z"/><path d="M9 8h6"/><path d="M9 12h6"/><path d="M9 16h4"/></svg>',
  list: '<svg class="tx-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h11"/><path d="M8 12h11"/><path d="M8 18h11"/><path d="M5 6h.01"/><path d="M5 12h.01"/><path d="M5 18h.01"/></svg>',
  print:
    '<svg class="tx-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8V4h10v4"/><path d="M7 18H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M7 14h10v7H7z"/><path d="M17 12h.01"/></svg>',
  trash:
    '<svg class="tx-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M6 7l1 14h10l1-14"/><path d="M9 7V4h6v3"/></svg>',
  back: '<svg class="tx-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>',
};
function txHistoryIcon(name) {
  return TX_HISTORY_ICONS[name] || "";
}
function isTxAfterLatestWithdrawal(t) {
  const dkTx = String(txDate(t) || "").slice(0, 10);
  if (!dkTx) return false;

  let latestMs = 0;

  // Cek admin withdrawal (Firestore)
  if (state.data.drawerWithdrawals && state.data.drawerWithdrawals.length) {
    const dws = state.data.drawerWithdrawals.filter(w => {
      if (w.deleted || w.status === "deleted") return false;
      return String(w.dateKey || "").slice(0, 10) === dkTx;
    });
    if (dws.length) {
      let latestDw = dws[0];
      for (const w of dws) {
        if ((w.createdAtMs || 0) > (latestDw.createdAtMs || 0)) latestDw = w;
      }
      latestMs = Number(latestDw.createdAtMs || 0);
    }
  }

  // Cek staff reserve (Supabase) khusus hari ini
  if (dkTx === todayKey() && state.staffChangeReserve && !state.staffChangeReserve.deleted) {
    const reserveMs = Number(state.staffChangeReserve.created_at_ms || 0);
    if (reserveMs > latestMs) {
      latestMs = reserveMs;
    }
  }

  if (latestMs === 0) return false;
  return ms(t) > latestMs;
}
function isZidStoreTx(t) {
  return Boolean(t && (t.provider === "zidstore" || t.isZidstore === true || t.type === "zidstore" || t.source === "zidstore_transaction"));
}
function isZidStoreAkrabTx(t) {
  return Boolean(isZidStoreTx(t) && (t.zidstoreKind === "akrab" || String(t.ppobCategory || t.category || "").toLowerCase() === "akrab"));
}
function isPpobTx(t) {
  return Boolean(!isZidStoreTx(t) && t && (t.isPpob === true || t.type === "ppob" || t.category === "ppob" || t.source === "ppob_transaction"));
}
function getDigitalTxStatus(t) {
  const raw = String(t?.status || "").toLowerCase().trim();
  const rc = String(t?.rc || "").trim();
  if (raw === "sukses" || raw === "success" || rc === "00") return "Sukses";
  if (raw === "gagal" || raw === "failed" || raw === "error" || (rc !== "" && rc !== "00" && rc !== "03")) return "Gagal";
  return "Pending";
}
function isDigitalAwaitingBuyerPay(t) {
  if (!t) return false;
  if (!isPpobTx(t) && !isZidStoreTx(t)) return false;
  return getDigitalTxStatus(t) === "Sukses" && Boolean(t.paymentStatus && t.paymentStatus !== "success");
}
function isDigitalTxUnsettled(t) {
  if (!t) return false;
  if (!isPpobTx(t) && !isZidStoreTx(t)) return false;
  return getDigitalTxStatus(t) !== "Sukses" || isDigitalAwaitingBuyerPay(t);
}
function settledTxAmount(t) {
  return isDigitalTxUnsettled(t) ? 0 : Number(t?.amount || 0);
}
function digitalStatusBadge(t) {
  if (!isPpobTx(t) && !isZidStoreTx(t)) return "";
  if (isDigitalAwaitingBuyerPay(t)) return `<span class="chip" style="background:#ffedd5;color:#c2410c;border:1px solid #fdba74;padding:2px 6px;font-size:9px;font-weight:800;">BELUM BAYAR</span>`;
  const st = getDigitalTxStatus(t);
  if (st === "Sukses") return `<span class="chip" style="background:#dcfce7;color:#166534;border:1px solid #86efac;padding:2px 6px;font-size:9px;font-weight:800;">SUKSES</span>`;
  if (st === "Gagal") return `<span class="chip" style="background:#fee2e2;color:#991b1b;border:1px solid #fca5a5;padding:2px 6px;font-size:9px;font-weight:800;">GAGAL</span>`;
  return `<span class="chip" style="background:#fef3c7;color:#92400e;border:1px solid #fcd34d;padding:2px 6px;font-size:9px;font-weight:800;">PENDING</span>`;
}
function txItem(t) {
  const pending = t.pending === true;
  const isZid = isZidStoreTx(t);
  const isAkrab = isZidStoreAkrabTx(t);
  const isPpob = isPpobTx(t);
  const isDigital = isPpob || isZid;
  const stDigital = isDigital ? getDigitalTxStatus(t) : "";
  const awaitingPay = isDigitalAwaitingBuyerPay(t);
  const unsettled = isDigitalTxUnsettled(t);
  const isMine = key(t.user) === key(state.user?.username);
  const canDelete = txDate(t) === todayKey() && !pending && isMine && (!isDigital || isAdmin(state.user));
  const id = esc(t.id);

  const noteLines = String(t.note || "").split("\n").map(x => x.trim()).filter(Boolean);
  let totalQty = 0;
  if (noteLines.length > 0 && noteLines[0] !== "Transaksi" && noteLines[0] !== "-") {
    for (const item of noteLines) {
      const lower = item.toLowerCase();
      if (lower.includes(" qty ")) {
        const q = parseInt(lower.split(" qty ")[1], 10);
        totalQty += isNaN(q) ? 1 : q;
      } else {
        totalQty += 1;
      }
    }
  }
  const detailIconHtml = totalQty > 0 ? `<span style="font-weight:900;font-size:16px;color:var(--text-main);display:flex;align-items:center;justify-content:center">${totalQty}</span>` : txHistoryIcon("list");
  const isQrisPay = String(t.paymentChannel || "").toLowerCase() === "qris_barcode" || String(t.paymentMethod || "") === "qris_transfer";
  const isEdcPay = String(t.paymentChannel || "").toLowerCase() === "edc" || String(t.paymentMethod || "").toLowerCase() === "transfer" || String(t.paymentLabel || "").toLowerCase().includes("edc");
  const isDigitalNonCash = isDigital && (isQrisPay || isEdcPay || Boolean(t.qrisOrderId) || String(t.paymentLabel || "").toLowerCase().includes("qris"));
  const detailBtn = isDigital
    ? (awaitingPay
      ? `<button class="btn sm" style="background:${isDigitalNonCash ? "#fff" : (isQrisPay ? "#0284c7" : "#ea580c")};color:${isDigitalNonCash ? "#ff5400" : "#fff"};border:none;font-weight:900;font-size:11px;padding:0 9px;" onclick="openPostSuccessBuyerPayment('${id}')" title="Tagih Pembayaran">${isQrisPay ? "QRIS" : "EDC"}</button>`
      : (stDigital === "Pending" ? `<button class="btn sm" style="background:#fef3c7;color:#92400e;border:1px solid #fcd34d;font-weight:800;font-size:11px;padding:0 8px;" onclick="checkStaffDigitalOrderStatus('${id}')" title="Cek Status / SN">&#8635; Cek</button>` : ""))
    : `<button class="btn sm tx-card-btn tx-card-detail" onclick="openTxDetail('${id}')" aria-label="Detail transaksi" title="Detail">${detailIconHtml}</button>`;
  const printBtn = (!pending && isMine && (!isDigital || (stDigital === "Sukses" && !awaitingPay)))
    ? `<button class="btn sm tx-card-btn tx-card-print" onclick="printReceiptFromTx('${id}')" aria-label="Cetak struk" title="Cetak">${txHistoryIcon("print")}</button>`
    : "";
  const deleteBtn = canDelete
    ? `<button class="btn sm tx-card-btn tx-card-delete" onclick="delTx('${id}')" aria-label="Hapus transaksi" title="Hapus">${txHistoryIcon("trash")}</button>`
    : "";
  const action = pending
    ? `<div class="tx-card-actions">${detailBtn}<span class="pill amber">Sync</span></div>`
    : `<div class="tx-card-actions">${detailBtn}${printBtn}${deleteBtn}</div>`;

  const method = normalizeTxPaymentMethod(t.paymentMethod || t.paymentLabel);
  const label = isAkrab ? "AKRAB" : (isZid ? "ZIDSTORE" : (isPpob ? "PPOB" : txPaymentLabel(method)));
  const badgeCls = isDigital ? "ppob" : (method === "cash" ? "cash" : "qris");
  const digitalBadgeBg = isAkrab ? "#ea580c" : (isZid ? "#4f46e5" : "#2563eb");
  const digPayPill = isDigital
    ? (() => {
        const ch = String(t.paymentChannel || "").toLowerCase();
        const pm = String(t.paymentMethod || "").toLowerCase();
        const lb = String(t.paymentLabel || "").toLowerCase();
        if (ch === "qris_barcode" || t.qrisOrderId || lb.includes("qris")) return `<span class="chip" style="background:#e0f2fe;color:#0369a1;border:1px solid #bae6fd;padding:2px 6px;font-size:9px;font-weight:800;">QRIS</span>`;
        if (ch === "edc" || pm === "transfer" || lb.includes("edc")) return `<span class="chip" style="background:#ffedd5;color:#c2410c;border:1px solid #fed7aa;padding:2px 6px;font-size:9px;font-weight:800;">EDC</span>`;
        return `<span class="chip" style="background:#f1f5f9;color:#475569;border:1px solid #cbd5e1;padding:2px 6px;font-size:9px;font-weight:800;">TUNAI</span>`;
      })()
    : "";
  const payBadge = label
    ? `<span class="tx-pay-badge ${badgeCls}"${isDigital ? ` style="background:${digitalBadgeBg}!important;color:#fff!important;border:none!important;"` : ""}>${esc(label)}</span>${digPayPill}${digitalStatusBadge(t)}`
    : "";
  const rawStaffName = String(t.name || t.user || "-").trim();
  const staffNameLabel = isRismaSpecialUser() ? `<span style="font-weight:700;color:var(--text);margin-right:4px;">${esc(rawStaffName)}</span><span style="color:var(--muted);margin-right:4px;">•</span>` : "";
  const timeLabel = timeID(ms(t));
  const infoPay = payBadge ? `<span style="color:${isDigitalNonCash ? "rgba(255,255,255,0.8)" : "var(--muted)"};margin:0 4px;">•</span>${payBadge}` : "";
  const ppobProductName = isDigital
    ? String(t.product_name || t.note || "Produk Digital").replace(/^\[(PPOB|ZIDSTORE|AKRAB)\]\s*/i, "").trim()
    : "";
  const hintColor = isDigitalNonCash
    ? "#fef08a"
    : (awaitingPay ? "#c2410c" : (stDigital === "Gagal" ? "#dc2626" : "#b45309"));
  const ppobStatusHint = awaitingPay
    ? `<div style="margin-top:2px;font-size:10px;font-weight:800;color:${hintColor};">💳 Produk Sukses! Klik ${isQrisPay ? "QRIS" : "EDC"} untuk tagih pembayaran pembeli</div>`
    : (unsettled
      ? `<div style="margin-top:2px;font-size:10px;font-weight:800;color:${hintColor};">${stDigital === "Gagal" ? "❌ Gagal / saldo pusat kembali — tidak masuk omset" : "⏳ Menunggu status Sukses dari pusat (ditahan)"}</div>`
      : "");
  const prodColor = isDigitalNonCash ? "#fff" : "var(--text,#0f172a)";
  const targetNoColor = isDigitalNonCash ? "rgba(255,255,255,0.85)" : "var(--muted,#64748b)";
  const ppobProductLine = isDigital
    ? `<div onclick="openTxDetail('${id}')" style="margin-top:4px;font-size:11.5px;font-weight:800;color:${prodColor};line-height:1.25;white-space:normal;word-break:break-word;cursor:pointer;">${esc(ppobProductName)}${t.customer_no && !ppobProductName.includes(String(t.customer_no)) ? ` <span style="font-weight:600;color:${targetNoColor};font-size:10.5px;">&bull; ${esc(t.customer_no)}</span>` : ""}</div>${ppobStatusHint}`
    : "";

  const afterWithdrawal = typeof isTxAfterLatestWithdrawal==='function' && isTxAfterLatestWithdrawal(t);
  let shadowStyle = afterWithdrawal
    ? (isDigitalNonCash
      ? 'border: 2px solid #ffe066 !important; box-shadow: 0 0 5px rgba(255, 77, 77, 0.2) !important;'
      : 'border: 1px solid #ff4d4d !important; box-shadow: 0 0 5px rgba(255, 77, 77, 0.2) !important; background-color: var(--card) !important;')
    : '';

  return `<div class="tx-row tx-row-card-mini${isDigitalNonCash ? " tx-row-ppob-orange" : ""}" style="${shadowStyle}">
    <div class="tx-card-main">
      <div class="tx-card-info" style="white-space:normal!important; overflow:visible!important; display:flex; flex-wrap:wrap; align-items:center; gap:5px; padding-bottom:2px;">${staffNameLabel}${timeLabel}${infoPay}</div>
      ${ppobProductLine}
    </div>
    <div class="tx-card-side">
      <div class="tx-card-amount" style="${unsettled ? "text-decoration:line-through;opacity:0.55;" : ""}">Rp ${rp(t.amount)}</div>
      <div class="tx-action tx-action-card-mini">${action}</div>
    </div>
  </div>`;
}
function findTxById(id) {
  if (isRismaSpecialUser()) {
    return (state.data.targetTx || []).find((t) => String(t.id) === String(id));
  }
  return liveTx().find((t) => String(t.id) === String(id));
}
function openTxDetail(id) {
  const t = findTxById(id);
  if (!t) return toast("Transaksi tidak ditemukan", true);
  const pay = txPaymentLabel(t.paymentMethod || t.paymentLabel) || "Cash";
  const cashier = esc(t.name || state.user?.name || t.user || "Staff");
  const meta = `${cashier} · ${timeID(ms(t))} · ${esc(pay)}`;
  const isZid = isZidStoreTx(t);
  const isAkrab = isZidStoreAkrabTx(t);
  const isPpob = isPpobTx(t);
  const isDigital = isPpob || isZid;
  const prodTitle = isAkrab ? "XL/AXIS AKRAB (ZIDSTORE)" : (isZid ? "ZIDSTORE (PPOB)" : "PRODUK DIGITAL (PPOB)");
  const stDigital = isDigital ? getDigitalTxStatus(t) : "";
  const awaitingPay = isDigital && isDigitalAwaitingBuyerPay(t);
  const isQrisPay = String(t.paymentChannel || "").toLowerCase() === "qris_barcode" || String(t.paymentMethod || "") === "qris_transfer";
  const stColor = stDigital === "Sukses" ? "#059669" : (stDigital === "Gagal" ? "#dc2626" : "#d97706");
  const productHtml = isDigital
    ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="font-size:11px;color:var(--muted);font-weight:700;">${prodTitle}</div>
          ${digitalStatusBadge(t)}
        </div>
        <div style="font-size:13.5px;font-weight:800;color:var(--text-main);margin-top:4px;">${esc(String(t.product_name || t.note || "").replace(/^\[(PPOB|ZIDSTORE|AKRAB)\]\s*/i, ""))}</div>
        <div style="font-size:11.5px;color:var(--muted);margin-top:4px;">No Tujuan: <b style="color:var(--text-main);">${esc(t.customer_no || '-')}</b></div>
        <div style="font-size:11.5px;color:var(--muted);margin-top:2px;">Status Pusat: <b style="color:${stColor};">${esc(stDigital)}</b>${stDigital !== "Sukses" ? ` <span style="font-size:10px;color:#b45309;">(Belum masuk omset/laci)</span>` : (awaitingPay ? ` <span style="font-size:10px;color:#c2410c;font-weight:800;">(Menunggu bayar pembeli)</span>` : "")}</div>
        <div style="font-size:11.5px;color:var(--muted);margin-top:2px;">SN / Token: <b style="color:#059669;word-break:break-all;">${esc(t.sn || '-')}</b></div>
        ${t.message ? `<div style="font-size:11px;color:var(--muted);margin-top:2px;">Info Server: <b>${esc(t.message)}</b></div>` : ""}
        ${stDigital !== "Sukses" ? `<button type="button" class="btn" style="margin-top:8px;width:100%;background:${isZid ? "#4f46e5" : "#059669"};color:#fff;font-weight:800;border-radius:10px;padding:9px;font-size:12px;" onclick="checkStaffDigitalOrderStatus('${esc(t.id)}')">↻ Cek Status / SN ${isZid ? "ZidStore" : "Digiflazz"}</button>` : ""}
        ${awaitingPay ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px;">
          <button type="button" class="btn" style="background:${isQrisPay ? "#0284c7" : "#ea580c"};color:#fff;font-weight:800;border-radius:10px;padding:9px;font-size:11.5px;" onclick="closeModal(); openPostSuccessBuyerPayment('${esc(t.id)}')">${isQrisPay ? "📱 Scan QRIS" : "💳 Konfirmasi EDC"}</button>
          <button type="button" class="btn" style="background:#059669;color:#fff;font-weight:800;border-radius:10px;padding:9px;font-size:11.5px;" onclick="switchDigitalPayToCash('${esc(t.id)}')">💵 Ganti Tunai</button>
        </div>` : ""}
      </div>`
    : txProductDetailHtml(t.note || "Transaksi");
  const body = `<div class="tx-admin-detail">
    <div class="tx-detail-card tx-detail-total-card">
      <div class="tx-detail-label">Total Bayar</div>
      <div class="tx-detail-amount">Rp ${rp(t.amount)}</div>
      <div class="tx-detail-meta">${meta}</div>
    </div>
    <div class="tx-detail-card tx-detail-products-card">
      <div class="tx-detail-label">${isDigital ? (isZid ? 'Detail ZidStore' : 'Detail PPOB') : 'Daftar Barang'}</div>
      ${productHtml}
    </div>
  </div>`;
  modal(
    "Detail Transaksi",
    body,
    `<button type="button" class="btn block" onpointerdown="closeModal(true);event.preventDefault()" ontouchstart="closeModal(true);event.preventDefault()" onclick="closeModal(true)">${txHistoryIcon("back")} Kembali</button>`,
    "tx-modal tx-admin-detail-modal",
  );
}

function unlockHomeCard() {
  if (!state.user) return "";
  if (isAttendanceFreeUser()) return "";
  const lock = missedAttendanceLockForDate();
  if (!lock) return "";
  const pending = pendingUnlockForMissedAttendance(
    lock.targetDate,
    lock.missedDate,
  );
  const latestLine = `Tidak ada absen ${dateID(lock.missedDate)}${pending ? " - menunggu admin buka fitur" : ""}`;
  const primary = `<button class="btn primary" onclick="event.stopPropagation();requestFeatureUnlock()" ${pending ? "disabled" : ""}>${pending ? "Menunggu Admin" : "Minta Buka"}</button>`;
  return `<div class="card leave-home-card" onclick="go('unlock')" role="button" tabindex="0"><div class="leave-home-main"><div class="leave-home-ico">${unlockFeatureIcon()}</div><div class="leave-home-copy"><div class="label">Buka Fitur</div><div class="leave-home-title">Akses kerja terkunci</div><div class="hint">${esc(latestLine)}</div></div></div><div class="leave-home-actions">${primary}</div></div>`;
}
function unlockFeatureIcon() {
  return '<svg class="leave-home-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 9.4-2.4"/><path d="M6 11h12a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.5-1.5v-6A1.5 1.5 0 0 1 6 11Z"/><path d="M12 15v2"/></svg>';
}
function notifyAdminFeatureUnlock(row = {}) {
  const staffName = String(
    row.name || state.user?.name || row.user || state.user?.username || "Staff",
  );
  return notifyRockyAdmin(
    ROCKY_ADMIN_NOTIFY_UNLOCK_URL,
    {
      type: "feature_unlock_request",
      title: "Minta Buka Fitur Staff",
      staff: staffName,
      user: staffName,
      username: String(row.user || state.user?.username || ""),
      name: staffName,
      action: "request",
      status: String(row.status || "pending"),
      lockId: String(row.parentLockId || row.lockId || ""),
      missedDate: String(row.missedDate || ""),
      targetDate: String(row.targetDate || row.dateKey || ""),
      unlockId: String(row.id || row.clientId || ""),
      reason: String(row.reason || row.note || ""),
      note: String(row.reason || row.note || ""),
      feature: String(row.feature || "attendance_transaction"),
      source: "staff",
    },
    "Notif buka fitur admin",
  );
}

function requestFeatureUnlock() {
  if (!state.user) return toast("Silakan login ulang");
  const lock = missedAttendanceLockForDate();
  if (!lock) return toast("Fitur sudah terbuka");
  if (pendingUnlockForMissedAttendance(lock.targetDate, lock.missedDate))
    return toast("Permintaan buka fitur masih menunggu admin");

  const missedDateText = dateID(lock.missedDate);
  const defaultReason = `Saya tidak absen ${missedDateText} dan ingin mulai kerja hari ini`;

  const title = "Minta Buka Fitur Kerja";
  const body = `
    <div style="padding:4px 0 10px;">
      <div style="display:flex;align-items:center;gap:12px;background:#fffbeb;border:1.5px solid #fde68a;border-radius:14px;padding:12px;margin-bottom:14px;">
        <div style="width:40px;height:40px;border-radius:12px;background:#f59e0b;color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
          </svg>
        </div>
        <div style="text-align:left;flex:1;">
          <div style="font-size:13px;font-weight:900;color:#92400e;">Akses Kerja Terkunci</div>
          <div style="font-size:11.5px;color:#b45309;margin-top:2px;line-height:1.35;">
            Tidak ada absen tanggal <b>${esc(missedDateText)}</b>. Kirim permohonan ke Admin untuk membuka akses absen & transaksi.
          </div>
        </div>
      </div>

      <div style="text-align:left;margin-bottom:6px;">
        <label for="unlockReasonInput" style="font-size:12px;font-weight:850;color:var(--text,#0f172a);display:block;margin-bottom:5px;">
          Alasan Minta Buka Fitur:
        </label>
        <textarea id="unlockReasonInput" class="input" rows="3" maxlength="220" style="width:100%;box-sizing:border-box;border-radius:12px;border:1.5px solid var(--border,#cbd5e1);padding:10px 12px;font-size:13px;resize:none;font-family:inherit;line-height:1.45;color:var(--text,#0f172a);background:var(--card,#fff);">${esc(defaultReason)}</textarea>
        <div style="font-size:11px;color:var(--muted,#64748b);margin-top:8px;line-height:1.35;">
          Permohonan akan otomatis dicatat di database dan dikirimkan notifikasi WhatsApp ke Admin.
        </div>
      </div>
    </div>
  `;

  const actions = `
    <div style="display:grid;grid-template-columns:1fr 1.6fr;gap:8px;width:100%;">
      <button type="button" class="btn" onclick="closeModal(true)" style="height:46px;font-size:13.5px;font-weight:850;border-radius:14px;background:#f1f5f9;border:1px solid #e2e8f0;color:#64748b;cursor:pointer;-webkit-tap-highlight-color:transparent;">
        Batal
      </button>
      <button type="button" class="btn primary" onclick="submitFeatureUnlockModal()" style="height:46px;font-size:14px;font-weight:900;border-radius:14px;background:linear-gradient(135deg, #10b981 0%, #059669 100%);color:#fff;border:none;box-shadow:0 4px 14px rgba(16,185,129,0.3);cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;-webkit-tap-highlight-color:transparent;">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
        Kirim Permohonan
      </button>
    </div>
  `;

  modal(title, body, actions, "tx-modal");
  setTimeout(() => {
    const el = document.getElementById("unlockReasonInput");
    if (el) { el.focus(); el.select(); }
  }, 120);
}

async function submitFeatureUnlockModal() {
  if (!state.user) {
    closeModal(true);
    return toast("Silakan login ulang");
  }
  const lock = missedAttendanceLockForDate();
  if (!lock) {
    closeModal(true);
    return toast("Fitur sudah terbuka");
  }
  if (pendingUnlockForMissedAttendance(lock.targetDate, lock.missedDate)) {
    closeModal(true);
    return toast("Permintaan buka fitur masih menunggu admin");
  }

  const el = document.getElementById("unlockReasonInput");
  const note = cleanUnlockText(el ? el.value : "", 220);
  if (!note || note.length < 5) {
    return toast("Alasan wajib diisi minimal 5 karakter!");
  }

  closeModal(true);
  showLoad(true);

  const u = key(state.user.username),
    nowMs = Date.now(),
    id = unlockRequestDocId(u, nowMs),
    staffName = state.user.name || u;
  const payload = {
    requestKind: "unlock",
    action: "feature_unlock_request",
    type: "feature_unlock_request",
    featureUnlockRequest: true,
    lockKind: "missed_attendance",
    missingAttendance: true,
    parentLockId: String(lock.id || ""),
    lockId: String(lock.id || ""),
    missedDate: lock.missedDate,
    targetDate: lock.targetDate,
    user: u,
    name: staffName,
    feature: "attendance_transaction",
    reason: note,
    note,
    status: "pending",
    adminRead: false,
    dateKey: todayKey(),
    monthKey: monthKey(),
    createdAtMs: nowMs,
    createdBy: u,
    createdByName: staffName,
    clientId: id,
    source: "staff_app_missed_attendance_unlock",
  };
  const local = { id, ...payload, pending: true };
  state.data.unlockRequests = sortDesc([
    local,
    ...(state.data.unlockRequests || []),
  ]);
  render();

  try {
    await setDoc(
      doc(db, STAFF_UNLOCK_TABLE, id),
      {
        ...payload,
        createdAt: serverTimestamp(),
        syncedAt: serverTimestamp(),
        syncedAtMs: Date.now(),
      },
      { merge: false },
    );
    const saved = { id, ...payload, pending: false };
    state.data.unlockRequests = sortDesc(
      (state.data.unlockRequests || []).map((r) =>
        String(r.id) === id ? saved : r,
      ),
    );
    removePending(id);
    await notifyAdminFeatureUnlock(saved);
    toast("Permintaan buka fitur terkirim ke Admin");
  } catch (e) {
    console.error(e);
    addPending({
      type: "feature_unlock_request",
      id,
      user: u,
      payload,
      createdAtMs: nowMs,
    });
    toast("Koneksi gagal. Minta buka fitur akan sync otomatis.");
  } finally {
    showLoad(false);
    render();
  }
}
function unlockItem(r) {
  const pending =
    r.pending === true ? '<span class="pending-tag">MENUNGGU SYNC</span>' : "";
  return `<div class="leave-row"><div class="leave-row-main"><div class="leave-row-title">Buka fitur kerja</div><div class="leave-row-meta">Tidak absen ${esc(dateID(unlockMissedDate(r)))} - ${esc(r.reason || r.note || "-")} ${pending}</div></div><div class="leave-row-actions"><span class="pill ${unlockStatusClass(r)}">${unlockStatusText(r)}</span></div></div>`;
}
function renderUnlockPage() {
  const rows = missedAttendanceUnlockRows(),
    pending = rows.filter((r) => unlockStatus(r) === "pending").length;
  const lock = missedAttendanceLockForDate();
  const waiting = lock
    ? pendingUnlockForMissedAttendance(lock.targetDate, lock.missedDate)
    : null;
  const lockCard = lock
    ? `<div class="card warn leave-lock-card"><b>Akses kerja terkunci</b><div class="hint" style="margin-top:4px;color:inherit">${esc(missedAttendanceLockText(lock, isDaily() ? "transaksi" : "absen"))}</div><button class="btn primary block" style="margin-top:8px" onclick="requestFeatureUnlock()" ${waiting ? "disabled" : ""}>${waiting ? "Menunggu admin buka fitur" : "Minta Buka Fitur"}</button></div>`
    : "";
  const body = rows.length
    ? `<div class="leave-list">${rows.map(unlockItem).join("")}</div>`
    : '<div class="empty">Akses kerja normal. Belum ada permintaan buka fitur.</div>';
  const heroDisabled = lock && waiting ? "disabled" : "";
  const heroLabel = lock
    ? waiting
      ? "Menunggu Admin"
      : "Minta Buka"
    : "Terbuka";
  page.innerHTML = `${top("Buka Fitur", `${pending} menunggu admin`)}${syncBar()}${lockCard}<div class="card leave-hero-card"><div><div class="label">Akses Kerja</div><div class="leave-hero-title">${lock ? "Tidak absen hari sebelumnya" : "Fitur terbuka"}</div><div class="hint">${lock ? "Kirim permintaan ke admin untuk membuka absen dan transaksi." : "Tidak ada akses yang terkunci sekarang."}</div></div><button class="btn primary" onclick="requestFeatureUnlock()" ${heroDisabled || (!lock ? "disabled" : "")}>${heroLabel}</button></div>${body}`;
}

function cleanReceiptLine(v, fallback = "", max = 42) {
  const s = String(v ?? "")
    .replace(/[\x00-\x1F\x7F]/g, " ")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const out = s || fallback;
  return String(out || "").slice(0, max);
}
function cleanReceiptMultiline(v, fallback = "", maxLines = 4, maxEach = 42) {
  const lines = String(v ?? "")
    .split(/\r?\n/)
    .map((x) => cleanReceiptLine(x, "", maxEach))
    .filter(Boolean)
    .slice(0, maxLines);
  return lines.length ? lines.join("\n") : fallback;
}
function normalizeReceiptSettings(raw = {}) {
  const m = { ...DEFAULT_RECEIPT_TEXT_SETTINGS, ...(raw || {}) };
  const feed = Math.round(
    Number(m.bottomFeedLines ?? DEFAULT_RECEIPT_TEXT_SETTINGS.bottomFeedLines),
  );
  const bottomFeedLines = Math.max(
    0,
    Math.min(
      20,
      Number.isFinite(feed)
        ? feed
        : DEFAULT_RECEIPT_TEXT_SETTINGS.bottomFeedLines,
    ),
  );
  return {
    storeName: cleanReceiptLine(
      m.storeName,
      DEFAULT_RECEIPT_TEXT_SETTINGS.storeName,
    ),
    storeSubtext: cleanReceiptMultiline(m.storeSubtext, "", 4),
    dailyTitle: cleanReceiptLine(
      m.dailyTitle,
      DEFAULT_RECEIPT_TEXT_SETTINGS.dailyTitle,
    ),
    dateLabel: cleanReceiptLine(
      m.dateLabel,
      DEFAULT_RECEIPT_TEXT_SETTINGS.dateLabel,
      12,
    ),
    cashierLabel: cleanReceiptLine(
      m.cashierLabel,
      DEFAULT_RECEIPT_TEXT_SETTINGS.cashierLabel,
      12,
    ),
    productLabel: cleanReceiptLine(
      m.productLabel,
      DEFAULT_RECEIPT_TEXT_SETTINGS.productLabel,
      12,
    ),
    totalLabel: cleanReceiptLine(
      m.totalLabel,
      DEFAULT_RECEIPT_TEXT_SETTINGS.totalLabel,
      12,
    ),
    countLabel: cleanReceiptLine(
      m.countLabel,
      DEFAULT_RECEIPT_TEXT_SETTINGS.countLabel,
      12,
    ),
    footerText: cleanReceiptMultiline(
      m.footerText,
      DEFAULT_RECEIPT_TEXT_SETTINGS.footerText,
      3,
    ),
    bottomFeedLines,
  };
}
function receiptSettings() {
  return normalizeReceiptSettings(
    state.data.receiptSettings || DEFAULT_RECEIPT_TEXT_SETTINGS,
  );
}
function receiptBottomFeed(s = receiptSettings()) {
  return "\n".repeat(Math.max(0, Math.min(20, Number(s.bottomFeedLines || 0))));
}
function receiptLabel(label, width = 8) {
  const s = cleanReceiptLine(label, "-", 12);
  return `${s.length < width ? s.padEnd(width, " ") : s} :`;
}
function receiptSummaryLabel(label) {
  return receiptLabel(label, 11);
}
function receiptSummaryLine(label, value, indent = "") {
  return `${indent}${receiptSummaryLabel(label)} ${String(value ?? "").trim()}`;
}
function receiptHeaderLines(s = receiptSettings()) {
  const lines = [s.storeName];
  if (s.storeSubtext)
    lines.push(...String(s.storeSubtext).split(/\n/).filter(Boolean));
  return lines.join("\n");
}
function receiptFooterLines(s = receiptSettings()) {
  return String(s.footerText || DEFAULT_RECEIPT_TEXT_SETTINGS.footerText)
    .split(/\n/)
    .filter(Boolean)
    .join("\n");
}

function receiptProductParts(note) {
  const lines = String(note || "Transaksi")
    .split(/\r?\n/)
    .map((x) => cleanReceiptLine(x, "", 32))
    .filter(Boolean);
  return lines.length ? lines : ["Transaksi"];
}
function receiptProductNumbered(note, indent = "") {
  const sep = "-".repeat(32);
  return receiptProductParts(note)
    .flatMap((line) => [`${indent}> ${line}`, `${indent}${sep}`])
    .join("\n");
}
function receiptProductBlock(
  note,
  { firstPrefix = "", indent = "", separator = "" } = {},
) {
  const lines = receiptProductParts(note);
  const sep = separator || "-".repeat(32);
  return lines
    .flatMap((line) => [`${indent}> ${line}`, `${indent}${sep}`])
    .join("\n");
}

function receiptTextForTx(t) {
  const s = receiptSettings();
  const tanggal = `${dateID(txDate(t))} ${timeID(ms(t))}`;
  const kasir = isRismaSpecialUser() ? (t.name || t.user || "-") : (state.user?.name || state.user?.username || t.name || t.user || "-");
  const nominal = Number(t.amount || 0);
  const pay = txPaymentLabel(t.paymentMethod || t.paymentLabel);
  const paymentLine = pay ? `\n${receiptSummaryLine("Bayar", pay)}` : "";
  const productLabel = cleanReceiptLine(
    s.productLabel || "Produk",
    "Produk",
    12,
  );
  return `${receiptHeaderLines(s)}
--------------------------------
${receiptLabel(s.dateLabel)} ${tanggal}
${receiptLabel(s.cashierLabel)} ${kasir}
${productLabel}:
${receiptProductNumbered(t.note)}

${receiptSummaryLine("Total Bayar", `Rp ${rp(nominal)}`)}${paymentLine}
--------------------------------
${receiptFooterLines(s)}${receiptBottomFeed(s)}
`;
}

let receiptPreviewText = "";
let receiptPreviewTitle = "Struk Transaksi";

function printReceiptFromTx(id) {
  const t = findTxById(id);
  if (!t) return toast("Transaksi tidak ditemukan");
  const isDigital = isPpobTx(t) || isZidStoreTx(t);
  const text = isDigital ? receiptTextForPpob(t) : receiptTextForTx(t);
  openReceiptPreview(text, `Struk · ${dateID(txDate(t))}`);
}

function receiptTextForTodayTransactions() {
  const s = receiptSettings();
  const items = [...historyTx()].filter(t => !isDigitalTxUnsettled(t)).sort((a, b) => ms(a) - ms(b));
  const tanggal = dateID(todayKey());
  const kasir = state.user?.name || state.user?.username || "-";
  const total = items.reduce((sum, t) => sum + settledTxAmount(t), 0);
  const rows = items
    .map((t, i) => {
      const no = String(i + 1).padStart(2, "0");
      const status = t.pending === true ? " (MENUNGGU SYNC)" : "";
      const produk = receiptProductNumbered(t.note, "    ");
      const pay = txPaymentLabel(t.paymentMethod || t.paymentLabel);
      const payLine = pay
        ? `\n${receiptSummaryLine("Bayar", pay, "    ")}`
        : "";
      const kasirLine = isRismaSpecialUser() ? `\n    (Oleh: ${t.name || t.user || "-"})` : "";
      return `${no}. ${timeID(ms(t))}${kasirLine}${status}\n    Produk:\n${produk}\n${receiptSummaryLine("Total Bayar", `Rp ${rp(t.amount)}`, "    ")}${payLine}`;
    })
    .join("\n\n");
  return `${receiptHeaderLines(s)}
${s.dailyTitle}
--------------------------------
${receiptLabel(s.dateLabel)} ${tanggal}
${receiptLabel(s.cashierLabel)} ${kasir}
${receiptLabel(s.countLabel)} ${items.length} trx
--------------------------------
${rows}
--------------------------------
${receiptSummaryLine(s.totalLabel || "TOTAL BAYAR", `Rp ${rp(total)}`)}
--------------------------------
${receiptFooterLines(s)}${receiptBottomFeed(s)}
`;
}

function printTodayTransactions() {
  const items = historyTx();
  if (!items.length) return toast("Belum ada transaksi hari ini");
  const text = receiptTextForTodayTransactions();
  openReceiptPreview(text, `Semua Transaksi • ${dateID(todayKey())}`);
}

function openReceiptPreview(text, title = "Struk Transaksi") {
  receiptPreviewText = String(text || "");
  receiptPreviewTitle = String(title || "Struk Transaksi");
  document.getElementById("receiptPreviewOverlay")?.remove();
  const overlay = document.createElement("div");
  overlay.id = "receiptPreviewOverlay";
  overlay.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box";
  overlay.innerHTML = `
    <div style="background:#fff;color:#111827;border-radius:16px;width:100%;max-width:420px;max-height:90vh;display:flex;flex-direction:column;padding:18px;box-sizing:border-box;box-shadow:0 20px 50px rgba(0,0,0,.35)">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px">
        <div style="font-weight:800;font-size:16px">${esc(receiptPreviewTitle)}</div>
        <button type="button" id="receiptPreviewClose" aria-label="Tutup" style="border:0;background:#f3f4f6;color:#111827;width:32px;height:32px;border-radius:999px;font-size:16px;font-weight:800;cursor:pointer;flex:none">×</button>
      </div>
      <div style="font-size:12.5px;color:#6b7280;margin-bottom:10px">Preview dulu. Bisa dibagikan atau langsung dicetak ke printer Android.</div>
      <div style="background:#f8fafc;border:1px solid #e5e7eb;border-radius:12px;padding:12px;overflow:auto;flex:1;min-height:0">
        <pre style="margin:0;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;line-height:1.45;white-space:pre;color:#111827">${esc(receiptPreviewText)}</pre>
      </div>
      <div style="display:flex;gap:10px;margin-top:14px">
        <button type="button" onclick="shareReceiptText()" style="flex:1;border:1px solid #d1d5db;background:#fff;color:#111827;border-radius:12px;padding:12px;font-weight:800;cursor:pointer">Bagikan</button>
        <button type="button" onclick="nativePrintReceiptText()" style="flex:1;border:1px solid #00AA13;background:#00AA13;color:#fff;border-radius:12px;padding:12px;font-weight:800;cursor:pointer">Cetak</button>
      </div>
    </div>`;
  overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
  overlay.querySelector("#receiptPreviewClose")?.addEventListener("click", () => overlay.remove());
}

async function copyReceiptText() {
  const text = receiptPreviewText || "";
  if (!text) return toast("Struk kosong");
  try {
    if (window.Android && typeof window.Android.copyReceipt === "function") {
      window.Android.copyReceipt(text);
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast("Struk disalin");
  } catch (e) {
    console.log(text);
    toast("Gagal salin, struk tampil di console");
  }
}

async function shareReceiptText() {
  const text = receiptPreviewText || "";
  if (!text) return toast("Struk kosong");
  try {
    if (window.Android && typeof window.Android.shareReceipt === "function") {
      window.Android.shareReceipt(text);
      return;
    }
    if (navigator.share) {
      await navigator.share({ title: receiptPreviewTitle, text });
      return;
    }
    await copyReceiptText();
    toast("Share belum tersedia, struk disalin");
  } catch (e) {
    if (String(e?.name || "") !== "AbortError") toast("Gagal bagikan struk");
  }
}

function nativePrintReceiptText() {
  const text = receiptPreviewText || "";
  if (!text) return toast("Struk kosong");
  if (window.Android && typeof window.Android.printReceipt === "function") {
    window.Android.printReceipt(text);
    return;
  }
  toast("Cetak Android aktif jika dibuka dari APK Android Studio");
}
function directPrintReceiptText(text, title = "Struk Transaksi") {
  receiptPreviewText = String(text || "");
  receiptPreviewTitle = String(title || "Struk Transaksi");
  nativePrintReceiptText();
}

function browserPrintReceiptText() {
  const text = receiptPreviewText || "";
  if (!text) return toast("Struk kosong");
  if (window.Android && typeof window.Android.printPdf === "function") {
    window.Android.printPdf(receiptPreviewTitle || "Struk Transaksi", text);
    return;
  }
  toast(
    "Print/PDF tersedia di APK Android Studio. Untuk browser pakai Salin/Bagikan.",
  );
}

window.loadAdminTransactions = async (showNotice) => {
  if (!state.data.opsAccess) return;
  try {
    const { data } = await cashDrawerClient.from("transactions")
      .select("id,amount,type,description,date,category_name")
      .eq("owner_id", KAS_PRIBADI_OWNER_ID)
      .eq("date", todayKey());
    state.data.adminTransactions = data || [];
    render();
    if (document.getElementById("customOpsModalWrap")?.classList.contains("show") && typeof window.renderOpsTodayList === "function") {
      window.renderOpsTodayList();
    }
    if (document.getElementById("customCashOutModalWrap")?.classList.contains("show") && typeof window.renderCashOutTodayList === "function") {
      window.renderCashOutTodayList();
    }
    if (showNotice) toast("Data Cash Fisik direfresh");
  } catch(e) {
    if (showNotice) toast("Gagal refresh Cash Fisik", true);
  }
};

let currentCashOutType = "qris";

window.setCashOutType = (type) => {
  currentCashOutType = type;
  const qBtn = document.getElementById("cashout-type-qris");
  const tBtn = document.getElementById("cashout-type-tabungan");
  if (qBtn) {
    qBtn.style.background = type === "qris" ? "#dbeafe" : "#f1f5f9";
    qBtn.style.color = type === "qris" ? "#1d4ed8" : "#64748b";
    qBtn.style.borderColor = type === "qris" ? "#111" : "#cbd5e1";
  }
  if (tBtn) {
    tBtn.style.background = type === "tabungan" ? "#fef3c7" : "#f1f5f9";
    tBtn.style.color = type === "tabungan" ? "#b45309" : "#64748b";
    tBtn.style.borderColor = type === "tabungan" ? "#111" : "#cbd5e1";
  }
};

window.renderCashOutTodayList = () => {
  const tx = state.data.adminTransactions || [];
  const rows = tx.filter(t => t.type === 'expense' && (String(t.description).startsWith("[CASHOUT:qris]") || String(t.description).startsWith("[CASHOUT:tabungan]")));
  rows.sort((a,b) => b.id - a.id);
  const total = rows.reduce((s,t) => s + Number(t.amount || 0), 0);
  const te = document.getElementById('cashOutTodayTotal');
  if(te) te.innerText = rp(total);
  
  const list = document.getElementById('cashOutTodayList');
  if(!list) return;
  
  if(!rows.length) {
    list.innerHTML = '<div class="empty" style="font-size:12px;padding:14px;text-align:center;color:#758071">Belum ada QRIS/Tabungan hari ini</div>';
    return;
  }
  
  list.innerHTML = rows.map(t => {
    const isQris = String(t.description).startsWith("[CASHOUT:qris]");
    const tp = isQris ? 'qris' : 'tabungan';
    const label = isQris ? 'QRIS' : 'Tabungan';
    let desc = String(t.description).replace("[CASHOUT:qris] ", "").replace("[CASHOUT:tabungan] ", "");
    if(desc === "[CASHOUT:qris]" || desc === "[CASHOUT:tabungan]") desc = label;
    
    const badgeStyle = isQris ? "background:#dbeafe; color:#1d4ed8; border:1px solid #bfdbfe;" : "background:#fef3c7; color:#b45309; border:1px solid #fde68a;";
    
    return `<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:9px 10px; border:1px solid #e5e7eb; border-radius:13px; margin-bottom:7px; background:white;">
      <div style="min-width:0;flex:1;display:flex;align-items:center;gap:7px">
        <span style="display:inline-flex; align-items:center; padding:2px 6px; border-radius:999px; font-size:9px; font-weight:800; ${badgeStyle}">${label}</span>
        <div style="min-width:0">
          <b style="font-size:13px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${desc}</b>
          <span style="font-size:10px;color:var(--muted)">${String(t.date).slice(0,10)}</span>
        </div>
      </div>
      <b class="num" style="font-size:14px;color:#2563eb;white-space:nowrap">-${rp(t.amount)}</b>
      <button class="x" style="color:var(--red);font-size:18px;padding:4px 8px; border:none; background:transparent; cursor:pointer;" onclick="deleteCashOut(${t.id})" aria-label="Hapus" title="Hapus">✕</button>
    </div>`;
  }).join('');
};

window.deleteCashOut = async (id) => {
  const tx = state.data.adminTransactions || [];
  const t = tx.find(x => x.id === id);
  if (!t) return toast("Data tidak ditemukan");
  
  const desc = String(t.description || "");
  if (desc.includes("[AUTO-QRIS:") || /QRIS\s+otomatis\s+kasir/i.test(desc)) {
    return toast("QRIS otomatis tidak bisa dihapus di sini. Hapus transaksi aslinya dari aplikasi staff.", true);
  }

  window.closeCashOutModal();
  setTimeout(async () => {
    const p = await pinAsk(`Hapus transaksi Rp ${rp(t.amount)}?`);
    if (!p) {
      setTimeout(() => window.openCashOutModal(), 200);
      return;
    }
    const pinCheck = await verifyStaffPinOnServer(p);
    if (!pinCheck.ok) {
      toast(pinCheck.error || "PIN salah", true);
      setTimeout(() => window.openCashOutModal(), 200);
      return;
    }
    try {
      const { error } = await cashDrawerClient.from("transactions").delete().match({ id, owner_id: KAS_PRIBADI_OWNER_ID });
      if (error) throw error;
      toast("QRIS/Tabungan dihapus");
      if (window.loadAdminTransactions) await window.loadAdminTransactions();
      setTimeout(() => window.openCashOutModal(), 200);
    } catch (e) {
      toast(e.message || "Gagal menghapus", true);
      setTimeout(() => window.openCashOutModal(), 200);
    }
  }, 200);
};

window.addCashOut = async () => {
  const descRaw = document.getElementById("cashOutDesc")?.value?.trim() || "";
  const amount = Number(onlyDigits(document.getElementById("cashOutAmount")?.value || "0"));
  if (!amount || amount <= 0) return toast("Nominal tidak valid", true);
  
  
  try {
    const payload = {
      id: Date.now(),
      owner_id: KAS_PRIBADI_OWNER_ID,
      date: todayKey(),
      description: "[CASHOUT:" + currentCashOutType + "] " + descRaw,
      amount: amount,
      type: "expense",
      category_name: "Pengurangan Cash"
    };
    const { error } = await cashDrawerClient.from("transactions").insert([payload]);
    if (error) throw error;
    toast("Pengeluaran tersimpan");
    
    document.getElementById("cashOutDesc").value = "";
    document.getElementById("cashOutAmount").value = "";
    
    if (window.loadAdminTransactions) await window.loadAdminTransactions();
    if (document.getElementById("cashOutTodayList")) renderCashOutTodayList();
    if (document.getElementById("cashOutCashFisikVal")) window.openCashOutModal();
  } catch(e) {
    toast(e.message || "Gagal menyimpan", true);
  } finally {
    
  }
};

window.saveOpsExpense = async () => {
  const descInput = document.getElementById("opsDescInput");
  const amountInput = document.getElementById("opsAmountInput");
  const desc = descInput?.value?.trim();
  const amount = Number(onlyDigits(amountInput?.value || "0"));
  if (!desc) return toast("Deskripsi harus diisi", true);
  if (!amount || amount <= 0) return toast("Nominal minimal Rp 1", true);
  
  
  try {
    const payload = {
      id: Date.now(),
      owner_id: KAS_PRIBADI_OWNER_ID,
      date: todayKey(),
      description: "[OPS] " + desc,
      amount: amount,
      type: "expense",
      category_name: "Operasional Toko"
    };
    const { error } = await cashDrawerClient.from("transactions").insert([payload]);
    if (error) throw error;
    toast("Operasional tersimpan");
    
    if (descInput) descInput.value = "";
    if (amountInput) amountInput.value = "";
    
    if (window.loadAdminTransactions) await window.loadAdminTransactions();
    if (document.getElementById("opsTodayList")) renderOpsTodayList();
  } catch(e) {
    toast(e.message || "Gagal menyimpan", true);
  }
};

function isStaffLaciMovedTx(t) {
  if (!t || t.type !== 'expense') return false;
  const desc = String(t.description || '');
  if (desc.startsWith("[CASHOUT:") || desc.startsWith("[ADJ-CASH:") || desc.startsWith("[OPS]")) return false;
  return /\[SUMBER:LACI\]/i.test(desc);
}

function cleanStaffLaciMovedDesc(t) {
  return String(t?.description || '')
    .replace(/\[BELANJA_TOKO\]\s*/gi, '')
    .replace(/\[SUMBER:LACI\]\s*/gi, '')
    .replace(/^\[OPS\]\s*/i, '')
    .trim() || getStaffLaciMovedCategoryLabel(t);
}

function getStaffLaciMovedCategoryLabel(t) {
  const cat = String(t?.category_name || '').trim();
  if (cat) return cat;
  return /\[BELANJA_TOKO\]/i.test(String(t?.description || '')) ? 'Belanja Barang Toko' : 'Kategori Lain (Admin)';
}

window.renderOpsTodayList = () => {
  const tx = state.data.adminTransactions || [];
  const opsRows = tx.filter(t => t.type === 'expense' && !isStaffLaciMovedTx(t) && String(t.description).startsWith("[OPS]"));
  const movedRows = tx.filter(t => isStaffLaciMovedTx(t));
  opsRows.sort((a,b) => b.id - a.id);
  movedRows.sort((a,b) => b.id - a.id);
  const opsTotal = opsRows.reduce((s,t) => s + Number(t.amount || 0), 0);
  const movedTotal = movedRows.reduce((s,t) => s + Number(t.amount || 0), 0);
  const te = document.getElementById('opsTodayTotal');
  if (te) te.innerText = rp(opsTotal + movedTotal);
  const list = document.getElementById('opsTodayList');
  if (!list) return;
  if (!opsRows.length && !movedRows.length) {
    list.innerHTML = '<div style="padding:16px;text-align:center;color:var(--muted);font-size:13px;font-weight:600;">Belum ada operasional hari ini</div>';
    return;
  }
  const opsHtml = opsRows.map(t => {
    const desc = String(t.description || '').replace("[OPS]", "").trim();
    return `<div style="display:flex;align-items:center;padding:12px 14px;background:var(--card);border:1.5px solid var(--line);border-radius:12px;margin-bottom:8px;">
      <div style="flex:1;min-width:0">
        <b style="font-size:14px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text);font-weight:800;margin-bottom:2px;">${esc(desc)}</b>
        <small style="color:var(--muted);font-size:11.5px;font-weight:600;">${dateID(String(t.date))}</small>
      </div>
      <b style="color:var(--red);font-size:14px;margin-right:16px;font-family:monospace;font-weight:800;">-${rp(t.amount)}</b>
      <button style="background:transparent;border:none;font-size:20px;padding:0;cursor:pointer;line-height:1;display:flex;align-items:center;" onclick="deleteOpsExpense(${t.id})" aria-label="Hapus">&#128465;&#65039;</button>
    </div>`;
  }).join('');

  const movedHtml = movedRows.length ? `
    <div style="margin-top:${opsRows.length ? '10px' : '0'};padding:8px 10px 6px;border-radius:12px;background:#faf5ff;border:1px solid #e9d5ff;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <span style="font-size:11px;font-weight:900;color:#6d28d9;letter-spacing:0.2px;">DIPINDAH KATEGORI ADMIN · TETAP POTONG LACI</span>
        <b class="num" style="font-size:12px;font-weight:900;color:#6d28d9;">Rp ${rp(movedTotal)}</b>
      </div>
      ${movedRows.map(t => {
        const desc = cleanStaffLaciMovedDesc(t);
        const catLabel = getStaffLaciMovedCategoryLabel(t);
        return `<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:#ffffff;border:1.5px solid #e9d5ff;border-radius:10px;margin-bottom:6px;">
          <div style="flex:1;min-width:0">
            <b style="font-size:13.5px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text);font-weight:800;margin-bottom:3px;">${esc(desc)}</b>
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <small style="color:var(--muted);font-size:11px;font-weight:600;">${dateID(String(t.date))}</small>
              <span style="display:inline-flex;align-items:center;padding:2px 7px;border-radius:999px;font-size:10px;font-weight:800;background:#f3e8ff;color:#6d28d9;border:1px solid #d8b4fe;">${esc(catLabel)} · Uang Laci</span>
            </div>
          </div>
          <div style="text-align:right;flex-shrink:0;">
            <b style="color:#6d28d9;font-size:13.5px;font-family:monospace;font-weight:800;display:block;">-${rp(t.amount)}</b>
            <small style="font-size:9.5px;color:#7c3aed;font-weight:800;">Tercatat</small>
          </div>
        </div>`;
      }).join('')}
    </div>
  ` : '';

  list.innerHTML = opsHtml + movedHtml;
};

window.deleteOpsExpense = async (id) => {
  const tx = state.data.adminTransactions || [];
  const t = tx.find(x => x.id === id);
  if (!t) return toast("Data operasional tidak ditemukan");

  window.closeOpsModal();
  setTimeout(async () => {
    const p = await pinAsk(`Hapus operasional Rp ${rp(t.amount)}?`);
    if (!p) {
      setTimeout(() => window.openOpsModal(), 200);
      return;
    }
    const pinCheck = await verifyStaffPinOnServer(p);
    if (!pinCheck.ok) {
      toast(pinCheck.error || "PIN salah", true);
      setTimeout(() => window.openOpsModal(), 200);
      return;
    }
    try {
      const { error } = await cashDrawerClient.from("transactions").delete().eq("owner_id", KAS_PRIBADI_OWNER_ID).eq("id", id);
      if (error) throw error;
      toast("Operasional toko dihapus");
      if (window.loadAdminTransactions) await window.loadAdminTransactions();
      setTimeout(() => window.openOpsModal(), 200);
    } catch(e) {
      toast(e.message || "Gagal menghapus", true);
      setTimeout(() => window.openOpsModal(), 200);
    }
  }, 200);
};

window.closeOpsModal = () => {
  const m = document.getElementById("customOpsModalWrap");
  if (m) m.classList.remove("show");
};

window.toggleOpsCard = () => {
  if (!state.data.opsAccess) return;
  state.data.opsCardOpen = !state.data.opsCardOpen;
  render();
};

window.openOpsModal = () => {
  if (!state.data.opsAccess) {
    return toast("Hanya staff dengan akses Operasional yang bisa menulis Ops.", true);
  }
  let m = document.getElementById("customOpsModalWrap");
  if (!m) {
    m = document.createElement("div");
    m.id = "customOpsModalWrap";
    m.className = "modal-wrap";
    m.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" style="padding:20px; background:var(--card); border-radius:24px; max-width:400px; width:90%; box-sizing:border-box; position:relative; box-shadow: 0 10px 40px rgba(0,0,0,0.15); border: 1.5px solid var(--line);">
        <button style="position:absolute; top:16px; right:16px; background:transparent; border:none; font-size:24px; color:var(--muted); cursor:pointer; padding:4px;" onclick="closeOpsModal()">×</button>
        <div style="margin-bottom:16px; padding-right:24px;">
          <h3 style="margin:0 0 4px 0; font-size:17px; color:var(--text); font-weight:800;">Pengeluaran Operasional Toko</h3>
          <small style="color:var(--muted); font-size:11.5px; font-weight:700; display:block; line-height:1.3;">Mengurangi pendapatan hari ini &bull; Masuk total pengeluaran</small>
        </div>
        <div style="margin-bottom:12px;">
          <input id="opsDescInput" type="text" placeholder="Misal: plastik, bensin, dll" style="width:100%; box-sizing:border-box; font-size:15px; padding:12px 14px; border:1.5px solid var(--line); border-radius:12px; background:var(--card2); color:var(--text); outline:none; font-weight:600;">
        </div>
        <div style="margin-bottom:16px;">
          <input id="opsAmountInput" type="tel" inputmode="numeric" placeholder="Nominal" oninput="formatRupiahInput(this)" style="width:100%; box-sizing:border-box; font-size:18px; font-weight:800; padding:12px 14px; border:1.5px solid var(--line); border-radius:12px; background:var(--card2); color:var(--text); outline:none; font-family:monospace;">
        </div>
        <div style="display:flex; gap:10px; margin-bottom:20px;">
          <button style="flex:1; background:var(--card2); color:var(--text); border:1.5px solid var(--line); font-size:15px; font-weight:800; border-radius:12px; padding:12px; cursor:pointer;" onclick="closeOpsModal()">Batal</button>
          <button style="flex:1.5; background:#b45309; color:#fff; border:none; font-size:15px; font-weight:800; border-radius:12px; padding:12px; cursor:pointer;" onclick="saveOpsExpense()">Simpan</button>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; padding:0 4px;">
          <b style="font-size:14px; color:var(--text); font-weight:800;">Operasional Hari Ini</b>
          <span id="opsTodayTotal" style="font-size:15px; color:#b45309; font-weight:900; font-family:monospace;">Rp 0</span>
        </div>
        <div id="opsTodayList" style="max-height:35vh; overflow-y:auto; margin-bottom:16px; display:flex; flex-direction:column; gap:0;"></div>
        <button style="width:100%; background:var(--card2); color:var(--text); border:1.5px solid var(--line); font-size:15px; font-weight:800; border-radius:12px; padding:12px; cursor:pointer;" onclick="closeOpsModal()">Tutup</button>
      </div>
    `;
    document.body.appendChild(m);
  }
  
  const d = document.getElementById("opsDescInput");
  const a = document.getElementById("opsAmountInput");
  if (d) d.value = "";
  if (a) a.value = "";
  
  m.classList.add("show");
  setTimeout(() => {
    if (d) d.focus();
    renderOpsTodayList();
  }, 50);
};

function getTodayCashFisik() {
  const tx = state.data.adminTransactions || [];
  let opsTotal = 0;
  let qrisTotal = 0;
  let tabunganTotal = 0;
  let lainnyaTotal = 0;
  let laciMovedTotal = 0;
  let bonusTotal = 0;
  for (const t of tx) {
    if (t.type === 'expense') {
      const desc = String(t.description || '');
      if (desc.startsWith("[OPS]") && !isStaffLaciMovedTx(t)) opsTotal += Number(t.amount || 0);
      else if (desc.startsWith("[CASHOUT:qris]")) {
        // Abaikan auto-qris dari DB2 biar gak dobel
        if (!desc.includes('[AUTO-QRIS:') && !/QRIS\s+otomatis\s+kasir/i.test(desc)) {
          qrisTotal += Number(t.amount || 0);
        }
      }
      else if (desc.startsWith("[CASHOUT:tabungan]")) tabunganTotal += Number(t.amount || 0);
      else if (desc.startsWith("[CASHOUT:bonus]")) bonusTotal += Number(t.amount || 0);
      else if (desc.startsWith("[CASHOUT:lainnya]")) lainnyaTotal += Number(t.amount || 0);
      else if (isStaffLaciMovedTx(t)) laciMovedTotal += Number(t.amount || 0);
    }
  }

  // Hitung juga penarikan bonus laci yang sudah di-ACC hari ini dari state.data.manual
  const todayApprovedBonusWd = (state.data.manual || [])
    .filter(b => {
      if (deleted(b)) return false;
      if (!isBonusWithdrawalRow(b)) return false;
      if (manualBonusDate(b) !== todayKey()) return false;
      const st = String(b.status || "").toLowerCase().trim();
      if (st === "deleted" || st === "canceled" || st === "rejected") return false;
      return st === "approved" || st === "success" || (!b.status && b.source === BONUS_WITHDRAWAL_TYPE);
    })
    .reduce((sum, b) => sum + bonusWithdrawalAmount(b), 0);
  const finalBonusWdTotal = Math.max(bonusTotal, todayApprovedBonusWd);

  const allFirebaseTx = state.data.targetTx || [];
  
  const todayFbTxs = allFirebaseTx.filter(t => !deleted(t) && !isDigitalTxUnsettled(t) && (t.dateKey || t.date) === todayKey());
  const globalFbTotal = todayFbTxs.reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const globalFbQrisTotal = todayFbTxs
    .filter(t => {
      const pm = String(t.paymentMethod || t.paymentLabel || "").toLowerCase();
      return pm.includes("qris") || pm.includes("transfer");
    })
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const latestAudit = state.data.cashDrawer;
  let adjustmentAmount = 0;
  if (latestAudit && latestAudit.status !== 'pas') {
    const adjPrefix = `[ADJ-CASH:${latestAudit.id}]`;
    const hasTx = tx.some(t => String(t.description || '').startsWith(adjPrefix));
    if (hasTx) {
      adjustmentAmount = tx.filter(t => String(t.description || '').startsWith(adjPrefix))
        .reduce((sum, t) => sum + (t.type === 'income' ? Number(t.amount || 0) : -Number(t.amount || 0)), 0);
    } else {
      adjustmentAmount = Number(latestAudit.adjustmentAmount || 0);
    }
  }

  // qrisTotal asli = (qris manual dari DB2) + (qris live dari Firebase)
  const finalQrisTotal = qrisTotal + globalFbQrisTotal;

  const rawBase = globalFbTotal - opsTotal - finalQrisTotal - tabunganTotal - lainnyaTotal - laciMovedTotal - finalBonusWdTotal;
  const baseAmount = rawBase;
  const cashFisik = baseAmount + adjustmentAmount;
  return { cashFisik, opsTotal, laciMovedTotal, qrisTotal: finalQrisTotal, tabunganTotal, bonusTotal: finalBonusWdTotal, globalFbTotal };
}

window.openCashOutModal = () => {
  if (!state.data.opsAccess) {
    return toast("Hanya staff dengan akses Operasional yang bisa menulis QRIS Ops.", true);
  }
  const { cashFisik, qrisTotal, tabunganTotal } = getTodayCashFisik();

  let m = document.getElementById("customCashOutModalWrap");
  if (!m) {
    m = document.createElement("div");
    m.id = "customCashOutModalWrap";
    m.className = "modal-wrap";
    m.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" style="padding:20px; background:var(--card); border-radius:24px; max-width:420px; width:90%; box-sizing:border-box; position:relative; box-shadow: 0 10px 40px rgba(0,0,0,0.15); border: 1.5px solid var(--line);">
        <button style="position:absolute; top:16px; right:16px; background:transparent; border:none; font-size:24px; color:var(--muted); cursor:pointer; padding:4px;" onclick="closeCashOutModal()">×</button>
        <div style="margin-bottom:16px; padding-right:24px;">
          <h3 style="margin:0 0 4px 0; font-size:17px; color:var(--text); font-weight:800;">Pengurangan Cash</h3>
          <small style="color:#2563eb; font-size:11.5px; font-weight:700; display:block; line-height:1.3;">QRIS & Tabungan tidak dihitung pengeluaran bisnis</small>
        </div>
        
        <div style="background:#eff6ff;border:1.5px solid #bfdbfe;border-radius:14px;padding:14px 16px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center">
          <div>
            <div style="font-size:11px;font-weight:900;color:#1d4ed8;margin-bottom:2px">CASH DI TANGAN HARI INI</div>
            <div class="num" id="cashOutCashFisikVal" style="font-size:24px;font-weight:900;color:${cashFisik < 0 ? 'var(--red)' : '#1d4ed8'}">Rp ${rp(cashFisik)}</div>
          </div>
          <div style="text-align:right;font-size:11.5px;color:#4b5563;font-weight:800;line-height:1.8">
            <div>QRIS: <span class="num" id="cashOutQrisVal" style="color:#2563eb">Rp ${rp(qrisTotal)}</span></div>
            <div>Tabungan: <span class="num" id="cashOutTabunganVal" style="color:#854d0e">Rp ${rp(tabunganTotal)}</span></div>
          </div>
        </div>
        
        <div style="display:flex; gap:10px; margin-bottom:16px;">
          <button id="cashout-type-qris" style="flex:1; font-size:15px; padding:12px; background:#dbeafe; color:#1d4ed8; border:2px solid #111; border-radius:12px; font-weight:800; cursor:pointer; box-shadow:2px 2px 0 #111;" onclick="setCashOutType('qris')">&#128241; QRIS</button>
          <button id="cashout-type-tabungan" style="flex:1; font-size:15px; padding:12px; background:var(--card2); color:var(--muted); border:2px solid var(--line); border-radius:12px; font-weight:800; cursor:pointer; box-shadow:2px 2px 0 var(--line);" onclick="setCashOutType('tabungan')">&#127976; Tabungan</button>
        </div>
        
        <div style="margin-bottom:12px;">
          <input type="text" id="cashOutDesc" class="input" placeholder="Keterangan (opsional)" style="width:100%; box-sizing:border-box; font-size:15px; padding:12px 14px; border:1.5px solid var(--line); border-radius:12px; background:var(--card2); color:var(--text); outline:none; font-weight:600;">
        </div>
        <div style="margin-bottom:16px;">
          <input type="tel" id="cashOutAmount" class="input" placeholder="Nominal" inputmode="numeric" oninput="formatRupiahInput(this)" style="width:100%; box-sizing:border-box; font-size:18px; font-weight:800; padding:12px 14px; border:1.5px solid var(--line); border-radius:12px; background:var(--card2); color:var(--text); outline:none; font-family:monospace;">
        </div>
        
        <div style="display:flex; gap:10px; margin-bottom:20px;">
          <button style="flex:1; background:var(--card2); color:var(--text); border:1.5px solid var(--line); font-size:15px; font-weight:800; border-radius:12px; padding:12px; cursor:pointer;" onclick="closeCashOutModal()">Batal</button>
          <button style="flex:1.5; background:#2563eb; color:#fff; border:none; font-size:15px; font-weight:800; border-radius:12px; padding:12px; cursor:pointer;" onclick="addCashOut()">Simpan</button>
        </div>
        
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; padding:0 4px;">
          <b style="font-size:14px; color:var(--text); font-weight:800;">Cash Keluar Hari Ini</b>
          <span id="cashOutTodayTotal" style="font-size:15px; color:#2563eb; font-weight:900; font-family:monospace;">Rp 0</span>
        </div>
        <div id="cashOutTodayList" style="max-height:35vh; overflow-y:auto; margin-bottom:16px; display:flex; flex-direction:column; gap:0;"></div>
        <button style="width:100%; background:var(--card2); color:var(--text); border:1.5px solid var(--line); font-size:15px; font-weight:800; border-radius:12px; padding:12px; cursor:pointer;" onclick="closeCashOutModal()">Tutup</button>
      </div>
    `;
    document.body.appendChild(m);
  } else {
    // update dynamic values if modal exists
    const cashOutCashFisikVal = document.getElementById("cashOutCashFisikVal");
    const cashOutQrisVal = document.getElementById("cashOutQrisVal");
    const cashOutTabunganVal = document.getElementById("cashOutTabunganVal");
    if (cashOutCashFisikVal) {
      cashOutCashFisikVal.innerText = 'Rp ' + rp(cashFisik);
      cashOutCashFisikVal.style.color = cashFisik < 0 ? 'var(--red)' : '#1d4ed8';
    }
    if (cashOutQrisVal) cashOutQrisVal.innerText = 'Rp ' + rp(qrisTotal);
    if (cashOutTabunganVal) cashOutTabunganVal.innerText = 'Rp ' + rp(tabunganTotal);
  }
  
  const d = document.getElementById("cashOutDesc");
  const a = document.getElementById("cashOutAmount");
  if (d) d.value = "";
  if (a) a.value = "";
  
  m.classList.add("show");
  setCashOutType('qris');
  setTimeout(() => renderCashOutTodayList(), 50);
};

window.closeCashOutModal = () => {
  const m = document.getElementById("customCashOutModalWrap");
  if (m) m.classList.remove("show");
};

window.openStaffBonusWdListModal = () => {
  const d = todayKey();
  const allWd = (state.data.manual || []).filter(b => 
    !deleted(b) && 
    isBonusWithdrawalRow(b) && 
    b.status !== "deleted" &&
    b.status !== "canceled" &&
    recordMatchesCurrentAccount(b) && 
    (manualBonusDate(b) === d || String(b.dateKey || "").slice(0, 10) === d)
  );

  const approvedList = allWd.filter(b => b.status === "approved" || b.status === "success" || (!b.status && b.source === BONUS_WITHDRAWAL_TYPE));
  const totalApproved = approvedList.reduce((s, b) => s + bonusWithdrawalAmount(b), 0);

  let rowsHtml = "";
  if (!allWd.length) {
    rowsHtml = `<div style="text-align:center;padding:24px 10px;color:#64748b;font-size:12px;">Belum ada penarikan bonus laci hari ini (${dID(d)})</div>`;
  } else {
    rowsHtml = allWd.map(b => {
      const amt = bonusWithdrawalAmount(b);
      const st = b.status || "approved";
      const isApproved = st === "approved" || st === "success" || (!b.status && b.source === BONUS_WITHDRAWAL_TYPE);
      const isPending = st === "pending";
      const sName = b.name || b.user || "Staff";
      const note = b.note || "Tarik uang laci";
      const timeStr = b.createdAtMs ? new Date(b.createdAtMs).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : "";
      
      const badgeBg = isApproved ? "#dcfce7" : (isPending ? "#fef3c7" : "#fee2e2");
      const badgeColor = isApproved ? "#15803d" : (isPending ? "#b45309" : "#b91c1c");
      const badgeText = isApproved ? "Disetujui Admin" : (isPending ? "Menunggu ACC" : "Ditolak");

      return `
        <div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="min-width:0;flex:1;">
            <div style="display:flex;align-items:center;gap:6px;">
              <span style="font-size:12px;font-weight:900;color:#1e293b;">${esc(sName)}</span>
              <span style="font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:6px;background:${badgeBg};color:${badgeColor};">${badgeText}</span>
            </div>
            <div style="font-size:11px;color:#64748b;margin-top:2px;">${esc(note)}${timeStr ? ` • ${timeStr}` : ''}</div>
          </div>
          <b class="num" style="font-size:14px;font-weight:950;color:${isApproved ? '#059669' : '#64748b'};white-space:nowrap;">Rp ${rp(amt)}</b>
        </div>
      `;
    }).join("");
  }

  const body = `
    <div style="padding:10px 0 16px;">
      <div style="background:#f0fdf4;border:1.5px solid #86efac;border-radius:14px;padding:12px 14px;margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;">
        <div>
          <div style="font-size:10px;font-weight:800;color:#15803d;text-transform:uppercase;">Total Withdraw Bonus Disetujui</div>
          <div style="font-size:18px;font-weight:950;color:#166534;margin-top:2px;">Rp ${rp(totalApproved)}</div>
        </div>
        <div style="font-size:11px;color:#15803d;font-weight:700;">Hari ini</div>
      </div>
      <div style="max-height:50vh;overflow-y:auto;padding-right:2px;">
        ${rowsHtml}
      </div>
    </div>
  `;

  modal("Withdraw Bonus Hari Ini", body, `<button type="button" class="btn primary block" style="height:44px;font-weight:900;border-radius:12px;" onclick="closeModal(true)">Tutup</button>`);
};

function getTodayReserveDrawerSummary() {
  const reserve = state.staffChangeReserve;
  if (!reserve || reserve.deleted) {
    return null;
  }
  const myKey = key(state.user?.username);
  const byMe = key(reserve.username) === myKey;
  const reserveTime = Number(reserve.created_at_ms || 0);
  const baseAmount = Number(reserve.amount || 0);
  const timeLabel = reserveTime
    ? new Date(reserveTime).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " WIB"
    : "";

  const map = new Map();
  for (const t of (state.data.targetTx || [])) {
    if (!deleted(t) && !isDigitalTxUnsettled(t) && txDate(t) === todayKey()) map.set(t.id, t);
  }
  for (const t of todayTx()) {
    if (!deleted(t) && !isDigitalTxUnsettled(t)) map.set(t.id, t);
  }
  let cashBaru = 0;
  for (const t of map.values()) {
    if (ms(t) <= reserveTime) continue;
    const pm = String(t.paymentMethod || t.paymentLabel || "").toLowerCase();
    if (!pm.includes("qris") && !pm.includes("transfer")) {
      cashBaru += Number(t.amount || 0);
    }
  }
  const totalKembalian = baseAmount + cashBaru;
  const authorName = String(reserve.user_name || reserve.username || "Staff").trim();
  const note = String(reserve.note || "").trim();
  return {
    id: reserve.id,
    reserve,
    byMe,
    authorName,
    timeLabel,
    baseAmount,
    cashBaru,
    totalKembalian,
    note,
  };
}

function opsAccessCard() {
  const canWriteOps = Boolean(state.data.opsAccess);
  const reserveInfo = getTodayReserveDrawerSummary();
  if (!canWriteOps && !reserveInfo) return "";

  const { cashFisik, opsTotal, laciMovedTotal, qrisTotal, bonusTotal } = getTodayCashFisik();
  const ydKeyNow = typeof yesterdayKey === "function" ? yesterdayKey() : "";
  const hasYdDrawerLoaded = Boolean(
    state.staffDrawerYesterday &&
    state.staffDrawerYesterday.loaded &&
    (!ydKeyNow || !state.staffDrawerYesterday.dk || state.staffDrawerYesterday.dk === ydKeyNow) &&
    typeof getYesterdayDrawerNominal === "function"
  );
  const ydNominal = hasYdDrawerLoaded ? Math.max(0, Number(getYesterdayDrawerNominal() || 0)) : 0;
  const isOpen = canWriteOps && state.data.opsCardOpen === true;
  const headerClickAttr = canWriteOps ? `onclick="toggleOpsCard()"` : "";
  const headerCursorStyle = canWriteOps ? "cursor:pointer;" : "";

  const cardWrapStyle = "background:#d6336c; border:none; border-radius:18px; padding:12px 14px; margin-bottom:10px; overflow:hidden; box-shadow:none; color:#ffffff;";

  const topContent = reserveInfo
    ? `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; ${headerCursorStyle}" ${headerClickAttr}>
        <div style="min-width:0;">
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:2px;">
            <span style="color:#ffffff; font-size:13.5px; font-weight:850;">${esc(reserveInfo.authorName)}</span>
            ${reserveInfo.timeLabel ? `<span style="font-size:11px; font-weight:600; color:rgba(255,255,255,0.86);">· ${esc(reserveInfo.timeLabel)}</span>` : ""}
          </div>
          ${reserveInfo.note ? `<div style="font-size:11px; color:rgba(255,255,255,0.86);">${esc(reserveInfo.note)}</div>` : ""}
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
          <span class="num" style="font-weight:900; color:#ffffff; font-size:17px;">Rp ${rp(reserveInfo.totalKembalian)}</span>
          ${canWriteOps ? `<span style="min-height:22px; display:inline-flex; align-items:center; gap:3px; font-size:9px; background:rgba(255,255,255,0.2); color:#ffffff; border:1px solid rgba(255,255,255,0.38); border-radius:999px; padding:2px 8px; font-weight:850; box-shadow:none;">Ops <span style="display:inline-block; transform:rotate(${isOpen ? '180deg' : '0deg'}); transition:transform 0.2s;">▾</span></span>` : ""}
        </div>
      </div>
    `
    : `
      <div style="display:flex; justify-content:space-between; align-items:center; cursor:pointer;" onclick="toggleOpsCard()">
        <div style="min-width:0;">
          <div style="font-size:10px; font-weight:900; color:rgba(255,255,255,0.82); text-transform:uppercase; letter-spacing:0.45px; margin:0 0 2px; line-height:1.1;">Cash Fisik Hari Ini</div>
          <div class="num" style="font-size:22px; color:${cashFisik < 0 ? '#fecaca' : '#ffffff'}; font-weight:950; line-height:1.08; letter-spacing:-0.5px;">Rp ${rp(cashFisik)}</div>
          ${(hasYdDrawerLoaded && ydNominal > 0) ? `<div class="num" style="font-size:10.5px; font-weight:700; color:rgba(255,255,255,0.9); margin-top:3px; line-height:1.2;">Sisa kemarin: Rp ${rp(ydNominal)} · Total laci: Rp ${rp(cashFisik + ydNominal)}</div>` : ""}
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <span style="min-height:24px; display:inline-flex; align-items:center; justify-content:center; font-size:8.8px; background:rgba(255,255,255,0.18); color:#ffffff; border:1px solid rgba(255,255,255,0.38); border-radius:999px; padding:3px 9px; font-weight:850; box-shadow:none; line-height:1; white-space:nowrap;">HARI INI</span>
          <span style="font-size:16px; color:#ffffff; font-weight:900; transition:transform 0.2s; display:inline-block; transform:rotate(${isOpen ? '180deg' : '0deg'});">▾</span>
        </div>
      </div>
    `;

  const opsExpandHtml = (canWriteOps && isOpen) ? `
      <div style="margin-top:10px; padding-top:10px; border-top:1px dashed rgba(255,255,255,0.28);">
        <div style="display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:7px; margin-bottom:8px; width:100%;">
          <button onclick="openOpsModal()" style="width:100%; min-height:30px; padding:6px 7px; font-size:10px; line-height:1; border-radius:999px; font-weight:900; border:1.5px solid #fdba74; box-shadow:none; cursor:pointer; white-space:nowrap; background:#fff3e0; color:#e8820c;">+ Ops</button>
          <button onclick="openCashOutModal()" style="width:100%; min-height:30px; padding:6px 7px; font-size:10px; line-height:1; border-radius:999px; font-weight:900; border:1.5px solid #bfdbfe; box-shadow:none; cursor:pointer; white-space:nowrap; background:#dbeafe; color:#1d4ed8;">+ QRIS</button>
        </div>
        <div class="small" style="font-size:10.2px; color:rgba(255,255,255,0.9); line-height:1.35; font-weight:800; background:rgba(255,255,255,0.12); border:1px solid rgba(255,255,255,0.24); border-radius:12px; padding:7px 8px; word-break:break-word; text-align:center;">${laciMovedTotal > 0 ? 'Operasional + Pindah Kategori - QRIS - Withdraw Bonus' : 'Operasional Toko - QRIS - Withdraw Bonus'}</div>
        <div style="margin-top:7px; border:1px solid #dbeafe; border-radius:14px; overflow:hidden; display:flex; flex-direction:column; background:white;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:7px 9px; border-bottom:1px solid #eef2ff;">
            <span style="font-size:10px; color:var(--muted); font-weight:900;">Operasional Toko</span>
            <b class="num" style="font-size:12.5px; font-weight:950; cursor:pointer; white-space:nowrap; color:#e8820c;" onclick="openOpsModal()">Rp ${rp(opsTotal)}</b>
          </div>
          ${laciMovedTotal > 0 ? `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:7px 9px; border-bottom:1px solid #eef2ff; background:#faf5ff;">
            <span style="font-size:10px; color:#6d28d9; font-weight:900;">Pindah Kategori (Uang Laci)</span>
            <b class="num" style="font-size:12.5px; font-weight:950; cursor:pointer; white-space:nowrap; color:#6d28d9;" onclick="openOpsModal()">Rp ${rp(laciMovedTotal)}</b>
          </div>` : ''}
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:7px 9px; border-bottom:1px solid #eef2ff;">
            <span style="font-size:10px; color:var(--muted); font-weight:900;">QRIS</span>
            <b class="num" style="font-size:12.5px; font-weight:950; cursor:pointer; white-space:nowrap; color:#2563eb;" onclick="openCashOutModal()">Rp ${rp(qrisTotal)}</b>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:7px 9px;">
            <span style="font-size:10px; color:var(--muted); font-weight:900;">Withdraw Bonus</span>
            <b class="num" style="font-size:12.5px; font-weight:950; cursor:pointer; white-space:nowrap; color:#059669;" onclick="openStaffBonusWdListModal()">Rp ${rp(bonusTotal || 0)}</b>
          </div>
        </div>
      </div>` : '';

  return `<div style="${cardWrapStyle}">${topContent}${opsExpandHtml}</div>`;
}

function applySamdexRemoteSettingsDoc(data, currentUsername = key(state.user?.username || "")) {
  if (!data || typeof data !== "object") {
    state.data.samdexRemoteAllowed = false;
    return false;
  }
  const enabled = data.enabled !== false;
  const map = data.allowedStaff && typeof data.allowedStaff === "object" ? data.allowedStaff : {};
  let allowed = false;
  if (enabled && currentUsername) {
    if (map[currentUsername] === true) {
      allowed = true;
    } else {
      for (const [k, v] of Object.entries(map)) {
        if (key(k) === currentUsername && v === true) {
          allowed = true;
          break;
        }
      }
    }
  }
  const changed = state.data.samdexRemoteAllowed !== allowed;
  state.data.samdexRemoteAllowed = allowed;
  return changed;
}

function canUseSamdexRemote() {
  if (!state.user) return false;
  if (isAdmin(state.user)) return true;
  if (state.data.samdexRemoteAllowed === true) return true;
  if (state.data.samdexRemoteAllowed === false) return false;
  try {
    return typeof window.AndroidStaff?.isRemoteAllowed === "function" && !!window.AndroidStaff.isRemoteAllowed();
  } catch (e) {
    return false;
  }
}

function samdexRemoteCard() {
  // Dipindahkan menjadi icon kecil di header atas (top-actions)
  return "";
}

window.openStaffIrTvModal = function () {
  if (!canUseSamdexRemote()) {
    toast("Kamu belum diizinkan mengakses Remote & IR TV");
    return;
  }
  if (typeof window.openSamdexIrTvModal === "function") {
    window.openSamdexIrTvModal();
    return;
  }
  toast("Modul Remote IR TV sedang dimuat, coba refresh halaman");
};

window.openStaffMousePad = function () {
  if (!canUseSamdexRemote()) { toast("Kamu belum diizinkan mengakses Mouse STB"); return; }
  if (typeof window.openSamdexMousePad === "function") { window.openSamdexMousePad(); return; }
  toast("Modul Mouse sedang dimuat, coba refresh halaman");
};

window.openStaffRemoteSamsung = function () {
  if (!canUseSamdexRemote()) {
    toast("Kamu belum diizinkan mengakses Remote Samsung");
    return;
  }
  const bridge = [window.AndroidStaff, window.Android].find(
    (b) => b && (typeof b.openRemoteSamsung === "function" || typeof b.openRemoteScreen === "function"),
  );
  if (bridge) {
    if (typeof bridge.openRemoteSamsung === "function") bridge.openRemoteSamsung();
    else bridge.openRemoteScreen();
    return;
  }
  toast("Buka dari APK RockyStaff terbaru untuk memakai Remote Samsung");
};

function hasStaffWithdrawnBonusToday() {
  const current = key(state.user?.username || "");
  if (!current) return false;
  return (state.data.manual || []).some(b => {
    if (deleted(b)) return false;
    if (!isBonusWithdrawalRow(b)) return false;
    if (!recordMatchesCurrentAccount(b)) return false;
    if (!canReceiveManualBonusRow(b)) return false;
    const d = manualBonusDate(b) || String(b.dateKey || "").slice(0, 10);
    if (d !== todayKey()) return false;
    if (b.status === "rejected" || b.status === "canceled") return false;
    return true; // pending, approved, success
  });
}

function staffBonusWithdrawalAction(cashFisik, sisaBonus) {
  if (!isStaffBiasa()) return "";
  
  // Periksa apakah ada permintaan yang sedang pending untuk staf saat ini
  const pendingReq = (state.data.manual || []).find(b => 
    !deleted(b) && 
    isBonusWithdrawalRow(b) && 
    canReceiveManualBonusRow(b) &&
    recordMatchesCurrentAccount(b) && 
    b.status === "pending"
  );
  
  if (pendingReq) {
    const pAmt = bonusWithdrawalAmount(pendingReq);
    return `
      <div style="margin-top:10px;padding:10px 12px;background:#fef3c7;border:1.5px solid #f59e0b;border-radius:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <div style="min-width:0;flex:1;">
          <div style="font-size:11px;font-weight:900;color:#92400e;display:flex;align-items:center;gap:5px;">
            <span class="sync-status-dot dot-yellow"></span> Menunggu Persetujuan Admin
          </div>
          <div style="font-size:13px;font-weight:950;color:#78350f;margin-top:2px;">
            Rp ${rp(pAmt)}
          </div>
          <div style="font-size:10px;color:#a16207;margin-top:1px;">
            Jangan ambil uang sebelum di-ACC Admin
          </div>
        </div>
        <button type="button" class="btn" style="background:#f59e0b;color:#fff;font-size:11px;font-weight:850;padding:6px 12px;border-radius:8px;white-space:nowrap;" onclick="openStaffWithdrawBonusStatusModal('${pendingReq.id}')">
          ${staffSvgIcon("eye", 14)} Cek Status
        </button>
      </div>
    `;
  }

  // 1. Withdrawal bonus hanya bisa dilakukan 1x dalam sehari oleh setiap staf
  if (hasStaffWithdrawnBonusToday()) {
    return "";
  }

  // 2. Cek izin Admin Universal: Jika admin menonaktifkan, tombol tidak akan muncul sama sekali
  if (state.data.bonus?.withdrawalBonusEnabled === false) {
    return "";
  }

  const cashData = getTodayCashFisik();
  const cFisik = Number(cashData?.cashFisik ?? cashFisik ?? 0);

  // 3. Tombol Withdrawal Bonus HANYA muncul jika cash fisik uang laci minimal Rp 500.000
  if (cFisik < 500000) {
    return "";
  }

  // 4. Juga tidak muncul jika Admin sudah menarik uang laci / menyisihkan kembalian hari ini
  const adminWithdrawnToday = (state.data.drawerWithdrawals || []).some(w => {
    if (w.deleted || w.status === "deleted") return false;
    return String(w.dateKey || "").slice(0, 10) === todayKey();
  });
  if (adminWithdrawnToday) {
    return "";
  }

  // 5. Juga tidak muncul jika kembalian besok sudah dibuat hari ini oleh staf
  const activeReserve = state.staffChangeReserve && !state.staffChangeReserve.deleted && (state.staffChangeReserve.date_key === todayKey() || !state.staffChangeReserve.date_key) && Number(state.staffChangeReserve.amount || 0) > 0;
  if (activeReserve) {
    return "";
  }

  // Tombol Withdraw Bonus khusus karyawan Staff Biasa
  return `
    <div style="margin-top:12px;">
      <button type="button" class="btn full" style="width:100%;background:#dfd6ca;color:#0f172a;font-weight:900;font-size:13px;padding:11px 16px;border-radius:12px;box-shadow:none;display:flex;align-items:center;justify-content:center;gap:8px;border:1px solid #cfc4b5;cursor:pointer;-webkit-tap-highlight-color:transparent;" onclick="openStaffWithdrawBonusModal()">
        ${staffSvgIcon("money-bill-wave", 14)} Withdraw Bonus
      </button>
    </div>
  `;
}

window.openWithdrawBonusBlockedModal = function(options = {}) {
  const {
    title = "Belum Memenuhi Syarat Withdraw",
    subtitle = "Syarat penarikan bonus belum terpenuhi",
    btnText = "Saya Mengerti"
  } = options;

  const body = `
    <div style="padding:18px 8px 14px;text-align:center;">
      <div style="font-size:17px;font-weight:950;color:#0f172a;letter-spacing:-0.2px;">${esc(title)}</div>
      <div style="font-size:13.5px;color:#64748b;margin-top:8px;line-height:1.5;padding:0 6px;">${esc(subtitle)}</div>
    </div>
  `;

  const actions = `
    <button type="button" class="btn primary block" style="height:46px;font-weight:900;border-radius:14px;background:linear-gradient(135deg, #059669, #10b981);color:#fff;border:none;box-shadow:0 4px 14px rgba(16,185,129,0.35);font-size:14px;cursor:pointer;" onclick="closeModal(true)">
      ${esc(btnText)}
    </button>
  `;

  modal("Withdraw Bonus", body, actions);
};

window.openStaffWithdrawBonusModal = async () => {
  if (!isStaffBiasa()) {
    return openWithdrawBonusBlockedModal({
      title: "Khusus Karyawan Staff Biasa",
      subtitle: "Fitur withdraw bonus dari kasir hanya untuk karyawan Staff Biasa."
    });
  }

  if (state.data.bonus?.withdrawalBonusEnabled === false) {
    return openWithdrawBonusBlockedModal({
      title: "Fitur Sedang Dinonaktifkan",
      subtitle: "Fitur withdraw bonus sedang dinonaktifkan oleh Admin secara universal."
    });
  }

  // Cek apakah staf sudah melakukan penarikan bonus hari ini (1x per hari)
  const todayWd = (state.data.manual || []).find(b =>
    !deleted(b) &&
    isBonusWithdrawalRow(b) &&
    recordMatchesCurrentAccount(b) &&
    canReceiveManualBonusRow(b) &&
    (manualBonusDate(b) || String(b.dateKey || "").slice(0, 10)) === todayKey() &&
    b.status !== "rejected" &&
    b.status !== "canceled"
  );
  if (todayWd) {
    if (todayWd.status === "pending") {
      return openStaffWithdrawBonusStatusModal(todayWd.id);
    }
    return openWithdrawBonusBlockedModal({
      title: "Batas 1x Penarikan Hari Ini",
      subtitle: "Setiap staf kasir hanya dapat melakukan penarikan bonus 1 kali dalam 1 hari."
    });
  }

  const myTodaySales = todayTotal();
  if (myTodaySales < 100000) {
    return openWithdrawBonusBlockedModal({
      title: "Belum Memenuhi Syarat Withdraw",
      subtitle: "Wajib minimal pendapatan pribadi sudah mencapai Rp 100.000 hari ini."
    });
  }

  // Cek apakah Admin sudah menarik laci hari ini
  const adminWithdrawnToday = (state.data.drawerWithdrawals || []).some(w => {
    if (w.deleted || w.status === "deleted") return false;
    return String(w.dateKey || "").slice(0, 10) === todayKey();
  });
  if (adminWithdrawnToday) {
    return openWithdrawBonusBlockedModal({
      title: "Uang Laci Sudah Ditarik Admin",
      subtitle: "Admin sudah menarik uang laci / menyisihkan kembalian hari ini."
    });
  }

  // Cek apakah sudah ada staf yang membuat kembalian besok
  try {
    if (typeof loadStaffChangeReserve === "function") {
      await loadStaffChangeReserve();
    }
  } catch (e) {}

  const activeReserve = state.staffChangeReserve && !state.staffChangeReserve.deleted && (state.staffChangeReserve.date_key === todayKey() || !state.staffChangeReserve.date_key) && Number(state.staffChangeReserve.amount || 0) > 0 ? state.staffChangeReserve : null;
  if (activeReserve) {
    const creator = activeReserve.user_name || activeReserve.username || "staf";
    return openWithdrawBonusBlockedModal({
      title: "Laci Disiapkan untuk Kembalian",
      subtitle: `Uang laci sudah disisihkan untuk modal kembalian besok oleh ${creator}.`
    });
  }

  const { cashFisik } = getTodayCashFisik();
  const sisaBonus = remainingBonus();

  if (cashFisik < 500000) {
    return openWithdrawBonusBlockedModal({
      title: "Saldo Kas Laci Kurang",
      subtitle: `Saldo laci kasir saat ini Rp ${rp(cashFisik)}. Minimal wajib Rp 500.000 untuk withdraw bonus.`
    });
  }

  if (sisaBonus < 1000) {
    return openWithdrawBonusBlockedModal({
      title: "Sisa Bonus Belum Ada",
      subtitle: `Sisa bonus Anda saat ini Rp ${rp(sisaBonus)}. Belum ada bonus yang dapat ditarik.`
    });
  }

  const maxSafeWithdrawal = Math.floor(Math.min(sisaBonus, Math.max(0, cashFisik - 500000)) / 1000) * 1000;
  if (maxSafeWithdrawal < 1000) {
    return openWithdrawBonusBlockedModal({
      title: "Batas Aman Laci Belum Cukup",
      subtitle: "Uang laci bersih wajib tersisa minimal Rp 500.000 setelah penarikan."
    });
  }

  const body = `
    <div style="padding:10px 0 16px;">
      <!-- Ringkasan Info Saldo -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">
        <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:10px;">
          <div style="font-size:10px;font-weight:800;color:#64748b;text-transform:uppercase;">Sisa Bonus Kamu</div>
          <div style="font-size:16px;font-weight:950;color:#2563eb;margin-top:2px;">Rp ${rp(sisaBonus)}</div>
        </div>
        <div style="background:#f0fdf4;border:1.5px solid #bbf7d0;border-radius:12px;padding:10px;">
          <div style="font-size:10px;font-weight:800;color:#166534;text-transform:uppercase;">Cash Fisik Laci</div>
          <div style="font-size:16px;font-weight:950;color:#15803d;margin-top:2px;">Rp ${rp(cashFisik)}</div>
        </div>
      </div>

      <!-- Kotak Aturan -->
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:10px 12px;margin-bottom:14px;font-size:11.5px;color:#1e40af;line-height:1.5;">
        <div style="font-weight:850;display:flex;align-items:center;gap:6px;margin-bottom:2px;">
          ${staffSvgIcon("shield-halved", 14, "color:#2563eb")} Ketentuan Penarikan:
        </div>
        <div>• <b>Wajib persetujuan Admin (ACC)</b> sebelum mengambil uang laci.</div>
      </div>

      <!-- Input Nominal -->
      <div style="margin-bottom:8px;">
        <label style="display:block;font-size:12px;font-weight:850;color:var(--text);margin-bottom:6px;">Nominal Ditarik (Kelipatan Ribuan):</label>
        <div style="position:relative;">
          <input id="swbAmountInput" type="text" inputmode="numeric" placeholder="Contoh: 50.000" 
            style="width:100%;height:48px;border-radius:12px;border:2px solid #cbd5e1;padding:0 14px;font-size:18px;font-weight:900;color:#0f172a;box-sizing:border-box;"
            oninput="handleSwbAmountInput(this)" />
        </div>
      </div>

      <!-- Quick Chips (Hanya tampilkan nominal yang tidak menyebabkan uang laci < 500rb) -->
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
        ${[10000, 20000, 50000, 100000].filter(val => val <= maxSafeWithdrawal).map(val => `
          <button type="button" class="btn" style="padding:5px 10px;font-size:11px;font-weight:800;border-radius:8px;background:#f1f5f9;border:1px solid #cbd5e1;color:#334155;" onclick="setSwbAmount(${val})">+${val / 1000}rb</button>
        `).join('')}
        ${maxSafeWithdrawal >= 1000 ? `
          <button type="button" class="btn" style="padding:5px 10px;font-size:11px;font-weight:800;border-radius:8px;background:#dbeafe;border:1px solid #93c5fd;color:#1e40af;" onclick="setSwbAmount(${maxSafeWithdrawal})">Maksimal (${rp(maxSafeWithdrawal)})</button>
        ` : ''}
      </div>

      <!-- Estimasi Sisa -->
      <div id="swbEstimateBox" style="background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;padding:8px 12px;font-size:11px;color:#64748b;line-height:1.5;margin-bottom:10px;">
        <div>• Sisa bonus setelah ditarik: <b id="swbEstBonus" style="color:#2563eb;">Rp ${rp(sisaBonus)}</b></div>
        <div>• Sisa cash laci setelah ditarik: <b id="swbEstLaci" style="color:#15803d;">Rp ${rp(cashFisik)}</b></div>
      </div>

      <!-- Warning Box jika sisa laci < 500.000 atau melebihi bonus -->
      <div id="swbWarnBox" style="display:none;background:#fef2f2;border:1.5px solid #f87171;border-radius:10px;padding:9px 12px;font-size:11.5px;font-weight:800;color:#991b1b;line-height:1.4;margin-bottom:12px;"></div>

      <!-- Catatan -->
      <div style="margin-bottom:6px;">
        <label style="display:block;font-size:12px;font-weight:850;color:var(--text);margin-bottom:4px;">Catatan (Opsional):</label>
        <input id="swbNoteInput" type="text" placeholder="Contoh: ambil bonus buat bensin / makan" 
          style="width:100%;height:40px;border-radius:10px;border:1.5px solid #cbd5e1;padding:0 12px;font-size:12.5px;box-sizing:border-box;" />
      </div>
    </div>
  `;

  const actions = `
    <div style="display:grid;grid-template-columns:1fr 2fr;gap:8px;width:100%;">
      <button type="button" class="btn" style="height:46px;font-weight:800;border-radius:12px;background:#f1f5f9;color:#64748b;border:1px solid #cbd5e1;" onclick="closeModal(true)">Batal</button>
      <button id="swbSubmitBtn" type="button" class="btn" style="height:46px;font-weight:900;border-radius:12px;background:linear-gradient(135deg,#059669,#10b981);color:#fff;display:flex;align-items:center;justify-content:center;gap:6px;box-shadow:0 3px 10px rgba(16,185,129,0.3);border:none;cursor:pointer;" onclick="submitStaffWithdrawBonusRequest()">
        ${staffSvgIcon("paper-plane", 14)} Ajukan ke Admin
      </button>
    </div>
  `;

  modal("Withdraw Bonus", body, actions);
};

window.handleSwbAmountInput = (input) => {
  const raw = Number(String(input.value || "").replace(/\D/g, ""));
  input.value = raw ? rp(raw) : "";
  updateSwbEstimates(raw);
};

window.setSwbAmount = (amount) => {
  const input = document.getElementById("swbAmountInput");
  if (input) {
    input.value = amount ? rp(amount) : "";
    updateSwbEstimates(amount);
  }
};

function updateSwbEstimates(amount) {
  const { cashFisik } = getTodayCashFisik();
  const sisaBonus = remainingBonus();
  const amt = Number(amount || 0);

  const estBonusEl = document.getElementById("swbEstBonus");
  const estLaciEl = document.getElementById("swbEstLaci");
  const warnEl = document.getElementById("swbWarnBox");
  const submitBtn = document.getElementById("swbSubmitBtn");

  const remBonus = sisaBonus - amt;
  const remLaci = cashFisik - amt;
  const maxSafeWithdrawal = Math.floor(Math.min(sisaBonus, Math.max(0, cashFisik - 500000)) / 1000) * 1000;

  if (estBonusEl) {
    estBonusEl.innerText = "Rp " + rp(Math.max(0, remBonus));
    estBonusEl.style.color = remBonus < 0 ? "#e11d48" : "#2563eb";
  }
  if (estLaciEl) {
    estLaciEl.innerText = "Rp " + rp(remLaci);
    estLaciEl.style.color = remLaci < 500000 ? "#e11d48" : "#15803d";
  }

  let errorMsg = "";
  if (amt > 0) {
    if (remBonus < 0) {
      errorMsg = `Nominal melebihi sisa bonus Anda (Rp ${rp(sisaBonus)})`;
    } else if (remLaci < 500000) {
      errorMsg = `Penarikan Rp ${rp(amt)} membuat sisa uang laci menjadi Rp ${rp(remLaci)} (kurang dari Rp 500.000). Maksimal yang boleh ditarik hanya Rp ${rp(maxSafeWithdrawal)}`;
    }
  }

  if (warnEl) {
    if (errorMsg) {
      warnEl.innerHTML = `${staffSvgIcon("circle-exclamation", 14)} ${errorMsg}`;
      warnEl.style.display = "block";
    } else {
      warnEl.style.display = "none";
    }
  }

  if (submitBtn) {
    const isInvalid = amt <= 0 || remBonus < 0 || remLaci < 500000;
    submitBtn.disabled = isInvalid;
    submitBtn.style.opacity = isInvalid ? "0.5" : "1";
    submitBtn.style.pointerEvents = isInvalid ? "none" : "auto";
  }
}

function terbilangIndo(n) {
  n = Math.floor(Math.abs(Number(n) || 0));
  if (n === 0) return "nol";
  const satuan = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];
  function toWords(num) {
    if (num < 12) return satuan[num];
    if (num < 20) return toWords(num - 10) + " belas";
    if (num < 100) return toWords(Math.floor(num / 10)) + " puluh" + (num % 10 ? " " + toWords(num % 10) : "");
    if (num < 200) return "seratus" + (num - 100 ? " " + toWords(num - 100) : "");
    if (num < 1000) return toWords(Math.floor(num / 100)) + " ratus" + (num % 100 ? " " + toWords(num % 100) : "");
    if (num < 2000) return "seribu" + (num - 1000 ? " " + toWords(num - 1000) : "");
    if (num < 1000000) return toWords(Math.floor(num / 1000)) + " ribu" + (num % 1000 ? " " + toWords(num % 1000) : "");
    if (num < 1000000000) return toWords(Math.floor(num / 1000000)) + " juta" + (num % 1000000 ? " " + toWords(num % 1000000) : "");
    if (num < 1000000000000) return toWords(Math.floor(num / 1000000000)) + " milyar" + (num % 1000000000 ? " " + toWords(num % 1000000000) : "");
    return String(num);
  }
  return toWords(n).trim();
}

function notifyAdminBonusWithdrawalRequest(req = {}) {
  try {
    if (!ROCKY_ADMIN_NOTIFY_WORKER_URL || !getStaffSessionToken()) return;
    const amount = Number(req.amount || req.withdrawalAmount || 0);
    const staffName = String(req.name || req.user || state.user?.name || state.user?.username || "Staff");
    const uname = key(req.user || state.user?.username || "");
    const note = String(req.note || "Ambil bonus dari uang laci").trim();
    const terbilangNominal = terbilangIndo(amount);
    const voiceMsg = `Request penarikan ${terbilangNominal} rupiah ${staffName}`;

    return notifyRockyAdmin(
      ROCKY_ADMIN_NOTIFY_WORKER_URL,
      {
        type: "bonus_withdrawal_request",
        title: "💵 PERMINTAAN TARIK BONUS",
        body: `${staffName} minta tarik bonus Rp ${rp(amount)} dari laci kasir (Menunggu ACC)`,
        amount: amount,
        user: staffName,
        username: uname,
        name: staffName,
        speechText: voiceMsg,
        voiceText: voiceMsg,
        note: note,
        dateKey: todayKey(),
        source: "staff_bonus_withdrawal",
        sound: "default"
      },
      "Notif permintaan tarik bonus ke admin"
    );
  } catch(err) {
    console.warn("Gagal kirim notif tarik bonus ke admin:", err);
  }
}

window.submitStaffWithdrawBonusRequest = async () => {
  if (!isStaffBiasa()) return toast("Fitur withdraw bonus hanya untuk karyawan Staff Biasa", true);
  if (state.data.bonus?.withdrawalBonusEnabled === false) {
    return toast("Gagal: Fitur withdraw bonus sedang dinonaktifkan oleh Admin!", true);
  }
  if (hasStaffWithdrawnBonusToday()) {
    return toast("Gagal: Withdraw bonus hanya bisa dilakukan 1x dalam sehari!", true);
  }
  const myTodaySales = todayTotal();
  if (myTodaySales < 100000) {
    return toast(`Gagal: Pendapatan pribadi Anda hari ini belum mencapai Rp 100.000 (Saat ini: Rp ${rp(myTodaySales)})`, true);
  }

  // Cek apakah Admin sudah menarik laci hari ini
  const adminWithdrawnToday = (state.data.drawerWithdrawals || []).some(w => {
    if (w.deleted || w.status === "deleted") return false;
    return String(w.dateKey || "").slice(0, 10) === todayKey();
  });
  if (adminWithdrawnToday) {
    return toast("Gagal: Admin sudah menarik uang laci / menyisihkan kembalian hari ini, penarikan bonus tidak bisa dilakukan!", true);
  }

  // Cek apakah sudah ada staf yang membuat kembalian besok
  try {
    if (typeof loadStaffChangeReserve === "function") {
      await loadStaffChangeReserve();
    }
  } catch (e) {}

  const activeReserve = state.staffChangeReserve && !state.staffChangeReserve.deleted && (state.staffChangeReserve.date_key === todayKey() || !state.staffChangeReserve.date_key) && Number(state.staffChangeReserve.amount || 0) > 0 ? state.staffChangeReserve : null;
  if (activeReserve) {
    const creator = activeReserve.user_name || activeReserve.username || "staf";
    return toast(`Gagal: Uang laci sudah disisihkan untuk kembalian besok oleh ${creator}, withdraw bonus tidak bisa dilakukan!`, true);
  }

  const input = document.getElementById("swbAmountInput");
  const amount = Number(String(input?.value || "").replace(/\D/g, ""));
  const note = String(document.getElementById("swbNoteInput")?.value || "").trim();

  const { cashFisik } = getTodayCashFisik();
  const sisaBonus = remainingBonus();

  if (cashFisik < 500000) {
    return toast(`Cash fisik laci Rp ${rp(cashFisik)}. Minimal Rp 500.000`, true);
  }
  if (!amount || amount <= 0) {
    return toast("Masukkan nominal penarikan bonus!", true);
  }
  if (amount % 1000 !== 0) {
    return toast("Nominal penarikan harus bulat ribuan (contoh: 10.000, 20.000, 50.000)!", true);
  }
  if (amount > sisaBonus) {
    return toast(`Nominal melebihi sisa bonus Anda (Rp ${rp(sisaBonus)})!`, true);
  }
  const maxSafeWithdrawal = Math.floor(Math.min(sisaBonus, Math.max(0, cashFisik - 500000)) / 1000) * 1000;
  if ((cashFisik - amount) < 500000 || amount > maxSafeWithdrawal) {
    return toast(`Penarikan Rp ${rp(amount)} ditolak! Uang laci akan tersisa Rp ${rp(cashFisik - amount)} (kurang dari syarat Rp 500.000). Maksimal yang boleh ditarik hanya Rp ${rp(maxSafeWithdrawal)}!`, true);
  }

  const staffName = state.user?.name || state.user?.username || "Staff";
  const uname = key(state.user?.username);

  showLoad(true);
  try {
    const reqId = "bonuswd_req_" + Date.now();
    const nowMs = Date.now();
    const payload = {
      id: reqId,
      user: uname,
      name: staffName,
      userRole: state.user?.role || "staff",
      role: state.user?.role || "staff",
      bonusGroup: isDaily() ? "harian" : "staff",
      amount: -amount,
      withdrawalAmount: amount,
      paidAmount: amount,
      bonusEarned: totalBonus(),
      withdrawnBefore: bonusWithdrawn(),
      withdrawnAfter: bonusWithdrawn() + amount,
      remainingBefore: sisaBonus,
      remainingAfter: Math.max(0, sisaBonus - amount),
      drawerCashBefore: cashFisik,
      drawerCashAfter: cashFisik - amount,
      note: note || "Ambil bonus dari uang laci",
      type: BONUS_WITHDRAWAL_TYPE,
      action: "withdraw",
      source: BONUS_WITHDRAWAL_TYPE,
      requestKind: "bonus_withdrawal",
      status: "pending",
      dateKey: todayKey(),
      monthKey: monthKey(),
      deleted: false,
      createdAt: serverTimestamp(),
      createdAtMs: nowMs,
      createdBy: uname,
      createdByName: staffName
    };

    await setDoc(doc(db, "manualBonuses", reqId), payload);
    state.data.manual = mergeRowsById(state.data.manual, [{ id: reqId, ...payload }]);

    // 1. Kirim push notification ke HP Bos Idham (Boot Rocky) via Cloudflare
    try {
      notifyAdminBonusWithdrawalRequest({
        amount,
        name: staffName,
        user: uname,
        note: note || "Ambil bonus dari uang laci"
      });
    } catch(errCf) {
      console.warn("Gagal notif cloudflare admin:", errCf);
    }

    // 2. Kirim notifikasi Telegram ke Bos Idham
    const tgMsg = `💵 *PERMINTAAN WITHDRAW BONUS KASIR*

• Kasir / Staf: *${staffName}* (@${uname})
• Nominal Diminta: *Rp ${rp(amount)}*
• Sisa Bonus Staf: *Rp ${rp(sisaBonus)}*
• Cash Fisik Laci: *Rp ${rp(cashFisik)}*
• Sisa Laci Setelah Tarik: *Rp ${rp(cashFisik - amount)}*
• Tanggal: *${todayKey()}*
• Catatan: _${note || "Tarik uang laci"}_

⏳ *STATUS: MENUNGGU PERSETUJUAN ADMIN*
_Karyawan belum mengambil uang laci sebelum disetujui Admin._`;

    try {
      sendTelegramMessage(tgMsg).catch(() => {});
    } catch(eTg) {}

    closeModal(true);
    toast("Permintaan withdraw bonus terkirim ke Admin!");
    openStaffWithdrawBonusStatusModal(reqId);
    render();
  } catch (e) {
    console.error("Gagal submit withdraw bonus:", e);
    toast("Gagal mengajukan withdraw bonus: " + (e.message || e));
  } finally {
    showLoad(false);
  }
};

window.openStaffWithdrawBonusStatusModal = (id) => {
  const req = (state.data.manual || []).find(b => String(b.id) === String(id));
  if (!req) return toast("Data permintaan tidak ditemukan", true);

  const amount = bonusWithdrawalAmount(req);
  const status = req.status || "pending";
  const note = String(req.note || "Ambil bonus dari uang laci").trim();

  let body = "";
  let actions = "";

  if (status === "pending") {
    body = `
      <div style="padding:14px 0 8px;text-align:center;">
        <div style="font-size:16px;font-weight:900;color:#92400e;">MENUNGGU PERSETUJUAN ADMIN</div>
        <div style="font-size:24px;font-weight:950;color:#1e293b;margin:10px 0;">Rp ${rp(amount)}</div>
        <div style="background:#fffbeb;border:1.5px solid #fde68a;border-radius:12px;padding:12px;margin:12px 0;text-align:left;font-size:12px;color:#78350f;line-height:1.5;">
          <div style="font-weight:850;display:flex;align-items:center;gap:6px;margin-bottom:4px;">
            ${staffSvgIcon("triangle-exclamation", 14, "color:#d97706")} PERHATIAN PENTING:
          </div>
          <div>Jangan mengambil uang tunai dari laci kasir sebelum permintaan ini di-ACC oleh Admin.</div>
        </div>
        <div style="font-size:11px;color:#64748b;">Catatan: <i>${esc(note)}</i></div>
      </div>
    `;

    actions = `
      <div style="display:flex;flex-direction:column;gap:8px;width:100%;">
        <button type="button" class="btn" style="height:44px;font-weight:850;border-radius:12px;background:#fef2f2;color:#dc2626;border:1px solid #fecaca;display:flex;align-items:center;justify-content:center;gap:6px;" onclick="cancelStaffWithdrawBonusRequest('${esc(req.id)}')">
          ${staffSvgIcon("ban", 14)} Batalkan Permintaan
        </button>
        <button type="button" class="btn" style="height:44px;font-weight:850;border-radius:12px;background:#f8fafc;color:#334155;border:1px solid #cbd5e1;" onclick="closeModal(true)">
          Tutup & Tunggu
        </button>
      </div>
    `;
  } else if (status === "approved" || status === "success") {
    body = `
      <div style="padding:16px 0;text-align:center;">
        <div style="width:64px;height:64px;border-radius:50%;background:#dcfce7;border:3px solid #10b981;display:inline-flex;align-items:center;justify-content:center;margin-bottom:12px;">
          ${staffSvgIcon("check", 32, "color:#059669;")}
        </div>
        <div style="font-size:17px;font-weight:950;color:#065f46;">DISETUJUI ADMIN!</div>
        <div style="font-size:26px;font-weight:950;color:#059669;margin:8px 0;">Rp ${rp(amount)}</div>
        <div style="background:#f0fdf4;border:1.5px solid #86efac;border-radius:12px;padding:12px;margin:12px 0;text-align:center;font-size:13px;font-weight:900;color:#166534;line-height:1.5;">
          👉 SILAKAN AMBIL UANG TUNAI DARI LACI KASIR SEKARANG!
        </div>
        <div style="font-size:11px;color:#64748b;">Disetujui oleh: <b>${esc(req.approvedByName || "Admin")}</b></div>
      </div>
    `;
    actions = `
      <button type="button" class="btn primary block" style="height:46px;font-weight:900;border-radius:12px;" onclick="closeModal(true)">
        Saya Sudah Mengambil Uangnya
      </button>
    `;
  } else if (status === "rejected") {
    body = `
      <div style="padding:16px 0;text-align:center;">
        <div style="width:64px;height:64px;border-radius:50%;background:#fee2e2;border:3px solid #ef4444;display:inline-flex;align-items:center;justify-content:center;margin-bottom:12px;">
          ${staffSvgIcon("xmark", 32, "color:#dc2626;")}
        </div>
        <div style="font-size:17px;font-weight:950;color:#991b1b;">PERMINTAAN DITOLAK</div>
        <div style="font-size:22px;font-weight:950;color:#64748b;margin:8px 0;">Rp ${rp(amount)}</div>
        <div style="background:#fef2f2;border:1.5px solid #fca5a5;border-radius:12px;padding:12px;margin:12px 0;text-align:left;font-size:12px;color:#991b1b;line-height:1.5;">
          <div style="font-weight:850;margin-bottom:2px;">Alasan Penolakan:</div>
          <div>${esc(req.rejectReason || "Penarikan bonus belum dapat disetujui saat ini.")}</div>
        </div>
        <div style="font-size:11px;color:#64748b;">Uang laci dan bonus Anda tetap utuh tidak berkurang.</div>
      </div>
    `;
    actions = `
      <button type="button" class="btn block" style="height:46px;font-weight:850;border-radius:12px;background:#f1f5f9;color:#475569;" onclick="closeModal(true)">
        Tutup
      </button>
    `;
  }

  modal("Status Withdraw Bonus", body, actions);
};

window.cancelStaffWithdrawBonusRequest = async (id) => {
  const conf = confirm("Batalkan permintaan withdraw bonus ini?");
  if (!conf) return;

  showLoad(true);
  try {
    const patch = {
      deleted: true,
      status: "canceled",
      deletedAt: serverTimestamp(),
      deletedAtMs: Date.now(),
      deletedBy: state.user?.username,
      deletedByName: state.user?.name || state.user?.username
    };
    await setDoc(doc(db, "manualBonuses", id), patch, { merge: true });
    state.data.manual = state.data.manual.map(b => String(b.id) === String(id) ? { ...b, ...patch } : b);
    closeModal(true);
    toast("Permintaan withdraw bonus dibatalkan");
    render();
  } catch (e) {
    toast("Gagal membatalkan: " + (e.message || e));
  } finally {
    showLoad(false);
  }
};


function home() {
  const ramadhanBanner = hasRamadhanAccess()
    ? `<div class="card" style="margin-top:10px;margin-bottom:12px;background:linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);border:1.5px solid #6ee7b7;cursor:pointer;padding:12px 14px;border-radius:16px;box-shadow:0 3px 10px rgba(5,150,105,0.08);" onclick="go('ramadhan_cashier')">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#059669,#0d9488);color:#fff;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">🌙</div>
            <div>
              <div style="font-weight:800;font-size:13.5px;color:#065f46;">Mode Ramadhan (Multi-Trx)</div>
              <div style="font-size:11px;color:#047857;">Input banyak transaksi paralel &amp; setor via QR DeX</div>
            </div>
          </div>
          <button type="button" class="btn" style="background:#059669;color:#fff;font-weight:800;font-size:11.5px;padding:6px 12px;border-radius:10px;border:none;">Buka</button>
        </div>
      </div>`
    : "";

  const fastCashierBanner = !ramadhanBanner && state.user?.fastCashierAccess === true
    ? `<div class="card" style="margin-top:10px;margin-bottom:12px;background:linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%);border:1.5px solid #fdba74;cursor:pointer;padding:12px 14px;border-radius:16px;box-shadow:0 3px 10px rgba(234,88,12,0.08);" onclick="go('fast_cashier')">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#ea580c,#f97316);color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(234,88,12,0.28);flex-shrink:0;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="#ffffff"><polygon points="13 2 4 14 11 14 11 22 20 10 13 10 13 2"></polygon></svg>
            </div>
            <div>
              <div style="font-weight:800;font-size:13.5px;color:#9a3412;">Mode Kasir Cepat (Toko Ramai)</div>
              <div style="font-size:11px;color:#c2410c;">Input nominal langsung tanpa isi nama barang</div>
            </div>
          </div>
          <button type="button" class="btn" style="background:#ea580c;color:#fff;font-weight:800;font-size:11.5px;padding:6px 12px;border-radius:10px;border:none;">Buka ⚡</button>
        </div>
      </div>`
    : "";

  const ppobBanner = ((state.user?.ppobAccess === true || state.user?.fastCashierAccess === true) && getVisiblePpobTabs().length > 0)
    ? `<div class="card" style="margin-top:10px;margin-bottom:14px;background:linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);border:1.5px solid #6ee7b7;cursor:pointer;padding:12px 14px;border-radius:16px;box-shadow:0 3px 10px rgba(5,150,105,0.08);" onclick="go('ppob')">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#059669 0%,#10b981 100%);color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(5,150,105,0.28);flex-shrink:0;">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="5" y="2" width="14" height="20" rx="3" ry="3" stroke="#ffffff" stroke-width="2"></rect>
                <path d="M12 18h.01" stroke="#ffffff" stroke-width="2.5"></path>
                <polygon points="13 6 9 12 13 12 11 17 16 11 12 11 13 6" fill="#fde047" stroke="#fde047" stroke-width="0.8"></polygon>
              </svg>
            </div>
            <div>
              <div style="font-weight:800;font-size:13.5px;color:#065f46;">Jual Produk Digital (PPOB)</div>
              <div style="font-size:11px;color:#047857;">${esc(getPpobVisibleMenuLabel())}</div>
            </div>
          </div>
          <button type="button" class="btn" style="background:#059669;color:#fff;font-weight:800;font-size:11.5px;padding:6px 12px;border-radius:10px;border:none;">Buka ⚡</button>
        </div>
      </div>`
    : "";

  const zidstoreBanner = canShowZidStoreMenu()
    ? `<div class="card" style="margin-top:8px;margin-bottom:14px;background:linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%);border:1.5px solid #a5b4fc;cursor:pointer;padding:12px 14px;border-radius:16px;box-shadow:0 3px 10px rgba(79,70,229,0.08);" onclick="go('zidstore')">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#4f46e5 0%,#6366f1 100%);color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(79,70,229,0.28);flex-shrink:0;">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
            </div>
            <div>
              <div style="font-weight:800;font-size:13.5px;color:#312e81;">ZidStore (PPOB &amp; Paket Akrab)</div>
              <div style="font-size:11px;color:#4338ca;">${esc(getZidStoreVisibleMenuLabel())}</div>
            </div>
          </div>
          <button type="button" class="btn" style="background:#4f46e5;color:#fff;font-weight:800;font-size:11.5px;padding:6px 12px;border-radius:10px;border:none;">Buka ⚡</button>
        </div>
      </div>`
    : "";

  const tx = todayTx(),
    settledTx = tx.filter(t => !isDigitalTxUnsettled(t)),
    a = todayAtt(),
    c = todayClosing(),
    emptyStockCard = ""; // HIDDEN sementara (belum butuh) - fitur & fungsi stockEmptyQuickCard() tetap ada, tinggal balikin ke: stockEmptyQuickCard();
  
  const currentUserKey = key(state.user?.username);
  const isExcluded = ["risma", "aji", "admin"].includes(currentUserKey);
  
  let warningIcon = "";
  if (!isExcluded) {
    if (settledTx.length === 0) {
      warningIcon = `<style>@keyframes zzzFloat { 0%, 100% { transform: translateY(0) scale(1) rotate(-5deg); } 50% { transform: translateY(-4px) scale(1.05) rotate(5deg); } }</style><div style="position:absolute; bottom:12px; right:15px; font-size:32px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.15)); animation: zzzFloat 3s ease-in-out infinite;" title="Masih Molor (Belum Penglaris)">😴</div>`;
    } else if (settledTx.length === 1) {
      warningIcon = `<style>@keyframes bangunGirang { 0%, 100% { transform: translateY(0) scale(1); } 20% { transform: translateY(-6px) scale(1.15) rotate(-10deg); } 40% { transform: translateY(0) scale(1.1) rotate(10deg); } 60% { transform: translateY(-3px) scale(1.1) rotate(-5deg); } 80% { transform: translateY(0) scale(1.05) rotate(5deg); } }</style><div style="position:absolute; bottom:12px; right:15px; font-size:32px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.15)); animation: bangunGirang 1.5s ease-in-out infinite;" title="Alhamdulillah Penglaris!">🤑</div>`;
    } else if (isLowestStaffToday()) {
      warningIcon = `<svg viewBox="0 0 24 24" width="45" height="45" fill="none" stroke="#ff4d4d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="position:absolute; bottom:12px; right:15px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.15)); animation: pulse 2s infinite;"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"></polyline><polyline points="17 18 23 18 23 12"></polyline></svg>`;
    }
  }

  if (isDaily()) {
    const todayTxBonus = txBonusSum(settledTx),
      manualToday = manualBonusToday(),
      todayBonus = todayTxBonus + manualToday;
    const manualCard = "";
    const dailyPpobStrip = typeof renderStaffPpobStripHtml === "function" ? renderStaffPpobStripHtml("margin-top:8px;") : "";
    const dailyInstantStrip = typeof renderStaffInstantStripHtml === "function" ? renderStaffInstantStripHtml("margin-top:8px;") : "";
    page.innerHTML = `${top("Mode Harian", state.user?.name || "Karyawan Harian")}${trialModeCard()}${staffApkUpdateBanner()}${staffWeatherAlertBanner()}${ramadhanBanner}${fastCashierBanner}${manualBonusNoticeCard()}${bonusWithdrawalNoticeCard()}${cashDrawerStatusCard()}${opsAccessCard()}${samdexRemoteCard()}<div class="hero daily-income-hero" style="position:relative"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><div style="min-width:0;flex:0 0 auto"><div class="kicker">Pendapatan Hari Ini</div><div class="big">Rp ${rp(todayTotal())}</div><div class="sub hero-meta-line">${dateID(todayKey()).slice(0, 5)} • ${settledTx.length} trx</div></div>${staffStoreInfoStrip()}</div>${syncHeroLine()}</div>${emptyStockCard}<div class="grid2" style="margin-top:8px"><div class="stat" style="position:relative"><div class="stat-label">Transaksi Hari Ini</div><div class="stat-val">${settledTx.length}</div><div class="stat-foot">hari ini</div>${warningIcon}</div><div class="stat"><div class="stat-label">Gaji Hari Ini</div><div class="stat-val">Rp ${rp(todayBonus)}</div><div class="stat-foot">hari ini</div></div></div>${dailyPpobStrip}${manualCard}${staffDailyNoteCard()}${"" /* HIDDEN sementara: <div class="bonus-refresh-note"><span class="note-alert-icon">!</span><span><b>Perhatian:</b> klik ikon refresh saat aplikasi error atau saat Transaksi gagal di lakukan.<br><span style="display:block;margin-top:2px">Copyright © 2026 Program by Alfajri – Rocky Hijab.</span></span></div> */}${headerIconGuide()}`;
    return;
  }

  const mainLabel = c ? "Closing Hari Ini" : "Absen Hari Ini";
  const mainValue = c ? closingTimeText(c) : a ? timeID(ms(a)) : "--:--";
  const mainFoot = c ? "sudah closing" : a ? "sudah absen" : "belum absen";
  const mainClass = c ? "closed" : a ? "ok" : "wait";
  const earnedBonus = totalBonus(),
    takenBonus = bonusWithdrawn(),
    sisaBonus = remainingBonus();
  const { cashFisik } = getTodayCashFisik();
  const showAttendCard = !isAttendanceFreeUser();
  const statGridHtml = `<div class="${showAttendCard ? "grid2 " : ""}staff-stat-grid" style="margin-top:8px${showAttendCard ? "" : ";display:grid;grid-template-columns:1fr"}"><div class="stat" style="position:relative"><div class="stat-label">Transaksi</div><div class="stat-val">${settledTx.length}</div><div class="stat-foot">hari ini</div>${warningIcon}</div>${showAttendCard ? `<div class="stat"><div class="stat-label">Total Masuk Kerja</div><div class="stat-val">${monthAttendDays()} <span style="font-size:13px;font-weight:850;color:var(--muted);letter-spacing:0">Hari</span></div><div class="stat-foot">${monthID(monthKey())}</div></div>` : ""}</div>`;
  const staffPpobStrip = typeof renderStaffPpobStripHtml === "function" ? renderStaffPpobStripHtml("margin-top:8px;") : "";
  const staffInstantStrip = typeof renderStaffInstantStripHtml === "function" ? renderStaffInstantStripHtml("margin-top:8px;") : "";
  page.innerHTML = `${top("Mode Staff", state.user?.name || "Karyawan Staff")}${trialModeCard()}${staffApkUpdateBanner()}${staffWeatherAlertBanner()}${ramadhanBanner}${fastCashierBanner}${targetReachedNoticeCard()}${manualBonusNoticeCard()}${bonusWithdrawalNoticeCard()}${cashDrawerStatusCard()}${opsAccessCard()}${samdexRemoteCard()}${averageAttendanceCard()}${closingNotice()}<div class="hero" style="position:relative"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><div style="min-width:0;flex:0 0 auto"><div class="kicker">Pendapatan Hari Ini</div><div class="big">Rp ${rp(todayTotal())}</div><div class="sub hero-meta-line">${dateID(todayKey()).slice(0, 5)} · ${settledTx.length} trx</div></div>${staffStoreInfoStrip()}</div>${syncHeroLine()}</div>${dailyTargetCard()}${emptyStockCard}${statGridHtml}<div class="card bonus-plus-card" style="margin-top:8px"><div class="bonus-plus-row"><div class="bonus-plus-info"><div class="label">Bonus Bulan Ini</div><div class="big" style="color:var(--blue);line-height:1.2;margin-top:2px;">Rp ${rp(sisaBonus)}</div><div class="bonus-note" style="margin-top:3px;">Bonus terhitung ${rp(earnedBonus)} · sudah diambil ${rp(takenBonus)}</div></div></div>${bonusWithdrawalDetailList()}${todayClosingBonusInline()}${staffBonusWithdrawalAction(cashFisik, sisaBonus)}</div>${staffPpobStrip}${staffDailyNoteCard()}${"" /* HIDDEN sementara: <div class="bonus-refresh-note"><span class="note-alert-icon">!</span><span><b>Perhatian:</b> klik ikon refresh saat aplikasi error atau saat Transaksi gagal di lakukan.<br><span style="display:block;margin-top:2px">Copyright © 2026 Program by Alfajri – Rocky Hijab.</span></span></div> */}${headerIconGuide()}`;
}
  // ===== ESTIMASI UANG LACI KEMARIN =====
  // State untuk data tarikan laci kemarin
  if (!state.staffDrawerYesterday) state.staffDrawerYesterday = { dws: null, txList: null, loaded: false };

  async function loadStaffDrawerYesterday() {
    if (state._staffDrawerYesterdayPromise) return state._staffDrawerYesterdayPromise;
    const dk = yesterdayKey();
    state._staffDrawerYesterdayPromise = (async () => {
      try {
        const dwQ = query(collection(db, "drawer_withdrawals"), where("dateKey", "==", dk));
        const dwSnap = await getDocs(dwQ);
        const dws = dwSnap.docs.map(d => ({ id: d.id, ...d.data() })).filter(w => !w.deleted);

        const txQ = query(collection(db, "transactions"), where("dateKey", "==", dk));
        const txSnap = await getDocs(txQ);
        const txList = txSnap.docs.map(d => ({ id: d.id, ...d.data() })).filter(t => !t.deleted);

        let reserve = null;
        try {
          const { data } = await supabase
            .from("staff_change_reserve")
            .select("*")
            .eq("date_key", dk)
            .eq("deleted", false)
            .order("created_at_ms", { ascending: false })
            .limit(1);
          if (data && data[0]) reserve = data[0];
        } catch(e) {}

        state.staffDrawerYesterday = { dws, txList, reserve, loaded: true, dk };
      } catch (e) {
        console.warn("Gagal load data laci kemarin", e);
        state.staffDrawerYesterday = { dws: [], txList: [], reserve: null, loaded: true, dk };
      } finally {
        state._staffDrawerYesterdayPromise = null;
      }
    })();
    return state._staffDrawerYesterdayPromise;
  }

  function getYesterdayDrawerNominal() {
    let ydNominal = 0;
    if (state.staffDrawerYesterday && state.staffDrawerYesterday.loaded) {
      const dws = (state.staffDrawerYesterday.dws || []).filter(w => !w.deleted);
      const txListYd = state.staffDrawerYesterday.txList || [];
      const res = state.staffDrawerYesterday.reserve;
      if (res) {
        dws.push({ createdAtMs: res.created_at_ms, remainingAmount: res.amount });
      }
      
      if (dws.length) {
        let latestDw = dws[0];
        for (const w of dws) { if ((w.createdAtMs || 0) > (latestDw.createdAtMs || 0)) latestDw = w; }
        const latestTime = Number(latestDw.createdAtMs || 0);
        const leftAmount = Number(latestDw.remainingAmount || 0);
        let cashTxAfter = 0;
        for (const t of txListYd) {
          if (Number(t.createdAtMs || 0) > latestTime) {
            const p = String(t.paymentMethod || t.paymentLabel || t.payment || "").toLowerCase();
            if (!p.includes("qris") && !p.includes("transfer")) cashTxAfter += Number(t.amount || 0);
          }
        }
        ydNominal = leftAmount + cashTxAfter;
      } else {
        let cashSum = 0;
        for (const t of txListYd) {
          const p = String(t.paymentMethod || t.paymentLabel || t.payment || "").toLowerCase();
          if (!p.includes("qris") && !p.includes("transfer")) cashSum += Number(t.amount || 0);
        }
        ydNominal = cashSum;
      }
    }
    return ydNominal;
  }

  function drawerWithdrawalCard() {
    // ---- Estimasi Kemarin ----
    const yd = yesterdayKey();
    let yesterdayNominal = null;
    let yesterdayLoading = false;

    if (!state.staffDrawerYesterday.loaded) {
      yesterdayLoading = true;
    } else {
      const dws = (state.staffDrawerYesterday.dws || []).filter(w => !w.deleted);
      const txListYd = state.staffDrawerYesterday.txList || [];
      const res = state.staffDrawerYesterday.reserve;
      if (res) {
        dws.push({ createdAtMs: res.created_at_ms, remainingAmount: res.amount });
      }
      
      if (dws.length) {
        let latestDw = dws[0];
        for (const w of dws) { if ((w.createdAtMs || 0) > (latestDw.createdAtMs || 0)) latestDw = w; }
        const latestTime = Number(latestDw.createdAtMs || 0);
        const leftAmount = Number(latestDw.remainingAmount || 0);
        let cashTxAfter = 0;
        for (const t of txListYd) {
          if (Number(t.createdAtMs || 0) > latestTime) {
            const p = String(t.paymentMethod || t.paymentLabel || t.payment || "").toLowerCase();
            if (!p.includes("qris") && !p.includes("transfer")) cashTxAfter += Number(t.amount || 0);
          }
        }
        yesterdayNominal = leftAmount + cashTxAfter;
      } else {
        let cashSum = 0;
        for (const t of txListYd) {
          const p = String(t.paymentMethod || t.paymentLabel || t.payment || "").toLowerCase();
          if (!p.includes("qris") && !p.includes("transfer")) cashSum += Number(t.amount || 0);
        }
        yesterdayNominal = cashSum;
      }
    }

    const rowStyle = `display:flex;justify-content:space-between;align-items:center;padding:5px 0;font-size:13px`;
    const labelStyle = `color:#6c757d;font-weight:600`;
    const valStyle = `font-weight:900;color:#0ca678;font-family:monospace;font-size:14px`;
    const naStyle = `font-weight:600;color:#ced4da;font-style:italic;font-size:12px`;
    const badgeStyle = `background:#e03131;color:#ffffff;padding:2px 8px;border-radius:6px;font-weight:900;font-family:monospace;font-size:13px`;

    return `
    <style>
      details.uang-kemarin-card > summary { list-style: none; }
      details.uang-kemarin-card > summary::-webkit-details-marker { display: none; }
    </style>
    <details class="card uang-kemarin-card" style="margin-bottom:8px;background:#f8f9fa;border:1px solid #e9ecef;box-shadow:none;padding:8px 12px;cursor:pointer;" ontoggle="this.querySelector('.chevron').style.transform = this.open ? 'rotate(180deg)' : 'rotate(0)'">
      <summary style="display:flex;justify-content:space-between;align-items:center;outline:none;">
        <span style="${labelStyle}">Uang Kemarin</span>
        <svg class="chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:#adb5bd;transition:transform 0.2s;"><path d="M6 9l6 6 6-6"/></svg>
      </summary>
      <div style="margin-top:8px;padding-top:8px;border-top:1px dashed #e9ecef;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:12px;color:#adb5bd">Nominal:</span>
        <span style="${yesterdayNominal !== null ? badgeStyle : naStyle}">${yesterdayLoading ? '...' : (yesterdayNominal !== null ? 'Rp ' + rp(yesterdayNominal) : '—')}</span>
      </div>
    </details>`;
  }


  // ===== SISA UANG KEMBALIAN STAF =====
  const CHANGE_RESERVE_TABLE = "staff_change_reserve";

  async function loadStaffChangeReserve() {
    try {
      const dk = todayKey();
      const { data, error } = await supabase
        .from(CHANGE_RESERVE_TABLE)
        .select("*")
        .eq("date_key", dk)
        .eq("deleted", false)
        .order("created_at_ms", { ascending: false })
        .limit(1);
      if (error) throw error;
      state.staffChangeReserve = data && data[0] ? data[0] : null;
    } catch (e) {
      console.warn("Gagal load sisa kembalian:", e);
      state.staffChangeReserve = undefined; // undefined = belum dimuat / error
    }
  }

  async function saveStaffChangeReserve(amount, note) {
    console.log("[saveStaffChangeReserve] amount:", amount, "note:", note);
    // Anti-double: cek dulu
    await loadStaffChangeReserve();
    const existing = state.staffChangeReserve;
    if (existing && !existing.deleted) {
      const byMe = key(existing.username) === key(state.user?.username);
      if (!byMe) {
        toast(`Kembalian sudah disisihkan oleh ${existing.user_name || existing.username}. Minta dihapus dulu.`, true);
        return;
      }
    }
    if (amount < 0) { toast("Nominal tidak valid (amount: " + amount + ")", true); return; }
    
    // Validasi tidak boleh lebih besar dari total laci
    const cashData = typeof getTodayCashFisik === "function" ? getTodayCashFisik() : { cashFisik: 0, opsTotal: 0, qrisTotal: 0, globalFbTotal: 0 };
    const cashFisik = Number(cashData.cashFisik || 0);
    const ydNominal = typeof getYesterdayDrawerNominal === "function" ? Number(getYesterdayDrawerNominal() || 0) : 0;
    const maxAllowed = cashFisik + ydNominal;
    if (amount > maxAllowed) {
      toast(`Gagal: Nominal kembalian (Rp ${rp(amount)}) melebihi sisa uang laci (Rp ${rp(maxAllowed)}).`, true);
      return;
    }

    try {
      const id = `scr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      const dk = todayKey();
      const payload = {
        id,
        date_key: dk,
        amount: Number(amount),
        note: String(note || "").trim(),
        username: state.user?.username || "",
        user_name: state.user?.name || state.user?.username || "",
        created_at_ms: Date.now(),
        deleted: false
      };
      console.log("[saveStaffChangeReserve] payload:", payload);
      const { data: upsertData, error } = await supabase.from(CHANGE_RESERVE_TABLE).upsert(payload).select();
      console.log("[saveStaffChangeReserve] result:", upsertData, "error:", error);
      if (error) throw error;
      state.staffChangeReserve = payload;
      toast("Kembalian besok berhasil disimpan");
      try {
        if (typeof kirimNotifKembalianBesok === "function") {
          kirimNotifKembalianBesok({
            nominal: amount,
            note,
            namaKasir: state.user?.name || state.user?.username || "Staff",
            maxAllowed,
            sisaSetor: maxAllowed - amount,
            cashFisik,
            ydNominal,
            globalFbTotal: Number(cashData.globalFbTotal || 0),
            qrisTotal: Number(cashData.qrisTotal || 0),
            opsTotal: Number(cashData.opsTotal || 0),
            laciMovedTotal: Number(cashData.laciMovedTotal || 0)
          });
        }
      } catch(e) {
        console.warn("Gagal notif kembalian telegram/wa:", e);
      }

      // Kirim Notifikasi Cloudflare FCM ke Aplikasi Bot Rocky & Admin
      try {
        if (typeof notifyRockyAdmin === "function") {
          notifyRockyAdmin(
            ROCKY_ADMIN_NOTIFY_KEMBALIAN_URL,
            {
              type: "kembalian_besok",
              staff: state.user?.name || state.user?.username || "Staff",
              user: state.user?.name || state.user?.username || "Staff",
              name: state.user?.name || state.user?.username || "Staff",
              nominal: amount,
              amount: amount,
              sisaSetor: maxAllowed - amount,
              note: note || "-",
              cashFisik,
              ydNominal,
              dateKey: todayKey()
            },
            "Notif Kembalian Besok"
          ).catch(() => {});
        }
      } catch(eNotif) {
        console.warn("Gagal notif FCM kembalian:", eNotif);
      }
      // Re-render history page
      if (state.page === "history") history();
      else render();
    } catch (e) {
      console.error("[saveStaffChangeReserve] ERROR:", e);
      toast((e.message || e.details || JSON.stringify(e) || "Gagal simpan kembalian"), true);
    }
  }

  window.deleteStaffChangeReserve = async function(id) {
    const reserve = state.staffChangeReserve;
    if (!reserve || reserve.id !== id) { toast("Data tidak ditemukan", true); return; }
    const isOwner = key(reserve.username) === key(state.user?.username);
    if (!isOwner) { toast("Hanya yang menyisihkan yang bisa menghapus", true); return; }
    
    const p = await pinAsk(`Hapus uang kembalian besok?`);
    if (!p) return;
    const pinCheck = await verifyStaffPinOnServer(p);
    if (!pinCheck.ok) {
      toast(pinCheck.error || "PIN salah!", true);
      return;
    }

    try {
      const { error } = await supabase
        .from(CHANGE_RESERVE_TABLE)
        .update({ deleted: true, deleted_at_ms: Date.now() })
        .eq("id", id);
      if (error) throw error;
      state.staffChangeReserve = null;
      toast("Sisa kembalian dihapus");
      if (state.page === "history") history();
      else render();
      try {
        const kasir = state.user?.name || state.user?.username || "Staff";
        const formatRp = (num) => "Rp " + Number(Math.round(num || 0)).toLocaleString("id-ID");
        const delMsg = `🗑️ *KEMBALIAN BESOK DIHAPUS*\n\n` +
          `👤 Kasir: *${kasir}*\n` +
          `Nominal kembalian (Rp ${formatRp(reserve.amount || 0)}) telah dibatalkan/dihapus.\n\n` +
          `_Status uang laci kembali normal._`;
        sendTelegramMessage(delMsg).catch(() => {});
        notifyRockyAdmin(
          ROCKY_ADMIN_NOTIFY_WORKER_URL,
          {
            type: "transaction_delete",
            title: "Kembalian Besok Dihapus",
            body: `${kasir} menghapus kembalian besok Rp ${formatRp(reserve.amount || 0)}`,
            speechText: "Kembalian besok dihapus",
            amount: reserve.amount || 0,
            user: kasir,
            staff: kasir
          },
          "Notif Hapus Kembalian"
        ).catch(() => {});
      } catch (_) {}
    } catch (e) {
      toast(e.message || "Gagal hapus sisa kembalian", true);
    }
  };

  window.openChangeReserveModal = async function() {
    if (!state.data.opsAccess) return toast("Kamu tidak memiliki Akses Oprasional untuk membuat kembalian besok", true);
    
    const pin = await pinAsk("");
    if (!pin) return toast("PIN dibatalkan", true);
    const pinCheck = await verifyStaffPinOnServer(pin, { mode: "kembalian_besok" });
    if (!pinCheck.ok) {
      return toast(pinCheck.error || "PIN salah atau dibatalkan", true);
    }
    const adminWithdrawnToday = (state.data.drawerWithdrawals || []).some(w => {
      if (w.deleted || w.status === "deleted") return false;
      return String(w.dateKey || "").slice(0, 10) === todayKey();
    });
    if (adminWithdrawnToday) {
      return toast("Gagal: Admin sudah menarik uang laci hari ini.", true);
    }

    const existing = state.staffChangeReserve;
    if (existing && !existing.deleted) {
      const byMe = key(existing.username) === key(state.user?.username);
      if (!byMe) {
        modal(
          "Kembalian Sudah Disisihkan",
          `<div class="hint" style="margin-bottom:12px">Hanya bisa ada <b>satu entri</b> per hari. <br><br><b>${esc(existing.user_name || existing.username)}</b> sudah menyisihkan <b>Rp ${rp(Number(existing.amount || 0))}</b>.<br>Minta mereka menghapus terlebih dahulu.</div>`,
          `<button class="btn primary" onclick="closeModal()">Tutup</button>`
        );
        return;
      }
    }
    const { cashFisik } = getTodayCashFisik();

    let ydNominal = 0;
    if (state.staffDrawerYesterday && state.staffDrawerYesterday.loaded) {
      const dws = (state.staffDrawerYesterday.dws || []).filter(w => !w.deleted);
      const txListYd = state.staffDrawerYesterday.txList || [];
      const res = state.staffDrawerYesterday.reserve;
      if (res) {
        dws.push({ createdAtMs: res.created_at_ms, remainingAmount: res.amount });
      }

      if (dws.length) {
        let latestDw = dws[0];
        for (const w of dws) { if ((w.createdAtMs || 0) > (latestDw.createdAtMs || 0)) latestDw = w; }
        const latestTime = Number(latestDw.createdAtMs || 0);
        const leftAmount = Number(latestDw.remainingAmount || 0);
        let cashTxAfter = 0;
        for (const t of txListYd) {
          if (Number(t.createdAtMs || 0) > latestTime) {
            const p = String(t.paymentMethod || t.paymentLabel || t.payment || "").toLowerCase();
            if (!p.includes("qris") && !p.includes("transfer")) cashTxAfter += Number(t.amount || 0);
          }
        }
        ydNominal = leftAmount + cashTxAfter;
      } else {
        let cashSum = 0;
        for (const t of txListYd) {
          const p = String(t.paymentMethod || t.paymentLabel || t.payment || "").toLowerCase();
          if (!p.includes("qris") && !p.includes("transfer")) cashSum += Number(t.amount || 0);
        }
        ydNominal = cashSum;
      }
    }

    window._calcReservePreview = function(inp) {
      const v = Number((inp.value || "").replace(/\D/g, ""));
      const total = cashFisik + ydNominal - v;
      const el = document.getElementById("calcTotalDisetor");
      const elV = document.getElementById("calcKembalianBesok");
      if(el) el.textContent = "Rp " + rp(total);
      if(elV) elV.textContent = "- Rp " + rp(v);
    };

    modal(
      "Buat Kembalian Besok",
      `<div class="hint" style="margin-bottom:12px">Masukkan nominal uang kembalian untuk besok yang kamu sisihkan dari laci hari ini.</div>
      <input type="tel" id="changeReserveAmount" class="input" placeholder="Nominal (Rp)" inputmode="numeric" oninput="formatRupiahInput(this); window._calcReservePreview(this)" style="width:100%;box-sizing:border-box;font-size:18px;font-weight:800;padding:12px 14px;border:1.5px solid var(--line);border-radius:12px;background:var(--card2);color:var(--text);outline:none;font-family:monospace;margin-bottom:10px">
      <input type="text" id="changeReserveNote" class="input" placeholder="Catatan (opsional)" style="width:100%;box-sizing:border-box;font-size:14px;padding:10px 14px;border:1.5px solid var(--line);border-radius:12px;background:var(--card2);color:var(--text);outline:none;margin-bottom:12px">
      
      <div style="background:var(--card2);border:1.5px solid var(--line);border-radius:12px;padding:12px;font-size:12px;color:var(--text)">
        <div style="display:flex;justify-content:space-between;margin-bottom:4px">
          <span style="color:var(--text-soft)">Cash fisik hari ini:</span>
          <span style="font-weight:700">Rp ${rp(cashFisik)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:4px">
          <span style="color:var(--text-soft)">Ditambah uang kemarin:</span>
          <span style="font-weight:700">Rp ${rp(ydNominal)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:8px">
          <span style="color:var(--text-soft)">Dikurangi kembalian besok:</span>
          <span style="font-weight:700;color:#e03131" id="calcKembalianBesok">- Rp 0</span>
        </div>
        <div style="border-top:1px dashed var(--line);padding-top:8px;display:flex;justify-content:space-between;align-items:center">
          <span style="font-weight:800">Sisa yang harus disetor:</span>
          <span style="font-weight:900;font-size:14px;color:#0ca678" id="calcTotalDisetor">Rp ${rp(cashFisik + ydNominal)}</span>
        </div>
      </div>`,
      `<button class="btn" onclick="closeModal()">Batal</button><button class="btn primary" onclick="(async()=>{const a=Number((document.getElementById('changeReserveAmount')?.value||'').replace(/\\D/g,''));const n=document.getElementById('changeReserveNote')?.value||'';closeModal();await window.__saveStaffChangeReserve(a,n);})()">Simpan</button>`
    );
  };
  window.__saveStaffChangeReserve = saveStaffChangeReserve;

  function staffChangeReserveCard() {
    const reserve = state.staffChangeReserve;
    const myKey = key(state.user?.username);

    const withdrawalsToday = (state.data.drawerWithdrawals || []).filter(w => {
      if (w.deleted || w.status === "deleted") return false;
      return String(w.dateKey || "").slice(0, 10) === todayKey();
    });
    const adminWithdrawnToday = withdrawalsToday.length > 0;

    let contentHtml = "";
    if (reserve === undefined) {
      contentHtml = `<div style="font-size:12px;color:#adb5bd;font-style:italic">Memuat data...</div>`;
    } else if (!reserve) {
      if (adminWithdrawnToday) {
        const lastDw = withdrawalsToday[withdrawalsToday.length - 1];
        const reserveTime = Number(lastDw.createdAtMs || 0);
        const baseAmount = Number(lastDw.remainingAmount || 0);
        
        const map = new Map();
        for (const t of (state.data.targetTx || [])) {
          if (!deleted(t) && !isDigitalTxUnsettled(t) && txDate(t) === todayKey()) map.set(t.id, t);
        }
        for (const t of todayTx()) {
          if (!deleted(t) && !isDigitalTxUnsettled(t)) map.set(t.id, t);
        }
        const globalToday = Array.from(map.values());
        const txAfter = globalToday.filter(t => {
          if (ms(t) <= reserveTime) return false;
          const pm = String(t.paymentMethod || t.paymentLabel || "").toLowerCase();
          return !pm.includes("qris") && !pm.includes("transfer");
        });
        const cashBaru = txAfter.reduce((sum, t) => sum + Number(t.amount || 0), 0);
        const totalKembalian = baseAmount + cashBaru;
        
        const timeLabel = reserveTime
          ? new Date(reserveTime).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " WIB"
          : "";

        contentHtml = `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0">
            <div style="display:flex;align-items:center;gap:6px">
              <span style="color:#6c757d;font-weight:600">Admin ${staffSvgIcon("lock", 12, "color:#e03131;margin-left:2px;", "Laci Ditutup")}</span>
              <span style="font-size:10px;font-weight:700;color:#6c757d;background:#e9ecef;border-radius:99px;padding:1px 6px">${timeLabel}</span>
            </div>
            <div style="display:flex;align-items:center;gap:12px">
              <span style="font-weight:900;color:#0ca678;font-family:monospace;font-size:14px">Rp ${rp(totalKembalian)}</span>
            </div>
          </div>
        `;
      } else {
        if (state.data.opsAccess) {
          contentHtml = `
            <div style="font-size:12px;color:#adb5bd;font-style:italic;margin-bottom:10px">Belum ada staf yang membuat kembalian besok hari ini.</div>
            <button onclick="openChangeReserveModal()" style="width:100%;padding:10px;border-radius:10px;border:2px dashed #0ca678;background:transparent;color:#0ca678;font-size:13px;font-weight:800;cursor:pointer;">+ Buat Kembalian Besok</button>`;
        } else {
          contentHtml = `
            <div style="font-size:12px;color:#adb5bd;font-style:italic;margin-bottom:10px">Akses ditutup</div>
            <div style="font-size:11px;color:#e03131;background:#fff5f5;padding:8px;border-radius:6px;text-align:center;border:1px dashed #ffc9c9">Hanya staff dengan akses Oprasional</div>`;
        }
      }
    } else {
      const resInfo = getTodayReserveDrawerSummary() || {
        byMe: key(reserve.username) === myKey,
        totalKembalian: Number(reserve.amount || 0),
        timeLabel: "",
        note: reserve.note || "",
      };
      const byMe = resInfo.byMe;
      const timeLabel = resInfo.timeLabel;
      const totalKembalian = resInfo.totalKembalian;

      const noteHtml = reserve.note ? `<div style="font-size:11px;color:rgba(255,255,255,0.86);margin-top:2px">${esc(reserve.note)}</div>` : "";
      const deleteBtn = byMe
        ? `<button onclick="window.deleteStaffChangeReserve('${esc(reserve.id)}')" style="padding:4px 9px;border-radius:8px;border:1px solid rgba(255,255,255,0.48);background:rgba(255,255,255,0.18);color:#ffffff;font-size:10.5px;font-weight:800;cursor:pointer;flex-shrink:0">Hapus</button>`
        : "";

      // Hitung total uang disetor khusus untuk pembuat
      let disetorHtml = "";
      if (byMe) {
        const { cashFisik } = getTodayCashFisik();
        let ydNominal = 0;
        if (state.staffDrawerYesterday && state.staffDrawerYesterday.loaded) {
          const dws = (state.staffDrawerYesterday.dws || []).filter(w => !w.deleted);
          const txListYd = state.staffDrawerYesterday.txList || [];
          const res = state.staffDrawerYesterday.reserve;
          if (res) {
            dws.push({ createdAtMs: res.created_at_ms, remainingAmount: res.amount });
          }
          
          if (dws.length) {
            let latestDw = dws[0];
            for (const w of dws) { if ((w.createdAtMs || 0) > (latestDw.createdAtMs || 0)) latestDw = w; }
            const latestTime = Number(latestDw.createdAtMs || 0);
            const leftAmount = Number(latestDw.remainingAmount || 0);
            let cashTxAfter = 0;
            for (const t of txListYd) {
              if (Number(t.createdAtMs || 0) > latestTime) {
                const p = String(t.paymentMethod || t.paymentLabel || t.payment || "").toLowerCase();
                if (!p.includes("qris") && !p.includes("transfer")) cashTxAfter += Number(t.amount || 0);
              }
            }
            ydNominal = leftAmount + cashTxAfter;
          } else {
            let cashSum = 0;
            for (const t of txListYd) {
              const p = String(t.paymentMethod || t.paymentLabel || t.payment || "").toLowerCase();
              if (!p.includes("qris") && !p.includes("transfer")) cashSum += Number(t.amount || 0);
            }
            ydNominal = cashSum;
          }
        }
        const totalDisetor = cashFisik + ydNominal - totalKembalian;
        disetorHtml = `
          <div style="margin-top:8px;padding-top:8px;border-top:1px dashed rgba(255,255,255,0.32);display:flex;justify-content:space-between;align-items:center">
            <span style="font-weight:800;color:rgba(255,255,255,0.92);font-size:12px">Total uang laci disetor:</span>
            <span class="num" style="font-weight:900;color:#ffffff;font-size:14.5px">Rp ${rp(totalDisetor)}</span>
          </div>`;
      }

      contentHtml = `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0">
          <div style="display:flex;flex-direction:column">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span style="color:#ffffff;font-weight:850;font-size:13.5px">${esc(reserve.user_name || reserve.username)}</span>
              ${timeLabel ? `<span style="font-size:11px;font-weight:600;color:rgba(255,255,255,0.86)">· ${esc(timeLabel)}</span>` : ""}
            </div>
            ${noteHtml}
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="num" style="font-weight:900;color:#ffffff;font-size:15px">Rp ${rp(totalKembalian)}</span>
            ${deleteBtn}
          </div>
        </div>
        ${disetorHtml}`;
    }

    const cardStyle = reserve
      ? "margin-bottom:8px;background:#d6336c;border:none;border-radius:18px;box-shadow:none;padding:12px 14px;color:#ffffff"
      : "margin-bottom:8px;background:#f8fff9;border:1.5px solid #c3fae8;box-shadow:none;padding:12px";
    return `
    <div class="card" style="${cardStyle}">
      ${contentHtml}
    </div>`;
  }

  async function loadAndRenderHistory() {
    // Load data kemarin dan sisa kembalian secara paralel
    await Promise.all([
      state.staffDrawerYesterday.loaded ? Promise.resolve() : loadStaffDrawerYesterday(),
      loadStaffChangeReserve()
    ]);
    history();
  }

  function history() {
    const items = sortDesc(historyTx());
    const settledItems = items.filter(t => !isDigitalTxUnsettled(t));
    const totalHistoryAmount = settledItems.reduce((s, t) => s + settledTxAmount(t), 0);
    const drawerCard = drawerWithdrawalCard();
    const reserveCard = staffChangeReserveCard();
    const printAllCard = settledItems.length
      ? `<div class="card" style="margin-bottom:8px"><button class="btn primary block tx-print-all-btn" onclick="printTodayTransactions()">${txHistoryIcon("print")} Cetak Semua Transaksi Hari Ini</button><div class="hint" style="margin-top:6px">Cetak ${settledItems.length} transaksi lunas/sukses hari ini dalam 1 struk.</div></div>`
      : "";
    
    let body = "";
    if (!items.length) {
      body = '<div class="empty">Belum ada transaksi hari ini.</div>';
    } else if (isRismaSpecialUser()) {
      const myU = key(state.user?.username);
      const myItems = items.filter(t => key(t.user) === myU);
      const otherItems = items.filter(t => key(t.user) !== myU);
      
      let html = `<div class="tx-table"><div class="tx-head"><span>Nama / Jam</span><span>Nominal</span><span style="text-align:right">Aksi</span></div><div class="tx-list">`;
      if (myItems.length) {
        html += myItems.map(txItem).join("");
      }
      
      const salesByUser = {};
      for (const t of items) {
        const u = esc(String(t.name || t.user || "-").trim().split(" ")[0]);
        salesByUser[u] = (salesByUser[u] || 0) + Number(t.amount || 0);
      }
      const sortedStaff = Object.keys(salesByUser).map(u => ({ name: u, total: salesByUser[u] })).sort((a, b) => b.total - a.total);
      
      const shortRp = (num) => {
        if (num >= 1000000) return (num / 1000000).toFixed(1).replace('.0', '') + 'jt';
        if (num >= 1000) return (num / 1000).toFixed(0) + 'k';
        return rp(num);
      };

      let topHtml = "";
      let bottomHtml = "";
      if (sortedStaff.length > 0) {
        const trendUp = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-left:4px; margin-bottom:-2px;"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>`;
        const trendDown = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right:4px; margin-bottom:-2px;"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"></polyline><polyline points="17 18 23 18 23 12"></polyline></svg>`;
        
        const top = sortedStaff[0];
        topHtml = `<span style="color:var(--green); display:inline-flex; align-items:center;">${top.name} (${shortRp(top.total)}) ${trendUp}</span>`;
        
        const bottomCandidates = sortedStaff.filter(s => !["risma", "aji", "admin"].includes(s.name.toLowerCase()));
        if (bottomCandidates.length > 0) {
          const bottom = bottomCandidates[bottomCandidates.length - 1];
          if (bottom.name !== top.name) {
            bottomHtml = `<span style="color:var(--red); display:inline-flex; align-items:center;">${trendDown} ${bottom.name} (${shortRp(bottom.total)})</span>`;
          }
        }
      }

      // Cari produk terlaris hari ini (hanya yang terdaftar di masterProdukData)
      const productCounts = {};
      for (const t of items) {
        if (t.pending) continue;
        const noteLines = String(t.note || "").split("\n").map(x => x.trim()).filter(Boolean);
        if (noteLines.length > 0 && noteLines[0] !== "Transaksi" && noteLines[0] !== "-") {
          for (const item of noteLines) {
            let name = item;
            let qty = 1;
            const lower = item.toLowerCase();
            if (lower.includes(" qty ")) {
              const parts = item.split(/ qty /i);
              name = parts[0].trim();
              const q = parseInt(parts[1], 10);
              qty = isNaN(q) ? 1 : q;
            }
            const nameUpper = name.toUpperCase();
            if (masterProdukData && masterProdukData[nameUpper]) {
              productCounts[nameUpper] = (productCounts[nameUpper] || 0) + qty;
            }
          }
        }
      }
      let bestProduct = "";
      let bestQty = 0;
      for (const p in productCounts) {
        if (productCounts[p] > bestQty) {
          bestQty = productCounts[p];
          bestProduct = p;
        }
      }
      const centerText = bestProduct ? `${bestProduct} = ${bestQty}` : "Transaksi Staf Lain";

      const presentSet = targetAttendanceUsers();
      const txUsersSet = new Set();
      for (const t of (state.data.targetTx || [])) {
        if (!t.pending && !deleted(t)) txUsersSet.add(key(t.user));
      }
      const belumPenglaris = [];
      for (const u of presentSet) {
        if (!txUsersSet.has(u) && !["risma", "aji", "admin"].includes(u)) {
          belumPenglaris.push(u.charAt(0).toUpperCase() + u.slice(1));
        }
      }
      
      if (otherItems.length) {
        html += `<div class="card" style="padding:10px 12px; display:flex; align-items:center; justify-content:space-between; font-weight:800; font-size:12px; margin: 12px 0; background:var(--card2); color:var(--text-soft); border-radius:12px;">
          <div style="flex:1; text-align:left;">${topHtml}</div>
          <div style="flex:0 0 auto; color:var(--text);">${centerText}</div>
          <div style="flex:1; text-align:right;">${bottomHtml}</div>
        </div>`;
      }
      
      if (belumPenglaris.length) {
        html += `<style>@keyframes zzzFloatSmall { 0%, 100% { transform: translateY(0) rotate(-5deg); } 50% { transform: translateY(-2px) rotate(5deg); } }</style>
        <div class="card" style="padding:10px 12px; margin-bottom: 12px; ${!otherItems.length ? 'margin-top: 12px;' : ''} background:#ff4444; border-radius:12px; display:flex; align-items:center; justify-content:center; gap:8px; font-size:12px; font-weight:800; color:#fff; box-shadow: 0 4px 12px rgba(255,68,68,0.3); border:none;">
           <span style="font-size:16px; animation: zzzFloatSmall 3s ease-in-out infinite;">😴</span>
           <span>Belum pecah telur: ${belumPenglaris.join(", ")}</span>
        </div>`;
      }

      if (otherItems.length) {
        html += otherItems.map(txItem).join("");
      }
      html += `</div></div>`;
      body = html;
    } else {
      body = `<div class="tx-table"><div class="tx-head"><span>Nama / Jam</span><span>Nominal</span><span style="text-align:right">Aksi</span></div><div class="tx-list">${items.map(txItem).join("")}</div></div>`;
    }

    const instantHistoryItems = items.filter(t => (t.source === "instant_order" || Boolean(t.instantOrderId)) && !isDigitalTxUnsettled(t));
    const instantTotalAmount = instantHistoryItems.reduce((s, t) => s + Number(t.amount || 0), 0);
    const instantCard = instantHistoryItems.length ? `
      <div class="card" style="margin-bottom:8px;background:#f0fdf4;border:1.5px solid #86efac;border-radius:14px;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;${hasInstantOrderAccess() ? "cursor:pointer;" : ""}"${hasInstantOrderAccess() ? ` onclick="go('instant_order')"` : ""}>
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="width:34px;height:34px;border-radius:10px;background:#00880d;color:#fff;display:flex;align-items:center;justify-content:center;">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17.5" r="3"/><circle cx="18.5" cy="17.5" r="3"/><path d="M15 6h2.5l2 5"/><path d="M9 17.5h5l3-6H8.5l-2 6"/><path d="M10 11.5V9h3"/></svg>
          </div>
          <div>
            <div style="font-size:11px;font-weight:800;color:#14532d;letter-spacing:0.5px;">ORDER INSTAN (GRAB / GOSEND)</div>
            <div style="font-size:11.5px;color:#166534;">${instantHistoryItems.length} Trx Sampai Hari Ini</div>
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:14px;font-weight:900;color:#14532d;">Rp ${rp(instantTotalAmount)}</div>
        </div>
      </div>` : "";
    const ppobHistoryItems = items.filter(t => isPpobTx(t) && !isDigitalTxUnsettled(t));
    const ppobTotalAmount = ppobHistoryItems.reduce((s, t) => s + Number(t.amount || 0), 0);
    const ppobCard = ppobHistoryItems.length ? `
      <div class="card" style="margin-bottom:8px;background:#f0fdf4;border:1.5px solid #bbf7d0;border-radius:14px;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="width:34px;height:34px;border-radius:10px;background:#16a34a;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(22,163,74,0.25);">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
          </div>
          <div>
            <div style="font-size:11px;font-weight:800;color:#166534;letter-spacing:0.5px;">PRODUK DIGITAL (PPOB)</div>
            <div style="font-size:11.5px;color:var(--muted);">${ppobHistoryItems.length} Trx Berhasil Hari Ini</div>
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:14px;font-weight:900;color:#15803d;">Rp ${rp(ppobTotalAmount)}</div>
        </div>
      </div>` : "";
    const zidHistoryItems = items.filter(t => isZidStoreTx(t) && !isDigitalTxUnsettled(t));
    const zidTotalAmount = zidHistoryItems.reduce((s, t) => s + Number(t.amount || 0), 0);
    const zidCard = zidHistoryItems.length ? `
      <div class="card" style="margin-bottom:8px;background:#eef2ff;border:1.5px solid #c7d2fe;border-radius:14px;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="width:34px;height:34px;border-radius:10px;background:#4f46e5;color:#fff;display:flex;align-items:center;justify-content:center;">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path></svg>
          </div>
          <div>
            <div style="font-size:11px;font-weight:800;color:#312e81;letter-spacing:0.5px;">ZIDSTORE (PPOB &amp; AKRAB)</div>
            <div style="font-size:11.5px;color:var(--muted);">${zidHistoryItems.length} Trx Hari Ini</div>
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:14px;font-weight:900;color:#4f46e5;">Rp ${rp(zidTotalAmount)}</div>
        </div>
      </div>` : "";

    const historySubLabel = settledItems.length === items.length
      ? `${items.length} transaksi`
      : `${settledItems.length} sukses / ${items.length} data`;
    page.innerHTML = `${top("Riwayat Hari Ini", `${historySubLabel} • Rp ${rp(totalHistoryAmount)}`)}${syncBar()}${instantCard}${ppobCard}${zidCard}${drawerCard}${reserveCard}${printAllCard}${body}`;

    // Jika belum load data async, load dan re-render
    if (!state.staffDrawerYesterday.loaded || state.staffChangeReserve === undefined) {
      loadAndRenderHistory();
    }
  }


  const __baseHomeWithUnlockCard = home;
  home = function () {
    __baseHomeWithUnlockCard();
    if (isRismaSpecialUser() && page) {
      const grid = page.querySelector(".staff-stat-grid");
      if (grid) {
        grid.style.display = "none";
      }
    }
    const card = unlockHomeCard();
    if (!card || !page) return;
    const stock = page.querySelector(".stock-empty-card");
    if (stock) stock.insertAdjacentHTML("afterend", card);
    else page.insertAdjacentHTML("beforeend", card);
  };

  function cleanBelanjaText(v) {
    return String(v || "")
      .replace(/[<>]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }
  function belanjaSlug(v) {
    return (
      cleanBelanjaText(v)
        .toLowerCase()
        .replace(/\s+/g, "_")
        .replace(/[^a-z0-9_\-.]/g, "")
        .slice(0, 70) || "item"
    );
  }
  function getBelanjakuBridgeQueue() {
    try {
      const raw = JSON.parse(
        localStorage.getItem(BELANJAKU_BRIDGE_KEY) || "[]",
      );
      return Array.isArray(raw) ? raw.filter(Boolean) : [];
    } catch (e) {
      return [];
    }
  }
  function setBelanjakuBridgeQueue(list) {
    try {
      localStorage.setItem(
        BELANJAKU_BRIDGE_KEY,
        JSON.stringify((list || []).slice(-250)),
      );
    } catch (e) {}
  }
  function saveBelanjakuBridgeQueue(item) {
    const list = getBelanjakuBridgeQueue().filter(
      (x) => String(x.id) !== String(item.id),
    );
    list.push(item);
    setBelanjakuBridgeQueue(list);
  }
  function stockEmptyIcon() {
    return '<svg class="stock-empty-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5 12 4l8 4.5"/><path d="M4 8.5V17l8 4 8-4V8.5"/><path d="M12 12.5 4 8.5"/><path d="M12 12.5 20 8.5"/><path d="M12 12.5V21"/><path d="M8.5 16h7"/></svg>';
  }
  function stockEmptyQuickCard() {
    return `<div class="card stock-empty-card"><div class="stock-empty-left"><div class="stock-empty-icon">${stockEmptyIcon()}</div><div class="stock-empty-copy"><div class="label">Barang Kosong</div><div class="hint">Laporkan Segera Apabila Ada Stok Barang Yang Menipis Atau Kosong</div></div></div><button class="btn stock-empty-btn" type="button" onclick="openEmptyStock()">Laporkan</button></div>`;
  }
  function normalizeEmptyStockVariants(list) {
    const merged = [],
      seen = new Set();
    (Array.isArray(list) ? list : []).forEach((row) => {
      const colorName = cleanBelanjaText(row?.colorName || row?.color || "");
      if (!colorName) return;
      const k = colorName.toLowerCase();
      if (seen.has(k)) return;
      seen.add(k);
      // Qty sengaja tidak ditampilkan di STF. Nilai 1 hanya untuk kompatibilitas data Belanjaku.
      merged.push({ colorName, qty: 1, done: false });
    });
    return merged;
  }
  function addEmptyStockVariantRow(colorName = "") {
    const list = $("emptyStockVariantList");
    if (!list) return;
    const row = document.createElement("div");
    row.className = "empty-stock-variant-row";
    row.style.cssText =
      "display:grid;grid-template-columns:minmax(0,1fr) 36px;gap:7px;align-items:end;margin-bottom:8px";
    row.innerHTML = `<div><div class="label" style="font-size:10px;margin-bottom:4px">Warna</div><input class="empty-stock-color" autocomplete="off" placeholder="Warna"></div><button type="button" class="btn danger" style="min-height:42px;padding:0;border-radius:10px" onclick="removeEmptyStockVariantRow(this)">×</button>`;
    const color = row.querySelector(".empty-stock-color");
    if (color) color.value = cleanBelanjaText(colorName);
    list.appendChild(row);
    setTimeout(() => color?.focus({ preventScroll: true }), 40);
    return row;
  }
  function removeEmptyStockVariantRow(btn) {
    const list = $("emptyStockVariantList"),
      row = btn?.closest?.(".empty-stock-variant-row");
    if (!list || !row) return;
    const rows = [...list.querySelectorAll(".empty-stock-variant-row")];
    if (rows.length <= 1) {
      const color = row.querySelector(".empty-stock-color");
      if (color) color.value = "";
      color?.focus();
    } else row.remove();
  }
  function getEmptyStockVariants() {
    return normalizeEmptyStockVariants(
      [...document.querySelectorAll(".empty-stock-variant-row")].map((row) => ({
        colorName: row.querySelector(".empty-stock-color")?.value,
      })),
    );
  }
  function buildBelanjakuEmptyItem({ name, variants }) {
    const now = Date.now(),
      nowISO = new Date(now).toISOString(),
      u = key(state.user?.username || "staff"),
      displayName = state.user?.name || state.user?.username || "Staff";
    const cleanName = cleanBelanjaText(name);
    const cleanVariants = normalizeEmptyStockVariants(variants);
    const id =
      "stafku_empty_" +
      belanjaSlug(u) +
      "_" +
      now +
      "_" +
      Math.random().toString(36).slice(2, 7);
    const variantText = cleanVariants.map((v) => v.colorName).join(", ");
    const baseNote = `Dari Stafku (${displayName}) - barang kosong`;
    return {
      id,
      name: cleanName,
      supplierName: "",
      kodiPrice: 0,
      variants: cleanVariants,
      unit: "pcs",
      priority: "Tinggi",
      note: variantText ? `${baseNote}. Warna: ${variantText}` : baseNote,
      done: false,
      source: "stafku_barang_kosong",
      staffStatus: "inbox",
      staffRequest: true,
      createdBy: u,
      createdByName: displayName,
      createdAt: nowISO,
      updatedAt: nowISO,
      createdAtMs: now,
      updatedAtMs: now,
    };
  }
  async function sendBelanjakuItemToSupabase(item) {
    if (typeof fetch !== "function") return false;
    try {
      const url = `${BELANJAKU_SUPABASE_URL.replace(/\/$/, "")}/rest/v1/${BELANJAKU_SUPABASE_ITEMS_TABLE}?on_conflict=id`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          apikey: BELANJAKU_SUPABASE_ANON_KEY,
          Authorization: `Bearer ${BELANJAKU_SUPABASE_ANON_KEY}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify({
          id: item.id,
          data: item,
          updated_at: item.updatedAt || new Date().toISOString(),
        }),
      });
      if (!res.ok)
        throw new Error("Supabase " + res.status + ": " + (await res.text()));
      return true;
    } catch (e) {
      console.warn("Belanjaku bridge belum terkirim", e);
      return false;
    }
  }
  async function syncBelanjakuBridgeQueue() {
    const queue = getBelanjakuBridgeQueue();
    if (!queue.length) return { sent: 0, remaining: 0 };
    const remaining = [];
    let sent = 0;
    for (const item of queue) {
      const ok = await sendBelanjakuItemToSupabase(item);
      if (ok) sent += 1;
      else remaining.push(item);
    }
    setBelanjakuBridgeQueue(remaining);
    return { sent, remaining: remaining.length };
  }
  function openEmptyStock() {
    if (!state.user) return toast("Silakan login ulang");
    modal(
      "Barang Kosong",
      `<div class="tx-chip"><span>Terima Kasih Sudah Ikut Berkontribusi 🔥🔥🔥🔥</span><b>${timeNow()} WIB</b></div><div class="field"><div class="label">Nama Barang</div><input id="emptyStockName" autocomplete="off" placeholder="isi Nama Barang"></div><div class="field"><div class="between" style="margin-bottom:7px;align-items:center"><div class="label" style="margin:0">Warna</div><button type="button" class="btn warn sm" onclick="addEmptyStockVariantRow()">+ Warna</button></div><div id="emptyStockVariantList"><div class="empty-stock-variant-row" style="display:grid;grid-template-columns:minmax(0,1fr) 36px;gap:7px;align-items:end;margin-bottom:8px"><div><div class="label" style="font-size:10px;margin-bottom:4px">Warna</div><input class="empty-stock-color" autocomplete="off" placeholder="Warna"></div><button type="button" class="btn danger" style="min-height:42px;padding:0;border-radius:10px" onclick="removeEmptyStockVariantRow(this)">×</button></div></div><div class="hint" style="display:block;margin-top:2px">Isi nama barang dan warna saja</div></div><div class="tx-note-mini">Setelah dikirim, barang masuk halaman <b>Kiriman Staff</b><b</b>.</div>`,
      `<button type="button" class="btn danger" onclick="closeModal(true)">Batal</button><button type="button" class="btn warn" onclick="submitEmptyStock()">Kirim</button>`,
      "tx-modal",
    );
    setTimeout(() => $("emptyStockName")?.focus(), 80);
  }
  async function submitEmptyStock() {
    const name = cleanBelanjaText($("emptyStockName")?.value),
      variants = getEmptyStockVariants();
    if (!name) return toast("Nama barang wajib diisi");
    if (!variants.length) return toast("Minimal isi 1 warna");
    const item = buildBelanjakuEmptyItem({ name, variants });
    saveBelanjakuBridgeQueue(item);
    closeModal(true);
    toast(`${variants.length} warna disiapkan untuk Belanjaku`);
    const result = await syncBelanjakuBridgeQueue();
    if (result.sent > 0) toast("Barang kosong multi warna masuk ke Belanjaku");
    else toast("Tersimpan lokal, buka Belanjaku lalu refresh");
  }

  async function pinAsk(msg = "Masukkan PIN") {
    return new Promise((res) => {
      window.__pin = (v) => {
        closeModal();
        delete window.__pin;
        res(String(v || ""));
      };
      modal(
        "Verifikasi PIN",
        `<div class="hint" style="margin-bottom:8px">${esc(msg)}</div><input id="pinx" type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code" placeholder="PIN" style="text-align:center;font-size:22px;font-weight:950">`,
        `<button class="btn" onclick="__pin('')">Batal</button><button class="btn primary" onclick="__pin(document.getElementById('pinx').value)">Lanjut</button>`,
      );
      setTimeout(() => $("pinx")?.focus(), 60);
    });
  }
  const TX_PAYMENT_METHODS = { cash: "Cash", qris_transfer: "QRIS", transfer: "Transfer Bank" };
  let pendingTxDraft = null;
  let txPaymentSubmitting = false;
  function normalizeTxPaymentMethod(v) {
    const s = key(v)
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    if (s === "cash") return "cash";
    if (s === "transfer" || s === "transfer_bank" || s === "bank_transfer") return "transfer";
    if (
      s === "qris" ||
      s === "qris_transfer" ||
      s === "qris_transfer_bank" ||
      s === "qris_dan_transfer"
    )
      return "qris_transfer";
    return "";
  }
  function txPaymentLabel(v) {
    const m = normalizeTxPaymentMethod(v);
    if (m) return TX_PAYMENT_METHODS[m];
    const s = String(v || "").trim();
    return s || "";
  }

  const notifiedQrisOrderIds = new Set();

  function notifiedQrisStorageKey() {
    return "rocky_notified_qris_orders_" + todayKey();
  }
  function markQrisAdminNotified(orderId) {
    const oid = String(orderId || "").trim();
    if (!oid) return;
    notifiedQrisOrderIds.add(oid);
    try {
      const k = notifiedQrisStorageKey();
      const raw = localStorage.getItem(k);
      const list = raw ? JSON.parse(raw) : [];
      if (Array.isArray(list) && !list.includes(oid)) {
        list.push(oid);
        localStorage.setItem(k, JSON.stringify(list.slice(-100)));
      }
    } catch (e) {}
  }
  function wasQrisAdminNotified(orderId) {
    const oid = String(orderId || "").trim();
    if (!oid) return false;
    if (notifiedQrisOrderIds.has(oid)) return true;
    try {
      const raw = localStorage.getItem(notifiedQrisStorageKey());
      const list = raw ? JSON.parse(raw) : [];
      if (Array.isArray(list) && list.includes(oid)) {
        notifiedQrisOrderIds.add(oid);
        return true;
      }
    } catch (e) {}
    return false;
  }

  function pendingStaffQrisStorageKey(dk = todayKey()) {
    const u = key(state.user?.username || "staff") || "staff";
    return "rocky_pending_qris_barcode_tx_v2_" + u + "_" + String(dk || todayKey());
  }
  function consumedStaffQrisStorageKey(dk = todayKey()) {
    const u = key(state.user?.username || "staff") || "staff";
    return "rocky_consumed_qris_barcode_tx_v2_" + u + "_" + String(dk || todayKey());
  }
  function getConsumedStaffQrisSet(dk = todayKey()) {
    const ids = new Set();
    try {
      const raw = localStorage.getItem(consumedStaffQrisStorageKey(dk));
      const arr = raw ? JSON.parse(raw) : [];
      if (Array.isArray(arr)) arr.forEach((x) => x && ids.add(String(x).trim()));
    } catch (e) {}
    return ids;
  }
  function markStaffQrisConsumed(orderId, dk = todayKey()) {
    const oid = String(orderId || "").trim();
    if (!oid) return;
    try {
      const set = getConsumedStaffQrisSet(dk);
      set.add(oid);
      localStorage.setItem(consumedStaffQrisStorageKey(dk), JSON.stringify([...set].slice(-200)));
    } catch (e) {}
  }
  let flushExpiredQrisInFlight = null;
  async function flushExpiredPendingStaffQris() {
    if (!state.user) return 0;
    if (flushExpiredQrisInFlight) return flushExpiredQrisInFlight;
    flushExpiredQrisInFlight = (async () => {
      let recordedCount = 0;
      let stateUpdated = false;
      try {
        const u = key(state.user?.username || "");
        if (!u) return 0;
        const currentTodayKey = todayKey();
        try {
          const activeSession = getActiveQrisSession();
          if (activeSession && activeSession.orderId && !activeSession.fromFastCashier) {
            const sessDate = activeSession.createdAtMs
              ? todayKey(new Date(Number(activeSession.createdAtMs)))
              : currentTodayKey;
            if (/^\d{4}-\d{2}-\d{2}$/.test(sessDate) && sessDate < currentTodayKey) {
              try {
                const res = await fetch("https://myxrvipyodadnldtomzs.supabase.co/functions/v1/clever-responder", {
                  method: "POST",
                  headers: staffAuthHeaders({ "Content-Type": "application/json" }),
                  body: JSON.stringify({ action: "check_qris", order_id: activeSession.orderId }),
                });
                const j = await res.json();
                const st = String(j?.status || "").toLowerCase();
                if (res.ok && j?.ok && (st === "settlement" || st === "capture")) {
                  clearActiveQrisSession();
                  const oldKey = pendingStaffQrisStorageKey(sessDate);
                  let arr = [];
                  try {
                    const parsed = JSON.parse(localStorage.getItem(oldKey) || "[]");
                    if (Array.isArray(parsed)) arr = parsed;
                  } catch (e) {}
                  const oid = String(activeSession.orderId).trim();
                  if (!arr.some((x) => String(x?.orderId || "").trim() === oid)) {
                    arr.push({
                      orderId: oid,
                      amount: Number(activeSession.amount || 0),
                      note: String(activeSession.note || "").trim(),
                      kasirUsername: u,
                      kasirName: String(activeSession.kasirName || state.user?.name || u),
                      createdAtMs: Number(activeSession.createdAtMs || Date.now()),
                      dateKey: sessDate,
                    });
                    localStorage.setItem(oldKey, JSON.stringify(arr));
                  }
                } else if (res.ok && j?.ok && ["cancel", "deny", "expire"].includes(st)) {
                  clearActiveQrisSession();
                }
              } catch (e) {}
            }
          }
        } catch (e) {}

        const pendingPrefix = "rocky_pending_qris_barcode_tx_v2_" + u + "_";
        const consumedPrefix = "rocky_consumed_qris_barcode_tx_v2_" + u + "_";
        const expiredKeys = [];
        const staleConsumedKeys = [];
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - 7);
        const cutoffKey = todayKey(cutoffDate);
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!k) continue;
          if (k.startsWith(pendingPrefix)) {
            const dk = k.slice(pendingPrefix.length);
            if (/^\d{4}-\d{2}-\d{2}$/.test(dk) && dk < currentTodayKey) {
              expiredKeys.push({ lsKey: k, keyDate: dk });
            }
          } else if (k.startsWith(consumedPrefix)) {
            const dk = k.slice(consumedPrefix.length);
            if (/^\d{4}-\d{2}-\d{2}$/.test(dk) && dk < cutoffKey) {
              staleConsumedKeys.push(k);
            }
          }
        }
        staleConsumedKeys.forEach((k) => {
          try { localStorage.removeItem(k); } catch (e) {}
        });
        expiredKeys.sort((a, b) => a.keyDate.localeCompare(b.keyDate));

        const consumedToday = getConsumedStaffQrisSet(currentTodayKey);
        const inMemoryOrderIds = new Set(
          (state.data?.tx || [])
            .map((t) => String(t?.qrisOrderId || "").trim())
            .filter(Boolean),
        );
        const userRole = isDailyUser(state.user) ? "harian" : "staff";
        const txRate = userTransactionBonusRate(state.user);
        const txPercent = Number((txRate * 100).toFixed(3));
        const closingSnapshot = userClosingBonusPerMinute(state.user);

        for (const { lsKey, keyDate } of expiredKeys) {
          let arr = [];
          try {
            const raw = localStorage.getItem(lsKey);
            const parsed = raw ? JSON.parse(raw) : [];
            if (Array.isArray(parsed)) arr = parsed;
          } catch (e) {
            arr = [];
          }
          if (!arr.length) {
            try { localStorage.removeItem(lsKey); } catch (e) {}
            continue;
          }
          const remaining = [];
          for (const item of arr) {
            const oid = String(item?.orderId || "").trim();
            const amount = Number(item?.amount || 0);
            const itemDateKey = /^\d{4}-\d{2}-\d{2}$/.test(String(item?.dateKey || ""))
              ? String(item.dateKey)
              : keyDate;
            if (!oid || amount <= 0) continue;
            const consumedOnDate = getConsumedStaffQrisSet(itemDateKey);
            if (consumedOnDate.has(oid) || consumedToday.has(oid)) continue;
            if (inMemoryOrderIds.has(oid)) {
              markStaffQrisConsumed(oid, itemDateKey);
              continue;
            }
            const autoDocId = "stafftx_autoqris_" + oid.replace(/[^a-zA-Z0-9_-]/g, "_");
            try {
              const [existingAutoSnap, existingByOrderSnap] = await Promise.all([
                getDocFromServer(doc(db, "transactions", autoDocId)),
                getDocs(query(collection(db, "transactions"), where("qrisOrderId", "==", oid), limit(1))),
              ]);
              if (existingAutoSnap.exists() || !existingByOrderSnap.empty) {
                markStaffQrisConsumed(oid, itemDateKey);
                inMemoryOrderIds.add(oid);
                continue;
              }
              const itemCreatedMs = Number(item?.createdAtMs || Date.now());
              const itemMonthKey = itemDateKey.slice(0, 7);
              const now = Date.now();
              const autoPayload = {
                user: u,
                name: String(item?.kasirName || state.user?.name || u),
                amount,
                note: "Transaksi",
                paymentMethod: "qris_transfer",
                paymentLabel: "QRIS Barcode",
                paymentChannel: "qris_barcode",
                qrisOrderId: oid,
                paymentStatus: "success",
                paymentCashOutType: "qris",
                isNonCashPayment: true,
                paymentConfirmed: true,
                paymentConfirmedAtMs: itemCreatedMs,
                notifyAdmin: false,
                notificationType: "staff_transaction",
                notificationStatus: "sent",
                dateKey: itemDateKey,
                monthKey: itemMonthKey,
                userRole,
                role: userRole,
                bonusGroup: userRole === "harian" ? "harian" : "staff",
                bonusRate: txRate,
                bonusPercent: txPercent,
                transactionBonusRate: txRate,
                transactionBonusPercent: txPercent,
                closingBonusPerMinuteSnapshot: closingSnapshot,
                bonusLogicVersion: 3,
                ...trialRecordFlags(state.user),
                createdAtMs: itemCreatedMs,
                autoRecordedAtMs: now,
                deleted: false,
                createdBy: u,
                clientId: autoDocId,
                source: "auto_qris_day_rollover",
              };
              await setDoc(
                doc(db, "transactions", autoDocId),
                {
                  ...autoPayload,
                  createdAt: serverTimestamp(),
                  syncedAt: serverTimestamp(),
                  syncedAtMs: now,
                },
                { merge: false },
              );
              markStaffQrisConsumed(oid, itemDateKey);
              consumePendingStaffQrisInCloud(oid, itemDateKey).catch(() => {});
              markQrisAdminNotified(oid);
              inMemoryOrderIds.add(oid);
              recordedCount++;
              if (itemMonthKey === monthKey() && Array.isArray(state.data?.tx)) {
                const savedRow = { id: autoDocId, ...autoPayload, pending: false };
                if (!state.data.tx.some((t) => String(t?.id || "") === autoDocId)) {
                  state.data.tx = sortDesc([savedRow, ...state.data.tx]);
                  stateUpdated = true;
                }
                if (Array.isArray(state.data.targetTx)) {
                  state.data.targetTx = mergeRowsById(state.data.targetTx, [savedRow]);
                }
              }
            } catch (err) {
              console.warn("Auto-record QRIS rollover failed for", oid, err);
              remaining.push(item);
            }
          }
          try {
            if (remaining.length > 0) {
              localStorage.setItem(lsKey, JSON.stringify(remaining));
            } else {
              localStorage.removeItem(lsKey);
            }
          } catch (e) {}
        }
        if (recordedCount > 0) {
          if (stateUpdated) {
            syncDailyTargetState();
            render();
          }
          toast(`${recordedCount} QRIS kemarin otomatis tercatat sebagai "Transaksi"`);
        }
      } catch (e) {
        console.warn("flushExpiredPendingStaffQris error", e);
      } finally {
        flushExpiredQrisInFlight = null;
      }
      return recordedCount;
    })();
    return flushExpiredQrisInFlight;
  }
  function pendingStaffQrisCloudDocId(u = state.user?.username) {
    const uKey = key(u || "staff") || "staff";
    return "__pending_qris_" + uKey;
  }
  function getRecordedOrDeletedQrisOrderIds() {
    const ids = getConsumedStaffQrisSet();
    (state.data?.tx || []).forEach((t) => {
      const oid = String(t?.qrisOrderId || "").trim();
      if (oid) ids.add(oid);
    });
    return ids;
  }
  function normalizePendingQrisEntry(entry, dk = todayKey()) {
    const oid = String(entry?.orderId || "").trim();
    const amount = Number(entry?.amount || 0);
    if (!oid || amount <= 0) return null;
    const uKey = key(entry?.kasirUsername || state.user?.username || "");
    return {
      orderId: oid,
      amount,
      note: String(entry?.note || "").trim(),
      kasirUsername: uKey,
      kasirName: String(entry?.kasirName || state.user?.name || uKey),
      createdAtMs: Number(entry?.createdAtMs || Date.now()),
      dateKey: String(entry?.dateKey || dk),
    };
  }
  function getPendingStaffQrisQueue() {
    try {
      const raw = localStorage.getItem(pendingStaffQrisStorageKey());
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      const dk = todayKey();
      const knownOrderIds = getRecordedOrDeletedQrisOrderIds();
      const cleaned = arr
        .filter(
          (item) =>
            item &&
            item.orderId &&
            Number(item.amount || 0) > 0 &&
            String(item.dateKey || dk) === dk &&
            !knownOrderIds.has(String(item.orderId).trim()),
        )
        .sort((a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0));
      if (cleaned.length !== arr.length) {
        localStorage.setItem(pendingStaffQrisStorageKey(), JSON.stringify(cleaned));
      }
      return cleaned;
    } catch (e) {
      return [];
    }
  }
  function refreshOpenTxModalPendingQrisUI() {
    try {
      const btnSimpan = $("txSimpanBtn");
      const btnCetak = $("txCetakBtn");
      const amtInput = $("txa");
      const bannerSlot = $("txQrisBannerSlot");
      const amtWrap = $("txAmountFieldWrap");
      if (!btnSimpan || !amtInput || !bannerSlot || !amtWrap) return;
      let currentDraft = {};
      try { currentDraft = JSON.parse(btnSimpan.dataset.draft || "{}"); } catch (e) {}
      if (currentDraft?.editId) return;
      const q = getPendingStaffQrisQueue();
      const pq = q.length ? q[0] : null;
      const titleEl = document.querySelector("#modal .modal-title");
      const currentLockedId = String(currentDraft?.qrisOrderId || "").trim();
      if (pq) {
        const amt = Number(pq.amount || 0);
        if (amt <= 0) return;
        if (!currentLockedId && Number(onlyDigits(amtInput.value) || 0) > 0) return;
        if (currentLockedId === String(pq.orderId) && bannerSlot.innerHTML.trim()) return;
        bannerSlot.innerHTML = `<div style="background:#e0f2fe;border:1.5px solid #38bdf8;border-radius:14px;padding:10px 12px;margin-bottom:10px;"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;"><span style="font-size:11px;font-weight:900;color:#0369a1;text-transform:uppercase;letter-spacing:.3px">QRIS Barcode Sudah Dibayar</span>${q.length > 1 ? `<span style="font-size:10px;font-weight:800;background:#0284c7;color:#fff;padding:2px 7px;border-radius:999px">1 / ${q.length}</span>` : ""}</div><div style="font-size:13.5px;font-weight:900;color:#0f172a;margin-top:3px">Nominal terkunci: Rp ${rp(amt)}</div><div style="font-size:10.5px;color:#0369a1;margin-top:2px;font-family:monospace">${esc(pq.orderId)}${pq.note ? " &bull; " + esc(pq.note) : ""}</div></div>`;
        amtWrap.innerHTML = `<div class="field"><div class="label">Total Bayar (Terkunci QRIS Barcode)</div><input id="txa" class="tx-amount-input" type="tel" readonly tabindex="-1" value="Rp ${rp(amt)}" style="text-align:right;font-size:25px;font-weight:950;background:#f0f9ff;color:#0369a1;border-color:#7dd3fc;pointer-events:none;"></div>`;
        if (titleEl) titleEl.textContent = "Catat Transaksi QRIS Barcode";
        const nextDraft = JSON.stringify({
          editId: "",
          createdAtMs: Number(currentDraft?.createdAtMs || 0),
          paymentMethod: "",
          qrisOrderId: String(pq.orderId || ""),
          paymentChannel: "qris_barcode",
          paymentLabel: "QRIS Barcode",
        });
        if (btnCetak) btnCetak.dataset.draft = nextDraft;
        btnSimpan.dataset.draft = nextDraft;
      } else if (currentLockedId) {
        bannerSlot.innerHTML = "";
        amtWrap.innerHTML = `<div class="field"><div class="label">Total Bayar</div><input id="txa" class="tx-amount-input" type="tel" inputmode="numeric" pattern="[0-9]*" placeholder="Rp 0" value="" oninput="formatRupiahInput(this)" style="text-align:right;font-size:25px;font-weight:950"></div>`;
        if (titleEl) titleEl.textContent = "Transaksi Baru";
        const nextDraft = JSON.stringify({
          editId: "",
          createdAtMs: Number(currentDraft?.createdAtMs || 0),
          paymentMethod: "",
          qrisOrderId: "",
          paymentChannel: "",
          paymentLabel: "",
        });
        if (btnCetak) btnCetak.dataset.draft = nextDraft;
        btnSimpan.dataset.draft = nextDraft;
      }
    } catch (e) {}
  }
  function applyCloudPendingStaffQrisData(cloudData, dk = todayKey()) {
    if (!cloudData || !state.user) return false;
    try {
      const cloudConsumed = Array.isArray(cloudData.consumedOrderIds) ? cloudData.consumedOrderIds : [];
      cloudConsumed.forEach((oid) => {
        if (oid) markStaffQrisConsumed(oid, dk);
      });
      const knownOrderIds = getRecordedOrDeletedQrisOrderIds();
      const localQueue = getPendingStaffQrisQueue();
      const map = new Map();
      const rawItems = Array.isArray(cloudData.items) ? cloudData.items : [];
      [...localQueue, ...rawItems].forEach((entry) => {
        const norm = normalizePendingQrisEntry(entry, dk);
        if (!norm) return;
        if (String(norm.dateKey || dk) !== dk) return;
        if (knownOrderIds.has(norm.orderId)) return;
        if (!map.has(norm.orderId)) map.set(norm.orderId, norm);
      });
      const merged = [...map.values()].sort((a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0));
      localStorage.setItem(pendingStaffQrisStorageKey(dk), JSON.stringify(merged));
      refreshOpenTxModalPendingQrisUI();
      return true;
    } catch (e) {
      return false;
    }
  }
  async function syncPendingStaffQrisToCloud(extraEntry = null, consumeOrderId = "", dk = todayKey()) {
    if (!state.user) return null;
    try {
      const u = key(state.user?.username || "");
      if (!u) return null;
      const docRef = doc(db, "closings", pendingStaffQrisCloudDocId(u));
      let cloudData = {};
      try {
        const snap = await getDocFromServer(docRef);
        if (snap.exists()) cloudData = snap.data() || {};
      } catch (e) {}
      const consumedSet = getConsumedStaffQrisSet(dk);
      (Array.isArray(cloudData.consumedOrderIds) ? cloudData.consumedOrderIds : []).forEach((id) => {
        if (id) consumedSet.add(String(id).trim());
      });
      (state.data?.tx || []).forEach((t) => {
        const oid = String(t?.qrisOrderId || "").trim();
        if (oid) consumedSet.add(oid);
      });
      const cOid = String(consumeOrderId || "").trim();
      if (cOid) {
        consumedSet.add(cOid);
        markStaffQrisConsumed(cOid, dk);
      }
      const localQueue = getPendingStaffQrisQueue();
      const cloudItems = Array.isArray(cloudData.items) ? cloudData.items : [];
      const combined = [...cloudItems, ...localQueue];
      if (extraEntry) combined.push(extraEntry);
      const map = new Map();
      combined.forEach((entry) => {
        const norm = normalizePendingQrisEntry(entry, dk);
        if (!norm) return;
        if (String(norm.dateKey || dk) !== dk) return;
        if (consumedSet.has(norm.orderId)) return;
        if (!map.has(norm.orderId)) map.set(norm.orderId, norm);
      });
      const items = [...map.values()].sort((a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0));
      const consumedOrderIds = [...consumedSet].slice(-200);
      localStorage.setItem(consumedStaffQrisStorageKey(dk), JSON.stringify(consumedOrderIds));
      localStorage.setItem(pendingStaffQrisStorageKey(dk), JSON.stringify(items));
      await setDoc(
        docRef,
        {
          type: "pending_staff_qris_queue",
          user: u,
          items,
          consumedOrderIds,
          updatedAtMs: Date.now(),
        },
        { merge: false },
      );
      return items;
    } catch (e) {
      console.warn("syncPendingStaffQrisToCloud failed:", e?.message || e);
      return null;
    }
  }
  async function consumePendingStaffQrisInCloud(orderId, dk = todayKey()) {
    const oid = String(orderId || "").trim();
    if (!oid || !state.user) return;
    await syncPendingStaffQrisToCloud(null, oid, dk);
  }
  let syncPendingQrisInFlight = null;
  async function syncPendingStaffQrisFromServer() {
    if (!state.user) return [];
    if (syncPendingQrisInFlight) return syncPendingQrisInFlight;
    syncPendingQrisInFlight = (async () => {
      try {
        const dk = todayKey();
        const uKey = key(state.user?.username || "");
        if (!uKey) return [];
        const docRef = doc(db, "closings", pendingStaffQrisCloudDocId(uKey));
        let cloudData = null;
        try {
          const snap = await getDocFromServer(docRef);
          if (snap.exists()) cloudData = snap.data() || {};
        } catch (e) {}
        if (cloudData) {
          applyCloudPendingStaffQrisData(cloudData, dk);
        }
        const knownOrderIds = getRecordedOrDeletedQrisOrderIds();
        const activeSession = getActiveQrisSession();
        let addedFromActive = false;
        if (
          activeSession &&
          activeSession.orderId &&
          !activeSession.fromFastCashier &&
          !knownOrderIds.has(String(activeSession.orderId).trim()) &&
          !getPendingStaffQrisQueue().some((x) => String(x.orderId) === String(activeSession.orderId))
        ) {
          try {
            const res = await fetch("https://myxrvipyodadnldtomzs.supabase.co/functions/v1/clever-responder", {
              method: "POST",
              headers: staffAuthHeaders({ "Content-Type": "application/json" }),
              body: JSON.stringify({ action: "check_qris", order_id: activeSession.orderId }),
            });
            const j = await res.json();
            const st = String(j?.status || "").toLowerCase();
            if (res.ok && j?.ok && (st === "settlement" || st === "capture")) {
              clearActiveQrisSession();
              await addPendingStaffQris({
                orderId: activeSession.orderId,
                amount: Number(activeSession.amount || 0),
                note: String(activeSession.note || ""),
                kasirUsername: uKey,
                kasirName: String(activeSession.kasirName || state.user?.name || uKey),
                createdAtMs: Number(activeSession.createdAtMs || Date.now()),
                dateKey: dk,
              });
              addedFromActive = true;
            }
          } catch (e) {}
        }
        // Pastikan antrean lokal yg belum ada di cloud (mis. dari HP A) langsung ter-push ke cloud agar terbaca di HP B
        if (!addedFromActive) {
          const localQueue = getPendingStaffQrisQueue();
          const cloudIds = new Set(
            (Array.isArray(cloudData?.items) ? cloudData.items : [])
              .map((x) => String(x?.orderId || "").trim())
              .filter(Boolean),
          );
          const hasUnpushedLocal = localQueue.some((x) => !cloudIds.has(String(x?.orderId || "").trim()));
          const cloudHasRecorded = (Array.isArray(cloudData?.items) ? cloudData.items : []).some((x) =>
            knownOrderIds.has(String(x?.orderId || "").trim()),
          );
          if (hasUnpushedLocal || cloudHasRecorded) {
            await syncPendingStaffQrisToCloud(null, "", dk);
          }
        }
        refreshOpenTxModalPendingQrisUI();
      } catch (e) {
      } finally {
        syncPendingQrisInFlight = null;
      }
      return getPendingStaffQrisQueue();
    })();
    return syncPendingQrisInFlight;
  }
  function getActivePendingStaffQris() {
    const q = getPendingStaffQrisQueue();
    return q.length ? q[0] : null;
  }
  function addPendingStaffQris(entry) {
    if (!entry || !entry.orderId || Number(entry.amount || 0) <= 0) return Promise.resolve(null);
    try {
      const norm = normalizePendingQrisEntry(entry, String(entry.dateKey || todayKey()));
      if (!norm) return Promise.resolve(null);
      if (getRecordedOrDeletedQrisOrderIds().has(norm.orderId)) return Promise.resolve(null);
      const dk = norm.dateKey || todayKey();
      const q = getPendingStaffQrisQueue();
      if (!q.some((x) => String(x.orderId) === norm.orderId)) {
        q.push(norm);
        localStorage.setItem(pendingStaffQrisStorageKey(dk), JSON.stringify(q));
      }
      return syncPendingStaffQrisToCloud(norm, "", dk);
    } catch (e) {
      return Promise.resolve(null);
    }
  }
  function consumePendingStaffQris(orderId) {
    const oid = String(orderId || "").trim();
    if (!oid) return;
    markStaffQrisConsumed(oid);
    try {
      const q = getPendingStaffQrisQueue().filter((x) => String(x.orderId) !== oid);
      localStorage.setItem(pendingStaffQrisStorageKey(), JSON.stringify(q));
    } catch (e) {}
    consumePendingStaffQrisInCloud(oid, todayKey()).catch(() => {});
  }

  function notifyAdminNewTransaction(tx = {}) {
    try {
      if (!ROCKY_ADMIN_NOTIFY_WORKER_URL || !getStaffSessionToken()) return;
      const amount = Number(tx.amount || 0);
      const staffName = String(
        tx.name ||
          tx.user ||
          state.user?.name ||
          state.user?.username ||
          "Staff",
      );
      const rawNote = String(tx.note || "Transaksi baru").trim() || "Transaksi baru";
      const pm = String(tx.paymentMethod || "").toLowerCase();
      const ch = String(tx.paymentChannel || "").toLowerCase();
      const orderId = String(tx.qrisOrderId || tx.orderId || "").trim();
      const isEdc = ch === "edc" || pm === "transfer";
      const isQrisBarcode = ch === "qris_barcode" || Boolean(orderId);
      const isNonCash = isEdc || isQrisBarcode || pm === "qris_transfer";
      const alreadyNotified = orderId && wasQrisAdminNotified(orderId);
      if (alreadyNotified) {
        return notifyRockyAdmin(
          ROCKY_INVESTOR_NOTIFY_URL,
          {
            type: "investor_transaction",
            note: rawNote,
            amount,
            user: staffName,
            username: String(tx.user || state.user?.username || ""),
            transactionId: String(tx.id || tx.clientId || ""),
            dateKey: String(tx.dateKey || todayKey()),
            source: "staff_cashier",
          },
          "Notif investor",
        ).catch(() => {});
      }
      if (orderId) markQrisAdminNotified(orderId);
      const notifTitle = isEdc
        ? "Pembayaran EDC Berhasil"
        : isQrisBarcode
          ? "Pembayaran QRIS Berhasil"
          : isNonCash
            ? "Pembayaran QRIS / Transfer"
            : "Transaksi Baru";
      const notifNote = isEdc
        ? `[EDC Berhasil] ${rawNote}`
        : isQrisBarcode
          ? `[QRIS Barcode${orderId ? " " + orderId : ""}] ${rawNote}`
          : rawNote;
      const notifBody = isEdc
        ? `${staffName} konfirmasi pembayaran EDC Rp ${rp(amount)}${rawNote && rawNote !== "Transaksi" ? " - " + rawNote : ""}`
        : isQrisBarcode
          ? `${staffName} terima QRIS Barcode Rp ${rp(amount)}${rawNote && rawNote !== "Transaksi" ? " - " + rawNote : ""}${orderId ? " (" + orderId + ")" : ""}`
          : `${staffName} input Rp ${rp(amount)}${rawNote ? " - " + rawNote : ""}`;
      const paymentChannel = isEdc ? "edc" : isQrisBarcode ? "qris_barcode" : String(tx.paymentChannel || "");
      return notifyRockyAdmin(
        ROCKY_ADMIN_NOTIFY_WORKER_URL,
        {
          type: "transaction",
          title: notifTitle,
          body: notifBody,
          staff: staffName,
          user: staffName,
          username: String(tx.user || state.user?.username || ""),
          name: staffName,
          amount,
          note: notifNote,
          paymentMethod: String(tx.paymentMethod || ""),
          paymentLabel: String(
            tx.paymentLabel || txPaymentLabel(tx.paymentMethod) || "",
          ),
          paymentChannel,
          orderId,
          transactionId: String(tx.id || tx.clientId || ""),
          dateKey: String(tx.dateKey || todayKey()),
          source: isQrisBarcode ? "staff_qris_barcode" : isEdc ? "staff_edc" : "staff_cashier",
          app: "Aplikasi_KASIR_STAF_ROCKY",
          createdAt: new Date().toISOString(),
        },
        "Notif transaksi admin",
      ).then(() => {
        // Also notify investors whose products match
        notifyRockyAdmin(
          ROCKY_INVESTOR_NOTIFY_URL,
          {
            type: "investor_transaction",
            note: rawNote,
            amount,
            user: staffName,
            username: String(tx.user || state.user?.username || ""),
            transactionId: String(tx.id || tx.clientId || ""),
            dateKey: String(tx.dateKey || todayKey()),
            source: "staff_cashier",
          },
          "Notif investor",
        ).catch(() => {});
      });
    } catch (err) {
      console.warn("Notif admin gagal:", err?.message || err);
    }
  }

  function notifyAdminQrisPaymentSuccess({
    orderId = "",
    amount = 0,
    note = "",
    kasirName = "",
    kasirUsername = "",
  } = {}) {
    try {
      if (!ROCKY_ADMIN_NOTIFY_WORKER_URL || !getStaffSessionToken()) return;
      if (isTrialRecord(state.user)) return;
      if (orderId) markQrisAdminNotified(orderId);
      const amt = Number(amount || 0);
      const uname = String(kasirUsername || state.user?.username || "staff").toLowerCase();
      const staffName = String(kasirName || state.user?.name || uname || "Staff");
      const rawNote = String(note || "").trim();
      const notifNote = `[QRIS Barcode${orderId ? " " + orderId : ""}]${rawNote ? " " + rawNote : " Pembayaran Lunas"}`;
      const notifBody = `${staffName} terima QRIS Barcode Rp ${rp(amt)}${rawNote ? " - " + rawNote : ""}${orderId ? " (" + orderId + ")" : ""}`;
      return notifyRockyAdmin(
        ROCKY_ADMIN_NOTIFY_WORKER_URL,
        {
          type: "transaction",
          title: "Pembayaran QRIS Berhasil",
          body: notifBody,
          staff: staffName,
          user: staffName,
          username: uname,
          name: staffName,
          amount: amt,
          note: notifNote,
          paymentMethod: "qris_transfer",
          paymentLabel: "QRIS Barcode",
          paymentChannel: "qris_barcode",
          orderId: String(orderId || ""),
          transactionId: String(orderId || ""),
          dateKey: todayKey(),
          source: "staff_qris_barcode",
          app: "Aplikasi_KASIR_STAF_ROCKY",
          createdAt: new Date().toISOString(),
        },
        "Notif QRIS berhasil ke admin",
      );
    } catch (err) {
      console.warn("Notif QRIS admin gagal:", err?.message || err);
    }
  }

  async function notifyRockyAdmin(url, payload = {}, label = "Notif admin") {
    let timeout = null;
    try {
      if (!url || !getStaffSessionToken()) return null;
      try {
        const snapCf = await getDocFromServer(doc(db, 'closings', '__cloudflare_notify_settings')).catch(() => null);
        if (snapCf && snapCf.exists()) {
          const d = snapCf.data() || {};
          const isBootOn = d.bootRockyEnabled === true || d.mode === 'boot' || d.mode === 'both';
          const isAdminOn = d.adminEnabled === true || d.mode === 'admin' || d.mode === 'both';
          const isServerOn = d.serverEnabled === true || d.mode === 'server' || d.mode === 'both';
          const isExplicitlyOff = d.mode === 'off' || d.enabled === false || d.cloudflareEnabled === false || (!isBootOn && !isAdminOn && !isServerOn);
          if (isExplicitlyOff) {
            return null;
          }
        }
      } catch (_) {}
      const controller =
        typeof AbortController !== "undefined" ? new AbortController() : null;
      if (controller) timeout = setTimeout(() => controller.abort(), 9500);
      const r = await fetch(url, {
        method: "POST",
        keepalive: true,
        headers: staffAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
        signal: controller ? controller.signal : undefined,
      });
      const data = await r.json().catch(() => null);
      if (!r.ok || data?.ok === false)
        console.warn(label + " gagal:", data || r.status);
      return data;
    } catch (err) {
      console.warn(label + " gagal:", err?.message || err);
      return null;
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }
  function notifyAdminAttendance(att = {}, action = "masuk") {
    try {
      const createdMs = Number(att.createdAtMs || ms(att) || Date.now());
      const staffName = String(
        att.name ||
          state.user?.name ||
          att.user ||
          state.user?.username ||
          "Staff",
      );
      return notifyRockyAdmin(
        ROCKY_ADMIN_NOTIFY_ATTENDANCE_URL,
        {
          type: "attendance",
          staff: staffName,
          user: staffName,
          username: String(att.user || state.user?.username || ""),
          name: staffName,
          action: String(action || "masuk"),
          time: String(att.time || timeID(createdMs) || timeNow()),
          dateKey: String(att.dateKey || todayKey(new Date(createdMs))),
          attendanceId: String(att.id || att.clientId || ""),
          source: "staff",
          note: String(att.note || "Absen dari aplikasi staff"),
        },
        "Notif absen admin",
      );
    } catch (err) {
      console.warn("Notif absen admin gagal:", err?.message || err);
      return null;
    }
  }
  function notifyAdminTransactionDelete(tx = {}) {
    try {
      const staffName = String(
        tx.deletedByName ||
          state.user?.name ||
          tx.name ||
          tx.user ||
          state.user?.username ||
          "Staff",
      );
      const ownerName = String(tx.name || tx.user || "");
      const paymentLabel = String(
        tx.paymentLabel || txPaymentLabel(tx.paymentMethod) || tx.payment || "",
      );
      const amount = Number(tx.amount || 0);
      const desc = String(tx.note || tx.desc || "Transaksi");
      return notifyRockyAdmin(
        ROCKY_ADMIN_NOTIFY_TRANSACTION_DELETE_URL,
        {
          type: "delete_transaction",
          title: "Transaksi Dihapus",
          staff: staffName,
          user: staffName,
          username: String(
            tx.deletedBy || state.user?.username || tx.user || "",
          ),
          name: staffName,
          deletedBy: staffName,
          targetUser: ownerName,
          transactionUser: ownerName,
          amount,
          desc,
          note: desc,
          payment: String(paymentLabel || tx.paymentMethod || ""),
          paymentMethod: String(tx.paymentMethod || ""),
          paymentLabel,
          transactionId: String(tx.id || tx.clientId || ""),
          dateKey: String(tx.dateKey || txDate(tx) || todayKey()),
          time: timeNow(),
          source: "staff",
        },
        "Notif hapus transaksi admin",
      );
    } catch (err) {
      console.warn("Notif hapus transaksi admin gagal:", err?.message || err);
      return null;
    }
  }
  function openTxLegacy(draft = {}) {
    if (!state.user) return;
    if (!canTx()) return toast(txBlockedMessage());
    primeAppSounds();
    const defaultNote = String(draft?.note || "");
    const defaultAmount = Number(draft?.amount || 0);
    const amountValue = defaultAmount > 0 ? `Rp ${rp(defaultAmount)}` : "";
    modal(
      "Transaksi Baru",
      `<div class="tx-chip"><span>⚡ Input cepat</span><b>${timeNow()} WIB</b></div><div class="field"><div class="label">Nama Produk</div><textarea id="txn" class="tx-product-input" placeholder="Produk...&#10;&#10;&#10;" autocomplete="off" rows="4">${esc(defaultNote)}</textarea></div><div class="field"><div class="label">Nominal Rupiah</div><input id="txa" class="tx-amount-input" type="tel" inputmode="numeric" pattern="[0-9]*" placeholder="Rp 0" value="${esc(amountValue)}" oninput="formatRupiahInput(this)" style="text-align:right;font-size:25px;font-weight:950"></div><div class="tx-note-mini">Klik <b>Simpan</b> atau <b>Cetak</b>, lalu pilih metode pembayaran dulu. Transaksi baru dianggap sukses setelah memilih <b>Cash</b> atau <b>QRIS / Transfer</b>.</div>`,
      `<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;width:100%"><button type="button" class="btn danger" onpointerdown="closeModal(true);event.preventDefault()" ontouchstart="closeModal(true);event.preventDefault()" onclick="closeModal(true)" style="grid-column:1 / -1">Batal</button><button class="btn success" onclick="saveTx(true)" style="background:var(--green);border-color:var(--green);color:#fff">Cetak</button><button class="btn primary" onclick="saveTx(false)">Simpan</button></div>`,
      "tx-modal",
    );
  }
  function openTx(draft = {}) {
    if (!state.user) return;
    if (typeof isStaffApkMandatoryBlocked === "function" && isStaffApkMandatoryBlocked()) {
      openStaffApkUpdateModal();
      return toast(txBlockedMessage());
    }
    if (!canTx()) return toast(txBlockedMessage());
    primeAppSounds();
    const isEdit = !!draft?.editId;
    const pendingQrisQueue = !isEdit ? getPendingStaffQrisQueue() : [];
    const pendingQris = pendingQrisQueue.length ? pendingQrisQueue[0] : null;
    const defaultNote = String(draft?.note || "").trim();
    txProductDraftItems =
      defaultNote && defaultNote !== "Transaksi"
        ? txProductItemsFromText(defaultNote, "Transaksi")
        : [];
    const lockedAmount = pendingQris ? Number(pendingQris.amount || 0) : 0;
    const defaultAmount = lockedAmount > 0 ? lockedAmount : Number(draft?.amount || 0);
    const amountValue = defaultAmount > 0 ? `Rp ${rp(defaultAmount)}` : "";
    const qrisBanner = pendingQris
      ? `<div style="background:#e0f2fe;border:1.5px solid #38bdf8;border-radius:14px;padding:10px 12px;margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <span style="font-size:11px;font-weight:900;color:#0369a1;text-transform:uppercase;letter-spacing:.3px">QRIS Barcode Sudah Dibayar</span>
            ${pendingQrisQueue.length > 1 ? `<span style="font-size:10px;font-weight:800;background:#0284c7;color:#fff;padding:2px 7px;border-radius:999px">1 / ${pendingQrisQueue.length}</span>` : ""}
          </div>
          <div style="font-size:13.5px;font-weight:900;color:#0f172a;margin-top:3px">Nominal terkunci: Rp ${rp(lockedAmount)}</div>
          <div style="font-size:10.5px;color:#0369a1;margin-top:2px;font-family:monospace">${esc(pendingQris.orderId)}${pendingQris.note ? " &bull; " + esc(pendingQris.note) : ""}</div>
        </div>`
      : "";
    const amountInputHtml = pendingQris
      ? `<div class="field"><div class="label">Total Bayar (Terkunci QRIS Barcode)</div><input id="txa" class="tx-amount-input" type="tel" readonly tabindex="-1" value="${esc(amountValue)}" style="text-align:right;font-size:25px;font-weight:950;background:#f0f9ff;color:#0369a1;border-color:#7dd3fc;pointer-events:none;"></div>`
      : `<div class="field"><div class="label">Total Bayar</div><input id="txa" class="tx-amount-input" type="tel" inputmode="numeric" pattern="[0-9]*" placeholder="Rp 0" value="${esc(amountValue)}" oninput="formatRupiahInput(this)" style="text-align:right;font-size:25px;font-weight:950"></div>`;
    const body = `<div class="tx-chip"><span>Input cepat</span><b>${timeNow()} WIB</b></div>
    <div id="txQrisBannerSlot">${qrisBanner}</div>
    <div class="field tx-product-builder" style="position:relative">
      <div class="label">Rincian Barang</div>
      <form class="tx-product-entry" style="grid-template-columns: minmax(0,1fr) 50px auto !important; margin:0" onsubmit="event.preventDefault(); addTxProductItem(); return false;">
        <input id="txProductInput" class="tx-product-input" type="text" placeholder="Nama barang..." autocomplete="off" oninput="updateTxProductAddButton()" onkeydown="handleTxProductKey(event)" >
        <input id="txProductQty" class="tx-product-input input" type="number" inputmode="numeric" min="1" value="1" placeholder="Qty" style="text-align:center;padding:0 !important" onfocus="hideTxProductSuggest(); this.select()" onkeydown="handleTxProductKey(event)">
        <button id="txAddProductBtn" type="submit" class="btn primary tx-product-add" disabled>+ Tambah</button>
      </form>
      <div id="txProductSuggest" class="tx-product-suggest"></div>
      <div id="txProductList" class="tx-product-list"></div>
    </div>
    <div id="txAmountFieldWrap">${amountInputHtml}</div>
    `;
    const encodedDraft = escAttr(
      JSON.stringify({
        editId: String(draft?.editId || ""),
        createdAtMs: Number(draft?.createdAtMs || 0),
        paymentMethod: String(draft?.paymentMethod || ""),
        qrisOrderId: pendingQris ? String(pendingQris.orderId || "") : String(draft?.qrisOrderId || ""),
        paymentChannel: pendingQris ? "qris_barcode" : String(draft?.paymentChannel || ""),
        paymentLabel: pendingQris ? "QRIS Barcode" : String(draft?.paymentLabel || ""),
      }),
    );
    const actions = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;width:100%"><button type="button" class="btn danger" onpointerdown="closeModal(true);event.preventDefault()" ontouchstart="closeModal(true);event.preventDefault()" onclick="closeModal(true)" style="grid-column:1 / -1">Batal</button><button id="txCetakBtn" class="btn success" onclick="saveTx(true,'',JSON.parse(this.dataset.draft||'{}'))" data-draft="${encodedDraft}" style="background:var(--green);border-color:var(--green);color:#fff">Cetak</button><button id="txSimpanBtn" class="btn primary" onclick="saveTx(false,'',JSON.parse(this.dataset.draft||'{}'))" data-draft="${encodedDraft}">${isEdit ? "Update" : "Simpan"}</button></div>`;
    modal(
      isEdit ? "Edit Transaksi" : (pendingQris ? "Catat Transaksi QRIS Barcode" : "Transaksi Baru"),
      body,
      actions,
      "tx-modal",
    );
    setTimeout(() => {
      renderTxProductDraft();
      $("txProductInput")?.focus?.();
      // Setup click-outside handler untuk hide suggest dropdown
      function txSuggestOutsideHandler(e) {
        const floater = document.getElementById("txProductSuggestFloater");
        const input = $("txProductInput");
        if (!input) { document.removeEventListener("pointerdown", txSuggestOutsideHandler, true); return; }
        if (floater && !floater.contains(e.target) && e.target !== input) {
          txProductSuggestTouching = false;
          hideTxProductSuggest();
        }
      }
      document.removeEventListener("pointerdown", txSuggestOutsideHandler, true);
      document.addEventListener("pointerdown", txSuggestOutsideHandler, true);
    }, 30);
    if (!isEdit && (pendingQris || !(Number(draft?.amount || 0) > 0))) {
      syncPendingStaffQrisFromServer().then(() => {
        refreshOpenTxModalPendingQrisUI();
      }).catch(() => {});
    }
  }
  function openTxPaymentChoice(draft) {
    txPaymentSubmitting = false;
    const isEdit = Boolean(draft?.editId);
    const activePendingQris = !isEdit ? getActivePendingStaffQris() : null;
    const lockedOrderId = String(activePendingQris?.orderId || (!isEdit ? draft?.qrisOrderId : "") || "").trim();
    const lockedAmount = activePendingQris ? Number(activePendingQris.amount || 0) : Number(draft?.amount || 0);
    const isQrisLocked = Boolean(!isEdit && lockedOrderId);
    pendingTxDraft = {
      printAfterSave: Boolean(draft?.printAfterSave),
      amount: lockedAmount,
      note: String(draft?.note || "Transaksi").trim() || "Transaksi",
      editId: String(draft?.editId || ""),
      createdAtMs: Number(draft?.createdAtMs || 0),
      paymentMethod: String(draft?.paymentMethod || ""),
      qrisOrderId: lockedOrderId || String(draft?.qrisOrderId || ""),
      paymentChannel: isQrisLocked ? "qris_barcode" : String(draft?.paymentChannel || ""),
      paymentLabel: isQrisLocked ? "QRIS Barcode" : String(draft?.paymentLabel || ""),
    };
    const hasQris = hasStaffQrisAccess();
    const choicesHtml = isQrisLocked
      ? `<div style="text-align:center;font-size:12px;font-weight:700;color:var(--text,#0f172a);background:var(--amber-light,#fef6e4);border:1.5px solid var(--amber-mid,#fddea0);border-radius:12px;padding:10px 12px;margin-bottom:10px;">Nominal & metode dikunci sesuai QRIS<br><b style="font-size:15px;color:var(--text,#0f172a)">Rp ${rp(lockedAmount)}</b> <span style="font-family:monospace;font-size:10.5px;color:var(--text,#0f172a)">(${esc(lockedOrderId)})</span></div>
         <div class="payment-simple-choices">
           <button type="button" data-payment-choice="qris_transfer" class="payment-simple-btn payment-simple-qris" style="background:linear-gradient(135deg,#0284c7 0%,#0369a1 100%)!important;border-color:#0369a1!important;box-shadow:none!important;" onpointerdown="confirmTxPayment('qris_transfer',this,event)" ontouchstart="confirmTxPayment('qris_transfer',this,event)" onclick="confirmTxPayment('qris_transfer',this,event)"><span>QRIS Barcode &bull; Rp ${rp(lockedAmount)}</span></button>
         </div>`
      : `<div class="payment-simple-choices">
           <button type="button" data-payment-choice="cash" class="payment-simple-btn payment-simple-cash" onpointerdown="confirmTxPayment('cash',this,event)" ontouchstart="confirmTxPayment('cash',this,event)" onclick="confirmTxPayment('cash',this,event)"><span>Tunai</span></button>
           <button type="button" data-payment-choice="transfer" class="payment-simple-btn payment-simple-qris" onpointerdown="confirmTxPayment('transfer',this,event)" ontouchstart="confirmTxPayment('transfer',this,event)" onclick="confirmTxPayment('transfer',this,event)"><span>Transfer via EDC</span></button>
         </div>`;
    modal(
      isQrisLocked ? "Konfirmasi QRIS Barcode" : "Pilih Pembayaran",
      choicesHtml,
      ``,
      "tx-modal payment-picker-modal",
    );
  }

  function cancelTxPaymentChoice() {
    txPaymentSubmitting = false;
    pendingTxDraft = null;
    closeModal(true);
  }
  function reopenTxDraft() {
    txPaymentSubmitting = false;
    const draft = pendingTxDraft ? { ...pendingTxDraft } : {};
    openTx(draft);
  }
  async function confirmTxPayment(paymentMethod, btn, event) {
    try {
      if (event && typeof event.preventDefault === "function")
        event.preventDefault();
    } catch (e) {}
    try {
      if (event && typeof event.stopPropagation === "function")
        event.stopPropagation();
    } catch (e) {}
    if (txPaymentSubmitting) return;
    txPaymentSubmitting = true;
    const buttons = [...document.querySelectorAll("[data-payment-choice]")];
    buttons.forEach((b) => {
      b.disabled = true;
      b.setAttribute("aria-busy", "true");
      b.style.opacity = ".72";
    });
    if (btn) {
      btn.dataset.originalText = btn.dataset.originalText || btn.textContent;
      btn.textContent = "Menyimpan...";
    }
    const draft = pendingTxDraft ? { ...pendingTxDraft } : null;
    if (!draft) {
      txPaymentSubmitting = false;
      buttons.forEach((b) => {
        b.disabled = false;
        b.removeAttribute("aria-busy");
        b.style.opacity = "";
        if (b.dataset.originalText) b.textContent = b.dataset.originalText;
      });
      return toast("Data transaksi tidak ditemukan. Isi ulang transaksi.");
    }
    if (paymentMethod === "transfer") {
      draft.paymentChannel = "edc";
      draft.paymentLabel = "Transfer via EDC";
      draft.paymentMethod = "transfer";
      pendingTxDraft = draft;
      txPaymentSubmitting = false;
      buttons.forEach((b) => {
        b.disabled = false;
        b.removeAttribute("aria-busy");
        b.style.opacity = "";
        if (b.dataset.originalText) b.textContent = b.dataset.originalText;
      });
      return showStaffEdcConfirmModal(draft);
    } else if (paymentMethod === "cash") {
      draft.paymentChannel = "";
      draft.paymentLabel = "Cash";
    }
    try {
      await saveTx(Boolean(draft.printAfterSave), paymentMethod, draft);
    } finally {
      txPaymentSubmitting = false;
      document.querySelectorAll("[data-payment-choice]").forEach((b) => {
        b.disabled = false;
        b.removeAttribute("aria-busy");
        b.style.opacity = "";
        if (b.dataset.originalText) b.textContent = b.dataset.originalText;
      });
    }
  }

  function showStaffEdcConfirmModal(draft) {
    const amount = Number(draft?.amount || 0);
    const title = "Konfirmasi Mesin EDC";
    const body = `
      <div style="text-align:center;padding:12px 6px 8px;">
        <div style="width:58px;height:58px;border-radius:18px;background:linear-gradient(135deg, #ffedd5 0%, #fed7aa 100%);color:#ea580c;display:flex;align-items:center;justify-content:center;margin:0 auto 12px;">
          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.3">
            <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3"/>
          </svg>
        </div>

        <div style="font-size:16px;font-weight:900;color:var(--text,#0f172a);line-height:1.35;margin-bottom:8px;">
          Apakah Transaksi Di Mesin EDC Sudah Berhasil?
        </div>

        <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:14px;padding:10px 14px;margin:10px 0 6px;display:inline-block;min-width:200px;">
          <div style="font-size:11px;font-weight:800;color:var(--muted,#64748b);text-transform:uppercase;letter-spacing:0.5px;">Nominal Transaksi</div>
          <div style="font-size:24px;font-weight:950;color:#ea580c;margin-top:2px;">Rp ${rp(amount)}</div>
        </div>

        <div style="font-size:12px;color:var(--muted,#64748b);margin-top:8px;line-height:1.4;">
          Pastikan struk EDC sudah keluar atau status di mesin fisik sudah <b style="color:#059669;">BERHASIL</b> sebelum konfirmasi.
        </div>
      </div>
    `;

    const actions = `
      <button type="button" class="btn" onclick="cancelStaffEdcConfirm()" style="height:48px;font-size:14px;font-weight:900;border-radius:14px;background:#fef2f2;border:1.5px solid #fecaca;color:#dc2626;cursor:pointer;-webkit-tap-highlight-color:transparent;">
        Belum
      </button>
      <button type="button" class="btn primary" id="btnConfirmStaffEdc" onclick="confirmStaffEdc()" style="height:48px;font-size:14px;font-weight:900;border-radius:14px;background:linear-gradient(135deg, #10b981 0%, #059669 100%);border:none;color:#fff;cursor:pointer;-webkit-tap-highlight-color:transparent;box-shadow:none;">
        Sudah
      </button>
    `;

    modal(title, body, actions, "tx-modal");
  }

  function cancelStaffEdcConfirm() {
    if (pendingTxDraft) {
      const d = { ...pendingTxDraft };
      openTxPaymentChoice(d);
    } else {
      closeModal(true);
    }
    toast("Transaksi EDC belum berhasil / dibatalkan", true);
  }

  async function confirmStaffEdc() {
    if (txPaymentSubmitting) return;
    const draft = pendingTxDraft ? { ...pendingTxDraft } : null;
    if (!draft) {
      closeModal(true);
      return toast("Data transaksi tidak ditemukan. Isi ulang transaksi.");
    }
    const btn = $("btnConfirmStaffEdc");
    if (btn) {
      btn.disabled = true;
      btn.setAttribute("aria-busy", "true");
      btn.textContent = "Menyimpan...";
    }
    txPaymentSubmitting = true;
    try {
      draft.paymentMethod = "transfer";
      draft.paymentChannel = "edc";
      draft.paymentLabel = "Transfer via EDC";
      await saveTx(Boolean(draft.printAfterSave), "transfer", draft);
    } catch (err) {
      console.error("Gagal simpan transaksi EDC staff:", err);
      toast("Gagal simpan transaksi: " + (err?.message || err), true);
      if (btn) {
        btn.disabled = false;
        btn.removeAttribute("aria-busy");
        btn.textContent = "Sudah";
      }
    } finally {
      txPaymentSubmitting = false;
    }
  }

  async function saveTx(
    printAfterSave = false,
    paymentMethod = "",
    draft = null,
  ) {
    if (typeof isStaffApkMandatoryBlocked === "function" && isStaffApkMandatoryBlocked()) {
      openStaffApkUpdateModal();
      return toast(txBlockedMessage());
    }
    primeAppSounds();
    const editId = String(draft?.editId || "");
    const editTx = editId ? findTxById(editId) : null;
    const activePendingQris = !editId && !draft?.skipPendingQrisCheck ? getActivePendingStaffQris() : null;
    const isDirectFastCashierQris = Boolean(draft?.fromFastCashierQris);
    const lockedPendingQris = !isDirectFastCashierQris ? activePendingQris : null;
    const amount = lockedPendingQris
      ? Number(lockedPendingQris.amount || 0)
      : Number(draft?.amount || onlyDigits($("txa")?.value));
    const note = txProductTextFromItems(
      txProductItemsFromText(
        String(draft?.note ?? txProductDraftText()).trim(),
        "Transaksi",
      ),
      "Transaksi",
    );

    // VALIDASI INVESTOR STRICT MODE DIHAPUS
    const lines = note.split("\n").map(l => l.trim()).filter(Boolean);
    if (!amount || amount <= 0) return toast("Nominal wajib diisi");
    if (editId) {
      if (!editTx) return toast("Transaksi edit tidak ditemukan");
      if (editTx.pending === true)
        return toast("Transaksi masih menunggu sync");
      if (txDate(editTx) !== todayKey())
        return toast("Hanya transaksi hari ini yang bisa diedit");
      if (key(editTx.user) !== key(state.user?.username))
        return toast("Tidak bisa edit transaksi orang lain");
    }
    if (!paymentMethod) {
      if (!canTx()) {
        closeModal();
        return toast(txBlockedMessage());
      }
      return openTxPaymentChoice({
        printAfterSave,
        amount,
        note,
        editId,
        createdAtMs: Number(draft?.createdAtMs || editTx?.createdAtMs || 0),
        paymentMethod: String(
          draft?.paymentMethod || editTx?.paymentMethod || "",
        ),
        qrisOrderId: String(
          lockedPendingQris?.orderId || draft?.qrisOrderId || editTx?.qrisOrderId || "",
        ),
        paymentChannel: String(
          lockedPendingQris ? "qris_barcode" : (draft?.paymentChannel || editTx?.paymentChannel || ""),
        ),
        paymentLabel: String(
          lockedPendingQris ? "QRIS Barcode" : (draft?.paymentLabel || editTx?.paymentLabel || ""),
        ),
      });
    }
    const payment = lockedPendingQris
      ? "qris_transfer"
      : normalizeTxPaymentMethod(paymentMethod);
    if (!payment) return toast("Pilih metode pembayaran dulu");
    const paymentChannel = String(
      lockedPendingQris
        ? "qris_barcode"
        : (payment === "cash" ? "" : payment === "transfer" ? "edc" : (draft?.paymentChannel || (editId ? editTx?.paymentChannel : "") || "")),
    ).trim();
    const qrisOrderId = String(
      payment === "qris_transfer" ? (lockedPendingQris?.orderId || draft?.qrisOrderId || (editId ? editTx?.qrisOrderId : "") || "") : "",
    ).trim();
    const paymentText =
      String(
        (lockedPendingQris ? "QRIS Barcode" : "") ||
        draft?.paymentLabel ||
        (payment === "transfer" ? "Transfer via EDC" : "") ||
        txPaymentLabel(payment) ||
        "",
      ).trim() || txPaymentLabel(payment);
    pendingTxDraft = null;
    if (!canTx()) {
      closeModal();
      return toast(txBlockedMessage());
    }
    showLoad(true);
    const verified = await verifyTransactionAllowedServer(todayKey());
    if (!verified.ok) {
      showLoad(false);
      closeModal();
      return toast(verified.msg || "Transaksi ditolak. Cek absen ulang.");
    }
    const latest = await latestBonusSnapshotForSave();
    showLoad(false);
    if (!latest.ok)
      return toast(
        latest.msg || "Gagal cek bonus terbaru. Transaksi belum disimpan.",
      );
    const firstTxToday = !editId && isFirstTxPartyDue();
    const now = Date.now(),
      u = key(latest.user.username || state.user.username),
      id =
        editId ||
        "stafftx_" +
          u +
          "_" +
          now +
          "_" +
          Math.random().toString(36).slice(2, 7);
    const userRole = latest.userRole;
    const txRate = latest.txRate;
    const txPercent = latest.txPercent;
    const closingSnapshot = latest.closingSnapshot;
    const payload = {
      user: u,
      name: latest.user.name || state.user.name || u,
      amount,
      note,
      paymentMethod: payment,
      paymentLabel: paymentText,
      paymentChannel,
      qrisOrderId,
      paymentStatus: "success",
      paymentCashOutType:
        payment === "qris_transfer" || payment === "transfer" ? "qris" : "",
      isNonCashPayment: payment === "qris_transfer" || payment === "transfer",
      paymentConfirmed: true,
      paymentConfirmedAtMs: now,
      notifyAdmin: true,
      notificationType: "staff_transaction",
      notificationStatus: "pending",
      dateKey: todayKey(),
      monthKey: monthKey(),
      userRole,
      role: userRole,
      bonusGroup: userRole === "harian" ? "harian" : "staff",
      bonusRate: txRate,
      bonusPercent: txPercent,
      transactionBonusRate: txRate,
      transactionBonusPercent: txPercent,
      closingBonusPerMinuteSnapshot: closingSnapshot,
      bonusLogicVersion: 3,
      ...trialRecordFlags(latest.user || state.user),
      createdAtMs: now,
      deleted: false,
      createdBy: u,
      clientId: id,
      source: "trx_staff_bonus_per_user_check_on_save",
    };
    if (editId) {
      const {
        createdAtMs,
        createdBy,
        notifyAdmin,
        notificationType,
        notificationStatus,
        ...editCore
      } = payload;
      const editPatch = {
        ...editCore,
        source: editTx.source || payload.source,
        clientId: editTx.clientId || payload.clientId,
        createdAtMs: Number(editTx.createdAtMs || createdAtMs || now),
        createdBy: editTx.createdBy || u,
        updatedAtMs: now,
        updatedBy: u,
        updatedByName: latest.user.name || state.user.name || u,
      };
      closeModal();
      try {
        await setDoc(
          doc(db, "transactions", editId),
          {
            ...editPatch,
            updatedAt: serverTimestamp(),
            syncedAt: serverTimestamp(),
            syncedAtMs: Date.now(),
          },
          { merge: true },
        );
        const savedTx = { ...editTx, ...editPatch, id: editId, pending: false };
        state.data.tx = state.data.tx.map((t) =>
          String(t.id) === String(editId) ? savedTx : t,
        );
        state.data.targetTx = mergeRowsById(state.data.targetTx, [savedTx]);
        await logAudit("transaction_update", {
          id: editId,
          user: u,
          amount,
          note,
          paymentMethod: payment,
          paymentLabel: paymentText,
        });
        syncDailyTargetState();
        scheduleDailyTargetCheck();
        render();
        if (printAfterSave) {
          toast(`Transaksi ${paymentText} diupdate, mencetak struk`);
          setTimeout(
            () =>
              directPrintReceiptText(
                receiptTextForTx(savedTx),
                "Struk Transaksi",
              ),
            120,
          );
        } else {
          toast(`Transaksi diupdate via ${paymentText}`);
        }
      } catch (e) {
        console.error(e);
        toast("Gagal update transaksi: " + (e.message || e));
      }
      return;
    }
    const local = { id, ...payload, pending: true };
    closeModal();
    state.data.tx = [local, ...state.data.tx];
    render();
    try {
      await setDoc(
        doc(db, "transactions", id),
        {
          ...payload,
          createdAt: serverTimestamp(),
          syncedAt: serverTimestamp(),
          syncedAtMs: Date.now(),
        },
        { merge: false },
      );
      const savedTx = { id, ...payload, pending: false };
      state.data.tx = state.data.tx.map((t) => (t.id === id ? savedTx : t));
      removePending(id);
      if (savedTx.qrisOrderId) consumePendingStaffQris(savedTx.qrisOrderId);
      playSuccessSound();
      await logAudit("transaction_create", {
        id,
        user: u,
        amount,
        note,
        paymentMethod: payment,
        paymentLabel: paymentText,
      });
      if (!isTrialRecord(savedTx)) {
        notifyAdminNewTransaction(savedTx);
        const kasirName = latest?.user?.name || state?.user?.name || u || "Staff";
        kirimNotifWaBos(amount, note, kasirName);
      }
      state.data.targetTx = mergeRowsById(state.data.targetTx, [savedTx]);
      syncDailyTargetState();
      scheduleDailyTargetCheck();
      render();
      if (firstTxToday) showFirstTxParty(amount, note);
      if (printAfterSave) {
        toast(`Transaksi ${paymentText} tersimpan, mencetak struk`);
        setTimeout(
          () =>
            directPrintReceiptText(
              receiptTextForTx(savedTx),
              "Struk Transaksi Baru",
            ),
          120,
        );
      } else {
        toast(`Transaksi sukses via ${paymentText}`);
      }
    } catch (e) {
      console.error(e);
      if (isPermissionError(e)) {
        state.data.tx = state.data.tx.filter((t) => t.id !== id);
        state.syncError = "Akses Firebase menolak transaksi.";
        toast("Akses Firebase menolak transaksi");
      } else {
        state.data.tx = state.data.tx.filter((t) => t.id !== id);
        state.syncError =
          "Transaksi gagal tersimpan. Cek koneksi, lalu coba simpan ulang.";
        toast("Gagal menyimpan. Transaksi staff wajib online.");
      }
      render();
    }
  }
  async function delTx(id) {
    const t = state.data.tx.find((x) => String(x.id) === String(id));
    if (!t) return toast("Transaksi tidak ditemukan");
    if ((isPpobTx(t) || isZidStoreTx(t)) && !isAdmin(state.user))
      return toast("Transaksi PPOB/ZidStore tidak dapat dihapus staf. Hanya Admin yang bisa menghapus.");
    if (key(t.user) !== key(state.user.username))
      return toast("Tidak bisa hapus transaksi orang lain");
    const p = await pinAsk(`Hapus transaksi Rp ${rp(t.amount)}?`);
    if (!p) return;
    const pinCheck = await verifyStaffPinOnServer(p);
    if (!pinCheck.ok) return toast(pinCheck.error || "PIN salah");
    showLoad(true);
    try {
      await setDoc(
        doc(db, "transactions", id),
        {
          deleted: true,
          deletedAt: serverTimestamp(),
          deletedAtMs: Date.now(),
          deletedBy: state.user.username,
          deletedByName: state.user.name,
        },
        { merge: true },
      );
      state.data.tx = state.data.tx.map((x) =>
        String(x.id) === String(id)
          ? {
              ...x,
              deleted: true,
              deletedAtMs: Date.now(),
              deletedBy: state.user.username,
              deletedByName: state.user.name,
            }
          : x,
      );
      state.data.targetTx = state.data.targetTx.map((x) =>
        String(x.id) === String(id)
          ? {
              ...x,
              deleted: true,
              deletedAtMs: Date.now(),
              deletedBy: state.user.username,
              deletedByName: state.user.name,
            }
          : x,
      );
      syncDailyTargetState();
      scheduleDailyTargetCheck();
      await logAudit("transaction_soft_delete", {
        id,
        user: t.user,
        amount: Number(t.amount || 0),
        note: t.note || "Transaksi",
      });
      await notifyAdminTransactionDelete({
        ...t,
        id,
        deletedBy: state.user.username,
        deletedByName: state.user.name,
      });
      toast("Transaksi dihapus aman");
      try {
        if (typeof kirimNotifHapusTxWaBos === "function") {
          kirimNotifHapusTxWaBos(t, state.user.name);
        }
      } catch(e) {}
    } catch (e) {
      console.error(e);
      toast(
        isPermissionError(e)
          ? "Akses Firebase menolak hapus"
          : "Gagal hapus transaksi",
      );
    }
    showLoad(false);
    render();
  }
  function getPosition() {
    return new Promise((res, rej) => {
      if (!navigator.geolocation) return rej(new Error("GPS tidak tersedia"));
      
      const onSuccess = (p) => res({
        lat: p.coords.latitude,
        lng: p.coords.longitude,
        accuracy: p.coords.accuracy || 0,
      });

      navigator.geolocation.getCurrentPosition(
        onSuccess,
        (e) => {
          console.warn("High accuracy GPS failed, trying low accuracy...", e);
          navigator.geolocation.getCurrentPosition(
            onSuccess,
            (err) => rej(err),
            { enableHighAccuracy: false, timeout: 15000, maximumAge: 30000 }
          );
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
      );
    });
  }
  function distance(a, b, c, d) {
    const R = 6371000,
      rad = (x) => (x * Math.PI) / 180,
      da = rad(c - a),
      db = rad(d - b),
      x =
        Math.sin(da / 2) ** 2 +
        Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(db / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  async function updateLocation() {
    try {
      state.pos = await getPosition();
      render();
    } catch (e) {
      toast("GPS gagal / izin lokasi ditolak");
    }
  }
  async function serverAttendanceToday(user, dateKey = todayKey()) {
    const u = key(user),
      d = String(dateKey || todayKey()).slice(0, 10),
      docId = attendanceDocId(u, d);
    try {
      const direct = await getDocFromServer(doc(db, "attendance", docId));
      if (direct.exists()) return { id: direct.id, ...direct.data() };
    } catch (e) {
      console.warn("cek absen direct gagal", e?.code || e);
    }
    try {
      const snap = await getDocsFromServer(
        query(
          collection(db, "attendance"),
          where("user", "==", u),
          where("dateKey", "==", d),
          limit(10),
        ),
      );
      const rows = snap.docs
        .map((x) => ({ id: x.id, ...x.data() }))
        .filter((a) => !deleted(a) && key(a.user) === u && attDate(a) === d);
      if (rows.length) return sortDesc(rows)[0];
    } catch (e) {
      console.warn("cek absen tanggal gagal", e?.code || e);
    }
    return null;
  }
  async function clockIn() {
    if (clockInInFlight || state.busy) return toast("Absen sedang diproses");
    if (!state.user) return toast("Silakan login ulang");
    if (isRismaSpecialUser())
      return toast("Risma tidak perlu absen. Transaksi sudah terbuka.");
    if (isAjiSpecialUser())
      return toast("Aji tidak perlu absen. Transaksi sudah terbuka.");
    const u = key(state.user.username),
      d = todayKey(),
      id = attendanceDocId(u, d);
    const lock = missedAttendanceLockForDate(d);
    if (lock) return toast(missedAttendanceLockText(lock, "absen"));
    if (todayAtt()) return toast("Sudah absen hari ini");
    clockInInFlight = true;
    let pos = state.pos;
    try {
      if (!(await validateCurrentDeviceSession({ silent: true, force: true })))
        return;
      const unlockCheck = await verifyAbsenceOpenServer(d, "absen");
      if (!unlockCheck.ok) return toast(unlockCheck.msg);
      const existing = await serverAttendanceToday(u, d);
      if (existing) {
        state.data.att = dedupeAttendanceRows([
          { id: existing.id, ...existing },
          ...state.data.att,
        ]);
        state.data.targetAtt = dedupeAttendanceRows([
          { id: existing.id, ...existing },
          ...state.data.targetAtt,
        ]);
        syncDailyTargetState();
        render();
        return toast("Sudah absen hari ini");
      }
      try {
        if (!pos) pos = await getPosition();
        state.pos = pos;
      } catch (e) {
        return toast("GPS gagal / izin lokasi ditolak");
      }
      const dist = distance(pos.lat, pos.lng, OFFICE_LOC.lat, OFFICE_LOC.lng);
      if (dist > RADIUS_LIMIT)
        return toast(`Diluar radius (${Math.round(dist)}m)`);
      showLoad(true);
      const now = Date.now();
      const payload = {
        user: u,
        name: state.user.name || u,
        dateKey: d,
        monthKey: d.slice(0, 7),
        createdAtMs: now,
        loc: pos,
        lat: pos.lat,
        lng: pos.lng,
        ...trialRecordFlags(state.user),
        deleted: false,
        clientId: id,
        source: "trx_staff_sesuai_index",
      };
      const local = { id, ...payload, pending: true };
      state.data.att = dedupeAttendanceRows([local, ...state.data.att]);
      render();
      await setDoc(
        doc(db, "attendance", id),
        {
          ...payload,
          createdAt: serverTimestamp(),
          syncedAt: serverTimestamp(),
          syncedAtMs: Date.now(),
        },
        { merge: true },
      );
      state.data.att = dedupeAttendanceRows(
        state.data.att.map((a) => (a.id === id ? { ...a, pending: false } : a)),
      );
      state.data.targetAtt = dedupeAttendanceRows([
        { id, ...payload, pending: false },
        ...state.data.targetAtt,
      ]);
      syncDailyTargetState();
      removePending(id);
      if (!isTrialRecord(payload))
        await notifyAdminAttendance(
          { id, ...payload, pending: false },
          "masuk",
        );
      toast("Absen berhasil");
      if (typeof getStaffHomePageName === "function" && getStaffHomePageName() !== "home") {
        state.page = getStaffHomePageName();
      }
    } catch (e) {
      console.error(e);
      if (isPermissionError(e)) {
        state.data.att = state.data.att.filter((a) => a.id !== id);
        state.syncError = "Akses Firebase menolak absen.";
        toast("Akses Firebase menolak absen");
      } else {
        const now = Date.now();
        const payload = {
          user: u,
          name: state.user.name || u,
          dateKey: d,
          monthKey: d.slice(0, 7),
          createdAtMs: now,
          loc: pos || null,
          lat: pos?.lat || null,
          lng: pos?.lng || null,
          ...trialRecordFlags(state.user),
          deleted: false,
          clientId: id,
          source: "trx_staff_sesuai_index",
        };
        state.data.att = dedupeAttendanceRows([
          { id, ...payload, pending: true },
          ...state.data.att,
        ]);
        state.data.targetAtt = dedupeAttendanceRows([
          { id, ...payload, pending: true },
          ...state.data.targetAtt,
        ]);
        syncDailyTargetState();
        addPending({ type: "att_add", id, user: u, payload, createdAtMs: now });
        toast("Koneksi gagal. Absen disimpan lokal & akan sync otomatis.");
        if (typeof getStaffHomePageName === "function" && getStaffHomePageName() !== "home") {
          state.page = getStaffHomePageName();
        }
      }
    } finally {
      showLoad(false);
      clockInInFlight = false;
      render();
    }
  }
  async function logAudit(action, detail = {}) {
    try {
      await addDoc(collection(db, "audit_logs"), {
        action,
        detail,
        user: state.user?.username || "",
        name: state.user?.name || "",
        createdAt: serverTimestamp(),
        createdAtMs: Date.now(),
      });
    } catch (e) {
      console.warn("audit skipped", e?.code || e);
    }
  }
  async function login() {
    const u = key($("lu")?.value),
      p = String($("lp")?.value || "").trim();
    if (!u || !p) return toast("Isi username dan PIN");
    showLoad(true);
    try {
      const authRes = await fetch(`${ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL}/auth-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: u, pin: p, app: "staff" }),
      });
      const authData = await authRes.json().catch(() => null);
      if (!authRes.ok || !authData?.ok || !authData?.sessionToken || !authData?.user) {
        throw new Error(authData?.error || "Login gagal");
      }
      const data = { id: u, username: authData.user.username || u, ...authData.user };
      const lock = await verifyDeviceLockForLogin(data, u);
      if (!lock.ok) throw new Error(lock.msg);
      state.user = {
        username: key(data.username || u),
        name: data.name || u,
        sessionToken: String(authData.sessionToken),
        role: data.role || "staff",
        qrisAccess: data.qrisAccess === true,
        fastCashierAccess: data.fastCashierAccess === true,
        ramadhanAccess: data.ramadhanAccess === true,
        ppobAccess: data.ppobAccess === true,
        zidstoreAccess: data.zidstoreAccess === true,
        instantOrderAccess: data.instantOrderAccess === true,
        transactionBonusRate: hasBonusValue(data.transactionBonusRate)
          ? Number(data.transactionBonusRate)
          : null,
        transactionBonusPercent: hasBonusValue(data.transactionBonusPercent)
          ? Number(data.transactionBonusPercent)
          : null,
        closingBonusPerMinute: isDailyUser(data)
          ? 0
          : hasBonusValue(data.closingBonusPerMinute)
            ? Number(data.closingBonusPerMinute)
            : null,
        dailyBonusRate: hasBonusValue(data.dailyBonusRate)
          ? Number(data.dailyBonusRate)
          : null,
        dailyBonusPercent: hasBonusValue(data.dailyBonusPercent)
          ? Number(data.dailyBonusPercent)
          : null,
        active: data.active !== false,
        deviceId: lock.deviceId,
        deviceResetAtMs: Number(data.deviceResetAtMs || 0),
        ...trialSessionFields(data),
      };
      const saved = {
        username: state.user.username,
        name: state.user.name,
        sessionToken: state.user.sessionToken,
        role: state.user.role,
        qrisAccess: state.user.qrisAccess === true,
        fastCashierAccess: state.user.fastCashierAccess === true,
        ramadhanAccess: state.user.ramadhanAccess === true,
        ppobAccess: state.user.ppobAccess === true,
        zidstoreAccess: state.user.zidstoreAccess === true,
        instantOrderAccess: state.user.instantOrderAccess === true,
        transactionBonusRate: state.user.transactionBonusRate,
        transactionBonusPercent: state.user.transactionBonusPercent,
        closingBonusPerMinute: isDailyUser(state.user)
          ? 0
          : state.user.closingBonusPerMinute,
        dailyBonusRate: state.user.dailyBonusRate,
        dailyBonusPercent: state.user.dailyBonusPercent,
        active: true,
        deviceId: state.user.deviceId,
        deviceResetAtMs: state.user.deviceResetAtMs,
        ...trialSessionFields(state.user),
      };
      localStorage.setItem(SESSION, JSON.stringify(saved));
      localStorage.removeItem(LEGACY_SESSION);
      showLoad(false);
      await loadStaffData();
      if (typeof getStaffHomePageName === "function" && getStaffHomePageName() !== "home" && (isAttendanceFreeUser() || todayAtt())) {
        state.page = getStaffHomePageName();
      }
      toast(`Masuk: ${state.user.name}`);
    } catch (e) {
      console.error(e);
      showLoad(false);
      toast(e.message || "Login gagal");
      renderLogin();
    }
  }
  async function boot() {
    setTheme(getTheme());
    
    // Auto-update checker (Bypass WebView cache automatically)
    if (window.__APP_VERSION__) {
      fetch("index.html?_t=" + Date.now())
        .then(r => r.text())
        .then(html => {
          const m = html.match(/var v = "([^"]+)"/);
          if (m && m[1] && m[1] !== window.__APP_VERSION__) {
            toast("Mendownload pembaruan aplikasi...");
            setTimeout(() => {
              location.replace(location.pathname + "?_upd=" + Date.now());
            }, 1000);
          }
        }).catch(() => {});
    }

    const raw = [];
    try {
      raw.push(JSON.parse(localStorage.getItem(SESSION) || "null"));
    } catch (e) {}
    try {
      raw.push(JSON.parse(localStorage.getItem(LEGACY_SESSION) || "null"));
    } catch (e) {}
    for (const s of raw.filter(Boolean)) {
      try {
        const username = key(s.username || s.user || s.id);
        const sessionToken = String(s.sessionToken || "").trim();
        if (!username || !sessionToken) continue;
        const snap = await getDocFromServer(doc(db, "users", username));
        if (!snap.exists()) continue;
        const rawData = snap.data() || {};
        const data = {
          id: snap.id,
          username: rawData.username || snap.id,
          ...rawData,
        };
        if (
          !isAdmin(data) &&
          data.active !== false &&
          !deleted(data)
        ) {
          if (
            !isDeviceFreeUser(data) &&
            Number(data.deviceResetAtMs || 0) > Number(s.deviceResetAtMs || 0)
          ) {
            const serverDeviceId = String(data.deviceId || "").trim();
            const thisDeviceId = getDeviceId();
            // Kalau reset lama sudah dipakai login ulang di device ini, jangan logout lagi.
            // Ini penting untuk sesi lama/legacy yang belum menyimpan deviceResetAtMs.
            if (serverDeviceId && serverDeviceId === thisDeviceId) {
              s.deviceResetAtMs = Number(data.deviceResetAtMs || 0);
              s.deviceId = serverDeviceId;
              try {
                localStorage.setItem(
                  SESSION,
                  JSON.stringify({
                    ...s,
                    deviceResetAtMs: s.deviceResetAtMs,
                    deviceId: s.deviceId,
                  }),
                );
              } catch (e) {}
            } else {
              localStorage.removeItem(SESSION);
              localStorage.removeItem(LEGACY_SESSION);
              toast(
                "Device akun ini sudah direset admin. Silakan login ulang.",
              );
              break;
            }
          }
          const lock = await verifyDeviceLockForLogin(data, username);
          if (!lock.ok) {
            localStorage.removeItem(SESSION);
            localStorage.removeItem(LEGACY_SESSION);
            toast(lock.msg);
            break;
          }
          state.user = {
            username: key(data.username || username),
            name: data.name || username,
            sessionToken,
            role: data.role || "staff",
            qrisAccess: data.qrisAccess === true,
        fastCashierAccess: data.fastCashierAccess === true,
        ramadhanAccess: data.ramadhanAccess === true,
        ppobAccess: data.ppobAccess === true,
        zidstoreAccess: data.zidstoreAccess === true,
        instantOrderAccess: data.instantOrderAccess === true,
            transactionBonusRate: hasBonusValue(data.transactionBonusRate)
              ? Number(data.transactionBonusRate)
              : null,
            transactionBonusPercent: hasBonusValue(data.transactionBonusPercent)
              ? Number(data.transactionBonusPercent)
              : null,
            closingBonusPerMinute: isDailyUser(data)
              ? 0
              : hasBonusValue(data.closingBonusPerMinute)
                ? Number(data.closingBonusPerMinute)
                : null,
            dailyBonusRate: hasBonusValue(data.dailyBonusRate)
              ? Number(data.dailyBonusRate)
              : null,
            dailyBonusPercent: hasBonusValue(data.dailyBonusPercent)
              ? Number(data.dailyBonusPercent)
              : null,
            active: data.active !== false,
            deviceId: lock.deviceId,
            deviceResetAtMs: Number(data.deviceResetAtMs || 0),
            ...trialSessionFields(data),
          };
          const saved = {
            username: state.user.username,
            name: state.user.name,
            sessionToken: state.user.sessionToken,
            role: state.user.role,
            qrisAccess: state.user.qrisAccess === true,
        fastCashierAccess: state.user.fastCashierAccess === true,
        ramadhanAccess: state.user.ramadhanAccess === true,
        ppobAccess: state.user.ppobAccess === true,
        zidstoreAccess: state.user.zidstoreAccess === true,
        instantOrderAccess: state.user.instantOrderAccess === true,
            transactionBonusRate: state.user.transactionBonusRate,
            transactionBonusPercent: state.user.transactionBonusPercent,
            closingBonusPerMinute: isDailyUser(state.user)
              ? 0
              : state.user.closingBonusPerMinute,
            dailyBonusRate: state.user.dailyBonusRate,
            dailyBonusPercent: state.user.dailyBonusPercent,
            active: true,
            deviceId: state.user.deviceId,
            deviceResetAtMs: state.user.deviceResetAtMs,
            ...trialSessionFields(state.user),
          };
          localStorage.setItem(SESSION, JSON.stringify(saved));
          localStorage.removeItem(LEGACY_SESSION);
          await loadStaffData();
          if (typeof getStaffHomePageName === "function" && getStaffHomePageName() !== "home" && (isAttendanceFreeUser() || todayAtt())) {
            state.page = getStaffHomePageName();
            render();
          }
          return;
        }
      } catch (e) {
        console.warn(e);
      }
    }
    localStorage.removeItem(SESSION);
    localStorage.removeItem(LEGACY_SESSION);
    renderLogin();
  }
  function logout() {
    clearSessionAndRender("");
  }
  function canAppBack() {
    return !!state.user && state.page !== "home";
  }
  function syncAppBrowserHistory(p, mode = "push") {
    try {
      const url =
        location.pathname +
        location.search +
        "#" +
        encodeURIComponent(p || "home");
      const data = { rockyApp: true, page: p || "home" };
      if (mode === "replace") history.replaceState(data, "", url);
      else history.pushState(data, "", url);
    } catch (e) {}
  }
  function go(p, opts = {}) {
    p = p === "leave" ? "unlock" : p;
    p = p === "history" || p === "unlock" || p === "fast_cashier" || p === "ramadhan_cashier" || p === "ppob_hub" || p === "ppob" || p === "zidstore" || p === "instant_order" ? p : "home";
    if (p === "home" && typeof getStaffHomePageName === "function") {
      p = getStaffHomePageName();
    }
    if (p === "fast_cashier" && typeof hasRamadhanAccess === "function" && hasRamadhanAccess()) {
      p = "ramadhan_cashier";
    }
    if (p === "ramadhan_cashier" && !hasRamadhanAccess()) {
      toast("Mode Ramadhan khusus untuk user Mode Staff.");
      p = typeof getStaffHomePageName === "function" ? getStaffHomePageName() : "home";
    }
    try {
      fastCashierNominal = 0;
      if (typeof updateFastCashierDisplay === "function") updateFastCashierDisplay();
    } catch (_) {}
    if (state.page === p) {
      render();
      return;
    }
    state.page = p;
    syncAppBrowserHistory(p, opts.replace ? "replace" : "push");
    render();
  }
  function appBack(opts = {}) {
    const silentHome = !!(opts && opts.silentHome);
    const source = opts && opts.source ? String(opts.source) : "";
    try {
      closeModal();
    } catch (e) {}
    try {
      fastCashierNominal = 0;
      if (typeof updateFastCashierDisplay === "function") updateFastCashierDisplay();
    } catch (_) {}
    if (!state.user) return false;
    if (state.page === "ppob" || state.page === "zidstore") {
      state.page = "ppob_hub";
      syncAppBrowserHistory("ppob_hub", "push");
      render();
      return true;
    }
    const homePage = typeof getStaffHomePageName === "function"
      ? getStaffHomePageName()
      : (state.user?.fastCashierAccess === true ? "fast_cashier" : "home");
    if (state.page !== homePage) {
      state.page = homePage;
      syncAppBrowserHistory(homePage, "push");
      render();
      return true;
    }
    syncAppBrowserHistory(homePage, "replace");
    if (source === "nativeBack") return false;
    if (!silentHome) toast("Sudah di halaman utama");
    return true;
  }
  function installSafeBackNavigation() {
    if (window.__ROCKY_SAFE_BACK_INSTALLED__) return;
    window.__ROCKY_SAFE_BACK_INSTALLED__ = true;
    syncAppBrowserHistory(state.page || "home", "replace");
    window.addEventListener("popstate", () => {
      try {
        fastCashierNominal = 0;
        if (typeof updateFastCashierDisplay === "function") updateFastCashierDisplay();
      } catch (_) {}
      if (document.querySelector(".modal-wrap.show")) {
        try {
          closeModal();
        } catch (e) {}
        syncAppBrowserHistory(state.page || "home", "push");
        return;
      }
      const homePage = typeof getStaffHomePageName === "function"
      ? getStaffHomePageName()
      : (state.user?.fastCashierAccess === true ? "fast_cashier" : "home");
      if (state.user && state.page !== homePage) {
        state.page = homePage;
        render();
        syncAppBrowserHistory(homePage, "push");
        return;
      }
      if (state.user) {
        toast("Gunakan tombol Keluar untuk logout");
        syncAppBrowserHistory(state.page || "home", "push");
      }
    });
  }
  function installSwipeBack() {
    if (window.__ROCKY_SWIPE_BACK_INSTALLED__) return;
    window.__ROCKY_SWIPE_BACK_INSTALLED__ = true;
    const hint = $("swipeBackHint");
    const ptr = {
      active: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      ready: false,
    };
    const blocked = (t) =>
      t &&
      t.closest &&
      t.closest("input,textarea,select,button,a,.modal-wrap,.nav");
    const showHint = (show) => {
      if (!hint) return;
      hint.classList.toggle("show", !!show);
    };
    const reset = () => {
      ptr.active = false;
      ptr.ready = false;
      showHint(false);
      if (page) {
        page.style.transition = "";
        page.style.transform = "";
        page.style.willChange = "";
      }
    };
    document.addEventListener(
      "touchstart",
      (e) => {
        if (!state.user || state.page === "home" || e.touches.length !== 1)
          return;
        if (document.querySelector(".modal-wrap.show")) return;
        if (blocked(e.target)) return;
        const t = e.touches[0];
        ptr.active = true;
        ptr.ready = false;
        ptr.startX = t.clientX;
        ptr.startY = t.clientY;
        ptr.lastX = t.clientX;
        ptr.lastY = t.clientY;
        if (page) page.style.willChange = "transform";
      },
      { passive: true },
    );
    document.addEventListener(
      "touchmove",
      (e) => {
        if (!ptr.active || e.touches.length !== 1) return;
        const t = e.touches[0],
          dx = t.clientX - ptr.startX,
          dy = t.clientY - ptr.startY;
        ptr.lastX = t.clientX;
        ptr.lastY = t.clientY;
        if (Math.abs(dy) > 42 && Math.abs(dy) > Math.abs(dx)) {
          reset();
          return;
        }
        if (dx < -14 && Math.abs(dx) > Math.abs(dy) * 1.25) {
          e.preventDefault();
          const move = Math.max(-64, dx * 0.28);
          ptr.ready = dx < -74;
          showHint(ptr.ready);
          if (page) {
            page.style.transition = "";
            page.style.transform = `translateX(${move}px)`;
          }
        }
      },
      { passive: false },
    );
    document.addEventListener(
      "touchend",
      () => {
        if (!ptr.active) return;
        const dx = ptr.lastX - ptr.startX,
          dy = ptr.lastY - ptr.startY,
          ok = ptr.ready && dx < -74 && Math.abs(dx) > Math.abs(dy) * 1.35;
        reset();
        if (ok) appBack({ silentHome: true, source: "swipe" });
      },
      { passive: true },
    );
    document.addEventListener("touchcancel", reset, { passive: true });
  }
  async function refresh() {
    const now = Date.now();
    if (now - lastManualRefreshAt < REFRESH_COOLDOWN_MS) {
      const wait = Math.ceil(
        (REFRESH_COOLDOWN_MS - (now - lastManualRefreshAt)) / 1000,
      );
      return toast(`Tunggu ${wait} detik sebelum refresh lagi`);
    }
    lastManualRefreshAt = now;
    const changed = await checkDateChange();
    if (!changed) {
      await flushPending();
      await loadStaffData({ skipFlush: true });
      // Reload Cash Fisik (Ops/QRIS/Tabungan) — realtime channel bisa mati diam-diam di WebView
      if (window.loadAdminTransactions) await window.loadAdminTransactions();
    }
    toast("Data diperbarui");
  }

  // === FULL SYNC: tap sekali = sync semua tanpa cooldown ===
  let _fullSyncing = false;
  async function fullSync() {
    if (_fullSyncing || !state.user) return;
    _fullSyncing = true;
    const btn = document.querySelector(".sync-header-btn");
    if (btn) btn.classList.add("syncing");
    toast("Sinkronisasi semua data...");
    try {
      // 1) Flush pending offline data ke server
      await flushPending();
      // 2) Matikan realtime lama, paksa subscribe ulang
      clearStaffRealtime();
      // 3) Reload semua data dari server (termasuk user profile, bonus, absen, dll)
      await loadStaffData({ skipFlush: true });
      // 4) Reload cash drawer & daily target
      const d = todayKey();
      await loadCashDrawerStatus(d).catch(() => null);
      await loadDrawerWithdrawals(d).catch(() => null);
      await loadDailyTargetData({ apply: true }).catch(() => null);
      // 4b) Reload Cash Fisik (Ops/QRIS/Tabungan) — ini yang sebelumnya kelewat di fullSync,
      //     jadi kalau realtime admin_tx_realtime diam-diam mati, data tetap ke-refresh manual.
      if (window.loadAdminTransactions) await window.loadAdminTransactions();
      // 5) Reload master produk jika ada
      if (typeof loadMasterProduk === "function") {
        loadMasterProduk().catch(() => {});
      }
      state.lastSyncMs = Date.now();
      state.syncError = "";
      render();
      toast("✓ Semua data berhasil disinkronkan");
    } catch (e) {
      console.error("fullSync error:", e);
      toast("Gagal sync. Coba lagi atau buka Pusat Sinkronisasi.");
    } finally {
      _fullSyncing = false;
      if (btn) btn.classList.remove("syncing");
    }
  }

  // === PUSAT SINKRONISASI MODAL ===
  function syncCenterRealtimeStatus() {
    const active = staffRealtimeUnsubs.length > 0;
    const online = navigator.onLine !== false;
    if (!online) return { dot: "offline", text: "Offline" };
    if (active) return { dot: "live", text: "Aktif" };
    return { dot: "idle", text: "Tidak Aktif" };
  }

  function showSyncCenter() {
    const pc = pendingForUser().length;
    const rt = syncCenterRealtimeStatus();
    const lastSync = state.lastSyncMs
      ? syncTimeText()
      : "Belum pernah";
    const channelCount = staffRealtimeUnsubs.length;
    const syncErr = state.syncError
      ? `<div style="margin-top:6px;padding:6px 10px;border-radius:8px;background:var(--red-light);border:1px solid var(--red-mid);color:var(--red);font-size:11px;font-weight:600">${esc(state.syncError)}</div>`
      : "";

    const body = `<div class="sync-center-body">
      <div class="sync-center-status">
        <div class="sync-status-row">
          <div class="label"><span class="sync-status-dot ${rt.dot}"></span> Realtime</div>
          <div class="value" style="color:${rt.dot === "live" ? "var(--green)" : rt.dot === "offline" ? "var(--red)" : "var(--amber)"}">${rt.text}</div>
        </div>
        <div class="sync-status-row">
          <div class="label">🔌 Channel Aktif</div>
          <div class="value">${channelCount}</div>
        </div>
        <div class="sync-status-row">
          <div class="label">📤 Data Pending</div>
          <div class="value" style="color:${pc > 0 ? "var(--amber)" : "var(--green)"}">${pc > 0 ? pc + " menunggu" : "Semua terkirim"}</div>
        </div>
        <div class="sync-status-row">
          <div class="label">🕐 Sync Terakhir</div>
          <div class="value">${esc(lastSync)}</div>
        </div>
        <div class="sync-status-row">
          <div class="label">🌐 Koneksi</div>
          <div class="value" style="color:${navigator.onLine !== false ? "var(--green)" : "var(--red)"}">${navigator.onLine !== false ? "Online" : "Offline"}</div>
        </div>
      </div>
      ${syncErr}
      <div class="sync-center-actions">
        <button class="btn sync-data" onclick="fullSync();closeModal()">
          <svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 1-15.2 6.5"/><path d="M3 12A9 9 0 0 1 18.2 5.5"/><path d="M18 2v4h-4"/><path d="M6 22v-4h4"/></svg>
          Sync Semua Data
        </button>
        <div class="sync-center-divider"></div>
        <button class="btn sync-reload" onclick="hardRefreshApp()">
          <svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/></svg>
          Reload Aplikasi
        </button>
        <button class="btn sync-force" onclick="forceUpdateApp()">
          <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>
          Force Update (Hapus Cache)
        </button>
      </div>
      <div class="sync-center-footer">
        Tap tombol <b>Sync</b> di header untuk sinkronisasi cepat.<br>
        Tahan tombol <b>Sync</b> untuk membuka panel ini.
      </div>
    </div>`;

    modal("Pusat Sinkronisasi", body);
  }

  function hardRefreshApp() {
    try {
      closeModal();
    } catch (e) {}
    toast("Memuat ulang aplikasi...");
    setTimeout(() => {
      try {
        if (window.Android && typeof window.Android.reloadApp === "function") {
          window.Android.reloadApp();
          return;
        }
      } catch (e) {}
      try {
        location.reload();
      } catch (e) {
        location.href = location.href;
      }
    }, 260);
  }

  // FORCE UPDATE: hapus cache browser lalu reload ke URL bersih (bypass cache penuh)
  async function forceUpdateApp() {
    try { closeModal(); } catch (e) {}
    toast("Menghapus cache & update aplikasi...");
    try {
      // Hapus semua Cache Storage (PWA / browser cache)
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      // Unregister Service Worker jika ada
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch (e) {}
    // Reload ke URL bersih (tanpa query lama) + timestamp buster
    setTimeout(() => {
      try {
        const base = location.origin + location.pathname;
        location.replace(base + "?_upd=" + Date.now());
      } catch (e) {
        location.reload(true);
      }
    }, 300);
  }

  function showForceUpdateConfirm() {
    modal(
      "Update Aplikasi",
      `<div style="padding:8px 0 4px;text-align:center">
        <div style="font-size:32px;margin-bottom:8px"></div>
        <div style="font-size:13px;color:var(--muted);line-height:1.6">
          Cache browser akan dihapus dan aplikasi dimuat ulang dari server.<br>
          <b>Gunakan ini kalau ada update dari Server</b>
        </div>
      </div>`,
      `<button class="btn" onclick="closeModal()">Batal</button>
       <button class="btn primary" onclick="forceUpdateApp()">Update Sekarang</button>`
    );
  }
  function installPullToReload() {
    if (window.__ROCKY_PULL_TO_RELOAD_INSTALLED__) return;
    window.__ROCKY_PULL_TO_RELOAD_INSTALLED__ = true;
    const indicator = document.createElement("div");
    indicator.id = "pullReloadIndicator";
    indicator.textContent = "Tarik untuk reload";
    indicator.style.cssText =
      "position:fixed;left:50%;top:10px;transform:translate(-50%,-70px);z-index:120;background:#0f172a;color:#fff;border-radius:999px;padding:8px 12px;font-size:12px;font-weight:900;box-shadow:0 10px 26px rgba(15,23,42,.25);opacity:0;transition:transform .18s ease,opacity .18s ease;pointer-events:none;white-space:nowrap";
    document.body.appendChild(indicator);
    const ptr = {
      active: false,
      startY: 0,
      ready: false,
      dist: 0,
      reloading: false,
    };
    const scrollTop = () =>
      Math.max(
        window.scrollY || 0,
        document.documentElement.scrollTop || 0,
        document.body.scrollTop || 0,
      );
    const isBlockedTarget = (target) =>
      target &&
      target.closest &&
      target.closest("input,textarea,select,button,a,.modal-wrap,.nav");
    const resetPull = () => {
      ptr.active = false;
      ptr.ready = false;
      ptr.dist = 0;
      indicator.textContent = "Tarik untuk reload";
      indicator.style.opacity = "0";
      indicator.style.transform = "translate(-50%,-70px)";
      document.body.style.overscrollBehaviorY = "";
      if (page) {
        page.style.transition = "transform .18s ease";
        page.style.transform = "translateY(0)";
        setTimeout(() => {
          try {
            page.style.transition = "";
            page.style.willChange = "";
          } catch (e) {}
        }, 220);
      }
    };
    document.addEventListener(
      "touchstart",
      (e) => {
        if (ptr.reloading || state.busy || e.touches.length !== 1) return;
        if (scrollTop() > 0) return;
        if (document.querySelector(".modal-wrap.show")) return;
        if (isBlockedTarget(e.target)) return;
        ptr.active = true;
        ptr.ready = false;
        ptr.startY = e.touches[0].clientY;
        ptr.dist = 0;
        if (page) {
          page.style.willChange = "transform";
        }
      },
      { passive: true },
    );
    document.addEventListener(
      "touchmove",
      (e) => {
        if (!ptr.active || ptr.reloading || e.touches.length !== 1) return;
        const dy = e.touches[0].clientY - ptr.startY;
        if (dy <= 0) {
          document.body.style.overscrollBehaviorY = "";
          resetPull();
          return;
        }
        if (scrollTop() > 0) {
          document.body.style.overscrollBehaviorY = "";
          resetPull();
          return;
        }
        
        // Disable native overscroll bounce dynamically when pulling down
        if (dy > 0 && document.body.style.overscrollBehaviorY !== "none") {
          document.body.style.overscrollBehaviorY = "none";
        }

        // Removed e.preventDefault() so we don't trap native scroll gestures!
        ptr.dist = Math.min(78, dy * 0.55);
        ptr.ready = dy > 96;
        indicator.textContent = ptr.ready
          ? "Lepas untuk reload"
          : "Tarik untuk reload";
        indicator.style.opacity = String(Math.min(1, dy / 75));
        indicator.style.transform = `translate(-50%,${Math.min(12, ptr.dist - 42)}px)`;
        if (page) {
          page.style.transition = "";
          page.style.transform = `translateY(${ptr.dist}px)`;
        }
      },
      { passive: true }, // Changed to passive:true since we no longer call preventDefault
    );
    const endPull = () => {
      if (!ptr.active) return;
      const shouldReload = ptr.ready;
      resetPull();
      if (shouldReload) {
        ptr.reloading = true;
        indicator.textContent = "Memuat ulang...";
        indicator.style.opacity = "1";
        indicator.style.transform = "translate(-50%,12px)";
        setTimeout(async () => {
          try { await fullSync(); } catch (e) {}
          ptr.reloading = false;
          indicator.style.opacity = "0";
          indicator.style.transform = "translate(-50%,-70px)";
        }, 180);
      }
    };
    document.addEventListener("touchend", endPull, { passive: true });
    document.addEventListener("touchcancel", resetPull, { passive: true });
  }

  // FIX: penjaga pergantian tanggal WIB.
  // Absen dan closing dihitung per dateKey, jadi UI wajib dirender ulang saat hari berganti.
  let APP_DATE_KEY = todayKey();
  let APP_DATE_CHECKING = false;
  async function checkDateChange() {
    if (APP_DATE_CHECKING) return false;
    const nowKey = todayKey();
    if (nowKey === APP_DATE_KEY) return false;
    APP_DATE_CHECKING = true;
    APP_DATE_KEY = nowKey;
    try {
      closeModal();
      state.lastSyncMs = 0;
      clearStaffRealtime();
      if (state.user) {
        toast("Tanggal berganti. Absen & closing diperbarui.");
        await flushExpiredPendingStaffQris();
        await loadStaffData({ silent: true });
      } else {
        render();
      }
    } catch (e) {
      console.warn("date change refresh failed", e);
      render();
    } finally {
      APP_DATE_CHECKING = false;
    }
    return true;
  }
  function setupAutoSync() {
    // Tidak ada lagi refresh besar tiap 60 detik.
    // Realtime kecil yang menjaga transaksi/absen/closing hari ini tetap update.
    setInterval(async () => {
      await checkDateChange();
    }, 60000);
    window.addEventListener("online", () => {
      if (state.user) {
        toast("Online lagi, sync pending dicek");
        flushPending();
        syncPendingStaffQrisFromServer().catch(() => {});
        flushExpiredPendingStaffQris().catch(() => {});
        startStaffRealtime();
      }
    });
    window.addEventListener("focus", async () => {
      const changed = await checkDateChange();
      if (!changed && state.user) {
        syncPendingStaffQrisFromServer().catch(() => {});
        startStaffRealtime();
        if (typeof loadStaffData === 'function') await loadStaffData({ skipFlush: true });
        render();
      }
    });
    document.addEventListener("visibilitychange", async () => {
      if (!document.hidden) {
        const changed = await checkDateChange();
        if (!changed && state.user) {
          startStaffRealtime();
          if (typeof loadStaffData === 'function') await loadStaffData({ skipFlush: true, silent: true });
          if (typeof window.loadAdminTransactions === 'function') await window.loadAdminTransactions();
          render();
        }
      }
    });
  }

  try {
    window.addEventListener("online", () => {
      syncBelanjakuBridgeQueue()
        .then((r) => {
          if (r.sent) toast("Data Belanjaku terkirim");
        })
        .catch(() => {});
    });
    window.addEventListener("focus", () => {
      syncBelanjakuBridgeQueue().catch(() => {});
    });
  } catch (e) {}
  window.openStaffNoteLink = openStaffNoteLink;
  window.login = login;
  window.logout = logout;
  window.toggleTheme = toggleTheme;
  window.openHeaderGuideDetail = openHeaderGuideDetail;
  window.dismissManualBonusNotice = dismissManualBonusNotice;
  window.dismissTargetNotice = dismissTargetNotice;
  window.refresh = refresh;
  window.fullSync = fullSync;
  window.showSyncCenter = showSyncCenter;
  window.hardRefreshApp = hardRefreshApp;
  window.forceUpdateApp = forceUpdateApp;
  window.showForceUpdateConfirm = showForceUpdateConfirm;
  window.retrySync = retrySync;
  window.go = go;
  window.appBack = appBack;
  window.handleAndroidBack = () => {
    try {
      if (document.querySelector(".modal-wrap.show")) {
        closeModal();
        return true;
      }
      if (state.user) {
        return !!appBack({ source: "nativeBack", silentHome: true });
      }
    } catch (e) {}
    return false;
  };
  window.openTx = openTx;
  window.requestFeatureUnlock = requestFeatureUnlock;
    window.submitFeatureUnlockModal = submitFeatureUnlockModal;
  window.openEmptyStock = openEmptyStock;
  window.addEmptyStockVariantRow = addEmptyStockVariantRow;
  window.removeEmptyStockVariantRow = removeEmptyStockVariantRow;
  window.submitEmptyStock = submitEmptyStock;
  window.syncBelanjakuBridgeQueue = syncBelanjakuBridgeQueue;
  window.saveTx = saveTx;
  window.confirmTxPayment = confirmTxPayment;
  window.reopenTxDraft = reopenTxDraft;
  window.cancelTxPaymentChoice = cancelTxPaymentChoice;
  window.delTx = delTx;
  window.closeModal = closeModal;
  window.closeFirstTxParty = closeFirstTxParty;
  window.closeManualBonusParty = closeManualBonusParty;
  window.dismissBonusWithdrawalNotice = dismissBonusWithdrawalNotice;
  window.updateLocation = updateLocation;
  window.clockIn = clockIn;
  window.formatRupiahInput = formatRupiahInput;
  window.printReceiptFromTx = printReceiptFromTx;
  window.printTodayTransactions = printTodayTransactions;
  window.copyReceiptText = copyReceiptText;
  window.shareReceiptText = shareReceiptText;
  window.nativePrintReceiptText = nativePrintReceiptText;
  window.directPrintReceiptText = directPrintReceiptText;
  window.browserPrintReceiptText = browserPrintReceiptText;
  window.addTxProductItem = addTxProductItem;
  window.pickTxProductSuggest = pickTxProductSuggest;
  window.deleteTxProductSuggest = deleteTxProductSuggest;
  window.showTxProductSuggest = showTxProductSuggest;
  window.hideTxProductSuggest = hideTxProductSuggest;
  window.removeTxProductItem = removeTxProductItem;
  window.handleTxProductKey = handleTxProductKey;
  window.updateTxProductAddButton = updateTxProductAddButton;
  window.openTxDetail = openTxDetail;
  window.openStaffQrisModal = openStaffQrisModal;
  window.formatQrisNominalInput = formatQrisNominalInput;
  window.generateStaffQris = generateStaffQris;
  window.cancelStaffQris = cancelStaffQris;
  window.checkStaffQrisManual = checkStaffQrisManual;
  window.finishStaffQris = finishStaffQris;
window.showFastCashierEdcConfirmModal = showFastCashierEdcConfirmModal;
window.confirmFastCashierEdc = confirmFastCashierEdc;
window.cancelFastCashierEdc = cancelFastCashierEdc;
window.showStaffEdcConfirmModal = showStaffEdcConfirmModal;
window.confirmStaffEdc = confirmStaffEdc;
window.cancelStaffEdcConfirm = cancelStaffEdcConfirm;
  window.openTodayQrisHistoryModal = openTodayQrisHistoryModal;
  window.printQrisReceiptManual = printQrisReceiptManual;
  window.printSpecificQrisReceipt = printSpecificQrisReceipt;
  window.isQrisAutoPrintEnabled = isQrisAutoPrintEnabled;
  window.setQrisAutoPrintEnabled = setQrisAutoPrintEnabled;
  statusPill = function () {
    if (isTrialUser()) return `<span class="pill amber">Mode Trial</span>`;
    if (isClosedToday()) return `<span class="pill amber">Sudah closing</span>`;
    if (isRismaSpecialUser())
      return `<span class="pill green">Risma bebas absen</span>`;
    if (isAjiSpecialUser())
      return `<span class="pill green">Aji bebas absen</span>`;
    if (isDaily()) return `<span class="pill blue">Karyawan harian</span>`;
    const a = todayAtt();
    return a
      ? `<span class="pill green">Sudah absen · ${timeID(ms(a))}</span>`
      : `<span class="pill red">Belum absen</span>`;
  };
  setupAutoSync();
  // Pull-to-refresh dimatikan supaya tidak ada read tambahan tanpa sengaja
  // dan supaya tidak mengganggu scroll.
  installPullToReload();

  // === LONG-PRESS DELEGATION: sync header button ===
  // Tap = hardRefreshApp(), Long-press (550ms) = showSyncCenter()
  {
    let _syncLP = null;
    let _syncFired = false;
    const LP_MS = 550;
    const isSyncBtn = (el) => el && el.closest && el.closest(".sync-header-btn");
    document.addEventListener("pointerdown", (e) => {
      const btn = isSyncBtn(e.target);
      if (!btn) return;
      _syncFired = false;
      btn.classList.add("longpressing");
      _syncLP = setTimeout(() => {
        _syncFired = true;
        btn.classList.remove("longpressing");
        showSyncCenter();
      }, LP_MS);
    });
    const cancelLP = (e) => {
      if (_syncLP) { clearTimeout(_syncLP); _syncLP = null; }
      const btn = document.querySelector(".sync-header-btn.longpressing");
      if (btn) btn.classList.remove("longpressing");
    };
    document.addEventListener("pointerup", (e) => {
      cancelLP();
      if (!_syncFired && isSyncBtn(e.target)) {
        e.preventDefault();
        hardRefreshApp();
      }
    });
    document.addEventListener("pointerleave", cancelLP, true);
    document.addEventListener("pointercancel", cancelLP);
    // Prevent default click so tap doesn't fire twice
    document.addEventListener("click", (e) => {
      if (isSyncBtn(e.target)) e.preventDefault();
    });
  }

  boot();
let lastShockTime = 0;
let shockInterval = null;
let shockAudioCtx = null;
let shockOsc = null;
let shockLfo = null;

window.triggerShockUI = function(message) {
  const existing = document.getElementById('shockAlarmModal');
  if (existing) return;
  
  const div = document.createElement('div');
  div.id = 'shockAlarmModal';
  div.innerHTML = `
    <div style="position:fixed; top:0; left:0; right:0; bottom:0; background:red; z-index:9999999; display:flex; flex-direction:column; align-items:center; justify-content:center; animation: shockBlink 0.15s infinite alternate;">
      ${staffSvgIcon("triangle-exclamation", 100, "color:yellow;margin-bottom:30px;filter:drop-shadow(0 5px 15px rgba(0,0,0,0.5));")}
      <h1 style="color:white; font-size:32px; font-weight:900; text-align:center; padding:0 20px; line-height:1.2; text-transform:uppercase; text-shadow: 2px 3px 0 #000, -1px -1px 0 #000; margin-bottom:50px;">${message}</h1>
      <button id="stopShockBtn" style="padding:20px 40px; font-size:22px; font-weight:900; background:black; color:yellow; border:3px solid yellow; border-radius:15px; box-shadow:0 10px 30px rgba(0,0,0,0.8); cursor:pointer;">SAYA MENGERTI</button>
      <style>
        @keyframes shockBlink {
          0% { background-color: #ff0000; transform: scale(1); }
          100% { background-color: #aa0000; transform: scale(1.02); }
        }
      </style>
    </div>
  `;
  document.body.appendChild(div);
  
  // Audio Kejut (Sirine melengking)
  try {
    shockAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    shockOsc = shockAudioCtx.createOscillator();
    const gain = shockAudioCtx.createGain();
    shockOsc.type = 'square';
    shockOsc.frequency.value = 800; // Nada tinggi
    shockLfo = shockAudioCtx.createOscillator();
    shockLfo.type = 'square';
    shockLfo.frequency.value = 5; // Cepat (5 getaran per detik)
    const lfoGain = shockAudioCtx.createGain();
    lfoGain.gain.value = 400;
    shockLfo.connect(lfoGain);
    lfoGain.connect(shockOsc.frequency);
    shockOsc.connect(gain);
    gain.connect(shockAudioCtx.destination);
    shockLfo.start();
    shockOsc.start();
  } catch(e) {}
  
  // Getaran Kejut (Paling kencang dan berkali-kali)
  if (navigator.vibrate) {
    navigator.vibrate([1000, 500, 1000, 500, 2000]);
    shockInterval = setInterval(() => {
      navigator.vibrate([1000, 500, 1000, 500, 2000]);
    }, 5000);
  }
  
  document.getElementById('stopShockBtn').onclick = async () => {
    clearInterval(shockInterval);
    if (navigator.vibrate) navigator.vibrate(0);
    try {
      if(shockOsc) { shockOsc.stop(); shockOsc.disconnect(); }
      if(shockLfo) { shockLfo.stop(); shockLfo.disconnect(); }
      if(shockAudioCtx) { shockAudioCtx.close(); }
    } catch(e) {}
    div.remove();
    try {
      const u = state.user?.username;
      if(u) await setDoc(doc(db, "users", u), { shockAlarm: null }, { merge: true });
    } catch(e) {}
  };
};

// Pasang Listener Real-time untuk Alarm
setTimeout(() => {
  if (!state.user || !state.user.username) return;
  onSnapshot(doc(db, "users", state.user.username), (snap) => {
    if (snap && snap.exists()) {
      const data = snap.data();
      if (data.shockAlarm && data.shockAlarm.active) {
        const t = data.shockAlarm.time || 0;
        // Gunakan timestamp untuk memastikan alarm yang sama tidak ter-trigger ulang
        if (t > lastShockTime) {
          lastShockTime = t;
          triggerShockUI(data.shockAlarm.message || "PERINGATAN! HARAP FOKUS BEKERJA!");
        }
      }
    }
  });
}, 3000); // Tunggu app selesai inisialisasi

// === TELEGRAM BOT NOTIFIKASI BOS (VIA BACKEND EDGE FUNCTION) ===
async function sendTelegramMessage(text) {
  try {
    if (!text || !getStaffSessionToken()) return null;
    try {
      const snapTg = await getDocFromServer(doc(db, 'closings', '__telegram_notify_settings'));
      if (snapTg.exists() && snapTg.data().enabled === false) {
        console.log("Notif Telegram dinonaktifkan dari Admin, skip kirim Telegram.");
        return null;
      }
    } catch (eTg) {}
    const res = await fetch(ROCKY_TELEGRAM_NOTIFY_URL, {
      method: "POST",
      headers: staffAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        text: text,
        parse_mode: "Markdown",
        respectSetting: true,
        saveRecent: true
      })
    });
    const data = await res.json().catch(() => null);
    if (data && data.ok) {
      console.log("Notif Telegram sukses dikirim ke Bos!");
    } else {
      console.warn("Gagal kirim Telegram:", data);
    }
    return data;
  } catch (err) {
    console.warn("Error kirim notif Telegram:", err?.message || err);
    return null;
  }
}

async function kirimNotifTelegramTransaksi(nominal, note, namaKasir) {
  const formatRp = (num) => "Rp " + Number(num).toLocaleString("id-ID");
  const isQris = String(note || "").includes("QRIS Midtrans:");
  const judul = isQris ? "⚡ *PEMBAYARAN QRIS BERHASIL*" : "🛒 *TRANSAKSI BERHASIL*";
  const pesan = `${judul}\n\n` +
    `👤 Kasir: *${namaKasir || "Staff"}*\n` +
    `💰 Nominal: *${formatRp(nominal)}*\n` +
    `📝 Catatan: ${note || "-"}\n\n` +
    `✨ Mantap Bos! Uang sudah masuk.`;
  return await sendTelegramMessage(pesan);
}

async function kirimNotifTelegramKembalianBesok(paramsOrNominal, note, namaKasir, maxAllowed, sisaSetor) {
  let nominal = 0, kasir = "Staff", catatan = "-", totalLaci = 0, sisa = 0;
  let cashFisik = 0, ydNominal = 0, omset = 0, qris = 0, ops = 0, laciMoved = 0;

  if (typeof paramsOrNominal === "object" && paramsOrNominal !== null) {
    nominal = Number(paramsOrNominal.nominal || 0);
    catatan = paramsOrNominal.note || "-";
    kasir = paramsOrNominal.namaKasir || "Staff";
    totalLaci = Number(paramsOrNominal.maxAllowed || 0);
    sisa = Number(paramsOrNominal.sisaSetor || 0);
    cashFisik = Number(paramsOrNominal.cashFisik || 0);
    ydNominal = Number(paramsOrNominal.ydNominal || 0);
    omset = Number(paramsOrNominal.globalFbTotal || 0);
    qris = Number(paramsOrNominal.qrisTotal || 0);
    ops = Number(paramsOrNominal.opsTotal || 0);
    laciMoved = Number(paramsOrNominal.laciMovedTotal || 0);
  } else {
    nominal = Number(paramsOrNominal || 0);
    catatan = note || "-";
    kasir = namaKasir || "Staff";
    totalLaci = Number(maxAllowed || 0);
    sisa = Number(sisaSetor || 0);
    cashFisik = totalLaci;
  }

  const formatRp = (num) => "Rp " + Number(Math.round(num || 0)).toLocaleString("id-ID");
  const d = new Date();
  const tglIndo = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;

  const pesan = `💵 *UANG KEMBALIAN BESOK DISISIHKAN*\n\n` +
    `📅 Tanggal: *${tglIndo}*\n` +
    `👤 Kasir: *${kasir}*\n\n` +
    `👉 *SISA WAJIB DISETOR: ${formatRp(sisa)}*\n` +
    `_(Total uang laci setelah closing: ${formatRp(nominal)})_\n\n` +
    `_Rincian Kasir:_\n` +
    `• Cash fisik hari ini: ${formatRp(cashFisik)}\n` +
    `• Ditambah uang kemarin: ${formatRp(ydNominal)}\n` +
    `• Kembalian (${kasir}): -${formatRp(nominal)}\n` +
    `• *Total uang laci disetor: ${formatRp(sisa)}*\n\n` +
    `_Detail Penjualan Hari Ini:_\n` +
    `• Omset Toko: ${formatRp(omset)}\n` +
    `• Non-Tunai (QRIS/Trf): -${formatRp(qris)}\n` +
    `• Pengeluaran [OPS]: -${formatRp(ops)}` +
    (laciMoved > 0 ? `\n• Pindah Kategori (Uang Laci): -${formatRp(laciMoved)}` : "") +
    (catatan && catatan !== "-" ? `\n• Catatan: ${catatan}` : "");

  return await sendTelegramMessage(pesan);
}

async function kirimNotifTelegramHapusTx(t, deletedByName) {
  const formatRp = (num) => "Rp " + Number(num).toLocaleString("id-ID");
  const pesan = `🗑️ *TRANSAKSI DIHAPUS*\n\n` +
    `👤 Kasir: *${deletedByName || t.name || t.user}*\n\n` +
    `Menghapus Data Penjualan:\n` +
    `💰 Nominal: *${formatRp(t.amount)}*\n` +
    `📝 Catatan: ${t.note || "-"}`;
  return await sendTelegramMessage(pesan);
}

async function kirimNotifWaBos(nominal, note, namaKasir) {
  try {
    kirimNotifTelegramTransaksi(nominal, note, namaKasir);
  } catch (errTg) {
    console.warn("Gagal notif Telegram:", errTg);
  }
  try {
    const snap = await getDocFromServer(doc(db, 'closings', '__wa_notify_settings'));
    if (snap.exists() && snap.data().enabled === false) {
      console.log('Notif WA Transaksi dinonaktifkan dari Admin, skip ngirim WA.');
      return;
    }
  } catch (e) {}
  if (!getStaffSessionToken()) return;
  const formatRp = (num) => 'Rp ' + Number(num).toLocaleString('id-ID');
  const pesan = `*Transaksi Berhasil*\nKasir: ${namaKasir}\nCatatan: ${note || '-'}\nNominal: ${formatRp(nominal)}\n\nMantap Bos! Uang masuk.`;
  try {
    const response = await fetch(ROCKY_WA_NOTIFY_URL, {
      method: 'POST',
      headers: staffAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ target: 'bos', text: pesan, respectSetting: true })
    });
    if (response.ok) console.log('Notif WA sukses dikirim ke Bos!');
  } catch (error) {
    console.error('Gagal kirim notif WA:', error);
  }
}

async function kirimNotifKembalianBesok(paramsOrNominal, note, namaKasir, maxAllowed, sisaSetor) {
  try {
    kirimNotifTelegramKembalianBesok(paramsOrNominal, note, namaKasir, maxAllowed, sisaSetor);
  } catch (errTg) {
    console.warn("Gagal notif Telegram Kembalian:", errTg);
  }
  if (!getStaffSessionToken()) return;

  let nominal = 0, kasir = 'Staff', catatan = '-', totalLaci = 0, sisa = 0;
  let cashFisik = 0, ydNominal = 0, omset = 0, qris = 0, ops = 0, laciMoved = 0;

  if (typeof paramsOrNominal === 'object' && paramsOrNominal !== null) {
    nominal = Number(paramsOrNominal.nominal || 0);
    catatan = paramsOrNominal.note || '-';
    kasir = paramsOrNominal.namaKasir || 'Staff';
    totalLaci = Number(paramsOrNominal.maxAllowed || 0);
    sisa = Number(paramsOrNominal.sisaSetor || 0);
    cashFisik = Number(paramsOrNominal.cashFisik || 0);
    ydNominal = Number(paramsOrNominal.ydNominal || 0);
    omset = Number(paramsOrNominal.globalFbTotal || 0);
    qris = Number(paramsOrNominal.qrisTotal || 0);
    ops = Number(paramsOrNominal.opsTotal || 0);
    laciMoved = Number(paramsOrNominal.laciMovedTotal || 0);
  } else {
    nominal = Number(paramsOrNominal || 0);
    catatan = note || '-';
    kasir = namaKasir || 'Staff';
    totalLaci = Number(maxAllowed || 0);
    sisa = Number(sisaSetor || 0);
    cashFisik = totalLaci;
  }

  const formatRp = (num) => 'Rp ' + Number(Math.round(num || 0)).toLocaleString('id-ID');
  const d = new Date();
  const tglIndo = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

  const pesan = `💵 *LAPORAN UANG LACI & SETORAN*

Tanggal: ${tglIndo}
Kasir: *${kasir}*

👉 *SISA WAJIB DISETOR: ${formatRp(sisa)}*
_(Total uang laci setelah closing: ${formatRp(nominal)})_

_Rincian Kasir:_
• Cash fisik hari ini: ${formatRp(cashFisik)}
• Ditambah uang kemarin: ${formatRp(ydNominal)}
• Kembalian (${kasir}): -${formatRp(nominal)}
• *Total uang laci disetor: ${formatRp(sisa)}*

_Detail Penjualan Hari Ini:_
• Omset Toko: ${formatRp(omset)}
• Non-Tunai (QRIS/Trf): -${formatRp(qris)}
• Pengeluaran [OPS]: -${formatRp(ops)}${laciMoved > 0 ? `\n• Pindah Kategori (Uang Laci): -${formatRp(laciMoved)}` : ''}${catatan && catatan !== '-' ? `\n• Catatan: ${catatan}` : ''}`;

  try {
    const response = await fetch(ROCKY_WA_NOTIFY_URL, {
      method: 'POST',
      headers: staffAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ target: 'bos', text: pesan, respectSetting: false })
    });
    if (response.ok) console.log('Notif Kembalian sukses!');
  } catch (error) {
    console.error('Gagal kirim notif Kembalian WA:', error);
  }
}

async function kirimNotifHapusTxWaBos(t, deletedByName) {
  try {
    kirimNotifTelegramHapusTx(t, deletedByName);
  } catch (errTg) {
    console.warn("Gagal notif Telegram Hapus Tx:", errTg);
  }
  try {
    const snap = await getDocFromServer(doc(db, 'closings', '__wa_notify_settings'));
    if (snap.exists() && snap.data().enabled === false) {
      console.log('Notif WA Transaksi dinonaktifkan dari Admin, skip ngirim WA (hapus trx).');
      return;
    }
  } catch (e) {}
  if (!getStaffSessionToken()) return;
  const formatRp = (num) => 'Rp ' + Number(num).toLocaleString('id-ID');
  const pesan = `🗑️ *TRANSAKSI DIHAPUS*\n\nKasir: ${deletedByName || t.name || t.user}\n\nMenghapus Data Penjualan:\nNominal: *${formatRp(t.amount)}*\nCatatan: ${t.note || '-'}`;
  try {
    const response = await fetch(ROCKY_WA_NOTIFY_URL, {
      method: 'POST',
      headers: staffAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ target: 'bos', text: pesan, respectSetting: true })
    });
    if (response.ok) console.log('Notif Hapus Tx sukses!');
  } catch (error) {
    console.error('Gagal kirim notif Hapus Tx WA:', error);
  }
}

// ============================================================================
// FITUR PEMBAYARAN QRIS MIDTRANS REALTIME (KASIR STAF)
// ============================================================================
const ACTIVE_QRIS_KEY = "rocky_active_qris_session_v1";
let qrisPollingTimer = null;
let qrisCountdownTimer = null;
let currentQrisOrderId = null;
const processedQrisOrders = new Set();
let currentQrisAmount = 0;
let currentQrisNote = "";
let currentQrisFromFastCashier = false;

function saveActiveQrisSession(session) {
  try {
    localStorage.setItem(ACTIVE_QRIS_KEY, JSON.stringify(session));
  } catch (e) {}
}

function getActiveQrisSession() {
  try {
    const raw = localStorage.getItem(ACTIVE_QRIS_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !s.orderId || !s.expiresAtMs) return null;
    if (Date.now() >= Number(s.expiresAtMs)) {
      clearActiveQrisSession();
      return null;
    }
    return s;
  } catch (e) {
    return null;
  }
}

function clearActiveQrisSession() {
  try {
    localStorage.removeItem(ACTIVE_QRIS_KEY);
  } catch (e) {}
  stopQrisCountdown();
}

let qrisDexBroadcastChannel = null;
function getQrisDexBroadcastChannel() {
  if (!qrisDexBroadcastChannel && typeof supabase !== "undefined" && typeof supabase.channel === "function") {
    try {
      qrisDexBroadcastChannel = supabase.channel("rocky_qris_display");
      qrisDexBroadcastChannel.subscribe((st) => {
        console.log("[QRIS Display Broadcast]", st);
      });
    } catch (e) {
      console.warn("Init qrisDexBroadcastChannel error:", e);
    }
  }
  return qrisDexBroadcastChannel;
}

function broadcastQrisSuccessToDexDisplay(payload) {
  try {
    const ch = getQrisDexBroadcastChannel();
    if (ch) {
      ch.send({
        type: "broadcast",
        event: "qris_payment_success",
        payload: {
          ...payload,
          timestamp: Date.now()
        }
      });
      console.log("[QRIS] Broadcast sukses dikirim ke DeX Display:", payload);
    }
  } catch (err) {
    console.warn("Gagal broadcast QRIS ke DeX Display:", err);
  }
}

function openStaffQrisModal() {
  if (!state.user) return toast("Silakan login terlebih dahulu");
  if (!hasStaffQrisAccess()) {
    return toast(hasRamadhanAccess() ? "Mode Ramadhan hanya menggunakan Tunai / EDC (QRIS dinonaktifkan)." : "Anda tidak memiliki akses ke fitur QRIS.");
  }
  if (!canTx()) return toast(txBlockedMessage());

  // Cek apakah ada pembayaran QRIS aktif yang belum selesai (< 5 menit)
  const activeSession = getActiveQrisSession();
  if (activeSession && Date.now() < activeSession.expiresAtMs) {
    currentQrisOrderId = activeSession.orderId;
    currentQrisAmount = activeSession.amount;
    currentQrisNote = activeSession.note;
    currentQrisFromFastCashier = Boolean(activeSession.fromFastCashier);
    renderStaffQrisBarcodeScreen(
      activeSession.qrImgOrString,
      activeSession.orderId,
      activeSession.amount,
      activeSession.note,
      activeSession.expiresAtMs
    );
    startQrisPolling(
      activeSession.orderId,
      activeSession.amount,
      activeSession.note,
      activeSession.kasirName
    );
    return;
  }



  // Buka formulir modal persis seperti foto 1 (murni membaca dari input modal QRIS)
  stopQrisPolling();
  stopQrisCountdown();
  currentQrisOrderId = null;
  currentQrisAmount = 0;
  currentQrisNote = "";

  // Reset kalkulator ke 0 agar bersih
  fastCashierNominal = 0;
  try { if (typeof updateFastCashierDisplay === "function") updateFastCashierDisplay(); } catch (_) {}

  const title = "Pembayaran QRIS Rocky Hijab";
  const body = `
    <div class="qris-modal-container">
      <div style="text-align:center;">
        <div class="qris-badge-top">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
          ROCKY HIJAB QRIS REALTIME
        </div>
      </div>

      <div class="field" style="margin-bottom:16px;">
        <label style="font-size:12.5px;font-weight:700;margin-bottom:6px;display:block;color:var(--muted);text-align:center;">Nominal Pembayaran</label>
        <input id="qrisNominalInput" class="tx-amount-input" type="tel" inputmode="numeric" placeholder="Rp 0" oninput="formatQrisNominalInput(this)" style="text-align:center;font-size:32px;font-weight:900;height:60px;border-radius:18px;border:2.5px solid #0284c7;color:#0284c7;background:rgba(2,132,199,0.03);" autofocus />
      </div>

      <div class="field" style="margin-bottom:14px;">
        <label style="font-size:12px;font-weight:700;margin-bottom:5px;display:block;">Keterangan / Catatan (Opsional)</label>
        <input id="qrisNoteInput" type="text" placeholder="Contoh: Kerudung Bella Square" style="font-size:13px;border-radius:12px;" />
      </div>

      <label style="display:flex;align-items:center;gap:9px;margin-bottom:16px;cursor:pointer;font-size:12px;color:var(--text);font-weight:600;background:var(--bg);padding:9px 12px;border-radius:12px;border:1px solid var(--line);outline:none!important;box-shadow:none!important;-webkit-tap-highlight-color:transparent;">
        <input type="checkbox" id="qrisAutoPrintCheck" ${isQrisAutoPrintEnabled() ? "checked" : ""} onchange="setQrisAutoPrintEnabled(this.checked)" style="width:16px;height:16px;accent-color:#0284c7;cursor:pointer;outline:none!important;box-shadow:none!important;-webkit-tap-highlight-color:transparent;">
        <span>Auto-cetak struk (otomatis jika Bluetooth aktif)</span>
      </label>

      <button id="btnGenerateQris" type="button" class="btn primary" style="width:100%;height:46px;font-size:14px;font-weight:800;border-radius:14px;background:#0284c7;display:flex;align-items:center;justify-content:center;gap:8px;" onclick="generateStaffQris()">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M7 7h.01M18 7h.01M7 18h.01M14 14h3v3h-3zM17 17h3v3h-3z"/></svg>
        Tampilkan Barcode QRIS
      </button>

      <button type="button" class="btn secondary" style="width:100%;height:40px;font-size:12.5px;font-weight:700;border-radius:12px;margin-top:10px;display:flex;align-items:center;justify-content:center;gap:6px;" onclick="openTodayQrisHistoryModal()">
        Riwayat QRIS Hari Ini
      </button>
    </div>
  `;
  modal(title, body, "", "tx-modal qris-modal");
  setTimeout(() => {
    const el = $("qrisNominalInput");
    if (el) {
      el.focus();
      el.select?.();
    }
  }, 50);
}

function formatQrisNominalInput(el) {
  const digits = onlyDigits(el.value);
  currentQrisAmount = Number(digits || 0);
  el.value = digits ? "Rp " + rp(Number(digits)) : "";
}

async function generateStaffQris() {
  const input = $("qrisNominalInput");
  if (input) {
    const digits = onlyDigits(input.value);
    currentQrisAmount = Number(digits || 0);
  }
  if (currentQrisAmount <= 0) {
    return toast("Silakan masukkan nominal pembayaran terlebih dahulu!");
  }
  currentQrisFromFastCashier = Boolean(state.user?.fastCashierAccess === true);
  const noteInput = $("qrisNoteInput");
  currentQrisNote = noteInput ? noteInput.value.trim() : "";
  const kasirUsername = String(state.user?.username || "staff").toLowerCase().replace(/[^a-z0-9]/g, "");
  const kasirName = state.user?.name || kasirUsername;
  const orderId = `QR-${kasirUsername}-${Date.now()}`;
  currentQrisOrderId = orderId;

  const loadingBody = `
    <div style="text-align:center;padding:30px 10px;">
      <div class="spin" style="margin:0 auto 16px;width:40px;height:40px;border-width:4px;"></div>
      <div style="font-size:15px;font-weight:800;color:var(--text);margin-bottom:6px;">Menyiapkan Barcode...</div>
      <div style="font-size:12px;color:var(--muted);">Sedang membuat barcode QRIS Rp ${rp(currentQrisAmount)}</div>
    </div>
  `;
  modal("Membuat Barcode QRIS", loadingBody, "", "tx-modal qris-modal");

  try {
    const backendUrl = "https://myxrvipyodadnldtomzs.supabase.co/functions/v1/clever-responder";
    const res = await fetch(backendUrl, {
      method: "POST",
      headers: staffAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        action: "create_qris",
        amount: currentQrisAmount,
        cashier: kasirUsername,
        order_id: orderId
      })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "Gagal membuat barcode QRIS");
    }

    const now = Date.now();
    const expiresAtMs = now + 5 * 60 * 1000; // Simpan sesi aktif selama 5 menit
    const sessionData = {
      orderId,
      amount: currentQrisAmount,
      note: currentQrisNote,
      qrImgOrString: data.qr_image_url || data.qr_string,
      kasirUsername,
      kasirName,
      fromFastCashier: Boolean(state.user?.fastCashierAccess === true),
      createdAtMs: now,
      expiresAtMs,
    };
    saveActiveQrisSession(sessionData);

    renderStaffQrisBarcodeScreen(
      sessionData.qrImgOrString,
      orderId,
      currentQrisAmount,
      currentQrisNote,
      expiresAtMs
    );
    startQrisPolling(orderId, currentQrisAmount, currentQrisNote, kasirName);
  } catch (err) {
    console.error("QRIS Error:", err);
    toast("Gagal buat QRIS: " + (err.message || err));
    openStaffQrisModal();
  }
}

function renderStaffQrisBarcodeScreen(qrImgOrString, orderId, amount, note, expiresAtMs) {
  const qrUrl = String(qrImgOrString).startsWith("http")
    ? qrImgOrString
    : `https://api.qrserver.com/v1/create-qr-code/?size=500x500&margin=15&format=png&data=${encodeURIComponent(qrImgOrString)}`;

  const title = "Scan Barcode QRIS";
  const body = `
    <div class="qris-modal-container qris-barcode-view">
      <div class="qris-barcode-header">
        <div class="qris-total-label">Total Tagihan</div>
        <div class="qris-total-amount">Rp ${rp(amount)}</div>
        <div class="qris-order-meta">
          <span class="qris-order-label">Order ID: <span class="qris-order-code">${esc(orderId)}</span></span>
          <span id="qrisCountdownPill" class="qris-countdown-pill">⏱️ 05:00</span>
        </div>
      </div>

      <div class="qris-qr-card">
        <div class="qris-qr-header">
          <div class="qris-qr-brand">QRIS</div>
          <div class="qris-qr-subbrand">PEMBAYARAN DIGITAL</div>
        </div>
        <img src="${qrUrl}" alt="Barcode QRIS" class="qris-qr-img" />
        <div class="qris-qr-footer">
          Rocky Hijab • QRIS Realtime
        </div>
      </div>

      <div class="qris-status-box">
        <span class="qris-pulse-dot"></span>
        <span>Menunggu pembayaran customer...</span>
      </div>

      <div class="qris-disclaimer">
        Customer dapat scan barcode di atas menggunakan BCA, GoPay, ShopeePay, Dana, OVO, Livin, atau Bank lainnya.
      </div>

      <div class="qris-action-row">
        <button type="button" class="btn secondary qris-btn-action" onclick="cancelStaffQris()">
          Batalkan
        </button>
        <button type="button" class="btn primary qris-btn-action qris-btn-check" onclick="checkStaffQrisManual()">
          Cek Status
        </button>
      </div>
    </div>
  `;
  modal(title, body, "", "tx-modal qris-modal");

  if (expiresAtMs) {
    startQrisCountdown(expiresAtMs);
  }
}

function startQrisCountdown(expiresAtMs) {
  stopQrisCountdown();
  const update = () => {
    const pill = $("qrisCountdownPill");
    const remaining = Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000));
    const m = String(Math.floor(remaining / 60)).padStart(2, "0");
    const s = String(remaining % 60).padStart(2, "0");
    if (pill) {
      pill.textContent = `⏱️ ${m}:${s}`;
    }
    if (remaining <= 0) {
      stopQrisCountdown();
      stopQrisPolling();
      clearActiveQrisSession();
      if (pill) {
        pill.textContent = "⏱️ Kedaluwarsa";
        pill.style.color = "#ef4444";
        pill.style.borderColor = "rgba(239,68,68,0.3)";
        pill.style.background = "rgba(239,68,68,0.1)";
      }
      toast("Waktu pembayaran QRIS (5 menit) telah habis.");
    }
  };
  update();
  qrisCountdownTimer = setInterval(update, 1000);
}

function stopQrisCountdown() {
  if (qrisCountdownTimer) {
    clearInterval(qrisCountdownTimer);
    qrisCountdownTimer = null;
  }
}

function startQrisPolling(orderId, amount, note, kasirName) {
  stopQrisPolling();
  let pollCount = 0;
  const maxPolls = 150; // ~5 menit

  qrisPollingTimer = setInterval(async () => {
    pollCount++;
    if (pollCount > maxPolls) {
      stopQrisPolling();
      stopQrisCountdown();
      clearActiveQrisSession();
      toast("Waktu tunggu pembayaran QRIS habis. Silakan buat ulang jika diperlukan.");
      return;
    }

    try {
      const backendUrl = "https://myxrvipyodadnldtomzs.supabase.co/functions/v1/clever-responder";
      const res = await fetch(backendUrl, {
        method: "POST",
        headers: staffAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          action: "check_qris",
          order_id: orderId
        })
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        const st = String(data.status || "").toLowerCase();
        if (st === "settlement" || st === "capture") {
          stopQrisPolling();
          stopQrisCountdown();
          clearActiveQrisSession();
          await onQrisPaymentSuccess(orderId, amount, note, kasirName);
        } else if (["cancel", "deny", "expire"].includes(st)) {
          stopQrisPolling();
          stopQrisCountdown();
          clearActiveQrisSession();
          toast("Status QRIS: " + (st === "expire" ? "Kedaluwarsa" : "Dibatalkan"));
          closeModal();
        }
      }
    } catch (e) {
      console.warn("Poll QRIS error:", e);
    }
  }, 2500);
}

function stopQrisPolling() {
  if (qrisPollingTimer) {
    clearInterval(qrisPollingTimer);
    qrisPollingTimer = null;
  }
}

function cancelStaffQris() {
  const wasPostQrisTxId = pendingDigitalQrisJob?.txId || getActiveQrisSession()?.digitalJob?.txId || "";
  pendingDigitalQrisJob = null;
  clearActiveQrisSession();
  stopQrisPolling();
  stopQrisCountdown();
  currentQrisOrderId = null;
  currentQrisAmount = 0;
  currentQrisNote = "";
  closeModal(true);
  if (wasPostQrisTxId) {
    toast("QRIS ditutup. Produk sudah terkirim — tagih QRIS atau Ganti Tunai lewat riwayat transaksi!");
  } else {
    toast("Pembayaran QRIS dibatalkan.");
  }
}

async function checkStaffQrisManual() {
  const activeSession = getActiveQrisSession();
  const orderId = currentQrisOrderId || activeSession?.orderId;
  const amount = currentQrisAmount || activeSession?.amount;
  const note = currentQrisNote || activeSession?.note;
  if (activeSession && typeof activeSession.fromFastCashier === "boolean") {
    currentQrisFromFastCashier = activeSession.fromFastCashier;
  }
  if (!orderId) return;
  toast("Memeriksa status pembayaran...");
  try {
    const backendUrl = "https://myxrvipyodadnldtomzs.supabase.co/functions/v1/clever-responder";
    const res = await fetch(backendUrl, {
      method: "POST",
      headers: staffAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        action: "check_qris",
        order_id: orderId
      })
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      const st = String(data.status || "").toLowerCase();
      if (st === "settlement" || st === "capture") {
        stopQrisPolling();
        stopQrisCountdown();
        clearActiveQrisSession();
        const kasirUsername = String(state.user?.username || "staff");
        const kasirName = state.user?.name || kasirUsername;
        await onQrisPaymentSuccess(orderId, amount, note, kasirName);
      } else {
        toast("Status: Menunggu Pembayaran (" + (data.status || "pending") + ")");
      }
    } else {
      toast("Gagal cek status: " + (data.error || "Coba lagi"));
    }
  } catch (e) {
    toast("Koneksi gagal: " + (e.message || e));
  }
}

let lastQrisPaymentData = null;

function receiptTextForQrisPayment({ orderId, amount, note, kasirName, timeStr }) {
  const s = receiptSettings();
  const tanggal = `${dateID(todayKey())} ${timeStr || timeID(Date.now())}`;
  const kasir = kasirName || state.user?.name || state.user?.username || "-";
  const nominal = Number(amount || 0);
  const sep = "-".repeat(32);
  const orderLine = orderId ? `${receiptSummaryLine("Order ID", String(orderId).slice(-20))}\n` : "";
  const noteLines = note
    ? `Keterangan:\n${receiptProductNumbered(note)}\n\n`
    : "";

  return `${receiptHeaderLines(s)}
${sep}
      BUKTI PEMBAYARAN QRIS
${sep}
${receiptLabel(s.dateLabel)} ${tanggal}
${receiptLabel(s.cashierLabel)} ${kasir}
${receiptSummaryLine("Metode", "QRIS")}
${receiptSummaryLine("Status", "LUNAS")}
${orderLine}${sep}
${noteLines}${receiptSummaryLine("TOTAL", `Rp ${rp(nominal)}`)}
${sep}
${receiptFooterLines(s)}${receiptBottomFeed(s)}
`;
}

const printedQrisOrderIds = new Set();

function isQrisAutoPrintEnabled() {
  const saved = localStorage.getItem("rocky_staff_qris_autoprint_v2");
  if (saved !== null) return saved === "true";
  return false;
}

function setQrisAutoPrintEnabled(val) {
  localStorage.setItem("rocky_staff_qris_autoprint_v2", val ? "true" : "false");
}

function tryAutoPrintQrisSilent(receiptText, printKey = "") {
  try {
    if (!isQrisAutoPrintEnabled()) return false;
    const text = String(receiptText || "").trim();
    if (!text) return false;
    const keyId = String(printKey || "").trim();
    if (keyId && printedQrisOrderIds.has(keyId)) return false;
    if (!window.Android) return false;

    if (typeof window.Android.printReceiptAuto === "function") {
      const ok = Boolean(window.Android.printReceiptAuto(text));
      if (ok && keyId) {
        printedQrisOrderIds.add(keyId);
        if (printedQrisOrderIds.size > 200) {
          const first = printedQrisOrderIds.values().next().value;
          printedQrisOrderIds.delete(first);
        }
      }
      return ok;
    }

    // Fallback aman untuk APK lama (belum punya printReceiptAuto): jangan panggil printReceipt jika tidak ada cek Bluetooth siap
    if (typeof window.Android.isPrinterReady === "function" && window.Android.isPrinterReady() && typeof window.Android.printReceipt === "function") {
      if (keyId) printedQrisOrderIds.add(keyId);
      window.Android.printReceipt(text);
      return true;
    }
    console.log("Auto-print QRIS dilewati: update APK Staff ke v1.25 untuk cek Bluetooth tanpa popup.");
    return false;
  } catch (errSilent) {
    console.warn("Auto-print QRIS dilewati:", errSilent);
    return false;
  }
}

function isBluetoothPrinterReadySafe() {
  if (!window.Android) return false;
  const checks = [
    "isPrinterConnected",
    "isBluetoothConnected",
    "isBluetoothEnabled",
    "isBluetoothOn",
    "isBluetoothReady",
    "canPrint",
    "checkBluetooth"
  ];
  for (const fn of checks) {
    if (typeof window.Android[fn] === "function") {
      try {
        const res = window.Android[fn]();
        if (res === false || res === 0 || res === "false") return false;
      } catch (e) {
        return false;
      }
    }
  }
  return true;
}

function printQrisReceiptManual() {
  if (!lastQrisPaymentData) return toast("Data pembayaran tidak ditemukan");
  const receiptText = receiptTextForQrisPayment(lastQrisPaymentData);
  if (window.Android && typeof window.Android.printReceipt === "function") {
    directPrintReceiptText(receiptText, "Struk QRIS");
    toast("Mencetak struk ke printer bluetooth...");
  } else {
    openReceiptPreview(receiptText, "Struk Pembayaran QRIS");
  }
}

async function printSpecificQrisReceipt(orderId) {
  if (!orderId) return;
  try {
    const { data, error } = await supabase
      .from("qris_payments")
      .select("*")
      .eq("order_id", orderId)
      .maybeSingle();

    if (error || !data) throw new Error("Data transaksi tidak ditemukan");

    let timeStr = "-";
    if (data.created_at) {
      try {
        const dt = new Date(data.created_at);
        timeStr = `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")} WIB`;
      } catch (e) {}
    }

    const receiptText = receiptTextForQrisPayment({
      orderId: data.order_id,
      amount: data.amount,
      note: data.note,
      kasirName: data.cashier_name || data.cashier_username,
      timeStr
    });

    if (window.Android && typeof window.Android.printReceipt === "function") {
      directPrintReceiptText(receiptText, "Struk QRIS • " + data.order_id);
      toast("Mencetak struk ke printer bluetooth...");
    } else {
      openReceiptPreview(receiptText, "Struk QRIS • " + data.order_id);
    }
  } catch (err) {
    toast("Gagal cetak: " + (err.message || err));
  }
}

async function onQrisPaymentSuccess(orderId, amount, note, kasirName) {
  if (!orderId || processedQrisOrders.has(orderId)) return;
  processedQrisOrders.add(orderId);

  const activeSessionSnap = getActiveQrisSession();
  const digitalJob = (pendingDigitalQrisJob && pendingDigitalQrisJob.orderId === orderId)
    ? { ...pendingDigitalQrisJob }
    : ((activeSessionSnap?.digitalJob && activeSessionSnap.digitalJob.orderId === orderId) ? { ...activeSessionSnap.digitalJob } : null);
  if (digitalJob) pendingDigitalQrisJob = null;

  const wasFromFastCashier = Boolean(
    !digitalJob && (currentQrisFromFastCashier || (note && note.includes("Penjualan Cepat"))),
  );
  clearActiveQrisSession();
  stopQrisPolling();
  stopQrisCountdown();
  currentQrisOrderId = null;
  currentQrisAmount = 0;
  currentQrisNote = "";
  currentQrisFromFastCashier = false;
  playSuccessSound();

  const kasirUsername = String(state.user?.username || "staff").toLowerCase();

  // Jika pembayaran dari PPOB / ZidStore: jangan buat pending QRIS/saveTx biasa (diproses langsung ke PPOB/ZidStore di bawah)
  if (!digitalJob) {
    if (wasFromFastCashier) {
      fastCashierNominal = 0;
      try { updateFastCashierDisplay(); } catch (e) {}
      try {
        await saveTx(false, "qris_transfer", {
          amount: Number(amount || 0),
          note: "Transaksi",
          paymentMethod: "qris_transfer",
          paymentChannel: "qris_barcode",
          paymentLabel: "QRIS Barcode",
          qrisOrderId: orderId,
          fromFastCashierQris: true,
          skipPendingQrisCheck: true,
        });
      } catch (errTx) {
        console.warn("Gagal simpan transaksi utama QRIS:", errTx);
      }
    } else {
      await addPendingStaffQris({
        orderId,
        amount: Number(amount || 0),
        note: note || "",
        kasirUsername,
        kasirName: kasirName || state.user?.name || kasirUsername,
        createdAtMs: Date.now(),
        dateKey: todayKey(),
      });
    }
  }
  try {
    await supabase.from("qris_payments").upsert({
      order_id: orderId,
      amount: Number(amount || 0),
      cashier_username: kasirUsername,
      cashier_name: kasirName || state.user?.name || kasirUsername,
      note: note || "",
      status: "settlement",
      payment_type: "qris",
      date_key: todayKey(),
      created_at: new Date().toISOString()
    }, { onConflict: "order_id" });
  } catch (errSave) {
    console.warn("Gagal simpan ke qris_payments dari app:", errSave);
  }

  // Pastikan setiap pembayaran QRIS barcode berhasil mengirim 1 notifikasi FCM ke Admin Only
  if (!notifiedQrisOrderIds.has(orderId) && !isTrialRecord(state.user)) {
    notifiedQrisOrderIds.add(orderId);
    notifyAdminQrisPaymentSuccess({
      orderId,
      amount,
      note,
      kasirName,
      kasirUsername,
    });
  }

  // Notifikasi WA ke Bos
  try {
    kirimNotifWaBos(amount, (note ? note + " • " : "") + "QRIS Midtrans: " + orderId, kasirName);
  } catch (err) {
    console.warn("Gagal notif WA Bos dari client:", err);
  }

  // Waktu sukses
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`;
  lastQrisPaymentData = { orderId, amount, note, kasirName, timeStr };

  // Broadcast ke Layar DeX Display (Realtime)
  broadcastQrisSuccessToDexDisplay({
    orderId,
    amount: Number(amount || 0),
    note: note || "",
    cashierName: kasirName || state.user?.name || "Kasir",
    timeStr
  });

  if (digitalJob) {
    if (digitalJob.txId) {
      await settlePostSuccessDigitalPayment(digitalJob.txId, {
        qrisOrderId: orderId,
        paymentMethod: "qris_transfer",
        paymentChannel: "qris_barcode",
        paymentLabel: "QRIS Barcode",
        isNonCashPayment: true,
        paymentCashOutType: "qris",
        skipWaNotif: true,
      });
      return;
    }
    toast("✓ QRIS Lunas! Memproses order ke server...");
    const qrisPayOpt = {
      paymentMethod: "qris_transfer",
      paymentChannel: "qris_barcode",
      paymentLabel: "QRIS Barcode",
      isNonCashPayment: true,
      qrisOrderId: orderId,
      paymentCashOutType: "qris",
    };
    if (digitalJob.provider === "zidstore") {
      await processZidStoreTransaction(digitalJob.code, digitalJob.kind, digitalJob.sellPrice, digitalJob.openQty || 0, qrisPayOpt);
    } else {
      await processPpobTransaction(digitalJob.sku, digitalJob.sellPrice, false, qrisPayOpt);
    }
    return;
  }

  // Otomatis cetak ke printer bluetooth tanpa popup (hanya jika Bluetooth HP staff aktif & printer sudah di-pairing)
  try {
    const qrisReceiptText = receiptTextForQrisPayment(lastQrisPaymentData);
    setTimeout(() => {
      tryAutoPrintQrisSilent(qrisReceiptText, orderId);
    }, 350);
  } catch (errPrint) {
    console.warn("Auto-print QRIS dilewati:", errPrint);
  }

  // Render Layar Sukses
  const title = "Pembayaran Berhasil!";
  const body = `
    <div class="qris-modal-container qris-success-box">
      <div class="qris-success-icon">
        <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      </div>

      <div class="qris-success-title">PEMBAYARAN QRIS BERHASIL</div>

      <div class="qris-success-amount">
        Rp ${rp(amount)}
      </div>

      <div class="qris-receipt-box">
        <div class="qris-receipt-row">
          <span class="label">Status</span>
          <span class="val" style="color:#10b981;">LUNAS</span>
        </div>
        <div class="qris-receipt-row">
          <span class="label">Waktu</span>
          <span class="val">${timeStr}</span>
        </div>
        <div class="qris-receipt-row">
          <span class="label">Kasir</span>
          <span class="val">${esc(kasirName)}</span>
        </div>
        <div class="qris-receipt-row">
          <span class="label">Catatan</span>
          <span class="val">${esc(note || "-")}</span>
        </div>
        <div class="qris-receipt-row">
          <span class="label">Order ID</span>
          <span class="val" style="font-size:10.5px;font-family:monospace;">${esc(orderId)}</span>
        </div>
      </div>

      <div class="qris-wa-badge">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
          <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-5.46-4.45-9.91-9.91-9.91zm5.78 13.99c-.24.68-1.39 1.26-1.92 1.34-.51.08-1.16.11-3.37-.8-2.26-.93-3.7-3.23-3.81-3.38-.11-.15-.91-1.21-.91-2.31s.57-1.64.78-1.86c.21-.22.46-.27.61-.27.15 0 .31 0 .44.01.14.01.32-.05.5.38.19.46.65 1.58.71 1.7.06.12.1.26.02.42-.08.16-.12.26-.24.4-.12.14-.25.31-.36.42-.12.12-.25.25-.11.49.14.24.62 1.02 1.33 1.65.91.81 1.68 1.06 1.92 1.18.24.12.38.1.52-.06.14-.16.6-.7.76-.94.16-.24.32-.2.54-.12.22.08 1.39.66 1.63.78.24.12.4.18.46.28.06.1.06.58-.18 1.26z"/>
        </svg>
        <span>Notifikasi pembayaran telah terkirim ke WhatsApp</span>
      </div>

      <div class="qris-action-row">
        <button type="button" class="btn secondary qris-btn-action" style="border:1.5px solid #0284c7;color:#0284c7;height:40px;" onclick="printQrisReceiptManual()">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
          Cetak Struk
        </button>
        <button type="button" class="btn primary qris-btn-action" style="background:#10b981;height:40px;" onclick="finishStaffQris()">Selesai</button>
      </div>
    </div>
  `;
  modal(title, body, "", "tx-modal qris-modal");
}

function finishStaffQris() {
  closeModal(true);
}

async function openTodayQrisHistoryModal() {
  const title = "Riwayat QRIS Hari Ini";
  const loadingBody = `
    <div style="text-align:center;padding:30px 10px;">
      <div class="spin" style="margin:0 auto 14px;width:36px;height:36px;border-width:3px;"></div>
      <div style="font-size:13px;font-weight:700;color:var(--muted);">Memuat riwayat QRIS hari ini...</div>
    </div>
  `;
  modal(title, loadingBody, "", "tx-modal qris-modal");

  try {
    const today = todayKey();
    const { data, error } = await supabase
      .from("qris_payments")
      .select("*")
      .eq("date_key", today)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const list = data || [];
    let totalAmount = 0;
    list.forEach((item) => {
      totalAmount += Number(item.amount || 0);
    });

    const todayDateObj = new Date();
    const dateFormatted = todayDateObj.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric"
    });

    let itemsHtml = "";
    if (list.length === 0) {
      itemsHtml = `
        <div style="text-align:center;padding:26px 10px;color:var(--muted);background:var(--bg);border-radius:14px;border:1.5px dashed var(--line);margin-bottom:14px;">
          <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" style="margin:0 auto 8px;opacity:0.45;display:block;"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          <div style="font-size:13px;font-weight:700;color:var(--text);">Belum Ada Pembayaran QRIS Hari Ini</div>
          <div style="font-size:11.5px;margin-top:4px;">Setiap pembayaran QRIS yang berhasil lunas akan otomatis tercatat di sini.</div>
        </div>
      `;
    } else {
      itemsHtml = `<div class="qris-history-list">`;
      list.forEach((item) => {
        let timeStr = "-";
        if (item.created_at) {
          try {
            const dt = new Date(item.created_at);
            timeStr = `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")} WIB`;
          } catch (e) {}
        }
        const kasir = item.cashier_name || item.cashier_username || "Staff";
        const note = item.note ? ` • ${esc(item.note)}` : "";
        itemsHtml += `
          <div class="qris-history-item">
            <div class="qris-history-item-head">
              <span class="qris-history-item-time">🕒 ${timeStr}</span>
              <div style="display:flex;align-items:center;gap:6px;">
                <button type="button" style="padding:2px 8px;font-size:10.5px;font-weight:800;border-radius:6px;background:rgba(2,132,199,0.1);color:#0284c7;border:1px solid rgba(2,132,199,0.25);cursor:pointer;display:inline-flex;align-items:center;gap:3px;" onclick="printSpecificQrisReceipt('${esc(item.order_id)}')">
                  🖨️ Cetak
                </button>
                <span class="qris-history-item-badge">✓ LUNAS</span>
              </div>
            </div>
            <div class="qris-history-item-amount">Rp ${rp(item.amount)}</div>
            <div class="qris-history-item-meta">
              <span>Kasir: <strong>${esc(kasir)}</strong>${note}</span>
              <span style="font-family:monospace;font-size:10px;opacity:0.8;">${esc(item.order_id || "")}</span>
            </div>
          </div>
        `;
      });
      itemsHtml += `</div>`;
    }

    const body = `
      <div class="qris-modal-container">
        <div style="text-align:center;margin-bottom:12px;">
          <div style="font-size:12px;font-weight:700;color:var(--muted);">${dateFormatted}</div>
        </div>

        <div class="qris-history-summary">
          <div>
            <div class="sum-label">Total Masuk QRIS</div>
            <div class="sum-total">Rp ${rp(totalAmount)}</div>
          </div>
          <div class="sum-count">${list.length} Transaksi</div>
        </div>

        ${itemsHtml}

        <div style="display:flex;gap:8px;margin-top:6px;">
          <button type="button" class="btn secondary" style="flex:1;height:42px;font-size:12.5px;font-weight:700;border-radius:12px;" onclick="openStaffQrisModal()">
            ← Buat QRIS Baru
          </button>
          <button type="button" class="btn primary" style="flex:1;height:42px;font-size:12.5px;font-weight:800;border-radius:12px;background:#0284c7;" onclick="openTodayQrisHistoryModal()">
            Segarkan
          </button>
        </div>
      </div>
    `;
    modal(title, body, "", "tx-modal qris-modal");
  } catch (err) {
    console.error("Gagal load qris_payments:", err);
    toast("Gagal memuat data QRIS: " + (err.message || err));
    openStaffQrisModal();
  }
}

// Pre-inisialisasi channel broadcast DeX Display saat modul siap
try {
  setTimeout(() => {
    getQrisDexBroadcastChannel();
  }, 1000);
} catch (e) {}






// ==========================================
// FITUR AKSES CEPAT SAAT TOKO RAMAI
// (Khusus Staf yang Diberi Akses oleh Admin)
// ==========================================
let fastCashierNominal = 0;
let fastCashierSubmitting = false;

const RAMADHAN_AUTO_000_KEY = "rocky_ramadhan_auto_000_v1";
let ramadhanAuto000Enabled = false;
try {
  ramadhanAuto000Enabled = localStorage.getItem(RAMADHAN_AUTO_000_KEY) === "1";
} catch {}

function isRamadhanCashierScreen() {
  if (state.page === "ramadhan_cashier") return true;
  if (typeof hasRamadhanAccess === "function" && hasRamadhanAccess()) {
    return !["history", "unlock", "ppob_hub", "ppob", "zidstore", "instant_order"].includes(state.page);
  }
  return false;
}

function isRamadhanAutoThousandsMode() {
  return isRamadhanCashierScreen() && ramadhanAuto000Enabled === true;
}

function toggleRamadhanAutoThousands() {
  if (!isRamadhanCashierScreen()) return;
  const willEnable = !ramadhanAuto000Enabled;
  openRamadhanPinModal({
    title: willEnable ? "Aktifkan Auto .000 (PIN)" : "Matikan Auto .000 (PIN)",
    confirmLabel: willEnable ? "Aktifkan" : "Matikan",
    confirmStyle: willEnable
      ? "background:#00754a;border:none;color:#ffffff;"
      : "background:#c82014;border:none;color:#ffffff;",
    onVerified: () => {
      ramadhanAuto000Enabled = willEnable;
      try { localStorage.setItem(RAMADHAN_AUTO_000_KEY, willEnable ? "1" : "0"); } catch {}
      fastCashierNominal = 0;
      toast(willEnable ? "Auto .000 aktif (ketik angka langsung ribuan)" : "Auto .000 dimatikan (mode manual)");
      render();
    },
  });
}

function fastCashierAddDigit(digit) {
  if (isRamadhanAutoThousandsMode()) {
    const rawNom = Number(fastCashierNominal);
    const cur = Number.isFinite(rawNom) ? Math.max(0, Math.round(rawNom)) : 0;
    let thousands = Math.floor(cur / 1000);
    let rem = cur % 1000;
    if (digit === "500") {
      rem = rem === 500 ? 0 : 500;
      fastCashierNominal = thousands * 1000 + rem;
      updateFastCashierDisplay();
      return;
    }
    let s = thousands > 0 ? String(thousands) : "";
    if (digit === "000") {
      return;
    } else if (digit === "00") {
      if (s) s += "00";
    } else {
      const d = (digit === null || digit === undefined) ? "" : String(digit);
      if (!/^\d$/.test(d)) return;
      if (d === "0" && !s) return;
      s += d;
    }
    if (s.length > 6) s = s.slice(0, 6);
    thousands = Number(s) || 0;
    fastCashierNominal = thousands * 1000 + rem;
    updateFastCashierDisplay();
    return;
  }

  let s = String(fastCashierNominal || "");
  if (digit === "000") {
    if (s && s !== "0") s += "000";
  } else if (digit === "00") {
    if (s && s !== "0") s += "00";
  } else {
    if (s === "0") s = "";
    s += String(digit);
  }
  if (s.length > 9) s = s.slice(0, 9);
  fastCashierNominal = Number(s) || 0;
  updateFastCashierDisplay();
}

function fastCashierBackspace() {
  if (isRamadhanAutoThousandsMode()) {
    const cur = Math.max(0, Math.round(Number(fastCashierNominal || 0)));
    const rem = cur % 1000;
    let thousands = Math.floor(cur / 1000);
    if (rem > 0) {
      fastCashierNominal = thousands * 1000;
    } else {
      const s = thousands > 0 ? String(thousands) : "";
      if (s.length <= 1) {
        fastCashierNominal = 0;
      } else {
        fastCashierNominal = (Number(s.slice(0, -1)) || 0) * 1000;
      }
    }
    updateFastCashierDisplay();
    return;
  }

  let s = String(fastCashierNominal || "");
  if (s.length <= 1) {
    fastCashierNominal = 0;
  } else {
    fastCashierNominal = Number(s.slice(0, -1)) || 0;
  }
  updateFastCashierDisplay();
}

function fastCashierClear() {
  fastCashierNominal = 0;
  updateFastCashierDisplay();
}

function formatFastCashierDisplayHtml() {
  const cur = Math.max(0, Math.round(Number(fastCashierNominal || 0)));
  if (isRamadhanAutoThousandsMode()) {
    if (cur <= 0) {
      return `<span class="edc-bca-display-zero">Rp 0</span><span class="edc-bca-cursor"></span>`;
    }
    const thousands = Math.floor(cur / 1000);
    const rem = cur % 1000;
    const suffix = "." + String(rem).padStart(3, "0");
    return `Rp ${rp(thousands)}<span class="edc-bca-cursor"></span><span class="ramadhan-auto-suffix${rem > 0 ? " is-half" : ""}">${suffix}</span>`;
  }
  return cur > 0
    ? `Rp ${rp(cur)}<span class="edc-bca-cursor"></span>`
    : `<span class="edc-bca-display-zero">Rp 0</span><span class="edc-bca-cursor"></span>`;
}

function updateFastCashierDisplay() {
  const el = $("fastNominalDisplay");
  if (el) {
    el.innerHTML = formatFastCashierDisplayHtml();
  }
  const clearBtn = $("fastClearBtn");
  if (clearBtn) {
    clearBtn.style.opacity = fastCashierNominal > 0 ? "1" : "0.4";
  }
}

// Buka dan generate barcode QRIS dengan nominal yang sudah diketik
async function startFastCashierQris(amount) {
  if (!amount || amount <= 0) return toast("Masukkan nominal transaksi dulu!");
  if (!canTx()) return toast(txBlockedMessage());

  currentQrisAmount = Number(amount);
  currentQrisNote = "Transaksi";
  currentQrisFromFastCashier = true;
  
  const kasirUsername = String(state.user?.username || "staff").toLowerCase().replace(/[^a-z0-9]/g, "");
  const kasirName = state.user?.name || kasirUsername;
  const orderId = `QR-${kasirUsername}-${Date.now()}`;
  currentQrisOrderId = orderId;

  const loadingBody = `
    <div style="text-align:center;padding:30px 10px;">
      <div class="spin" style="margin:0 auto 16px;width:40px;height:40px;border-width:4px;"></div>
      <div style="font-size:15px;font-weight:800;color:var(--text);margin-bottom:6px;">Menyiapkan Barcode...</div>
      <div style="font-size:12px;color:var(--muted);">Sedang membuat barcode QRIS Rp ${rp(currentQrisAmount)}</div>
    </div>
  `;
  modal("Membuat Barcode QRIS", loadingBody, "", "tx-modal qris-modal");

  try {
    const backendUrl = "https://myxrvipyodadnldtomzs.supabase.co/functions/v1/clever-responder";
    const res = await fetch(backendUrl, {
      method: "POST",
      headers: staffAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        action: "create_qris",
        amount: currentQrisAmount,
        cashier: kasirUsername,
        order_id: orderId
      })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "Gagal membuat barcode QRIS");
    }

    const now = Date.now();
    const expiresAtMs = now + 5 * 60 * 1000;
    const sessionData = {
      orderId,
      amount: currentQrisAmount,
      note: currentQrisNote,
      qrImgOrString: data.qr_image_url || data.qr_string,
      kasirUsername,
      kasirName,
      fromFastCashier: true,
      createdAtMs: now,
      expiresAtMs,
    };
    saveActiveQrisSession(sessionData);

    renderStaffQrisBarcodeScreen(
      sessionData.qrImgOrString,
      orderId,
      currentQrisAmount,
      currentQrisNote,
      expiresAtMs
    );
    startQrisPolling(orderId, currentQrisAmount, currentQrisNote, kasirName);
  } catch (err) {
    console.error("QRIS Error:", err);
    toast("Gagal buat QRIS: " + (err.message || err));
    closeModal();
  }
}

// Popup konfirmasi mesin EDC sebelum transaksi transfer disimpan
function showFastCashierEdcConfirmModal(amount) {
  const title = "Konfirmasi Mesin EDC";
  const body = `
    <div style="text-align:center;padding:12px 6px 8px;">
      <div style="width:58px;height:58px;border-radius:18px;background:linear-gradient(135deg, #ffedd5 0%, #fed7aa 100%);color:#ea580c;display:flex;align-items:center;justify-content:center;margin:0 auto 12px;">
        <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.3">
          <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3"/>
        </svg>
      </div>

      <div style="font-size:16px;font-weight:900;color:var(--text,#0f172a);line-height:1.35;margin-bottom:8px;">
        Apakah Transaksi Di Mesin EDC Sudah Berhasil?
      </div>

      <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:14px;padding:10px 14px;margin:10px 0 6px;display:inline-block;min-width:200px;">
        <div style="font-size:11px;font-weight:800;color:var(--muted,#64748b);text-transform:uppercase;letter-spacing:0.5px;">Nominal Transaksi</div>
        <div style="font-size:24px;font-weight:950;color:#ea580c;margin-top:2px;">Rp ${rp(amount)}</div>
      </div>

      <div style="font-size:12px;color:var(--muted,#64748b);margin-top:8px;line-height:1.4;">
        Pastikan struk EDC sudah keluar atau status di mesin fisik sudah <b style="color:#059669;">BERHASIL</b> sebelum konfirmasi.
      </div>
    </div>
  `;

  const actions = `
    <button type="button" class="btn" onclick="cancelFastCashierEdc()" style="height:48px;font-size:14px;font-weight:900;border-radius:14px;background:#fef2f2;border:1.5px solid #fecaca;color:#dc2626;cursor:pointer;-webkit-tap-highlight-color:transparent;">
      Belum
    </button>
    <button type="button" class="btn primary" onclick="confirmFastCashierEdc(${amount})" style="height:48px;font-size:14px;font-weight:900;border-radius:14px;background:linear-gradient(135deg, #10b981 0%, #059669 100%);border:none;color:#fff;cursor:pointer;-webkit-tap-highlight-color:transparent;box-shadow:none;">
      Sudah
    </button>
  `;

  modal(title, body, actions, "tx-modal");
}

function cancelFastCashierEdc() {
  closeModal(true);
  toast("Transaksi EDC belum berhasil / dibatalkan", true);
}

async function confirmFastCashierEdc(amount) {
  closeModal(true);
  if (fastCashierSubmitting) return;
  fastCashierSubmitting = true;
  showLoad(true);

  try {
    const draft = {
      amount: Number(amount || 0),
      note: "Transaksi",
      paymentMethod: "transfer",
      paymentChannel: "edc",
      paymentLabel: "Transfer via EDC",
      skipPendingQrisCheck: true,
    };

    fastCashierNominal = 0;
    updateFastCashierDisplay();

    await saveTx(false, "transfer", draft);
    toast(`✓ Transaksi Transfer Rp ${rp(amount)} Berhasil!`);
  } catch (err) {
    console.error("Fast cashier transfer tx failed:", err);
    toast("Gagal simpan transfer: " + (err?.message || err), true);
  } finally {
    fastCashierSubmitting = false;
    showLoad(false);
    state.page = typeof getStaffHomePageName === "function" ? getStaffHomePageName() : "fast_cashier";
    render();
  }
}


function openFastCashierPaymentModal() {
  const amount = Number(fastCashierNominal || 0);
  if (!amount || amount <= 0) {
    return toast("Masukkan nominal transaksi dulu!");
  }
  if (!canTx()) {
    return toast(txBlockedMessage());
  }

  const hasQris = hasStaffQrisAccess();

  const title = "Pilih Metode Pembayaran";
  const body = `
    <div style="text-align:center;padding:4px 0 16px;">
      <div style="font-size:11px;font-weight:800;color:var(--muted,#64748b);text-transform:uppercase;letter-spacing:0.5px;">TOTAL TRANSAKSI</div>
      <div style="font-size:32px;font-weight:950;color:var(--primary,#0284c7);margin-top:2px;">Rp ${rp(amount)}</div>
    </div>
    <div class="payment-simple-choices">
      <!-- 1. TUNAI -->
      <button type="button" class="payment-simple-btn payment-simple-cash" onclick="selectFastCashierPayment('cash')">
        <span>Tunai</span>
      </button>

      <!-- 2. TRANSFER VIA EDC (Selalu tampil berdampingan dengan Tunai) -->
      <button type="button" class="payment-simple-btn payment-simple-qris" onclick="selectFastCashierPayment('transfer')">
        <span>Transfer via EDC</span>
      </button>
    </div>
  `;

  const actions = `
    <button type="button" class="btn" onclick="closeModal(true)" style="width:100%;height:46px;font-size:13.5px;font-weight:800;border-radius:14px;background:#f1f5f9;border:1px solid #e2e8f0;color:#64748b;cursor:pointer;">
      Batal
    </button>
  `;

  modal(title, body, actions, "tx-modal payment-picker-modal");
}

function selectFastCashierPayment(method) {
  const amount = Number(fastCashierNominal || 0);
  if (!amount || amount <= 0) {
    return toast("Masukkan nominal transaksi dulu!");
  }
  closeModal(true);
  setTimeout(() => {
    submitFastCashierTx(method, amount);
  }, 60);
}

async function submitFastCashierTx(method = "cash", customAmount = null) {
  if (fastCashierSubmitting) return;
  const amount = Number(customAmount !== null ? customAmount : (fastCashierNominal || 0));
  if (!amount || amount <= 0) {
    return toast("Masukkan nominal transaksi dulu!");
  }
  if (!canTx()) {
    return toast(txBlockedMessage());
  }

  // 1. Jika QRIS: Tampilkan barcode QRIS untuk discan pelanggan (wajib ada izin qrisAccess dari admin)
  if (method === "qris" || method === "qris_transfer") {
    if (!hasStaffQrisAccess()) {
      return toast(hasRamadhanAccess() ? "Mode Ramadhan hanya menggunakan Tunai / EDC (QRIS dinonaktifkan)!" : "Anda tidak memiliki izin pembayaran QRIS dari Admin!");
    }
    return startFastCashierQris(amount);
  }

  // 2. Jika TRANSFER / MESIN EDC: Munculkan popup konfirmasi untuk memastikan transaksi di mesin EDC fisik sudah berhasil
  if (method === "transfer" || method === "bank_transfer") {
    return showFastCashierEdcConfirmModal(amount);
  }



  // 3. Jika TUNAI (CASH): Langsung simpan transaksi tunai!
  fastCashierSubmitting = true;
  showLoad(true);

  try {
    const draft = {
      amount,
      note: "Transaksi",
      paymentMethod: "cash"
    };

    fastCashierNominal = 0;
    updateFastCashierDisplay();

    await saveTx(false, "cash", draft);
    toast(`✓ Transaksi Tunai Rp ${rp(amount)} Berhasil!`);
  } catch (err) {
    console.error("Fast cashier tx failed:", err);
    toast("Gagal simpan transaksi: " + (err?.message || err), true);
  } finally {
    fastCashierSubmitting = false;
      showLoad(false);
      state.page = typeof getStaffHomePageName === "function" ? getStaffHomePageName() : "fast_cashier";
      render();
  }
}

// Layar Absen jika staff belum absen hari ini (harian bebas absen)
function renderStaffAttendancePrompt() {
  const name = state.user?.name || state.user?.username || "Staff";
  const lock = missedAttendanceLockForDate();
  const lockText = lock ? missedAttendanceLockText(lock, "absen") : "";

  page.innerHTML = `
    <div class="wrap" style="max-width:500px;margin:30px auto;padding:20px;text-align:center;">
      ${staffApkUpdateBanner()}
      <div style="background:var(--card,#fff);border:1.5px solid var(--border,#e2e8f0);border-radius:24px;padding:32px 20px;box-shadow:0 8px 30px rgba(0,0,0,0.06);">
        
        <div style="font-size:20px;font-weight:900;color:var(--text,#0f172a);">Halo, ${esc(name)}!</div>
        <div style="font-size:13px;color:var(--muted,#64748b);margin-top:6px;line-height:1.5;">
          Silakan lakukan <b>Absen Masuk</b> terlebih dahulu untuk membuka dan memulai transaksi kasir hari ini.
        </div>
        ${lock ? `
          <div style="margin-top:16px;text-align:left;">
            ${unlockHomeCard()}
          </div>
          <div class="card bad" style="margin-top:10px;padding:12px;font-size:12px;color:#dc2626;background:#fef2f2;border-radius:12px;border:1px solid #fecaca;text-align:center;">
            ${esc(lockText)}
          </div>
        ` : ''}
        <button type="button" class="btn primary" onclick="clockIn()" ${lock ? 'disabled' : ''} style="margin-top:24px;width:100%;height:54px;border-radius:16px;font-size:16px;font-weight:900;background:linear-gradient(135deg, #10b981 0%, #059669 100%);border:none;box-shadow:0 6px 18px rgba(16,185,129,0.3);color:#fff;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
          Absen Masuk Sekarang
        </button>
        <div style="margin-top:16px;">
          <button type="button" onclick="logout()" style="background:none;border:none;color:#dc2626;font-size:12px;font-weight:700;cursor:pointer;">
            Keluar Akun
          </button>
        </div>
      </div>
    </div>
  `;
}

function showFastCashierBonusDetail() {
  if (isDailyUser(state.user)) {
    const tx = todayTx();
    const todayTxBonus = txBonusSum(tx);
    const manualToday = manualBonusToday();
    const total = todayTxBonus + manualToday;
    toast(`Gaji Hari Ini: Rp ${rp(total)} (Trx: Rp ${rp(todayTxBonus)} + Manual: Rp ${rp(manualToday)})`);
  } else {
    const earned = totalBonus();
    const taken = bonusWithdrawn();
    const remaining = remainingBonus();
    const { cashFisik } = getTodayCashFisik();
    if (cashFisik >= 500000 && remaining >= 1000) {
      openStaffWithdrawBonusModal();
    } else {
      toast(`Sisa Bonus: Rp ${rp(remaining)} (Terhitung: Rp ${rp(earned)} · Diambil: Rp ${rp(taken)})`);
    }
  }
}

function isModeStaffOnly(u = state.user) {
  if (!u) return false;
  const r = String(u.role || "staff").toLowerCase().trim();
  return r === "staff" && !isDailyUser(u) && !isAdmin(u);
}
function hasRamadhanAccess(u = state.user) {
  return isModeStaffOnly(u) && u?.ramadhanAccess === true;
}
function hasStaffQrisAccess(u = state.user) {
  if (!u) return false;
  if (hasRamadhanAccess(u)) return false;
  return u.qrisAccess === true;
}
function hasFastOrRamadhanAccess(u = state.user) {
  return hasRamadhanAccess(u) || u?.fastCashierAccess === true;
}
function getStaffHomePageName(u = state.user) {
  if (hasRamadhanAccess(u)) return "ramadhan_cashier";
  if (u?.fastCashierAccess === true) return "fast_cashier";
  return "home";
}

function buildStaffQuickDashboardMeta() {
  const staffName = state.user?.name || state.user?.username || "Staff";
  const isRegularStaff = !isDailyUser(state.user) && !isAdmin(state.user);
  const attendDays = monthAttendDays();
  const currentMonthLabel = monthID(monthKey());
  const tx = todayTx();
  const txCount = tx.filter(t => !isDigitalTxUnsettled(t)).length;
  const todayOmset = todayTotal();
  const displayVal = formatFastCashierDisplayHtml();
  const clearOpacity = fastCashierNominal > 0 ? "1" : "0.4";
  const { cashFisik, opsTotal, laciMovedTotal, qrisTotal, bonusTotal } = getTodayCashFisik();
  const isOpsOpen = state.data.opsCardOpen === true;

  let bonusCardLabel = "BONUS BULAN INI";
  let bonusCardVal = 0;
  let bonusCardColor = "#7c3aed";
  if (isDailyUser(state.user)) {
    const todayTxBonus = txBonusSum(tx);
    const manualToday = manualBonusToday();
    bonusCardVal = todayTxBonus + manualToday;
    bonusCardLabel = "GAJI HARI INI";
    bonusCardColor = "#10b981";
  } else {
    bonusCardVal = remainingBonus();
    bonusCardLabel = "BONUS BULAN INI";
    bonusCardColor = "#7c3aed";
  }

  const currentUserKey = key(state.user?.username);
  const isExcluded = ["risma", "aji", "admin"].includes(currentUserKey);
  let warningIcon = "";
  if (!isExcluded) {
    if (tx.length === 0) {
      warningIcon = `<style>@keyframes zzzFloat { 0%, 100% { transform: translateY(0) scale(1) rotate(-5deg); } 50% { transform: translateY(-4px) scale(1.05) rotate(5deg); } }</style><div style="position:absolute; bottom:6px; right:8px; font-size:24px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.15)); animation: zzzFloat 3s ease-in-out infinite; pointer-events:none;" title="Masih Molor (Belum Penglaris)">😴</div>`;
    } else if (tx.length === 1) {
      warningIcon = `<style>@keyframes bangunGirang { 0%, 100% { transform: translateY(0) scale(1); } 20% { transform: translateY(-6px) scale(1.15) rotate(-10deg); } 40% { transform: translateY(0) scale(1.1) rotate(10deg); } 60% { transform: translateY(-3px) scale(1.1) rotate(-5deg); } 80% { transform: translateY(0) scale(1.05) rotate(5deg); } }</style><div style="position:absolute; bottom:6px; right:8px; font-size:24px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.15)); animation: bangunGirang 1.5s ease-in-out infinite; pointer-events:none;" title="Alhamdulillah Penglaris!">🤑</div>`;
    } else if (isLowestStaffToday()) {
      warningIcon = `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#ff4d4d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="position:absolute; bottom:6px; right:8px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.15)); animation: pulse 2s infinite; pointer-events:none;"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"></polyline><polyline points="17 18 23 18 23 12"></polyline></svg>`;
    }
  }

  let fastCashierWithdrawBadge = "";
  try {
    if (typeof isStaffBiasa === "function" && isStaffBiasa()) {
      const pendingReq = (state.data?.manual || []).find(b =>
        !deleted(b) &&
        isBonusWithdrawalRow(b) &&
        canReceiveManualBonusRow(b) &&
        recordMatchesCurrentAccount(b) &&
        b.status === "pending"
      );

      if (pendingReq) {
        fastCashierWithdrawBadge = `
          <button type="button" onclick="event.stopPropagation(); openStaffWithdrawBonusStatusModal('${pendingReq.id}')" title="Withdraw Bonus Menunggu ACC Admin (Klik untuk Cek Status)" style="position:absolute; top:7px; right:8px; width:25px; height:25px; border-radius:50%; background:linear-gradient(135deg, #d97706, #f59e0b); color:#fff; border:1.5px solid #fff; box-shadow:0 2px 6px rgba(245,158,11,0.5); display:inline-flex; align-items:center; justify-content:center; font-size:12.5px; font-weight:950; cursor:pointer; padding:0; z-index:3; animation:pulse 2s infinite; -webkit-tap-highlight-color:transparent;">
            W
          </button>
        `;
      } else {
        const isWdEnabled = state.data?.bonus?.withdrawalBonusEnabled !== false;
        const notWithdrawnToday = typeof hasStaffWithdrawnBonusToday === "function" ? !hasStaffWithdrawnBonusToday() : true;
        const hasEnoughCash = Number(cashFisik || 0) >= 500000;
        const adminNotWithdrawn = !(state.data?.drawerWithdrawals || []).some(w => {
          if (w.deleted || w.status === "deleted") return false;
          return String(w.dateKey || "").slice(0, 10) === todayKey();
        });
        const noReserve = !(state.staffChangeReserve && !state.staffChangeReserve.deleted && (state.staffChangeReserve.date_key === todayKey() || !state.staffChangeReserve.date_key) && Number(state.staffChangeReserve.amount || 0) > 0);

        if (isWdEnabled && notWithdrawnToday && hasEnoughCash && adminNotWithdrawn && noReserve) {
          fastCashierWithdrawBadge = `
            <button type="button" onclick="event.stopPropagation(); openStaffWithdrawBonusModal()" title="Tombol Withdraw Bonus Aktif (Klik untuk Tarik Bonus)" style="position:absolute; top:7px; right:8px; width:25px; height:25px; border-radius:50%; background:linear-gradient(135deg, #059669, #10b981); color:#fff; border:1.5px solid #fff; box-shadow:0 2px 6px rgba(16,185,129,0.5); display:inline-flex; align-items:center; justify-content:center; font-size:12.5px; font-weight:950; cursor:pointer; padding:0; z-index:3; animation:pulse 2s infinite; -webkit-tap-highlight-color:transparent;">
              W
            </button>
          `;
        }
      }
    }
  } catch (err) {
    console.error("Gagal cek status withdraw bonus badge:", err);
  }

  return {
    staffName,
    isRegularStaff,
    attendDays,
    currentMonthLabel,
    txCount,
    todayOmset,
    displayVal,
    clearOpacity,
    cashFisik,
    opsTotal,
    laciMovedTotal,
    qrisTotal,
    bonusTotal,
    isOpsOpen,
    bonusCardLabel,
    bonusCardVal,
    bonusCardColor,
    warningIcon,
    fastCashierWithdrawBadge,
  };
}

function renderStaffQuickInlineStatsHtml(meta) {
  const {
    txCount,
    todayOmset,
    bonusCardLabel,
    bonusCardVal,
    warningIcon,
  } = meta;
  const compactBonusLabel = bonusCardLabel === "BONUS BULAN INI" ? "BONUS BLN INI" : bonusCardLabel;
  return `
          <div class="edc-header-mini-group">
            <div class="edc-header-mini-stat">
              <div class="edc-mini-k">
                <span>OMSET</span>
                <span class="edc-mini-count">${txCount}x</span>
              </div>
              <div class="edc-mini-v num">Rp ${rp(todayOmset)}</div>
              ${warningIcon}
            </div>
            <div class="edc-header-mini-stat is-clickable" onclick="showFastCashierBonusDetail()" title="Klik untuk rincian bonus">
              <div class="edc-mini-k">${compactBonusLabel}</div>
              <div class="edc-mini-v num">Rp ${rp(bonusCardVal)}</div>
            </div>
          </div>
  `;
}

function renderStaffQuickHeaderAndStatsHtml(meta) {
  const {
    staffName,
    isRegularStaff,
    attendDays,
    currentMonthLabel,
    cashFisik,
    opsTotal,
    laciMovedTotal,
    qrisTotal,
    bonusTotal,
    isOpsOpen,
  } = meta;

  const canWriteOps = Boolean(state.data.opsAccess);
  const reserveInfo = typeof getTodayReserveDrawerSummary === "function" ? getTodayReserveDrawerSummary() : null;
  const ydKeyNow = typeof yesterdayKey === "function" ? yesterdayKey() : "";
  const hasYdDrawerLoaded = Boolean(
    state.staffDrawerYesterday &&
    state.staffDrawerYesterday.loaded &&
    (!ydKeyNow || !state.staffDrawerYesterday.dk || state.staffDrawerYesterday.dk === ydKeyNow) &&
    typeof getYesterdayDrawerNominal === "function"
  );
  const ydNominal = hasYdDrawerLoaded ? Math.max(0, Number(getYesterdayDrawerNominal() || 0)) : 0;
  const wx = typeof getStaffHeaderWeatherFx === "function" ? getStaffHeaderWeatherFx() : { cls: "", html: "" };

  return `
      <div class="quick-top-bar${wx.cls ? ` ${wx.cls}` : ""}">
        ${wx.html}
        <div class="quick-top-left">
          ${(canWriteOps || reserveInfo) ? `
            <div ${canWriteOps ? 'onclick="toggleOpsCard()" title="Klik untuk buka/tutup menu operasional"' : 'title="Estimasi uang laci (kembalian closing)"'} style="${canWriteOps ? 'cursor:pointer;' : ''}background:#d6336c;border:none;border-radius:11px;padding:4px 8px;display:inline-flex;align-items:center;gap:5px;box-shadow:none;-webkit-tap-highlight-color:transparent;flex-shrink:0;">
              <div>
                <div style="font-size:8.5px;font-weight:900;color:rgba(255,255,255,0.88);text-transform:uppercase;letter-spacing:0.3px;line-height:1;">${reserveInfo ? `${esc(reserveInfo.authorName)}${reserveInfo.timeLabel ? `<span style="font-weight:600;text-transform:none;letter-spacing:0;opacity:0.9;"> · ${esc(reserveInfo.timeLabel)}</span>` : ''}` : 'Cash Fisik'}</div>
                <div class="num" style="font-size:13px;font-weight:950;color:${!reserveInfo && cashFisik < 0 ? '#fecaca' : '#ffffff'};line-height:1.1;margin-top:1px;">Rp ${rp(reserveInfo ? reserveInfo.totalKembalian : cashFisik)}</div>
                ${(!reserveInfo && hasYdDrawerLoaded && ydNominal > 0) ? `<div class="num" style="font-size:8.5px;font-weight:750;color:rgba(255,255,255,0.92);line-height:1.15;margin-top:2px;white-space:nowrap;">Laci Rp ${rp(cashFisik + ydNominal)} (+${rp(ydNominal)})</div>` : ''}
              </div>
              ${!reserveInfo ? `<span style="font-size:8px;background:rgba(255,255,255,0.2);color:#ffffff;border:1px solid rgba(255,255,255,0.36);padding:2px 5px;border-radius:999px;font-weight:850;line-height:1;">HARI INI</span>` : ''}
              ${canWriteOps ? `<span style="font-size:10px;color:#ffffff;font-weight:900;transition:transform 0.2s;display:inline-block;transform:rotate(${isOpsOpen ? '180deg' : '0deg'});">▾</span>` : ''}
            </div>
          ` : ''}

          ${(isRegularStaff && !isAttendanceFreeUser()) ? `
            <div title="Total Masuk Kerja Bulan ${currentMonthLabel}" style="background:#f0fdf4;border:1.5px solid #bbf7d0;border-radius:10px;padding:3px 6px;display:inline-flex;align-items:center;gap:4px;-webkit-tap-highlight-color:transparent;flex-shrink:0;">
              <div>
                <div style="font-size:8.5px;font-weight:950;color:#15803d;text-transform:uppercase;letter-spacing:0.3px;line-height:1;">Masuk Kerja</div>
                <div class="num" style="font-size:13px;font-weight:950;color:#166534;line-height:1.1;margin-top:1px;">
                  ${attendDays} <span style="font-size:9.5px;font-weight:850;color:#15803d;">Hari</span>
                </div>
              </div>
              <span style="font-size:8px;background:#dcfce7;color:#15803d;padding:1px 3px;border-radius:4px;font-weight:900;line-height:1;">${currentMonthLabel}</span>
            </div>
          ` : ''}
        </div>

        <div class="quick-top-right">
          ${hasInstantOrderAccess() ? `<button type="button" class="quick-kurir-btn" style="background:#00AA13 !important;color:#fff !important;border:1px solid #00AA13 !important;border-radius:999px !important;padding:6px 14px !important;font-weight:800 !important;display:inline-flex !important;align-items:center !important;gap:6px !important;opacity:1 !important" onclick="go('instant_order')" title="Order Instan Kurir"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17.5" r="3"/><circle cx="18.5" cy="17.5" r="3"/><path d="M15 6h2.5l2 5"/><path d="M9 17.5h5l3-6H8.5l-2 6"/><path d="M10 11.5V9h3"/></svg><span>Kurir</span></button>` : ""}
          <button type="button" class="sync-header-btn" aria-label="Sync data" title="Refresh (Tap: reload • Tahan: Pusat Sinkronisasi)" style="width:28px;height:28px;min-height:28px;padding:0;border-radius:9px;background:#ffffff;border:1px solid #e2e8f0;color:#00529c;display:inline-flex;align-items:center;justify-content:center;box-shadow:none;">
            <svg viewBox="0 0 24 24" style="width:14px;height:14px;stroke:#00529c;fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;"><path d="M21 12a9 9 0 0 1-15.2 6.5"/><path d="M3 12A9 9 0 0 1 18.2 5.5"/><path d="M18 2v4h-4"/><path d="M6 22v-4h4"/></svg>
            <span class="longpress-ring"></span>
          </button>
          <div style="height:28px;display:inline-flex;align-items:center;gap:4px;background:#ffffff;border:1px solid #e2e8f0;padding:0 8px;border-radius:9px;font-size:11px;font-weight:800;color:#0f172a;box-sizing:border-box;">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#00529c" stroke-width="2.4"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <span style="max-width:75px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(staffName)}</span>
          </div>
          <button type="button" onclick="logout()" aria-label="Keluar Akun" title="Keluar Akun" style="width:28px;height:28px;min-height:28px;padding:0;border-radius:9px;border:1px solid #e2e8f0;background:#ffffff;color:#dc2626;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-shadow:none;-webkit-tap-highlight-color:transparent;">
            ${typeof headerTopIcon === "function" ? headerTopIcon("logout") : `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#dc2626" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M21 19V5a2 2 0 0 0-2-2h-6"/><path d="M13 21h6a2 2 0 0 0 2-2"/></svg>`}
          </button>
        </div>
      </div>

      ${staffApkUpdateBanner()}

      ${state.data.opsAccess && isOpsOpen ? `
        <div style="background:#eff6ff; border:1.5px solid #bfdbfe; border-radius:16px; padding:10px 12px; margin-bottom:10px; ">
          <div style="display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:7px; margin-bottom:8px; width:100%;">
            <button onclick="openOpsModal()" style="width:100%; min-height:30px; padding:6px 7px; font-size:10px; line-height:1; border-radius:999px; font-weight:950; border:1.5px solid #fdba74; cursor:pointer; white-space:nowrap; background:#fff3e0; color:#e8820c;">+ Ops</button>
            <button onclick="openCashOutModal()" style="width:100%; min-height:30px; padding:6px 7px; font-size:10px; line-height:1; border-radius:999px; font-weight:950; border:1.5px solid #bfdbfe; cursor:pointer; white-space:nowrap; background:#dbeafe; color:#1d4ed8;">+ QRIS</button>
          </div>
          <div class="small" style="font-size:10.2px; color:#4b5563; line-height:1.35; font-weight:850; background:#f8fbff; border:1px solid #dbeafe; border-radius:12px; padding:7px 8px; word-break:break-word; text-align:center;">${laciMovedTotal > 0 ? 'Operasional + Pindah Kategori - QRIS - Withdraw Bonus' : 'Operasional Toko - QRIS - Withdraw Bonus'}</div>
          <div style="margin-top:7px; border:1px solid #dbeafe; border-radius:14px; overflow:hidden; display:flex; flex-direction:column; background:white;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:7px 9px; border-bottom:1px solid #eef2ff;">
              <span style="font-size:10px; color:var(--muted); font-weight:900;">Operasional Toko</span>
              <b class="num" style="font-size:12.5px; font-weight:950; cursor:pointer; white-space:nowrap; color:#e8820c;" onclick="openOpsModal()">Rp ${rp(opsTotal)}</b>
            </div>
            ${laciMovedTotal > 0 ? `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:7px 9px; border-bottom:1px solid #eef2ff; background:#faf5ff;">
              <span style="font-size:10px; color:#6d28d9; font-weight:900;">Pindah Kategori (Uang Laci)</span>
              <b class="num" style="font-size:12.5px; font-weight:950; cursor:pointer; white-space:nowrap; color:#6d28d9;" onclick="openOpsModal()">Rp ${rp(laciMovedTotal)}</b>
            </div>` : ''}
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:7px 9px; border-bottom:1px solid #eef2ff;">
              <span style="font-size:10px; color:var(--muted); font-weight:900;">QRIS</span>
              <b class="num" style="font-size:12.5px; font-weight:950; cursor:pointer; white-space:nowrap; color:#2563eb;" onclick="openCashOutModal()">Rp ${rp(qrisTotal)}</b>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:7px 9px;">
              <span style="font-size:10px; color:var(--muted); font-weight:900;">Withdraw Bonus</span>
              <b class="num" style="font-size:12.5px; font-weight:950; cursor:pointer; white-space:nowrap; color:#059669;" onclick="openStaffBonusWdListModal()">Rp ${rp(bonusTotal || 0)}</b>
            </div>
          </div>
        </div>
      ` : ''}

      <div style="margin-bottom:8px;">
        ${dailyTargetCard()}
      </div>

      ${unlockHomeCard() ? `<div style="margin-bottom:10px;">${unlockHomeCard()}</div>` : ''}
  `;
}

function renderStaffQuickKeypadInnerHtml(displayVal, clearOpacity, okActionAttr, okTitle, okLabel, keypadMode = "fast") {
  if (keypadMode === "ramadhan") {
    const autoOn = ramadhanAuto000Enabled === true;
    return `
        <div class="edc-bca-keypad ramadhan-keypad">
          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(7)">7</button>
          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(8)">8</button>
          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(9)">9</button>
          <button type="button" class="edc-bca-key edc-bca-key-back" onclick="fastCashierBackspace()" aria-label="Hapus 1 angka" title="Hapus 1 angka">
            <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><line x1="18" y1="9" x2="12" y2="15"/><line x1="12" y1="9" x2="18" y2="15"/></svg>
          </button>

          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(4)">4</button>
          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(5)">5</button>
          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(6)">6</button>
          <button id="fastClearBtn" type="button" class="edc-bca-key edc-bca-key-clear" onclick="fastCashierClear()" style="opacity:${clearOpacity}" aria-label="Hapus semua" title="Reset nominal">C</button>

          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(1)">1</button>
          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(2)">2</button>
          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(3)">3</button>
          <button type="button" class="edc-bca-key-ok" onclick="${okActionAttr}" aria-label="${esc(okTitle)}">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            <span>${esc(okLabel)}</span>
          </button>

          <button type="button" class="edc-bca-key rmd-key-auto000${autoOn ? " is-on" : ""}" onclick="toggleRamadhanAutoThousands()" aria-pressed="${autoOn}" title="${autoOn ? "Matikan Auto .000 (wajib PIN)" : "Aktifkan Auto .000 (wajib PIN)"}">
            <span class="rmd-auto000-label">Auto .000</span>
            <span class="rmd-auto000-state">${autoOn ? "ON" : "OFF"}</span>
          </button>
          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(0)">0</button>
          <button type="button" class="edc-bca-key edc-bca-key-zeros${autoOn ? " is-auto-disabled" : ""}" ${autoOn ? "disabled" : ""} onclick="fastCashierAddDigit('000')" title="${autoOn ? "Nonaktif saat Auto .000 ON" : "Tambah 000"}">000</button>
        </div>
  `;
  }
  return `
        <div class="edc-bca-keypad">
          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(7)">7</button>
          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(8)">8</button>
          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(9)">9</button>
          <button type="button" class="edc-bca-key edc-bca-key-back" onclick="fastCashierBackspace()" aria-label="Hapus 1 angka" title="Hapus 1 angka">
            <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><line x1="18" y1="9" x2="12" y2="15"/><line x1="12" y1="9" x2="18" y2="15"/></svg>
          </button>

          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(4)">4</button>
          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(5)">5</button>
          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(6)">6</button>
          <button id="fastClearBtn" type="button" class="edc-bca-key edc-bca-key-clear" onclick="fastCashierClear()" style="opacity:${clearOpacity}" aria-label="Hapus semua" title="Reset nominal">C</button>

          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(1)">1</button>
          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(2)">2</button>
          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(3)">3</button>
          <button type="button" class="edc-bca-key-ok" onclick="${okActionAttr}" aria-label="${esc(okTitle)}">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            <span>${esc(okLabel)}</span>
          </button>

          <button type="button" class="edc-bca-key" onclick="fastCashierAddDigit(0)">0</button>
          <button type="button" class="edc-bca-key edc-bca-key-zeros" onclick="fastCashierAddDigit('00')">00</button>
          <button type="button" class="edc-bca-key edc-bca-key-zeros" onclick="fastCashierAddDigit('000')">000</button>
        </div>
  `;
}

function renderStaffInstantStripHtml(extraStyle = "") {
  if (!hasInstantOrderAccess()) return "";
  return `<button type="button" class="edc-ppob-strip edc-instant-strip"${extraStyle ? ` style="${extraStyle}"` : ""} onclick="go('instant_order')">
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="width:34px;height:34px;border-radius:10px;background:#00880d;color:#fff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17.5" r="3"/><circle cx="18.5" cy="17.5" r="3"/><path d="M15 6h2.5l2 5"/><path d="M9 17.5h5l3-6H8.5l-2 6"/><path d="M10 11.5V9h3"/></svg>
            </span>
            <div style="text-align:left;">
              <div style="font-size:13px;font-weight:800;color:var(--text,#0f172a);">Kurir Instan (Grab &amp; GoSend)</div>
              <div style="font-size:10.5px;color:var(--muted,#64748b);">Panggil kurir · otomatis masuk omzet saat sampai</div>
            </div>
          </div>
          <span style="font-size:11.5px;font-weight:800;color:#166534;background:#dcfce7;border:1px solid #86efac;padding:5px 10px;border-radius:9px;white-space:nowrap;">Buka &rarr;</span>
        </button>`;
}

function renderStaffPpobStripHtml(extraStyle = "") {
  if (!(canShowDigiflazzMenu() || canShowZidStoreMenu())) return "";
  return `<button type="button" class="edc-ppob-strip"${extraStyle ? ` style="${extraStyle}"` : ""} onclick="go('ppob_hub')">
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="width:34px;height:34px;border-radius:10px;background:#f97316;color:#fff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><polygon points="13 2 4 14 11 14 11 22 20 10 13 10 13 2"/></svg>
            </span>
            <div style="text-align:left;">
              <div style="font-size:13px;font-weight:800;color:var(--text,#0f172a);">Produk Digital (PPOB &amp; ZidStore)</div>
              <div style="font-size:10.5px;color:var(--muted,#64748b);">${esc(getCombinedDigitalMenuLabel())}</div>
            </div>
          </div>
          <span style="font-size:11.5px;font-weight:800;color:#ea580c;background:#fff7ed;border:1px solid #fed7aa;padding:5px 10px;border-radius:9px;white-space:nowrap;">Buka &rarr;</span>
        </button>`;
}

function renderStaffQuickFooterHtml(meta = null) {
  const withdrawActionHtml = typeof staffBonusWithdrawalAction === "function"
    ? staffBonusWithdrawalAction(meta?.cashFisik, meta?.bonusCardVal)
    : "";
  return `
      ${withdrawActionHtml ? `<div style="margin-bottom:10px;">${withdrawActionHtml}</div>` : ''}


      ${renderStaffPpobStripHtml()}

      ${samdexRemoteCard() ? `<div style="margin-top:10px;">${samdexRemoteCard()}</div>` : ''}

      ${staffDailyNoteCard()}
  `;
}

function renderFastCashier() {
  if (!isAttendanceFreeUser() && !todayAtt()) {
    return renderStaffAttendancePrompt();
  }
  const meta = buildStaffQuickDashboardMeta();
  page.innerHTML = `
    <div class="wrap fast-cashier-wrap" style="padding-top:10px;padding-bottom:120px;max-width:540px;margin:0 auto;">
      ${renderStaffQuickHeaderAndStatsHtml(meta)}
      ${staffWeatherAlertBanner()}
      <div class="edc-bca-card">
        <div class="edc-bca-header">
          <div class="edc-bca-label-row">
            ${renderStaffQuickInlineStatsHtml(meta)}
            ${staffStoreInfoStrip()}
          </div>
          <div id="fastNominalDisplay" class="edc-bca-display">
            ${meta.displayVal}
          </div>
        </div>
        ${renderStaffQuickKeypadInnerHtml(meta.displayVal, meta.clearOpacity, "openFastCashierPaymentModal()", "Proses Pembayaran", "BAYAR")}
      </div>
      ${renderStaffQuickFooterHtml(meta)}
    </div>
  `;
}

// ==========================================
// MODE RAMADHAN (MULTI-TRANSAKSI PARALEL + QR SETORAN UNIK)
// ==========================================
let ramadhanDepositBusy = false;
let ramadhanQrPollTimer = null;
let ramadhanDraftSyncTimer = null;
let ramadhanDraftStatus = "idle"; // idle | syncing | synced | offline
let ramadhanDraftLastFetchAtMs = 0;
let ramadhanDraftDirty = false;
let ramadhanLastSettledDepositId = "";

function ramadhanQueueKey(username = state.user?.username) {
  return "rocky_ramadhan_queue_v1_" + key(username || "staff");
}

function readRamadhanQueue() {
  try {
    const raw = JSON.parse(localStorage.getItem(ramadhanQueueKey()) || "null");
    if (raw && typeof raw === "object") {
      const items = Array.isArray(raw.items)
        ? raw.items.filter((x) => x && Number(x.amount || 0) > 0)
        : [];
      return {
        dateKey: String(raw.dateKey || todayKey()).slice(0, 10) || todayKey(),
        items,
        activeQr: raw.activeQr && raw.activeQr.qrCode ? raw.activeQr : null,
        replaceDepositId: String(raw.replaceDepositId || ""),
        updatedAtMs: Number(raw.updatedAtMs || 0),
      };
    }
  } catch {}
  return { dateKey: todayKey(), items: [], activeQr: null, replaceDepositId: "", updatedAtMs: 0 };
}

function writeRamadhanQueue(nextQueue, skipCloudMark = false) {
  try {
    const items = Array.isArray(nextQueue?.items) ? nextQueue.items : [];
    const payload = {
      dateKey: items.length ? (nextQueue.dateKey || todayKey()) : todayKey(),
      items,
      activeQr: nextQueue?.activeQr || null,
      replaceDepositId: String(nextQueue?.replaceDepositId || ""),
      updatedAtMs: Number(nextQueue?.updatedAtMs || Date.now()),
    };
    localStorage.setItem(ramadhanQueueKey(), JSON.stringify(payload));
    if (!skipCloudMark) {
      ramadhanDraftDirty = true;
    }
    syncRamadhanNavSetorButton(payload);
    return payload;
  } catch {
    return nextQueue;
  }
}

function syncRamadhanNavSetorButton(queueOverride = null) {
  const btn = $("nav-ramadhan-setor");
  if (!btn) return;
  const q = queueOverride || readRamadhanQueue();
  const count = Array.isArray(q?.items) ? q.items.length : 0;
  const hasQr = Boolean(q?.activeQr && q.activeQr.qrCode);
  btn.classList.toggle("is-empty", count === 0 && !hasQr);
  const badgeEl = $("nav-ramadhan-setor-count");
  if (badgeEl) {
    badgeEl.style.display = count > 0 ? "inline-flex" : "none";
    badgeEl.textContent = String(count);
  }
  const labelEl = $("nav-ramadhan-setor-label");
  if (labelEl) {
    labelEl.textContent = hasQr ? "BUKA QR" : "SETOR";
  }
}

function triggerRamadhanNavSetor() {
  if (!hasRamadhanAccess()) return;
  const q = readRamadhanQueue();
  if (q.activeQr && q.activeQr.qrCode) {
    reopenActiveRamadhanQr();
    return;
  }
  if (!q.items || !q.items.length) {
    if (state.page !== "ramadhan_cashier") go("ramadhan_cashier");
    toast("Belum ada antrean. Ketik nominal lalu tekan BAYAR.");
    return;
  }
  generateRamadhanDepositQr();
}

function updateRamadhanCloudBadgeDom() {
  const el = $("ramadhanCloudStatusPill");
  if (!el) return;
  el.classList.remove("is-syncing", "is-warn");
  if (ramadhanDraftStatus === "syncing") {
    el.classList.add("is-syncing");
    el.textContent = "⏳ Mencadangkan...";
  } else if (ramadhanDraftStatus === "offline") {
    el.classList.add("is-warn");
    el.textContent = "⚠ Backup Lokal HP";
  } else {
    el.textContent = "☁ Backup Aman";
  }
}

async function flushRamadhanDraftToCloud(keepalive = false) {
  if (!hasRamadhanAccess() || !getStaffSessionToken()) return;
  if (ramadhanDraftSyncTimer) {
    clearTimeout(ramadhanDraftSyncTimer);
    ramadhanDraftSyncTimer = null;
  }
  const q = readRamadhanQueue();
  ramadhanDraftDirty = false;
  ramadhanDraftStatus = "syncing";
  updateRamadhanCloudBadgeDom();
  try {
    const res = await fetch(`${ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL}/ramadhan-draft-sync`, {
      method: "POST",
      keepalive: Boolean(keepalive),
      headers: staffAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        dateKey: q.dateKey,
        items: q.items,
        activeQr: q.activeQr,
        replaceDepositId: q.replaceDepositId,
        updatedAtMs: q.updatedAtMs || Date.now(),
      }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      if (data.staleRejected && data.draft) {
        writeRamadhanQueue(data.draft, true);
        if (state.page === "ramadhan_cashier") render();
      }
      ramadhanDraftStatus = "synced";
      updateRamadhanCloudBadgeDom();
      return { ok: true, status: res.status };
    }
    ramadhanDraftStatus = "offline";
    ramadhanDraftDirty = true;
    updateRamadhanCloudBadgeDom();
    return { ok: false, status: res.status, error: data?.error || `HTTP ${res.status}` };
  } catch (err) {
    ramadhanDraftStatus = "offline";
    ramadhanDraftDirty = true;
    updateRamadhanCloudBadgeDom();
    return { ok: false, status: 0, error: err?.message || "Koneksi terputus" };
  }
}

async function manualSyncRamadhanDraft() {
  if (!hasRamadhanAccess()) return;
  const q = readRamadhanQueue();
  if (q.items.length > 0) {
    const res = await flushRamadhanDraftToCloud(false);
    if (res?.ok) {
      toast("☁ Antrean aman & tersimpan di server!");
    } else if (res?.status === 404) {
      toast("Server Edge Function perlu di-redeploy dulu (/ramadhan-draft-sync)", true);
    } else {
      toast(`Belum terhubung ke cloud (${res?.error || "offline"})`, true);
    }
    return;
  }
  ramadhanDraftStatus = "syncing";
  updateRamadhanCloudBadgeDom();
  const pullRes = await syncRamadhanDraftFromCloud(true);
  if (pullRes?.restoredCount > 0) return;
  if (pullRes?.ok) {
    toast("✓ Terhubung ke cloud · Belum ada antrean yang perlu dipulihkan");
  } else if (pullRes?.status === 404) {
    toast("Server Edge Function perlu di-redeploy dulu (/ramadhan-draft-get)", true);
  } else {
    toast(`Gagal cek backup cloud (${pullRes?.error || "offline"})`, true);
  }
}

function scheduleRamadhanDraftSync(immediate = false, keepalive = false) {
  if (!hasRamadhanAccess()) return;
  if (ramadhanDraftSyncTimer) {
    clearTimeout(ramadhanDraftSyncTimer);
    ramadhanDraftSyncTimer = null;
  }
  if (immediate) {
    flushRamadhanDraftToCloud(keepalive).catch(() => {});
    return;
  }
  ramadhanDraftStatus = "syncing";
  updateRamadhanCloudBadgeDom();
  ramadhanDraftSyncTimer = setTimeout(() => {
    ramadhanDraftSyncTimer = null;
    flushRamadhanDraftToCloud(false).catch(() => {});
  }, 3000);
}

async function syncRamadhanDraftFromCloud(force = false) {
  if (!hasRamadhanAccess() || !getStaffSessionToken()) return { ok: false };
  if (!force && (ramadhanDraftDirty || ramadhanDraftSyncTimer)) return { ok: false };
  const now = Date.now();
  if (!force && now - ramadhanDraftLastFetchAtMs < 25000) return { ok: false };
  ramadhanDraftLastFetchAtMs = now;
  try {
    const res = await fetch(`${ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL}/ramadhan-draft-get`, {
      headers: staffAuthHeaders(),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      ramadhanDraftStatus = "offline";
      updateRamadhanCloudBadgeDom();
      return { ok: false, status: res.status, error: data?.error || `HTTP ${res.status}` };
    }
    if (!data.draft) {
      ramadhanDraftStatus = "synced";
      updateRamadhanCloudBadgeDom();
      return { ok: true, restoredCount: 0 };
    }
    const srv = data.draft;
    const loc = readRamadhanQueue();
    const srvItems = Array.isArray(srv.items) ? srv.items : [];
    const srvTs = Number(srv.updatedAtMs || 0);
    const srvSettledTs = Number(srv.lastSettledAtMs || 0);
    const locTs = Number(loc.updatedAtMs || 0);

    if (srvSettledTs > 0 && loc.items.length > 0 && locTs < srvSettledTs && srvItems.length === 0) {
      writeRamadhanQueue({ dateKey: todayKey(), items: [], activeQr: null, replaceDepositId: "", updatedAtMs: srvSettledTs }, true);
      ramadhanDraftStatus = "synced";
      if (state.page === "ramadhan_cashier") render();
      return { ok: true, restoredCount: 0 };
    }
    if (srvItems.length > 0 && (loc.items.length === 0 || srvTs > locTs)) {
      writeRamadhanQueue(srv, true);
      ramadhanDraftStatus = "synced";
      toast(`☁ Pulihkan ${srvItems.length} transaksi belum disetor`);
      if (state.page === "ramadhan_cashier") render();
      return { ok: true, restoredCount: srvItems.length };
    } else {
      ramadhanDraftStatus = "synced";
      updateRamadhanCloudBadgeDom();
      return { ok: true, restoredCount: 0 };
    }
  } catch (err) {
    ramadhanDraftStatus = "offline";
    updateRamadhanCloudBadgeDom();
    return { ok: false, status: 0, error: err?.message || "Koneksi terputus" };
  }
}

function summarizeRamadhanQueue(q = readRamadhanQueue()) {
  let cashTotal = 0;
  let edcTotal = 0;
  for (const it of q.items || []) {
    const amt = Math.round(Number(it.amount || 0));
    if (amt <= 0) continue;
    if (it.method === "edc") edcTotal += amt;
    else cashTotal += amt;
  }
  const grandTotal = cashTotal + edcTotal;
  const itemCount = (q.items || []).length;
  const isStaleDate = itemCount > 0 && Boolean(q.dateKey) && q.dateKey !== todayKey();
  return { ...q, cashTotal, edcTotal, grandTotal, itemCount, isStaleDate };
}

function ramadhanMarkQueueModified(q) {
  if (q.activeQr && q.activeQr.depositId) {
    q.replaceDepositId = q.activeQr.depositId;
    q.activeQr = null;
  }
  q.updatedAtMs = Date.now();
  return writeRamadhanQueue(q);
}

function ramadhanAddItem(method = "cash") {
  if (!hasRamadhanAccess()) {
    return toast("Mode Ramadhan khusus untuk user Mode Staff.");
  }
  const amount = Math.round(Number(fastCashierNominal || 0));
  if (!amount || amount <= 0) {
    return toast("Masukkan nominal transaksi dulu!");
  }
  if (!canTx()) {
    return toast(txBlockedMessage());
  }
  const q = summarizeRamadhanQueue();
  if (q.isStaleDate) {
    return toast(`Ada sisa setoran tgl ${q.dateKey} belum di-scan DeX! Buat QR & setor dulu sisa kemarin.`);
  }
  const nextMethod = method === "edc" ? "edc" : "cash";
  if (!q.items.length) q.dateKey = todayKey();
  q.items.push({
    id: "rmdit_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    amount,
    method: nextMethod,
    createdAtMs: Date.now(),
  });
  ramadhanMarkQueueModified(q);
  fastCashierNominal = 0;
  updateFastCashierDisplay();
  toast(`+ Rp ${rp(amount)} (${nextMethod === "edc" ? "Transfer" : "Tunai"}) masuk antrean`);
  render();
  scheduleRamadhanDraftSync(false);
}

function ramadhanToggleItemMethod(itemId) {
  const q = readRamadhanQueue();
  const idx = q.items.findIndex((x) => String(x.id) === String(itemId));
  if (idx < 0) return;
  q.items[idx] = {
    ...q.items[idx],
    method: q.items[idx].method === "edc" ? "cash" : "edc",
  };
  ramadhanMarkQueueModified(q);
  render();
  scheduleRamadhanDraftSync(false);
}

let ramadhanPinActionCallback = null;
let ramadhanPinVerifyBusy = false;

async function verifyRamadhanStaffPin(pin) {
  const cleanPin = String(pin || "").trim();
  if (!cleanPin) return { ok: false, error: "PIN wajib diisi" };
  try {
    const res = await fetch(`${ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL}/auth-verify-pin`, {
      method: "POST",
      headers: staffAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        pin: cleanPin,
        mode: "user",
        username: state.user?.username || "",
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || (res.status === 401 ? "PIN salah" : `Verifikasi gagal (HTTP ${res.status})`) };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, error: "Gagal verifikasi PIN. Cek koneksi internet." };
  }
}

function openRamadhanPinModal({ title, confirmLabel = "Konfirmasi", confirmStyle = "", onVerified }) {
  ramadhanPinActionCallback = typeof onVerified === "function" ? onVerified : null;
  ramadhanPinVerifyBusy = false;
  const body = `
    <div id="ramadhanPinModalBox">
      <input
        id="ramadhanPinInput"
        type="password"
        inputmode="numeric"
        maxlength="12"
        autocomplete="off"
        placeholder="PIN"
        onkeydown="if(event.key==='Enter'){event.preventDefault();submitRamadhanPinModal();}"
        style="width:100%;height:44px;border-radius:12px;border:1.5px solid #cbd5e1;background:#fff;padding:0 12px;font-size:20px;font-weight:900;letter-spacing:5px;text-align:center;color:#0f172a;box-sizing:border-box;outline:none;"
      >
      <div id="ramadhanPinErr" class="ramadhan-pin-err"></div>
    </div>
  `;
  const actions = `
    <button type="button" class="btn" onclick="cancelRamadhanPinModal()" style="background:#ffffff;border:1.5px solid #c82014;color:#c82014;font-weight:700;border-radius:50px;">
      Batal
    </button>
    <button type="button" id="ramadhanPinConfirmBtn" data-label="${esc(confirmLabel)}" class="btn primary" onclick="submitRamadhanPinModal()" style="${confirmStyle || "background:#00754a;border:none;color:#ffffff;"}font-weight:700;border-radius:50px;">
      ${esc(confirmLabel)}
    </button>
  `;
  modal(title || "PIN", body, actions, "tx-modal ramadhan-pin-modal");
  setTimeout(() => {
    try {
      const inp = $("ramadhanPinInput");
      if (inp) inp.focus();
    } catch {}
  }, 80);
}

function cancelRamadhanPinModal() {
  ramadhanPinActionCallback = null;
  ramadhanPinVerifyBusy = false;
  try { closeModal(true); } catch {}
}

async function submitRamadhanPinModal() {
  if (ramadhanPinVerifyBusy) return;
  const inp = $("ramadhanPinInput");
  const errEl = $("ramadhanPinErr");
  const btn = $("ramadhanPinConfirmBtn");
  const pin = String(inp?.value || "").trim();
  if (!pin) {
    if (errEl) errEl.textContent = "PIN wajib diisi!";
    try { inp?.focus(); } catch {}
    return;
  }
  ramadhanPinVerifyBusy = true;
  if (errEl) errEl.textContent = "";
  const origLabel = btn?.dataset?.label || btn?.textContent || "Konfirmasi";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Memeriksa...";
  }
  const check = await verifyRamadhanStaffPin(pin);
  ramadhanPinVerifyBusy = false;
  if (!check.ok) {
    if (btn) {
      btn.disabled = false;
      btn.textContent = origLabel;
    }
    if (inp) {
      inp.value = "";
      try { inp.focus(); } catch {}
    }
    if (errEl) errEl.textContent = check.error || "PIN salah!";
    return;
  }
  const cb = ramadhanPinActionCallback;
  ramadhanPinActionCallback = null;
  try { closeModal(true); } catch {}
  if (typeof cb === "function") {
    await cb();
  }
}

function ramadhanRemoveItem(itemId) {
  const q = readRamadhanQueue();
  const idx = q.items.findIndex((x) => String(x.id) === String(itemId));
  if (idx < 0) return;
  const target = q.items[idx];
  const staffName = state.user?.name || state.user?.username || "Staff";
  const methodLabel = target.method === "edc" ? "Transfer" : "Tunai";
  openRamadhanPinModal({
    title: "Konfirmasi Hapus (PIN)",
    subtitle: `Masukkan PIN akun ${staffName} untuk menghapus #${idx + 1} Rp ${rp(target.amount)} (${methodLabel}).`,
    confirmLabel: "Hapus",
    confirmStyle: "background:#dc2626;border:none;color:#fff;",
    onVerified: () => {
      const latest = readRamadhanQueue();
      const nextItems = latest.items.filter((x) => String(x.id) !== String(itemId));
      if (nextItems.length === latest.items.length) return;
      latest.items = nextItems;
      ramadhanMarkQueueModified(latest);
      toast("Item antrean dihapus");
      render();
      scheduleRamadhanDraftSync(false);
    },
  });
}

function ramadhanClearQueue() {
  const q = summarizeRamadhanQueue();
  if (!q.itemCount) return;
  const staffName = state.user?.name || state.user?.username || "Staff";
  openRamadhanPinModal({
    title: "Kosongkan Antrean (PIN)",
    subtitle: `Masukkan PIN akun ${staffName} untuk mengosongkan ${q.itemCount} antrean (Total Rp ${rp(q.grandTotal)}) yang belum disetor.`,
    confirmLabel: "Kosongkan",
    confirmStyle: "background:#dc2626;border:none;color:#fff;",
    onVerified: () => {
      const latest = readRamadhanQueue();
      if (latest.activeQr?.depositId) {
        cancelRamadhanQrOnServer(latest.activeQr.depositId).catch(() => {});
      }
      writeRamadhanQueue({ dateKey: todayKey(), items: [], activeQr: null, replaceDepositId: "", updatedAtMs: Date.now() });
      toast("Antrean setoran dikosongkan");
      render();
      scheduleRamadhanDraftSync(true);
    },
  });
}

function stopRamadhanQrPolling() {
  if (ramadhanQrPollTimer) {
    clearInterval(ramadhanQrPollTimer);
    ramadhanQrPollTimer = null;
  }
}

function checkRamadhanSettledFromTxRows(rows) {
  const q = readRamadhanQueue();
  const activeId = q.activeQr?.depositId;
  if (!activeId || !Array.isArray(rows) || !rows.length) return;
  const hit = rows.some((r) => !deleted(r) && String(r.ramadhanDepositId || "") === activeId);
  if (hit) {
    handleRamadhanDepositSettled(activeId, true);
  }
}

function handleRamadhanDepositSettled(depositId, quietReload = false) {
  const q = readRamadhanQueue();
  const targetId = String(depositId || "");
  if (q.activeQr && q.activeQr.depositId && targetId && q.activeQr.depositId !== targetId) {
    return;
  }
  if (targetId && ramadhanLastSettledDepositId === targetId && !q.activeQr && !(q.items && q.items.length)) {
    try {
      if ($("ramadhanQrModalBox")) closeModal(true);
    } catch {}
    return;
  }
  if (targetId) ramadhanLastSettledDepositId = targetId;
  const doneAmount = Number(q.activeQr?.grandTotal || 0);
  stopRamadhanQrPolling();
  ramadhanDepositBusy = false;
  if (ramadhanDraftSyncTimer) {
    clearTimeout(ramadhanDraftSyncTimer);
    ramadhanDraftSyncTimer = null;
  }
  ramadhanDraftDirty = false;
  ramadhanDraftStatus = "synced";
  writeRamadhanQueue({ dateKey: todayKey(), items: [], activeQr: null, replaceDepositId: "", updatedAtMs: Date.now() }, true);
  try {
    fastCashierNominal = 0;
    if (typeof updateFastCashierDisplay === "function") updateFastCashierDisplay();
  } catch {}
  try {
    const hasOpenQrModal = Boolean($("ramadhanQrModalBox"));
    if (hasOpenQrModal) closeModal(true);
  } catch {}
  if (typeof hasRamadhanAccess === "function" && hasRamadhanAccess() && !["history", "unlock", "ppob_hub", "ppob", "zidstore", "instant_order"].includes(state.page)) {
    state.page = "ramadhan_cashier";
  }
  toast(`✓ Setoran${doneAmount > 0 ? ` Rp ${rp(doneAmount)}` : ""} sudah di-scan DeX & masuk Riwayat!`);
  if (!quietReload && typeof loadStaffData === "function") {
    loadStaffData({ skipFlush: true, silent: true }).catch(() => {});
  }
  render();
}

async function cancelRamadhanQrOnServer(depositId) {
  if (!depositId) return { ok: true };
  const res = await fetch(`${ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL}/ramadhan-deposit-cancel`, {
    method: "POST",
    headers: staffAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ depositId }),
  });
  const data = await res.json().catch(() => null);
  return { ok: Boolean(res.ok && data?.ok), status: res.status, data };
}

async function checkRamadhanDepositStatusOnce(manual = false) {
  const q = readRamadhanQueue();
  const activeId = q.activeQr?.depositId;
  if (!activeId) return;
  try {
    const res = await fetch(
      `${ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL}/ramadhan-deposit-status?depositId=${encodeURIComponent(activeId)}`,
      { headers: staffAuthHeaders() }
    );
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok || !data.deposit) {
      if (manual) toast(data?.error || "Status QR belum terbaca");
      return;
    }
    const st = data.deposit.status;
    if (st === "settled") {
      handleRamadhanDepositSettled(activeId, false);
    } else if (st === "canceled") {
      stopRamadhanQrPolling();
      q.activeQr = null;
      writeRamadhanQueue(q);
      try { if ($("ramadhanQrModalBox")) closeModal(true); } catch {}
      toast("QR sebelumnya dibatalkan. Silakan buat QR baru.", true);
      render();
    } else if (manual) {
      toast("QR masih menunggu di-scan scanner USB DeX");
    }
  } catch {
    if (manual) toast("Gagal cek status ke server");
  }
}

function startRamadhanQrPolling() {
  stopRamadhanQrPolling();
  ramadhanQrPollTimer = setInterval(() => {
    if (!$("ramadhanQrModalBox")) {
      stopRamadhanQrPolling();
      return;
    }
    checkRamadhanDepositStatusOnce(false);
  }, 2500);
}

async function cancelRamadhanQrAndResume() {
  const q = readRamadhanQueue();
  const activeId = q.activeQr?.depositId;
  stopRamadhanQrPolling();
  if (activeId) {
    showLoad(true);
    try {
      const res = await cancelRamadhanQrOnServer(activeId);
      if (res.status === 409 && res.data?.alreadySettled) {
        showLoad(false);
        return handleRamadhanDepositSettled(activeId, false);
      }
    } catch {}
    showLoad(false);
  }
  q.activeQr = null;
  q.replaceDepositId = "";
  writeRamadhanQueue(q);
  closeModal(true);
  toast("QR dibatalkan — silakan lanjut tambah transaksi");
  render();
}

function openRamadhanQrModal(dep) {
  if (!dep || !dep.qrCode) return;
  const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&margin=14&format=png&data=${encodeURIComponent(dep.qrCode)}`;
  const body = `
    <div id="ramadhanQrModalBox" style="text-align:center;">
      <div style="font-size:11px;font-weight:700;color:#006241;text-transform:uppercase;letter-spacing:0.06em;">QR Unik Sekali Pakai &middot; Mode Ramadhan</div>
      <div style="font-size:28px;font-weight:800;color:#1e3932;margin:4px 0;">Rp ${rp(dep.grandTotal || 0)}</div>
      <div style="font-size:11.5px;font-weight:600;color:rgba(0,0,0,0.58);margin-bottom:10px;">
        ${Number(dep.itemCount || 0)} trx &middot; Tunai <b style="color:#00754a">Rp ${rp(dep.cashTotal || 0)}</b>${Number(dep.edcTotal || 0) > 0 ? ` &middot; Transfer <b style="color:#8a6825">Rp ${rp(dep.edcTotal || 0)}</b>` : ""}
      </div>
      <div style="background:#ffffff;border:2px solid #00754a;border-radius:16px;padding:12px;display:inline-block;margin:4px auto 10px;">
        <img src="${qrImgUrl}" alt="QR Setoran Ramadhan" style="width:230px;height:230px;display:block;border-radius:8px;background:#fff;">
      </div>
      <div style="font-size:11px;font-family:monospace;color:rgba(0,0,0,0.58);margin-bottom:8px;">${esc(dep.depositId || "")}</div>
      <div style="padding:9px 12px;border-radius:12px;background:#d4e9e2;border:1px solid rgba(0,98,65,0.18);color:#1e3932;font-size:11.5px;font-weight:600;line-height:1.4;">
        Arahkan QR ini ke Scanner USB Samsung DeX.<br>
        Setelah berbunyi beep, antrean otomatis tersimpan &amp; reset ke Rp 0.
      </div>
    </div>
  `;
  const actions = `
    <button type="button" class="btn" onclick="cancelRamadhanQrAndResume()" style="background:#ffffff;border:1.5px solid #00754a;color:#00754a;font-weight:700;border-radius:50px;">
      + Tambah Transaksi
    </button>
    <button type="button" class="btn primary" onclick="checkRamadhanDepositStatusOnce(true)" style="background:#00754a;border:none;color:#ffffff;font-weight:700;border-radius:50px;">
      Cek Status Scan
    </button>
  `;
  modal("QR Setoran Ramadhan", body, actions, "tx-modal ramadhan-qr-modal");
  startRamadhanQrPolling();
}

function reopenActiveRamadhanQr() {
  const q = readRamadhanQueue();
  if (!q.activeQr) return toast("Belum ada QR aktif. Tekan SETOR dulu.");
  openRamadhanQrModal(q.activeQr);
  checkRamadhanDepositStatusOnce(false);
}

async function generateRamadhanDepositQr(skipPinCheck = false) {
  if (ramadhanDepositBusy) return;
  if (!hasRamadhanAccess()) {
    return toast("Mode Ramadhan khusus untuk user Mode Staff.");
  }
  const q = summarizeRamadhanQueue();
  if (!q.itemCount || q.grandTotal <= 0) {
    return toast("Belum ada transaksi untuk disetor!");
  }
  if (!canTx()) {
    return toast(txBlockedMessage());
  }
  if (!skipPinCheck) {
    const staffName = state.user?.name || state.user?.username || "Staff";
    const methodPart = `Tunai Rp ${rp(q.cashTotal)}${q.edcTotal > 0 ? ` · Transfer Rp ${rp(q.edcTotal)}` : ""}`;
    openRamadhanPinModal({
      title: "Konfirmasi Setor (PIN)",
      subtitle: `Masukkan PIN akun ${staffName} untuk membuat QR Setoran Rp ${rp(q.grandTotal)} (${q.itemCount} trx · ${methodPart}).`,
      confirmLabel: "Buat QR Setor",
      confirmStyle: "background:#00754a;border:none;color:#ffffff;",
      onVerified: () => generateRamadhanDepositQr(true),
    });
    return;
  }
  ramadhanDepositBusy = true;
  showLoad(true);
  try {
    const verified = await verifyTransactionAllowedServer(todayKey());
    if (!verified.ok) {
      showLoad(false);
      return toast(verified.msg || "Transaksi ditolak. Cek absen ulang.");
    }
    const res = await fetch(`${ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL}/ramadhan-deposit-create`, {
      method: "POST",
      headers: staffAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        sourceDateKey: q.dateKey || todayKey(),
        items: q.items,
        replaceDepositId: q.replaceDepositId || q.activeQr?.depositId || "",
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok || !data.deposit) {
      throw new Error(data?.error || "Gagal membuat QR setoran");
    }
    q.activeQr = data.deposit;
    q.replaceDepositId = "";
    q.updatedAtMs = Date.now();
    writeRamadhanQueue(q);
    scheduleRamadhanDraftSync(true);
    showLoad(false);
    render();
    openRamadhanQrModal(data.deposit);
  } catch (err) {
    showLoad(false);
    toast(err?.message || "Gagal membuat QR setoran", true);
  } finally {
    ramadhanDepositBusy = false;
  }
}

function openRamadhanPaymentModal() {
  if (!hasRamadhanAccess()) {
    return toast("Mode Ramadhan khusus untuk user Mode Staff.");
  }
  const amount = Math.round(Number(fastCashierNominal || 0));
  if (!amount || amount <= 0) {
    return toast("Masukkan nominal transaksi dulu!");
  }
  if (!canTx()) {
    return toast(txBlockedMessage());
  }
  const q = summarizeRamadhanQueue();
  if (q.isStaleDate) {
    return toast(`Ada sisa setoran tgl ${q.dateKey} belum di-scan DeX! Buat QR & setor dulu sisa kemarin.`);
  }
  const title = "Pilih Metode Pembayaran";
  const body = `
    <div style="text-align:center;padding:4px 0 16px;">
      <div style="font-size:11px;font-weight:700;color:rgba(0,0,0,0.58);text-transform:uppercase;letter-spacing:0.06em;">MASUK KOLOM SETORAN</div>
      <div style="font-size:32px;font-weight:800;color:#006241;letter-spacing:-0.02em;margin-top:2px;">Rp ${rp(amount)}</div>
    </div>
    <div class="payment-simple-choices">
      <button type="button" class="payment-simple-btn payment-simple-cash rmd-pay-cash" onclick="selectRamadhanPayment('cash')">
        <span>Tunai</span>
      </button>
      <button type="button" class="payment-simple-btn payment-simple-qris rmd-pay-edc" onclick="selectRamadhanPayment('edc')">
        <span>Transfer</span>
      </button>
    </div>
  `;
  const actions = `
    <button type="button" class="btn rmd-pay-cancel" onclick="closeModal(true)">
      Batal
    </button>
  `;
  modal(title, body, actions, "tx-modal payment-picker-modal ramadhan-pay-modal");
}

function selectRamadhanPayment(method) {
  closeModal(true);
  ramadhanAddItem(method === "edc" ? "edc" : "cash");
}

function renderRamadhanCashier() {
  if (!hasRamadhanAccess()) {
    return typeof renderFastCashier === "function" && state.user?.fastCashierAccess === true
      ? renderFastCashier()
      : home();
  }
  if (!isAttendanceFreeUser() && !todayAtt()) {
    return renderStaffAttendancePrompt();
  }
  if (!["history", "unlock", "ppob_hub", "ppob", "zidstore", "instant_order"].includes(state.page)) {
    state.page = "ramadhan_cashier";
  }
  syncRamadhanDraftFromCloud(false).catch(() => {});
  const meta = buildStaffQuickDashboardMeta();
  const q = summarizeRamadhanQueue();
  const rowsReversed = [...q.items].map((it, i) => ({ ...it, numIdx: i + 1 })).reverse();

  const staleBanner = q.isStaleDate
    ? `<div class="rmd-stale-banner">
        ⚠ Ada ${q.itemCount} transaksi tgl <b>${esc(q.dateKey)}</b> (Total Rp ${rp(q.grandTotal)}) belum disetor ke DeX. Klik tombol <b>SETOR</b> di bawah lalu scan di DeX sebelum input hari ini.
      </div>`
    : "";

  const activeQrBanner = q.activeQr
    ? `<div class="rmd-active-qr-banner" onclick="reopenActiveRamadhanQr()">
        <div class="rmd-active-qr-text">QR Setoran siap scan DeX &middot; Rp ${rp(q.activeQr.grandTotal || q.grandTotal)}</div>
        <span class="rmd-active-qr-btn">Buka QR</span>
      </div>`
    : "";

  const listHtml = rowsReversed.length
    ? rowsReversed.map((it) => {
        const isEdc = it.method === "edc";
        return `
          <div class="ramadhan-queue-row">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
              <span class="rmd-row-idx">#${it.numIdx}</span>
              <span class="num rmd-row-amt">Rp ${rp(it.amount)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
              <button type="button" class="ramadhan-method-toggle ${isEdc ? "edc" : "cash"}" onclick="ramadhanToggleItemMethod('${esc(it.id)}')" title="Ketuk untuk ubah Tunai / Transfer">${isEdc ? "Transfer ⇄" : "Tunai ⇄"}</button>
              <button type="button" class="ramadhan-del-btn" onclick="ramadhanRemoveItem('${esc(it.id)}')" aria-label="Hapus item">×</button>
            </div>
          </div>
        `;
      }).join("")
    : `<div class="rmd-empty">Belum ada antrean. Ketik nominal lalu tekan <b>BAYAR</b>.</div>`;

  page.innerHTML = `
    <div class="wrap fast-cashier-wrap ramadhan-mode-wrap" style="padding-top:10px;padding-bottom:120px;max-width:540px;margin:0 auto;">
      ${renderStaffQuickHeaderAndStatsHtml(meta)}
      ${staffWeatherAlertBanner()}
      ${staleBanner}
      ${activeQrBanner}

      <div class="edc-bca-card">
        <div class="edc-bca-header ramadhan-header-card">
          <div class="edc-bca-label-row">
            ${renderStaffQuickInlineStatsHtml(meta)}
            ${staffStoreInfoStrip()}
          </div>
          <div id="fastNominalDisplay" class="edc-bca-display">
            ${meta.displayVal}
          </div>
        </div>
        ${renderStaffQuickKeypadInnerHtml(meta.displayVal, meta.clearOpacity, "openRamadhanPaymentModal()", "Pilih Metode Pembayaran", "BAYAR", "ramadhan")}
      </div>

      <div class="ramadhan-deposit-card">
        <div class="rmd-deposit-head">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="rmd-deposit-title">Kolom Setoran</span>
            <span class="rmd-deposit-count">${q.itemCount} trx</span>
            <button type="button" id="ramadhanCloudStatusPill" onclick="manualSyncRamadhanDraft()" title="Ketuk untuk backup atau pulihkan antrean dari cloud" class="ramadhan-cloud-pill${ramadhanDraftStatus === "syncing" ? " is-syncing" : (ramadhanDraftStatus === "offline" ? " is-warn" : "")}">${ramadhanDraftStatus === "syncing" ? "⏳ Mencadangkan..." : (ramadhanDraftStatus === "offline" ? "⚠ Backup Lokal HP" : "☁ Backup Aman")}</button>
          </div>
          ${q.itemCount > 0 ? `<button type="button" class="rmd-clear-btn" onclick="ramadhanClearQueue()">Kosongkan</button>` : ""}
        </div>

        <div class="rmd-deposit-summary">
          <div>
            <div class="rmd-summary-k">Total Setoran</div>
            <div class="num rmd-summary-total">Rp ${rp(q.grandTotal)}</div>
          </div>
          <div class="rmd-summary-split">
            <div>Tunai: <b class="num rmd-split-cash">Rp ${rp(q.cashTotal)}</b></div>
            <div>Transfer: <b class="num rmd-split-edc">Rp ${rp(q.edcTotal)}</b></div>
          </div>
        </div>

        <div class="ramadhan-queue-list">
          ${listHtml}
        </div>
      </div>

      ${renderStaffQuickFooterHtml(meta)}
    </div>
  `;
}

// Global exposure for event handlers
window.fastCashierAddDigit = fastCashierAddDigit;
window.toggleRamadhanAutoThousands = toggleRamadhanAutoThousands;
window.fastCashierBackspace = fastCashierBackspace;
window.fastCashierClear = fastCashierClear;
window.submitFastCashierTx = submitFastCashierTx;
window.startFastCashierQris = startFastCashierQris;
window.finishStaffQris = finishStaffQris;
window.showFastCashierBonusDetail = showFastCashierBonusDetail;
window.openFastCashierPaymentModal = openFastCashierPaymentModal;
window.selectFastCashierPayment = selectFastCashierPayment;
window.ramadhanAddItem = ramadhanAddItem;
window.openRamadhanPaymentModal = openRamadhanPaymentModal;
window.selectRamadhanPayment = selectRamadhanPayment;
window.ramadhanToggleItemMethod = ramadhanToggleItemMethod;
window.ramadhanRemoveItem = ramadhanRemoveItem;
window.ramadhanClearQueue = ramadhanClearQueue;
window.submitRamadhanPinModal = submitRamadhanPinModal;
window.cancelRamadhanPinModal = cancelRamadhanPinModal;
window.generateRamadhanDepositQr = generateRamadhanDepositQr;
window.openRamadhanQrModal = openRamadhanQrModal;
window.cancelRamadhanQrAndResume = cancelRamadhanQrAndResume;
window.checkRamadhanDepositStatusOnce = checkRamadhanDepositStatusOnce;
window.reopenActiveRamadhanQr = reopenActiveRamadhanQr;
window.manualSyncRamadhanDraft = manualSyncRamadhanDraft;
window.triggerRamadhanNavSetor = triggerRamadhanNavSetor;

// Support physical keyboard / bluetooth keypad
window.addEventListener("keydown", (e) => {
  if (!["home", "fast_cashier", "ramadhan_cashier"].includes(state.page)) return;
  if (document.querySelector(".modal-wrap.show")) return;
  if (document.activeElement && ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
  if (e.key >= "0" && e.key <= "9") {
    fastCashierAddDigit(e.key);
  } else if (e.key === "Backspace") {
    fastCashierBackspace();
  } else if (e.key === "Escape" || e.key.toLowerCase() === "c") {
    fastCashierClear();
  } else if (e.key === "Enter") {
    if (isRamadhanCashierScreen()) openRamadhanPaymentModal();
    else if (!hasRamadhanAccess()) openFastCashierPaymentModal();
  }
});

// Reset nominal kalkulator kasir cepat ke 0 setiap kali halaman ditutup/pindah/refresh
window.addEventListener("pageshow", () => {
  try {
    fastCashierNominal = 0;
    if (typeof updateFastCashierDisplay === "function") updateFastCashierDisplay();
    if (hasRamadhanAccess()) syncRamadhanDraftFromCloud(true).catch(() => {});
  } catch (_) {}
});

window.addEventListener("pagehide", () => {
  if (ramadhanDraftDirty && hasRamadhanAccess()) {
    scheduleRamadhanDraftSync(true, true);
  }
});

window.addEventListener("online", () => {
  if (hasRamadhanAccess()) {
    if (ramadhanDraftDirty) scheduleRamadhanDraftSync(true, false);
    else syncRamadhanDraftFromCloud(true).catch(() => {});
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    try {
      fastCashierNominal = 0;
      if (typeof updateFastCashierDisplay === "function") updateFastCashierDisplay();
      if (ramadhanDraftDirty && hasRamadhanAccess()) {
        scheduleRamadhanDraftSync(true, true);
      }
    } catch (_) {}
  } else if (hasRamadhanAccess()) {
    syncRamadhanDraftFromCloud(false).catch(() => {});
  }
});

// =========================================================================
// PPOB (PRODUK DIGITAL DIGIFLAZZ) MODULE
// =========================================================================
const cleanUser = s => String(s || "").trim().toLowerCase().replace(/[^a-z0-9_.-]/g, "");
const dateKey = () => (typeof todayKey === "function" ? todayKey() : new Date().toISOString().slice(0, 10));
const dateId = k => (typeof dateID === "function" ? dateID(k) : String(k || ""));
const receiptLine = () => "--------------------------------";
const currentWibTimeLabel = () => (typeof timeNow === "function" ? timeNow() : (typeof timeID === "function" ? timeID(Date.now()) : new Date().toLocaleTimeString("id-ID")));
const DEFAULT_PPOB_PRODUCTS = [
  { sku: 's5', name: 'Telkomsel 5.000', brand: 'TELKOMSEL', category: 'Pulsa', price: 5255, desc: 'Pulsa Reguler Telkomsel', buyer_product_status: true, seller_product_status: true },

  { sku: 'i5', name: 'Indosat 5.000', brand: 'INDOSAT', category: 'Pulsa', price: 6605, desc: 'Pulsa Reguler Indosat IM3', buyer_product_status: true, seller_product_status: true },
  { sku: 'i10', name: 'Indosat 10.000', brand: 'INDOSAT', category: 'Pulsa', price: 11505, desc: 'Pulsa Reguler Indosat IM3', buyer_product_status: true, seller_product_status: true },
  { sku: 'i20', name: 'Indosat 20.000', brand: 'INDOSAT', category: 'Pulsa', price: 20510, desc: 'Pulsa Reguler Indosat IM3', buyer_product_status: true, seller_product_status: true },
  { sku: 'i25', name: 'Indosat 25.000', brand: 'INDOSAT', category: 'Pulsa', price: 25310, desc: 'Pulsa Reguler Indosat IM3', buyer_product_status: true, seller_product_status: true },
  { sku: 'i50', name: 'Indosat 50.000', brand: 'INDOSAT', category: 'Pulsa', price: 49595, desc: 'Pulsa Reguler Indosat IM3', buyer_product_status: true, seller_product_status: true },

  { sku: 'x5', name: 'XL 5.000', brand: 'XL', category: 'Pulsa', price: 5840, desc: 'Pulsa Reguler XL', buyer_product_status: true, seller_product_status: true },
  { sku: 'x10', name: 'XL 10.000', brand: 'XL', category: 'Pulsa', price: 10885, desc: 'Pulsa Reguler XL', buyer_product_status: true, seller_product_status: true },

  { sku: 'ax5', name: 'Axis 5.000', brand: 'AXIS', category: 'Pulsa', price: 5862, desc: 'Pulsa Reguler Axis', buyer_product_status: true, seller_product_status: true },
  { sku: 'ax10', name: 'Axis 10.000', brand: 'AXIS', category: 'Pulsa', price: 10469, desc: 'Pulsa Reguler Axis', buyer_product_status: true, seller_product_status: true },

  { sku: 't5', name: 'Three 5.000', brand: 'TRI', category: 'Pulsa', price: 5140, desc: 'Pulsa Reguler Tri', buyer_product_status: true, seller_product_status: true },
  { sku: 't10', name: 'Three 10.000', brand: 'TRI', category: 'Pulsa', price: 10155, desc: 'Pulsa Reguler Tri', buyer_product_status: true, seller_product_status: true },

  { sku: 'sm10', name: 'Smartfren 10.000', brand: 'SMARTFREN', category: 'Pulsa', price: 9962, desc: 'Pulsa Reguler Smartfren', buyer_product_status: true, seller_product_status: true },

  { sku: 'pln20', name: 'Token PLN 20.000', brand: 'PLN', category: 'PLN', price: 21970, desc: 'Token Listrik Prabayar PLN', buyer_product_status: true, seller_product_status: true },
  { sku: 'pln50', name: 'Token PLN 50.000', brand: 'PLN', category: 'PLN', price: 51855, desc: 'Token Listrik Prabayar PLN', buyer_product_status: true, seller_product_status: true },
  { sku: 'pln100', name: 'Token PLN 100.000', brand: 'PLN', category: 'PLN', price: 101699, desc: 'Token Listrik Prabayar PLN', buyer_product_status: true, seller_product_status: true },

  { sku: 'dana20', name: 'Saldo DANA 20.000', brand: 'DANA', category: 'E-Money', price: 20150, desc: 'Top Up Saldo DANA', buyer_product_status: true, seller_product_status: true },
  { sku: 'dana50', name: 'Saldo DANA 50.000', brand: 'DANA', category: 'E-Money', price: 50150, desc: 'Top Up Saldo DANA', buyer_product_status: true, seller_product_status: true },
  { sku: 'go50', name: 'GoPay 50.000', brand: 'GO PAY', category: 'E-Money', price: 51825, desc: 'Top Up Saldo GoPay', buyer_product_status: true, seller_product_status: true },
  { sku: 'go100', name: 'GoPay 100.000', brand: 'GO PAY', category: 'E-Money', price: 101825, desc: 'Top Up Saldo GoPay', buyer_product_status: true, seller_product_status: true },
  { sku: 'ovo50', name: 'OVO 50.000', brand: 'OVO', category: 'E-Money', price: 51425, desc: 'Top Up Saldo OVO', buyer_product_status: true, seller_product_status: true },
  { sku: 'ovo100', name: 'OVO 100.000', brand: 'OVO', category: 'E-Money', price: 101425, desc: 'Top Up Saldo OVO', buyer_product_status: true, seller_product_status: true },
  { sku: 'shopee50', name: 'ShopeePay 50.000', brand: 'SHOPEE PAY', category: 'E-Money', price: 51025, desc: 'Top Up Saldo ShopeePay', buyer_product_status: true, seller_product_status: true },
  { sku: 'shopee100', name: 'ShopeePay 100.000', brand: 'SHOPEE PAY', category: 'E-Money', price: 101000, desc: 'Top Up Saldo ShopeePay', buyer_product_status: true, seller_product_status: true }
];

let ppobState = {
  tab: "pulsa", // 'pulsa', 'data', 'pln', 'emoney'
  brand: "",
  customerNo: "",
  search: "",
  products: [...DEFAULT_PPOB_PRODUCTS],
  selectedProduct: null,
  loading: false,
  markup: 1500,
  roundUpTo: 1000,
  priceBaseMode: "nominal",
  customPrices: {},
  visibleMenus: digitalVisibleMenusState.ppob,
  balance: null,
  ppobPublicIp: "",
  ppobLocalIp: "192.168.1.100",
  ppobPort: 3001
};
try {
  const cachedPpobIp = JSON.parse(localStorage.getItem("rocky_ppob_ip_settings_v1") || "null");
  if (cachedPpobIp && typeof cachedPpobIp === "object") {
    if (cachedPpobIp.ppobPublicIp) ppobState.ppobPublicIp = String(cachedPpobIp.ppobPublicIp);
    if (cachedPpobIp.ppobLocalIp !== undefined) ppobState.ppobLocalIp = String(cachedPpobIp.ppobLocalIp);
    if (cachedPpobIp.ppobPort) ppobState.ppobPort = Number(cachedPpobIp.ppobPort) || 3001;
  }
} catch (e) {}

function normalizeStaffPpobHost(raw, defaultPort = 3001) {
  const clean = String(raw || "").trim().replace(/\/+$/, "");
  if (!clean) return "";
  if (/^https?:\/\//i.test(clean)) return clean;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(:\d+)?$/i.test(clean) && !/^\d+\.\d+\.\d+\.\d+/.test(clean)) {
    return clean.includes(":") ? `http://${clean}` : `https://${clean}`;
  }
  if (clean.includes(":")) return `http://${clean}`;
  return `http://${clean}:${defaultPort}`;
}

function buildStaffPpobProxyHosts() {
  const port = Number(ppobState.ppobPort || 3001) || 3001;
  const pubParts = String(ppobState.ppobPublicIp || "").split(",").map(x => normalizeStaffPpobHost(x, port)).filter(Boolean);
  const locParts = String(ppobState.ppobLocalIp || "").split(",").map(x => normalizeStaffPpobHost(x, port)).filter(Boolean);
  const httpsFirst = [...locParts, ...pubParts].filter(u => u.startsWith("https://"));
  const all = [
    ...httpsFirst,
    `http://127.0.0.1:${port}`,
    ...locParts,
    ...pubParts,
    `http://192.168.1.100:${port}`
  ];
  return [...new Set(all.filter(Boolean))];
}

// === JEMBATAN NATIVE APK ANDROID (TRX V3) & PELACAK IP WIFI STAFF OTOMATIS ===
const pendingNativeDigiCallbacks = new Map();
window.__onNativeDigiflazzCallback = (callbackId, jsonStr) => {
  const entry = pendingNativeDigiCallbacks.get(String(callbackId));
  if (!entry) return;
  pendingNativeDigiCallbacks.delete(String(callbackId));
  clearTimeout(entry.timer);
  try {
    entry.resolve(typeof jsonStr === "string" ? JSON.parse(jsonStr) : jsonStr);
  } catch (e) {
    entry.resolve({ ok: false, error: "Gagal membaca respons APK" });
  }
};

function hasNativeAndroidDigiflazzBridge() {
  try {
    return Boolean(
      window.Android &&
      typeof window.Android.digiflazzChargeAsync === "function" &&
      (typeof window.Android.hasDigiflazzBridge !== "function" ||
        window.Android.hasDigiflazzBridge() === true)
    );
  } catch (e) {
    return false;
  }
}

function invokeNativeAndroidBridge(methodName, ...args) {
  return new Promise((resolve) => {
    if (!window.Android || typeof window.Android[methodName] !== "function") {
      return resolve(null);
    }
    const cbId = `ndigi_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const timer = setTimeout(() => {
      pendingNativeDigiCallbacks.delete(cbId);
      resolve({ ok: false, error: "Waktu koneksi ke Digiflazz habis (timeout)" });
    }, 18000);
    pendingNativeDigiCallbacks.set(cbId, { resolve, timer });
    try {
      window.Android[methodName](cbId, ...args);
    } catch (err) {
      clearTimeout(timer);
      pendingNativeDigiCallbacks.delete(cbId);
      resolve({ ok: false, error: err?.message || "Bridge error" });
    }
  });
}

let staffIpSyncBusy = false;
let lastStaffIpSyncedValue = "";
let lastStaffIpSyncedAtMs = 0;
let lastStaffVersionSyncSignature = "";

function getNativeStaffApkInfo() {
  const bridges = [window.AndroidStaff, window.Android].filter(Boolean);
  let apkVersionName = "";
  let apkVersionCode = 0;
  const hasBridge = hasNativeAndroidDigiflazzBridge();
  for (const b of bridges) {
    try {
      if (!apkVersionName && typeof b.getAppVersionName === "function") {
        apkVersionName = String(b.getAppVersionName() || "").trim();
      }
    } catch (e) {}
    try {
      if (!apkVersionCode && typeof b.getAppVersionCode === "function") {
        apkVersionCode = Number(b.getAppVersionCode() || 0) || 0;
      }
    } catch (e) {}
  }
  return { hasBridge, apkVersionName, apkVersionCode };
}

// === CHECKER & DOWNLOADER UPDATE APK KASIR STAFF (Toko_Rocky_Apk) ===
var STAFF_APK_RELEASE_DOC_ID = "__staff_apk_release";
var STAFF_APK_RELEASE_CACHE_KEY = "rocky_staff_apk_release_v1";
var STAFF_APK_RELEASES_URL = "https://github.com/idhamkhalid24/Toko_Rocky_Apk/releases";
var cachedStaffApkRelease = null; // var: dibaca renderLogin sebelum baris ini jalan
try {
  const rawApkCache = localStorage.getItem(STAFF_APK_RELEASE_CACHE_KEY);
  if (rawApkCache) cachedStaffApkRelease = JSON.parse(rawApkCache);
} catch (e) {}
let lastStaffApkCheckAtMs = 0;
let lastPromptedStaffApkCode = 0;
let staffApkModalVisible = false;
let staffApkDownloadBusy = false;

function getNativeApkBridge() {
  return [window.AndroidStaff, window.Android].find(
    (b) => b && (typeof b.downloadAndInstallApk === "function" || typeof b.openUrl === "function" || typeof b.openExternalUrl === "function")
  ) || null;
}

function getNativeApkInstallerBridge() {
  return [window.AndroidStaff, window.Android].find(
    (b) => b && typeof b.downloadAndInstallApk === "function"
  ) || null;
}

function getStaffApkUpdateStatus() {
  const apkInfo = getNativeStaffApkInfo();
  const rel = cachedStaffApkRelease || {};
  const targetCode = Number(rel.versionCode || 0);
  const targetName = String(rel.versionName || "").trim();
  const downloadUrl = String(rel.downloadUrl || "").trim();
  const releaseUrl = String(rel.releaseUrl || STAFF_APK_RELEASES_URL).trim() || STAFF_APK_RELEASES_URL;
  const available = Boolean(
    apkInfo.apkVersionCode > 0 &&
    targetCode > apkInfo.apkVersionCode &&
    /^https:\/\//i.test(downloadUrl)
  );
  return {
    available,
    currentCode: apkInfo.apkVersionCode,
    currentName: apkInfo.apkVersionName || String(apkInfo.apkVersionCode || "-"),
    versionCode: targetCode,
    versionName: targetName || String(targetCode || ""),
    downloadUrl,
    releaseUrl,
    notes: String(rel.notes || "").trim(),
    mandatory: rel.mandatory === true,
    hasNativeInstaller: Boolean(getNativeApkInstallerBridge()),
  };
}

function updateStaffApkVersionCornerBadge() {
  if (typeof document === "undefined" || !document.body) return;
  const st = getStaffApkUpdateStatus();
  let el = document.getElementById("staffApkVersionBadge");
  if (!st || !(st.currentCode > 0)) {
    if (el) el.style.display = "none";
    return;
  }
  const navEl = document.getElementById("nav");
  const inNav = Boolean(navEl && state.user && navEl.style.display !== "none");
  const parent = inNav ? navEl : document.body;
  if (!el) {
    el = document.createElement("div");
    el.id = "staffApkVersionBadge";
    el.className = "apk-corner-badge";
    el.setAttribute("aria-hidden", "true");
  }
  if (el.parentElement !== parent) {
    parent.appendChild(el);
  }
  const isLatest = !st.available && st.versionCode > 0 && st.currentCode >= st.versionCode;
  el.textContent = isLatest ? "Latest" : `v${st.currentName}`;
  el.classList.toggle("is-latest", isLatest);
  el.classList.toggle("in-nav", inNav);
  el.style.display = "block";
}

function staffApkUpdateBanner() {
  const st = getStaffApkUpdateStatus();
  if (!st.available) return "";
  const isMand = st.mandatory === true;
  return `
    <div onclick="openStaffApkUpdateModal()" style="margin-bottom:10px;background:${isMand ? "linear-gradient(135deg,#fef2f2,#fee2e2)" : "linear-gradient(135deg,#eff6ff,#dbeafe)"};border:1.5px solid ${isMand ? "#f87171" : "#60a5fa"};border-radius:16px;padding:11px 13px;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;box-shadow:0 4px 12px rgba(37,99,235,0.12);">
      <div style="min-width:0;flex:1;">
        <div style="font-size:11px;font-weight:900;color:${isMand ? "#991b1b" : "#1e3a8a"};display:flex;align-items:center;gap:6px;">
          <span>${isMand ? "WAJIB UPDATE APK" : "UPDATE APK TERSEDIA"}</span>
          <span style="background:${isMand ? "#dc2626" : "#2563eb"};color:#fff;font-size:9.5px;padding:1px 6px;border-radius:999px;">v${esc(st.versionName)}</span>
        </div>
        <div style="font-size:11px;color:${isMand ? "#b91c1c" : "#1d4ed8"};font-weight:700;margin-top:3px;line-height:1.35;">
          APK HP sekarang v${esc(st.currentName)} &rarr; versi baru v${esc(st.versionName)}${st.notes ? ` · ${esc(st.notes.slice(0, 70))}` : ""}
        </div>
      </div>
      <button type="button" onclick="event.stopPropagation();openStaffApkUpdateModal()" style="background:${isMand ? "#dc2626" : "#2563eb"};color:#fff;border:none;border-radius:10px;padding:8px 11px;font-size:11px;font-weight:900;white-space:nowrap;cursor:pointer;flex-shrink:0;">
        Update APK
      </button>
    </div>
  `;
}

function updateStaffApkProgressUi(evt = {}) {
  const wrap = document.getElementById("staffApkProgressWrap");
  const bar = document.getElementById("staffApkProgressBar");
  const txt = document.getElementById("staffApkProgressText");
  const btn = document.getElementById("staffApkDownloadBtn");
  const status = String(evt.status || "").toLowerCase();

  if (status === "starting" || status === "downloading") {
    staffApkDownloadBusy = true;
    const pct = Math.max(0, Math.min(100, Number(evt.percent || 0)));
    if (wrap) wrap.style.display = "block";
    if (bar) bar.style.width = `${pct}%`;
    if (txt) {
      const mbDone = evt.downloadedBytes ? (Number(evt.downloadedBytes) / (1024 * 1024)).toFixed(1) : "0.0";
      const mbTotal = evt.totalBytes > 0 ? ` / ${(Number(evt.totalBytes) / (1024 * 1024)).toFixed(1)} MB` : " MB";
      txt.textContent = evt.totalBytes > 0 ? `Mengunduh APK... ${pct}% (${mbDone}${mbTotal})` : `Mengunduh APK... (${mbDone} MB)`;
    }
    if (btn) {
      btn.disabled = true;
      btn.textContent = `Mengunduh ${pct}%...`;
    }
    return;
  }

  staffApkDownloadBusy = false;
  if (btn) {
    btn.disabled = false;
    btn.textContent = getNativeApkInstallerBridge() ? "Download & Update Sekarang (Otomatis)" : "Download APK Sekarang";
  }

  if (status === "installing") {
    if (wrap) wrap.style.display = "block";
    if (bar) bar.style.width = "100%";
    if (txt) txt.textContent = "✅ Selesai diunduh! Ketuk Pasang / Update pada popup Android.";
    toast("Selesai download! Pilih Update pada popup Android.");
  } else if (status === "permission_required") {
    if (wrap) wrap.style.display = "block";
    if (txt) txt.textContent = evt.message || "Aktifkan izin 'Install aplikasi tidak dikenal', lalu klik Download lagi.";
    toast("Izinkan install aplikasi dulu di Pengaturan HP", true);
  } else if (status === "error") {
    if (wrap) wrap.style.display = "block";
    if (txt) txt.textContent = "⚠️ " + (evt.message || "Gagal mengunduh APK.");
    toast(evt.message || "Gagal mengunduh APK", true);
  }
}

window.__onNativeApkUpdateEvent = (payload) => {
  try {
    const evt = typeof payload === "string" ? JSON.parse(payload) : (payload || {});
    updateStaffApkProgressUi(evt);
  } catch (e) {}
};

function openStaffApkExternalUrl(url) {
  const target = String(url || "").trim();
  if (!target) return toast("Link APK belum tersedia");
  const bridge = getNativeApkBridge();
  if (bridge && typeof bridge.openUrl === "function") {
    bridge.openUrl(target);
    return;
  }
  if (bridge && typeof bridge.openExternalUrl === "function") {
    bridge.openExternalUrl(target);
    return;
  }
  window.open(target, "_blank", "noopener");
}

window.startStaffApkDownload = () => {
  const st = getStaffApkUpdateStatus();
  if (!st.downloadUrl) return toast("Link download APK belum diset Admin");
  const installer = getNativeApkInstallerBridge();
  if (installer && typeof installer.downloadAndInstallApk === "function") {
    try {
      if (typeof installer.canInstallPackages === "function" && !installer.canInstallPackages()) {
        if (typeof installer.openInstallUnknownAppsSettings === "function") {
          installer.openInstallUnknownAppsSettings();
        }
        updateStaffApkProgressUi({
          status: "permission_required",
          message: "Aktifkan izin 'Install dari sumber ini' untuk Rocky Staff, lalu kembali ke sini dan tap tombol Download lagi.",
        });
        return;
      }
      updateStaffApkProgressUi({ status: "starting", percent: 0, downloadedBytes: 0, totalBytes: 0 });
      installer.downloadAndInstallApk(st.downloadUrl, `RockyStaff-v${st.versionName}.apk`);
      return;
    } catch (e) {
      updateStaffApkProgressUi({ status: "error", message: e?.message || "Gagal memulai download native" });
    }
  }
  openStaffApkExternalUrl(st.downloadUrl);
  toast("Download APK dimulai...");
};

function isStaffApkMandatoryBlocked() {
  try {
    const st = getStaffApkUpdateStatus();
    return Boolean(st && st.available && st.mandatory);
  } catch (e) {
    return false;
  }
}

function applyStaffApkReleaseData(data, { openPrompt = true } = {}) {
  if (!data || typeof data !== "object") return getStaffApkUpdateStatus();
  cachedStaffApkRelease = data;
  try {
    localStorage.setItem(STAFF_APK_RELEASE_CACHE_KEY, JSON.stringify(cachedStaffApkRelease));
  } catch (e) {}
  const st = getStaffApkUpdateStatus();
  if (st.available) {
    render();
    if (openPrompt && st.mandatory) {
      lastPromptedStaffApkCode = st.versionCode;
      setTimeout(() => {
        if (!document.querySelector("#modal .apk-update-mandatory")) {
          openStaffApkUpdateModal();
        }
      }, 150);
    }
  } else if (document.querySelector("#modal .apk-update-mandatory")) {
    staffApkModalVisible = false;
    closeModal(true, true);
    render();
  }
  return st;
}

window.dismissStaffApkUpdateModal = () => {
  const st = getStaffApkUpdateStatus();
  if (st.mandatory) {
    toast("Update APK ini wajib dilakukan terlebih dahulu");
    return;
  }
  staffApkModalVisible = false;
  closeModal(true);
};

window.openStaffApkUpdateModal = () => {
  const st = getStaffApkUpdateStatus();
  if (!st.available) return;
  staffApkModalVisible = true;
  const body = `
    <div style="display:flex;flex-direction:column;gap:10px;padding:4px 0;">
      <div style="background:${st.mandatory ? "#fef2f2" : "#eff6ff"};border:1.5px solid ${st.mandatory ? "#fca5a5" : "#93c5fd"};border-radius:14px;padding:12px;">
        <div style="font-size:12px;font-weight:900;color:${st.mandatory ? "#991b1b" : "#1e3a8a"};">
          ${st.mandatory ? "⚠️ Update Wajib Dipasang" : "🚀 Versi Baru APK Kasir Tersedia"}
        </div>
        <div style="font-size:12px;color:#334155;margin-top:6px;line-height:1.45;">
          • Versi terpasang di HP: <b>v${esc(st.currentName)}</b> (code ${esc(String(st.currentCode))})<br>
          • Versi terbaru tersedia: <b style="color:#059669;">v${esc(st.versionName)}</b> (code ${esc(String(st.versionCode))})
        </div>
        ${st.notes ? `<div style="margin-top:8px;padding:8px 10px;background:#fff;border-radius:10px;border:1px solid #e2e8f0;font-size:11.5px;color:#0f172a;"><b>Catatan Update:</b><br>${esc(st.notes)}</div>` : ""}
      </div>

      <div id="staffApkProgressWrap" style="display:none;background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:10px;">
        <div id="staffApkProgressText" style="font-size:11.5px;font-weight:800;color:#1e40af;margin-bottom:6px;">Menyiapkan download...</div>
        <div style="height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
          <div id="staffApkProgressBar" style="height:100%;width:0%;background:linear-gradient(90deg,#2563eb,#10b981);transition:width 0.2s;"></div>
        </div>
      </div>

      <button id="staffApkDownloadBtn" type="button" onclick="startStaffApkDownload()" style="width:100%;height:48px;border:none;border-radius:14px;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;font-size:13.5px;font-weight:900;cursor:pointer;box-shadow:0 4px 12px rgba(37,99,235,0.25);">
        ${st.hasNativeInstaller ? "Download & Update Sekarang (Otomatis)" : "Download APK Sekarang"}
      </button>
    </div>
  `;
  const actions = st.mandatory
    ? ""
    : `<button type="button" class="btn" onclick="dismissStaffApkUpdateModal()">Nanti Saja</button>`;
  modal("Update APK Kasir Staff", body, actions, st.mandatory ? "apk-update-modal apk-update-mandatory" : "apk-update-modal");
  if (st.mandatory) {
    const closeBtn = document.querySelector("#modal .modal-head .icon");
    if (closeBtn) closeBtn.style.display = "none";
  }
};

async function checkStaffApkRelease(force = false) {
  const now = Date.now();
  if (!force && lastStaffApkCheckAtMs && now - lastStaffApkCheckAtMs < 30 * 1000) {
    const cachedSt = getStaffApkUpdateStatus();
    if (cachedSt.available && cachedSt.mandatory && !document.querySelector("#modal .apk-update-mandatory")) {
      openStaffApkUpdateModal();
    }
    return cachedSt;
  }
  lastStaffApkCheckAtMs = now;
  try {
    const snap = await getDocFromServer(doc(db, "closings", STAFF_APK_RELEASE_DOC_ID)).catch(() => null);
    if (snap && snap.exists()) {
      return applyStaffApkReleaseData(snap.data() || null, { openPrompt: true });
    }
  } catch (e) {}

  const st = getStaffApkUpdateStatus();
  if (st.available) {
    render();
    if (st.mandatory) {
      lastPromptedStaffApkCode = st.versionCode;
      setTimeout(() => {
        if (!document.querySelector("#modal .apk-update-mandatory")) {
          openStaffApkUpdateModal();
        }
      }, 150);
    }
  }
  return st;
}

async function detectCurrentStaffPublicIpv4() {
  if (window.Android && typeof window.Android.getPublicIpv4Async === "function") {
    const res = await invokeNativeAndroidBridge("getPublicIpv4Async");
    if (res && res.ok && res.ip) return String(res.ip).trim();
  }
  const urls = [
    "https://api4.ipify.org?format=json",
    "https://api.ipify.org?format=json"
  ];
  for (const u of urls) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(4000) });
      if (r.ok) {
        const j = await r.json();
        if (j && j.ip) return String(j.ip).trim();
      }
    } catch (e) {}
  }
  return "";
}

async function syncStaffPublicIpToDb(force = false, overrideBlockedIp = "") {
  if (!state.user || !state.user.username) return;
  const uname = cleanUser(state.user.username);
  if (!uname || String(state.user.role || "").toLowerCase() === "admin") return;
  if (staffIpSyncBusy && !overrideBlockedIp) return;

  const nowMs = Date.now();
  const webVersion = String(window.__APP_VERSION__ || "").trim();
  const apkInfo = getNativeStaffApkInfo();
  const versionSig = [
    uname,
    webVersion,
    apkInfo.apkVersionName,
    apkInfo.apkVersionCode,
    apkInfo.hasBridge ? "1" : "0",
  ].join("|");
  const needsVersionSync = versionSig !== lastStaffVersionSyncSignature;
  const ipCooldownOk = !force && !overrideBlockedIp && lastStaffIpSyncedAtMs && (nowMs - lastStaffIpSyncedAtMs < 5 * 60 * 1000);

  if (ipCooldownOk && !needsVersionSync) {
    return;
  }

  staffIpSyncBusy = true;
  try {
    const detectedIp = (ipCooldownOk && !overrideBlockedIp)
      ? ""
      : (overrideBlockedIp || (await detectCurrentStaffPublicIpv4()));

    const ipUnchangedRecent = Boolean(
      detectedIp &&
      !force &&
      !overrideBlockedIp &&
      detectedIp === lastStaffIpSyncedValue &&
      nowMs - lastStaffIpSyncedAtMs < 15 * 60 * 1000
    );

    if ((!detectedIp || ipUnchangedRecent) && !needsVersionSync) {
      return;
    }

    const patch = {
      hasNativePpobApk: apkInfo.hasBridge,
      staffWebVersion: webVersion || null,
      staffApkVersionName: apkInfo.apkVersionName || null,
      staffApkVersionCode: apkInfo.apkVersionCode || null,
      staffClientUpdatedAtMs: nowMs,
    };
    if (detectedIp && !ipUnchangedRecent) {
      const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      const netType = String(conn?.type || conn?.effectiveType || "").toLowerCase();
      patch.lastPublicIp = detectedIp;
      patch.lastIpNetworkType = netType || "online";
      patch.lastIpUpdatedAtMs = nowMs;
    }
    if (overrideBlockedIp) {
      patch.lastDigiBlockedIp = overrideBlockedIp;
    }

    await setDoc(doc(db, "users", uname), patch, { merge: true });
    if (state.user && cleanUser(state.user.username) === uname) {
      Object.assign(state.user, patch);
    }
    lastStaffVersionSyncSignature = versionSig;
    if (detectedIp) {
      lastStaffIpSyncedValue = detectedIp;
      lastStaffIpSyncedAtMs = nowMs;
    }
  } catch (e) {
    // Abaikan error jaringan latar belakang
  } finally {
    staffIpSyncBusy = false;
  }
}

try {
  window.addEventListener("online", () => {
    setTimeout(() => {
      syncStaffPublicIpToDb(true);
      checkStaffApkRelease(false);
    }, 1200);
  });
  window.addEventListener("focus", () => {
    if (state.user) checkStaffApkRelease(false);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && state.user) {
      checkStaffApkRelease(false);
    }
  });
} catch (e) {}

function extractStaffPpobNominal(item) {
  if (!item) return 0;
  const cat = String(item.category || "").toLowerCase().trim();
  if (item.package_code || cat === "akrab" || cat === "data" || cat.includes("kuota") || cat.includes("paket")) {
    return 0;
  }
  const name = String(item.name || "");
  const dotted = name.match(/(\d{1,3}(?:\.\d{3})+)(?!\s*(?:gb|mb|kb|tb|hari|hr|jam|menit|mnt))/i);
  if (dotted) {
    const val = Number(dotted[1].replace(/\./g, ""));
    if (Number.isFinite(val) && val >= 500) return val;
  }
  const isNominalCat = cat === "pulsa" || cat === "pln" || cat === "e-money" || cat === "emoney" || cat.includes("wallet") || cat.includes("money") || cat.includes("listrik");
  if (isNominalCat) {
    const kMatch = name.match(/\b(\d{1,4})\s*k\b/i);
    if (kMatch) {
      const val = Number(kMatch[1]) * 1000;
      if (Number.isFinite(val) && val >= 500) return val;
    }
    const plain = name.match(/\b(\d{4,7})\b(?!\s*(?:gb|mb|kb|tb|hari|hr|jam|menit|mnt))/i);
    if (plain) {
      const val = Number(plain[1]);
      if (Number.isFinite(val) && val >= 1000 && !(val >= 2020 && val <= 2035)) return val;
    }
  }
  return 0;
}

function getPpobSellPrice(p) {
  if (!p) return 0;
  const sku = String(p.sku || "");
  const custom = ppobState.customPrices && Number(ppobState.customPrices[sku] || 0);
  if (custom && custom > 0) return custom;

  const modal = Number(p.price || 0);
  const baseMode = String(ppobState.priceBaseMode || "nominal");
  const nom = baseMode === "nominal" ? extractStaffPpobNominal(p) : 0;
  const base = nom > 0 ? nom : modal;
  const markup = Number(ppobState.markup !== undefined ? ppobState.markup : 1500);
  let sell = base + markup;
  const roundTo = Number(ppobState.roundUpTo || 0);
  if (roundTo > 0) {
    sell = Math.ceil(sell / roundTo) * roundTo;
  }
  return sell;
}

const PPOB_PREFIX_MAP = {
  "0811": "TELKOMSEL", "0812": "TELKOMSEL", "0813": "TELKOMSEL", "0821": "TELKOMSEL", "0822": "TELKOMSEL", "0823": "TELKOMSEL", "0851": "TELKOMSEL", "0852": "TELKOMSEL", "0853": "TELKOMSEL",
  "0814": "INDOSAT", "0815": "INDOSAT", "0816": "INDOSAT", "0855": "INDOSAT", "0856": "INDOSAT", "0857": "INDOSAT", "0858": "INDOSAT",
  "0817": "XL", "0818": "XL", "0819": "XL", "0859": "XL", "0877": "XL", "0878": "XL",
  "0831": "AXIS", "0832": "AXIS", "0833": "AXIS", "0838": "AXIS",
  "0895": "TRI", "0896": "TRI", "0897": "TRI", "0898": "TRI", "0899": "TRI",
  "0881": "SMARTFREN", "0882": "SMARTFREN", "0883": "SMARTFREN", "0884": "SMARTFREN", "0885": "SMARTFREN", "0886": "SMARTFREN", "0887": "SMARTFREN", "0888": "SMARTFREN", "0889": "SMARTFREN"
};

function detectPhoneBrand(phone) {
  const p = String(phone || "").replace(/[^0-9]/g, "").slice(0, 4);
  return PPOB_PREFIX_MAP[p] || "";
}

function applyPpobSettingsDoc(s = {}) {
  const prevMenusJson = JSON.stringify(digitalVisibleMenusState.ppob);
  const nextMenus = normalizeStaffVisibleMenus(s?.visibleMenus, PPOB_TABS);
  digitalVisibleMenusState.ppob = nextMenus;
  if (typeof ppobState !== "undefined") {
    ppobState.visibleMenus = nextMenus;
    if (s && typeof s === "object") {
      if (s.markup !== undefined) ppobState.markup = Number(s.markup);
      if (s.roundUpTo !== undefined) ppobState.roundUpTo = Number(s.roundUpTo);
      if (s.priceBaseMode !== undefined) ppobState.priceBaseMode = s.priceBaseMode === "modal" ? "modal" : "nominal";
      if (s.customPrices && typeof s.customPrices === "object") ppobState.customPrices = { ...s.customPrices };
      if (s.ppobConnectionMode) ppobState.ppobConnectionMode = String(s.ppobConnectionMode).trim().toLowerCase();
      if (s.ppobPublicIp) ppobState.ppobPublicIp = String(s.ppobPublicIp).trim();
      if (s.ppobLocalIp !== undefined) ppobState.ppobLocalIp = String(s.ppobLocalIp).trim();
      if (s.ppobPort) ppobState.ppobPort = Number(s.ppobPort) || 3001;
      try {
        localStorage.setItem("rocky_ppob_ip_settings_v1", JSON.stringify({
          ppobConnectionMode: ppobState.ppobConnectionMode || "",
          ppobPublicIp: ppobState.ppobPublicIp,
          ppobLocalIp: ppobState.ppobLocalIp,
          ppobPort: ppobState.ppobPort
        }));
      } catch (eLs) {}
    }
  }
  try {
    localStorage.setItem("rocky_ppob_visible_menus_v1", JSON.stringify(nextMenus));
  } catch (eLs) {}
  ensureValidPpobTab();
  return prevMenusJson !== JSON.stringify(nextMenus);
}

async function loadPpobProductsFromDb() {
  ppobState.loading = true;
  let menusChanged = false;
  try {
    const [prodSnap, setSnap] = await Promise.all([
      getDocFromServer(doc(db, "closings", "__ppob_products")).catch(() => null),
      getDocFromServer(doc(db, "closings", "__ppob_settings")).catch(() => null)
    ]);
    if (prodSnap && prodSnap.exists() && prodSnap.data()?.products && prodSnap.data().products.length > 0) {
      ppobState.products = prodSnap.data().products;
    }
    if (setSnap && setSnap.exists()) {
      menusChanged = applyPpobSettingsDoc(setSnap.data() || {});
    } else {
      menusChanged = applyPpobSettingsDoc({});
    }
  } catch (e) {
    console.warn("Gagal load produk PPOB:", e);
  } finally {
    ppobState.loading = false;
  }
  return menusChanged;
}

function getPpobCategoryTab(p) {
  const cat = String(p?.category || "").toLowerCase().trim();
  const brand = String(p?.brand || "").toUpperCase().trim();
  if (cat === "pln" || cat.includes("pln") || cat.includes("listrik") || brand === "PLN") return "pln";
  if (cat === "e-money" || cat === "emoney" || cat.includes("money") || cat.includes("wallet")) return "emoney";
  if (cat === "data" || cat.includes("data") || cat.includes("kuota") || cat.includes("internet") || (cat.includes("paket") && !cat.includes("pulsa"))) return "data";
  if (cat === "pulsa" || cat.includes("pulsa")) return "pulsa";
  return "other";
}

function normalizeDigitalSearchTokens(query) {
  return String(query || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
}

function matchesStaffDigitalSearch(item, query, extraText = "") {
  const tokens = normalizeDigitalSearchTokens(query);
  if (!tokens.length) return true;
  const haystack = [
    extraText,
    item?.name,
    item?.sku,
    item?.code,
    item?.package_code,
    item?.brand,
    item?.sub_category,
    item?.category,
    item?.desc,
    item?.description
  ].map(v => String(v || "").toLowerCase()).join(" ");
  return tokens.every(tok => haystack.includes(tok));
}

function matchesDetectedPhoneBrand(itemBrand, customerNo) {
  const detected = detectPhoneBrand(customerNo);
  if (!detected) return true;
  const pb = String(itemBrand || "").toUpperCase().trim();
  const prefix4 = String(customerNo || "").replace(/[^0-9]/g, "").slice(0, 4);
  if (prefix4 === "0851" && (pb === "BY.U" || pb === "TELKOMSEL")) return true;
  return pb === detected;
}

function matchesEmoneyBrand(item, activeBrand) {
  const ab = String(activeBrand || "").toUpperCase().trim();
  if (!ab) return true;
  const pb = String(item?.brand || "").toUpperCase().trim();
  const nm = String(item?.name || "").toUpperCase().trim();
  if (ab === "GO PAY") return pb === "GO PAY" || pb === "GOPAY" || nm.includes("GOPAY") || nm.includes("GO-PAY");
  if (ab === "SHOPEE PAY") return pb === "SHOPEE PAY" || pb === "SHOPEEPAY" || nm.includes("SHOPEE");
  return pb === ab || nm.includes(ab);
}

function resolveEmoneyBrandMetaKey(brands, item) {
  const pb = String(item?.brand || "").toUpperCase().trim();
  const nm = String(item?.name || "").toUpperCase().trim();
  const match = brands.find(m => {
    const k = String(m.key || "").toUpperCase();
    if (pb === k) return true;
    if (k === "GO PAY" && (pb.includes("GOPAY") || nm.includes("GOPAY") || nm.includes("GO-PAY"))) return true;
    if (k === "SHOPEE PAY" && (pb.includes("SHOPEE") || nm.includes("SHOPEE"))) return true;
    return nm.includes(k);
  });
  return match ? match.key : "";
}

function renderStaffDigitalSearchBar({ inputId, clearBtnId, value, placeholder, onInputFn, onClearFn }) {
  const hasVal = Boolean(String(value || "").trim());
  return `
    <div style="margin-bottom:12px;display:flex;align-items:center;gap:8px;">
      <input id="${inputId}" class="input" type="text" placeholder="${esc(placeholder)}" value="${esc(value || "")}" oninput="${onInputFn}(this.value)" style="width:100%;flex:1;min-width:0;box-sizing:border-box;min-height:44px;padding:10px 14px;font-size:13px;font-weight:700;border-radius:12px;">
      <button id="${clearBtnId}" type="button" class="btn" onclick="${onClearFn}()" title="Hapus pencarian" style="background:#f1f5f9;border-radius:12px;min-height:44px;min-width:44px;padding:0 12px;display:${hasVal ? "inline-flex" : "none"};align-items:center;justify-content:center;flex-shrink:0;">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>
    </div>
  `;
}

function renderDigitalHeaderHistoryBtn(accent = "#059669") {
  const cnt = todayTx().filter(t => isPpobTx(t) || isZidStoreTx(t)).length;
  return `<button type="button" class="btn" onclick="go('ppob_hub')" style="background:#fff;border:1.5px solid ${accent};color:${accent};border-radius:12px;padding:7px 11px;font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;">Riwayat${cnt ? ` (${cnt})` : ""}</button>`;
}

const PPOB_TAB_ICONS = {
  pulsa: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="3"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg>',
  data: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"></path><path d="M1.42 9a16 16 0 0 1 21.16 0"></path><path d="M8.53 16.11a6 6 0 0 1 6.95 0"></path><line x1="12" y1="20" x2="12.01" y2="20"></line></svg>',
  pln: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 4 14 11 14 11 22 20 10 13 10 13 2"></polygon></svg>',
  emoney: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"></rect><line x1="2" y1="10" x2="22" y2="10"></line></svg>'
};

function renderPpob({ skipFetch = false } = {}) {
  if (!hasDigiflazzAccess()) {
    toast("Anda tidak memiliki izin transaksi PPOB dari Admin!");
    return go("home");
  }

  if (!skipFetch) {
    syncStaffPublicIpToDb(false);
    loadPpobAndZidBalancesFromDb();
    loadPpobProductsFromDb().then((menusChanged) => {
      if (state.page !== "ppob") return;
      if (menusChanged) return renderPpob({ skipFetch: true });
      const listEl = document.getElementById("ppobProductList");
      if (listEl) updatePpobProductList();
    });
  }

  ensureValidPpobTab();
  const visibleTabs = getVisiblePpobTabs();

  const isPhoneTab = ppobState.tab === "pulsa" || ppobState.tab === "data";
  const detectedBrand = isPhoneTab ? detectPhoneBrand(ppobState.customerNo) : "";
  const currentBrand = detectedBrand || ppobState.brand;

  const headerAndBalanceHtml = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;gap:6px;">
        <button class="btn" onclick="go('ppob_hub')" style="background:var(--bg,#f8fafc);border:1px solid var(--line,#e2e8f0);border-radius:12px;padding:8px 12px;display:flex;align-items:center;gap:6px;font-weight:700;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg> Kembali
        </button>
        <div style="font-size:15.5px;font-weight:800;color:var(--text-main,#0f172a);display:flex;align-items:center;gap:6px;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="#059669"><polygon points="13 2 4 14 11 14 11 22 20 10 13 10 13 2"></polygon></svg> Produk Digital
        </div>
        ${renderDigitalHeaderHistoryBtn("#059669")}
      </div>

      <div id="ppobPageBalanceBar">${renderProviderBalanceBar("digiflazz")}</div>
      ${typeof renderPpobTxLockBanner === "function" ? renderPpobTxLockBanner() : ""}
  `;

  if (!visibleTabs.length) {
    page.innerHTML = `
      <div class="wrap ppob-wrap" style="padding-bottom:90px;">
        ${headerAndBalanceHtml}
        <div class="card pad" style="text-align:center;color:var(--muted);padding:26px 16px;">
          <div style="font-weight:800;font-size:14px;color:var(--text-main,#0f172a);">Menu PPOB dinonaktifkan Admin</div>
          <div style="font-size:11.5px;margin-top:5px;">Saat ini tidak ada kategori PPOB yang diaktifkan untuk ditampilkan.</div>
        </div>
      </div>
    `;
    return;
  }

  page.innerHTML = `
    <div class="wrap ppob-wrap" style="padding-bottom:90px;">
      ${headerAndBalanceHtml}

      <!-- Kategori Nav -->
      <div style="display:grid;grid-template-columns:repeat(${visibleTabs.length},1fr);gap:6px;margin-bottom:14px;">
        ${visibleTabs.map(t => {
          const active = ppobState.tab === t.key;
          return `
            <button class="btn ${active ? 'primary' : ''}" style="${active ? 'background:#059669;color:#fff;border:none;' : 'background:var(--card,#fff);border:1px solid var(--line,#e2e8f0);'}font-weight:800;border-radius:12px;padding:10px 4px;font-size:11px;display:flex;flex-direction:column;align-items:center;gap:4px;" onclick="switchPpobTab('${t.key}')">
              ${PPOB_TAB_ICONS[t.key] || ""}
              <span>${t.label}</span>
            </button>
          `;
        }).join("")}
      </div>

      <!-- Brand Filter (Khusus E-Money: langkah 1 pilih e-wallet dulu, card lain auto-hide setelah dipilih) -->
      ${ppobState.tab === 'emoney' ? renderEmoneyBrandPicker(PPOB_EMONEY_BRANDS, ppobState.brand, 'selectPpobBrand') : ''}

      <!-- Input Nomor Tujuan (Untuk E-Money baru muncul setelah pilih e-wallet) -->
      ${(ppobState.tab !== 'emoney' || ppobState.brand) ? `
        <div class="card pad" style="border-radius:16px;border:1.5px solid var(--line,#e2e8f0);box-shadow:0 4px 12px rgba(0,0,0,0.03);margin-bottom:14px;">
          <div style="font-size:12px;font-weight:800;color:var(--muted,#64748b);margin-bottom:8px;">
            ${ppobState.tab === 'pln'
              ? 'NOMOR METER / ID PELANGGAN PLN'
              : (ppobState.tab === 'emoney'
                ? `NOMOR HP AKUN ${esc((PPOB_EMONEY_BRANDS.find(m => m.key === ppobState.brand)?.label || ppobState.brand || 'E-MONEY').toUpperCase())}`
                : 'NOMOR HP PELANGGAN')}
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <input id="ppobCustomerInput" class="input" type="tel" inputmode="numeric" placeholder="" value="${esc(ppobState.customerNo)}" oninput="handlePpobCustomerInput(this.value)" style="width:100%;box-sizing:border-box;min-height:58px;padding:12px 16px;font-size:24px;font-weight:900;letter-spacing:1.5px;border-radius:14px;">
            <button id="btnPpobClearInput" class="btn" onclick="clearPpobCustomerInput()" style="background:#f1f5f9;border-radius:14px;min-height:58px;padding:0 14px;display:${ppobState.customerNo ? 'inline-flex' : 'none'};align-items:center;justify-content:center;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
          <div id="ppobDetectedBadge" style="margin-top:8px;display:${detectedBrand ? 'flex' : 'none'};align-items:center;gap:6px;font-size:11.5px;font-weight:800;color:#059669;">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg> Operator terdeteksi: <span class="chip" style="background:rgba(5,150,105,0.15);color:#059669;padding:2px 8px;">${detectedBrand}</span>
          </div>
        </div>
      ` : ''}

      <!-- Pencarian Produk PPOB -->
      ${renderStaffDigitalSearchBar({
        inputId: "ppobSearchInput",
        clearBtnId: "btnPpobClearSearch",
        value: ppobState.search,
        placeholder: "Cari nama paket / operator / nominal / kode...",
        onInputFn: "handlePpobSearchInput",
        onClearFn: "clearPpobSearch"
      })}

      <!-- List Produk -->
      <div id="ppobProductList" style="display:flex;flex-direction:column;gap:10px;">
        <div style="color:var(--muted);text-align:center;padding:24px 0;">Memuat produk...</div>
      </div>
    </div>
  `;

  updatePpobProductList();
}

function switchPpobTab(tabName, { keepSearch = false } = {}) {
  if (!getVisiblePpobTabs().some(t => t.key === tabName)) return;
  const prevTab = ppobState.tab;
  ppobState.tab = tabName;
  if (!keepSearch) ppobState.search = "";
  if (tabName === "pln") {
    ppobState.brand = "PLN";
    if (prevTab !== "pln") ppobState.customerNo = "";
  } else if (tabName === "emoney") {
    ppobState.brand = "";
    ppobState.customerNo = "";
  } else {
    if (prevTab === "pln" || prevTab === "emoney") ppobState.customerNo = "";
    ppobState.brand = detectPhoneBrand(ppobState.customerNo) || "";
  }
  renderPpob({ skipFetch: true });
}

function switchPpobTabKeepSearch(tabName) {
  switchPpobTab(tabName, { keepSearch: true });
}

function handlePpobSearchInput(val) {
  ppobState.search = String(val || "");
  updatePpobProductList();
}

function clearPpobSearch() {
  ppobState.search = "";
  const inputEl = document.getElementById("ppobSearchInput");
  if (inputEl) {
    inputEl.value = "";
    inputEl.focus();
  }
  updatePpobProductList();
}

function handlePpobCustomerInput(val) {
  ppobState.customerNo = String(val || "").replace(/[^0-9]/g, "");
  const inputEl = document.getElementById("ppobCustomerInput");
  if (inputEl && inputEl.value !== ppobState.customerNo) {
    inputEl.value = ppobState.customerNo;
  }

  const clearBtn = document.getElementById("btnPpobClearInput");
  if (clearBtn) clearBtn.style.display = ppobState.customerNo ? "inline-flex" : "none";

  if (ppobState.tab === "pulsa" || ppobState.tab === "data") {
    const detected = detectPhoneBrand(ppobState.customerNo);
    ppobState.brand = detected;
    const badgeEl = document.getElementById("ppobDetectedBadge");
    if (badgeEl) {
      if (detected) {
        badgeEl.style.display = "flex";
        badgeEl.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg> Operator terdeteksi: <span class="chip" style="background:rgba(5,150,105,0.15);color:#059669;padding:2px 8px;">${detected}</span>`;
      } else {
        badgeEl.style.display = "none";
      }
    }
  }

  updatePpobProductList();
}

function clearPpobCustomerInput() {
  ppobState.customerNo = "";
  const inputEl = document.getElementById("ppobCustomerInput");
  if (inputEl) inputEl.value = "";
  const clearBtn = document.getElementById("btnPpobClearInput");
  if (clearBtn) clearBtn.style.display = "none";
  const badgeEl = document.getElementById("ppobDetectedBadge");
  if (badgeEl) badgeEl.style.display = "none";
  if (ppobState.tab === "pulsa" || ppobState.tab === "data") ppobState.brand = "";
  updatePpobProductList();
}

const PPOB_EMONEY_BRANDS = [
  { key: 'DANA', id: 'DANA', label: 'DANA', color: '#118EEA', bgSoft: '#eff8ff', borderSoft: '#bae6fd', shadow: 'rgba(17,142,234,0.28)' },
  { key: 'GO PAY', id: 'GOPAY', label: 'GoPay', color: '#00AA13', bgSoft: '#f0fdf4', borderSoft: '#bbf7d0', shadow: 'rgba(0,170,19,0.28)' },
  { key: 'OVO', id: 'OVO', label: 'OVO', color: '#4C3494', bgSoft: '#f5f3ff', borderSoft: '#ddd6fe', shadow: 'rgba(76,52,148,0.28)' },
  { key: 'SHOPEE PAY', id: 'SHOPEEPAY', label: 'ShopeePay', color: '#EE4D2D', bgSoft: '#fff7ed', borderSoft: '#fed7aa', shadow: 'rgba(238,77,45,0.28)' }
];

function getPpobEmoneyBtnStyle(meta, active) {
  const base = 'display:flex;align-items:center;justify-content:center;width:100%;box-sizing:border-box;min-height:60px;padding:16px 14px;border-radius:16px;font-size:15.5px;font-weight:800;letter-spacing:0.3px;line-height:1.2;cursor:pointer;font-family:inherit;transition:all 0.15s ease;';
  if (active) {
    return `${base}background:${meta.color};color:#fff;border:2px solid ${meta.color};box-shadow:0 4px 12px ${meta.shadow};`;
  }
  return `${base}background:${meta.bgSoft};color:${meta.color};border:1.5px solid ${meta.borderSoft};box-shadow:none;`;
}

function renderEmoneyBrandPicker(brands, selectedKey, selectFnName) {
  if (selectedKey) {
    const meta = brands.find(m => m.key === selectedKey) || { label: selectedKey, color: "#059669", bgSoft: "#ecfdf5", borderSoft: "#86efac" };
    return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;background:${meta.bgSoft};border:1.5px solid ${meta.borderSoft};border-radius:16px;padding:10px 14px;margin-bottom:14px;">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <span style="display:inline-flex;align-items:center;justify-content:center;padding:6px 14px;border-radius:11px;background:${meta.color};color:#fff;font-size:14px;font-weight:900;letter-spacing:0.3px;">${esc(meta.label)}</span>
          <span style="font-size:11.5px;font-weight:700;color:${meta.color};">E-Wallet dipilih</span>
        </div>
        <button type="button" onclick="${selectFnName}('')" style="background:#fff;border:1px solid ${meta.borderSoft};color:${meta.color};border-radius:10px;padding:7px 11px;font-size:11.5px;font-weight:800;cursor:pointer;white-space:nowrap;">Ganti E-Wallet</button>
      </div>
    `;
  }
  return `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">
      ${brands.map(meta => `
        <button type="button" id="btnPpobBrand_${meta.id}" onclick="${selectFnName}('${meta.key}')" style="${getPpobEmoneyBtnStyle(meta, false)}">
          <span>${esc(meta.label)}</span>
        </button>
      `).join("")}
    </div>
  `;
}

function selectPpobBrand(brandName) {
  ppobState.brand = brandName;
  renderPpob();
  if (brandName) {
    setTimeout(() => {
      const inputEl = document.getElementById("ppobCustomerInput");
      if (inputEl) inputEl.focus();
    }, 40);
  }
}

function getFilteredPpobProducts({ ignoreCustomerBrand = false, tabOverride = null } = {}) {
  const list = ppobState.products;
  if (!list || !list.length) return [];

  const tab = tabOverride || ppobState.tab;
  const q = String(ppobState.search || "").trim();

  return list.filter(p => {
    const pCatTab = getPpobCategoryTab(p);
    if (pCatTab !== tab) return false;

    if (tab === "pulsa" || tab === "data") {
      if (!ignoreCustomerBrand && !matchesDetectedPhoneBrand(p.brand, ppobState.customerNo)) {
        return false;
      }
    } else if (tab === "emoney") {
      const activeBrand = String(ppobState.brand || "").toUpperCase().trim();
      if (!q && (!activeBrand || String(ppobState.customerNo || "").length < 10)) return false;
      if (activeBrand && !matchesEmoneyBrand(p, activeBrand)) return false;
    }

    return matchesStaffDigitalSearch(p, q);
  }).sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
}

function updatePpobProductList() {
  const container = document.getElementById("ppobProductList");
  if (!container) return;

  const rawQ = String(ppobState.search || "").trim();
  const clearSearchBtn = document.getElementById("btnPpobClearSearch");
  if (clearSearchBtn) clearSearchBtn.style.display = rawQ ? "inline-flex" : "none";

  if (ppobState.tab === "emoney" && !rawQ) {
    if (!ppobState.brand) {
      container.innerHTML = `
        <div class="card pad" style="text-align:center;color:var(--muted);padding:22px 16px;">
          <div style="font-weight:800;font-size:13.5px;color:var(--text-main,#0f172a);">Pilih E-Wallet terlebih dahulu</div>
          <div style="font-size:11.5px;margin-top:4px;">Klik salah satu pilihan DANA, GoPay, OVO, atau ShopeePay di atas, atau ketik di kolom pencarian untuk melihat paket dulu</div>
        </div>
      `;
      return;
    }
    const digitLen = String(ppobState.customerNo || "").length;
    if (digitLen < 10) {
      const brandLabel = PPOB_EMONEY_BRANDS.find(m => m.key === ppobState.brand)?.label || ppobState.brand;
      container.innerHTML = `
        <div class="card pad" style="text-align:center;color:var(--muted);padding:22px 16px;">
          <div style="font-weight:800;font-size:13.5px;color:var(--text-main,#0f172a);">Masukkan nomor HP akun ${esc(brandLabel)}</div>
          <div style="font-size:11.5px;margin-top:4px;">Produk ${esc(brandLabel)} akan muncul setelah nomor minimal 10 digit (${digitLen}/10), atau ketik di kolom pencarian untuk cek harga dulu</div>
        </div>
      `;
      return;
    }
  }

  const items = getFilteredPpobProducts();
  if (!items.length) {
    if (rawQ) {
      const isPhoneTab = ppobState.tab === "pulsa" || ppobState.tab === "data";
      const detected = isPhoneTab ? detectPhoneBrand(ppobState.customerNo) : "";
      const allOperatorMatches = detected ? getFilteredPpobProducts({ ignoreCustomerBrand: true }) : [];
      const otherTabs = getVisiblePpobTabs()
        .filter(t => t.key !== ppobState.tab)
        .map(t => ({
          key: t.key,
          label: t.label,
          count: getFilteredPpobProducts({ ignoreCustomerBrand: true, tabOverride: t.key }).length
        }))
        .filter(t => t.count > 0);
      container.innerHTML = `
        <div class="card pad" style="text-align:center;color:var(--muted);padding:22px 16px;">
          <div style="font-weight:800;font-size:13.5px;color:var(--text-main,#0f172a);">Tidak ada produk cocok untuk "${esc(rawQ)}"</div>
          <div style="font-size:11.5px;margin-top:4px;">${detected ? `Pencarian sedang dibatasi ke operator <b>${esc(detected)}</b> sesuai nomor tujuan.` : "Coba kata kunci lain atau cek kategori lainnya."}</div>
          ${allOperatorMatches.length ? `<div style="margin-top:10px;"><button type="button" class="btn" onclick="clearPpobCustomerInput()" style="background:#ecfdf5;border:1px solid #86efac;color:#059669;font-size:11.5px;font-weight:800;padding:7px 12px;border-radius:10px;">Lihat Semua Operator (${allOperatorMatches.length})</button></div>` : ""}
          ${otherTabs.length ? `<div style="margin-top:10px;display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;"><span style="font-size:11px;color:var(--muted);">Ada di menu lain:</span>${otherTabs.map(t => `<button type="button" class="btn" onclick="switchPpobTabKeepSearch('${t.key}')" style="background:#f8fafc;border:1px solid #cbd5e1;color:#059669;font-size:11px;font-weight:800;padding:5px 10px;border-radius:9px;">${esc(t.label)} (${t.count})</button>`).join("")}</div>` : ""}
        </div>
      `;
      return;
    }

    const noDataInCatalog = ppobState.tab === "data" && !(ppobState.products || []).some(p => getPpobCategoryTab(p) === "data");
    container.innerHTML = `
      <div class="card pad" style="text-align:center;color:var(--muted);padding:24px;">
        ${staffSvgIcon("box-open", 28, "margin-bottom:8px;opacity:0.5;")}
        <div style="font-weight:700;">${noDataInCatalog ? 'Belum ada produk Paket Data' : 'Tidak ada produk untuk pilihan ini'}</div>
        <div style="font-size:11px;margin-top:4px;">${noDataInCatalog ? 'Minta Admin klik Tarik Produk Digiflazz di menu Kelola Harga PPOB' : 'Pastikan nomor tujuan sesuai atau pilih operator lain'}</div>
      </div>
    `;
    return;
  }

  const limited = items.slice(0, 80);
  const emoneyNeedNumHint = ppobState.tab === "emoney" && String(ppobState.customerNo || "").length < 10
    ? " — isi nomor HP min. 10 digit untuk transaksi"
    : "";
  const banner = items.length > 80
    ? `<div style="font-size:11px;color:#059669;font-weight:700;text-align:center;">Menampilkan 80 dari ${items.length} produk — ketik kata kunci atau nomor HP untuk mempersempit</div>`
    : (rawQ ? `<div style="font-size:11px;color:#059669;font-weight:700;padding:0 2px;">Ditemukan ${items.length} produk${emoneyNeedNumHint}</div>` : "");

  container.innerHTML = banner + limited.map(p => {
    const modalPrice = Number(p.price || 0);
    const sellPrice = getPpobSellPrice(p);
    const isAvailable = p.buyer_product_status === true && p.seller_product_status === true;

    return `
      <div class="card pad" style="display:flex;align-items:center;justify-content:space-between;border-radius:14px;border:1.5px solid var(--line,#e2e8f0);padding:12px 14px;cursor:${isAvailable ? 'pointer' : 'not-allowed'};opacity:${isAvailable ? '1' : '0.6'};transition:all 0.15s ease;" onclick="${isAvailable ? `confirmPpobOrder('${esc(p.sku)}')` : `toast('Produk sedang gangguan/cut-off')`}">
        <div style="min-width:0;flex:1;padding-right:12px;">
          <div style="font-size:14px;font-weight:800;color:var(--text-main,#0f172a);">${esc(p.name)}</div>
          <div style="font-size:11px;color:var(--muted,#64748b);margin-top:2px;">
            ${esc(p.desc || p.brand)} &bull; ${esc(p.sku)}
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:15px;font-weight:900;color:#059669;">Rp ${rp(sellPrice)}</div>
        </div>
      </div>
    `;
  }).join("");
}

function receiptTextForPpob(tx) {
  const storeName = "ROCKY HIJAB";
  const dateStr = dateId(tx.dateKey || dateKey()) + " " + currentWibTimeLabel();
  const cashier = tx.cashier_name || state.user?.name || state.user?.username || "Kasir";
  const sep = receiptLine();
  const isPln = String(tx.buyer_sku_code || "").toLowerCase().startsWith("pln");

  const payStr = String(
    tx?.paymentChannel === "qris_barcode"
      ? "QRIS BARCODE"
      : (tx?.paymentChannel === "edc" || tx?.paymentMethod === "transfer" ? "TRANSFER VIA EDC" : (tx?.paymentLabel || "TUNAI"))
  ).toUpperCase();

  return `${storeName}\n${sep}\n` +
    `Tanggal : ${dateStr}\n` +
    `Kasir   : ${cashier}\n` +
    `No Ref  : ${tx.ref_id}\n` +
    `${sep}\n` +
    `Produk  : ${tx.product_name}\n` +
    `Tujuan  : ${tx.customer_no}\n` +
    (isPln ? `TOKEN   : ${tx.sn || "SEDANG DIPROSES"}\n` : `SN      : ${tx.sn || "SEDANG DIPROSES"}\n`) +
    `Status  : ${getDigitalTxStatus(tx) === "Sukses" ? "LUNAS / SUKSES" : (getDigitalTxStatus(tx) === "Gagal" ? "GAGAL / BATAL" : "PROSES PENDING")}\n` +
    `${sep}\n` +
    `${receiptSummaryLine("TOTAL", rp(tx.price_sell))}\n` +
    `${receiptSummaryLine("BAYAR", payStr)}\n` +
    `${sep}\n` +
    (isPln ? `Masukkan 20 digit token di meteran\n` : `Simpan struk sebagai bukti transaksi\n`) +
    `Terima kasih telah berbelanja\ndi Rocky Hijab\n\n\n`;
}

let selectedDigitalPayMethod = "cash";
let pendingDigitalQrisJob = null;
let pendingDigitalEdcJob = null;

function getDigitalPayMeta(method, tunaiFallbackLabel = "Tunai (PPOB)") {
  const m = String(method || "cash").toLowerCase();
  if (m === "qris" || m === "qris_transfer" || m === "qris_barcode") {
    return {
      paymentMethod: "qris_transfer",
      paymentChannel: "qris_barcode",
      paymentLabel: "QRIS Barcode",
      isNonCashPayment: true,
      paymentCashOutType: "qris",
    };
  }
  if (m === "edc" || m === "transfer" || m === "bank_transfer") {
    return {
      paymentMethod: "transfer",
      paymentChannel: "edc",
      paymentLabel: "Transfer via EDC",
      isNonCashPayment: true,
      paymentCashOutType: "",
    };
  }
  return {
    paymentMethod: "cash",
    paymentChannel: "cash",
    paymentLabel: tunaiFallbackLabel,
    isNonCashPayment: false,
    paymentCashOutType: "",
  };
}

function renderDigitalPaymentPickerHtml(accent = "#059669") {
  selectedDigitalPayMethod = "cash";
  const hasQris = hasStaffQrisAccess();
  const isRamadhan = typeof hasRamadhanAccess === "function" && hasRamadhanAccess();
  const opts = isRamadhan
    ? [
        { key: "cash", icon: "💵", label: "Tunai", sub: "Bayar cash" },
        { key: "transfer", icon: "💳", label: "Via EDC", sub: "Transfer / Kartu" },
      ]
    : [
        { key: "cash", icon: "💵", label: "Tunai", sub: "Bayar cash" },
        { key: "qris_transfer", icon: "📱", label: "QRIS Barcode", sub: hasQris ? "Scan Midtrans" : "Perlu izin Admin" },
        { key: "transfer", icon: "💳", label: "Via EDC", sub: "Transfer / Kartu" },
      ];
  return `
    <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:14px;padding:10px 12px;" data-dig-accent="${esc(accent)}">
      <div style="font-size:10.5px;font-weight:800;color:var(--muted);text-transform:uppercase;margin-bottom:7px;">Metode Pembayaran Pembeli</div>
      <div style="display:grid;grid-template-columns:repeat(${opts.length},1fr);gap:6px;">
        ${opts.map((o, idx) => `
          <button type="button" class="dig-pay-choice" data-dig-pay="${o.key}" onclick="selectDigitalPayMethod('${o.key}', '${esc(accent)}')" style="border-radius:11px;padding:8px 5px;cursor:pointer;text-align:center;border:1.5px solid ${idx === 0 ? accent : "#cbd5e1"};background:${idx === 0 ? (accent === "#4f46e5" ? "#eef2ff" : "#ecfdf5") : "#fff"};color:#0f172a;">
            <div style="font-size:15px;line-height:1.1;">${o.icon}</div>
            <div style="font-size:11px;font-weight:900;margin-top:3px;">${o.label}</div>
            <div style="font-size:9.5px;color:#64748b;margin-top:1px;">${o.sub}</div>
          </button>
        `).join("")}
      </div>
    </div>`;
}

function selectDigitalPayMethod(method, accent = "#059669") {
  if (method === "qris_transfer" && !hasStaffQrisAccess()) {
    return toast(hasRamadhanAccess() ? "Mode Ramadhan tidak mengizinkan QRIS. Gunakan Tunai atau EDC." : "Anda tidak memiliki izin pembayaran QRIS dari Admin!", true);
  }
  selectedDigitalPayMethod = method || "cash";
  document.querySelectorAll(".dig-pay-choice").forEach(btn => {
    const active = btn.getAttribute("data-dig-pay") === selectedDigitalPayMethod;
    btn.style.borderColor = active ? accent : "#cbd5e1";
    btn.style.background = active ? (accent === "#4f46e5" ? "#eef2ff" : "#ecfdf5") : "#fff";
  });
}

function showPostSuccessEdcModal(tx) {
  if (!tx) return;
  const sell = Number(tx.price_sell || tx.amount || 0);
  const prodName = String(tx.product_name || tx.note || "").replace(/^\[(PPOB|ZIDSTORE|AKRAB)\]\s*/i, "");
  pendingDigitalEdcJob = { txId: String(tx.id) };
  const body = `
    <div style="text-align:center;padding:8px 4px;">
      <div style="display:inline-flex;align-items:center;gap:6px;background:#dcfce7;color:#166534;border:1px solid #86efac;border-radius:999px;padding:4px 12px;font-size:11px;font-weight:800;margin-bottom:10px;">
        ✅ Produk Berhasil Terkirim (SN: ${esc(tx.sn || "-")})
      </div>
      <div style="font-size:16px;font-weight:900;color:#0f172a;margin-bottom:4px;">Silakan Pembeli Transfer / Gesek Mesin EDC</div>
      <div style="font-size:12px;color:var(--muted);margin-bottom:8px;">${esc(prodName)} &bull; ${esc(tx.customer_no || "")}</div>
      <div style="background:#fff7ed;border:1.5px solid #fed7aa;border-radius:12px;padding:10px 14px;display:inline-block;min-width:190px;">
        <div style="font-size:10.5px;font-weight:800;color:#9a3412;text-transform:uppercase;">Tagihan EDC</div>
        <div style="font-size:23px;font-weight:950;color:#ea580c;margin-top:2px;">Rp ${rp(sell)}</div>
      </div>
      <div style="font-size:11.5px;color:var(--muted);margin-top:8px;">Pastikan struk EDC berhasil. Jika EDC bermasalah, bisa ganti ke <b>Tunai</b>.</div>
    </div>`;
  const actions = `
    <button type="button" class="btn" onclick="cancelDigitalEdcPaid()" style="height:44px;font-size:12.5px;font-weight:800;border-radius:12px;background:#f1f5f9;border:1px solid #cbd5e1;color:#334155;">Nanti / Tutup</button>
    <button type="button" class="btn" onclick="switchDigitalPayToCash('${esc(tx.id)}')" style="height:44px;font-size:12.5px;font-weight:800;border-radius:12px;background:#ecfdf5;border:1.5px solid #86efac;color:#047857;">💵 Ganti Tunai</button>
    <button type="button" class="btn primary" onclick="confirmDigitalEdcPaid()" style="grid-column:1 / -1;height:46px;font-size:14px;font-weight:900;border-radius:12px;background:linear-gradient(135deg,#10b981 0%,#059669 100%);border:none;color:#fff;">Sudah Berhasil di EDC</button>`;
  modal("Tagih Pembayaran EDC", body, actions, "tx-modal");
}

function cancelDigitalEdcPaid() {
  pendingDigitalEdcJob = null;
  closeModal(true);
  toast("Ditutup. Tagih EDC / Ganti Tunai tersedia di riwayat transaksi.");
}

async function confirmDigitalEdcPaid() {
  const job = pendingDigitalEdcJob ? { ...pendingDigitalEdcJob } : null;
  pendingDigitalEdcJob = null;
  closeModal(true);
  if (!job || !job.txId) return toast("Data transaksi EDC tidak ditemukan");
  await settlePostSuccessDigitalPayment(job.txId, {
    paymentMethod: "transfer",
    paymentChannel: "edc",
    paymentLabel: "Transfer via EDC",
    isNonCashPayment: true,
    paymentCashOutType: "",
  });
}

async function startPostSuccessQrisPayment(tx) {
  if (!tx) return;
  if (!hasStaffQrisAccess()) {
    return toast(hasRamadhanAccess() ? "Mode Ramadhan tidak mengizinkan QRIS! Silakan klik Ganti Tunai atau Via EDC." : "Anda tidak memiliki izin pembayaran QRIS dari Admin! Silakan klik Ganti Tunai di detail transaksi.", true);
  }
  const sell = Number(tx.price_sell || tx.amount || 0);
  if (!sell || sell <= 0) return toast("Nominal tagihan tidak valid");
  const isZid = isZidStoreTx(tx);
  const kasirUsername = String(state.user?.username || "staff").toLowerCase().replace(/[^a-z0-9]/g, "");
  const kasirName = state.user?.name || kasirUsername;
  const orderId = `${isZid ? "QRZ" : "QRP"}-${kasirUsername}-${Date.now()}`;
  const prodName = String(tx.product_name || tx.note || "").replace(/^\[(PPOB|ZIDSTORE|AKRAB)\]\s*/i, "");
  const qrisNote = `[${isZid ? "ZIDSTORE" : "PPOB"}] ${prodName} (${tx.customer_no || ""})`.trim();

  currentQrisOrderId = orderId;
  currentQrisAmount = sell;
  currentQrisNote = qrisNote;
  currentQrisFromFastCashier = false;
  pendingDigitalQrisJob = { mode: "post_success_qris", txId: String(tx.id), orderId, amount: sell, productName: prodName, targetNo: tx.customer_no || "" };

  modal("Produk Sukses! Siapkan QRIS", `
    <div style="text-align:center;padding:24px 10px;">
      <div style="display:inline-flex;align-items:center;gap:6px;background:#dcfce7;color:#166534;border:1px solid #86efac;border-radius:999px;padding:4px 12px;font-size:11px;font-weight:800;margin-bottom:14px;">
        ✅ Produk Terkirim &bull; SN: ${esc(tx.sn || "-")}
      </div>
      <div class="spin" style="margin:0 auto 14px;width:38px;height:38px;border-width:4px;"></div>
      <div style="font-size:15px;font-weight:800;color:var(--text);margin-bottom:6px;">Membuat Barcode QRIS...</div>
      <div style="font-size:12px;color:var(--muted);">Tagihan: <b>Rp ${rp(sell)}</b> &bull; ${esc(prodName)}</div>
    </div>`, "", "tx-modal qris-modal");

  try {
    const backendUrl = "https://myxrvipyodadnldtomzs.supabase.co/functions/v1/clever-responder";
    const res = await fetch(backendUrl, {
      method: "POST",
      headers: staffAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ action: "create_qris", amount: sell, cashier: kasirUsername, order_id: orderId })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || "Gagal membuat barcode QRIS");

    const now = Date.now();
    const expiresAtMs = now + 5 * 60 * 1000;
    const sessionData = {
      orderId,
      amount: sell,
      note: qrisNote,
      qrImgOrString: data.qr_image_url || data.qr_string,
      kasirUsername,
      kasirName,
      fromFastCashier: false,
      digitalJob: { mode: "post_success_qris", txId: String(tx.id), orderId },
      createdAtMs: now,
      expiresAtMs,
    };
    saveActiveQrisSession(sessionData);
    renderStaffQrisBarcodeScreen(sessionData.qrImgOrString, orderId, sell, qrisNote, expiresAtMs);
    startQrisPolling(orderId, sell, qrisNote, kasirName);
  } catch (err) {
    pendingDigitalQrisJob = null;
    closeModal();
    toast("Gagal buat QRIS: " + (err.message || err) + ". Bisa coba QRIS lagi atau Ganti Tunai di riwayat!", true);
  }
}

async function openPostSuccessBuyerPayment(txId) {
  const tx = findTxById(txId);
  if (!tx) return toast("Transaksi tidak ditemukan");
  const ch = String(tx.paymentChannel || "").toLowerCase();
  const pm = String(tx.paymentMethod || "").toLowerCase();
  if (ch === "qris_barcode" || pm === "qris_transfer") {
    return startPostSuccessQrisPayment(tx);
  }
  return showPostSuccessEdcModal(tx);
}

async function switchDigitalPayToCash(txId) {
  const tx = findTxById(txId);
  if (!tx) return toast("Transaksi tidak ditemukan");
  const isZid = isZidStoreTx(tx);
  const label = isZid ? (isZidStoreAkrabTx(tx) ? "Tunai (Akrab)" : "Tunai (ZidStore)") : "Tunai (PPOB)";
  closeModal(true);
  await settlePostSuccessDigitalPayment(txId, {
    paymentMethod: "cash",
    paymentChannel: "cash",
    paymentLabel: label,
    isNonCashPayment: false,
    paymentCashOutType: "",
    qrisOrderId: "",
  });
}

async function settlePostSuccessDigitalPayment(txId, extraPatch = {}) {
  const t = findTxById(txId);
  if (!t) return toast("Transaksi tidak ditemukan");
  const now = Date.now();
  const sell = Number(t.price_sell || t.amount || 0);
  const { skipWaNotif, ...dbFields } = extraPatch || {};
  const patch = {
    ...dbFields,
    paymentStatus: "success",
    paymentConfirmed: true,
    paymentConfirmedAtMs: now,
    notifyAdmin: true,
    notificationStatus: "pending",
    settledAtMs: Number(t.settledAtMs || now),
    updatedAtMs: now,
  };
  await setDoc(doc(db, "transactions", String(t.id)), patch, { merge: true });
  supabase.from("ppob_transactions").update({
    payment_method: patch.paymentMethod || t.paymentMethod || "cash",
    payment_status: "success",
  }).eq("ref_id", String(t.ref_id || t.id)).then(() => {}).catch(() => {});

  const updatedTx = { ...t, ...patch };
  if (Array.isArray(state.data.tx)) {
    state.data.tx = state.data.tx.map(x => String(x.id) === String(t.id) ? updatedTx : x);
  }
  if (Array.isArray(state.data.targetTx)) {
    state.data.targetTx = state.data.targetTx.map(x => String(x.id) === String(t.id) ? updatedTx : x);
  }
  syncDailyTargetState();
  render();

  if (!isTrialRecord(updatedTx)) {
    notifyAdminNewTransaction(updatedTx);
    if (!skipWaNotif && typeof kirimNotifWaBos === "function") {
      kirimNotifWaBos(sell, `${updatedTx.note} (${updatedTx.paymentLabel || "Non-Cash"})`, updatedTx.cashier_name || state.user?.name || "Kasir");
    }
  }
  if (typeof playSuccessSound === "function") playSuccessSound();

  window.__lastPpobReceipt = receiptTextForPpob(updatedTx);
  if (String(updatedTx.paymentChannel || "").toLowerCase() === "qris_barcode") {
    const qKey = String(updatedTx.qrisOrderId || updatedTx.id || "");
    setTimeout(() => tryAutoPrintQrisSilent(window.__lastPpobReceipt, qKey), 350);
  }
  const provLabel = isZidStoreTx(updatedTx) ? "ZidStore" : "PPOB";
  modal(`Pembayaran ${provLabel} Lunas!`, `<div id="digitalOrderResultWrap" data-ref-id="${esc(updatedTx.id)}">${renderDigitalOrderResultModalBody(updatedTx)}</div>`, "", "");
}

async function persistAndPresentDigitalOrder(txPayload, { isCashPay = true, isTesting = false, isPln = false, isZid = false } = {}) {
  const refId = String(txPayload.ref_id || txPayload.id || "");
  const st = String(txPayload.status || "Pending");
  const now = Number(txPayload.createdAtMs || Date.now());
  const sellPrice = Number(txPayload.price_sell || txPayload.amount || 0);
  const kasirName = txPayload.cashier_name || state.user?.name || state.user?.username || "Kasir";
  const provLabel = isZid ? "ZidStore" : "PPOB";

  // 1. Simpan ke Supabase tabel transactions
  await setDoc(doc(db, "transactions", refId), {
    ...txPayload,
    createdAt: serverTimestamp(),
    syncedAt: serverTimestamp(),
    syncedAtMs: now
  }, { merge: false });

  // 2. Simpan juga ke tabel khusus ppob_transactions di Supabase (Digiflazz & ZidStore)
  try {
    await supabase.from("ppob_transactions").upsert({
      id: refId,
      ref_id: refId,
      date_key: txPayload.dateKey || todayKey(),
      month_key: txPayload.monthKey || monthKey(),
      user_id: txPayload.user || key(state.user?.username || "kasir"),
      cashier_name: kasirName,
      customer_no: txPayload.customer_no || "",
      buyer_sku_code: txPayload.buyer_sku_code || "",
      product_name: txPayload.product_name || "",
      category: txPayload.ppobCategory || txPayload.category || "",
      brand: txPayload.brand || "",
      price_modal: Number(txPayload.price_modal || 0),
      price_sell: sellPrice,
      profit: Number(txPayload.profit || 0),
      payment_method: txPayload.paymentMethod || "cash",
      payment_status: txPayload.paymentStatus || (isCashPay ? "success" : "awaiting_payment"),
      sn: txPayload.sn || "",
      status: st,
      is_testing: Boolean(isTesting),
      message: txPayload.message || "",
      created_at: new Date(now).toISOString()
    }, { onConflict: "id" });
  } catch (eTable) {
    console.warn("Tabel ppob_transactions upsert error:", eTable);
  }

  // 3. Update state lokal kasir & target harian
  if (Array.isArray(state.data.tx)) {
    state.data.tx = [txPayload, ...state.data.tx.filter(t => String(t.id) !== refId)];
  }
  if (Array.isArray(state.data.targetTx)) {
    state.data.targetTx = mergeRowsById(state.data.targetTx || [], [txPayload]);
  }
  syncDailyTargetState();
  render();

  if (st === "Sukses" && isCashPay) {
    if (!isTrialRecord(txPayload)) {
      notifyAdminNewTransaction(txPayload);
      if (typeof kirimNotifWaBos === "function") kirimNotifWaBos(sellPrice, txPayload.note, kasirName);
    }
    if (typeof playSuccessSound === "function") playSuccessSound();
  }
  if (typeof loadPpobAndZidBalancesFromDb === "function") {
    setTimeout(() => loadPpobAndZidBalancesFromDb(true), 1500);
  }

  window.__lastPpobReceipt = receiptTextForPpob(txPayload);
  if (st === "Sukses" && String(txPayload.paymentChannel || "").toLowerCase() === "qris_barcode") {
    const qKey = String(txPayload.qrisOrderId || refId);
    setTimeout(() => tryAutoPrintQrisSilent(window.__lastPpobReceipt, qKey), 350);
  }

  if (st === "Sukses" && !isCashPay) {
    await openPostSuccessBuyerPayment(refId);
    return;
  }

  const modalTitle = st === "Sukses"
    ? `Transaksi ${provLabel} Selesai`
    : (st === "Gagal" ? `Order ${provLabel} GAGAL` : `Order ${provLabel} Sedang Diproses`);
  modal(modalTitle, `<div id="digitalOrderResultWrap" data-ref-id="${esc(refId)}">${renderDigitalOrderResultModalBody(txPayload, { isTesting, isPln })}</div>`, "", "");
  if (st === "Pending" && !isTesting) {
    startDigitalPendingPolling(refId);
  }
}

async function executeDigitalOrderAfterPin(job) {
  const m = String(job.paymentMethod || "cash").toLowerCase();
  const payOpt = getDigitalPayMeta(
    m,
    job.provider === "zidstore" ? (job.kind === "akrab" ? "Tunai (Akrab)" : "Tunai (ZidStore)") : "Tunai (PPOB)"
  );
  if (job.provider === "zidstore") {
    return processZidStoreTransaction(job.code, job.kind, job.sellPrice, job.openQty || 0, payOpt);
  }
  return processPpobTransaction(job.sku, job.sellPrice, false, payOpt);
}

function confirmPpobOrder(sku) {
  if (!canTx()) return toast(txBlockedMessage());
  const product = ppobState.products.find(p => p.sku === sku);
  if (!product) return toast("Produk tidak ditemukan");
  const isEmoneyProd = getPpobCategoryTab(product) === "emoney";
  const minLen = isEmoneyProd ? 10 : 4;
  if (!ppobState.customerNo || ppobState.customerNo.length < minLen) {
    if (isEmoneyProd && ppobState.tab === "emoney" && !ppobState.brand) {
      const matchedBrand = resolveEmoneyBrandMetaKey(PPOB_EMONEY_BRANDS, product);
      if (matchedBrand) {
        ppobState.brand = matchedBrand;
        renderPpob({ skipFetch: true });
      }
    }
    setTimeout(() => {
      const inputEl = document.getElementById("ppobCustomerInput");
      if (inputEl) inputEl.focus();
    }, 40);
    return toast(isEmoneyProd ? "Masukkan nomor HP E-Wallet minimal 10 digit dulu!" : "Nomor tujuan belum diisi dengan benar!");
  }

  const sellPrice = getPpobSellPrice(product);
  const isPln = product.category === 'PLN';
  const labelTujuan = isPln ? 'No. Meter / ID Pelanggan' : 'Nomor HP Pelanggan';

  const ppobDescBox = product.desc
    ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;max-height:150px;overflow-y:auto;">
         <div style="font-size:10.5px;font-weight:800;color:#059669;text-transform:uppercase;margin-bottom:4px;">Keterangan Paket</div>
         <div style="font-size:11.5px;color:#334155;white-space:pre-line;line-height:1.45;">${esc(product.desc)}</div>
       </div>`
    : "";

  const body = `
    <div style="display:flex;flex-direction:column;gap:12px;">
      <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:14px;padding:12px 14px;">
        <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;">${labelTujuan}</div>
        <div style="font-size:17px;font-weight:900;color:#0f172a;letter-spacing:0.5px;margin-top:2px;">${esc(ppobState.customerNo)}</div>
        <div style="font-size:11px;color:#059669;font-weight:700;margin-top:2px;">Operator: ${esc(product.brand)}</div>
      </div>

      <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:14px;padding:12px 14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div style="font-size:14px;font-weight:800;color:#0f172a;">${esc(product.name)}</div>
          <div style="font-size:16px;font-weight:900;color:#059669;">Rp ${rp(sellPrice)}</div>
        </div>
        <div style="font-size:11px;color:var(--muted);margin-top:4px;">
          Kategori: <b>${esc(product.category)}</b> &bull; Kode: <b>${esc(product.sku)}</b>
        </div>
      </div>

      ${ppobDescBox}
      ${renderDigitalPaymentPickerHtml("#059669")}

      <div style="margin-top:4px;">
        <button type="button" class="btn" style="width:100%;background:#059669;color:#fff;font-weight:800;border-radius:12px;padding:13px 14px;font-size:13.5px;display:flex;align-items:center;justify-content:center;gap:8px;letter-spacing:0.3px;" onclick="promptPpobPinAndPay('${esc(sku)}', ${sellPrice})">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"></rect><line x1="2" y1="10" x2="22" y2="10"></line></svg> BAYAR PPOB
        </button>
      </div>
    </div>
  `;

  modal("Konfirmasi Pembelian PPOB", body, "", "");
}

function promptPpobPinAndPay(sku, sellPrice) {
  if (!canTx()) {
    closeModal();
    return toast(txBlockedMessage());
  }
  const product = ppobState.products.find(p => p.sku === sku);
  if (!product) return toast("Produk tidak ditemukan");

  const userName = state.user?.name || state.user?.username || "Kasir";
  const payLabel = getDigitalPayMeta(selectedDigitalPayMethod, "Tunai").paymentLabel;
  const body = `
    <div style="display:flex;flex-direction:column;gap:12px;">
      <div style="background:#f0fdf4;border:1.5px solid #86efac;border-radius:12px;padding:11px 13px;">
        <div style="font-size:11px;font-weight:800;color:#065f46;text-transform:uppercase;">Verifikasi Kasir: ${esc(userName)}</div>
        <div style="font-size:13.5px;font-weight:800;color:#0f172a;margin-top:3px;">${esc(product.name)} &bull; ${esc(ppobState.customerNo)}</div>
        <div style="font-size:14px;font-weight:900;color:#059669;margin-top:2px;">Total: Rp ${rp(sellPrice)} <span style="font-size:11px;font-weight:800;color:#065f46;">&bull; ${esc(payLabel)}</span></div>
      </div>

      <div>
        <label style="font-size:11.5px;font-weight:800;color:var(--muted);display:block;margin-bottom:6px;text-transform:uppercase;">Masukkan PIN Akun Anda</label>
        <input id="ppobConfirmPinInput" class="input" type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="Masukkan PIN Anda" style="width:100%;box-sizing:border-box;font-size:18px;font-weight:900;text-align:center;letter-spacing:4px;border-radius:12px;padding:12px;" onkeydown="if(event.key==='Enter'){event.preventDefault();submitPpobPinConfirm('${esc(sku)}', ${sellPrice});}">
        <div id="ppobPinErrorMsg" style="display:none;margin-top:6px;font-size:11.5px;font-weight:800;color:#dc2626;text-align:center;"></div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px;margin-top:2px;">
        <button type="button" class="btn" style="background:#f1f5f9;border:1px solid #cbd5e1;color:#334155;font-weight:800;border-radius:12px;padding:12px;font-size:13px;" onclick="confirmPpobOrder('${esc(sku)}')">
          Kembali
        </button>
        <button id="btnSubmitPpobPin" type="button" class="btn" style="background:#059669;color:#fff;font-weight:800;border-radius:12px;padding:12px;font-size:13px;display:flex;align-items:center;justify-content:center;gap:6px;" onclick="submitPpobPinConfirm('${esc(sku)}', ${sellPrice})">
          Konfirmasi &amp; Bayar
        </button>
      </div>
    </div>
  `;

  modal("Masukkan PIN User", body, "", "");
  setTimeout(() => {
    const inp = document.getElementById("ppobConfirmPinInput");
    if (inp) inp.focus();
  }, 120);
}

async function submitPpobPinConfirm(sku, sellPrice) {
  if (!canTx()) {
    closeModal();
    return toast(txBlockedMessage());
  }
  const inp = document.getElementById("ppobConfirmPinInput");
  const errEl = document.getElementById("ppobPinErrorMsg");
  const btn = document.getElementById("btnSubmitPpobPin");
  const enteredPin = String(inp?.value || "").trim();

  const showPinError = (msg) => {
    if (errEl) {
      errEl.textContent = msg;
      errEl.style.display = "block";
    }
    toast(msg);
    if (inp) {
      inp.value = "";
      inp.focus();
    }
  };

  if (!enteredPin) {
    return showPinError("PIN wajib diisi!");
  }

  const uname = cleanUser(state.user?.username || "");
  let pinValid = false;
  let pinErrMsg = "PIN salah! Gunakan PIN akun Anda sendiri.";

  if (btn) {
    btn.disabled = true;
    btn.textContent = "Memeriksa PIN...";
  }
  try {
    if (uname) {
      const uSnap = await getDocFromServer(doc(db, "users", uname)).catch(() => null);
      if (uSnap && uSnap.exists()) {
        const uData = uSnap.data() || {};
        if (uData.active === false || deleted(uData) || isAdmin(uData)) {
          closeModal();
          clearSessionAndRender("Akun sudah nonaktif / tidak valid");
          return;
        }
        if (uData.ppobAccess !== true) {
          closeModal();
          return toast("Izin akses PPOB Kasir Anda telah dicabut Admin!");
        }
      }
    }
    const check = await verifyStaffPinOnServer(enteredPin, { fallbackError: pinErrMsg });
    pinValid = check.ok;
    if (!pinValid && check.error) pinErrMsg = check.error;
  } catch (e) {}
  finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Konfirmasi & Bayar";
    }
  }

  if (!pinValid) {
    return showPinError(pinErrMsg);
  }

  const product = (ppobState.products || []).find(p => p.sku === sku);
  closeModal();
  await executeDigitalOrderAfterPin({
    provider: "ppob",
    sku,
    sellPrice,
    targetNo: ppobState.customerNo,
    productName: product?.name || sku,
    paymentMethod: selectedDigitalPayMethod,
  });
}

let ppobTxSubmitting = false;

async function processPpobTransaction(sku, sellPrice, isTesting = false, payOpt = null) {
  if (ppobTxSubmitting) return toast("Transaksi PPOB sedang diproses, tunggu sebentar...");
  if (!canTx()) return toast(txBlockedMessage());
  const product = ppobState.products.find(p => p.sku === sku);
  if (!product) return toast("Produk tidak ditemukan");

  ppobTxSubmitting = true;
  showLoad(true);
  try {
    const verified = await verifyTransactionAllowedServer(todayKey());
    if (!verified.ok) {
      throw new Error(verified.msg || "Transaksi ditolak. Cek absen/closing ulang.");
    }
    const refId = `PPOB-${Date.now()}-${cleanUser(state.user?.username || 'kasir')}`;
    const isPln = product.category === 'PLN';

    const simulatedSn = isPln 
      ? `${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`
      : `SN${Date.now()}${Math.floor(100 + Math.random() * 900)}`;

    let realStatus = isTesting ? "Sukses" : "Pending";
    let realSn = isTesting ? simulatedSn : "";
    let realMessage = isTesting ? "Simulasi Berhasil" : "";

    if (!isTesting) {
      let apiResult = null;
      let connMode = String(ppobState.ppobConnectionMode || "").trim().toLowerCase();

      try {
        const latestSetSnap = await getDocFromServer(doc(db, "closings", "__ppob_settings")).catch(() => null);
        if (latestSetSnap && latestSetSnap.exists()) {
          const ls = latestSetSnap.data() || {};
          if (ls.ppobConnectionMode) connMode = String(ls.ppobConnectionMode).trim().toLowerCase();
          if (ls.ppobPublicIp) ppobState.ppobPublicIp = String(ls.ppobPublicIp).trim();
          if (ls.ppobLocalIp !== undefined) ppobState.ppobLocalIp = String(ls.ppobLocalIp).trim();
          if (ls.ppobPort) ppobState.ppobPort = Number(ls.ppobPort) || 3001;
          ppobState.ppobConnectionMode = connMode;
        }
      } catch (eSyncIp) {}

      const proxyHosts = buildStaffPpobProxyHosts();
      const httpsProxyHosts = proxyHosts.filter(h => h.startsWith("https://"));
      const httpProxyHosts = proxyHosts.filter(h => !h.startsWith("https://"));
      const preferProxyOverApk = connMode === "stb" || httpsProxyHosts.length > 0;

      const tryFetchChargeHosts = async (hosts, timeoutMs) => {
        for (const host of hosts) {
          try {
            const r = await fetch(`${host}/charge`, {
              method: "POST",
              headers: staffAuthHeaders({ "Content-Type": "application/json" }),
              body: JSON.stringify({
                buyer_sku_code: product.sku,
                customer_no: ppobState.customerNo,
                ref_id: refId,
                testing: false
              }),
              signal: AbortSignal.timeout(timeoutMs)
            });
            if (r.ok) {
              const j = await r.json();
              if (j && (j.data || j.raw || j.error)) return j;
            }
          } catch (eHost) {}
        }
        return null;
      };

      const tryWorkerCharge = async () => {
        try {
          const workerRes = await fetch(`${ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL}/ppob-charge`, {
            method: "POST",
            headers: staffAuthHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({
              buyer_sku_code: product.sku,
              customer_no: ppobState.customerNo,
              ref_id: refId,
              testing: false,
              proxy_ip: ppobState.ppobPublicIp,
              proxy_local_ip: ppobState.ppobLocalIp,
              proxy_port: ppobState.ppobPort
            }),
            signal: AbortSignal.timeout(20000)
          });
          if (workerRes.ok) {
            return await workerRes.json();
          }
        } catch (errWorker) {
          console.warn("Charge via worker gagal:", errWorker);
        }
        return null;
      };

      const tryNativeBridge = async () => {
        if (!hasNativeAndroidDigiflazzBridge()) return null;
        const nativeRes = await invokeNativeAndroidBridge(
          "digiflazzChargeAsync",
          product.sku,
          ppobState.customerNo,
          refId,
          false
        );
        if (nativeRes && (nativeRes.data || nativeRes.raw || nativeRes.error)) {
          const nd = nativeRes?.data?.data || nativeRes?.data || {};
          if (typeof nd.deposit === "number") {
            setDoc(doc(db, "closings", "__ppob_balance"), {
              id: "__ppob_balance",
              deposit: nd.deposit,
              updatedAtMs: Date.now()
            }, { merge: true }).catch(() => {});
          }
          return nativeRes;
        }
        return null;
      };

      // Mode STB / HTTPS Tunnel (termasuk saat pakai data seluler 4.5G HP):
      // 1. Tunnel HTTPS langsung -> 2. LAN WiFi STB -> 3. Cloudflare Worker -> STB (menghindari blokir DNS carrier HP ke trycloudflare.com) -> 4. Native APK terakhir.
      if (preferProxyOverApk) {
        apiResult = await tryFetchChargeHosts(httpsProxyHosts, 7000);
        if (!apiResult) apiResult = await tryFetchChargeHosts(httpProxyHosts, 2200);
        if (!apiResult) apiResult = await tryWorkerCharge();
        if (!apiResult) apiResult = await tryNativeBridge();
      } else {
        apiResult = await tryNativeBridge();
        if (!apiResult) apiResult = await tryFetchChargeHosts(httpProxyHosts, 3500);
        if (!apiResult) apiResult = await tryWorkerCharge();
      }

      if (!apiResult) {
        throw new Error("Server PPOB tidak terjangkau. Pastikan menggunakan APK Kasir terbaru (V3) atau koneksi internet stabil.");
      }

      let parsedRaw = null;
      if (!apiResult.data && typeof apiResult.raw === "string" && apiResult.raw.trim()) {
        try { parsedRaw = JSON.parse(apiResult.raw); } catch (eRaw) {}
      }
      const d = apiResult?.data?.data || apiResult?.data || parsedRaw?.data?.data || parsedRaw?.data || parsedRaw || {};
      const httpCode = Number(apiResult?.status_code || apiResult?.status || apiResult?.statusCode || 200);
      const rc = String(d.rc || "").trim();
      const rawStatusLower = String(d.status || "").toLowerCase().trim();
      realSn = String(d.sn || "").trim();
      realMessage = String(d.message || apiResult?.error || parsedRaw?.message || "").trim();
      const msgLower = realMessage.toLowerCase();

      const isIpMismatch =
        rc === "45" ||
        msgLower.includes("ip anda") ||
        msgLower.includes("tidak kami kenali") ||
        msgLower.includes("whitelist");

      const isExplicitFail =
        apiResult?.ok === false ||
        httpCode >= 400 ||
        rawStatusLower === "gagal" ||
        rawStatusLower === "failed" ||
        rawStatusLower === "error" ||
        (rc !== "" && rc !== "00" && rc !== "03") ||
        isIpMismatch ||
        (Boolean(apiResult?.error) && rawStatusLower !== "pending" && rawStatusLower !== "sukses" && rawStatusLower !== "success" && rc !== "00" && rc !== "03") ||
        (!d.status && !rc && !d.ref_id && !realSn);

      if (isExplicitFail) {
        if (isIpMismatch) {
          const ipMatch = realMessage.match(/(\d{1,3}(?:\.\d{1,3}){3})/);
          if (ipMatch && ipMatch[1]) {
            syncStaffPublicIpToDb(true, ipMatch[1]);
          }
          realMessage = `IP tidak cocok dengan Digiflazz (${realMessage || "RC 45"}). Saldo Digiflazz tidak terpotong.`;
        } else {
          realMessage = realMessage || `Transaksi ditolak oleh Digiflazz (${rc ? "RC " + rc : "Gagal"}). Saldo Digiflazz tidak terpotong.`;
        }
        realStatus = "Gagal";
      } else {
        realStatus = (rawStatusLower === "sukses" || rawStatusLower === "success" || rc === "00") ? "Sukses" : "Pending";
      }
      const lastSaldo = typeof d.buyer_last_saldo === "number"
        ? d.buyer_last_saldo
        : (typeof d.deposit === "number" ? d.deposit : null);
      if (lastSaldo !== null) {
        const balPayload = { id: "__ppob_balance", deposit: Number(lastSaldo), updatedAtMs: Date.now() };
        ppobState.balance = balPayload;
        setDoc(doc(db, "closings", "__ppob_balance"), balPayload, { merge: true }).catch(() => {});
        if (typeof updatePpobBalanceUi === "function") updatePpobBalanceUi();
      }
    }

    const now = Date.now();
    const u = key(state.user?.username || "kasir");
    const kasirName = state.user?.name || state.user?.username || "Kasir";
    const modalPrice = Number(product.price || 0);
    const profit = Math.max(0, sellPrice - modalPrice);
    const userRole = state.user?.role || "staff";

    const payMeta = getDigitalPayMeta(payOpt?.paymentMethod || "cash", "Tunai (PPOB)");
    const isCashPay = payMeta.paymentMethod === "cash";
    const qrisOid = String(payOpt?.qrisOrderId || "").trim();

    const txPayload = {
      id: refId,
      clientId: refId,
      ref_id: refId,
      type: "ppob",
      isPpob: true,
      bonusExempt: true,
      category: "ppob",
      ppobCategory: product.category || "",
      brand: product.brand || "",
      user: u,
      name: kasirName,
      cashier_name: kasirName,
      amount: sellPrice,
      note: `[PPOB] ${product.name} (${ppobState.customerNo})`,
      customer_no: ppobState.customerNo,
      buyer_sku_code: product.sku,
      product_name: product.name,
      price_modal: modalPrice,
      price_sell: sellPrice,
      profit: realStatus === "Gagal" ? 0 : profit,
      status: realStatus,
      is_testing: isTesting,
      sn: realSn,
      message: realMessage,
      paymentMethod: payMeta.paymentMethod,
      paymentLabel: payMeta.paymentLabel,
      paymentChannel: payMeta.paymentChannel,
      isNonCashPayment: payMeta.isNonCashPayment,
      qrisOrderId: qrisOid,
      paymentCashOutType: payMeta.paymentCashOutType,
      paymentStatus: isCashPay ? "success" : (realStatus === "Gagal" ? "failed" : "awaiting_payment"),
      paymentConfirmed: isCashPay && realStatus !== "Gagal",
      paymentConfirmedAtMs: (isCashPay && realStatus !== "Gagal") ? now : null,
      notifyAdmin: realStatus === "Sukses" && isCashPay,
      notificationType: "staff_transaction",
      notificationStatus: realStatus === "Gagal"
        ? "failed"
        : ((realStatus === "Sukses" && isCashPay) ? "pending" : (isCashPay ? "waiting_ppob" : "waiting_payment")),
      settledAtMs: (realStatus === "Sukses" && isCashPay) ? now : null,
      dateKey: todayKey(),
      monthKey: monthKey(),
      userRole: userRole,
      role: userRole,
      bonusGroup: isDaily() ? "harian" : "staff",
      bonusRate: 0,
      bonusPercent: 0,
      transactionBonusRate: 0,
      transactionBonusPercent: 0,
      closingBonusPerMinuteSnapshot: 0,
      bonusLogicVersion: 3,
      ...trialRecordFlags(state.user || {}),
      createdAtMs: now,
      deleted: false,
      createdBy: u,
      source: "ppob_transaction"
    };

    await persistAndPresentDigitalOrder(txPayload, { isCashPay, isTesting, isPln, isZid: false });
  } catch (err) {
    console.error("Gagal transaksi PPOB:", err);
    if (payOpt?.qrisOrderId) {
      toast(`⚠️ QRIS sudah dibayar (${payOpt.qrisOrderId}), tapi order pusat gagal: ${err.message || err}. Ulangi/refund manual!`, true);
    } else {
      toast("Gagal: " + (err.message || err), true);
    }
  } finally {
    ppobTxSubmitting = false;
    showLoad(false);
  }
}

window.switchPpobTab = switchPpobTab;
window.switchPpobTabKeepSearch = switchPpobTabKeepSearch;
window.handlePpobSearchInput = handlePpobSearchInput;
window.clearPpobSearch = clearPpobSearch;
window.updatePpobProductList = updatePpobProductList;
window.handlePpobCustomerInput = handlePpobCustomerInput;
window.clearPpobCustomerInput = clearPpobCustomerInput;
window.selectPpobBrand = selectPpobBrand;
window.confirmPpobOrder = confirmPpobOrder;
window.promptPpobPinAndPay = promptPpobPinAndPay;
window.submitPpobPinConfirm = submitPpobPinConfirm;
window.processPpobTransaction = processPpobTransaction;
window.renderPpob = renderPpob;

// === MODUL ZIDSTORE TERPISAH (PPOB & XL/AXIS AKRAB) ===
let zidState = {
  tab: "akrab", // 'akrab' | 'pulsa' | 'data' | 'emoney' | 'digital' | 'lainnya'
  brand: "",
  customerNo: "",
  search: "",
  products: [],
  akrabPackages: [],
  markup: 1500,
  roundUpTo: 1000,
  priceBaseMode: "nominal",
  kasirFilterMode: "all",
  hiddenCodes: {},
  selectedCodes: {},
  customNames: {},
  customPrices: {},
  visibleMenus: digitalVisibleMenusState.zidstore,
  balance: null,
  loading: false
};

function getZidStoreItemCode(item) {
  return String(item?.package_code || item?.code || item?.sku || "").trim();
}

function getZidStoreDisplayName(item) {
  const code = getZidStoreItemCode(item);
  const custom = code && zidState.customNames ? String(zidState.customNames[code] || "").trim() : "";
  return custom || String(item?.name || code || "");
}

function isZidStoreItemVisibleInKasir(item) {
  const code = getZidStoreItemCode(item);
  if (!code) return false;
  if (zidState.kasirFilterMode === "selected") {
    return Boolean(zidState.selectedCodes && zidState.selectedCodes[code]);
  }
  return !(zidState.hiddenCodes && zidState.hiddenCodes[code]);
}

let lastPpobBalanceFetchAtMs = 0;

function applyPpobBalanceDoc(provider, snap) {
  const isDigi = provider === "digiflazz";
  const nextVal = (snap && snap.exists && snap.exists() && typeof snap.data()?.deposit === "number")
    ? {
        loaded: true,
        deposit: Number(snap.data().deposit),
        updatedAtMs: Number(snap.data().updatedAtMs || 0),
        username: String(snap.data().username || "")
      }
    : { loaded: true, missing: true, deposit: null, updatedAtMs: 0, username: "" };
  if (isDigi) ppobState.balance = nextVal;
  else zidState.balance = nextVal;
  updatePpobBalanceUi();
}

async function loadPpobAndZidBalancesFromDb(force = false) {
  const nowMs = Date.now();
  if (!force && lastPpobBalanceFetchAtMs && (nowMs - lastPpobBalanceFetchAtMs < 15000)) {
    return;
  }
  lastPpobBalanceFetchAtMs = nowMs;
  try {
    const [digiSnap, zidSnap, ppobSetSnap, zidSetSnap] = await Promise.all([
      getDocFromServer(doc(db, "closings", "__ppob_balance")).catch(() => null),
      getDocFromServer(doc(db, "closings", "__zidstore_balance")).catch(() => null),
      getDocFromServer(doc(db, "closings", "__ppob_settings")).catch(() => null),
      getDocFromServer(doc(db, "closings", "__zidstore_settings")).catch(() => null)
    ]);
    if (digiSnap) applyPpobBalanceDoc("digiflazz", digiSnap);
    else if (!ppobState.balance) ppobState.balance = { loaded: true, missing: true, deposit: null, updatedAtMs: 0 };
    if (zidSnap) applyPpobBalanceDoc("zidstore", zidSnap);
    else if (!zidState.balance) zidState.balance = { loaded: true, missing: true, deposit: null, updatedAtMs: 0 };
    let menusChanged = false;
    if (ppobSetSnap) {
      menusChanged = applyPpobSettingsDoc(ppobSetSnap.exists() ? (ppobSetSnap.data() || {}) : {}) || menusChanged;
    }
    if (zidSetSnap && typeof applyZidStoreSettingsDoc === "function") {
      menusChanged = applyZidStoreSettingsDoc(zidSetSnap.exists() ? (zidSetSnap.data() || {}) : {}) || menusChanged;
    }
    updatePpobBalanceUi();
    if (menusChanged) {
      if (typeof nav === "function") nav();
      if (state.page === "ppob_hub" || state.page === "home" || state.page === "fast_cashier" || state.page === "ramadhan_cashier") {
        debouncedRender();
      }
    }
  } catch (e) {}
}

function getProviderBalanceView(provider) {
  const isDigi = provider === "digiflazz";
  const info = isDigi ? ppobState.balance : zidState.balance;
  const label = isDigi ? "Saldo Digiflazz" : "Saldo ZidStore";
  if (!info) {
    return { label, amountText: "Memuat...", timeText: "", status: "loading", isEmpty: false };
  }
  if (info.missing || typeof info.deposit !== "number") {
    return { label, amountText: "Belum dicek Admin", timeText: "", status: "missing", isEmpty: false };
  }
  const dep = Number(info.deposit || 0);
  const timeText = info.updatedAtMs
    ? new Date(info.updatedAtMs).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
    : "";
  const status = dep <= 0 ? "empty" : (dep < 25000 ? "low" : "ok");
  return {
    label,
    amountText: `Rp ${rp(dep)}`,
    timeText,
    status,
    isEmpty: dep <= 0
  };
}

function renderProviderBalanceBadge(provider) {
  const isDigi = provider === "digiflazz";
  const v = getProviderBalanceView(provider);
  let bg = isDigi ? "rgba(5,150,105,0.12)" : "rgba(79,70,229,0.12)";
  let border = isDigi ? "rgba(5,150,105,0.3)" : "rgba(79,70,229,0.28)";
  let color = isDigi ? "#065f46" : "#3730a3";
  if (v.status === "empty") {
    bg = "#fef2f2";
    border = "#fca5a5";
    color = "#b91c1c";
  } else if (v.status === "low") {
    bg = "#fffbeb";
    border = "#fcd34d";
    color = "#b45309";
  } else if (v.status === "loading" || v.status === "missing") {
    bg = "rgba(255,255,255,0.75)";
    border = "rgba(148,163,184,0.4)";
    color = "#475569";
  }
  const warnSuffix = v.status === "empty" ? " (Kosong)" : (v.status === "low" ? " (Menipis)" : "");
  const timeSuffix = v.timeText ? ` &bull; ${v.timeText}` : "";
  return `<div style="display:inline-flex;align-items:center;gap:5px;margin-top:6px;padding:4px 9px;border-radius:9px;background:${bg};border:1px solid ${border};color:${color};font-size:11px;font-weight:800;max-width:100%;">
    <span>Saldo: ${v.amountText}${warnSuffix}</span>${timeSuffix ? `<span style="font-weight:600;opacity:0.8;">${timeSuffix}</span>` : ""}
  </div>`;
}

function renderProviderBalanceBar(provider) {
  const isDigi = provider === "digiflazz";
  const v = getProviderBalanceView(provider);
  let bg = isDigi ? "#ecfdf5" : "#eef2ff";
  let border = isDigi ? "#86efac" : "#a5b4fc";
  let color = isDigi ? "#065f46" : "#312e81";
  let valColor = isDigi ? "#047857" : "#3730a3";
  if (v.status === "empty") {
    bg = "#fef2f2";
    border = "#fca5a5";
    color = "#991b1b";
    valColor = "#b91c1c";
  } else if (v.status === "low") {
    bg = "#fffbeb";
    border = "#fcd34d";
    color = "#92400e";
    valColor = "#b45309";
  }
  const badgeText = v.status === "empty" ? "Saldo kosong" : (v.status === "low" ? "Saldo menipis" : (v.timeText ? `Update ${v.timeText}` : "Ikut Admin Only"));
  return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:${bg};border:1.5px solid ${border};border-radius:12px;padding:8px 12px;margin-bottom:12px;">
    <div style="display:flex;align-items:center;gap:6px;min-width:0;">
      <span style="font-size:11px;font-weight:800;color:${color};">${v.label}:</span>
      <span class="num" style="font-size:13.5px;font-weight:900;color:${valColor};">${v.amountText}</span>
    </div>
    <span style="font-size:10px;font-weight:800;color:${color};background:rgba(255,255,255,0.75);padding:2px 8px;border-radius:999px;white-space:nowrap;">${badgeText}</span>
  </div>`;
}

function updatePpobBalanceUi() {
  const hubDigi = document.getElementById("hubDigiBalanceBadge");
  if (hubDigi) hubDigi.innerHTML = renderProviderBalanceBadge("digiflazz");
  const hubZid = document.getElementById("hubZidBalanceBadge");
  if (hubZid) hubZid.innerHTML = renderProviderBalanceBadge("zidstore");
  const ppobBar = document.getElementById("ppobPageBalanceBar");
  if (ppobBar) ppobBar.innerHTML = renderProviderBalanceBar("digiflazz");
  const zidBar = document.getElementById("zidPageBalanceBar");
  if (zidBar) zidBar.innerHTML = renderProviderBalanceBar("zidstore");
}

function renderPpobTxLockBanner() {
  if (typeof canTx !== "function" || canTx()) return "";
  const msg = typeof txBlockedMessage === "function" ? txBlockedMessage() : "Transaksi terkunci";
  return `<div style="background:#fef2f2;border:1.5px solid #fca5a5;border-radius:14px;padding:10px 13px;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
    <div style="min-width:0;">
      <div style="font-size:11.5px;font-weight:900;color:#991b1b;">Transaksi PPOB Terkunci</div>
      <div style="font-size:11px;font-weight:700;color:#b91c1c;margin-top:2px;">${esc(msg)}</div>
    </div>
    <span class="chip" style="background:#dc2626;color:#fff;border:none;font-size:10px;font-weight:800;padding:4px 8px;flex-shrink:0;">TERKUNCI</span>
  </div>`;
}

function hasDigiflazzAccess() {
  return Boolean(state.user && state.user.ppobAccess === true);
}
function hasZidStoreAccess() {
  return Boolean(state.user && state.user.zidstoreAccess === true);
}

function renderPpobHub() {
  const hasDigiPerm = hasDigiflazzAccess();
  const hasZidPerm = hasZidStoreAccess();
  if (!hasDigiPerm && !hasZidPerm) {
    toast("Anda tidak memiliki izin transaksi PPOB dari Admin!");
    return go("home");
  }
  const canDigi = canShowDigiflazzMenu();
  const canZid = canShowZidStoreMenu();

  loadPpobAndZidBalancesFromDb();

  const allToday = todayTx();
  const digitalItems = allToday
    .filter(t => isPpobTx(t) || isZidStoreTx(t))
    .sort((a, b) => ms(b) - ms(a));
  const settledDigitalItems = digitalItems.filter(t => !isDigitalTxUnsettled(t));
  const pendingDigitalItems = digitalItems.filter(t => getDigitalTxStatus(t) === "Pending");
  const digitalOmset = settledDigitalItems.reduce((s, t) => s + Number(t.amount || 0), 0);
  const akrabCount = (zidState.akrabPackages || []).filter(a => a.available !== false && Number(a.stock || 0) > 0 && isZidStoreItemVisibleInKasir(a)).length;

  if (pendingDigitalItems.length && typeof checkAllStaffPendingDigitalOrders === "function") {
    setTimeout(() => checkAllStaffPendingDigitalOrders(true), 250);
  }

  const pendingDigitalBanner = pendingDigitalItems.length
    ? `<div style="background:#fffbeb;border:1.5px solid #fcd34d;border-radius:14px;padding:10px 12px;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
         <div style="min-width:0;">
           <div style="font-size:12px;font-weight:900;color:#92400e;">⏳ ${pendingDigitalItems.length} Transaksi Masih Pending</div>
           <div style="font-size:11px;color:#b45309;margin-top:2px;">Belum masuk omset &amp; laci sebelum status Sukses.</div>
         </div>
         <button type="button" class="btn" style="background:#d97706;color:#fff;font-weight:800;font-size:11px;padding:8px 10px;border-radius:10px;border:none;white-space:nowrap;" onclick="checkAllStaffPendingDigitalOrders(false)">↻ Cek Semua</button>
       </div>`
    : "";

  const bothMenusDisabledNotice = (!canDigi && !canZid)
    ? `<div class="card pad" style="text-align:center;color:var(--muted);padding:20px 14px;">
         <div style="font-weight:800;font-size:13.5px;color:var(--text-main,#0f172a);">Semua menu PPOB &amp; ZidStore dinonaktifkan Admin</div>
         <div style="font-size:11px;margin-top:4px;">Minta Admin mengaktifkan minimal satu menu di Admin Only.</div>
       </div>`
    : "";

  page.innerHTML = `
    <div class="wrap ppob-wrap" style="padding-top:12px;padding-bottom:105px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;">
        <div>
          <div style="font-size:18px;font-weight:900;color:var(--text-main,#0f172a);display:flex;align-items:center;gap:7px;">
            <span style="width:28px;height:28px;border-radius:9px;background:#059669;color:#fff;display:inline-flex;align-items:center;justify-content:center;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 4 14 11 14 11 22 20 10 13 10 13 2"></polygon></svg>
            </span>
            Produk Digital (PPOB)
          </div>
          <div style="font-size:11.5px;color:var(--muted,#64748b);margin-top:2px;">Pilih layanan PPOB atau cek transaksi digital hari ini</div>
        </div>
        <div style="text-align:right;background:var(--card,#fff);border:1.5px solid var(--line,#e2e8f0);border-radius:12px;padding:6px 10px;flex-shrink:0;">
          <div style="font-size:9.5px;font-weight:800;color:var(--muted);text-transform:uppercase;">Sukses Hari Ini</div>
          <div style="font-size:12.5px;font-weight:900;color:#059669;">${settledDigitalItems.length} trx &bull; Rp ${rp(digitalOmset)}</div>
        </div>
      </div>

      ${pendingDigitalBanner}

      <div style="display:flex;flex-direction:column;gap:12px;margin-bottom:18px;">
        ${renderPpobTxLockBanner()}
        ${bothMenusDisabledNotice}
        ${canDigi ? `
          <div onclick="go('ppob')" style="cursor:pointer;background:linear-gradient(135deg,#ecfdf5 0%,#d1fae5 100%);border:1.5px solid #6ee7b7;border-radius:18px;padding:16px 15px;display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
              <div style="width:48px;height:48px;border-radius:14px;background:linear-gradient(135deg,#059669 0%,#10b981 100%);color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="5" y="2" width="14" height="20" rx="3" ry="3"></rect>
                  <path d="M12 18h.01" stroke-width="2.5"></path>
                  <polygon points="13 6 9 12 13 12 11 17 16 11 12 11 13 6" fill="#fde047" stroke="#fde047" stroke-width="0.8"></polygon>
                </svg>
              </div>
              <div style="min-width:0;">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span style="font-weight:900;font-size:15px;color:#065f46;">Digiflazz PPOB</span>
                  <span class="chip" style="background:#059669;color:#fff;font-size:9px;padding:2px 7px;border:none;">UTAMA</span>
                </div>
                <div style="font-size:11.5px;color:#047857;margin-top:3px;">${esc(getPpobVisibleMenuLabel())}</div>
                <div id="hubDigiBalanceBadge">${renderProviderBalanceBadge("digiflazz")}</div>
              </div>
            </div>
            <button type="button" class="btn" style="background:#059669;color:#fff;font-weight:800;font-size:12px;padding:9px 14px;border-radius:12px;border:none;flex-shrink:0;">Buka &rarr;</button>
          </div>
        ` : ""}

        ${canZid ? `
          <div onclick="go('zidstore')" style="cursor:pointer;background:linear-gradient(135deg,#eef2ff 0%,#e0e7ff 100%);border:1.5px solid #a5b4fc;border-radius:18px;padding:16px 15px;display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
              <div style="width:48px;height:48px;border-radius:14px;background:linear-gradient(135deg,#4f46e5 0%,#6366f1 100%);color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
              </div>
              <div style="min-width:0;">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span style="font-weight:900;font-size:15px;color:#312e81;">ZidStore</span>
                  <span class="chip" style="background:#ea580c;color:#fff;font-size:9px;padding:2px 7px;border:none;">AKRAB &amp; PPOB</span>
                </div>
                <div style="font-size:11.5px;color:#4338ca;margin-top:3px;">${esc(getZidStoreVisibleMenuLabel(akrabCount))}</div>
                <div id="hubZidBalanceBadge">${renderProviderBalanceBadge("zidstore")}</div>
              </div>
            </div>
            <button type="button" class="btn" style="background:#4f46e5;color:#fff;font-weight:800;font-size:12px;padding:9px 14px;border-radius:12px;border:none;flex-shrink:0;">Buka &rarr;</button>
          </div>
        ` : ""}
      </div>

      <div style="font-size:12px;font-weight:800;color:var(--muted,#64748b);margin-bottom:8px;letter-spacing:0.3px;text-transform:uppercase;">
        Transaksi Digital Hari Ini (${digitalItems.length})
      </div>
      <div class="tx-table" style="display:flex;flex-direction:column;gap:8px;">
        ${digitalItems.length
          ? digitalItems.map(t => txItem(t)).join("")
          : `<div class="card pad" style="text-align:center;color:var(--muted);padding:20px;font-size:12px;">Belum ada transaksi PPOB / ZidStore hari ini</div>`}
      </div>
    </div>
  `;
}

const ZIDSTORE_EMONEY_BRANDS = [
  { key: "DANA", id: "ZID_DANA", label: "DANA", color: "#118EEA", bgSoft: "#eff8ff", borderSoft: "#bae6fd", shadow: "rgba(17,142,234,0.28)" },
  { key: "GO PAY", id: "ZID_GOPAY", label: "GoPay", color: "#00AA13", bgSoft: "#f0fdf4", borderSoft: "#bbf7d0", shadow: "rgba(0,170,19,0.28)" },
  { key: "OVO", id: "ZID_OVO", label: "OVO", color: "#4C3494", bgSoft: "#f5f3ff", borderSoft: "#ddd6fe", shadow: "rgba(76,52,148,0.28)" },
  { key: "SHOPEE PAY", id: "ZID_SHOPEEPAY", label: "ShopeePay", color: "#EE4D2D", bgSoft: "#fff7ed", borderSoft: "#fed7aa", shadow: "rgba(238,77,45,0.28)" },
  { key: "LINKAJA", id: "ZID_LINKAJA", label: "LinkAja", color: "#E82529", bgSoft: "#fef2f2", borderSoft: "#fecaca", shadow: "rgba(232,37,41,0.25)" }
];

function getZidStoreSellPrice(item, customOpenModal = 0) {
  if (!item) return 0;
  const code = String(item.package_code || item.code || item.sku || "");
  if (customOpenModal > 0) {
    const markup = Number(zidState.markup !== undefined ? zidState.markup : 1500);
    let s = customOpenModal + markup;
    const roundTo = Number(zidState.roundUpTo || 0);
    if (roundTo > 0) s = Math.ceil(s / roundTo) * roundTo;
    return s;
  }
  const custom = zidState.customPrices && Number(zidState.customPrices[code] || 0);
  if (custom > 0) return custom;
  const modalPrice = Number(item.price || 0);
  const baseMode = String(zidState.priceBaseMode || "nominal");
  const nom = baseMode === "nominal" ? extractStaffPpobNominal(item) : 0;
  const base = nom > 0 ? nom : modalPrice;
  const markup = Number(zidState.markup !== undefined ? zidState.markup : 1500);
  let sell = base + markup;
  const roundTo = Number(zidState.roundUpTo || 0);
  if (roundTo > 0) sell = Math.ceil(sell / roundTo) * roundTo;
  return sell;
}

function getZidStoreCategoryTab(p) {
  const cat = String(p?.category || "").toLowerCase().trim();
  if (cat === "akrab" || p?.package_code) return "akrab";
  if (cat === "pulsa") return "pulsa";
  if (cat === "data" || cat.includes("kuota")) return "data";
  if (cat === "e-money" || cat === "emoney" || cat.includes("wallet")) return "emoney";
  if (cat === "digital" || cat.includes("game")) return "digital";
  return "lainnya";
}

async function callStaffZidStoreBackend(path, method = "GET", bodyObj = null) {
  const hosts = [...buildStaffPpobProxyHosts(), ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL];
  const headers = staffAuthHeaders();
  if (bodyObj !== null) headers["Content-Type"] = "application/json";
  let lastRes = null;
  for (const host of hosts) {
    try {
      const res = await fetch(`${host}${path}`, {
        method,
        headers,
        body: bodyObj !== null ? JSON.stringify(bodyObj) : undefined,
        signal: AbortSignal.timeout(path.includes("order") ? 24000 : 6000)
      });
      if (res.ok) {
        const json = await res.json();
        if (json && (json.ok || json.error_code || json.error)) return json;
        lastRes = json;
      }
    } catch (e) {}
  }
  return lastRes;
}

function applyZidStoreSettingsDoc(s = {}) {
  const prevMenusJson = JSON.stringify(digitalVisibleMenusState.zidstore);
  const nextMenus = normalizeStaffVisibleMenus(s?.visibleMenus, ZIDSTORE_TABS);
  digitalVisibleMenusState.zidstore = nextMenus;
  if (typeof zidState !== "undefined") {
    zidState.visibleMenus = nextMenus;
    if (s && typeof s === "object") {
      if (s.markup !== undefined) zidState.markup = Number(s.markup);
      if (s.roundUpTo !== undefined) zidState.roundUpTo = Number(s.roundUpTo);
      if (s.priceBaseMode !== undefined) zidState.priceBaseMode = s.priceBaseMode === "modal" ? "modal" : "nominal";
      if (s.kasirFilterMode !== undefined) zidState.kasirFilterMode = s.kasirFilterMode === "selected" ? "selected" : "all";
      if (s.hiddenCodes !== undefined) zidState.hiddenCodes = s.hiddenCodes && typeof s.hiddenCodes === "object" ? { ...s.hiddenCodes } : {};
      if (s.selectedCodes !== undefined) zidState.selectedCodes = s.selectedCodes && typeof s.selectedCodes === "object" ? { ...s.selectedCodes } : {};
      if (s.customNames !== undefined) zidState.customNames = s.customNames && typeof s.customNames === "object" ? { ...s.customNames } : {};
      if (s.customPrices && typeof s.customPrices === "object") zidState.customPrices = { ...s.customPrices };
    }
  }
  try {
    localStorage.setItem("rocky_zidstore_visible_menus_v1", JSON.stringify(nextMenus));
  } catch (eLs) {}
  ensureValidZidStoreTab();
  return prevMenusJson !== JSON.stringify(nextMenus);
}

async function loadZidStoreCatalogFromDb() {
  zidState.loading = true;
  let menusChanged = false;
  try {
    const [prodSnap, akrabSnap, setSnap] = await Promise.all([
      getDocFromServer(doc(db, "closings", "__zidstore_products")).catch(() => null),
      getDocFromServer(doc(db, "closings", "__zidstore_akrab")).catch(() => null),
      getDocFromServer(doc(db, "closings", "__zidstore_settings")).catch(() => null)
    ]);
    if (prodSnap?.exists() && Array.isArray(prodSnap.data()?.products)) {
      zidState.products = prodSnap.data().products;
    }
    if (akrabSnap?.exists() && Array.isArray(akrabSnap.data()?.packages)) {
      zidState.akrabPackages = akrabSnap.data().packages;
    }
    if (setSnap?.exists()) {
      menusChanged = applyZidStoreSettingsDoc(setSnap.data() || {});
    } else {
      menusChanged = applyZidStoreSettingsDoc({});
    }
  } catch (e) {
    console.warn("Gagal load katalog ZidStore:", e);
  } finally {
    zidState.loading = false;
  }
  return menusChanged;
}

async function refreshZidStoreAkrabStockLive() {
  try {
    const res = await callStaffZidStoreBackend("/zidstore-akrab-stock", "POST", {});
    if (res && res.ok && Array.isArray(res.packages)) {
      zidState.akrabPackages = res.packages;
      if (state.page === "zidstore" && zidState.tab === "akrab") {
        updateZidStoreList();
      }
    }
  } catch (e) {}
}

function renderZidStore({ skipFetch = false } = {}) {
  if (!hasZidStoreAccess()) {
    toast("Anda tidak memiliki izin transaksi ZidStore dari Admin!");
    return go("home");
  }

  if (!skipFetch) {
    loadPpobAndZidBalancesFromDb();
    loadZidStoreCatalogFromDb().then((menusChanged) => {
      if (state.page !== "zidstore") return;
      if (menusChanged) return renderZidStore({ skipFetch: true });
      updateZidStoreList();
      if (zidState.tab === "akrab") refreshZidStoreAkrabStockLive();
    });
  }

  ensureValidZidStoreTab();
  const visibleTabs = getVisibleZidStoreTabs();

  const headerAndBalanceHtml = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;gap:6px;">
        <button class="btn" onclick="go('ppob_hub')" style="background:var(--bg,#f8fafc);border:1px solid var(--line,#e2e8f0);border-radius:12px;padding:8px 12px;display:flex;align-items:center;gap:6px;font-weight:700;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg> Kembali
        </button>
        <div style="font-size:15px;font-weight:800;color:#312e81;display:flex;align-items:center;gap:6px;">
          <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#4f46e5;"></span> ZidStore
        </div>
        ${renderDigitalHeaderHistoryBtn("#4f46e5")}
      </div>

      <div id="zidPageBalanceBar">${renderProviderBalanceBar("zidstore")}</div>
      ${renderPpobTxLockBanner()}
  `;

  if (!visibleTabs.length) {
    page.innerHTML = `
      <div class="wrap ppob-wrap" style="padding-bottom:90px;">
        ${headerAndBalanceHtml}
        <div class="card pad" style="text-align:center;color:var(--muted);padding:26px 16px;">
          <div style="font-weight:800;font-size:14px;color:var(--text-main,#0f172a);">Menu ZidStore dinonaktifkan Admin</div>
          <div style="font-size:11.5px;margin-top:5px;">Saat ini tidak ada kategori ZidStore yang diaktifkan untuk ditampilkan.</div>
        </div>
      </div>
    `;
    return;
  }

  const isPhoneDetectTab = zidState.tab === "pulsa" || zidState.tab === "data";
  const detectedBrand = isPhoneDetectTab ? detectPhoneBrand(zidState.customerNo) : "";
  const inputLabel = zidState.tab === "akrab"
    ? "NOMOR HP XL / AXIS / LIVEON"
    : (zidState.tab === "emoney"
      ? `NOMOR HP AKUN ${esc((ZIDSTORE_EMONEY_BRANDS.find(m => m.key === zidState.brand)?.label || zidState.brand || "E-MONEY").toUpperCase())}`
      : (zidState.tab === "digital" ? "ID AKUN / NOMOR TUJUAN" : "NOMOR HP PELANGGAN"));
  const showInputCard = zidState.tab !== "emoney" || Boolean(zidState.brand);
  const tabCols = Math.min(visibleTabs.length, 3);

  page.innerHTML = `
    <div class="wrap ppob-wrap" style="padding-bottom:90px;">
      ${headerAndBalanceHtml}

      <div style="display:grid;grid-template-columns:repeat(${tabCols},1fr);gap:6px;margin-bottom:14px;">
        ${visibleTabs.map(t => {
          const active = zidState.tab === t.key;
          return `
            <button type="button" class="btn ${active ? "primary" : ""}" style="${active ? "background:#4f46e5;color:#fff;border:none;" : "background:var(--card,#fff);border:1px solid var(--line,#e2e8f0);color:var(--text-main,#0f172a);"}font-weight:800;border-radius:12px;padding:10px 4px;font-size:11px;min-height:42px;" onclick="switchZidStoreTab('${t.key}')">
              ${t.label}
            </button>
          `;
        }).join("")}
      </div>

      ${zidState.tab === "emoney" ? renderEmoneyBrandPicker(ZIDSTORE_EMONEY_BRANDS, zidState.brand, "selectZidStoreEmoneyBrand") : ""}

      ${showInputCard ? `
        <div class="card pad" style="border-radius:16px;border:1.5px solid var(--line,#e2e8f0);margin-bottom:14px;">
          <div style="font-size:12px;font-weight:800;color:var(--muted,#64748b);margin-bottom:8px;">${inputLabel}</div>
          <div style="display:flex;align-items:center;gap:8px;">
            <input id="zidCustomerInput" class="input" type="${zidState.tab === "digital" ? "text" : "tel"}" inputmode="${zidState.tab === "digital" ? "text" : "numeric"}" placeholder="" value="${esc(zidState.customerNo)}" oninput="handleZidCustomerInput(this.value)" style="width:100%;box-sizing:border-box;min-height:58px;padding:12px 16px;font-size:24px;font-weight:900;letter-spacing:1.5px;border-radius:14px;">
            <button id="btnZidClearInput" class="btn" onclick="clearZidCustomerInput()" style="background:#f1f5f9;border-radius:14px;min-height:58px;padding:0 14px;display:${zidState.customerNo ? "inline-flex" : "none"};align-items:center;justify-content:center;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
          <div id="zidDetectedBadge" style="margin-top:8px;display:${detectedBrand ? "flex" : "none"};align-items:center;gap:6px;font-size:11.5px;font-weight:800;color:#4f46e5;">
            Operator terdeteksi: <span class="chip" style="background:rgba(79,70,229,0.14);color:#4f46e5;padding:2px 8px;">${detectedBrand}</span>
          </div>
        </div>
      ` : ""}

      ${renderStaffDigitalSearchBar({
        inputId: "zidSearchInput",
        clearBtnId: "btnZidClearSearch",
        value: zidState.search,
        placeholder: "Cari nama paket / akrab / game / e-money / kode...",
        onInputFn: "handleZidSearchInput",
        onClearFn: "clearZidSearch"
      })}

      <div id="zidProductList" style="display:flex;flex-direction:column;gap:10px;">
        <div style="color:var(--muted);text-align:center;padding:24px 0;">Memuat katalog ZidStore...</div>
      </div>
    </div>
  `;

  updateZidStoreList();
}

function switchZidStoreTab(tabName, { keepSearch = false } = {}) {
  if (!getVisibleZidStoreTabs().some(t => t.key === tabName)) return;
  const prevTab = zidState.tab;
  zidState.tab = tabName;
  if (!keepSearch) zidState.search = "";
  if (tabName === "emoney") {
    zidState.brand = "";
    zidState.customerNo = "";
  } else if (tabName === "akrab") {
    zidState.brand = "XL / AXIS";
    if (prevTab === "emoney" || prevTab === "digital") zidState.customerNo = "";
  } else if (tabName === "digital" || tabName === "lainnya") {
    zidState.brand = "";
    if (prevTab !== tabName) zidState.customerNo = "";
  } else {
    if (prevTab === "emoney" || prevTab === "digital") zidState.customerNo = "";
    zidState.brand = detectPhoneBrand(zidState.customerNo) || "";
  }
  renderZidStore({ skipFetch: true });
}

function switchZidStoreTabKeepSearch(tabName) {
  switchZidStoreTab(tabName, { keepSearch: true });
}

function handleZidSearchInput(val) {
  zidState.search = String(val || "");
  updateZidStoreList();
}

function clearZidSearch() {
  zidState.search = "";
  const inputEl = document.getElementById("zidSearchInput");
  if (inputEl) {
    inputEl.value = "";
    inputEl.focus();
  }
  updateZidStoreList();
}

function selectZidStoreEmoneyBrand(brandKey) {
  zidState.brand = brandKey;
  renderZidStore();
  if (brandKey) {
    setTimeout(() => {
      const el = document.getElementById("zidCustomerInput");
      if (el) el.focus();
    }, 40);
  }
}

function handleZidCustomerInput(val) {
  const clean = zidState.tab === "digital" ? String(val || "").trim() : String(val || "").replace(/[^0-9]/g, "");
  zidState.customerNo = clean;
  const inputEl = document.getElementById("zidCustomerInput");
  if (inputEl && zidState.tab !== "digital" && inputEl.value !== clean) inputEl.value = clean;
  const clearBtn = document.getElementById("btnZidClearInput");
  if (clearBtn) clearBtn.style.display = clean ? "inline-flex" : "none";

  if (zidState.tab === "pulsa" || zidState.tab === "data") {
    const detected = detectPhoneBrand(clean);
    zidState.brand = detected;
    const badgeEl = document.getElementById("zidDetectedBadge");
    if (badgeEl) {
      if (detected) {
        badgeEl.style.display = "flex";
        badgeEl.innerHTML = `Operator terdeteksi: <span class="chip" style="background:rgba(79,70,229,0.14);color:#4f46e5;padding:2px 8px;">${detected}</span>`;
      } else {
        badgeEl.style.display = "none";
      }
    }
  }
  updateZidStoreList();
}

function clearZidCustomerInput() {
  zidState.customerNo = "";
  const inputEl = document.getElementById("zidCustomerInput");
  if (inputEl) inputEl.value = "";
  const clearBtn = document.getElementById("btnZidClearInput");
  if (clearBtn) clearBtn.style.display = "none";
  const badgeEl = document.getElementById("zidDetectedBadge");
  if (badgeEl) badgeEl.style.display = "none";
  if (zidState.tab === "pulsa" || zidState.tab === "data") zidState.brand = "";
  updateZidStoreList();
}

function getFilteredZidStoreItems({ ignoreCustomerBrand = false, tabOverride = null } = {}) {
  const tab = tabOverride || zidState.tab;
  const q = String(zidState.search || "").trim();

  if (tab === "akrab") {
    let list = (zidState.akrabPackages || []).filter(isZidStoreItemVisibleInKasir);
    if (q) {
      list = list.filter(a => matchesStaffDigitalSearch(a, q, getZidStoreDisplayName(a)));
    }
    return list.sort((a, b) => Number(b.stock || 0) - Number(a.stock || 0) || Number(a.price || 0) - Number(b.price || 0));
  }

  let list = (zidState.products || []).filter(p => getZidStoreCategoryTab(p) === tab && isZidStoreItemVisibleInKasir(p));

  if (tab === "pulsa" || tab === "data") {
    if (!ignoreCustomerBrand) {
      list = list.filter(p => matchesDetectedPhoneBrand(p.brand, zidState.customerNo));
    }
  } else if (tab === "emoney") {
    const activeBrand = String(zidState.brand || "").toUpperCase().trim();
    if (!q && (!activeBrand || String(zidState.customerNo || "").length < 10)) return [];
    if (activeBrand) {
      list = list.filter(p => matchesEmoneyBrand(p, activeBrand));
    }
  }

  if (q) {
    list = list.filter(p => matchesStaffDigitalSearch(p, q, getZidStoreDisplayName(p)));
  }

  return list.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
}

function updateZidStoreList() {
  const container = document.getElementById("zidProductList");
  if (!container) return;

  const rawQ = String(zidState.search || "").trim();
  const clearSearchBtn = document.getElementById("btnZidClearSearch");
  if (clearSearchBtn) clearSearchBtn.style.display = rawQ ? "inline-flex" : "none";

  if (zidState.tab === "emoney" && !rawQ) {
    if (!zidState.brand) {
      container.innerHTML = `
        <div class="card pad" style="text-align:center;color:var(--muted);padding:22px 16px;">
          <div style="font-weight:800;font-size:13.5px;color:var(--text-main,#0f172a);">Pilih E-Wallet terlebih dahulu</div>
          <div style="font-size:11.5px;margin-top:4px;">Klik salah satu pilihan E-Wallet di atas, atau ketik di kolom pencarian untuk melihat paket dulu</div>
        </div>`;
      return;
    }
    const len = String(zidState.customerNo || "").length;
    if (len < 10) {
      const brandLabel = ZIDSTORE_EMONEY_BRANDS.find(m => m.key === zidState.brand)?.label || zidState.brand;
      container.innerHTML = `
        <div class="card pad" style="text-align:center;color:var(--muted);padding:22px 16px;">
          <div style="font-weight:800;font-size:13.5px;color:var(--text-main,#0f172a);">Masukkan nomor HP akun ${esc(brandLabel)}</div>
          <div style="font-size:11.5px;margin-top:4px;">Produk ${esc(brandLabel)} akan muncul setelah nomor minimal 10 digit (${len}/10), atau ketik di kolom pencarian untuk cek harga dulu</div>
        </div>`;
      return;
    }
  }

  const items = getFilteredZidStoreItems();
  if (!items.length) {
    if (rawQ) {
      const isPhoneTab = zidState.tab === "pulsa" || zidState.tab === "data";
      const detected = isPhoneTab ? detectPhoneBrand(zidState.customerNo) : "";
      const allOperatorMatches = detected ? getFilteredZidStoreItems({ ignoreCustomerBrand: true }) : [];
      const otherTabs = getVisibleZidStoreTabs()
        .filter(t => t.key !== zidState.tab)
        .map(t => ({
          key: t.key,
          label: t.label,
          count: getFilteredZidStoreItems({ ignoreCustomerBrand: true, tabOverride: t.key }).length
        }))
        .filter(t => t.count > 0);
      container.innerHTML = `
        <div class="card pad" style="text-align:center;color:var(--muted);padding:22px 16px;">
          <div style="font-weight:800;font-size:13.5px;color:var(--text-main,#0f172a);">Tidak ada produk cocok untuk "${esc(rawQ)}"</div>
          <div style="font-size:11.5px;margin-top:4px;">${detected ? `Pencarian sedang dibatasi ke operator <b>${esc(detected)}</b> sesuai nomor tujuan.` : "Coba kata kunci lain atau cek kategori lainnya."}</div>
          ${allOperatorMatches.length ? `<div style="margin-top:10px;"><button type="button" class="btn" onclick="clearZidCustomerInput()" style="background:#eef2ff;border:1px solid #a5b4fc;color:#4f46e5;font-size:11.5px;font-weight:800;padding:7px 12px;border-radius:10px;">Lihat Semua Operator (${allOperatorMatches.length})</button></div>` : ""}
          ${otherTabs.length ? `<div style="margin-top:10px;display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;"><span style="font-size:11px;color:var(--muted);">Ada di menu lain:</span>${otherTabs.map(t => `<button type="button" class="btn" onclick="switchZidStoreTabKeepSearch('${t.key}')" style="background:#f8fafc;border:1px solid #cbd5e1;color:#4f46e5;font-size:11px;font-weight:800;padding:5px 10px;border-radius:9px;">${esc(t.label)} (${t.count})</button>`).join("")}</div>` : ""}
        </div>`;
      return;
    }

    const emptyCatalog = zidState.tab === "akrab" ? !(zidState.akrabPackages || []).length : !(zidState.products || []).length;
    container.innerHTML = `
      <div class="card pad" style="text-align:center;color:var(--muted);padding:24px;">
        <div style="font-weight:700;">${emptyCatalog ? "Katalog ZidStore belum ditarik Admin" : "Tidak ada produk yang sesuai"}</div>
        <div style="font-size:11px;margin-top:4px;">${emptyCatalog ? "Minta Admin klik Tarik Produk di panel ZidStore Admin Only" : "Coba ubah kata kunci pencarian atau periksa nomor tujuan"}</div>
      </div>`;
    return;
  }

  const limited = items.slice(0, 80);
  const emoneyNeedNumHint = zidState.tab === "emoney" && String(zidState.customerNo || "").length < 10
    ? " — isi nomor HP min. 10 digit untuk transaksi"
    : "";
  const moreBanner = items.length > 80
    ? `<div style="font-size:11px;color:#4f46e5;font-weight:700;text-align:center;">Menampilkan 80 dari ${items.length} produk — ketik nama paket atau nomor HP untuk mempersempit</div>`
    : (rawQ ? `<div style="font-size:11px;color:#4f46e5;font-weight:700;padding:0 2px;">Ditemukan ${items.length} produk${emoneyNeedNumHint}</div>` : "");

  container.innerHTML = moreBanner + limited.map(item => {
    const isAkrab = zidState.tab === "akrab" || Boolean(item.package_code);
    const code = String(item.package_code || item.code || item.sku || "");
    const displayName = getZidStoreDisplayName(item);
    const sellPrice = item.is_open_denom ? 0 : getZidStoreSellPrice(item);
    const stockNum = Number(item.stock || 0);
    const avail = isAkrab ? (item.available !== false && stockNum > 0) : item.available !== false;
    const stockBadge = isAkrab
      ? `<span class="chip" style="background:${stockNum > 0 ? "#dcfce7" : "#fee2e2"};color:${stockNum > 0 ? "#166534" : "#991b1b"};font-size:10px;font-weight:800;padding:2px 7px;">Stok: ${stockNum}</span>`
      : "";
    const rawDesc = String(item.description || "").replace(/\s+/g, " ").trim();
    const shortDesc = rawDesc ? (rawDesc.length > 110 ? rawDesc.slice(0, 110) + "..." : rawDesc) : "";

    return `
      <div class="card pad" style="display:flex;align-items:center;justify-content:space-between;border-radius:14px;border:1.5px solid var(--line,#e2e8f0);padding:12px 14px;cursor:${avail ? "pointer" : "not-allowed"};opacity:${avail ? "1" : "0.58"};gap:10px;" onclick="${avail ? `confirmZidStoreOrder('${esc(code)}', '${isAkrab ? "akrab" : "ppob"}')` : `toast('${isAkrab ? "Stok paket Akrab habis" : "Produk sedang tidak tersedia"}')`}">
        <div style="min-width:0;flex:1;">
          <div style="font-size:13.5px;font-weight:800;color:var(--text-main,#0f172a);line-height:1.3;">${esc(displayName)}</div>
          <div style="font-size:11px;color:var(--muted,#64748b);margin-top:3px;display:flex;align-items:center;flex-wrap:wrap;gap:6px;">
            <span>${esc(item.sub_category || item.brand || "ZidStore")} &bull; ${esc(code)}</span>
            ${stockBadge}
          </div>
          ${shortDesc ? `<div style="font-size:11px;color:#475569;margin-top:4px;line-height:1.35;">${esc(shortDesc)}</div>` : ""}
        </div>
        <div style="text-align:right;flex-shrink:0;">
          <div style="font-size:15px;font-weight:900;color:#4f46e5;">${item.is_open_denom ? "Open Denom" : `Rp ${rp(sellPrice)}`}</div>
        </div>
      </div>`;
  }).join("");
}

function confirmZidStoreOrder(code, kind = "ppob") {
  if (!canTx()) return toast(txBlockedMessage());
  const item = kind === "akrab"
    ? (zidState.akrabPackages || []).find(a => String(a.package_code || a.sku) === String(code))
    : (zidState.products || []).find(p => String(p.code || p.sku) === String(code));
  if (!item) return toast("Produk ZidStore tidak ditemukan");

  const target = String(zidState.customerNo || "").trim();
  const focusZidCustomer = () => {
    if (zidState.tab === "emoney" && !zidState.brand) {
      const matchedBrand = resolveEmoneyBrandMetaKey(ZIDSTORE_EMONEY_BRANDS, item);
      if (matchedBrand) {
        zidState.brand = matchedBrand;
        renderZidStore({ skipFetch: true });
      }
    }
    setTimeout(() => {
      const el = document.getElementById("zidCustomerInput");
      if (el) el.focus();
    }, 40);
  };
  if (!target || target.length < 4) {
    focusZidCustomer();
    return toast("Nomor / ID tujuan belum diisi dengan benar!");
  }

  if (zidState.tab !== "digital") {
    const cleanPhone = target.replace(/[^0-9]/g, "");
    if (!(/^08\d{8,13}$/.test(cleanPhone) || /^62\d{8,13}$/.test(cleanPhone))) {
      focusZidCustomer();
      return toast("Format nomor HP harus diawali 08 atau 62 (10–15 digit)!");
    }
  }

  const displayName = getZidStoreDisplayName(item);
  const isOpen = Boolean(item.is_open_denom && kind === "ppob");
  const baseSellPrice = isOpen ? 0 : getZidStoreSellPrice(item);
  const descText = String(item.description || "").trim();
  const descBox = descText
    ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;max-height:170px;overflow-y:auto;">
         <div style="font-size:10.5px;font-weight:800;color:#4f46e5;text-transform:uppercase;margin-bottom:4px;">Keterangan Paket</div>
         <div style="font-size:11.5px;color:#334155;white-space:pre-line;line-height:1.45;">${esc(descText)}</div>
       </div>`
    : `<div style="background:#f8fafc;border:1px dashed #cbd5e1;border-radius:12px;padding:9px 12px;font-size:11px;color:#64748b;">Tidak ada keterangan paket tambahan dari ZidStore untuk produk ini.</div>`;
  const openDenomBox = isOpen
    ? `<div style="background:#eef2ff;border:1.5px solid #a5b4fc;border-radius:12px;padding:10px 12px;">
         <label style="font-size:11px;font-weight:800;color:#312e81;display:block;margin-bottom:4px;">NOMINAL OPEN DENOM (Rp 10.000 - Rp 10.000.000)</label>
         <input id="zidOpenDenomInput" class="input" type="number" inputmode="numeric" value="50000" min="10000" max="10000000" style="width:100%;box-sizing:border-box;font-size:18px;font-weight:900;">
       </div>`
    : "";

  const body = `
    <div style="display:flex;flex-direction:column;gap:12px;">
      <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:14px;padding:12px 14px;">
        <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;">Tujuan Transaksi</div>
        <div style="font-size:18px;font-weight:900;color:#0f172a;letter-spacing:0.6px;margin-top:2px;">${esc(target)}</div>
        <div style="font-size:11px;color:#4f46e5;font-weight:800;margin-top:2px;">ZidStore &bull; ${kind === "akrab" ? "XL/AXIS Akrab" : esc(item.category || "PPOB")}</div>
      </div>

      <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:14px;padding:12px 14px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
          <div style="font-size:13.5px;font-weight:800;color:#0f172a;">${esc(displayName)}</div>
          ${!isOpen ? `<div style="font-size:16px;font-weight:900;color:#4f46e5;white-space:nowrap;">Rp ${rp(baseSellPrice)}</div>` : ""}
        </div>
        <div style="font-size:11px;color:var(--muted);margin-top:4px;">
          Kode: <b>${esc(code)}</b>${kind === "akrab" ? ` &bull; Stok: <b>${Number(item.stock || 0)}</b>` : ""}
        </div>
      </div>

      ${openDenomBox}
      ${descBox}
      ${renderDigitalPaymentPickerHtml("#4f46e5")}

      <button type="button" class="btn" style="width:100%;background:#4f46e5;color:#fff;font-weight:800;border-radius:12px;padding:13px 14px;font-size:13.5px;display:flex;align-items:center;justify-content:center;gap:8px;" onclick="promptZidStorePinAndPay('${esc(code)}', '${kind}', ${baseSellPrice}, ${isOpen ? "true" : "false"})">
        BAYAR ZIDSTORE
      </button>
    </div>
  `;
  modal(kind === "akrab" ? "Konfirmasi Paket Akrab" : "Konfirmasi ZidStore PPOB", body, "", "");
}

function promptZidStorePinAndPay(code, kind, sellPrice, isOpenDenom = false) {
  if (!canTx()) {
    closeModal();
    return toast(txBlockedMessage());
  }
  let finalSell = Number(sellPrice || 0);
  let openQty = 0;
  if (isOpenDenom) {
    openQty = Math.round(Number(document.getElementById("zidOpenDenomInput")?.value || 0));
    if (!Number.isFinite(openQty) || openQty < 10000 || openQty > 10000000) {
      return toast("Nominal Open Denom wajib antara Rp 10.000 sampai Rp 10.000.000!");
    }
    const item = (zidState.products || []).find(p => String(p.code || p.sku) === String(code));
    finalSell = getZidStoreSellPrice(item, openQty);
  }

  const item = kind === "akrab"
    ? (zidState.akrabPackages || []).find(a => String(a.package_code || a.sku) === String(code))
    : (zidState.products || []).find(p => String(p.code || p.sku) === String(code));
  if (!item) return toast("Produk tidak ditemukan");

  const userName = state.user?.name || state.user?.username || "Kasir";
  const payLabel = getDigitalPayMeta(selectedDigitalPayMethod, "Tunai").paymentLabel;
  const body = `
    <div style="display:flex;flex-direction:column;gap:12px;">
      <div style="background:#eef2ff;border:1.5px solid #a5b4fc;border-radius:12px;padding:11px 13px;">
        <div style="font-size:11px;font-weight:800;color:#312e81;text-transform:uppercase;">Verifikasi Kasir: ${esc(userName)}</div>
        <div style="font-size:13.5px;font-weight:800;color:#0f172a;margin-top:3px;">${esc(getZidStoreDisplayName(item))} &bull; ${esc(zidState.customerNo)}</div>
        <div style="font-size:14px;font-weight:900;color:#4f46e5;margin-top:2px;">Total: Rp ${rp(finalSell)} <span style="font-size:11px;font-weight:800;color:#312e81;">&bull; ${esc(payLabel)}</span></div>
      </div>

      <div>
        <label style="font-size:11.5px;font-weight:800;color:var(--muted);display:block;margin-bottom:6px;text-transform:uppercase;">Masukkan PIN Akun Anda</label>
        <input id="zidConfirmPinInput" class="input" type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="Masukkan PIN Anda" style="width:100%;box-sizing:border-box;font-size:18px;font-weight:900;text-align:center;letter-spacing:4px;border-radius:12px;padding:12px;" onkeydown="if(event.key==='Enter'){event.preventDefault();submitZidStorePinConfirm('${esc(code)}', '${kind}', ${finalSell}, ${openQty});}">
        <div id="zidPinErrorMsg" style="display:none;margin-top:6px;font-size:11.5px;font-weight:800;color:#dc2626;text-align:center;"></div>
      </div>

      <button id="btnSubmitZidPin" type="button" class="btn" style="width:100%;background:#4f46e5;color:#fff;font-weight:800;border-radius:12px;padding:13px 14px;font-size:13.5px;" onclick="submitZidStorePinConfirm('${esc(code)}', '${kind}', ${finalSell}, ${openQty})">
        Konfirmasi &amp; Bayar ZidStore
      </button>
    </div>
  `;
  modal("Masukkan PIN Kasir", body, "", "");
  setTimeout(() => document.getElementById("zidConfirmPinInput")?.focus(), 120);
}

async function submitZidStorePinConfirm(code, kind, sellPrice, openQty = 0) {
  if (!canTx()) {
    closeModal();
    return toast(txBlockedMessage());
  }
  const input = document.getElementById("zidConfirmPinInput");
  const errEl = document.getElementById("zidPinErrorMsg");
  const btn = document.getElementById("btnSubmitZidPin");
  const enteredPin = String(input?.value || "").trim();

  if (!enteredPin) {
    if (errEl) { errEl.textContent = "PIN wajib diisi!"; errEl.style.display = "block"; }
    input?.focus();
    return;
  }

  const uname = cleanUser(state.user?.username || "");
  let pinValid = false;
  let pinErrMsg = "PIN Anda salah! Silakan coba lagi.";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Memeriksa PIN...";
  }
  try {
    if (uname) {
      const uSnap = await getDocFromServer(doc(db, "users", uname)).catch(() => null);
      if (uSnap && uSnap.exists()) {
        const uData = uSnap.data() || {};
        if (uData.active === false || deleted(uData) || isAdmin(uData)) {
          closeModal();
          clearSessionAndRender("Akun sudah nonaktif / tidak valid");
          return;
        }
        if (uData.zidstoreAccess !== true) {
          closeModal();
          return toast("Izin akses ZidStore Anda telah dicabut Admin!");
        }
      }
    }
    const check = await verifyStaffPinOnServer(enteredPin, { fallbackError: pinErrMsg });
    pinValid = check.ok;
    if (!pinValid && check.error) pinErrMsg = check.error;
  } catch (e) {}
  finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Konfirmasi & Bayar ZidStore";
    }
  }

  if (!pinValid) {
    if (errEl) { errEl.textContent = pinErrMsg; errEl.style.display = "block"; }
    if (input) { input.value = ""; input.focus(); }
    return;
  }
  closeModal();
  const itemFinal = kind === "akrab"
    ? (zidState.akrabPackages || []).find(a => String(a.package_code || a.sku) === String(code))
    : (zidState.products || []).find(p => String(p.code || p.sku) === String(code));
  await executeDigitalOrderAfterPin({
    provider: "zidstore",
    code,
    kind,
    sellPrice,
    openQty,
    targetNo: zidState.customerNo,
    productName: itemFinal ? getZidStoreDisplayName(itemFinal) : code,
    paymentMethod: selectedDigitalPayMethod,
  });
}

let zidTxSubmitting = false;

async function processZidStoreTransaction(code, kind, sellPrice, openQty = 0, payOpt = null) {
  if (zidTxSubmitting) return toast("Transaksi ZidStore sedang diproses, tunggu sebentar...");
  if (!canTx()) return toast(txBlockedMessage());
  const item = kind === "akrab"
    ? (zidState.akrabPackages || []).find(a => String(a.package_code || a.sku) === String(code))
    : (zidState.products || []).find(p => String(p.code || p.sku) === String(code));
  if (!item) return toast("Produk ZidStore tidak ditemukan");

  zidTxSubmitting = true;
  showLoad(true);
  try {
    const verified = await verifyTransactionAllowedServer(todayKey());
    if (!verified.ok) {
      throw new Error(verified.msg || "Transaksi ditolak. Cek absen/closing ulang.");
    }
    const u = key(state.user?.username || "kasir");
    const refId = `ZID-${Date.now()}-${u}`;
    const targetNo = String(zidState.customerNo || "").trim();
    const modalPrice = openQty > 0 ? openQty : Number(item.price || 0);

    const apiRes = await callStaffZidStoreBackend("/zidstore-order", "POST", {
      kind,
      code,
      target: targetNo,
      ref_id: refId,
      qty: openQty > 0 ? openQty : undefined,
      expected_price: openQty > 0 ? undefined : modalPrice
    });

    if (!apiRes) {
      throw new Error("Server proxy / worker ZidStore tidak terjangkau. Pastikan proxy aktif atau koneksi internet stabil.");
    }

    const d = apiRes.data || {};
    const stLower = String(d.status || (apiRes.ok ? "pending" : "failed")).toLowerCase();
    const mappedStatus = (!apiRes.ok || stLower === "failed")
      ? "Gagal"
      : (stLower === "success" ? "Sukses" : "Pending");
    const zidMsg = mappedStatus === "Gagal"
      ? String(d.message || apiRes.error || "Pesanan gagal di ZidStore (saldo panel dikembalikan otomatis)")
      : String(d.message || "");

    const now = Date.now();
    const kasirName = state.user?.name || state.user?.username || "Kasir";
    const userRole = state.user?.role || "staff";
    const actualModal = Number(d.price || modalPrice || 0);
    const profit = mappedStatus === "Gagal" ? 0 : Math.max(0, sellPrice - actualModal);
    const displayName = getZidStoreDisplayName(item);

    const payMeta = getDigitalPayMeta(payOpt?.paymentMethod || "cash", kind === "akrab" ? "Tunai (Akrab)" : "Tunai (ZidStore)");
    const isCashPay = payMeta.paymentMethod === "cash";
    const qrisOid = String(payOpt?.qrisOrderId || "").trim();

    const txPayload = {
      id: refId,
      clientId: refId,
      ref_id: refId,
      zidstoreOrderId: String(d.id || ""),
      zidstoreKind: kind,
      provider: "zidstore",
      isZidstore: true,
      type: "zidstore",
      bonusExempt: true,
      category: kind === "akrab" ? "akrab" : "zidstore",
      ppobCategory: kind === "akrab" ? "Akrab" : (item.category || "ZidStore"),
      brand: item.brand || "ZidStore",
      user: u,
      name: kasirName,
      cashier_name: kasirName,
      amount: sellPrice,
      note: `${kind === "akrab" ? "[AKRAB]" : "[ZIDSTORE]"} ${displayName} (${targetNo})`,
      customer_no: targetNo,
      buyer_sku_code: code,
      product_name: displayName,
      price_modal: actualModal,
      price_sell: sellPrice,
      profit,
      status: mappedStatus,
      sn: String(d.sn || ""),
      message: zidMsg,
      paymentMethod: payMeta.paymentMethod,
      paymentLabel: payMeta.paymentLabel,
      paymentChannel: payMeta.paymentChannel,
      isNonCashPayment: payMeta.isNonCashPayment,
      qrisOrderId: qrisOid,
      paymentCashOutType: payMeta.paymentCashOutType,
      paymentStatus: isCashPay ? "success" : (mappedStatus === "Gagal" ? "failed" : "awaiting_payment"),
      paymentConfirmed: isCashPay && mappedStatus !== "Gagal",
      paymentConfirmedAtMs: (isCashPay && mappedStatus !== "Gagal") ? now : null,
      notifyAdmin: mappedStatus === "Sukses" && isCashPay,
      notificationType: "staff_transaction",
      notificationStatus: mappedStatus === "Gagal"
        ? "failed"
        : ((mappedStatus === "Sukses" && isCashPay) ? "pending" : (isCashPay ? "waiting_ppob" : "waiting_payment")),
      settledAtMs: (mappedStatus === "Sukses" && isCashPay) ? now : null,
      dateKey: todayKey(),
      monthKey: monthKey(),
      userRole,
      role: userRole,
      bonusGroup: isDaily() ? "harian" : "staff",
      bonusRate: 0,
      bonusPercent: 0,
      transactionBonusRate: 0,
      transactionBonusPercent: 0,
      closingBonusPerMinuteSnapshot: 0,
      bonusLogicVersion: 3,
      ...trialRecordFlags(state.user || {}),
      source: "zidstore_transaction",
      deleted: false,
      createdBy: u,
      createdAtMs: now,
      updatedAtMs: now
    };

    await persistAndPresentDigitalOrder(txPayload, { isCashPay, isTesting: false, isPln: false, isZid: true });
  } catch (err) {
    if (payOpt?.qrisOrderId) {
      toast(`⚠️ QRIS sudah dibayar (${payOpt.qrisOrderId}), tapi order ZidStore gagal: ${err.message || err}. Ulangi/refund manual!`, true);
    } else {
      toast("Gagal: " + (err.message || err), true);
    }
  } finally {
    zidTxSubmitting = false;
    showLoad(false);
  }
}

function renderDigitalOrderResultModalBody(tx, { isTesting = false, isPln = false, pollStep = 0 } = {}) {
  const st = getDigitalTxStatus(tx);
  const awaitingPay = isDigitalAwaitingBuyerPay(tx);
  const isQrisPay = String(tx?.paymentChannel || "").toLowerCase() === "qris_barcode" || String(tx?.paymentMethod || "") === "qris_transfer";
  const isZid = isZidStoreTx(tx);
  const isPlnItem = isPln || String(tx?.buyer_sku_code || tx?.note || "").toLowerCase().includes("pln");
  const sell = Number(tx?.price_sell || tx?.amount || 0);
  const provLabel = isZid ? "ZidStore" : "Digiflazz";
  const accent = isZid ? "#4f46e5" : "#059669";

  let circleBg = "#dcfce7";
  let circleBorder = "#86efac";
  let strokeColor = "#16a34a";
  let iconSvg = `<polyline points="20 6 9 17 4 12"></polyline>`;
  let titleText = isZid ? "Transaksi ZidStore Sukses!" : "Transaksi Berhasil!";
  let subText = isTesting ? "Mode Simulasi Sandbox (Saldo Aman)" : "Produk terkirim &amp; pembayaran lunas masuk omset";

  if (awaitingPay) {
    circleBg = "#ffedd5";
    circleBorder = "#fdba74";
    strokeColor = "#ea580c";
    titleText = `Produk ${provLabel} Terkirim!`;
    subText = `Sekarang silakan tagih <b>${isQrisPay ? "QRIS Barcode" : "Transfer / Gesek EDC"}</b> ke pembeli`;
  } else if (st === "Pending") {
    circleBg = "#fef3c7";
    circleBorder = "#fcd34d";
    strokeColor = "#d97706";
    iconSvg = `<circle cx="12" cy="12" r="9"></circle><polyline points="12 7 12 12 15 14"></polyline>`;
    titleText = `Order ${provLabel} PENDING`;
    subText = `Sedang dicek otomatis${pollStep ? ` (${pollStep}/8)` : ""} &bull; Belum masuk omset / belum tagih pembeli`;
  } else if (st === "Gagal") {
    circleBg = "#fee2e2";
    circleBorder = "#fca5a5";
    strokeColor = "#dc2626";
    iconSvg = `<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>`;
    titleText = `Order ${provLabel} GAGAL`;
    subText = "Saldo pusat kembali &bull; Aman (pembeli belum bayar jika QRIS/EDC)";
  }

  const refId = String(tx?.ref_id || tx?.id || "");
  const prodName = String(tx?.product_name || tx?.note || "").replace(/^\[(PPOB|ZIDSTORE|AKRAB)\]\s*/i, "");
  const unsettledAmt = st !== "Sukses" || awaitingPay;

  return `
    <div style="text-align:center;padding:8px 0;">
      <div style="width:60px;height:60px;border-radius:50%;background:${circleBg};display:flex;align-items:center;justify-content:center;margin:0 auto 12px;border:2.5px solid ${circleBorder};">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="${strokeColor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${iconSvg}</svg>
      </div>
      <div style="font-size:17px;font-weight:900;color:#0f172a;">${titleText}</div>
      <div style="font-size:11.5px;color:${st === "Gagal" ? "#b91c1c" : (awaitingPay ? "#c2410c" : (st === "Pending" ? "#b45309" : "var(--muted)"))};font-weight:700;margin-top:3px;">${subText}</div>

      <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:14px;padding:12px;text-align:left;margin:14px 0;">
        <div style="font-size:11px;color:var(--muted);font-weight:700;">${isPlnItem ? "NOMOR TOKEN PLN:" : "NOMOR SERIAL NUMBER (SN):"}</div>
        <div id="zidSuccessSnText" style="font-size:15.5px;font-weight:900;color:${st === "Gagal" ? "#dc2626" : accent};letter-spacing:0.6px;word-break:break-all;margin-top:3px;">${esc(tx?.sn || (st === "Gagal" ? (tx?.message || "Transaksi Gagal") : "Sedang diproses (otomatis dicek tiap 5 detik)"))}</div>
        <div style="font-size:11.5px;color:var(--muted);margin-top:8px;">Tujuan: <b style="color:#0f172a;">${esc(tx?.customer_no || "-")}</b></div>
        <div style="font-size:11.5px;color:var(--muted);margin-top:2px;">Produk: <b style="color:#0f172a;">${esc(prodName)}</b></div>
        <div style="font-size:11.5px;color:var(--muted);margin-top:2px;">Harga Jual: <b style="color:${accent};${unsettledAmt ? "text-decoration:line-through;opacity:0.65;" : ""}">Rp ${rp(sell)}</b>${unsettledAmt ? ` <span style="font-size:10px;font-weight:800;color:${awaitingPay ? "#c2410c" : "#b45309"};">(${awaitingPay ? "Belum dibayar pembeli" : (st === "Gagal" ? "Batal" : "Ditahan")})</span>` : ""}</div>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${st !== "Sukses" ? `<button type="button" class="btn" style="flex:1;background:${st === "Pending" ? "#fef3c7" : "#f1f5f9"};color:${st === "Pending" ? "#92400e" : "#475569"};border:1.5px solid ${st === "Pending" ? "#fcd34d" : "#cbd5e1"};font-weight:800;border-radius:12px;padding:12px;" onclick="checkStaffDigitalOrderStatus('${esc(refId)}', { fromResultModal: true })">&#8635; Cek Status Sekarang</button>` : ""}
        ${awaitingPay ? `<button type="button" class="btn primary" style="flex:1;background:${isQrisPay ? "#0284c7" : "#ea580c"};color:#fff;font-weight:900;border-radius:12px;padding:12px;" onclick="openPostSuccessBuyerPayment('${esc(refId)}')">${isQrisPay ? "📱 Tampilkan QRIS" : "💳 Konfirmasi EDC"}</button><button type="button" class="btn" style="flex:1;background:#ecfdf5;color:#047857;border:1.5px solid #86efac;font-weight:800;border-radius:12px;padding:12px;" onclick="switchDigitalPayToCash('${esc(refId)}')">💵 Ganti Tunai</button>` : ""}
        ${st === "Sukses" && !awaitingPay ? `<button type="button" class="btn primary" style="flex:1;background:${accent};color:#fff;font-weight:800;border-radius:12px;padding:12px;" onclick="closeModal(); if (typeof openReceiptPreview === 'function' && window.__lastPpobReceipt) openReceiptPreview(window.__lastPpobReceipt, 'Struk ${provLabel}');">Cetak Struk</button>` : ""}
        <button type="button" class="btn" style="flex:1;background:#f1f5f9;border:1px solid #cbd5e1;font-weight:700;border-radius:12px;padding:12px;" onclick="closeModal(); go('ppob_hub');">Selesai</button>
      </div>
    </div>`;
}

let _digitalPollTimer = null;
function startDigitalPendingPolling(refId) {
  if (_digitalPollTimer) {
    clearTimeout(_digitalPollTimer);
    _digitalPollTimer = null;
  }
  let attempt = 0;
  const maxAttempts = 8;
  const tick = async () => {
    attempt++;
    const tx = findTxById(refId);
    if (!tx || getDigitalTxStatus(tx) !== "Pending" || attempt > maxAttempts) return;
    const res = await checkStaffDigitalOrderStatus(refId, { silent: true, fromResultModal: true });
    const wrap = document.getElementById("digitalOrderResultWrap");
    if (wrap && wrap.getAttribute("data-ref-id") === String(refId)) {
      const updatedTx = findTxById(refId) || tx;
      if (res && res.mapped === "Sukses" && isDigitalAwaitingBuyerPay(updatedTx)) {
        openPostSuccessBuyerPayment(refId);
        return;
      }
      wrap.innerHTML = renderDigitalOrderResultModalBody(updatedTx, { pollStep: attempt });
    }
    if (res && res.mapped === "Pending" && attempt < maxAttempts) {
      _digitalPollTimer = setTimeout(tick, 5000);
    }
  };
  _digitalPollTimer = setTimeout(tick, 5000);
}

async function checkStaffDigitalOrderStatus(txId, { silent = false, fromResultModal = false } = {}) {
  const t = findTxById(txId);
  if (!t) {
    if (!silent) toast("Transaksi tidak ditemukan");
    return null;
  }
  const isZid = isZidStoreTx(t);
  const wasPending = getDigitalTxStatus(t) === "Pending";
  if (!silent) showLoad(true);
  try {
    let mapped = getDigitalTxStatus(t);
    let nextSn = String(t.sn || "");
    let nextMsg = String(t.message || "");
    let nextModal = Number(t.price_modal || 0);

    if (isZid) {
      const identifier = String(t.zidstoreOrderId || t.ref_id || t.id || "").trim();
      const kind = isZidStoreAkrabTx(t) ? "akrab" : "ppob";
      const res = await callStaffZidStoreBackend("/zidstore-order-status", "POST", { kind, identifier });
      if (!res || !res.ok || !res.data) {
        if (!silent) toast(res?.error || "Gagal cek status ZidStore", true);
        return null;
      }
      const d = res.data;
      const stLower = String(d.status || "").toLowerCase();
      mapped = stLower === "success" ? "Sukses" : (stLower === "failed" ? "Gagal" : "Pending");
      nextSn = String(d.sn || t.sn || "");
      nextMsg = String(d.message || t.message || "");
      if (Number(d.price || 0) > 0) nextModal = Number(d.price);
    } else {
      const sku = String(t.buyer_sku_code || t.sku || "").trim();
      const customerNo = String(t.customer_no || "").trim();
      const refId = String(t.ref_id || t.id || "").trim();
      if (!sku || !customerNo || !refId) {
        if (!silent) toast("Data ref_id / SKU Digiflazz tidak lengkap");
        return null;
      }
      const proxyHosts = buildStaffPpobProxyHosts();
      const payload = { buyer_sku_code: sku, customer_no: customerNo, ref_id: refId, testing: Boolean(t.is_testing) };
      let res = null;
      for (const host of proxyHosts) {
        try {
          const r = await fetch(`${host}/ppob-order-status`, {
            method: "POST",
            headers: staffAuthHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(7000)
          });
          if (r.ok) {
            const j = await r.json();
            if (j && (j.data || j.mapped_status || j.ok)) { res = j; break; }
          }
        } catch (e) {}
      }
      if (!res) {
        try {
          const r = await fetch(`${ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL}/ppob-order-status`, {
            method: "POST",
            headers: staffAuthHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(8000)
          });
          if (r.ok) res = await r.json();
        } catch (e) {}
      }
      if (!res || !res.data) {
        if (!silent) toast("Gagal cek status Digiflazz (server tidak terjangkau)", true);
        return null;
      }
      const d = res.data?.data || res.data || {};
      const stLower = String(d.status || "").toLowerCase().trim();
      const rc = String(d.rc || "").trim();
      mapped = res.mapped_status || ((stLower === "sukses" || stLower === "success" || rc === "00")
        ? "Sukses"
        : ((stLower === "gagal" || stLower === "failed" || stLower === "error" || (rc !== "" && rc !== "00" && rc !== "03")) ? "Gagal" : "Pending"));
      nextSn = String(d.sn || t.sn || "");
      nextMsg = String(d.message || t.message || "");
      if (Number(d.price || 0) > 0) nextModal = Number(d.price);
    }

    const sell = Number(t.price_sell || t.amount || 0);
    const nextProfit = nextModal > 0 && sell > 0 ? Math.max(0, sell - nextModal) : Number(t.profit || 0);
    const isPayDone = !t.paymentStatus || t.paymentStatus === "success";
    const shouldNotifySettled = wasPending && mapped === "Sukses" && t.notificationStatus === "waiting_ppob" && isPayDone;
    const patch = {
      status: mapped,
      sn: nextSn,
      message: nextMsg,
      price_modal: nextModal || Number(t.price_modal || 0),
      profit: nextProfit,
      settledAtMs: (mapped === "Sukses" && isPayDone) ? Number(t.settledAtMs || Date.now()) : (t.settledAtMs || null),
      updatedAtMs: Date.now()
    };
    if (shouldNotifySettled) {
      patch.notifyAdmin = true;
      patch.notificationStatus = "pending";
    }

    await setDoc(doc(db, "transactions", String(t.id)), patch, { merge: true });
    supabase.from("ppob_transactions").update({ status: mapped, sn: nextSn, message: nextMsg, price_modal: patch.price_modal, profit: nextProfit }).eq("ref_id", String(t.ref_id || t.id)).then(() => {}).catch(() => {});
    const updatedTx = { ...t, ...patch };
    if (Array.isArray(state.data.tx)) {
      state.data.tx = state.data.tx.map(x => String(x.id) === String(t.id) ? updatedTx : x);
    }
    if (Array.isArray(state.data.targetTx)) {
      state.data.targetTx = state.data.targetTx.map(x => String(x.id) === String(t.id) ? updatedTx : x);
    }
    syncDailyTargetState();
    window.__lastPpobReceipt = receiptTextForPpob(updatedTx);

    if (shouldNotifySettled) {
      if (!isTrialRecord(updatedTx)) {
        notifyAdminNewTransaction(updatedTx);
        if (typeof kirimNotifWaBos === "function") kirimNotifWaBos(sell, updatedTx.note, updatedTx.cashier_name || state.user?.name || "Kasir");
      }
      if (typeof playSuccessSound === "function") playSuccessSound();
    }

    if (fromResultModal) {
      const wrap = document.getElementById("digitalOrderResultWrap");
      if (wrap && wrap.getAttribute("data-ref-id") === String(t.id)) {
        wrap.innerHTML = renderDigitalOrderResultModalBody(updatedTx);
      }
    }
    if (!silent) {
      toast(`Status ${isZid ? "ZidStore" : "Digiflazz"}: ${mapped}${nextSn ? " • SN: " + nextSn : ""}`, mapped === "Gagal");
      if (!fromResultModal) {
        render();
        openTxDetail(String(t.id));
      }
    } else if (mapped !== "Pending") {
      render();
    }
    return { mapped, updatedTx };
  } catch (e) {
    if (!silent) toast("Gagal cek status: " + (e.message || e), true);
    return null;
  } finally {
    if (!silent) showLoad(false);
  }
}

async function checkStaffZidStoreOrderStatus(txId) {
  return checkStaffDigitalOrderStatus(txId);
}

let _staffLastPendingCheckAt = 0;
async function checkAllStaffPendingDigitalOrders(silent = false) {
  if (silent && Date.now() - _staffLastPendingCheckAt < 20000) return;
  _staffLastPendingCheckAt = Date.now();
  const pendingList = todayTx().filter(t => (isPpobTx(t) || isZidStoreTx(t)) && getDigitalTxStatus(t) === "Pending");
  if (!pendingList.length) {
    if (!silent) toast("Tidak ada transaksi digital Pending hari ini");
    return;
  }
  if (!silent) showLoad(true);
  let changed = 0;
  try {
    for (const t of pendingList.slice(0, 10)) {
      const res = await checkStaffDigitalOrderStatus(t.id, { silent: true });
      if (res && res.mapped !== "Pending") changed++;
    }
    if (!silent) {
      toast(changed ? `✓ ${changed} transaksi Pending terupdate!` : `Masih Pending (${pendingList.length} transaksi)`);
      render();
    } else if (changed) {
      render();
    }
  } finally {
    if (!silent) showLoad(false);
  }
}

window.renderZidStore = renderZidStore;
window.switchZidStoreTab = switchZidStoreTab;
window.switchZidStoreTabKeepSearch = switchZidStoreTabKeepSearch;
window.handleZidSearchInput = handleZidSearchInput;
window.clearZidSearch = clearZidSearch;
window.selectZidStoreEmoneyBrand = selectZidStoreEmoneyBrand;
window.handleZidCustomerInput = handleZidCustomerInput;
window.clearZidCustomerInput = clearZidCustomerInput;
window.confirmZidStoreOrder = confirmZidStoreOrder;
window.promptZidStorePinAndPay = promptZidStorePinAndPay;
window.submitZidStorePinConfirm = submitZidStorePinConfirm;
window.processZidStoreTransaction = processZidStoreTransaction;
window.checkStaffZidStoreOrderStatus = checkStaffZidStoreOrderStatus;
window.checkStaffDigitalOrderStatus = checkStaffDigitalOrderStatus;
window.checkAllStaffPendingDigitalOrders = checkAllStaffPendingDigitalOrders;
window.selectDigitalPayMethod = selectDigitalPayMethod;
window.openPostSuccessBuyerPayment = openPostSuccessBuyerPayment;
window.switchDigitalPayToCash = switchDigitalPayToCash;
window.confirmDigitalEdcPaid = confirmDigitalEdcPaid;
window.cancelDigitalEdcPaid = cancelDigitalEdcPaid;
window.updateZidStoreList = updateZidStoreList;

/* =====================================================================
 * ORDER INSTAN (BITESHIP) - STAFF YANG DIIZINKAN ADMIN
 * ===================================================================== */
const staffIoState = {
  orders: [],
  settings: null,
  configured: false,
  mode: "",
  filter: "all",
  loadedAt: 0,
  loading: false,
  error: "",
  draft: null,
  pendingNativeGeo: null,
  lastHandledGeoTs: 0,
};

function applyNativeGeoToStaffIoForm(geo) {
  if (!geo || !Number.isFinite(Number(geo.lat)) || !Number.isFinite(Number(geo.lng))) return;
  const lat = Number(Number(geo.lat).toFixed(6));
  const lng = Number(Number(geo.lng).toFixed(6));
  const label = String(geo.label || "").trim();
  if (!hasInstantOrderAccess()) {
    toast("Akses Order Instan belum diaktifkan oleh Admin");
    return;
  }
  staffIoState.pendingNativeGeo = null;
  if (state.page !== "instant_order") {
    state.page = "instant_order";
    try { syncAppBrowserHistory("instant_order", "push"); } catch (_) {}
    render();
  }
  if (!document.getElementById("sioFormOverlay")) {
    openStaffInstantOrderForm("");
  }
  if (staffIoState.draft) {
    staffIoState.draft.destinationLat = lat;
    staffIoState.draft.destinationLng = lng;
    staffIoState.draft.destinationInput = `${lat}, ${lng}`;
  }
  const elDest = document.getElementById("sioDestInput");
  if (elDest) elDest.value = `${lat}, ${lng}`;
  const elCoord = document.getElementById("sioCoordInfo");
  if (elCoord) elCoord.textContent = `✓ Shareloc WA: ${lat}, ${lng} (mengambil alamat...)`;
  const elAddr = document.getElementById("sioCustAddr");
  if (elAddr && label && (!elAddr.value.trim() || elAddr.dataset.autoGeo === "1")) {
    elAddr.value = label;
    elAddr.dataset.autoGeo = "1";
  }
  toast("✓ Shareloc WA masuk ke Kirim Instan");
  fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=id&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`)
    .then((r) => r.json())
    .then((geoData) => {
      const disp = String(geoData?.display_name || "").trim();
      const addrBox = document.getElementById("sioCustAddr");
      if (disp && addrBox && (!addrBox.value.trim() || addrBox.dataset.autoGeo === "1" || addrBox.value.trim() === label)) {
        addrBox.value = disp;
        addrBox.dataset.autoGeo = "1";
        if (staffIoState.draft) staffIoState.draft.customerAddress = disp;
      }
      const cInfo = document.getElementById("sioCoordInfo");
      if (cInfo) cInfo.textContent = disp ? `✓ Shareloc WA: ${lat}, ${lng} · Alamat terisi otomatis` : `✓ Shareloc WA: ${lat}, ${lng}`;
    })
    .catch(() => {
      const cInfo = document.getElementById("sioCoordInfo");
      if (cInfo) cInfo.textContent = `✓ Shareloc WA: ${lat}, ${lng}`;
    });
}

window.onNativeGeoLocation = (raw) => {
  try {
    const geo = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!geo || !Number.isFinite(Number(geo.lat)) || !Number.isFinite(Number(geo.lng))) return;
    const ts = Number(geo.ts || 0);
    if (ts && ts === staffIoState.lastHandledGeoTs) return;
    if (ts) staffIoState.lastHandledGeoTs = ts;
    try {
      if (window.AndroidStaff && typeof window.AndroidStaff.consumePendingGeoLocation === "function") {
        window.AndroidStaff.consumePendingGeoLocation();
      }
    } catch (_) {}
    if (!state.user) {
      staffIoState.pendingNativeGeo = geo;
      return;
    }
    applyNativeGeoToStaffIoForm(geo);
  } catch (_) {}
};

function checkPendingNativeGeoLocation() {
  if (!state.user) return;
  try {
    if (staffIoState.pendingNativeGeo) {
      const geo = staffIoState.pendingNativeGeo;
      staffIoState.pendingNativeGeo = null;
      applyNativeGeoToStaffIoForm(geo);
      return;
    }
    if (window.AndroidStaff && typeof window.AndroidStaff.consumePendingGeoLocation === "function") {
      const raw = String(window.AndroidStaff.consumePendingGeoLocation() || "").trim();
      if (!raw) return;
      const geo = JSON.parse(raw);
      const ts = Number(geo?.ts || 0);
      if (ts && ts === staffIoState.lastHandledGeoTs) return;
      if (ts) staffIoState.lastHandledGeoTs = ts;
      applyNativeGeoToStaffIoForm(geo);
    }
  } catch (_) {}
}

async function staffIoApi(path, opts = {}) {
  const token = getStaffSessionToken();
  if (!token) throw new Error("Sesi login habis, silakan login ulang.");
  const method = opts.method || "GET";
  const res = await fetch(`${ROCKY_ADMIN_NOTIFY_WORKER_BASE_URL}${path}`, {
    method,
    headers: staffAuthHeaders(method === "POST" ? { "Content-Type": "application/json" } : {}),
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || (data && data.ok === false)) {
    throw new Error(String(data?.error || `Gagal koneksi server (${res.status})`));
  }
  return data || {};
}

function staffIoStatusMeta(status) {
  const s = String(status || "draft").toLowerCase();
  if (s === "delivered") return { label: "SELESAI", cls: "ok" };
  if (s === "dropping_off" || s === "picked" || s === "in_transit") return { label: "DIANTAR", cls: "info" };
  if (s === "picking_up" || s === "allocated") return { label: "MENUJU TOKO", cls: "info" };
  if (s === "confirmed" || s === "scheduled") return { label: "CARI DRIVER", cls: "warn" };
  if (s === "cancelled" || s === "rejected" || s === "returned" || s === "disposed") return { label: "BATAL", cls: "bad" };
  return { label: "DRAFT", cls: "" };
}

function staffIoTimeLabel(ms) {
  const t = Number(ms || 0);
  if (!t) return "-";
  const d = new Date(t);
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" }) + " " +
    d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false }).replace(".", ":");
}

function formatStaffIoCourierLabel(company, serviceName, courierName) {
  const comp = String(company || "").toLowerCase().trim();
  const svc = String(serviceName || "").trim();
  const brandMap = {
    grab: "Grab",
    gojek: "GoSend",
    gosend: "GoSend",
    lalamove: "Lalamove",
    paxel: "Paxel",
    borzo: "Borzo",
    sicepat: "SiCepat",
    jne: "JNE",
    jnt: "J&T",
  };
  const brand = brandMap[comp] || String(courierName || comp || "").trim();
  if (!svc) return brand || "Kurir Instan";
  if (!brand) return svc;
  const svcLow = svc.toLowerCase();
  const brandLow = brand.toLowerCase();
  if (svcLow.includes(brandLow) || (comp === "gojek" && svcLow.includes("gojek"))) return svc;
  return `${brand} ${svc}`;
}

let __staffLeafletPromise = null;
function loadStaffLeafletLazy() {
  if (window.L && typeof window.L.map === "function") return Promise.resolve(window.L);
  if (__staffLeafletPromise) return __staffLeafletPromise;
  __staffLeafletPromise = new Promise((resolve, reject) => {
    if (!document.getElementById("rockyStaffLeafletCss")) {
      const link = document.createElement("link");
      link.id = "rockyStaffLeafletCss";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }
    const existing = document.getElementById("rockyStaffLeafletJs");
    if (existing) {
      existing.addEventListener("load", () => resolve(window.L));
      existing.addEventListener("error", () => { __staffLeafletPromise = null; reject(new Error("Gagal memuat peta")); });
      return;
    }
    const script = document.createElement("script");
    script.id = "rockyStaffLeafletJs";
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    script.onload = () => {
      if (window.L) resolve(window.L);
      else { __staffLeafletPromise = null; reject(new Error("Peta belum siap")); }
    };
    script.onerror = () => { __staffLeafletPromise = null; reject(new Error("Gagal memuat peta (cek internet)")); };
    document.head.appendChild(script);
  });
  return __staffLeafletPromise;
}


// Mapbox dipakai hanya untuk peta + pin koordinat. Alamat lengkap (gang, nomor
// rumah, RT/RW, patokan) tetap diisi manual di form dan tidak ditimpa hasil peta.
// Token publik (pk.) diambil dari Edge Function; mapbox-config.js hanya override lokal opsional.
let __staffMapboxTokenCache = "";
let __staffMapboxTokenPromise = null;
function staffIoMapboxToken() {
  const t = String(window.ROCKY_MAPBOX_PUBLIC_TOKEN || __staffMapboxTokenCache || "").trim();
  return t.startsWith("pk.") ? t : "";
}
// Token tiles diambil dari Edge Function (secret), bukan file config di repo.
async function ensureStaffIoMapboxToken() {
  const local = staffIoMapboxToken();
  if (local) return local;
  if (__staffMapboxTokenPromise) return __staffMapboxTokenPromise;
  __staffMapboxTokenPromise = (async () => {
    try {
      const r = await staffIoApi("/instant-order-mapbox-token", { method: "POST", body: {} });
      const t = String(r?.token || "").trim();
      if (t.startsWith("pk.")) __staffMapboxTokenCache = t;
    } catch (_) {}
    return staffIoMapboxToken();
  })();
  return __staffMapboxTokenPromise;
}
let __staffMapboxPromise = null;
function loadStaffMapboxLazy() {
  if (window.mapboxgl && typeof window.mapboxgl.Map === "function") return Promise.resolve(window.mapboxgl);
  if (__staffMapboxPromise) return __staffMapboxPromise;
  __staffMapboxPromise = new Promise((resolve, reject) => {
    if (!document.getElementById("rockyStaffMapboxCss")) {
      const link = document.createElement("link");
      link.id = "rockyStaffMapboxCss";
      link.rel = "stylesheet";
      link.href = "https://api.mapbox.com/mapbox-gl-js/v3.9.4/mapbox-gl.css";
      document.head.appendChild(link);
    }
    const script = document.createElement("script");
    script.id = "rockyStaffMapboxJs";
    script.src = "https://api.mapbox.com/mapbox-gl-js/v3.9.4/mapbox-gl.js";
    script.async = true;
    script.onload = () => {
      if (window.mapboxgl) resolve(window.mapboxgl);
      else { __staffMapboxPromise = null; reject(new Error("Peta Mapbox belum siap")); }
    };
    script.onerror = () => { __staffMapboxPromise = null; reject(new Error("Gagal memuat Mapbox (cek internet)")); };
    document.head.appendChild(script);
  });
  return __staffMapboxPromise;
}

const staffIoMapState = { map: null, engine: "", lat: -6.786168, lng: 106.780918, address: "", timer: null, seq: 0 };

window.closeStaffIoMapPicker = () => {
  if (staffIoMapState.timer) { clearTimeout(staffIoMapState.timer); staffIoMapState.timer = null; }
  if (staffIoMapState.map) { try { staffIoMapState.map.remove(); } catch (_) {} staffIoMapState.map = null; staffIoMapState.engine = ""; }
  document.getElementById("sioMapOverlay")?.remove();
};

// Geocoding lewat Edge Function (token di Supabase secret); pk browser hanya untuk tiles peta.
async function sioProxyGeocode(body) {
  if (window.__sioProxyGeocodeEnabled === false) return null;
  try {
    const r = await staffIoApi("/instant-order-search-places", { method: "POST", body });
    if (r?.configured === false) { window.__sioProxyGeocodeEnabled = false; return null; }
    if (Array.isArray(r?.places)) return r;
  } catch (_) {}
  return null;
}

async function reverseGeocodeStaffIoMap(lat, lng) {
  const seq = ++staffIoMapState.seq;
  const addrEl = document.getElementById("sioMapAddr");
  const coordEl = document.getElementById("sioMapCoord");
  if (coordEl) coordEl.textContent = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  if (addrEl) addrEl.textContent = "Mencari nama alamat...";
  try {
    let disp = "";
    const prox = await sioProxyGeocode({ reverse: true, lat, lng });
    if (seq !== staffIoMapState.seq) return;
    disp = String(prox?.address || prox?.places?.[0]?.display_name || "").trim();
    const token = await ensureStaffIoMapboxToken();
    if (!disp && token) {
      const res = await fetch(`https://api.mapbox.com/search/geocode/v6/reverse?longitude=${encodeURIComponent(lng)}&latitude=${encodeURIComponent(lat)}&language=id&access_token=${encodeURIComponent(token)}`);
      if (seq !== staffIoMapState.seq) return;
      const data = await res.json().catch(() => null);
      disp = String(data?.features?.[0]?.properties?.full_address || data?.features?.[0]?.properties?.name || "").trim();
    }
    if (!disp) {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=id&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`);
      if (seq !== staffIoMapState.seq) return;
      const data = await res.json().catch(() => null);
      disp = String(data?.display_name || "").trim();
    }
    staffIoMapState.address = disp;
    if (addrEl) addrEl.textContent = disp || "Titik dipilih (tambahkan patokan manual)";
  } catch (_) {
    if (seq !== staffIoMapState.seq) return;
    staffIoMapState.address = "";
    if (addrEl) addrEl.textContent = "Koordinat siap dipakai (isi alamat/patokan manual)";
  }
}

window.searchStaffIoMapPlace = async () => {
  const q = String(document.getElementById("sioMapSearch")?.value || "").trim();
  const box = document.getElementById("sioMapResults");
  if (!box) return;
  if (!q) { box.innerHTML = ""; return; }
  box.innerHTML = `<div class="sio-map-res-empty">Mencari lokasi...</div>`;
  try {
    let rows = [];
    const prox = await sioProxyGeocode({ query: q, lat: staffIoMapState.lat, lng: staffIoMapState.lng });
    if (prox?.places?.length) rows = prox.places;
    const token = await ensureStaffIoMapboxToken();
    if (!rows.length && token) {
      const res = await fetch(`https://api.mapbox.com/search/geocode/v6/forward?q=${encodeURIComponent(q)}&country=id&language=id&limit=5&proximity=${encodeURIComponent(staffIoMapState.lng + "," + staffIoMapState.lat)}&access_token=${encodeURIComponent(token)}`);
      const data = await res.json().catch(() => null);
      rows = (Array.isArray(data?.features) ? data.features : []).map((f) => ({
        lat: f?.properties?.coordinates?.latitude ?? f?.geometry?.coordinates?.[1],
        lon: f?.properties?.coordinates?.longitude ?? f?.geometry?.coordinates?.[0],
        display_name: f?.properties?.full_address || f?.properties?.name || ""
      })).filter((r) => Number.isFinite(Number(r.lat)) && Number.isFinite(Number(r.lon)));
    }
    if (!rows.length) {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=id&viewbox=106.55,-7.05,107.05,-6.55&limit=5&accept-language=id&q=${encodeURIComponent(q)}`);
      rows = await res.json().catch(() => []);
    }
    if (!Array.isArray(rows) || !rows.length) {
      box.innerHTML = `<div class="sio-map-res-empty">Lokasi tidak ditemukan — geser peta manual.</div>`;
      return;
    }
    box.innerHTML = rows.map((r) => `<button type="button" class="sio-map-res-item" onclick="panStaffIoMapTo(${Number(r.lat)},${Number(r.lon)})">${esc(String(r.display_name || "").trim())}</button>`).join("");
  } catch (_) {
    box.innerHTML = `<div class="sio-map-res-empty">Gagal mencari — geser peta manual.</div>`;
  }
};

window.panStaffIoMapTo = (lat, lng) => {
  const box = document.getElementById("sioMapResults");
  if (box) box.innerHTML = "";
  if (!staffIoMapState.map || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
  if (staffIoMapState.engine === "mapbox") staffIoMapState.map.flyTo({ center: [lng, lat], zoom: 17 });
  else staffIoMapState.map.setView([lat, lng], 17);
};

window.useStaffIoMapGps = () => {
  if (!navigator.geolocation) return toast("GPS tidak tersedia di perangkat ini");
  toast("Mengambil lokasi GPS...");
  navigator.geolocation.getCurrentPosition(
    (p) => window.panStaffIoMapTo(p.coords.latitude, p.coords.longitude),
    () => toast("GPS gagal / izin lokasi ditolak"),
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
  );
};

let sioDestSuggestTimer = null;
let sioDestSuggestSeq = 0;

window.closeStaffIoDestSheet = () => {
  if (sioDestSuggestTimer) { clearTimeout(sioDestSuggestTimer); sioDestSuggestTimer = null; }
  document.getElementById("sioDestSheetOverlay")?.remove();
};

const SIO_OLC_ALPHA = "23456789CFGHJMPQRVWX";
function sioDecodePlusCode(raw, refLat = -6.786168, refLng = 106.780918) {
  const m = String(raw || "").toUpperCase().match(/\b([23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3})\b/);
  if (!m) return null;
  let code = m[1];
  const plusIdx = code.indexOf("+");
  if (plusIdx < 8) {
    const padLen = 8 - plusIdx;
    let a = Math.min(90, Math.max(-90, Number(refLat))) + 90;
    let o = ((Number(refLng) + 180) % 360 + 360) % 360;
    let pref = "";
    let pStep = 20;
    for (let i = 0; i < 4; i++) {
      const dLat = Math.floor(a / pStep);
      const dLng = Math.floor(o / pStep);
      a -= dLat * pStep;
      o -= dLng * pStep;
      pref += SIO_OLC_ALPHA[dLat] + SIO_OLC_ALPHA[dLng];
      pStep /= 20;
    }
    code = pref.slice(0, padLen) + code;
  }
  const clean = code.replace("+", "");
  let lat = 0, lng = 0, step = 20, latRes = 20, lngRes = 20;
  for (let i = 0; i < Math.min(10, clean.length); i += 2) {
    const la = SIO_OLC_ALPHA.indexOf(clean[i]);
    const lo = SIO_OLC_ALPHA.indexOf(clean[i + 1]);
    if (la < 0 || lo < 0) return null;
    lat += la * step;
    lng += lo * step;
    latRes = step;
    lngRes = step;
    step /= 20;
  }
  if (clean.length > 10) {
    const g = SIO_OLC_ALPHA.indexOf(clean[10]);
    if (g < 0) return null;
    lat += Math.floor(g / 4) * (latRes / 5);
    lng += (g % 4) * (lngRes / 4);
    latRes /= 5;
    lngRes /= 4;
  }
  lat = lat - 90 + latRes / 2;
  lng = lng - 180 + lngRes / 2;
  if (plusIdx < 8) {
    const resArea = Math.pow(20, 2 - Math.floor(plusIdx / 2));
    const half = resArea / 2;
    if (lat + half < refLat && lat + resArea <= 90) lat += resArea;
    else if (lat - half > refLat && lat - resArea >= -90) lat -= resArea;
    if (lng + half < refLng) lng += resArea;
    else if (lng - half > refLng) lng -= resArea;
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { code: m[1], fullCode: code, lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
}

function sioHaversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function sioFmtDist(km) {
  if (!Number.isFinite(km)) return "";
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 10) * 10)} m`;
  return `${km.toFixed(1).replace(".", ",")} km`;
}

const SIO_SPLIT_PREFIXES = ["babakan", "bojong", "pondok", "kebon", "kampung", "gunung", "pasir", "tanjung", "telaga", "sumber", "karang", "mekar", "bantar", "warung", "sindang", "parung", "taman", "suka", "rawa", "pulo", "lebak"];
const SIO_SPLIT_SUFFIXES = ["pari", "kerta", "kaso", "laya", "kuda", "panjang", "wangi", "giri", "raja", "agung", "jaya", "mulya", "sari", "baru", "indah", "utara", "selatan", "timur", "barat", "tengah", "hilir", "ilir", "kidul", "kulon", "wetan", "manis", "asih", "maju", "bakti", "harja", "nagara", "salam", "karya", "murni"];
function sioSplitCompoundWord(word) {
  const w = String(word || "").toLowerCase().trim();
  if (w.length < 9 || /\s/.test(w)) return "";
  for (const p of SIO_SPLIT_PREFIXES) {
    if (w.startsWith(p) && w.length - p.length >= 3) return `${p} ${w.slice(p.length)}`;
  }
  for (const s of SIO_SPLIT_SUFFIXES) {
    if (w.endsWith(s) && w.length - s.length >= 4) return `${w.slice(0, -s.length)} ${s}`;
  }
  return "";
}

function sioIsCoordOrUrl(raw) {
  const q = String(raw || "").trim();
  return /https?:\/\/|maps\.google|goo\.gl|maps\.app\.goo\.gl/i.test(q) || /^\s*-?\d{1,2}\.\d+\s*[,;\s]\s*\d{2,3}\.\d+\s*$/.test(q);
}

function sioParseSmartIndoAddress(raw, refLat = -6.786168, refLng = 106.780918) {
  const text = String(raw || "").replace(/\s+/g, " ").trim();
  const plusCode = sioDecodePlusCode(text, refLat, refLng);
  let mainAddress = text;
  let patokan = "";
  const patMatch = text.match(/\b(?:patokan|catatan(?:\s+driver|\s+kurir)?|ancer[-\s]?ancer|ket(?:erangan)?)\s*[:\-]\s*(.+)$/i);
  if (patMatch) {
    patokan = patMatch[1].trim().replace(/^[,.;\s]+/, "");
    mainAddress = text.slice(0, patMatch.index).trim().replace(/[,.;\s]+$/, "");
  }
  const isLongAddress = Boolean(patokan) || mainAddress.length >= 32 || (/,|\brt\b|\brw\b|\bkp\.?\b|\bdesa\b|\bkec\.?\b|\bkel\.?\b/i.test(mainAddress));

  const cleanPart = (s) => String(s || "")
    .replace(/\brt\s*\.?\s*\d{1,3}\s*(?:\/\s*rw\s*\.?\s*\d{1,3})?/gi, " ")
    .replace(/\brw\s*\.?\s*\d{1,3}/gi, " ")
    .replace(/\b(?:no|nomor|blok|gang|gg|lt|lantai)\.?\s*[a-z0-9\/-]+/gi, " ")
    .replace(/\b(?:kp|kampung|ds|desa|kel|kelurahan|kec|kecamatan|kab|kabupaten|kota|prov|provinsi|dusun|jl|jln|jalan)\.?\s*/gi, " ")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const desaMatch = mainAddress.match(/\b(?:desa|ds\.?|kelurahan|kel\.?)\s+([a-zA-Z\s]{3,28}?)(?=[,;.]|\bkec|\bkab|\bkota|\bprov|\brt|\brw|$)/i);
  const kecMatch = mainAddress.match(/\b(?:kecamatan|kec\.?)\s+([a-zA-Z\s]{3,28}?)(?=[,;.]|\bkab|\bkota|\bprov|$)/i);
  const kpMatch = mainAddress.match(/\b(?:kp\.?|kampung|dusun)\s+([a-zA-Z\s]{3,28}?)(?=[,;.]|\brt|\brw|\bdesa|\bds|\bkel|\bkec|$)/i);
  const kabMatch = mainAddress.match(/\b(?:kabupaten|kab\.?|kota)\s+([a-zA-Z\s]{3,28}?)(?=[,;.]|\bprov|$)/i);

  const villageRaw = cleanPart((desaMatch && desaMatch[1]) || (kpMatch && kpMatch[1]) || "");
  const kecRaw = cleanPart((kecMatch && kecMatch[1]) || "");
  const kabRaw = cleanPart((kabMatch && kabMatch[1]) || "") || "sukabumi";
  const rawParts = mainAddress.split(",").map(cleanPart).filter((p) => p.length >= 3);
  const cleanedAll = cleanPart(mainAddress);

  const candidates = [];
  const pushCand = (s) => {
    const c = String(s || "").replace(/\s+/g, " ").trim();
    if (c.length < 3) return;
    if (!candidates.some((x) => x.toLowerCase() === c.toLowerCase())) candidates.push(c);
  };

  if (!isLongAddress && text.length >= 3) pushCand(text);
  const villageSplit = sioSplitCompoundWord(villageRaw);
  if (villageSplit && kecRaw) pushCand(`${villageSplit} ${kecRaw}`);
  if (villageRaw && kecRaw) pushCand(`${villageRaw} ${kecRaw}`);
  if (villageSplit) pushCand(villageSplit);
  if (villageRaw) pushCand(villageRaw);
  if (rawParts.length >= 2) {
    const p0Split = sioSplitCompoundWord(rawParts[0]);
    if (p0Split) pushCand(`${p0Split} ${rawParts[1]}`);
    pushCand(`${rawParts[0]} ${rawParts[1]}`);
  }
  if (cleanedAll && cleanedAll.length <= 45) pushCand(cleanedAll);
  if (rawParts[0]) {
    const sp = sioSplitCompoundWord(rawParts[0]);
    if (sp) pushCand(sp);
    pushCand(rawParts[0]);
  }
  if (kecRaw) pushCand(`${kecRaw} ${kabRaw}`);
  // Patokan sering menyebut ponpes/masjid/sekolah: jadikan kandidat pencarian titik.
  if (patokan) {
    const lm = patokan.match(/\b(?:ponpes|pondok pesantren|masjid|musholla|sekolah|sd|smp|sma|madrasah|balai desa|kantor desa)\s+[a-zA-Z][a-zA-Z\s]{2,30}?(?=[,.;]|\bdisebelah\b|\bdi sebelah\b|\bsamping\b|\bdepan\b|\bbelakang\b|\brumahnya\b|$)/i);
    if (lm) {
      const place = lm[0].replace(/\s+/g, " ").trim();
      if (villageRaw) pushCand(`${place} ${villageRaw}`);
      pushCand(place);
    }
  }

  return {
    raw: text,
    isLongAddress,
    mainAddress: mainAddress || text,
    patokan,
    plusCode,
    candidates: candidates.slice(0, 8),
  };
}

async function sioSmartGeocodeSearch(raw, originLat = -6.786168, originLng = 106.780918) {
  const parsed = sioParseSmartIndoAddress(raw, originLat, originLng);
  if (parsed.plusCode) {
    const pc = parsed.plusCode;
    let label = `Kode Plus ${pc.code}`;
    let full = `${pc.code} (${pc.lat}, ${pc.lng})`;
    try {
      const rev = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=id&lat=${encodeURIComponent(pc.lat)}&lon=${encodeURIComponent(pc.lng)}`);
      const d = await rev.json().catch(() => null);
      if (d?.display_name) {
        full = `${pc.code}, ${String(d.display_name).trim()}`;
        label = String(d.name || String(d.display_name).split(",")[0] || label).trim();
      }
    } catch (_) {}
    const distKm = sioHaversineKm(originLat, originLng, pc.lat, pc.lng);
    return {
      parsed,
      matchedQuery: pc.code,
      usedFallback: false,
      rows: [{ name: label, display_name: full, lat: pc.lat, lon: pc.lng, distKm, isPlusCode: true, plusCode: pc.code }],
    };
  }

  // Prioritas 1: Google Places API via Edge Function (jika GOOGLE_MAPS_API_KEY aktif di Secrets)
  if (window.__sioGooglePlacesEnabled !== false && raw && raw.length >= 3) { // Mapbox aktif: langsung cari, jangan tunggu Google
    try {
      const gRes = await staffIoApi("/instant-order-search-places", {
        method: "POST",
        body: { query: parsed.mainAddress || raw, lat: originLat, lng: originLng },
      });
      if (gRes?.configured === false) {
        window.__sioGooglePlacesEnabled = false;
      } else if (Array.isArray(gRes?.places) && gRes.places.length) {
        const gRows = gRes.places
          .map((p) => {
            const lat = Number(p.lat);
            const lng = Number(p.lon);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
            return { ...p, lat, lon: lng, distKm: sioHaversineKm(originLat, originLng, lat, lng) };
          })
          .filter(Boolean);
        if (gRows.length) {
          return {
            parsed,
            matchedQuery: gRes.provider === "mapbox" ? "Mapbox" : "Google Maps",
            usedFallback: false,
            provider: gRes.provider || "google",
            rows: gRows,
          };
        }
      }
    } catch (_) {}
  }

  const collected = [];
  const seen = [];
  let matchedQuery = "";
  const addRow = (r) => {
    const lat = Number(r.lat);
    const lng = Number(r.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    if (seen.some((x) => sioHaversineKm(x.lat, x.lng, lat, lng) < 0.12)) return;
    const distKm = sioHaversineKm(originLat, originLng, lat, lng);
    seen.push({ lat, lng });
    collected.push({ ...r, lat, lon: lng, distKm });
  };

  const queryPhoton = async (q) => {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${encodeURIComponent(originLat)}&lon=${encodeURIComponent(originLng)}&limit=5`;
    const res = await fetch(url);
    const d = await res.json().catch(() => null);
    const feats = Array.isArray(d?.features) ? d.features : [];
    return feats.map((f) => {
      const p = f.properties || {};
      const coords = f.geometry?.coordinates || [];
      const parts = [p.name, p.street, p.district, p.city, p.county, p.state, p.postcode].filter(Boolean);
      return {
        name: String(p.name || p.street || p.district || p.city || q).trim(),
        display_name: parts.filter((v, idx, arr) => arr.indexOf(v) === idx).join(", "),
        lat: Number(coords[1]),
        lon: Number(coords[0]),
        source: "photon",
      };
    });
  };

  const queryMapbox = async (q) => {
    const prox = await sioProxyGeocode({ query: q, lat: originLat, lng: originLng });
    if (prox?.places?.length) return prox.places;
    if (prox) return [];
    const token = await ensureStaffIoMapboxToken();
    if (!token) return [];
    const res = await fetch(`https://api.mapbox.com/search/geocode/v6/forward?q=${encodeURIComponent(q)}&country=id&language=id&limit=5&proximity=${encodeURIComponent(originLng + "," + originLat)}&access_token=${encodeURIComponent(token)}`);
    const d = await res.json().catch(() => null);
    return (Array.isArray(d?.features) ? d.features : []).map((f) => ({
      name: String(f?.properties?.name || q).trim(),
      display_name: String(f?.properties?.full_address || f?.properties?.name || q).trim(),
      lat: Number(f?.properties?.coordinates?.latitude ?? f?.geometry?.coordinates?.[1]),
      lon: Number(f?.properties?.coordinates?.longitude ?? f?.geometry?.coordinates?.[0]),
      source: "mapbox",
    }));
  };

  const queryNominatim = async (q) => {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=id&viewbox=106.55,-7.05,107.05,-6.55&limit=5&accept-language=id&q=${encodeURIComponent(q)}`);
    const rows = await res.json().catch(() => []);
    return Array.isArray(rows) ? rows.map((r) => ({ ...r, source: "nominatim" })) : [];
  };

  for (const cand of parsed.candidates) {
    let localHits = [];
    try {
      const [mb, ph, nm] = await Promise.allSettled([queryMapbox(cand), queryPhoton(cand), queryNominatim(cand)]);
      if (mb.status === "fulfilled") localHits = localHits.concat(mb.value);
      if (nm.status === "fulfilled") localHits = localHits.concat(nm.value);
      if (ph.status === "fulfilled") localHits = localHits.concat(ph.value);
    } catch (_) {}
    const closeHits = localHits.filter((x) => Number.isFinite(x.lat) && Number.isFinite(x.lon) && sioHaversineKm(originLat, originLng, x.lat, x.lon) <= 50);
    if (closeHits.length) {
      closeHits.forEach(addRow);
      if (!matchedQuery) matchedQuery = cand;
      if (collected.length >= 3) break;
    } else if (!collected.length && localHits.length) {
      localHits.forEach(addRow);
      if (!matchedQuery) matchedQuery = cand;
    }
  }

  collected.sort((a, b) => a.distKm - b.distKm);
  const hasNear = collected.some((x) => x.distKm <= 60);
  const finalRows = (hasNear ? collected.filter((x) => x.distKm <= 60) : collected).slice(0, 6);
  const usedFallback = Boolean(parsed.isLongAddress || (matchedQuery && matchedQuery.toLowerCase() !== parsed.raw.toLowerCase()));
  return { parsed, matchedQuery, usedFallback, rows: finalRows };
}

window.copyStaffIoSharelocReq = async () => {
  const msg = "Halo kak, boleh kirim *Share Location* WhatsApp atau *Kode Plus* Google Maps rumahnya biar titik kurir pas? Terima kasih 🙏";
  try {
    await navigator.clipboard.writeText(msg);
    toast("Template minta shareloc WA disalin!");
  } catch (_) {
    window.prompt("Salin pesan WA ini ke customer:", msg);
  }
};

window.pasteStaffIoPlusCode = async () => {
  const inp = document.getElementById("sioFsDestInput");
  if (navigator.clipboard?.readText) {
    try {
      const clip = String((await navigator.clipboard.readText()) || "").trim();
      if (clip) {
        if (inp) inp.value = clip;
        if (sioDecodePlusCode(clip) || sioIsCoordOrUrl(clip)) {
          return window.checkStaffIoLocFromSheet();
        }
        if (inp) window.onStaffIoDestInput(inp);
      }
    } catch (_) {}
  }
  if (inp) {
    inp.focus();
    inp.placeholder = "Contoh: 6Q38+CXG";
  }
  toast("Buka Google Maps → tekan lama titik rumah → salin Kode Plus (mis. 6Q38+CXG)");
};

window.openStaffIoGoogleMapsSearch = () => {
  const inp = document.getElementById("sioFsDestInput");
  const q = String(inp?.value || staffIoState.draft?.destinationInput || "").trim();
  const url = q
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
    : "https://www.google.com/maps";
  window.open(url, "_blank", "noopener");
  toast("Salin link Bagikan atau Kode Plus dari Google Maps lalu tempel di sini");
};

window.openStaffIoMapFromSheet = () => {
  const top = (window.__sioLastSuggestRows || [])[0];
  if (top && Number.isFinite(Number(top.lat)) && Number.isFinite(Number(top.lon))) {
    return window.openStaffIoMapPicker(Number(top.lat), Number(top.lon));
  }
  return window.openStaffIoMapPicker();
};

function sioRenderHelperRowsHtml() {
  return `<div class="sio-fs-help">
    <div class="sio-fs-help-title">Belum nemuin lokasi yang akurat?</div>
    <button type="button" class="sio-fs-help-row" onclick="copyStaffIoSharelocReq()">
      <span class="sio-fs-help-ico orange"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s-7-5.6-7-11a7 7 0 1 1 14 0c0 5.4-7 11-7 11Z"/><circle cx="12" cy="11" r="2.2"/></svg></span>
      <span class="sio-fs-help-txt">Bagikan link buat <b>minta lokasi</b> dari customer</span>
      <span class="sio-fs-help-chev">›</span>
    </button>
    <button type="button" class="sio-fs-help-row" onclick="openStaffIoGoogleMapsSearch()">
      <span class="sio-fs-help-ico green"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>
      <span class="sio-fs-help-txt">Cari alamat ini di <b>Google Maps</b></span>
      <span class="sio-fs-help-chev">›</span>
    </button>
    <button type="button" class="sio-fs-help-row" onclick="pasteStaffIoPlusCode()">
      <span class="sio-fs-help-ico green"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 9v6"/><path d="M9 12h6"/></svg></span>
      <span class="sio-fs-help-txt">Salin <b>Kode Plus</b> dari Google Maps</span>
      <span class="sio-fs-help-chev">›</span>
    </button>
    <button type="button" class="sio-fs-help-row" onclick="openStaffIoMapFromSheet()">
      <span class="sio-fs-help-ico red"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10" r="3"/><path d="M12 2a8 8 0 0 0-8 8c0 5.2 8 12 8 12s8-6.8 8-12a8 8 0 0 0-8-8Z"/></svg></span>
      <span class="sio-fs-help-txt">Atur titik lokasi di <b>peta</b></span>
      <span class="sio-fs-help-chev">›</span>
    </button>
  </div>`;
}

window.openStaffIoDestSheet = (autoSearch = false) => {
  closeStaffIoDestSheet();
  staffIoSyncDraft();
  const s = staffIoState.settings || {};
  const curVal = String(staffIoState.draft?.destinationInput || "").trim();
  const wrap = document.createElement("div");
  wrap.id = "sioDestSheetOverlay";
  wrap.className = "sio-fs-overlay";
  wrap.innerHTML = `<div class="sio-fs-sheet" role="dialog" aria-modal="true" aria-label="Pilih lokasi tujuan">
    <div class="sio-fs-head">
      <button type="button" class="sio-fs-close" onclick="closeStaffIoDestSheet()" aria-label="Tutup">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
      </button>
      <div class="sio-fs-title">Mau kirim ke mana?</div>
    </div>
    <div class="sio-fs-card">
      <div class="sio-fs-row">
        <span class="sio-fs-dot origin" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>
        </span>
        <div class="sio-fs-origin-txt">${esc(s.originName || "Rocky Hijab")} · Pasar Cicurug</div>
      </div>
      <div class="sio-fs-sep"><span class="sio-fs-dots"></span><span class="sio-fs-hair"></span></div>
      <div class="sio-fs-row">
        <span class="sio-fs-dot dest" aria-hidden="true"><span class="sio-fs-dot-core"></span></span>
        <input id="sioFsDestInput" class="sio-fs-input" autocomplete="off" placeholder="Cari alamat, desa, Kode Plus, atau shareloc" oninput="onStaffIoDestInput(this)" onkeydown="if(event.key==='Enter'){event.preventDefault();checkStaffIoLocFromSheet();}" value="${esc(curVal)}">
        <button type="button" id="sioFsClearBtn" class="sio-fs-clear" style="display:${curVal ? "inline-flex" : "none"};" onclick="const i=document.getElementById('sioFsDestInput');if(i){i.value='';onStaffIoDestInput(i);i.focus();}" aria-label="Hapus">×</button>
      </div>
    </div>
    <div class="sio-fs-pills">
      <button type="button" class="sio-fs-pill" onclick="openStaffIoMapFromSheet()">
        <span class="sio-fs-pill-ico green"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s-7-5.6-7-11a7 7 0 1 1 14 0c0 5.4-7 11-7 11Z"/><circle cx="12" cy="11" r="2.5"/></svg></span>
        Pilih lewat peta
      </button>
      <button type="button" id="sioFsCheckBtn" class="sio-fs-pill" onclick="checkStaffIoLocFromSheet()">
        <span class="sio-fs-pill-ico orange"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg></span>
        Cek shareloc WA
      </button>
    </div>
    <div id="sioFsStatus" class="sio-fs-status" style="display:none;"></div>
    <div class="sio-fs-body">
      <div id="sioDestSuggest" class="sio-fs-results" style="display:none;"></div>
      <div id="sioFsEmpty" class="sio-fs-empty">
        <div class="sio-fs-empty-ico" aria-hidden="true">
          <svg viewBox="0 0 48 48" width="44" height="44" fill="none"><circle cx="24" cy="24" r="20" fill="#FEF3C7"/><path d="M24 13c-4.4 0-8 3.6-8 8 0 5.8 8 14 8 14s8-8.2 8-14c0-4.4-3.6-8-8-8Z" fill="#E85D04"/><circle cx="24" cy="21" r="3" fill="#FFFFFF"/></svg>
        </div>
        <div class="sio-fs-empty-copy">
          <b>Kirim instan makin gampang!</b>
          <p>Tempel alamat lengkap WA, Kode Plus (mis. 6Q38+CXG), shareloc Maps, atau pilih langsung di peta.</p>
        </div>
      </div>
      ${sioRenderHelperRowsHtml()}
    </div>
  </div>`;
  document.body.appendChild(wrap);
  setTimeout(() => {
    const inp = document.getElementById("sioFsDestInput");
    if (inp) {
      inp.focus();
      try { const len = inp.value.length; inp.setSelectionRange(len, len); } catch (_) {}
      if (inp.value.trim().length >= 3) window.onStaffIoDestInput(inp); // langsung cari, tidak perlu ketik ulang
    }
  }, 40);
};

window.checkStaffIoLocFromSheet = async () => {
  const inp = document.getElementById("sioFsDestInput");
  const st = document.getElementById("sioFsStatus");
  const btn = document.getElementById("sioFsCheckBtn");
  const q = String(inp?.value || "").trim();
  if (!q) {
    if (st) { st.style.display = "block"; st.className = "sio-fs-status bad"; st.textContent = "Tempel link shareloc WA, Kode Plus, koordinat, atau alamat tujuan dulu."; }
    return toast("Masukkan lokasi tujuan dulu");
  }
  if (staffIoState.draft) staffIoState.draft.destinationInput = q;
  const elDest = document.getElementById("sioDestInput");
  if (elDest) elDest.value = q;
  const s = staffIoState.settings || {};
  const pc = sioDecodePlusCode(q, Number(s.originLat ?? -6.786168), Number(s.originLng ?? 106.780918));
  if (pc && !sioIsCoordOrUrl(q)) {
    if (st) { st.style.display = "block"; st.className = "sio-fs-status"; st.textContent = `Membaca Kode Plus ${pc.code}...`; }
    if (btn) btn.disabled = true;
    try {
      const res = await sioSmartGeocodeSearch(q, Number(s.originLat ?? -6.786168), Number(s.originLng ?? 106.780918));
      window.__sioLastSuggestRows = res.rows;
      window.__sioLastParsedAddr = res.parsed;
      if (res.rows.length) {
        window.pickStaffIoDestSuggest(0);
        return;
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  }
  if (!sioIsCoordOrUrl(q)) {
    if (st) { st.style.display = "block"; st.className = "sio-fs-status ok"; st.textContent = "Mencari area terdekat dari alamat lengkap..."; }
    if (inp) window.onStaffIoDestInput(inp);
    return;
  }
  if (st) { st.style.display = "block"; st.className = "sio-fs-status"; st.textContent = "Membaca titik koordinat dari link shareloc..."; }
  if (btn) btn.disabled = true;
  try {
    const ok = await window.checkStaffIoLocation();
    if (ok) {
      closeStaffIoDestSheet();
    } else {
      const msg = document.getElementById("sioCoordInfo")?.textContent || "Link belum terbaca. Coba paste Kode Plus atau pilih lewat peta.";
      if (st) { st.style.display = "block"; st.className = "sio-fs-status bad"; st.textContent = msg; }
    }
  } finally {
    if (btn) btn.disabled = false;
  }
};

// Paste alamat lengkap WA: langsung isi form alamat + patokan, tanpa menunggu pilih saran.
window.sioAutoFillFromPaste = function sioAutoFillFromPaste(q) {
  const parsed = sioParseSmartIndoAddress(q);
  if (!parsed.isLongAddress) return;
  window.__sioLastParsedAddr = parsed;
  const elAddr = document.getElementById("sioCustAddr");
  if (elAddr && parsed.mainAddress) {
    elAddr.value = parsed.mainAddress;
    elAddr.dataset.autoGeo = "0";
    if (staffIoState.draft) staffIoState.draft.customerAddress = parsed.mainAddress;
  }
  const elNote = document.getElementById("sioCustNote");
  if (elNote && parsed.patokan) {
    elNote.value = parsed.patokan;
    elNote.dataset.autoPatokan = "1";
    if (staffIoState.draft) staffIoState.draft.customerNote = parsed.patokan;
  }
}

window.onStaffIoDestInput = (el) => {
  const q = String(el?.value || "").trim();
  const clr = document.getElementById("sioFsClearBtn");
  if (clr) clr.style.display = q ? "inline-flex" : "none";
  if (staffIoState.draft) {
    staffIoState.draft.destinationInput = q;
    staffIoState.draft.destinationLat = "";
    staffIoState.draft.destinationLng = "";
  }
  const elMain = document.getElementById("sioDestInput");
  if (elMain && elMain !== el) elMain.value = q;
  if (q.length >= 20 && !sioIsCoordOrUrl(q)) sioAutoFillFromPaste(q);
  const box = document.getElementById("sioDestSuggest") || document.getElementById("sioDestSuggestMain");
  const empty = document.getElementById("sioFsEmpty");
  const st = document.getElementById("sioFsStatus");
  if (!box) return;
  if (sioDestSuggestTimer) clearTimeout(sioDestSuggestTimer);
  if (q.length < 3 || sioIsCoordOrUrl(q)) {
    box.innerHTML = "";
    box.style.display = "none";
    if (empty) empty.style.display = "flex";
    if (st && sioIsCoordOrUrl(q)) {
      st.style.display = "block";
      st.className = "sio-fs-status ok";
      st.textContent = "Link shareloc terdeteksi — tekan \"Cek shareloc WA\" untuk membaca titiknya.";
    } else if (st) {
      st.style.display = "none";
    }
    return;
  }
  sioDestSuggestTimer = setTimeout(async () => {
    const seq = ++sioDestSuggestSeq;
    if (empty) empty.style.display = "none";
    box.style.display = "block";
    box.innerHTML = `<div class="sio-map-res-empty">Mencari lokasi...</div>`;
    try {
      const s = staffIoState.settings || {};
      const res = await sioSmartGeocodeSearch(q, Number(s.originLat ?? -6.786168), Number(s.originLng ?? 106.780918));
      if (seq !== sioDestSuggestSeq) return;
      window.__sioLastSuggestRows = res.rows;
      window.__sioLastParsedAddr = res.parsed;
      if (!res.rows.length) {
        if (st) {
          st.style.display = "block";
          st.className = "sio-fs-status bad";
          st.textContent = "Alamat belum ketemu — coba ketik nama desa/kecamatan atau pilih lewat peta.";
        }
        box.innerHTML = `<div class="sio-map-res-empty">Tidak ditemukan. Gunakan menu bantuan di bawah untuk minta shareloc atau atur di peta.</div>`;
        return;
      }
      if (st) {
        if (res.usedFallback) {
          st.style.display = "block";
          st.className = "sio-fs-status ok";
          st.textContent = `Menampilkan area terdekat (${res.matchedQuery}). Alamat & patokan asli tetap disimpan otomatis.`;
        } else {
          st.style.display = "none";
        }
      }
      box.innerHTML = res.rows.map((r, i) => {
        const name = String(r.name || String(r.display_name || "").split(",")[0] || "").trim();
        const full = String(r.display_name || "").trim();
        const dist = sioFmtDist(r.distKm);
        return `<button type="button" class="sio-suggest-item" onclick="pickStaffIoDestSuggest(${i})">
          <span class="sio-suggest-pin-col">
            <span class="sio-suggest-pin">●</span>
            ${dist ? `<span class="sio-suggest-dist num">${esc(dist)}</span>` : ""}
          </span>
          <span class="sio-suggest-text"><b>${esc(name)}</b><small>${esc(full)}</small></span>
        </button>`;
      }).join("");
    } catch (_) {
      if (seq !== sioDestSuggestSeq) return;
      box.innerHTML = `<div class="sio-map-res-empty">Gagal mencari — tekan "Atur titik lokasi di peta".</div>`;
    }
  }, 450);
};

window.pickStaffIoDestSuggest = (idx) => {
  const r = (window.__sioLastSuggestRows || [])[idx];
  if (!r) return;
  const parsed = window.__sioLastParsedAddr || null;
  const lat = Number(Number(r.lat).toFixed(6));
  const lng = Number(Number(r.lon).toFixed(6));
  const full = String(r.display_name || "").trim();
  const shortName = String(r.name || full.split(",")[0] || `${lat}, ${lng}`).trim();
  if (staffIoState.draft) {
    staffIoState.draft.destinationLat = lat;
    staffIoState.draft.destinationLng = lng;
    staffIoState.draft.destinationInput = shortName;
  }
  const elDest = document.getElementById("sioDestInput");
  if (elDest) elDest.value = shortName;
  const elAddr = document.getElementById("sioCustAddr");
  const keepRawAddr = Boolean(parsed && parsed.isLongAddress && parsed.mainAddress);
  if (elAddr) {
    if (keepRawAddr) {
      elAddr.value = parsed.mainAddress;
      elAddr.dataset.autoGeo = "0";
      if (staffIoState.draft) staffIoState.draft.customerAddress = parsed.mainAddress;
    } else if (full && (!elAddr.value.trim() || elAddr.dataset.autoGeo === "1")) {
      elAddr.value = full;
      elAddr.dataset.autoGeo = "1";
      if (staffIoState.draft) staffIoState.draft.customerAddress = full;
    }
  }
  const elNote = document.getElementById("sioCustNote");
  let patFilled = false;
  if (elNote && parsed?.patokan && (!elNote.value.trim() || elNote.dataset.autoPatokan === "1")) {
    elNote.value = parsed.patokan;
    elNote.dataset.autoPatokan = "1";
    if (staffIoState.draft) staffIoState.draft.customerNote = parsed.patokan;
    patFilled = true;
  }
  const elCoord = document.getElementById("sioCoordInfo");
  if (elCoord) {
    elCoord.textContent = keepRawAddr
      ? `✓ Titik area ${shortName} (${lat}, ${lng})${patFilled ? " · Alamat & patokan asli tersimpan" : ""}. Geser di peta jika perlu lebih pas.`
      : `✓ Koordinat: ${lat}, ${lng}`;
  }
  const mainBox = document.getElementById("sioDestSuggestMain");
  if (mainBox) { mainBox.innerHTML = ""; mainBox.style.display = "none"; }
  closeStaffIoDestSheet();
  if (keepRawAddr) toast(`Area ${shortName} dipilih · alamat & patokan tetap tersimpan`);
};

window.confirmStaffIoMapPick = () => {
  staffIoSyncDraft();
  const lat = Number(staffIoMapState.lat.toFixed(6));
  const lng = Number(staffIoMapState.lng.toFixed(6));
  const addr = String(staffIoMapState.address || "").trim();
  if (staffIoState.draft) {
    staffIoState.draft.destinationLat = lat;
    staffIoState.draft.destinationLng = lng;
    staffIoState.draft.destinationInput = `${lat}, ${lng}`;
  }
  const elDest = document.getElementById("sioDestInput");
  if (elDest) elDest.value = `${lat}, ${lng}`;
  const elCoord = document.getElementById("sioCoordInfo");
  if (elCoord) elCoord.textContent = `✓ Koordinat: ${lat}, ${lng}`;
  const elAddr = document.getElementById("sioCustAddr");
  if (elAddr && addr) {
    if (!elAddr.value.trim() || elAddr.dataset.autoGeo === "1") {
      elAddr.value = addr;
      elAddr.dataset.autoGeo = "1";
    }
  }
  closeStaffIoDestSheet();
  closeStaffIoMapPicker();
  toast(`Titik dipilih: ${lat}, ${lng}`);
};

window.openStaffIoMapPicker = async (overrideLat = null, overrideLng = null) => {
  closeStaffIoMapPicker();
  staffIoSyncDraft();
  const s = staffIoState.settings || {};
  let startLat = Number(s.originLat ?? -6.786168);
  let startLng = Number(s.originLng ?? 106.780918);
  if (Number.isFinite(Number(overrideLat)) && Number.isFinite(Number(overrideLng)) && Math.abs(Number(overrideLat)) > 0.01) {
    startLat = Number(overrideLat);
    startLng = Number(overrideLng);
  } else {
    const la = Number(staffIoState.draft?.destinationLat);
    const ln = Number(staffIoState.draft?.destinationLng);
    if (Number.isFinite(la) && Number.isFinite(ln) && Math.abs(la) > 0.01) { startLat = la; startLng = ln; }
  }
  staffIoMapState.lat = startLat;
  staffIoMapState.lng = startLng;
  staffIoMapState.address = "";

  const wrap = document.createElement("div");
  wrap.id = "sioMapOverlay";
  wrap.className = "sio-map-overlay";
  wrap.innerHTML = `<div class="sio-map-sheet">
    <div class="sio-map-head">
      <div><b>Pilih Titik Tujuan</b><div class="sio-rate-sub">Geser peta sampai pin tepat di lokasi</div></div>
      <button type="button" class="sio-icon-btn" onclick="closeStaffIoMapPicker()">×</button>
    </div>
    <div class="sio-map-search-row">
      <input id="sioMapSearch" class="sio-input" style="flex:1;min-width:0;" placeholder="Cari jalan, desa, tempat..." onkeydown="if(event.key==='Enter'){event.preventDefault();searchStaffIoMapPlace();}">
      <button type="button" class="sio-btn primary" onclick="searchStaffIoMapPlace()">Cari</button>
      <button type="button" class="sio-btn" onclick="useStaffIoMapGps()" title="Lokasi saya">◎</button>
    </div>
    <div id="sioMapResults" class="sio-map-results"></div>
    <div class="sio-map-stage">
      <div id="sioMapCanvas" class="sio-map-canvas"><div class="sio-map-loading">Memuat peta...</div></div>
      <div class="sio-map-center-pin" aria-hidden="true">
        <svg viewBox="0 0 24 32" width="32" height="42"><path d="M12 0C5.4 0 0 5.4 0 12c0 8.5 12 20 12 20s12-11.5 12-20C24 5.4 18.6 0 12 0z" fill="#dc2626" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="4.5" fill="#fff"/></svg>
      </div>
    </div>
    <div class="sio-map-foot">
      <div id="sioMapCoord" class="sio-map-coord num">${startLat.toFixed(6)}, ${startLng.toFixed(6)}</div>
      <div id="sioMapAddr" class="sio-map-addr">Geser peta untuk memuat alamat...</div>
      <button type="button" class="sio-primary-btn" onclick="confirmStaffIoMapPick()">Gunakan Titik Ini</button>
    </div>
  </div>`;
  document.body.appendChild(wrap);

  try {
    const canvas = document.getElementById("sioMapCanvas");
    if (!canvas) return;
    canvas.innerHTML = "";
    const token = await ensureStaffIoMapboxToken();
    if (token) {
      const mapboxgl = await loadStaffMapboxLazy();
      if (!document.getElementById("sioMapCanvas")) return;
      mapboxgl.accessToken = token;
      const map = new mapboxgl.Map({
        container: canvas,
        style: "mapbox://styles/mapbox/streets-v12",
        center: [startLng, startLat],
        zoom: 16,
        attributionControl: true
      });
      map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
      staffIoMapState.map = map;
      staffIoMapState.engine = "mapbox";
      map.on("moveend", () => {
        const c = map.getCenter();
        staffIoMapState.lat = c.lat;
        staffIoMapState.lng = c.lng;
        if (staffIoMapState.timer) clearTimeout(staffIoMapState.timer);
        staffIoMapState.timer = setTimeout(() => reverseGeocodeStaffIoMap(c.lat, c.lng), 500);
      });
    } else {
      const L = await loadStaffLeafletLazy();
      if (!document.getElementById("sioMapCanvas")) return;
      const map = L.map(canvas, { zoomControl: true, attributionControl: false }).setView([startLat, startLng], 16);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(map);
      staffIoMapState.map = map;
      staffIoMapState.engine = "leaflet";
      setTimeout(() => { try { map.invalidateSize(); } catch (_) {} }, 120);
      map.on("moveend", () => {
        const c = map.getCenter();
        staffIoMapState.lat = c.lat;
        staffIoMapState.lng = c.lng;
        if (staffIoMapState.timer) clearTimeout(staffIoMapState.timer);
        staffIoMapState.timer = setTimeout(() => reverseGeocodeStaffIoMap(c.lat, c.lng), 500);
      });
    }
    reverseGeocodeStaffIoMap(startLat, startLng);
  } catch (e) {
    const canvas = document.getElementById("sioMapCanvas");
    if (canvas) canvas.innerHTML = `<div class="sio-map-loading">${esc(e.message || "Gagal memuat peta")}</div>`;
    toast(e.message || "Gagal memuat peta");
  }
};

function staffIoWrapThermalLine(text, width = 32) {
  const out = [];
  String(text || "").split(/\r?\n/).forEach((para) => {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;
    let line = "";
    for (const w of words) {
      if (!line) line = w;
      else if (line.length + 1 + w.length <= width) line += " " + w;
      else { out.push(line); line = w; }
    }
    if (line) out.push(line);
  });
  return out;
}

function buildStaffIoLabelText(o) {
  const s = staffIoState.settings || {};
  const sepEq = "================================";
  const sepDash = "--------------------------------";
  const svc = (o.courierCompany || o.courierServiceName)
    ? formatStaffIoCourierLabel(o.courierCompany, o.courierServiceName, o.courierName)
    : "Kurir Instan";
  const paidLabel = String(o.paymentStatus || "").toUpperCase() === "PAID" ? "LUNAS" : "BELUM BAYAR";
  const lines = [
    sepEq,
    "          ROCKY HIJAB",
    "        LABEL PENGIRIMAN",
    sepDash,
    `Order  : ${o.id || "BARU"}`,
    `Kurir  : ${svc}`,
  ];
  if (o.waybillId) lines.push(`Resi   : ${o.waybillId}`);
  lines.push(`Bayar  : ${paidLabel}`);
  lines.push(sepDash);
  lines.push("PENERIMA:");
  lines.push(`Nama   : ${o.customerName || "-"}`);
  lines.push(`No WA  : ${o.customerPhone || "-"}`);
  lines.push("Alamat :");
  lines.push(...staffIoWrapThermalLine(o.customerAddress || "-", 32));
  if (o.customerNote) {
    lines.push("Catatan:");
    lines.push(...staffIoWrapThermalLine(o.customerNote, 32));
  }
  lines.push(sepDash);
  lines.push("PENGIRIM:");
  lines.push(String(s.originName || "Rocky Hijab"));
  if (s.originPhone) lines.push(`WA     : ${s.originPhone}`);
  lines.push(...staffIoWrapThermalLine(s.originAddress || "Pasar Semi Modern Cicurug, Blok A1 No 2, Sukabumi", 32));
  lines.push(sepDash);
  lines.push("ISI PAKET:");
  lines.push(...staffIoWrapThermalLine(`${o.itemName || "Kerudung Rocky Hijab"} (${Number(o.weightGram || 250)}g)`, 32));
  lines.push(sepEq);
  lines.push("   Ongkir sudah dibayar");
  lines.push(" (Jangan bayar tunai ke driver)");
  lines.push("");
  lines.push("         Terima Kasih!");
  return lines.join("\n");
}

window.printStaffIoLabel = (orderId) => {
  const o = staffIoState.orders.find((x) => String(x.id) === String(orderId));
  if (!o) return toast("Order tidak ditemukan");
  openReceiptPreview(buildStaffIoLabelText(o), `Label ${o.id}`);
};

window.printStaffIoLabelDraft = () => {
  staffIoSyncDraft();
  const d = staffIoState.draft;
  if (!d || (!d.customerName && !d.customerAddress)) {
    return toast("Isi nama atau alamat penerima dulu");
  }
  const text = buildStaffIoLabelText({
    id: d.orderId || "BARU",
    customerName: d.customerName || "-",
    customerPhone: d.customerPhone || "-",
    customerAddress: d.customerAddress || "-",
    customerNote: d.customerNote || "",
    itemName: d.itemName || "Kerudung Rocky Hijab",
    weightGram: d.weightGram || 250,
    paymentStatus: d.paymentStatus,
    courierCompany: d.selectedRate?.company || "",
    courierServiceName: d.selectedRate?.courierServiceName || "",
  });
  openReceiptPreview(text, "Label Pengiriman Instan");
};

function staffIoWaText(o) {
  const svc = formatStaffIoCourierLabel(o.courierCompany, o.courierServiceName, o.courierName);
  const st = String(o.courierStatus || "draft").toLowerCase();
  const lines = [`Halo ${o.customerName || "Kak"}, pesanan Rocky Hijab (${o.id || "BARU"}):`];
  lines.push(`• Barang: ${o.itemName || "Kerudung"} — Rp ${rp(o.itemValue || 0)}`);
  if (Number(o.shippingFee || 0) > 0) {
    lines.push(`• Ongkir (${svc}): Rp ${rp(o.shippingFee || 0)}`);
    lines.push(`• Total: Rp ${rp(Number(o.itemValue || 0) + Number(o.shippingFee || 0))}`);
  }
  lines.push(`• Status bayar: ${o.paymentStatus === "PAID" ? "LUNAS ✓" : "Belum bayar"}`);
  if (o.trackingLink && st !== "draft" && st !== "cancelled") {
    lines.push("", `Lacak kurir live: ${o.trackingLink}`);
  }
  if (o.driverName) {
    lines.push(`Driver: ${o.driverName}${o.driverPlateNumber ? ` (${o.driverPlateNumber})` : ""}`);
  }
  lines.push("", "Terima kasih sudah belanja di Rocky Hijab!");
  return lines.join("\n");
}

function staffIoWaHref(o) {
  let digits = String(o?.customerPhone || "").replace(/[^0-9]/g, "");
  if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  return `https://wa.me/${digits}?text=${encodeURIComponent(staffIoWaText(o))}`;
}

async function staffIoCopyText(text, msg = "Teks disalin") {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return toast(msg);
    }
  } catch (_) {}
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    toast(msg);
  } catch (_) {
    toast("Gagal menyalin teks", true);
  }
}

async function loadStaffInstantOrders(showToastMsg = false) {
  if (staffIoState.loading) return;
  staffIoState.loading = true;
  staffIoState.error = "";
  try {
    const data = await staffIoApi("/instant-orders", { method: "GET" });
    staffIoState.configured = Boolean(data.configured);
    staffIoState.mode = String(data.mode || "");
    staffIoState.settings = data.settings || staffIoState.settings;
    staffIoState.orders = Array.isArray(data.orders) ? data.orders : [];
    staffIoState.loadedAt = Date.now();
    if (showToastMsg) toast("Order Instan diperbarui");
  } catch (e) {
    staffIoState.error = e.message || "Gagal memuat Order Instan";
    if (showToastMsg) toast(staffIoState.error);
  } finally {
    staffIoState.loading = false;
    if (state.page === "instant_order") render();
  }
}

function staffIoVisibleOrders() {
  const f = staffIoState.filter || "all";
  const doneSet = new Set(["delivered"]);
  const cancelSet = new Set(["cancelled", "rejected", "returned", "disposed"]);
  return staffIoState.orders.filter((o) => {
    if (!o || o.archived) return false;
    const st = String(o.courierStatus || "draft").toLowerCase();
    if (f === "active") return st !== "draft" && !doneSet.has(st) && !cancelSet.has(st);
    if (f === "draft") return st === "draft";
    if (f === "done") return doneSet.has(st);
    if (f === "cancelled") return cancelSet.has(st);
    return true;
  });
}

function renderStaffInstantOrderCard(o) {
  const st = String(o.courierStatus || "draft").toLowerCase();
  const meta = staffIoStatusMeta(st);
  const isPaid = String(o.paymentStatus || "").toUpperCase() === "PAID";
  const isCancel = st === "cancelled" || st === "rejected" || st === "returned" || st === "disposed";
  const canCancel = st !== "delivered" && !isCancel;
  const itemVal = Number(o.itemValue || 0);
  const fee = Number(o.shippingFee || 0);
  const svc = (o.courierCompany || o.courierServiceName)
    ? formatStaffIoCourierLabel(o.courierCompany, o.courierServiceName, o.courierName)
    : "Belum pilih kurir";

  return `<div class="sio-card">
    <div class="sio-card-head">
      <div style="min-width:0;flex:1;">
        <div><span class="sio-order-id num">${esc(o.id)}</span><span class="sio-time">${esc(staffIoTimeLabel(o.createdAtMs))}</span></div>
        <div class="sio-cust">${esc(o.customerName)} · ${esc(o.customerPhone)}</div>
      </div>
      <div class="sio-total">
        <b class="num">Rp ${rp(itemVal + fee)}</b>
        <span class="num">${rp(itemVal)} + ${rp(fee)}</span>
      </div>
    </div>
    <div class="sio-pills">
      <span class="sio-pill ${meta.cls}">${esc(meta.label)}</span>
      <span class="sio-pill ${isPaid ? "ok" : "warn"}">${isPaid ? "LUNAS" : "BELUM BAYAR"}</span>
      <span class="sio-pill">${esc(svc)}</span>
    </div>
    <div class="sio-line"><b>${esc(o.itemName || "Kerudung")}</b> (${Number(o.weightGram || 250)}g)</div>
    <div class="sio-line">${esc(o.customerAddress || "-")}</div>
    ${o.dispatchedByName ? `<div class="sio-line">Oleh: <b>${esc(o.dispatchedByName)}</b></div>` : ""}
    ${(o.driverName || o.waybillId) ? `<div class="sio-driver">${o.driverName ? `<b>${esc(o.driverName)}</b>${o.driverPlateNumber ? ` · ${esc(o.driverPlateNumber)}` : ""}${o.driverPhone ? ` · <a href="tel:${esc(o.driverPhone)}">${esc(o.driverPhone)}</a>` : ""}` : ""}${o.waybillId ? `<div style="font-size:10.5px;color:#64748b;">Resi: ${esc(o.waybillId)}</div>` : ""}</div>` : ""}
    ${o.posTxId ? `<div class="sio-note-pos">✓ Otomatis masuk omzet <b>${esc(o.posTxUserName || o.posTxUser || o.dispatchedByName || "-")}</b> (Rp ${rp(itemVal)} saja).</div>` : (!isCancel && itemVal > 0 ? `<div class="sio-note-pos">Saat barang sampai → otomatis masuk omzet <b>${esc(o.dispatchedByName || o.createdByName || state.user?.name || "-")}</b> (Rp ${rp(itemVal)} saja, tanpa ongkir).</div>` : "")}
    <div class="sio-actions">
      ${(st === "draft" || isCancel) ? `<button type="button" class="sio-btn primary" onclick="openStaffInstantOrderForm('${esc(o.id)}')">Panggil Kurir</button>` : ""}
      ${(o.biteshipOrderId && st !== "draft") ? `<button type="button" class="sio-btn" onclick="syncStaffInstantOrder('${esc(o.id)}')">Status</button>` : ""}
      ${(o.trackingLink && !isCancel) ? `<a class="sio-btn" href="${esc(o.trackingLink)}" target="_blank" rel="noopener">Lacak</a>` : ""}
      <a class="sio-btn wa" href="${esc(staffIoWaHref(o))}" target="_blank" rel="noopener">WA</a>
      <button type="button" class="sio-btn" onclick="printStaffIoLabel('${esc(o.id)}')">Label</button>
      ${!isPaid && !isCancel ? `<button type="button" class="sio-btn warn" onclick="markStaffInstantOrderPaid('${esc(o.id)}')">Lunas</button>` : ""}
      ${canCancel ? `<button type="button" class="sio-btn danger" onclick="cancelStaffInstantOrder('${esc(o.id)}')">Batal</button>` : ""}
    </div>
  </div>`;
}

function renderStaffInstantOrderPage() {
  if (!staffIoState.loadedAt && !staffIoState.loading) {
    loadStaffInstantOrders(false);
  }
  const dk = todayKey();
  const todayRows = staffIoState.orders.filter((o) => o && !o.archived && String(o.dateKey || "") === dk && String(o.courierStatus || "").toLowerCase() !== "cancelled");
  const itemSum = todayRows.reduce((s, o) => s + Number(o.itemValue || 0), 0);
  const feeSum = todayRows.reduce((s, o) => s + Number(o.shippingFee || 0), 0);
  const s = staffIoState.settings || {};
  const visible = staffIoVisibleOrders();

  const banners = [];
  if (staffIoState.loadedAt && !staffIoState.configured) {
    banners.push(`<div class="sio-banner bad"><b>Biteship belum aktif.</b> Minta Admin isi secret <code>BITESHIP_API_KEY</code> di Supabase.</div>`);
  } else if (staffIoState.loadedAt && !s.originPhone) {
    banners.push(`<div class="sio-banner warn"><b>No. WA Toko belum diisi.</b> Minta Admin isi di Pengaturan Order Instan sebelum panggil kurir.</div>`);
  }
  if (staffIoState.error) {
    banners.push(`<div class="sio-banner bad"><b>Gagal load:</b> ${esc(staffIoState.error)}</div>`);
  }

  const filters = [["all", "Semua"], ["active", "Aktif"], ["draft", "Draft"], ["done", "Selesai"], ["cancelled", "Batal"]]
    .map(([k, l]) => `<button type="button" class="sio-filter ${staffIoState.filter === k ? "active" : ""}" onclick="setStaffInstantOrderFilter('${k}')">${l}</button>`)
    .join("");

  page.innerHTML = `<div class="sio-wrap">
    <div class="sio-head">
      <div class="sio-head-left">
        <button type="button" class="sio-icon-btn" onclick="go('home')">←</button>
        <div>
          <div class="sio-title">Order Instan</div>
          <div class="sio-sub">${esc(s.originName || "Rocky Hijab")} · Biteship${staffIoState.mode ? ` (${staffIoState.mode.toUpperCase()})` : ""}</div>
        </div>
      </div>
      <button type="button" class="sio-icon-btn" onclick="refreshStaffInstantOrders()">${staffIoState.loading ? "..." : "Refresh"}</button>
    </div>
    ${banners.join("")}
    <div class="sio-summary-card">
      <div class="sio-stat-grid">
        <div><div class="sio-stat-k">Hari Ini</div><div class="sio-stat-v num">${todayRows.length}</div></div>
        <div><div class="sio-stat-k">Barang</div><div class="sio-stat-v num">Rp ${rp(itemSum)}</div></div>
        <div><div class="sio-stat-k">Ongkir</div><div class="sio-stat-v num">Rp ${rp(feeSum)}</div></div>
      </div>
      <button type="button" class="sio-primary-btn" style="margin-top:10px;" onclick="openStaffInstantOrderForm('')">+ Buat Order Instan / Panggil Kurir</button>
    </div>
    <div class="sio-filter-row">${filters}</div>
    <div class="sio-list">
      ${staffIoState.loading && !staffIoState.loadedAt
        ? `<div class="sio-banner">Memuat Order Instan...</div>`
        : (visible.length ? visible.map(renderStaffInstantOrderCard).join("") : `<div class="sio-banner">Belum ada Order Instan untuk filter ini.</div>`)}
    </div>
  </div>`;
}

function staffIoRenderRatesHtml() {
  const d = staffIoState.draft;
  if (!d) return "";
  if (d.ratesLoading) return `<div class="sio-rate-sub" style="padding:6px 0;">Menghitung ongkir Biteship...</div>`;
  if (d.ratesError) return `<div class="sio-banner bad" style="margin:4px 0 0;">${esc(d.ratesError)}</div>`;
  if (!Array.isArray(d.rates) || !d.rates.length) return "";
  const inactive = Array.isArray(d.inactiveCouriers) && d.inactiveCouriers.length
    ? `<div class="sio-rate-sub" style="margin-top:4px;">Kurir belum aktif: ${esc(d.inactiveCouriers.join(", "))}</div>`
    : "";
  return `<div class="sio-go-rates">${d.rates.map((r, i) => {
    const active = d.selectedRate && d.selectedRate.company === r.company && d.selectedRate.type === r.type;
    const rateLabel = formatStaffIoCourierLabel(r.company, r.courierServiceName || r.type, r.courierName);
    const comp = String(r.company || "").toLowerCase();
    const badgeTxt = comp === "gojek" ? "Go" : (comp === "grab" ? "G" : (rateLabel.slice(0, 1).toUpperCase() || "K"));
    const badgeCls = comp === "gojek" ? "is-go" : (comp === "grab" ? "is-grab" : "is-other");
    return `<button type="button" class="sio-go-rate ${active ? "active" : ""}" onclick="selectStaffIoRate(${i})">
      <span class="sio-go-badge ${badgeCls}" aria-hidden="true">${esc(badgeTxt)}</span>
      <div style="flex:1;min-width:0;text-align:left;">
        <div class="sio-go-rate-name">${esc(rateLabel)}</div>
        <div class="sio-go-rate-sub">${esc(r.duration || "-")} · ${esc(r.collectionMethod || "Jemput")}</div>
      </div>
      <div class="sio-go-rate-price num">Rp ${rp(r.price)}</div>
    </button>`;
  }).join("")}</div>${inactive}`;
}

function staffIoSyncDraft() {
  const d = staffIoState.draft;
  if (!d) return;
  const val = (id) => document.getElementById(id)?.value;
  d.customerName = String(val("sioCustName") ?? d.customerName ?? "").trim();
  d.customerPhone = String(val("sioCustPhone") ?? d.customerPhone ?? "").trim();
  d.destinationInput = String(val("sioDestInput") ?? d.destinationInput ?? "").trim();
  d.customerAddress = String(val("sioCustAddr") ?? d.customerAddress ?? "").trim();
  d.customerNote = String(val("sioCustNote") ?? d.customerNote ?? "").trim();
  d.itemName = String(val("sioItemName") ?? d.itemName ?? "").trim();
  d.itemValue = Number(onlyDigits(val("sioItemVal") ?? d.itemValue ?? 0)) || 0;
  d.weightGram = Math.max(50, Math.round(Number(val("sioWeight") ?? d.weightGram ?? 250)) || 250);
  d.paymentStatus = document.getElementById("sioPaidCheck")?.checked ? "PAID" : "UNPAID";
}

function staffIoUpdateTotals() {
  const d = staffIoState.draft;
  if (!d) return;
  const itemVal = Number(onlyDigits(document.getElementById("sioItemVal")?.value ?? d.itemValue ?? 0)) || 0;
  const fee = Number(d.selectedRate?.price || d.shippingFee || 0);
  const elI = document.getElementById("sioSumItem");
  const elF = document.getElementById("sioSumFee");
  const elT = document.getElementById("sioSumTotal");
  if (elI) elI.textContent = `Rp ${rp(itemVal)}`;
  if (elF) elF.textContent = `Rp ${rp(fee)}`;
  if (elT) elT.textContent = `Rp ${rp(itemVal + fee)}`;
}

window.closeStaffIoForm = () => {
  if (typeof closeStaffIoDestSheet === "function") closeStaffIoDestSheet();
  if (typeof closeStaffIoMapPicker === "function") closeStaffIoMapPicker();
  document.getElementById("sioFormOverlay")?.remove();
};

function openStaffInstantOrderForm(orderId = "") {
  window.closeStaffIoForm();
  const ex = orderId ? staffIoState.orders.find((o) => String(o.id) === String(orderId)) : null;
  const s = staffIoState.settings || {};
  staffIoState.draft = {
    orderId: ex?.id || "",
    customerName: ex?.customerName || "",
    customerPhone: ex?.customerPhone || "",
    destinationInput: ex?.destinationInput || (ex?.destinationLat ? `${ex.destinationLat}, ${ex.destinationLng}` : ""),
    destinationLat: ex?.destinationLat || "",
    destinationLng: ex?.destinationLng || "",
    customerAddress: ex?.customerAddress || "",
    customerNote: ex?.customerNote || "",
    itemName: ex?.itemName || "Kerudung Rocky Hijab",
    itemValue: Number(ex?.itemValue || 0),
    weightGram: Number(ex?.weightGram || s.defaultWeightGram || 250),
    paymentStatus: ex?.paymentStatus === "PAID" ? "PAID" : "UNPAID",
    shippingFee: Number(ex?.shippingFee || 0),
    rates: [],
    ratesLoading: false,
    ratesError: "",
    inactiveCouriers: [],
    selectedRate: ex?.courierCompany && ex?.courierType ? {
      company: ex.courierCompany,
      courierServiceName: ex.courierServiceName || `${ex.courierCompany} ${ex.courierType}`,
      type: ex.courierType,
      price: Number(ex.shippingFee || 0),
    } : null,
  };
  const d = staffIoState.draft;
  const modeBadge = staffIoState.configured
    ? `<span class="sio-go-mode ${staffIoState.mode === "live" ? "live" : "test"}">${staffIoState.mode === "live" ? "LIVE" : "TEST"}</span>`
    : "";

  const wrap = document.createElement("div");
  wrap.id = "sioFormOverlay";
  wrap.className = "sio-go-overlay";
  wrap.innerHTML = `<div class="sio-go-shell" role="dialog" aria-modal="true" aria-label="Kirim Instan">
    <div class="sio-go-topbar">
      <button type="button" class="sio-go-back" onclick="closeStaffIoForm()" aria-label="Kembali">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
      </button>
      <div class="sio-go-top-title">
        <b>${ex ? esc(`Order ${ex.id}`) : "Kirim Instan"}</b>
        <span>${esc(s.originName || "Rocky Hijab")} · Kurir Express</span>
      </div>
      ${modeBadge}
    </div>

    <div class="sio-go-scroll">
      <div class="sio-go-card">
        <div class="sio-go-card-head">Rute Pengiriman</div>
        <div class="sio-fs-card io-fs-card-compact">
          <div class="sio-fs-row">
            <span class="sio-fs-dot origin" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>
            </span>
            <div class="sio-fs-origin-txt">${esc(s.originName || "Rocky Hijab")} · Pasar Cicurug</div>
          </div>
          <div class="sio-fs-sep"><span class="sio-fs-dots"></span><span class="sio-fs-hair"></span></div>
          <div class="sio-fs-row">
            <span class="sio-fs-dot dest" aria-hidden="true"><span class="sio-fs-dot-core"></span></span>
            <input id="sioDestInput" class="sio-fs-input" autocomplete="off" placeholder="Paste alamat lengkap / shareloc WA" oninput="onStaffIoDestInput(this)" value="${esc(d.destinationInput)}">
            <button type="button" class="sio-fs-clear" style="display:inline-flex;background:#e5e7eb;color:#111827;" onclick="openStaffIoDestSheet()" title="Cari lokasi layar penuh" aria-label="Cari lokasi">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            </button>
          </div>
        </div>
        <div id="sioDestSuggestMain" class="sio-fs-results" style="display:none;margin-top:8px;"></div>
        <div class="sio-fs-pills">
          <button type="button" class="sio-fs-pill" onclick="openStaffIoMapPicker()">
            <span class="sio-fs-pill-ico green"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s-7-5.6-7-11a7 7 0 1 1 14 0c0 5.4-7 11-7 11Z"/><circle cx="12" cy="11" r="2.5"/></svg></span>
            Pilih lewat peta
          </button>
          <button type="button" class="sio-fs-pill" onclick="checkStaffIoLocation(true)">
            <span class="sio-fs-pill-ico orange"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg></span>
            Cek shareloc WA
          </button>
        </div>
        <div id="sioCoordInfo" class="sio-go-hint">${d.destinationLat ? `✓ Koordinat: ${esc(d.destinationLat)}, ${esc(d.destinationLng)}` : "Paste link shareloc WA lalu tekan \"Cek shareloc WA\", atau tap ikon kaca pembesar."}</div>
        <div class="sio-go-divider"></div>
        <label class="sio-go-label">Alamat Lengkap Tujuan</label>
        <textarea id="sioCustAddr" class="sio-go-input" rows="2" placeholder="Paste alamat lengkap WA di sini juga bisa" oninput="this.dataset.autoGeo='0';if(/patokan\s*:/i.test(this.value))sioAutoFillFromPaste(this.value)">${esc(d.customerAddress)}</textarea>
        <label class="sio-go-label" style="margin-top:10px;">Catatan Driver (opsional)</label>
        <input id="sioCustNote" class="sio-go-input" placeholder="Mis. pagar hitam" oninput="this.dataset.autoPatokan='0'" value="${esc(d.customerNote)}">
      </div>

      <div class="sio-go-card">
        <div class="sio-go-rate-head">
          <div class="sio-go-card-head" style="margin:0;">Detail Penerima</div>
          <button type="button" class="sio-go-check-btn" onclick="printStaffIoLabelDraft()">Cetak alamat</button>
        </div>
        <div class="sio-go-grid2">
          <div><label class="sio-go-label">Nama penerima</label><input id="sioCustName" class="sio-go-input" placeholder="Mis. Siti" value="${esc(d.customerName)}"></div>
          <div><label class="sio-go-label">No. WhatsApp</label><input id="sioCustPhone" class="sio-go-input" type="tel" placeholder="0812..." value="${esc(d.customerPhone)}"></div>
        </div>
      </div>

      <div class="sio-go-card">
        <div class="sio-go-card-head">Detail Paket</div>
        <label class="sio-go-label">Nama / rincian barang</label>
        <input id="sioItemName" class="sio-go-input" placeholder="Pashmina Voal 2 pcs" value="${esc(d.itemName)}">
        <div class="sio-go-grid2" style="margin-top:10px;">
          <div><label class="sio-go-label">Harga barang (Rp)</label><input id="sioItemVal" class="sio-go-input num" type="tel" inputmode="numeric" placeholder="Rp 0" oninput="formatRupiahInput(this);onStaffIoAmountInput()" value="${d.itemValue ? `Rp ${rp(d.itemValue)}` : ""}"></div>
          <div><label class="sio-go-label">Berat (gram)</label><input id="sioWeight" class="sio-go-input num" type="number" inputmode="numeric" min="50" value="${d.weightGram}"></div>
        </div>
        <label class="sio-go-switch-row">
          <span>
            <b>Customer sudah bayar (LUNAS)</b>
            <small>Aktifkan jika pembayaran sudah diterima</small>
          </span>
          <input id="sioPaidCheck" class="sio-go-switch" type="checkbox" ${d.paymentStatus === "PAID" ? "checked" : ""}>
        </label>
      </div>

      <div class="sio-go-card">
        <div class="sio-go-rate-head">
          <div class="sio-go-card-head" style="margin:0;">Layanan Kurir</div>
          <button type="button" class="sio-go-check-btn" onclick="fetchStaffIoRates()">Cek ongkir</button>
        </div>
        <div id="sioRatesBox">${staffIoRenderRatesHtml() || `<div class="sio-go-hint" style="margin-top:6px;">Tekan <b>Cek ongkir</b> untuk melihat tarif Grab &amp; GoSend real-time.</div>`}</div>
      </div>
    </div>

    <div class="sio-go-dock">
      <div id="sioDockErr" class="sio-go-dock-err" style="display:none;"></div>
      <div class="sio-go-dock-sum">
        <div class="sio-go-dock-meta">
          <span>Total tagihan WA</span>
          <small class="num">Barang <b id="sioSumItem">Rp ${rp(d.itemValue)}</b> · Ongkir <b id="sioSumFee">Rp ${rp(d.shippingFee)}</b></small>
        </div>
        <div id="sioSumTotal" class="sio-go-dock-total num">Rp ${rp(d.itemValue + d.shippingFee)}</div>
      </div>
      <div class="sio-go-dock-btns">
        <button type="button" class="sio-go-sec-btn" onclick="copyStaffIoInvoice()">Copy WA</button>
        <button type="button" class="sio-go-sec-btn" onclick="submitStaffIo('draft')">Draft</button>
        <button type="button" class="sio-go-cta" onclick="submitStaffIo('dispatch')">Panggil Kurir</button>
      </div>
    </div>
  </div>`;
  document.body.appendChild(wrap);
}

window.refreshStaffInstantOrders = () => loadStaffInstantOrders(true);
window.setStaffInstantOrderFilter = (f) => { staffIoState.filter = f || "all"; render(); };
window.openStaffInstantOrderForm = openStaffInstantOrderForm;
window.onStaffIoAmountInput = staffIoUpdateTotals;
window.checkStaffIoLocation = async (tryClipboard = false) => {
  staffIoSyncDraft();
  const el = document.getElementById("sioCoordInfo");
  const elDest = document.getElementById("sioDestInput");
  let rawInput = String(staffIoState.draft.destinationInput || "").trim();
  if (!rawInput && tryClipboard && navigator.clipboard?.readText) {
    try {
      const clip = String((await navigator.clipboard.readText()) || "").trim();
      if (clip) {
        rawInput = clip;
        staffIoState.draft.destinationInput = clip;
        if (elDest) elDest.value = clip;
      }
    } catch (_) {}
  }
  if (!rawInput) {
    if (el) el.textContent = "Tempel link shareloc WA, alamat lengkap, Kode Plus, atau koordinat dulu.";
    toast("Masukkan lokasi tujuan dulu");
    return false;
  }
  const s = staffIoState.settings || {};
  const pc = sioDecodePlusCode(rawInput, Number(s.originLat ?? -6.786168), Number(s.originLng ?? 106.780918));
  if (pc && !sioIsCoordOrUrl(rawInput)) {
    if (el) el.textContent = `Membaca Kode Plus ${pc.code}...`;
    const geo = await sioSmartGeocodeSearch(rawInput, Number(s.originLat ?? -6.786168), Number(s.originLng ?? 106.780918));
    window.__sioLastSuggestRows = geo.rows;
    window.__sioLastParsedAddr = geo.parsed;
    if (geo.rows.length) {
      window.pickStaffIoDestSuggest(0);
      return true;
    }
  }
  if (!sioIsCoordOrUrl(rawInput)) {
    openStaffIoDestSheet(true);
    return false;
  }
  if (el) el.textContent = "Membaca titik lokasi...";
  try {
    const res = await staffIoApi("/instant-order-resolve-location", {
      method: "POST",
      body: { input: rawInput },
    });
    staffIoState.draft.destinationLat = res.lat;
    staffIoState.draft.destinationLng = res.lng;
    if (el) el.textContent = `✓ Koordinat: ${res.lat}, ${res.lng} (mengambil alamat...)`;
    const elAddr = document.getElementById("sioCustAddr");
    let addrFilled = false;
    try {
      const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=id&lat=${encodeURIComponent(res.lat)}&lon=${encodeURIComponent(res.lng)}`);
      const geoData = await geoRes.json().catch(() => null);
      const disp = String(geoData?.display_name || "").trim();
      if (disp && elAddr && (!elAddr.value.trim() || elAddr.dataset.autoGeo === "1")) {
        elAddr.value = disp;
        elAddr.dataset.autoGeo = "1";
        staffIoState.draft.customerAddress = disp;
        addrFilled = true;
      }
    } catch (_) {}
    if (el) {
      el.textContent = addrFilled
        ? `✓ Koordinat: ${res.lat}, ${res.lng} · Alamat terisi otomatis`
        : `✓ Koordinat: ${res.lat}, ${res.lng}`;
    }
    toast(addrFilled ? "Titik & alamat otomatis terisi" : "Titik lokasi terbaca");
    return true;
  } catch (e) {
    if (el) el.textContent = `Gagal: ${e.message}`;
    toast(e.message);
    return false;
  }
};
window.fetchStaffIoRates = async () => {
  staffIoSyncDraft();
  const d = staffIoState.draft;
  if (!d.destinationInput && !d.destinationLat) return toast("Isi link shareloc Maps / koordinat dulu");
  d.ratesLoading = true;
  d.ratesError = "";
  const box = document.getElementById("sioRatesBox");
  if (box) box.innerHTML = staffIoRenderRatesHtml();
  try {
    const res = await staffIoApi("/instant-order-rates", {
      method: "POST",
      body: {
        destinationInput: d.destinationInput,
        destinationLat: d.destinationLat || undefined,
        destinationLng: d.destinationLng || undefined,
        itemName: d.itemName || "Kerudung Rocky Hijab",
        itemValue: d.itemValue || 50000,
        weightGram: d.weightGram || 250,
      },
    });
    d.destinationLat = res.destination?.lat || d.destinationLat;
    d.destinationLng = res.destination?.lng || d.destinationLng;
    d.rates = Array.isArray(res.pricing) ? res.pricing : [];
    d.inactiveCouriers = Array.isArray(res.inactiveCouriers) ? res.inactiveCouriers : [];
    if (d.rates.length) {
      d.selectedRate = d.rates[0];
      d.shippingFee = d.rates[0].price;
    }
    const elCoord = document.getElementById("sioCoordInfo");
    if (elCoord && d.destinationLat) elCoord.textContent = `✓ Koordinat: ${d.destinationLat}, ${d.destinationLng}`;
    staffIoUpdateTotals();
  } catch (e) {
    d.rates = [];
    d.ratesError = e.message || "Gagal cek ongkir Biteship";
    toast(d.ratesError);
  } finally {
    d.ratesLoading = false;
    if (box) box.innerHTML = staffIoRenderRatesHtml();
  }
};
window.selectStaffIoRate = (idx) => {
  const d = staffIoState.draft;
  if (!d || !d.rates[idx]) return;
  d.selectedRate = d.rates[idx];
  d.shippingFee = Number(d.rates[idx].price || 0);
  const box = document.getElementById("sioRatesBox");
  if (box) box.innerHTML = staffIoRenderRatesHtml();
  staffIoUpdateTotals();
};
window.copyStaffIoInvoice = () => {
  staffIoSyncDraft();
  const d = staffIoState.draft;
  const txt = staffIoWaText({
    id: d.orderId || "BARU",
    customerName: d.customerName || "Kak",
    itemName: d.itemName || "Kerudung Rocky Hijab",
    itemValue: d.itemValue || 0,
    shippingFee: Number(d.selectedRate?.price || d.shippingFee || 0),
    courierCompany: d.selectedRate?.company || "",
    courierServiceName: d.selectedRate?.courierServiceName || "Kurir Instan",
    paymentStatus: d.paymentStatus,
  });
  staffIoCopyText(txt, "Ringkasan tagihan WA disalin");
};

function sioConfirmDispatch(info) {
  return new Promise((resolve) => {
    const badge = info.isTest
      ? '<span style="background:#facc15;color:#713f12;font-size:11px;font-weight:900;letter-spacing:.08em;padding:4px 10px;border-radius:999px">TEST</span>'
      : '<span style="background:#00AA13;color:#fff;font-size:11px;font-weight:900;letter-spacing:.08em;padding:4px 10px;border-radius:999px">REAL</span>';
    const row = (k, v) => `<div style="display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-bottom:1px solid #eef2f0"><span style="color:#6b7280;font-size:13px">${k}</span><b style="font-size:13.5px;text-align:right">${esc(v)}</b></div>`;
    const ov = document.createElement("div");
    ov.style.cssText = "position:fixed;inset:0;background:rgba(10,20,14,.55);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px";
    ov.innerHTML = `<div style="background:#fff;border-radius:20px;max-width:380px;width:100%;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,.3)">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><div style="font-size:18px;font-weight:900">Panggil Kurir</div>${badge}</div>
      ${row("Customer", info.customer)}${row("Kurir", info.courier)}${row("Ongkir", info.ongkir)}${row("Barang", info.barang)}
      <div style="display:flex;gap:10px;margin-top:18px">
        <button type="button" data-act="no" style="flex:1;padding:13px;border-radius:999px;border:1.5px solid #d1d5db;background:#fff;font-weight:800;cursor:pointer">Batal</button>
        <button type="button" data-act="yes" style="flex:1.4;padding:13px;border-radius:999px;border:none;background:#00AA13;color:#fff;font-weight:900;cursor:pointer">Panggil Kurir</button>
      </div></div>`;
    const done = (v) => { ov.remove(); resolve(v); };
    ov.addEventListener("click", (e) => { if (e.target === ov) done(false); });
    ov.querySelector('[data-act="no"]').onclick = () => done(false);
    ov.querySelector('[data-act="yes"]').onclick = () => done(true);
    document.body.appendChild(ov);
  });
}

window.submitStaffIo = async (mode = "dispatch") => {
  staffIoSyncDraft();
  const d = staffIoState.draft;
  const errEl = document.getElementById("sioDockErr");
  const showErr = (msg) => {
    if (errEl) { errEl.textContent = msg; errEl.style.display = "block"; }
    toast(msg);
  };
  if (errEl) { errEl.textContent = ""; errEl.style.display = "none"; }
  if (!d.customerName) return showErr("Nama penerima wajib diisi.");
  if (!d.customerPhone) return showErr("No. WhatsApp penerima wajib diisi.");
  if (!d.customerAddress) return showErr("Alamat lengkap tujuan wajib diisi.");
  if (!d.destinationInput && !d.destinationLat) return showErr("Titik tujuan / shareloc wajib diisi.");
  if (mode === "dispatch") {
    if (!d.selectedRate?.company || !d.selectedRate?.type) return showErr("Tekan Cek ongkir & pilih kurir dulu.");
    const ok = await sioConfirmDispatch({
      isTest: staffIoState.mode === "test",
      customer: d.customerName,
      courier: formatStaffIoCourierLabel(d.selectedRate.company, d.selectedRate.courierServiceName || d.selectedRate.type, d.selectedRate.courierName),
      ongkir: `Rp ${rp(d.selectedRate.price)}`,
      barang: `Rp ${rp(d.itemValue)}`,
    });
    if (!ok) return;
  }
  showLoad(true);
  try {
    const res = await staffIoApi("/instant-order-create", {
      method: "POST",
      body: {
        mode,
        orderId: d.orderId || undefined,
        customerName: d.customerName,
        customerPhone: d.customerPhone,
        customerAddress: d.customerAddress,
        customerNote: d.customerNote,
        destinationInput: d.destinationInput,
        destinationLat: d.destinationLat || undefined,
        destinationLng: d.destinationLng || undefined,
        itemName: d.itemName || "Kerudung Rocky Hijab",
        itemValue: d.itemValue || 0,
        weightGram: d.weightGram || 250,
        paymentStatus: d.paymentStatus,
        courierCompany: d.selectedRate?.company || "",
        courierServiceName: d.selectedRate?.courierServiceName || "",
        courierType: d.selectedRate?.type || "",
        shippingFee: Number(d.selectedRate?.price || d.shippingFee || 0),
      },
    });
    const labelOrder = res.order || { id: d.orderId || "BARU", customerName: d.customerName, customerPhone: d.customerPhone, customerAddress: d.customerAddress, customerNote: d.customerNote, itemName: d.itemName, weightGram: d.weightGram, paymentStatus: d.paymentStatus, courierCompany: d.selectedRate?.company || "", courierServiceName: d.selectedRate?.courierServiceName || "" };
    const labelText = mode === "dispatch" ? buildStaffIoLabelText(labelOrder) : "";
    window.closeStaffIoForm();
    staffIoState.draft = null;
    await loadStaffInstantOrders(false);
    toast(mode === "dispatch" ? `✓ Kurir dipanggil (${res.order?.id || ""})` : `Draft ${res.order?.id || ""} disimpan`);
    if (mode === "dispatch" && labelText) openReceiptPreview(labelText, `Label ${labelOrder.id || ""}`);
  } catch (e) {
    showErr(e.message || "Gagal memproses order");
  } finally {
    showLoad(false);
  }
};
window.syncStaffInstantOrder = async (orderId) => {
  showLoad(true);
  try {
    const res = await staffIoApi("/instant-order-sync", { method: "POST", body: { orderId } });
    await loadStaffInstantOrders(false);
    toast(res.autoRecorded
      ? `✓ Sampai! Omzet masuk ke ${res.order?.posTxUserName || res.order?.posTxUser || "user"}`
      : `Status: ${staffIoStatusMeta(res.order?.courierStatus).label}`);
  } catch (e) {
    toast(e.message || "Gagal cek status");
  } finally {
    showLoad(false);
  }
};
window.markStaffInstantOrderPaid = async (orderId) => {
  showLoad(true);
  try {
    await staffIoApi("/instant-order-update", { method: "POST", body: { orderId, paymentStatus: "PAID" } });
    await loadStaffInstantOrders(false);
    toast("Ditandai LUNAS");
  } catch (e) {
    toast(e.message || "Gagal update status bayar");
  } finally {
    showLoad(false);
  }
};
window.cancelStaffInstantOrder = async (orderId) => {
  const o = staffIoState.orders.find((x) => String(x.id) === String(orderId));
  if (!o) return;
  if (!confirm(o.biteshipOrderId ? `Batalkan order ${o.id} & pickup kurir Biteship?` : `Batalkan draft ${o.id}?`)) return;
  showLoad(true);
  try {
    await staffIoApi("/instant-order-cancel", { method: "POST", body: { orderId, reason: "Dibatalkan staff toko" } });
    await loadStaffInstantOrders(false);
    toast(`Order ${orderId} dibatalkan`);
  } catch (e) {
    toast(e.message || "Gagal batalkan order");
  } finally {
    showLoad(false);
  }
};




  function openMousePad() {
    try{window.closeSamdexIrTvModal&&window.closeSamdexIrTvModal()}catch(e){}
    var ip = "192.168.11.143";
    try { ip = localStorage.getItem("samdex_mouse_ip") || ip; } catch (e) {}
    var w = document.createElement("div");
    w.id = "samdexMouseModal";
    w.style.cssText = "position:fixed;inset:0;z-index:100000;background:#0b1220;color:#fff;display:flex;flex-direction:column;font-family:sans-serif";
    w.innerHTML =
      '<div style="display:flex;gap:8px;align-items:center;padding:12px">' +
        '<b style="flex:1">🖱️ Mouse STB</b>' +
        '<span id="smStatus" style="color:#94a3b8;font-size:13px">mencari STB…</span><input id="smIp" type="hidden" value="' + ip + '">' +
        '<button id="smClose" style="padding:8px 14px;border:0;border-radius:8px;background:#334155;color:#fff">Tutup</button></div>' +
      '<div id="smPad" style="flex:1;margin:0 12px;border:2px dashed #334155;border-radius:20px;display:flex;align-items:center;justify-content:center;color:#94a3b8;touch-action:none;text-align:center">Geser jari di sini<br>tap = klik, dua jari tap = klik kanan<br>dua jari geser = scroll</div>' +
      '<div style="display:flex;gap:10px;padding:12px">' +
        '<button id="smL" style="flex:1;padding:18px;border:0;border-radius:14px;background:#1e293b;color:#fff">Klik Kiri</button>' +
        '<button id="smR" style="flex:1;padding:18px;border:0;border-radius:14px;background:#1e293b;color:#fff">Klik Kanan</button>' +
        '<button id="smEsc" style="flex:1;padding:18px;border:0;border-radius:14px;background:#1e293b;color:#fff">Esc</button></div>';
    document.body.appendChild(w);
    var mouseHost = ip;
    function setHost(h) { mouseHost = h; document.getElementById("smIp").value = h;
      try { localStorage.setItem("samdex_mouse_ip", h); } catch (e) {}
      var st = document.getElementById("smStatus"); if (st) st.textContent = "STB ketemu ✓"; }
    function probe(h, ms) { return new Promise(function (res) {
      var c = new AbortController(); var t = setTimeout(function () { c.abort(); res(null); }, ms || 900);
      fetch("http://" + h + ":8791/ping", { signal: c.signal, mode: "no-cors" })
        .then(function () { clearTimeout(t); res(h); })
        .catch(function () { clearTimeout(t); res(null); }); }); }
    (async function findStb() {
      var quick = [ip, "samdex.local"];
      for (var i = 0; i < quick.length; i++) { var f = await probe(quick[i], 600); if (f) { setHost(f); return; } }
      var subs = ["192.168.11.", "192.168.0.", "192.168.1.", "192.168.43.", "192.168.100."];
      var m = ip.match(/^(\d+\.\d+\.\d+\.)/); if (m && subs.indexOf(m[1]) < 0) subs.unshift(m[1]);
      for (var s = 0; s < subs.length; s++) {
        for (var start = 2; start < 255; start += 253) {
          var batch = []; for (var n = start; n < Math.min(start + 253, 255); n++) batch.push(probe(subs[s] + n, 450));
          var rs = await Promise.all(batch); var hit = rs.filter(Boolean)[0];
          if (hit) { setHost(hit); return; }
        }
      }
      var st = document.getElementById("smStatus"); if (st) st.textContent = "STB tidak ketemu, cek WiFi sama";
    })();
    function send(o) {
      fetch("http://" + mouseHost + ":8791/api", { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(o) }).catch(function () {});
    }
    var pad = document.getElementById("smPad"), last = null, last2 = null, moved = 0, t0 = 0;
    pad.addEventListener("touchstart", function (e) { e.preventDefault(); t0 = Date.now(); moved = 0;
      if (e.touches.length == 1) last = [e.touches[0].clientX, e.touches[0].clientY];
      if (e.touches.length == 2) last2 = (e.touches[0].clientY + e.touches[1].clientY) / 2; }, { passive: false });
    pad.addEventListener("touchmove", function (e) { e.preventDefault();
      if (e.touches.length == 1 && last) { var x = e.touches[0].clientX, y = e.touches[0].clientY;
        var dx = Math.round((x - last[0]) * 2.2), dy = Math.round((y - last[1]) * 2.2);
        if (dx || dy) { moved += Math.abs(dx) + Math.abs(dy); send({ t: "move", dx: dx, dy: dy }); last = [x, y]; } }
      if (e.touches.length == 2 && last2 !== null) { var yy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        var d = yy - last2; if (Math.abs(d) > 24) { send({ t: "scroll", d: d > 0 ? 1 : -1 }); last2 = yy; moved += 99; } } }, { passive: false });
    pad.addEventListener("touchend", function (e) { e.preventDefault();
      if (Date.now() - t0 < 300 && moved < 12) send({ t: "click", b: e.changedTouches.length > 1 ? 3 : 1 });
      last = null; last2 = null; }, { passive: false });
    document.getElementById("smClose").onclick = function () { w.remove(); };
    document.getElementById("smL").onclick = function () { send({ t: "click", b: 1 }); };
    document.getElementById("smR").onclick = function () { send({ t: "click", b: 3 }); };
    document.getElementById("smEsc").onclick = function () { send({ t: "key", k: "Escape" }); };
  }

window.openSamdexMousePad = openMousePad;

