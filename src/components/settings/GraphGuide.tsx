import { Link } from 'react-router-dom'
import { HeartPulse, Smile, Lightbulb, ChartNoAxesCombined, Info, CircleAlert, ArrowRight } from 'lucide-react'
import { bloodPressureTopics, bowelTopics } from '../../data/healthGuideContent'
import type { GuideTopic } from '../../data/healthGuideContent'
function Topics({ topics }: { topics: GuideTopic[] }) {
  return <div className="guide-topics">{topics.map(topic => <details key={topic.title}><summary>{topic.title}</summary><div className="guide-topic-body"><p><Info size={17}/><span><strong>意味：</strong>{topic.meaning}</span></p><p><Lightbulb size={17}/><span><strong>見方：</strong>{topic.reading}</span></p><p><CircleAlert size={17}/><span><strong>注意点：</strong>{topic.caution}</span></p></div></details>)}</div>
}

export default function GraphGuide() { return (
    <section id="guide-statistics" className="guide-section"><h3><ChartNoAxesCombined size={23}/>統計・グラフの見方</h3><p>各項目を開くと、意味、読み方、注意点を確認できます。数値の良し悪しだけでなく、普段からの変化と記録件数に注目しましょう。</p><h4 id="guide-bloodPressure" className="guide-analysis-title"><HeartPulse size={23}/>血圧の分析</h4><Topics topics={bloodPressureTopics}/><Link className="secondary-button" to="/analysis?type=bloodPressure&detail=true">血圧の詳細分析を見る<ArrowRight size={18}/></Link><h4 id="guide-bowel" className="guide-analysis-title"><Smile size={23}/>お通じの分析</h4><Topics topics={bowelTopics}/><Link className="secondary-button" to="/analysis?type=bowel&detail=true">お通じの詳細分析を見る<ArrowRight size={18}/></Link></section>

) }
