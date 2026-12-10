# Ngoai pham vi dot sua bo cuc mobile — 29/08/2026

Ghi lai kem SO DO de lan sau khong phai do lai. Khong lam trong dot nay.

Nhanh `fix/mobile-layout`, do bang `tools/viewport-check` tren Chromium.

Cac so co ghi "Safari that" la do tren iPhone 16 Pro that, khong phai Chromium
gia lap. Hai nguon nay KHAC NHAU o chieu cao khung nhin (xem muc 1), nen cho
nao dung so nao deu ghi ro.

## 1. topbar cao 138px o 402x714 — THIET KE, khong phai loi

Muc (g) cua audit dong o day.

**Chieu cao man KHONG phai 874px.** Do tren Safari iPhone 16 Pro that:
`visualViewport = 402 x 714`, `innerHeight = 714`, man hinh 874. Safari lay
**160px** cho thanh dia chi duoi. Moi tinh toan cho bang phai tinh tren 714px.
Day cung la ly do anh chup goc thay 10 hang con do trong Chromium (gia dinh
874px) ra 11.

DA THEM khung `safari-ios-thuc-402x714` vao dai viewport (`cc9bc34`), vi day la
chieu cao NGUOI DUNG THAT SU THAY. Giu ca `m-402x874` — cai do la chieu cao MAN
HINH, ung voi trang thai da cuon khi Safari thu thanh dia chi. Dai gio 45 khung.

Phan LOI da sua o hai commit:
- commit 1 (`f0aafbb`): `min-height` tuong minh thay san `auto` cua Flexbox 4.5
  nen topbar bi flex ep tu chieu cao that xuong 48px, noi dung tran ra ngoai.
- commit 5 (`832fd9c`): `[hidden]` bi `display: flex` de len nen hop phan tich
  280px luon chiem mot dong goi. **Topbar 176px -> 138px, bot 38px.**

138px con lai la KICH THUOC THAT. Phan tich, do o 402x714:

| phan | px |
| --- | ---: |
| `.topbar-left` (brand + trang thai) | 18 |
| `.topbar-right` (VALUATION + `?` + NGOAI GIO + dong ho) | 44 |
| `.strategy-tabs` (wrap thanh dong rieng) | 50 |
| padding 6/6 + hai khe 6 | 24 |

Cho bang, do bang cach DEM HANG NAM TRONG KHUNG NHIN — khong phai lay chieu
cao chia. O mobile `.dashboard` la `display: block` nen `.table-wrap` cao het
noi dung (5645px); lay so do chia ra "104 hang" la vo nghia. Da mac dung loi
nay mot lan, ghi lai de khoi lap.

| | truoc commit 5 | sau commit 5 |
| --- | ---: | ---: |
| 402x714 (Safari that) | 11 hang | **12 hang** |
| 402x874 (gia dinh cu) | 15 hang | 16 hang |

**Chieu cao hang: 39px, khong phai 53px.** So 53px trong ban ghi truoc la so
TIEN-SUA bi bo quen lai. Do doi chieu o 402px, cung 5/15 cot `<th>` hien:

| | cot `<th>` hien | cao hang |
| --- | --- | ---: |
| `0dce064` tien-sua | 5/15 | 53px |
| `832fd9c` hien tai | 5/15 | 39px |

So cot nhu nhau, nen 53px khong do cot. No do commit `06b028b`: truoc do 9
`<td>` thieu class `prio-*` nen o van hien du `<th>` da an, o chen nhau lam
hang cao len. Commit do ha chieu cao hang 26% — ket qua truoc day chua ghi.

Giam tiep 62px con lai (18+44) la QUYET DINH THIET KE — bo bot phan tu khoi
topbar mobile — chu khong phai sua loi. Xem M1 o muc 6.

## 2. `.chip` — DA LO VA DA SUA (`13d6ddd`), giu lai vi chan doan ban dau SAI

