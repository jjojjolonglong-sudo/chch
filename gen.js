/* chch 생성기 — 세계관·성별을 넣으면 칸마다 재료에서 뽑아 캐릭터를 만듦 (AI 없이 무작위) */
(function (root) {
const D = root.CHCH_DATA;
const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)], rint = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (a, n) => shuffle(a.slice()).slice(0, n);
const wpick = a => { const tot = a.reduce((s, x) => s + x[1], 0); let r = rnd() * tot; for (const x of a) { if ((r -= x[1]) < 0) return x[0]; } return a[0][0]; };
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
/* 'a/b' = 남성 a, 여성 b. '~'는 그 성별엔 없음 */
const gv = (v, g) => { if (!v.includes('/')) return v; const [m, f] = v.split('/'); return g === 'f' ? f : m; };
const gpick = (a, g) => { for (let i = 0; i < 40; i++) { const v = gv(pick(a), g); if (v && v !== '~') return v; } return ''; };
const gsample = (a, g, n) => { const out = []; for (const x of shuffle(a.slice())) { const v = gv(x, g); if (v && v !== '~' && !out.includes(v)) out.push(v); if (out.length >= n) break; } return out; };
const anySide = v => v.includes('/') ? pick(v.split('/')) : v;
/* 받침 있으면 true */
const jong = s => { const c = (s || '').trim().slice(-1).charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 > 0 : false; };
const josa = (s, a, b) => s + (jong(s) ? a : b);

/* ── 세계관 재료 정리 ── */
function jobsOf(W) {
  return W.jobs.map(j => typeof j === 'string' ? {t: j, g: '-', a0: 0, a1: 99, t0: 0, t1: 4}
    : {t: j[0], g: j[1] || '-', a0: j[2] ?? 0, a1: j[3] ?? 99, t0: j[4] ?? 0, t1: j[5] ?? 4});
}
function statusOf(W, g) {
  return W.status.map(s => typeof s === 'string' ? {x: s, t: 2, w: 1} : {x: s.x || (g === 'f' ? s.f : s.m), t: s.t, w: s.w ?? 1});
}
const LONG = /^(엘프|하프엘프|용족|마족|요정)/;

/* ── 이름 ── */
function cultOf(c) {
  if (c.nin && c.nin !== 'auto' && D.NM[c.nin]) return c.nin;   // 이름풍을 직접 골랐으면 그것
  if (c.ch.race && /엘프|요정/.test(c.ch.race) && rnd() < .7) return 'el';
  return wpick(c.W.cult);
}
const withSp = (n, g) => { const o = D.spell && D.spell(n, g); if (o) { n.sp = o.sp; if (o.lat) n.lat = o.lat; if (o.dim) n.dimSp = o.dim; if (o.parent) n.parentSp = o.parent; } return n; };
function makeName(cul, g, age, opt = {}) {
  const N = D.NM[cul];
  let pool = N[g];
  if (cul === 'kr' && age >= 45 && rnd() < .75) pool = N[g + 'Old'];
  const given = pick(pool);
  if (N.iceland) {   // 아이슬란드: 성 대신 아버지(가끔 어머니) 이름 + 손/도티르
    const mat = N.mother && rnd() < .08, p = pick(mat ? N.mother : N.father), pat = g === 'f' ? p[2] : p[1];
    return withSp({full: given + ' ' + pat, sur: pat, given, cul, noble: false, parent: p[0], mat}, g);
  }
  const surKey = pick(N.sur); let sur = surKey; if (N.gsur) sur = sur.split('/')[g === 'f' ? 1 : 0];
  const noble = opt.noble && N.noble ? N.noble + ' ' : '';
  let mid = '', parent = '';
  if (N.patr && rnd() < .55) { const p = pick(N.patr); mid = g === 'f' ? p[2] : p[1]; parent = p[0]; }
  const full = N.order === 'east' ? sur + N.join + given : given + ' ' + (mid ? mid + ' ' : '') + noble + sur;
  const n = {full, sur, surKey, given, mid, cul, noble: !!noble, parent, dim: N.dim && N.dim[given]};
  return withSp(n, g);
}

