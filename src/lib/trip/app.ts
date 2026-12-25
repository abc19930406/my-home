// /trip 的進入點：讀資料、外框(頂列與四個分頁)、點擊分派。
// 身份由頁面(trip.astro)傳進來，這裡不呼叫 getSession / onAuthStateChange。
import { loadData, loadIdentity, useClient } from './data';
import { initLogin } from './login';
import { initMap } from './map';
import { openPickStack, selectPick } from './map-pick';
import { GUEST, resolveIdentity } from './permissions';
import { syncHere } from './here-mode';
import { initRefresh } from './refresh';
import { closeSheets, hideToast, initSheets, refreshSheets, syncHistory, toast, usePages } from './sheet';
import {
  applyUrl, clearCache, emptyData, openFirstTrip, ownsTrips, readCache, readUrl, saveCache, setRenderer, state, trip, tripById, writeUrl,
  type Tab,
} from './store';
import { canStartOwn, isHostTrip } from './own-trip';
import { openSpot } from './spot-detail';
import { openSpotFormAt } from './spot-form';
import { openPlaceCard } from './place-card';
import './spot-bulk';
import './item-form';
import './item-sheet';
import './resources';
import { setAccessToken } from './ai';
import './give';
import './notes';
import './trip-delete';
import './trip-settings';
import './trip-switcher';
import { renderItems } from './view-items';
import { renderMore } from './view-more';
import { renderPlan } from './view-plan';
import { openStack, renderSpots, resetBar, selectOnMap, type Frame } from './view-spots';
import { closeZone, openZone } from './view-zone';
import './zone-actions';
import { leaveDraft, moveCenter } from './zone-manage';
import { $, actions, empty, esc, icon } from './ui';
import { setReload } from './write';

const TABS: [Tab, string, string][] = [
  ['plan', '行程', 'calendar-event'],
  ['spots', '景點', 'map-pin'],
  ['items', '收藏', 'shopping-bag'],
  ['more', '更多', 'dots'],
];

