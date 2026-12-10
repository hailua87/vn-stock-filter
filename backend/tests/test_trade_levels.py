"""
Cắt lỗ / mục tiêu / R:R (blueprint v4 §7.3, §14.4 — audit F5).

Số kiểm tay lấy từ TIP phiên 22/09/2026 trong web/data/latest.json:
  giá 16,35 · hỗ trợ 16,21 và 15,60 · kháng cự 16,59 / 16,90 / 17,21
  → cắt lỗ 16,21; mục tiêu 16,59; R:R = (16,59 − 16,35) / (16,35 − 16,21) = 1,71
"""
import sys
from pathlib import Path
from types import SimpleNamespace
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import pytest

from scanner import trade_levels as TL

# ATR nhỏ cho các phép kiểm có từ 22/09: chúng kiểm việc CHỌN mức gần nhất và
# phép chia R:R, không kiểm sàn khoảng cắt lỗ. 0,5% để hỗ trợ 16,21 (cách giá
# 0,86%) không chạm sàn. Sàn có nhóm phép kiểm riêng ở cuối tệp.
ATR_NHO = 0.5

SUP = [{'price': 16.21}, {'price': 15.60}]
RES = [{'price': 16.59}, {'price': 16.90}, {'price': 17.21}]


def test_nearest_levels_and_rr_from_real_signal():
    out = TL.levels_for(16.35, SUP, RES, atr_pct=ATR_NHO)
    assert (out['stop'], out['target']) == (16.21, 16.59)
    assert out['rr'] == pytest.approx(1.71, abs=0.01)
    assert out['levels_note'] is None and out['suppress_signal'] is False


def test_levels_ignore_wrong_side_even_if_closer():
    """Hỗ trợ phải DƯỚI giá, kháng cự phải TRÊN giá — kể cả khi mức sai phía gần hơn."""
    out = TL.levels_for(16.35, [{'price': 16.34}, {'price': 16.50}], [{'price': 16.30}, {'price': 16.59}], atr_pct=0.05)
    assert out['stop'] == 16.34 and out['target'] == 16.59


@pytest.mark.parametrize('sup,res,missing', [
    ([], RES, 'hỗ trợ dưới giá'),
    (SUP, [], 'kháng cự trên giá'),
    ([{'price': 17.0}], RES, 'hỗ trợ dưới giá'),     # chỉ có hỗ trợ nằm trên giá
])
def test_missing_side_gives_no_rr_and_says_why(sup, res, missing):
    out = TL.levels_for(16.35, sup, res)
    assert out['rr'] is None and missing in out['levels_note']


def test_ceiling_has_no_levels():
    out = TL.levels_for(16.35, SUP, RES, limit_status='ceiling')
    assert out['stop'] is None and out['target'] is None and out['rr'] is None
    assert out['levels_note'] == TL.CEILING_NOTE and out['suppress_signal'] is False


def test_floor_marks_signal_suppressed():
    out = TL.levels_for(16.35, SUP, RES, limit_status='floor')
    assert out['suppress_signal'] is True and out['levels_note'] == TL.FLOOR_NOTE


def test_zero_risk_gives_no_rr():
    """Giá bằng đúng hỗ trợ: chia cho 0 → R:R để trống, không phải vô cực."""
    out = TL.levels_for(16.21, [{'price': 16.21}], RES)
    assert out['stop'] is None and out['rr'] is None


def test_attach_updates_metrics_of_each_result():
    results = [
        SimpleNamespace(ticker='TIP', close=16.35,
                        metrics={'supports': SUP, 'resistances': RES, 'limit_status': 'normal',
                                 'atr_pct': ATR_NHO}),
        SimpleNamespace(ticker='XXX', close=10.0,
                        metrics={'supports': [], 'resistances': [], 'limit_status': 'ceiling'}),
        SimpleNamespace(ticker='NOMETRICS', close=1.0, metrics=None),
    ]
    TL.attach(results)
    assert results[0].metrics['rr'] == pytest.approx(1.71, abs=0.01)
    assert results[1].metrics['levels_note'] == TL.CEILING_NOTE
    assert results[2].metrics is None                      # không làm hỏng kết quả lạ


def test_scanner_attaches_levels_to_dataframe(monkeypatch):
    """Đi qua BreakoutScanner: metrics → cột m_stop / m_target / m_rr trong JSON."""
    import pandas as pd
    from scanner import scanner as sc

    class R:
        def __init__(self):
            self.ticker, self.close, self.total_score = 'TIP', 16.35, 7
            self.metrics = {'supports': SUP, 'resistances': RES, 'limit_status': 'normal',
                            'atr_pct': ATR_NHO}

        def to_dict(self):
            return {'ticker': self.ticker, 'close': self.close,
                    'total_score': self.total_score,
                    **{f'm_{k}': v for k, v in self.metrics.items()}}

    monkeypatch.setattr(sc, 'evaluate', lambda df, tk, cfg: R())
    df = pd.DataFrame({'Ticker': ['TIP'], 'Date': ['2026-09-22']})
    out = sc.BreakoutScanner(fetch_corporate_actions=False).scan_from_dataframe(df)
    assert out.iloc[0]['m_stop'] == 16.21
    assert out.iloc[0]['m_target'] == 16.59
    assert out.iloc[0]['m_rr'] == pytest.approx(1.71, abs=0.01)


