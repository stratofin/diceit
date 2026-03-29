import { useState, useEffect, useRef } from "react";
import * as THREE from 'three';

// inject Google Fonts once
if (typeof document !== "undefined" && !document.getElementById("dice-gf")) {
  const l = document.createElement("link");
  l.id = "dice-gf"; l.rel = "stylesheet";
  l.href = "https://fonts.googleapis.com/css2?family=Boogaloo&family=Space+Mono:wght@400;700&display=swap";
  document.head.appendChild(l);
}

const FC  = ["#FF4D6D","#FFE338","#00E5CC","#BD68FF"];
const FTX = ["#fff","#fff","#fff","#fff"]; // all white
const FC3 = [0xFF4D6D, 0xFFE338, 0x00E5CC, 0xBD68FF]; // Three.js hex

/* ── Bilingual achievements ── */
const ACH = [
  { n:10,   title:{zh:"骰子新手",   en:"Rookie Roller"},   emoji:"🎲", color:"#A8B2FF" },
  { n:50,   title:{zh:"決定達人",   en:"Decision Maker"},  emoji:"⚡", color:"#FFE338" },
  { n:100,  title:{zh:"命運玩家",   en:"Fate Player"},     emoji:"🌟", color:"#00E5CC" },
  { n:300,  title:{zh:"骰子狂人",   en:"Dice Maniac"},     emoji:"🔥", color:"#FF8C42" },
  { n:500,  title:{zh:"傳奇決策者", en:"Legend"},          emoji:"👑", color:"#FF4D6D" },
  { n:1000, title:{zh:"骰　　神",   en:"Dice God"},        emoji:"🌈", color:"#BD68FF" },
];
const getCurAch  = t => ACH.reduce((a,c) => t >= c.n ? c : a, null);
const getNextAch = t => ACH.find(a => t < a.n) || null;

/* ── i18n translations ── */
const LANG = {
  zh: {
    idLabel:      '你的 ID（選填）',
    idPlaceholder:'名字 / IG / X ID ...',
    anonToggle:   '以匿名繼續（決定紀錄仍公開）',
    startBtn:     '開始擲骰',
    globalCount:  n => `全球已有 ${n} 筆決定紀錄`,
    anon:         '匿名',
    userFallback: '使用者',
    records:      '📜 紀錄',
    sessionStat:  '本次',
    totalStat:    '累計',
    globalStat:   '全球',
    optLabel:     i => `選項 ${i+1}`,
    rolling:      '擲骰中 ···',
    decided:      '骰子決定了 ✨',
    doIt:         'DO IT',
    minOpts:      '至少填入 2 個選項',
    rollAgain:    '🔄 再決定一次',
    shareTitle:   '分享這個決定',
    nextAch:      '下個成就：',
    legend:       '傳說最高境界！',
    achUnlock:    '成就解鎖',
    histTitle:    '📜 全球決定紀錄',
    histClose:    '關閉',
    histEmpty:    '還沒有任何紀錄',
    backBtn:      '上一頁',
  },
  en: {
    idLabel:      'Your ID (optional)',
    idPlaceholder:'Name / IG / X handle ...',
    anonToggle:   'Continue anonymously (records still public)',
    startBtn:     'Start Rolling',
    globalCount:  n => `${n} decisions made globally`,
    anon:         'Anon',
    userFallback: 'User',
    records:      '📜 Records',
    sessionStat:  'Session',
    totalStat:    'Total',
    globalStat:   'Global',
    optLabel:     i => `Option ${i+1}`,
    rolling:      'Rolling ···',
    decided:      'Dice decided ✨',
    doIt:         'DO IT',
    minOpts:      'Fill in at least 2 options',
    rollAgain:    '🔄 Roll Again',
    shareTitle:   'Share this decision',
    nextAch:      'Next: ',
    legend:       'Legendary status!',
    achUnlock:    'Achievement Unlocked',
    histTitle:    '📜 Global Records',
    histClose:    'Close',
    histEmpty:    'No records yet',
    backBtn:      'Back',
  },
};

