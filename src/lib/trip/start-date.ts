// 出發日的小面板(行程主人)，行程頁上的快捷入口。「更多 → 行程設定」裡也能改。
import { saveSchedule } from './data';
import { whoSees } from './own-trip';
import { canOwnTrip } from './permissions';
import { openSheet, popSheet, toast } from './sheet';
import { setStartDate, startDateOf, state, tripById } from './store';
import { $, actions, esc } from './ui';
import { offlineBlocked, runWrite } from './write';

actions['start-date'] = () => {
  const tripId = state.tripId;
  if (!tripId || !canOwnTrip(state.identity, tripById(tripId)) || offlineBlocked()) return;
  const before = startDateOf(tripId);
  let dirty = false;
  openSheet({
    dirty: () => dirty,
    view: () => ({
      title: before ? '改出發日' : '加上出發日',
      body: `<p class="ta-sub">填了之後每天會顯示日期，旅行期間打開就直接看當天。${whoSees(tripById(tripId), '只有你和這趟的協作者看得到')}。</p>
<label class="ta-fld"><span>出發日（${esc(tripById(tripId)?.name)}）</span><input type="date" id="ta-start" value="${esc(before)}"></label>`,
      footer: `${before ? '<button type="button" class="ta-ghost" data-role="clear">清除</button>' : ''}<button type="button" class="ta-main" data-role="save">儲存</button>`,
    }),
    mount: (el) => {
      const input = $<HTMLInputElement>('#ta-start', el)!;
      input.addEventListener('input', () => (dirty = true));
      const write = (value: string) => async () => {
        await saveSchedule(tripId, value || null);
        setStartDate(tripId, value);
      };
      const save = async (value: string, button: HTMLElement) => {
        if (value === before) return popSheet(1);
        if (!(await runWrite('儲存出發日', write(value), button))) return;
        if (el.isConnected) popSheet(1);
        toast(value ? '出發日記好了' : '清除了出發日', () => void runWrite('復原', write(before)));
      };
      $('[data-role="save"]', el)!.addEventListener('click', (e) => {
        if (!input.value) return input.focus();
        void save(input.value, e.currentTarget as HTMLElement);
      });
      $('[data-role="clear"]', el)?.addEventListener('click', (e) => void save('', e.currentTarget as HTMLElement));
    },
  });
};
