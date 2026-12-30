import { useState, type FormEvent, type ReactNode } from 'react'
import { href, previousRoute, type Route } from '../route'
import { retireTax, workYears } from '../tax'
import { dots, fmt } from '../util'

type Form = { from: string; to: string; pay: string; mid: boolean; midDay: string; midPay: string; paid: string }
type Money = 'pay' | 'midPay' | 'paid'
type Day = 'from' | 'to' | 'midDay'

const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-') }
const blank = (): Form => ({ from: '', to: today(), pay: '', mid: false, midDay: '', midPay: '', paid: '' })
const num = (s: string) => Number(s.replace(/\D/g, ''))
const won = (v: number) => `${fmt(v)}원`

// 결과를 보고 돌아와도 입력한 값이 남는다. 개인 정보이므로 저장하지 않고, 새로고침하면 사라진다
let kept: Form | null = null

function check(f: Form): [keyof Form, string] | null {
  if (!f.from) return ['from', '입사일을 선택해 주세요.']
  if (!f.to) return ['to', '퇴사(예정)일을 선택해 주세요.']
  if (f.from > f.to) return ['to', '퇴사(예정)일이 입사일보다 빨라요.']
  if (!num(f.pay)) return ['pay', '예상 퇴직금액을 입력해 주세요.']
  if (!f.mid) return null
  if (!f.midDay) return ['midDay', '중간정산일을 선택해 주세요.']
  if (f.from > f.midDay || f.midDay > f.to) return ['midDay', '중간정산일은 입사일과 퇴사일 사이여야 해요.']
  if (!num(f.midPay)) return ['midPay', '중간정산 금액을 입력해 주세요.']
  if (num(f.paid) >= num(f.midPay)) return ['paid', '낸 세금이 중간정산 금액보다 많아요.']
  return null
}

/** /tax 는 입력, /tax/result 는 결과. 결과에서 뒤로 가면 입력 화면으로 돌아온다 */
export function Tax({ route }: { route: Route }) {
  const [form, setForm] = useState(() => kept ?? blank())
  const update = (next: Form) => { kept = next; setForm(next) }
  const result = route.path[1] === 'result' && !check(form)
  const back = () => { if (history.length > 1) history.back(); else location.hash = href('/') }
  return (
    <>
      <header className="bar">
        <button type="button" aria-label="뒤로" onClick={back}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button>
        <h1 className="screen">퇴직소득세 계산기</h1>
      </header>
      <main className="app" id="rtax">{result ? <Result form={form} /> : <Entry form={form} update={update} />}</main>
    </>
  )
}

function Entry({ form, update }: { form: Form; update: (f: Form) => void }) {
  const [error, setError] = useState('')
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const bad = check(form)
    setError(bad?.[1] ?? '')
    if (bad) (e.currentTarget.elements.namedItem(bad[0]) as HTMLInputElement | null)?.focus()
    else location.hash = href('/tax/result')
  }
  const reset = () => { update(blank()); setError(''); scrollTo(0, 0) }
  const day = (name: Day, label: string) => (
    <label className="f"><span>{label}</span><div><input name={name} type="date" required min="1950-01-01" max="2099-12-31" value={form[name]} onChange={(e) => update({ ...form, [name]: e.target.value })} /></div></label>
  )
  const money = (name: Money, label: string, hint = '금액 입력') => (
    <label className="f"><span>{label}</span><div><input name={name} inputMode="numeric" autoComplete="off" placeholder={hint} value={form[name]} onChange={(e) => {
      const v = e.target.value.replace(/\D/g, '').slice(0, 12)
      update({ ...form, [name]: v && fmt(Number(v)) })
    }} />원</div></label>
  )
  return (
    <form noValidate onSubmit={submit}>
      <h2 className="t">퇴직금 정보를 입력해 주세요.</h2>
      {day('from', '입사일')}
      {day('to', '퇴사(예정)일')}
      {money('pay', '예상 퇴직금액')}
      <h2 className="t t2">중간정산을 받은 적이 있나요?</h2>
      <label className="c"><input type="checkbox" checked={form.mid} onChange={(e) => update({ ...form, mid: e.target.checked })} />네, 받았어요</label>
      <fieldset disabled={!form.mid} aria-label="중간정산 정보">
        {day('midDay', '중간정산일')}
        {money('midPay', '중간정산 금액')}
        {money('paid', '중간정산 때 낸 퇴직소득세', '지방소득세 제외')}
      </fieldset>
      <div className="e" role="alert">{error}</div>
      <div className="b"><div><button type="button" onClick={reset}>초기화</button><button type="submit" className="m">확인</button></div></div>
    </form>
  )
}

function Result({ form }: { form: Form }) {
  const pay = num(form.pay), midPay = form.mid ? num(form.midPay) : 0, paid = form.mid ? num(form.paid) : 0
  const years = workYears(form.from, form.to), r = retireTax(pay + midPay, years, paid)
  const rows: [string, ReactNode][] = [['예상 퇴직금', won(pay)], ['퇴직 예정일', dots(form.to)], ['근속연수', `${years}년`]]
  if (form.mid) rows.push(['중간정산 금액', won(midPay)], ['이미 낸 퇴직소득세', won(paid)])
  rows.push(['예상 퇴직소득세', won(r.tax)], ['예상 지방소득세', won(r.local)], ['세금을 뺀 금액', won(pay - r.total)])
  const again = () => { const p = previousRoute()?.path; if (p?.[0] === 'tax' && !p[1]) history.back(); else location.hash = href('/tax') }
  return (
    <>
      <div className="a">
        <div><h2 className="t">퇴직금을 받을 때<br />예상되는 세금이에요.</h2><p className="s">{won(r.total)}</p></div>
        <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M12 6h28l10 10v42H12z" fill="var(--fill)" /><path d="M40 6v10h10M20 26h16M20 34h10" /><circle cx="44" cy="46" r="13" fill="#1b64da" stroke="var(--bg)" /><path d="m39 51 10-10M39.500 41.500h.01M48.500 50.500h.01" stroke="#fff" strokeWidth="3" /></svg>
      </div>
      <h3 className="h">상세 결과</h3>
      <dl className="d">{rows.map(([k, v]) => <div key={k} className="r"><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {r.over && <p className="w">※ 이미 낸 퇴직소득세가 더 많아 추가로 낼 세금이 없는 것으로 계산했어요.</p>}
      {form.mid && <p className="w">※ 중간정산 금액을 합쳐서 다시 계산한 뒤 이미 낸 퇴직소득세를 뺐어요.</p>}
      <p className="w">※ 2023년 이후 퇴직 기준으로 계산한 참고용 금액이라 실제 세금과 다를 수 있어요. 정확한 금액은 회사나 국세청에 확인하세요.</p>
      <div className="b"><div><button type="button" onClick={again}>다시 계산</button></div></div>
    </>
  )
}
