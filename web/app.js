// ════════════════════════════════════════════════════════════
// VN Stock Scanner — 3-Column Dashboard
// Single-screen, no scroll, click row → detail panel right
// ════════════════════════════════════════════════════════════

// ──────────── STRATEGIES CONFIG ────────────
const STRATEGIES = {
  pre_breakout: {
    name: 'Pre-Breakout',
    dataDir: './data',
    maxScore: 10,
    criteria: [
      { key: 'c1_atr_squeeze',  name: 'ATR Squeeze',         cat: 'squeeze' },
      { key: 'c2_bb_squeeze',   name: 'Bollinger Squeeze',   cat: 'squeeze' },
      { key: 'c3_near_high20',  name: 'Gần đỉnh 20 phiên',   cat: 'squeeze' },
      { key: 'c4_stealth_accum',name: 'Stealth Accumulation',cat: 'flow' },
      { key: 'c5_vol_surge',    name: 'Volume Surge',        cat: 'flow' },
      { key: 'c6_upper_close',  name: 'Đóng cửa nửa trên',   cat: 'flow' },
      { key: 'c9_pocket_pivot', name: 'Pocket Pivot',        cat: 'flow' },
      { key: 'c7_ma_align',     name: 'MA10 > MA20',         cat: 'trend' },
      { key: 'c8_rsi_zone',     name: 'RSI 50-65',           cat: 'trend' },
      { key: 'c10_no_gap_down', name: 'Không gap down',      cat: 'trend' },
    ],
  },
  golden_cross_long: {
    name: 'Golden Cross dài hạn',
    dataDir: './data/golden_cross_long',
    maxScore: 5,
    criteria: [
      { key: 'gc_recent_cross',    name: 'MA50 vừa cắt lên MA200', cat: 'squeeze' },
      { key: 'gc_price_above_fast',name: 'Giá > MA50',             cat: 'trend' },
      { key: 'gc_ma_stacking',     name: 'MA10 > MA20 > MA50',     cat: 'trend' },
      { key: 'gc_slow_rising',     name: 'MA200 hướng lên',        cat: 'trend' },
      { key: 'gc_volume_confirm',  name: 'Volume xác nhận cross',  cat: 'flow' },
    ],
  },
  golden_cross_short: {
    name: 'Golden Cross ngắn hạn',
    dataDir: './data/golden_cross_short',
    maxScore: 5,
    criteria: [
      { key: 'gc_recent_cross',    name: 'MA10 vừa cắt lên MA20',  cat: 'squeeze' },
      { key: 'gc_price_above_fast',name: 'Giá > MA10',             cat: 'trend' },
      { key: 'gc_ma_stacking',     name: 'MA5 > MA10 > MA20',      cat: 'trend' },
      { key: 'gc_slow_rising',     name: 'MA20 hướng lên',         cat: 'trend' },
      { key: 'gc_volume_confirm',  name: 'Volume xác nhận cross',  cat: 'flow' },
    ],
  },
  ichimoku: {
    name: 'Ichimoku',
    dataDir: './data/ichimoku',
    maxScore: 5,
    criteria: [
      { key: 'ich_tk_bullish',        name: 'Tenkan > Kijun (TK bullish)',  cat: 'trend' },
      // Không cộng điểm (trùng với TK bullish) — giữ làm nhãn chất lượng ⭐
      { key: 'ich_recent_tk_cross',   name: 'TK vừa cắt lên (≤5 phiên)', cat: 'squeeze', noScore: true },
      { key: 'ich_price_above_cloud', name: 'Giá trên Cloud',               cat: 'trend' },
      { key: 'ich_cloud_bullish',     name: 'Cloud bullish (A > B)',        cat: 'trend' },
      { key: 'ich_chikou_free',       name: 'Chikou thoát kháng cự',        cat: 'flow' },
      { key: 'ich_future_cloud_bullish', name: 'Mây tương lai bullish (+26)', cat: 'trend' },
    ],
  },
  ma7_25: {
    name: 'MA7 × MA25',
    dataDir: './data/ma7_25',
    // KHÔNG chấm điểm: mỗi mã mang ĐÚNG MỘT tín hiệu trong 5 loại, chọn theo
    // thứ tự ưu tiên ở backend. Vì vậy không có maxScore và không có criteria —
    // bảng dùng mẫu hàng riêng, giống tab Tổng hợp.
    signalBased: true,
    maxScore: null,
    criteria: [],
  },
  combined: {
    name: 'Tổng hợp',
    dataDir: null,                 // multi-source; merged client-side
    maxScore: 4,                   // up to 4 strategies passed
    isCombined: true,
    sources: ['pre_breakout', 'golden_cross_long', 'golden_cross_short', 'ichimoku'],
    criteria: [],                  // built dynamically per source
  },
  today: {
    name: 'Hôm nay',
    dataDir: null,
    isToday: true,
    sources: ['pre_breakout', 'golden_cross_long', 'golden_cross_short', 'ichimoku'],
    criteria: [],
  },
  analyzer: {
    name: 'Phân tích mã',
    dataDir: null,
    isAnalyzer: true,
    sources: ['pre_breakout', 'golden_cross_long', 'golden_cross_short', 'ichimoku'],
    criteria: [],
  },
};

// Short codes for strategy badges
const STRATEGY_BADGES = {
  pre_breakout:       { code: 'PB',  label: 'Pre-Breakout',  hint: 'Tín hiệu sắp break giá' },
  golden_cross_long:  { code: 'GCL', label: 'GC dài hạn',    hint: 'Golden Cross MA50×MA200' },
  golden_cross_short: { code: 'GCS', label: 'GC ngắn hạn',   hint: 'Golden Cross MA10×MA20' },
  ichimoku:           { code: 'ICH', label: 'Ichimoku',      hint: 'Tenkan/Kijun + Cloud' },
};

// Exchange override map — fixes vnstock listing bugs where ticker is reported
// on wrong exchange (e.g. DVN appears as HOSE but actually trades on UPCOM).
// This is a frontend safety net; the backend also corrects via top_liquid.py.
// Source: VN stock listing as of 2026, ticker → correct exchange.
const EXCHANGE_OVERRIDES = {
  // UPCOM tickers commonly misreported
  'DVN': 'UPCOM',
  'ACV': 'UPCOM', 'BSR': 'UPCOM', 'VEA': 'UPCOM', 'VGI': 'UPCOM',
  'OIL': 'UPCOM', 'QNS': 'UPCOM', 'VTP': 'UPCOM', 'MCH': 'UPCOM',
  'MSR': 'UPCOM', 'SIP': 'UPCOM', 'VGT': 'UPCOM', 'LTG': 'UPCOM',
  'FOX': 'UPCOM', 'MFS': 'UPCOM', 'BVB': 'UPCOM', 'AAS': 'UPCOM',
  'VAB': 'UPCOM', 'SBS': 'UPCOM', 'NAB': 'UPCOM',
};

function correctExchange(ticker, originalExchange) {
  return EXCHANGE_OVERRIDES[ticker] || originalExchange;
}

let activeStrategy = 'pre_breakout';
function currentConfig()   { return STRATEGIES[activeStrategy]; }
function currentCriteria() { return currentConfig().criteria; }
function currentMaxScore() { return currentConfig().maxScore; }
function currentDataDir()  { return currentConfig().dataDir; }

// ──────────── Thống kê: khoá thiếu phải hiện "—", không được hiện 0 ────────
//
// `|| 0` cũ biến khoá VẮNG thành một con số trông hợp lệ. Dashboard hiện
// "0 mã quét" cạnh 105 tín hiệu — một điều kiện báo động mà không ai thấy vô
// lý, vì 0 là một con số và con số thì trông như dữ liệu. Nếu chỗ đó hiện "—"
// thì lỗi đọc sai tên khoá (`universe_size` vs `total_scanned`) đã lộ ngay ngày
// đầu thay vì sống nhiều tháng.
//
// Số không phải là "không biết".
const STAT_UNKNOWN = '—';

function statNumber(v) {
  if (v === null || v === undefined) return STAT_UNKNOWN;
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString() : STAT_UNKNOWN;
}

// ──────────── Ghi nho lua chon cua nguoi dung ────────────
//
// localStorage co the NEM LOI, khong phai chi tra ve null: che do rieng tu cua
// mot so trinh duyet, hoac nguoi dung chan site data, thi chinh viec CHAM vao
// localStorage da throw. Nen moi lan doc/ghi deu boc try/catch, va trang phai
// chay dung khi khong co gia tri nao — moi ham doc deu co fallback.
//
// Tien to "vnss:" de khoa cua trang nay khong lan voi thu khac tren cung origin.
const PREF_PREFIX = 'vnss:';

function prefGet(key, fallback = null) {
  try {
    const v = localStorage.getItem(PREF_PREFIX + key);
    return v === null ? fallback : v;
  } catch {
    return fallback;
  }
}

function prefSet(key, value) {
  try {
    if (value === null || value === undefined) localStorage.removeItem(PREF_PREFIX + key);
    else localStorage.setItem(PREF_PREFIX + key, String(value));
  } catch {
    /* Khong ghi duoc thi thoi. Khong bao loi: nguoi dung khong lam gi sai, va
       mat mot lua chon khong dang lam gian doan viec ho dang lam. */
  }
}

const state = {
  raw: [],
  filtered: [],
  currentDate: null,
  latestDate: null,
  availableDates: [],
  selectedTicker: null,
  // FIX (2026-05-26): metadata về lần chạy gần nhất của workflow (intraday vs EOD).
  // Đọc từ JSON metadata fields: run_type, run_time_ict, run_date_ict.
  // Dùng để hiển thị badge "INTRADAY 12:00" / "EOD 17:00" cho user biết độ tươi data.
  runMetadata: { runType: null, runTimeIct: null, runDateIct: null },
  // Bối cảnh thị trường từ metadata.market_context — dùng làm CỔNG cho tỷ trọng
  // khuyến nghị, không cộng vào điểm số (xem buildRecommendation).
  marketContext: null,
  sort: { column: null, direction: null },
  filters: { exchange: '', rating: '', search: '', volMin: null, volMax: null, ich_special: '' },
  // ─── Combined mode ───
  combined: {
    enabledStrategies: { pre_breakout: true, golden_cross_long: true, golden_cross_short: true, ichimoku: true },
    logic: 'AND',                  // 'AND' or 'OR'
    sourceData: {},                // strategy → { signals, metadata }
  },
  // ─── Analyzer mode ───
  analyzer: {
    ticker: null,                  // currently analyzed ticker
    sourceData: {},                // shared with combined when both loaded
    universe: [],                  // list of all known tickers (for suggestions)
  },
  // ─── Man Chi tiet ma (§11.1) ───
  // Ba nguon nap NGAM va chi MOT lan, khi nguoi doc mo mot ma. Bang scan
  // khong can chung, nen nap san se lam cham man dau vi khong ly do.
  // `null` = chua nap, `{}`/`[]` = da nap nhung khong co du lieu — hai
  // trang thai khac nhau, gop lai se nap lai vo han khi tep rong.
  // `qualityPrev` dung `undefined` lam 'chua nap' vi `null` o day co nghia
  // rieng: da tim va KHONG co ban cham nao truoc do.
  detail: { ohlc: null, quality: null, valuation: null, health: null, qualityPrev: undefined },
};

// ──────────── Init ────────────
window.addEventListener('DOMContentLoaded', async () => {
  // Doc dia chi TRUOC syncNav(): syncNav ghi lai hash theo muc dang mo, nen
  // goi no truoc thi '#ma' bi xoa ngay khi trang vua nap va lien ket tu
  // Watchlist mo nham vao Scan.
  const tuHash = HASH_VIEW[location.hash];
  startClock();
  bindMainNav();
  if (!tuHash) syncNav(activeStrategy);
  bindStrategyTabs();
  bindFilters();
  bindSort();
  bindKeyboard();
  bindHelp();
  bindCollapseFilters();
  bindDetailClose();
  bindMobileDrawers();
  bindAnalyzerEvents();

  // Khoi phuc tab da chon. switchStrategy() tu nap du lieu cua tab do (nhanh
  // cuoi cua no goi loadCombinedData hoac loadLatestFirst+loadDateIndex), nen
  // KHONG goi loadLatestFirst truoc — se nap hai lan roi vut mot.
  //
  // Gia tri khong hop le (tab da doi ten, localStorage bi sua tay) khong lot
  // qua duoc `STRATEGIES[saved]`, va ban than switchStrategy cung co cua chan
  // `if (!STRATEGIES[strategy]) return`. Ca hai truong hop deu roi ve nhanh
  // duoi — tab mac dinh pre_breakout — chu khong bao gio de trang trang.
  //
  // Cua chan 'analyzer' o day la LOP PHONG THU cho ban ghi cu — tu commit sau,
  // switchStrategy khong ghi khoa nay khi vao tab phan tich nua, nen gia tri
  // 'analyzer' chi con co the den tu localStorage luu truoc do (hoac sua tay).
  // Mo len thay man phan tich rong la trang trang ve mat cam nhan — khong bang,
  // khong tin hieu, chi mot o tim kiem. 'combined' thi giu: van la bang day du.
  // Nhat ky tin hieu: nap MOT LAN, dung chung cho ca bon chien luoc. Khong
  // `await` chan duong nap bang — bang phai hien ngay, cot GIU dien sau.
  loadStreaks().then(() => { if (state.raw?.length) render(); });

  // Lien ket tu trang khac (Watchlist, Dinh gia) mo thang muc Hom nay / Ma.
  if (tuHash) {
    await switchStrategy(tuHash);
    // Nhanh nay khong di qua render() nen do tuoi du lieu tren topbar dung
    // o "Dang tai…" mai. Goi thang: switchStrategy da nap du lieu cac chien
    // luoc va ghi state.runMetadata.
    updateDataFreshness();
    return;
  }

  const savedStrategy = prefGet('strategy');
  if (savedStrategy && savedStrategy !== 'analyzer'
      && savedStrategy !== activeStrategy && STRATEGIES[savedStrategy]) {
    await switchStrategy(savedStrategy);
  } else {
    await loadLatestFirst();
    await loadDateIndex();
    renderDateOptions();
  }
});

// ──────────── Dieu huong chinh: bon muc (bo cuc v3, 10/12/2026) ────────────
//
// Hom nay, Scan, Watchlist, Ma. Chien luoc khong con la muc dieu huong ma la
// chip loc trong Scan (`.strategy-tabs`). Ben trong van dung MOT bien trang
// thai `activeStrategy` va MOT ham `switchStrategy` — muc dieu huong chi la
// cach nhin len bien do, khong phai trang thai thu hai.
//   'today'    -> Hom nay
//   'analyzer' -> Ma
//   con lai    -> Scan (chien luoc dang chon)
// Watchlist la trang rieng (`watchlist/index.html`), nen muc do la lien ket.
const HASH_VIEW = { '#hom-nay': 'today', '#ma': 'analyzer' };

function viewOf(strategy) {
  if (strategy === 'today') return 'today';
  if (strategy === 'analyzer') return 'ma';
  return 'scan';
}

/** Chien luoc Scan gan nhat: khoa 'strategy' khong bao gio ghi today/analyzer. */
function lastScanStrategy() {
  const s = prefGet('strategy');
  return s && STRATEGIES[s] && s !== 'analyzer' && s !== 'today' ? s : 'pre_breakout';
}

