// 登入與帳號面板。登入導回沿用目前網址，回到同一個位置。
import { openSheet } from './sheet';
import { clearCache, state, trips } from './store';
import type { Role } from './permissions';
import { $, actions, esc, icon } from './ui';

const IN_APP = /\bLine\/|FBAN|FBAV|Instagram/i;

let supabase: any;
export function initLogin(client: any) {
  supabase = client;
}

const ROLE_NAME: Record<Role, string> = {
  guest: '訪客',
  admin: '站長',
  editor: '行程協作者',
  shopper: '收藏協作者',
  friend: '朋友',
  stranger: '未受邀的帳號',
};

function roleText(role: Role) {
  if (role === 'admin') return '可以改所有內容。';
  if (role === 'editor') {
    const names = trips().filter((t) => state.identity.editableTripIds.includes(String(t.id))).map((t) => `「${t.name}」`).join('、');
    return `可以改${names}的天數和景點，也能標自己的必去。`;
  }
  if (role === 'shopper') return '可以新增收藏，只能改自己加的；也能標自己的必去。';
  if (role === 'friend') return '可以標自己的必去和想買，站長看得到，其他朋友看不到。也能開自己的行程，網站上只有你看得到。';
  return '這個帳號沒有被邀請，可以繼續瀏覽。';
}

actions.login = () =>
  openSheet({
    view: () => ({
      title: '登入',
      body: `<p class="ta-mb">朋友登入後可以標自己的必去和想買的東西。瀏覽行程和收藏不用登入。</p>
${IN_APP.test(navigator.userAgent) ? '<p class="ta-status ta-warn">現在是在 App 內建的瀏覽器，Google 會擋登入。請改用 Safari 或 Chrome 打開。</p>' : ''}
<button type="button" class="ta-main ta-w" data-role="google">${icon('brand-google')}用 Google 登入</button>
<p class="ta-sub ta-center-text ta-mt8">或</p>
<form data-role="email" novalidate><label class="ta-fld"><span>Email</span><input type="email" name="email" autocomplete="username"></label>
<label class="ta-fld"><span>密碼</span><input type="password" name="password" autocomplete="current-password"></label>
<p class="ta-status ta-error" data-role="error" role="alert" hidden></p>
<button type="submit" class="ta-ghost ta-w">用 Email 登入</button></form>`,
    }),
    mount: (el) => {
      $('[data-role="google"]', el)!.addEventListener('click', () => {
        void supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.href } });
      });
      const form = $<HTMLFormElement>('[data-role="email"]', el)!;
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const data = new FormData(form);
        const email = String(data.get('email') || '').trim();
        const password = String(data.get('password') || '');
        if (!email || !password) return;
        const button = $<HTMLButtonElement>('button[type="submit"]', form)!;
        button.disabled = true;
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (!error) return window.location.reload();
        button.disabled = false;
        const message = $('[data-role="error"]', form)!;
        message.textContent = `登入失敗：${error.message}`;
        message.hidden = false;
      });
    },
  });

actions.account = () =>
  openSheet({
    view: () => ({
      title: '你的帳號',
      body: `<p><b>${ROLE_NAME[state.identity.role]}</b></p><p class="ta-sub ta-mt8">${esc(state.identity.email ?? '')}</p><p class="ta-mt8">${esc(roleText(state.identity.role))}</p>`,
      footer: '<button type="button" class="ta-ghost" data-a="logout">登出</button>',
    }),
  });

actions.logout = async () => {
  clearCache();
  await supabase.auth.signOut();
  window.location.reload();
};
