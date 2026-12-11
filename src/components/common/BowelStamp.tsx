import { getBowelAmountScale, getBowelAmountLabel } from '../../utils/bowelAmountStatistics'
import type { BowelCondition, BowelAmount } from '../../types/health'

import { BOWEL_CONDITIONS } from '../../types/health'

// ============================================
// 1. コンポーネントの入力情報
// ============================================

interface BowelStampProps {
  condition: BowelCondition
  size?: number
  amount?: BowelAmount | null
  scaleAmount?: boolean
  showLabel?: boolean
  className?: string
}

// ============================================
// 2. お通じスタンプ
// ============================================

export default function BowelStamp({
  condition,
  size = 48,
  amount,
  scaleAmount = false,
  showLabel = false,
  className = '',
}: BowelStampProps) {
  const information = BOWEL_CONDITIONS[condition]

  const color = information.color
  const scaled = scaleAmount || amount !== undefined
  const scale = scaled ? getBowelAmountScale(amount) : 1
  const slotSize = scaled ? Math.round(size * 1.25) : size

  return (
    <span
      className={`bowel-stamp ${className}`}
    >
      <svg
        width={slotSize}
        height={slotSize}
        viewBox="0 0 80 80"
        role="img"
        aria-label={scaled ? `${information.label}・量：${getBowelAmountLabel(amount)}` : information.label}
      >
        {/* ==================================
            顔の輪郭
            ================================== */}

        <g transform={`translate(40 40) scale(${scale / (scaled ? 1.25 : 1)}) translate(-40 -40)`}>
        {condition === 'hard' ? (
          <rect x="7" y="7" width="66" height="66" rx="12" fill={color} fillOpacity="0.14" stroke={color} strokeWidth="2.5" />
        ) : condition !== 'diarrhea' ? (
          <circle
            cx="40"
            cy="40"
            r="34"
            fill={color}
            fillOpacity="0.14"
            stroke={color}
            strokeWidth="2.5"
          />
        ) : (
          /* 下痢：頬がこけた輪郭 */

          <path
            d="M40 5
               C61 5 73 19 72 37
               C71 49 60 50 58 59
               C54 70 48 75 40 75
               C32 75 26 70 22 59
               C20 50 9 49 8 37
               C7 19 19 5 40 5Z"
            fill={color}
            fillOpacity="0.14"
            stroke={color}
            strokeWidth="2.5"
          />
        )}

        {/* ==================================
            快便：満面の笑み
            ================================== */}

        {condition === 'excellent' && (
          <>
            {/* 喜んでいる目 */}

            <path
              d="M17 30 Q24 16 32 30
                 M48 30 Q56 16 63 30"
              stroke={color}
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
            />

            {/* 大きく開いた口 */}

            <path
              d="M19 39
                 Q40 46 61 39
                 Q58 65 40 66
                 Q22 65 19 39Z"
              fill={color}
            />

            {/* 白い歯 */}

            <path
              d="M24 42
                 Q40 47 56 42
                 L54 48
                 Q40 52 26 48Z"
              fill="#ffffff"
            />

            {/* 舌 */}

            <ellipse
              cx="40"
              cy="60"
              rx="10"
              ry="4"
              fill="#ffffff"
              fillOpacity="0.45"
            />

            {/* 左頬 */}

            <ellipse
              cx="17"
              cy="37"
              rx="6"
              ry="3.5"
              fill={color}
              fillOpacity="0.35"
            />

            {/* 右頬 */}

            <ellipse
              cx="63"
              cy="37"
              rx="6"
              ry="3.5"
              fill={color}
              fillOpacity="0.35"
            />

            {/* 左側のキラキラ */}

            <path
              d="M10 8
                 L12 13
                 L17 15
                 L12 17
                 L10 22
                 L8 17
                 L3 15
                 L8 13Z"
              fill={color}
            />

            {/* 右側のキラキラ */}

            <path
              d="M69 4
                 L71 10
                 L77 12
                 L71 14
                 L69 20
                 L67 14
                 L61 12
                 L67 10Z"
              fill={color}
            />
          </>
        )}

        {/* ==================================
            普通：穏やかな笑顔
            ================================== */}

        {condition === 'normal' && (
          <>
            <circle
              cx="26"
              cy="31"
              r="3"
              fill={color}
            />

            <circle
              cx="54"
              cy="31"
              r="3"
              fill={color}
            />

            <path
              d="M27 46 Q40 59 53 46"
              stroke={color}
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
          </>
        )}

        {/* ==================================
            硬め：力んでいる表情
            ================================== */}

        {condition === 'hard' && (
          <path
            d="M20 25 L31 32 L20 38
               M60 25 L49 32 L60 38
               M30 53 Q40 43 50 53"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        )}

        {/* ==================================
            下痢：げっそりした表情
            ================================== */}

        {condition === 'diarrhea' && (
          <>
            {/* 八の字の眉毛 */}

            <path
              d="M17 23 Q24 24 32 18
                 M48 18 Q56 24 63 23"
              stroke={color}
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
            />

            {/* 疲れ切った目 */}

            <path
              d="M17 33 Q25 40 33 33
                 M47 33 Q55 40 63 33"
              stroke={color}
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />

            {/* 目の下のクマ */}

            <path
              d="M20 40 L24 44
                 M28 40 L32 44
                 M48 44 L52 40
                 M56 44 L60 40"
              stroke={color}
              strokeOpacity="0.6"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />

            {/* こけた頬 */}

            <path
              d="M19 48 Q29 49 25 59
                 M61 48 Q51 49 55 59"
              stroke={color}
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />

            {/* 力なく開いた口 */}

            <ellipse
              cx="40"
              cy="57"
              rx="7"
              ry="10"
              fill={color}
            />

            {/* 冷や汗 */}

            <path
              d="M64 28
                 Q76 42 66 44
                 Q58 43 64 28Z"
              fill={color}
              fillOpacity="0.8"
            />

            {/* 憔悴を表現する縦線 */}

            <path
              d="M12 5 L10 14
                 M19 3 L17 12
                 M26 2 L24 10"
              stroke={color}
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
            />
          </>
        )}
        </g>
      </svg>

      {showLabel && (
        <span className="bowel-stamp-label">
          {information.label}
        </span>
      )}
    </span>
  )
}