/* ── 칸별 뽑기. c = {W, wk, g, ch} ── */
const G = {};
G.race = c => c.W.race ? wpick(c.W.race) : '';
G.status = c => {
  const a = statusOf(c.W, c.g); const s = wpick(a.map(x => [x, x.w]));
  c.ch._tier = s.t; return s.x;
};
G.job = c => {
  const tier = c.ch._tier ?? 2;
  let a = jobsOf(c.W).filter(j => (j.g === '-' || j.g === c.g) && tier >= j.t0 && tier <= j.t1);
  if (c.ch._agelock != null) a = a.filter(j => c.ch._agelock >= j.a0 && c.ch._agelock <= j.a1);
  if (!a.length) a = jobsOf(c.W).filter(j => j.g === '-' || j.g === c.g);
  const j = pick(a); c.ch._job = j; return j.t;
};
G.age = c => {
  const [lo0, hi0, mode] = c.W.age, j = c.ch._job || {a0: 0, a1: 99};
  const lo = Math.max(lo0, j.a0), hi = Math.min(hi0, j.a1);
  const m = Math.min(Math.max(mode, lo), hi);
  const u = rnd(), f = (m - lo) / Math.max(1, hi - lo);   // 삼각 분포: 가장 흔한 나이(mode) 근처가 잘 나옴
  const n = Math.round(u < f ? lo + Math.sqrt(u * (hi - lo) * (m - lo)) : hi - Math.sqrt((1 - u) * (hi - lo) * (hi - m)));
  c.ch._age = n;
  if (c.ch.race && LONG.test(c.ch.race) && !/하프/.test(c.ch.race)) return `외견 ${n}세 (실제로는 ${rint(80, 900)}세쯤)`;
  if (c.ch.race && /하프엘프/.test(c.ch.race)) return `외견 ${n}세 (실제로는 ${n + rint(10, 120)}세)`;
  if (c.ch.race === '안드로이드') return `외견 ${n}세 (제조 ${rint(1, 15)}년 차)`;
  return `${n}세`;
};
G.name = c => {
  const cul = cultOf(c), age = c.ch._age ?? 25, tier = c.ch._tier ?? 2;
  const nobleW = (c.wk === 'ff' || c.wk === 'vi') && tier >= 3 && rnd() < .8;
  const n = makeName(cul, c.g, age, {noble: nobleW});
  const N = D.NM[cul];
  const note = [`${N.label} — ${D.CULT_NOTE[cul]}`];
  const ps = n.parentSp ? ' ' + n.parentSp : '';
  if (cul === 'ru' && n.parent) note.push(`가운데 이름은 부칭(아버지 ${n.parent}${ps})`);
  if (n.dim) note.push(`애칭 ${n.dim}${n.dimSp ? ' ' + n.dimSp : ''}`);
  if (cul === 'is') note.push(`${n.mat ? '어머니' : '아버지'} 이름은 ${n.parent}${ps}`);
  if (n.noble) note.push(`'${N.noble}'${jong(N.noble) ? '은' : '는'} 귀족 가문 표시`);
  if (cul === 'jo' && c.g === 'm' && tier >= 2 && rnd() < .7) note.push(`호(號) ${pick(N.ho)}`);
  if (c.wk === 'mu' && rnd() < .65) note.push(`별호 '${pick(D.NICK.a)}${pick(D.NICK.b)}'`);
  if (c.wk === 'sf' && rnd() < .3) note.push(`코드네임 '${pick(['레이븐', '제로', '고스트', '나인', '블루', '래빗', '스패로', '퀸', '에코', '로그'])}'`);
  c.ch._name = {...n, note: note.join(' · ')};
  return n.full;
};
G.origin = c => pick(c.W.origin);
G.family = c => {
  if (/고아/.test(c.ch.status || '')) return pick(['가족 없음(고아)', '부모를 모름', '기억나는 가족은 없다', '고아원에서 함께 자란 동생이 하나 있다']);
  if (/실험실|복제/.test((c.ch.status || '') + (c.ch.race || ''))) return pick(['가족 없음', '유전자 원본이 어딘가 살아 있다', '같은 배양조 출신 형제들']);
  const st = () => wpick([['', 6], ['(사망)', 2], ['(행방불명)', .5], ['(연락 끊김)', .7], ['(재혼)', .5]]);
  const out = [`아버지${st()}`, `어머니${st()}`];
  const n = wpick([[0, 3], [1, 3.5], [2, 2.5], [3, 1]]);
  if (!n) out.push('외동'); else {
    const up = [], down = []; let brothers = 0;
    for (let i = 0; i < n; i++) {
      const male = rnd() < .5; if (male) brothers++;
      if (rnd() < .5) up.push(male ? (c.g === 'f' ? '오빠' : '형') : (c.g === 'f' ? '언니' : '누나'));
      else down.push(male ? '남동생' : '여동생');
    }
    const cnt = a => Object.entries(a.reduce((o, x) => (o[x] = (o[x] || 0) + 1, o), {})).map(([k, v]) => k + (v > 1 ? ' ' + v : '')).join(', ');
    const s = [up.length ? '위로 ' + cnt(up) : '', down.length ? '아래로 ' + cnt(down) : ''].filter(Boolean).join(' · ');
    out.push(s + (c.g === 'f' && brothers === n && n >= 2 ? ' (고명딸)' : ''));
  }
  if ((c.wk === 'ff' || c.wk === 'jo' || c.wk === 'mu') && rnd() < .25) { const ex = pick(['이복형제 하나', '배다른 누이 하나', '양자로 들인 사촌', '후처 소생의 동생']); if (out[2] === '외동') out[2] = ex; else out.push(ex); }
  return out.join(' · ');
};
G.hair = c => {
  const col = pick(c.W.hair);
  const sp = c.g === 'f' ? (c.W.hairF || D.HAIR_STYLE.f) : (c.W.hairM || D.HAIR_STYLE.m);
  let st = pick(sp); const lc = st.slice(-1).charCodeAt(0); if (lc >= 0xAC00 && (lc - 0xAC00) % 28 === 4) st += ' 머리';   // '짧게 친'처럼 꾸미는 말로 끝나면 '머리'를 붙임
  return `${col} — ${st}`;
};
G.eye = c => {
  const e = pick(c.W.eye);
  if (/오드아이/.test(e)) { const a = sample(['푸른', '금빛', '붉은', '보랏빛', '초록', '은회색'], 2); return `오드아이 — 왼쪽은 ${a[0]} 눈, 오른쪽은 ${a[1]} 눈`; }
  return e;
};
G.face = c => sample(D.FACE, 3).join(', ');
G.height = c => {
  const [m, sd] = c.W.hgt[c.g]; let h = m + gauss() * sd;
  const r = c.ch.race || '';
  if (/드워프/.test(r)) h -= 30; else if (/요정/.test(r)) h -= 15; else if (/엘프|용족/.test(r)) h += 4;
  if ((c.wk === 'ff' || c.wk === 'mu') && c.g === 'm') h += 3;   // 로판·무협 남자 주인공 보정 약간
  h = Math.round(h); const z = (h - m) / sd;
  const w = z > 1.3 ? '아주 큰 편' : z > .5 ? '큰 편' : z < -1.3 ? '아주 작은 편' : z < -.5 ? '작은 편' : '보통';
  return `${h}cm (${w})`;
};
G.build = c => {   // 키와 너무 어긋나지 않게
  const h = parseInt(c.ch.height) || 0, [m, sd] = c.W.hgt[c.g], z = (h - m) / sd;
  return pick(D.BUILD.filter(b => !(z > .8 && /왜소/.test(b)) && !(z < -.8 && /건장|육중|어깨가 넓은/.test(b)))).replace(/^([^(]+)/, '$1 몸');
};
G.body = c => {
  const a = sample(D.BODY, 2), r = c.ch.race || '';
  const R = {'엘프': '끝이 뾰족한 귀', '하프엘프': '살짝 뾰족한 귀', '수인(늑대)': '늑대 귀와 꼬리', '수인(여우)': '여우 귀와 풍성한 꼬리', '수인(고양이)': '고양이 귀와 꼬리', '용족(인간형)': '목덜미와 손등의 비늘', '마족': '머리카락 사이의 작은 뿔', '요정': '빛에 비치는 투명한 날개', '드워프': '땋아 내린 수염/굵은 팔뚝', '사이보그': '금속 의수', '안드로이드': '목덜미의 제조 번호', '개조 인간': '피부 아래 비치는 회로', '복제인간': '손목의 개체 번호', '외계인': '사람과 다른 색의 피부 무늬'};
  if (R[r]) a.unshift(gv(R[r], c.g));
  return a.join(', ');
};
G.outfit = c => gpick(c.W.outfit, c.g);
G.item = c => sample(c.W.item, 2).join(', ');
G.voice = c => `${pick(D.VOICE)} 목소리`;
G.speech = c => rnd() < .45 && c.W.speechAdd ? pick(c.W.speechAdd) : pick(D.SPEECH);
G.image = c => `${pick(D.IMAGE_ANI)} 같은 사람 · 어울리는 색은 ${pick(D.IMAGE_COL)}`;

/* 성격 키워드: 좋은 쪽 둘 + 그늘 하나 + 기질 하나. diti 단어를 더 자주(80%) */
const KWP = (cats, tones) => D.KW.filter(k => cats.includes(k.cat) && tones.includes(k.tone));
function kwPick(cats, tones, not) {   // diti 55% · 영상 인물 25% · 기본 20% (없는 쪽은 건너뜀)
  const all = KWP(cats, tones).filter(k => !not.includes(k.w));
  const g = {diti: all.filter(k => k.src === 'diti'), mv: all.filter(k => k.src === '영상'), bs: all.filter(k => k.src === '기본')};
  const w = [['diti', .55], ['mv', .25], ['bs', .2]].filter(([k]) => g[k].length);
  if (!w.length) return pick(D.KW.filter(k => cats.includes(k.cat))).w;
  return pick(g[wpick(w)]).w;
}
G.kw = c => {
  const out = [];
  out.push(kwPick(['성격'], ['+'], out));
  out.push(kwPick(['성격', '분위기'], ['+', '0'], out));
  out.push(kwPick(['성격', '분위기'], ['-', '0'], out));
  out.push(kwPick(['기질'], ['+', '0', '-'], out));
  return out;
};
G.kw.one = (c, cur, i) => { const k = D.KW.find(x => x.w === cur[i]) || {cat: '성격', tone: '0'}; return kwPick(k.cat === '기질' ? ['기질'] : ['성격', '분위기'], [k.tone], cur); };
G.strength = c => sample(D.STRENGTH, 2).join(', ');
G.weak = c => sample(D.WEAK, 2).join(', ');
G.value = c => sample(D.VALUE, 2).join(' · ');
G.desire = c => pick(D.DESIRE);
G.fear = c => pick(D.FEAR);
G.secret = c => gv(rnd() < .5 && D.SECRET_ADD[c.wk] ? pick(D.SECRET_ADD[c.wk]) : pick(D.SECRET), c.g);

const DITI_AB = D.KW.filter(k => k.cat === '능력');
G.ability = c => {
  const job = c.ch.job || '', W = c.W, out = [];
  if (c.wk === 'mu') {
    const M = D.MUGONG, s = pick(M.suf), age = c.ch._age ?? 25;
    let ri = Math.min(M.rank.length - 1, Math.max(0, Math.round((age - 15) / 45 * (M.rank.length - 1) + gauss() * 2.2)));
    out.push(`${pick(M.pre)}${s[0]}(${s[1]}) · ${M.rank[ri]}의 경지`);
    if (rnd() < .4) out.push(pick(M.extra));
    if (rnd() < .18) out.push(pick(M.body));
  } else if (c.wk === 'ff') {
    const M = D.MAGIC;
    if (/정령/.test(job)) out.push(`${sample(['불', '물', '바람', '땅', '빛', '어둠'], rnd() < .3 ? 2 : 1).join('·')}의 정령과 계약`);
    else if (/마법|마탑|흑마|연금|소환|마녀|궁정/.test(job)) out.push(`${pick(M.el)} 속성 마법 · ${pick(M.grade)}`);
    else if (/기사|용병|검|모험|암살|근위|교관|총대장|정찰/.test(job)) out.push(`검술 · ${pick(M.sword)}`);
    else if (/신관|성녀|수녀|수도사/.test(job)) out.push(`신성력 · ${pick(['치유', '정화', '축복', '결계', '신탁'])}`);
    else out.push(rnd() < .5 ? pick(M.etc) : pick(['마력이 약해 거의 쓰지 못한다', '숨겨진 마력이 잠들어 있다', '활 솜씨', '단검술', '마물 지식', '독 감별']));
    if (/성기사/.test(job)) out.push('신성력');
    if (rnd() < .22) out.push(pick(M.etc));
    if (/엘프/.test(c.ch.race || '')) out.push('정령의 목소리를 듣는다');
    if (/수인/.test(c.ch.race || '')) out.push('짐승 같은 오감');
  } else {
    out.push(...sample(W.talent, rnd() < .4 ? 2 : 1));
    if (W.rare && rnd() < .1) out.push(`(이능) ${pick(W.rare)}`);
  }
  if (rnd() < .3) { const k = pick(DITI_AB); out.push(`${k.w}(${k.m.replace(/[.]$/, '')})`); }
  return out.join(', ');
};
const SKILL = S => S.split('|');
const SKILLS = SKILL('요리|바느질|암산|성대모사|그림|승마|거짓말|소매치기|휘파람|춤|노래|글씨|정리정돈|길 찾기|흥정|잠입|위로하기|술이 세다|자물쇠 따기|변장|흉내 내기|응급처치|사람 얼굴 기억하기|빨리 달리기|손님 접대|화술|점 보기|동물 다루기|악기|수영|체스|카드 속임수|정보 수집|아이 달래기|잠 안 자고 버티기');
G.skill = c => sample(SKILLS.concat(D.SKILLS_ADD || []).filter((x, i, a) => a.indexOf(x) === i), 2).join(', ');
G.like = c => sample((c.W.likeAdd || []).concat(D.LIKE), 3).join(', ');
G.dislike = c => { const L = (c.ch.like || ''); return sample(D.DISLIKE.filter(x => !L.includes(x)), 2).join(', '); };
G.hobby = c => sample((c.W.hobbyAdd || []).concat(D.HOBBY), 2).join(', ');
G.habit = c => pick(D.HABIT);
G.quirk = c => [pick(D.KW.filter(k => k.cat === '버릇')).w];
G.quirk.one = (c, cur) => pick(D.KW.filter(k => k.cat === '버릇' && !cur.includes(k.w))).w;
G.growth = c => pick(D.GROWTH);
G.event = c => pick(D.EVENT);
G.wound = c => pick(D.WOUND);
G.people = c => {
  const age = c.ch._age ?? 25, world = (c.W.rel || []).map(t => {
    const v = /아내|남편/.test(t) ? gv(t, c.g) : anySide(t);
    const tone = /원수|정적|숙적|맞수|추격자|끄나풀|적$/.test(v) ? '-' : /사부|스승|의형제|몸종|호위|전우|파트너|조수|하인|친구|룸메이트|선배|후배|동기|동료|시종|시녀|전속 기사|후견인|사형|사제|사저|사매|관장|사장|주인|이웃|대부/.test(v) ? '+' : '~';
    return {t: v, g: /아내|누이|어머니|사저|사매|언니|누나|부인|시녀|노부인|약혼녀|하녀장|유모|성녀|황녀/.test(v) ? 'f' : /남편|오빠|사형|아버지|시종|대부/.test(v) ? 'm' : '-', tone, age: '-'};
  });
  const pool = D.REL.concat(world, world);   // 세계관 관계를 조금 더 자주
  const want = ['+', '-', '*'], out = [], used = [];
  for (const tw of want) {
    const a = pool.filter(r => !used.includes(r.t) && (tw === '*' || r.tone === tw));
    const r = pick(a); used.push(r.t);
    const g = r.g !== '-' ? r.g : (rnd() < .5 ? 'm' : 'f');
    const ag = r.age === 'o' ? age + rint(3, 18) : r.age === 'y' ? Math.max(8, age - rint(2, 12)) : r.age === 's' ? age + rint(-2, 2) : Math.max(14, age + rint(-6, 15));
    const n = makeName(c.nin && c.nin !== 'auto' && D.NM[c.nin] ? c.nin : wpick(c.W.cult), g, ag);
    out.push({rel: r.t, name: n.full, sp: n.sp || '', age: ag, g, adj: pick(D.REL_ADJ), note: rnd() < .7 ? pick(D.REL_NOTE) : '', tone: r.tone});
  }
  return out;
};

/* 연보용 간략 프로필: 다른 칸을 모아 두세 문장으로 */
const stem = w => w.endsWith('다') ? w.slice(0, -1) : w;
const isN = w => /적$/.test(w);
/* '아낀다'처럼 동사로 끝나면 '아끼고', '조용하다'면 '조용하고', '냉소적'이면 '냉소적이고' */
const conj = (w, suf) => {
  if (isN(w)) return w + '이' + suf;
  if (!/다$/.test(w)) return w + (jong(w) ? '이' : '') + suf;
  if (/는다$/.test(w)) return w.slice(0, -2) + suf;
  const p = w.slice(-2, -1), c = p.charCodeAt(0);
  if (c >= 0xAC00 && (c - 0xAC00) % 28 === 4) { const q = p === '든' ? '들' : String.fromCharCode(c - 4); return w.slice(0, -2) + q + suf; }
  return stem(w) + suf;
};
G.brief = c => {
  const ch = c.ch, kw = Array.isArray(ch.kw) ? ch.kw : null;
  const age = ch._age != null ? (ch.race && LONG.test(ch.race) ? '외견 ' + ch._age + '세' : ch._age + '세') : '';
  const race = ch.race && ch.race !== '인간' ? ch.race + ' ' : '';
  const st = (ch.status || '').trim(), job = (ch.job || '').trim();
  let who;
  if (!st) who = job;
  else if (/출신$/.test(st)) who = `${st}의 ${job}`;
  else if (/(집안|가정|가문|계층|계급|층|가|일가|토박이|상경|귀국\)|구역|상점가|빈민가|명가|어촌|농가|정파|문파|제자|백성)$/.test(st)) who = `${st} 출신의 ${job}`;
  else who = `${st}이자 ${job}`;
  const pre = [age, race.trim()].filter(Boolean).join(' '), s1 = pre ? `${pre}, ${who}.` : `${who}.`;
  let s2 = '';
  if (kw && kw.length >= 3) {
    const [a, b, n] = kw, A = conj(a, '고'), B = conj(b, '지만');
    const N = isN(n) ? n + '이라는' : /(이|로)다$/.test(n) ? n.slice(0, -1) + '라는' : /다$/.test(n) ? n + '는' : n + '라는';
    s2 = ` ${A} ${B}, ${N} 말도 듣는다.`;
    if (kw[3]) s2 += ` ${josa(kw[3], '이', '가')} 두드러진다.`;
  }
  const ds = (ch.desire || '').replace(/싶다$/, '싶어 한다');
  return (s1 + s2 + (ds ? ' ' + ds + '.' : '')).replace(/\s+/g, ' ').trim();
};

root.CHCH_GEN = {G, makeName, pick, sample, rnd};
})(window);
