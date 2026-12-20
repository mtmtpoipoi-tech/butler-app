'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';

type TimerMode = 'pomodoro25' | 'custom';
type EntryChoice = 'pending' | 'library' | 'standard';

interface ModeConfig {
  name: string;
  workSeconds: number;
  breakSeconds: number | null;
}

const POMODORO_CONFIG: ModeConfig = {
  name: 'ポモドーロ (25分/5分)',
  workSeconds: 25 * 60,
  breakSeconds: 5 * 60,
};

const BGM_LIST = [
  { id: 'yukidoke', name: 'Ⅰ. 雪解けの頃', file: '/yukidoke.mp4' },
  { id: 'cafejazz', name: 'Ⅱ. カフェジャズ', file: '/cafe-jazz.m4a' },
  { id: 'nyarupaka', name: 'Ⅲ. 深い夜に浮かぶLoop', file: '/nyarupaka.wav' },
  { id: 'departure', name: 'Ⅳ. Departure', file: '/Departure_7651.mp3' },
];

const ACTIVITY_LIST = ['勉強', '仕事', '作業', '読書'];
const WORK_MINUTE_OPTIONS = Array.from({ length: 181 }, (_, i) => i); // 0〜180分
const ITEM_HEIGHT = 32; // ピッカー1行の高さ(px)
const FIRST_LIBRARY_BG = '/first-library.jpg';

interface TodoItem {
  category: string;
  content: string;
  ok: boolean;
}