/* ── AI 主題分析引擎 ── */
const THEME_RULES = [
  { theme:'飲食', emoji:'🍜', color:'#FF8C42',
    words:['吃','食','餐','飯','麵','粥','湯','鍋','燒','炒','煮','炸','烤','蒸','咖啡','奶茶','茶','酒','啤','飲料','珍珠','果汁','拿鐵','火鍋','燒烤','壽司','拉麵','炸雞','便當','小吃','甜點','蛋糕','披薩','漢堡','三明治','沙拉','早餐','午餐','晚餐','宵夜','消夜','buffet','自助餐','外送','外帶','內用','豆漿','牛奶','滷味','關東煮','包子','饅頭','水餃','米'] },
  { theme:'娛樂', emoji:'🎮', color:'#BD68FF',
    words:['電影','遊戲','game','ktv','唱歌','音樂','concert','演唱會','live','表演','劇場','夜店','pub','bar','酒吧','桌遊','密室','逃脫','展覽','博物館','動物園','水族館','遊樂園','動漫','漫畫','追劇','Netflix','youtube','串流','撞球','電玩','手遊','switch','ps5','電競','棋','麻將'] },
  { theme:'旅遊', emoji:'✈️', color:'#00E5CC',
    words:['旅遊','旅行','出遊','景點','觀光','度假','出國','飯店','民宿','背包','海邊','海灘','山','登山','爬山','露營','國外','台北','台中','高雄','花蓮','台東','墾丁','宜蘭','澎湖','日本','韓國','泰國','歐洲','東京','大阪','首爾','曼谷','峇里','新加坡','香港'] },
  { theme:'購物', emoji:'🛍️', color:'#FFE338',
    words:['買','購物','逛街','百貨','商場','mall','網購','蝦皮','pchome','momo','yahoo','服裝','衣服','包包','鞋子','配件','手錶','珠寶','3c','手機','電腦','平板','家電','傢俱','文具','書'] },
  { theme:'健身', emoji:'💪', color:'#4ADE80',
    words:['運動','健身','gym','跑步','慢跑','游泳','騎車','單車','瑜珈','yoga','普拉提','籃球','羽球','網球','足球','棒球','乒乓','桌球','打球','排球','健走','hiking','有氧','重訓','伸展','重量'] },
  { theme:'工作', emoji:'💼', color:'#A8B2FF',
    words:['工作','開會','會議','報告','企劃','專案','project','簡報','提案','加班','職場','面試','履歷','求職','跳槽','創業','客戶','業務','行銷','設計','開發','code','coding','debug','部署'] },
  { theme:'學習', emoji:'📚', color:'#60A5FA',
    words:['學','課','讀書','考試','複習','練習','研究','上課','補習','論文','作業','英文','日文','韓文','法文','語言','證照','檢定','托福','雅思','學校','大學','研究所'] },
  { theme:'感情', emoji:'❤️', color:'#FF4D6D',
    words:['告白','約會','交往','分手','結婚','求婚','戀愛','曖昧','喜歡','愛','男友','女友','伴侶','另一半','曖昧','暗戀','追','告','相親','交友','配對'] },
  { theme:'財務', emoji:'💰', color:'#FBBF24',
    words:['錢','存款','投資','股票','基金','ETF','理財','消費','預算','薪水','收入','存錢','花費','刷卡','貸款','保險','記帳','節省','加薪','副業','被動收入'] },
  { theme:'美容', emoji:'💄', color:'#F9A8D4',
    words:['美容','保養','護膚','化妝','彩妝','美甲','做臉','髮型','剪髮','燙髮','染髮','美髮','Spa','按摩','美體','眉','睫毛','美白'] },
  { theme:'家居', emoji:'🏠', color:'#86EFAC',
    words:['清潔','打掃','整理','收納','裝潢','佈置','傢俱','家具','家電','洗衣','煮飯','搬家','租屋','買房','修繕','園藝','種植','養寵','寵物','貓','狗'] },
  { theme:'社交', emoji:'👥', color:'#C084FC',
    words:['朋友','聚餐','聚會','派對','party','同學','同事','家人','家庭','聚','見面','約','認識','交友','社群','IG','FB','抖音'] },
  { theme:'交通', emoji:'🚗', color:'#93C5FD',
    words:['開車','搭車','捷運','公車','計程車','uber','taxi','騎車','機車','腳踏車','飛機','高鐵','台鐵','船','交通','通勤','停車'] },
];

function analyzeTheme(choices) {
  const text = choices.filter(c => c?.trim()).join(' ');
  let bestRule = null;
  let maxScore = 0;

  for (const rule of THEME_RULES) {
    const score = rule.words.reduce((s, w) => s + (text.includes(w) ? 1 : 0), 0);
    if (score > maxScore) { maxScore = score; bestRule = rule; }
  }

  // fallback: 選項長度相近 → 生活類
  return bestRule
    ? { theme: bestRule.theme, emoji: bestRule.emoji, color: bestRule.color }
    : { theme: '生活', emoji: '🎲', color: '#A8B2FF' };
}

/* ── Welcome-page logo: black/grey/white rotating tetrahedron ── */
const GC3 = [0x111111, 0x444444, 0x888888, 0xcccccc]; // dark → light
const GCT = ['#ffffff', '#ffffff', '#ffffff', '#ffffff']; // number colours – all white

function LogoTetra() {
  const mountRef = useRef(null);
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const S = 120;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(S, S);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0.4, 5.6);

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const dir = new THREE.DirectionalLight(0xffffff, 1.1);
    dir.position.set(5, 10, 7); scene.add(dir);
    const rim = new THREE.DirectionalLight(0xffffff, 0.4);
    rim.position.set(-5, -3, -5); scene.add(rim);

    const geo = new THREE.TetrahedronGeometry(1.65, 0);
    for (let i = 0; i < 4; i++) geo.addGroup(i * 3, 3, i);
    const mats = GC3.map(c => new THREE.MeshPhongMaterial({
      color: c, shininess: 140, specular: 0xffffff,
    }));
    const mesh = new THREE.Mesh(geo, mats);
    scene.add(mesh);

    const wMesh = new THREE.Mesh(
      new THREE.TetrahedronGeometry(1.68, 0),
      new THREE.MeshBasicMaterial({ color: 0x888888, wireframe: true, transparent: true, opacity: 0.25 })
    );
    scene.add(wMesh);

    /* numbered face sprites */
    const pos = geo.attributes.position;
    for (let i = 0; i < 4; i++) {
      const a = new THREE.Vector3().fromBufferAttribute(pos, i * 3);
      const b = new THREE.Vector3().fromBufferAttribute(pos, i * 3 + 1);
      const c = new THREE.Vector3().fromBufferAttribute(pos, i * 3 + 2);
      const cent = a.clone().add(b).add(c).divideScalar(3).normalize().multiplyScalar(1.1);
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
      const ctx = cv.getContext('2d');
      ctx.font = 'bold 76px monospace';
      ctx.fillStyle = GCT[i];
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 10;
      ctx.fillText(`${i + 1}`, 64, 64);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false,
      }));
      sp.scale.set(0.9, 0.9, 1);
      sp.position.copy(cent);
      mesh.add(sp);
    }

    /* rollShake-like animation: base drift + periodic jolt every 4 s */
    let animId, t = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      t += 0.016;
      const cycle = t % 4;
      mesh.rotation.y += 0.011;
      if (cycle < 0.65) {
        const p = cycle / 0.65;
        mesh.rotation.z = Math.sin(p * Math.PI * 2) * 0.32;
        mesh.rotation.x = Math.sin(p * Math.PI) * 0.18;
      } else {
        mesh.rotation.z *= 0.91;
        mesh.rotation.x *= 0.91;
      }
      wMesh.rotation.copy(mesh.rotation);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, []);
  return <div ref={mountRef} style={{ width: 120, height: 120, display: 'inline-block' }} />;
}