function syncNav(strategy) {
  const view = viewOf(strategy);
  // CSS doc `body[data-view]` de an chip chien luoc, boi canh thi truong va
  // thanh Bo loc o Hom nay va Ma — o do khong co gi de loc.
  document.body.dataset.view = view;
  document.querySelectorAll('.main-nav [data-view]').forEach(b => {
    const on = b.dataset.view === view;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  // Dia chi phan anh muc dang mo, de tai lai trang hoac chia se lien ket van
  // dung cho. replaceState chu khong pushState: nut Quay lai cua trinh duyet
  // khong nen di qua tung lan doi muc.
  const hash = view === 'today' ? '#hom-nay' : view === 'ma' ? '#ma' : '';
  if (location.hash !== hash) {
    history.replaceState(null, '', location.pathname + location.search + hash);
  }
}

// Lien ket noi bo co hash (vd bam lai "#hom-nay" khi dang o trang nay) khong
// nap lai trang nen DOMContentLoaded khong chay lai.
window.addEventListener('hashchange', () => {
  const dich = HASH_VIEW[location.hash];
  if (dich && dich !== activeStrategy) switchStrategy(dich);
});

function bindMainNav() {
  document.querySelectorAll('.main-nav button[data-view]').forEach(b => {
    b.addEventListener('click', () => {
      const v = b.dataset.view;
      const dich = v === 'today' ? 'today' : v === 'ma' ? 'analyzer' : lastScanStrategy();
      if (dich !== activeStrategy) switchStrategy(dich);
    });
  });
}

// ──────────── Mobile drawer handling ────────────
function bindMobileDrawers() {
  const filterBtn = document.getElementById('mobile-filter-btn');
  const filterCol = document.getElementById('col-filters');
  const detailCol = document.getElementById('col-detail');
  const backdrop  = document.getElementById('mobile-backdrop');

  if (!filterBtn || !backdrop) return;

  const closeDrawers = () => {
    filterCol?.classList.remove('mobile-open');
    detailCol?.classList.remove('mobile-open');
    backdrop.classList.remove('show');
  };

  filterBtn.addEventListener('click', () => {
    filterCol.classList.add('mobile-open');
    backdrop.classList.add('show');
  });

  backdrop.addEventListener('click', closeDrawers);

  // Click mot hang -> mo drawer chi tiet. O MOI be rong, khong chi mobile.
  //
  // Truoc day co cong `matchMedia('(max-width: 768px)')` o day. Bo di la thay
  // doi BAT BUOC cho bo cuc moi: panel chi tiet khong con la track grid, nen
  // tren desktop no chi hien khi co .mobile-open. Giu cong lai thi panel bien
  // mat han o desktop ma khong co gi thay the.
  document.addEventListener('detail-opened', () => {
    detailCol.classList.add('mobile-open');
    backdrop.classList.add('show');
  });
}

// ──────────── Clock & Market State ────────────
function startClock() {
  const tick = () => {
    const now = new Date();
    const hhmm = now.toLocaleTimeString('en-GB', {
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      timeZone: 'Asia/Ho_Chi_Minh',
    });
    // M1 (13/10/2026): topbar scanner khong con dong ho — dien thoai va
    // he dieu hanh nao cung co san mot cai, con "thi truong dang mo hay
    // dong" thi khong. Cung ly le da ghi o `@media (max-width: 420px)`
    // trong styles.css tu truoc, nay ap cho moi be rong.
    //
    // `hhmm` VAN duoc tinh: phan trang thai thi truong ngay duoi dung
    // gio ICT. Dung `?.` vi `web/valuation/index.html` CON co #clock —
    // trang do khong nap app.js, nhung de nhu vay thi mot lan nap cheo
    // cung khong nem.
    document.getElementById('clock')?.replaceChildren(
      document.createTextNode(hhmm + ' ICT'));

    // Market state: 9:00-15:00 ICT Mon-Fri
    const vnTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
    const day = vnTime.getDay();
    const hr  = vnTime.getHours();
    const min = vnTime.getMinutes();
    const totalMin = hr * 60 + min;
    const isWeekday = day >= 1 && day <= 5;
    const isOpen = isWeekday && totalMin >= 9*60 && totalMin < 15*60;
    const stateEl = document.querySelector('.market-state');
    if (isOpen) {
      stateEl.classList.add('open');
      document.getElementById('market-text').textContent = 'Đang giao dịch';
    } else {
      stateEl.classList.remove('open');
      document.getElementById('market-text').textContent = 'Ngoài giờ';
    }
  };
  tick();
  setInterval(tick, 1000);
}

/**
 * Thay chỉ báo "LIVE" bằng ĐỘ TƯƠI THẬT của dữ liệu.
 *
 * Vì sao: header có chấm xanh "LIVE" + đồng hồ chạy từng giây, trong khi dữ
 * liệu chỉ cập nhật 2 lần/ngày. Người dùng mới sẽ hiểu là realtime. Đây cùng
 * một họ lỗi với bug banner demo: giao diện hứa nhiều hơn dữ liệu thực có.
 * Với sản phẩm tài chính, đó không phải chuyện thẩm mỹ.
 */
function updateDataFreshness() {
  const dot = document.getElementById('live-dot');
  const text = document.getElementById('live-text');
  if (!text) return;

  // Doc state.runMetadata, KHONG doc thang metadata cua mot nguon.
  // O che do Tong hop co 4 nguon; vong lap o loadCombinedData chon nguon co
  // run_time_ict MOI NHAT roi gan vao state.runMetadata. Doc thang tung nguon
  // se hien nguon CUOI CUNG trong vong lap, khong phai nguon moi nhat.
  const meta = state.runMetadata || {};

  // Doc run_time_ict / run_date_ict, KHONG doc generated_at.
  //
  // generated_at la `datetime.now().isoformat()` cua runner — gio UTC. Cho nay
  // in ra "EOD 29/08 03:28" trong khi #run-badge ngay ben duoi in "EOD 10:28"
  // tu run_time_ict. CUNG MOT SU KIEN, hai con so lech 7 tieng, hien cung luc
  // tren mot man hinh. Nguoi doc khong co cach nao biet cai nao dung.
  // run_time_ict la mui gio nguoi dung dang song, nen no la cai dung.
  const hhmm = meta.runTimeIct;
  const ymd  = meta.runDateIct;
  const runType = meta.runType;

  if (!hhmm || !ymd) {
    // Thieu thi noi KHONG BIET, KHONG quay ve generated_at: mot con so sai mui
    // gio con te hon mot dau gach. Cung nguyen tac voi statNumber().
    text.textContent = STAT_UNKNOWN;
    text.title = 'Khong ro thoi diem ghi du lieu';
    if (dot) dot.className = 'live-dot stale';
    return;
  }

  const [y, mo, da] = ymd.split('-');
  const label = runType === 'intraday' ? 'Giữa phiên' : 'Cuối phiên';
  text.textContent = `${label} ${da}/${mo} ${hhmm}`;

  // Tooltip phan biet intraday/eod — chuyen tu renderRunBadge (da go). Do la
  // phan duy nhat cua badge noi dieu ma nhan van ban khong noi duoc.
  // Ban cu ghi "Lan update tiep theo: 17:00 ICT" — SAI tu khi doi cron; lich
  // that la 12:05 ICT (intraday) va 23:05 ICT (EOD), xem daily-scan.yml:34-35.
  text.title = runType === 'intraday'
    ? `Ghi lúc ${hhmm} ICT ngày ${da}/${mo}/${y} (giữa phiên). Giá khớp tại thời `
      + `điểm quét — chưa phải giá đóng cửa. Ca EOD chạy 23:05 ICT.`
    : `Ghi lúc ${hhmm} ICT ngày ${da}/${mo}/${y} (sau đóng cửa). Đây là giá đóng `
      + `cửa chính thức của phiên. Không phải realtime.`;

  if (dot) {
    // Tuoi du lieu dung chinh moc ICT do, dung lai gio UTC.
    // > 30 gio nghia la da lo it nhat mot phien.
    const wroteAt = new Date(`${ymd}T${hhmm}:00+07:00`);
    const ageHours = (Date.now() - wroteAt.getTime()) / 3600000;
    dot.className = 'live-dot' + (Number.isFinite(ageHours) && ageHours > 30 ? ' stale' : '');
  }
}

// ──────────── Strategy tabs ────────────

/**
 * Bat/tat tin hieu mep cua dai tab cuon ngang (muc 4 cua
 * docs/mobile-layout-out-of-scope.md).
 *
 * O 375px dai tab an DUNG MOT NUA so tab (scrollWidth 718 / clientWidth 359,
 * do 15/10/2026) ma khong co dau hieu nao. Hai lop duoi day bat mo dan o mep
 * con noi dung; CSS lo phan ve.
 *
 * Tinh theo `scrollLeft` that chu khong to co dinh mot ben: lam mo ben phai
 * khi da cuon het la NOI DOI, va mot tin hieu sai con te hon khong co tin
 * hieu. Bien 1px de khoi nhay lop vi so le lam tron cua be rong phan doi.
 */
function capNhatVienCuon() {
  const t = document.querySelector('.strategy-tabs');
  if (!t) return;
  const max = t.scrollWidth - t.clientWidth;
  // KHONG can co them dieu kien "co cuon duoc khong". Trinh duyet KEP
  // `scrollLeft` trong [0, max], nen khi max = 0 thi scrollLeft = 0 va ca hai
  // bieu thuc duoi day deu false (`0 > 1` sai, `0 < -1` sai). Ban dau toi co
  // mot bien `co = max > 1` cho ro y, nhung pha thu cho thay bo no di thi
  // KHONG phep kiem nao do — vi no khong bao gio doi ket qua. Giu lai la giu
  // mot dong khong the kiem duoc.
  t.classList.toggle('co-cuon-trai', t.scrollLeft > 1);
  t.classList.toggle('co-cuon-phai', t.scrollLeft < max - 1);
}

function bindStrategyTabs() {
  document.querySelectorAll('.strat-tab').forEach(tab => {
    tab.addEventListener('click', async () => {
      const strategy = tab.dataset.strategy;
      if (strategy === activeStrategy) return;
      await switchStrategy(strategy);
    });
  });

  const dai = document.querySelector('.strategy-tabs');
  if (dai) {
    // `passive`: trinh xu ly chi doc va doi lop, khong goi preventDefault —
    // noi ro de trinh duyet khong phai cho truoc khi cuon.
    dai.addEventListener('scroll', capNhatVienCuon, { passive: true });

    // BA nguon lam `scrollWidth`/`clientWidth` doi, va `scroll` chi phu MOT.
    // Thieu hai cai duoi thi lop bi CU: con bat trong khi khong con tran.
    //
    // Loi that da xay ra: cong `kiem` cua PR #96 do o khung bp-767 bao
    // `max=0 phai=true`. Luc nap trang, phong du phong rong hon Inter ~10%
    // nen dai tab TRAN -> bat lop; Inter nap xong, chu hep lai, HET tran —
    // nhung khong `resize` cung khong `scroll` nao no, nen lop o lai.
    // O 767px dai tab vua dung sat nguong tran nen no lo ra o day truoc.
    //
    // Tai hien duoc khong phu thuoc font: nap o 600px (tran, max=134, lop
    // bat), roi thu nho `.strat-tab` bang mot the <style> — `max` ve 0 ma lop
    // van bat.
    //
    //   1. ResizeObserver tren CHINH dai tab: bat moi thay doi hop cua no,
    //      ke ca do cua so doi — nen no thay luon `window.resize`.
    //   2. `document.fonts.ready`: font nap xong lam BE RONG NOI DUNG doi
    //      trong khi hop cua dai tab (flex-basis: 100%) KHONG doi, nen
    //      ResizeObserver co the khong no. Day la ca da gay loi that.
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(capNhatVienCuon);
      ro.observe(dai);
      // PHAI quan sat CA TUNG TAB, khong chi dai tab. Hop cua dai tab khong
      // doi khi noi dung hep lai: be rong bi `flex-basis: 100%` ghim, va
      // chieu cao bi `min-height: 44px` cua `@media (pointer: coarse)` ghim.
      // Do that o 402px cam ung: chu tu 13px xuong 6px, `max` tu 310 ve 0, ma
      // chieu cao dai tab GIU NGUYEN 50px — nen ResizeObserver chi quan sat
      // dai tab KHONG NO mot lan nao.
      //
      // Ban dau toi chi quan sat dai tab va thu o 600px khong-cam-ung thi
      // thay dat — vi o do khong co `min-height: 44px` nen chieu cao doi
      // duoc. Xanh nho dung khung do la xanh gia.
      dai.querySelectorAll('.strat-tab').forEach(t => ro.observe(t));
    } else {
      window.addEventListener('resize', capNhatVienCuon);
    }
    // `.catch`: `fonts.ready` khong bao gio reject theo dac ta, nhung neu
    // mot trinh duyet cu khong co `document.fonts` thi dung de no nem len.
    try {
      document.fonts?.ready.then(capNhatVienCuon).catch(() => {});
    } catch { /* khong co FontFaceSet: da co ResizeObserver lo phan con lai */ }
  }
  // Goi lan dau. O trinh duyet CO ResizeObserver dong nay la DU — `observe()`
  // tu phat mot lan quan sat ngay khi goi. Pha thu bang cach xoa no thi KHONG
  // phep kiem nao do, dung vi ly do do.
  //
  // Nhung no GANH VIEC o nhanh `else` (khong co ResizeObserver): o do chi co
  // `window.resize`, nen thieu dong nay thi lop khong bao gio duoc dat luc
  // nap trang. Bo do chay Chromium nen khong bao gio di qua nhanh ay — giu
  // lai la giu mot dong duoc bien minh boi duong ma bo do khong cham toi,
  // chu khong phai mot dong vo nghia.
  capNhatVienCuon();
}

async function switchStrategy(strategy) {
  if (!STRATEGIES[strategy]) return;
  activeStrategy = strategy;
  syncNav(strategy);
  // KHONG ghi khi la tab phan tich: giu nguyen khoa cu.
  //
  // Nguoi ta ghe tab do de TRA MOT MA roi di. Lua chon tab that cua ho la cai
  // TRUOC DO — ghi de len no bang mot lan ghe qua la lam mat dung cai minh
  // dang co gang nho. Chan o cho GHI chu khong phai o cho doc, vi chi o day
  // moi biet lua chon truoc do la gi de ma giu.
  if (strategy !== 'analyzer' && strategy !== 'today') prefSet('strategy', strategy);
  document.querySelectorAll('.strat-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.strategy === strategy);
  });
  // Tab 'active' co the rong hon tab thuong, nen be rong phan doi doi theo —
  // tinh lai tin hieu mep, neu khong no se lech sau moi lan doi tab.
  capNhatVienCuon();
  state.sort = { column: null, direction: null };
  state.selectedTicker = null;
  state.filters.ich_special = '';
  closeDetail();
  updateSortIndicators();

  const dashboard = document.getElementById('dashboard');
  const analyzerView = document.getElementById('analyzer-view');
  const todayView = document.getElementById('today-view');
  if (todayView) todayView.style.display = strategy === 'today' ? '' : 'none';

  // GỘP HAI Ô TÌM KIẾM: trước đây ô tìm của Analyzer luôn nằm trên topbar,
  // cạnh ô "Tìm mã" trong sidebar — hai ô trông giống nhau nhưng hành vi khác
  // hẳn (một cái mở phân tích chi tiết, một cái lọc bảng), người dùng không
  // biết dùng cái nào. Nay ô Analyzer chỉ xuất hiện đúng lúc nó có tác dụng.
  //
  // M1 (13/10/2026): không còn phải tự bật/tắt ô này. Nó đã nằm TRONG
  // `#analyzer-view`, và khối đó được ẩn/hiện ngay bên dưới — một nguồn sự
  // thật thay vì hai. Nhân đó mất luôn cái bẫy `[hidden]`: `display: flex`
  // của tác giả đè lên `[hidden] { display: none }` của trình duyệt, nên ô
  // nhập từng HIỆN Ở MỌI TAB dù `el.hidden === true` (xác nhận trên Safari
  // iPhone 16 Pro thật).

  if (strategy === 'today') {
    dashboard.classList.add('analyzer-mode');   // cung kieu chiem tron be ngang
    if (analyzerView) analyzerView.style.display = 'none';
    await renderToday();
    return;
  }

  // Toggle layout mode
  if (strategy === 'analyzer') {
    dashboard.classList.add('analyzer-mode');
    if (analyzerView) analyzerView.style.display = '';
    // Load source data for analyzer (reuse if combined was loaded)
    if (Object.keys(state.combined.sourceData).length === 0) {
      await loadCombinedData(true);   // silent load (don't render combined table)
    }
    state.analyzer.sourceData = state.combined.sourceData;
    buildUniverseFromSourceData();
    // Focus search input
    setTimeout(() => document.getElementById('analyzer-search')?.focus(), 100);
    // Render last analyzed ticker, or empty
    if (state.analyzer.ticker) {
      analyzeTicker(state.analyzer.ticker);
    } else {
      showAnalyzerEmpty();
    }
    return;
  }
  // Leaving analyzer / today
  dashboard.classList.remove('analyzer-mode');
  if (analyzerView) analyzerView.style.display = 'none';

  // Show ichimoku-specific filter only on Ichimoku tab
  const ichFilter = document.getElementById('fg-ichimoku');
  if (ichFilter) {
    ichFilter.style.display = strategy === 'ichimoku' ? '' : 'none';
    ichFilter.querySelectorAll('.chip').forEach((c, i) => c.classList.toggle('active', i === 0));
  }

  // Show combined filter only on Combined tab
  const combFilter = document.getElementById('fg-combined');
  if (combFilter) {
    combFilter.style.display = strategy === 'combined' ? '' : 'none';
  }

  if (strategy === 'combined') {
    await loadCombinedData();
  } else {
    await loadLatestFirst();
    await loadDateIndex();
    renderDateOptions();
  }
}

