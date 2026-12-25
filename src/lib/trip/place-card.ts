// 點地圖上的地標：查名稱和地址，按一下就加進目前這趟。
import { insertSpot } from './data';
import { searchUrl } from './maps-url';
import { whoSees } from './own-trip';
import { closeSheets, openSheet, popSheet, refreshSheets, toast } from './sheet';
import { canEdit, render, spotsOf, state, tripById, upsertSpots } from './store';
import { draftFromPlace, duplicateNotice, fetchPlace, type SpotDraft } from './spot-form';
import { $, actions, esc, externalLink, icon } from './ui';
import { offlineBlocked, runWrite } from './write';

function kindText(draft: Partial<SpotDraft>) {
  const type = state.data.types.find((t) => String(t.id) === draft.typeId);
  if (!type) return '類型：未分類';
  const sub = state.data.subtypes.find((s) => String(s.id) === draft.subId);
  return `類型：${type.emoji || ''} ${type.name}${sub ? `・${sub.name}` : ''}${draft.isPrivate ? `（${whoSees(tripById(state.tripId), '只給你和協作者看')}）` : ''}`;
}

export async function openPlaceCard(placeId: string) {
  if (!canEdit() || offlineBlocked()) return;
  const tripId = String(state.tripId);
  let draft: Partial<SpotDraft> | null = null;
  let failed = '';
  const saved = () => spotsOf(tripId).find((s) => s.place_id === placeId);

  closeSheets(); // 換掉前一張卡片或景點詳情
  openSheet({
    live: true,
    side: true,
    view: () => {
      // 換了行程或分頁就收掉，避免加到別趟
      if (String(state.tripId) !== tripId || state.tab !== 'spots') return null;
      if (!draft) {
        return {
          title: '地圖上的地點',
          body: `<p role="status">${failed ? `查不到這個地點：${esc(failed)}。可以改用搜尋框找店名。` : '查詢地點中…'}</p>`,
        };
      }
      const exists = saved();
      const notice = exists ? '' : duplicateNotice({ name: draft.name ?? '', placeId, lat: draft.lat ?? null, lng: draft.lng ?? null });
      const url = searchUrl({ name: draft.name ?? '', address: draft.address, place_id: placeId });
      return {
        title: draft.name || '地圖上的地點',
        body: `<p>${esc(draft.address)}</p><p class="ta-sub ta-mt8">${esc(kindText(draft))}</p>
${exists ? '<p class="ta-mt8"><span class="ta-pill ta-g">已存過</span></p>' : ''}${notice ? `<p class="ta-status ta-warn ta-mt8">${esc(notice)}</p>` : ''}`,
        footer: `${externalLink(url, 'ta-ghost', `${icon('map-pin')}Google 地圖`)}${
          exists
            ? `<button type="button" class="ta-main" data-a="place-saved" data-v="${esc(exists.id)}">看這個景點</button>`
            : '<button type="button" class="ta-main" data-role="add">加入這趟</button>'
        }`,
      };
    },
    mount: (el) => {
      const button = $<HTMLButtonElement>('[data-role="add"]', el);
      button?.addEventListener('click', async () => {
        if (!draft || saved()) return;
        let savedId = '';
        const ok = await runWrite(
          '新增景點',
          async () => {
            const row = await insertSpot({
              name: draft!.name ?? '',
              address: draft!.address ?? '',
              place_id: placeId,
              spot_type_id: draft!.typeId || null,
              spot_subtype_id: draft!.subId || null,
              is_private: !!draft!.isPrivate,
              lat: draft!.lat!,
              lng: draft!.lng!,
              open_hours: '',
              price: '',
              note: '',
              images: [],
              trip_id: tripId,
              status: 'want',
            });
            savedId = String(row.id);
            upsertSpots([row]);
          },
          button
        );
        if (!ok) return;
        if (el.isConnected) popSheet(1);
        state.filters.q = '';
        state.currentId = savedId;
        render();
        toast(`加進「${tripById(tripId)?.name ?? ''}」了`);
      });
    },
  });

  try {
    draft = draftFromPlace(placeId, await fetchPlace(placeId));
  } catch (err: any) {
    console.warn('地標查詢失敗：', err);
    failed = err?.message || '請稍後再試';
  }
  refreshSheets();
}

actions['place-saved'] = (id) => {
  popSheet(1);
  actions.spot(id, document.body);
};
