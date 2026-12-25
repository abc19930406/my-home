// 複製給朋友(站長)與複製成我的行程(朋友)，FRIEND_TRIP_SPEC 2.4、2.5。
// 複製一律由資料庫的 copy_trip 做，全部成功或全部不動。
import { copyTrip, deleteTrip, listFriends, listReceivers, undoCopy, type Friend } from './data-more';
import { giveMessage, MAX_FRIENDS, resultText, spotsToGive, UNDO_MINUTES, type CopyResult } from './give-rules';
import { myMustIds } from './marks';
import { canStartOwn, isHostTrip } from './own-trip';
import { confirmSheet, closeSheets, openSheet, popSheet, refreshSheets, toast } from './sheet';
import { daysOf, render, setTrip, spotsOf, state, trip, tripById } from './store';
import { $, actions, esc, icon } from './ui';
import { offlineBlocked, refresh, runWrite } from './write';

const fresh = () => ({
  tripId: '',
  ids: null as Set<string> | null, // 從「選取多個」來的，只給這幾個
  to: new Set<string>(),
  onlyMust: false,
  days: true,
  routes: true,
  notes: true,
  picks: true,
  again: 'add' as 'add' | 'new',
});
let G = fresh();
let friends: Friend[] | null = null;
let given = new Set<string>(); // 站長給過這一趟的人
let failed = false;

interface Sent {
  tripId: string;
  batch: string;
  at: number;
  names: string;
}
let sent: Sent[] = []; // 這次打開網頁後給過的，10 分鐘內可以收回
const canUndo = (s: Sent) => Date.now() - s.at < UNDO_MINUTES * 60_000;

const nameOf = (email: string) => friends?.find((f) => f.email === email)?.name ?? email;
const names = (emails: string[]) => emails.map(nameOf).join('、');
const allowed = () => state.identity.isAdmin && !!trip() && isHostTrip(trip());

// 重畫面板後把焦點放回剛才按的按鈕
function redraw(el?: HTMLElement) {
  const key = el?.dataset.a && `[data-a="${el.dataset.a}"][data-v="${CSS.escape(el.dataset.v ?? '')}"]`;
  refreshSheets();
  if (key) $(`.ta-level:not([hidden]) ${key}`)?.focus({ preventScroll: true });
}

async function readPeople() {
  failed = false;
  try {
    const [list, got] = await Promise.all([listFriends(), listReceivers(G.tripId)]);
    friends = list.filter((f) => f.email !== state.identity.email?.toLowerCase());
    given = new Set(got);
    G.to = new Set([...G.to].filter((e) => friends!.some((f) => f.email === e)));
  } catch (err) {
    console.warn('朋友名單讀取失敗：', err);
    failed = true;
  }
  redraw();
}

// ---- 給什麼 ----

const radio = (action: string, value: string, on: boolean, label: string, note = '', off = false) =>
  `<button type="button" class="ta-rad" role="radio" aria-checked="${on}" data-a="${action}" data-v="${value}"${off ? ' disabled' : ''}><i></i><span>${label}${note ? `<small>${note}</small>` : ''}</span></button>`;
const toggle = (key: 'days' | 'routes' | 'notes' | 'picks', label: string, note = '') =>
  `<button type="button" class="ta-sw" role="switch" aria-checked="${G[key]}" data-a="give-toggle" data-v="${key}"><span>${label}${note ? `<br><small>${note}</small>` : ''}</span><i></i></button>`;

