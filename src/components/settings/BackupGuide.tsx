import { isNativeBackup } from '../../services/nativeBackup'
import { BookOpen, Download, Upload, ShieldCheck, ChevronDown, ArrowRight, FileJson, FolderOpen, CheckCircle, AlertTriangle, HeartPulse, Smile, Settings, Smartphone, Cloud, Laptop, Hand, ArrowDown, Database } from 'lucide-react'

export default function BackupGuide() {
  return (
    <details className="backup-guide">
      <summary><BookOpen size={20}/> バックアップ・復元の使い方 <ChevronDown size={16} className="backup-guide-chevron"/></summary>
      <div className="backup-guide-body visual-backup">
        <div className="backup-hero">
          <strong>バックアップって何？</strong>
          <div className="backup-picture" aria-hidden="true"><div className="backup-phone"><HeartPulse color="var(--color-systolic)"/><Smile color="#e99a36"/><Settings/></div><ArrowRight/><div className="backup-paper"><ShieldCheck size={42}/></div></div>
          <div className="backup-picture-labels"><span>スマホの健康記録</span><span>記録のコピー</span></div>
          <p>大切な記録のコピーを作ることです。スマホが壊れても、別の場所に保存したコピーがあれば、保存した時点の血圧・お通じ・設定を戻せます。</p>
        </div>
        <h4><Download size={22}/> 記録を保存する</h4>
        <div className="backup-step"><span>1</span><div><strong>保存ボタンを押す</strong><div className="backup-demo"><small>データ管理　（操作例）</small><strong>バックアップ</strong><div className="backup-demo-button">{isNativeBackup ? 'バックアップを保存・共有' : 'バックアップを保存'}</div><Hand size={25}/></div><p>このガイドの下にある本物のボタンを押します。</p></div></div>
        <div className="backup-step"><span>2</span><div><strong>保存されたファイルを探す</strong><div className="backup-file"><FileJson size={32}/><div><strong>health-log_… .json</strong><small>これが健康記録のコピーです。</small></div></div><p>{isNativeBackup ? '共有画面で信頼できる保存先を選びます。共有画面を閉じただけでは保存されません。保存先のアプリでファイルを確認してください。' : 'スマホの「ファイル」アプリやブラウザのダウンロード履歴を確認します。保存先は端末によって異なります。'}</p></div></div>
        <div className="backup-step"><span>3</span><div><strong>別の場所にも保管する</strong><div className="backup-storage"><div><Cloud size={36}/>個人用クラウド</div><div><Laptop size={36}/>自分のパソコン</div></div><p>スマホ本体だけに保存すると、スマホをなくしたときにコピーも失う可能性があります。信頼できる別の場所にも保存しましょう。</p></div></div>
        <h4><Smartphone size={22}/> スマホを買い替えたら</h4>
        <div className="backup-journey"><div><Smartphone/><strong>古いスマホ</strong><small>保存する</small></div><ArrowRight/><div><FileJson/><strong>コピー</strong><small>移す</small></div><ArrowRight/><div><Smartphone/><strong>新しいスマホ</strong><small>復元する</small></div></div>
        <p>保存したファイルを新しいスマホに移し、「まいにち健康記録」の「設定 → データ管理」を開きます。記録は自動では移りません。</p>
        <h4><Upload size={22}/> 記録を元に戻す</h4>
        <div className="backup-step"><span>1</span><div><strong>保存していたファイルを選ぶ</strong><div className="backup-demo"><small>データ復元　（操作例）</small><div className="backup-demo-select"><FolderOpen size={20}/>ファイルを選択</div><ArrowDown size={20}/><div className="backup-file"><FileJson size={24}/>health-log_… .json</div></div><p>このガイドの下の「データ復元」でファイルを選びます。</p></div></div>
        <div className="backup-step"><span>2</span><div><strong>戻す記録を確認する</strong><div className="backup-demo"><strong>復元内容の確認</strong><div className="backup-demo-count"><span>血圧</span><b>120件</b></div><div className="backup-demo-count"><span>お通じ</span><b>60件</b></div><small>件数は説明用の例です。</small><div className="backup-demo-button">現在のデータを置き換えて復元</div></div><p>件数を確認して復元ボタンを押し、最終確認で了承します。</p></div></div>
        <div className="backup-step"><span>3</span><div><strong>記録が戻ったことを確認する</strong><div className="backup-file"><CheckCircle size={28}/>復元しました。</div><p>ホームやカレンダーで以前の記録を確認します。</p></div></div>
        <div className="backup-guide-note"><AlertTriangle size={22}/><div><strong>復元前に、今の記録も保存！</strong><div className="backup-storage backup-replace"><div><Database size={28}/>今の記録<br/>置き換わる</div><div><Database size={28}/>保存した記録<br/>復元される</div></div><p>昔の記録を追加する機能ではありません。今の記録と設定は置き換わります。</p></div></div>
        <div className="backup-guide-note"><ShieldCheck size={22}/><div><strong>コピーは大切に保管</strong><p>健康情報が入っており、暗号化されていません。他人に公開せず、新しいスマホで復元を確認するまで古い記録も残しましょう。</p></div></div>
        <p className="muted-text">定期的に保存し、機種変更やブラウザのデータ削除の前にも保存しましょう。</p>
      </div>
    </details>
  )
}
