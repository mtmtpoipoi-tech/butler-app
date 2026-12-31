'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

const JAPAN_REGIONS: Record<string, Record<string, Record<string, { lat: number; lon: number }>>> = {
  '北海道地方': {
    北海道: {
      '札幌・石狩': { lat: 43.0642, lon: 141.3469 },
      '函館・渡島': { lat: 41.7687, lon: 140.7288 },
      '旭川・上川': { lat: 43.7706, lon: 142.3648 },
      '釧路・釧路': { lat: 42.9849, lon: 144.3818 },
    },
  },
  '東北地方': {
    青森県: { 青森市: { lat: 40.8244, lon: 140.741 }, 八戸市: { lat: 40.5123, lon: 141.4884 } },
    岩手県: { 盛岡市: { lat: 39.7036, lon: 141.1527 }, 宮古市: { lat: 39.6414, lon: 141.9572 } },
    宮城県: { 仙台市: { lat: 38.2682, lon: 140.8694 }, 石巻市: { lat: 38.4342, lon: 141.303 } },
    秋田県: { 秋田市: { lat: 39.7186, lon: 140.1024 } },
    山形県: { 山形市: { lat: 38.2404, lon: 140.3633 }, 庄内: { lat: 38.9143, lon: 139.8364 } },
    福島県: { 福島市: { lat: 37.7608, lon: 140.4748 }, 郡山市: { lat: 37.3985, lon: 140.3883 }, 会津若松市: { lat: 37.4952, lon: 139.9272 } },
  },
  '関東地方': {
    茨城県: { 水戸市: { lat: 36.3659, lon: 140.4712 }, つくば市: { lat: 36.0835, lon: 140.0766 } },
    栃木県: { 宇都宮市: { lat: 36.5657, lon: 139.8836 } },
    群馬県: { 前橋市: { lat: 36.3895, lon: 139.0634 }, 高崎市: { lat: 36.3219, lon: 139.0033 } },
    埼玉県: { '南部（さいたま・川越）': { lat: 35.8617, lon: 139.6455 }, '北部（熊谷・深谷）': { lat: 36.1472, lon: 139.3886 }, '秩父地方': { lat: 35.9918, lon: 139.0777 } },
    千葉県: { '北西部（千葉・船橋）': { lat: 35.6074, lon: 140.1065 }, 北東部: { lat: 35.7347, lon: 140.8267 }, 南部: { lat: 34.9962, lon: 139.8696 } },
    東京都: { '23区': { lat: 35.6895, lon: 139.6917 }, 多摩地域: { lat: 35.7056, lon: 139.4687 } },
    神奈川県: { '横浜・川崎': { lat: 35.4437, lon: 139.638 }, 相模原: { lat: 35.5713, lon: 139.3731 }, 湘南: { lat: 35.3189, lon: 139.5502 } },
  },
  '中部地方': {
    新潟県: { 新潟市: { lat: 37.9162, lon: 139.0364 }, 長岡市: { lat: 37.4468, lon: 138.8512 } },
    富山県: { 富山市: { lat: 36.6959, lon: 137.2137 } },
    石川県: { 金沢市: { lat: 36.5613, lon: 136.6562 } },
    福井県: { 福井市: { lat: 36.0641, lon: 136.2196 } },
    山梨県: { 甲府市: { lat: 35.6642, lon: 138.5684 } },
    長野県: { 長野市: { lat: 36.6485, lon: 138.1942 }, 松本市: { lat: 36.238, lon: 137.972 } },
    岐阜県: { 岐阜市: { lat: 35.4233, lon: 136.7607 } },
    静岡県: { 静岡市: { lat: 34.9756, lon: 138.3828 }, 浜松市: { lat: 34.7108, lon: 137.7261 } },
    愛知県: { 名古屋市: { lat: 35.1815, lon: 136.9064 }, 豊橋市: { lat: 34.7613, lon: 137.3828 } },
  },
  '近畿地方': {
    三重県: { 津市: { lat: 34.7303, lon: 136.5086 }, 四日市市: { lat: 34.9654, lon: 136.6236 } },
    滋賀県: { 大津市: { lat: 35.0178, lon: 135.8552 } },
    京都府: { 京都市: { lat: 35.0116, lon: 135.7681 }, '南丹・丹波': { lat: 35.1558, lon: 135.4674 } },
    大阪府: { 大阪市: { lat: 34.6937, lon: 135.5023 }, 堺市: { lat: 34.5733, lon: 135.483 } },
    兵庫県: { 神戸市: { lat: 34.6901, lon: 135.1955 }, 姫路市: { lat: 34.8151, lon: 134.6854 } },
    奈良県: { 奈良市: { lat: 34.6851, lon: 135.8049 } },
    和歌山県: { 和歌山市: { lat: 34.2305, lon: 135.1708 } },
  },
  '中国地方': {
    鳥取県: { 鳥取市: { lat: 35.5011, lon: 134.2351 } },
    島根県: { 松江市: { lat: 35.4723, lon: 133.0505 } },
    岡山県: { 岡山市: { lat: 34.6618, lon: 133.9344 }, 倉敷市: { lat: 34.585, lon: 133.7714 } },
    広島県: { 広島市: { lat: 34.3853, lon: 132.4553 }, 福山市: { lat: 34.4859, lon: 133.3625 } },
    山口県: { 山口市: { lat: 34.1785, lon: 131.4737 }, 下関市: { lat: 33.9578, lon: 130.9415 } },
  },
  '四国地方': {
    徳島県: { 徳島市: { lat: 34.0703, lon: 134.5548 } },
    香川県: { 高松市: { lat: 34.3402, lon: 134.0433 } },
    愛媛県: { 松山市: { lat: 33.8416, lon: 132.7654 } },
    高知県: { 高知市: { lat: 33.5597, lon: 133.5311 } },
  },
  '九州・沖縄地方': {
    福岡県: { 福岡市: { lat: 33.5904, lon: 130.4017 }, 北九州市: { lat: 33.8834, lon: 130.8752 } },
    佐賀県: { 佐賀市: { lat: 33.2635, lon: 130.3008 } },
    長崎県: { 長崎市: { lat: 32.7503, lon: 129.8777 }, 佐世保市: { lat: 33.1599, lon: 129.7237 } },
    熊本県: { 熊本市: { lat: 32.7898, lon: 130.7417 } },
    大分県: { 大分市: { lat: 33.2382, lon: 131.6126 } },
    宮崎県: { 宮崎市: { lat: 31.9077, lon: 131.4202 } },
    鹿児島県: { 鹿児島市: { lat: 31.5966, lon: 130.5571 } },
    沖縄県: { 那覇市: { lat: 26.2124, lon: 127.6809 }, '石垣・八重山': { lat: 24.3448, lon: 124.1572 } },
  },
};

type PeerageRank = {
  id: string;
  nameMale: string;
  nameFemale: string;
  engMale: string;
  engFemale: string;
  hoursRequired: number;
};

const PEERAGE_RANKS: PeerageRank[] = [
  { id: 'baron', nameMale: '男爵', nameFemale: '女男爵', engMale: 'Baron', engFemale: 'Baroness', hoursRequired: 0 },
  { id: 'viscount', nameMale: '子爵', nameFemale: '女子爵', engMale: 'Viscount', engFemale: 'Viscountess', hoursRequired: 10 },
  { id: 'earl', nameMale: '伯爵', nameFemale: '女伯爵', engMale: 'Earl', engFemale: 'Countess', hoursRequired: 250 },
  { id: 'marquess', nameMale: '侯爵', nameFemale: '女侯爵', engMale: 'Marquess', engFemale: 'Marchioness', hoursRequired: 500 },
  { id: 'duke', nameMale: '公爵', nameFemale: '女公爵', engMale: 'Duke', engFemale: 'Duchess', hoursRequired: 1000 },
];

type ShopPeerageItem = {
  id: 'viscount' | 'earl' | 'marquess' | 'duke';
  nameMale: string;
  nameFemale: string;
  price: number;
  hoursRequired: number;
};

const SHOP_PEERAGES: ShopPeerageItem[] = [
  { id: 'viscount', nameMale: '子爵', nameFemale: '女子爵', price: 50, hoursRequired: 10 },
  { id: 'earl', nameMale: '伯爵', nameFemale: '女伯爵', price: 1250, hoursRequired: 250 },
  { id: 'marquess', nameMale: '侯爵', nameFemale: '女侯爵', price: 2500, hoursRequired: 500 },
  { id: 'duke', nameMale: '公爵', nameFemale: '女公爵', price: 5000, hoursRequired: 1000 },
];

interface WeatherData {
  condition: string;
  currentTemp: string;
  maxTemp: string;
  minTemp: string;
  comment: string;
  locationName: string;
}

interface TrainDelayInfo {
  hasDelay: boolean;
  lineName: string;
  message: string;
}

interface EmbeddedMedia {
  type: 'youtube' | 'spotify';
  title: string;
  embedUrl: string;
  externalUrl?: string;
}

interface SeasonalBGMData {
  seasonLabel: string;
  youtubeList: EmbeddedMedia[];
  spotifyList: EmbeddedMedia[];
}

const DEFAULT_SEASONAL_BGM: SeasonalBGMData = {
  seasonLabel: '🎄 聖夜の書斎BGM（クリスマス特集）',
  youtubeList: [
    {
      type: 'youtube',
      title: 'Christmas Jazz & Fireplace（暖炉と聖夜のジャズ）',
      embedUrl: 'https://www.youtube.com/embed/videoseries?list=PL4fGSI1pDJn5rWtjUbdWY8H9p9sY1x5g0&autoplay=1',
      externalUrl: 'https://www.youtube.com/results?search_query=christmas+jazz+fireplace+instrumental',
    },
    {
      type: 'youtube',
      title: 'Classical Christmas Piano（静かな聖夜のピアノ曲集）',
      embedUrl: 'https://www.youtube.com/embed/5qap5aO4i9A?autoplay=1',
      externalUrl: 'https://www.youtube.com/results?search_query=classical+christmas+piano+study+bgm',
    },
  ],
  spotifyList: [
    {
      type: 'spotify',
      title: 'Christmas Classics（王道クリスマス名曲集）',
      embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX6R7QUWePReA?utm_source=generator&theme=0',
      externalUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX6R7QUWePReA',
    },
    {
      type: 'spotify',
      title: 'Cozy Christmas Jazz（温かいクリスマスジャズ）',
      embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX4sWSpwq3LiO?utm_source=generator&theme=0',
      externalUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO',
    },
  ],
};

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

// 🔔 鐘が鳴る時刻（9時・12時・15時・18時・21時・24時=0時）
const BELL_HOURS = [9, 12, 15, 18, 21, 0];

const NOCTO_COIN_IMAGE = '/nocto-coin.png';

// 🎁 7日周期のログインボーナス設定（1〜5日目:10, 6日目:20, 7日目:30）
const LOGIN_BONUS_DAYS = [
  { day: 1, reward: 10 },
  { day: 2, reward: 10 },
  { day: 3, reward: 10 },
  { day: 4, reward: 10 },
  { day: 5, reward: 10 },
  { day: 6, reward: 20 },
  { day: 7, reward: 30 },
];

const formatDateKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

const parseDateKey = (key: string | null): Date | null => {
  if (!key) return null;
  const parts = key.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
};

function NoctoBadge({
  amount,
  sizeClass = 'w-5 h-5',
  textClass = 'text-xs font-bold text-[#E6C378] tabular-nums leading-none',
}: {
  amount: number;
  sizeClass?: string;
  textClass?: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <img
        src={NOCTO_COIN_IMAGE}
        alt="ノクト貨幣"
        className={`${sizeClass} object-contain select-none pointer-events-none shrink-0`}
        style={{ filter: 'drop-shadow(0 0 6px rgba(230, 195, 120, 0.55))' }}
      />
      <span className={textClass}>ℕ {amount.toLocaleString()}</span>
    </span>
  );
}

// 🩸 シーリングワックス風スタンプ（スタンプ欄にノクトを表示）
function WaxSealStamp({
  reward,
  stamped,
  isToday,
}: {
  reward: number;
  stamped: boolean;
  isToday: boolean;
}) {
  return (
    <div
      className={`relative w-[54px] h-[54px] rounded-full flex flex-col items-center justify-center transition-all ${
        stamped
          ? 'scale-100 opacity-100'
          : isToday
            ? 'opacity-80 ring-1 ring-[#E6C378]/70'
            : 'opacity-45 grayscale-[35%]'
      }`}
      style={{
        background: stamped
          ? 'radial-gradient(circle at 32% 28%, #C93A2B 0%, #871D15 62%, #4A0D09 100%)'
          : 'radial-gradient(circle at 35% 30%, #4A191D 0%, #240B0E 78%)',
        boxShadow: stamped
          ? '0 3px 10px rgba(0, 0, 0, 0.75), inset 0 1px 2px rgba(255, 190, 165, 0.45), 0 0 0 1.5px rgba(230, 195, 120, 0.55)'
          : 'inset 0 2px 6px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(187, 134, 50, 0.35)',
      }}
    >
      <img
        src={NOCTO_COIN_IMAGE}
        alt="ノクト"
        className="w-5 h-5 object-contain select-none pointer-events-none"
        style={{ filter: stamped ? 'drop-shadow(0 1px 3px rgba(0,0,0,0.65))' : 'opacity(0.65)' }}
      />
      <span className="text-[11px] font-extrabold text-[#FBF1CE] tabular-nums leading-none mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
        {reward}
      </span>
    </div>
  );
}

