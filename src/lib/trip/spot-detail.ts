// 景點詳情、排進某天、評價、刪除(TRIP_REDESIGN_SPEC 4.8)。
import { deleteDaySpots, deleteDays, deleteSpots, insertDays, insertDaySpots, updateSpots } from './data';
import { between, formatDistance, nearby } from './geo';
import { directionsUrl, searchUrl } from './maps-url';
import { canSeen, hostPill, isMust, ratingText, showMustButton } from './mark-actions';
import { othersWhoWant } from './marks';
import { isHostTrip, whoSees } from './own-trip';
import { thumbs } from './photos';
import { closeSheets, confirmSheet, openSheet, popSheet, toast } from './sheet';
import {
  areaOfSpot, asNewRows, canEdit, dayNumbersOf, daysOf, emojiOf, isChain, isLodging, nextIndex, removeDaySpots, removeSpots,
  render, rowsOf, spotById, spotsOf, state, statusOf, stopCount, stopOf, stopsOf, subtypeOf, typeName, typeOf, tracksOwn, upsertSpots, writeUrl, zonesHere, tripById,
} from './store';
import { openSpotForm } from './spot-form';
import type { Spot } from './types';
import { actions, chip, empty, esc, externalLink, icon, linkify } from './ui';
import { offlineBlocked, runWrite } from './write';
import { spotPoint } from './zone';

const RATINGS: [string, string][] = [
  ['want', '想去'],
  ['recommend', '去過，推薦'],
  ['maybe', '去過，有空可去'],
  ['not_recommend', '去過，不推'],
];

const opened: string[] = []; // 詳情可以一層層點進附近景點

export function openSpot(id: string) {
  if (!spotById(id)) return;
  opened.push(id);
  state.openSpotId = id;
  state.currentId = id;
  openSheet({
    side: true,
    live: true,
    view: () => detailView(id),
    closed: () => {
      opened.pop();
      state.openSpotId = opened[opened.length - 1] ?? null;
      writeUrl();
    },
  });
  render();
}

// 標成必去，以及站長看到的「誰也想去」
function mustHtml(s: Spot) {
  const { userId, isAdmin } = state.identity;
  const on = isMust(s);
  const button = showMustButton(s)
    ? `<button type="button" class="ta-mustb" data-a="must" data-v="${esc(s.id)}" aria-pressed="${on}">${icon(on ? 'star-filled' : 'star')}${on ? '必去' : '標成必去'}</button>${userId && !isAdmin && (isHostTrip(tripById(s.trip_id)) || !s.is_private) ? `<p class="ta-sub ta-mt8">${whoSees(tripById(s.trip_id), '只有你和站長看得到')}</p>` : ''}`
    : '';
  const others = isAdmin ? othersWhoWant(state.data.marks, s.id, userId, state.data.shelf?.friends ?? {}) : [];
  return button + (others.length ? `<p class="ta-mt8"><span class="ta-pill ta-g ta-also">${icon('star')} ${esc(others.join('、'))}也想去</span></p>` : '');
}

