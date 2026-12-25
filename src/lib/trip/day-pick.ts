// 把景點加進某一天：「加入景點」清單(依離最後一站的距離)與「順路還可以去」(TRIP_REDESIGN_SPEC 4.3)。
import { deleteDaySpots, fetchDaySpots, insertDaySpots, saveDayOrder } from './data';
import { between, formatDistance, type LatLng } from './geo';
import { fitAll } from './map';
import { suggestNearby } from './plan';
import { openSheet, toast } from './sheet';
import { openSpotForm } from './spot-form';
import { filterSpots, NO_FILTERS, statusOf } from './spot-filter';
import {
  areaOfSpot, asNewRows, daysOf, emojiOf, isChain, isLodging, removeDaySpots, spotById, spotInfo, spotsOf, state,
  stopsOf, upsertDaySpots,
} from './store';
import type { DaySpot, Spot, TripDay } from './types';
import { $, actions, empty, esc, icon } from './ui';
import { offlineBlocked, runWrite } from './write';

const SHOWN = 60;
let pickDay = '';
let query = '';

const dayById = (id: string) => state.data.days.find((d) => String(d.id) === id) ?? null;
export const place = (s: Spot | null): LatLng | null => (s && s.lat != null && s.lng != null ? { lat: Number(s.lat), lng: Number(s.lng) } : null);
// 那一天最後一個有座標的站
export const lastPlace = (stops: DaySpot[]) => [...stops].reverse().map((x) => spotById(x.spot_id)).find((s) => place(s)) ?? null;
const nextIndex = (stops: DaySpot[]) => (stops.length ? Math.max(...stops.map((x) => x.order_index)) + 1 : 0);

const removeAdded = (ids: string[]) => async () => {
  await deleteDaySpots(ids);
  removeDaySpots(ids);
};

// 加到那一天最後，附復原。清單與地圖共用
export async function addStop(dayId: string, spotId: string, el?: HTMLElement): Promise<boolean> {
  let added: string[] = [];
  const ok = await runWrite('加入景點', async () => {
    const rows = await insertDaySpots([{ day_id: dayId, spot_id: spotId, order_index: nextIndex(stopsOf(dayId)) }]);
    added = rows.map((x) => String(x.id));
    state.data.daySpots.push(...rows);
  }, el);
  if (ok) toast(`加為第 ${stopsOf(dayId).length} 站`, () => void runWrite('復原', removeAdded(added)));
  return ok;
}

// ---- 加入景點 ----

function pickList(day: TripDay) {
  const stops = stopsOf(day.id);
  const last = lastPlace(stops);
  const from = place(last);
  const all = spotsOf(state.tripId);
  const found = query.trim()
    ? filterSpots(all, { ...NO_FILTERS, q: query }, spotInfo())
    : all.filter((s) => statusOf(s) === 'want');
  const list = found
    .map((s) => {
      const at = place(s);
      return { s, meters: from && at ? between(from, at) : null };
    })
    .sort((a, b) => (a.meters ?? Infinity) - (b.meters ?? Infinity));

  const others = (id: string) =>
    daysOf(state.tripId)
      .filter((d) => String(d.id) !== String(day.id) && stopsOf(d.id).some((x) => String(x.spot_id) === id))
      .map((d) => d.day_number);
  const rows = list.slice(0, SHOWN).map(({ s, meters }) => {
    const id = String(s.id);
    const here = stops.some((x) => String(x.spot_id) === id);
    const on = others(id);
    return `<button type="button" class="ta-tr ta-pick" data-a="pick-toggle" data-v="${esc(id)}" aria-pressed="${here}"><span>${esc(emojiOf(s))}</span>
<span><span class="ta-nm">${esc(s.name)}</span><span class="ta-mt"><span>${esc(areaOfSpot(s))}</span>${meters != null ? `<span>${formatDistance(meters)}</span>` : ''}${on.length ? `<span class="ta-pill">第 ${on.join('、')} 天</span>` : ''}</span></span>
<span class="ta-tick">${here ? icon('check') : ''}</span></button>`;
  });

  const hint = last ? `離最後一站「${esc(last.name)}」近的排前面` : '先挑第一站，接著會依距離排序';
  const tail =
    list.length > SHOWN
      ? `<p class="ta-sub ta-pickhint">還有 ${list.length - SHOWN} 個，輸入關鍵字縮小範圍</p>`
      : list.length
        ? ''
        : empty('search', '沒有符合的景點', query.trim() ? '換個關鍵字，或新增一個景點。' : '想去的景點都看完了，可以新增一個。');
  return `<p class="ta-sub ta-pickhint">${hint}</p>${rows.join('')}${tail}`;
}