/* ── Button icon: static SVG tetrahedron (black/grey/white, numbered) ── */
function TetraIcon({ size = 22 }) {
  // 2D projection: A=top, B=left, C=right, D=inner-centre
  return (
    <svg viewBox="0 0 40 38" width={size} height={size}
      style={{ display:'inline-block', verticalAlign:'middle', flexShrink:0, marginLeft:6 }}>
      {/* face 1 – left  (darkest) */}
      <polygon points="20,3 3,35 20,22" fill="#1a1a1a" stroke="#888" strokeWidth="1.4" strokeLinejoin="round"/>
      {/* face 2 – right (mid-dark) */}
      <polygon points="20,3 37,35 20,22" fill="#555"   stroke="#888" strokeWidth="1.4" strokeLinejoin="round"/>
      {/* face 3 – bottom (mid-light) */}
      <polygon points="3,35 37,35 20,22" fill="#999"   stroke="#888" strokeWidth="1.4" strokeLinejoin="round"/>
      {/* face 4 – outer frame (lightest, no fill – just the stroke outline) */}
      <polygon points="20,3 3,35 37,35"  fill="#ccc"   stroke="#bbb" strokeWidth="1.4" strokeLinejoin="round" opacity="0.18"/>
      {/* numbers – all white with shadow for readability */}
      <text x="11"  y="25" fontSize="6.5" fill="#ffffff" fontWeight="bold" fontFamily="monospace" textAnchor="middle" style={{filter:"drop-shadow(0 1px 2px rgba(0,0,0,0.8))"}}>1</text>
      <text x="29"  y="25" fontSize="6.5" fill="#ffffff" fontWeight="bold" fontFamily="monospace" textAnchor="middle" style={{filter:"drop-shadow(0 1px 2px rgba(0,0,0,0.8))"}}>2</text>
      <text x="20"  y="34" fontSize="6.5" fill="#ffffff" fontWeight="bold" fontFamily="monospace" textAnchor="middle" style={{filter:"drop-shadow(0 1px 2px rgba(0,0,0,0.8))"}}>3</text>
      <text x="20"  y="14" fontSize="6.5" fill="#ffffff" fontWeight="bold" fontFamily="monospace" textAnchor="middle" style={{filter:"drop-shadow(0 1px 2px rgba(0,0,0,0.8))"}}>4</text>
    </svg>
  );
}

/* ── canvas texture for face labels ── */
function makeLabelTex(label, textColor) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  const fs = label.length > 5 ? 36 : label.length > 3 ? 48 : 64;
  ctx.font = `bold ${fs}px "Space Mono", monospace`;
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 16;
  ctx.fillText(label, 128, 128);
  return new THREE.CanvasTexture(cv);
}