// ──────────── COMBINED MODE: Load all 4 strategies & merge ────────────
async function loadCombinedData(silent = false) {
  const sources = STRATEGIES.combined.sources;
  state.combined.sourceData = {};

  // Load all source latest.json in parallel
  const loadOne = async (key) => {
    try {
      const dir = STRATEGIES[key].dataDir;
      const r = await fetch(`${dir}/latest.json?_=${Date.now()}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      return { key, signals: applyExchangeOverrides(d.signals || []), metadata: d.metadata || {} };
    } catch (e) {
      console.warn(`Combined: failed to load ${key}:`, e.message);
      return { key, signals: [], metadata: {} };
    }
  };

  const results = await Promise.all(sources.map(loadOne));

  // Index signals by ticker per strategy
  const byTicker = {};      // ticker -> { strategies: Set, data: best signal record }
  // null chứ không phải 0: chưa file nào khai `total_scanned` thì đó là KHÔNG
  // BIẾT, khác hẳn với đã biết và bằng 0.
  let universeSize = null;   // = metadata.total_scanned, tên khoá backend thực ghi
  let demoFlag = false;
  let scanDate = null;
  let baseMeta = null;

  for (const { key, signals, metadata } of results) {
    state.combined.sourceData[key] = { signals, metadata };
    if (metadata.total_scanned && metadata.total_scanned > universeSize) universeSize = metadata.total_scanned;
    if (metadata.demo) demoFlag = true;
    if (metadata.session_date) scanDate = metadata.session_date;
    // Dieu kien nen giong nhau o ca 4 nguon (cung mot lan chay run_daily);
    // lay nguon dau tien co ghi.
    if (!baseMeta && metadata.base_conditions) baseMeta = metadata;
    if (metadata.market_context && metadata.market_context.available) {
      state.marketContext = metadata.market_context;
      renderMarketContext(metadata.market_context, metadata.intraday);
    }
    // Update count in filter UI
    const cntEl = document.getElementById(`cnt-${key}`);
    if (cntEl) cntEl.textContent = signals.length;

    for (const s of signals) {
      if (!byTicker[s.ticker]) {
        byTicker[s.ticker] = {
          ticker: s.ticker,
          strategies: new Set(),
          perStrategyScore: {},
          best: s,         // pick first; will replace with highest-scoring later
        };
      }
      byTicker[s.ticker].strategies.add(key);
      byTicker[s.ticker].perStrategyScore[key] = s.total_score;
      // Keep the signal from the strategy with highest score (for displaying base data)
      if (s.total_score > (byTicker[s.ticker].best.total_score || 0)) {
        byTicker[s.ticker].best = s;
      }
    }
  }

  // FIX (2026-05-26): pick run metadata từ nguồn có run_time_ict mới nhất.
  // 4 strategy bình thường chạy cùng workflow → metadata giống nhau, nhưng phòng
  // trường hợp 1 nguồn fail và còn data cũ → ưu tiên nguồn có timestamp mới hơn.
  let bestRunMeta = { runType: null, runTimeIct: null, runDateIct: null };
  for (const { metadata } of results) {
    const m = extractRunMetadata({ metadata });
    if (!m.runDateIct) continue;
    const isNewer = !bestRunMeta.runDateIct
      || m.runDateIct > bestRunMeta.runDateIct
      || (m.runDateIct === bestRunMeta.runDateIct && (m.runTimeIct || '') > (bestRunMeta.runTimeIct || ''));
    if (isNewer) bestRunMeta = m;
  }
  state.runMetadata = bestRunMeta;

  // Flatten: each ticker becomes a "combined signal"
  // Ban do ma -> cac chien luoc khop, dung cho MOI tab (khong chi Tong hop):
  // blueprint v3 muc 7.3 yeu cau liet ke TAT CA chien luoc khop cua tung ma.
  state.strategyMap = Object.fromEntries(
    Object.entries(byTicker).map(([t, e]) => [t, Array.from(e.strategies)]));

  state.raw = Object.values(byTicker).map(entry => ({
    ...entry.best,
    _strategies: Array.from(entry.strategies),
    _perStrategyScore: entry.perStrategyScore,
    _passCount: entry.strategies.size,
  }));

  // Update metadata
  state.currentDate = scanDate;
  state.latestDate = scanDate;
  if (!silent) {
    document.getElementById('stat-scanned').textContent = statNumber(universeSize);
    const demoBanner = document.getElementById('demo-banner');
    // `has-banner` da bo: .dashboard dung flex: 1 nen no tu co lai khi banner
    // chiem cho, khong con hang 33px nao de bat/tat.
    demoBanner.style.display = demoFlag ? 'block' : 'none';
    renderBaseConditions(baseMeta);
    render();
  }
}

// Helper: apply EXCHANGE_OVERRIDES to a list of signals (mutates exchange field)
function applyExchangeOverrides(signals) {
  if (!Array.isArray(signals)) return signals;
  for (const s of signals) {
    if (s && s.ticker && EXCHANGE_OVERRIDES[s.ticker]) {
      const corrected = EXCHANGE_OVERRIDES[s.ticker];
      if (s.exchange !== corrected) {
        s.exchange = corrected;
      }
    }
  }
  return signals;
}

// ──────────── Load data ────────────

// FIX (2026-05-26): trích run metadata (intraday vs EOD) từ JSON.
// Workflow tag JSON với 3 fields: run_type, run_time_ict, run_date_ict.
// Data cũ (chưa có tag) → trả null cho các field → badge không hiển thị.
function extractRunMetadata(data) {
  const m = data?.metadata || {};
  // KHONG goi updateDataFreshness o day: ham nay chay trong VONG LAP o che do
  // Tong hop (mot lan moi nguon), nen goi tu day se hien nguon cuoi cung. Chi
  // bao do tuoi duoc cap nhat mot lan trong render(), doc state.runMetadata.
  return {
    runType: m.run_type || null,          // 'intraday' | 'eod' | null
    runTimeIct: m.run_time_ict || null,    // 'HH:MM' | null
    runDateIct: m.run_date_ict || null,    // 'YYYY-MM-DD' | null
  };
}

async function loadLatestFirst() {
  try {
    const url = `${currentDataDir()}/latest.json?_=${Date.now()}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const data = await r.json();
    state.raw = applyExchangeOverrides(data.signals || []);
    state.currentDate = data.metadata?.session_date || null;
    state.latestDate = state.currentDate;
    state.runMetadata = extractRunMetadata(data);

    document.getElementById('stat-scanned').textContent =
      statNumber(data.metadata?.total_scanned);
    const demoBanner = document.getElementById('demo-banner');
    // Xem ghi chu ve `has-banner` o loadCombinedData.
    demoBanner.style.display = data.metadata?.demo ? 'block' : 'none';
    renderBaseConditions(data.metadata);

    render();
    // O chon ngay phai chi dung phien vua nap. Chi goi khi danh sach ngay DA co:
    // luc khoi dong ham nay chay TRUOC loadDateIndex, goi som se ve mot danh
    // sach mot muc roi bi ve lai ngay sau do.
    if (state.availableDates?.length) renderDateOptions();
    // Ban do chien luoc nap ngam roi ve lai bang: cot MA hien du nhan khop (§7.3)
    ensureStrategyMap().then(render);
  } catch (e) {
    console.error('Load latest failed:', e);
    document.getElementById('signal-rows').innerHTML =
      `<tr><td colspan="18" class="empty error-state">
         <div class="error-title">Không tải được dữ liệu</div>
         <div class="error-detail">${escapeAttr(e.message)}</div>
         <div class="error-detail">${navigator.onLine ? 'Máy chủ dữ liệu có thể đang bận.' : 'Thiết bị đang offline.'}</div>
         <button class="btn-ghost" onclick="location.reload()">↻ Thử lại</button>
       </td></tr>`;
  }
}

/**
 * Nhat ky tin hieu (web/data/streaks/latest.json).
 *
 * Nap MOT LAN va dung cho ca bon chien luoc. Hong thi de rong — cot GIU hien
 * "—" con bang van chay binh thuong.
 */
async function loadStreaks() {
  try {
    const r = await fetch(`./data/streaks/latest.json?_=${Date.now()}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    state.streaks = await r.json();
  } catch (e) {
    console.warn('Khong nap duoc nhat ky tin hieu:', e.message);
    state.streaks = null;
  }
}

/**
 * Chuoi phien cua mot ma, HOAC null khi khong noi duoc.
 *
 * Tra null (khong phai 0) khi dang xem phien CU: nhat ky dung cho phien moi
 * nhat, nen gan so cua hom nay cho mot phien thang truoc la noi sai.
 */
function streakOf(s) {
  const st = state.streaks?.strategies;
  if (!st) return null;

  // So voi phien MA NHAT KY THAT SU PHU, chu khong phai `state.latestDate`.
  //
  // Ban truoc so voi latestDate va THUA CUOC DUA NAP: `loadDateIndex` chay sau
  // va ghi de latestDate, nen bang da ve xong tu truoc do voi guard chua kip
  // dung. Ket qua: chuoi phien cua 25/09 hien len tren phien 28/09 — dung dieu
  // guard nay sinh ra de chan. Nhat ky biet ro no phu toi phien nao; hoi no.
  const covers = state.streaks?.sessions || {};
  const keys0 = activeStrategy === 'combined' ? Object.keys(st) : [activeStrategy];
  const newest = keys0.map(k => (covers[k] || []).at(-1)).filter(Boolean).sort().at(-1);
  if (!newest || (state.currentDate && state.currentDate !== newest)) return null;
  const keys = activeStrategy === 'combined'
    ? (s._strategies || Object.keys(st)) : [activeStrategy];
  let best = null;
  const parts = [];
  for (const k of keys) {
    const row = st[k]?.[s.ticker];
    if (!row) continue;
    parts.push(`${STRATEGIES[k]?.name || k}: ${row.streak} phiên`);
    if (!best || row.streak > best.streak) best = row;
  }
  return best ? { ...best, why: parts.join(' · ') } : null;
}

function renderStreak(s) {
  const r = streakOf(s);
  if (!r) {
    const covers = state.streaks?.sessions || {};
    const newest = Object.values(covers).map(v => (v || []).at(-1))
      .filter(Boolean).sort().at(-1);
    const why = (newest && state.currentDate && state.currentDate !== newest)
      ? `Nhật ký tính tới phiên ${newest}, không phải phiên đang xem`
      : 'Chưa có trong nhật ký';
    return `<span class="dim" title="${escapeAttr(why)}">—</span>`;
  }
  const cls = r.streak >= 5 ? 'streak-long' : r.streak >= 2 ? 'streak-mid' : 'streak-new';
  const why = `${r.why} · có mặt ${r.appearances}/${state.streaks.window} phiên (${r.first} → ${r.last})`;
  return `<span class="streak ${cls}" title="${escapeAttr(why)}">${r.streak}</span>`;
}

async function loadDateIndex() {
  try {
    const url = `${currentDataDir()}/archive/index.json?_=${Date.now()}`;
    const r = await fetch(url);
    if (!r.ok) { state.availableDates = []; return; }
    const idx = await r.json();
    state.availableDates = idx.dates || [];
    // `latestDate` la phien DANG CONG BO (tu latest.json), KHONG phai phien
    // moi nhat co ban luu.
    //
    // Truoc 29/09/2026 dong nay ghi de no bang `idx.latest`, va khi luot quet
    // khong ghi duoc ban luu (cong do phu < 80%) thi hai so lech nhau: bang
    // hien phien 28/09 trong khi bo chon ngay bao 25/09 la moi nhat. Nguoi
    // doc nhin vao bo chon roi ket luan "khong co du lieu 28/09" — da xay ra.
    state.archiveLatest = idx.latest || null;
    if (!state.currentDate) state.currentDate = state.latestDate = state.archiveLatest;
  } catch (e) {
    state.availableDates = [];
  }
}

async function loadDateData(date) {
  if (date === state.latestDate) {
    return loadLatestFirst();
  }
  try {
    const url = `${currentDataDir()}/archive/${date}.json?_=${Date.now()}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const data = await r.json();
    state.raw = applyExchangeOverrides(data.signals || []);
    state.currentDate = data.metadata?.session_date || date;
    state.runMetadata = extractRunMetadata(data);
    document.getElementById('stat-scanned').textContent =
      statNumber(data.metadata?.total_scanned);
    render();
    renderDateOptions();   // o chon phai chi dung phien vua nap
  } catch (e) {
    console.error('Load date failed:', e);
  }
}

function renderDateOptions() {
  const sel = document.getElementById('date-select');
  if (!state.availableDates.length) {
    sel.innerHTML = `<option value="${state.currentDate}">${formatDateLong(state.currentDate)}</option>`;
    return;
  }
  // Phien dang cong bo co the CHUA co ban lu — luot quet khong dat nguong do
  // phu thi khong ghi archive, nen no khong nam trong index. Van phai co trong
  // danh sach, neu khong bo chon ngay se mau thuan voi chinh cai bang ben canh.
  const live = state.latestDate && !state.availableDates.includes(state.latestDate)
    ? [state.latestDate] : [];
  const days = [...live, ...state.availableDates];

  sel.innerHTML = days.map(d => {
    const isLatest = d === state.latestDate;
    const noArchive = live.includes(d);
    return `<option value="${d}" ${d === state.currentDate ? 'selected' : ''}>
      ${isLatest ? '• ' : ''}${formatDateLong(d)}${noArchive ? ' · chưa có bản lưu' : ''}
    </option>`;
  }).join('');

  // Dong bo o chon voi phien DANG hien. Hai nut truoc/sau goi thang
  // loadDateData nen the <select> khong tu doi — truoc 29/09/2026 bam nut xong
  // thi bang mot dang, o chon mot neo.
  if ([...sel.options].some(o => o.value === state.currentDate)) {
    sel.value = state.currentDate;
  }

  sel.onchange = () => loadDateData(sel.value);
  // Dieu huong theo CUNG danh sach dang hien, khong phai availableDates: neu
  // khong thi bam "phien truoc" tu phien chua co ban luu se nhay lung tung.
  document.getElementById('date-prev').onclick = () => {
    const i = days.indexOf(state.currentDate);
    if (i >= 0 && i < days.length - 1) loadDateData(days[i + 1]);
  };
  document.getElementById('date-next').onclick = () => {
    const i = days.indexOf(state.currentDate);
    if (i > 0) loadDateData(days[i - 1]);
  };
  document.getElementById('date-latest').onclick = () => loadDateData(state.latestDate);
}

/**
 * Gộp nhiều lần gọi liên tiếp thành một, chờ `wait` ms sau lần gọi cuối.
 * Sự kiện được giữ lại vì handler cần `e.target`.
 */
/**
 * Đơn vị giá hiển thị.
 *
 * Toàn bộ pipeline technical dùng đơn vị quote của vnstock (NGHÌN VND) — giống
 * bảng điện. Nhưng trước đây không chỗ nào trên giao diện viết ra điều đó: cột
 * hiện "137.3" và người dùng phải tự đoán.
 *
 * Đây đúng là loại nhầm lẫn đã gây ra bug sai 1000× trong module định giá.
 * Nếu chính hệ thống còn nhầm được thì không thể trách người dùng.
 */
const PRICE_UNIT_LABEL = 'nghìn đ';
function fmtPriceUnit() { return PRICE_UNIT_LABEL; }

function debounce(fn, wait = 150) {
  let timer = null;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

// ──────────── Filters ────────────
function bindFilters() {
  document.querySelectorAll('.chip-row').forEach(group => {
    const filter = group.dataset.filter;
    group.querySelectorAll('.chip').forEach(chip => {
      // aria-pressed: truoc day trang thai bat/tat cua chip CHI ton tai bang mau.
      // Nguoi dung trinh doc man hinh khong biet bo loc nao dang bat.
      chip.setAttribute('aria-pressed', chip.classList.contains('active') ? 'true' : 'false');
      chip.addEventListener('click', () => {
        group.querySelectorAll('.chip').forEach(c => {
          c.classList.remove('active');
          c.setAttribute('aria-pressed', 'false');
        });
        chip.classList.add('active');
        chip.setAttribute('aria-pressed', 'true');
        state.filters[filter] = chip.dataset.value;
        // Chi nho hai nhom on dinh giua cac tab. `ich_special` KHONG nho:
        // switchStrategy() reset no ve '' moi lan doi tab, nho lai la mau thuan.
        if (filter === 'exchange' || filter === 'rating') prefSet('f.' + filter, chip.dataset.value);
        // Update Ichimoku filter hint dynamically
        if (filter === 'ich_special') {
          const hint = document.getElementById('ich-filter-hint');
          if (hint) {
            const map = {
              '': 'Lọc tín hiệu Ichimoku theo loại',
              'recent_cross': 'Lọc mã có Tenkan vừa cắt lên Kijun (≤5 phiên)',
              'turnaround': 'Đảo chiều sớm (CHẶT): TK ≤2 phiên + giá break cloud + vol ≥1.5× + tăng ≥2.5%',
            };
            hint.textContent = map[chip.dataset.value] || map[''];
          }
        }
        render();
      });
    });
  });

  // Debounce: mỗi ký tự gõ vào từng dựng lại TOÀN BỘ tbody bằng innerHTML.
  // Với 50-200 dòng thì tạm ổn, nhưng universe lên 400 mã sẽ giật, và việc
  // thay innerHTML còn xoá luôn trạng thái chọn dòng của người dùng.
  document.getElementById('search').addEventListener('input', debounce(e => {
    state.filters.search = e.target.value.trim().toUpperCase();
    render();
  }, 150));

  document.getElementById('vol-min').addEventListener('input', e => {
    state.filters.volMin = parseVolumeInput(e.target.value);
    e.target.classList.toggle('active', !!e.target.value);
    // Luu CHUOI NGUOI DUNG GO ("100K"), khong luu so da phan tich. Ho go lai
    // gi thi thay lai dung cai do; va neu sau nay parseVolumeInput doi cach
    // hieu don vi thi ban ghi cu van doc duoc.
    prefSet('volMin', e.target.value || null);
    render();
  });
  document.getElementById('vol-max').addEventListener('input', e => {
    state.filters.volMax = parseVolumeInput(e.target.value);
    e.target.classList.toggle('active', !!e.target.value);
    prefSet('volMax', e.target.value || null);
    render();
  });
  document.getElementById('vol-clear').addEventListener('click', () => {
    document.getElementById('vol-min').value = '';
    document.getElementById('vol-max').value = '';
    document.getElementById('vol-min').classList.remove('active');
    document.getElementById('vol-max').classList.remove('active');
    state.filters.volMin = null;
    state.filters.volMax = null;
    prefSet('volMin', null);
    prefSet('volMax', null);
    render();
  });

  restoreSavedFilters();

  document.getElementById('reset-filters').addEventListener('click', () => {
    state.filters = { exchange: '', rating: '', search: '', volMin: null, volMax: null, ich_special: '' };
    // Xoa bo loc la xoa luon ban ghi nho — neu khong, tai lai trang se thay bo
    // loc quay ve, dung cai vua bam de bo di.
    prefSet('f.exchange', null);
    prefSet('f.rating', null);
    prefSet('volMin', null);
    prefSet('volMax', null);
    document.querySelectorAll('.chip-row').forEach(group => {
      group.querySelectorAll('.chip').forEach((c, i) => c.classList.toggle('active', i === 0));
    });
    document.getElementById('search').value = '';
    document.getElementById('vol-min').value = '';
    document.getElementById('vol-max').value = '';
    document.getElementById('vol-min').classList.remove('active');
    document.getElementById('vol-max').classList.remove('active');
    render();
  });

  document.getElementById('export-csv').addEventListener('click', exportCSV);

  // ─── Combined strategy filter binds ───
  document.querySelectorAll('.combined-strat-check').forEach(cb => {
    cb.addEventListener('change', () => {
      const key = cb.dataset.strategy;
      state.combined.enabledStrategies[key] = cb.checked;
      render();
    });
  });
  document.querySelectorAll('.combined-logic-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.combined-logic-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.combined.logic = btn.dataset.logic;
      const hint = document.getElementById('combined-hint');
      if (hint) {
        hint.textContent = btn.dataset.logic === 'AND'
          ? 'AND: mã thỏa MỌI chiến lược tick'
          : 'OR: mã thỏa BẤT KỲ chiến lược nào tick';
      }
      render();
    });
  });
}

function parseVolumeInput(s) {
  if (!s) return null;
  s = s.trim().toUpperCase().replace(',', '.');
  let mult = 1;
  if (s.endsWith('K')) { mult = 1e3; s = s.slice(0, -1); }
  else if (s.endsWith('M')) { mult = 1e6; s = s.slice(0, -1); }
  else if (s.endsWith('B')) { mult = 1e9; s = s.slice(0, -1); }
  const n = parseFloat(s);
  return isNaN(n) ? null : n * mult;
}

// Khoi phuc bo loc da nho. Goi o CUOI bindFilters, tuc TRUOC loadLatestFirst()
// va do do truoc render() dau tien — bang ve mot lan, dung ngay.
//
// Moi gia tri deu duoc DOI CHIEU voi DOM truoc khi dung. Mot `data-value` da
// bien mat (doi ten san, bo mot hang xep loai) se khong khop chip nao, va ta
// giu nguyen mac dinh thay vi ap mot bo loc khong con y nghia — bang se rong
// ma nguoi dung khong hieu vi sao.
function restoreSavedFilters() {
  for (const filter of ['exchange', 'rating']) {
    const saved = prefGet('f.' + filter);
    if (saved === null || saved === '') continue;      // '' la mac dinh "Tất cả"
    const group = document.querySelector(`.chip-row[data-filter="${filter}"]`);
    if (!group) continue;
    const chip = group.querySelector(`.chip[data-value="${CSS.escape(saved)}"]`);
    if (!chip) { prefSet('f.' + filter, null); continue; }   // gia tri chet: don luon
    group.querySelectorAll('.chip').forEach(c => {
      c.classList.remove('active');
      c.setAttribute('aria-pressed', 'false');
    });
    chip.classList.add('active');
    chip.setAttribute('aria-pressed', 'true');
    state.filters[filter] = saved;
  }

  for (const [key, field] of [['volMin', 'volMin'], ['volMax', 'volMax']]) {
    const saved = prefGet(key);
    if (!saved) continue;
    const parsed = parseVolumeInput(saved);
    if (parsed === null) { prefSet(key, null); continue; }   // go rac: don luon
    const input = document.getElementById(key === 'volMin' ? 'vol-min' : 'vol-max');
    if (!input) continue;
    input.value = saved;
    input.classList.add('active');
    state.filters[field] = parsed;
  }
}

// ──────────── Sort ────────────
function bindSort() {
  document.querySelectorAll('th.sortable').forEach(th => {
    th.addEventListener('click', () => {
      const col = th.dataset.sort;
      if (state.sort.column === col) {
        if (state.sort.direction === 'desc') state.sort.direction = 'asc';
        else if (state.sort.direction === 'asc') { state.sort.column = null; state.sort.direction = null; }
      } else {
        state.sort.column = col;
        state.sort.direction = 'desc';
      }
      updateSortIndicators();
      render();
    });
  });
}

function updateSortIndicators() {
  document.querySelectorAll('th.sortable').forEach(th => {
    th.classList.remove('sort-asc', 'sort-desc');
    if (th.dataset.sort === state.sort.column) {
      th.classList.add(state.sort.direction === 'asc' ? 'sort-asc' : 'sort-desc');
    }
  });
}

// ──────────── Keyboard shortcuts ────────────
function bindKeyboard() {
  document.addEventListener('keydown', e => {
    // Don't trigger when typing in input
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') {
      if (e.key === 'Escape') e.target.blur();
      return;
    }

    if (e.key === '/') {
      e.preventDefault();
      document.getElementById('search').focus();
    } else if (e.key === 'Escape') {
      closeDetail();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveSelection(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveSelection(-1);
    }
  });
}

function moveSelection(delta) {
  if (!state.filtered.length) return;
  let idx = state.filtered.findIndex(s => s.ticker === state.selectedTicker);
  if (idx === -1) idx = 0;
  else idx = Math.max(0, Math.min(state.filtered.length - 1, idx + delta));
  const target = state.filtered[idx];
  if (target) openDetail(target);
}

// ──────────── Help modal ────────────
//
// Modal cũ chỉ đổi `display` — thiếu 4 hành vi mà người dùng mong đợi ở một hộp
// thoại: đóng bằng Esc, giam focus bên trong, trả focus về nút mở khi đóng, và
// ẩn nội dung nền khỏi trình đọc màn hình.
function bindHelp() {
  const modal = document.getElementById('help-modal');
  const openBtn = document.getElementById('help-btn');
  const closeBtn = document.getElementById('help-close');
  let lastFocused = null;

  const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

  function open() {
    lastFocused = document.activeElement;
    modal.hidden = false;
    modal.style.display = 'flex';
    openBtn.setAttribute('aria-expanded', 'true');
    (modal.querySelector(FOCUSABLE) || modal).focus();
    document.addEventListener('keydown', onKeydown, true);
  }

  function close() {
    modal.style.display = 'none';
    modal.hidden = true;
    openBtn.setAttribute('aria-expanded', 'false');
    document.removeEventListener('keydown', onKeydown, true);
    // Trả focus về đúng nơi người dùng đã rời đi
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  function onKeydown(e) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
      return;
    }
    if (e.key !== 'Tab') return;

    // Giam focus: Tab ở phần tử cuối quay về đầu và ngược lại. Không có cái này,
    // Tab sẽ đi ra ngoài modal và người dùng bàn phím lạc mất hộp thoại.
    const items = [...modal.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  openBtn.setAttribute('aria-expanded', 'false');
  openBtn.setAttribute('aria-controls', 'help-modal');
  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', e => {
    if (e.target === modal) close();
  });
}

// ──────────── Collapse filters column ────────────
function bindCollapseFilters() {
  const btn  = document.getElementById('collapse-filters');
  const title = document.querySelector('.col-filters .col-title');
  const dash = document.getElementById('dashboard');
  if (!btn || !dash) return;

  // Trang thai duoc phan anh vao ARIA, khong chi vao ky tu mui ten.
  // Ban cu doi huong mui ten bang `transform: rotate(180deg)` — hinh hoc thuan
  // tuy, trinh doc man hinh khong thay gi, nen aria-label van doc "Thu gon cot
  // bo loc" ke ca khi cot DA thu gon.
  const apply = () => {
    const collapsed = dash.classList.contains('filters-collapsed');
    btn.textContent = collapsed ? '›' : '‹';
    btn.title = collapsed ? 'Mở lại bộ lọc' : 'Thu gọn bộ lọc';
    btn.setAttribute('aria-label', collapsed ? 'Mở lại cột bộ lọc' : 'Thu gọn cột bộ lọc');
    btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
  };

  const toggle = () => {
    dash.classList.toggle('filters-collapsed');
    prefSet('filtersCollapsed', dash.classList.contains('filters-collapsed') ? '1' : '0');
    apply();
  };

  // Khoi phuc TRUOC apply(): chi '1' moi la thu gon. Moi gia tri khac — ke ca
  // rac trong localStorage — deu roi ve mac dinh MO. Hong theo huong mo.
  if (prefGet('filtersCollapsed') === '1') dash.classList.add('filters-collapsed');

  btn.setAttribute('aria-controls', 'col-filters');
  btn.addEventListener('click', toggle);

  // Ca dai chu "BỘ LỌC" xoay doc cung mo lai duoc: o trang thai thu gon no la
  // thu to nhat trong 36px, nguoi dung bam vao do theo ban nang.
  if (title) {
    title.addEventListener('click', () => {
      if (dash.classList.contains('filters-collapsed')) toggle();
    });
  }

  apply();
}


// ──────────── Render table ────────────
function render() {
  state.filtered = applyFilters();
  document.getElementById('result-count').textContent = state.filtered.length;
  // Nut dem tren thanh mobile: truoc day khong doan nao cap nhat no, nen no
  // luon hien "— tín hiệu" du bang co du lieu.
  const mobStats = document.getElementById('mobile-stats-btn');
  if (mobStats) mobStats.textContent = `${state.filtered.length} tín hiệu`;
  // `stat-total` da duoc go: no trung lap voi `result-count` ngay tren bang.
  document.getElementById('stat-total')?.replaceChildren(String(state.raw.length));
  document.getElementById('stat-aplus').textContent =
    state.raw.filter(s => s.rating === 'A+').length;

  // Update date in topbar
  const statDate = document.getElementById('stat-date');
  if (state.currentDate) {
    const [y, m, day] = state.currentDate.split('-');
    const isLatest = state.currentDate === state.latestDate;
    // Ky hieu phien moi nhat la "•", GIONG #date-select trong panel bo loc.
    //
    // Truoc day cho nay dung chu "LIVE" con o chon ngay dung "•" — hai ky hieu
    // cho cung mot y, tren cung mot man hinh. Chon "•" chu khong phai "LIVE":
    // chinh chu thich cua updateDataFreshness da ghi rang nhan "LIVE" bi go khoi
    // header vi no hua realtime trong khi du lieu cap nhat 2 lan/ngay. Giu no o
    // day la dua lai dung loi do vao.
    //
    // Bo luon dau "· " dan dau: da co <span class="hs-sep">·</span> ngay truoc
    // trong index.html, nen chuoi cu hien ra HAI dau cham lien nhau.
    statDate.textContent = isLatest ? `• ${day}/${m}` : `${day}/${m}`;
    // --text-dim chu khong phai --text-mute: mute chi 3.34x khi hover, duoi AA.
    //
    // Phien moi nhat dung --text (sang nhat cua thang phi sac), KHONG dung
    // --up. Day la nhan NGAY, khong phai gia: mau xanh "gia tang" o day vua
    // vi pham quy tac mau cua tokens.css vua chi dat 4,39:1. Thang phi sac van
    // noi duoc "cai nay moi nhat" bang do sang, va dat 14,49:1.
    statDate.style.color = isLatest ? 'var(--text)' : 'var(--text-dim)';
  } else {
    // Không có ngày phiên thì nói KHÔNG BIẾT, đừng để nguyên giá trị lần trước:
    // một ngày cũ nằm lại trên màn hình còn tệ hơn một dấu gạch.
    statDate.textContent = STAT_UNKNOWN;
    statDate.style.color = 'var(--text-dim)';
  }

  // Chi bao do tuoi o topbar. Goi tu day, mot lan, sau khi state.runMetadata da
  // duoc chot — ke ca o che do Tong hop noi co nhieu nguon.
  updateDataFreshness();

  // Event warning count
  const eventCount = state.raw.filter(s => s.m_upcoming_event).length;
  const eventWarn = document.getElementById('event-warn');
  if (eventCount > 0) {
    eventWarn.style.display = '';
    document.getElementById('event-count').textContent = eventCount;
  } else {
    eventWarn.style.display = 'none';
  }

  // Update table headers based on mode
  const criteriaLabel = document.getElementById('th-criteria-label');
  const scoreLabel = document.getElementById('th-score-label');
  // Cot cuoi: "HANG" voi chien luoc cham diem, "TUOI" voi chien luoc theo tin
  // hieu. De nguyen nhan cu thi cot ghi "HANG" ma ben duoi la "2 phien".
  const ratingLabel = document.getElementById('th-rating-label');
  if (ratingLabel) ratingLabel.textContent = currentConfig().signalBased ? 'Tuổi' : 'Hạng';
  if (criteriaLabel && scoreLabel) {
    if (activeStrategy === 'combined') {
      // Hide TIÊU CHÍ column in combined (badges live in MÃ cell)
      criteriaLabel.style.display = 'none';
      scoreLabel.innerHTML = 'Khớp <span class="sort-ind"></span>';
      scoreLabel.dataset.sort = '_passCount';
    } else if (currentConfig().signalBased) {
      criteriaLabel.style.display = 'none';
      scoreLabel.innerHTML = 'Tín hiệu <span class="sort-ind"></span>';
      scoreLabel.dataset.sort = 'signal';
    } else {
      criteriaLabel.style.display = '';
      criteriaLabel.textContent = 'Tiêu chí';
      scoreLabel.innerHTML = 'Điểm <span class="sort-ind"></span>';
      scoreLabel.dataset.sort = 'total_score';
    }
  }

  renderRows();
}

/** Nap ngam nguon 4 chien luoc (chi mot lan) de biet moi ma khop nhung gi. */
async function ensureStrategyMap() {
  if (state.strategyMap && Object.keys(state.strategyMap).length) return;
  // loadCombinedData ghi de state.raw (no dung cho tab Tong hop) — giu lai roi tra ve,
  // neu khong tab dang xem se bi thay bang du lieu gop.
  const from = activeStrategy;
  const saved = { raw: state.raw, date: state.currentDate,
                  latest: state.latestDate, meta: state.runMetadata };
  try {
    await loadCombinedData(true);
  } catch (e) {
    console.warn('Khong dung duoc ban do chien luoc:', e.message);
  } finally {
    // Chi tra lai neu VAN o dung tab da chup: doi tab giua chung thi ban chup
    // khong con la du lieu dang hien, ghi de se sai.
    if (from !== 'combined' && activeStrategy === from) {
      state.raw = saved.raw;
      state.currentDate = saved.date;
      state.latestDate = saved.latest;
      state.runMetadata = saved.meta;
    }
  }
}

/** Dieu kien nen da ap o backend (§7.2) — noi ro ro nay da bi loc nhung gi. */
function renderBaseConditions(metadata) {
  const el = document.getElementById('base-conditions');
  if (!el) return;
  const bc = metadata?.base_conditions;
  if (!bc || !bc.min_avg_value_20d) {
    el.textContent = 'Phiên này không ghi điều kiện nền';
    return;
  }
  const ty = (bc.min_avg_value_20d / 1e9).toFixed(0);
  const dropped = bc.dropped_low_liquidity;
  el.textContent = `GTGD TB20 ≥ ${ty} tỷ` + (dropped ? ` · đã loại ${dropped} mã thanh khoản thấp` : '');
}