function detailView(id: string) {
  const s = spotById(id);
  if (!s) return null;
  const edit = canEdit();
  const days = dayNumbersOf(id);
  const sub = subtypeOf(s);
  const pills = [
    `<span class="ta-pill ta-g">${esc(typeOf(s)?.emoji || '📍')} ${esc(typeName(s))}</span>`,
    sub ? `<span class="ta-pill ta-g">${esc(sub.emoji || '')} ${esc(sub.name)}</span>` : '',
    `<span class="ta-pill ta-g">${esc(areaOfSpot(s))}</span>`,
    days.length ? `<span class="ta-pill">排在第 ${days.join('、')} 天</span>` : '',
    s.is_private ? `<span class="ta-pill ta-g">${icon('lock')} ${whoSees(tripById(s.trip_id), '只有站長和協作者看得到')}</span>` : '',
    statusOf(s) === 'visited' ? `<span class="ta-pill ta-ok">去過了${tracksOwn(s) ? '' : ratingText(s, '・')}</span>` : '',
    hostPill(s),
  ].join('');

  const facts = [
    s.open_hours ? `<div>${icon('clock')}<p>${esc(s.open_hours)}</p></div>` : '',
    s.price ? `<div>${icon('coin')}<p>${esc(s.price)}</p></div>` : '',
    s.note ? `<div>${icon('note')}<p>${linkify(s.note)}</p></div>` : '',
    s.address ? `<button type="button" data-a="copy" data-v="${esc(id)}">${icon('map-pin')}<p>${esc(s.address)}</p>${icon('copy')}</button>` : '',
  ].join('');

  const seen = statusOf(s) === 'visited';
  const current = seen ? s.rating : 'want';
  // 朋友記自己的，沒有評價
  const choices = edit
    ? RATINGS.map(([key, label]) => chip(label, 'rate', key, current === key))
    : canSeen(s)
      ? [chip('想去', seen ? 'seen' : '', id, !seen), chip('去過', seen ? '' : 'seen', id, seen)]
      : [];
  const rating = choices.length
    ? `<p class="ta-lab">去過了嗎？</p><div class="ta-wrap">${choices.join('')}</div>${edit ? '' : '<p class="ta-sub ta-mt8">這是你自己的，只有你和站長看得到</p>'}`
    : '';

  const others = spotsOf(s.trip_id).filter((x) => String(x.id) !== String(id) && !isChain(x) && x.lat != null && x.lng != null);
  const near = s.lat == null || s.lng == null ? [] : nearby({ lat: s.lat, lng: s.lng }, others as (Spot & { lat: number; lng: number })[]);
  const nearbyHtml = near.length
    ? `<section class="ta-sec"><h3>附近存過的景點</h3><p>走得到的距離，直線計算</p>${near
        .map(({ item, meters }) => {
          const n = dayNumbersOf(item.id);
          return `<button type="button" class="ta-tr ta-tight" data-a="spot" data-v="${esc(item.id)}"><span>${esc(emojiOf(item))}</span><span><span class="ta-nm">${esc(item.name)}</span><span class="ta-mt">${formatDistance(meters)}${n.length ? `<span class="ta-pill">第 ${n.join('、')} 天</span>` : ''}</span></span><span></span></button>`;
        })
        .join('')}</section>`
    : '';

  return {
    title: s.name,
    body: `<div class="ta-wrap ta-pills">${pills}</div>${mustHtml(s)}
<div class="ta-quick">${externalLink(directionsUrl(s), 'ta-p', `${icon('navigation')}帶我去`)}${externalLink(searchUrl(s), '', `${icon('brand-google-maps')}Google 地圖`)}
${edit ? `<button type="button" data-a="schedule" data-v="${esc(id)}">${icon('calendar-plus')}排進某天</button>` : `<button type="button" data-a="copy" data-v="${esc(id)}">${icon('copy')}複製地址</button>`}</div>
<div class="ta-facts">${facts}</div>${thumbs(s.images)}${rating}${nearbyHtml}`,
    footer: edit
      ? `<button type="button" class="ta-ghost" data-a="delete-spot" data-v="${esc(id)}">${icon('trash')}刪除</button><button type="button" class="ta-ghost" data-a="edit-spot" data-v="${esc(id)}">${icon('pencil')}編輯</button>`
      : undefined,
  };
}

actions.copy = (id) => {
  const address = spotById(id)?.address ?? '';
  (navigator.clipboard?.writeText(address) ?? Promise.reject()).then(
    () => toast('地址複製好了'),
    () => toast('這個瀏覽器不讓網頁複製，請長按地址')
  );
};

actions.rate = (key, el) => {
  const id = state.openSpotId;
  const s = id ? spotById(id) : null;
  if (!s || !id) return;
  const before = { status: s.status ?? 'want', rating: s.rating ?? null };
  const next = key === 'want' ? { status: 'want' as const, rating: null } : { status: 'visited' as const, rating: key as Spot['rating'] };
  const save = (changes: typeof before | typeof next) => async () => upsertSpots(await updateSpots([id], changes));
  runWrite('更新狀態', save(next), el).then((ok) => {
    if (ok) toast(key === 'want' ? '改回想去' : '記下來了', () => void runWrite('復原', save(before)));
  });
};

actions['edit-spot'] = (id) => {
  if (!offlineBlocked()) openSpotForm({ id });
};

actions['delete-spot'] = (id) => {
  const s = spotById(id);
  if (!s || offlineBlocked()) return;
  const days = dayNumbersOf(id);
  confirmSheet({
    title: `刪除「${s.name}」？`,
    message: `刪掉就找不回來了。${days.length ? `它排在第 ${days.join('、')} 天，也會一起移除。` : ''}`,
    confirm: '刪除景點',
    run: () =>
      void runWrite('刪除景點', async () => {
        await deleteSpots([id]);
        removeSpots([id]);
      }).then((ok) => {
        if (!ok) return;
        closeSheets();
        toast('刪除了一個景點');
      }),
  });
};