/* ── 3-D Tetrahedron ── */
function DiceSVG({ rolling, resultIndex, choices }) {
  const mountRef = useRef(null);
  const threeRef = useRef({ rolling: false, resultIndex: null, sprites: null });

  /* One-time Three.js initialisation */
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const W = 280, H = 280;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 100);
    camera.position.set(0, 0.4, 5.8);

    /* lights */
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const dir = new THREE.DirectionalLight(0xffffff, 1.1);
    dir.position.set(5, 10, 7);
    scene.add(dir);
    const pt = new THREE.PointLight(0xaa88ff, 1.0, 20);
    pt.position.set(-3, 3, 5);
    scene.add(pt);

    /* tetrahedron mesh */
    const geo = new THREE.TetrahedronGeometry(1.7, 0);
    for (let i = 0; i < 4; i++) geo.addGroup(i * 3, 3, i);

    const mats = FC3.map(c => new THREE.MeshPhongMaterial({
      color: c,
      shininess: 95,
      transparent: true,
      opacity: 0.92,
      emissive: new THREE.Color(0x000000),
    }));

    const mesh = new THREE.Mesh(geo, mats);
    scene.add(mesh);

    /* wireframe overlay */
    const wMesh = new THREE.Mesh(
      new THREE.TetrahedronGeometry(1.73, 0),
      new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.13 })
    );
    scene.add(wMesh);

    /* label sprites at each face centroid */
    const pos = geo.attributes.position;
    const getLabel = i => {
      const c = choices[i];
      if (!c?.trim()) return `${i + 1}`;
      return c.length > 7 ? c.slice(0, 6) + '…' : c;
    };

    const sprites = [];
    for (let i = 0; i < 4; i++) {
      const a = new THREE.Vector3().fromBufferAttribute(pos, i * 3);
      const b = new THREE.Vector3().fromBufferAttribute(pos, i * 3 + 1);
      const c = new THREE.Vector3().fromBufferAttribute(pos, i * 3 + 2);
      const cent = a.clone().add(b).add(c).divideScalar(3).normalize().multiplyScalar(1.12);
      const tex = makeLabelTex(getLabel(i), FTX[i]);
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
      );
      sp.scale.set(0.95, 0.95, 1);
      sp.position.copy(cent);
      mesh.add(sp);
      sprites.push(sp);
    }

    /* subtle ground shadow */
    const shadowMesh = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 40),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22 })
    );
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = -1.65;
    scene.add(shadowMesh);

    /* drag / touch interaction */
    let isDrag = false, px = 0, py = 0, vx = 0, vy = 0;
    const el = renderer.domElement;

    const onDown = e => {
      isDrag = true;
      px = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
      py = e.clientY ?? e.touches?.[0]?.clientY ?? 0;
      vx = vy = 0;
    };
    const onUp = () => { isDrag = false; };
    const onMove = e => {
      if (!isDrag) return;
      const cx = e.clientX ?? e.touches?.[0]?.clientX ?? px;
      const cy = e.clientY ?? e.touches?.[0]?.clientY ?? py;
      mesh.rotation.y += (cx - px) * 0.012;
      mesh.rotation.x += (cy - py) * 0.012;
      wMesh.rotation.copy(mesh.rotation);
      vy = (cx - px) * 0.007;
      vx = (cy - py) * 0.007;
      px = cx; py = cy;
    };
    const onTouchMove = e => { e.preventDefault(); onMove(e.touches[0]); };

    el.addEventListener('mousedown', onDown);
    el.addEventListener('touchstart', onDown, { passive: true });
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchend', onUp);
    window.addEventListener('mousemove', onMove);
    el.addEventListener('touchmove', onTouchMove, { passive: false });

    /* animation loop */
    let animId, frame = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      frame++;
      const { rolling: r, resultIndex: ri } = threeRef.current;

      if (r) {
        /* fast spin while rolling */
        mesh.rotation.y += 0.09;
        mesh.rotation.x += 0.055;
        wMesh.rotation.copy(mesh.rotation);
      } else if (!isDrag) {
        /* gentle idle drift + inertia */
        mesh.rotation.y += vy + 0.005;
        mesh.rotation.x += vx + 0.002;
        wMesh.rotation.copy(mesh.rotation);
        vx *= 0.93; vy *= 0.93;
      }

      /* face opacity & emissive glow */
      mats.forEach((mat, i) => {
        const winning = ri !== null && !r && ri === i;
        const losing  = ri !== null && !r && ri !== i;
        mat.opacity += ((losing ? 0.15 : 0.92) - mat.opacity) * 0.1;
        mat.emissive.setHex(winning ? FC3[i] : 0x000000);
        mat.emissiveIntensity = winning ? (0.28 + Math.sin(frame * 0.08) * 0.13) : 0;
      });

      /* sprite opacity mirrors face */
      sprites.forEach((sp, i) => {
        const losing = ri !== null && !r && ri !== i;
        sp.material.opacity += ((losing ? 0.1 : 0.95) - sp.material.opacity) * 0.1;
      });

      renderer.render(scene, camera);
    };
    animate();

    /* store for cross-effect access */
    threeRef.current = { rolling: false, resultIndex: null, sprites, renderer };

    return () => {
      cancelAnimationFrame(animId);
      el.removeEventListener('mousedown', onDown);
      el.removeEventListener('touchstart', onDown);
      el.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchend', onUp);
      window.removeEventListener('mousemove', onMove);
      renderer.dispose();
      if (mount.contains(el)) mount.removeChild(el);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* sync rolling state */
  useEffect(() => {
    if (threeRef.current) threeRef.current.rolling = rolling;
  }, [rolling]);

  /* sync result index */
  useEffect(() => {
    if (threeRef.current) threeRef.current.resultIndex = resultIndex;
  }, [resultIndex]);

  /* update labels when choices change */
  useEffect(() => {
    const t = threeRef.current;
    if (!t?.sprites) return;
    t.sprites.forEach((sp, i) => {
      const c = choices[i];
      const label = c?.trim() ? (c.length > 7 ? c.slice(0, 6) + '…' : c) : `${i + 1}`;
      const tex = makeLabelTex(label, FTX[i]);
      sp.material.map?.dispose();
      sp.material.map = tex;
      sp.material.needsUpdate = true;
    });
  }, [choices]);

  return (
    <div
      ref={mountRef}
      style={{ width: 280, height: 280, margin: '0 auto', cursor: 'grab', userSelect: 'none' }}
    />
  );
}