Ban ghi truoc o muc nay noi ".chip { min-width: 44px } — CHUA LO". Ca hai ve
deu sai, giu lai de khong ai lap lai chan doan do.

**Da lo.** Commit 3b (`f5e6afc`) them `padding-left: env(safe-area-inset-left)`
cho `.col-filters`. O che do NGANG voi inset 59px, cho du bien mat:
`.chip-row` 171px -> 112px, chip 81px -> 51px, chu "Tất cả" 42px trong hop
39px — **tran 3px**, dung hai chip.

**Va khai bao co loi KHONG PHAI `min-width: 44px`.** O <=1280px `.chip-row` la
GRID (`1fr 1fr`) chu khong phai flex, va `.chip` da co `flex: none`. Track `1fr`
la `minmax(auto, 1fr)`; san `auto` cua grid item bi `min-width: 0` (trong khoi
grid) xoa di. Dat 44px o day con TE HON: hop 32px cho chu 42px.
Sua thanh `min-width: min-content` (styles.css:1587).

`min-width: 44px` van con o hai cho va van dung: `.chip` goc (dong 595) va khoi
`@media (pointer: coarse)` (dong 2601). Chung phuc vu vung cham cho nut NHO hon
44px, khong phai lam san cho nut lon hon.

Do hoi quy o moi viewport, ca hai che do cua `.chip-row` (flex >1280px, grid
<=1280px): khong doi cho nao khac.

## 3. `.icon-btn` bi `min-width: 44px` de len `width: 26px`

`@media (pointer: coarse)` ap `min-width: 44px` cho `.icon-btn`, ma theo spec
`min-width` thang `width`. Nut icon vuong 26px vi the thanh 44px rong tren MOI
thiet bi cam ung. Khong phai loi tran, nhung khong ai chu y — `.icon-btn` duoc
thiet ke la o vuong.

## 4. Dai tab cuon ngang khong co tin hieu bao con tab ben phai — DA SUA 15/10/2026

> **DA SUA 15/10/2026.** Mep dai tab mo dan bang `mask-image`, hai lop
> `co-cuon-trai` / `co-cuon-phai` do `capNhatVienCuon()` bat/tat theo
> `scrollLeft` that.
>
> **Do lai truoc khi sua thi TE HON con so ghi duoi day**, vi hai tab duoc
> them sau (Hom nay, MA7x25):
>
> | khung | scrollWidth | clientWidth | bi an |
> |---|---|---|---|
> | 402px | 696 | 386 | 310px |
> | 375px | 718 | 359 | **dung mot nua** |
>
> (Ghi chep goc noi 542/386, hoi con 6 tab.) Cung dang so lieu mục trong tai
> lieu nay bi trôi nhu con so 1708px o muc 7 — **do lai truoc khi tin**.
>
> **Vi sao `mask-image` chu khong phai lop phu, mui ten, hay thanh cuon:**
> bo do co phep kiem `tab:cuoi-toi-duoc-sau-khi-cuon` dung
> `elementFromPoint`. Mot lop phu hay mot nut mui ten se CHAN diem do va bien
> mot tin hieu thi giac thanh loi chuc nang. Mask khong nhan su kien con tro,
> khong doi bo cuc, khong doi vung cuon.
>
> **Tin hieu phai THEO vi tri cuon, khong duoc to co dinh.** Lam mo ben phai
> khi da cuon het la noi doi, va mot tin hieu sai con te hon khong co tin
> hieu. Ba phep kiem hanh vi moi trong `functional.mjs` canh dung chuyen do,
> va chung chay o MOI khung — nhanh "khong cuon duoc thi khong mo gi" (desktop
> tu 1487px) cung duoc kiem, neu khong thi nhanh do khong ai canh.
>
> Da pha cho do 5/5 cach pha. Mot "lo hong" o luot dau hoa ra la MA CUA TOI
> DU, khong phai phep kiem yeu: trinh duyet kep `scrollLeft` trong `[0, max]`
> nen hai dieu kien bien da tu phu truong hop khong cuon duoc, va bien
> `co = max > 1` khong bao gio doi ket qua. Da bo.