export default function TimerPage() {
  const router = useRouter();
  const [entryChoice, setEntryChoice] = useState<EntryChoice>('pending');
  const [currentMode, setCurrentMode] = useState<TimerMode>('pomodoro25');
  const [customWorkMinutes, setCustomWorkMinutes] = useState<number>(0);
  const [lastWorkMinutes, setLastWorkMinutes] = useState<number>(0);

  const [isBreak, setIsBreak] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<number>(POMODORO_CONFIG.workSeconds);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [selectedActivity, setSelectedActivity] = useState<string>('勉強');

  // タイマー中のHUD構造用ステート
  const [isHudVisible, setIsHudVisible] = useState<boolean>(true);
  const [isBgmDrawerOpen, setIsBgmDrawerOpen] = useState<boolean>(false);
  const [isVolumeSliderOpen, setIsVolumeSliderOpen] = useState<boolean>(false);
  const [isActivityMenuOpen, setIsActivityMenuOpen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.8);
  const [hudOffset, setHudOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [slideProgress, setSlideProgress] = useState<number>(0);

  const [dateTimeStr, setDateTimeStr] = useState<string>('');
  const [shortClockStr, setShortClockStr] = useState<string>('');
  const [isMounted, setIsMounted] = useState<boolean>(false);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);
  const [isFadingToBlack, setIsFadingToBlack] = useState<boolean>(false);

  const [selectedBgm, setSelectedBgm] = useState<string>(BGM_LIST[0].file);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState<boolean>(false);

  const [viewDateStr, setViewDateStr] = useState<string>('');

  const [allActivitySeconds, setAllActivitySeconds] = useState<Record<string, Record<string, number>>>({});
  const [allActivityLogs, setAllActivityLogs] = useState<Record<string, Record<string, Record<string, number>>>>({});
  const [allMemos, setAllMemos] = useState<Record<string, string>>({});
  const [allImpressions, setAllImpressions] = useState<Record<string, string>>({});
  const [allRatings, setAllRatings] = useState<Record<string, number>>({});
  const [allTodos, setAllTodos] = useState<Record<string, TodoItem[]>>({});

  const [newCategory, setNewCategory] = useState<string>('');
  const [newContent, setNewContent] = useState<string>('');

  // 手入力・スクショ貼付による集中時間加算用の状態
  const [manualActivity, setManualActivity] = useState<string>('勉強');
  const [manualMinutes, setManualMinutes] = useState<string>('30');
  const [manualSeconds, setManualSeconds] = useState<string>('0');
  const [manualHourSlot, setManualHourSlot] = useState<string>('20:00');
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [screenshotName, setScreenshotName] = useState<string>('');

  const hours = [
    '5:00', '6:00', '7:00', '8:00', '9:00', '10:00', '11:00', '12:00',
    '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00',
    '21:00', '22:00', '23:00', '24:00', '1:00', '2:00', '3:00', '4:00'
  ];

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const prevBgmRef = useRef<string>(BGM_LIST[0].file);
  const wakeLockRef = useRef<any>(null);
  const pickerRef = useRef<HTMLDivElement | null>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isProgrammaticScrollRef = useRef<boolean>(false);

  const dragStateRef = useRef<{ active: boolean; startX: number; startY: number; originX: number; originY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  const slideTrackRef = useRef<HTMLDivElement | null>(null);
  const isSlidingRef = useRef<boolean>(false);

  const getTodayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const getActiveWorkSeconds = (mode = currentMode, workMin = customWorkMinutes) => {
    if (mode === 'custom') return Math.max(0, workMin) * 60;
    return POMODORO_CONFIG.workSeconds;
  };

  const getActiveBreakSeconds = (mode = currentMode): number | null => {
    if (mode === 'custom') return null;
    return POMODORO_CONFIG.breakSeconds;
  };

  const getActiveModeTitle = () => {
    if (currentMode === 'custom') {
      return `自由時間設定 (${customWorkMinutes}分)`;
    }
    return POMODORO_CONFIG.name;
  };

  const getActiveBackgroundImage = () => {
    if (entryChoice === 'library') {
      return FIRST_LIBRARY_BG;
    }
    return isRunning ? '/window-forest.jpg' : '/485142.jpg';
  };

  const switchEntryChoiceWithFade = (nextChoice: EntryChoice) => {
    setIsFadingToBlack(true);
    setTimeout(() => {
      setEntryChoice(nextChoice);
      setIsFadingToBlack(false);
    }, 320);
  };

  const applyAudioSettings = useCallback((audio: HTMLAudioElement, vol: number, muted: boolean) => {
    const clampedVol = Math.min(1, Math.max(0, vol));
    audio.volume = clampedVol;
    audio.muted = muted || clampedVol === 0;
  }, []);

  // 指定した分（0〜180）をピッカー中央へスクロールする
  const scrollToMinute = useCallback((minute: number, smooth = true) => {
    const el = pickerRef.current;
    if (!el) return;
    const index = Math.max(0, Math.min(WORK_MINUTE_OPTIONS.length - 1, minute));
    isProgrammaticScrollRef.current = true;
    el.scrollTo({
      top: index * ITEM_HEIGHT,
      behavior: smooth ? 'smooth' : 'auto',
    });
    setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, smooth ? 300 : 50);
  }, []);

  // スクロール位置から中央にある分を計算して選択状態にする
  const handlePickerScroll = () => {
    const el = pickerRef.current;
    if (!el || isProgrammaticScrollRef.current) return;

    const rawIndex = Math.round(el.scrollTop / ITEM_HEIGHT);
    const clampedIndex = Math.max(0, Math.min(WORK_MINUTE_OPTIONS.length - 1, rawIndex));
    const pickedMinute = WORK_MINUTE_OPTIONS[clampedIndex];

    if (pickedMinute !== customWorkMinutes) {
      setCustomWorkMinutes(pickedMinute);
    }
    if (currentMode !== 'custom') {
      setCurrentMode('custom');
    }

    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    scrollTimeoutRef.current = setTimeout(() => {
      if (!pickerRef.current) return;
      const targetTop = clampedIndex * ITEM_HEIGHT;
      if (Math.abs(pickerRef.current.scrollTop - targetTop) > 1) {
        isProgrammaticScrollRef.current = true;
        pickerRef.current.scrollTo({ top: targetTop, behavior: 'smooth' });
        setTimeout(() => {
          isProgrammaticScrollRef.current = false;
        }, 250);
      }
    }, 120);
  };

  useEffect(() => {
    if (isMounted && entryChoice !== 'pending' && !isRunning) {
      scrollToMinute(customWorkMinutes, false);
    }
  }, [isMounted, entryChoice, isRunning, scrollToMinute]);

  useEffect(() => {
    setIsMounted(true);
    const today = getTodayStr();
    setViewDateStr(today);

    try {
      const loadSafe = (key: string) => {
        const val = localStorage.getItem(key);
        return val ? JSON.parse(val) : {};
      };

      setAllActivitySeconds(loadSafe('butler_all_activity_seconds'));
      setAllActivityLogs(loadSafe('butler_all_activity_detail_logs'));
      setAllMemos(loadSafe('butler_all_schedule_memos'));
      setAllImpressions(loadSafe('butler_all_schedule_impressions'));
      setAllRatings(loadSafe('butler_all_schedule_ratings'));
      setAllTodos(loadSafe('butler_all_schedule_todos'));
    } catch (e) {
      console.error('データ復元エラー:', e);
    }
  }, []);

  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date();
      const days = ['日', '月', '火', '水', '木', '金', '土'];
      setDateTimeStr(`${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 (${days[now.getDay()]}) ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`);
      const h = now.getHours();
      const ampm = h >= 12 ? 'PM' : 'AM';
      const h12 = String(h % 12 === 0 ? 12 : h % 12).padStart(2, '0');
      const min = String(now.getMinutes()).padStart(2, '0');
      setShortClockStr(`${ampm} ${h12}:${min}`);
    };
    updateDateTime();
    const interval = setInterval(updateDateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleNavigateHome = (e: React.MouseEvent) => {
    e.preventDefault();
    if (audioRef.current) audioRef.current.pause();
    setIsTransitioning(true);
    setTimeout(() => router.push('/'), 400);
  };

  useEffect(() => {
    setIsRunning(false);
    setIsBreak(false);
    setTimeLeft(getActiveWorkSeconds(currentMode, customWorkMinutes));
  }, [currentMode, customWorkMinutes]);

  useEffect(() => {
    const requestWakeLock = async () => {
      if (isRunning && 'wakeLock' in navigator) {
        try {
          wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
        } catch (err) {
          console.log('Wake Lock error:', err);
        }
      }
    };

    if (isRunning) {
      requestWakeLock();
    } else {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    }

    return () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [isRunning]);

  // 音量・ミュートのみを同期（再生位置はリセットしない）
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    applyAudioSettings(audio, volume, isMuted);
  }, [volume, isMuted, applyAudioSettings]);

  // 再生開始/停止・曲変更時の制御
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const bgmChanged = prevBgmRef.current !== selectedBgm;
    prevBgmRef.current = selectedBgm;

    if (!isRunning) {
      audio.pause();
      return;
    }

    const tryPlay = () => {
      applyAudioSettings(audio, volume, isMuted);
      audio.play().catch((err) => {
        console.log('Audio play error:', err);
      });
    };

    if (bgmChanged) {
      audio.currentTime = 0;
      audio.load();
    }

    if (audio.readyState >= 2) {
      tryPlay();
    } else {
      const onCanPlay = () => {
        tryPlay();
      };
      audio.addEventListener('canplay', onCanPlay, { once: true });
      return () => {
        audio.removeEventListener('canplay', onCanPlay);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, selectedBgm, applyAudioSettings]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isRunning && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });

        if (!isBreak) {
          const curTodayStr = getTodayStr();
          const curLife = Number(localStorage.getItem('butler_lifetime_seconds') || '0');
          localStorage.setItem('butler_lifetime_seconds', String(curLife + 1));

          setAllActivitySeconds((prev) => {
            const dayObj = prev[curTodayStr] || {};
            const nextDay = { ...dayObj, [selectedActivity]: (Number(dayObj[selectedActivity]) || 0) + 1 };
            const nextAll = { ...prev, [curTodayStr]: nextDay };
            localStorage.setItem('butler_all_activity_seconds', JSON.stringify(nextAll));
            return nextAll;
          });

          const hourKey = `${new Date().getHours()}:00`;
          setAllActivityLogs((prev) => {
            const dayLogs = prev[curTodayStr] || {};
            const hLog = dayLogs[hourKey] || {};
            const nextHLog = { ...hLog, [selectedActivity]: (Number(hLog[selectedActivity]) || 0) + 1 };
            const nextDayLogs = { ...dayLogs, [hourKey]: nextHLog };
            const nextAllLogs = { ...prev, [curTodayStr]: nextDayLogs };
            localStorage.setItem('butler_all_activity_detail_logs', JSON.stringify(nextAllLogs));
            return nextAllLogs;
          });
        }
      }, 1000);
    } else if (timeLeft === 0 && isRunning) {
      setIsRunning(false);
      try { new Audio('/dragon-studio-bell-ring-390294.mp3').play().catch(() => {}); } catch (e) {}

      const breakSec = getActiveBreakSeconds(currentMode);
      if (isBreak) {
        setIsBreak(false);
        const restoredMin = currentMode === 'custom' ? lastWorkMinutes : 25;
        if (currentMode === 'custom') setCustomWorkMinutes(restoredMin);
        setTimeLeft(getActiveWorkSeconds(currentMode, restoredMin));
      } else if (breakSec !== null && breakSec > 0) {
        setIsBreak(true);
        setTimeLeft(breakSec);
      } else if (currentMode === 'custom') {
        setCustomWorkMinutes(lastWorkMinutes);
        setTimeLeft(getActiveWorkSeconds('custom', lastWorkMinutes));
      }
    }
    return () => clearInterval(timer);
  }, [isRunning, timeLeft, isBreak, currentMode, customWorkMinutes, lastWorkMinutes, selectedActivity]);

  const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

  const totalSessionSeconds = Math.max(1, isBreak ? (getActiveBreakSeconds(currentMode) || 1) : getActiveWorkSeconds(currentMode, customWorkMinutes));
  const progressRatio = Math.min(1, Math.max(0, (totalSessionSeconds - timeLeft) / totalSessionSeconds));
  const ringRadius = 112;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - progressRatio);
  const ringStrokeColor = '#EAB308';
  const ringGlowFilter = 'drop-shadow(0 0 10px rgba(234, 179, 8, 0.85))';

  const toggleTimer = () => {
    if (!isRunning && !isBreak && currentMode === 'custom') {
      setLastWorkMinutes(customWorkMinutes);
    }
    setIsFadingToBlack(true);
    setTimeout(() => {
      setIsRunning((prev) => !prev);
      setSlideProgress(0);
      setIsActivityMenuOpen(false);
      setIsVolumeSliderOpen(false);
      setIsFadingToBlack(false);
    }, 300);
  };

  const handleReset = () => {
    const nextWorkMinutes = currentMode === 'custom' && !isBreak ? customWorkMinutes : lastWorkMinutes;
    if (currentMode === 'custom' && !isBreak) {
      setLastWorkMinutes(customWorkMinutes);
    }
    setIsFadingToBlack(true);
    setTimeout(() => {
      setIsRunning(false);
      setIsBreak(false);
      setSlideProgress(0);
      setHudOffset({ x: 0, y: 0 });
      setIsBgmDrawerOpen(false);
      setIsVolumeSliderOpen(false);
      setIsActivityMenuOpen(false);
      if (currentMode === 'custom') {
        setCustomWorkMinutes(nextWorkMinutes);
      }
      setTimeLeft(getActiveWorkSeconds(currentMode, nextWorkMinutes));
      setIsFadingToBlack(false);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    }, 350);
  };

  // 中央HUDのドラッグ移動
  const handleHudPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: hudOffset.x,
      originY: hudOffset.y,
    };
  };

  const handleHudPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    setHudOffset({
      x: Math.max(-120, Math.min(120, dragStateRef.current.originX + dx)),
      y: Math.max(-140, Math.min(140, dragStateRef.current.originY + dy)),
    });
  };

  const handleHudPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
  };

  // 下部「スライドしてセッション終了」（約2/3幅・左丸ノブあり・矢印なし）
  const updateSlideFromClientX = (clientX: number) => {
    const track = slideTrackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const knobSize = 36;
    const maxTravel = Math.max(1, rect.width - knobSize - 8);
    const progress = Math.min(1, Math.max(0, (clientX - rect.left - 4 - knobSize / 2) / maxTravel));
    setSlideProgress(progress);
    if (progress >= 0.88) {
      isSlidingRef.current = false;
      handleReset();
    }
  };

  const handleSlidePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isSlidingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSlideFromClientX(e.clientX);
  };

  const handleSlidePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSlidingRef.current) return;
    updateSlideFromClientX(e.clientX);
  };

  const handleSlidePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSlidingRef.current) return;
    isSlidingRef.current = false;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
    if (slideProgress < 0.88) {
      setSlideProgress(0);
    }
  };

  const renderTodaySummary = () => {
    const curTodayStr = getTodayStr();
    const obj = allActivitySeconds[curTodayStr] || {};
    const entries = Object.entries(obj).filter(([_, s]) => (Number(s) || 0) > 0);
    if (entries.length === 0) return '0分 (0秒)';
    return entries.map(([act, s]) => {
      const totalSec = Number(s) || 0;
      const m = Math.floor(totalSec / 60);
      const sec = totalSec % 60;
      return `${act} ${m}分(${sec}秒)`;
    }).join(' ');
  };

  const handleShiftDate = (daysOffset: number) => {
    if (!viewDateStr) return;
    const parts = viewDateStr.split('-').map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    d.setDate(d.getDate() + daysOffset);
    setViewDateStr(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
  };

  const handleResetToToday = () => {
    setViewDateStr(getTodayStr());
  };

  const handleExportData = () => {
    try {
      const backupData = {
        seconds: localStorage.getItem('butler_all_activity_seconds'),
        logs: localStorage.getItem('butler_all_activity_detail_logs'),
        memos: localStorage.getItem('butler_all_schedule_memos'),
        impressions: localStorage.getItem('butler_all_schedule_impressions'),
        ratings: localStorage.getItem('butler_all_schedule_ratings'),
        todos: localStorage.getItem('butler_all_schedule_todos'),
        lifetime: localStorage.getItem('butler_lifetime_seconds'),
      };
      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `butler_backup_${getTodayStr()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      alert('「主様の尊い記録のバックアップをダウンロードいたしました。これでいつでも安心です。」');
    } catch (e) {
      alert('バックアップの作成に失敗しました。');
    }
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.seconds) localStorage.setItem('butler_all_activity_seconds', data.seconds);
        if (data.logs) localStorage.setItem('butler_all_activity_detail_logs', data.logs);
        if (data.memos) localStorage.setItem('butler_all_schedule_memos', data.memos);
        if (data.impressions) localStorage.setItem('butler_all_schedule_impressions', data.impressions);
        if (data.ratings) localStorage.setItem('butler_all_schedule_ratings', data.ratings);
        if (data.todos) localStorage.setItem('butler_all_schedule_todos', data.todos);
        if (data.lifetime) localStorage.setItem('butler_lifetime_seconds', data.lifetime);

        setAllActivitySeconds(data.seconds ? JSON.parse(data.seconds) : {});
        setAllActivityLogs(data.logs ? JSON.parse(data.logs) : {});
        setAllMemos(data.memos ? JSON.parse(data.memos) : {});
        setAllImpressions(data.impressions ? JSON.parse(data.impressions) : {});
        setAllRatings(data.ratings ? JSON.parse(data.ratings) : {});
        setAllTodos(data.todos ? JSON.parse(data.todos) : {});

        alert('「主様の記録が完璧に復元されました！」');
      } catch (err) {
        alert('ファイルの読み込みに失敗しました。正しいバックアップファイルを選択してください。');
      }
    };
    reader.readAsText(file);
  };

  // スクリーンショット画像ファイルを読み込む
  const handleScreenshotFile = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    setScreenshotName(file.name || 'screenshot.png');
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setScreenshotPreview(ev.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // クリップボード（Ctrl+V / ペースト）からスクリーンショットを貼り付ける
  const handlePasteScreenshot = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          handleScreenshotFile(file);
          break;
        }
      }
    }
  };

  // 手入力／スクショ確認後の時間を対象日（viewDateStr）に加算する
  const handleAddManualTime = (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewDateStr) return;

    const mins = Math.max(0, parseInt(manualMinutes || '0', 10) || 0);
    const secs = Math.max(0, parseInt(manualSeconds || '0', 10) || 0);
    const addedTotalSeconds = mins * 60 + secs;

    if (addedTotalSeconds <= 0) {
      alert('加算する分または秒を1以上入力してください。');
      return;
    }

    const curLife = Number(localStorage.getItem('butler_lifetime_seconds') || '0');
    localStorage.setItem('butler_lifetime_seconds', String(curLife + addedTotalSeconds));

    setAllActivitySeconds((prev) => {
      const dayObj = prev[viewDateStr] || {};
      const nextDay = {
        ...dayObj,
        [manualActivity]: (Number(dayObj[manualActivity]) || 0) + addedTotalSeconds,
      };
      const nextAll = { ...prev, [viewDateStr]: nextDay };
      localStorage.setItem('butler_all_activity_seconds', JSON.stringify(nextAll));
      return nextAll;
    });

    setAllActivityLogs((prev) => {
      const dayLogs = prev[viewDateStr] || {};
      const hLog = dayLogs[manualHourSlot] || {};
      const nextHLog = {
        ...hLog,
        [manualActivity]: (Number(hLog[manualActivity]) || 0) + addedTotalSeconds,
      };
      const nextDayLogs = { ...dayLogs, [manualHourSlot]: nextHLog };
      const nextAllLogs = { ...prev, [viewDateStr]: nextDayLogs };
      localStorage.setItem('butler_all_activity_detail_logs', JSON.stringify(nextAllLogs));
      return nextAllLogs;
    });

    alert(`${viewDateStr} の「${manualActivity}」に ${mins}分(${secs}秒) を加算いたしました。`);
  };

  const updateMemo = (val: string) => {
    if (!viewDateStr) return;
    const next = { ...allMemos, [viewDateStr]: val };
    setAllMemos(next);
    localStorage.setItem('butler_all_schedule_memos', JSON.stringify(next));
  };
  const updateImpression = (val: string) => {
    if (!viewDateStr) return;
    const next = { ...allImpressions, [viewDateStr]: val };
    setAllImpressions(next);
    localStorage.setItem('butler_all_schedule_impressions', JSON.stringify(next));
  };
  const updateRating = (val: number) => {
    if (!viewDateStr) return;
    const next = { ...allRatings, [viewDateStr]: val };
    setAllRatings(next);
    localStorage.setItem('butler_all_schedule_ratings', JSON.stringify(next));
  };
  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewDateStr || !newContent.trim()) return;
    const cur = allTodos[viewDateStr] || [];
    const nextTodos = [...cur, { category: newCategory.trim() || '全般', content: newContent.trim(), ok: false }];
    const nextAll = { ...allTodos, [viewDateStr]: nextTodos };
    setAllTodos(nextAll);
    localStorage.setItem('butler_all_schedule_todos', JSON.stringify(nextAll));
    setNewContent('');
  };
  const toggleTodoOk = (idx: number) => {
    if (!viewDateStr) return;
    const cur = [...(allTodos[viewDateStr] || [])];
    cur[idx].ok = !cur[idx].ok;
    const nextAll = { ...allTodos, [viewDateStr]: cur };
    setAllTodos(nextAll);
    localStorage.setItem('butler_all_schedule_todos', JSON.stringify(nextAll));
  };
  const deleteTodo = (idx: number) => {
    if (!viewDateStr) return;
    const cur = (allTodos[viewDateStr] || []).filter((_, i) => i !== idx);
    const nextAll = { ...allTodos, [viewDateStr]: cur };
    setAllTodos(nextAll);
    localStorage.setItem('butler_all_schedule_todos', JSON.stringify(nextAll));
  };

  const isAudioOff = isMuted || volume === 0;

  return (
    <>
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@400;600;700;800&family=Cinzel:wght@400;600;700&display=swap');
        body, button, select, input, textarea, p, span, h1, div {
          font-family: 'Shippori Mincho', 'Hiragino Mincho ProN', 'Yu Mincho', serif;
        }
        .gothic-btn {
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.6), inset 0 1px 1px rgba(255, 255, 255, 0.3);
          transition: all 0.2s ease-in-out;
        }
        .gothic-btn:hover { filter: brightness(1.15); transform: translateY(-1px); }
        .gothic-btn:active { transform: translateY(1px); }

        /* アラーム風ドラムスクロール */
        .alarm-drum-scroll {
          scroll-snap-type: y mandatory;
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .alarm-drum-scroll::-webkit-scrollbar {
          display: none;
        }
        .alarm-drum-item {
          scroll-snap-align: center;
          height: ${ITEM_HEIGHT}px;
        }
      `}</style>

      <audio
        ref={audioRef}
        src={selectedBgm}
        loop
        preload="auto"
        style={{ display: 'none' }}
      />

      <div
        className="min-h-screen flex flex-col items-center justify-center p-3 sm:p-5 bg-cover bg-center bg-no-repeat relative text-[#F3ECD8]"
        style={{ backgroundImage: `url('${getActiveBackgroundImage()}')` }}
      >
        <div
          className={`absolute inset-0 pointer-events-none transition-all duration-700 ease-in-out ${
            entryChoice === 'pending'
              ? 'bg-black/55 backdrop-blur-[1px]'
              : entryChoice === 'library'
                ? isRunning
                  ? 'bg-black/25'
                  : 'bg-black/45 backdrop-blur-[1px]'
                : isRunning
                  ? 'bg-black/15'
                  : 'bg-black/40 backdrop-blur-[1px]'
          }`}
        />

        <div className={`fixed inset-0 bg-black z-50 pointer-events-none transition-opacity duration-350 ease-in-out ${isFadingToBlack ? 'opacity-100' : 'opacity-0'}`} />
        <div className={`fixed inset-0 bg-black z-50 pointer-events-none transition-opacity duration-400 ${isTransitioning ? 'opacity-100' : 'opacity-0'}`} />

        {entryChoice === 'pending' ? (
          <div className="relative z-10 w-full max-w-sm rounded-3xl p-7 shadow-2xl text-center backdrop-blur-md" style={{ backgroundColor: 'rgba(86, 27, 36, 0.92)', border: '1px solid #BB8632' }}>
            <div className="w-full mb-4 flex justify-start">
              <a
                href="/"
                onClick={handleNavigateHome}
                className="text-[11px] text-[#BB8632] hover:underline flex items-center gap-1 bg-[#3B1218]/90 px-2.5 py-1 rounded-lg border border-[#BB8632]/50 cursor-pointer"
              >
                ← お部屋へ
              </a>
            </div>

            <p className="text-[11px] tracking-widest text-[#BB8632] mb-2 font-bold">FIRST LIBRARY</p>
            <h1 className="text-xl font-bold tracking-wide mb-6">第一図書館に入室しますか</h1>

            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => switchEntryChoiceWithFade('library')}
                className="gothic-btn px-6 py-2 rounded-xl text-sm font-bold tracking-wider cursor-pointer"
                style={{ background: 'linear-gradient(180deg, #A46D37 0%, #8A5A2D 100%)', color: '#F3ECD8', border: '1px solid #BB8632' }}
              >
                はい
              </button>
              <button
                type="button"
                onClick={() => switchEntryChoiceWithFade('standard')}
                className="gothic-btn px-6 py-2 rounded-xl text-sm font-bold tracking-wider cursor-pointer"
                style={{ background: 'linear-gradient(180deg, #3B1218 0%, #2A0C11 100%)', color: '#F3ECD8', border: '1px solid rgba(187, 134, 50, 0.5)' }}
              >
                いいえ
              </button>
            </div>
          </div>
        ) : isRunning ? (
          /* 📱 添付画像風のタイマー中オーバーレイ構造 */
          <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 select-none overflow-hidden">
            {/* 上部バー：左上メニュー、右上操作ピル */}
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(true)}
                title="作業記録"
                className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 border border-white/25 backdrop-blur-md flex items-center justify-center text-base text-[#F3ECD8] cursor-pointer shadow-lg"
              >
                ☰
              </button>

              <div className="flex flex-col items-end gap-1.5 relative">
                <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-black/45 border border-white/20 backdrop-blur-md text-[#F3ECD8] shadow-lg">
                  <button
                    type="button"
                    onClick={() => setIsVolumeSliderOpen((o) => !o)}
                    className="text-xs font-bold hover:text-[#BB8632] cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span>音量</span>
                    <span className={isAudioOff ? 'text-white/60' : 'text-[#BB8632]'}>
                      音：{isAudioOff ? 'OFF' : 'ON'}
                    </span>
                  </button>
                  <span className="text-white/25">|</span>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-xs font-bold hover:text-red-300 cursor-pointer px-0.5"
                    title="セッションリセット"
                  >
                    ✕
                  </button>
                </div>

                {isVolumeSliderOpen && (
                  <div className="w-52 rounded-2xl p-3 bg-black/80 border border-[#BB8632]/60 backdrop-blur-md shadow-2xl flex flex-col gap-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#BB8632] font-bold">
                        音量調節 ({isAudioOff ? 0 : Math.round(volume * 100)}%)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const nextMuted = !isAudioOff;
                          const nextVol = nextMuted ? 0 : volume === 0 ? 0.6 : volume;
                          setIsMuted(nextMuted);
                          if (!nextMuted && volume === 0) setVolume(0.6);
                          if (audioRef.current) {
                            applyAudioSettings(audioRef.current, nextVol, nextMuted);
                          }
                        }}
                        className="text-[#F3ECD8]/85 hover:text-[#BB8632] underline cursor-pointer"
                      >
                        {isAudioOff ? 'ONにする' : 'OFFにする'}
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={isAudioOff ? 0 : volume}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        const nextMuted = v === 0;
                        setVolume(v);
                        setIsMuted(nextMuted);
                        if (audioRef.current) {
                          applyAudioSettings(audioRef.current, v, nextMuted);
                        }
                      }}
                      className="w-full accent-[#EAB308] cursor-pointer"
                    />
                  </div>
                )}

                <div className="flex items-center gap-1.5 pr-1">
                  <span className="text-[11px] tracking-wider text-[#F3ECD8]/80 drop-shadow">
                    {isBreak ? 'Break Session' : getActiveModeTitle()}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsHudVisible((v) => !v)}
                    className="text-xs text-[#F3ECD8]/85 hover:text-white cursor-pointer leading-none"
                    aria-label="HUD表示切替"
                  >
                    {isHudVisible ? '∧' : '∨'}
                  </button>
                </div>
              </div>
            </div>

            {/* 中央：円形プログレスリング＆ドラッグ移動HUD */}
            <div className="flex-1 flex items-center justify-center relative">
              {isHudVisible ? (
                <div
                  onPointerDown={handleHudPointerDown}
                  onPointerMove={handleHudPointerMove}
                  onPointerUp={handleHudPointerUp}
                  onPointerCancel={handleHudPointerUp}
                  style={{ transform: `translate(${hudOffset.x}px, ${hudOffset.y}px)` }}
                  className="relative flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
                >
                  <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-full bg-black/20 backdrop-blur-[3px] border border-white/25 shadow-2xl flex flex-col items-center justify-center px-5 text-center">
                    <svg
                      className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                      viewBox="0 0 256 256"
                      style={{ filter: ringGlowFilter }}
                    >
                      <circle
                        cx="128"
                        cy="128"
                        r={ringRadius}
                        fill="none"
                        stroke="rgba(255,255,255,0.16)"
                        strokeWidth="5"
                      />
                      <circle
                        cx="128"
                        cy="128"
                        r={ringRadius}
                        fill="none"
                        stroke={ringStrokeColor}
                        strokeWidth="5.5"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringDashOffset}
                        className="transition-[stroke-dashoffset] duration-500 ease-linear"
                      />
                    </svg>

                    <span className="text-base text-[#F3ECD8]/80 mb-1" title="ドラッグで移動">✥</span>
                    <div className="text-5xl sm:text-6xl font-extrabold tracking-widest text-[#F3ECD8] tabular-nums">
                      {formatTime(timeLeft)}
                    </div>
                    <p className="text-xs sm:text-sm tracking-widest text-[#F3ECD8]/85 mt-1.5 font-semibold">
                      {shortClockStr || '--:--'}
                    </p>
                    <p className="text-[11px] text-[#F3ECD8]/75 mt-2 leading-snug">
                      {isBreak ? '休憩中 — 上部∨で非表示切替' : `取り組中：${selectedActivity}`}
                    </p>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsHudVisible(true)}
                  className="px-4 py-2 rounded-full bg-black/45 border border-white/25 backdrop-blur-md text-xs tracking-wider text-[#F3ECD8] cursor-pointer"
                >
                  ∨ タイマーを表示
                </button>
              )}
            </div>

            {/* 下部：スライド終了バー（左丸ノブあり・矢印なし）＆左右ミニステータス/BGM */}
            <div className="flex flex-col items-center gap-3 w-full max-w-xl mx-auto">
              <div
                ref={slideTrackRef}
                onPointerDown={handleSlidePointerDown}
                onPointerMove={handleSlidePointerMove}
                onPointerUp={handleSlidePointerUp}
                onPointerCancel={handleSlidePointerUp}
                className="relative w-[213px] h-11 rounded-full bg-black/45 border border-white/25 backdrop-blur-md p-1 flex items-center justify-center touch-none cursor-pointer shadow-xl"
              >
                <div
                  className="absolute left-1 top-1 bottom-1 w-9 rounded-full bg-[#F3ECD8] shadow pointer-events-none transition-transform duration-75"
                  style={{
                    transform: `translateX(${slideProgress * 168}px)`,
                  }}
                />
                <span className="text-[11px] tracking-wider text-[#F3ECD8]/90 pointer-events-none pl-7">
                  スライドしてセッション終了
                </span>
              </div>

              {isBgmDrawerOpen && (
                <div className="w-full max-w-sm rounded-2xl p-3 bg-black/75 border border-[#BB8632]/50 backdrop-blur-md shadow-2xl flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#BB8632] font-bold">BGMコントロール</span>
                    <button
                      type="button"
                      onClick={() => setIsBgmDrawerOpen(false)}
                      className="text-[11px] text-[#F3ECD8]/70 hover:text-white cursor-pointer"
                    >
                      閉じる ✕
                    </button>
                  </div>
                  <select
                    value={selectedBgm}
                    onChange={(e) => setSelectedBgm(e.target.value)}
                    className="text-xs rounded-lg px-2 py-1.5 outline-none cursor-pointer bg-black/85 text-[#F3ECD8] border border-[#BB8632]/50"
                  >
                    {BGM_LIST.map((b) => <option key={b.id} value={b.file}>{b.name}</option>)}
                  </select>
                </div>
              )}

              <div className="w-full flex items-end justify-between gap-2 text-[#F3ECD8] relative">
                <div className="relative">
                  {isActivityMenuOpen && (
                    <div className="absolute bottom-full left-0 mb-2 rounded-xl bg-black/80 border border-[#BB8632]/60 backdrop-blur-md p-1.5 flex flex-col gap-1 shadow-2xl min-w-[110px]">
                      {ACTIVITY_LIST.map((act) => (
                        <button
                          key={act}
                          type="button"
                          onClick={() => {
                            setSelectedActivity(act);
                            setIsActivityMenuOpen(false);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs text-left font-bold cursor-pointer transition ${
                            selectedActivity === act
                              ? 'bg-[#BB8632] text-[#1A070B]'
                              : 'text-[#F3ECD8] hover:bg-white/10'
                          }`}
                        >
                          # {act}
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsActivityMenuOpen((o) => !o)}
                    className="text-left px-3 py-1.5 rounded-xl bg-black/40 hover:bg-black/60 border border-white/20 backdrop-blur-md cursor-pointer"
                  >
                    <div className="text-[10px] text-[#F3ECD8]/75">{shortClockStr || '--:--'}</div>
                    <div className="text-xs font-bold tracking-wider"># {selectedActivity} ▾</div>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsBgmDrawerOpen((o) => !o)}
                  className="px-3.5 py-1.5 rounded-xl bg-black/40 hover:bg-black/60 border border-white/20 backdrop-blur-md flex items-center gap-2 text-xs cursor-pointer"
                >
                  <span className="max-w-[150px] truncate">
                    {BGM_LIST.find((b) => b.file === selectedBgm)?.name || 'Ⅰ. 雪解けの頃'}
                  </span>
                  <span className="text-[10px] text-[#BB8632]">{isAudioOff ? 'OFF' : 'ON'}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative z-10 w-full max-w-md flex flex-col items-center">
            <div className="w-full mb-2 flex justify-between items-center gap-2">
              <div className="flex items-center gap-1.5">
                <a href="/" onClick={handleNavigateHome} className="text-[11px] text-[#BB8632] hover:underline flex items-center gap-1 bg-[#561B24]/80 px-2.5 py-1 rounded-lg border border-[#BB8632]/50 cursor-pointer">
                  ← お部屋へ
                </a>
                <button
                  type="button"
                  onClick={() => switchEntryChoiceWithFade(entryChoice === 'library' ? 'standard' : 'library')}
                  className="text-[11px] text-[#F3ECD8]/85 hover:text-[#BB8632] flex items-center gap-1 bg-[#561B24]/80 px-2.5 py-1 rounded-lg border border-[#BB8632]/40 cursor-pointer"
                >
                  {entryChoice === 'library' ? 'タイマーへ' : '第一図書館へ'}
                </button>
              </div>
              <button onClick={() => setIsScheduleModalOpen(true)} type="button" className="text-[11px] text-[#F3ECD8] font-bold hover:brightness-110 flex items-center gap-1 bg-[#A46D37]/90 px-2.5 py-1 rounded-lg border border-[#BB8632] shadow-lg cursor-pointer">
                作業記録
              </button>
            </div>

            {/* 本日の日付と本日の集中実績を合体した枠 */}
            <div className="w-full rounded-2xl px-4 py-2.5 mb-3 shadow-2xl backdrop-blur-md flex flex-col gap-1.5 text-center" style={{ backgroundColor: 'rgba(86, 27, 36, 0.9)', border: '1px solid #BB8632' }}>
              <p className="text-sm font-bold tracking-widest">{dateTimeStr || '----年--月--日 (-) --:--:--'}</p>
              <div className="border-t pt-1.5 flex flex-col gap-0.5" style={{ borderColor: 'rgba(187, 134, 50, 0.35)' }}>
                <span className="text-[11px] font-semibold tracking-wider opacity-80">本日の集中実績 (秒単位で保存中)</span>
                <span className="text-xs font-bold tracking-wide text-[#BB8632]">{isMounted ? renderTodaySummary() : '0分 (0秒)'}</span>
              </div>
            </div>

            <div className="w-full rounded-3xl p-4 sm:p-5 shadow-2xl text-center backdrop-blur-md" style={{ backgroundColor: 'rgba(86, 27, 36, 0.92)', border: '1px solid #BB8632' }}>
              <h1 className="text-lg sm:text-xl font-bold mb-0.5 tracking-wide">{isBreak ? '休憩時間' : getActiveModeTitle()}</h1>
              <p className="text-[11px] mb-2.5 tracking-wider opacity-70">{isBreak ? '次のセッションに向けてリラックスしてください' : '主様の集中をサポートいたします'}</p>

              {!isBreak && (
                <div className="mb-3 flex justify-center items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] text-[#BB8632] mr-0.5">内容:</span>
                  {ACTIVITY_LIST.map((act) => (
                    <button
                      key={act}
                      onClick={() => setSelectedActivity(act)}
                      type="button"
                      className="px-2.5 py-0.5 rounded-lg text-[11px] font-medium transition cursor-pointer"
                      style={{ backgroundColor: selectedActivity === act ? '#BB8632' : '#3B1218', color: selectedActivity === act ? '#240A0E' : '#F3ECD8', border: '1px solid #BB8632' }}
                    >
                      {act}
                    </button>
                  ))}
                </div>
              )}

              <div className="text-4xl font-extrabold tracking-widest mb-3">{formatTime(timeLeft)}</div>

              <div className="flex justify-center gap-2.5 mb-4">
                <button onClick={toggleTimer} type="button" className="gothic-btn px-5 py-1.5 rounded-lg text-sm font-bold tracking-wider cursor-pointer lowercase" style={{ background: 'linear-gradient(180deg, #A46D37 0%, #8A5A2D 100%)', color: '#F3ECD8', border: '1px solid #BB8632' }}>
                  start
                </button>
                <button onClick={handleReset} type="button" className="gothic-btn px-4 py-1.5 rounded-lg text-sm font-bold tracking-wider cursor-pointer lowercase" style={{ background: 'linear-gradient(180deg, #3B1218 0%, #2A0C11 100%)', color: '#F3ECD8', border: '1px solid rgba(187, 134, 50, 0.5)' }}>
                  reset
                </button>
              </div>

              <div className="border-t pt-3" style={{ borderColor: 'rgba(187, 134, 50, 0.3)' }}>
                <p className="text-[11px] mb-1.5 text-left tracking-wider opacity-70">モード選択</p>
                <button
                  onClick={() => setCurrentMode('pomodoro25')}
                  type="button"
                  className="gothic-btn w-full py-2 px-3.5 rounded-xl text-xs sm:text-sm font-medium text-left transition cursor-pointer"
                  style={{ background: currentMode === 'pomodoro25' && !isBreak ? 'linear-gradient(180deg, #A46D37 0%, #8A5A2D 100%)' : 'linear-gradient(180deg, #3B1218 0%, #2A0C11 100%)', color: '#F3ECD8', border: currentMode === 'pomodoro25' && !isBreak ? '1px solid #BB8632' : '1px solid rgba(187, 134, 50, 0.3)' }}
                >
                  {POMODORO_CONFIG.name}
                </button>

                {/* 📱 アラーム風ドラムピッカー（数字3個分の縦幅・中央が選択され前後1つずつ薄く表示） */}
                <div
                  onClick={() => setCurrentMode('custom')}
                  className={`mt-2.5 rounded-2xl p-2.5 text-left transition cursor-pointer ${
                    currentMode === 'custom' && !isBreak
                      ? 'bg-[#2A0C11]/95 border-2 border-[#BB8632] shadow-lg'
                      : 'bg-[#2A0C11]/75 border border-[#BB8632]/40 hover:border-[#BB8632]/80'
                  }`}
                >
                  <div className="flex justify-between items-center mb-1.5 px-0.5">
                    <span className="text-xs font-bold text-[#BB8632]">自由時間設定</span>
                    <span className="text-xs text-[#F3ECD8] font-bold">
                      {customWorkMinutes} 分
                    </span>
                  </div>

                  <div
                    className="relative rounded-xl bg-[#160508] border border-[#BB8632]/40 overflow-hidden select-none"
                    style={{ height: `${ITEM_HEIGHT * 3}px` }}
                  >
                    {/* 中央の選択インジケーターバー */}
                    <div
                      className="pointer-events-none absolute left-2 right-2 z-10 rounded-lg bg-[#BB8632]/25 border border-[#BB8632]/70"
                      style={{
                        top: `${ITEM_HEIGHT}px`,
                        height: `${ITEM_HEIGHT}px`,
                      }}
                    />

                    <div
                      ref={pickerRef}
                      onScroll={handlePickerScroll}
                      className="alarm-drum-scroll h-full overflow-y-auto relative z-20"
                      style={{
                        paddingTop: `${ITEM_HEIGHT}px`,
                        paddingBottom: `${ITEM_HEIGHT}px`,
                      }}
                    >
                      {WORK_MINUTE_OPTIONS.map((m) => {
                        const diff = Math.abs(m - customWorkMinutes);
                        let itemStyleClass = 'text-[#F3ECD8]/20 text-[11px] font-normal';
                        if (diff === 0) {
                          itemStyleClass = 'text-[#F3ECD8] text-sm font-extrabold';
                        } else if (diff === 1) {
                          itemStyleClass = 'text-[#F3ECD8]/55 text-xs font-semibold';
                        }

                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCustomWorkMinutes(m);
                              setCurrentMode('custom');
                              scrollToMinute(m, true);
                            }}
                            className={`alarm-drum-item w-full flex items-center justify-center transition-all duration-150 cursor-pointer ${itemStyleClass}`}
                          >
                            {m} 分
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {isScheduleModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md">
            <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl p-4 sm:p-6 shadow-2xl border bg-[#2B0C12] border-[#BB8632] text-[#F3ECD8] relative">

              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-[#BB8632]/40 pb-3 mb-4 gap-3">
                <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                  <h2 className="text-base sm:text-xl font-bold tracking-widest text-[#F3ECD8]">WORK LOG & SCHEDULE</h2>

                  <div className="flex items-center gap-1.5 bg-[#3B1218] px-3 py-1.5 rounded-lg border border-[#BB8632]">
                    <button onClick={() => handleShiftDate(-1)} type="button" className="text-xs bg-[#2B0C12] text-[#BB8632] px-2 py-0.5 rounded font-bold hover:bg-[#BB8632] hover:text-[#1A070B] transition cursor-pointer">◀ 前日</button>
                    <button onClick={handleResetToToday} type="button" className="text-xs bg-[#BB8632] text-[#1A070B] px-2.5 py-0.5 rounded font-bold hover:brightness-110 transition cursor-pointer">今日</button>
                    <button onClick={() => handleShiftDate(1)} type="button" className="text-xs bg-[#2B0C12] text-[#BB8632] px-2 py-0.5 rounded font-bold hover:bg-[#BB8632] hover:text-[#1A070B] transition cursor-pointer">翌日 ▶</button>
                  </div>
                </div>

                <button onClick={() => setIsScheduleModalOpen(false)} type="button" className="text-xs text-[#BB8632] hover:underline font-bold px-2.5 py-1.5 bg-[#3B1218] rounded-lg border border-[#BB8632]/50 cursor-pointer shrink-0">
                  閉じる ✕
                </button>
              </div>

              <div className="mb-4 bg-[#3B1218] p-3 rounded-xl border border-[#BB8632]/60 flex flex-col sm:flex-row justify-between items-center gap-3">
                <div>
                  <p className="text-xs font-bold text-[#BB8632] mb-0.5">データのバックアップと復元</p>
                  <p className="text-[10px] text-[#F3ECD8]/70">機種変更やアイコン再登録に備え、データをファイルとして保存できます。</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={handleExportData} type="button" className="px-3 py-1.5 bg-[#BB8632] text-[#1A070B] font-bold text-xs rounded hover:brightness-110 transition cursor-pointer">
                    データを保存
                  </button>
                  <label className="px-3 py-1.5 bg-[#2B0C12] text-[#BB8632] border border-[#BB8632] font-bold text-xs rounded hover:bg-[#BB8632] hover:text-[#1A070B] transition cursor-pointer">
                    データを復元
                    <input type="file" accept=".json" onChange={handleImportData} className="hidden" />
                  </label>
                </div>
              </div>

              <div className="mb-4 bg-[#A46D37]/20 p-2.5 rounded-xl border border-[#BB8632] text-center">
                <p className="text-xs sm:text-sm font-bold tracking-wider text-[#BB8632]">
                  現在表示している記録の日付： <span className="text-[#F3ECD8] underline text-base ml-1">{viewDateStr}</span>
                </p>
              </div>

              {/* 他アプリスクショ貼付＆手入力で集中時間を加算 */}
              <div
                onPaste={handlePasteScreenshot}
                className="mb-4 bg-[#3B1218] p-3.5 rounded-xl border border-[#BB8632]/60 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <p className="text-xs font-bold text-[#BB8632]">集中時間の加算（手入力 / 他アプリスクショ貼付）</p>
                  <span className="text-[10px] text-[#F3ECD8]/70">枠内をタップして Ctrl+V でスクショ貼り付け、または画像選択</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="px-3 py-1.5 bg-[#2B0C12] text-[#BB8632] border border-[#BB8632]/60 font-bold text-xs rounded hover:bg-[#BB8632] hover:text-[#1A070B] transition cursor-pointer">
                    スクショ画像を選ぶ
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleScreenshotFile(e.target.files?.[0])}
                      className="hidden"
                    />
                  </label>

                  {screenshotPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setScreenshotPreview(null);
                        setScreenshotName('');
                      }}
                      className="px-2.5 py-1 bg-[#2B0C12] text-[#F3ECD8]/80 border border-[#BB8632]/30 text-[11px] rounded hover:text-[#BB8632] cursor-pointer"
                    >
                      画像を消去 ✕
                    </button>
                  )}

                  {screenshotName && (
                    <span className="text-[11px] text-[#F3ECD8]/75 truncate max-w-[200px]">{screenshotName}</span>
                  )}
                </div>

                {screenshotPreview && (
                  <div className="rounded-lg overflow-hidden border border-[#BB8632]/50 bg-[#1A070B] p-2">
                    <img
                      src={screenshotPreview}
                      alt="貼り付けたスクリーンショット"
                      className="max-h-48 w-auto mx-auto rounded object-contain"
                    />
                  </div>
                )}

                <form onSubmit={handleAddManualTime} className="flex flex-wrap items-center gap-2">
                  <select
                    value={manualActivity}
                    onChange={(e) => setManualActivity(e.target.value)}
                    className="px-2.5 py-1.5 rounded bg-[#2B0C12] border border-[#BB8632]/50 text-xs text-[#F3ECD8] outline-none"
                  >
                    {ACTIVITY_LIST.map((act) => (
                      <option key={act} value={act}>{act}</option>
                    ))}
                  </select>

                  <select
                    value={manualHourSlot}
                    onChange={(e) => setManualHourSlot(e.target.value)}
                    className="px-2.5 py-1.5 rounded bg-[#2B0C12] border border-[#BB8632]/50 text-xs text-[#F3ECD8] outline-none"
                  >
                    {hours.map((h) => (
                      <option key={h} value={h}>{h} 枠</option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={999}
                      value={manualMinutes}
                      onChange={(e) => setManualMinutes(e.target.value)}
                      className="w-16 px-2 py-1.5 rounded bg-[#2B0C12] border border-[#BB8632]/50 text-xs text-[#F3ECD8] text-right outline-none"
                    />
                    <span className="text-xs text-[#F3ECD8]/80">分</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={manualSeconds}
                      onChange={(e) => setManualSeconds(e.target.value)}
                      className="w-16 px-2 py-1.5 rounded bg-[#2B0C12] border border-[#BB8632]/50 text-xs text-[#F3ECD8] text-right outline-none"
                    />
                    <span className="text-xs text-[#F3ECD8]/80">秒</span>
                  </div>

                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-[#BB8632] text-[#1A070B] font-bold text-xs rounded hover:brightness-110 transition cursor-pointer"
                  >
                    集中時間を加算
                  </button>
                </form>
              </div>

              <div className="mb-4 bg-[#3B1218] p-3 rounded-xl border border-[#BB8632]/40">
                <p className="text-[10px] text-[#BB8632] tracking-widest mb-1 font-bold">MEMO / {viewDateStr} の目標</p>
                <input
                  type="text"
                  value={allMemos[viewDateStr] || ''}
                  onChange={(e) => updateMemo(e.target.value)}
                  className="w-full bg-transparent text-xs text-[#F3ECD8] outline-none border-b border-[#BB8632]/30 pb-1 placeholder-[#F3ECD8]/30"
                  placeholder="この日の目標やメモを入力..."
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-6 bg-[#23090E] p-3.5 rounded-xl border border-[#BB8632]/30 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-[#BB8632]/40 pb-2 mb-3">
                      <span className="text-xs font-bold text-[#BB8632] tracking-wider">To do list</span>
                      <span className="text-[10px] text-[#F3ECD8]/60">{viewDateStr}</span>
                    </div>

                    <form onSubmit={handleAddTodo} className="flex gap-1.5 mb-3 items-center">
                      <input type="text" placeholder="教科" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="w-16 sm:w-20 px-2 py-1 rounded bg-[#3B1218] border border-[#BB8632]/40 text-xs text-[#F3ECD8] outline-none" />
                      <input type="text" placeholder="内容を入力..." value={newContent} onChange={(e) => setNewContent(e.target.value)} className="w-32 sm:w-44 px-2 py-1 rounded bg-[#3B1218] border border-[#BB8632]/40 text-xs text-[#F3ECD8] outline-none" />
                      <button type="submit" className="px-2.5 py-1 bg-[#BB8632] text-[#1A070B] font-bold text-xs rounded hover:bg-[#D49E4B] transition cursor-pointer shrink-0">追加</button>
                    </form>

                    <div className="space-y-2 mb-4 max-h-[160px] overflow-y-auto pr-1">
                      {(allTodos[viewDateStr] || []).length > 0 ? (
                        (allTodos[viewDateStr] || []).map((item, idx) => (
                          <div key={idx} className="flex items-center gap-2 bg-[#3B1218]/60 p-2 rounded border border-[#BB8632]/20">
                            <span className="text-[10px] bg-[#BB8632] text-[#1A070B] px-1.5 py-0.5 rounded font-bold shrink-0">{item.category}</span>
                            <span className={`text-xs text-[#F3ECD8] flex-1 break-all ${item.ok ? 'line-through opacity-50' : ''}`}>{item.content}</span>
                            <button onClick={() => toggleTodoOk(idx)} type="button" className={`w-5 h-5 rounded flex items-center justify-center text-xs font-bold cursor-pointer shrink-0 ${item.ok ? 'bg-[#BB8632] text-[#1A070B]' : 'bg-[#1A070B] text-[#BB8632] border border-[#BB8632]/50'}`}>{item.ok ? '✓' : ''}</button>
                            <button onClick={() => deleteTodo(idx)} type="button" className="text-[10px] text-red-400 hover:underline px-1 cursor-pointer opacity-60">✕</button>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-[#F3ECD8]/40 italic py-4 text-center">この日のTo do listはありません</p>
                      )}
                    </div>
                  </div>

                  <div className="bg-[#3B1218] p-3 rounded-xl border border-[#BB8632]/40">
                    <p className="text-xs font-bold text-[#BB8632] mb-1.5">{viewDateStr} の総集中時間</p>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(allActivitySeconds[viewDateStr] || {}).filter(([_, s]) => (Number(s) || 0) > 0).length > 0 ? (
                        Object.entries(allActivitySeconds[viewDateStr] || {}).map(([act, s]) => {
                          const totalSec = Number(s) || 0;
                          const m = Math.floor(totalSec / 60);
                          const sec = totalSec % 60;
                          return (
                            <div key={act} className="bg-[#2B0C12] px-2.5 py-1 rounded border border-[#BB8632]/30 text-xs">
                              <span className="text-[#BB8632] font-bold">{act}:</span> {m}分({sec}秒)
                            </div>
                          );
                        })
                      ) : (
                        <span className="text-xs text-[#F3ECD8]/50 italic">この日の集中記録はありません</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6 bg-[#23090E] p-3.5 rounded-xl border border-[#BB8632]/30 max-h-[340px] overflow-y-auto">
                  <div className="border-b border-[#BB8632]/40 pb-2 mb-3 sticky top-0 bg-[#23090E] z-10 flex justify-between items-center">
                    <span className="text-xs font-bold text-[#BB8632] tracking-wider">Time schedule</span>
                    <span className="text-[10px] text-[#F3ECD8]/60">{viewDateStr}</span>
                  </div>

                  <div className="space-y-1.5">
                    {hours.map((h) => {
                      const dayLogs = allActivityLogs[viewDateStr] || {};
                      const hLog = dayLogs[h] || {};
                      const entries = Object.entries(hLog).filter(([_, s]) => Number(s) > 0);

                      return (
                        <div key={h} className="flex items-center text-xs py-1.5 border-b border-[#BB8632]/10">
                          <span className="w-12 sm:w-14 font-mono text-[#BB8632] font-bold shrink-0">{h}</span>
                          <div className="flex-1 min-h-[26px] bg-[#3B1218]/40 px-2.5 py-1 rounded border border-[#BB8632]/20 flex items-center flex-wrap gap-1.5">
                            {entries.length > 0 ? (
                              entries.map(([act, s]) => {
                                const totalSec = Number(s) || 0;
                                const m = Math.floor(totalSec / 60);
                                const sec = totalSec % 60;
                                return (
                                  <span key={act} className="bg-[#BB8632] text-[#1A070B] px-2 py-0.5 rounded text-[11px] font-bold">
                                    {act} {m}分({sec}秒)
                                  </span>
                                );
                              })
                            ) : (
                              <span className="text-[#F3ECD8]/20">-</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-4 bg-[#23090E] p-3.5 rounded-xl border border-[#BB8632]/30 flex flex-col sm:flex-row justify-between items-center gap-3">
                <div className="w-full sm:w-3/4">
                  <p className="text-[10px] text-[#BB8632] tracking-widest mb-1 font-bold">IMPRESSION / この日の振り返り</p>
                  <input
                    type="text"
                    value={allImpressions[viewDateStr] || ''}
                    onChange={(e) => updateImpression(e.target.value)}
                    className="w-full bg-[#3B1218] px-3 py-2 rounded border border-[#BB8632]/40 text-xs text-[#F3ECD8] outline-none"
                    placeholder="この日の感想や反省を自由に入力してください..."
                  />
                </div>

                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => updateRating(star)}
                      type="button"
                      className={`text-2xl cursor-pointer transition ${star <= (allRatings[viewDateStr] || 0) ? 'text-[#BB8632]' : 'text-white/20'}`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}
      </div>
    </>
  );
}