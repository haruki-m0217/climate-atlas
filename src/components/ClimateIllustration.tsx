import React from 'react';
import { motion } from 'framer-motion';
import type { IllustrationType } from '../types/climate';

interface ClimateIllustrationProps {
  type: IllustrationType;
  motifs?: string[];
  compact?: boolean;
  className?: string;
}

const SCENE_BG: Record<IllustrationType, { bg: string; badge: string; title: string }> = {
  Af: {
    bg: 'bg-[#EEF6F3]',
    badge: '熱帯雨林',
    title: 'スコールと高床式住居・ヤシ林',
  },
  Aw: {
    bg: 'bg-[#FAF4E8]',
    badge: 'サバナ',
    title: 'バオバブと丈の高い草原・ゾウ',
  },
  BW: {
    bg: 'bg-[#F9EFE6]',
    badge: '砂漠',
    title: 'アドベ（日干しレンガ）とラクダ・オアシス',
  },
  BS: {
    bg: 'bg-[#F3F5EC]',
    badge: 'ステップ',
    title: '移動式住居ゲルと短草草原・羊',
  },
  Cs: {
    bg: 'bg-[#EEF5F8]',
    badge: '地中海性',
    title: '白い漆喰の家とオリーブの木',
  },
  Cfb: {
    bg: 'bg-[#F1F4F1]',
    badge: '西岸海洋性',
    title: 'レンガ造りの家とブナ林・牧草地',
  },
  Cfa: {
    bg: 'bg-[#EFF6F0]',
    badge: '温帯湿潤',
    title: '水田（稲作）と照葉樹林・木造家屋',
  },
  D: {
    bg: 'bg-[#EFF2F7]',
    badge: '冷帯・タイガ',
    title: '針葉樹林と丸太小屋（イズバ）・雪',
  },
  ET: {
    bg: 'bg-[#EEF4F5]',
    badge: 'ツンドラ',
    title: 'トナカイと苔・永久凍土の高床住居',
  },
  EF: {
    bg: 'bg-[#F1F5F8]',
    badge: '氷雪',
    title: '氷山・ペンギン・南極観測基地',
  },
  H: {
    bg: 'bg-[#F3F1F8]',
    badge: '高山気候',
    title: 'アンデス山脈・アルパカ・段々畑',
  },
};

const INK = '#292524';
const SW = 1.75;

/**
 * 北欧の科学図鑑風・統一線幅（1.75px）のフラット＆ラインアートSVGイラスト
 */