export function openPick(dayId: string) {
  if (offlineBlocked()) return;
  pickDay = dayId;
  query = '';
  const before = stopsOf(dayId).length;
  openSheet({
    live: true,
    side: true,
    // 原本不到兩站時，地圖還停在全部或單一站上；加完後顯示整天
    closed: () => {
      if (before < 2 && stopsOf(dayId).length > before) fitAll();
    },
    view: () => {
      const day = dayById(pickDay);
      if (!day) return null;
      return {
        title: `加入第 ${day.day_number} 天`,
        flush: true,
        body: `<div class="ta-picksearch"><input id="ta-pick-q" type="search" placeholder="搜尋存過的景點" aria-label="搜尋存過的景點" autocomplete="off" value="${esc(query)}"></div><div id="ta-picklist">${pickList(day)}</div>`,
        footer: `<button type="button" class="ta-ghost" data-a="pick-new">${icon('plus')}新的景點</button><button type="button" class="ta-main" data-a="sheet-close">完成</button>`,
      };
    },
    mount: (el) => {
      $<HTMLInputElement>('#ta-pick-q', el)!.addEventListener('input', (e) => {
        query = (e.target as HTMLInputElement).value;
        const day = dayById(pickDay);
        if (day) $('#ta-picklist', el)!.innerHTML = pickList(day);
      });
    },
  });
}

actions.pick = (dayId) => openPick(dayId);
actions['pick-new'] = () => openSpotForm({ prefill: query.trim() ? { name: query.trim() } : {} });

actions['pick-toggle'] = (spotId, el) => {
  const day = dayById(pickDay);
  if (!day) return;
  const stops = stopsOf(day.id);
  const mine = stops.filter((x) => String(x.spot_id) === spotId);
  // 重畫後把焦點放回剛點的那一列
  const refocus = () => $(`[data-a="pick-toggle"][data-v="${CSS.escape(spotId)}"]`)?.focus({ preventScroll: true });

  if (mine.length) {
    void runWrite('移出這一天', removeAdded(mine.map((x) => String(x.id))), el).then((ok) => {
      if (!ok) return;
      refocus();
      toast('移出了', () => void runWrite('復原', async () => void state.data.daySpots.push(...(await insertDaySpots(asNewRows(mine))))));
    });
    return;
  }
  void addStop(pickDay, spotId, el).then((ok) => ok && refocus());
};

// ---- 順路還可以去 ----

export function nearbyHtml(day: TripDay) {
  const stops = stopsOf(day.id)
    .map((x) => ({ x, spot: spotById(x.spot_id) }))
    .flatMap(({ x, spot }) => {
      const at = place(spot);
      return spot && at ? [{ ...at, id: String(x.id), name: spot.name }] : [];
    });
  const used = new Set(daysOf(state.tripId).flatMap((d) => stopsOf(d.id).map((x) => String(x.spot_id))));
  const candidates = spotsOf(state.tripId)
    .filter((s) => statusOf(s) === 'want' && !used.has(String(s.id)) && !isChain(s) && !isLodging(s))
    .flatMap((s) => {
      const at = place(s);
      return at ? [{ ...at, spot: s }] : [];
    });
  const found = suggestNearby(stops, candidates);
  if (!found.length) return '';
  return `<section class="ta-sec"><h3>順路還可以去</h3><p>離今天某一站 1.2 公里內，還沒排進行程的想去景點</p><ul class="ta-near">${found
    .map(
      ({ item: { spot }, after, meters }) =>
        `<li><button type="button" class="ta-nearname" data-a="spot" data-v="${esc(spot.id)}"><span class="ta-nm">${esc(emojiOf(spot))} ${esc(spot.name)}</span><span class="ta-mt">${formatDistance(meters)}，離 ${esc(after.name)}</span></button>
<button type="button" class="ta-ghost ta-w" data-a="add-near" data-v="${esc(spot.id)}" data-after="${esc(after.id)}" data-day="${esc(day.id)}">${icon('plus')}排進這天</button></li>`
    )
    .join('')}</ul></section>`;
}

// 插在最近那一站後面：先新增，再一次寫回整天順序；排序寫不進去就把新增的撤掉
actions['add-near'] = (spotId, el) => {
  const dayId = el.dataset.day!;
  const after = el.dataset.after!;
  let added = '';
  void runWrite('排進這天', async () => {
    const [made] = await insertDaySpots([{ day_id: dayId, spot_id: spotId, order_index: nextIndex(stopsOf(dayId)) }]);
    added = String(made.id);
    try {
      const fresh = (await fetchDaySpots(dayId)).sort((a, b) => a.order_index - b.order_index);
      const mine = fresh.find((r) => String(r.id) === added)!;
      const order = fresh.filter((r) => r !== mine);
      const at = order.findIndex((r) => String(r.id) === after);
      order.splice(at < 0 ? order.length : at + 1, 0, mine);
      const saved = await saveDayOrder(order.map((r, i) => ({ ...r, order_index: i })));
      state.data.daySpots.push(made);
      upsertDaySpots(saved);
    } catch (err) {
      await deleteDaySpots([added]).catch(() => {});
      throw err;
    }
  }, el).then((ok) => {
    if (ok) toast(`排進第 ${stopsOf(dayId).findIndex((x) => String(x.id) === added) + 1} 站`, () => void runWrite('復原', removeAdded([added])));
  });
};
