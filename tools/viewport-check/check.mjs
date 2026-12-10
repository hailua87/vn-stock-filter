import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
import { VIEWPORTS } from './viewports.mjs';
import { PROBE } from './probe.mjs';
import { runFunctional } from './functional.mjs';
import { PAGES, trangChoKhung } from './pages.mjs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8765';
const OUT  = process.argv[2] || 'result.json';
const SHOTS = process.env.SHOTS === '1';

const browser = await chromium.launch();
const report = { base: BASE, at: new Date().toISOString(), viewports: {} };

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;

// ── CHONG TREO ──
// Lan chay truoc treo hang gio: may chu cuc bo chet ma Playwright van cho
// `networkidle`, moi viewport cho toi het timeout, nhan 44 khung. Bon thay doi:
//
// 1. KIEM MAY CHU truoc moi khung. Chet thi thoat NGAY voi thong bao ro, khong
//    de 44 khung lan luot het gio.
// 2. BO `networkidle`. Trang co dong ho chay va polling nen mang co the KHONG
//    BAO GIO im — `networkidle` la dieu kien co the khong bao gio den. Dung
//    `domcontentloaded` roi cho DUNG thu can: hang dau tien cua bang.
// 3. Timeout tuong minh 15s cho ca dieu huong lan cho selector.
// 4. In tien do TRUOC khi chay moi khung, khong phai sau — treo o dau nhin ra
//    ngay thay vi im lang.
const HAN_MS = 15000;
const TONG_HAN_MS = Number(process.env.TONG_HAN_MS || 45 * 60 * 1000);
const batDau = Date.now();

async function kiemMayChu() {
  const c = new AbortController();
  const h = setTimeout(() => c.abort(), 5000);
  try {
    const r = await fetch(BASE + '/index.html', { signal: c.signal });
    return r.ok;
  } catch { return false; } finally { clearTimeout(h); }
}

