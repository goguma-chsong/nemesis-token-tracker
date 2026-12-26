import { useState, useEffect, useRef } from 'react';
import './App.css';
import { playClick, playDraw, playReveal, playAlarm, playPneumatic, setMuted } from './audio';

const pickRandom = (items) => items[Math.floor(Math.random() * items.length)];

// Detailed descriptions and properties for each intruder type with bilingual support
const INTRUDER_TYPES = [
  {
    id: 'blank',
    name: { en: 'Blank', ko: '공허 (Blank)' },
    threat: { en: 'SAFE (FOR NOW)', ko: '안전 (현재는...)' },
    description: {
      en: 'No immediate threat. Evolve during development phases.',
      ko: '즉각적인 위협은 없습니다. 주머니 성장 단계에서 성체 추가의 매개체가 됩니다.'
    },
    color: 'var(--color-gray)',
    glow: 'var(--color-gray-glow)',
    colorClass: 'blank'
  },
  {
    id: 'larva',
    name: { en: 'Larva', ko: '애벌레 (Larva)' },
    threat: { en: 'LOW', ko: '낮음 (1)' },
    description: {
      en: 'Small parasite. Infests characters or evolves into an Adult.',
      ko: '기생충. 캐릭터 몸속에 침투하거나 주머니 성장 시 성체로 진화합니다. (기습공격 수치: 1)'
    },
    color: 'var(--color-purple)',
    glow: 'var(--color-purple-glow)',
    colorClass: 'purple'
  },
  {
    id: 'creeper',
    name: { en: 'Creeper', ko: '아성체 (Creeper)' },
    threat: { en: 'MEDIUM', ko: '보통 (1)' },
    description: {
      en: 'Highly agile juvenile. Evolve to Breeder in bag development.',
      ko: '날렵한 유년기 괴수. 주머니 성장 시 완성체로 진화합니다. (기습공격 수치: 1)'
    },
    color: 'var(--color-amber)',
    glow: 'var(--color-amber-glow)',
    colorClass: 'amber'
  },
  {
    id: 'adult',
    name: { en: 'Adult', ko: '성체 (Adult)' },
    threat: { en: 'HIGH', ko: '높음 (2-4)' },
    description: {
      en: 'The standard alien horror. Fast, aggressive, and numerous.',
      ko: '가장 흔하고 포악한 인트루더. 기습치 분배가 다양합니다. (기습공격 수치: 2, 3, 4)'
    },
    color: 'var(--color-red)',
    glow: 'var(--color-red-glow)',
    colorClass: 'red'
  },
  {
    id: 'breeder',
    name: { en: 'Breeder', ko: '완성체 (Breeder)' },
    threat: { en: 'EXTREME', ko: '매우 높음 (3-4)' },
    description: {
      en: 'Massive armored bulk. Tough to wound, lethal close combat.',
      ko: '거대하고 육중한 인트루더. 기습 공격력이 매우 높습니다. (기습공격 수치: 3, 4)'
    },
    color: 'var(--color-red)',
    glow: 'var(--color-red-glow)',
    colorClass: 'red'
  },
  {
    id: 'queen',
    name: { en: 'Queen', ko: '여왕 (Queen)' },
    threat: { en: 'LETHAL', ko: '치명적 (4)' },
    description: {
      en: 'Intruder matriarch. Nest encounters spawn her immediately.',
      ko: '인류의 천적 인트루더 여왕. 기습공격이 매우 아픕니다. (기습공격 수치: 4)'
    },
    color: 'var(--color-green)',
    glow: 'var(--color-green-glow)',
    colorClass: 'green'
  }
];

// Physical tokens config (official quantity and values on the back)
const INITIAL_PHYSICAL_TOKENS = [
  // 공허 (1개, 수치 없음)
  { id: 'blank_1', type: 'blank', value: null, status: 'POOL' },
  
  // 애벌레 (8개, 기습치: 1)
  ...Array(8).fill().map((_, i) => ({ id: `larva_${i+1}`, type: 'larva', value: 1, status: 'POOL' })),
  
  // 아성체 (3개, 기습치: 1)
  ...Array(3).fill().map((_, i) => ({ id: `creeper_${i+1}`, type: 'creeper', value: 1, status: 'POOL' })),
  
  // 성체 (12개: 2짜리 4개, 3짜리 5개, 4짜리 3개)
  ...Array(4).fill().map((_, i) => ({ id: `adult_2_${i+1}`, type: 'adult', value: 2, status: 'POOL' })),
  ...Array(5).fill().map((_, i) => ({ id: `adult_3_${i+1}`, type: 'adult', value: 3, status: 'POOL' })),
  ...Array(3).fill().map((_, i) => ({ id: `adult_4_${i+1}`, type: 'adult', value: 4, status: 'POOL' })),
  
  // 완성체 (2개: 3짜리 1개, 4짜리 1개)
  { id: 'breeder_3_1', type: 'breeder', value: 3, status: 'POOL' },
  { id: 'breeder_4_1', type: 'breeder', value: 4, status: 'POOL' },
  
  // 여왕 (1개, 기습치: 4)
  { id: 'queen_4_1', type: 'queen', value: 4, status: 'POOL' }
];

const TOKEN_LIMITS = {
  blank: 1,
  larva: 8,
  creeper: 3,
  adult: 12,
  breeder: 2,
  queen: 1
};