function applyFilters() {
  // Ma kich san khong hien thi tin hieu (blueprint v3 muc 7.4). Backend danh dau
  // m_suppress_signal trong scanner/trade_levels.py; du lieu cu chua co truong
  // nay nen kiem ca m_limit_status de khong phu thuoc mot lan chay.
  let arr = state.raw.filter(s => !s.m_suppress_signal && s.m_limit_status !== 'floor');
  if (state.filters.exchange)
    arr = arr.filter(s => s.exchange === state.filters.exchange);
  if (state.filters.rating)
    arr = arr.filter(s => s.rating === state.filters.rating);
  if (state.filters.search)
    arr = arr.filter(s => s.ticker.includes(state.filters.search));
  if (state.filters.volMin != null)
    arr = arr.filter(s => s.volume >= state.filters.volMin);
  if (state.filters.volMax != null)
    arr = arr.filter(s => s.volume <= state.filters.volMax);

  // Ichimoku special filter: "Vừa cắt TK" / "Đảo chiều sớm"
  if (state.filters.ich_special === 'recent_cross') {
    arr = arr.filter(s => s.ich_recent_tk_cross === 1);
  } else if (state.filters.ich_special === 'turnaround') {
    arr = arr.filter(s => s.m_is_turnaround === true);
  }

  // ─── COMBINED MODE FILTER ───
  if (activeStrategy === 'combined') {
    const enabled = Object.entries(state.combined.enabledStrategies)
      .filter(([, on]) => on)
      .map(([k]) => k);

    if (enabled.length === 0) {
      arr = [];
    } else if (state.combined.logic === 'AND') {
      // Mã phải có trong MỌI strategy được tick
      arr = arr.filter(s => enabled.every(k => s._strategies?.includes(k)));
    } else {
      // OR: mã có trong BẤT KỲ strategy nào tick
      arr = arr.filter(s => enabled.some(k => s._strategies?.includes(k)));
    }
  }

  // Gan chuoi phien len tung dong de cot GIU sap xep duoc nhu moi cot khac.
  arr.forEach(r => { r._streak = streakOf(r)?.streak ?? -1; });

  // Sort: default by total_score desc; for combined default by _passCount desc, then total_score
  if (state.sort.column) {
    arr.sort((a, b) => {
      let av, bv;
      if (state.sort.column === '_gtgd') {
        av = (a.close || 0) * (a.volume || 0);
        bv = (b.close || 0) * (b.volume || 0);
      } else {
        av = a[state.sort.column] ?? 0;
        bv = b[state.sort.column] ?? 0;
      }
      const cmp = (av < bv) ? -1 : (av > bv) ? 1 : 0;
      return state.sort.direction === 'asc' ? cmp : -cmp;
    });
  } else if (currentConfig().signalBased) {
    const UT = { THOAT: 0, GIAM: 1, CHOT_LOI: 2, MUA_1: 3, MUA_2: 4 };
    arr.sort((a, b) => (UT[a.signal] ?? 99) - (UT[b.signal] ?? 99)
      || a.ticker.localeCompare(b.ticker));
  } else if (activeStrategy === 'combined') {
    arr.sort((a, b) => {
      const dp = (b._passCount || 0) - (a._passCount || 0);
      if (dp !== 0) return dp;
      return (b.total_score || 0) - (a.total_score || 0);
    });
  } else {
    // §7.4: số chiến lược khớp ↓, rồi KL/TB20 ↓. Điểm chỉ là mốc phân giải cuối.
    arr.sort((a, b) => (matchCount(b) - matchCount(a))
      || ((b.m_vol_ratio || 0) - (a.m_vol_ratio || 0))
      || ((b.total_score || 0) - (a.total_score || 0)));
  }
  return arr;
}

function renderRows() {
  const tbody = document.getElementById('signal-rows');
  if (!state.filtered.length) {
    tbody.innerHTML = `<tr><td colspan="18" class="empty">Không có tín hiệu khớp bộ lọc</td></tr>`;
    return;
  }
  tbody.innerHTML = state.filtered.map((s, i) => renderRow(s, i + 1)).join('');

  // Bind row clicks
  tbody.querySelectorAll('tr[data-ticker]').forEach(tr => {
    tr.addEventListener('click', () => {
      const ticker = tr.dataset.ticker;
      const sig = state.filtered.find(x => x.ticker === ticker);
      if (sig) openDetail(sig);
    });
  });
}


/**
 * Ô %1D với màu theo quy ước bảng điện Việt Nam.
 *
 * Vì sao quan trọng hơn thẩm mỹ: mã đang dư mua TRẦN thì bạn KHÔNG MUA ĐƯỢC.
 * Một "tín hiệu breakout" trên mã trần cứng là tín hiệu không thực hiện được.
 * Tương tự, mã nằm sàn thì không thoát được hàng — rủi ro thực tế lớn hơn
 * nhiều so với những gì mức cắt lỗ trên giấy thể hiện.
 *
 * Quy ước: TÍM = trần · XANH LAM = sàn · VÀNG = tham chiếu · xanh/đỏ = tăng/giảm
 */
function renderChange1D(s) {
  const v = s.m_change_1d_pct;
  if (v === null || v === undefined) return '<span class="dim">—</span>';

  const status = s.m_limit_status || 'normal';
  const locked = s.m_limit_locked;
  const sign = v > 0 ? '+' : '';
  const text = `${sign}${Number(v).toFixed(2).replace('.', ',')}%`;

  const cls = {
    ceiling: 'limit-up',
    floor: 'limit-down',
    reference: 'limit-ref',
  }[status] || (v > 0 ? 'up' : v < 0 ? 'down' : 'flat');

  const mark = status === 'ceiling' ? '▲' : status === 'floor' ? '▼' : '';
  const lock = locked && (status === 'ceiling' || status === 'floor')
    ? '<span class="limit-lock" title="Khoá cứng — cả phiên chỉ khớp một mức giá">khoá</span>'
    : '';
  const title = s.m_tradable_warning ? ` title="${escapeAttr(s.m_tradable_warning)}"` : '';

  return `<span class="${cls}"${title}>${mark}${text}</span>${lock}`;
}

