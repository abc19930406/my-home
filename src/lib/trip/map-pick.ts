// 行程頁「從地圖挑」：某一天的地圖上顯示存過的景點，點了出小卡，按一下加進那天最後。
import { addStop, lastStop } from './day-pick';
import { between, formatDistance } from './geo';
import { fitAll, type Marker } from './map';
import { openSheet, popSheet } from './sheet';
import { pickable } from './spot-filter';
import { areaOfSpot, canEdit, colorOf, dayNumbersOf, daysOf, emojiOf, kindName, render, spotById, spotInfo, spotsOf, state, stopsOf } from './store';
import type { Spot, TripDay } from './types';
import { actions, esc, icon } from './ui';
import { offlineBlocked } from './write';
import { spotPoint } from './zone';

export const canPick = (day: TripDay | null) => !!day && canEdit() && !state.offline;

const choices = (day: TripDay) =>
  pickable(spotsOf(state.tripId), new Set(stopsOf(day.id).map((x) => String(x.spot_id))), spotInfo(), state.showChain);

export const pickMarkers = (day: TripDay): Marker[] =>
  choices(day).map((s) => ({
    ...spotPoint(s)!,
    id: String(s.id),
    name: s.name,
    emoji: emojiOf(s),
    color: colorOf(s),
    active: String(s.id) === state.currentId,
  }));

// 剛加進去的那個已經不在可挑的裡面，小卡會自己收掉；按復原又會回來
export function pickFloat(day: TripDay): string {
  const s = choices(day).find((x) => String(x.id) === state.currentId);
  const done = `<button type="button" class="ta-fab ta-keep" data-a="map-pick-done">${icon('check')}完成</button>`;
  if (!s) return done;
  const last = lastStop(day.id);
  const days = dayNumbersOf(s.id);
  return `${done}<div class="ta-mcard ta-keep"><button type="button" data-a="spot" data-v="${esc(s.id)}"><span class="ta-nm">${esc(emojiOf(s))} ${esc(s.name)}</span>
<span class="ta-mt"><span>${esc(kindName(s))}</span><span>${esc(areaOfSpot(s))}</span>${last ? `<span>離最後一站 ${formatDistance(between(last.at!, spotPoint(s)!))}</span>` : ''}${days.length ? `<span class="ta-pill">第 ${days.join('、')} 天</span>` : ''}</span></button>
<button type="button" class="ta-addd ta-muted" data-a="uncur" aria-label="關閉">${icon('x')}</button>
<div class="ta-go"><button type="button" class="ta-main" data-a="map-pick-add" data-v="${esc(s.id)}">${icon('plus')}加入第 ${day.day_number} 天</button></div></div>`;
}

const currentDay = () => daysOf(state.tripId).find((d) => d.day_number === state.day) ?? null;

export function selectPick(id: string) {
  state.currentId = id;
  render();
}

// 同一棟樓裡的幾個：列出來選一個，回到地圖上出小卡
export function openPickStack(ids: string[]) {
  openSheet({
    view: () => {
      const spots = ids.map((id) => spotById(id)).filter((s): s is Spot => !!s);
      return {
        title: `這裡有 ${spots.length} 個景點`,
        flush: true,
        body: spots
          .map((s) => `<button type="button" class="ta-tr" data-a="map-pick-choose" data-v="${esc(s.id)}"><span>${esc(emojiOf(s))}</span><span><span class="ta-nm">${esc(s.name)}</span><span class="ta-mt">${esc(kindName(s))}</span></span><span></span></button>`)
          .join(''),
      };
    },
  });
}

actions['map-pick-choose'] = (id) => {
  popSheet(1);
  selectPick(id);
};

actions['map-pick'] = () => {
  if (offlineBlocked() || !canPick(currentDay())) return;
  state.picking = true;
  state.currentId = null;
  render();
};

actions['map-pick-done'] = () => {
  state.picking = false;
  state.currentId = null;
  render();
  fitAll(); // 回到整天的路線
};

actions['map-pick-add'] = (id, el) => {
  const day = currentDay();
  if (day) void addStop(String(day.id), id, el);
};
