import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'

// ============================================
// 1. テスト用データ
// ============================================

const data = [
  { name: '月', systolic: 125, diastolic: 75 },
  { name: '火', systolic: 132, diastolic: 80 },
  { name: '水', systolic: 118, diastolic: 72 },
  { name: '木', systolic: 135, diastolic: 82 },
  { name: '金', systolic: 128, diastolic: 78 },
]

// ============================================
// 2. テスト画面
// ============================================

export default function ChartTest() {
  return (
    <div
      style={{
        width: '100%',
        maxWidth: 600,
        margin: '0 auto',
        padding: 20,
        background: '#ffffff',
        color: '#222222',
      }}
    >
      <h1>Recharts 動作確認</h1>

      {/* =====================================
          TEST 1：固定サイズの棒グラフ
          ===================================== */}

      <h2>TEST 1：固定サイズの棒グラフ</h2>

      <BarChart
        width={300}
        height={250}
        data={data}
      >
        <CartesianGrid stroke="#cccccc" />

        <XAxis dataKey="name" />

        <YAxis />

        <Tooltip />

        <Legend />

        <Bar
          dataKey="systolic"
          name="最高血圧"
          fill="#dc6262"
          isAnimationActive={true}
        />

        <Bar
          dataKey="diastolic"
          name="最低血圧"
          fill="#4889c7"
          isAnimationActive={true}
        />
      </BarChart>

      {/* =====================================
          TEST 2：固定サイズの折れ線グラフ
          ===================================== */}

      <h2>TEST 2：固定サイズの折れ線グラフ</h2>

      <LineChart
        width={300}
        height={250}
        data={data}
      >
        <CartesianGrid stroke="#cccccc" />

        <XAxis dataKey="name" />

        <YAxis />

        <Tooltip />

        <Legend />

        <Line
          dataKey="systolic"
          name="最高血圧"
          stroke="#dc6262"
          strokeWidth={3}
          isAnimationActive={true}
        />

        <Line
          dataKey="diastolic"
          name="最低血圧"
          stroke="#4889c7"
          strokeWidth={3}
          isAnimationActive={true}
        />
      </LineChart>

      {/* =====================================
          TEST 3：可変サイズの棒グラフ
          ===================================== */}

      <h2>TEST 3：可変サイズの棒グラフ</h2>

      <div
        style={{
          width: '100%',
          height: 250,
          minWidth: 0,
        }}
      >
        <ResponsiveContainer
          width="100%"
          height="100%"
        >
          <BarChart data={data}>
            <CartesianGrid stroke="#cccccc" />

            <XAxis dataKey="name" />

            <YAxis />

            <Tooltip />

            <Legend />

            <Bar
              dataKey="systolic"
              name="最高血圧"
              fill="#dc6262"
              isAnimationActive={true}
            />

            <Bar
              dataKey="diastolic"
              name="最低血圧"
              fill="#4889c7"
              isAnimationActive={true}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* =====================================
          TEST 4：固定サイズの円グラフ
          ===================================== */}

      <h2>TEST 4：固定サイズの円グラフ</h2>

      <PieChart
        width={300}
        height={250}
      >
        <Pie
          data={data}
          dataKey="systolic"
          nameKey="name"
          cx="50%"
          cy="50%"
          outerRadius={90}
          fill="#268b80"
          isAnimationActive={true}
        />

        <Tooltip />
      </PieChart>

      {/* =====================================
          TEST 5：通常のSVG
          ===================================== */}

      <h2>TEST 5：通常のSVG</h2>

      <svg
        width={300}
        height={150}
        viewBox="0 0 300 150"
      >
        <rect
          x={20}
          y={20}
          width={60}
          height={100}
          fill="#dc6262"
        />

        <rect
          x={100}
          y={50}
          width={60}
          height={70}
          fill="#4889c7"
        />

        <rect
          x={180}
          y={35}
          width={60}
          height={85}
          fill="#268b80"
        />

        <line
          x1={10}
          y1={120}
          x2={280}
          y2={120}
          stroke="#333333"
          strokeWidth={2}
        />
      </svg>
    </div>
  )
}