/** Thoát ký tự cho thuộc tính HTML — dữ liệu tuy tự sinh nhưng mã đến từ API ngoài. */
function escapeAttr(str) {
  return String(str).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

// LUU Y KHI SUA BANG: moi <td> phai mang DUNG class prio-* nhu <th> tuong ung
// trong index.html. Khoi @media an cot bang `.signal-table .prio-N { display: none }`
// — quy tac do ap cho CA th LAN td, nhung neu td thieu class thi chi HANG TIEU DE
// mat o, con hang du lieu giu nguyen => bang LECH COT.
// Truoc 29/08/2026 co 9/15 cot thieu, nen o 402px tieu de chi con 5 cot ma moi
// hang du lieu van 15 o: nguoi dung thay HOSE va KLGD duoi tieu de GIA va DIEM.
const STRAT_TAG = {
  pre_breakout: 'PB', golden_cross_long: 'GCL',
  golden_cross_short: 'GCS', ichimoku: 'ICH',
};

/** Cac chien luoc ma nay khop (moi tab, khong chi Tong hop). */
function strategiesOf(s) {
  return s._strategies || state.strategyMap?.[s.ticker] || [];
}
function matchCount(s) {
  return s._passCount ?? strategiesOf(s).length;
}

/**
 * Nhan cac chien luoc khac cung khop ma nay (§7.3).
 * O tab mot chien luoc, MOI dong deu khop chien luoc do — in lai nhan ay chi la
 * nhieu, nen bo di va chi giu phan THEM. O tab Tong hop thi liet ke day du.
 */
function renderStrategyTags(s) {
  const list = strategiesOf(s)
    .filter(k => activeStrategy === 'combined' || k !== activeStrategy);
  if (!list.length) return '';
  const names = list.map(k => STRATEGIES[k]?.name || k).join(', ');
  const why = activeStrategy === 'combined'
    ? `Khớp: ${names}` : `Còn khớp: ${names}`;
  return `<span class="strat-tags" title="${escapeAttr(why)}">${list.map(k =>
    `<span class="strat-tag">${STRAT_TAG[k] || k}</span>`).join('')}</span>`;
}

/**
 * Sparkline 20 phien (§7.3). SVG noi tuyen, khong thu vien.
 * Duong don sac: day KHONG phai mau gia, nen khong dung --up/--down (§11.3).
 */
function renderSpark(values) {
  const v = (values || []).filter(x => typeof x === 'number');
  if (v.length < 2) return '<span class="dim">—</span>';
  const lo = Math.min(...v), hi = Math.max(...v), span = hi - lo || 1;
  const W = 56, H = 16;
  const pts = v.map((x, i) => `${(i / (v.length - 1) * W).toFixed(1)},${(H - (x - lo) / span * H).toFixed(1)}`);
  const first = v[0], last = v[v.length - 1];
  const pct = first ? ((last - first) / first * 100).toFixed(1) : '0';
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img"
    aria-label="20 phiên: ${pct}%"><title>20 phiên gần nhất: ${pct}%</title>
    <polyline points="${pts.join(' ')}" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>`;
}

/**
 * R:R = (muc tieu - gia) / (gia - cat lo), do backend tinh san (m_rr).
 * Thieu ho tro hoac khang cu thi de trong va noi ro ly do khi re chuot —
 * khong bao gio thay bang so mac dinh.
 */
function renderRR(s) {
  if (s.m_rr === null || s.m_rr === undefined) {
    const why = s.m_levels_note || 'Chưa có dữ liệu mức giá';
    return `<span class="dim" title="${escapeAttr(why)}">—</span>`;
  }
  const cls = s.m_rr >= 2 ? 'rr-good' : (s.m_rr >= 1 ? 'rr-ok' : 'rr-low');
  return `<span class="${cls}" title="(mục tiêu − giá) / (giá − cắt lỗ). Mức gợi ý theo chiến lược, không phải lệnh">${Number(s.m_rr).toFixed(2).replace('.', ',')}</span>`;
}

function renderRow(s, idx) {
  const change = s.m_change_5d_pct || 0;
  const changeClass = change > 0 ? 'up' : change < 0 ? 'down' : 'flat';
  const sign = change > 0 ? '+' : '';

  let ratingClass = '';
  if (s.rating === 'A+') ratingClass = 'aplus';
  else if (s.rating === 'A') ratingClass = 'a';
  else if (s.rating === 'B') ratingClass = 'b';
  else ratingClass = 'c';

  // Event flag
  const eventFlag = s.m_upcoming_event ? `<span class="event-flag" title="Sự kiện: ${s.m_upcoming_event.type} ${s.m_upcoming_event.ex_date}">⚑</span>` : '';

  // Fibo S/R cells
  const supports = s.m_supports || [];
  const resistances = s.m_resistances || [];
  const supCell = supports.length ? renderFibCell(supports[0], 'support') : '<span class="dim">—</span>';
  const resCell = resistances.length ? renderFibCell(resistances[0], 'resistance') : '<span class="dim">—</span>';
  const rrCell = renderRR(s);
  const sparkCell = renderSpark(s.m_spark20);
  const stratCell = renderStrategyTags(s);

  const selectedClass = s.ticker === state.selectedTicker ? 'selected' : '';

  // ── Combined mode: badges INLINE trong cell MÃ ──
  if (activeStrategy === 'combined') {
    const passedStrats = s._strategies || [];
    const passCount = s._passCount || 0;
    const totalStrats = STRATEGIES.combined.sources.length;

    // Chỉ badge những strategy mã PASS (đỡ noise)
    const badgesInline = passedStrats.map(key => {
      const b = STRATEGY_BADGES[key];
      const shortCls = key === 'pre_breakout' ? 'pb'
                     : key === 'golden_cross_long' ? 'gcl'
                     : key === 'golden_cross_short' ? 'gcs' : 'ich';
      return `<span class="strat-badge strat-badge-${shortCls}" title="${b.label}: PASS">${b.code}</span>`;
    }).join('');

    const passCls = passCount === totalStrats ? 'full' : passCount >= 2 ? 'high' : 'low';

    return `<tr data-ticker="${s.ticker}" class="${selectedClass}">
      <td class="th-idx prio-4">${idx}</td>
      <td class="ticker-with-badges"><span class="ticker-cell">${s.ticker}</span>${eventFlag}${stratCell}<span class="ticker-badges">${badgesInline}</span></td>
      <td class="prio-3"><span class="exchange-cell">${s.exchange}</span></td>
      <td class="num td-price">${fmtPrice(s.close)}</td>
      <td class="num prio-1">${renderChange1D(s)}</td>
      <td class="num prio-3 ${changeClass}">${sign}${change.toFixed(2).replace('.', ',')}%</td>
      <td class="num prio-2">${fmtVolume(s.volume)}</td>
      <td class="num prio-3">${fmtValue(s.close, s.volume)}</td>
      <td class="num prio-3">${(s.m_vol_ratio || 0).toFixed(2).replace('.', ',')}×</td>
      <td class="prio-4">${sparkCell}</td>
      <td class="num prio-2">${renderStreak(s)}</td>
      <td class="num prio-3">${(s.m_rsi14 || 0).toFixed(0)}</td>
      <td class="num prio-4">${supCell}</td>
      <td class="num prio-4">${resCell}</td>
      <td class="num prio-4">${rrCell}</td>
      <td class="combined-criteria-cell prio-4" style="display:none;"></td>
      <td class="num"><span class="combined-pass ${passCls}">${passCount}/${totalStrats}</span></td>
      <td><span class="rating-tag ${ratingClass}">${s.rating}</span></td>
    </tr>`;
  }

  // ── Hàng cho chiến lược theo TÍN HIỆU (MA7 × MA25) ──
  // Mẫu riêng chứ không nhét tín hiệu vào ô điểm: bảng này không có điểm, và
  // số cột phải khớp với <thead> đã ẩn cột TIÊU CHÍ.
  // O TUOI KHONG mang prio-*: <th> tuong ung la .th-rating (doi chu thanh
  // "TUOI" luc chay) va khong co prio-*. Co prio-3 o day thi o bi an o <=860px
  // trong khi cot tieu de VAN HIEN — do that tren Chromium 800px: 7 th hien,
  // 6 o hien, cot TUOI trong rong. Canh boi backend/tests/test_web_cot_bang.py.
  if (currentConfig().signalBased) {
    const sg = s.signal || '';
    const tuoi = s.signal_age == null ? '—' : `${s.signal_age} phiên`;
    const chan = s.blocked_by
      ? `<span class="ma-blocked" title="Bộ lọc chặn: ${escapeAttr(s.blocked_by)}">⊘</span>` : '';
    return `<tr data-ticker="${s.ticker}" class="${selectedClass}">
      <td class="th-idx prio-4">${idx}</td>
      <td><span class="ticker-cell">${s.ticker}</span>${eventFlag}</td>
      <td class="prio-3"><span class="exchange-cell">${s.exchange}</span></td>
      <td class="num td-price">${fmtPrice(s.close)}</td>
      <td class="num prio-1">${renderChange1D(s)}</td>
      <td class="num prio-3 ${changeClass}">${sign}${change.toFixed(2).replace('.', ',')}%</td>
      <td class="num prio-2">${fmtVolume(s.volume)}</td>
      <td class="num prio-3">${fmtValue(s.close, s.volume)}</td>
      <td class="num prio-3">${(s.m_vol_ratio || 0).toFixed(2).replace('.', ',')}×</td>
      <td class="prio-4">${sparkCell}</td>
      <td class="num prio-2">${renderStreak(s)}</td>
      <td class="num prio-3">${(s.m_rsi14 || 0).toFixed(0)}</td>
      <td class="num prio-4">${supCell}</td>
      <td class="num prio-4">${resCell}</td>
      <td class="num prio-4">${rrCell}</td>
      <td class="num"><span class="ma-signal ma-${sg}">${escapeAttr(s.signal_label || sg)}</span>${chan}</td>
      <td>${tuoi}</td>
    </tr>`;
  }

  // ── Default (single-strategy) row ──
  let scoreClass = '';
  const ratio = s.total_score / currentMaxScore();
  if (ratio >= 0.8) scoreClass = 'high';
  else if (ratio >= 0.6) scoreClass = 'mid';

  const pills = currentCriteria().map(c => {
    const on = s[c.key] === 1;
    return `<span class="criteria-pill ${on ? 'on' : ''} cat-${c.cat}"></span>`;
  }).join('');

  const tkCrossFlag = (activeStrategy === 'ichimoku' && s.ich_recent_tk_cross === 1)
    ? `<span class="tk-cross-flag" title="Tenkan vừa cắt lên Kijun (${s.m_tk_cross_days_ago ?? '?'} phiên trước)">TK</span>`
    : '';

  const turnaroundFlag = (activeStrategy === 'ichimoku' && s.m_is_turnaround === true)
    ? `<span class="tk-turnaround-flag" title="${(s.m_turnaround_reasons||[]).join(' · ')}">Đảo chiều</span>`
    : '';

  return `<tr data-ticker="${s.ticker}" class="${selectedClass}">
    <td class="th-idx prio-4">${idx}</td>
    <td><span class="ticker-cell">${s.ticker}</span>${tkCrossFlag}${turnaroundFlag}${eventFlag}${stratCell}</td>
    <td class="prio-3"><span class="exchange-cell">${s.exchange}</span></td>
    <td class="num td-price">${fmtPrice(s.close)}</td>
    <td class="num prio-1">${renderChange1D(s)}</td>
    <td class="num prio-3 ${changeClass}">${sign}${change.toFixed(2).replace('.', ',')}%</td>
    <td class="num prio-2">${fmtVolume(s.volume)}</td>
    <td class="num prio-3">${fmtValue(s.close, s.volume)}</td>
    <td class="num prio-3">${(s.m_vol_ratio || 0).toFixed(2).replace('.', ',')}×</td>
    <td class="prio-4">${sparkCell}</td>
    <td class="num prio-2">${renderStreak(s)}</td>
    <td class="num prio-3">${(s.m_rsi14 || 0).toFixed(0)}</td>
    <td class="num prio-4">${supCell}</td>
    <td class="num prio-4">${resCell}</td>
    <td class="num prio-4">${rrCell}</td>
    <td class="prio-4"><div class="criteria-pills">${pills}</div></td>
    <td class="num score-cell ${scoreClass}">${s.total_score}/${currentMaxScore()}</td>
    <td><span class="rating-tag ${ratingClass}">${s.rating}</span></td>
  </tr>`;
}

function renderFibCell(level, kind) {
  if (!level) return '<span class="dim">—</span>';
  const isGolden = level.is_golden;
  const sign = kind === 'support' ? '-' : '+';
  return `<span class="fib-cell fib-${kind} ${isGolden ? 'golden' : ''}" title="Fibo ${level.label} · ${level.price}">
    <span class="fib-price">${fmtPrice(level.price)}</span>
    <span class="fib-label">${level.label}${isGolden ? ' (vàng)' : ''}</span>
    <span class="fib-dist">${sign}${String(level.distance_pct).replace('.', ',')}%</span>
  </span>`;
}

// ──────────── Detail panel (col 3) ────────────
function openDetail(s) {
  state.selectedTicker = s.ticker;

  // Mark selected row
  document.querySelectorAll('tr[data-ticker]').forEach(tr => {
    tr.classList.toggle('selected', tr.dataset.ticker === s.ticker);
  });

  // Scroll selected row into view
  const row = document.querySelector(`tr[data-ticker="${s.ticker}"]`);
  if (row) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

  // Hide empty state, show panel
  document.getElementById('detail-empty').style.display = 'none';
  document.getElementById('detail-panel').style.display = 'flex';
  
  // Dispatch event for mobile drawer
  document.dispatchEvent(new CustomEvent('detail-opened', { detail: { ticker: s.ticker } }));

  // Header
  document.getElementById('detail-ticker').textContent = s.ticker;
  document.getElementById('detail-meta').textContent =
    `${s.exchange} · ${formatDateLong(s.date)} · ${s.rating}`;

  // TradingView link
  const tvSymbol = s.exchange === 'UPCOM' ? `UPCOM:${s.ticker}` : `${s.exchange}:${s.ticker}`;
  document.getElementById('tv-link').href = `https://www.tradingview.com/chart/?symbol=${tvSymbol}`;

  // Body content
  const passed = currentCriteria().filter(c => s[c.key] === 1).length;
  const total = currentCriteria().length;

  const entryHint = computeEntryHint(s);
  const eventCallout = s.m_upcoming_event
    ? `<div class="event-callout">Sự kiện sắp đến: <strong>${s.m_upcoming_event.type}</strong> · ngày ${s.m_upcoming_event.ex_date}${s.m_upcoming_event.ratio ? ' · tỷ lệ ' + s.m_upcoming_event.ratio : ''}. Giá có thể điều chỉnh.</div>`
    : '';

  // TK cross callout for Ichimoku
  let tkCrossCallout = '';
  if (activeStrategy === 'ichimoku' && s.ich_recent_tk_cross === 1) {
    const daysAgo = s.m_tk_cross_days_ago;
    const dayText = daysAgo === 0 ? 'hôm nay'
                  : daysAgo === 1 ? 'hôm qua'
                  : daysAgo != null ? `${daysAgo} phiên trước` : 'gần đây';
    tkCrossCallout = `
      <div class="tk-cross-callout">
        <div class="tk-cross-title">Tenkan vừa cắt lên Kijun</div>
        <div class="tk-cross-detail">
          Tenkan-sen (xanh) đã cắt lên Kijun-sen (đỏ) <strong>${dayText}</strong> — đây là tín hiệu mạnh nhất của Ichimoku.
          Entry sớm trước khi xu hướng lớn xuất hiện.
        </div>
        <div class="tk-cross-values">
          <span>Tenkan: <strong>${fmtPrice(s.m_tenkan)}</strong></span>
          <span>Kijun: <strong>${fmtPrice(s.m_kijun)}</strong></span>
          <span>Chênh lệch: <strong>+${(((s.m_tenkan - s.m_kijun) / s.m_kijun) * 100).toFixed(2).replace('.', ',')}%</strong></span>
        </div>
      </div>
    `;
  }

  // Turnaround callout — early reversal signal
  let turnaroundCallout = '';
  if (activeStrategy === 'ichimoku' && s.m_is_turnaround === true) {
    const reasons = s.m_turnaround_reasons || [];
    turnaroundCallout = `
      <div class="turnaround-callout">
        <div class="turnaround-title">Tín hiệu đảo chiều sớm</div>
        <div class="turnaround-detail">
          Đây là setup vàng của Ichimoku: TK cross + giá đang break cloud + volume xác nhận.
          Vùng entry sớm với R:R thường rất tốt vì stop loss gần (đáy gần nhất) và target xa (kháng cự cloud trên / Fibo).
        </div>
        <ul class="turnaround-reasons">
          ${reasons.map(r => `<li>✓ ${r}</li>`).join('')}
        </ul>
      </div>
    `;
  }

  document.getElementById('detail-body').innerHTML = `
    ${entryHint}
    ${turnaroundCallout}
    ${tkCrossCallout}
    ${eventCallout}

    <div class="dt-section">
      <div class="dt-section-title">Thông tin giá</div>
      <div class="metrics-grid">
        <div class="metric">
          <div class="metric-lbl">Giá đóng</div>
          <div class="metric-val">${fmtPrice(s.close)}</div>
        </div>
        <div class="metric">
          <div class="metric-lbl">±5 phiên</div>
          <div class="metric-val ${(s.m_change_5d_pct || 0) > 0 ? 'up' : 'down'}">${(s.m_change_5d_pct || 0) > 0 ? '+' : ''}${(s.m_change_5d_pct || 0).toFixed(2).replace('.', ',')}%</div>
        </div>
        <div class="metric">
          <div class="metric-lbl">Khối lượng</div>
          <div class="metric-val">${fmtVolume(s.volume)}</div>
        </div>
        <div class="metric">
          <div class="metric-lbl">Giá trị GD</div>
          <div class="metric-val">${fmtValue(s.close, s.volume)}</div>
        </div>
        <div class="metric">
          <div class="metric-lbl">Vol / MA20</div>
          <div class="metric-val">${(s.m_vol_ratio || 0).toFixed(2).replace('.', ',')}×</div>
        </div>
        <div class="metric">
          <div class="metric-lbl">RSI (14)</div>
          <div class="metric-val">${(s.m_rsi14 || 0).toFixed(1).replace('.', ',')}</div>
        </div>
      </div>
    </div>

    ${renderFiboSection(s)}

    ${renderIchimokuSection(s)}

    <div class="dt-section">
      <div class="dt-section-title">Tiêu chí đạt được (${passed}/${total})</div>
      <ul class="crit-list">
        ${currentCriteria().map(c => {
          const on = s[c.key] === 1;
          return `<li class="${on ? 'on' : 'off'}">
            <span class="crit-check ${on ? 'on' : 'off'}">${on ? '✓' : '·'}</span>
            ${c.name}
          </li>`;
        }).join('')}
      </ul>
    </div>
  `;
}

function closeDetail() {
  state.selectedTicker = null;
  document.querySelectorAll('tr[data-ticker]').forEach(tr => tr.classList.remove('selected'));
  document.getElementById('detail-empty').style.display = 'flex';
  document.getElementById('detail-panel').style.display = 'none';
  // Close mobile drawer if open
  document.getElementById('col-detail')?.classList.remove('mobile-open');
  document.getElementById('mobile-backdrop')?.classList.remove('show');
}

function bindDetailClose() {
  document.getElementById('detail-close').addEventListener('click', closeDetail);
  // Panel chi tiet tung la ngo cut: chi co loi ra TradingView. Nut nay dan
  // sang man Phan tich ma cua chinh ma dang mo.
  document.getElementById('detail-analyze')?.addEventListener('click', () => {
    const ticker = state.selectedTicker;
    if (!ticker) return;
    closeDetail();
    switchStrategy('analyzer').then(() => analyzeTicker(ticker));
  });
}

// ──────────── Entry Hint ────────────
function computeEntryHint(s) {
  // MOT nguon ke hoach lenh. Ham nay tung tu tinh diem vao / cat lo / chot lai
  // rieng (vao o ho tro Fibo, cat lo o ho tro ke tiep hoac -5%), nen CUNG mot
  // ma hien hai bo so khac nhau: mot bo o cot CẮT LỖ / MỤC TIÊU / R:R cua bang,
  // mot bo o panel nay. No cung phan "Có thể vào lệnh" ma khong xet boi canh
  // thi truong.
  //
  // Nay panel chi doc cac muc backend da tinh (scanner/trade_levels.py):
  //   moc = gia dong cua, cat lo = ho tro gan nhat duoi gia,
  //   muc tieu = khang cu gan nhat tren gia, R:R = m_rr.
  // Khong phan "nen vao" hay "khong nen vao": chi neu muc va boi canh.
  const close = s.close;
  const stop = s.m_stop, target = s.m_target, rr = s.m_rr;
  const co = v => v !== null && v !== undefined;

  const notes = [];
  const ctx = state.marketContext;
  if (ctx && ctx.available && ctx.regime === 'risk_off') {
    notes.push('Thị trường chung đang bất lợi.');
  }
  if (state.runMetadata?.runType === 'intraday') {
    notes.push('Bản giữa phiên: khối lượng chưa đủ ngày.');
  }
  if (co(rr) && rr < 1) {
    notes.push('R:R dưới 1: khoảng tới cắt lỗ lớn hơn khoảng tới mục tiêu.');
  }
  if (!co(rr)) {
    notes.push(escapeAttr(s.m_levels_note || 'Chưa có dữ liệu mức giá.'));
  }

  const pct = v => ((v - close) / close * 100).toFixed(1).replace('-', '−').replace('.', ',');
  let levelsHtml = '';
  if (close && (co(stop) || co(target))) {
    levelsHtml = `
      <div class="entry-levels">
        <div class="entry-level entry-level-rr">
          <div class="entry-level-label">Giá đóng cửa</div>
          <div class="entry-level-price">${fmtPrice(close)}</div>
        </div>
        ${co(stop) ? `
        <div class="entry-level entry-level-stop">
          <div class="entry-level-label">Cắt lỗ</div>
          <div class="entry-level-price">${fmtPrice(stop)}</div>
          <div class="entry-level-sub">${pct(stop)}%</div>
        </div>` : ''}
        ${co(target) ? `
        <div class="entry-level entry-level-target">
          <div class="entry-level-label">Mục tiêu</div>
          <div class="entry-level-price">${fmtPrice(target)}</div>
          <div class="entry-level-sub">+${pct(target)}%</div>
        </div>` : ''}
        ${co(rr) ? `
        <div class="entry-level entry-level-rr">
          <div class="entry-level-label">R:R</div>
          <div class="entry-level-price">1:${Number(rr).toFixed(2).replace('.', ',')}</div>
        </div>` : ''}
      </div>
    `;
  }

  return `
    <div class="entry-hint" style="border-left-color: var(--system);">
      <div class="entry-hint-head">
        <span class="entry-hint-signal" style="color: var(--system-active);">Mức tham khảo theo chiến lược</span>
        <span class="entry-hint-tag">Không phải lệnh</span>
      </div>
      <div class="entry-hint-detail">${notes.join(' ') || 'Cùng các mức với cột Cắt lỗ, Mục tiêu và R:R trong bảng.'}</div>
      ${levelsHtml}
    </div>
  `;
}

// ──────────── Ichimoku section in detail ────────────
function renderIchimokuSection(s) {
  // Only render if we're in Ichimoku strategy
  if (activeStrategy !== 'ichimoku') return '';
  if (s.m_tenkan == null || s.m_kijun == null) return '';

  const tkBullish = s.m_tenkan > s.m_kijun;
  const priceAboveCloud = s.close > s.m_cloud_top;
  const cloudBullish = s.m_senkou_a > s.m_senkou_b;

  return `
    <div class="dt-section">
      <div class="dt-section-title">Ichimoku Components</div>
      <table class="ich-table">
        <tr>
          <td class="ich-label">Tenkan-sen <span class="ich-color-dot" style="background: var(--up)"></span></td>
          <td class="ich-val">${fmtPrice(s.m_tenkan)}</td>
        </tr>
        <tr>
          <td class="ich-label">Kijun-sen <span class="ich-color-dot" style="background: var(--down)"></span></td>
          <td class="ich-val">${fmtPrice(s.m_kijun)}</td>
        </tr>
        <tr>
          <td class="ich-label">TK Cross</td>
          <td class="ich-val ${tkBullish ? 'up' : 'down'}">
            ${tkBullish ? '▲ Tenkan > Kijun' : '▼ Tenkan < Kijun'}
            <span class="ich-sub">+${(((s.m_tenkan - s.m_kijun) / s.m_kijun) * 100).toFixed(2).replace('.', ',')}%</span>
          </td>
        </tr>
        <tr class="ich-sep">
          <td class="ich-label">Cloud trên (Span A)</td>
          <td class="ich-val">${fmtPrice(s.m_senkou_a)}</td>
        </tr>
        <tr>
          <td class="ich-label">Cloud dưới (Span B)</td>
          <td class="ich-val">${fmtPrice(s.m_senkou_b)}</td>
        </tr>
        <tr>
          <td class="ich-label">Giá vs Cloud</td>
          <td class="ich-val ${priceAboveCloud ? 'up' : 'down'}">
            ${priceAboveCloud ? '▲ Trên Cloud' : '▼ Dưới Cloud'}
            <span class="ich-sub">${(s.m_cloud_distance_pct || 0).toFixed(2).replace('.', ',')}%</span>
          </td>
        </tr>
        <tr>
          <td class="ich-label">Trạng thái Cloud</td>
          <td class="ich-val ${cloudBullish ? 'up' : 'down'}">
            ${cloudBullish ? '▲ Bullish (A > B)' : '▼ Bearish (A < B)'}
          </td>
        </tr>
      </table>
    </div>
  `;
}

// ──────────── Fibonacci section in detail ────────────
function renderFiboSection(s) {
  const swing = s.m_fibo_swing;
  const supports = s.m_supports || [];
  const resistances = s.m_resistances || [];
  if (!swing || (supports.length === 0 && resistances.length === 0)) return '';

  const currentPrice = s.close;
  const dirLabel = swing.direction === 'up' ? '▲ Uptrend' : '▼ Downtrend';
  const dirColor = swing.direction === 'up' ? 'var(--up)' : 'var(--down)';
  const rangePct = ((swing.range / swing.low) * 100).toFixed(1);

  const allLevels = [
    ...resistances.map(r => ({ ...r, kind: 'resistance' })),
    { price: currentPrice, kind: 'current', label: 'Giá hiện tại' },
    ...supports.map(s => ({ ...s, kind: 'support' })),
  ];

  return `
    <div class="dt-section">
      <div class="dt-section-title">Fibonacci Retracement</div>
      <div class="fibo-swing-info">
        <div><span class="fibo-direction" style="color: ${dirColor}">${dirLabel}</span></div>
        <div>Swing: <span style="color: var(--down)">${fmtPrice(swing.low)}</span> ${swing.low_date} → <span style="color: var(--up)">${fmtPrice(swing.high)}</span> ${swing.high_date}</div>
        <div>Biên độ: <span style="color: var(--system-active)">${rangePct}%</span></div>
      </div>
      <div class="fibo-ladder">
        ${allLevels.map(lv => {
          if (lv.kind === 'current') {
            return `<div class="fibo-row fibo-current">
              <span class="fibo-label">${lv.label}</span>
              <span class="fibo-price">${fmtPrice(lv.price)}</span>
              <span class="fibo-dist">←</span>
            </div>`;
          }
          const goldenCls = lv.is_golden ? 'golden' : '';
          const kindCls = lv.kind === 'support' ? 'fibo-support' : 'fibo-resistance';
          const sign = lv.kind === 'support' ? '-' : '+';
          return `<div class="fibo-row ${kindCls} ${goldenCls}">
            <span class="fibo-label">
              ${lv.kind === 'support' ? 'Hỗ trợ' : 'Kháng cự'} ${lv.label}
              ${lv.is_golden ? '<span class="fibo-golden-tag">GOLDEN</span>' : ''}
            </span>
            <span class="fibo-price">${fmtPrice(lv.price)}</span>
            <span class="fibo-dist">${sign}${String(lv.distance_pct).replace('.', ',')}%</span>
          </div>`;
        }).join('')}
      </div>
    </div>
  `;
}

// ──────────── Export CSV ────────────
function exportCSV() {
  if (!state.filtered.length) return;
  const headers = ['Ticker', 'Sàn', 'Giá', '±5D%', 'KLGD', 'GTGD (tỷ)', 'Vol×', 'RSI', 'Điểm', 'Hạng'];
  const rows = state.filtered.map(s => [
    s.ticker, s.exchange, s.close, s.m_change_5d_pct,
    s.volume, ((s.close * s.volume * 1000) / 1e9).toFixed(2),
    s.m_vol_ratio, s.m_rsi14, s.total_score, s.rating,
  ]);
  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `signals_${state.currentDate}_${activeStrategy}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ──────────── Format helpers ────────────
function fmtPrice(p) {
  if (p == null) return '—';
  return p.toFixed(2).replace('.', ',');
}
function fmtVolume(v) {
  if (!v) return '—';
  if (v >= 1e6) return (v / 1e6).toFixed(2).replace('.', ',') + 'M';
  if (v >= 1e3) return (v / 1e3).toFixed(1).replace('.', ',') + 'K';
  return v.toString();
}
function fmtValue(price, volume) {
  if (!price || !volume) return '—';
  const v = price * volume * 1000;  // VND × number of shares
  if (v >= 1e12) return (v / 1e12).toFixed(2).replace('.', ',') + ' nghìn tỷ';
  if (v >= 1e9)  return (v / 1e9).toFixed(2).replace('.', ',') + ' tỷ';
  if (v >= 1e6)  return (v / 1e6).toFixed(1).replace('.', ',') + 'tr';
  return v.toFixed(0);
}
function formatDateLong(d) {
  if (!d) return '—';
  const date = new Date(d);
  // Dang ngan T2..T7/CN thay vi "Thứ Sáu". Ly do la be rong: <select> trong
  // panel bo loc chi co ~168px cho chu, ma "Thứ Sáu · 28/08/2026" can 168px va
  // "Thứ Sáu · 28/08/2026  (mới nhất)" can ~248px — tran ra ngoai cot 240px,
  // sinh thanh cuon ngang keo lech moi khoi khac trong panel.
  // T2..T7/CN la quy uoc quen thuoc o VN, khong mat thong tin nao.
  const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const day = days[date.getDay()];
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${day} · ${dd}/${mm}/${yyyy}`;
}

// ═══════════════════════════════════════════════════════════════
// TAB 6: TICKER ANALYZER — multi-strategy analysis for any ticker
// ═══════════════════════════════════════════════════════════════

const STRATEGY_INFO = {
  pre_breakout: {
    name: 'Pre-Breakout',
    icon: '🚀',
    desc: 'Phát hiện mã sắp break giá (10 tiêu chí)',
    badge: 'PB',
    color: 'pb',
    maxScore: 10,
  },
  golden_cross_long: {
    name: 'GC dài hạn (MA50×MA200)',
    icon: '📈',
    desc: 'Position trade dài hạn, đảo chiều trend',
    badge: 'GCL',
    color: 'gcl',
    maxScore: 5,
  },
  golden_cross_short: {
    name: 'GC ngắn hạn (MA10×MA20)',
    icon: '⚡',
    desc: 'Swing trade 2-4 tuần',
    badge: 'GCS',
    color: 'gcs',
    maxScore: 5,
  },
  ichimoku: {
    name: 'Ichimoku',
    icon: '☁',
    desc: 'Tenkan/Kijun + Cloud, xác nhận trend',
    badge: 'ICH',
    color: 'ich',
    maxScore: 5,
  },
};

// Build universe of all known tickers (from loaded source data)
function buildUniverseFromSourceData() {
  const tickers = new Set();
  for (const key of Object.keys(state.analyzer.sourceData)) {
    for (const s of (state.analyzer.sourceData[key]?.signals || [])) {
      tickers.add(s.ticker);
    }
  }
  // Also add hardcoded popular tickers in case they're not in any signal
  const popular = ['FPT','VNM','VCB','VIC','VHM','HPG','MWG','MSN','GAS','POW','BID','CTG','TCB','VPB','MBB','ACB','VRE','SAB','PNJ','SSI','VND','HCM','SHB','STB','TPB','HDB','OCB','EIB','LPB','VIB','GVR','PLX','BCM','REE','BMP','DGC','DHG','HSG','NKG','NLG','PDR','KDH','DXG','VCG','CEO','IDC','PVS','PVD','VEA','FRT','PNS','DGW','SAM','TLG','DBC','NTL','HAH','PHR','PVB','SIP','TNG','SHS','HUT','VNN','BMI'];
  popular.forEach(t => tickers.add(t));
  state.analyzer.universe = Array.from(tickers).sort();
}

// Search universe for matches
function searchTickerUniverse(query) {
  if (!query) return [];
  const q = query.toUpperCase();
  const matches = state.analyzer.universe.filter(t => t.startsWith(q));
  // Add tickers containing query (lower priority)
  if (matches.length < 8) {
    const contains = state.analyzer.universe.filter(t => !t.startsWith(q) && t.includes(q));
    matches.push(...contains);
  }
  return matches.slice(0, 8);
}

// Show suggestion dropdown
function renderAnalyzerSuggestions(query) {
  const box = document.getElementById('analyzer-suggestions');
  if (!box) return;
  const matches = searchTickerUniverse(query);
  if (!matches.length || !query) {
    box.classList.remove('show');
    box.innerHTML = '';
    return;
  }
  box.innerHTML = matches.map(t => {
    // Count strategies this ticker appears in
    let count = 0;
    for (const key of Object.keys(state.analyzer.sourceData)) {
      if ((state.analyzer.sourceData[key]?.signals || []).some(s => s.ticker === t)) count++;
    }
    const meta = count > 0 ? `${count}/4 chiến lược pass` : 'Không có tín hiệu';
    return `<div class="analyzer-suggestion" data-ticker="${t}">
      <span class="analyzer-suggestion-ticker">${t}</span>
      <span class="analyzer-suggestion-meta">${meta}</span>
    </div>`;
  }).join('');
  box.classList.add('show');
  // Bind clicks
  box.querySelectorAll('.analyzer-suggestion').forEach(el => {
    el.addEventListener('click', () => {
      const t = el.dataset.ticker;
      document.getElementById('analyzer-search').value = t;
      box.classList.remove('show');
      if (activeStrategy !== 'analyzer') {
        switchStrategy('analyzer');
      } else {
        analyzeTicker(t);
      }
    });
  });
}

// ── Recommendation engine ──
function buildRecommendation(passCount, hasAplus, primarySignal) {
  let cls, title, desc;
  const rsi = primarySignal?.m_rsi14 || 50;
  const supports = primarySignal?.m_supports || [];
  const nearestSup = supports[0];

  // Modifiers
  let warnings = [];

  // ── Relative strength vs VN-Index ──────────────────────────────────────
  // RS là yếu tố dự báo mạnh nhất trong các nghiên cứu momentum, nhưng nó KHÔNG
  // được cộng vào điểm số (điểm số thuộc về từng chiến lược). Ở đây nó điều
  // chỉnh mức độ tự tin của khuyến nghị.
  const rsRank = primarySignal?.m_rs_rank;
  if (typeof rsRank === 'number') {
    if (rsRank < 40) {
      warnings.push(`RS ${rsRank}/99 — mã đang YẾU hơn thị trường. Tín hiệu kỹ thuật ` +
                    `trên nền sức mạnh tương đối kém có tỷ lệ thất bại cao hơn đáng kể`);
    } else if (rsRank >= 80) {
      warnings.push(`RS ${rsRank}/99 — mã dẫn dắt, khoẻ hơn ${rsRank}% thị trường`);
    }
  }
  if (rsi > 75) warnings.push(`RSI ${rsi.toFixed(0)} — quá mua, cẩn trọng vào lệnh full size hoặc đợi pullback`);
  else if (rsi > 70) warnings.push(`RSI ${rsi.toFixed(0)} — gần quá mua, vào lệnh từ tốn`);
  if (rsi < 30) warnings.push(`RSI ${rsi.toFixed(0)} — quá bán, có thể có rebound nhưng risk cao`);
  if (nearestSup && nearestSup.distance_pct > 8) {
    warnings.push(`Cách hỗ trợ gần nhất ${nearestSup.distance_pct.toFixed(1).replace('.', ',')}% — R:R kém, đợi pullback về hỗ trợ`);
  }
  if (primarySignal?.m_upcoming_event) {
    const ev = primarySignal.m_upcoming_event;
    warnings.push(`Sự kiện sắp tới: ${ev.type} ${ev.ratio || ''} (ex-date ${ev.ex_date}) — giá có thể adjust`);
  }

  // Muc do khop, KHONG phai khuyen nghi.
  //
  // Ban cu doi so chien luoc khop thanh "MUA MẠNH" / "MUA" kem ty trong %NAV.
  // Hai ly do bo:
  //   1. So theo doi ket qua (web/data/outcomes/latest.json) chua cho thay
  //      chien luoc nao khac chon ngau nhien — khoang tin cay 95% deu chua 0.
  //      Nhan "MUA MẠNH" noi nhieu hon muc du lieu cho phep.
  //   2. Ty trong suy tu SO chien luoc khop, trong khi bon chien luoc cung nhom
  //      xu huong, tuong quan cao. Ty trong dung nghia phai tinh tu khoang cach
  //      cat lo, viec do chua lam nen khong hien so nao con hon hien so sai.
  const stars = '';
  const position = null;
  title = passCount > 0 ? `Khớp ${passCount}/4 chiến lược` : 'Không có tín hiệu';
  if (passCount === 4) {
    cls = 'rec-strong-buy';
    desc = 'Mã xuất hiện ở cả 4 chiến lược' + (hasAplus >= 2 ? ', nhiều hạng A+' : '') + '. ' +
           'Bốn chiến lược này cùng nhóm xu hướng nên tương quan cao, ' +
           'không phải 4 nguồn xác nhận độc lập.';
  } else if (passCount === 3) {
    cls = 'rec-buy';
    desc = 'Mã xuất hiện ở 3/4 chiến lược' + (hasAplus >= 1 ? ', có ít nhất một hạng A+' : '') + '. ' +
           'Các chiến lược cùng nhóm xu hướng nên tương quan cao với nhau.';
  } else if (passCount === 2) {
    cls = 'rec-watch';
    desc = 'Mã xuất hiện ở 2/4 chiến lược.';
  } else if (passCount === 1) {
    cls = 'rec-weak';
    desc = 'Mã chỉ xuất hiện ở 1/4 chiến lược.';
  } else {
    cls = 'rec-avoid';
    desc = 'Mã không xuất hiện trong chiến lược nào. Có thể chưa có cấu hình kỹ thuật rõ ràng, hoặc thanh khoản thấp.';
  }
  desc += ' Đây là mức độ khớp tín hiệu, không phải khuyến nghị mua.';

  // Boi canh thi truong: neu ra nhu mot canh bao, khong con nhan vao ty trong.
  const ctx = state.marketContext;
  if (ctx && ctx.available && ctx.position_size_multiplier < 1) {
    warnings.unshift(
      `Bối cảnh thị trường ${ctx.regime === 'risk_off' ? 'bất lợi' : 'trung tính'}. ${ctx.label}`
    );
  }

  // Độ rộng thị trường: chỉ số có thể được kéo bởi vài mã vốn hoá lớn trong
  // khi đa số cổ phiếu đã giảm.
  const breadth = ctx?.breadth?.pct_above_ma50;
  if (typeof breadth === 'number' && breadth < 35) {
    warnings.push(`Độ rộng yếu — chỉ ${breadth}% số mã nằm trên MA50`);
  }

  return { cls, stars, title, desc, position, warnings };
}

// Compute entry levels for analyzer (similar to existing detail panel)
/**
 * Kế hoạch vào lệnh.
 *
 * LỖI ĐÃ SỬA — LỜI KHUYÊN TỰ MÂU THUẪN:
 *   Bản cũ luôn đặt entry tại Fibonacci golden support, tức THẤP HƠN giá hiện
 *   tại, trong khi Pre-Breakout lại đi tìm mã ĐANG cách đỉnh 20 phiên ≤ 3%.
 *   Người dùng làm theo sẽ hoặc không bao giờ khớp lệnh (giá chạy tiếp), hoặc
 *   nếu giá về tới đó thì setup breakout đã hỏng rồi.
 *   Stop lại lấy hỗ trợ SÂU NHẤT trong 3 mức — có khi −15% dưới entry, gấp đôi
 *   rủi ro mà người dùng nghĩ mình đang nhận.
 *
 * Cách làm mới — hai kịch bản, và nói thẳng đang dùng cái nào:
 *   BREAKOUT (giá sát đỉnh) : mua khi vượt đỉnh; stop = max(hỗ trợ gần, 2×ATR)
 *   PULLBACK (giá xa đỉnh)  : chờ về vùng hỗ trợ mới mua
 *
 * Stop luôn bị chặn ở mức lỗ tối đa, và kế hoạch bị TỪ CHỐI nếu R:R quá thấp —
 * thà không đưa lời khuyên còn hơn đưa lời khuyên xấu.
 */
const MAX_STOP_PCT = 0.08;        // không bao giờ đề xuất cắt lỗ quá 8%
const MIN_ACCEPTABLE_RR = 1.5;

function computeAnalyzerLevels(s) {
  if (!s) return null;
  const supports = s.m_supports || [];
  const resistances = s.m_resistances || [];
  const price = s.close;
  if (!price) return null;

  const high20 = s.m_high20;
  const atrPct = (s.m_atr_pct || 2.5) / 100;
  const nearestSup = supports[0];
  const nearestRes = resistances[0];

  // Cách đỉnh 20 phiên bao nhiêu % — đây là thứ quyết định kịch bản
  const distToHigh = high20 ? (high20 - price) / price * 100 : null;
  const isBreakoutSetup = distToHigh !== null && distToHigh <= 3;

  let entry, stop, mode, entryNote;

  if (isBreakoutSetup) {
    mode = 'breakout';
    entry = high20 * 1.005;      // đệm 0,5% phòng phá vỡ giả
    entryNote = `Mua khi vượt đỉnh 20 phiên (${fmtPrice(high20)})`;
    const atrStop = entry * (1 - 2 * atrPct);
    const supStop = nearestSup ? nearestSup.price : atrStop;
    stop = Math.max(atrStop, supStop);   // lấy mức chặt hơn
  } else {
    mode = 'pullback';
    const golden = supports.find(x => x.is_golden);
    entry = golden ? golden.price : (nearestSup ? nearestSup.price : price * 0.97);
    const away = (price - entry) / price * 100;
    entryNote = `Chờ giá chỉnh về vùng hỗ trợ (còn ${away.toFixed(1).replace('.', ',')}% nữa)`;
    const deeper = supports.find(x => x.price < entry * 0.99);
    stop = deeper ? deeper.price : entry * (1 - 2 * atrPct);
  }

  // Chặn cứng mức lỗ tối đa — bản cũ có thể cho stop −15%
  stop = Math.max(stop, entry * (1 - MAX_STOP_PCT));

  const target = nearestRes && nearestRes.price > entry * 1.02
    ? nearestRes.price
    : entry * 1.08;

  const riskPct = (entry - stop) / entry * 100;
  const gainPct = (target - entry) / entry * 100;
  const rr = riskPct > 0.1 ? gainPct / riskPct : 0;

  return {
    entry, stop, target, riskPct, gainPct, rr, mode, entryNote,
    acceptable: rr >= MIN_ACCEPTABLE_RR,
    rejectReason: rr < MIN_ACCEPTABLE_RR
      ? `R:R chỉ ${rr.toFixed(1)} — dưới ngưỡng ${MIN_ACCEPTABLE_RR}, không đáng vào lệnh`
      : null,
  };
}

// ── Main analyzer entry point ──
// ──────────── Luan diem ca nhan (§11.1, quyet dinh §14.1) ────────────
//
// Luu trong localStorage cua chinh trinh duyet nay. He qua phai noi ro ra man
// hinh, khong giau: chi co tren MAY NAY va TRINH DUYET NAY, xoa du lieu site
// la mat. Co nut xuat/nhap tep de mang sang may khac.
//
// Khac voi prefSet: o kia ghi hong thi im lang cho qua, vi mat mot lua chon
// giao dien khong he gi. O DAY thi khac — day la chu nguoi dung vua go, ghi
// hong ma im lang la lua ho rang da luu.
const THESIS_PREFIX = PREF_PREFIX + 'thesis:';

function thesisLoad(ticker) {
  try {
    const raw = localStorage.getItem(THESIS_PREFIX + ticker);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Tra ve true neu ghi duoc. Goi phai bao cho nguoi dung khi false. */
function thesisSave(ticker, data) {
  try {
    const empty = !data.thesis?.trim() && !data.sell?.trim();
    if (empty) localStorage.removeItem(THESIS_PREFIX + ticker);
    else localStorage.setItem(THESIS_PREFIX + ticker, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

function thesisAll() {
  const out = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(THESIS_PREFIX)) {
        out[k.slice(THESIS_PREFIX.length)] = JSON.parse(localStorage.getItem(k));
      }
    }
  } catch { /* khong doc duoc thi tra ve nhung gi da gom duoc */ }
  return out;
}

function renderThesisBox(ticker) {
  const d = thesisLoad(ticker) || {};
  const when = d.updated ? `Đã lưu ${escapeAttr(d.updated)}` : 'Chưa có ghi chú';
  return `<div class="thesis" id="thesis-box" data-ticker="${escapeAttr(ticker)}">
    <div class="analyzer-section-title">Luận điểm và điều kiện bán</div>
    <div class="thesis-grid">
      <label class="thesis-field">
        <span class="thesis-label">Vì sao mua ${escapeAttr(ticker)}</span>
        <textarea id="thesis-why" rows="4" placeholder="Luận điểm của bạn — thứ sẽ đọc lại khi giá đi ngược.">${escapeAttr(d.thesis || '')}</textarea>
      </label>
      <label class="thesis-field">
        <span class="thesis-label">Bán khi nào</span>
        <textarea id="thesis-sell" rows="4" placeholder="Điều kiện bán, viết trước khi vào lệnh.">${escapeAttr(d.sell || '')}</textarea>
      </label>
    </div>
    <div class="thesis-foot">
      <span class="thesis-status" id="thesis-status">${when}</span>
      <span class="thesis-note">Chỉ lưu trên trình duyệt này — xóa dữ liệu site là mất.</span>
      <button type="button" class="link-btn" id="thesis-export">Xuất tệp</button>
      <button type="button" class="link-btn" id="thesis-import">Nhập tệp</button>
    </div>
  </div>`;
}

function bindThesisBox(ticker) {
  const box = document.getElementById('thesis-box');
  if (!box || box.dataset.ticker !== ticker) return;
  const why = document.getElementById('thesis-why');
  const sell = document.getElementById('thesis-sell');
  const status = document.getElementById('thesis-status');

  const save = () => {
    const now = new Date().toLocaleString('vi-VN', { hour12: false });
    const ok = thesisSave(ticker, { thesis: why.value, sell: sell.value, updated: now });
    if (ok) {
      status.classList.remove('thesis-failed');
      status.textContent = (why.value.trim() || sell.value.trim())
        ? `Đã lưu ${now}` : 'Chưa có ghi chú';
    } else {
      // Khong im lang: nguoi dung vua go chu va dang tin rang no duoc giu.
      status.classList.add('thesis-failed');
      status.textContent = 'KHÔNG lưu được — trình duyệt đang chặn lưu trữ của trang này. '
        + 'Hãy copy nội dung ra nơi khác trước khi rời trang.';
    }
  };
  const debounced = debounce(save, 600);
  [why, sell].forEach(el => {
    el.addEventListener('input', debounced);
    el.addEventListener('blur', save);
  });

  document.getElementById('thesis-export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ schema: 1, exported: new Date().toISOString(), thesis: thesisAll() }, null, 2)],
      { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `luan-diem-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  document.getElementById('thesis-import').addEventListener('click', () => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'application/json,.json';
    inp.addEventListener('change', async () => {
      const f = inp.files?.[0];
      if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        const items = data.thesis || {};
        let n = 0;
        // Ghi de theo tung ma, KHONG xoa sach roi nhap lai: ghi chu chi co o
        // may nay ma tep nhap khong co thi van phai con nguyen.
        for (const [t, v] of Object.entries(items)) {
          if (v && (v.thesis || v.sell) && thesisSave(t, v)) n++;
        }
        status.classList.remove('thesis-failed');
        status.textContent = `Đã nhập ${n} mã. Mở lại mã để thấy nội dung mới.`;
        if (items[ticker]) {
          why.value = items[ticker].thesis || '';
          sell.value = items[ticker].sell || '';
        }
      } catch (e) {
        status.classList.add('thesis-failed');
        status.textContent = `Tệp không đọc được: ${e.message}`;
      }
    });
    inp.click();
  });
}

/**
 * Goc dai han cua man Chi tiet ma (§11.1): 4 chieu kem tung chi tieu va
 * percentile, chi tieu thieu, dinh gia.
 *
 * Doc nguyen tu web/data/quality/latest.json + valuation/latest.json qua
 * window.QV (web/shared/quality-view.js) — cung tu vung, cung cach dinh dang
 * voi man Watchlist, khong chep lai nhan hay nguong.
 */
function renderLongTerm(ticker, q, qMeta, val) {
  if (!q) {
    // Khong co diem 4 chieu nhung VAN co the co dinh gia: hai tep doc lap nhau,
    // giau khoi dinh gia chi vi thieu diem chat luong la bo mat du lieu da co.
    return `<div class="analyzer-longterm">
      <div class="analyzer-section-title">Góc dài hạn</div>
      <p class="muted">${escapeAttr(ticker)} không nằm trong universe chấm chất lượng
        (${qMeta?.universe_size || '100'} mã vốn hóa lớn nhất, chấm hằng tuần),
        nên chưa có điểm 4 chiều. Phần trên vẫn dùng được: đó là tín hiệu kỹ thuật của phiên.</p>
      ${val ? renderValuationBlock(null, val) : ''}
    </div>`;
  }
  const QV = window.QV;
  const spec = (qMeta?.model_specs || {})[q.model] || {};
  const th = qMeta?.thresholds;

  const bars = QV.DIMS.map(d => `<div class="lt-dim">
      <span class="lt-dim-name">${QV.DIM_LABEL[d]}</span>
      ${QV.dimBar(q, d, th)}
    </div>`).join('');

  const sections = ['quality', 'growth', 'resilience'].map(d => {
    const dim = q.dims?.[d] || {};
    const table = QV.metricsTable(q, spec[d]);
    const missing = (dim.missing || []).map(k => QV.metricLabel(k)).join(', ');
    return `<div class="lt-section">
      <div class="lt-section-title">${QV.DIM_LABEL[d]}:
        <b>${dim.score == null ? '—' : Math.round(dim.score)}</b>
        <small>· phủ ${Math.round((dim.coverage || 0) * 100)}%</small></div>
      ${table || '<p class="muted">Mô hình ngành chưa kích hoạt trong dữ liệu tuần này.</p>'}
      ${missing ? `<p class="muted">Chỉ tiêu thiếu: ${escapeAttr(missing)}</p>` : ''}
    </div>`;
  }).join('');

  const gov = q.dims?.governance || {};
  const flags = QV.flagList(q, qMeta?.governance_penalty);
  const govMissing = (gov.missing || [])
    .map(k => QV.MISSING_GOV_LABEL[k] || k).join(', ');

  return `<div class="analyzer-longterm">
    <div class="analyzer-section-title">Góc dài hạn</div>
    <div class="lt-head">
      ${QV.statusBadge(q.status)}
      <span class="lt-model">${escapeAttr(QV.MODEL_LABEL[q.model] || q.model || '—')}
        · ${escapeAttr((q.industry || '').replace(/_/g, ' '))}</span>
      <span class="wl-period">BCTC năm ${escapeAttr(q.latest_annual || '—')}
        · quý ${escapeAttr(q.latest_quarter || '—')}</span>
    </div>
    <div class="band-reason">${escapeAttr(q.reason || '')}</div>
    <div class="lt-dims">${bars}</div>
    ${sections}
    <div class="lt-section">
      <div class="lt-section-title">${QV.DIM_LABEL.governance}:
        <b>${gov.score ?? '—'}</b>
        <small>· phủ ${Math.round((gov.coverage || 0) * 100)}%</small></div>
      ${flags || '<p class="muted">Không có cờ quản trị.</p>'}
      ${govMissing ? `<p class="muted">Thiếu dữ liệu cho: ${escapeAttr(govMissing)}</p>` : ''}
      ${QV.notEvaluated({ ...(qMeta?.governance_not_evaluated || {}),
                          ...(qMeta?.veto_not_evaluated || {}),
                          // Chỉ ngân hàng mới thiếu hai chỉ tiêu chất lượng tài sản;
                          // hiện dòng này cho mã phi ngân hàng là nói sai.
                          ...(q.model === 'BANK' ? (qMeta?.bank_not_evaluated || {}) : {}) })}
      ${q.veto ? `<p class="wl-veto">Veto: ${escapeAttr(q.veto)}</p>` : ''}
    </div>
    ${renderValuationBlock(q.valuation, val)}
  </div>`;
}

/**
 * Khoi dinh gia. `band` lay tu tep chat luong (da qua lop chan §9), phan chi
 * tiet phuong phap lay tu tep dinh gia. Khi engine chan cong bo huong (nhom
 * tai chinh, hoac chi mot phuong phap) thi `guard_reason` phai hien ra —
 * chi in "Chua co" ma khong noi vi sao la giau mat ly do.
 */
function renderValuationBlock(band, val) {
  const QV = window.QV;
  const methods = (val?.method_details || []).map(m =>
    `<tr><td>${escapeAttr(m.method)}<small> ${m.weight}%</small></td>
       <td class="td-num">${m.fair_value == null ? '—' : Math.round(m.fair_value).toLocaleString('vi-VN')}</td>
       <td class="td-num">${m.upside_pct == null ? '—' : `${m.upside_pct > 0 ? '+' : ''}${QV.nf1.format(m.upside_pct)}%`}</td></tr>`).join('');
  const warns = (val?.warnings || []).map(w => `<li>${escapeAttr(w)}</li>`).join('');

  // `band` do tep chat luong cap (da qua lop chan §9). Ma ngoai universe cham
  // chat luong thi KHONG co band — khi do dung in "Chua co", vi nghia cua no la
  // "dinh gia khong du tin cay", con o day chi la "chua ai cham".
  const bandRow = band
    ? `<div class="lt-band">${QV.bandBadge(band)}
        ${band.upside_pct == null ? '' :
          `<span class="wl-upside">${band.upside_pct > 0 ? '+' : ''}${QV.nf1.format(band.upside_pct)}%</span>`}
        ${band.confidence == null ? '' : `<small class="muted">tin cậy ${Math.round(band.confidence)}%</small>`}
      </div>
      ${band.reason ? `<p class="muted">${escapeAttr(band.reason)}</p>` : ''}`
    : `<p class="muted">Mã này không được chấm chất lượng nên chưa có mức định giá
        theo §9. Dưới đây là kết quả thô của mô hình định giá.</p>`;

  return `<div class="lt-section">
    <div class="lt-section-title">Định giá</div>
    ${bandRow}
    ${val?.guard_reason ? `<p class="lt-guard">${escapeAttr(val.guard_reason)}</p>` : ''}
    ${methods ? `<table class="wl-metrics"><thead><tr>
        <th>Phương pháp</th><th class="th-num">Giá trị hợp lý</th><th class="th-num">Upside</th>
      </tr></thead><tbody>${methods}</tbody></table>` : ''}
    ${warns ? `<details class="lt-warnings"><summary>Cảnh báo của mô hình định giá
        (${(val.warnings || []).length})</summary><ul>${warns}</ul></details>` : ''}
    <p class="detail-disclaimer">Định giá là ước lượng theo mô hình, không phải khuyến nghị đầu tư.</p>
  </div>`;
}

/**
 * Bieu do ky thuat cho man Chi tiet ma: ba tang chung mot truc thoi gian.
 *
 *   Gia      — nen + cap MA dang chon (MA7 x MA25 mac dinh, hoac MA20 x MA50)
 *              + diem giao cat cua cap do (tam giac len/xuong)
 *   Khoi luong — cot KL + MA20 cua KL (tinh CA phien hien tai, nhu bang dien)
 *   MACD     — DIF, DEA va cot MACD = DIF - DEA (12, 26, 9)
 *
 * SVG noi tuyen, khong thu vien. Moi chi bao tinh o backend tren TOAN BO lich
 * su (ohlc_export.py) roi moi cat 60 phien — tinh lai o day tu 60 phien se lech,
 * nhat la MACD.
 *
 * Mau (CLAUDE.md §9 — 5 mau trang thai gia CHI cho gia va bien dong gia):
 *   - nen: gia -> --up/--down
 *   - cot KL: to theo chieu nen CUNG phien, tuc la bien dong gia phien do
 *   - cot MACD, tam giac giao cat, so MACD: KHONG phai gia -> thang do sang
 *     va --focus. Dau cua MACD da nam o vi tri tren/duoi truc 0; chieu cat da
 *     nam o hinh tam giac len/xuong — khong can mau de mang nghia.
 * Duong MA va DIF/DEA: "nhanh = net lien, cham = net dut" la ngon ngu chung
 * cho ca ba cap, nen doc duoc ca khi khong phan biet mau.
 *
 * Chu (truc, nhan) nam o HTML chu khong trong SVG: SVG dung
 * preserveAspectRatio="none" de gian theo be rong, chu trong do se bi keo meo.
 * Nhan truc nam trong mot cot rieng ben phai (.cd-plot padding-right), KHONG
 * de len vung ve: de len thi che mat may cay nen cuoi — dung phien can doc nhat.
 */
const CD = { W: 720, PAD_L: 4, PAD_R: 4, H_PRICE: 240, H_VOL: 70, H_MACD: 90, PAD_Y: 8 };
const MA_PAIRS = {
  ma7:  { fast: 'ma7',  slow: 'ma25', label: 'MA7 × MA25' },
  ma20: { fast: 'ma20', slow: 'ma50', label: 'MA20 × MA50' },
};

const isNum = v => typeof v === 'number' && Number.isFinite(v);

function cdPairFor(series) {
  // Du lieu schema cu (chua co MA7/MA25) -> roi ve MA20 x MA50 thay vi ve
  // mot bieu do trong.
  const want = prefGet('cd-pair', 'ma7');
  const pair = MA_PAIRS[want] ? want : 'ma7';
  return Array.isArray(series?.[MA_PAIRS[pair].fast]) ? pair : 'ma20';
}

/**
 * Giao cat cua cap MA: [{i, dir}] voi dir +1 cat len, -1 cat xuong.
 *
 * Uu tien danh sach backend xuat (`x7_25`, `x20_50`): no tinh tren MA CHUA lam
 * tron. Tu do tren mang 2 chu so o day se truot diem cat mot phien moi khi hai
 * duong sat nhau (lech o 6/31 ma khi do ngay 05/10/2026). Tu do chi la duong
 * lui cho tep schema cu, va dung CUNG dinh nghia voi backend: "tren" la
 * fast > slow, cat la luc trang thai do doi.
 */
function cdCrosses(series, P) {
  const key = `x${P.fast.slice(2)}_${P.slow.slice(2)}`;
  if (Array.isArray(series?.[key])) return series[key].map(([i, dir]) => ({ i, dir }));
  const fast = series?.[P.fast] || [], slow = series?.[P.slow] || [];
  const out = [];
  for (let i = 1; i < fast.length; i++) {
    if (![fast[i - 1], slow[i - 1], fast[i], slow[i]].every(isNum)) continue;
    const was = fast[i - 1] > slow[i - 1], now = fast[i] > slow[i];
    if (was !== now) out.push({ i, dir: now ? 1 : -1 });
  }
  return out;
}

function cdScale(n, H, lo, hi) {
  const plotW = CD.W - CD.PAD_L - CD.PAD_R, plotH = H - 2 * CD.PAD_Y;
  const span = (hi - lo) || 1;
  return {
    x: i => CD.PAD_L + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW),
    y: v => CD.PAD_Y + (1 - (v - lo) / span) * plotH,
    step: plotW / n,
    pct: (px, total) => (px / total * 100).toFixed(2) + '%',
  };
}

/** Duong co the dut quang (chua du cua so) — tach doan, khong noi qua khoang trong. */
function cdLine(arr, sc, cls) {
  const segs = [];
  let cur = [];
  (arr || []).forEach((v, i) => {
    if (isNum(v)) cur.push(`${sc.x(i).toFixed(1)},${sc.y(v).toFixed(1)}`);
    else if (cur.length) { segs.push(cur); cur = []; }
  });
  if (cur.length) segs.push(cur);
  return segs.filter(g => g.length > 1)
    .map(g => `<polyline class="${cls}" points="${g.join(' ')}" fill="none"/>`).join('');
}

function cdBars(vals, sc, base, clsOf, wRatio = 0.62) {
  const w = Math.max(1.2, Math.min(7, sc.step * wRatio));
  return vals.map((v, i) => {
    if (!isNum(v)) return '';
    const y0 = sc.y(base), y1 = sc.y(v);
    const top = Math.min(y0, y1), h = Math.max(0.8, Math.abs(y1 - y0));
    return `<rect class="${clsOf(v, i)}" x="${(sc.x(i) - w / 2).toFixed(1)}" y="${top.toFixed(1)}"`
      + ` width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`;
  }).join('');
}

/** Nhan truc o le phai, dat bang % chieu cao de khop SVG gian. */
function cdAxis(vals, sc, H, fmt) {
  return vals.map(v => `<span class="cd-tick" style="top:${sc.pct(sc.y(v), H)}">${fmt(v)}</span>`).join('');
}

const candleCls = (o, c) => (c > o ? 'up' : c < o ? 'down' : 'ref');

function fmtVolShort(v) {
  if (!isNum(v)) return '—';
  if (v >= 1e6) return (v / 1e6).toFixed(2).replace('.', ',') + ' tr';
  if (v >= 1e3) return (v / 1e3).toFixed(0) + ' k';
  return String(v);
}
// MACD cua ma gia thap nho tu 0,0x — can 3 chu so thap phan moi doc duoc.
const fmtMacd = v => (isNum(v) ? (v >= 0 ? '+' : '') + v.toFixed(3).replace('.', ',') : '—');

function renderTechChart(series, ticker) {
  if (!series || !series.c || series.c.length < 2) {
    return '<p class="muted">Chưa có dữ liệu nến cho mã này.</p>';
  }
  const n = series.c.length;
  const pairKey = cdPairFor(series);
  const P = MA_PAIRS[pairKey];
  const fast = series[P.fast] || [], slow = series[P.slow] || [];
  const hasMa7 = Array.isArray(series.ma7);
  const hasVol = Array.isArray(series.v);
  const hasMacd = Array.isArray(series.dif);

  // ── Gia: thang phu ca nen lan hai duong MA dang hien
  const pool = [...series.h, ...series.l, ...fast, ...slow].filter(isNum);
  const lo = Math.min(...pool), hi = Math.max(...pool);
  const sp = cdScale(n, CD.H_PRICE, lo, hi);
  const bodyW = Math.max(1.5, Math.min(7, sp.step * 0.62));
  const candles = series.c.map((c, i) => {
    const o = series.o[i], h = series.h[i], l = series.l[i];
    if (![o, h, l, c].every(isNum)) return '';
    const cls = candleCls(o, c);
    const top = sp.y(Math.max(o, c)), bot = sp.y(Math.min(o, c)), cx = sp.x(i);
    return `<line class="cd-wick ${cls}" x1="${cx.toFixed(1)}" y1="${sp.y(h).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${sp.y(l).toFixed(1)}"/>`
      + `<rect class="cd-body ${cls}" x="${(cx - bodyW / 2).toFixed(1)}" y="${top.toFixed(1)}"`
      + ` width="${bodyW.toFixed(1)}" height="${Math.max(1, bot - top).toFixed(1)}"/>`;
  }).join('');
  const crosses = cdCrosses(series, P);
  const marks = crosses.map(({ i, dir }) => {
    const yv = dir > 0 ? sp.y(series.l[i]) : sp.y(series.h[i]);
    const label = `${P.fast.toUpperCase()} cắt ${dir > 0 ? 'lên' : 'xuống'} ${P.slow.toUpperCase()} ngày ${series.dates?.[i] || ''}`;
    return `<span class="cd-mark ${dir > 0 ? 'up' : 'down'}" title="${escapeAttr(label)}"
      style="left:${sp.pct(sp.x(i), CD.W)};top:${sp.pct(yv, CD.H_PRICE)}">${dir > 0 ? '▲' : '▼'}</span>`;
  }).join('');
  const gridP = [hi, (hi + lo) / 2, lo];
  const priceSvg = `<svg class="cd-chart cd-svg-price" viewBox="0 0 ${CD.W} ${CD.H_PRICE}" preserveAspectRatio="none"
      role="img" aria-label="Nến ${n} phiên của ${escapeAttr(ticker)} kèm ${P.label}, ${crosses.length} lần giao cắt">
      ${gridP.map(v => `<line class="cd-grid" x1="0" x2="${CD.W}" y1="${sp.y(v).toFixed(1)}" y2="${sp.y(v).toFixed(1)}"/>`).join('')}
      ${cdLine(slow, sp, 'cd-ma cd-ma-slow')}${cdLine(fast, sp, 'cd-ma cd-ma-fast')}${candles}
    </svg>`;

  // ── Khoi luong
  let volPane = '';
  if (hasVol) {
    const vmax = Math.max(...series.v.filter(isNum), ...(series.vma20 || []).filter(isNum)) || 1;
    const sv = cdScale(n, CD.H_VOL, 0, vmax);
    volPane = `<div class="cd-pane">
      <div class="cd-readout" data-pane="vol"></div>
      <div class="cd-plot" style="--h:${CD.H_VOL}px">
        <div class="cd-area">
          <svg class="cd-chart" viewBox="0 0 ${CD.W} ${CD.H_VOL}" preserveAspectRatio="none" role="img"
               aria-label="Khối lượng ${n} phiên và đường trung bình 20 phiên">
            ${cdBars(series.v, sv, 0, (v, i) => `cd-vol ${candleCls(series.o[i], series.c[i])}`)}
            ${cdLine(series.vma20, sv, 'cd-vma')}
          </svg>
          <div class="cd-vline" hidden></div>
        </div>
        ${cdAxis([vmax], sv, CD.H_VOL, fmtVolShort)}
      </div></div>`;
  }

  // ── MACD: thang doi xung quanh 0 de cot am/duong so sanh duoc bang mat
  let macdPane = '';
  if (hasMacd) {
    const m = Math.max(...[...series.dif, ...series.dea, ...series.macd].filter(isNum).map(Math.abs)) || 1;
    const sm = cdScale(n, CD.H_MACD, -m, m);
    macdPane = `<div class="cd-pane">
      <div class="cd-readout" data-pane="macd"></div>
      <div class="cd-plot" style="--h:${CD.H_MACD}px">
        <div class="cd-area">
          <svg class="cd-chart" viewBox="0 0 ${CD.W} ${CD.H_MACD}" preserveAspectRatio="none" role="img"
               aria-label="MACD 12, 26, 9 trong ${n} phiên">
            <line class="cd-grid" x1="0" x2="${CD.W}" y1="${sm.y(0).toFixed(1)}" y2="${sm.y(0).toFixed(1)}"/>
            ${cdBars(series.macd, sm, 0, v => `cd-hist ${v >= 0 ? 'pos' : 'neg'}`, 0.5)}
            ${cdLine(series.dea, sm, 'cd-ma cd-ma-slow')}${cdLine(series.dif, sm, 'cd-ma cd-ma-fast')}
          </svg>
          <div class="cd-vline" hidden></div>
        </div>
        ${cdAxis([m, 0, -m], sm, CD.H_MACD, v => (v === 0 ? '0' : fmtMacd(v)))}
      </div></div>`;
  }

  const legacyNote = (!hasVol || !hasMacd || !hasMa7)
    ? `<p class="cd-note">MA7/MA25, khối lượng và MACD sẽ có sau lượt quét hằng ngày tới — tệp nến hiện tại còn ở định dạng cũ.</p>`
    : '';
  const d0 = series.dates?.[0] || '', d1 = series.dates?.[n - 1] || '';
  const chips = Object.entries(MA_PAIRS).map(([k, p]) => {
    const disabled = k === 'ma7' && !hasMa7;
    return `<button type="button" class="chip${k === pairKey ? ' active' : ''}" data-cd-pair="${k}"
      aria-pressed="${k === pairKey}"${disabled ? ' disabled title="Chưa có dữ liệu MA7/MA25"' : ''}>${p.label}</button>`;
  }).join('');

  return `<div class="cd-wrap" data-cd-ticker="${escapeAttr(ticker)}">
    <div class="cd-toolbar">
      <div class="chip-row cd-pairs" role="group" aria-label="Cặp đường trung bình">${chips}</div>
      <span class="cd-range">${escapeAttr(d0)} → ${escapeAttr(d1)} · ${n} phiên · ${fmtPriceUnit()}</span>
    </div>
    <div class="cd-pane">
      <div class="cd-readout" data-pane="price"></div>
      <div class="cd-plot" style="--h:${CD.H_PRICE}px" tabindex="0"
           aria-label="Di chuột hoặc dùng phím mũi tên để xem từng phiên">
        <div class="cd-area">${priceSvg}${marks}<div class="cd-vline" hidden></div></div>
        ${cdAxis(gridP, sp, CD.H_PRICE, fmtQuote)}
      </div>
    </div>
    ${volPane}${macdPane}${legacyNote}
  </div>`;
}

/**
 * Gan tuong tac sau khi HTML da vao DOM: crosshair doc chung cho ca ba tang,
 * dong so lieu phia tren moi tang doi theo phien dang tro, va nut doi cap MA.
 * Mac dinh (khong tro) hien phien cuoi — chinh la phien nguoi doc can nhat.
 */
function bindTechChart(box, series, ticker) {
  const wrap = box.querySelector('.cd-wrap');
  if (!wrap || !series?.c) return;
  const n = series.c.length;
  const P = MA_PAIRS[cdPairFor(series)];
  const sc = cdScale(n, 1, 0, 1);
  const out = sel => wrap.querySelector(`.cd-readout[data-pane="${sel}"]`);
  const kv = (k, v, cls = '') => `<span class="cd-kv ${cls}"><b>${k}</b> ${v}</span>`;

  const show = (i, hovering) => {
    const o = series.o[i], c = series.c[i], prev = series.c[i - 1];
    const chg = isNum(prev) && isNum(c) ? (c / prev - 1) * 100 : null;
    const f = series[P.fast]?.[i], s = series[P.slow]?.[i];
    const gap = isNum(f) && isNum(s) ? (f / s - 1) * 100 : null;
    const dir = isNum(chg) ? (chg > 0 ? 'up' : chg < 0 ? 'down' : '') : '';
    const p = out('price');
    if (p) p.innerHTML = `<span class="cd-date">${escapeAttr(series.dates?.[i] || '')}</span>`
      + kv('O', fmtQuote(o)) + kv('H', fmtQuote(series.h[i])) + kv('L', fmtQuote(series.l[i]))
      + kv('C', fmtQuote(c) + (isNum(chg) ? ` (${chg >= 0 ? '+' : ''}${chg.toFixed(2).replace('.', ',')}%)` : ''), dir)
      + kv(P.fast.toUpperCase(), fmtQuote(f), 'k-fast') + kv(P.slow.toUpperCase(), fmtQuote(s), 'k-slow')
      + (isNum(gap) ? kv('Chênh', `${gap >= 0 ? '+' : ''}${gap.toFixed(2).replace('.', ',')}%`) : '');
    const v = out('vol');
    if (v) {
      const r = isNum(series.v[i]) && isNum(series.vma20?.[i]) && series.vma20[i] > 0
        ? ` · ${(series.v[i] / series.vma20[i]).toFixed(2).replace('.', ',')}× TB` : '';
      v.innerHTML = kv('KL', fmtVolShort(series.v[i]) + r) + kv('MA20 KL', fmtVolShort(series.vma20?.[i]), 'k-vma');
    }
    const m = out('macd');
    if (m) m.innerHTML = kv('DIF', fmtMacd(series.dif[i]), 'k-fast') + kv('DEA', fmtMacd(series.dea[i]), 'k-slow')
      + kv('MACD', fmtMacd(series.macd[i]));
    wrap.querySelectorAll('.cd-vline').forEach(el => {
      el.hidden = !hovering;
      el.style.left = sc.pct(sc.x(i), CD.W);
    });
  };

  let cur = n - 1;
  show(cur, false);

  const idxAt = (plot, clientX) => {
    // Do tren vung ve, khong tren ca .cd-plot: le phai la cot nhan truc.
    const r = (plot.querySelector('.cd-area') || plot).getBoundingClientRect();
    const xv = (clientX - r.left) / r.width * CD.W;
    const plotW = CD.W - CD.PAD_L - CD.PAD_R;
    return Math.max(0, Math.min(n - 1, Math.round((xv - CD.PAD_L) / plotW * (n - 1))));
  };
  wrap.querySelectorAll('.cd-plot').forEach(plot => {
    plot.addEventListener('pointermove', e => { cur = idxAt(plot, e.clientX); show(cur, true); });
    plot.addEventListener('pointerleave', () => { cur = n - 1; show(cur, false); });
  });
  const keyPlot = wrap.querySelector('.cd-plot[tabindex]');
  keyPlot?.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    cur = Math.max(0, Math.min(n - 1, cur + (e.key === 'ArrowLeft' ? -1 : 1)));
    show(cur, true);
  });
  keyPlot?.addEventListener('blur', () => { cur = n - 1; show(cur, false); });

  wrap.querySelectorAll('[data-cd-pair]').forEach(btn => btn.addEventListener('click', () => {
    if (btn.disabled) return;
    prefSet('cd-pair', btn.dataset.cdPair);
    box.querySelector('.cd-wrap').outerHTML = renderTechChart(series, ticker);
    bindTechChart(box, series, ticker);
  }));
}

const fmtQuote = v => (typeof v === 'number' ? v.toFixed(2).replace('.', ',') : '—');

/**
 * T+2 (§11.1). Co phieu mua hom nay ve tai khoan sang ngay lam viec thu 2 sau
 * do, nen khong ban lai duoc trong khoang ay. Chi noi quy tac, KHONG tinh ra
 * mot ngay cu the: lich nghi le khong co trong du lieu nay, doan bua mot ngay
 * con te hon la de nguoi doc tu tra lich.
 */
function renderT2Note() {
  return `<p class="detail-t2">Lưu ý T+2: cổ phiếu mua phiên này về tài khoản
    vào sáng ngày làm việc thứ hai sau đó, trong thời gian ấy không bán lại được.
    Mức cắt lỗ ở trên vì vậy chỉ thực hiện được từ phiên T+2 trở đi.</p>`;
}

// ════════════════════════════════════════════════════════════
// Man Hom nay (blueprint v3 §11.1)
// ════════════════════════════════════════════════════════════

const SEV_LABEL = { error: 'Lỗi', warn: 'Cảnh báo', info: 'Thông tin' };
const loadHealth = () => loadDetailSource('health', './data/health.json', null);

/**
 * Ban cham chat luong LAN TRUOC, de biet ma nao vua doi trang thai.
 * Tra `null` khi chua co ban nao truoc — khac han voi mang rong (co ban truoc
 * va khong ma nao doi). Man hinh phai noi hai ca nay khac nhau, neu khong
 * "chua so duoc" se doc thanh "khong co gi doi".
 */
async function loadQualityPrevious() {
  if (state.detail.qualityPrev !== undefined) return state.detail.qualityPrev;
  state.detail.qualityPrev = null;
  try {
    const idx = await (await fetch(`./data/quality/archive/index.json?_=${Date.now()}`)).json();
    const cur = (await loadQuality())?.as_of;
    const prev = (idx.dates || []).filter(d => d !== cur)[0];
    if (!prev) return state.detail.qualityPrev;      // chi moi co mot ban
    state.detail.qualityPrev = await (await fetch(`./data/quality/archive/${prev}.json`)).json();
  } catch (e) {
    console.warn('Khong nap duoc ban cham chat luong truoc:', e.message);
  }
  return state.detail.qualityPrev;
}

/** [{ticker, kind, from, to}] — doi trang thai hoac doi muc dinh gia. */
function qualityChanges(cur, prev) {
  if (!cur || !prev) return null;
  const before = Object.fromEntries((prev.items || []).map(i => [i.ticker, i]));
  const out = [];
  for (const it of cur.items || []) {
    const b = before[it.ticker];
    if (!b) continue;                                 // ma moi vao universe
    if (b.status !== it.status) {
      out.push({ ticker: it.ticker, kind: 'status', from: b.status, to: it.status });
    }
    const bb = b.valuation?.band, nb = it.valuation?.band;
    if (bb && nb && bb !== nb) {
      out.push({ ticker: it.ticker, kind: 'band', from: bb, to: nb,
                 fromLabel: b.valuation?.label, toLabel: it.valuation?.label });
    }
  }
  return out;
}

function renderTodayMarket(mc) {
  if (!mc || !mc.available) {
    return '<p class="muted">Chưa có dữ liệu bối cảnh thị trường cho phiên này.</p>';
  }
  const b = mc.breadth || {};
  const num = v => (v == null ? '—' : Number(v).toLocaleString('vi-VN'));
  // Ten truong lay dung theo metadata.market_context that: `close` va `label`,
  // khong phai `vnindex_close`/`note` — doc nham thi ca hai o im lang hien '—'.
  const cells = [
    ['VN-Index', num(mc.close)],
    ['MA50', num(mc.ma50)],
    ['20 phiên', mc.change_20d_pct == null ? '—'
      : `${mc.change_20d_pct > 0 ? '+' : ''}${Number(mc.change_20d_pct).toFixed(1).replace('.', ',')}%`],
    ['Mã trên MA50', b.pct_above_ma50 == null ? '—' : `${b.pct_above_ma50}%`],
  ];
  // Bo cuc v3: nhan boi canh dung TRUOC so lieu, bang chu (nhan da noi ro
  // "Thi truong bat loi — ...") thay cho cham mau. O "Ty trong goi y" da bo
  // cung ly do voi #113: he so nhan ty trong chua duoc so theo doi kiem.
  return `${mc.label ? `<p class="today-regime">${escapeAttr(mc.label)}</p>` : ''}
    <div class="today-stats">${cells.map(([k, v]) =>
    `<div class="today-stat"><span class="today-stat-k">${k}</span><span class="today-stat-v">${escapeAttr(v)}</span></div>`).join('')}</div>`;
}

/** Top ma theo so chien luoc khop — dung dung thu tu cua man Scan (§7.4). */
function renderTodayTop(limit = 10) {
  const map = state.strategyMap || {};
  const byTicker = {};
  for (const key of STRATEGIES.today.sources) {
    for (const sig of state.combined.sourceData[key]?.signals || []) {
      const cur = byTicker[sig.ticker];
      if (!cur || (sig.total_score || 0) > (cur.total_score || 0)) byTicker[sig.ticker] = sig;
    }
  }
  const rows = Object.values(byTicker)
    .filter(s => !s.m_suppress_signal && s.m_limit_status !== 'floor')
    .sort((a, b) => ((map[b.ticker] || []).length - (map[a.ticker] || []).length)
      || ((b.m_vol_ratio || 0) - (a.m_vol_ratio || 0)))
    .slice(0, limit);
  if (!rows.length) return '<p class="muted">Phiên này không có tín hiệu nào.</p>';

  // Bang 6 cot khong lot khung dien thoai. Cho cuon ngang trong mot khung rieng
  // thay vi ep cot hep lai: ep thi so lieu bi cat, cuon thi van doc duoc het.
  return `<div class="today-scroll"><table class="today-table"><thead><tr>
      <th>Mã</th><th>Chiến lược khớp</th><th class="th-num">Giá</th>
      <th class="th-num">±1D</th><th class="th-num">KL/TB20</th><th class="th-num">R:R</th>
    </tr></thead><tbody>${rows.map(s => {
      const tags = (map[s.ticker] || []).map(k => `<span class="strat-tag">${STRAT_TAG[k] || k}</span>`).join('');
      const ch = s.m_change_1d_pct;
      const cls = ch > 0 ? 'up' : ch < 0 ? 'down' : '';
      return `<tr data-ticker="${escapeAttr(s.ticker)}" tabindex="0">
        <td><span class="ticker-cell">${escapeAttr(s.ticker)}</span></td>
        <td><span class="strat-tags">${tags}</span></td>
        <td class="td-num">${s.close == null ? '—' : Number(s.close).toFixed(2).replace('.', ',')}</td>
        <td class="td-num ${cls}">${ch == null ? '—' : `${ch > 0 ? '+' : ''}${ch.toFixed(2).replace('.', ',')}%`}</td>
        <td class="td-num">${s.m_vol_ratio == null ? '—' : `${s.m_vol_ratio.toFixed(2).replace('.', ',')}×`}</td>
        <td class="td-num">${s.m_rr == null ? '—' : s.m_rr.toFixed(2).replace('.', ',')}</td>
      </tr>`;
    }).join('')}</tbody></table></div>
    <p class="muted">Bấm một dòng để mở màn Chi tiết mã.</p>`;
}

function renderTodayChanges(changes) {
  if (changes === null) {
    return `<p class="muted">Chưa có bản chấm trước để so sánh — lần chấm chất lượng
      đầu tiên mới chạy. Từ lần sau, mục này sẽ liệt kê mã đổi trạng thái hoặc đổi mức định giá.</p>`;
  }
  if (!changes.length) {
    return '<p class="muted">Không mã nào đổi trạng thái hay mức định giá so với lần chấm trước.</p>';
  }
  const QV = window.QV;
  return `<ul class="today-changes">${changes.map(c => c.kind === 'status'
    ? `<li><b>${escapeAttr(c.ticker)}</b> ${QV.statusBadge(c.from)} → ${QV.statusBadge(c.to)}</li>`
    : `<li><b>${escapeAttr(c.ticker)}</b> định giá:
         <span class="band-badge band-${c.from}">${escapeAttr(c.fromLabel || c.from)}</span> →
         <span class="band-badge band-${c.to}">${escapeAttr(c.toLabel || c.to)}</span></li>`).join('')}</ul>`;
}

function renderTodayHealth(h) {
  if (!h) {
    return `<p class="muted">Chưa có <code>health.json</code>. Tệp này do lượt quét hằng ngày
      sinh ra — nó sẽ xuất hiện sau lượt chạy kế tiếp.</p>`;
  }
  const d = h.sources?.daily_scan || {};
  const rows = [
    ['Phiên quét', d.session_date || '—'],
    ['Chạy lúc', [d.run_date_ict, d.run_time_ict].filter(Boolean).join(' ') || '—'],
    ['Số mã lấy được', d.universe == null ? '—'
      : `${d.universe}${d.fetch?.failed ? ` (${d.fetch.failed} lỗi)` : ''}`],
    ['Sau điều kiện nền', d.universe_after_base == null ? '—'
      : `${d.universe_after_base}${d.dropped_low_liquidity ? ` (loại ${d.dropped_low_liquidity})` : ''}`],
    ['Mã dữ liệu chưa mới', d.stale_ratio == null ? '—' : `${Math.round(d.stale_ratio * 100)}%`],
    ['Bản lưu phiên', d.archive_written ? 'đã ghi' : 'chưa ghi'],
  ];
  for (const key of ['valuation', 'quality']) {
    const src = h.sources?.[key];
    if (!src) continue;
    rows.push([src.label, src.available
      ? `${src.as_of || '—'}${src.age_days == null ? '' : ` · ${src.age_days} ngày trước`}`
      : 'chưa có dữ liệu']);
  }
  const issues = (h.issues || []).map(i =>
    `<li class="sev-${i.severity}"><span class="sev-tag">${SEV_LABEL[i.severity] || i.severity}</span>
       ${escapeAttr(i.message)}</li>`).join('');

  return `<table class="today-table today-health"><tbody>${rows.map(([k, v]) =>
      `<tr><th scope="row">${k}</th><td>${escapeAttr(v)}</td></tr>`).join('')}</tbody></table>
    ${issues ? `<ul class="today-issues">${issues}</ul>`
             : '<p class="muted">Không có vấn đề nào được ghi nhận.</p>'}`;
}

async function renderToday() {
  const box = document.getElementById('today-content');
  if (!box) return;
  box.innerHTML = '<p class="muted">Đang tải…</p>';

  // Bon nguon, nap song song. Nguon nao hong thi phan cua no bao thieu du lieu,
  // ba phan con lai van hien — mot man tom tat ma trang bong vi mot tep 404 thi
  // vo dung dung luc can nhat.
  if (Object.keys(state.combined.sourceData).length === 0) await loadCombinedData(true);
  await ensureStrategyMap();
  const [health, q, qPrev] = await Promise.all([loadHealth(), loadQuality(), loadQualityPrevious()]);

  const mc = state.marketContext
    || state.combined.sourceData.pre_breakout?.metadata?.market_context;
  const changes = qPrev ? qualityChanges(q, qPrev) : null;

  box.innerHTML = `
    <h2 class="today-title">Hôm nay${state.currentDate ? `, phiên ${escapeAttr(state.currentDate.split('-').reverse().join('/'))}` : ''}</h2>

    <section class="today-block">
      <div class="analyzer-section-title">Thị trường</div>
      ${renderTodayMarket(mc)}
    </section>

    <section class="today-block">
      <div class="analyzer-section-title">Tín hiệu nổi bật</div>
      ${renderTodayTop()}
    </section>

    <section class="today-block">
      <div class="analyzer-section-title">Watchlist đổi trạng thái</div>
      ${renderTodayChanges(changes)}
    </section>

    <section class="today-block">
      <div class="analyzer-section-title">Tình trạng dữ liệu</div>
      ${renderTodayHealth(health)}
    </section>`;

  box.querySelectorAll('tr[data-ticker]').forEach(tr => {
    const open = () => {
      switchStrategy('analyzer').then(() => analyzeTicker(tr.dataset.ticker));
    };
    tr.addEventListener('click', open);
    tr.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
  });
}

/**
 * Nap mot tep JSON phu cho man chi tiet, dung mot lan.
 * Hong thi tra ve gia tri rong chu KHONG nem loi: thieu nen hay thieu diem
 * chat luong chi lam mat mot phan man hinh, khong duoc lam hong phan con lai.
 */
async function loadDetailSource(key, url, empty) {
  if (state.detail[key] !== null) return state.detail[key];
  try {
    const r = await fetch(`${url}?_=${Date.now()}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    state.detail[key] = await r.json();
  } catch (e) {
    console.warn(`Khong nap duoc ${key}:`, e.message);
    state.detail[key] = empty;
  }
  return state.detail[key];
}

const loadOhlc = () => loadDetailSource('ohlc', './data/ohlc/latest.json', { series: {} });
const loadQuality = () => loadDetailSource('quality', './data/quality/latest.json', { items: [], metadata: {} });
const loadValuation = () => loadDetailSource('valuation', './data/valuation/latest.json', { signals: [] });

function analyzeTicker(ticker) {
  ticker = ticker.toUpperCase().trim();
  if (!ticker) {
    showAnalyzerEmpty();
    return;
  }
  state.analyzer.ticker = ticker;
  document.getElementById('analyzer-empty').style.display = 'none';
  const content = document.getElementById('analyzer-content');
  content.style.display = 'block';

  // Gather signals from each strategy
  const perStrategy = {};
  let primarySignal = null;        // most "complete" signal (most fields)
  let passCount = 0;
  let hasAplus = 0;

  for (const key of STRATEGIES.analyzer.sources) {
    const signals = state.analyzer.sourceData[key]?.signals || [];
    const found = signals.find(s => s.ticker === ticker);
    perStrategy[key] = found || null;
    if (found) {
      passCount++;
      if (found.rating === 'A+') hasAplus++;
      // Pick signal with most metric fields as primary
      if (!primarySignal || Object.keys(found).length > Object.keys(primarySignal).length) {
        primarySignal = found;
      }
    }
  }

  // Khong khop chien luoc nao: van dung khung de con xem duoc goc dai han.
  if (passCount === 0) {
    content.innerHTML = renderAnalyzerNoSignal(ticker);
    bindThesisBox(ticker);
    fillDetailSections(ticker);
    return;
  }

  // Build recommendation
  const rec = buildRecommendation(passCount, hasAplus, primarySignal);
  const levels = computeAnalyzerLevels(primarySignal);

  content.innerHTML = renderAnalyzer(ticker, primarySignal, perStrategy, passCount, rec, levels);
  bindThesisBox(ticker);
  fillDetailSections(ticker);
}

/**
 * Do nen va goc dai han vao cho sau khi ba tep phu ve.
 * Kiem lai `state.analyzer.ticker` truoc khi ghi: nguoi doc co the da go sang
 * ma khac trong luc cho, ghi bua se dan ket qua cua ma cu vao ma moi.
 */
async function fillDetailSections(ticker) {
  const stillHere = () => state.analyzer.ticker === ticker;

  loadOhlc().then(d => {
    if (!stillHere()) return;
    const box = document.getElementById('analyzer-chart');
    if (!box) return;
    const series = d?.series?.[ticker];
    box.innerHTML = `<div class="analyzer-section-title">Nến ${d?.sessions || 60} phiên · MA · Khối lượng · MACD</div>`
      + renderTechChart(series, ticker);
    bindTechChart(box, series, ticker);
  });

  Promise.all([loadQuality(), loadValuation()]).then(([q, v]) => {
    if (!stillHere()) return;
    const box = document.getElementById('analyzer-longterm');
    if (!box) return;
    const item = (q?.items || []).find(x => x.ticker === ticker) || null;
    const val = (v?.signals || []).find(x => x.ticker === ticker) || null;
    box.outerHTML = renderLongTerm(ticker, item, q?.metadata, val);
  });
}

function showAnalyzerEmpty() {
  document.getElementById('analyzer-empty').style.display = '';
  document.getElementById('analyzer-content').style.display = 'none';
}

/**
 * Ma KHONG khop chien luoc nao trong phien nay.
 *
 * Truoc 23/09/2026 o day dung han lai va chi in "Khong tim thay". Nhung goc
 * dai han KHONG phu thuoc tin hieu ky thuat: VHM co du diem 4 chieu ma van
 * khong mo duoc, va chi 2/36 ma bat dong san mo duoc man nay. Tuc phan huu ich
 * nhat voi nguoi theo doi dai han lai bi mot dieu kien khong lien quan chan.
 *
 * Nay van dung khung man hinh; `fillDetailSections` do noi dung vao. Neu ca
 * chat luong lan dinh gia deu khong co thi renderLongTerm tu noi ra.
 */
function renderAnalyzerNoSignal(ticker) {
  return `
    <div class="analyzer-header">
      <div class="analyzer-h-left">
        <div class="analyzer-h-ticker">${escapeAttr(ticker)}</div>
        <div class="analyzer-h-meta">Không có tín hiệu kỹ thuật phiên ${escapeAttr(state.currentDate || '—')}</div>
      </div>
    </div>

    <div class="analyzer-no-signal">
      <strong>${escapeAttr(ticker)} không khớp chiến lược nào trong phiên này.</strong>
      Có thể mã nằm ngoài rổ quét, hoặc chưa có cấu hình kỹ thuật đáp ứng tiêu chí,
      hoặc bị điều kiện nền loại vì thanh khoản thấp. Phần dài hạn bên dưới không
      phụ thuộc tín hiệu kỹ thuật nên vẫn đọc được.
    </div>

    <div class="analyzer-chart" id="analyzer-chart">
      <div class="analyzer-section-title">Nến 60 phiên + MA20/MA50</div>
      <p class="muted">Đang tải nến…</p>
    </div>

    <div id="analyzer-longterm">
      <div class="analyzer-section-title">Góc dài hạn</div>
      <p class="muted">Đang tải điểm chất lượng và định giá…</p>
    </div>

    ${renderThesisBox(ticker)}

    <div style="text-align:center;margin-top:24px">
      <a class="btn-primary" href="https://www.tradingview.com/chart/?symbol=${escapeAttr(ticker)}" target="_blank" rel="noopener">Mở TradingView ↗</a>
    </div>`;
}

function renderAnalyzer(ticker, signal, perStrategy, passCount, rec, levels) {
  // Canh gia la thay doi 1 PHIEN, giong cot ±1D cua bang. Ban cu lay
  // m_change_5d_pct ma khong ghi nhan: IDC 10/12 hien "35,10 +0,86%" trong khi
  // phien do giam 1,40% — nguoi doc hieu la tang trong ngay.
  const change = signal.m_change_1d_pct ?? 0;
  const changeCls = change > 0 ? 'up' : change < 0 ? 'down' : '';
  const sign = change > 0 ? '+' : '';


  // Strategy breakdown cards
  const cards = STRATEGIES.analyzer.sources.map(key => {
    const info = STRATEGY_INFO[key];
    const s = perStrategy[key];
    const passed = !!s;
    const cls = passed ? 'pass' : '';
    const status = passed ? 'Đạt' : 'Không đạt';
    let body;
    if (passed) {
      // Show passed criteria
      const criteriaKeys = Object.keys(s).filter(k => k.startsWith('c') && /^c\d+/.test(k));
      const criteriaTags = criteriaKeys
        .filter(k => s[k] === 1)
        .map(k => `<span class="criteria-tag passed">${k.toUpperCase().replace(/_/g, ' ')}</span>`)
        .join('');
      body = `
        <div class="strategy-card-body">
          ${s.rating ? `<strong style="color:var(--text)">Hạng: ${s.rating}</strong> · ` : ''}
          <span class="strategy-card-score">Điểm: <span class="score-num">${s.total_score || 0}</span>/${info.maxScore}</span>
        </div>
        ${criteriaTags ? `<div class="strategy-card-criteria">${criteriaTags}</div>` : ''}
      `;
    } else {
      let reason = '';
      if (key === 'golden_cross_long') reason = 'MA50 chưa cắt lên MA200 trong 5 phiên gần đây';
      else if (key === 'golden_cross_short') reason = 'MA10 chưa cắt lên MA20 trong 5 phiên gần đây';
      else if (key === 'ichimoku') reason = 'Không đủ điều kiện Cloud + TK cross';
      else reason = 'Không pass đủ tiêu chí của chiến lược';
      body = `<div class="strategy-card-body">${reason}</div>`;
    }
    return `<div class="strategy-card ${cls}">
      <div class="strategy-card-head">
        <div class="strategy-card-name">${info.name}</div>
        <div class="strategy-card-status">${status}</div>
      </div>
      ${body}
    </div>`;
  }).join('');

  // Entry levels
  let levelsHtml = '';
  if (levels && passCount >= 2) {
    // Nói rõ đang dùng kịch bản nào — trước đây UI im lặng đưa ra một mức giá
    // mà không cho biết đó là "mua ngay khi vượt đỉnh" hay "chờ chỉnh mới mua",
    // hai việc hoàn toàn khác nhau.
    const modeBadge = levels.mode === 'breakout'
      ? '<span class="plan-mode plan-breakout">Kịch bản breakout</span>'
      : '<span class="plan-mode plan-pullback">Kịch bản chờ chỉnh</span>';

    const rejectBanner = levels.acceptable ? '' :
      `<div class="plan-reject">⚠ ${escapeAttr(levels.rejectReason)} —
       thà bỏ lỡ còn hơn vào một lệnh có tỷ lệ lời/lỗ xấu.</div>`;

    levelsHtml = `<div class="rec-plan${levels.acceptable ? '' : ' rec-plan-rejected'}">
      <div class="plan-head">${modeBadge}<span class="plan-note">${levels.entryNote}</span></div>
      ${rejectBanner}
      <div class="rec-levels">
      <div class="rec-level rec-level-entry">
        <div class="rec-level-label">Vào lệnh</div>
        <div class="rec-level-value">${levels.entry.toFixed(2).replace('.',',')}</div>
        <div class="rec-level-sub">${fmtPriceUnit()}</div>
      </div>
      <div class="rec-level rec-level-stop">
        <div class="rec-level-label">Cắt lỗ</div>
        <div class="rec-level-value">${levels.stop.toFixed(2).replace('.',',')}</div>
        <div class="rec-level-sub">−${levels.riskPct.toFixed(1).replace('.', ',')}%</div>
      </div>
      <div class="rec-level rec-level-target">
        <div class="rec-level-label">Chốt lãi</div>
        <div class="rec-level-value">${levels.target.toFixed(2).replace('.',',')}</div>
        <div class="rec-level-sub">+${levels.gainPct.toFixed(1).replace('.', ',')}%</div>
      </div>
      <div class="rec-level rec-level-rr">
        <div class="rec-level-label">R:R</div>
        <div class="rec-level-value">1 : ${levels.rr.toFixed(1).replace('.', ',')}</div>
        <div class="rec-level-sub">${levels.rr >= 2 ? 'Tốt' : levels.rr >= 1.5 ? 'Khá' : 'Không đạt'}</div>
      </div>
      </div>
    </div>`;
  }

  // Warnings
  let warningsHtml = '';
  if (rec.warnings.length) {
    warningsHtml = `<div class="warning-list">
      <div class="analyzer-section-title">Cảnh báo</div>
      <ul>${rec.warnings.map(w => `<li>${w}</li>`).join('')}</ul>
    </div>`;
  }

  // Fibonacci
  let fiboHtml = '';
  const fiboSwing = signal.m_fibo_swing;
  if (fiboSwing) {
    const supports = signal.m_supports || [];
    const resistances = signal.m_resistances || [];
    const supRows = supports.map(s => {
      const goldenTag = s.is_golden ? ` <span class="fibo-golden-tag" title="Mức 61.8% — vùng pullback lý tưởng">GOLDEN</span>` : '';
      return `<div class="fibo-row">
        <span class="fibo-pct">${s.label}${goldenTag}</span>
        <span class="fibo-price">${s.price.toFixed(2).replace('.',',')}</span>
        <span class="fibo-dist down">${s.distance_pct > 0 ? '-' : ''}${Math.abs(s.distance_pct).toFixed(2).replace('.', ',')}%</span>
      </div>`;
    }).join('');
    const resRows = resistances.map(r => `<div class="fibo-row">
      <span class="fibo-pct">${r.label}</span>
      <span class="fibo-price">${r.price.toFixed(2).replace('.',',')}</span>
      <span class="fibo-dist up">+${r.distance_pct.toFixed(2).replace('.', ',')}%</span>
    </div>`).join('');

    fiboHtml = `<div class="analyzer-fibo">
      <div class="analyzer-section-title">Fibonacci Retracement</div>
      <div class="fibo-swing-info">${fiboSwing.direction === 'up' ? '↑ Uptrend' : '↓ Downtrend'} · Swing ${fiboSwing.low.toFixed(2).replace('.',',')} → ${fiboSwing.high.toFixed(2).replace('.',',')}</div>
      ${resRows ? `<div style="margin-top:8px"><strong style="color:var(--text-dim);font-size:11px">Kháng cự</strong>${resRows}</div>` : ''}
      <div class="fibo-row fibo-current" style="margin-top:6px;padding:8px;background:var(--bg-elev-2);border-radius:3px">
        <span class="fibo-pct" style="color:var(--text)">Giá hiện tại</span>
        <span class="fibo-price" style="color:var(--text);font-weight:700">${signal.close.toFixed(2).replace('.',',')}</span>
        <span></span>
      </div>
      ${supRows ? `<div style="margin-top:6px"><strong style="color:var(--text-dim);font-size:11px">Hỗ trợ</strong>${supRows}</div>` : ''}
    </div>`;
  }

  return `
    <div class="analyzer-header">
      <div class="analyzer-h-left">
        <div class="analyzer-h-ticker">${ticker}</div>
        <div class="analyzer-h-meta">${signal.exchange || ''}, cập nhật ${state.currentDate ? state.currentDate.split('-').reverse().join('/') : '—'}</div>
      </div>
      <div>
        <span class="analyzer-h-price">${signal.close.toFixed(2).replace('.',',')}</span>
        <span class="analyzer-h-change ${changeCls}">${sign}${change.toFixed(2).replace('.', ',')}%</span>
      </div>
    </div>

    <div class="analyzer-chart" id="analyzer-chart">
      <div class="analyzer-section-title">Nến 60 phiên + MA20/MA50</div>
      <p class="muted">Đang tải nến…</p>
    </div>

    <div class="recommendation ${rec.cls}">
      <div class="rec-body">
        <div class="rec-title">${rec.title}</div>
        <div class="rec-desc">${rec.desc}</div>
      </div>
      ${levelsHtml}
    </div>

    ${levels && passCount >= 2 ? renderT2Note() : ''}

    ${warningsHtml}

    <div class="analyzer-section-title">Chi tiết từng chiến lược</div>
    <div class="strategy-cards">${cards}</div>

    ${fiboHtml}

    <div id="analyzer-longterm">
      <div class="analyzer-section-title">Góc dài hạn</div>
      <p class="muted">Đang tải điểm chất lượng và định giá…</p>
    </div>

    ${renderThesisBox(ticker)}

    <div style="text-align:center;margin-top:24px">
      <a class="btn-primary" href="https://www.tradingview.com/chart/?symbol=${signal.exchange || 'HOSE'}:${ticker}" target="_blank" rel="noopener">Mở TradingView ↗</a>
    </div>
  `;
}

// Bind analyzer events
function bindAnalyzerEvents() {
  const input = document.getElementById('analyzer-search');
  const box = document.getElementById('analyzer-suggestions');
  if (!input) return;

  input.addEventListener('input', () => {
    renderAnalyzerSuggestions(input.value);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const val = input.value.toUpperCase().trim();
      if (val) {
        box.classList.remove('show');
        if (activeStrategy !== 'analyzer') {
          switchStrategy('analyzer').then(() => analyzeTicker(val));
        } else {
          analyzeTicker(val);
        }
      }
    } else if (e.key === 'Escape') {
      box.classList.remove('show');
      input.blur();
    }
  });

  input.addEventListener('focus', () => {
    if (input.value) renderAnalyzerSuggestions(input.value);
  });

  // Click outside to close suggestions
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.analyzer-searchbar')) {
      box.classList.remove('show');
    }
  });

  // Quick buttons
  document.querySelectorAll('.analyzer-quick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.ticker;
      input.value = t;
      analyzeTicker(t);
    });
  });
}