const TRANSLATIONS = {
  en: {
    title: "SYSTEM INTERFACE",
    subtitle: "CSS-CONTAINED INTRUDER BAG TELEMETRY",
    shipStatus: "SHIP STATUS",
    nominal: "NOMINAL",
    reactorTemp: "REACTOR TEMP",
    secTimer: "SEC TIMER",
    manual: "MANUAL",
    audio: "AUDIO",
    muted: "MUTED",
    undo: "UNDO",
    reset: "RESET",
    initTitle: "INTRUDER TELEMETRY INITIALIZATION",
    initDesc: "Configure players to compute the standard Intruder Bag density matrix.",
    selectPlayers: "1. SELECT CURRENT PLAYER DENSITY",
    startingBag: "2. ESTIMATED STARTING BAG DENSITY",
    initBtn: "INITIALIZE BAG CONTAINMENT",
    chamberTitle: "CONTAINMENT CHAMBER",
    drawsRemaining: "DRAWS REMAINING",
    analyzing: "ANALYZING...",
    contained: "CONTAINED",
    encounterBadge: "INTRUDER ENCOUNTER",
    devBadge: "BAG DEVELOPMENT DRAW",
    threat: "THREAT STATUS",
    telemetry: "CHAMBER TELEMETRY",
    evoRules: "BAG EVOLUTION RULES",
    applyEvo: "APPLY EVOLUTION",
    nestSafe: "NEST SAFE: Add Egg & Return Queen",
    returnToken: "RETURN TOKEN TO BAG",
    keepOut: "KEEP OUT OF BAG (Spawn / Remove)",
    drawIntruder: "DRAW INTRUDER",
    bagDev: "BAG DEVELOPMENT",
    densityTitle: "BAG DENSITY MATRIX",
    densityDesc: "SYSTEM QUANTITIES AND REAL-TIME DECAY",
    totalTokens: "TOTAL CONCEALED TOKENS",
    stability: "SYSTEM STABILITY",
    logHeader: "SHIP TELEMETRY CONSOLE LOG",
    clearBuffer: "CLEAR BUFFER",
    emptyBuffer: "[CONSOLE BUFFER EMPTY - AWAITING INTRUDER ENCOUNTER]",
    confirmReset: "Reset current game? Bag configuration and draw history will be cleared.",
    confirmEmpty: "WARNING: The containment bag is empty. Manual token configuration required.",
    rulesManualTitle: "📙 SHIP CLASSIFIED MANUAL: BAG SYSTEM",
    rulesSection1: "1. Intruder bag starting density",
    rulesSection1Text: "For a standard campaign game of Nemesis, set the containment matrix as follows:",
    rulesSection2: "2. Development Phase rules",
    rulesSection2Text: "During the End Phase, draw 1 token from the bag. Resolve the rules based on the token and perform evolution steps:",
    rulesSection3: "3. Encounter Spawn rules",
    rulesSection3Text: "When you trigger an encounter and draw a token, players compare the intruder threat with their current Hand size:",
    rulesEncounter1: "If the drawn intruder's value is greater than the player's current hand size, the intruder performs a Surprise Attack.",
    rulesEncounter2: "If the intruder spawned, place its token on the board (keep it out of the bag). You can return it to the bag if it hides in a Technical Corridor, or return it to supply if killed.",
    rulesEncounter3: "If you draw a Blank token, place a Noise marker in all corridors connected to the room and return the Blank token to the bag. If it was the LAST token in the bag, also add 1 Adult token from supply to the bag.",
    boardTitle: "ACTIVE ON BOARD",
    boardDesc: "TRACK SPAWNED INTRUDERS (RETREAT TO BAG OR KILL TO SUPPLY)",
    boardEmpty: "No spawned intruders currently tracked on the board.",
    boardRetreat: "Technical Corridor → Bag",
    boardKill: "Killed / Infest → Supply",
    returnBlank: "RETURN BLANK TO BAG",
    returnBlankLast: "LAST TOKEN: Add 1 Adult & Return Blank"
  },
  ko: {
    title: "시스템 인터페이스",
    subtitle: "CSS 함입 인트루더 주머니 원격 분석기",
    shipStatus: "선체 상태",
    nominal: "정상",
    reactorTemp: "원자로 온도",
    secTimer: "시간 기록",
    manual: "설명서",
    audio: "오디오",
    muted: "음소거",
    undo: "실행 취소",
    reset: "초기화",
    initTitle: "인트루더 원격 분석 초기화",
    initDesc: "플레이어 인원수를 선택하여 표준 인트루더 주머니 밀도 매트릭스를 계산하십시오.",
    selectPlayers: "1. 플레이어 수 선택",
    startingBag: "2. 예상 시작 주머니 밀도",
    initBtn: "인트루더 주머니 격리 시스템 초기화",
    chamberTitle: "격리실 (Chamber)",
    drawsRemaining: "남은 토큰 수",
    analyzing: "원격 분석 중...",
    contained: "격리됨",
    encounterBadge: "인트루더 조우 드로우",
    devBadge: "주머니 성장 단계 드로우",
    threat: "위협 상태",
    telemetry: "원격 격리실 분석",
    evoRules: "주머니 진화 규칙",
    applyEvo: "진화 적용",
    nestSafe: "둥지 안전: 알 추가 & 여왕 회수",
    returnToken: "토큰 주머니로 회수",
    keepOut: "주머니에서 제외 (보드판 스폰/제거)",
    drawIntruder: "인트루더 드로우",
    bagDev: "인트루더 주머니 성장",
    densityTitle: "주머니 밀도 매트릭스",
    densityDesc: "시스템 수량 및 실시간 분해율",
    totalTokens: "주머니 내 총 토큰 수",
    stability: "시스템 안정도",
    logHeader: "우주선 원격 분석 콘솔 로그",
    clearBuffer: "버퍼 지우기",
    emptyBuffer: "[콘솔 버퍼 비어 있음 - 인트루더 조우 대기 중]",
    confirmReset: "현재 게임을 초기화하시겠습니까? 주머니 설정과 드로우 기록이 모두 소멸됩니다.",
    confirmEmpty: "경고: 주머니 격리실이 비어 있습니다. 수동 토큰 추가가 필요합니다.",
    rulesManualTitle: "📙 우주선 연합 기밀 메뉴얼: 인트루더 주머니 시스템",
    rulesSection1: "1. 인트루더 주머니 시작 설정",
    rulesSection1Text: "네메시스 기본 캠페인 기준, 주머니 격리 매트릭스는 다음과 같이 구성됩니다.",
    rulesSection2: "2. 인트루더 주머니 성장 단계 규칙 (Bag Development)",
    rulesSection2Text: "매 라운드 종료 시(이벤트 단계), 주머니에서 토큰을 1개 뽑아 나온 유형에 따라 아래 처리를 실행합니다.",
    rulesSection3: "3. 인트루더 조우 규칙 (Encounter)",
    rulesSection3Text: "소음 주사위 등으로 인트루더 조우가 활성화되어 토큰을 뽑는 경우, 위협치와 손패 장수를 비교합니다.",
    rulesEncounter1: "뽑힌 인트루더의 고유 수치(전투력/기습 수치)가 해당 플레이어의 현재 손패 장수보다 크면, 인트루더가 즉시 습격(Surprise Attack)을 가합니다.",
    rulesEncounter2: "인트루더가 보드판에 출현하는 경우 해당 토큰은 주머니 밖(보드판 활성 목록)에 둡니다. 이후 정비통로로 들어가면 주머니로 복귀시키고, 처치되거나 기생하면 공급처로 반환합니다.",
    rulesEncounter3: "공허(Blank) 토큰을 뽑은 경우 해당 방과 연결된 모든 통로에 소음 마커를 1개씩 추가하고 공허 토큰은 주머니에 되돌려놓습니다. 만약 주머니의 마지막 토큰이었다면 성체 토큰 1개도 주머니에 추가합니다.",
    boardTitle: "보드판 활성 인트루더",
    boardDesc: "소환된 인트루더 추적 (정비통로 도주 시 주머니 복귀 / 처치 시 공급처 반환)",
    boardEmpty: "현재 보드판에 추적 중인 인트루더가 없습니다.",
    boardRetreat: "정비통로 → 주머니 복귀",
    boardKill: "처치/기생 → 공급처 반환",
    returnBlank: "공허 토큰 주머니로 회수",
    returnBlankLast: "마지막 토큰: 성체 +1 추가 & 공허 회수"
  }
};