### Ghi chep goc (truoc 15/10/2026)

Phat sinh tu commit 2 (`ef88f16`). Truoc do tab bi bop cho vua man hinh nen
nguoi dung thay het (du chu dinh vao nhau). Nay dai tab cuon dung cach —
`scrollWidth=542` tren `clientWidth=386` o 402px — nhung khong co bong mo o
mep, mui ten, hay thanh cuon nhin thay duoc. Nguoi dung khong biet con hai tab
nua ben phai.

Van de thiet ke, khong phai loi bo cuc.

## 5. O nhap ma bi co — DA SUA 13/10/2026

> **DA SUA 13/10/2026.** O nhap ma khong con nam tren topbar: no xuong dau than
> trang Phan tich ma (`.analyzer-searchbar`, khai 320px). Tren topbar no la thu
> bi flex ep co dau tien; o than trang khong ai ep no.
>
> `accepted.json` nay RONG. Do: `bp-1441-mouse` va `bp-1441-touch` moi khung
> DA SUA 9, CON LAI 0, MOI 0.
>
> Nhan day cung doi duoc nguong cua phep kiem `analyzer:o-nhap-du-rong` trong
> `functional.mjs`: tu **200px (con so AP DAT, ghi ro la khong co co so)** xuong
> **141px, la be rong placeholder "Nhap ma, vd: FPT"**. Doi duoc vi ban chat o
> nay da doi — nguong 200 ton tai de bat viec BI EP CO, viec khong con xay ra;
> cau hoi dung la "placeholder co lot khong", va 141 hoi dung cau do.


> **Cap nhat 23/09/2026 — dai da DOI, van de thi chua het.** Them tab "Hom nay"
> (tab thu sau) khien topbar mot hang can them ~100px, nen nguong dua dai tab
> xuong hang rieng duoc nang tu 1280 len **1440**. He qua: dai 1281-1440px
> nay SACH (ca muc 5 lan muc 7 o do deu het), nhung van de day len dai
> **1441-1707px**. Do that o 1800px, topbar mot hang o tab Phan tich ma can
> 1708px: topbar-left 230 + dai tab 778 + o nhap 280 + topbar-right 316 +
> padding 32 + gap 72. Khong man hinh pho bien nao du rong, va nang tiep nguong
> se bat MOI man desktop xuong hai hang — nen van giu nguyen quyet dinh khong
> sua. Diem tot len: o 1441 vung chu con 135px thay vi 82px cua dai cu.
> Khung canh gac trong `accepted.json` doi sang `bp-1441-mouse`/`bp-1441-touch`.

### Ghi chep goc (dai 1281-1365px, truoc 23/09/2026)

Phep kiem `analyzer:o-nhap-du-rong` (nguong `w >= 200`) bao do o bon khung:
`bp-1281`, `bp-1281-touch`, `d-1366`, `ipad-1366`.

Nguyen nhan: o dai 1281-1365px KHONG con `flex-wrap` (dai tab chi xuong dong
rieng o <=1280px) ma cung CHUA du cho cho topbar mot hang. `.topbar-analyzer`
khong co `flex-shrink: 0` nen no la thu bi co truoc. Khai `width: 280px`, do
that:

| be rong man | o nhap | vung chu | placeholder 115px | "FPT" 22px |
| ---: | ---: | ---: | --- | --- |
| 1281 | 82 | 56 | **cat mat 59px** | lot |
| 1300 | 101 | 75 | **cat mat 40px** | lot |
| 1340 | 141 | 115 | vua du | lot |
| 1366 | 167 | 141 | lot | lot |
| 1920 | 280 | 254 | lot | lot |

Vi sao khong sua:

- Chuc nang khong hong o dau. `maxlength="10"` nhung ma co phieu Viet Nam dai
  3 ky tu; "FPT" chi can 22px, con thua o ca 1281px (vung chu 56px).