// Cho BO CUC THOI DOI, khong cho mot khoang thoi gian doan mo.
//
// Bo `networkidle` xong toi thay bang `waitForTimeout(600)` — va do la mot loi:
// 600ms co luc du co luc khong, nen phep do lat qua lat lai. Do that o 1281px:
// cung mot trang, cung mot chu, cung be rong hop (left=223 right=306), ma so
// nhan vo dong khi thi 0 khi thi 4. Voi 1500ms thi on dinh tuyet doi qua 6 luot
// (brand w=88.4 h=36, tuc hai dong — vo dong o day la THAT).
// Nhung so 1500 cung chi la doan mo, chi la doan mo to hon.
//
// Cach dung: do hai lan cach nhau 250ms, bang nhau thi coi la xong. Vua tat
// dinh vua khong cho thua — va van co tran de khong treo.
async function choOnDinh(page) {
  const chup = () => page.evaluate(() => {
    const q = s => { const e = document.querySelector(s); if (!e) return '-';
                     const r = e.getBoundingClientRect();
                     // PHAI co ca VI TRI, khong chi kich thuoc. Drawer truot NGANG
                     // (`transform: translateX`) nen width/height BAT BIEN suot qua
                     // trinh — lay mau kich thuoc khong the phat hien no dang chay.
                     return `${r.x.toFixed(1)},${r.y.toFixed(1)} ${r.width.toFixed(1)}x${r.height.toFixed(1)}`; };
    // PHAI co ca hai drawer. Chung co `transition: transform 0.25s ease`
    // (styles.css:1041 .col-detail, :1629 .col-filters). Thieu chung thi
    // settle() tra ve trong khi drawer VAN DANG TRUOT, va moi so do ve
    // chung deu la anh chup giua chung.
    // KHONG lay mau .brand-mark: no co `animation: pulse 2s infinite`.
    // May la pulse chi doi opacity nen khong doi hinh hoc — nhung neu lay
    // mau mot phan tu co animation lap vo han thi settle() se KHONG BAO GIO
    // on dinh.
    // Ba lop cuoi la cua TRANG SCANNER. Tren trang dinh gia va watchlist chung
    // khong ton tai, nen mau chi con topbar + fonts.status — tuc vung THAT SU
    // xo lech (bang loc chua chip, bang du lieu, o chi tiet) khong duoc lay mau
    // lan nao. Do la bai hoc so 1 trong README nay, mac lai o trang khac:
    // thieu mot phan tu trong mau la du.
    //
    // Hau qua do duoc 03/10/2026: hai luot lien tiep bao cung mot chip "bi che"
    // o HAI be ngang khac nhau (1281 va 1279), vi vi tri vo dong cua hang chip
    // chua on khi do.
    return [q('.topbar'), q('.topbar-left'), q('.topbar-right'),
            q('.strategy-tabs'), q('.table-wrap'),
            q('.col-detail'), q('.col-filters'),
            q('.val-filters'), q('.val-table-container'), q('.val-detail'),
            q('.wl-dashboard'),
            document.fonts.status].join('|');
  });
  // `document.fonts.status` co the dang la 'loaded' NGAY TRUOC khi mot font den
  // muon bat dau tai — voi cach nap bat dong bo (media=print + onload) thi bang
  // kieu chuyen sang `all` roi moi keo font. Doi promise `ready` thay vi doc
  // trang thai tuc thoi.
  await page.evaluate(() => document.fonts.ready);

  // NGUON BAT DINH THU 5 (tim ra 14/10/2026).
  //
  // `fonts.ready` va `fonts.status === 'loaded'` VAN THOA MAN khi bang kieu
  // Google Fonts khong ve duoc: khong co @font-face nao thi khong co gi dang
  // cho, `ready` giai quyet ngay, va ca trang render bang PHONG DU PHONG.
  // Phong du phong rong hon Inter ~10%, nen moi so do bo cuc deu lech.
  //
  // Do that, hai luot CI tren CUNG mot ma (PR #92, lan thu 1 va lan chay lai):
  //     do  : tabsScrollWidth 934, tabWidths [112,124,107,121,95,90,113,143]
  //     xanh: tabsScrollWidth 848, tabWidths [103,113,96,109,86,82,103,127]
  // Dai tab no 86px o luot do, topbar tran, bon nhan vo dong. Khung bp-1488
  // bao 3 muc "vo dong" — nhung do la loi cua MANG, khong phai cua trang.
  //
  // `document.fonts.check()` hoi dung cau: font nay co DUNG DUOC khong. Cho
  // rieng no mot ngan sach, va neu het thi BAO RA de `diff.mjs` tu choi so
  // sanh — mot ket qua do bang phong du phong khong duoc phep thanh "phat
  // sinh loi moi", cung khong duoc phep thanh "sach".
  // KHONG dung `document.fonts.check()`: no tra TRUE ca khi khong co
  // @font-face nao, vi no hoi "render duoc khong" chu khong hoi "font NAY co
  // dang dung khong" — danh sach font luon ket thuc bang mot phong du phong
  // san co. Da thu: chan bang kieu Google Fonts thi `check('12px Inter')` van
  // tra true, va phep kiem nay xanh rong.
  //
  // Hoi dung cau: trong FontFaceSet co @font-face nao cua ho font do DA TAI
  // XONG khong. Bang kieu khong ve duoc thi khong co entry nao ca.
  const coFont = () => page.evaluate(() => {
    const co = (ten) => [...document.fonts].some(
      f => new RegExp(ten, 'i').test(f.family) && f.status === 'loaded');
    // Bo cuc v3 (10/12/2026) bo JetBrains Mono: mot ho phong Inter.
    return co('Inter');
  });
  let fontOk = await coFont();
  for (let i = 0; i < 40 && !fontOk; i++) {     // tran 40 x 250ms = 10s
    await page.waitForTimeout(250);
    fontOk = await coFont();
  }
  if (!fontOk) return 'THIEU_FONT';
  let truoc = await chup();
  for (let i = 0; i < 32; i++) {          // tran 32 x 250ms = 8s
    await page.waitForTimeout(250);
    const nay = await chup();
    if (nay === truoc && nay.endsWith('loaded')) return true;
    truoc = nay;
  }
  return false;                            // het tran: bao de ghi vao ket qua
}

// DONG BANG CHU DOI THEO GIO truoc khi do.
//
// Topbar co dong ho chay va nhan trang thai thi truong doi theo phien. Be rong
// cua chung doi theo NOI DUNG, nen o nhung be rong topbar chat — 1441px chang
// han — cung mot trang co the vo dong hay khong TUY GIO CHAY.
//
// Da lam ca mot lan chay CI do vi dieu nay (24/09/2026): moc chuan do luc
// 19:20 ICT, lan chay PR luc 19:48, #clock 75px so voi 64px va #market-text
// 49px so voi 44px — 8 muc "moi phat sinh" khong he lien quan toi thay doi
// nao trong PR.
//
// Mot phep kiem bo cuc ma ket qua phu thuoc dong ho tuong thi khong dung duoc.
// Dat chu ve chuoi CO DINH va go moi setInterval de dong ho khong ghi de lai.
//
// Chon TRUONG HOP RONG NHAT trang co the hien, khong phai chuoi bat ky:
//   #market-text  'ĐANG GIAO DỊCH' (14 ky tu) chu khong phai 'NGOÀI GIỜ' (9)
//   #live-text    'GIỮA PHIÊN ...' chu khong phai 'EOD ...'
//   #clock        do dai co dinh, font mono nen moi gio deu bang nhau
// Dong bang vao chuoi ngan la tu cho minh diem: bo cuc se xanh o day va vo
// dong that trong gio giao dich.
const CHU_GHIM = {
  '#clock': '00:00:00 ICT',
  '#live-text': 'Giữa phiên 01/01 00:00',
  '#market-text': 'Đang giao dịch',
};

