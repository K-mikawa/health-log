import { Sunrise, Sun, MoonStar, HeartPulse, Smile } from 'lucide-react'
import BowelStamp from '../common/BowelStamp'
import '../../styles/healthGuide.css'

export default function HealthGuide() {
  return <div className="health-guide">
    <div className="guide-hero"><HeartPulse size={38}/><h3>毎日の記録を、健康の味方に。</h3><p>自分の体を知ることから始めましょう。</p></div>
    <nav className="guide-shortcuts" aria-label="ガイドの目次">{[{id:'guide-bp-intro',label:'血圧',Icon:HeartPulse},{id:'guide-bowel-intro',label:'お通じ',Icon:Smile},{id:'guide-routine',label:'習慣化',Icon:Sun}].map(({id,label,Icon}) => <button key={id} type="button" onClick={() => document.getElementById(id)?.scrollIntoView({block:'start'})}><Icon size={23}/>{label}</button>)}</nav>
    <p className="muted-text">成人向けの一般的な健康管理情報です。診断や治療の代わりにはなりません。</p>
    <section id="guide-bp-intro" className="guide-section"><h3><HeartPulse size={23}/>1. 血圧を記録する理由と方法</h3>
      <p>高血圧は自覚症状がないことも多く、脳卒中、心臓病、腎臓病のリスクに関係します。家庭で継続して測定すると普段の血圧を把握しやすくなります。</p>
      <div className="guide-time morning"><Sunrise size={54}/><div><strong>朝の測定</strong><p>起床後1時間以内、排尿後、朝食・服薬前。</p></div></div><div className="guide-time night"><MoonStar size={54}/><div><strong>夜の測定</strong><p>就寝前。なるべく毎日同じ条件で測定しましょう。</p></div></div>
      <svg className="guide-figure" viewBox="0 0 300 180" role="img" aria-label="背もたれのある椅子に座り、腕を机に置いてカフを心臓の高さにする模式図"><g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"><path d="M65 55 V125 H130 M70 125 V165 M125 125 V165 M155 91 H275 M170 91 V165 M260 91 V165"/><circle cx="100" cy="30" r="17"/><path d="M100 48 V105 L145 120 V160 H165 M100 63 L145 85 H205"/></g><rect x="111" y="67" width="23" height="15" rx="4" fill="var(--color-primary)" transform="rotate(26 122 74)"/><path d="M85 73 H245" stroke="var(--color-systolic)" strokeDasharray="4 4"/><text x="177" y="65" fontSize="12" fill="currentColor">心臓の高さ</text></svg>
      <p>適切なサイズの上腕式血圧計を使い、背もたれに背をつけ、足を床に置き、腕を心臓の高さに支えます。座って1〜2分安静にし、会話せず測定します。喫煙、カフェイン、飲酒、入浴の直後は避けましょう。</p><p>原則として1機会に2回測定し、両方記録します。低い値が出るまで測り直す必要はありません。</p><p>家庭血圧の平均が繰り返し高い場合は医療機関へ相談してください。薬は自己判断で変更しないでください。</p>
      <p>減塩、適度な運動、適正体重、節酒、禁煙、十分な睡眠も大切です。胸痛、強い息苦しさ、突然の麻痺や言葉の障害があれば119番へ。</p>
    </section>
    <section id="guide-bowel-intro" className="guide-section"><h3><Smile size={23}/>2. お通じを記録する理由と方法</h3><p>排便の頻度や状態には個人差があります。毎日排便がなくても直ちに異常とは限りません。週3回未満、硬い便、強いいきみ、残便感などは便秘を考える手がかりです。</p><div className="guide-stamps">{(['excellent','normal','hard','diarrhea'] as const).map(condition => <BowelStamp key={condition} condition={condition} size={46} showLabel />)}</div><p>状態と量（小・中・大）は自分の普段の感覚を基準に記録します。痛みや気になる変化はメモに残しましょう。排便がなかった日は「排便なし」を記録すると未記録と区別できます。</p><p>食物繊維は徐々に増やし、水分制限がなければ適切に水分を取り、体を動かし、便意を我慢しないようにしましょう。</p><p>変化が長引く場合や血便、黒いタール状便、強い腹痛、脱水症状がある場合は速やかに医療機関へ相談してください。</p></section>
    <section id="guide-routine" className="guide-section"><h3><Sun size={23}/>3. 記録を習慣にする</h3><div className="guide-routine"><div className="guide-time morning"><Sunrise size={32}/><p><strong>朝</strong> 起床後の血圧</p></div><div className="guide-time daytime"><Sun size={32}/><p><strong>日中</strong> 排便後に記録</p></div><div className="guide-time night"><MoonStar size={32}/><p><strong>夜</strong> 就寝前の血圧と排便記録の確認</p></div></div><p>週に一度、同じ条件で測った値の傾向を確認しましょう。記録できない日があっても、次の日から続ければ大丈夫です。血圧と排便の同時変化だけでは因果関係は判断できません。</p></section>
    <section className="guide-section"><h3>参考情報</h3><p className="muted-text">参考となる資料：日本高血圧学会の家庭血圧測定に関する指針、国立循環器病研究センターの高血圧に関する一般向け情報、米国NIDDKの便秘に関する一般向け情報。統計の説明は本アプリの集計仕様に基づきます。医師による監修は受けていません。</p></section>
  </div>
}