// ════════════════════════════════════════════════════════════
// BỐI CẢNH THỊ TRƯỜNG (market regime + breadth)
// ════════════════════════════════════════════════════════════
// Vì sao quan trọng: phần lớn tín hiệu breakout thất bại khi VN-Index dưới
// MA50/MA200. Trước đây dashboard hiển thị "MUA MẠNH 8-12% NAV" giống hệt nhau
// bất kể thị trường đang uptrend hay downtrend.
function renderMarketContext(ctx, isIntraday) {
  const el = document.getElementById('market-context');
  if (!el || !ctx || !ctx.available) return;

  const cls = {
    risk_on: 'mc-on',
    neutral: 'mc-neutral',
    risk_off: 'mc-off',
  }[ctx.regime] || 'mc-neutral';

    const breadth = ctx.breadth && ctx.breadth.pct_above_ma50 != null
    ? `${ctx.breadth.pct_above_ma50}% mã trên MA50`
    : 'độ rộng: —';

  // Bo goi y giam ty trong (bo cuc v3, cung ly do voi #113).
  const sizing = '';

  const intradayTag = isIntraday
    ? '<span class="mc-intraday">Bản giữa phiên: khối lượng chưa đủ ngày</span>'
    : '';

  // Phan PHU goi trong `.mc-detail`. O <=768px no bi an va chi mo khi bam
  // `.mc-more` — xem `@media` trong styles.css.
  //
  // Do that o 402x714 (iPhone, deviceScaleFactor 3) ngay 13/10/2026: khoi nay
  // cao 161px va xuong BON dong (icon 20 + nhan 36 + so lieu 36 + canh bao 22).
  // No LON HON ca topbar (138px). Hang du lieu dau tien o y=431, tuc 60% man
  // hinh la vo truoc khi thay mot dong du lieu nao.
  //
  // Desktop khong doi: `.mc-detail` la `display: contents` nen ba phan tu con
  // van la flex item truc tiep cua `.market-context`, y nhu truoc.
  el.className = `market-context ${cls}`;
  el.innerHTML = `
    <span class="mc-label">${ctx.label}</span>
    <button type="button" class="mc-more" aria-expanded="false"
            aria-controls="mc-detail">chi tiết</button>
    <span class="mc-detail" id="mc-detail">
      <span class="mc-stats">VN-Index ${Number(ctx.close).toLocaleString('vi-VN')}, MA50 ${ctx.ma50 ? Number(ctx.ma50).toLocaleString('vi-VN') : '—'}, 20 phiên ${ctx.change_20d_pct > 0 ? '+' : ''}${String(ctx.change_20d_pct).replace('.', ',')}%, ${breadth}</span>
      ${sizing}
      ${intradayTag}
    </span>
  `;
  const nut = el.querySelector('.mc-more');
  if (nut) {
    nut.addEventListener('click', () => {
      const mo = el.classList.toggle('mc-mo');
      nut.setAttribute('aria-expanded', String(mo));
      nut.textContent = mo ? 'ẩn' : 'chi tiết';
    });
  }
  el.style.display = 'flex';
}