- Chi PHAN GOI Y bi cat, va chi trong dai 1281-1339px — rong 59px, khong co
  thiet bi pho bien nao nam trong do (1280, 1366, 1440 deu ngoai).
- Chan co (`flex-shrink: 0`) se day phan co lai sang `.topbar-left` /
  `.topbar-right`, tuc doi mot muc khong ai thay lay chuyen nhan vo dong nang
  them (xem muc 7).

**Luu y ve chinh phep kiem**: nguong 200px la con so ap dat, khong buoc vao yeu
cau nao. Hai khung 1366 that ra KHONG co gi sai — placeholder lot, chu lot — ma
van do chi vi 167 < 200. Nguong dung nghia hon la "placeholder co lot khong".
Chua doi vi doi nguong luc nay la sua phep kiem cho no xanh, khong phai sua
trang. Ghi lai de lan sau quyet dinh co du so.

Bon khung nay duoc danh dau `accepted` trong `tools/viewport-check/accepted.json`.
`diff.mjs` KHONG tinh la loi, nhung VAN IN RA moi lan chay kem ly do va tro ve
day. Van con canh gac: neu `w` tut xuong duoi muc hom nay (82 o 1281, 167 o
1366) thi bao do — luc do khong con la "muc da chap nhan" nua ma la buoc lui moi.

`accepted` KHAC "nhieu". Nhieu la bo do sai, phai vut bo do di. Day la muc co
that ma ta chon song chung, co ho so.

## 6. Ba viec thuoc dot sau (M1, M2, M3)

Ghi lai tu ban dung mau. **Canh bao ve ban dung mau**: no do AI sinh ra, so lieu
trong do SAI va khong duoc dung lam chuan — AAPL lap ba lan voi ba muc gia khac
nhau, mot cho go nham thanh "APPL", thang do ghi nhan "Bullish Neutral Bullish",
hang chip tran ra ngoai khung. **Bang mau trong ban mau KHONG ap dung**: du an
nay da chot nam mau trang thai gia theo quy uoc san Viet Nam va thu tu nap
`tokens.css` truoc `styles.css`. Chi lay Y TUONG BO CUC.

### M1 — thanh dieu huong duoi — DA LAM 10/12/2026 (bo cuc v3)

> **DA LAM 10/12/2026.** Bon muc dieu huong co dinh (Hom nay, Scan,
> Watchlist, Ma) — o <=768px la thanh co dinh o day man hinh, tren desktop
> nam giua topbar. Chien luoc thanh chip loc trong Scan (`.strategy-tabs`
> ra khoi topbar). Do o 402x714 sau khi lam: topbar 57px mot hang (truoc
> 138px ba hang).
>
> Hai thay doi o bo do di kem:
> - `probe.mjs` BO QUA phan tu bi `.main-nav` co dinh che: thanh day che
>   noi dung dang cuon la dung thiet ke.
> - `functional.mjs` them `mobile:noi-dung-cuoi-tren-thanh-day`: cuon het
>   trang thi dong cuoi phai nam tron tren thanh day. Da pha (bo
>   `padding-bottom` cua body) va no do. Luu y: trang cuon bang `<body>`,
>   khong bang cua so — `window.scrollTo` khong lam gi.


> **Dinh chinh ten goi 13/10/2026.** `accepted.json` tung dung chu "M1" cho mot
> viec KHAC: bo bot phan tu khoi topbar de chua loi be rong tren desktop. Viec
> do da lam xong 13/10 (xem muc 5 va 7). M1 **o day** la thanh dieu huong duoi
> cho mobile, nham vao CHIEU CAO topbar o 402x714, va chua lam.
>
> Phan "con 4 nhan vo dong o 1281px" ghi duoi day la so CU: dai do da sach tu
> 23/09, va dai 1441-1486px da sach tu 13/10.


Chuyen viec chuyen chien luoc xuong thanh co dinh o day man hinh. Dung ngon
cai voi toi hon dai tab cuon ngang o tren cung.

