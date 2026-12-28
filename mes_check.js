/* mes_check.js — v438
 * 저장 직전 입력값 확인 (막지 않고 한 번 묻는다)
 *  MESCHK.ask(rows, title) : 날짜·확정가 확인. rows=[{name, o:발주일, r:입고일, c:확정일, fix:확정가}]
 *    - 적지 않은 칸은 검사하지 않는다 (fix 는 넘겼을 때만 0원 확인)
 *    - 이상이 없거나 [확인]을 누르면 true, [취소]면 false
 *  MESCHK.qty(rows) : PartList 수량이 비었거나 0 인 줄 확인. rows=[{part_no, qty}]
 *  MESCHK.dates(row, today) : 문제 문구 목록만 돌려준다 (엑셀 등록 미리보기용)
 */
(function () {
if (window.MESCHK) return;
const T = () => new Date().toLocaleDateString('sv-SE');
const d10 = v => v ? String(v).slice(0, 10) : '';
function dates(x, today) {
  const t = today || T(), o = d10(x.o), r = d10(x.r), c = d10(x.c), out = [];
  if (o && o > t) out.push(`발주일 ${o} 이 오늘보다 뒤`);
  if (r && r > t) out.push(`입고일 ${r} 이 오늘보다 뒤`);
  if (c && c > t && c !== r) out.push(`확정일 ${c} 이 오늘보다 뒤`);
  if (o && r && r < o) out.push(`입고일 ${r} 이 발주일 ${o} 보다 빠름`);
  if (r && c && c < r) out.push(`확정일 ${c} 이 입고일 ${r} 보다 빠름`);
  return out;
}
const list = a => a.slice(0, 10).map(s => ' · ' + s).join('\n') + (a.length > 10 ? `\n … 외 ${a.length - 10}건` : '');
function ask(rows, title) {
  const bad = [], zero = [];
  for (const x of rows || []) {
    const e = dates(x); if (e.length) bad.push(`${x.name || ''} — ${e.join(', ')}`);
    if ('fix' in x && !(Number(x.fix) > 0)) zero.push(x.name || '(품번 없음)');
  }
  if (!bad.length && !zero.length) return true;
  const p = [];
  if (bad.length) p.push(`날짜를 확인해 주세요 (${bad.length}건)\n${list(bad)}`);
  if (zero.length) p.push(`확정가가 0원입니다 (${zero.length}건) — 제조원가에 0원으로 반영됩니다\n${list(zero)}`);
  return confirm(`⚠ ${title || '저장'} 전 확인\n\n${p.join('\n\n')}\n\n이대로 저장할까요?`);
}
function qty(rows) {
  const z = (rows || []).filter(r => !(Number(r.qty) > 0)).map(r => r.part_no || '');
  return !z.length || confirm(`⚠ 수량이 비어 있거나 0 인 줄이 ${z.length}건 있습니다.\n\n${list(z)}\n\n이대로 저장할까요?`);
}
window.MESCHK = { ask, qty, dates };
})();