async function dongBangChuDong(page) {
  await page.evaluate((GHIM) => {
    // Go moi bo dem dang chay. Phep do chi doc BO CUC, khong can trang song.
    const cao = setInterval(() => {}, 99999);
    for (let i = 1; i <= cao; i++) clearInterval(i);
    const dat = () => {
      for (const [sel, t] of Object.entries(GHIM)) {
        const e = document.querySelector(sel);
        if (e && e.textContent !== t) e.textContent = t;
      }
    };
    dat();

    // GHIM BEN BI, khong phai mot lan.
    //
    // `clearInterval` o tren chi don cac bo dem DA ton tai. Bo dem tao SAU do —
    // hoac mot lan render lai cua chinh ung dung — van ghi de chu. Ma giua hai
    // lan do (`top` va `scrolled`) co `waitForTimeout(300)`: thua cho mot nhip
    // dong ho chay vao.
    //
    // Do that 02/10/2026: hai lan chay LIEN TIEP, cung ma nguon, cung may,
    // cung moc chuan, ra hai ket qua khac nhau — lan dau "DA SUA 8, MOI 2",
    // lan sau "DA SUA 0, MOI 0". Dung loai sai ma ban ghi 24/09 da mo ta va
    // tuong la da sua xong.
    window.__ghimChu = GHIM;
    new MutationObserver(dat).observe(document.body,
      { childList: true, subtree: true, characterData: true });
  }, CHU_GHIM);
}

/** Chu da ghim con nguyen luc DO khong? Tra ve danh sach o da troi. */
async function chuDaTroi(page) {
  return page.evaluate(() => {
    const GHIM = window.__ghimChu || {};
    const troi = [];
    for (const [sel, t] of Object.entries(GHIM)) {
      const e = document.querySelector(sel);
      if (e && e.textContent !== t) troi.push(`${sel}="${e.textContent}"`);
    }
    return troi;
  });
}

async function moTrang(page, trang) {
  await page.goto(BASE + trang.duongDan, { waitUntil: 'domcontentloaded', timeout: HAN_MS });
  // Cho DUNG thu can chu khong cho mang im: hang dau tien cua bang da render.
  // Moi trang mot dau hieu khac nhau — xem pages.mjs.
  await page.waitForSelector(trang.sanSang, { timeout: HAN_MS });

  // GHIM TRUOC ROI MOI CHO ON DINH — thu tu nay quan trong.
  //
  // Ban cu lam nguoc: cho on dinh voi chu THAT, roi moi ghi de bang chu da ghim
  // (rong hon, vi ghim vao truong hop rong nhat), roi do NGAY. Tuc moi phep do
  // deu lay sau mot lan doi noi dung ma chua cho bo cuc chay lai.
  //
  // O be rong sat ranh gioi vo dong — 1441px — dieu do du de cung mot trang
  // luc vo dong luc khong. Do that 03/10/2026: hai luot lien tiep cho 4 nhan
  // topbar ra "1x" va "2x". `diff.mjs` co dem so lan, nen chenh do du lam
  // cong do.
  //
  // Ghim truoc thi an toan, vi `dongBangChuDong` cai MutationObserver giu chu
  // suot doi trang: moi lan ung dung ghi de deu bi ghim lai ngay.
  await dongBangChuDong(page);
  const onDinh = await choOnDinh(page);
  return onDinh;
}

if (!(await kiemMayChu())) {
  console.error(`MAY CHU CHET: ${BASE} khong tra loi.`);
  console.error('Khoi dong lai:  cd web && python -m http.server 8765 --bind 127.0.0.1');
  console.error('Luu y: dung de HAI tien trinh cung mot cong — tren Windows chung');
  console.error('chia yeu cau bat dinh va gay treo. Kiem bang:');
  console.error("  Get-CimInstance Win32_Process -Filter \"Name='python.exe'\"");
  process.exit(2);
}