/* ── Global CSS ── */
const CSS = `
*{box-sizing:border-box}
@keyframes rollShake{0%{transform:rotate(0)scale(1)}14%{transform:rotate(19deg)scale(1.07)translateY(-9px)}29%{transform:rotate(-24deg)scale(1.1)}44%{transform:rotate(17deg)scale(1.05)translateY(-5px)}60%{transform:rotate(-14deg)scale(1.03)}76%{transform:rotate(7deg)scale(1.01)}100%{transform:rotate(0)scale(1)}}
@keyframes fadeInUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
@keyframes achSlide{0%{transform:translateX(-50%) translateY(-80px);opacity:0}12%{transform:translateX(-50%) translateY(0);opacity:1}82%{transform:translateX(-50%) translateY(0);opacity:1}100%{transform:translateX(-50%) translateY(-80px);opacity:0}}
@keyframes pulseGlow{0%,100%{box-shadow:0 6px 28px rgba(255,77,109,.35)}50%{box-shadow:0 10px 48px rgba(255,77,109,.65)}}
@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
.if{background:#1A1A25;border:2px solid #242434;border-radius:12px;color:#F0F0F8;font-family:"Space Mono",monospace;font-size:13px;padding:11px 14px;width:100%;outline:none;transition:border-color .2s,box-shadow .2s}
.if:focus{border-color:#FFE338;box-shadow:0 0 0 3px rgba(255,227,56,.13)}
.if::placeholder{color:#8888AA}
.if:disabled{opacity:.32;cursor:not-allowed}
.bdoit{background:linear-gradient(135deg,#FF4D6D 0%,#FF8C42 100%);color:#fff;border:none;border-radius:50px;font-family:Boogaloo,cursive;font-size:30px;letter-spacing:4px;padding:16px 56px;cursor:pointer;animation:pulseGlow 2s ease infinite;transition:transform .15s}
.bdoit:hover:not(:disabled){transform:scale(1.05);animation:none}
.bdoit:active:not(:disabled){transform:scale(.97)}
.bdoit:disabled{opacity:.38;animation:none;cursor:not-allowed}
.byellow{background:#FFE338;color:#0D0D12;border:none;border-radius:14px;font-family:Boogaloo,cursive;font-size:18px;letter-spacing:1px;padding:13px 24px;cursor:pointer;transition:transform .15s,box-shadow .18s;box-shadow:0 4px 18px rgba(255,227,56,.25)}
.byellow:hover{transform:translateY(-2px);box-shadow:0 8px 28px rgba(255,227,56,.5)}
.byellow:active{transform:scale(.98)}
.bghost{background:transparent;color:#A0A0C0;border:1.5px solid #232338;border-radius:11px;font-family:"Space Mono",monospace;font-size:12px;padding:8px 14px;cursor:pointer;transition:border-color .18s,color .18s}
.bghost:hover{border-color:#FFE338;color:#FFE338}
.bsoc{width:42px;height:42px;border:1.5px solid #232338;border-radius:10px;background:#191924;cursor:pointer;display:flex;align-items:center;justify-content:center;font-weight:700;transition:all .18s}
.bsoc:hover{transform:translateY(-2px);background:#232338;border-color:#404060}
`;

