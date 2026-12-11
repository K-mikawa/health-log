import { Palette, Bell, SlidersHorizontal, BookOpen, HeartPulse, Database, Info } from 'lucide-react'

export const settingsSections = [
  { path: 'display', title: '表示設定', description: 'テーマ・文字サイズ・日付変更時刻', icon: Palette, items: ['テーマ', '文字サイズ', '初期表示期間', '週の開始曜日', '日付変更時刻', 'グラフの初期表示'] },
  { path: 'notifications', title: '通知設定', description: '朝・夜の血圧、お通じの記録通知', icon: Bell, items: ['朝の血圧', '夜の血圧', 'お通じ'] },
  { path: 'blood-pressure', title: '血圧の基準値', description: '統計分析に使用する基準値', icon: SlidersHorizontal, items: ['収縮期血圧', '拡張期血圧'] },
  { path: 'usage', title: '使い方ガイド', description: '基本操作・画面の見方・グラフの読み方', icon: BookOpen, items: [] },
  { path: 'guide', title: '健康管理ガイド', description: '測定方法・健康管理・記録の習慣化', icon: HeartPulse, items: ['血圧の測定方法', 'お通じの記録', '記録の習慣化'] },
  { path: 'data', title: 'データ管理', description: 'バックアップ・復元', icon: Database, items: ['バックアップ', 'データ復元'] },
  { path: 'about', title: 'アプリ情報', description: 'バージョン・データ保存方式', icon: Info, items: [] },
] as const