function giveView() {
  const t = tripById(G.tripId);
  if (!t) return null;
  if (!friends) {
    const body = failed
      ? '<p>朋友名單讀取失敗，請確認網路後再試一次。</p><button type="button" class="ta-ghost ta-w" data-a="give-retry">重試</button>'
      : '<p class="ta-sub" aria-busy="true">讀取朋友名單…</p>';
    return { title: '複製給朋友', body };
  }
  const must = myMustIds(state.data.marks, state.identity.userId);
  const count = (choice: Parameters<typeof spotsToGive>[3]) => spotsToGive(t.id, state.data, must, choice).length;
  const picked = G.ids ? spotsOf(t.id).filter((s) => G.ids!.has(String(s.id))) : spotsOf(t.id);
  const hidden = picked.filter((s) => s.is_private).length;
  const old = [...G.to].filter((e) => given.has(e));
  const days = daysOf(t.id).length;
  const mustOnly = count({ onlyMust: true });
  const mustAll = count({ onlyMust: true, days: G.days });
  const total = count({ ids: G.ids, onlyMust: G.onlyMust, days: G.days });
  const nothing = !total && (!!G.ids || !G.days || !days);
  const undo = sent.filter((s) => s.tripId === G.tripId && canUndo(s));
  return {
    title: G.ids ? `把 ${G.ids.size} 個景點給朋友` : `把「${t.name}」給朋友`,
    body: `${undo.map((s) => `<div class="ta-line"><span>剛才給了 ${esc(s.names)}</span><button type="button" class="ta-link ta-nowrap" data-a="give-undo" data-v="${esc(s.batch)}">收回</button></div>`).join('')}
<p class="ta-lab">給誰</p><button type="button" class="ta-who" data-a="give-who"><span>${G.to.size ? esc(names([...G.to])) : '選擇朋友'}<small>${G.to.size ? `${G.to.size} 位` : `名單裡有 ${friends.length} 位`}</small></span>${icon('chevron-right')}</button>
${old.length ? `<p class="ta-lab">${esc(names(old))}已經有一份了</p>${G.ids ? '<p class="ta-sub ta-mb">會加進他那一份，已經有的會略過，他改過的安排不會動。</p>' : `<div class="ta-mb" role="radiogroup" aria-label="已經有一份的朋友">${radio('give-again', 'add', G.again === 'add', '補上他沒有的景點', '他改過的安排不會動')}${radio('give-again', 'new', G.again === 'new', '另外再給一份新的', '他會有兩份')}</div>`}` : ''}
${
  G.ids
    ? ''
    : `<p class="ta-lab">想去的地方</p><div class="ta-mb" role="radiogroup" aria-label="想去的地方">${radio('give-what', 'all', !G.onlyMust, `全部 ${count({})} 個`)}${radio('give-what', 'must', G.onlyMust, state.data.marks ? `只給我的必去 ${mustOnly} 個` : '只給我的必去', !state.data.marks ? '必去讀取失敗，先不能選' : G.days && mustAll > mustOnly ? `排在固定時間的點也會一起給，共 ${mustAll} 個` : '', !state.data.marks)}</div>
<p class="ta-lab">一起給</p>${toggle('days', days ? '天數安排' : '天數安排（這趟還沒排）', days ? `${days} 天，含商圈、時間、順序` : '')}${toggle('routes', '存過的交通方式')}${toggle('notes', '公開的注意事項', '只有文字，附件不會給')}`
}${toggle('picks', '標出我的必去', state.data.marks ? '他會看到「站長推薦」' : '必去讀取失敗，但仍會標出來')}
<p class="ta-hint ta-givehint"><b>不會給的：</b>住宿等不公開的地點${hidden ? `（${hidden} 個）` : ''}、出發日、去過和評價、想買清單。<br><b>備註會照原文給</b>，寫到住宿位置的話他看得到。${G.ids ? '這幾個景點之間存過的交通方式也會給。' : ''}</p>`,
    footer: `<button type="button" class="ta-main" data-a="give-send"${G.to.size && !nothing ? '' : ' disabled'}>${icon('send')}${nothing ? (G.ids ? '選到的都不公開，不能給' : '沒有可以給的景點') : G.to.size ? `複製給 ${G.to.size} 位朋友` : '先選要給誰'}</button>`,
  };
}

function openGive(ids: Set<string> | null) {
  if (!allowed() || offlineBlocked()) return;
  G = { ...fresh(), tripId: String(state.tripId), ids };
  friends = null;
  given = new Set();
  openSheet({ live: true, view: giveView });
  void readPeople();
}
actions.give = () => openGive(null);
actions['bulk-give'] = () => {
  if (state.selection?.size) openGive(new Set(state.selection));
};
actions['give-retry'] = () => {
  failed = false;
  redraw();
  void readPeople();
};
actions['give-what'] = (v, el) => {
  G.onlyMust = v === 'must';
  redraw(el);
};
actions['give-again'] = (v, el) => {
  G.again = v as typeof G.again;
  redraw(el);
};
actions['give-toggle'] = (v, el) => {
  const key = v as 'days' | 'routes' | 'notes' | 'picks';
  G[key] = !G[key];
  redraw(el);
};

// ---- 給誰 ----

// 打字時只換清單，輸入框不重畫，選過的也不會被搜尋清掉
actions['give-who'] = () => {
  if (!friends) return;
  const people = friends;
  let q = '';
  const list = () => {
    const found = people.filter((f) => `${f.name} ${f.email}`.toLowerCase().includes(q.trim().toLowerCase()));
    if (!people.length) return '<p class="ta-sub">朋友名單是空的。新朋友要先在後台加進名單。</p>';
    if (!found.length) return `<p class="ta-sub">沒有叫「${esc(q.trim())}」的朋友。新朋友要先在後台加進名單。</p>`;
    return `<div class="ta-menu">${found
      .map((f) => {
        const on = G.to.has(f.email);
        const full = !on && G.to.size >= MAX_FRIENDS;
        const note = given.has(f.email) ? '已經給過一份' : f.name === f.email ? '' : f.email;
        return `<button type="button" class="ta-friend" role="checkbox" aria-checked="${on}" data-who="${esc(f.email)}"${full ? ' disabled' : ''}><span class="ta-tick">${on ? icon('check') : ''}</span><span>${esc(f.name)}${note ? `<small>${esc(note)}</small>` : ''}</span></button>`;
      })
      .join('')}</div>${G.to.size >= MAX_FRIENDS ? `<p class="ta-sub ta-mt8">一次最多給 ${MAX_FRIENDS} 位，其他人下一次再給。</p>` : ''}`;
  };
  const label = () => (G.to.size ? `選好了，共 ${G.to.size} 位` : '先不選');
  openSheet({
    view: () => ({
      title: '給誰',
      body: `${people.length > 6 ? '<label class="ta-fld"><span>搜尋朋友</span><input type="search" id="ta-g-q" autocomplete="off"></label>' : ''}<div data-role="list">${list()}</div>`,
      footer: `<button type="button" class="ta-main" data-a="sheet-back">${label()}</button>`,
    }),
    mount: (el) => {
      const box = $('[data-role="list"]', el)!;
      const paint = () => {
        box.innerHTML = list();
        $('footer .ta-main', el)!.textContent = label();
      };
      $<HTMLInputElement>('#ta-g-q', el)?.addEventListener('input', (e) => {
        q = (e.target as HTMLInputElement).value;
        paint();
      });
      box.addEventListener('click', (e) => {
        const email = (e.target as Element).closest<HTMLButtonElement>('[data-who]')?.dataset.who;
        if (!email) return;
        if (!G.to.delete(email)) G.to.add(email);
        paint();
        $(`[data-who="${CSS.escape(email)}"]`, box)?.focus({ preventScroll: true });
      });
    },
    closed: () => refreshSheets(),
  });
};

