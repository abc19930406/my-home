// 全頁唯一的 Google 地圖實例：行程與景點共用，切換時換標記、不重建。
import { cluster, fromWorldPixel, isStacked, worldPixel } from './cluster';
import { initialViewPoints, type LatLng } from './geo';
import { circleEdges } from './zone';

export interface Marker extends LatLng {
  id: string;
  name: string;
  emoji: string;
  color: string;
  active?: boolean; // 選中的那一個：放大顯示、不參與合併
  alone?: boolean; // 不參與合併(商圈頁的必去)
}

// 行程頁的標記：單日是編號，總覽是小圓點。不合併、不位移
export interface PlanMark extends LatLng {
  id: string; // 安排的 id(同一間飯店會出現很多次)
  spotId?: string;
  zoneId?: string; // 商圈的中心，方形編號
  name: string;
  color: string;
  label: string;
  dot?: boolean;
  next?: boolean;
  done?: boolean;
}

export interface PlanLine {
  color: string;
  points: LatLng[];
}

// 商圈的範圍
export interface Circle extends LatLng {
  radius: number;
}

interface Handlers {
  select: (id: string) => void;
  open: (mark: PlanMark) => void; // 行程頁點標記直接看詳情或商圈
  center: (point: LatLng) => void; // 調整商圈時點地圖選中心
  stack: (ids: string[]) => void;
  longPress: (point: LatLng) => void;
  place: (placeId: string) => void; // 點了地圖上的地標
  notice: (message: string) => void;
}

export const mapsKey = import.meta.env.PUBLIC_GOOGLE_MAPS_KEY ?? '';
const LONG_PRESS_MS = 600;

let map: any = null;
let AdvancedMarker: any = null;
let container: HTMLElement;
let handlers: Handlers;
let mode: 'spots' | 'plan' | 'zone' | 'draft' = 'spots';
let markers: Marker[] = [];
let planMarks: PlanMark[] = [];
let planLines: PlanLine[] = [];
let Polyline: any = null;
let lines: any[] = [];
let linesLook = '';
let Circle: any = null;
let circles: Circle[] = [];
let drawnCircles: any[] = [];
let circlesLook = '';
const drawn = new Map<string, { marker: any; look: string }>();
let drawnZoom = -1;
let viewKey = '';
let pendingFit: LatLng[] | null = null;
let pickable = false; // 地標能不能點(景點頁且可以編輯)
let pressedAt = 0; // 上次長按觸發的時間
let loading: Promise<void> | null = null;