const RETRO_NUMBERS = [
  { label: '12', angle: 0 },
  { label: '1', angle: 30 },
  { label: '2', angle: 60 },
  { label: '3', angle: 90 },
  { label: '4', angle: 120 },
  { label: '5', angle: 150 },
  { label: '6', angle: 180 },
  { label: '7', angle: 210 },
  { label: '8', angle: 240 },
  { label: '9', angle: 270 },
  { label: '10', angle: 300 },
  { label: '11', angle: 330 },
];

// 🕰️ レトロな振り子時計風の文字盤と装飾針（枠幅 w-[216px] 内に収まるサイズ）
function AnalogClock({ now }: { now: Date }) {
  const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;

  const secondAngle = seconds * 6;
  const minuteAngle = minutes * 6;
  const hourAngle = hours * 30;

  const minuteTicks = Array.from({ length: 60 }, (_, i) => i);

  return (
    <div className="w-full flex items-center justify-center py-0.5">
      <svg
        viewBox="0 0 160 160"
        className="w-[144px] h-[144px] drop-shadow-[0_3px_8px_rgba(0,0,0,0.85)]"
        aria-label="レトロなアナログ時計"
      >
        <defs>
          <radialGradient id="retroDialGrad" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#FBF4D9" />
            <stop offset="75%" stopColor="#EFE3BE" />
            <stop offset="100%" stopColor="#DFCE9E" />
          </radialGradient>
          <linearGradient id="woodBezelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8C5327" />
            <stop offset="48%" stopColor="#5C3214" />
            <stop offset="100%" stopColor="#3B1E0B" />
          </linearGradient>
          <radialGradient id="brassHoleGrad" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#F2D78B" />
            <stop offset="65%" stopColor="#B8832E" />
            <stop offset="100%" stopColor="#6B4712" />
          </radialGradient>
        </defs>

        <circle cx="80" cy="80" r="77" fill="url(#woodBezelGrad)" stroke="#C6923A" strokeWidth="1.6" />
        <circle cx="80" cy="80" r="71.5" fill="none" stroke="#2D1507" strokeWidth="2.2" />
        <circle cx="80" cy="80" r="69" fill="url(#retroDialGrad)" stroke="#5A4528" strokeWidth="1.2" />
        <circle cx="80" cy="80" r="64.5" fill="none" stroke="#3D3122" strokeWidth="0.7" />
        <circle cx="80" cy="80" r="59.5" fill="none" stroke="#3D3122" strokeWidth="0.6" />

        {minuteTicks.map((i) => {
          const isHour = i % 5 === 0;
          const angleRad = ((i * 6 - 90) * Math.PI) / 180;
          const rOuter = 64.5;
          const rInner = isHour ? 58.2 : 61.2;
          const x1 = 80 + rInner * Math.cos(angleRad);
          const y1 = 80 + rInner * Math.sin(angleRad);
          const x2 = 80 + rOuter * Math.cos(angleRad);
          const y2 = 80 + rOuter * Math.sin(angleRad);
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#241E18"
              strokeWidth={isHour ? '1.6' : '0.75'}
            />
          );
        })}

        {RETRO_NUMBERS.map(({ label, angle }) => {
          const rad = ((angle - 90) * Math.PI) / 180;
          const radius = 48.5;
          const x = 80 + radius * Math.cos(rad);
          const y = 80 + radius * Math.sin(rad);
          return (
            <text
              key={label}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#1E1B18"
              fontSize="14.5"
              fontWeight="700"
              style={{ fontFamily: "'Cinzel', 'Shippori Mincho', Georgia, serif" }}
            >
              {label}
            </text>
          );
        })}

        <g>
          <circle cx="57" cy="96.5" r="3.4" fill="url(#brassHoleGrad)" stroke="#3B2B16" strokeWidth="0.9" />
          <circle cx="57" cy="96.5" r="1.2" fill="#2A1D0E" />
          <circle cx="103" cy="96.5" r="3.4" fill="url(#brassHoleGrad)" stroke="#3B2B16" strokeWidth="0.9" />
          <circle cx="103" cy="96.5" r="1.2" fill="#2A1D0E" />
        </g>

        <text
          x="80"
          y="58.5"
          textAnchor="middle"
          fill="#2E261E"
          fontSize="7.2"
          fontStyle="italic"
          style={{ fontFamily: "'Cinzel', Georgia, serif" }}
        >
          Clockad
        </text>
        <text
          x="80"
          y="108.5"
          textAnchor="middle"
          fill="#5B4D3B"
          fontSize="4.6"
          letterSpacing="0.8"
          style={{ fontFamily: "'Cinzel', sans-serif" }}
        >
          COUNTRY TIME
        </text>

        <g transform={`rotate(${hourAngle} 80 80)`}>
          <path
            d="M78.1 88 L78.6 54.5 C76.4 53.3 75.8 50.2 77.6 47.8 C78.8 46.2 79.5 44.5 80 42.5 C80.5 44.5 81.2 46.2 82.4 47.8 C84.2 50.2 83.6 53.3 81.4 54.5 L81.9 88 Z"
            fill="#1B191B"
            stroke="#0F0E10"
            strokeWidth="0.6"
            strokeLinejoin="round"
          />
          <circle cx="80" cy="50.5" r="1.4" fill="#EFE3BE" />
        </g>

        <g transform={`rotate(${minuteAngle} 80 80)`}>
          <path
            d="M78.7 91 L79.1 33.5 C77.3 32.3 77.1 29.8 78.6 27.6 C79.4 26.4 79.8 25 80 23.2 C80.2 25 80.6 26.4 81.4 27.6 C82.9 29.8 82.7 32.3 80.9 33.5 L81.3 91 Z"
            fill="#1B191B"
            stroke="#0F0E10"
            strokeWidth="0.5"
            strokeLinejoin="round"
          />
          <circle cx="80" cy="30.6" r="1.15" fill="#EFE3BE" />
        </g>

        <g transform={`rotate(${secondAngle} 80 80)`}>
          <line x1="80" y1="94" x2="80" y2="21" stroke="#8C2626" strokeWidth="0.95" strokeLinecap="round" />
          <circle cx="80" cy="88" r="2.2" fill="#8C2626" />
        </g>

        <circle cx="80" cy="80" r="4.6" fill="#2A241E" stroke="#C6923A" strokeWidth="1" />
        <circle cx="80" cy="80" r="1.8" fill="#E6C378" />
      </svg>
    </div>
  );
}

const getJrLineByLocation = (locName: string): string => {
  if (locName.includes('埼玉県')) return 'JR京浜東北線・宇都宮線・高崎線・埼京線';
  if (locName.includes('東京都')) return 'JR山手線・中央線・京浜東北線';
  if (locName.includes('千葉県')) return 'JR総武線・京葉線・常磐線';
  if (locName.includes('神奈川県')) return 'JR東海道線・京浜東北線・横須賀線';
  if (locName.includes('北海道')) return 'JR函館本線・千歳線';
  if (locName.includes('宮城県')) return 'JR東北本線・仙石線';
  if (locName.includes('大阪府')) return 'JR大阪環状線・東海道本線';
  if (locName.includes('京都府')) return 'JR奈良線・嵯峨野線';
  if (locName.includes('福岡県')) return 'JR鹿児島本線・筑肥線';
  return 'JR周辺路線';
};

// 🔔 /chime-bell.mp3 を指定回数（デフォルト3回）再生する関数
const playGrandfatherClockChime = (count = 3) => {
  if (typeof window === 'undefined') return;

  let playedCount = 0;

  const playOnce = () => {
    if (playedCount >= count) return;
    playedCount += 1;

    const audio = new Audio('/chime-bell.mp3');
    audio.volume = 0.9;

    if (playedCount < count) {
      audio.addEventListener('ended', playOnce, { once: true });
    }

    audio.play().catch(() => {});
  };

  playOnce();
};

// 🎄 季節に合わせたおすすめBGM（YouTube & Spotify）を取得
const getSeasonalRecommendations = (month: number): SeasonalBGMData => {
  if (month === 12) {
    return DEFAULT_SEASONAL_BGM;
  }

  if (month === 1 || month === 2) {
    return {
      seasonLabel: '❄️ 冬の書斎BGM（静寂と暖炉の旋律）',
      youtubeList: [
        {
          type: 'youtube',
          title: 'Winter Classical Piano & Snow（雪夜のクラシックピアノ）',
          embedUrl: 'https://www.youtube.com/embed/videoseries?list=PL4fGSI1pDJn5rWtjUbdWY8H9p9sY1x5g0&autoplay=1',
          externalUrl: 'https://www.youtube.com/results?search_query=winter+classical+piano+study+bgm',
        },
      ],
      spotifyList: [
        {
          type: 'spotify',
          title: 'Peaceful Piano（静かな冬のピアノ曲集）',
          embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX4sWSpwq3LiO?utm_source=generator&theme=0',
          externalUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO',
        },
      ],
    };
  }

  if (month >= 3 && month <= 5) {
    return {
      seasonLabel: '🌸 春の書斎BGM（柔らかな陽光と新緑）',
      youtubeList: [
        {
          type: 'youtube',
          title: 'Spring Morning Classical（春の朝のクラシック名曲）',
          embedUrl: 'https://www.youtube.com/embed/videoseries?list=PL4fGSI1pDJn5rWtjUbdWY8H9p9sY1x5g0&autoplay=1',
          externalUrl: 'https://www.youtube.com/results?search_query=spring+morning+classical+study+bgm',
        },
      ],
      spotifyList: [
        {
          type: 'spotify',
          title: 'Spring Classical（春のクラシック書斎用）',
          embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX8NTLI2TtZa6?utm_source=generator&theme=0',
          externalUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX8NTLI2TtZa6',
        },
      ],
    };
  }

  if (month >= 6 && month <= 8) {
    return {
      seasonLabel: '🌿 夏の書斎BGM（雨音と涼やかな旋律）',
      youtubeList: [
        {
          type: 'youtube',
          title: 'Rainy Night Jazz & Piano（雨夜のジャズとピアノ）',
          embedUrl: 'https://www.youtube.com/embed/videoseries?list=PL4fGSI1pDJn5rWtjUbdWY8H9p9sY1x5g0&autoplay=1',
          externalUrl: 'https://www.youtube.com/results?search_query=rainy+night+jazz+piano+study',
        },
      ],
      spotifyList: [
        {
          type: 'spotify',
          title: 'Jazz in the Rain（雨の日の書斎ジャズ）',
          embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DXbvABJXBIyiY?utm_source=generator&theme=0',
          externalUrl: 'https://open.spotify.com/playlist/37i9dQZF1DXbvABJXBIyiY',
        },
      ],
    };
  }

  return {
    seasonLabel: '🍁 秋の書斎BGM（夜長の読書と弦楽）',
    youtubeList: [
      {
        type: 'youtube',
        title: 'Autumn Dark Academia Classical（秋の夜長のクラシック）',
        embedUrl: 'https://www.youtube.com/embed/videoseries?list=PL4fGSI1pDJn5rWtjUbdWY8H9p9sY1x5g0&autoplay=1',
        externalUrl: 'https://www.youtube.com/results?search_query=autumn+dark+academia+classical+music',
      },
    ],
    spotifyList: [
      {
        type: 'spotify',
        title: 'Dark Academia Classical（秋の書斎クラシック）',
        embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX17GkScaAekA?utm_source=generator&theme=0',
        externalUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX17GkScaAekA',
      },
    ],
  };
};

// 🎵 YouTube / Spotify URL を埋め込み用URLに変換する関数
const parseMediaUrl = (rawUrl: string): EmbeddedMedia | null => {
  const url = rawUrl.trim();
  if (!url) return null;

  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch && ytMatch[1]) {
    return {
      type: 'youtube',
      title: 'YouTube レコード',
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&loop=1&playlist=${ytMatch[1]}`,
      externalUrl: url,
    };
  }

  const ytListMatch = url.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  if (url.includes('youtube.com') && ytListMatch && ytListMatch[1]) {
    return {
      type: 'youtube',
      title: 'YouTube プレイリスト',
      embedUrl: `https://www.youtube.com/embed/videoseries?list=${ytListMatch[1]}&autoplay=1`,
      externalUrl: url,
    };
  }

  const spMatch = url.match(
    /open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|playlist|album|episode|show)\/([a-zA-Z0-9]+)/
  );
  if (spMatch && spMatch[1] && spMatch[2]) {
    return {
      type: 'spotify',
      title: 'Spotify レコード',
      embedUrl: `https://open.spotify.com/embed/${spMatch[1]}/${spMatch[2]}?utm_source=generator&theme=0`,
      externalUrl: `https://open.spotify.com/${spMatch[1]}/${spMatch[2]}`,
    };
  }

  return null;
};