// ---- 送出與收回 ----

actions['give-send'] = async (_, el) => {
  const t = tripById(G.tripId);
  if (!t || !G.to.size) return;
  const ids = G.ids;
  let rows: CopyResult[] = [];
  const ok = await runWrite('複製給朋友', async () => {
    rows = await copyTrip(G.tripId, [...G.to], {
      add: !!ids || G.again === 'add',
      onlyMust: G.onlyMust,
      days: G.days,
      routes: G.routes,
      notes: G.notes,
      picks: G.picks,
      ids: ids && [...ids],
    });
  }, el);
  // 失敗時重查給過誰：連線中斷的話，可能其實已經送到了
  if (!ok) return void readPeople();
  const changed = rows.filter((r) => r.is_new || r.spot_count);
  const batch = rows[0]?.batch ?? '';
  if (changed.length && batch) sent = [...sent.filter(canUndo), { tripId: String(t.id), batch, at: Date.now(), names: names(changed.map((r) => r.email)) }];
  if (ids) state.selection = null;
  popSheet(1);
  render();
  const message = giveMessage(t.name, !ids && rows.some((r) => r.is_new), `${window.location.origin}/trip`);
  openSheet({
    view: () => ({
      title: changed.length ? '給好了' : '沒有新的要給',
      body: `<ul class="ta-given">${rows.map((r) => `<li>${icon(r.is_new || r.spot_count ? 'circle-check' : 'minus')}<span>${esc(resultText(nameOf(r.email), r))}</span></li>`).join('')}</ul>
${changed.length ? `<p class="ta-givelab">把這段傳給他，他登入後就在「我的行程」：</p><pre class="ta-givemsg">${esc(message)}</pre>` : ''}<p class="ta-sub">之後你改自己的行程，他那份不會跟著變。有新的景點想給，再按一次「複製給朋友」。</p>`,
      footer: changed.length
        ? `<button type="button" class="ta-ghost" data-a="give-undo" data-v="${esc(batch)}">收回這次</button><button type="button" class="ta-main" data-role="copy">${icon('copy')}複製訊息</button>`
        : '<button type="button" class="ta-main" data-a="sheet-back">好</button>',
    }),
    mount: (level) =>
      $('[data-role="copy"]', level)?.addEventListener('click', () =>
        (navigator.clipboard?.writeText(message) ?? Promise.reject()).then(
          () => toast('訊息複製好了'),
          () => toast('這個瀏覽器不讓網頁複製，請長按文字')
        )
      ),
  });
};

actions['give-undo'] = (batch) => {
  const one = sent.find((s) => s.batch === batch);
  if (!one || offlineBlocked()) return;
  confirmSheet({
    title: '收回這次？',
    message: `${one.names}這次拿到的會刪掉，他在這幾分鐘加進去的東西也會一起刪，找不回來。`,
    confirm: '收回',
    run: () =>
      void runWrite('收回', () => undoCopy(batch)).then((ok) => {
        if (!ok) return;
        sent = sent.filter((s) => s.batch !== batch);
        closeSheets();
        toast('收回了');
      }),
  });
};

// ---- 朋友：複製成我的行程 ----

actions['self-copy'] = async (_, el) => {
  const source = trip();
  const { email } = state.identity;
  if (!source || !isHostTrip(source) || !canStartOwn(state.identity) || offlineBlocked()) return;
  const from = String(source.id);
  let madeId = '';
  const ok = await runWrite('複製成我的行程', async () => {
    const [row] = await copyTrip(from, [email!.toLowerCase()], { picks: false });
    madeId = row.trip_id;
    await refresh();
  }, el);
  if (!ok) return;
  if (!tripById(madeId)) return toast('複製好了，但畫面還沒更新。重新整理後就在「我的行程」');
  setTrip(madeId);
  state.tab = 'plan';
  render();
  toast('變成你自己的一份了', () => void runWrite('復原', async () => {
    await deleteTrip(madeId);
    state.data.trips = state.data.trips.filter((t) => String(t.id) !== madeId);
    if (String(state.tripId) === madeId) setTrip(from);
    await refresh();
  }));
};
