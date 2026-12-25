// 把商圈排進某一天(ZONE_SPEC 3.1)。同一天不能重複同一區，不同天可以。
import { deleteDaySpots, insertDaySpots } from './data';
import { openSheet, popSheet, toast } from './sheet';
import { canEdit, daysOf, nextIndex, removeDaySpots, rowsOf, state, stopCount, zoneById, zoneDays, zonesHere, zonesToPick } from './store';
import { actions, empty, esc, icon } from './ui';
import { lacksFood, mixText } from './view-zone';
import { offlineBlocked, runWrite } from './write';

const dayOf = (dayId: string) => daysOf(state.tripId).find((d) => String(d.id) === dayId) ?? null;
const has = (dayId: string, zoneId: string) => rowsOf(dayId).some((x) => String(x.zone_id) === zoneId);

async function addZone(dayId: string, zoneId: string, el: HTMLElement): Promise<boolean> {
  const day = dayOf(dayId);
  const zone = zoneById(zoneId);
  if (!day || !zone || !canEdit()) return false;
  if (has(dayId, zoneId)) {
    toast(`第 ${day.day_number} 天已經有這一區`);
    return false;
  }
  let added: string[] = [];
  const ok = await runWrite('加入商圈', async () => {
    const rows = await insertDaySpots([{ day_id: dayId, zone_id: zoneId, order_index: nextIndex(dayId) }]);
    added = rows.map((x) => String(x.id));
    state.data.daySpots.push(...rows);
  }, el);
  if (!ok) return false;
  popSheet(1);
  toast(`第 ${day.day_number} 天加入${zone.name}`, () => void runWrite('復原', async () => {
    await deleteDaySpots(added);
    removeDaySpots(added);
  }));
  return true;
}

// ---- 這一天要去哪一區 ----

let picking = '';
actions['zone-pick'] = (dayId) => {
  if (offlineBlocked()) return;
  picking = dayId;
  openSheet({
    live: true,
    view: () => {
      const day = dayOf(picking);
      if (!day) return null;
      const book = zonesHere();
      return {
        title: `第 ${day.day_number} 天去哪一區`,
        flush: true,
        body:
          zonesToPick(book)
            .map((z) => {
              const spots = book.spots(z.id);
              const days = zoneDays(z.id);
              const lacks = lacksFood(spots);
              const pills = [lacks && `<span class="ta-pill">${lacks}</span>`, days.length && `<span class="ta-pill ta-g">第 ${days.join('、')} 天</span>`].filter(Boolean).join(' ');
              return `<button type="button" class="ta-tr" data-a="zone-add" data-v="${esc(z.id)}"><span class="ta-daynum">${spots.length}</span><span><span class="ta-nm">${esc(z.name)}</span><span class="ta-mt">${spots.length ? mixText(spots) : '這區還沒存景點'}</span>${pills}</span><span></span></button>`;
            })
            .join('') || empty('circle-dashed', '這趟還沒有商圈', '存過的景點都不在任何商圈裡。'),
        footer: state.identity.isAdmin ? `<button type="button" class="ta-ghost" data-a="zone-new">${icon('plus')}新的商圈</button>` : undefined,
      };
    },
  });
};
actions['zone-add'] = (zoneId, el) => void addZone(picking, zoneId, el);

// ---- 從商圈頁排進某一天 ----

let placing = '';
actions['zone-day'] = (zoneId) => {
  if (offlineBlocked()) return;
  placing = zoneId;
  openSheet({
    live: true,
    view: () => {
      const zone = zoneById(placing);
      if (!zone) return null;
      return {
        title: `${zone.name}排在哪一天`,
        flush: true,
        body: daysOf(state.tripId)
          .map((d) => `<button type="button" class="ta-tr" data-a="zone-put" data-v="${esc(d.id)}"><span class="ta-daynum">${d.day_number}</span><span><span class="ta-nm">${esc(d.title || `第 ${d.day_number} 天`)}</span><span class="ta-mt">${stopCount(rowsOf(d.id))}</span></span><span></span></button>`)
          .join(''),
      };
    },
  });
};
actions['zone-put'] = (dayId, el) => void addZone(dayId, placing, el);