/* ── Main App ── */
export default function DiceIt() {
  const [lang,       setLang]       = useState("zh");
  const T = LANG[lang];
  const [page,       setPage]       = useState("welcome");
  const [idInput,    setIdInput]    = useState("");
  const [isAnon,     setIsAnon]     = useState(false);
  const [userId,     setUserId]     = useState("");
  const [choices,    setChoices]    = useState(["","","",""]);
  const [result,     setResult]     = useState(null);
  const [rolling,    setRolling]    = useState(false);
  const [sessRolls,  setSessRolls]  = useState(0);
  const [totalRolls, setTotalRolls] = useState(0);
  const [sessions,   setSessions]   = useState([]);
  const [showHist,   setShowHist]   = useState(false);
  const [achPop,     setAchPop]     = useState(null);

  /* load sessions from localStorage on mount */
  useEffect(() => {
    try {
      const r = localStorage.getItem("dice-sessions");
      if (r) setSessions(JSON.parse(r));
    } catch {}
  }, []);

  const loadUserRolls = key => {
    try {
      const r = localStorage.getItem(`dice-rolls-${key}`);
      if (r) setTotalRolls(parseInt(r) || 0);
    } catch {}
  };

  const handleStart = () => {
    const name = isAnon ? "" : idInput.trim();
    if (!isAnon && !name) return;
    setUserId(name);
    loadUserRolls(name || "__anon__");
    setPage("game");
  };

  const doRoll = async () => {
    if (rolling) return;
    const filled = choices.map((c,i)=>({c,i})).filter(x=>x.c.trim());
    if (filled.length < 2) return;
    setRolling(true); setResult(null);
    setTimeout(async () => {
      const pick    = filled[Math.floor(Math.random() * filled.length)];
      const newRes  = { choice: pick.c.trim(), index: pick.i };
      const newTot  = totalRolls + 1;
      const newSess = sessRolls  + 1;
      /* AI 主題分析 */
      const themeInfo = analyzeTheme([...choices]);
      setResult({ ...newRes, themeInfo }); setRolling(false);
      setTotalRolls(newTot); setSessRolls(newSess);
      /* achievement check */
      const prev = getCurAch(totalRolls), curr = getCurAch(newTot);
      if (curr && (!prev || curr.n !== prev.n)) {
        setAchPop(curr);
        setTimeout(() => setAchPop(null), 5200);
      }
      /* persist */
      const entry = {
        id: Date.now(),
        displayId: isAnon ? "匿名" : (userId || "匿名"),
        choices: [...choices],
        result: newRes.choice, resultIndex: newRes.index,
        sessionRolls: newSess, timestamp: Date.now(),
        theme: themeInfo.theme, themeEmoji: themeInfo.emoji, themeColor: themeInfo.color,
      };
      const updated = [entry, ...sessions].slice(0, 300);
      setSessions(updated);
      try {
        localStorage.setItem("dice-sessions", JSON.stringify(updated));
        localStorage.setItem(`dice-rolls-${userId||"__anon__"}`, String(newTot));
      } catch {}
    }, 1800);
  };

  const share = pl => {
    if (!result) return;
    const msg = lang === 'zh'
      ? `🎲 DICE IT 替我決定了！\n「${result.choice}」就是答案！\n讓骰子幫你決定下一步 👇`
      : `🎲 DICE IT made my decision!\n"${result.choice}" is the answer!\nLet the dice decide for you 👇`;
    const t = encodeURIComponent(msg);
    const map = {
      x:       `https://twitter.com/intent/tweet?text=${t}`,
      threads: `https://www.threads.net/intent/post?text=${t}`,
      fb:      `https://www.facebook.com/sharer?quote=${t}`,
      line:    `https://social-plugins.line.me/lineit/share?text=${t}`,
      ig:      "https://instagram.com",
    };
    window.open(map[pl] || "#", "_blank");
  };

  const curAch  = getCurAch(totalRolls);
  const nextAch = getNextAch(totalRolls);
  const pct     = nextAch
    ? Math.min(100, ((totalRolls - (curAch?.n||0)) / (nextAch.n - (curAch?.n||0))) * 100)
    : 100;

  /* ━━━━━━━━━━━━━━  WELCOME PAGE  ━━━━━━━━━━━━━━ */
  if (page === "welcome") return (
    <>
      <style>{CSS}</style>
      <div style={{minHeight:"100vh",background:"#0C0C12",display:"flex",alignItems:"center",justifyContent:"center",padding:"20px",position:"relative",overflow:"hidden"}}>
        {/* ambient */}
        <div style={{position:"absolute",inset:0,pointerEvents:"none",background:"radial-gradient(ellipse 55% 45% at 22% 20%,rgba(255,77,109,.08) 0%,transparent 60%),radial-gradient(ellipse 50% 40% at 78% 78%,rgba(0,229,204,.07) 0%,transparent 58%)"}}/>
        <div style={{width:"100%",maxWidth:400,animation:"fadeInUp .5s ease"}}>
          {/* logo */}
          <div style={{textAlign:"center",marginBottom:44}}>
            <div style={{marginBottom:10,display:"inline-block",filter:"drop-shadow(0 0 28px rgba(180,180,180,.35))"}}>
              <LogoTetra />
            </div>
            <h1 style={{margin:0,fontFamily:"Boogaloo,cursive",fontSize:64,color:"#FFE338",letterSpacing:6,textShadow:"0 0 40px rgba(255,227,56,.32)",lineHeight:1}}>DICE IT</h1>
            <p style={{margin:"10px 0 0",fontFamily:"'Space Mono',monospace",fontSize:11,color:"#7272A0",letterSpacing:3}}>LET THE DICE DECIDE</p>
          </div>
          {/* card */}
          <div style={{background:"#13131E",border:"1px solid #1E1E2E",borderRadius:24,padding:"28px 26px 24px"}}>
            {/* ── language toggle ── */}
            <div style={{display:"flex",justifyContent:"flex-end",marginBottom:18,gap:7}}>
              {["zh","en"].map(l=>(
                <button key={l} onClick={()=>setLang(l)} style={{
                  background: lang===l ? "#FFE338" : "transparent",
                  color:      lang===l ? "#0D0D12" : "#7070A0",
                  border:    `1.5px solid ${lang===l ? "#FFE338" : "#2A2A40"}`,
                  borderRadius:20, padding:"5px 16px",
                  fontFamily:"'Space Mono',monospace", fontSize:12, fontWeight:"bold",
                  cursor:"pointer", transition:"all .2s", letterSpacing:1,
                }}>{l==="zh"?"中文":"EN"}</button>
              ))}
            </div>
            <p style={{margin:"0 0 13px",fontFamily:"'Space Mono',monospace",fontSize:11,color:"#9090B8",letterSpacing:1}}>{T.idLabel}</p>
            <input className="if" placeholder={T.idPlaceholder} value={isAnon?"":idInput} disabled={isAnon}
              onChange={e=>{setIdInput(e.target.value);setIsAnon(false);}}
              onKeyDown={e=>e.key==="Enter"&&handleStart()}
              style={{marginBottom:13}}/>
            {/* anon toggle */}
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:26,cursor:"pointer",userSelect:"none"}} onClick={()=>setIsAnon(v=>!v)}>
              <div style={{width:22,height:22,borderRadius:7,border:`2px solid ${isAnon?"#00E5CC":"#242438"}`,background:isAnon?"#00E5CC":"transparent",display:"flex",alignItems:"center",justifyContent:"center",transition:"all .2s",flexShrink:0}}>
                {isAnon&&<span style={{color:"#0D0D12",fontSize:13,fontWeight:"bold",lineHeight:1}}>✓</span>}
              </div>
              <span style={{fontFamily:"'Space Mono',monospace",fontSize:11,color:isAnon?"#00E5CC":"#9090AA"}}>{T.anonToggle}</span>
            </div>
            <button className="byellow" style={{width:"100%",fontSize:20,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={handleStart}>
              {T.startBtn}<TetraIcon size={26} />
            </button>
          </div>
          {sessions.length > 0 && (
            <p style={{textAlign:"center",marginTop:18,fontFamily:"'Space Mono',monospace",fontSize:10,color:"#6868A0"}}>
              {T.globalCount(sessions.length)}
            </p>
          )}
        </div>
      </div>
    </>
  );

  /* ━━━━━━━━━━━━━━  HISTORY MODAL  ━━━━━━━━━━━━━━ */
  const HistoryModal = () => (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.90)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20,backdropFilter:"blur(8px)"}}
      onClick={()=>setShowHist(false)}>
      <div style={{background:"#13131E",border:"1px solid #1E1E2E",borderRadius:24,padding:"22px 18px",maxWidth:480,width:"100%",maxHeight:"82vh",overflow:"hidden",display:"flex",flexDirection:"column"}}
        onClick={e=>e.stopPropagation()}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <h2 style={{margin:0,fontFamily:"Boogaloo,cursive",color:"#FFE338",fontSize:22,letterSpacing:2}}>{T.histTitle}</h2>
          <button className="bghost" onClick={()=>setShowHist(false)}>{T.histClose}</button>
        </div>
        <div style={{overflowY:"auto",flex:1,paddingRight:2}}>
          {sessions.length === 0
            ? <p style={{color:"#7878A8",textAlign:"center",fontFamily:"'Space Mono',monospace",fontSize:13,marginTop:40}}>{T.histEmpty}</p>
            : sessions.map(s => (
              <div key={s.id} style={{background:"#1A1A26",borderRadius:14,padding:"12px 14px",marginBottom:9,borderLeft:`3px solid ${FC[s.resultIndex??0]}`}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:5}}>
                  <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap"}}>
                    <span style={{fontFamily:"'Space Mono',monospace",fontSize:12,fontWeight:"bold",color:"#C0C0DA"}}>{s.displayId}</span>
                    {s.theme && (
                      <span style={{display:"inline-flex",alignItems:"center",gap:3,background:`${s.themeColor}22`,border:`1px solid ${s.themeColor}55`,borderRadius:20,padding:"2px 8px"}}>
                        <span style={{fontSize:11}}>{s.themeEmoji}</span>
                        <span style={{fontFamily:"'Space Mono',monospace",fontSize:9,color:s.themeColor,letterSpacing:1}}>{s.theme}</span>
                      </span>
                    )}
                  </div>
                  <span style={{fontFamily:"'Space Mono',monospace",fontSize:10,color:"#8888AA",whiteSpace:"nowrap",marginLeft:8}}>
                    {new Date(s.timestamp).toLocaleDateString(lang==="zh"?"zh-TW":"en-US")} · {s.sessionRolls}{lang==="zh"?"次":"x"}
                  </span>
                </div>
                <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:7}}>
                  {s.choices.filter(c=>c?.trim()).map((c,j)=>(
                    <span key={j} style={{background:"#1E1E2E",color:"#9090AA",borderRadius:6,padding:"2px 7px",fontSize:11,fontFamily:"'Space Mono',monospace"}}>{c}</span>
                  ))}
                </div>
                <div style={{fontFamily:"Boogaloo,cursive",fontSize:17,color:FC[s.resultIndex??0],letterSpacing:1}}>🎲 {s.result}</div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );

  /* ━━━━━━━━━━━━━━  GAME PAGE  ━━━━━━━━━━━━━━ */
  return (
    <>
      <style>{CSS}</style>
      {showHist && <HistoryModal/>}

      {/* Achievement pop-up */}
      {achPop && (
        <div style={{position:"fixed",top:20,left:"50%",background:achPop.color,borderRadius:20,padding:"14px 30px",textAlign:"center",zIndex:9999,animation:"achSlide 5.2s ease forwards",boxShadow:`0 8px 40px ${achPop.color}70`,whiteSpace:"nowrap",pointerEvents:"none"}}>
          <div style={{fontSize:28}}>{achPop.emoji}</div>
          <div style={{fontFamily:"'Space Mono',monospace",fontSize:10,color:"#0D0D12",letterSpacing:2,marginTop:4}}>{T.achUnlock}</div>
          <div style={{fontFamily:"Boogaloo,cursive",fontSize:22,color:"#0D0D12"}}>{achPop.title[lang]}</div>
        </div>
      )}

      <div style={{minHeight:"100vh",background:"#0C0C12",maxWidth:440,margin:"0 auto",padding:"16px 18px 48px",display:"flex",flexDirection:"column",fontFamily:"Boogaloo,cursive"}}>

        {/* ── header ── */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div>
            <div style={{color:"#FFE338",fontSize:24,letterSpacing:3,lineHeight:1}}>DICE IT</div>
            <div style={{fontFamily:"'Space Mono',monospace",fontSize:10,color:"#8888AA",marginTop:3,display:"flex",alignItems:"center",gap:7}}>
              <span>{isAnon?T.anon:userId||T.userFallback}</span>
              {curAch && <span style={{color:curAch.color}}>{curAch.emoji} {curAch.title[lang]}</span>}
            </div>
          </div>
          <div style={{display:"flex",gap:8}}>
            <button className="bghost" style={{padding:"11px 18px",fontSize:14}} onClick={()=>setShowHist(true)}>{T.records}</button>
            <button className="bghost" style={{padding:"11px 18px",fontSize:14}} onClick={()=>{setPage("welcome");setResult(null);setSessRolls(0);}}>{T.backBtn}</button>
          </div>
        </div>

        {/* ── stats row ── */}
        <div style={{display:"flex",gap:10,marginBottom:16}}>
          {[{l:T.sessionStat,v:sessRolls,c:"#00E5CC"},{l:T.totalStat,v:totalRolls,c:"#FFE338"},{l:T.globalStat,v:sessions.length,c:"#BD68FF"}].map(({l,v,c})=>(
            <div key={l} style={{flex:1,background:"#14141F",border:"1px solid #1E1E2C",borderRadius:14,padding:"11px 8px",textAlign:"center"}}>
              <div style={{fontFamily:"Boogaloo,cursive",fontSize:26,color:c,lineHeight:1}}>{v}</div>
              <div style={{fontFamily:"'Space Mono',monospace",fontSize:9,color:"#8888AA",marginTop:4,letterSpacing:1}}>{l}</div>
            </div>
          ))}
        </div>

        {/* ── choice inputs ── */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9,marginBottom:18}}>
          {choices.map((c,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",gap:8}}>
              <div style={{width:11,height:11,borderRadius:3,background:FC[i],flexShrink:0}}/>
              <input className="if" style={{fontSize:13}} placeholder={T.optLabel(i)} value={c}
                onChange={e=>{const nc=[...choices];nc[i]=e.target.value;setChoices(nc);if(result)setResult(null);}}/>
            </div>
          ))}
        </div>

        {/* ── 3-D tetrahedron (no wrapper animation — handled inside) ── */}
        <div style={{marginBottom:14}}>
          <DiceSVG rolling={rolling} resultIndex={result?result.index:null} choices={choices}/>
        </div>

        {/* ── result card ── */}
        {result && !rolling && (
          <div style={{background:"#13131E",border:`2px solid ${FC[result.index]}`,borderRadius:20,padding:"16px 20px",textAlign:"center",marginBottom:16,animation:"fadeInUp .4s ease",boxShadow:`0 0 36px ${FC[result.index]}22`}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8,marginBottom:8}}>
              <div style={{fontFamily:"'Space Mono',monospace",fontSize:10,color:"#8888AA",letterSpacing:2}}>{T.decided}</div>
              {result.themeInfo && (
                <div style={{display:"inline-flex",alignItems:"center",gap:4,background:`${result.themeInfo.color}22`,border:`1px solid ${result.themeInfo.color}55`,borderRadius:20,padding:"3px 10px"}}>
                  <span style={{fontSize:12}}>{result.themeInfo.emoji}</span>
                  <span style={{fontFamily:"'Space Mono',monospace",fontSize:10,color:result.themeInfo.color,letterSpacing:1}}>{result.themeInfo.theme}</span>
                </div>
              )}
            </div>
            <div style={{fontFamily:"Boogaloo,cursive",fontSize:40,letterSpacing:2,color:FC[result.index],lineHeight:1.1,textShadow:`0 0 18px ${FC[result.index]}55`}}>{result.choice}</div>
          </div>
        )}

        {/* ── rolling hint ── */}
        {rolling && (
          <div style={{textAlign:"center",marginBottom:14,animation:"bounce .45s ease infinite"}}>
            <span style={{fontFamily:"Boogaloo,cursive",fontSize:22,color:"#FFE338",letterSpacing:3}}>{T.rolling}</span>
          </div>
        )}

        {/* ── action buttons ── */}
        {!result ? (
          <div style={{textAlign:"center",marginBottom:20}}>
            <button className="bdoit" onClick={doRoll} disabled={rolling || choices.filter(c=>c.trim()).length < 2}>
              DO IT
            </button>
            {choices.filter(c=>c.trim()).length < 2 && (
              <p style={{fontFamily:"'Space Mono',monospace",fontSize:11,color:"#7070A0",marginTop:10}}>{T.minOpts}</p>
            )}
          </div>
        ) : (
          <div style={{display:"flex",flexDirection:"column",gap:12,marginBottom:20}}>
            <button className="byellow" style={{width:"100%",fontSize:19}} onClick={()=>{setResult(null);doRoll();}}>
              {T.rollAgain}
            </button>
            {/* share */}
            <div style={{background:"#13131E",border:"1px solid #1E1E2C",borderRadius:16,padding:"13px 16px"}}>
              <div style={{fontFamily:"'Space Mono',monospace",fontSize:10,color:"#8888AA",marginBottom:11,letterSpacing:1}}>{T.shareTitle}</div>
              <div style={{display:"flex",gap:9,justifyContent:"center",flexWrap:"wrap"}}>
                {[
                  {k:"x",       l:"𝕏",    c:"#E0E0E0", s:18},
                  {k:"threads", l:"@",    c:"#D8D8D8", s:18},
                  {k:"fb",      l:"f",    c:"#4D75C4", s:18},
                  {k:"line",    l:"LINE", c:"#06C755", s:13},
                  {k:"ig",      l:"IG",   c:"#E1306C", s:13},
                ].map(p=>(
                  <button key={p.k} className="bsoc" onClick={()=>share(p.k)}
                    style={{color:p.c,fontFamily:"Boogaloo,cursive",fontSize:p.s}}>{p.l}</button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── achievement progress ── */}
        <div style={{marginTop:"auto",paddingTop:12}}>
          {nextAch ? (
            <>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                <span style={{fontFamily:"'Space Mono',monospace",fontSize:10,color:"#8888AA"}}>{nextAch.emoji} {T.nextAch}{nextAch.title[lang]}</span>
                <span style={{fontFamily:"'Space Mono',monospace",fontSize:10,color:"#8888AA"}}>{totalRolls} / {nextAch.n}</span>
              </div>
              <div style={{background:"#1A1A26",borderRadius:99,height:5,overflow:"hidden"}}>
                <div style={{height:"100%",width:`${pct}%`,background:`linear-gradient(90deg,${nextAch.color},${nextAch.color}99)`,borderRadius:99,transition:"width .6s ease"}}/>
              </div>
            </>
          ) : curAch && (
            <div style={{textAlign:"center"}}>
              <span style={{fontFamily:"Boogaloo,cursive",fontSize:17,color:curAch.color,letterSpacing:2}}>{curAch.emoji} {curAch.title[lang]} — {T.legend}</span>
            </div>
          )}
        </div>

      </div>
    </>
  );
}