// ---- 排進某天 ----
let scheduling: string[] = [];

export function openSchedule(ids: string[]) {
  if (!ids.length || offlineBlocked()) return;
  scheduling = ids;
  openSheet({ live: true, view: scheduleView });
}

function scheduleView() {
  const days = daysOf(state.tripId);
  const single = scheduling.length === 1 ? spotById(scheduling[0]) : null;
  const title = scheduling.length > 1 ? `把 ${scheduling.length} 個景點排進` : '排進哪一天';
  if (!days.length) {
    return {
      title,
      flush: true,
      body: empty('calendar-plus', '先開出天數', '這趟去幾天？', `<div class="ta-wrap ta-center">${[3, 4, 5, 7].map((n) => chip(`${n} 天`, 'make-days', String(n), false)).join('')}</div>`),
    };
  }
  const at = spotPoint(single);
  const book = zonesHere();
  const zone = single && !single.is_private && !isLodging(single) ? book.of(single) : null;
  const rows = days.map((d) => {
    const stops = rowsOf(d.id);
    const has = !!single && stops.some((x) => String(x.spot_id) === String(single.id));
    let nearest = '';
    if (zone && !has && stops.some((x) => String(x.zone_id) === String(zone.id))) {
      nearest = `，這天會去${esc(zone.name)}，已經在口袋名單`;
    } else if (at && !has) {
      const meters = stops.map(stopOf).flatMap((s) => (s?.at ? [between(s.at, at)] : []));
      if (meters.length) nearest = `，最近的一站 ${formatDistance(Math.min(...meters))}`;
    }
    return `<button type="button" class="ta-tr" data-a="put-day" data-v="${esc(d.id)}"><span class="ta-daynum">${d.day_number}</span>
<span><span class="ta-nm">${esc(d.title || `第 ${d.day_number} 天`)}</span><span class="ta-mt">${stopCount(stops)}${nearest}</span></span>${has ? '<span class="ta-pill">已排，點一下移出</span>' : '<span></span>'}</button>`;
  });
  return { title, flush: true, body: rows.join('') };
}

actions['make-days'] = (value, el) => {
  const tripId = state.tripId;
  if (!tripId || daysOf(tripId).length) return;
  const numbers = Array.from({ length: Number(value) }, (_, i) => i + 1);
  let made: string[] = [];
  runWrite(
    '開出天數',
    async () => {
      const days = await insertDays(tripId, numbers);
      made = days.map((d) => String(d.id));
      state.data.days.push(...days);
    },
    el
  ).then((ok) => {
    if (!ok) return;
    toast(`開好 ${value} 天了`, () =>
      void runWrite('復原', async () => {
        await deleteDays(made);
        state.data.days = state.data.days.filter((d) => !made.includes(String(d.id)));
      })
    );
  });
};

actions['put-day'] = (dayId, el) => {
  const day = daysOf(state.tripId).find((d) => String(d.id) === dayId);
  if (!day) return;
  const stops = stopsOf(dayId);
  const done = (message: string, undo: () => Promise<void>) => {
    popSheet(1);
    state.selection = null;
    render();
    toast(message, () => void runWrite('復原', undo));
  };

  const already = scheduling.length === 1 ? stops.filter((x) => String(x.spot_id) === scheduling[0]) : [];
  if (already.length) {
    const ids = already.map((x) => String(x.id));
    runWrite('移出這一天', async () => {
      await deleteDaySpots(ids);
      removeDaySpots(ids);
    }, el).then((ok) => {
      if (ok) done(`移出第 ${day.day_number} 天`, async () => void state.data.daySpots.push(...(await insertDaySpots(asNewRows(already)))));
    });
    return;
  }

  const add = scheduling.filter((id) => !stops.some((x) => String(x.spot_id) === id));
  if (!add.length) {
    popSheet(1);
    toast(`都已經在第 ${day.day_number} 天了`);
    return;
  }
  const next = nextIndex(dayId);
  let added: string[] = [];
  runWrite('排進行程', async () => {
    const rows = await insertDaySpots(add.map((spot_id, i) => ({ day_id: dayId, spot_id, order_index: next + i })));
    added = rows.map((x) => String(x.id));
    state.data.daySpots.push(...rows);
  }, el).then((ok) => {
    if (!ok) return;
    done(scheduling.length > 1 ? `${add.length} 個排進第 ${day.day_number} 天` : `排進第 ${day.day_number} 天`, async () => {
      await deleteDaySpots(added);
      removeDaySpots(added);
    });
  });
};