export function startApp(root: HTMLElement, supabase: any, adminEmail: string) {
  useClient(supabase);
  initLogin(supabase);
  const initialUrl = readUrl();
  const get = (name: string) => $(`[data-el="${name}"]`, root)!;
  const frame: Frame = { view: get('view'), bar: get('bar'), panel: get('panel'), float: get('float'), mapui: get('mapui') };
  const top = get('top');
  const tabs = get('tabs');
  const rail = get('rail');
  initSheets({ layer: get('layer'), toast: get('toast'), frame: [top, frame.view, tabs, rail] });

  usePages({
    count: () => Number(!!state.zoneId) + Number(!!state.draft),
    close: () => (state.draft ? leaveDraft() : closeZone()),
  });

  let started = false;
  let userId: string | null | undefined; // undefined = 還不知道是誰
  let user: { id: string; email?: string } | null = null;
  let loadSeq = 0;

  function renderFrame() {
    const t = trip();
    const { identity } = state;
    const nav = TABS.map(([key, label, name]) => `<button type="button" data-a="tab" data-v="${key}"${state.tab === key ? ' aria-current="page"' : ''}>${icon(name)}${label}</button>`).join('');
    tabs.innerHTML = nav;
    const home = identity.isAdmin ? `<button type="button" data-a="home" aria-label="回首頁">${icon('home')}</button>` : '';
    rail.innerHTML = home + nav;
    const account = !identity.userId
      ? '<button type="button" class="ta-login" data-a="login">登入</button>'
      : `<button type="button" class="ta-ib" data-a="account" aria-label="帳號"><span class="ta-ava">${esc((identity.email || '?')[0].toUpperCase())}</span></button>`;
    // 兩份的名稱常常相同，標出是誰的。站長自己的、訪客、名單外的人不標
    const own = !t ? '' : isHostTrip(t) ? (ownsTrips() ? '站長的' : '') : identity.isAdmin ? '朋友的' : '我的';
    top.innerHTML = `${identity.isAdmin ? `<button type="button" class="ta-ib ta-mobile" data-a="home" aria-label="回首頁">${icon('home')}</button>` : ''}
<button type="button" class="ta-tripbtn" data-a="trips" aria-haspopup="dialog"${state.phase === 'ready' ? '' : ' disabled'}><span aria-hidden="true">${esc(t?.emoji || '🧳')}</span><span class="ta-t">${esc(t?.name ?? (state.phase === 'loading' ? '讀取中' : '選擇行程'))}</span>${own ? `<span class="ta-own">${own}</span>` : ''}${icon('chevron-down')}</button>
<span class="ta-sp"></span>${identity.isAdmin && state.phase === 'ready' && t && isHostTrip(t) ? `<button type="button" class="ta-ib" data-a="ai" aria-label="AI 助手">${icon('sparkles')}</button>` : ''}${state.phase === 'loading' ? '' : account}`;
  }

  const notices = () =>
    (state.offline ? '<div class="ta-offline" role="alert"><span>連不上伺服器，先顯示上次讀到的內容。現在不能修改。</span><button type="button" data-a="retry">重試</button></div>' : '') +
    (state.identity.role === 'stranger' ? '<div class="ta-offline" role="status"><span>這個帳號沒有被邀請，可以繼續瀏覽。</span></div>' : '');

  function render() {
    syncHere();
    // 重畫後把焦點放回原本的按鈕(鍵盤操作)
    const focused = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('[data-el="view"] [data-a], [data-el="tabs"] [data-a], [data-el="rail"] [data-a], [data-el="top"] [data-a]');
    const selector = focused ? `[data-a="${focused.dataset.a}"]${focused.dataset.v !== undefined ? `[data-v="${CSS.escape(focused.dataset.v)}"]` : ''}` : '';

    root.dataset.tab = state.tab;
    root.dataset.phase = state.phase;
    root.toggleAttribute('data-draft', !!state.draft); // 調整商圈時收起分頁與頂列
    frame.view.dataset.tab = state.tab;
    renderFrame();
    get('notice').innerHTML = notices();

    const ready = state.phase === 'ready' && !!state.tripId;
    const spots = ready && state.tab === 'spots';
    frame.view.dataset.map = spots ? 'on' : 'off';
    if (ready && state.tab === 'plan') {
      resetBar();
      renderPlan(frame);
    } else if (ready && state.tab === 'items') {
      resetBar();
      frame.float.innerHTML = frame.mapui.innerHTML = '';
      renderItems(frame);
    } else if (state.phase === 'ready' && state.tab === 'more') {
      resetBar();
      frame.bar.innerHTML = frame.float.innerHTML = frame.mapui.innerHTML = '';
      renderMore(frame);
    } else if (!spots) {
      resetBar();
      frame.bar.innerHTML = frame.float.innerHTML = frame.mapui.innerHTML = '';
      if (state.phase === 'loading') {
        frame.panel.innerHTML = `<div class="ta-pad" aria-busy="true"><span class="ta-sub">讀取中…</span>${'<div class="ta-sk"></div>'.repeat(6)}</div>`;
      } else if (state.phase === 'failed') {
        frame.panel.innerHTML = empty('search-off', '讀取失敗', '請確認網路後再試一次。', '<button type="button" class="ta-main" data-a="retry">重試</button>');
      } else {
        frame.panel.innerHTML = empty('map-pin-plus', '還沒有行程', state.identity.isAdmin ? '點上方的「選擇行程」新增第一趟。' : canStartOwn(state.identity) ? '點上方的「選擇行程」開一趟你自己的。' : '規劃好之後會出現在這裡。');
      }
    } else {
      renderSpots(frame);
    }

    if (selector && document.activeElement === document.body) {
      [...root.querySelectorAll<HTMLElement>(selector)].find((x) => x.offsetParent)?.focus({ preventScroll: true });
    }
    writeUrl();
    refreshSheets();
    if (started) syncHistory();
  }
  setRenderer(render);

  let loading = 0;
  async function load() {
    const seq = ++loadSeq;
    const current = user;
    loading++;
    const [identity, data] = await Promise.all([
      loadIdentity(current, adminEmail).catch((err) => {
        console.warn('身份讀取失敗：', err);
        // 查不到協作權限時只當一般帳號；站長用 Email 比對，不需要查詢
        return current
          ? resolveIdentity({ userId: current.id, email: current.email ?? '', adminEmail, allowed: true, tripPermissions: [], countryIds: [] })
          : GUEST;
      }),
      loadData(!!current, !!current && current.email === adminEmail).catch((err) => {
        console.warn('資料讀取失敗：', err);
        return null;
      }),
    ]).finally(() => loading--);
    if (seq !== loadSeq) return;

    state.identity = identity;
    const cached = data ? null : readCache(current?.id ?? null);
    if (data) state.data = data;
    else if (state.phase !== 'ready') state.data = cached ?? emptyData();
    state.offline = !data;
    state.phase = data || cached || state.phase === 'ready' ? 'ready' : 'failed';

    if (state.phase === 'ready') {
      if (!started) {
        started = true;
        applyUrl(initialUrl);
        render();
        const open = state.openSpotId;
        if (open) openSpot(open);
      } else if (!tripById(state.tripId)) {
        openFirstTrip();
      }
      if (data) {
        state.loadedAt = Date.now();
        saveCache();
      }
    }
    render();
  }
  setReload(load);

  initRefresh(async (ready) => {
    if (loading || !started) return 'skipped';
    const seq = loadSeq;
    const current = user;
    let identity, data;
    try {
      [identity, data] = await Promise.all([loadIdentity(current, adminEmail), loadData(!!current, !!current && current.email === adminEmail)]);
    } catch (err) {
      console.warn('更新失敗：', err);
      return 'failed';
    }
    // 期間換了身份或有別的讀取，這份就不用了
    if (seq !== loadSeq || !ready()) return 'skipped';
    state.identity = identity;
    // 收藏、優惠券、必去單獨讀失敗時，保留畫面上原本的
    state.data = { ...data, shelf: data.shelf ?? state.data.shelf, resources: data.resources ?? state.data.resources, marks: data.marks ?? state.data.marks };
    state.offline = false;
    state.loadedAt = Date.now();
    if (!tripById(state.tripId)) openFirstTrip();
    saveCache();
    render();
    return 'ok';
  });

  root.addEventListener('click', (e) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-a]');
    if (!el || (el as HTMLButtonElement).disabled || !root.contains(el)) return;
    actions[el.dataset.a!]?.(el.dataset.v ?? '', el);
  });

  actions.tab = (value) => {
    closeSheets();
    hideToast();
    state.tab = value as Tab;
    state.selection = null;
    state.picking = false;
    state.zoneId = null;
    state.zoneFrom = 'plan';
    state.currentId = null;
    frame.panel.scrollTop = 0;
    render();
  };
  actions.home = () => window.location.assign('/');
  actions.retry = () => {
    if (state.phase === 'failed') {
      state.phase = 'loading';
      render();
    }
    void load().then(() => !state.offline && state.phase === 'ready' && toast('已重新連線'));
  };
  window.addEventListener('offline', () => {
    state.offline = true;
    render();
  });
  window.addEventListener('online', () => void load());
  // 分頁放過夜再回來時，重新算「今天」
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && started && state.tab === 'plan') render();
  });

  render();
  void initMap(get('map'), {
    select: (id) => (state.picking ? selectPick(id) : state.zoneId ? actions.spot(id, document.body) : selectOnMap(id)),
    open: (mark) => (state.draft ? moveCenter({ lat: mark.lat, lng: mark.lng }) : mark.zoneId ? openZone(mark.zoneId) : actions.spot(mark.spotId!, document.body)),
    center: moveCenter,
    stack: (ids) => (state.picking ? openPickStack(ids) : openStack(ids)),
    longPress: (point) => void openSpotFormAt(point),
    place: (placeId) => void openPlaceCard(placeId),
    notice: (message) => toast(message),
  });

  return {
    // 頁面取得或更換登入狀態時呼叫。身份沒變(只是換 token)就不重讀
    setUser(next: { id: string; email?: string } | null, accessToken = '') {
      setAccessToken(accessToken);
      const id = next?.id ?? null;
      if (id === userId) return;
      const signedOut = userId !== undefined && userId !== null && id === null;
      userId = id;
      user = next;
      if (signedOut) {
        // 在別的分頁登出：清掉手上可能含不公開景點的資料，整頁重來
        clearCache();
        window.location.reload();
        return;
      }
      void load();
    },
  };
}