Cho lay lai duoc, do o 402x714 sau commit 5: dai tab 50px, cong hai nhom nhan
`.topbar-left` 18px + `.topbar-right` 44px la 62px nua neu don luon. Topbar
138px co the ve khoang 76px hoac thap hon. Moi 39px lay lai duoc la them mot
hang bang tren man 714px.

(Con so 118px trong ban ghi truoc da cu: no do TRUOC commit 5, khi hop phan
tich con chiem mot dong goi.)

Dung vao topbar, nen phai co luoi truoc. Phep kiem `textWrap` (them o dot nay)
la luoi do. Sau commit 5 no da sach o 1366-1920px; con **4 nhan vo dong o
1281px** — phan ep that, doc lap voi hop phan tich, chua sua.

### M2 — duong gia thu nho 5 phien

Mot o dinh huong trong moi hang bang, ve gia dong cua nam phien gan nhat.
Can du lieu lich su ma bang hien khong co — phai doi backend, nen khong the
lam trong dot bo cuc.

### M3 — bo cuc the hai cot tren mobile — DA XEM XET, TU CHOI

Ban mau dat moi ma thanh mot the, hai the mot hang. Tu choi vi:

- 402px chia doi con ~193px moi the, tru padding con ~170px cho gia + thay doi
  + khoi luong + tieu chi. It hon mot hang bang hien tai (386px) rat nhieu.
- Bang hien tai da co `prio-*` de an cot theo do rong; the khong tan dung duoc.
- Mat kha nang so sanh theo cot, von la muc dich chinh cua man loc.

## 7. Bon nhan topbar vo dong — DA SUA 13/10/2026

> **DA SUA 13/10/2026** bang viec bo bot phan tu khoi topbar, cong nang nguong
> @media. Hai thay doi:
>
>   1. O nhap ma (277px) xuong than trang — xem muc 5.
>   2. Dong ho (84px) bo khoi topbar trang scanner. Ly le da co san trong
>      `styles.css` tu truoc, o `@media (max-width: 420px)`: may nao cung co
>      san mot dong ho, con "thi truong dang mo hay dong" thi khong. Nay ap cho
>      moi be rong. `web/valuation/index.html` GIU dong ho — trang do khong
>      chat, va no dung chung lop `.time` nen lop CSS phai o lai.
>
> Cong hai gap 24px, topbar bo duoc **409px**. Yeu cau tu ~1821px xuong:
>
> | che do | yeu cau |
> |---|---|
> | chuot | 1469px |
> | **cam ung** | **1487px** |
>
> (Do tai 1600px, chu ghim vao truong hop rong nhat va DA GO `setInterval`
> truoc khi ghim. Cam ung ton hon vi `@media (pointer: coarse)` dat
> `min-width: 44px` cho `.icon-btn`, lam `topbar-right` no tu 252 len 270.)
>
> Nguong @media nang **1440 -> 1487** (lay so cam ung) de dong dai 1441-1486px.
> Chot 1469 thi iPad ngang va man cam ung 1470-1486px van vo dong — bo do bat
> dung viec do o khung `bp-1470-touch` khi toi thu nguong 1469 truoc.
>
> **Lap luan cu trong `accepted.json` — "khong the chua bang cach nang tiep
> nguong ma khong bat MOI man desktop xuong hai hang" — da het hieu luc, va het
> vi CON SO DOI, khong vi ai doi y.** Luc viet no, topbar can 1708px nen nguong
> 1708 se bat moi man desktop xuong hai hang. Sau khi bo 409px thi nguong moi
> chi anh huong dai **1441-1486px, rong 46px** thay vi 267px.
>
> Luu y: dai tab van xuong hang rieng tu 1486px tro xuong, y nhu truoc o 1440px
> — do la co che da co va la THIET KE, khong phai he qua cua lan sua nay.
>
> **KHONG phai "M1" cua muc 6.** `accepted.json` goi viec bo phan tu khoi
> topbar la M1; muc 6 duoi day goi M1 la *thanh dieu huong duoi cho mobile*.
> Hai viec khac nhau: viec vua lam giai quyet BE RONG tren desktop, con M1 cua
> muc 6 giai quyet CHIEU CAO topbar tren mobile 402x714 va VAN CON MO.