// Reusable custom SVG icons for each token type
function TokenIcon({ id }) {
  switch (id) {
    case 'blank':
      return (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="50" cy="50" r="30" stroke="currentColor" strokeWidth="3" strokeDasharray="6 6" />
        </svg>
      );
    case 'larva':
      return (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M50 25 C38 25, 30 35, 30 48 C30 58, 38 68, 48 68 C53 68, 58 64, 58 58 C58 52, 48 50, 48 42 C48 38, 52 35, 56 35 C60 35, 63 38, 63 42 C63 46, 58 48, 58 52 C58 58, 64 62, 70 58 C76 54, 75 42, 70 35 C65 28, 58 25, 50 25 Z" fill="currentColor" />
          <circle cx="48" cy="42" r="3" fill="#000" />
        </svg>
      );
    case 'creeper':
      return (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M50 20 C42 20, 38 32, 42 42 C35 42, 25 48, 28 58 C30 65, 36 62, 38 52 C42 58, 40 78, 43 78 C45 78, 46 65, 48 58 C52 58, 54 65, 57 78 C59 78, 60 78, 58 58 C60 62, 68 65, 70 58 C72 48, 63 42, 57 42 C62 32, 58 20, 50 20 Z" fill="currentColor" />
          <circle cx="46" cy="36" r="3" fill="#000" />
          <circle cx="54" cy="36" r="3" fill="#000" />
        </svg>
      );
    case 'adult':
      return (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M25 45 C25 32, 75 22, 78 38 C78 45, 68 50, 58 53 C48 56, 42 66, 40 72 C38 76, 33 76, 35 68 C37 62, 38 56, 32 52 C26 48, 25 46, 25 45 Z" fill="currentColor" />
          <path d="M38 42 L65 37" stroke="#000" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M41 48 L60 44" stroke="#000" strokeWidth="2" strokeLinecap="round" />
          <path d="M28 44 C26 44, 25 40, 28 38" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case 'breeder':
      return (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M20 45 C20 28, 75 16, 80 34 C82 46, 68 50, 56 54 C44 57, 40 68, 38 75 C35 80, 28 80, 32 70 C35 62, 35 56, 28 52 C20 47, 20 46, 20 45 Z" fill="currentColor" />
          <path d="M72 23 L82 19 M63 19 L71 13 M54 18 L60 11 M46 19 L50 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M34 40 L60 34 M36 48 L56 42" stroke="#000" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'queen':
      return (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M15 35 L20 18 L38 12 L50 20 L62 12 L80 18 L85 35 L75 38 L68 28 L50 34 L32 28 L25 38 Z" fill="currentColor" />
          <path d="M30 40 C30 40, 45 38, 48 52 C48 52, 42 68, 40 74 C38 78, 32 78, 35 68 C37 60, 37 56, 28 52 C20 47, 24 45, 30 40 Z" fill="currentColor" />
          <path d="M70 40 C70 40, 55 38, 52 52 C52 52, 58 68, 60 74 C62 78, 68 78, 65 68 C63 60, 63 56, 72 52 C80 47, 76 45, 70 40 Z" fill="currentColor" />
          <circle cx="50" cy="46" r="3" fill="currentColor" />
        </svg>
      );
    default:
      return null;
  }
}

export default function App() {
  // Main states
  const [gameState, setGameState] = useState('SETUP'); // SETUP or PLAYING
  const [playerCount, setPlayerCount] = useState(4);
  const [language, setLanguage] = useState('ko'); // 'en' or 'ko' default
  
  // Track all physical tokens' status
  const [tokens, setTokens] = useState(INITIAL_PHYSICAL_TOKENS);
  const [drawnToken, setDrawnToken] = useState(null); // stores drawn token object
  
  const [history, setHistory] = useState([]);
  const [undoStack, setUndoStack] = useState([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [drawMode, setDrawMode] = useState('STANDARD'); // STANDARD or DEVELOPMENT
  const [shipTime, setShipTime] = useState('12:00:00');

  const logContainerRef = useRef(null);
  const drawTimeoutRef = useRef(null);

  // Translate utility
  const t = (key) => TRANSLATIONS[language]?.[key] || key;

  // Cleanup draw timeout on unmount
  useEffect(() => {
    return () => {
      if (drawTimeoutRef.current) {
        clearTimeout(drawTimeoutRef.current);
      }
    };
  }, []);

  // Helper to fetch translated name by token ID
  const getTokenKoName = (typeId) => INTRUDER_TYPES.find(t => t.id === typeId)?.name.ko || typeId;

  // Update Ship time indicator every second
  useEffect(() => {
    const updateShipTime = () => {
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      setShipTime(`${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`);
    };
    updateShipTime();
    const interval = setInterval(updateShipTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Autoscroll terminal log
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [history]);

  // Derived properties from tokens state
  const totalTokens = tokens.filter(t => t.status === 'BAG').length;
  const boardTokens = tokens.filter(t => t.status === 'BOARD');

  const getBagCount = (typeId) => {
    return tokens.filter(t => t.type === typeId && t.status === 'BAG').length;
  };

  const getBoardCount = (typeId) => {
    return tokens.filter(t => t.type === typeId && t.status === 'BOARD').length;
  };

  const getPoolCount = (typeId) => {
    return tokens.filter(t => t.type === typeId && t.status === 'POOL').length;
  };

  const getProbability = (id) => {
    if (totalTokens === 0) return 0;
    const count = getBagCount(id);
    return ((count / totalTokens) * 100).toFixed(1);
  };

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'en' ? 'ko' : 'en');
    playClick();
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    setMuted(nextMuted);
    playClick();
  };

  // Push state to undo stack before editing
  const saveStateForUndo = (currentTokens, currentHistory, currentDrawnToken = drawnToken, currentDrawMode = drawMode) => {
    setUndoStack(prev => [
      ...prev,
      {
        tokens: currentTokens.map(t => ({ ...t })),
        history: [...currentHistory],
        drawnToken: currentDrawnToken ? { ...currentDrawnToken } : null,
        drawMode: currentDrawMode
      }
    ]);
  };

  const handleUndo = () => {
    if (undoStack.length === 0 || isDrawing) return;
    const previous = undoStack[undoStack.length - 1];
    setTokens(previous.tokens);
    setHistory(previous.history);
    setDrawnToken(previous.drawnToken || null);
    if (previous.drawMode) {
      setDrawMode(previous.drawMode);
    }
    setUndoStack(prev => prev.slice(0, prev.length - 1));
    playClick();
  };

  // Set standard startup bag
  const handleInitializeGame = () => {
    let nextTokens = INITIAL_PHYSICAL_TOKENS.map(t => ({ ...t, status: 'POOL' }));
    
    // 1. Move 1 Blank to BAG
    const blank = nextTokens.find(t => t.type === 'blank');
    if (blank) blank.status = 'BAG';
    
    // 2. Move 4 Larvae to BAG (all value 1)
    const larvae = nextTokens.filter(t => t.type === 'larva');
    larvae.slice(0, 4).forEach(t => t.status = 'BAG');
    
    // 3. Move 1 Creeper to BAG (value 1)
    const creeper = nextTokens.find(t => t.type === 'creeper');
    if (creeper) creeper.status = 'BAG';
    
    // 4. Move 1 Queen to BAG (value 4)
    const queen = nextTokens.find(t => t.type === 'queen');
    if (queen) queen.status = 'BAG';
    
    // 5. Move 3 + playerCount Adults to BAG (randomly selected from 12)
    const adults = nextTokens.filter(t => t.type === 'adult');
    const shuffledAdults = [...adults].sort(() => Math.random() - 0.5);
    shuffledAdults.slice(0, 3 + playerCount).forEach(t => {
      const target = nextTokens.find(original => original.id === t.id);
      if (target) target.status = 'BAG';
    });
    
    setTokens(nextTokens);
    setUndoStack([]);
    
    const timestamp = new Date().toLocaleTimeString();
    const isKorean = language === 'ko';
    
    setHistory([
      {
        time: timestamp,
        text: isKorean 
          ? `로그 활성화: ${playerCount}인 기준 주머니 표준 밀도 설정됨 (기습공격 수치 포함).` 
          : `LOG INITIALIZED: Standard Bag configured for ${playerCount} Players with combat values.`,
        type: 'setup'
      },
      {
        time: timestamp,
        text: isKorean 
          ? `시작 토큰 구성: 공허 1, 애벌레 4, 아성체 1, 성체 ${3 + playerCount}, 여왕 1.` 
          : `Starting bag: 1 Blank, 4 Larva, 1 Creeper, ${3 + playerCount} Adult, 1 Queen.`,
        type: 'setup'
      }
    ]);
    setGameState('PLAYING');
    setDrawnToken(null);
    playPneumatic();
  };

  const handleDrawToken = (mode = 'STANDARD') => {
    if (isDrawing) return;
    if (totalTokens === 0) {
      alert(t('confirmEmpty'));
      return;
    }

    setIsDrawing(true);
    setDrawnToken(null);
    setDrawMode(mode);
    playDraw();

    // Store pre-draw state for undo (with drawnToken: null)
    saveStateForUndo(tokens, history, null, mode);

    drawTimeoutRef.current = setTimeout(() => {
      drawTimeoutRef.current = null;
      // Filter tokens currently in the bag
      const bagTokens = tokens.filter(t => t.status === 'BAG');
      if (bagTokens.length === 0) {
        setIsDrawing(false);
        return;
      }
      
      const randomIndex = Math.floor(Math.random() * bagTokens.length);
      const selectedToken = bagTokens[randomIndex];

      // Remove the token from the bag (mark as DRAWN)
      setTokens(prev => prev.map(t => 
        t.id === selectedToken.id ? { ...t, status: 'DRAWN' } : t
      ));

      setDrawnToken(selectedToken);
      setIsDrawing(false);

      // Play dangerous trigger sounds
      const isDangerous = ['adult', 'breeder', 'queen'].includes(selectedToken.type);
      playReveal(isDangerous);
      if (isDangerous) {
        playAlarm();
      }

      const timestamp = new Date().toLocaleTimeString();
      const isKorean = language === 'ko';
      
      const actionLabel = mode === 'DEVELOPMENT' 
        ? (isKorean ? '인트루더 주머니 성장 드로우' : 'SYSTEM DEV DRAW') 
        : (isKorean ? '조우 인트루더 드로우' : 'HUD INTRUDER DRAW');
      
      const tokenDisplayName = isKorean ? getTokenKoName(selectedToken.type) : selectedToken.type.toUpperCase();
      const valueSuffix = selectedToken.value ? ` [기습치: ${selectedToken.value}]` : '';
      
      const logText = isKorean 
        ? `${actionLabel}: [${tokenDisplayName}${valueSuffix}] 토큰 드로우 완료.` 
        : `${actionLabel}: Drawn ${selectedToken.type.toUpperCase()}${valueSuffix} token.`;

      setHistory(prev => [
        ...prev,
        { time: timestamp, text: logText, type: 'draw' }
      ]);
    }, 850);
  };

  // Actions for drawn token resolutions
  const handleReturnToBag = () => {
    if (!drawnToken) return;

    saveStateForUndo(tokens, history);
    
    // Set status back to BAG
    setTokens(prev => prev.map(t => 
      t.id === drawnToken.id ? { ...t, status: 'BAG' } : t
    ));

    const timestamp = new Date().toLocaleTimeString();
    const isKorean = language === 'ko';
    const tokenDisplayName = isKorean ? getTokenKoName(drawnToken.type) : drawnToken.type.toUpperCase();
    const valueSuffix = drawnToken.value ? ` (${drawnToken.value})` : '';
    
    setHistory(prev => [
      ...prev,
      { 
        time: timestamp, 
        text: isKorean 
          ? `결과: [${tokenDisplayName}${valueSuffix}] 토큰을 다시 주머니로 회수.` 
          : `RESOLUTION: Returned ${drawnToken.type.toUpperCase()}${valueSuffix} token back to bag.`, 
        type: 'edit' 
      }
    ]);
    setDrawnToken(null);
    playClick();
  };

  const handleKeepOut = () => {
    if (!drawnToken) return;

    saveStateForUndo(tokens, history);
    
    // Set status to BOARD (out of the bag)
    setTokens(prev => prev.map(t => 
      t.id === drawnToken.id ? { ...t, status: 'BOARD' } : t
    ));

    const timestamp = new Date().toLocaleTimeString();
    const isKorean = language === 'ko';
    const tokenDisplayName = isKorean ? getTokenKoName(drawnToken.type) : drawnToken.type.toUpperCase();
    const valueSuffix = drawnToken.value ? ` (${drawnToken.value})` : '';
    
    setHistory(prev => [
      ...prev,
      { 
        time: timestamp, 
        text: isKorean 
          ? `결과: [${tokenDisplayName}${valueSuffix}] 보드판에 피규어로 출현. 주머니에서 제외.` 
          : `RESOLUTION: ${drawnToken.type.toUpperCase()}${valueSuffix} spawned on board. Removed from bag.`, 
        type: 'edit' 
      }
    ]);
    setDrawnToken(null);
    playClick();
  };

  // Encounter resolution when Blank was the last remaining token in the bag
  const handleBlankLastEncounter = () => {
    if (!drawnToken) return;

    const poolAdults = tokens.filter(t => t.type === 'adult' && t.status === 'POOL');
    const hasRoomForAdult = poolAdults.length > 0;

    saveStateForUndo(tokens, history);

    let randomAdult = null;
    if (hasRoomForAdult) {
      randomAdult = poolAdults[Math.floor(Math.random() * poolAdults.length)];
    }

    setTokens(prev => prev.map(t => {
      if (t.id === drawnToken.id) return { ...t, status: 'BAG' };
      if (randomAdult && t.id === randomAdult.id) return { ...t, status: 'BAG' };
      return t;
    }));

    const timestamp = new Date().toLocaleTimeString();
    const isKorean = language === 'ko';

    if (!hasRoomForAdult) {
      alert(isKorean
        ? `경고: 공급처에 남은 성체 토큰이 없어 추가하지 않고 공허 토큰만 주머니로 회수합니다.`
        : `WARNING: No Adult tokens left in supply. Blank returned without adding an Adult.`
      );
    }

    setHistory(prev => [
      ...prev,
      {
        time: timestamp,
        text: isKorean
          ? `조우(마지막 공허): 통로 소음 추가 및 공허 회수${hasRoomForAdult ? `, 성체 토큰(기습치: ${randomAdult.value}) +1 추가` : ' (성체 공급처 고갈로 추가 생략)'}.`
          : `ENCOUNTER (LAST BLANK): Noise placed & Blank returned${hasRoomForAdult ? `, added 1 ADULT (${randomAdult.value}) to bag` : ' (no Adult available in supply)'}.`,
        type: 'evolve'
      }
    ]);
    setDrawnToken(null);
    playPneumatic();
  };

  // Board intruder resolution: Technical Corridor retreat (BOARD -> BAG)
  const handleBoardRetreatToBag = (tokenId) => {
    if (isDrawing) return;
    const target = tokens.find(t => t.id === tokenId && t.status === 'BOARD');
    if (!target) return;

    saveStateForUndo(tokens, history);

    setTokens(prev => prev.map(t =>
      t.id === tokenId ? { ...t, status: 'BAG' } : t
    ));

    const timestamp = new Date().toLocaleTimeString();
    const isKorean = language === 'ko';
    const tokenDisplayName = isKorean ? getTokenKoName(target.type) : target.type.toUpperCase();
    const valueSuffix = target.value ? ` (기습치: ${target.value})` : '';

    setHistory(prev => [
      ...prev,
      {
        time: timestamp,
        text: isKorean
          ? `정비통로 도주: [${tokenDisplayName}${valueSuffix}] 토큰이 주머니로 복귀함.`
          : `TECHNICAL CORRIDOR: ${target.type.toUpperCase()}${valueSuffix} retreated and returned to bag.`,
        type: 'evolve'
      }
    ]);
    playPneumatic();
  };

  // Board intruder resolution: Killed / Larva infestation (BOARD -> POOL)
  const handleBoardKillToPool = (tokenId) => {
    if (isDrawing) return;
    const target = tokens.find(t => t.id === tokenId && t.status === 'BOARD');
    if (!target) return;

    saveStateForUndo(tokens, history);

    setTokens(prev => prev.map(t =>
      t.id === tokenId ? { ...t, status: 'POOL' } : t
    ));

    const timestamp = new Date().toLocaleTimeString();
    const isKorean = language === 'ko';
    const tokenDisplayName = isKorean ? getTokenKoName(target.type) : target.type.toUpperCase();
    const valueSuffix = target.value ? ` (기습치: ${target.value})` : '';

    setHistory(prev => [
      ...prev,
      {
        time: timestamp,
        text: isKorean
          ? `처치/기생: [${tokenDisplayName}${valueSuffix}] 보드판에서 제거되어 공급처로 반환됨.`
          : `ELIMINATED/INFESTED: ${target.type.toUpperCase()}${valueSuffix} removed from board and returned to supply.`,
        type: 'edit'
      }
    ]);
    playClick();
  };

  // Evolution Rules
  const handleEvolveLarva = () => {
    if (!drawnToken) return;
    const poolAdults = tokens.filter(t => t.type === 'adult' && t.status === 'POOL');
    const hasRoomForAdult = poolAdults.length > 0;

    saveStateForUndo(tokens, history);

    const randomAdult = hasRoomForAdult
      ? poolAdults[Math.floor(Math.random() * poolAdults.length)]
      : null;

    setTokens(prev => prev.map(t => {
      if (t.id === drawnToken.id) return { ...t, status: 'POOL' }; // Larva removed from bag to supply
      if (randomAdult && t.id === randomAdult.id) return { ...t, status: 'BAG' };  // Adult goes to bag
      return t;
    }));

    const timestamp = new Date().toLocaleTimeString();
    const isKorean = language === 'ko';

    if (!hasRoomForAdult) {
      alert(isKorean
        ? `경고: 공급처에 남은 성체 토큰이 없어 성체를 추가할 수 없습니다. 애벌레 토큰만 주머니에서 공급처로 제거합니다.`
        : `WARNING: No Adult tokens left in supply. Larva removed to supply without adding an Adult.`
      );
    }

    setHistory(prev => [
      ...prev,
      { 
        time: timestamp, 
        text: isKorean 
          ? `진화: 애벌레 제거(공급처 반환)${hasRoomForAdult ? `, 성체 토큰(기습치: ${randomAdult.value}) +1 주머니 추가` : ' (성체 공급처 고갈로 추가 생략)'}.` 
          : `EVOLVE: Larva removed to supply${hasRoomForAdult ? `, added 1 ADULT (${randomAdult.value}) to bag` : ' (no Adult available in supply)'}.`, 
        type: 'evolve' 
      }
    ]);
    setDrawnToken(null);
    playPneumatic();
  };

  const handleEvolveCreeper = () => {
    if (!drawnToken) return;
    const poolBreeders = tokens.filter(t => t.type === 'breeder' && t.status === 'POOL');
    const hasRoomForBreeder = poolBreeders.length > 0;

    saveStateForUndo(tokens, history);

    const randomBreeder = hasRoomForBreeder
      ? poolBreeders[Math.floor(Math.random() * poolBreeders.length)]
      : null;

    setTokens(prev => prev.map(t => {
      if (t.id === drawnToken.id) return { ...t, status: 'POOL' }; // Creeper removed from bag to supply
      if (randomBreeder && t.id === randomBreeder.id) return { ...t, status: 'BAG' }; // Breeder to bag
      return t;
    }));

    const timestamp = new Date().toLocaleTimeString();
    const isKorean = language === 'ko';

    if (!hasRoomForBreeder) {
      alert(isKorean
        ? `경고: 공급처에 남은 완성체 토큰이 없어 완성체를 추가할 수 없습니다. 아성체 토큰만 주머니에서 공급처로 제거합니다.`
        : `WARNING: No Breeder tokens left in supply. Creeper removed to supply without adding a Breeder.`
      );
    }

    setHistory(prev => [
      ...prev,
      { 
        time: timestamp, 
        text: isKorean 
          ? `진화: 아성체 제거(공급처 반환)${hasRoomForBreeder ? `, 완성체 토큰(기습치: ${randomBreeder.value}) +1 주머니 추가` : ' (완성체 공급처 고갈로 추가 생략)'}.` 
          : `EVOLVE: Creeper removed to supply${hasRoomForBreeder ? `, added 1 BREEDER (${randomBreeder.value}) to bag` : ' (no Breeder available in supply)'}.`, 
        type: 'evolve' 
      }
    ]);
    setDrawnToken(null);
    playPneumatic();
  };

  const handleBlankDevelopment = () => {
    const poolAdults = tokens.filter(t => t.type === 'adult' && t.status === 'POOL');
    const hasRoomForAdult = poolAdults.length > 0;
    
    saveStateForUndo(tokens, history);
    
    let randomAdult = null;
    if (hasRoomForAdult) {
      randomAdult = poolAdults[Math.floor(Math.random() * poolAdults.length)];
    }

    setTokens(prev => prev.map(t => {
      if (t.id === drawnToken.id) return { ...t, status: 'BAG' }; // Blank returned
      if (randomAdult && t.id === randomAdult.id) return { ...t, status: 'BAG' }; // Adult added
      return t;
    }));

    const timestamp = new Date().toLocaleTimeString();
    const isKorean = language === 'ko';
    
    if (!hasRoomForAdult) {
      alert(isKorean
        ? `경고: 성체 토큰 개수가 컴포넌트 제한(최대 12개)에 도달하여 추가하지 않고 공허 토큰만 주머니로 회수합니다.`
        : `WARNING: Adult token limit reached. Blank returned but no Adult added.`
      );
    }

    setHistory(prev => [
      ...prev,
      { 
        time: timestamp, 
        text: isKorean 
          ? `성장단계: 공허 토큰 발생. 공허 회수${hasRoomForAdult ? `, 성체 토큰(기습치: ${randomAdult.value}) +1` : ' (성체 토큰 제한으로 추가 실패)'}.` 
          : `DEVELOPMENT: Blank token. Returned Blank${hasRoomForAdult ? `, added 1 ADULT (${randomAdult.value}) to bag` : ' (Adult limit reached)'}.`, 
        type: 'evolve' 
      }
    ]);
    setDrawnToken(null);
    playPneumatic();
  };

  const handleQueenEggDevelopment = () => {
    saveStateForUndo(tokens, history);
    
    // Queen is returned to bag
    setTokens(prev => prev.map(t => 
      t.id === drawnToken.id ? { ...t, status: 'BAG' } : t
    ));

    const timestamp = new Date().toLocaleTimeString();
    const isKorean = language === 'ko';
    
    setHistory(prev => [
      ...prev,
      { 
        time: timestamp, 
        text: isKorean 
          ? `성장단계: 여왕 토큰 발생. 여왕 주머니 회수, 인트루더 알 +1.` 
          : `DEVELOPMENT: Queen token. Returned Queen to bag, added 1 Egg to board.`, 
        type: 'evolve' 
      }
    ]);
    setDrawnToken(null);
    playClick();
  };

  // Adjust quantities manually (+ / -)
  const handleUpdateQuantity = (token, delta) => {
    if (isDrawing) return;
    const isKorean = language === 'ko';
    
    if (delta > 0) {
      const poolTokens = tokens.filter(t => t.type === token && t.status === 'POOL');
      if (poolTokens.length === 0) {
        const onBoardCount = getBoardCount(token);
        if (onBoardCount > 0) {
          alert(isKorean
            ? `경고: 공급처에 남은 [${getTokenKoName(token)}] 토큰이 없습니다. (현재 보드판에 ${onBoardCount}개 출현 중 — 정비통로로 들어갔다면 아래 '보드판 활성 인트루더' 패널에서 주머니 복귀를 눌러주세요.)`
            : `WARNING: No [${token.toUpperCase()}] tokens left in supply. (${onBoardCount} currently on board — if it entered a Technical Corridor, return it from the Active on Board panel below.)`
          );
        } else {
          alert(isKorean 
            ? `경고: [${getTokenKoName(token)}] 토큰은 컴포넌트 제한(최대 ${TOKEN_LIMITS[token]}개)을 초과해 주머니에 추가할 수 없습니다.` 
            : `WARNING: [${token.toUpperCase()}] token count cannot exceed the physical limit of ${TOKEN_LIMITS[token]} in the bag.`
          );
        }
        return;
      }
      
      saveStateForUndo(tokens, history);
      
      // Randomly pick a token from pool to maintain value randomness
      const toAdd = pickRandom(poolTokens);
      setTokens(prev => prev.map(t => 
        t.id === toAdd.id ? { ...t, status: 'BAG' } : t
      ));
      
      const timestamp = new Date().toLocaleTimeString();
      const valueSuffix = toAdd.value ? ` (기습치: ${toAdd.value})` : '';
      const newCount = getBagCount(token) + 1;
      
      setHistory(prev => [
        ...prev,
        {
          time: timestamp,
          text: isKorean 
            ? `수동 조정: [${getTokenKoName(token)}${valueSuffix}] +1 추가 (최종 잔량: ${newCount}개)`
            : `MANUAL OVERRIDE: +1 ${token.toUpperCase()}${valueSuffix} (Total: ${newCount})`,
          type: 'edit'
        }
      ]);
    } else {
      const bagTokens = tokens.filter(t => t.type === token && t.status === 'BAG');
      if (bagTokens.length === 0) return;
      
      saveStateForUndo(tokens, history);
      
      // Randomly pick a token from bag to remove
      const toRemove = pickRandom(bagTokens);
      setTokens(prev => prev.map(t => 
        t.id === toRemove.id ? { ...t, status: 'POOL' } : t
      ));
      
      const timestamp = new Date().toLocaleTimeString();
      const valueSuffix = toRemove.value ? ` (기습치: ${toRemove.value})` : '';
      const newCount = bagTokens.length - 1;
      
      setHistory(prev => [
        ...prev,
        {
          time: timestamp,
          text: isKorean 
            ? `수동 조정: [${getTokenKoName(token)}${valueSuffix}] -1 제거 (최종 잔량: ${newCount}개)`
            : `MANUAL OVERRIDE: -1 ${token.toUpperCase()}${valueSuffix} (Total: ${newCount})`,
          type: 'edit'
        }
      ]);
    }
    playClick();
  };

  const handleResetGame = () => {
    if (confirm(t('confirmReset'))) {
      if (drawTimeoutRef.current) {
        clearTimeout(drawTimeoutRef.current);
        drawTimeoutRef.current = null;
      }
      setIsDrawing(false);
      setGameState('SETUP');
      setUndoStack([]);
      setHistory([]);
      setDrawnToken(null);
      setTokens(INITIAL_PHYSICAL_TOKENS);
      playPneumatic();
    }
  };

  // Render expected surprise attack probabilities based on public board state (excluding spawned tokens)
  const renderExpectedProbabilities = (typeId) => {
    const totalMax = typeId === 'adult' ? { 2: 4, 3: 5, 4: 3 } : { 3: 1, 4: 1 };
    const values = typeId === 'adult' ? [2, 3, 4] : [3, 4];
    
    // Count tokens currently on board (spawned)
    const spawnedTokens = tokens.filter(t => t.type === typeId && t.status === 'BOARD');
    const spawnedCounts = { 2: 0, 3: 0, 4: 0 };
    spawnedTokens.forEach(t => {
      spawnedCounts[t.value] = (spawnedCounts[t.value] || 0) + 1;
    });
    
    // Calculate remaining (in bag + pool)
    const remainingCounts = {};
    let totalRemaining = 0;
    values.forEach(v => {
      remainingCounts[v] = Math.max(0, totalMax[v] - spawnedCounts[v]);
      totalRemaining += remainingCounts[v];
    });
    
    if (totalRemaining === 0) {
      return <span className="stat-prob-value zero">N/A</span>;
    }
    
    return values.map(v => {
      const count = remainingCounts[v];
      const pct = ((count / totalRemaining) * 100).toFixed(0);
      return (
        <span key={v} className="stat-prob-value">
          [{v}] {pct}%
        </span>
      );
    });
  };

  return (
    <div className="app-container">
      {/* Top Navbar HUD */}
      <header className="ship-header">
        <div className="title-area">
          <h1><span>NEMESIS</span> // {t('title')}</h1>
          <div className="title-subtitle">{t('subtitle')}</div>
        </div>

        <div className="hud-system-stats">
          <div className="stat-box">
            <span className="label">{t('shipStatus')}:</span>
            <span className="value nominal">{t('nominal')}</span>
          </div>
          <div className="stat-box">
            <span className="label">{t('reactorTemp')}:</span>
            <span className="value">415°C</span>
          </div>
          <div className="stat-box">
            <span className="label">{t('secTimer')}:</span>
            <span className="value">{shipTime}</span>
          </div>
        </div>

        <div className="hud-controls-toolbar">
          <button className="btn-hud-tool" onClick={toggleLanguage}>
            🌐 {language === 'en' ? '한국어' : 'ENGLISH'}
          </button>
          <button className="btn-hud-tool" onClick={() => setIsRulesOpen(true)}>
            📖 {t('manual')}
          </button>
          <button className={`btn-hud-tool ${isMuted ? 'active' : ''}`} onClick={toggleMute}>
            {isMuted ? `🔇 ${t('muted')}` : `🔊 ${t('audio')}`}
          </button>
          {gameState === 'PLAYING' && (
            <>
              <button 
                className="btn-hud-tool" 
                onClick={handleUndo} 
                disabled={undoStack.length === 0 || isDrawing}
                title="Undo last action"
              >
                ↩️ {t('undo')} ({undoStack.length})
              </button>
              <button className="btn-hud-tool" onClick={handleResetGame} title="Reset telemetry">
                ⚠️ {t('reset')}
              </button>
            </>
          )}
        </div>
      </header>

      {/* SETUP PHASE SCREEN */}
      {gameState === 'SETUP' ? (
        <main className="setup-panel">
          <h2>{t('initTitle')}</h2>
          <p className="setup-description">{t('initDesc')}</p>

          <div className="setup-section">
            <h3>{t('selectPlayers')}</h3>
            <div className="player-selector-grid">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  className={`btn-player-select ${playerCount === num ? 'active' : ''}`}
                  onClick={() => { setPlayerCount(num); playClick(); }}
                >
                  {num}P
                </button>
              ))}
            </div>
          </div>

          <div className="setup-section">
            <h3>{t('startingBag')}</h3>
            <div className="starting-bag-preview">
              <div className="starting-bag-grid">
                <div className="preview-item" style={{ color: 'var(--color-gray)' }}>
                  <div className="preview-dot" />
                  <span>1x {language === 'ko' ? '공허' : 'Blank'}</span>
                </div>
                <div className="preview-item" style={{ color: 'var(--color-purple)' }}>
                  <div className="preview-dot" />
                  <span>4x {language === 'ko' ? '애벌레' : 'Larva'}</span>
                </div>
                <div className="preview-item" style={{ color: 'var(--color-amber)' }}>
                  <div className="preview-dot" />
                  <span>1x {language === 'ko' ? '아성체' : 'Creeper'}</span>
                </div>
                <div className="preview-item" style={{ color: 'var(--color-red)' }}>
                  <div className="preview-dot" />
                  <span>{3 + playerCount}x {language === 'ko' ? '성체' : 'Adult'}</span>
                </div>
                <div className="preview-item" style={{ color: 'var(--color-red)' }}>
                  <div className="preview-dot" style={{ backgroundColor: '#ff0055' }} />
                  <span>0x {language === 'ko' ? '완성체' : 'Breeder'}</span>
                </div>
                <div className="preview-item" style={{ color: 'var(--color-green)' }}>
                  <div className="preview-dot" />
                  <span>1x {language === 'ko' ? '여왕' : 'Queen'}</span>
                </div>
              </div>
            </div>
          </div>

          <button className="btn-initialize-game" onClick={handleInitializeGame}>
            {t('initBtn')}
          </button>
        </main>
      ) : (
        /* PLAYING PHASE SCREEN */
        <>
          <main className="dashboard-grid">
            {/* LEFT CONTAINER: CONTAINMENT BAG CHAMBER */}
            <section className="hud-panel">
              <div className="panel-header">
                <h2>{t('chamberTitle')}</h2>
                <div className="panel-sub">{t('drawsRemaining')}: {totalTokens}</div>
              </div>

              <div className="chamber-container">
                {/* Visual Bag Representation */}
                {!drawnToken && (
                  <div className={`containment-chamber ${isDrawing ? 'drawing' : ''}`}>
                    <div className="chamber-ring-outer" />
                    <div className="chamber-ring-inner" />
                    <div className="chamber-core">
                      <div className="chamber-icon-wrapper">
                        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M50 20 L25 35 V75 L50 90 L75 75 V35 Z" stroke="currentColor" strokeWidth="2.5" fill="none" />
                          <circle cx="50" cy="52" r="12" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
                        </svg>
                      </div>
                      <div className="chamber-status-text">
                        {isDrawing ? t('analyzing') : t('contained')}
                      </div>
                    </div>
                  </div>
                )}

                {/* Drawn Token Detail Card */}
                {drawnToken && !isDrawing && (
                  <div className="drawn-result-card">
                    <div className={`drawn-type-badge ${drawMode === 'DEVELOPMENT' ? 'dev-phase' : 'standard'}`}>
                      {drawMode === 'DEVELOPMENT' ? t('devBadge') : t('encounterBadge')}
                    </div>

                    {/* Physical style glowing token */}
                    <div
                      className="token-circle"
                      style={{
                        backgroundColor: INTRUDER_TYPES.find(t => t.id === drawnToken.type).color,
                        boxShadow: `0 0 25px ${INTRUDER_TYPES.find(t => t.id === drawnToken.type).glow}`
                      }}
                    >
                      <div className="token-circle-inner" style={{ color: INTRUDER_TYPES.find(t => t.id === drawnToken.type).color }}>
                        <TokenIcon id={drawnToken.type} />
                        {drawnToken.value !== null && (
                          <div className="token-value-indicator">
                            {drawnToken.value}
                          </div>
                        )}
                      </div>
                    </div>

                    <h3 className="drawn-token-title" style={{ color: INTRUDER_TYPES.find(t => t.id === drawnToken.type).color }}>
                      {INTRUDER_TYPES.find(t => t.id === drawnToken.type).name[language].toUpperCase()}
                    </h3>
                    <div className="drawn-token-threat">
                      {t('threat')}: <span style={{ color: INTRUDER_TYPES.find(t => t.id === drawnToken.type).color }}>
                        {INTRUDER_TYPES.find(t => t.id === drawnToken.type).threat[language]}
                      </span>
                    </div>

                    {/* Standard details */}
                    <div className="drawn-rule-box" style={{ borderLeftColor: INTRUDER_TYPES.find(t => t.id === drawnToken.type).color }}>
                      <h4>{t('telemetry')}</h4>
                      <p>{INTRUDER_TYPES.find(t => t.id === drawnToken.type).description[language]}</p>
                      {drawnToken.value !== null && (
                        <p style={{ marginTop: '0.4rem', fontWeight: 'bold' }}>
                          {language === 'ko' 
                            ? `⚠️ 토큰 뒷면 기습치: ${drawnToken.value} (손패 카드 장수가 ${drawnToken.value}장보다 적을 시 기습공격 발동!)` 
                            : `⚠️ Token Combat Value: ${drawnToken.value} (Surprise Attack triggers if player hand size < ${drawnToken.value}!)`}
                        </p>
                      )}
                      {drawMode === 'STANDARD' && drawnToken.type === 'blank' && (
                        <p style={{ marginTop: '0.4rem', fontWeight: 'bold', color: totalTokens === 0 ? 'var(--color-amber)' : 'var(--color-cyan)' }}>
                          {totalTokens === 0
                            ? (language === 'ko'
                                ? '⚠️ 주머니의 마지막 토큰! 연결된 모든 통로에 소음 마커를 놓고, 성체 토큰 1개를 주머니에 추가한 뒤 공허 토큰을 회수합니다.'
                                : '⚠️ LAST TOKEN IN BAG! Place Noise markers in all connected corridors, add 1 Adult token to the bag, and return Blank.')
                            : (language === 'ko'
                                ? '연결된 모든 통로에 소음 마커를 1개씩 놓고, 공허 토큰을 주머니로 되돌려놓습니다.'
                                : 'Place 1 Noise marker in each connected corridor and return the Blank token to the bag.')}
                        </p>
                      )}
                    </div>

                    {/* Development Phase Special Rule Text overlay */}
                    {drawMode === 'DEVELOPMENT' && (
                      <div className="drawn-rule-box dev-rule">
                        <h4>{t('evoRules')}</h4>
                        {drawnToken.type === 'blank' && <p>{language === 'ko' ? '공허 토큰: 주머니에 성체 토큰 1개를 추가하고 공허는 회수합니다.' : 'Add 1 Adult token to the bag. Return the Blank token to the bag.'}</p>}
                        {drawnToken.type === 'larva' && <p>{language === 'ko' ? '애벌레 진화: 애벌레를 제거하고 성체 토큰 1개를 주머니에 추가합니다.' : 'Evolve Larva: Remove Larva from bag. Add 1 Adult token to the bag.'}</p>}
                        {drawnToken.type === 'creeper' && <p>{language === 'ko' ? '아성체 진화: 아성체를 제거하고 완성체 토큰 1개를 주머니에 추가합니다.' : 'Evolve Creeper: Remove Creeper from bag. Add 1 Breeder token to the bag.'}</p>}
                        {['adult', 'breeder'].includes(drawnToken.type) && <p>{language === 'ko' ? '성체/완성체: 토큰을 주머니로 회수합니다. 전투 중이 아닌 모든 플레이어들은 주사위를 굴려 소음 판정을 수행하십시오.' : 'Return the token to the bag. All players NOT in combat perform a Noise Roll.'}</p>}
                        {drawnToken.type === 'queen' && <p>{language === 'ko' ? '여왕: 캐릭터가 둥지(Nest) 방에 있다면 여왕 조우를 시작합니다. 둥지에 아무도 없거나 이미 여왕이 밖으로 나와 있다면 알 1개를 추가하고 여왕은 주머니로 회수합니다.' : 'If there is any Character in the Nest room, spawn Queen encounter. Otherwise, add 1 Egg to board and return Queen to bag.'}</p>}
                      </div>
                    )}

                    {/* Interactive Tactical buttons for drawn tokens */}
                    <div className="drawn-decision-actions">
                      {drawMode === 'DEVELOPMENT' ? (
                        /* Development Mode Options (Deterministic evolution or special choices) */
                        <>
                          {drawnToken.type === 'blank' && (
                            <button className="btn-decision primary" onClick={handleBlankDevelopment}>
                              ⚙️ {t('applyEvo')} (공허 ➕ 성체)
                            </button>
                          )}
                          {drawnToken.type === 'larva' && (
                            <button className="btn-decision primary" onClick={handleEvolveLarva}>
                              ⚙️ {t('applyEvo')} (애벌레 ➡️ 성체)
                            </button>
                          )}
                          {drawnToken.type === 'creeper' && (
                            <button className="btn-decision primary" onClick={handleEvolveCreeper}>
                              ⚙️ {t('applyEvo')} (아성체 ➡️ 완성체)
                            </button>
                          )}
                          {['adult', 'breeder'].includes(drawnToken.type) && (
                            <button className="btn-decision primary" onClick={handleReturnToBag}>
                              🔄 {t('returnToken')} ({language === 'ko' ? '성체/완성체 회수 & 소음 판정' : 'Return & Noise Roll'})
                            </button>
                          )}
                          {drawnToken.type === 'queen' && (
                            <>
                              <button className="btn-decision primary" onClick={handleQueenEggDevelopment}>
                                🥚 {language === 'ko' ? '둥지 안전: 알 추가 & 여왕 회수' : 'NEST SAFE: Add Egg & Return Queen'}
                              </button>
                              <button className="btn-decision warning-action" onClick={handleKeepOut}>
                                👾 {language === 'ko' ? '둥지 조우: 여왕 보드판 소환' : 'NEST COMBAT: Spawn Queen'}
                              </button>
                            </>
                          )}
                        </>
                      ) : drawnToken.type === 'blank' ? (
                        /* Standard Mode Blank Token - Must always return to bag (+1 Adult if last token) */
                        totalTokens === 0 ? (
                          <button className="btn-decision primary" onClick={handleBlankLastEncounter}>
                            ⚙️ {t('returnBlankLast')}
                          </button>
                        ) : (
                          <button className="btn-decision primary" onClick={handleReturnToBag}>
                            🔄 {t('returnBlank')}
                          </button>
                        )
                      ) : (
                        /* Standard Mode Options (Encounter) - Intruder token */
                        <>
                          <button className="btn-decision primary" onClick={handleKeepOut}>
                            👾 {t('keepOut')}
                          </button>
                          <button className="btn-decision warning-action" onClick={handleReturnToBag}>
                            🔄 {t('returnToken')}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* Primary draw actions buttons */}
                {!drawnToken && !isDrawing && (
                  <div className="draw-actions-row">
                    <button
                      className="btn-main-action btn-draw-token"
                      onClick={() => handleDrawToken('STANDARD')}
                      disabled={totalTokens === 0}
                    >
                      ☠️ {t('drawIntruder')}
                    </button>
                    <button
                      className="btn-main-action btn-dev-bag"
                      onClick={() => handleDrawToken('DEVELOPMENT')}
                      disabled={totalTokens === 0}
                    >
                      ⚙️ {t('bagDev')}
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* RIGHT CONTAINER: DENSITY MATRIX (BAG INVENTORY & PROBABILITY BARS) */}
            <section className="hud-panel">
              <div className="panel-header">
                <h2>{t('densityTitle')}</h2>
                <div className="panel-sub">{t('densityDesc')}</div>
              </div>

              <div className="inventory-list">
                {INTRUDER_TYPES.map((type) => {
                  const qty = getBagCount(type.id);
                  const prob = getProbability(type.id);

                  return (
                    <div key={type.id} className="inventory-row" style={{ borderLeft: `3px solid ${type.color}` }}>
                      {/* Glowing preview circle */}
                      <div className="inventory-mini-token" style={{ color: type.color, boxShadow: qty > 0 ? `0 0 8px ${type.glow}` : 'none' }}>
                        <div className="inventory-mini-token-inner">
                          <TokenIcon id={type.id} />
                        </div>
                      </div>

                      {/* Token details */}
                      <div className="token-info">
                        <span className="token-name-label">{type.name[language]}</span>
                        <span className="token-threat-label">
                          {language === 'ko'
                            ? `보드 ${getBoardCount(type.id)} · 공급처 ${getPoolCount(type.id)}`
                            : `BOARD ${getBoardCount(type.id)} · SUPPLY ${getPoolCount(type.id)}`}
                        </span>
                      </div>

                      {/* Edit Quantity buttons */}
                      <div className="token-edit-controls">
                        <button className="btn-edit-qty" onClick={() => handleUpdateQuantity(type.id, -1)} disabled={qty === 0}>
                          -
                        </button>
                        <span className={`qty-val ${qty === 0 ? 'zero' : ''}`}>{qty}</span>
                        <button className="btn-edit-qty" onClick={() => handleUpdateQuantity(type.id, 1)}>
                          +
                        </button>
                      </div>

                      {/* Probability bars */}
                      <div className="probability-wrapper">
                        <div className="probability-bar-bg">
                          <div
                            className="probability-bar-fill"
                            style={{
                              width: `${prob}%`,
                              backgroundColor: type.color,
                              color: type.color
                            }}
                          />
                        </div>
                        <span className={`probability-pct ${qty === 0 ? 'zero' : ''}`}>{prob}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Total Summary Footer */}
              <div className="bag-summary-footer">
                <span>{t('totalTokens')}: <span>{totalTokens}</span></span>
                <span>{t('stability')}: <span>{totalTokens > 0 ? '99.8%' : 'OFFLINE'}</span></span>
              </div>

              {/* Global Expected Probability Stats Panel */}
              <div className="global-expected-stats">
                <div className="stats-title">
                  {language === 'ko' 
                    ? '🎯 인트루더 기습치 예상 확률 (보드판 스폰 제외)' 
                    : '🎯 Expected Surprise Attack Probabilities (Excluding Board)'}
                </div>
                <div className="stats-row">
                  <div className="stats-label">{language === 'ko' ? '성체 기습치 확률:' : 'Adult Surprise:'}</div>
                  <div className="stats-values">
                    {renderExpectedProbabilities('adult')}
                  </div>
                </div>
                <div className="stats-row">
                  <div className="stats-label">{language === 'ko' ? '완성체 기습치 확률:' : 'Breeder Surprise:'}</div>
                  <div className="stats-values">
                    {renderExpectedProbabilities('breeder')}
                  </div>
                </div>
              </div>
            </section>
          </main>

          {/* ACTIVE ON BOARD INTRUDERS PANEL */}
          <section className="hud-panel board-panel">
            <div className="panel-header">
              <h2>👾 {t('boardTitle')}</h2>
              <div className="panel-sub">
                {language === 'ko' ? `보드판 출현 중: ${boardTokens.length}개` : `ACTIVE: ${boardTokens.length}`}
              </div>
            </div>
            <p className="board-panel-desc">{t('boardDesc')}</p>

            {boardTokens.length === 0 ? (
              <div className="board-empty-state">{t('boardEmpty')}</div>
            ) : (
              <div className="board-tokens-grid">
                {boardTokens.map((token) => {
                  const typeMeta = INTRUDER_TYPES.find(t => t.id === token.type);
                  return (
                    <div
                      key={token.id}
                      className="board-token-card"
                      style={{ borderLeft: `3px solid ${typeMeta.color}` }}
                    >
                      <div className="board-token-info">
                        <div
                          className="inventory-mini-token"
                          style={{ color: typeMeta.color, boxShadow: `0 0 8px ${typeMeta.glow}` }}
                        >
                          <div className="inventory-mini-token-inner">
                            <TokenIcon id={token.type} />
                          </div>
                        </div>
                        <div className="board-token-meta">
                          <span className="board-token-name" style={{ color: typeMeta.color }}>
                            {typeMeta.name[language]}
                          </span>
                          {token.value !== null && (
                            <span className="board-token-value">
                              {language === 'ko' ? `기습치: ${token.value}` : `SURPRISE: ${token.value}`}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="board-token-actions">
                        <button
                          className="btn-board-action retreat"
                          onClick={() => handleBoardRetreatToBag(token.id)}
                          disabled={isDrawing}
                          title={t('boardRetreat')}
                        >
                          🕳️ {t('boardRetreat')}
                        </button>
                        <button
                          className="btn-board-action kill"
                          onClick={() => handleBoardKillToPool(token.id)}
                          disabled={isDrawing}
                          title={t('boardKill')}
                        >
                          💀 {t('boardKill')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* SYSTEM CONSOLE TERMINAL LOGS */}
          <footer className="terminal-panel">
            <div className="terminal-header">
              <span><div className="terminal-blinker" /> {t('logHeader')}</span>
              <button className="btn-clear-terminal" onClick={() => setHistory([])}>
                [ {t('clearBuffer')} ]
              </button>
            </div>
            <div className="terminal-logs" ref={logContainerRef}>
              {history.length === 0 ? (
                <div className="log-entry" style={{ color: 'var(--text-muted)' }}>
                  {t('emptyBuffer')}
                </div>
              ) : (
                history.map((log, idx) => (
                  <div key={idx} className="log-entry">
                    <span className="timestamp">[{log.time}]</span>
                    <span className={`action ${log.type || ''}`}>{log.text}</span>
                  </div>
                ))
              )}
            </div>
          </footer>
        </>
      )}

      {/* RULES REFERENCE MODAL OVERLAY */}
      {isRulesOpen && (
        <div className="rules-reference-overlay" onClick={() => setIsRulesOpen(false)}>
          <div className="rules-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rules-modal-header">
              <h3>{t('rulesManualTitle')}</h3>
              <button className="btn-close-modal" onClick={() => setIsRulesOpen(false)}>
                &times;
              </button>
            </div>
            <div className="rules-modal-content">
              <section>
                <h4>{t('rulesSection1')}</h4>
                <p>{t('rulesSection1Text')}</p>
                <ul>
                  <li>1x <span className="highlight-cyan">{language === 'ko' ? '공허(Blank)' : 'Blank'}</span></li>
                  <li>4x <span style={{ color: 'var(--color-purple)' }}>{language === 'ko' ? '애벌레(Larva)' : 'Larva'}</span></li>
                  <li>1x <span className="highlight-amber">{language === 'ko' ? '아성체(Creeper)' : 'Creeper'}</span></li>
                  <li>1x <span className="highlight-green">{language === 'ko' ? '여왕(Queen)' : 'Queen'}</span></li>
                  <li>{3 + playerCount}x <span className="highlight-red">{language === 'ko' ? '성체(Adult)' : 'Adult'}</span> ({language === 'ko' ? `기본 3개 + 플레이어 인원수 ${playerCount}개` : `3 + player count ${playerCount}`})</li>
                </ul>
              </section>

              <section>
                <h4>{t('rulesSection2')}</h4>
                <p>{t('rulesSection2Text')}</p>
                <ul>
                  <li><strong className="highlight-cyan">{language === 'ko' ? '공허(Blank):' : 'Blank:'}</strong> {language === 'ko' ? '성체 토큰 1개를 주머니에 추가하고, 뽑은 공허 토큰을 주머니로 되돌려놓습니다.' : 'Add 1 Adult token to the bag. Return the Blank token to the bag.'}</li>
                  <li><strong style={{ color: 'var(--color-purple)' }}>{language === 'ko' ? '애벌레(Larva):' : 'Larva:'}</strong> {language === 'ko' ? '애벌레를 제거하고 성체 토큰 1개를 주머니에 추가합니다.' : 'Evolve Larva. Remove the Larva token from the bag and add 1 Adult token to the bag.'}</li>
                  <li><strong className="highlight-amber">{language === 'ko' ? '아성체(Creeper):' : 'Creeper:'}</strong> {language === 'ko' ? '아성체를 제거하고 완성체 토큰 1개를 주머니에 추가합니다.' : 'Evolve Creeper. Remove the Creeper token from the bag and add 1 Breeder token to the bag.'}</li>
                  <li><strong className="highlight-red">{language === 'ko' ? '성체(Adult) / 완성체(Breeder):' : 'Adult / Breeder:'}</strong> {language === 'ko' ? '토큰을 주머니로 회수합니다. 전투 중이 아닌 모든 플레이어들은 주사위를 굴려 소음 판정을 수행합니다.' : 'Return the token to the bag. All players who are not in Combat must immediately perform a Noise Roll.'}</li>
                  <li><strong className="highlight-green">{language === 'ko' ? '여왕(Queen):' : 'Queen:'}</strong> {language === 'ko' ? '캐릭터 중 누구라도 둥지(Nest) 방에 있다면 여왕을 둥지에 소환하고 조우를 해결합니다(여왕 토큰은 보드판으로 이동). 둥지에 아무도 없다면 알 1개를 추가하고 여왕은 주머니로 회수합니다.' : 'If any character is inside the Nest room, spawn the Queen in the Nest and resolve an Encounter (keep Queen token on board). Otherwise, add 1 Egg token to the board and return the Queen to the bag.'}</li>
                </ul>
              </section>

              <section>
                <h4>{t('rulesSection3')}</h4>
                <p>{t('rulesSection3Text')}</p>
                <ul>
                  <li>{t('rulesEncounter1')}</li>
                  <li>{t('rulesEncounter2')}</li>
                  <li>{t('rulesEncounter3')}</li>
                </ul>
              </section>

              <section>
                <h4>{language === 'ko' ? '4. 보드판 인트루더 복귀 및 제거 규칙' : '4. Board Intruder Retreat & Death Rules'}</h4>
                <ul>
                  <li>
                    <strong className="highlight-cyan">{language === 'ko' ? '정비통로 도주 (주머니 복귀):' : 'Technical Corridors (Return to Bag):'}</strong>{' '}
                    {language === 'ko'
                      ? '보드판의 인트루더가 이동 중 정비통로 입구로 들어가면 피규어와 부상 마커를 제거하고, 해당 인트루더의 토큰을 다시 주머니에 넣습니다.'
                      : 'When an Intruder moves into a Technical Corridor entrance, remove its miniature and injury markers, and return its token back into the Intruder bag.'}
                  </li>
                  <li>
                    <strong className="highlight-red">{language === 'ko' ? '처치 / 애벌레 기생 (공급처 반환):' : 'Killed / Larva Infestation (Return to Supply):'}</strong>{' '}
                    {language === 'ko'
                      ? '보드판에서 인트루더가 처치되거나 애벌레가 캐릭터 몸속에 침투하면, 그 토큰은 주머니가 아닌 공급처(Pool)로 되돌려놓습니다.'
                      : 'When an Intruder is killed or a Larva infests a character, return its token to the general supply pool (not directly into the bag).'}
                  </li>
                </ul>
              </section>

              <section>
                <h4>{language === 'ko' ? '5. 컴포넌트 공급처 제한 및 기습치 구성' : '5. Component Supply Limits & Attack Values'}</h4>
                <p>
                  {language === 'ko' 
                    ? '네메시스는 물리 토큰 구성품 개수로 주머니 및 공급처 총량이 제한됩니다. 각 토큰 뒷면에는 조우 시 사용되는 기습공격 수치(1~4)가 인쇄되어 있습니다.' 
                    : 'Nemesis tokens are strictly limited by physical limits. Each token type has a printed combat surprise attack value (1 to 4) on its back.'}
                </p>
                <ul>
                  <li>{language === 'ko' ? '공허 토큰: 총 1개 (기습공격 판정 없음)' : 'Blank token: Max 1 (No attack value)'}</li>
                  <li>{language === 'ko' ? '애벌레 토큰: 총 8개 (기습치: 전부 1)' : 'Larva token: Max 8 (Value: all 1)'}</li>
                  <li>{language === 'ko' ? '아성체 토큰: 총 3개 (기습치: 전부 1)' : 'Creeper token: Max 3 (Value: all 1)'}</li>
                  <li>{language === 'ko' ? '성체 토큰: 총 12개 (기습치 2: 4개 | 기습치 3: 5개 | 기습치 4: 3개)' : 'Adult token: Max 12 (Value 2: 4x | Value 3: 5x | Value 4: 3x)'}</li>
                  <li>{language === 'ko' ? '완성체 토큰: 총 2개 (기습치 3: 1개 | 기습치 4: 1개)' : 'Breeder token: Max 2 (Value 3: 1x | Value 4: 1x)'}</li>
                  <li>{language === 'ko' ? '여왕 토큰: 총 1개 (기습치: 4)' : 'Queen token: Max 1 (Value: 4)'}</li>
                </ul>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