// So luot = tong (khung x trang chay khung do), khong phai so khung.
const KHUNG = VIEWPORTS.filter(v => !ONLY || ONLY.includes(v.name));
const TONG = KHUNG.reduce((n, v) => n + trangChoKhung(v.name).length, 0);
let dem = 0;
for (const v of KHUNG) {
  for (const trang of trangChoKhung(v.name)) {
    const khoa = trang.khoa + v.name;
    const ctx = await browser.newContext({
      viewport: { width: v.w, height: v.h },
      deviceScaleFactor: 3,
      // isMobile keo theo viewport meta + touch events; hasTouch quyet dinh
      // `pointer: coarse`. Tach ro de truc con tro doc lap voi be rong.
      isMobile: !!v.touch,
      hasTouch: !!v.touch,
    });
    const page = await ctx.newPage();
    const entry = { trang: trang.ten, w: v.w, h: v.h, touch: !!v.touch,
                    runs: {}, functional: [], errors: [] };
    page.on('pageerror', e => entry.errors.push(String(e).slice(0, 120)));

    dem++;
    const giay = Math.round((Date.now() - batDau) / 1000);
    process.stdout.write(`[${String(dem).padStart(3)}/${TONG}] ${khoa.padEnd(26)} (${giay}s) ... `);
    if (Date.now() - batDau > TONG_HAN_MS) {
      console.error(`
QUA HAN TONG ${Math.round(TONG_HAN_MS / 60000)} phut — dung lai.`);
      await ctx.close(); break;
    }
    if (!(await kiemMayChu())) {
      console.error(`
MAY CHU CHET giua chung tai ${khoa}. Dung ngay.`);
      await ctx.close(); process.exit(2);
    }

    try {
      const onDinh = await moTrang(page, trang);
      if (onDinh === 'THIEU_FONT') {
        // Khac han "khong on dinh": day la loi MOI TRUONG, va moi so do o
        // khung nay deu do bang phong du phong nen khong so sanh duoc.
        entry.thieuFont = true;
        entry.errors.push(
          'THIEU FONT WEB sau 10s — Inter khong dung duoc. ' +
          'Phong du phong rong hon ~10% nen MOI so do bo cuc deu lech. ' +
          'diff.mjs se tu choi so sanh.');
      } else if (!onDinh) {
        entry.errors.push('BO CUC KHONG ON DINH sau 8s — so do khung nay dang ngo');
      }

      // Lan 1: dau trang
      entry.runs.top = await page.evaluate(PROBE);
      for (const o of await chuDaTroi(page)) entry.errors.push(`CHU DONG TROI (top): ${o}`);
      if (SHOTS) await page.screenshot({ path: `shot-${khoa.replace(':', '-')}-top.png`, fullPage: true });

      // Lan 2: sau khi cuon — loi sticky chi lo khi da cuon
      await page.evaluate(() => window.scrollBy(0, 300));
      await page.waitForTimeout(300);
      entry.runs.scrolled = await page.evaluate(PROBE);
      // Kiem NGAY SAU khi do, khong phai truoc: ghim co the troi trong 300ms
      // vua roi, va mot phep do da troi phai keu len chu khong duoc im lang di
      // vao bao cao — do dung la cach 8 muc cua 24/09 lot qua.
      for (const o of await chuDaTroi(page)) entry.errors.push(`CHU DONG TROI (scrolled): ${o}`);
      if (SHOTS) await page.screenshot({ path: `shot-${khoa.replace(':', '-')}-scrolled.png` });

      // Kiem chuc nang chi viet cho index.html (drawer, dai tab, o nhap).
      if (trang.chucNang) entry.functional = await runFunctional(page, !!v.touch, BASE);
    } catch (e) {
      entry.errors.push('FATAL: ' + String(e).slice(0, 160));
    }
    report.viewports[khoa] = entry;
    await ctx.close();

    // Ghi lai cau hinh THUC TE trang nhin thay, khong tin khai bao cua context.
    entry.env = entry.runs.top?.env || null;
    const t = entry.runs.top || {};
    const nf = entry.functional.filter(f => !f.ok).length;
    console.log(`${khoa.padEnd(25)} tran=${String((t.overflow||[]).length).padStart(3)}  ` +
                `tranChu=${String((t.textOverflow||[]).length).padStart(3)}  ` +
                `che=${String((t.overlap||[]).length).padStart(3)}  ` +
                `chucNangHong=${String(nf).padStart(2)}  ${entry.errors.length ? 'ERR' : ''}`);
  }
}
await browser.close();
writeFileSync(OUT, JSON.stringify(report, null, 2));
console.log('\nda ghi ' + OUT);