function renderSceneSvg(type: IllustrationType): React.ReactNode {
  switch (type) {
    case 'Af':
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="180" fill="#EDF5F2" />
          <path d="M0 138 Q70 110 150 132 T320 126 L320 180 L0 180 Z" fill="#B7DFD1" stroke={INK} strokeWidth={SW} />
          <path d="M0 154 Q95 148 190 156 T320 152 L320 180 L0 180 Z" fill="#9BD0DE" stroke={INK} strokeWidth={SW} />

          {/* Squall raindrops */}
          {[48, 98, 152, 208, 266].map((x, i) => (
            <motion.line
              key={x}
              x1={x}
              y1={22}
              x2={x - 4}
              y2={33}
              stroke="#0F766E"
              strokeWidth={SW}
              strokeLinecap="round"
              animate={{ y: [0, 26], opacity: [0, 0.7, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.3, ease: 'linear' }}
            />
          ))}

          {/* Swaying Palm Tree */}
          <motion.g
            style={{ originX: '64px', originY: '148px' }}
            animate={{ rotate: [-1.5, 2, -1.5] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path d="M64 148 Q58 106 72 64" stroke="#78350F" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M72 64 Q44 52 30 68 Q52 68 72 64 Z" fill="#0F766E" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
            <path d="M72 64 Q48 40 34 45 Q55 54 72 64 Z" fill="#14B8A6" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
            <path d="M72 64 Q96 42 110 52 Q90 58 72 64 Z" fill="#14B8A6" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
            <path d="M72 64 Q104 62 112 78 Q88 70 72 64 Z" fill="#0F766E" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          </motion.g>

          {/* Banana Tree */}
          <motion.g
            style={{ originX: '266px', originY: '150px' }}
            animate={{ rotate: [1, -1.5, 1] }}
            transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <rect x="262" y="96" width="8" height="54" rx="2" fill="#4D7C0F" stroke={INK} strokeWidth={SW} />
            <ellipse cx="242" cy="94" rx="20" ry="6.5" transform="rotate(-16 242 94)" fill="#84CC16" stroke={INK} strokeWidth={SW} />
            <ellipse cx="288" cy="92" rx="20" ry="6.5" transform="rotate(16 288 92)" fill="#65A30D" stroke={INK} strokeWidth={SW} />
            <path d="M257 104 Q252 112 256 118" stroke="#EAB308" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          </motion.g>

          {/* Stilt House */}
          <g>
            <line x1="132" y1="126" x2="132" y2="156" stroke={INK} strokeWidth="3" />
            <line x1="168" y1="126" x2="168" y2="156" stroke={INK} strokeWidth="3" />
            <line x1="204" y1="126" x2="204" y2="156" stroke={INK} strokeWidth="3" />
            <rect x="122" y="122" width="94" height="7" rx="1.5" fill="#A16207" stroke={INK} strokeWidth={SW} />
            <rect x="130" y="94" width="76" height="28" rx="1.5" fill="#FDE68A" stroke={INK} strokeWidth={SW} />
            <rect x="142" y="102" width="16" height="14" rx="1" fill="#451A03" />
            <rect x="176" y="102" width="16" height="14" rx="1" fill="#451A03" />
            <polygon points="116,96 168,62 220,96" fill="#D97706" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
            <line x1="115" y1="156" x2="128" y2="129" stroke={INK} strokeWidth={SW} />
          </g>
        </svg>
      );

    case 'Aw':
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="180" fill="#FAF4E8" />
          <motion.circle
            cx="264"
            cy="42"
            r="17"
            fill="#F59E0B"
            stroke={INK}
            strokeWidth={SW}
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          />
          <path d="M0 142 Q120 132 220 140 T320 136 L320 180 L0 180 Z" fill="#E9D8A6" stroke={INK} strokeWidth={SW} />

          {/* Baobab Tree */}
          <g>
            <path d="M74 146 Q78 112 72 82 L94 82 Q88 112 96 146 Z" fill="#A16207" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
            <ellipse cx="83" cy="64" rx="44" ry="15" fill="#65A30D" stroke={INK} strokeWidth={SW} />
            <ellipse cx="56" cy="70" rx="20" ry="10" fill="#84CC16" stroke={INK} strokeWidth={SW} />
            <ellipse cx="110" cy="70" rx="20" ry="10" fill="#4D7C0F" stroke={INK} strokeWidth={SW} />
          </g>

          {/* Elephant */}
          <motion.g animate={{ x: [0, 4, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
            <rect x="182" y="130" width="8" height="20" rx="2" fill="#94A3B8" stroke={INK} strokeWidth={SW} />
            <rect x="195" y="130" width="8" height="20" rx="2" fill="#64748B" stroke={INK} strokeWidth={SW} />
            <rect x="214" y="130" width="8" height="20" rx="2" fill="#94A3B8" stroke={INK} strokeWidth={SW} />
            <ellipse cx="204" cy="120" rx="25" ry="17" fill="#CBD5E1" stroke={INK} strokeWidth={SW} />
            <circle cx="228" cy="115" r="12" fill="#CBD5E1" stroke={INK} strokeWidth={SW} />
            <ellipse cx="220" cy="115" rx="7" ry="10" fill="#94A3B8" stroke={INK} strokeWidth={SW} />
            <path d="M238 117 Q248 123 244 134" stroke={INK} strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <circle cx="233" cy="112" r="1.6" fill={INK} />
          </motion.g>

          {[30, 46, 134, 152, 274, 294].map((x) => (
            <path key={x} d={`M${x} 162 Q${x - 3} 146 ${x + 3} 135`} stroke="#B45309" strokeWidth={SW} strokeLinecap="round" fill="none" />
          ))}
        </svg>
      );

    case 'BW':
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="180" fill="#F9EFE6" />
          <motion.circle
            cx="258"
            cy="40"
            r="24"
            fill="#FB923C"
            opacity="0.24"
            animate={{ scale: [1, 1.14, 1] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          />
          <circle cx="258" cy="40" r="15" fill="#EA580C" stroke={INK} strokeWidth={SW} />
          <path d="M0 132 Q80 108 165 130 T320 124 L320 180 L0 180 Z" fill="#F3D5B5" stroke={INK} strokeWidth={SW} />

          {/* Oasis */}
          <ellipse cx="268" cy="156" rx="32" ry="8" fill="#7DD3FC" stroke={INK} strokeWidth={SW} />
          <path d="M286 150 Q280 118 290 92" stroke="#78350F" strokeWidth="4.5" fill="none" />
          <path d="M290 92 Q272 86 264 96 Q278 96 290 92 Z" fill="#4D7C0F" stroke={INK} strokeWidth={SW} />
          <path d="M290 92 Q306 84 314 94 Q300 96 290 92 Z" fill="#4D7C0F" stroke={INK} strokeWidth={SW} />

          {/* Adobe House */}
          <rect x="42" y="98" width="66" height="46" rx="2" fill="#E7C697" stroke={INK} strokeWidth={SW} />
          <rect x="86" y="84" width="22" height="16" rx="1.5" fill="#DEB887" stroke={INK} strokeWidth={SW} />
          <path d="M62 144 L62 124 A8 8 0 0 1 78 124 L78 144 Z" fill="#451A03" />
          <rect x="48" y="114" width="9" height="10" rx="1" fill="#451A03" />

          {/* Cactus */}
          <rect x="130" y="110" width="8" height="34" rx="4" fill="#4D7C0F" stroke={INK} strokeWidth={SW} />
          <path d="M130 128 L121 128 L121 118" stroke="#4D7C0F" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M138 124 L147 124 L147 114" stroke="#4D7C0F" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />

          {/* Camel */}
          <motion.g animate={{ y: [0, -1.5, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}>
            <line x1="176" y1="138" x2="176" y2="156" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="185" y1="138" x2="185" y2="156" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="202" y1="138" x2="202" y2="156" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="210" y1="138" x2="210" y2="156" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M172 132 Q182 118 193 114 Q204 118 214 132 Q204 142 193 142 Q182 142 172 132 Z" fill="#D97706" stroke={INK} strokeWidth={SW} />
            <path d="M210 132 Q222 126 222 110" stroke="#D97706" strokeWidth="6" strokeLinecap="round" fill="none" />
            <ellipse cx="226" cy="108" rx="7.5" ry="4.8" fill="#D97706" stroke={INK} strokeWidth={SW} />
            <circle cx="228" cy="107" r="1.2" fill={INK} />
          </motion.g>
        </svg>
      );

    case 'BS':
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="180" fill="#EFF5F8" />
          <motion.g animate={{ x: [-6, 8, -6] }} transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}>
            <ellipse cx="82" cy="40" rx="24" ry="9" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
          </motion.g>
          <path d="M0 125 Q95 106 195 122 T320 116 L320 180 L0 180 Z" fill="#DCE5BA" stroke={INK} strokeWidth={SW} />

          {/* Ger */}
          <rect x="64" y="114" width="76" height="32" rx="2" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
          <polygon points="58,116 102,94 146,116" fill="#F5F5F4" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <rect x="64" y="122" width="76" height="4" fill="#2E5A88" />
          <rect x="94" y="124" width="16" height="22" rx="1" fill="#C2410C" stroke={INK} strokeWidth={SW} />

          {/* Sheep */}
          {[{ x: 196, y: 144 }, { x: 244, y: 149 }].map((s, idx) => (
            <g key={idx}>
              <line x1={s.x - 6} y1={s.y + 6} x2={s.x - 6} y2={s.y + 14} stroke={INK} strokeWidth="2" />
              <line x1={s.x + 6} y1={s.y + 6} x2={s.x + 6} y2={s.y + 14} stroke={INK} strokeWidth="2" />
              <circle cx={s.x} cy={s.y} r="10" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
              <circle cx={s.x + 10} cy={s.y - 2} r="4.8" fill="#1C1917" />
            </g>
          ))}
        </svg>
      );

    case 'Cs':
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="180" fill="#EBF3F7" />
          <circle cx="58" cy="42" r="15" fill="#FBBF24" stroke={INK} strokeWidth={SW} />
          <rect x="0" y="124" width="320" height="24" fill="#7FB3D5" stroke={INK} strokeWidth={SW} />
          <path d="M0 144 Q130 124 320 148 L320 180 L0 180 Z" fill="#EFE4C8" stroke={INK} strokeWidth={SW} />

          {/* Mediterranean House */}
          <rect x="112" y="90" width="84" height="54" rx="2" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
          <polygon points="104,92 154,66 204,92" fill="#C2410C" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <rect x="146" y="114" width="16" height="30" rx="8" fill="#2E5A88" stroke={INK} strokeWidth={SW} />
          <rect x="122" y="102" width="14" height="16" rx="1" fill="#BAE6FD" stroke={INK} strokeWidth={SW} />
          <rect x="172" y="102" width="14" height="16" rx="1" fill="#BAE6FD" stroke={INK} strokeWidth={SW} />

          {/* Olive Tree */}
          <motion.g
            style={{ originX: '250px', originY: '146px' }}
            animate={{ rotate: [-1.2, 1.2, -1.2] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path d="M250 146 Q246 124 252 106" stroke="#78350F" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <ellipse cx="252" cy="94" rx="25" ry="17" fill="#65A30D" stroke={INK} strokeWidth={SW} />
            <circle cx="244" cy="96" r="2" fill={INK} />
            <circle cx="260" cy="92" r="2" fill={INK} />
          </motion.g>
        </svg>
      );

    case 'Cfb':
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="180" fill="#EFEFED" />
          <motion.g animate={{ x: [-5, 8, -5] }} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}>
            <ellipse cx="94" cy="40" rx="28" ry="11" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
          </motion.g>
          <path d="M0 132 Q95 112 200 130 T320 124 L320 180 L0 180 Z" fill="#C7DFB5" stroke={INK} strokeWidth={SW} />

          {/* Beech Trees */}
          <rect x="44" y="114" width="6" height="28" fill="#78350F" stroke={INK} strokeWidth={SW} />
          <circle cx="47" cy="98" r="20" fill="#4D7C0F" stroke={INK} strokeWidth={SW} />
          <rect x="74" y="118" width="5" height="24" fill="#78350F" stroke={INK} strokeWidth={SW} />
          <circle cx="76" cy="105" r="15" fill="#65A30D" stroke={INK} strokeWidth={SW} />

          {/* Brick House */}
          <rect x="136" y="96" width="72" height="48" rx="2" fill="#B45309" stroke={INK} strokeWidth={SW} />
          <polygon points="128,98 172,68 216,98" fill="#475569" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <rect x="190" y="72" width="10" height="18" fill="#78350F" stroke={INK} strokeWidth={SW} />
          <rect x="148" y="108" width="14" height="16" rx="1" fill="#FEF3C7" stroke={INK} strokeWidth={SW} />
          <rect x="182" y="108" width="14" height="16" rx="1" fill="#FEF3C7" stroke={INK} strokeWidth={SW} />
          <rect x="166" y="122" width="12" height="22" rx="1" fill="#451A03" />

          {/* Cow */}
          <ellipse cx="262" cy="148" rx="14" ry="8" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
          <circle cx="258" cy="146" r="3" fill={INK} />
          <circle cx="276" cy="146" r="4.5" fill={INK} />
        </svg>
      );

    case 'Cfa':
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="180" fill="#EEF4EF" />
          <path d="M0 120 Q80 88 160 116 T320 110 L320 144 L0 144 Z" fill="#8DBB86" stroke={INK} strokeWidth={SW} />

          {/* Wooden Tiled House */}
          <rect x="122" y="96" width="70" height="38" fill="#F5ECD7" stroke={INK} strokeWidth={SW} />
          <polygon points="112,98 157,72 202,98" fill="#475569" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <rect x="148" y="108" width="22" height="26" fill="#D6D3D1" stroke={INK} strokeWidth={SW} />

          {/* Rice Paddy */}
          <rect x="0" y="138" width="320" height="42" fill="#BFE0EC" stroke={INK} strokeWidth={SW} />
          {[32, 62, 92, 122, 152, 182, 212, 242, 272].map((x, idx) => (
            <motion.path
              key={x}
              d={`M${x} 166 Q${x + 2} 152 ${x + 5} 145`}
              stroke="#4D7C0F"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
              animate={{ rotate: [-2.5, 3, -2.5] }}
              style={{ originX: `${x}px`, originY: '166px' }}
              transition={{ duration: 3, repeat: Infinity, delay: idx * 0.12, ease: 'easeInOut' }}
            />
          ))}
        </svg>
      );

    case 'D':
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="180" fill="#EDF1F6" />
          <path d="M0 144 Q140 132 320 146 L320 180 L0 180 Z" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />

          {/* Taiga Conifers */}
          {[{ x: 46, scale: 1 }, { x: 84, scale: 0.82 }, { x: 266, scale: 1.05 }].map((tree, idx) => (
            <g key={idx} transform={`translate(${tree.x}, 148) scale(${tree.scale})`}>
              <rect x="-4" y="-14" width="8" height="16" fill="#78350F" stroke={INK} strokeWidth={SW} />
              <polygon points="0,-78 -22,-38 22,-38" fill="#1E4D3B" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
              <polygon points="0,-60 -26,-20 26,-20" fill="#2A634C" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
            </g>
          ))}

          {/* Izba */}
          <rect x="134" y="102" width="72" height="44" fill="#B45309" stroke={INK} strokeWidth={SW} />
          {[112, 122, 132].map((y) => (
            <line key={y} x1="134" y1={y} x2="206" y2={y} stroke={INK} strokeWidth="1.2" />
          ))}
          <polygon points="124,104 170,74 216,104" fill="#FFFFFF" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <rect x="184" y="74" width="9" height="16" fill="#475569" stroke={INK} strokeWidth={SW} />
          <rect x="162" y="116" width="16" height="16" rx="1" fill="#FEF3C7" stroke={INK} strokeWidth={SW} />

          {[38, 86, 132, 198, 250, 292].map((x, idx) => (
            <motion.circle
              key={x}
              cx={x}
              cy={18}
              r={2.2}
              fill="#FFFFFF"
              stroke={INK}
              strokeWidth="0.9"
              animate={{ y: [0, 120], opacity: [0, 1, 0.2] }}
              transition={{ duration: 4.5 + (idx % 2), repeat: Infinity, delay: idx * 0.45, ease: 'linear' }}
            />
          ))}
        </svg>
      );

    case 'ET':
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="180" fill="#ECF3F4" />
          <motion.path
            d="M24 38 Q100 18 175 40 T296 28"
            stroke="#0F766E"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
            opacity="0.22"
            animate={{ opacity: [0.14, 0.3, 0.14] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          />
          <path d="M0 136 Q100 124 210 138 T320 132 L320 180 L0 180 Z" fill="#C7D6A7" stroke={INK} strokeWidth={SW} />

          {/* Permafrost Stilt Building */}
          <line x1="194" y1="126" x2="194" y2="152" stroke={INK} strokeWidth="3" />
          <line x1="224" y1="126" x2="224" y2="152" stroke={INK} strokeWidth="3" />
          <line x1="254" y1="126" x2="254" y2="152" stroke={INK} strokeWidth="3" />
          <rect x="184" y="96" width="80" height="32" rx="2" fill="#2E5A88" stroke={INK} strokeWidth={SW} />
          <polygon points="180,96 224,78 268,96" fill="#475569" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <rect x="198" y="106" width="14" height="12" rx="1" fill="#FEF3C7" stroke={INK} strokeWidth={SW} />
          <rect x="234" y="106" width="14" height="12" rx="1" fill="#FEF3C7" stroke={INK} strokeWidth={SW} />

          {/* Reindeer */}
          <motion.g animate={{ x: [0, 3, 0] }} transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}>
            <line x1="82" y1="138" x2="82" y2="156" stroke={INK} strokeWidth="2.5" />
            <line x1="90" y1="138" x2="90" y2="156" stroke={INK} strokeWidth="2.5" />
            <line x1="106" y1="138" x2="106" y2="156" stroke={INK} strokeWidth="2.5" />
            <line x1="112" y1="138" x2="112" y2="156" stroke={INK} strokeWidth="2.5" />
            <ellipse cx="97" cy="132" rx="18" ry="10" fill="#92400E" stroke={INK} strokeWidth={SW} />
            <path d="M110 130 L120 112" stroke="#92400E" strokeWidth="6" strokeLinecap="round" />
            <ellipse cx="123" cy="111" rx="7" ry="5" fill="#92400E" stroke={INK} strokeWidth={SW} />
            <path d="M119 106 L115 92 M117 98 L123 94" stroke={INK} strokeWidth={SW} strokeLinecap="round" />
            <path d="M124 106 L128 92 M126 98 L132 95" stroke={INK} strokeWidth={SW} strokeLinecap="round" />
          </motion.g>
        </svg>
      );

    case 'EF':
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="180" fill="#EFF4F8" />
          <polygon points="24,142 66,68 108,142" fill="#DCEBF4" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <polygon points="184,142 232,82 284,142" fill="#E8F2F8" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <rect x="0" y="140" width="320" height="40" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />

          {/* Station */}
          <rect x="206" y="114" width="64" height="26" rx="2" fill="#B91C1C" stroke={INK} strokeWidth={SW} />
          <rect x="218" y="121" width="12" height="10" rx="1" fill="#FEF3C7" stroke={INK} strokeWidth={SW} />
          <rect x="242" y="121" width="12" height="10" rx="1" fill="#FEF3C7" stroke={INK} strokeWidth={SW} />

          {/* Penguin */}
          <motion.g
            animate={{ rotate: [-3, 3, -3] }}
            style={{ originX: '126px', originY: '148px' }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ellipse cx="126" cy="134" rx="10" ry="15" fill="#1C1917" stroke={INK} strokeWidth={SW} />
            <ellipse cx="127" cy="136" rx="6" ry="11" fill="#FFFFFF" />
            <polygon points="135,125 142,127 135,129" fill="#EA580C" />
          </motion.g>
        </svg>
      );

    case 'H':
    default:
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="180" fill="#F2F0F7" />
          <polygon points="12,148 92,48 172,148" fill="#8B7EC8" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <polygon points="92,48 67,79 84,74 96,86 117,79" fill="#FFFFFF" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <polygon points="128,148 214,38 300,148" fill="#5B21B6" opacity="0.82" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <polygon points="214,38 186,74 205,68 220,82 242,74" fill="#FFFFFF" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />

          {/* Terraced Fields */}
          <path d="M0 132 Q90 124 190 138 L190 180 L0 180 Z" fill="#A3B97A" stroke={INK} strokeWidth={SW} />
          <path d="M0 146 Q85 138 180 150" stroke={INK} strokeWidth={SW} fill="none" />
          <path d="M0 160 Q80 152 175 164" stroke={INK} strokeWidth={SW} fill="none" />

          {/* Alpaca */}
          <motion.g animate={{ y: [0, -1.2, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}>
            <line x1="218" y1="142" x2="218" y2="160" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="226" y1="142" x2="226" y2="160" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="240" y1="142" x2="240" y2="160" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="247" y1="142" x2="247" y2="160" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="233" cy="134" rx="18" ry="11" fill="#FAFAF9" stroke={INK} strokeWidth={SW} />
            <path d="M245 130 L248 106" stroke="#FAFAF9" strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="250" cy="105" rx="7" ry="5.5" fill="#FAFAF9" stroke={INK} strokeWidth={SW} />
            <circle cx="252" cy="104" r="1.3" fill={INK} />
          </motion.g>
        </svg>
      );
  }
}

export const ClimateIllustration: React.FC<ClimateIllustrationProps> = ({
  type,
  motifs,
  compact = false,
  className = '',
}) => {
  const meta = SCENE_BG[type];

  return (
    <div
      className={`overflow-hidden rounded-lg border border-stone-200 ${meta.bg} ${className}`}
    >
      <div className={`relative w-full ${compact ? 'h-32' : 'h-36 sm:h-40'}`}>
        {renderSceneSvg(type)}
        <div className="pointer-events-none absolute left-2.5 top-2.5">
          <span className="rounded-md border border-stone-200 bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-stone-800">
            {meta.badge}
          </span>
        </div>
      </div>

      {motifs && motifs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-stone-200 bg-white px-3 py-2">
          <span className="font-metric text-[10px] font-semibold uppercase tracking-wider text-stone-400">
            Motifs
          </span>
          {motifs.map((motif) => (
            <span
              key={motif}
              className="rounded-md border border-stone-200 bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-medium text-stone-700"
            >
              {motif}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