# ── Khoảng cắt lỗ tối thiểu theo ATR (10/12/2026) ───────────────────────────
#
# Số kiểm tay lấy từ web/data/latest.json phiên 10/12/2026:
#   IDC giá 35,10 · ATR 3,07% · hỗ trợ 34,98 / 33,86 / 32,95 · kháng cự 36,80
#     sàn = 35,10 × 3,07% = 1,078  → 34,98 (cách 0,12) bị bỏ, 33,86 (cách 1,24) đạt
#     R:R = (36,80 − 35,10) / (35,10 − 33,86) = 1,37      (bản cũ ra 14,17)
#   HAG giá 13,70 · ATR 1,88% · hỗ trợ 13,64 / 13,25 · kháng cự 13,88
#     sàn = 0,258 → 13,64 (cách 0,06) bị bỏ, 13,25 (cách 0,45) đạt
#     R:R = 0,18 / 0,45 = 0,40                             (bản cũ ra 3,0)

def _lv(*prices):
    return [{'price': p} for p in prices]


@pytest.mark.parametrize('close,atr,sup,res,stop,rr', [
    (35.10, 3.07, _lv(34.98, 33.86, 32.95), _lv(36.80), 33.86, 1.37),
    (13.70, 1.88, _lv(13.64, 13.25), _lv(13.88, 14.07, 14.27), 13.25, 0.40),
])
def test_ho_tro_gan_hon_1_atr_bi_bo_qua(close, atr, sup, res, stop, rr):
    out = TL.levels_for(close, sup, res, atr_pct=atr)
    assert out['stop'] == stop
    assert out['rr'] == pytest.approx(rr, abs=0.01)
    assert out['levels_note'] is None


def test_moi_ho_tro_deu_qua_gan_thi_khong_co_cat_lo_va_noi_ro():
    out = TL.levels_for(35.10, _lv(34.98, 34.50), _lv(36.80), atr_pct=3.07)
    assert out['stop'] is None and out['rr'] is None
    assert out['target'] == 36.80                 # mục tiêu vẫn là thông tin thật
    assert out['levels_note'] == TL.TOO_CLOSE_NOTE


def test_cach_dung_1_atr_thi_dat():
    """Biên: sàn là 'gần hơn', không phải 'gần hơn hoặc bằng'."""
    out = TL.levels_for(100.0, _lv(98.0), _lv(104.0), atr_pct=2.0)
    assert out['stop'] == 98.0 and out['rr'] == pytest.approx(2.0)
    out = TL.levels_for(100.0, _lv(98.01), _lv(104.0), atr_pct=2.0)
    assert out['stop'] is None


@pytest.mark.parametrize('atr', [None, float('nan'), 0, -1.0, 'abc', float('inf')])
def test_thieu_atr_thi_khong_tinh_rr(atr):
    """Bi quan: không kiểm được sàn thì không đưa ra R:R, nhưng giữ mức hỗ trợ."""
    out = TL.levels_for(16.35, SUP, RES, atr_pct=atr)
    assert out['stop'] == 16.21 and out['target'] == 16.59
    assert out['rr'] is None
    assert out['levels_note'] == TL.NO_ATR_NOTE


def test_attach_doc_atr_tu_metrics():
    r = SimpleNamespace(ticker='IDC', close=35.10, metrics={
        'supports': _lv(34.98, 33.86, 32.95), 'resistances': _lv(36.80),
        'limit_status': 'normal', 'atr_pct': 3.07})
    TL.attach([r])
    assert r.metrics['stop'] == 33.86 and r.metrics['rr'] == pytest.approx(1.37, abs=0.01)


def test_chien_luoc_nao_ghi_supports_cung_phai_ghi_atr_pct():
    """
    `attach` đọc `metrics['atr_pct']`. Chiến lược nào ghi `supports` mà quên
    `atr_pct` thì mọi tín hiệu của nó mất R:R (mặc định bi quan) — đúng, nhưng
    lặng lẽ. Phép kiểm này làm chuyện đó ồn lên.

    Dùng AST, không tìm chuỗi: tìm chuỗi sẽ khớp cả chú thích.
    """
    import ast
    root = Path(__file__).resolve().parent.parent / 'scanner'
    files = [root / 'criteria.py', *sorted((root / 'strategies').glob('*.py'))]
    seen = []
    for f in files:
        for node in ast.walk(ast.parse(f.read_text(encoding='utf-8'))):
            if not isinstance(node, ast.Dict):
                continue
            keys = {k.value for k in node.keys if isinstance(k, ast.Constant)}
            if 'supports' in keys and 'resistances' in keys and 'rsi14' in keys:
                seen.append(f.name)
                assert 'atr_pct' in keys, f'{f.name}: metrics có supports mà thiếu atr_pct'
    # Thước phải thực sự tìm thấy thứ nó đo: ba chiến lược có mức giá.
    assert sorted(set(seen)) == ['criteria.py', 'golden_cross.py', 'ichimoku.py']


def test_atr_pct_last_tinh_dung_va_tra_none_khi_khong_tinh_duoc():
    import pandas as pd
    from scanner.indicators import atr_pct_last
    n = 40
    df = pd.DataFrame({'High': [102.0] * n, 'Low': [98.0] * n, 'Close': [100.0] * n})
    assert atr_pct_last(df) == pytest.approx(4.0)        # TR = 4 mọi phiên, giá 100
    assert atr_pct_last(pd.DataFrame({'Close': [1.0]})) is None
    assert atr_pct_last(df.iloc[:0]) is None