> **Dinh chinh 24/09/2026.** Hom 23/09 toi ghi muc nay "DA SUA" sau khi nang
> nguong dai tab tu 1280 len 1440. **Ket luan do SAI**, va sai vi phep do:
> luc do thi truong dang dong nen `#market-text` la "NGOÀI GIỜ" (9 ky tu).
> Trong gio giao dich no la **"ĐANG GIAO DỊCH" (14 ky tu)** va topbar chen.
>
> Tu 24/09 bo do **dong bang chu doi theo gio vao truong hop RONG NHAT** truoc
> khi do (`check.mjs`, `dongBangChuDong`), nen bat duoc. Do lai: `bp-1441-mouse`
> va `bp-1441-touch` moi khung 8 muc, on dinh qua nhieu luot.
>
> Dai cu 1281-1299px **da sach that**. Dai moi la **1441-1707px**, cung goc voi
> muc 5: topbar mot hang o tab Phan tich ma can 1708px. Van giu quyet dinh
> khong sua vat — cach sua that la M1. `accepted.json` doi khung sang
> `bp-1441-mouse` / `bp-1441-touch`.
>
> **Va viec doi sang chuoi dai tim ra mot loi THAT, da sua ngay.** O
> `m-375x667` (iPhone SE), trong gio giao dich ca `#market-text` lan `#clock`
> deu vo hai dong. Khong ai thay suot tu truoc toi nay vi moi lan do deu chay
> ngoai gio. Sua: an dong ho duoi 420px (`styles.css`, `@media max-width: 420px`).
> Bo dong ho chu khong bo trang thai thi truong — dien thoai nao cung co san
> dong ho, con "thi truong dang mo hay dong" thi khong.
>
> Bai hoc: mot phep do phu thuoc dong ho tuong co the noi bat ky dieu gi tuy
> luc chay. Bo do bay gio khong con phu thuoc do nua.

### Ghi chep goc (truoc 23/09/2026)

Sau commit 5, phep kiem `textWrap` sach o 1300px tro len. Con lai mot dai hep:

| be rong | so nhan vo dong |
| ---: | ---: |
| 1281 - 1298 | 4 |
| 1300 tro len | 0 |

Bon nhan: `.brand-name` ("VN-SCANNER"), `#live-text` ("EOD dd/mm hh:mm"),
`#market-text` ("NGOÀI GIỜ"), `#clock.time` ("hh:mm:ss ICT") — moi cai 2 dong.

Cung co che voi muc 5: o 1281-1299px khong con `flex-wrap` (dai tab chi xuong
dong rieng o <=1280px) ma cung chua du cho. Khac muc 5 o cho day la phan ep
THAT — no khong biet mat khi an hop phan tich di, nen commit 5 khong dong toi.

Chua sua vi:

- Dai chi rong 19px. Khong co thiet bi pho bien nao trong do; 1280 va 1366 deu
  ngoai. Dung mot diem ngat rieng cho 19px la them mot nhanh CSS phai nuoi.
- Cach sua that (bo bot phan tu khoi topbar) chinh la M1 o muc 6. Sua vat o day
  se phai go ra khi lam M1.
- Khong danh dau `accepted`: bon muc nay co san trong moc chuan nen chung roi
  vao cot CON LAI, khong lam do phep kiem. Danh dau `accepted` chi can khi mot
  muc se roi vao cot MOI PHAT SINH.

Ba cot sau commit 5: DA SUA 582, CON LAI 20, MOI PHAT SINH 0. CON LAI 20 =
16 (4 nhan x 2 khung 1281 x 2 luot do) + 4 (muc 5).
