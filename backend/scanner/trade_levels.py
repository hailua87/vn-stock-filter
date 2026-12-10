"""
Cắt lỗ / mục tiêu / R:R cho kết quả scan (blueprint v4 §7.3, §14.4 — audit F5).

Quy tắc đã chốt (22/09/2026), dùng đúng dữ liệu đã có, không thêm giả định:

    cắt lỗ  = hỗ trợ gần nhất DƯỚI giá đóng cửa   (m_supports),
              cách giá ÍT NHẤT 1×ATR (sửa 10/12/2026, xem dưới)
    mục tiêu = kháng cự gần nhất TRÊN giá đóng cửa (m_resistances)
    R:R     = (mục tiêu − giá) / (giá − cắt lỗ)

Không có "vùng vào": giá đóng cửa là mốc. Thiếu một trong hai mức thì KHÔNG
hiển thị R:R (không thay bằng số mặc định) và `levels_note` nói rõ thiếu gì.

Khoảng cắt lỗ tối thiểu (10/12/2026):
  Bản 22/09 lấy hỗ trợ gần nhất bất kể gần cỡ nào. IDC phiên 10/12/2026: giá
  35,10, hỗ trợ 34,98 — cách 0,34% trong khi ATR là 3,07% — nên R:R ra 14,17.
  Mức cắt lỗ nằm trong biên dao động một phiên thì không phải mức cắt lỗ, và
  R:R chia cho khoảng đó là con số vô nghĩa. Cùng phiên, 5/10 tín hiệu
  Pre-Breakout có cắt lỗ gần hơn 1×ATR.
  Nay hỗ trợ gần hơn MIN_STOP_ATR × ATR bị BỎ QUA; lấy hỗ trợ kế tiếp đủ xa.
  Không còn mức nào đủ xa thì không có cắt lỗ, không có R:R, và ghi rõ lý do.
  THIẾU ATR thì không kiểm được: giữ mức cắt lỗ (nó vẫn là một hỗ trợ thật)
  nhưng KHÔNG tính R:R. Mặc định bi quan là cố ý — mặc định ngược lại nghĩa là
  một chiến lược quên ghi `atr_pct` sẽ lặng lẽ đưa lại đúng lỗi này.

Ràng buộc thị trường VN (§7.4):
  - Kịch trần: không đề xuất mức nào (mua ở trần không khả thi).
  - Kịch sàn: gắn cờ để giao diện KHÔNG hiển thị tín hiệu.

Các mức là GỢI Ý THEO CHIẾN LƯỢC, không phải lệnh — giao diện phải ghi câu đó.
"""
from __future__ import annotations

from typing import Optional, Sequence

MIN_STOP_ATR = 1.0      # cắt lỗ không gần giá hơn ngần này lần ATR
NO_ATR_NOTE = 'Thiếu ATR — không kiểm được khoảng cắt lỗ tối thiểu'
TOO_CLOSE_NOTE = 'Hỗ trợ dưới giá đều gần hơn 1×ATR'

CEILING_NOTE = 'Kịch trần — không đề xuất mức vào'
FLOOR_NOTE = 'Kịch sàn — không hiển thị tín hiệu'


def _nearest(levels: Optional[Sequence[dict]], close: float, below: bool,
             min_dist: float = 0.0) -> Optional[float]:
    """Mức gần giá nhất, dưới (below=True) hoặc trên giá, cách giá >= min_dist."""
    best = None
    for lv in levels or []:
        p = lv.get('price') if isinstance(lv, dict) else lv
        if p is None:
            continue
        p = float(p)
        if abs(close - p) < min_dist:
            continue
        if below and p < close or (not below and p > close):
            if best is None or abs(close - p) < abs(close - best):
                best = p
    return best


def _atr_value(atr_pct) -> Optional[float]:
    """ATR% hợp lệ (số dương hữu hạn) hoặc None."""
    try:
        v = float(atr_pct)
    except (TypeError, ValueError):
        return None
    return v if v == v and 0 < v < float('inf') else None


def levels_for(close: Optional[float], supports, resistances,
               limit_status: Optional[str] = None, atr_pct=None) -> dict:
    """Trả {'stop', 'target', 'rr', 'levels_note', 'suppress_signal'}."""
    out = {'stop': None, 'target': None, 'rr': None,
           'levels_note': None, 'suppress_signal': False}
    if limit_status == 'floor':
        return {**out, 'levels_note': FLOOR_NOTE, 'suppress_signal': True}
    if limit_status == 'ceiling':
        return {**out, 'levels_note': CEILING_NOTE}
    if close is None or close <= 0:
        return {**out, 'levels_note': 'Thiếu giá đóng cửa'}

    atr = _atr_value(atr_pct)
    any_support = _nearest(supports, close, below=True)
    min_dist = close * atr / 100 * MIN_STOP_ATR if atr is not None else 0.0
    stop = _nearest(supports, close, below=True, min_dist=min_dist)
    target = _nearest(resistances, close, below=False)
    out['stop'], out['target'] = stop, target

    if stop is None and any_support is not None:
        # Có hỗ trợ nhưng mức nào cũng nằm trong 1×ATR.
        out['levels_note'] = TOO_CLOSE_NOTE
        return out

    missing = []
    if stop is None:
        missing.append('hỗ trợ dưới giá')
    if target is None:
        missing.append('kháng cự trên giá')
    if missing:
        out['levels_note'] = 'Thiếu ' + ' và '.join(missing)
        return out

    if atr is None:
        out['levels_note'] = NO_ATR_NOTE
        return out

    risk = close - stop
    out['rr'] = round((target - close) / risk, 2) if risk > 0 else None
    return out


def attach(results) -> list:
    """Gắn stop/target/rr vào `metrics` của mọi kết quả strategy (dùng chung cho cả 4)."""
    for r in results or []:
        m = getattr(r, 'metrics', None)
        if not isinstance(m, dict):
            continue
        m.update(levels_for(getattr(r, 'close', None), m.get('supports'),
                            m.get('resistances'), m.get('limit_status'),
                            m.get('atr_pct')))
    return results