// 🌹 四隅のクラシカル唐草装飾
function CornerFlourish({
  positionClass,
  flipX = false,
  flipY = false,
  size = 20,
}: {
  positionClass: string;
  flipX?: boolean;
  flipY?: boolean;
  size?: number;
}) {
  const sx = flipX ? -1 : 1;
  const sy = flipY ? -1 : 1;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        transform: `scale(${sx}, ${sy})`,
      }}
      className={`pointer-events-none select-none text-[#BB8632] ${positionClass}`}
      aria-hidden="true"
    >
      <path
        d="M2 34V11C2 6.029 6.029 2 11 2H34"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M5 16C5 9 10 5 17 5C12.5 7 10 10.5 10.5 14.5C12.5 12 15.5 11.5 18 13C14.5 14 13 16.5 13 19.5C10.5 17 8 17 5 19.5V16Z"
        fill="currentColor"
        fillOpacity="0.92"
      />
      <circle cx="7.5" cy="7.5" r="1.4" fill="currentColor" />
    </svg>
  );
}

// 🏛️ クラシカル装飾枠コンポーネント
function BaroqueFrame({
  children,
  className = '',
  innerClassName = '',
  bgStyle,
  cornerSize = 20,
}: {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  bgStyle?: React.CSSProperties;
  cornerSize?: number;
}) {
  return (
    <div
      className={`relative baroque-outer-frame ${className}`}
      style={bgStyle}
    >
      <div className="pointer-events-none absolute inset-[4px] border border-[#BB8632]/55 rounded-[2px]" />
      <div className="pointer-events-none absolute inset-[7px] border border-dotted border-[#BB8632]/45 rounded-[1px]" />

      <CornerFlourish positionClass="absolute top-0 left-0" size={cornerSize} />
      <CornerFlourish positionClass="absolute top-0 right-0" flipX size={cornerSize} />
      <CornerFlourish positionClass="absolute bottom-0 left-0" flipY size={cornerSize} />
      <CornerFlourish positionClass="absolute bottom-0 right-0" flipX flipY size={cornerSize} />

      <div className={`relative z-10 ${innerClassName}`}>
        {children}
      </div>
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const [isPlayingFire, setIsPlayingFire] = useState<boolean>(false);
  const [userToggledFire, setUserToggledFire] = useState<boolean>(false);
  const [isAutoTime, setIsAutoTime] = useState<boolean>(false);
  const [masterName, setMasterName] = useState<string>('');
  const [showNameModal, setShowNameModal] = useState<boolean>(false);
  const [inputName, setInputName] = useState<string>('');
  const [bgImage, setBgImage] = useState<string>('/home-bg.jpg');
  const [currentHour, setCurrentHour] = useState<number>(12);

  const [nowDate, setNowDate] = useState<Date | null>(null);
  const [dateString, setDateString] = useState<string>('');
  const [timeString, setTimeString] = useState<string>('');
  const [clockMode, setClockMode] = useState<'digital' | 'analog'>('digital');
  const lastChimingKeyRef = useRef<string>('');

  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);

  // 💬 初期挨拶（5秒でフワッと消える）＆何もない空間タップでの会話表示
  const [isChatActive, setIsChatActive] = useState<boolean>(false);
  const [isGreetingVisible, setIsGreetingVisible] = useState<boolean>(true);
  const [isGreetingMounted, setIsGreetingMounted] = useState<boolean>(true);
  const [isChatVisible, setIsChatVisible] = useState<boolean>(false);
  const [userInputValue, setUserInputValue] = useState<string>('');
  const [currentSpeech, setCurrentSpeech] = useState<string>('');
  const [isPopAnim, setIsPopAnim] = useState<boolean>(true);

  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [showWeatherModal, setShowWeatherModal] = useState<boolean>(false);
  const [isWeatherVisible, setIsWeatherVisible] = useState<boolean>(false);

  const [userId, setUserId] = useState<string>('');
  const [userPassword, setUserPassword] = useState<string>('');
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);

  const [showLocationModal, setShowLocationModal] = useState<boolean>(false);
  const [selectedRegionGroup, setSelectedRegionGroup] = useState<string>('関東地方');
  const [selectedPrefecture, setSelectedPrefecture] = useState<string>('埼玉県');
  const [fallbackLocationName, setFallbackLocationName] = useState<string>('埼玉県 南部（さいたま・川越）');
  const [fallbackLat, setFallbackLat] = useState<number>(35.8617);
  const [fallbackLon, setFallbackLon] = useState<number>(139.6455);

  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState<boolean>(false);

  const [trainDelay, setTrainDelay] = useState<TrainDelayInfo | null>(null);

  // 🎵 レコード（ローカル音源 / YouTube / Spotify）
  const [isRecordModalOpen, setIsRecordModalOpen] = useState<boolean>(false);
  const [isPlayingRecord, setIsPlayingRecord] = useState<boolean>(false);
  const [currentTrack, setCurrentTrack] = useState<string | null>(null);
  const recordAudioRef = useRef<HTMLAudioElement | null>(null);
  const [recordTab, setRecordTab] = useState<'local' | 'youtube' | 'spotify'>('local');
  const [mediaUrlInput, setMediaUrlInput] = useState<string>('');
  const [embeddedMedia, setEmbeddedMedia] = useState<EmbeddedMedia | null>(null);
  const [seasonalBGM, setSeasonalBGM] = useState<SeasonalBGMData>(DEFAULT_SEASONAL_BGM);

  const [totalWorkSeconds, setTotalWorkSeconds] = useState<number>(0);
  const [noctoTotal, setNoctoTotal] = useState<number>(0);
  const [isFemalePeerage, setIsFemalePeerage] = useState<boolean>(true);
  const [isPeerageModalOpen, setIsPeerageModalOpen] = useState<boolean>(false);

  // 🛍️ ショップモーダル＆購入済み爵位
  const [isShopOpen, setIsShopOpen] = useState<boolean>(false);
  const [purchasedPeerages, setPurchasedPeerages] = useState<string[]>([]);

  // 🎁 ログインボーナス（7日周期スタンプカード＋獲得通知）
  const [loginStreakDay, setLoginStreakDay] = useState<number>(1);
  const [claimedTodayBonus, setClaimedTodayBonus] = useState<number>(10);
  const [showStampCardModal, setShowStampCardModal] = useState<boolean>(false);
  const [showLoginBonusToast, setShowLoginBonusToast] = useState<boolean>(false);
  const [isLoginBonusVisible, setIsLoginBonusVisible] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // ✨ 邸宅に入って5秒後に初期挨拶がフワッと消えるタイマー
  useEffect(() => {
    if (showNameModal) return;

    const fadeTimer = setTimeout(() => {
      setIsGreetingVisible(false);
    }, 5000);

    const unmountTimer = setTimeout(() => {
      setIsGreetingMounted(false);
    }, 6200);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(unmountTimer);
    };
  }, [showNameModal]);

  // 🎁 7日周期の連続ログインボーナス付与＆スタンプカード表示
  useEffect(() => {
    if (showNameModal) return;

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayKey = formatDateKey(todayStart);
    const lastBonusDateStr = localStorage.getItem('butler_last_login_bonus_date');
    const savedStreakRaw = Number(localStorage.getItem('butler_login_streak_day') || '0');

    if (lastBonusDateStr === todayKey) {
      const currentDay = savedStreakRaw >= 1 && savedStreakRaw <= 7 ? savedStreakRaw : 1;
      setLoginStreakDay(currentDay);
      setClaimedTodayBonus(LOGIN_BONUS_DAYS[currentDay - 1].reward);
      return;
    }

    const lastDate = parseDateKey(lastBonusDateStr);
    let nextDay = 1;
    if (lastDate) {
      const diffDays = Math.round((todayStart.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        nextDay = savedStreakRaw >= 7 ? 1 : Math.max(1, savedStreakRaw + 1);
      }
    }

    const reward = LOGIN_BONUS_DAYS[nextDay - 1].reward;
    const currentRaw = localStorage.getItem('butler_nocto_total');
    const currentTotal = currentRaw && !isNaN(Number(currentRaw)) ? Number(currentRaw) : 0;
    const nextTotal = currentTotal + reward;

    localStorage.setItem('butler_last_login_bonus_date', todayKey);
    localStorage.setItem('butler_login_streak_day', String(nextDay));
    localStorage.setItem('butler_nocto_total', String(nextTotal));

    setLoginStreakDay(nextDay);
    setClaimedTodayBonus(reward);
    setNoctoTotal(nextTotal);
    window.dispatchEvent(new CustomEvent('butler-nocto-updated', { detail: { total: nextTotal } }));

    setShowStampCardModal(true);

    setShowLoginBonusToast(true);
    const showTimer = setTimeout(() => setIsLoginBonusVisible(true), 60);
    const hideTimer = setTimeout(() => setIsLoginBonusVisible(false), 4000);
    const unmountTimer = setTimeout(() => setShowLoginBonusToast(false), 4600);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
      clearTimeout(unmountTimer);
    };
  }, [showNameModal]);

  // 🕰️ 時計更新 & 9時・12時・15時・18時・21時・24時(0時) の鐘チャイム判定
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setNowDate(now);

      const year = now.getFullYear();
      const month = now.getMonth() + 1;
      const date = now.getDate();
      const day = WEEKDAYS[now.getDay()];

      const rawHour = now.getHours();
      const rawMinute = now.getMinutes();
      const rawSecond = now.getSeconds();

      const hours = String(rawHour).padStart(2, '0');
      const minutes = String(rawMinute).padStart(2, '0');
      const seconds = String(rawSecond).padStart(2, '0');

      setDateString(`${year}年${month}月${date}日（${day}）`);
      setTimeString(`${hours}:${minutes}:${seconds}`);

      if (BELL_HOURS.includes(rawHour) && rawMinute === 0 && rawSecond <= 2) {
        const key = `${year}-${month}-${date}-${rawHour}`;
        if (lastChimingKeyRef.current !== key) {
          lastChimingKeyRef.current = key;
          playGrandfatherClockChime(3);
        }
      }
    };

    updateClock();
    const interval = setInterval(updateClock, clockMode === 'analog' ? 200 : 1000);
    return () => clearInterval(interval);
  }, [clockMode]);

  useEffect(() => {
    const syncWorkSeconds = () => {
      let maxSeconds = 0;
      const lifetime = localStorage.getItem('butler_lifetime_seconds');
      if (lifetime && !isNaN(Number(lifetime))) maxSeconds = Number(lifetime);

      const activityJson = localStorage.getItem('butler_master_activity_seconds');
      if (activityJson) {
        try {
          const parsed = JSON.parse(activityJson);
          let sum = 0;
          for (const key in parsed) {
            if (typeof parsed[key] === 'number') sum += parsed[key];
          }
          if (sum > maxSeconds) maxSeconds = sum;
        } catch (e) {}
      }

      const candidateKeys = ['totalWorkSeconds', 'butler_total_work_seconds', 'timerSeconds'];
      for (const key of candidateKeys) {
        const val = localStorage.getItem(key);
        if (val && !isNaN(Number(val))) {
          const num = Number(val);
          if (num > maxSeconds) maxSeconds = num;
        }
      }

      setTotalWorkSeconds(maxSeconds);

      const noctoRaw = localStorage.getItem('butler_nocto_total');
      setNoctoTotal(noctoRaw && !isNaN(Number(noctoRaw)) ? Number(noctoRaw) : 0);
    };

    syncWorkSeconds();
    const syncInterval = setInterval(syncWorkSeconds, 1500);

    const savedClockMode = localStorage.getItem('butler_clock_mode');
    if (savedClockMode === 'analog' || savedClockMode === 'digital') {
      setClockMode(savedClockMode);
    }

    const savedPeerageType = localStorage.getItem('butler_is_female_peerage');
    if (savedPeerageType !== null) setIsFemalePeerage(savedPeerageType === 'true');

    try {
      const savedPurchased = localStorage.getItem('butler_purchased_peerages');
      if (savedPurchased) {
        setPurchasedPeerages(JSON.parse(savedPurchased));
      }
    } catch (e) {}

    const syncNocto = () => {
      const raw = localStorage.getItem('butler_nocto_total');
      setNoctoTotal(raw && !isNaN(Number(raw)) ? Number(raw) : 0);
    };
    syncNocto();

    const handleNoctoUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<{ total?: number }>;
      if (typeof customEvent.detail?.total === 'number') {
        setNoctoTotal(customEvent.detail.total);
      } else {
        syncNocto();
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'butler_nocto_total') {
        setNoctoTotal(e.newValue && !isNaN(Number(e.newValue)) ? Number(e.newValue) : 0);
      }
      if (e.key === 'butler_purchased_peerages' && e.newValue) {
        try {
          setPurchasedPeerages(JSON.parse(e.newValue));
        } catch (err) {}
      }
    };

    window.addEventListener('butler-nocto-updated', handleNoctoUpdate);
    window.addEventListener('storage', handleStorage);

    return () => {
      clearInterval(syncInterval);
      window.removeEventListener('butler-nocto-updated', handleNoctoUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const totalHours = totalWorkSeconds / 3600;

  const getCurrentRank = () => {
    let current = PEERAGE_RANKS[0];
    for (const rank of PEERAGE_RANKS) {
      if (totalHours >= rank.hoursRequired || purchasedPeerages.includes(rank.id)) {
        current = rank;
      }
    }
    return current;
  };

  const currentRank = getCurrentRank();

  const getNextRank = () => {
    const currentIndex = PEERAGE_RANKS.findIndex(r => r.id === currentRank.id);
    if (currentIndex < PEERAGE_RANKS.length - 1) return PEERAGE_RANKS[currentIndex + 1];
    return null;
  };

  const nextRank = getNextRank();
  const hoursUntilNext = nextRank ? Math.max(0, nextRank.hoursRequired - totalHours) : 0;

  const handleTogglePeerageType = () => {
    const nextVal = !isFemalePeerage;
    setIsFemalePeerage(nextVal);
    localStorage.setItem('butler_is_female_peerage', String(nextVal));
  };

  const handleSelectClockMode = (mode: 'digital' | 'analog') => {
    setClockMode(mode);
    localStorage.setItem('butler_clock_mode', mode);
  };

  const handleBuyPeerage = (item: ShopPeerageItem) => {
    const isAlreadyReached = totalHours >= item.hoursRequired || purchasedPeerages.includes(item.id);
    if (isAlreadyReached) return;

    if (noctoTotal < item.price) {
      alert(`ノクトが足りません。（必要: ℕ ${item.price.toLocaleString()}）`);
      return;
    }

    const nextTotal = noctoTotal - item.price;
    setNoctoTotal(nextTotal);
    localStorage.setItem('butler_nocto_total', String(nextTotal));
    window.dispatchEvent(new CustomEvent('butler-nocto-updated', { detail: { total: nextTotal } }));

    const nextPurchased = Array.from(new Set([...purchasedPeerages, item.id]));
    setPurchasedPeerages(nextPurchased);
    localStorage.setItem('butler_purchased_peerages', JSON.stringify(nextPurchased));

    const label = isFemalePeerage ? item.nameFemale : item.nameMale;
    alert(`「${label}」の爵位を獲得いたしました！`);
  };

  const handleNavigate = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    setIsTransitioning(true);
    setTimeout(() => router.push(href), 500);
  };

  const handlePlayRecord = (trackName: string, audioSrc: string) => {
    setEmbeddedMedia(null);
    if (recordAudioRef.current) recordAudioRef.current.pause();
    const audio = new Audio(audioSrc);
    audio.loop = true;
    recordAudioRef.current = audio;
    audio.play().then(() => {
      setIsPlayingRecord(true);
      setCurrentTrack(trackName);
      setIsRecordModalOpen(false);
    }).catch(() => {
      alert('音源の再生に失敗いたしました。');
    });
  };

  const handlePlayEmbeddedMedia = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseMediaUrl(mediaUrlInput);
    if (!parsed) {
      alert('有効な YouTube または Spotify のURLを入力してくださいませ。');
      return;
    }
    if (recordAudioRef.current) {
      recordAudioRef.current.pause();
      recordAudioRef.current = null;
    }
    setIsPlayingRecord(false);
    setCurrentTrack(null);
    setEmbeddedMedia(parsed);
  };

  const handlePlayPresetMedia = (preset: EmbeddedMedia) => {
    if (recordAudioRef.current) {
      recordAudioRef.current.pause();
      recordAudioRef.current = null;
    }
    setIsPlayingRecord(false);
    setCurrentTrack(null);
    setEmbeddedMedia(preset);
  };

  const handleStopRecord = () => {
    if (recordAudioRef.current) {
      recordAudioRef.current.pause();
      recordAudioRef.current = null;
    }
    setIsPlayingRecord(false);
    setCurrentTrack(null);
    setEmbeddedMedia(null);
  };

  useEffect(() => {
    setIsTransitioning(false);
    setSeasonalBGM(getSeasonalRecommendations(new Date().getMonth() + 1));

    const savedUser = localStorage.getItem('butler_master_account_id');
    if (savedUser) {
      setIsLoggedIn(true);
      setUserId(savedUser);
    }

    const savedName = localStorage.getItem('butler_master_name');
    if (savedName) setMasterName(savedName);
    else setShowNameModal(true);

    const savedLoc = localStorage.getItem('butler_fallback_location');
    let currentLat = 35.8617;
    let currentLon = 139.6455;
    let currentLocName = '埼玉県 南部（さいたま・川越）';

    if (savedLoc) {
      try {
        const parsed = JSON.parse(savedLoc);
        currentLat = parsed.lat;
        currentLon = parsed.lon;
        currentLocName = parsed.name;
        setFallbackLat(parsed.lat);
        setFallbackLon(parsed.lon);
        setFallbackLocationName(parsed.name);
      } catch (e) {}
    }

    fetchWeatherByLocation(currentLat, currentLon, currentLocName);
    fetchJrTrainDelayInfo(currentLocName);
  }, []);

  const fetchJrTrainDelayInfo = async (locName: string) => {
    const targetLines = getJrLineByLocation(locName);
    try {
      const response = await fetch('https://traininfo.jreast.co.jp/train_info/', {
        method: 'GET',
        mode: 'cors',
      });

      if (!response.ok) {
        setTrainDelay({ hasDelay: false, lineName: targetLines, message: '' });
        return;
      }

      const htmlText = await response.text();
      const hasDelayKeyword =
        htmlText.includes('遅延') ||
        htmlText.includes('運転見合わせ') ||
        htmlText.includes('運休');

      if (hasDelayKeyword) {
        setTrainDelay({
          hasDelay: true,
          lineName: targetLines,
          message: 'JRの運行情報にて遅れや運転変更の案内が出ております。',
        });
      } else {
        setTrainDelay({
          hasDelay: false,
          lineName: targetLines,
          message: '',
        });
      }
    } catch (e) {
      setTrainDelay({
        hasDelay: false,
        lineName: targetLines,
        message: '',
      });
    }
  };

  const fetchWeatherByLocation = (targetLat = fallbackLat, targetLon = fallbackLon, targetName = fallbackLocationName) => {
    setIsLoadingWeather(true);
    if (typeof window !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          await fetchWeatherApi(position.coords.latitude, position.coords.longitude);
        },
        () => {
          fetchWeatherApi(targetLat, targetLon, targetName);
        },
        { timeout: 8000 }
      );
    } else {
      fetchWeatherApi(targetLat, targetLon, targetName);
    }
  };

  const fetchWeatherApi = async (lat: number, lon: number, defaultLocName?: string) => {
    try {
      let locName = defaultLocName;
      if (!locName) {
        try {
          const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&accept-language=ja`);
          const geoData = await geoRes.json();
          if (geoData && geoData.address) {
            const addr = geoData.address;
            locName = `${addr.province || addr.state || ''}${addr.city || addr.ward || addr.town || ''}`;
          }
        } catch (e) {}
      }

      const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weathercode&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FTokyo`);
      const data = await res.json();

      if (data && data.current && data.daily) {
        const currentT = Math.round(data.current.temperature_2m);
        const max = Math.round(data.daily.temperature_2m_max[0]);
        const min = Math.round(data.daily.temperature_2m_min[0]);
        const pop = data.daily.precipitation_probability_max[0];
        const code = data.current.weathercode;

        let cond = '晴れ';
        let comment = '本日はとても過ごしやすい一日となりそうでございます。';
        if (code >= 1 && code <= 3) {
          cond = '曇り';
          comment = '少々雲が多いようでございます。お出かけの際はお足元にお気をつけくださいませ。';
        } else if (code >= 51 || pop >= 40) {
          cond = '雨';
          comment = 'お出かけの際は、どうぞ傘をお忘れなきようお気を付けくださいませ。';
        }

        setWeatherData({
          condition: cond,
          currentTemp: `${currentT}℃`,
          maxTemp: `${max}℃`,
          minTemp: `${min}℃`,
          comment: comment,
          locationName: locName || '現在地',
        });
      }
    } catch (e) {
      setWeatherData({
        condition: '雨時々曇',
        currentTemp: '16℃',
        maxTemp: '19℃',
        minTemp: '15℃',
        comment: 'お出かけの際は、どうぞ傘をお忘れなきようお気を付けくださいませ。',
        locationName: defaultLocName || '埼玉県南部',
      });
    } finally {
      setIsLoadingWeather(false);
    }
  };

  const handleSelectArea = (areaName: string, coords: { lat: number; lon: number }) => {
    const fullName = `${selectedPrefecture} ${areaName}`;
    setFallbackLocationName(fullName);
    setFallbackLat(coords.lat);
    setFallbackLon(coords.lon);
    localStorage.setItem('butler_fallback_location', JSON.stringify({ name: fullName, lat: coords.lat, lon: coords.lon }));
    setShowLocationModal(false);
    fetchWeatherByLocation(coords.lat, coords.lon, fullName);
    fetchJrTrainDelayInfo(fullName);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId.trim() || !userPassword.trim()) return;
    localStorage.setItem('butler_master_account_id', userId.trim());
    localStorage.setItem('butler_master_account_pw', userPassword.trim());
    setIsLoggedIn(true);
    alert(`「${userId.trim()}様、アカウント情報を登録いたしました。」`);
  };

  const handleLogout = () => {
    localStorage.removeItem('butler_master_account_id');
    localStorage.removeItem('butler_master_account_pw');
    setIsLoggedIn(false);
    setUserId('');
    setUserPassword('');
  };

  const handleOpenWeatherModal = () => {
    setShowWeatherModal(true);
    setTimeout(() => setIsWeatherVisible(true), 20);
  };

  const handleCloseWeatherModal = () => {
    setIsWeatherVisible(false);
    setTimeout(() => setShowWeatherModal(false), 500);
  };

  const handleSaveInitialName = (e: React.FormEvent) => {
    e.preventDefault();
    const nameToSave = inputName.trim() || '主';
    setMasterName(nameToSave);
    localStorage.setItem('butler_master_name', nameToSave);
    setShowNameModal(false);
  };

  const handleChangeName = () => {
    const newName = window.prompt('執事がお呼びするお名前を入力してくださいませ：', masterName || '主');
    if (newName && newName.trim() !== '') {
      const trimmed = newName.trim();
      setMasterName(trimmed);
      localStorage.setItem('butler_master_name', trimmed);
    }
  };

  useEffect(() => {
    const checkEnvironment = () => {
      const now = new Date();
      const month = now.getMonth();
      const date = now.getDate();
      const hours = now.getHours();

      setCurrentHour(hours);

      if (hours >= 6 && hours < 8) setBgImage('/home-bg-morning.jpg');
      else if (hours >= 17 || hours < 6) setBgImage('/home-bg-night.jpg');
      else setBgImage('/home-bg.jpg');

      const isSeason = (month > 8 || month < 2) || (month === 8 && date >= 23) || (month === 2 && date <= 21);
      const isTime = hours >= 17 || hours < 7;
      const shouldPlay = isSeason && isTime;
      setIsAutoTime(shouldPlay);

      if (!userToggledFire && shouldPlay && audioRef.current && !isPlayingFire) {
        audioRef.current.play().then(() => setIsPlayingFire(true)).catch(() => setIsPlayingFire(false));
      }
    };

    checkEnvironment();
    const timer = setInterval(checkEnvironment, 30000);
    return () => clearInterval(timer);
  }, [isPlayingFire, userToggledFire]);

  const getButlerGreeting = () => {
    const name = masterName || '主';
    let delayNotice = '';
    if (trainDelay && trainDelay.hasDelay) {
      delayNotice = ` なお、JRの運行情報にて${trainDelay.lineName}に遅れが生じておりますので、お出かけの際はお気をつけくださいませ。`;
    }

    if (currentHour >= 17 || currentHour < 6) {
      return `「おかえりなさいませ。お部屋の暖炉に心地よい火を灯しております、${name}様。どうぞ温まりながらお過ごしくださいませ。${delayNotice}」`;
    } else if (currentHour >= 6 && currentHour < 11) {
      return `「おはようございます、${name}様。本日も素晴らしい一日にいたしましょう。${delayNotice}」`;
    }
    return `「おかえりなさいませ、${name}様。お待ちしておりました。${delayNotice}」`;
  };

  // 🌹 何もない空間をタッチしたときに会話を開始（表示中なら閉じる）
  const handleEmptySpaceTap = () => {
    if (isChatActive) {
      setIsChatVisible(false);
      setTimeout(() => {
        setIsChatActive(false);
      }, 300);
      return;
    }

    setIsGreetingVisible(false);
    setTimeout(() => {
      setIsGreetingMounted(false);
      setIsChatActive(true);
      setCurrentSpeech(getButlerGreeting());
      setTimeout(() => setIsChatVisible(true), 20);
    }, 250);
  };

  const handleUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = userInputValue.trim();
    if (!text) return;

    const name = masterName || '主';

    let newSpeech = '';
    let internalStatusRecord = '';

    if (text.includes('ただいま') || text.includes('帰ってきた') || text.includes('疲れた')) {
      if (text.includes('お風呂') || text.includes('シャワー') || text.includes('バス')) {
        newSpeech = `「かしこまりました。湯船にゆったりと浸かり、今日一日の疲れをさっぱりと洗い流してきてくださいませ。お風呂上がりのお飲み物のご準備もお忘れなく。ごゆっくりどうぞ。」`;
        internalStatusRecord = '【裏面記録】行動フラグ: STATUS_BATH_TIME / 疲労度: Mid / 状態: 夜のルーティン実施中';
      } else if (text.includes('ご飯') || text.includes('お腹') || text.includes('夕食') || text.includes('腹ペコ')) {
        newSpeech = `「お腹が空かれるお時間ですね。本日も頑張られた証拠でございます。胃に優しく温かいものになさいますか、それともしっかりエネルギーを補給なさいますか？どうぞ美味しく召し上がってくださいね。」`;
        internalStatusRecord = '【裏面記録】行動フラグ: STATUS_MEAL_TIME / 空腹度: High / 状態: 生理的欲求・食事検討';
      } else if (text.includes('限界') || text.includes('ベッド') || text.includes('倒れる') || text.includes('寝る')) {
        newSpeech = `「あぁ……それほどまでに体力を削られていたのですね。もう何も考えず、そのまま柔らかいお布団に身を委ねてくださいませ。明日のおご予定は私が守っておきますので、どうぞ安らかな眠りを……おやすみなさいませ。」`;
        internalStatusRecord = '【裏面記録】行動フラグ: STATUS_SLEEP_IMMEDIATE / 疲労度: Max / 状態: 限界疲労・就寝モード';
      } else if (text.includes('嫌なこと') || text.includes('愚痴') || text.includes('聞いて')) {
        newSpeech = `「辛いことがおありだったのですね……。どのようなことでも、胸の内を吐き出してくださいませ。お話しまとまらなくても構いません。私がずっと、${name}様の味方としてお聞きいたします。」`;
        internalStatusRecord = '【裏面記録】行動フラグ: STATUS_MENTAL_CARE / ストレス度: High / 状態: メンタルケア要求';
      } else if (text.includes('安心') || text.includes('家') || text.includes('ほっと')) {
        newSpeech = `「ふふ、無事にご帰宅されてお心がほっと解けたようで、私も安心いたしました。お家は${name}様が一番素直になれる場所でございますからね。今夜はゆっくりと、取り留めのないお話でもいたしましょうか。」`;
        internalStatusRecord = '【裏面記録】行動フラグ: STATUS_RELAX_TALK / ストレス度: Low / 状態: リラックス状態';
      } else {
        newSpeech = `「おかえりなさいませ、${name}様。本日も一日お疲れ様でございました。どうぞお寛ぎくださいませ。」`;
        internalStatusRecord = '【裏面記録】ステータス: 帰宅・お迎え完了';
      }
    } else if (text.includes('おはよう') || text.includes('眠い') || text.includes('起きた') || text.includes('朝')) {
      if (text.includes('起きる') || text.includes('頑張る') || text.includes('気合')) {
        newSpeech = `「見事でございます、${name}様！眠気を見事に振り払って起き上がられたこと、心より誇らしく思います。さあ、本日も素晴らしい一日にいたしましょう。」`;
        internalStatusRecord = '【裏面記録】行動フラグ: STATUS_AWAKE_SUCCESS / 覚醒度: High / 状態: 意思表明';
      } else if (text.includes('5分') || text.includes('二度寝') || text.includes('あと少し')) {
        newSpeech = `「ふふ、二度寝の誘惑には勝てませんでしたか。仕方ありませんね……では、あと数分だけタイマーを再セットしておきます。次のアラームでは頑張って起きてくださいね。」`;
        internalStatusRecord = '【裏面記録】行動フラグ: STATUS_SNOOZE_REQUEST / 覚醒度: Low / 状態: 二度寝要求';
      } else if (text.includes('白湯') || text.includes('コーヒー') || text.includes('飲み物')) {
        newSpeech = `「温かいお飲み物で内臓から優しく起こすのですね。大変素晴らしいご判断です。ゆっくり口に含んで、頭と身体をじんわりと目覚めさせていきましょう。」`;
        internalStatusRecord = '【裏面記録】行動フラグ: STATUS_MORNING_ROUTINE / 状態: 水分・白湯補給';
      } else if (text.includes('憂鬱') || text.includes('行きたくない') || text.includes('だるい')) {
        newSpeech = `「${name}様、今朝は少しお心が重いのですね……。無理に気を張る必要はございませんよ。本日乗り切るべきことだけに焦点を当てて進められるよう私がしっかりサポートいたします。」`;
        internalStatusRecord = '【裏面記録】行動フラグ: STATUS_MORNING_ANXIETY / 不安感: High / 状態: メンタルサポート';
      } else {
        newSpeech = `「おはようございます、${name}様。まだまだまぶたが重いご様子ですね。」`;
        internalStatusRecord = '【裏面記録】ステータス: 朝の起床サポート';
      }
    } else {
      newSpeech = `「${name}様のお言葉、しっかりと承りました。どのようなご要望でも、私にお任せくださいませ。」`;
      internalStatusRecord = '【裏面記録】ステータス: 自由対話モード';
    }

    console.log(internalStatusRecord);

    setIsPopAnim(false);
    setTimeout(() => {
      setCurrentSpeech(newSpeech);
      setIsPopAnim(true);
      setUserInputValue('');
    }, 150);
  };

  const toggleFireSound = () => {
    setUserToggledFire(true);
    if (audioRef.current) {
      if (isPlayingFire) {
        audioRef.current.pause();
        setIsPlayingFire(false);
      } else {
        audioRef.current.play().then(() => setIsPlayingFire(true)).catch(() => {});
      }
    }
  };

  return (
    <>
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@400;600;700;800&family=Cinzel:wght@400;600;700&display=swap');
        body, button, p, span, h1, h2, div, input, select { font-family: 'Shippori Mincho', 'Hiragino Mincho ProN', 'Yu Mincho', serif; }
        .gothic-clock-time { font-family: 'Cinzel', 'Shippori Mincho', serif; letter-spacing: 0.08em; }
        .gothic-dock-item { transition: all 0.3s ease-in-out; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.7); }
        .gothic-dock-item:hover { transform: translateY(-4px); filter: brightness(1.15); box-shadow: 0 8px 20px rgba(187, 134, 50, 0.5); }
        .gothic-weather-btn { transition: all 0.3s ease-in-out; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.7); background-color: rgba(59, 18, 24, 0.92); border: 1px solid #BB8632; color: #F3ECD8; }
        .gothic-weather-btn:hover { transform: translateY(-3px); filter: brightness(1.12); box-shadow: 0 8px 20px rgba(187, 134, 50, 0.45); }
        .smooth-fade { transition: opacity 0.3s ease-in-out, transform 0.3s ease-in-out; }
        .greeting-fade { transition: opacity 1.1s ease-in-out, transform 1.1s ease-in-out; }

        .baroque-outer-frame {
          border: 1.5px solid #BB8632;
          box-shadow:
            0 8px 24px rgba(0, 0, 0, 0.75),
            inset 0 0 0 1px rgba(187, 134, 50, 0.32);
          border-radius: 4px;
        }

        .stamp-day-label {
          font-family: 'Cinzel', Georgia, serif;
          font-style: italic;
          letter-spacing: 0.06em;
        }

        @keyframes popUp {
          0% { opacity: 0; transform: translateY(8px) scale(0.98); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        .pop-up-bubble {
          animation: popUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      <audio ref={audioRef} src="/fireplace.mp4" loop />

      {/* 背景全体（何もない空間をタップすると会話が開始・終了） */}
      <div
        onClick={handleEmptySpaceTap}
        className="min-h-screen flex flex-col items-center justify-between px-3 py-4 sm:p-6 bg-cover bg-center bg-no-repeat relative text-[#F3ECD8] cursor-pointer"
        style={{ backgroundImage: `url('${bgImage}')` }}
      >
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] pointer-events-none" />
        <div className={`fixed inset-0 bg-black z-50 pointer-events-none transition-opacity duration-500 ${isTransitioning ? 'opacity-100' : 'opacity-0'}`} />

        {/* 🎁 ログインボーナス獲得通知 */}
        {showLoginBonusToast && (
          <div
            onClick={(e) => e.stopPropagation()}
            className={`fixed top-16 left-1/2 -translate-x-1/2 z-50 transition-all duration-500 ${
              isLoginBonusVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 -translate-y-2 scale-95 pointer-events-none'
            }`}
          >
            <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#2B0C12]/95 border border-[#E6C378] shadow-[0_8px_24px_rgba(0,0,0,0.85)]">
              <img
                src={NOCTO_COIN_IMAGE}
                alt="ノクト貨幣"
                className="w-6 h-6 object-contain select-none pointer-events-none shrink-0"
                style={{ filter: 'drop-shadow(0 0 8px rgba(230, 195, 120, 0.7))' }}
              />
              <div className="leading-tight">
                <p className="text-[10px] tracking-widest text-[#BB8632] font-bold">ログインボーナス獲得（{loginStreakDay}日目）</p>
                <p className="text-sm font-extrabold text-[#E6C378] tabular-nums">+ℕ {claimedTodayBonus}</p>
              </div>
            </div>
          </div>
        )}

        {/* 左上 爵位バッジ（上にノクトを下に縦並び・スタンプカード確認ボタンも併設） */}
        <div onClick={(e) => e.stopPropagation()} className="fixed top-3 left-3 z-20 flex flex-col items-start gap-1.5 cursor-default">
          <button
            onClick={() => setIsPeerageModalOpen(true)}
            className="px-2.5 py-1 rounded-lg bg-[#2B0C12]/90 border border-[#BB8632]/70 shadow-lg hover:border-[#BB8632] transition-all text-left flex flex-col group cursor-pointer"
            title="タップして全爵位と進捗を確認"
          >
            <span className="text-[9px] tracking-widest text-[#BB8632] uppercase">PEERAGE</span>
            <span className="text-xs font-bold tracking-wide text-[#F3ECD8] group-hover:text-[#BB8632] transition-colors leading-tight">
              {isFemalePeerage ? currentRank.nameFemale : currentRank.nameMale}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsShopOpen(true)}
            className="flex items-center px-2.5 py-1 rounded-lg bg-[#2B0C12]/90 hover:bg-[#3B1218] border border-[#BB8632]/70 hover:border-[#E6C378] shadow-lg transition cursor-pointer"
            title="タップしてショップを開く"
          >
            <NoctoBadge amount={noctoTotal} />
          </button>

          <button
            type="button"
            onClick={() => setShowStampCardModal(true)}
            className="px-2.5 py-1 rounded-lg bg-[#2B0C12]/90 hover:bg-[#3B1218] border border-[#BB8632]/70 hover:border-[#E6C378] shadow-lg text-[10px] font-bold text-[#F3ECD8] transition cursor-pointer"
          >
            🎟️ スタンプ帳（{loginStreakDay}/7）
          </button>
        </div>

        {/* 右上 設定ボタン */}
        <div onClick={(e) => e.stopPropagation()} className="fixed top-3 right-3 z-20 cursor-default">
          <button onClick={() => setShowSettingsModal(true)} className="px-2.5 py-1.5 rounded-lg border border-[#BB8632] bg-[#3B1218]/90 text-xs text-[#F3ECD8] hover:bg-[#561B24] transition shadow-lg flex items-center gap-1 cursor-pointer">
            <span>⚙️ 設定</span>
          </button>
        </div>

        {/* 🎟️ 7日周期ログインボーナス スタンプカードモーダル */}
        {showStampCardModal && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              setShowStampCardModal(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md cursor-pointer"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md cursor-default"
            >
              <BaroqueFrame
                className="w-full rounded-xl"
                innerClassName="p-5 sm:p-6 text-[#F3ECD8]"
                bgStyle={{
                  background: 'radial-gradient(circle at 50% 10%, #241528 0%, #0D0B14 78%)',
                }}
                cornerSize={24}
              >
                <div className="text-center mb-4">
                  <p className="text-xs tracking-[0.35em] text-[#E6C378] mb-1">連 続 ロ グ イ ン</p>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-widest text-[#FBF2D5] drop-shadow-[0_2px_8px_rgba(230,195,120,0.35)]">
                    特別ログインボーナス
                  </h2>
                  <p className="text-[11px] text-[#E6C378]/85 mt-1">
                    7日周期で更新・本日（{loginStreakDay}日目）は +{claimedTodayBonus} ノクト獲得
                  </p>
                </div>

                {/* 上段4つ（day1〜day4） */}
                <div className="grid grid-cols-4 gap-2 sm:gap-2.5 mb-3">
                  {LOGIN_BONUS_DAYS.slice(0, 4).map((item) => {
                    const stamped = item.day <= loginStreakDay;
                    const isToday = item.day === loginStreakDay;
                    return (
                      <div key={item.day} className="flex flex-col items-center">
                        <span className="stamp-day-label text-xs text-[#F3ECD8] mb-1">day{item.day}</span>
                        <div className="w-full aspect-square rounded-md border border-[#E6C378]/65 bg-[#09080F]/90 flex items-center justify-center p-1 shadow-inner">
                          <WaxSealStamp reward={item.reward} stamped={stamped} isToday={isToday} />
                        </div>
                        <div
                          className="mt-1.5 w-full py-0.5 px-1 rounded-sm border border-[#B89D32]/75 bg-[#121109] flex items-center justify-center gap-1"
                        >
                          <img src={NOCTO_COIN_IMAGE} alt="" className="w-3.5 h-3.5 object-contain shrink-0" />
                          <span className="text-xs font-extrabold text-[#E8D246] tabular-nums leading-none">
                            {item.reward}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 下段3つ（day5〜day7） */}
                <div className="grid grid-cols-3 gap-2.5 sm:gap-3 px-4 sm:px-6 mb-5">
                  {LOGIN_BONUS_DAYS.slice(4, 7).map((item) => {
                    const stamped = item.day <= loginStreakDay;
                    const isToday = item.day === loginStreakDay;
                    return (
                      <div key={item.day} className="flex flex-col items-center">
                        <span className="stamp-day-label text-xs text-[#F3ECD8] mb-1">day{item.day}</span>
                        <div className="w-full aspect-square rounded-md border border-[#E6C378]/65 bg-[#09080F]/90 flex items-center justify-center p-1 shadow-inner">
                          <WaxSealStamp reward={item.reward} stamped={stamped} isToday={isToday} />
                        </div>
                        <div
                          className="mt-1.5 w-full py-0.5 px-1 rounded-sm border border-[#B89D32]/75 bg-[#121109] flex items-center justify-center gap-1"
                        >
                          <img src={NOCTO_COIN_IMAGE} alt="" className="w-3.5 h-3.5 object-contain shrink-0" />
                          <span className="text-xs font-extrabold text-[#E8D246] tabular-nums leading-none">
                            {item.reward}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowStampCardModal(false)}
                    className="px-6 py-2 rounded-lg bg-[#BB8632] text-[#2B0C12] font-bold text-xs hover:bg-[#D49E4B] transition shadow-lg cursor-pointer"
                  >
                    受け取って閉じる
                  </button>
                </div>
              </BaroqueFrame>
            </div>
          </div>
        )}

        {/* 🛍️ ショップモーダル */}
        {isShopOpen && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              setIsShopOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md cursor-pointer"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl p-6 shadow-2xl border relative text-[#F3ECD8] cursor-default"
              style={{ backgroundColor: 'rgba(59, 18, 24, 0.96)', borderColor: '#BB8632' }}
            >
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#BB8632]/40">
                <div>
                  <p className="text-[10px] tracking-[0.22em] text-[#BB8632] font-bold">NOCTO SHOP</p>
                  <h2 className="text-lg font-bold text-[#F3ECD8]">ショップ</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsShopOpen(false)}
                  className="text-xs text-[#BB8632] hover:underline cursor-pointer"
                >
                  閉じる ✖
                </button>
              </div>

              <div className="flex items-center justify-between mb-4 px-3.5 py-2.5 rounded-xl bg-[#2B0C12] border border-[#BB8632]/50">
                <span className="text-xs text-[#F3ECD8]/80">現在の所持ノクト</span>
                <NoctoBadge amount={noctoTotal} textClass="text-sm font-extrabold text-[#E6C378] tabular-nums leading-none" />
              </div>

              <div className="space-y-2.5">
                {SHOP_PEERAGES.map((item) => {
                  const isReached = totalHours >= item.hoursRequired || purchasedPeerages.includes(item.id);
                  const canAfford = noctoTotal >= item.price;
                  const displayName = isFemalePeerage ? item.nameFemale : item.nameMale;

                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between p-3.5 rounded-xl border transition ${
                        isReached
                          ? 'opacity-40 bg-[#1A070B]/70 border-[#BB8632]/25'
                          : 'bg-[#2B0C12]/90 border-[#BB8632]/60'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold tracking-wider text-[#F3ECD8]">{displayName}</p>
                        <div className="mt-1">
                          <NoctoBadge amount={item.price} sizeClass="w-4 h-4" />
                        </div>
                      </div>

                      {isReached ? (
                        <span className="px-3 py-1 rounded-lg text-[11px] font-bold bg-black/35 text-[#F3ECD8]/70 border border-white/15">
                          到達済み
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => handleBuyPeerage(item)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                            canAfford
                              ? 'bg-[#BB8632] text-[#2B0C12] hover:bg-[#D49E4B] cursor-pointer'
                              : 'bg-black/35 text-[#F3ECD8]/40 border border-white/10 cursor-not-allowed'
                          }`}
                        >
                          購入する
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {showNameModal && (
          <div onClick={(e) => e.stopPropagation()} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md cursor-default">
            <div className="w-full max-w-md rounded-2xl p-6 sm:p-8 shadow-2xl border text-center relative" style={{ backgroundColor: 'rgba(59, 18, 24, 0.95)', borderColor: '#BB8632' }}>
              <p className="text-xs tracking-[0.3em] text-[#BB8632] mb-2">WELCOME TO MANOR</p>
              <h2 className="text-xl sm:text-2xl font-bold text-[#F3ECD8] mb-4">ようこそ、主のお屋敷へ</h2>
              <form onSubmit={handleSaveInitialName} className="flex flex-col items-center gap-4">
                <input type="text" placeholder="お名前を入力してください" value={inputName} onChange={(e) => setInputName(e.target.value)} className="w-full px-4 py-2.5 rounded-lg bg-[#2B0C12] border border-[#BB8632]/60 text-[#F3ECD8] placeholder-[#F3ECD8]/40 text-center text-sm focus:outline-none focus:border-[#BB8632]" autoFocus />
                <button type="submit" className="w-full py-2.5 rounded-lg bg-[#BB8632] text-[#2B0C12] font-bold text-sm hover:bg-[#D49E4B] transition shadow-lg cursor-pointer">邸宅に入る</button>
              </form>
            </div>
          </div>
        )}

        {showSettingsModal && (
          <div onClick={(e) => e.stopPropagation()} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md cursor-default">
            <div className="w-full max-w-md rounded-2xl p-6 shadow-2xl border relative text-[#F3ECD8] max-h-[90vh] overflow-y-auto" style={{ backgroundColor: 'rgba(59, 18, 24, 0.95)', borderColor: '#BB8632' }}>
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#BB8632]/40">
                <h2 className="text-lg font-bold text-[#F3ECD8]">⚙️ お屋敷の設定</h2>
                <button onClick={() => setShowSettingsModal(false)} className="text-xs text-[#BB8632] hover:underline cursor-pointer">閉じる ✖</button>
              </div>

              <div className="mb-5 pb-4 border-b border-[#BB8632]/30">
                <p className="text-xs font-bold text-[#BB8632] mb-1.5">👤 主様のお名前</p>
                <div className="flex justify-between items-center bg-[#2B0C12] px-3 py-2 rounded border border-[#BB8632]/40">
                  <span className="text-xs text-[#F3ECD8]">{masterName || '主'} 様</span>
                  <button onClick={handleChangeName} className="px-2.5 py-1 rounded bg-[#BB8632] text-[#2B0C12] font-bold text-[10px] hover:bg-[#D49E4B] transition cursor-pointer">名前を変更</button>
                </div>
              </div>

              <div className="mb-5 pb-4 border-b border-[#BB8632]/30">
                <p className="text-xs font-bold text-[#BB8632] mb-1.5">🕰️ 時計の表示形式</p>
                <div className="flex items-center justify-between gap-2 bg-[#2B0C12] px-3 py-2 rounded border border-[#BB8632]/40">
                  <span className="text-xs text-[#F3ECD8]">{clockMode === 'analog' ? 'アナログ時計' : 'デジタル時計'}</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSelectClockMode('digital')}
                      className={`px-2.5 py-1 rounded font-bold text-[10px] transition cursor-pointer ${
                        clockMode === 'digital'
                          ? 'bg-[#BB8632] text-[#2B0C12]'
                          : 'bg-[#1A070B] text-[#F3ECD8]/75 border border-[#BB8632]/40 hover:border-[#BB8632]'
                      }`}
                    >
                      デジタル
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectClockMode('analog')}
                      className={`px-2.5 py-1 rounded font-bold text-[10px] transition cursor-pointer ${
                        clockMode === 'analog'
                          ? 'bg-[#BB8632] text-[#2B0C12]'
                          : 'bg-[#1A070B] text-[#F3ECD8]/75 border border-[#BB8632]/40 hover:border-[#BB8632]'
                      }`}
                    >
                      アナログ
                    </button>
                  </div>
                </div>
              </div>

              <div className="mb-5 pb-4 border-b border-[#BB8632]/30">
                <p className="text-xs font-bold text-[#BB8632] mb-1.5">👑 爵位の表記形式</p>
                <div className="flex justify-between items-center bg-[#2B0C12] px-3 py-2 rounded border border-[#BB8632]/40">
                  <span className="text-xs text-[#F3ECD8]">{isFemalePeerage ? '女性形（女公爵・女男爵など）' : '男性形（公爵・男爵など）'}</span>
                  <button onClick={handleTogglePeerageType} className="px-2.5 py-1 rounded bg-[#BB8632] text-[#2B0C12] font-bold text-[10px] hover:bg-[#D49E4B] transition cursor-pointer">切替</button>
                </div>
              </div>

              <div className="mb-5 pb-4 border-b border-[#BB8632]/30">
                <p className="text-xs font-bold text-[#BB8632] mb-1.5">📍 天気・JR路線参照地域の設定</p>
                <div className="flex justify-between items-center bg-[#2B0C12] px-3 py-2 rounded border border-[#BB8632]/40">
                  <span className="text-xs text-[#F3ECD8]">{fallbackLocationName}</span>
                  <button onClick={() => { setShowSettingsModal(false); setShowLocationModal(true); }} className="px-2.5 py-1 rounded bg-[#BB8632] text-[#2B0C12] font-bold text-[10px] hover:bg-[#D49E4B] transition cursor-pointer">全国から選択</button>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-[#BB8632] mb-1.5">🔑 端末データ同期・アカウント</p>
                {isLoggedIn ? (
                  <div className="bg-[#2B0C12] p-3 rounded border border-[#BB8632]/40 flex justify-between items-center">
                    <div>
                      <p className="text-[10px] text-[#BB8632]">ログイン中</p>
                      <p className="text-xs font-bold text-[#F3ECD8]">{userId} 様</p>
                    </div>
                    <button onClick={handleLogout} className="px-2.5 py-1 rounded bg-[#561B24] text-[#F3ECD8] border border-[#BB8632]/50 text-[10px] hover:bg-[#6B212B] transition cursor-pointer">同期解除</button>
                  </div>
                ) : (
                  <form onSubmit={handleLoginSubmit} className="flex flex-col gap-2.5 bg-[#2B0C12] p-3 rounded border border-[#BB8632]/40">
                    <input type="text" placeholder="アカウントID" value={userId} onChange={(e) => setUserId(e.target.value)} className="w-full px-2.5 py-1.5 rounded bg-[#1A070B] border border-[#BB8632]/50 text-xs text-[#F3ECD8] outline-none" required />
                    <input type="password" placeholder="パスワード" value={userPassword} onChange={(e) => setUserPassword(e.target.value)} className="w-full px-2.5 py-1.5 rounded bg-[#1A070B] border border-[#BB8632]/50 text-xs text-[#F3ECD8] outline-none" required />
                    <button type="submit" className="w-full py-2 rounded bg-[#BB8632] text-[#2B0C12] font-bold text-xs hover:bg-[#D49E4B] transition cursor-pointer">アカウントを登録する</button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}

        {showLocationModal && (
          <div onClick={(e) => e.stopPropagation()} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md cursor-default">
            <div className="w-full max-w-md rounded-2xl p-6 shadow-2xl border relative text-[#F3ECD8]" style={{ backgroundColor: 'rgba(59, 18, 24, 0.95)', borderColor: '#BB8632' }}>
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#BB8632]/40">
                <h2 className="text-lg font-bold text-[#F3ECD8]">📍 全国地域選択手帳</h2>
                <button onClick={() => setShowLocationModal(false)} className="text-xs text-[#BB8632] hover:underline cursor-pointer">閉じる ✖</button>
              </div>

              <div className="mb-3">
                <label className="text-xs text-[#BB8632] font-bold block mb-1">① 地方を選択（全国）</label>
                <select value={selectedRegionGroup} onChange={(e) => { const r = e.target.value; setSelectedRegionGroup(r); setSelectedPrefecture(Object.keys(JAPAN_REGIONS[r])[0]); }} className="w-full px-3 py-2 rounded bg-[#2B0C12] border border-[#BB8632]/60 text-xs text-[#F3ECD8] outline-none">
                  {Object.keys(JAPAN_REGIONS).map((r) => (<option key={r} value={r}>{r}</option>))}
                </select>
              </div>

              <div className="mb-4">
                <label className="text-xs text-[#BB8632] font-bold block mb-1">② 都道府県を選択</label>
                <select value={selectedPrefecture} onChange={(e) => setSelectedPrefecture(e.target.value)} className="w-full px-3 py-2 rounded bg-[#2B0C12] border border-[#BB8632]/60 text-xs text-[#F3ECD8] outline-none">
                  {JAPAN_REGIONS[selectedRegionGroup] && Object.keys(JAPAN_REGIONS[selectedRegionGroup]).map((pref) => (<option key={pref} value={pref}>{pref}</option>))}
                </select>
              </div>

              <div>
                <label className="text-xs text-[#BB8632] font-bold block mb-1.5">③ 詳細地域を選択</label>
                <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                  {JAPAN_REGIONS[selectedRegionGroup]?.[selectedPrefecture] ? Object.entries(JAPAN_REGIONS[selectedRegionGroup][selectedPrefecture]).map(([area, coords]) => (
                    <button key={area} onClick={() => handleSelectArea(area, coords)} className="w-full py-2 px-3 rounded-lg bg-[#3B1218] border border-[#BB8632]/40 hover:border-[#BB8632] text-xs text-left text-[#F3ECD8] font-bold flex justify-between items-center transition cursor-pointer">
                      <span>{selectedPrefecture} {area}</span>
                      <span className="text-[10px] text-[#BB8632]">決定 ➔</span>
                    </button>
                  )) : null}
                </div>
              </div>
            </div>
          </div>
        )}

        {showWeatherModal && (
          <div onClick={(e) => { e.stopPropagation(); handleCloseWeatherModal(); }} className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md cursor-pointer transition-opacity duration-500 ${isWeatherVisible ? 'opacity-100' : 'opacity-0'}`}>
            <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-md rounded-2xl p-6 shadow-2xl border relative text-[#F3ECD8] cursor-default transition-all duration-500 ${isWeatherVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`} style={{ backgroundColor: 'rgba(59, 18, 24, 0.95)', borderColor: '#BB8632' }}>
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#BB8632]/40">
                <h2 className="text-lg font-bold text-[#F3ECD8]">🌤️ 本日の天気手帳</h2>
                <button onClick={handleCloseWeatherModal} className="text-xs text-[#BB8632] hover:underline cursor-pointer">閉じる ✖</button>
              </div>
              {isLoadingWeather ? (
                <p className="text-xs text-[#F3ECD8]/70 italic py-6 text-center">お天気を確認中でございます……</p>
              ) : weatherData ? (
                <div className="leading-relaxed text-center py-2">
                  <p className="text-xs font-bold text-[#BB8632] mb-2">📍 {weatherData.locationName}</p>
                  <p className="text-base font-bold text-[#F3ECD8] mb-1">天気：{weatherData.condition}</p>
                  <p className="text-lg font-bold text-[#F3ECD8] mb-2">現在の気温：{weatherData.currentTemp}</p>
                  <p className="text-xs text-[#F3ECD8]/80 mb-4">（最高気温：{weatherData.maxTemp} / 最低気温：{weatherData.minTemp}）</p>
                  <p className="text-xs text-[#F3ECD8]/90 italic leading-relaxed border-t border-[#BB8632]/30 pt-3">「{weatherData.comment} {masterName || '主'}様」</p>
                </div>
              ) : null}
            </div>
          </div>
        )}

        {/* 🏰 ヘッダー＆時計エリア（上部） */}
        <div onClick={(e) => e.stopPropagation()} className="relative z-10 w-full max-w-md text-center pt-7 flex flex-col items-center cursor-default">
          <p className="text-[9px] tracking-[0.3em] text-[#BB8632] mb-0.5">THE BUTLER'S MANOR</p>
          <h1 className="text-xl sm:text-2xl font-bold tracking-widest text-[#F3ECD8] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] mb-1.5">
            {masterName ? `${masterName}様の邸宅` : '主の邸宅'}
          </h1>

          <BaroqueFrame
            className="w-[216px] backdrop-blur-md"
            innerClassName="py-2 px-4 flex flex-col items-center justify-center gap-0.5"
            bgStyle={{ backgroundColor: 'rgba(43, 12, 18, 0.82)' }}
            cornerSize={18}
          >
            <p className="text-[10px] tracking-wider text-[#BB8632] font-bold">{dateString || '----年--月--日（-）'}</p>
            {clockMode === 'analog' && nowDate ? (
              <AnalogClock now={nowDate} />
            ) : (
              <p className="gothic-clock-time text-lg sm:text-xl font-bold text-[#F3ECD8] drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">{timeString || '00:00:00'}</p>
            )}
          </BaroqueFrame>

          <div className="flex items-center gap-2 mt-2">
            <div className="px-3 py-0.5 rounded-full border border-[#BB8632]/70 bg-[#561B24]/85 shadow-md flex items-center gap-2.5">
              <span className="text-[11px] text-[#F3ECD8]">暖炉の火</span>
              <button type="button" onClick={toggleFireSound} className={`relative inline-flex h-3.5 w-7 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isPlayingFire ? 'bg-[#BB8632]' : 'bg-[#310F14]'}`} role="switch" aria-checked={isPlayingFire}>
                <span className={`pointer-events-none inline-block h-2.5 w-2.5 transform rounded-full bg-[#F3ECD8] shadow transition duration-200 ease-in-out ${isPlayingFire ? 'translate-x-3.5' : 'translate-x-0'}`} />
              </button>
            </div>
          </div>

          {isPlayingRecord && (
            <div className="w-full max-w-xs mt-1.5 px-3 py-1 rounded border border-[#BB8632] flex items-center justify-between text-xs text-[#F3ECD8] shadow-lg" style={{ backgroundColor: 'rgba(59, 18, 24, 0.92)' }}>
              <span>🎵 再生中: {currentTrack} (Loop)</span>
              <button onClick={handleStopRecord} className="text-[#BB8632] hover:underline cursor-pointer text-xs font-bold">停止</button>
            </div>
          )}

          {embeddedMedia && (
            <div className="w-full max-w-xs mt-2 rounded-lg border border-[#BB8632] overflow-hidden shadow-xl" style={{ backgroundColor: 'rgba(43, 12, 18, 0.94)' }}>
              <div className="px-3 py-1 flex items-center justify-between border-b border-[#BB8632]/40 text-[11px]">
                <span className="text-[#BB8632] font-bold truncate max-w-[180px]">🎵 {embeddedMedia.title}</span>
                <button onClick={handleStopRecord} className="text-[#F3ECD8] hover:text-[#BB8632] cursor-pointer font-bold shrink-0">閉じる ✖</button>
              </div>
              <iframe
                src={embeddedMedia.embedUrl}
                title={embeddedMedia.title}
                width="100%"
                height={embeddedMedia.type === 'spotify' ? '80' : '140'}
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                className="border-0 block"
              />
              {embeddedMedia.externalUrl && (
                <div className="px-3 py-1 bg-[#1D070B] border-t border-[#BB8632]/30 flex justify-between items-center text-[10px]">
                  <span className="text-[#F3ECD8]/65">
                    {embeddedMedia.type === 'spotify' ? '※埋め込みは試聴用です' : '別画面で開く場合'}
                  </span>
                  <a
                    href={embeddedMedia.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#BB8632] font-bold hover:underline"
                  >
                    {embeddedMedia.type === 'spotify' ? 'Spotifyでフル再生 ↗' : 'YouTubeで開く ↗'}
                  </a>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 🌹 会話エリア（中央付近：挨拶は5秒でフワッと消え、何もない空間のタップで会話が開く） */}
        <div className="relative z-10 w-full max-w-sm sm:max-w-md my-auto py-2 flex flex-col items-center justify-center px-1">
          {isGreetingMounted && !isChatActive && (
            <div
              className={`w-full greeting-fade pointer-events-none ${
                isGreetingVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 -translate-y-2 scale-95'
              }`}
            >
              <BaroqueFrame
                className="w-full backdrop-blur-md"
                innerClassName="px-5 py-3.5 text-center"
                bgStyle={{ backgroundColor: 'rgba(25, 8, 12, 0.86)' }}
                cornerSize={20}
              >
                <p className="text-[10px] font-semibold mb-1 tracking-widest text-[#BB8632]">執事よりのご挨拶</p>
                <p className="text-sm leading-relaxed italic font-light text-[#F3ECD8] drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">{getButlerGreeting()}</p>
              </BaroqueFrame>
            </div>
          )}

          {isChatActive && (
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full smooth-fade cursor-default ${
                isChatVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'
              }`}
            >
              <BaroqueFrame
                className="w-full backdrop-blur-md"
                innerClassName="px-5 py-3.5 flex flex-col gap-2.5"
                bgStyle={{ backgroundColor: 'rgba(25, 8, 12, 0.9)' }}
                cornerSize={20}
              >
                <div className="border-b border-[#BB8632]/35 pb-1 flex justify-between items-center">
                  <span className="text-[10px] font-semibold tracking-widest text-[#BB8632]">執事との対話</span>
                  <button
                    type="button"
                    onClick={handleEmptySpaceTap}
                    className="text-[10px] text-[#F3ECD8]/65 hover:text-[#BB8632] cursor-pointer"
                  >
                    閉じる ✖
                  </button>
                </div>

                <div className={`pop-up-bubble py-0.5 px-1 flex items-center justify-center transition-opacity duration-200 ${isPopAnim ? 'opacity-100' : 'opacity-0'}`}>
                  <p className="text-sm leading-relaxed italic font-light text-[#F3ECD8] text-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                    {currentSpeech}
                  </p>
                </div>

                <form onSubmit={handleUserSubmit} className="flex gap-2 pt-1.5 border-t border-[#BB8632]/35">
                  <input
                    type="text"
                    value={userInputValue}
                    onChange={(e) => setUserInputValue(e.target.value)}
                    placeholder="例: ただいま！お風呂に行ってくるね"
                    className="flex-1 w-0 min-w-0 px-3 py-1.5 rounded bg-[#2B0C12]/90 border border-[#BB8632]/55 text-xs text-[#F3ECD8] placeholder-[#F3ECD8]/40 outline-none focus:border-[#BB8632]"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 shrink-0 rounded bg-[#BB8632] text-[#2B0C12] font-bold text-xs hover:bg-[#D49E4B] transition shadow-lg cursor-pointer"
                  >
                    送信
                  </button>
                </form>
              </BaroqueFrame>
            </div>
          )}
        </div>

        {/* 🏛️ 下部ドック（スマホ画面の下の方に配置） */}
        <div onClick={(e) => e.stopPropagation()} className="relative z-10 w-full max-w-md pb-1 flex flex-col gap-2 cursor-default">
          <div className="flex gap-2">
            <button onClick={handleOpenWeatherModal} className="gothic-weather-btn flex-1 py-2 px-3 rounded flex items-center justify-center gap-1.5 text-xs cursor-pointer">
              <span>🌤️ 天気</span>
            </button>
            <button onClick={() => setIsRecordModalOpen(true)} className="gothic-weather-btn flex-1 py-2 px-3 rounded flex items-center justify-center gap-1.5 text-xs cursor-pointer">
              <span>🎵 レコード</span>
            </button>
          </div>

          <BaroqueFrame
            className="w-full backdrop-blur-md"
            innerClassName="px-4 py-3 flex items-center justify-around gap-2"
            bgStyle={{ backgroundColor: 'rgba(59, 18, 24, 0.92)' }}
            cornerSize={20}
          >
            <a href="/timer" onClick={(e) => handleNavigate(e, '/timer')} className="flex flex-col items-center group cursor-pointer">
              <div className="gothic-dock-item w-11 h-11 sm:w-12 sm:h-12 rounded-full overflow-hidden border-2 flex items-center justify-center bg-[#2B0C12]" style={{ borderColor: '#BB8632' }}>
                <img src="/icon-timer.jpg" alt="書斎" className="w-full h-full object-cover" />
              </div>
              <span className="text-[10px] mt-1 text-[#F3ECD8] group-hover:text-[#BB8632] transition">書斎</span>
            </a>

            <a href="/alarm" onClick={(e) => handleNavigate(e, '/alarm')} className="flex flex-col items-center group cursor-pointer">
              <div className="gothic-dock-item w-11 h-11 sm:w-12 sm:h-12 rounded-full overflow-hidden border-2 flex items-center justify-center bg-[#2B0C12]" style={{ borderColor: '#BB8632' }}>
                <img src="/icon-alarm.jpg" alt="アラーム" className="w-full h-full object-cover" />
              </div>
              <span className="text-[10px] mt-1 text-[#F3ECD8] group-hover:text-[#BB8632] transition">アラーム</span>
            </a>

            <a href="/journal" onClick={(e) => handleNavigate(e, '/journal')} className="flex flex-col items-center group cursor-pointer">
              <div className="gothic-dock-item w-11 h-11 sm:w-12 sm:h-12 rounded-full overflow-hidden border-2 flex items-center justify-center bg-[#2B0C12]" style={{ borderColor: '#BB8632' }}>
                <img src="/icon-journal.jpg" alt="日記帳" className="w-full h-full object-cover" />
              </div>
              <span className="text-[10px] mt-1 text-[#F3ECD8] group-hover:text-[#BB8632] transition">日記帳</span>
            </a>

            <a href="/calendar" onClick={(e) => handleNavigate(e, '/calendar')} className="flex flex-col items-center group cursor-pointer">
              <div className="gothic-dock-item w-11 h-11 sm:w-12 sm:h-12 rounded-full overflow-hidden border-2 flex items-center justify-center bg-[#2B0C12]" style={{ borderColor: '#BB8632' }}>
                <img src="/icon-calendar.jpg" alt="予定帳" className="w-full h-full object-cover" />
              </div>
              <span className="text-[10px] mt-1 text-[#F3ECD8] group-hover:text-[#BB8632] transition">予定帳</span>
            </a>
          </BaroqueFrame>
        </div>

        {isPeerageModalOpen && (
          <div onClick={(e) => e.stopPropagation()} className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 cursor-default">
            <div className="bg-[#1B1B1E] border border-[#BB8632] rounded-2xl w-full max-w-md p-6 shadow-2xl text-[#F3ECD8] relative max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b border-[#BB8632]/30 pb-3 mb-4">
                <h2 className="text-lg font-bold text-[#F3ECD8] flex items-center gap-2"><span>👑</span> 爵位一覧と昇格の軌跡</h2>
                <button onClick={() => setIsPeerageModalOpen(false)} className="text-[#BB8632] hover:text-[#F3ECD8] text-sm font-bold px-2 py-1 cursor-pointer">閉じる ✕</button>
              </div>

              <div className="mb-5 p-3 rounded-xl bg-[#2B0C12]/60 border border-[#BB8632]/40 text-center">
                <p className="text-xs text-[#BB8632] tracking-wider mb-1">現在の累計時間（書斎連動）</p>
                <p className="text-xl font-bold text-[#F3ECD8]">{totalHours.toFixed(1)} 時間</p>
                <p className="text-xs text-[#F3ECD8]/80 mt-1">現在の称号：<span className="text-[#BB8632] font-bold">{isFemalePeerage ? currentRank.nameFemale : currentRank.nameMale} ({isFemalePeerage ? currentRank.engFemale : currentRank.engMale})</span></p>
                {nextRank ? (
                  <p className="text-[11px] text-[#F3ECD8]/70 mt-1">次の「{isFemalePeerage ? nextRank.nameFemale : nextRank.nameMale}」まであと <span className="text-[#BB8632] font-bold">{hoursUntilNext.toFixed(1)}時間</span></p>
                ) : (
                  <p className="text-[11px] text-[#BB8632] font-bold mt-1">✨ すべての爵位を極められました！お見事でございます。</p>
                )}
              </div>

              <div className="space-y-3">
                {PEERAGE_RANKS.map((rank) => {
                  const isCurrent = currentRank.id === rank.id;
                  const isAchieved = totalHours >= rank.hoursRequired || purchasedPeerages.includes(rank.id);
                  const rankName = isFemalePeerage ? rank.nameFemale : rank.nameMale;
                  const rankEng = isFemalePeerage ? rank.engFemale : rank.engMale;

                  return (
                    <div key={rank.id} className={`p-3 rounded-xl border transition-all flex items-center justify-between ${isCurrent ? 'bg-[#3B1218] border-[#BB8632] shadow-md ring-1 ring-[#BB8632]' : isAchieved ? 'bg-[#1E1E22] border-[#BB8632]/40 opacity-90' : 'bg-[#151518] border-white/10 opacity-50'}`}>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-base text-[#F3ECD8]">{rankName}</span>
                          <span className="text-xs text-[#BB8632]">({rankEng})</span>
                          {isCurrent && (<span className="text-[10px] bg-[#BB8632] text-[#121214] px-1.5 py-0.5 rounded font-bold">現在の位</span>)}
                        </div>
                        <p className="text-xs text-[#F3ECD8]/60 mt-0.5">必要時間: {rank.hoursRequired}時間以上</p>
                      </div>
                      <div>
                        {isAchieved && !isCurrent && (<span className="text-xs text-[#BB8632] font-bold">✓ 達成済</span>)}
                        {!isAchieved && (<span className="text-xs text-[#F3ECD8]/40">未達成</span>)}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end mt-6">
                <button onClick={() => setIsPeerageModalOpen(false)} className="px-4 py-2 bg-[#2B0C12] text-[#F3ECD8] border border-[#BB8632]/50 rounded-lg text-xs hover:bg-[#3B1218] transition-all cursor-pointer">閉じる</button>
              </div>
            </div>
          </div>
        )}

        {/* 🎵 レコードモーダル（蓄音機 / YouTube / Spotify 画面内再生対応） */}
        {isRecordModalOpen && (
          <div onClick={(e) => e.stopPropagation()} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md cursor-default">
            <div className="w-full max-w-md rounded-2xl p-6 shadow-2xl border relative text-[#F3ECD8] max-h-[90vh] overflow-y-auto" style={{ backgroundColor: 'rgba(59, 18, 24, 0.96)', borderColor: '#BB8632' }}>
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#BB8632]/40">
                <h2 className="text-lg font-bold text-[#F3ECD8]">「どのレコードを流しますか」</h2>
                <button onClick={() => setIsRecordModalOpen(false)} className="text-xs text-[#BB8632] hover:underline cursor-pointer">閉じる ✖</button>
              </div>

              <div className="flex gap-1.5 mb-4">
                <button
                  type="button"
                  onClick={() => setRecordTab('local')}
                  className={`flex-1 py-1.5 rounded text-xs font-bold border transition cursor-pointer ${
                    recordTab === 'local'
                      ? 'bg-[#BB8632] text-[#2B0C12] border-[#BB8632]'
                      : 'bg-[#2B0C12] text-[#F3ECD8] border-[#BB8632]/40 hover:border-[#BB8632]'
                  }`}
                >
                  蓄音機
                </button>
                <button
                  type="button"
                  onClick={() => setRecordTab('youtube')}
                  className={`flex-1 py-1.5 rounded text-xs font-bold border transition cursor-pointer ${
                    recordTab === 'youtube'
                      ? 'bg-[#BB8632] text-[#2B0C12] border-[#BB8632]'
                      : 'bg-[#2B0C12] text-[#F3ECD8] border-[#BB8632]/40 hover:border-[#BB8632]'
                  }`}
                >
                  YouTube
                </button>
                <button
                  type="button"
                  onClick={() => setRecordTab('spotify')}
                  className={`flex-1 py-1.5 rounded text-xs font-bold border transition cursor-pointer ${
                    recordTab === 'spotify'
                      ? 'bg-[#BB8632] text-[#2B0C12] border-[#BB8632]'
                      : 'bg-[#2B0C12] text-[#F3ECD8] border-[#BB8632]/40 hover:border-[#BB8632]'
                  }`}
                >
                  Spotify
                </button>
              </div>

              {recordTab === 'local' && (
                <div className="space-y-3 my-2">
                  <button onClick={() => handlePlayRecord('Café Jazz', '/cafe-jazz.m4a')} className="w-full flex items-center justify-between p-3 rounded-xl bg-[#2B0C12] border border-[#BB8632]/40 hover:border-[#BB8632] transition text-left group cursor-pointer">
                    <div>
                      <p className="font-semibold text-[#F3ECD8] group-hover:text-[#BB8632]">Café Jazz</p>
                      <p className="text-[10px] text-[#F3ECD8]/70">優雅で心地よいジャズの音源</p>
                    </div>
                    <span className="text-[#BB8632] text-xs font-bold">▶ 再生</span>
                  </button>
                </div>
              )}

              {recordTab === 'youtube' && (
                <div className="space-y-3 my-2">
                  <form onSubmit={handlePlayEmbeddedMedia} className="flex flex-col gap-2">
                    <label className="text-[11px] text-[#BB8632] font-bold">YouTubeの動画・再生リストURL</label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={mediaUrlInput}
                        onChange={(e) => setMediaUrlInput(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="flex-1 min-w-0 px-3 py-2 rounded bg-[#2B0C12] border border-[#BB8632]/55 text-xs text-[#F3ECD8] placeholder-[#F3ECD8]/40 outline-none focus:border-[#BB8632]"
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-2 shrink-0 rounded bg-[#BB8632] text-[#2B0C12] font-bold text-xs hover:bg-[#D49E4B] transition cursor-pointer"
                      >
                        再生
                      </button>
                    </div>
                  </form>

                  <div className="pt-2 border-t border-[#BB8632]/25 space-y-2">
                    <p className="text-[10px] text-[#BB8632] font-bold">{seasonalBGM.seasonLabel}</p>
                    {seasonalBGM.youtubeList.map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handlePlayPresetMedia(item)}
                        className="w-full flex items-center justify-between p-2.5 rounded-lg bg-[#2B0C12] border border-[#BB8632]/40 hover:border-[#BB8632] text-left transition cursor-pointer gap-2"
                      >
                        <span className="text-xs text-[#F3ECD8] truncate">{item.title}</span>
                        <span className="text-[#BB8632] text-xs font-bold shrink-0">▶ 再生</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {recordTab === 'spotify' && (
                <div className="space-y-3 my-2">
                  <form onSubmit={handlePlayEmbeddedMedia} className="flex flex-col gap-2">
                    <label className="text-[11px] text-[#BB8632] font-bold">Spotifyの曲・プレイリストURL</label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={mediaUrlInput}
                        onChange={(e) => setMediaUrlInput(e.target.value)}
                        placeholder="https://open.spotify.com/playlist/..."
                        className="flex-1 min-w-0 px-3 py-2 rounded bg-[#2B0C12] border border-[#BB8632]/55 text-xs text-[#F3ECD8] placeholder-[#F3ECD8]/40 outline-none focus:border-[#BB8632]"
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-2 shrink-0 rounded bg-[#BB8632] text-[#2B0C12] font-bold text-xs hover:bg-[#D49E4B] transition cursor-pointer"
                      >
                        再生
                      </button>
                    </div>
                  </form>

                  <div className="pt-2 border-t border-[#BB8632]/25 space-y-2">
                    <p className="text-[10px] text-[#BB8632] font-bold">{seasonalBGM.seasonLabel}</p>
                    {seasonalBGM.spotifyList.map((item, idx) => (
                      <div key={idx} className="rounded-lg bg-[#2B0C12] border border-[#BB8632]/40 p-2.5 flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-[#F3ECD8] truncate">{item.title}</span>
                          <button
                            type="button"
                            onClick={() => handlePlayPresetMedia(item)}
                            className="text-[#BB8632] text-xs font-bold shrink-0 hover:underline cursor-pointer"
                          >
                            ▶ 試聴
                          </button>
                        </div>
                        {item.externalUrl && (
                          <a
                            href={item.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] text-[#BB8632]/85 hover:text-[#BB8632] hover:underline self-end"
                          >
                            Spotifyアプリ / Webでフル再生する ↗
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {embeddedMedia && (
                <div className="mt-4 rounded-xl overflow-hidden border border-[#BB8632]/60 bg-[#2B0C12]">
                  <iframe
                    src={embeddedMedia.embedUrl}
                    title={embeddedMedia.title}
                    width="100%"
                    height={embeddedMedia.type === 'spotify' ? '152' : '180'}
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    className="border-0 block"
                  />
                  {embeddedMedia.externalUrl && (
                    <div className="px-3 py-1.5 bg-[#1A070B] border-t border-[#BB8632]/30 flex justify-between items-center text-[11px]">
                      <span className="text-[#F3ECD8]/70">
                        {embeddedMedia.type === 'spotify'
                          ? '※画面内埋め込みは30秒試聴のみとなります'
                          : '動画が見られない場合はこちらから'}
                      </span>
                      <a
                        href={embeddedMedia.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#BB8632] font-bold hover:underline shrink-0"
                      >
                        {embeddedMedia.type === 'spotify' ? 'フル尺で聴く ↗' : 'YouTubeで開く ↗'}
                      </a>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-between items-center mt-6">
                {(isPlayingRecord || embeddedMedia) ? (
                  <button onClick={handleStopRecord} className="px-3 py-2 bg-[#561B24] text-[#F3ECD8] border border-[#BB8632]/50 rounded-lg text-xs hover:bg-[#6B212B] transition cursor-pointer">再生停止</button>
                ) : <div />}
                <button onClick={() => setIsRecordModalOpen(false)} className="px-4 py-2 bg-[#2B0C12] text-[#F3ECD8] border border-[#BB8632]/50 rounded-lg text-xs hover:bg-[#3B1218] transition cursor-pointer">閉じる</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}