export function loadGoogle(): Promise<any> {
  const w = window as any;
  if (!loading) {
    loading = new Promise<void>((resolve, reject) => {
      if (w.google?.maps?.importLibrary) return resolve();
      w.__googleMapsReady = () => resolve();
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${mapsKey}&loading=async&callback=__googleMapsReady`;
      script.async = true;
      script.onerror = () => {
        loading = null; // 下次再試
        script.remove();
        reject(new Error('地圖載入失敗，請確認網路'));
      };
      document.head.appendChild(script);
    });
  }
  return loading.then(() => w.google.maps);
}

export async function initMap(el: HTMLElement, on: Handlers) {
  container = el;
  handlers = on;
  try {
    const maps = await loadGoogle();
    const [{ Map: GoogleMap, Polyline: Line, Circle: Round }, { AdvancedMarkerElement }] = await Promise.all([
      maps.importLibrary('maps'),
      maps.importLibrary('marker'),
    ]);
    AdvancedMarker = AdvancedMarkerElement;
    Polyline = Line;
    Circle = Round;
    map = new GoogleMap(el, {
      center: { lat: 35.68, lng: 139.76 },
      zoom: 11,
      mapId: 'DEMO_MAP_ID',
      disableDefaultUI: true,
      gestureHandling: 'greedy',
      clickableIcons: mode === 'spots' && pickable,
    });
  } catch (err: any) {
    el.innerHTML = `<p class="ta-mapfail">${err.message}</p>`;
    return;
  }
  map.addListener('click', (e: any) => {
    if (mode === 'draft' && e.latLng) return handlers.center({ lat: e.latLng.lat(), lng: e.latLng.lng() });
    if (!e.placeId) return;
    e.stop(); // 不要跳 Google 自己的小視窗
    // 剛長按過就忽略，避免表單和資訊卡一起開
    if (mode === 'spots' && pickable && Date.now() - pressedAt > 1000) handlers.place(e.placeId);
  });
  map.addListener('idle', () => {
    if (map.getZoom() !== drawnZoom) draw();
  });
  // 清單模式下地圖高度為 0，視野要等它看得到時才設得準
  new ResizeObserver(() => {
    if (pendingFit && visible()) {
      const points = pendingFit;
      pendingFit = null;
      fit(points);
    }
  }).observe(el);
  bindLongPress(el);
  if (pendingFit && visible()) {
    fit(pendingFit);
    pendingFit = null;
  }
  redraw();
}

const visible = () => container.clientWidth > 40 && container.clientHeight > 40;

function fit(points: LatLng[]) {
  if (!points.length) return;
  if (!map || !visible()) {
    pendingFit = points;
    return;
  }
  if (points.length === 1) {
    map.setCenter(points[0]);
    map.setZoom(15);
    return;
  }
  const bounds = new (window as any).google.maps.LatLngBounds();
  for (const p of points) bounds.extend({ lat: p.lat, lng: p.lng });
  // 手機行程頁的地圖只有 184px 高，留白要小一點
  const short = container.clientHeight < 300;
  map.fitBounds(bounds, short ? { top: 30, right: 64, bottom: 24, left: 30 } : { top: 56, right: 56, bottom: 72, left: 40 });
}

// key 改變(換行程)時才重新決定視野；篩選、編輯都不移動地圖
export function showMarkers(next: Marker[], key: string, canPick = false) {
  mode = 'spots';
  pickable = canPick;
  syncPicking();
  markers = next;
  planMarks = [];
  planLines = [];
  circles = [];
  if (key !== viewKey && next.length) {
    viewKey = key;
    fit(initialViewPoints(next));
  }
  redraw();
}

const redraw = () => {
  draw();
  drawLines();
  drawCircles();
};

// 商圈頁：只有這一區的景點與範圍
export function showZone(next: Marker[], circle: Circle, key: string) {
  mode = 'zone';
  syncPicking();
  markers = next;
  planMarks = [];
  planLines = [];
  circles = [circle];
  if (key !== viewKey) {
    viewKey = key;
    fit(circlePoints());
  }
  redraw();
}

// 調整商圈：這趟的景點都是小圓點，點地圖或圓點就把中心移過去
export function showDraft(dots: PlanMark[], circle: Circle | null, key: string) {
  mode = 'draft';
  syncPicking();
  markers = [];
  planMarks = dots;
  planLines = [];
  circles = circle ? [circle] : [];
  if (key !== viewKey && (circle || dots.length)) {
    viewKey = key;
    fit(circle ? circlePoints() : initialViewPoints(dots));
  }
  redraw();
}

const circlePoints = () => circles.flatMap((c) => circleEdges(c, c.radius));

// key 改變(換行程或換天)時才重新決定視野；排序、編輯都不移動地圖。picks 是正在挑的時候，存過還沒排進這天的景點
export function showPlan(marks: PlanMark[], routes: PlanLine[], key: string, picks: Marker[] = [], zones: Circle[] = []) {
  mode = 'plan';
  syncPicking();
  markers = picks;
  planMarks = marks;
  planLines = routes;
  circles = zones;
  if (key !== viewKey && (marks.length || picks.length)) {
    viewKey = key;
    fit(marks.length ? [...marks, ...circlePoints()] : initialViewPoints(picks));
  }
  redraw();
}

const syncPicking = () => map?.setOptions({ clickableIcons: mode === 'spots' && pickable });

export function fitAll() {
  if (circles.length) fit([...(mode === 'plan' ? planMarks : []), ...circlePoints()]);
  else if (mode === 'spots') fit(markers);
  else fit(planMarks.length ? planMarks : initialViewPoints(markers));
}
export const zoomBy = (delta: number) => map?.setZoom(map.getZoom() + delta);

export function panTo(point: LatLng, minZoom = 13) {
  if (!map) return;
  if (map.getZoom() < minZoom) map.setZoom(minZoom);
  map.panTo({ lat: point.lat, lng: point.lng });
}

function element(className: string, html: string, color?: string) {
  const el = document.createElement('div');
  el.className = className;
  if (color) el.style.setProperty('--c', color);
  el.innerHTML = html;
  return el;
}

function draw() {
  if (!map) return;
  drawnZoom = map.getZoom() ?? 11;
  const wanted = new Map<string, { at: LatLng; look: string; title: string; z: number; content: () => HTMLElement; click: () => void }>();

  const single = (m: Marker) => {
    const span = document.createElement('span');
    span.textContent = m.emoji;
    wanted.set(`p${m.id}`, {
      at: m,
      look: `${m.emoji}|${m.color}|${m.active ? 1 : 0}`,
      title: m.name,
      z: m.active ? 5 : m.alone ? 4 : 1,
      content: () => element(`ta-pin${m.active ? ' ta-on' : ''}`, span.outerHTML, m.color),
      click: () => handlers.select(m.id),
    });
  };

  for (const m of planMarks) {
    const state = m.next ? ' ta-next' : m.done ? ' ta-done' : '';
    wanted.set(`${m.dot ? 'd' : 'n'}${m.id}`, {
      at: m,
      look: `${m.label}|${m.color}|${state}|${m.zoneId ?? ''}|${m.lat},${m.lng}`,
      title: m.name,
      z: m.next ? 6 : 3,
      content: () => element(m.dot ? 'ta-dot' : `ta-num${m.zoneId ? ' ta-zone' : ''}${state}`, m.dot ? '' : m.label, m.color),
      click: () => handlers.open(m),
    });
  }

  const separate = (m: Marker) => m.active || m.alone;
  markers.filter(separate).forEach(single);
  for (const group of cluster(markers.filter((m) => !separate(m)), drawnZoom)) {
    if (group.items.length === 1) {
      single(group.items[0]);
      continue;
    }
    const count = group.items.length;
    const size = count > 50 ? 52 : count > 12 ? 44 : 38;
    wanted.set(`c${group.items.map((m) => m.id).join()}`, {
      at: group,
      look: String(count),
      title: `${count} 個景點，放大查看`,
      z: 2,
      content: () => {
        const el = element('ta-clu', String(count));
        el.style.width = el.style.height = `${size}px`;
        return el;
      },
      click: () => {
        if (map.getZoom() >= 18 || isStacked(group.items)) return handlers.stack(group.items.map((m) => m.id));
        const before = map.getZoom();
        fit(group.items);
        window.setTimeout(() => {
          if (map.getZoom() <= before) {
            map.setCenter({ lat: group.lat, lng: group.lng });
            map.setZoom(before + 2);
          }
        }, 250);
      },
    });
  }

  for (const [key, entry] of drawn) {
    if (wanted.get(key)?.look !== entry.look) {
      entry.marker.map = null;
      drawn.delete(key);
    }
  }
  for (const [key, item] of wanted) {
    if (drawn.has(key)) continue;
    const marker = new AdvancedMarker({
      map,
      position: { lat: item.at.lat, lng: item.at.lng },
      content: item.content(),
      title: item.title,
      zIndex: item.z,
      gmpClickable: true,
    });
    marker.addListener('click', item.click);
    drawn.set(key, { marker, look: item.look });
  }
}

// 虛線：只表示順序，不是實際走的路
function drawLines() {
  if (!map || !Polyline) return;
  const look = JSON.stringify(planLines);
  if (look === linesLook) return;
  linesLook = look;
  for (const line of lines) line.setMap(null);
  lines = planLines
    .filter((l) => l.points.length > 1)
    .map(
      (l) =>
        new Polyline({
          map,
          path: l.points.map((p) => ({ lat: p.lat, lng: p.lng })),
          clickable: false,
          strokeOpacity: 0,
          icons: [{ icon: { path: 'M 0,-1 0,1', strokeColor: l.color, strokeOpacity: 0.9, strokeWeight: 3, scale: 2 }, offset: '0', repeat: '10px' }],
        })
    );
}

// 範圍用畫的，不可點，點下去算點地圖
function drawCircles() {
  if (!map || !Circle) return;
  const look = JSON.stringify(circles);
  if (look === circlesLook) return;
  circlesLook = look;
  for (const c of drawnCircles) c.setMap(null);
  drawnCircles = circles.map(
    (c) =>
      new Circle({
        map,
        center: { lat: c.lat, lng: c.lng },
        radius: c.radius,
        clickable: false,
        strokeColor: '#B8412A',
        strokeOpacity: 0.55,
        strokeWeight: 1.5,
        fillColor: '#B8412A',
        fillOpacity: 0.1,
      })
  );
}

// 長按(電腦為右鍵)在該處新增景點，避免滑動地圖時誤觸
function bindLongPress(el: HTMLElement) {
  let timer = 0;
  let start = { x: 0, y: 0 };
  const pointers = new Set<number>();
  const cancel = () => window.clearTimeout(timer);

  const fire = (x: number, y: number) => {
    if (mode !== 'spots') return; // 新增景點只在景點頁
    if (Date.now() - pressedAt < 1000) return; // Android 長按同時觸發 contextmenu
    pressedAt = Date.now();
    const rect = el.getBoundingClientRect();
    const zoom = map.getZoom();
    const center = map.getCenter();
    const [cx, cy] = worldPixel({ lat: center.lat(), lng: center.lng() }, zoom);
    handlers.longPress(fromWorldPixel(cx + x - rect.left - rect.width / 2, cy + y - rect.top - rect.height / 2, zoom));
  };
  const onMarker = (e: Event) => !!(e.target as Element).closest?.('.ta-pin, .ta-clu, .ta-num, .ta-dot, gmp-advanced-marker, button');

  el.addEventListener('pointerdown', (e) => {
    pointers.add(e.pointerId);
    cancel();
    if (pointers.size > 1 || e.button !== 0 || onMarker(e)) return;
    start = { x: e.clientX, y: e.clientY };
    timer = window.setTimeout(() => fire(start.x, start.y), LONG_PRESS_MS);
  }, true);
  el.addEventListener('pointermove', (e) => {
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) cancel();
  }, true);
  const release = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    cancel();
  };
  window.addEventListener('pointerup', release, true);
  window.addEventListener('pointercancel', release, true);
  el.addEventListener('wheel', cancel, { capture: true, passive: true });
  el.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    cancel();
    if (!onMarker(e)) fire(e.clientX, e.clientY);
  }, true);
}

let meMarker: any = null;
let denied = false;

// 按了才要求定位權限；被拒絕就說明一次，不再重複詢問
export function locate() {
  const refused = () => handlers.notice('沒有定位權限，地圖上不會顯示你的位置。要開啟請到瀏覽器的網站設定。');
  if (denied || !navigator.geolocation) return refused();
  navigator.geolocation.getCurrentPosition(
    (position) => {
      if (!map) return;
      const at = { lat: position.coords.latitude, lng: position.coords.longitude };
      if (meMarker) meMarker.map = null;
      meMarker = new AdvancedMarker({ map, position: at, content: element('ta-me', ''), title: '我的位置' });
      panTo(at, 15);
    },
    (error) => {
      if (error.code === error.PERMISSION_DENIED) {
        denied = true;
        refused();
      } else handlers.notice('現在抓不到你的位置，請稍後再試。');
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}
