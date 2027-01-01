import {VERSION,RELEASE_PAGE,getRelease,releaseResult,updateChannel} from './update';
import {useProjects} from './projects';
import { createApp, reactive, ref, computed, watch, onMounted, nextTick } from 'vue';
import type { Recipe, CustomApp, DesktopGrid, DesktopPage } from '../types';
import { desktopConfig, desktopItems, planDesktop, pinDesktopPages, normalizedGrid, GRID_FIELDS, DESK_PRESETS, type DeskItem } from '../desktop';
import { REGISTRY } from '../registry';
import { validateRecipe } from '../validate';
import { resolveModules } from '../resolve';
import { packRecipe } from '../pack';
import { THEMES, resolveTheme } from '../themes';
import { THEME_ART } from '../art';
import { iconSvg } from '../icons';
import { contrastReport, fixThemeContrast } from '../color';
import { applyDesign } from '../meta';
import { LAYOUTS, COMPONENTS, CREATION_MODES, NEUTRAL_THEME, defaultDesign,
  decomposeTheme, mixDesign, exportThemeRecipe, importThemeRecipe, applyThemeRecipe,
  blankRecipe, presetRecipe, validateAsset } from '../meta';
import { INSPIRATIONS, MOODS, LOCKABLE, applyInspiration, smartCompose,
  composeGroup, composeFromFeeling, applyReferencePalette } from '../inspire';
import type { LockKey, ComposeResult } from '../inspire';
import { FEATURES, FEATURE_PRESETS, assembleSettings, resolveFeatures, featuresAfterModuleRemoval } from '../features';
import { MANUAL_SECTIONS, MODULE_HELP, MAINTENANCE_NOTICE } from '../help';
import { wrapRecipe, unwrapRecipe, detectImport, convertPentCustom, exportPentCustom } from '../compat';

// 掌间造物 PocketForge 编辑器(阶段1):紫色星芒独立设计,手机触屏优先。
// 选功能(开关/布局尺寸顺序/自定义页) -> 挑样子(五主题完整美术+配色修正)
// -> 实时预览(与导出同一打包器) -> 导出/分享(专属目录 Download/PocketForge-掌间造物)。
const defaultRecipe = (): Recipe => {
  const r = presetRecipe('cherry');
  r.modules=resolveModules([...r.modules,'ai-engine','memory-engine','todo']).modules;
  r.features=['chat-emoji','chat-quote','chat-voice'];
  r.layout = REGISTRY.filter(m => r.modules.includes(m.id) && m.runtime)
    .map(m => ({ moduleId: m.id, size: 'S' as const }));
  return r;
};
const normalize = (r: Recipe): Recipe => {
  r.design = { ...defaultDesign(), ...(r.design || {}) };
  if (!Object.keys(r.design.palette || {}).length)
    r.design.palette = { bg: r.theme.bg, surface: r.theme.surface, text: r.theme.text,
      muted: r.theme.muted, accent: r.theme.accent, onAccent: r.theme.onAccent };
  r.assets = r.assets || []; r.components = r.components || [];
  // 系统底线/角色引擎不可移除:旧配方没写也要在界面上显示为已开启,不能显示关闭+禁用误导用户
  for (const m of REGISTRY) if (m.available && !m.removable && !r.modules.includes(m.id))
    r.modules = [m.id, ...r.modules];
  r.layoutTemplate = r.layoutTemplate || 'blocks';
  r.features = r.features || FEATURES.filter(f => f.available && f.defaultOn &&
    r.modules.includes(f.moduleId)).map(f => f.id);
  r.hiddenSettings = r.hiddenSettings || []; r.iconStyles = r.iconStyles || {};
  r.desktop = desktopConfig(r);
  r.creationMode = r.creationMode || 'free';
  const dependencies=resolveFeatures(r.modules,r.features);
  r.modules=resolveModules(dependencies.modules).modules;r.features=dependencies.features;
  return r;
};
const DESCS: Record<string, string> = {
  'core-platform': '救急页、备份导出恢复,系统底线不可移除',
  'identity-engine': '角色名与人设,聊天里设置',
  'ai-engine': '成品里填自己的接口与 Key 才联网,费用自理,默认不烧',
  'chat-core': '气泡聊天,本地陪聊;接 AI 后真正接话',
  'clock': '时钟、秒表、倒计时、闹钟',
  'calculator': '键盘计算器带历史,安全求值',
  'memo': '备忘列表:新建、搜索、置顶、编辑',
  'calendar': '月历加日期备注',
  'memory-engine': '按话题收藏记忆，支持星图、日历、双链和本地召回',
  'todo': '待办清单,勾掉一件少一件',
  'lockscreen-pin': '可选数字密码锁,只存哈希不进配方/备份,忘密码救急页可清除',
  'music': '导入/直链播放,一起听子功能可选',
  'album': '本地相册，多选、导入导出与拍照',
  'camera': '打开系统相机并保存到相册',
  'forum': '本地发帖回复',
  'workshop': '模板造自己的小页,不运行代码',
};

createApp({
  setup() {
    const tab = ref<'pick' | 'theme' | 'preview' | 'export'>(
      (['theme','preview','export'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'pick') as never);
    const advanced = ref(false);
    const pref=(key:string)=>{try{return localStorage.getItem(key)}catch{return null}};
    const persist=(key:string,value:string)=>{try{localStorage.setItem(key,value);return true}catch{return false}};
    const draftKey='pf_design_v7';
    const readDraft=()=>{
      try{
        const raw=localStorage.getItem(draftKey);
        if(raw){
          const r=unwrapRecipe(JSON.parse(raw));
          if(!validateRecipe(r).some(x=>x.level==='error'))return normalize(r)
        }
      }catch{}
      return normalize(defaultRecipe())
    };
    const recipe=ref<Recipe>(readDraft());
    const draftState=ref('本机草稿');
    const newPhone=()=>packRecipe(recipe.value,'pf_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2)+'_');
    const newDraft=()=>{if(confirm('从默认模板重新开始？可撤销本次修改。'))recipe.value=normalize(defaultRecipe())};

    const history = ref<string[]>([]);
    const msg = ref('');
    let msgTimer: ReturnType<typeof setTimeout> | undefined;
    const toast = (s: string) => {
      msg.value = s; clearTimeout(msgTimer);
      msgTimer = setTimeout(() => { msg.value = ''; }, 3200);
    };
    const updateText=ref('尚未检查更新'), updateLink=ref(''), updateBusy=ref(false), updateAuto=ref(pref('pf_update_auto')!=='off'), updateType=ref<'test'|'release'|'html'>('html');
    watch(updateAuto,v=>persist('pf_update_auto',v?'on':'off'));
    async function checkUpdates(manual=true){
      if(updateBusy.value)return;updateType.value=updateChannel();updateBusy.value=true;updateText.value='正在读取 GitHub 正式发布版本…';updateLink.value='';
      try{const result=releaseResult(await getRelease(),updateType.value);updateText.value=result.message;updateLink.value=result.asset||'';persist('pf_update_last',String(Date.now()));if(result.available&&manual)toast(result.message)}
      catch(e){updateText.value='检查失败：'+(e instanceof Error?e.message:String(e))+'。可手动打开发布页。'}
      finally{updateBusy.value=false}
    }
    onMounted(()=>setTimeout(()=>{updateType.value=updateChannel();if(updateAuto.value&&Date.now()-Number(pref('pf_update_last')||0)>86400000)void checkUpdates(false)},1800));
    const available = REGISTRY.filter(m => m.available);
    const issues = computed(() => validateRecipe(recipe.value));
    const resolved = computed(() => resolveModules(recipe.value.modules));
    const previewHtml = computed(() => {
      try { return packRecipe(recipe.value,'pfpreview_'); } catch (e) { return '<p>' + String(e).replaceAll('&','&amp;').replaceAll('<','&lt;') + '</p>'; }
    });
    // 预览真机等比例:成品固定 390x844 逻辑尺寸渲染,整体缩放进手机框,不挤压重排
    let lastFrameW = 0;
    const fitPreview = () => {
      const frame = document.querySelector('.phone-frame') as HTMLElement | null;
      const iframe = frame?.querySelector('iframe') as HTMLElement | null;
      // 键盘弹出只改高度不改宽度:宽度没变就不重缩放,手机框不许变小
      if (frame && iframe && frame.clientWidth > 0 && frame.clientWidth !== lastFrameW) {
        lastFrameW = frame.clientWidth;
        iframe.style.transform = `scale(${frame.clientWidth / 390})`;
      }
    };
    // 键盘弹出:预览框整体往上移避让,不缩小;键盘收起移回
    const kbShift = () => {
      const frame = document.querySelector('.phone-frame') as HTMLElement | null;
      if (!frame || !window.visualViewport) return;
      const drop = window.innerHeight - window.visualViewport.height;
      frame.style.transform = drop > 80
        ? `translateY(-${Math.min(drop - 40, frame.clientHeight * 0.5)}px)` : '';
    };
    watch(tab, () => {lastFrameW=0;nextTick(()=>{fitPreview();document.documentElement.scrollTop=0})});
    onMounted(() => { nextTick(fitPreview); window.addEventListener('resize', fitPreview); window.visualViewport?.addEventListener('resize', kbShift); });
    // 读数按最终成品算(设计维度覆盖后默认自动修正),用户不用自己调对比度
    const ratios = computed(() => contrastReport(
      applyDesign(resolveTheme(recipe.value.theme), recipe.value.design)));
    const rawRatios = computed(() => contrastReport({ ...recipe.value.theme, ...recipe.value.design?.palette }));
    let restoring:string|undefined;
    watch(()=>JSON.stringify(recipe.value),(v,old)=>{
      if(v!==restoring&&old){
        history.value.push(old);
        let bytes=0;
        for(let i=history.value.length-1;i>=0;i--){
          bytes+=history.value[i].length;
          if(history.value.length-i>32||(bytes>4000000&&i<history.value.length-1)){
            history.value.splice(0,i+1);break;
          }
        }
      }
      restoring=undefined;
      try {localStorage.setItem(draftKey,JSON.stringify(wrapRecipe(recipe.value)));draftState.value='草稿已保存'}
      catch{draftState.value='保存失败，请导出配方'}
    });
    const undo=()=>{const prev=history.value.pop();if(prev){restoring=prev;recipe.value=JSON.parse(prev);toast('已撤销一步')}};
    const icon = (name: string, size = 24) => iconSvg(name, size);
    const artOf = (t: { art?: string }) => (t.art && THEME_ART[t.art]) || '';
    const syncLayout = () => {
      const runtimeIds = REGISTRY.filter(m => m.runtime && recipe.value.modules.includes(m.id)).map(m => m.id);
      const kept = recipe.value.layout.filter(l => runtimeIds.includes(l.moduleId));
      for (const id of runtimeIds) if (!kept.some(l => l.moduleId === id)) kept.push({ moduleId: id, size: 'S' });
      recipe.value.layout = kept;
    };
    const toggle = (id: string) => {
      const m = REGISTRY.find(x => x.id === id);
      if (!m) return;
      if (!m.removable) { toast(`「${m.name}」是系统底线,始终开启,不能关哦`); return; }
      const turningOn = !recipe.value.modules.includes(id);
      if(turningOn){
        const prior=recipe.value.modules;
        const mods=resolveModules([...prior,id]).modules;
        const defaults=FEATURES.filter(f=>f.available&&f.defaultOn&&mods.includes(f.moduleId)&&!prior.includes(f.moduleId));
        const plan=resolveFeatures(mods,[...recipe.value.features||[],...defaults.map(f=>f.id)]);
        recipe.value.modules=resolveModules(plan.modules).modules;recipe.value.features=plan.features;
      }else{
        const dependents=recipe.value.modules.filter(x=>x!==id&&resolveModules([x]).modules.includes(id));
        if(dependents.length){toast('请先关闭依赖它的 '+dependents.map(x=>available.find(m=>m.id===x)?.name).join('、'));return}
        recipe.value.modules=recipe.value.modules.filter(x=>x!==id);
        recipe.value.features=featuresAfterModuleRemoval(recipe.value.features||[],id);
      }
      syncLayout();
      toast(turningOn ? `已加入「${m.name}」` : `已移除「${m.name}」`);
    };
    const layoutIndex = (id: string) => recipe.value.layout.findIndex(l => l.moduleId === id);
    const moveLayout = (id: string, dir: number) => {
      const i = layoutIndex(id); const j = i + dir;
      if (i < 0 || j < 0 || j >= recipe.value.layout.length) return;
      const arr = [...recipe.value.layout];
      [arr[i], arr[j]] = [arr[j], arr[i]];
      recipe.value.layout = arr;
    };
    const setSize = (id: string, size: string) => {
      const l = recipe.value.layout.find(x => x.moduleId === id);
      if (l) l.size = size as 'S' | 'M' | 'L' | 'XL';
    };
    const pickTheme = (id: string) => {
      const t = THEMES.find(x => x.id === id);
      if (t) recipe.value.theme = { ...t };
    };
    const fixColors = () => {
      const fixed = fixThemeContrast({ ...resolveTheme(recipe.value.theme),
        ...recipe.value.design?.palette });
      recipe.value.design!.palette = { ...recipe.value.design!.palette,
        text: fixed.text, muted: fixed.muted, onAccent: fixed.onAccent };
      recipe.value.theme = fixed;
      toast('配色已修正:文字与按钮对比度都达标了');
    };
    // 自定义页(模板型,不运行代码)
    const customForm = ref({ name: '', kind: 'note' as CustomApp['kind'], body: '' });
    const addCustom = () => {
      const name = customForm.value.name.trim();
      if (!name) { toast('先给自定义页起个名字'); return; }
      recipe.value.customApps.push({
        id: 'c' + Date.now().toString(36), name, icon: '⭐',
        kind: customForm.value.kind, body: customForm.value.body,
      });
      customForm.value = { name: '', kind: 'note', body: '' };
      toast('自定义页已加入桌面');
    };
    const removeCustom = (id: string) => {
      recipe.value.customApps = recipe.value.customApps.filter(c => c.id !== id);
      for(const pg of recipe.value.desktop!.pages)pg.moduleIds=pg.moduleIds.filter(x=>x!=='custom-'+id);
    };
    type NativeBridge = {
      saveTextFile(t: string, n: string, m: string, c: string): boolean;
      shareTextFile?(t: string, n: string, m: string, c: string): boolean;
    };
    const bridge = () => {
      const w = window as unknown as { PentNative?: NativeBridge; __pentBridgeToken?: string };
      return { native: w.PentNative, token: w.__pentBridgeToken ?? '' };
    };
    function saveFile(name: string, mime: string, content: string) {
      const { native, token } = bridge();
      if (native?.saveTextFile?.(token, name, mime, content)) {
        toast('已保存到 Download/PocketForge-掌间造物/' + name); return;
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([content], { type: mime }));
      a.download = name; document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000); toast('已开始下载 ' + name);
    }
    async function shareFile(name: string, mime: string, content: string) {
      const { native, token } = bridge();
      if (native?.shareTextFile?.(token, name, mime, content)) { toast('已打开系统分享'); return; }
      try {
        const file = new File([content], name, { type: mime });
        const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
        if (nav.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
      } catch (e) { if ((e as Error).name === 'AbortError') return; }
      saveFile(name, mime, content);
      toast('这台设备不支持直接分享,已改为保存文件');
    }
    const exportHtml = () => {try{saveFile(recipe.value.name + '.html', 'text/html', newPhone())}catch(e){toast('导出失败，请检查配方。'+String(e).slice(0,70))}};
    const shareHtml = async () => {try{await shareFile(recipe.value.name + '.html', 'text/html', newPhone())}catch(e){toast('分享失败，请检查配方。'+String(e).slice(0,70))}};
    const exportRecipe = () => saveFile(recipe.value.name + '-配方.json', 'application/json',
      JSON.stringify(wrapRecipe(recipe.value), null, 2));
    const shareRecipe = () => shareFile(recipe.value.name + '-配方.json', 'application/json',
      JSON.stringify(wrapRecipe(recipe.value), null, 2));
    const exportPentCustomPack = () => saveFile(recipe.value.name + '-p-ent工坊包.json',
      'application/json', JSON.stringify(exportPentCustom(recipe.value), null, 2));
    const importRecipe = (ev: Event) => {
      const input = ev.target as HTMLInputElement;
      const f = input.files?.[0]; if (!f) return;
      if (f.size > 32 * 1024 * 1024) { toast('文件太大(最多32MB),已拒绝'); input.value=''; return; }
      f.text().then(text => {
        // 自己导出的 HTML 成品再编辑:提取内嵌配方信封,校验通过才替换当前配方
        if (/\.html?$/i.test(f.name) || /^\s*<!doctype html/i.test(text)) {
          const m = text.match(/<script type="application\/json" id="pf-recipe">([\s\S]*?)<\/script>/);
          if (!m) { toast('这个 HTML 里没有内嵌配方:只有新版掌间造物导出的成品能再编辑,旧成品请导入配方文件'); return; }
          const r = unwrapRecipe(JSON.parse(m[1]));
          const errs = validateRecipe(r).filter(i => i.level === 'error');
          if (errs.length) { toast('成品配方有问题:' + errs.map(e => e.message).join(';')); return; }
          recipe.value = normalize(r); syncLayout();
          toast('已从成品 HTML 恢复创作,可继续编辑再导出'); return;
        }
        const data = JSON.parse(text);
        const kind = detectImport(data);
        // 全部先校验转换成功才写 recipe,失败整份拒绝不写一半
        if (kind === 'recipe') {
          const r = unwrapRecipe(data);
          const errs = validateRecipe(r).filter(i => i.level === 'error');
          if (errs.length) { toast('配方有问题:' + errs.map(e => e.message).join(';')); return; }
          recipe.value = normalize(r); syncLayout(); toast('配方已导入(校验通过),可继续编辑');
        } else if (kind === 'pent-custom') {
          const conv = convertPentCustom(data);
          const ids = new Set(recipe.value.customApps.map(c => c.id));
          recipe.value.customApps = [...recipe.value.customApps,
            ...conv.customApps.filter(c => !ids.has(c.id))];
          recipe.value.components = [...(recipe.value.components || []), ...conv.components];
          if (!recipe.value.modules.includes('workshop')) recipe.value.modules.push('workshop');
          toast(conv.report);
        } else if (kind === 'pent-memory' || kind === 'pent-backup') {
          toast('私人数据请在导出的小手机中打开「设置 → 数据迁移与备份」导入，不能写进分享配方。');
        } else toast('不认识这个文件:支持掌间造物配方或 p-ent 工坊包');
      }).catch((e) => { toast('导入失败,未改动当前配方:' + (e as Error).message); })
        .finally(() => { input.value = ''; });
    };
    // ---- 阶段2 元模板:三模式 / 布局 / 设计维度 / 素材 / 主题配方 ----
    const setMode = (mode: string) => {
      const name = recipe.value.name;
      if (mode === 'blank') { recipe.value = normalize(blankRecipe(name)); syncLayout(); }
      else if (mode === 'quick') { recipe.value.creationMode = 'quick'; }
      else recipe.value.creationMode = 'free';
      toast(mode === 'blank' ? '空白画布:无预设装饰,从零搭' :
        mode === 'quick' ? '快速套用:选一套官方主题即可' : '自由组合:逐项自己搭');
    };
    const pickLayout = (id: string) => { recipe.value.layoutTemplate = id;
      if(recipe.value.desktop!.density!=='custom'){const d=recipe.value.desktop!;d.cols=LAYOUTS.find(x=>x.id===id)?.columns||4;d.perPage=Math.min(60,d.rows*d.cols,DESK_PRESETS[d.density]?.perPage||60);}
      recipe.value.creationMode = 'free'; };
    const pickTheme2 = (id: string) => { pickTheme(id);
      const t = THEMES.find(x => x.id === id) || NEUTRAL_THEME;
      recipe.value.design = decomposeTheme(t); };
    const mixFrom = ref('moonlight');
    const mixDims = ref<string[]>(['palette']);
    const doMix = () => {
      const t = THEMES.find(x => x.id === mixFrom.value);
      if (!t || !mixDims.value.length) { toast('先选要混搭的维度和来源主题'); return; }
      recipe.value.design = mixDesign(recipe.value.design!, decomposeTheme(t),
        mixDims.value as never);
      recipe.value.creationMode = 'free';
      toast('已混搭:' + mixDims.value.join('、') + ' 来自 ' + t.name);
    };
    const readAsset = (ev: Event, kind: 'image'|'font', apply: (id: string) => void) => {
      const f = (ev.target as HTMLInputElement).files?.[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const asset = { id: 'a' + Date.now().toString(36), name: f.name, kind,
          dataUrl: String(reader.result || '') };
        const err = validateAsset(asset);
        if (err) { toast(err); return; }
        recipe.value.assets = [...(recipe.value.assets || []), asset];
        apply(asset.id); recipe.value.creationMode = 'free';
        toast('素材已加入:' + f.name);
      };
      reader.readAsDataURL(f);
    };
    const uploadWallpaper = (ev: Event) => readAsset(ev, 'image', id => {
      recipe.value.design!.wallpaper = { kind: 'image', value: '', assetId: id }; });
    const uploadFont = (ev: Event) => readAsset(ev, 'font', id => {
      recipe.value.design!.typography.fontAssetId = id;
      recipe.value.design!.typography.display = 'custom'; });
    const iconTarget = ref('chat-core');
    const uploadIcon = (ev: Event) => readAsset(ev, 'image', id => {
      recipe.value.design!.iconOverrides[iconTarget.value] = id; });
    const removeAsset = (id: string) => {
      recipe.value.assets = (recipe.value.assets || []).filter(a => a.id !== id);
      const d = recipe.value.design!;
      if (d.wallpaper.assetId === id) d.wallpaper = { kind: 'theme', value: '' };
      if (d.typography.fontAssetId === id) delete d.typography.fontAssetId;
      for (const k of Object.keys(d.iconOverrides))
        if (d.iconOverrides[k] === id) delete d.iconOverrides[k];
    };
    const widgetText = ref('');
    const addWidget = (componentId: string) => {
      recipe.value.components = [...(recipe.value.components || []),
        { id: 'w' + Date.now().toString(36), componentId, size: 'M' as const,
          text: widgetText.value.slice(0, 80) }];
      widgetText.value = ''; toast('桌面组件已加入');
    };
    const removeWidget = (id: string) => {
      recipe.value.components = (recipe.value.components || []).filter(c => c.id !== id);
      for(const pg of recipe.value.desktop!.pages)pg.componentIds=(pg.componentIds||[]).filter(x=>x!==id); };
    const moveWidget = (id: string, dir: number) => {
      const arr = [...(recipe.value.components || [])];
      const i = arr.findIndex(c => c.id === id), j = i + dir;
      if (i < 0 || j < 0 || j >= arr.length) return;
      [arr[i], arr[j]] = [arr[j], arr[i]]; recipe.value.components = arr;
    };
    const themeName = ref('');
    const exportTheme = () => saveFile((themeName.value || recipe.value.theme.name) + '-主题配方.json',
      'application/json', JSON.stringify(exportThemeRecipe(
        themeName.value || recipe.value.theme.name, recipe.value.theme,
        recipe.value.design!, recipe.value.layoutTemplate || 'blocks'), null, 2));
    const importTheme = (ev: Event) => {
      const f = (ev.target as HTMLInputElement).files?.[0]; if (!f) return;
      f.text().then(text => {
        recipe.value = normalize(applyThemeRecipe(recipe.value, importThemeRecipe(JSON.parse(text))));
        syncLayout(); toast('主题配方已应用');
      }).catch(e => toast('主题配方读不了:' + (e as Error).message));
    };
    const savedThemes = ref<{name:string;json:string}[]>(
      (()=>{try{const a=JSON.parse(pref('pf_saved_themes')||'[]');return Array.isArray(a)?a.filter(t=>t&&typeof t.json==='string'):[]}catch{return []}})());
    const saveThemeLocal = () => {
      const name = themeName.value.trim() || recipe.value.theme.name + '·我的版';
      const json = JSON.stringify(exportThemeRecipe(name, recipe.value.theme,
        recipe.value.design!, recipe.value.layoutTemplate || 'blocks'));
      savedThemes.value = [...savedThemes.value.filter(t => t.name !== name), { name, json }];
      if(!persist('pf_saved_themes',JSON.stringify(savedThemes.value))){toast('未能写入本机，请导出主题文件');return}
      toast('已另存为我的主题:' + name);
    };
    const applySavedTheme = (json: string) => {
      recipe.value = normalize(applyThemeRecipe(recipe.value, importThemeRecipe(JSON.parse(json))));
      syncLayout(); toast('已套用我的主题');
    };
    // ---- 阶段3 降门槛:灵感库 / 智能搭配 / 锁定重搭 / 说感觉 / 参考图 ----
    const moodFilter = ref('全部');
    const locks = ref<LockKey[]>([]);
    const candidates = ref<ComposeResult[]>([]);
    const feeling = ref('');
    let composeSeed = 20261231;
    const shownInspirations = computed(() => moodFilter.value === '全部'
      ? INSPIRATIONS : INSPIRATIONS.filter(x => x.mood === moodFilter.value));
    const previewOf = (r: Recipe) => {
      const t = applyDesign(resolveTheme(r.theme), r.design);
      return { bg: t.bg, surface: t.surface, accent: t.accent, text: t.text,
        muted: t.muted, tile: t.tile || t.surface, bubble: t.bubbleSelf || t.tile || t.surface,
        radius: (r.design?.card.radius ?? t.radius) + 'px',
        layout: r.layoutTemplate || 'blocks' };
    };
    const inspPreview = (id: string) => previewOf(applyInspiration(recipe.value, id));
    const applyRecipe = (r: Recipe, note: string) => {
      r.appStyle=recipe.value.appStyle;recipe.value = normalize(r); syncLayout(); toast(note);
    };
    const pickInspiration = (id: string) => {
      const st = INSPIRATIONS.find(x => x.id === id);
      applyRecipe(applyInspiration(recipe.value, id),
        '已套用「' + (st?.name || id) + '」,去预览看看,不喜欢可撤销');
    };
    const toggleLock = (id: LockKey) => {
      locks.value = locks.value.includes(id)
        ? locks.value.filter(x => x !== id) : [...locks.value, id];
    };
    const randomCompose = () => {
      composeSeed = (composeSeed * 1103515245 + 12345) % 2147483647;
      const c = smartCompose(recipe.value, composeSeed, locks.value,
        moodFilter.value === '全部' ? undefined : moodFilter.value);
      applyRecipe(c.recipe, '智能搭配:' + c.summary);
    };
    const shuffleGroup = () => {
      composeSeed = (composeSeed * 1103515245 + 12345) % 2147483647;
      candidates.value = composeGroup(recipe.value, composeSeed, locks.value,
        moodFilter.value === '全部' ? undefined : moodFilter.value);
      toast('换了一组,点喜欢的那张就用它');
    };
    const pickCandidate = (c: ComposeResult) =>
      applyRecipe(c.recipe, '已用这组搭配:' + c.summary);
    const feelingCompose = () => {
      const text = feeling.value.trim();
      if (!text) { toast('先说说想要的感觉,比如:粉粉的、可爱一点'); return; }
      const c = composeFromFeeling(recipe.value, text, locks.value);
      applyRecipe(c.recipe, c.summary + '(' + c.matched + ')');
    };
    const uploadReference = (ev: Event) => {
      const f = (ev.target as HTMLInputElement).files?.[0]; if (!f) return;
      const url = URL.createObjectURL(f);
      const img = new Image();
      img.onload = () => {
        const cv = document.createElement('canvas');
        const w = 48, h = Math.max(1, Math.round(48 * img.height / img.width));
        cv.width = w; cv.height = h;
        const ctx = cv.getContext('2d');
        if (!ctx) { toast('这张图读不了'); return; }
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h).data;
        const samples: [number, number, number][] = [];
        for (let i = 0; i < data.length; i += 16)
          samples.push([data[i], data[i + 1], data[i + 2]]);
        URL.revokeObjectURL(url);
        applyRecipe(applyReferencePalette(recipe.value, samples),
          '已从参考图取色搭配(本地完成,图片没上传)');
      };
      img.onerror = () => toast('这张图读不了,换一张试试');
      img.src = url;
    };
    const resetGroup = (group: string) => {
      const d = recipe.value.design!;
      if (group === 'palette') {
        const t = THEMES.find(x => x.id === recipe.value.theme.id);
        if (t) { recipe.value.theme = { ...t }; d.palette = { ...decomposeTheme(t).palette }; }
        else d.palette = {};
      } else if (group === 'layout') recipe.value.layoutTemplate = 'blocks';
      else if (group === 'dims') {
        const keep = d.palette;
        recipe.value.design = { ...defaultDesign(), palette: keep };
      } else if (group === 'assets') {
        recipe.value.assets = [];
        d.wallpaper = { kind: 'theme', value: '' };
        delete d.typography.fontAssetId; d.iconOverrides = {};
      }
      toast('这一组已恢复默认(可撤销)');
    };
    // ---- 阶段4:功能预设/子功能/统一设置显隐/列表分页密度/桌面分页 ----
    const featureSignature = (mods:string[],feats:string[])=>{
      const res=resolveFeatures(mods,feats);
      return JSON.stringify([resolveModules(res.modules).modules.slice().sort(),res.features.slice().sort()]);
    };
    const featurePresetStatus=computed(()=>{
      const sig=featureSignature(recipe.value.modules,recipe.value.features||[]);
      return FEATURE_PRESETS.find(pr=>featureSignature(pr.modules,pr.features)===sig)?.id||'custom';
    });
    const featurePresetName=computed(()=>FEATURE_PRESETS.find(pr=>pr.id===featurePresetStatus.value)?.name||'自定义功能');
    const applyPreset = (id: string) => {
      const pr = FEATURE_PRESETS.find(x => x.id === id); if (!pr) return;
      const res=resolveFeatures(pr.modules,pr.features);
      recipe.value.modules=resolveModules(res.modules).modules;
      recipe.value.features=res.features;
      syncLayout(); toast('已套用「' + pr.name + '」,还能再增删功能');
    };
    const toggleFeature = (id: string) => {
      const cur = recipe.value.features || [];
      if(cur.includes(id)){
        const next=cur.filter(x=>x!==id);
        if(resolveFeatures(recipe.value.modules,next).features.includes(id)){toast('请先关闭依赖这一项的子功能');return}
        recipe.value.features=next;return
      }
      const res = resolveFeatures(recipe.value.modules, [...cur, id]);
      recipe.value.features = res.features;
      recipe.value.modules = resolveModules(res.modules).modules; syncLayout();
      toast(res.notes.length ? res.notes.join(';') : '子功能已加入');
    };
    const assembled = computed(() => assembleSettings(
      resolveModules(resolveFeatures(recipe.value.modules, recipe.value.features || []).modules).modules,
      recipe.value.features || [], recipe.value.hiddenSettings || [], recipe.value.options || {}));
    const toggleSettingVisible = (id: string, required?: boolean) => {
      if (required) { toast('系统/安全设置始终显示,不能隐藏'); return; }
      const cur = recipe.value.hiddenSettings || [];
      recipe.value.hiddenSettings = cur.includes(id)
        ? cur.filter(x => x !== id) : [...cur, id];
    };
    // 列表分页密度:舒适5/标准10/紧凑20/全部,用户可选并记住
    const listDensity = ref(pref('pf_list_density') || 'standard');
    const pageSize = computed(() => ({ comfy:5, standard:10, compact:20, all:999 } as Record<string,number>)[listDensity.value] || 10);
    const setListDensity = (v: string) => { listDensity.value = v;
      persist('pf_list_density', v);
      modulePage.value = 0; featurePage.value = 0; settingPage.value = 0; };
    const modulePage = ref(0), featurePage = ref(0), settingPage = ref(0);
    const paginate = <T,>(arr: T[], page: number) => {
      const pages = Math.max(1, Math.ceil(arr.length / pageSize.value));
      const p = Math.min(page, pages - 1);
      return { items: arr.slice(p * pageSize.value, (p + 1) * pageSize.value),
        page: p, pages, total: arr.length };
    };
    const search=ref(''),selectedOnly=ref(false);
    watch([search,selectedOnly],()=>{modulePage.value=0});
    const pagedModules=computed(()=>paginate(available.filter(m=>
      (!selectedOnly.value||recipe.value.modules.includes(m.id))&&
      [m.name,m.id,DESCS[m.id]||m.source].join(' ').toLowerCase().includes(search.value.trim().toLowerCase())),modulePage.value));
    const availableFeatures = FEATURES.filter(f => f.available);
    const pagedFeatures = computed(() => paginate(availableFeatures, featurePage.value));
    const pagedSettings = computed(() => paginate(assembled.value, settingPage.value));
    // 桌面分页密度预设 + 高级精细
    const applyDeskPreset = (id: string) => {
      const preset=DESK_PRESETS[id];if(!preset)return;
      const d=recipe.value.desktop!, layout=LAYOUTS.find(x=>x.id===recipe.value.layoutTemplate);
      Object.assign(d,preset,{density:id});
      if(layout&&['list','minimal','cards'].includes(layout.structure)){
        d.cols=layout.columns;d.perPage=Math.min(d.perPage,d.rows*d.cols);
      }
      toast('默认桌面密度已更新，独立分页密度保持不变');
    };
    const deskCustom = () => { recipe.value.desktop!.density = 'custom'; };
    const densityName:Record<string,string>={comfy:'舒适',compact:'紧凑',standard:'标准',roomy:'宽松',custom:'自定义'};
    const densityStatus=computed(()=>{
      const d=desktopConfig(recipe.value),preset=DESK_PRESETS[d.density];
      if(!preset)return 'custom';
      const layout=LAYOUTS.find(x=>x.id===recipe.value.layoutTemplate);
      const expected={...preset};
      if(layout&&['list','minimal','cards'].includes(layout.structure)){
        expected.cols=layout.columns;expected.perPage=Math.min(expected.perPage,expected.rows*expected.cols);
      }
      return GRID_FIELDS.every(f=>d[f.key]===expected[f.key])?d.density:'custom';
    });
    const densityStatusName=computed(()=>densityName[densityStatus.value]||'自定义');

    const deskGrid = () => { const d=recipe.value.desktop!;
      Object.assign(d,normalizedGrid(d));d.perPage=Math.min(60,d.rows*d.cols);deskCustom(); };
    // 每页数量是精确上限，绝不吸附成整行数量；仅在超过网格上限时钳制。
    const deskPerPage = () => { const d=recipe.value.desktop!;
      Object.assign(d,normalizedGrid(d));d.rows=Math.min(10,Math.ceil(d.perPage/d.cols));
      d.perPage=Math.min(d.perPage,d.rows*d.cols);deskCustom(); };
    const newPageName=ref('');
    const pageEditId=ref('');
    const deskEntries=computed(()=>desktopItems(recipe.value));
    const plannedPages=computed(()=>planDesktop(recipe.value));
    const addDeskPage=()=>{
      const d=recipe.value.desktop!;
      const name=newPageName.value.trim()||'第'+(d.pages.length+1)+'页';
      let id='p'+Date.now().toString(36);while(d.pages.some(x=>x.id===id))id+='x';
      d.pages=[...d.pages,{id,name,moduleIds:[],componentIds:[]}];
      newPageName.value='';pageEditId.value=id;toast('已加分页「'+name+'」');
    };
    const removeDeskPage=(id:string)=>{
      recipe.value.desktop!.pages=recipe.value.desktop!.pages.filter(pg=>pg.id!==id);
      if(pageEditId.value===id)pageEditId.value='';
      toast('分页已删，里面的应用与组件回到自动分页（没有删除功能或数据）');
    };
    const renameDeskPage=(id:string,name:string)=>{
      const pg=recipe.value.desktop!.pages.find(x=>x.id===id);
      if(pg&&name.trim())pg.name=name.trim().slice(0,40);
    };
    const moveDeskPage=(id:string,dir:number)=>{
      const arr=[...recipe.value.desktop!.pages],i=arr.findIndex(pg=>pg.id===id),j=i+dir;
      if(i<0||j<0||j>=arr.length)return;
      [arr[i],arr[j]]=[arr[j],arr[i]];recipe.value.desktop!.pages=arr;
    };
    const assignToPage=(item:DeskItem,pageId:string)=>{
      const key=item.kind==='component'?'componentIds':'moduleIds';
      for(const pg of recipe.value.desktop!.pages)pg[key]=(pg[key]||[]).filter(x=>x!==item.id);
      const pg=recipe.value.desktop!.pages.find(x=>x.id===pageId);
      if(pg)pg[key]=[...(pg[key]||[]),item.id];
      toast(pg?'已移到「'+pg.name+'」':'已移回自动分页');
    };
    const pageOfItem=(item:DeskItem)=>recipe.value.desktop!.pages.find(pg=>
      (item.kind==='component'?pg.componentIds||[]:pg.moduleIds||[]).includes(item.id))?.id||'';
    const setPageGrid=(pg:DesktopPage,on:boolean)=>{
      if(on)pg.grid=normalizedGrid(pg.grid||{},normalizedGrid(desktopConfig(recipe.value)));
      else delete pg.grid;
    };
    const pageGrid=(pg:DesktopPage)=>normalizedGrid(pg.grid||{},normalizedGrid(desktopConfig(recipe.value)));
    const updatePageGrid=(pg:DesktopPage,key:keyof DesktopGrid,val:number)=>{
      const g=normalizedGrid({...pageGrid(pg),[key]:val});
      if(key==='rows'||key==='cols')g.perPage=Math.min(60,g.rows*g.cols);
      if(key==='perPage'){g.rows=Math.min(10,Math.ceil(g.perPage/g.cols));g.perPage=Math.min(g.perPage,g.rows*g.cols);}
      pg.grid=g;
    };
    const pagePreset=(pg:DesktopPage,id:string)=>{if(DESK_PRESETS[id])pg.grid={...DESK_PRESETS[id]};};
    const pinPages=()=>{
      recipe.value.desktop!.pages=pinDesktopPages(recipe.value);
      toast('已固定当前实际分页，可逐页改名、移动、调整密度');
    };
    const pageMembers=(pg:DesktopPage)=>deskEntries.value.filter(it=>pageOfItem(it)===pg.id);
    const movePageItem=(pg:DesktopPage,it:DeskItem,dir:number)=>{
      const key=it.kind==='component'?'componentIds':'moduleIds';
      const arr=[...(pg[key]||[])],i=arr.indexOf(it.id),j=i+dir;
      if(i<0||j<0||j>=arr.length)return;
      [arr[i],arr[j]]=[arr[j],arr[i]];pg[key]=arr;
    };
    // 图标长按编辑:改名/上传/内置形状颜色/批量风格/单独恢复默认
    const iconEdit = ref<string | null>(null);
    let pressTimer: ReturnType<typeof setTimeout> | undefined;
    const pressStart = (id: string) => { pressTimer = setTimeout(() => {
      iconEdit.value = id; iconTarget.value = id; toast('编辑图标:改名、换图、形状颜色都在下面'); }, 550); };
    const pressEnd = () => clearTimeout(pressTimer);
    const openIconEdit = (id: string) => {
      if (iconEdit.value === id) { iconEdit.value = null; return; }
      iconEdit.value = id; iconTarget.value = id;
      toast('在这一张卡下面改图标:改名、换图、形状颜色'); };
    const iconStyleOf = (id: string) => (recipe.value.iconStyles ||= {})[id] ||= {};
    const setIconName = (id: string, name: string) => {
      const st = iconStyleOf(id); if (name.trim()) st.name = name.trim().slice(0, 20);
      else delete st.name; };
    const setIconShape = (id: string, shape: string) => {
      iconStyleOf(id).shape = shape as never; };
    const setIconColor = (id: string, key: 'color' | 'ink', v: string) => {
      iconStyleOf(id)[key] = v; };
    const restoreIcon = (id: string) => {
      delete (recipe.value.iconStyles || {})[id];
      delete recipe.value.design!.iconOverrides[id];
      toast('已恢复默认图标'); };
    const batchIcon = (patch: object) => {
      for (const m of available) if (m.runtime && recipe.value.modules.includes(m.id))
        Object.assign(iconStyleOf(m.id), patch);
      toast('已批量应用到全部应用图标'); };
    const batchShape = ref('squircle'); const batchColor = ref('#8b6fe8');
    const iconEditName = computed(() => {
      const m = available.find(x => x.id === iconEdit.value);
      return m ? (recipe.value.iconStyles?.[m.id]?.name || m.name) : ''; });
    const GUIDE_STEPS = [
      { title:'欢迎来到掌间造物', body:'不用会编程。跟着四步:选功能 → 挑样子 → 预览左右滑 → 导出,就能做出自己的小手机。', tab:'pick' },
      { title:'第1步 · 选功能', body:'点开关选想要的 App;细粒度子功能可单独选。列表太长用「编辑器列表密度」分页,舒适是列表每页5项。', tab:'pick' },
      { title:'桌面分页在这里', body:'想让桌面每页只有5个 App:在「桌面分页与密度」点「舒适·桌面每页5」,预览里左右滑翻页,不会堆在一页。', tab:'pick' },
      { title:'第2步 · 挑样子', body:'灵感库看图点选,或一键智能搭配、换一组、锁定喜欢的再搭。对比度已默认自动配好,不用自己调。', tab:'theme' },
      { title:'第3步 · 预览', body:'预览是等比例手机框,一屏看完不用上下拉。桌面多页时在手机框里左右滑;点图标可真操作。', tab:'preview' },
      { title:'第4步 · 导出', body:'导出独立 HTML 或保存配方分享。配方不含 Key 和私人数据;成品出问题在地址后加 #rescue。说明书在导出页底部。', tab:'export' },
    ];
    const guideStep = ref(pref('pf_guide_done') || location.search.includes('guide=done') ? -1 : 0);
    const guideNext = () => { const n = guideStep.value + 1;
      if (n >= GUIDE_STEPS.length) { guideStep.value = -1; persist('pf_guide_done','1'); tab.value='pick'; }
      else { guideStep.value = n; tab.value = GUIDE_STEPS[n].tab as never; } };
    const guideSkip = () => { guideStep.value = -1; persist('pf_guide_done','1'); };
    const guideReplay = () => { guideStep.value = 0; tab.value = 'pick'; window.scrollTo(0,0); };
    const projects=reactive(useProjects(recipe,r=>{recipe.value=normalize(r);syncLayout();tab.value='pick'},toast));
    const previewTargets=computed(()=>[
      ...available.filter(m=>m.runtime&&m.id!=='settings'&&resolved.value.modules.includes(m.id))
        .map(m=>({id:m.id,name:recipe.value.iconStyles?.[m.id]?.name||m.name})),
      ...recipe.value.customApps.map(a=>({id:'custom-'+a.id,name:a.name})),
      {id:'settings',name:'设置'}
    ]);
    type Preview=Window & {genHome?:()=>void,genOpen?:(id:string)=>void,pfRescueClose?:()=>void};
    const previewWindow=()=>document.querySelector<HTMLIFrameElement>('.phone-frame iframe')?.contentWindow as Preview|null;
    function openPreview(ev:Event){
      const picker=ev.target as HTMLSelectElement,target=picker.value;
      picker.selectedIndex=0;
      const win=previewWindow();
      if(!win?.genOpen){toast('预览尚未就绪，请检查配方');return}
      if(target==='home')win.genHome?.();
      else if(win.document.getElementById('page-'+target))win.genOpen(target);
      else toast('此模块没有独立页面');
    }
    Object.assign(window,{pHandleBack(){
      if(guideStep.value>=0){guideSkip();return true}
      if(projects.opened&&tab.value!=='preview'){projects.opened=false;return true}
      if(tab.value==='preview'){
        const w=previewWindow();
        if(w?.document.querySelector('#rescue:not([hidden])')){w.pfRescueClose?.();return true}
        if(w?.document.querySelector('.page:not([hidden])')){w.genHome?.();return true}
      }
      if(tab.value!=='pick'){tab.value='pick';return true}
      if(window.scrollY>40){window.scrollTo(0,0);return true}
      return false;
    }});
    function goToPart(i:number){
      const section = document.getElementById('part-'+i);
      if(section){section.scrollIntoView({block:'start'});section.focus({preventScroll:true})}
    }
    return { VERSION,RELEASE_PAGE,updateText,updateLink,updateBusy,updateAuto,updateType,checkUpdates,projects,previewTargets,openPreview,goToPart, tab, advanced, recipe, GUIDE_STEPS, guideStep, guideNext, guideSkip, guideReplay,
      MANUAL_SECTIONS, MODULE_HELP, MAINTENANCE_NOTICE, iconEdit, pressStart, pressEnd, openIconEdit,
      setIconName, setIconShape, setIconColor, restoreIcon, batchIcon,
      batchShape, batchColor, iconEditName, FEATURE_PRESETS, applyPreset, featurePresetStatus, featurePresetName, availableFeatures,
      toggleFeature, assembled, toggleSettingVisible, listDensity, setListDensity,
      search,selectedOnly,history,newDraft,draftState,modulePage, featurePage, settingPage, pagedModules, pagedFeatures, pagedSettings,
      applyDeskPreset, deskCustom, densityStatus, densityStatusName, deskGrid, deskPerPage, newPageName, addDeskPage, removeDeskPage,
      renameDeskPage, moveDeskPage, assignToPage, pageOfItem, pageEditId, deskEntries, plannedPages, pinPages,
      setPageGrid, pageGrid, updatePageGrid, pagePreset, GRID_FIELDS, pageMembers, movePageItem, moodFilter, locks, candidates, feeling,
      INSPIRATIONS, MOODS, LOCKABLE, shownInspirations, previewOf, inspPreview,
      pickInspiration, toggleLock, randomCompose, shuffleGroup, pickCandidate,
      feelingCompose, uploadReference, resetGroup, msg, available, THEMES, issues, resolved, previewHtml,
      LAYOUTS, COMPONENTS, CREATION_MODES, NEUTRAL_THEME, setMode, pickLayout, pickTheme2,
      mixFrom, mixDims, doMix, uploadWallpaper, uploadFont, uploadIcon, iconTarget,
      removeAsset, widgetText, addWidget, removeWidget, moveWidget, themeName,
      exportTheme, importTheme, savedThemes, saveThemeLocal, applySavedTheme,
      ratios, rawRatios, DESCS, customForm, icon, artOf, undo, toggle, layoutIndex, moveLayout,
      setSize, pickTheme, fixColors, addCustom, removeCustom, exportHtml, shareHtml,
      exportRecipe, shareRecipe, importRecipe, exportPentCustomPack };
  },
  template: `
  <main :class="'tab-'+tab">
    <header class="hero">
      <div class="brand">POCKETFORGE <i></i> {{VERSION}}</div>
      <h1>{{tab==='theme'?'灵感画室':tab==='export'?'打包作品':'掌间造物'}}</h1>
      <button v-if="updateLink || updateText.startsWith('发现新正式版本')" type="button" class="ghost-btn" @click="tab='export'">发现新版 · 查看</button><p class="slogan">{{ recipe.theme.name }}　·　{{ recipe.modules.length }} 个模块</p>
      <svg class="orbit" viewBox="0 0 176 148" aria-hidden="true">
        <defs>
          <linearGradient id="pf-shell" x2=".9" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#b9abff"/></linearGradient>
          <linearGradient id="pf-glaze" x2=".55" y2="1"><stop stop-color="#ffd4c1"/><stop offset=".58" stop-color="#c6a1f9"/><stop offset="1" stop-color="#7766e7"/></linearGradient>
        </defs>
        <circle cx="88" cy="78" r="65" fill="#fff" opacity=".07"/>
        <g transform="rotate(16,89,77)">
          <rect x="62" y="21" width="66" height="113" rx="17" fill="#55479e" stroke="#9685f2" stroke-width="2"/>
          <rect x="57" y="17" width="66" height="113" rx="16" fill="url(#pf-shell)" stroke="white"/>
          <rect x="62" y="22" width="56" height="103" rx="12" fill="url(#pf-glaze)"/>
          <path fill="#fff" fill-opacity=".32" d="M62 89Q70 68 88 84T118 53V110Q118 125 106 125H74Q62 125 62 112Z"/>
          <path d="M83 28h14" stroke="#4e3d90" stroke-width="4" stroke-linecap="round"/>
          <path d="M79 119h22" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
          <path fill="white" d="M90 40Q92 59 109 61Q92 64 90 83Q88 64 71 61Q88 59 90 40"/>
          <g fill="#fff" opacity=".82"><rect x="68" y="94" rx="4" width="12" height="12"/><rect x="84" y="94" rx="4" width="12" height="12"/><rect x="100" y="94" rx="4" width="12" height="12"/></g>
        </g>
        <path d="M51 71C-37 128 84 116 145 69Q185 35 137 44" stroke="#ffe3cc" stroke-width="1.5" fill="none"/>
        <g transform="translate(25 32) rotate(-12)"><rect width="31" height="31" y="3" rx="9" fill="#9b498e"/><rect width="31" height="31" rx="9" fill="#ff9bb2" stroke="#ffdeeb"/><path fill="white" d="M15 24C-3 12 11 3 15 11C22 1 33 14 15 24"/></g>
        <g transform="translate(126 86) rotate(12)"><rect y="3" width="32" height="32" rx="10" fill="#357d81"/><rect width="32" height="32" rx="10" fill="#83e7da" stroke="#edffff"/><path fill="#fff" d="M7 11Q7 7 12 7H21Q25 7 25 12V17Q25 21 21 21H15L9 25V21Q7 20 7 17Z"/></g>
        <path fill="#ffdf95" d="M139 13l3 9 9 3-9 3-3 9-3-9-9-3 9-3ZM32 108l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/>
        <circle cx="23" cy="79" r="3" fill="#fff"/><circle cx="145" cy="69" r="4" fill="#ffbf88"/>
      </svg>
    </header>
    <div class="draftbar" v-if="tab!=='preview'"><span :class="{failed:draftState.includes('失败')}">{{draftState}}</span><button :disabled="!history.length" @click="undo">撤销</button><button @click="newDraft">重置</button><button class="projects-btn" type="button" :aria-expanded="projects.opened" @click="projects.toggle">作品库</button></div>
    <section class="project-list card" v-if="projects.opened&&tab!=='preview'">
      <div class="project-heading"><b>本机作品库</b><button class="chip-btn2 sel" type="button" :disabled="projects.busy" @click="projects.save">＋ 另存方案</button></div>
      <p class="muted">只保存设计，不含聊天记录。换设备前请导出配方。</p>
      <div class="project-row" v-for="item in projects.list" :key="item.id">
        <div><b>{{item.title}}</b><small>{{item.theme}} · {{item.count}} 个模块</small><small>{{new Date(item.at).toLocaleString()}}</small></div>
        <button class="chip-btn2" :disabled="projects.busy" @click="projects.restore(item.id)">载入</button>
        <button class="chip-btn2" :disabled="projects.busy" @click="projects.remove(item)">删除</button>
      </div>
    </section>
    <div class="mode-row" v-if="tab==='pick'||tab==='theme'"><b>创作模式</b><span class="hint">高级选项</span>
      <button type="button" class="switch" :class="{on:advanced}" role="switch" :aria-checked="advanced"
        aria-label="高级模式" @click="advanced=!advanced"></button></div>

    <div class="mode-cards creation" v-if="tab==='pick'||tab==='theme'">
      <button type="button" v-for="m in CREATION_MODES" :key="m.id" class="mode-card"
        :class="{sel:recipe.creationMode===m.id}" :aria-pressed="recipe.creationMode===m.id" @click="setMode(m.id)">
        <b>{{ m.name }}</b></button>
    </div>
    <div v-if="tab==='pick'||tab==='theme'" class="mode-tip">{{ CREATION_MODES.find(m=>m.id===recipe.creationMode)?.desc }}</div>
    <section v-if="tab==='pick'">
      <div class="field"><label for="phone-name">小手机名字</label>
        <input id="phone-name" type="text" v-model="recipe.name" maxlength="40"></div>
      <nav class="jump" aria-label="搭建目录"><button type="button" v-for="(label,i) in ['方案','应用','功能','设置','分页','组件','自设']" @click="goToPart(i)">{{label}}</button></nav>
      <h2 id="part-0" tabindex="-1" class="section"><span v-html="icon('sparkle',20)"></span>功能预设</h2>
      <div class="selection-status" role="status"><span>当前功能方案</span><strong>{{ featurePresetName }} <span v-if="featurePresetStatus!=='custom'" aria-hidden="true">✓</span></strong></div>
      <div class="mode-cards feature-presets">
        <button type="button" v-for="pr in FEATURE_PRESETS" :key="pr.id" class="mode-card"
          :data-feature-preset="pr.id" :class="{sel:featurePresetStatus===pr.id}" :aria-pressed="featurePresetStatus===pr.id"
          @click="applyPreset(pr.id)"><span class="preset-icon" v-html="icon(pr.id==='minimal-chat'?'chat':pr.id==='daily-companion'?'heart':'sparkle',21)"></span><b>{{ pr.name }}</b><span>{{ pr.desc }}</span><small v-if="featurePresetStatus===pr.id" class="selected-label">✓ 已选中</small></button>
      </div>
      <div class="card" id="ai-quick-entry"><div class="mod-card"><div class="mod-main"><div class="mod-name">AI 接口 · 三格式</div><div class="mod-desc">OpenAI 兼容 / Claude / Gemini。启用后在成品设置填写，未填 Key 不调用。</div></div><button type="button" class="chip-btn2" :class="{sel:recipe.modules.includes('ai-engine')}" @click="toggle('ai-engine')" :aria-pressed="recipe.modules.includes('ai-engine')">{{recipe.modules.includes('ai-engine')?'已开启':'开启接口'}}</button></div></div>
      <div class="card" v-if="recipe.modules.includes('chat-core')"><div class="mod-card"><div class="mod-main"><div class="mod-name">语音输入与朗读</div><div class="mod-desc">系统语音 / 自填 STT、TTS API；成品里可独立设置。</div></div><button type="button" class="chip-btn2" :class="{sel:(recipe.features||[]).includes('chat-voice')}" :aria-pressed="(recipe.features||[]).includes('chat-voice')" @click="toggleFeature('chat-voice')">{{(recipe.features||[]).includes('chat-voice')?'已开启':'开启语音'}}</button></div></div>
      <h2 id="part-1" tabindex="-1" class="section"><span v-html="icon('sparkle',20)"></span>选功能</h2>
      <p class="muted" style="margin:0 2px 6px">开启应用后，相关设置会自动加入成品。带锁的基础模块会保留。</p>
      <div class="find"><input type="search" v-model="search" placeholder="搜索应用或功能" aria-label="搜索模块"/><button class="chip-btn2" :class="{sel:selectedOnly}" @click="selectedOnly=!selectedOnly">只看已选</button></div>
      <details class="density"><summary>{{pagedModules.total}} 个模块 · 调整列表密度</summary>
      <div class="chip-row" role="group" aria-label="列表密度">
        <span class="muted">编辑器列表密度(只管下面选功能列表,不管桌面)</span>
        <button type="button" v-for="d in [{id:'comfy',n:'舒适·列表每页5'},{id:'standard',n:'标准·每页10'},{id:'compact',n:'紧凑·每页20'},{id:'all',n:'全部'}]"
          :key="d.id" class="chip-btn2" :class="{sel:listDensity===d.id}"
          @click="setListDensity(d.id)">{{ d.n }}</button>
      </div>
      </details><p v-if="!pagedModules.total" class="muted">没有符合条件的模块，换个关键词试试。</p>
      <div v-for="m in pagedModules.items"  :key="m.id" class="card">
        <div class="mod-card">
          <span class="mod-icon" v-html="icon(m.iconName||'sparkle',27)"
            @pointerdown="pressStart(m.id)" @pointerup="pressEnd" @pointerleave="pressEnd"
            title="长按编辑图标"></span>
          <div class="mod-main">
            <div class="mod-name">{{ m.name }}
              <span v-if="m.cost!=='free'" class="badge">可用 API · 默认不烧</span>
              <span v-if="!m.removable" class="badge lock">🔒 系统底线 · 始终开启</span></div>
            <div class="mod-desc">{{ DESCS[m.id] || m.source }}</div>
            <button type="button" class="icon-edit-btn" :aria-expanded="iconEdit===m.id"
              @click="openIconEdit(m.id)">✏️ {{ iconEdit===m.id ? '收起图标编辑' : '编辑图标' }}</button>
            <div v-if="advanced" class="mod-desc">{{ m.layer }} · 需要 {{ m.requires.join('、') || '无' }} · {{ m.source }}</div>
          </div>
          <span class="switch-wrap">
            <button type="button" class="switch" :class="{on:recipe.modules.includes(m.id), locked:!m.removable}" role="switch"
              :aria-checked="recipe.modules.includes(m.id)"
              :aria-label="m.removable ? m.name : m.name+'(系统底线,始终开启)'"
              :title="m.removable ? '' : '系统底线,始终开启,不能关'"
              @click="toggle(m.id)"></button>
            <span class="switch-state" :class="{on:recipe.modules.includes(m.id)}">{{ !m.removable ? '已锁定' : recipe.modules.includes(m.id) ? '已选' : '未选' }}</span>
          </span>
        </div>
        <div v-if="advanced && m.runtime && recipe.modules.includes(m.id)" class="layout-row">
          <span class="muted">桌面位置 {{ layoutIndex(m.id)+1 }}</span>
          <button type="button" class="mini-btn" :disabled="layoutIndex(m.id)<=0" @click="moveLayout(m.id,-1)">前移</button>
          <button type="button" class="mini-btn" :disabled="layoutIndex(m.id)>=recipe.layout.length-1" @click="moveLayout(m.id,1)">后移</button>
          <select :value="(recipe.layout.find(l=>l.moduleId===m.id)||{}).size||'S'"
            @change="setSize(m.id,$event.target.value)" aria-label="积木尺寸">
            <option value="S">小积木</option><option value="M">宽积木</option>
            <option value="L">大积木</option><option value="XL">整行积木</option>
          </select>
        </div>
      <div v-if="iconEdit===m.id" class="icon-edit-panel field">
        <b>编辑图标 · {{ iconEditName }}</b>
        <label>应用名字<input type="text" maxlength="20"
          :value="(recipe.iconStyles||{})[iconEdit]?.name || ''"
          placeholder="留空用默认名" @change="setIconName(iconEdit,$event.target.value)"></label>
        <label>上传自己的图标<input type="file" accept="image/*" @change="uploadIcon"></label>
        <div class="chip-row" role="group" aria-label="图标形状">
          <span class="muted">形状</span>
          <button type="button" v-for="sh in [{id:'circle',n:'圆形'},{id:'squircle',n:'圆角方'},{id:'rounded',n:'圆角'},{id:'square',n:'方形'}]"
            :key="sh.id" class="chip-btn2"
            :class="{sel:(recipe.iconStyles||{})[iconEdit]?.shape===sh.id}"
            @click="setIconShape(iconEdit,sh.id)">{{ sh.n }}</button>
        </div>
        <label>图标底色<input type="color"
          :value="(recipe.iconStyles||{})[iconEdit]?.color || '#8b6fe8'"
          @input="setIconColor(iconEdit,'color',$event.target.value)"></label>
        <label>图标线条色<input type="color"
          :value="(recipe.iconStyles||{})[iconEdit]?.ink || '#ffffff'"
          @input="setIconColor(iconEdit,'ink',$event.target.value)"></label>
        <div class="chip-row">
          <button type="button" class="chip-btn2" @click="restoreIcon(iconEdit)">单独恢复默认</button>
          <button type="button" class="chip-btn2" @click="iconEdit=null">完成</button>
        </div>
        <p class="muted">批量风格:把形状/底色一次应用到全部应用,单个还能再单独改或恢复。</p>
        <div class="chip-row">
          <select v-model="batchShape" aria-label="批量形状">
            <option value="circle">圆形</option><option value="squircle">圆角方</option>
            <option value="rounded">圆角</option><option value="square">方形</option></select>
          <input type="color" v-model="batchColor" aria-label="批量底色" style="width:56px">
          <button type="button" class="chip-btn2"
            @click="batchIcon({shape:batchShape,color:batchColor})">批量应用风格</button>
        </div>
      </div>
      </div>
      <div class="chip-row" v-if="pagedModules.pages>1">
        <button type="button" class="chip-btn2" :disabled="modulePage<=0" @click="modulePage--">上一页</button>
        <span class="muted">功能 {{ pagedModules.page+1 }}/{{ pagedModules.pages }} 页 · 共 {{ pagedModules.total }} 个</span>
        <button type="button" class="chip-btn2" :disabled="modulePage>=pagedModules.pages-1" @click="modulePage++">下一页</button>
      </div>
      <p v-if="resolved.autoAdded.length" class="muted">已自动补齐依赖:{{ resolved.autoAdded.join('、') }}</p>

      <h2 id="part-2" tabindex="-1" class="section"><span v-html="icon('star',20)"></span>细粒度子功能</h2>
      <p class="muted">不用整个 App 全要:聊天表情、引用、世界书、一起听都能单独选。依赖会自动补齐并说明。</p>
      <div v-for="f in pagedFeatures.items" :key="f.id" class="card">
        <div class="mod-card"><div class="mod-main">
          <div class="mod-name">{{ f.name }}
            <span v-if="f.cost!=='free'" class="badge">可用 API · 默认不烧</span></div>
          <div class="mod-desc">{{ f.desc }}</div>
        </div>
        <span class="switch-wrap">
          <button type="button" class="switch" :class="{on:(recipe.features||[]).includes(f.id)}" role="switch"
            :aria-checked="(recipe.features||[]).includes(f.id)" :aria-label="f.name"
            @click="toggleFeature(f.id)"></button>
          <span class="switch-state" :class="{on:(recipe.features||[]).includes(f.id)}">{{ (recipe.features||[]).includes(f.id) ? '已选' : '未选' }}</span>
        </span></div>
      </div>
      <div class="chip-row" v-if="pagedFeatures.pages>1">
        <button type="button" class="chip-btn2" :disabled="featurePage<=0" @click="featurePage--">上一页</button>
        <span class="muted">子功能 {{ pagedFeatures.page+1 }}/{{ pagedFeatures.pages }} 页 · 共 {{ pagedFeatures.total }} 个</span>
        <button type="button" class="chip-btn2" :disabled="featurePage>=pagedFeatures.pages-1" @click="featurePage++">下一页</button>
      </div>

      <h2 id="part-3" tabindex="-1" class="section"><span v-html="icon('gear',20)"></span>成品设置 · 显示哪些</h2>
      <p class="muted">根据你选的功能自动组装。关掉的设置在成品里不出现,用合理默认值,功能照常。🔒 是系统/安全设置,始终显示。</p>
      <div v-for="sd in pagedSettings.items" :key="sd.id" class="card">
        <div class="mod-card"><div class="mod-main">
          <div class="mod-name">{{ sd.label }} <span class="muted">{{ sd.group }}</span>
            <span v-if="sd.required" class="badge lock">🔒 始终显示</span></div>
          <div class="mod-desc">{{ sd.help || ('默认:' + sd.default) }}</div>
        </div>
        <span class="switch-wrap">
          <button type="button" class="switch" :class="{on:sd.visible, locked:sd.required}" role="switch"
            :aria-checked="sd.visible" :aria-label="sd.label"
            @click="toggleSettingVisible(sd.id, sd.required)"></button>
          <span class="switch-state" :class="{on:sd.visible}">{{ sd.required ? '已锁定' : sd.visible ? '显示' : '隐藏' }}</span>
        </span></div>
      </div>
      <div class="chip-row" v-if="pagedSettings.pages>1">
        <button type="button" class="chip-btn2" :disabled="settingPage<=0" @click="settingPage--">上一页</button>
        <span class="muted">设置 {{ pagedSettings.page+1 }}/{{ pagedSettings.pages }} 页 · 共 {{ pagedSettings.total }} 项</span>
        <button type="button" class="chip-btn2" :disabled="settingPage>=pagedSettings.pages-1" @click="settingPage++">下一页</button>
      </div>

      <h2 id="part-4" tabindex="-1" class="section"><span v-html="icon('star',20)"></span>桌面分页与密度</h2>
      <p class="muted">单页滚动连续展示；多页左右滑动；分类页按名称切换，也可横滑。默认密度适用于所有未单独设置的分页，组件和 App 一起参与布局；大积木按实际占列自动续页，不会挤丢。窄屏优先缩小图标和横向间距。</p>
      <div class="chip-row" role="group" aria-label="分页模式">
        <button type="button" v-for="d in [{id:'scroll',n:'单页滚动'},{id:'swipe',n:'多页滑动'},{id:'category',n:'分类分页'}]"
          :key="d.id" class="chip-btn2" :class="{sel:recipe.desktop.mode===d.id}" :aria-pressed="recipe.desktop.mode===d.id"
          @click="recipe.desktop.mode=d.id">{{ d.n }}</button>
      </div>
      <div class="selection-status" role="status"><span>当前默认密度</span><strong>{{ densityStatusName }} ✓</strong></div>
      <div class="chip-row desk-density-presets" role="group" aria-label="桌面密度预设">
        <button type="button" v-for="d in [{id:'comfy',n:'舒适·桌面每页5'},{id:'compact',n:'紧凑'},{id:'standard',n:'标准'},{id:'roomy',n:'宽松'}]"
          :key="d.id" class="chip-btn2" :class="{sel:densityStatus===d.id}" :data-density-preset="d.id" :aria-pressed="densityStatus===d.id"
          @click="applyDeskPreset(d.id)">{{ d.n }}<span v-if="densityStatus===d.id" aria-hidden="true"> ✓</span></button>
        <button type="button" class="chip-btn2" :class="{sel:densityStatus==='custom'}" data-density-preset="custom" :aria-pressed="densityStatus==='custom'" @click="deskCustom">自定义<span v-if="densityStatus==='custom'" aria-hidden="true"> ✓</span></button>
      </div>
      <div class="card field">
        <label>每页数量 {{ recipe.desktop.perPage }}<input aria-label="默认每页数量" type="range" min="1" max="60" step="1"
          v-model.number="recipe.desktop.perPage" @input="deskPerPage"></label>
        <label>列数 {{ recipe.desktop.cols }}<input aria-label="默认列数" type="range" min="1" max="8" step="1"
          v-model.number="recipe.desktop.cols" @input="deskGrid"></label>
        <label>行数 {{ recipe.desktop.rows }}<input aria-label="默认行数" type="range" min="1" max="10" step="1"
          v-model.number="recipe.desktop.rows" @input="deskGrid"></label>
        <label>图标大小 {{ recipe.desktop.iconSize }}px<input aria-label="默认图标大小" type="range" min="36" max="96" step="2"
          v-model.number="recipe.desktop.iconSize" @input="deskCustom"></label>
        <label>图标间距 {{ recipe.desktop.gap }}px<input aria-label="默认图标间距" type="range" min="0" max="40" step="1"
          v-model.number="recipe.desktop.gap" @input="deskCustom"></label>
        <label>页面留白 {{ recipe.desktop.padding }}px<input aria-label="默认页面留白" type="range" min="0" max="48" step="2"
          v-model.number="recipe.desktop.padding" @input="deskCustom"></label>
        <label>App 内部页密度(独立于桌面)<select v-model="recipe.desktop.internalDensity">
          <option value="compact">紧凑</option><option value="standard">标准</option>
          <option value="roomy">宽松</option></select></label>
      </div>
      <div class="card field desk-plan" aria-label="实际分页计划">
        <b>{{ recipe.desktop.mode==='scroll' ? '单页滚动分区' : '实际成品分页' }} · {{ plannedPages.length }} {{ recipe.desktop.mode==='scroll'?'区':'页' }}</b>
        <p class="muted">此列表由预览与导出共用的布局逻辑计算，不是示意图。自动页和续页可一键固定后逐页编辑。</p>
        <div class="desk-plan-line" v-for="(p,i) in plannedPages" :key="p.id+'-'+i">
          <span><b>{{ i+1 }}. {{ p.name }}</b><small class="muted"> · {{ p.automatic?'自动':p.continuation?'续页':'手动' }} · {{ p.grid.rows }}×{{ p.grid.cols }} · {{ p.items.length }} 项</small></span>
          <span class="muted desk-plan-items">{{ p.items.map(x=>x.name).join('、')||'空白页' }}</span>
        </div>
        <button type="button" class="big-btn ghost" @click="pinPages">固定当前分页（可编辑排序）</button>
      </div>
      <div v-for="(pg,idx) in recipe.desktop.pages" :key="pg.id" class="card field desk-page-editor">
        <div class="desk-page-heading">
          <label>第 {{ idx+1 }} 页名称<input type="text" :value="pg.name" maxlength="40" aria-label="分页名字"
            @change="renameDeskPage(pg.id,$event.target.value);$event.target.value=pg.name"></label>
          <div class="chip-row">
            <button type="button" class="mini-btn" :disabled="idx===0" @click="moveDeskPage(pg.id,-1)">前移</button>
            <button type="button" class="mini-btn" :disabled="idx===recipe.desktop.pages.length-1" @click="moveDeskPage(pg.id,1)">后移</button>
            <button type="button" class="mini-btn" @click="removeDeskPage(pg.id)">删页</button>
            <button type="button" class="mini-btn" @click="pageEditId=pageEditId===pg.id?'':pg.id">{{ pageEditId===pg.id?'收起':'配置本页' }}</button>
          </div>
        </div>
        <p class="muted">{{ pageMembers(pg).length }} 项 · {{ pg.grid?'独立密度':'跟随默认密度' }}</p>
        <div v-if="pageEditId===pg.id">
          <label class="desk-check"><input type="checkbox" :checked="!!pg.grid" @change="setPageGrid(pg,$event.target.checked)"> 单独设置本页网格</label>
          <div v-if="pg.grid" class="desk-grid-controls">
            <div class="chip-row" role="group" aria-label="本页密度预设">
              <button type="button" class="chip-btn2" v-for="d in [{id:'comfy',n:'舒适'},{id:'compact',n:'紧凑'},{id:'standard',n:'标准'},{id:'roomy',n:'宽松'}]" :key="d.id" @click="pagePreset(pg,d.id)">{{ d.n }}</button>
            </div>
            <label v-for="f in GRID_FIELDS" :key="f.key">{{ f.label }} · {{ pageGrid(pg)[f.key] }}
              <input type="range" :aria-label="pg.name+' '+f.label" :min="f.min" :max="f.max" step="1" :value="pageGrid(pg)[f.key]" @input="updatePageGrid(pg,f.key,Number($event.target.value))"></label>
          </div>
          <p class="muted">本页项目（组件优先于 App；同类内可排序）：</p>
          <div v-for="it in [...(pg.componentIds||[]).map(id=>deskEntries.find(x=>x.kind==='component'&&x.id===id)),...pg.moduleIds.map(id=>deskEntries.find(x=>x.kind==='app'&&x.id===id))].filter(Boolean)" :key="it.kind+it.id" class="layout-row">
            <span>{{ it.name }}</span><div class="row-btns">
            <button class="mini-btn" type="button" @click="movePageItem(pg,it,-1)">↑</button>
            <button class="mini-btn" type="button" @click="movePageItem(pg,it,1)">↓</button>
            <button class="mini-btn" type="button" @click="assignToPage(it,'')">移回自动</button></div>
          </div>
        </div>
      </div>
      <div class="card field">
        <label>新分页名字<input type="text" v-model="newPageName" maxlength="40" placeholder="比如:常用 / 娱乐 / 工具"></label>
        <button type="button" class="big-btn ghost" @click="addDeskPage">+ 加一页</button>
        <p class="muted">将 App、自定义页、桌面组件及设置移动到指定页。删除分页只改变归属，不删除项目或数据。</p>
        <div v-for="it in deskEntries" :key="it.kind+':'+it.id" class="layout-row desk-assignment">
          <span>{{ it.name }}<small class="muted"> · {{ it.kind==='component'?'组件':'App' }}</small></span>
          <select :value="pageOfItem(it)" @change="assignToPage(it,$event.target.value)" :aria-label="'移动 '+it.name+' 到分页'">
            <option value="">自动分页</option>
            <option v-for="pg in recipe.desktop.pages" :key="pg.id" :value="pg.id">{{ pg.name }}</option>
          </select>
        </div>
      </div>
      <p v-for="d in resolved.degraded" :key="d" class="muted">{{ d }}</p>

      <h2 id="part-5" tabindex="-1" class="section"><span v-html="icon('star',20)"></span>桌面组件</h2>
      <div v-for="c in recipe.components" :key="c.id" class="card custom-item">
        <span><b>{{ (COMPONENTS.find(x=>x.id===c.componentId)||{}).name || c.componentId }}</b>
          <span class="muted">{{ c.text || '' }}</span></span>
        <span class="row-btns">
          <button type="button" class="mini-btn" @click="moveWidget(c.id,-1)">前移</button>
          <button type="button" class="mini-btn" @click="moveWidget(c.id,1)">后移</button>
          <select v-model="c.size" aria-label="组件尺寸"><option value="S">小</option>
            <option value="M">中</option><option value="L">大</option><option value="XL">整行</option></select>
          <button type="button" class="mini-btn" @click="removeWidget(c.id)">删除</button></span>
      </div>
      <div class="card field">
        <label>文字组件内容<input type="text" v-model="widgetText" maxlength="80"
          placeholder="比如:把想象装进口袋"></label>
        <div class="chip-row">
          <button type="button" v-for="c in COMPONENTS" :key="c.id" class="chip-btn2"
            @click="addWidget(c.id)">+ {{ c.name }}</button>
        </div>
      </div>
      <h2 id="part-6" tabindex="-1" class="section"><span v-html="icon('star',20)"></span>自定义页</h2>
      <div v-for="c in recipe.customApps" :key="c.id" class="card custom-item">
        <span><b>{{ c.name }}</b> <span class="muted">{{ {note:'便签页',list:'清单页',counter:'计数器',link:'链接页'}[c.kind] }}</span></span>
        <button type="button" class="mini-btn" @click="removeCustom(c.id)">删除</button>
      </div>
      <div class="card field">
        <label>页名<input type="text" v-model="customForm.name" maxlength="20" placeholder="比如:我的清单"></label>
        <label>类型<select v-model="customForm.kind">
          <option value="note">便签页</option><option value="list">清单页(一行一项)</option>
          <option value="counter">计数器</option><option value="link">链接页</option></select></label>
        <label>内容<textarea v-model="customForm.body" rows="3"
          :placeholder="customForm.kind==='list' ? '一行写一项' : customForm.kind==='link' ? 'https://…' : '写点什么…'"></textarea></label>
        <button type="button" class="big-btn ghost" @click="addCustom">加入桌面</button>
      </div>
    </section>

    <section v-if="tab==='theme'">
      <h2 class="section"><span v-html="icon('palette',20)"></span>App 内页风格</h2>
      <div class="looks" role="group" aria-label="成品应用内页风格">
        <button type="button" v-for="opt in [['illustrated','主题插画'],['paper','纸感手帐'],['quiet','留白极简']]" :key="opt[0]"
          :aria-pressed="(recipe.appStyle||'illustrated')===opt[0]" :data-look="opt[0]" @click="recipe.appStyle=opt[0]">
          <span class="look-cover"><i></i><i></i><img v-if="opt[0]==='illustrated'&&artOf(recipe.theme)" :src="artOf(recipe.theme)" alt=""></span>{{opt[1]}}
        </button>
      </div>
      <p class="muted">独立于桌面主题。到预览里选「直达应用」试试效果。</p>
      <h2 class="section"><span v-html="icon('sparkle',20)"></span>灵感库</h2>
      <p class="muted">选一套配色，在「预览」里试用。可随时撤销。</p>
      <div class="chip-row">
        <button type="button" class="chip-btn2" :class="{sel:moodFilter==='全部'}" @click="moodFilter='全部'">全部感觉</button>
        <button type="button" v-for="m in MOODS" :key="m" class="chip-btn2"
          :class="{sel:moodFilter===m}" @click="moodFilter=m">{{ m }}</button>
      </div>
      <div class="insp-grid">
        <button type="button" v-for="st in shownInspirations" :key="st.id" class="insp-card"
          @click="pickInspiration(st.id)">
          <span class="mini-phone" :style="{background:inspPreview(st.id).bg}">
            <span class="mini-clock" :style="{color:inspPreview(st.id).text}">9:41</span>
            <span class="mini-row"><i v-for="n in 4" :key="n" v-html="icon(['chat','heart','music','image'][n-1],15)"
              :style="{background:inspPreview(st.id).tile,borderRadius:inspPreview(st.id).radius}"></i></span>
            <span class="mini-bubble" :style="{background:inspPreview(st.id).bubble,color:inspPreview(st.id).text}">你好呀</span>
            <span class="mini-cta" :style="{background:inspPreview(st.id).accent}">开始聊天</span>
          </span>
          <span class="insp-name">{{ st.name }}<small>{{ st.mood }}</small></span>
          <span class="insp-desc">{{ st.desc }}</span>
        </button>
      </div>
      <div class="card">
        <b>没想法?让它帮你搭</b>
        <p class="muted">一键随机是智能搭配(配色布局互相照应,不是乱拼)。喜欢某个元素就先锁定,再换一组,锁住的不会变。</p>
        <div class="chip-row">
          <button type="button" v-for="l in LOCKABLE" :key="l.id" class="chip-btn2 lock-chip"
            :class="{sel:locks.includes(l.id)}" @click="toggleLock(l.id)">
            {{ locks.includes(l.id) ? '🔒' : '🔓' }} {{ l.name }}</button>
        </div>
        <button type="button" class="big-btn" @click="randomCompose">✨ 一键智能搭配</button>
        <button type="button" class="big-btn ghost" @click="shuffleGroup">换一组设计(4 张挑)</button>
        <div v-if="candidates.length" class="insp-grid">
          <button type="button" v-for="(c,i) in candidates" :key="i" class="insp-card"
            @click="pickCandidate(c)">
            <span class="mini-phone" :style="{background:previewOf(c.recipe).bg}">
              <span class="mini-clock" :style="{color:previewOf(c.recipe).text}">9:41</span>
              <span class="mini-row"><i v-for="n in 4" :key="n" v-html="icon(['chat','heart','music','image'][n-1],15)"
                :style="{background:previewOf(c.recipe).tile,borderRadius:previewOf(c.recipe).radius}"></i></span>
              <span class="mini-bubble" :style="{background:previewOf(c.recipe).bubble,color:previewOf(c.recipe).text}">你好呀</span>
              <span class="mini-cta" :style="{background:previewOf(c.recipe).accent}">开始聊天</span>
            </span>
            <span class="insp-name">{{ c.style.name }}<small>{{ c.style.mood }}</small></span>
            <span class="insp-desc">{{ c.summary }}</span>
          </button>
        </div>
        <div class="field">
          <label>说说想要的感觉(本地理解,不用 API Key)</label>
          <input type="text" v-model="feeling" maxlength="60"
            placeholder="比如:粉粉的、可爱一点 / 深色酷一点 / 像森林一样安静">
        </div>
        <button type="button" class="big-btn ghost" @click="feelingCompose">按这个感觉搭配</button>
        <label class="file small">传一张参考图,照着它的颜色搭(本地取色,不上传)
          <input type="file" accept="image/*" @change="uploadReference"></label>
        <p class="muted">以后还能接 AI:用一句话或参考图生成完整设计配方,预览确认后才应用;现在本地搭配已经够用,没有 Key 也能玩。</p>
      </div>

      <h2 class="section"><span v-html="icon('palette',20)"></span>官方预设 · 五套主题</h2>
      <div class="theme-grid">
        <button type="button" v-for="t in THEMES" :key="t.id" class="theme-card"
          :class="{sel:recipe.theme.id===t.id}" @click="pickTheme2(t.id)">
          <img :src="artOf(t)" :alt="t.name+'主题插画'">
          <div class="t-main">
            <div class="t-name">{{ t.name }}<span class="check" v-html="icon('check',19)"></span></div>
            <div class="t-tag">{{ t.tagline }}</div>
            <div class="dots"><i :style="{background:t.bg}"></i><i :style="{background:t.surface}"></i>
              <i :style="{background:t.accent}"></i><i :style="{background:t.tile}"></i></div>
          </div>
        </button>
      </div>
      <details v-if="advanced" class="fold" open>
      <summary>高级 · 自己配色 <button type="button" class="mini-btn" @click.prevent="resetGroup('palette')">恢复默认</button></summary>
      <h2 class="section"><span v-html="icon('palette',20)"></span>自己配色</h2>
      <div class="color-grid">
        <div class="color-item" v-for="f in [['bg','背景'],['surface','卡片'],['text','文字'],['muted','次要文字'],['accent','强调色/按钮'],['onAccent','按钮文字']]" :key="f[0]">
          <label>{{ f[1] }}</label>
          <div class="row"><input type="color" v-model="recipe.design.palette[f[0]]"><code>{{ recipe.design.palette[f[0]] }}</code></div>
        </div>
      </div>
      <div class="field"><label>卡片圆角 {{ recipe.design.card.radius }}px</label>
        <input type="range" min="0" max="32" v-model.number="recipe.design.card.radius"></div>
      <div class="card">
        <div class="contrast-line"><span>正文 / 背景</span>
          <span class="ratio" :class="ratios.textOnBg>=4.5?'ok':'bad'">{{ ratios.textOnBg.toFixed(2) }}:1</span></div>
        <div class="contrast-line"><span>次要文字 / 背景</span>
          <span class="ratio" :class="ratios.mutedOnBg>=4.5?'ok':'bad'">{{ ratios.mutedOnBg.toFixed(2) }}:1</span></div>
        <div class="contrast-line"><span>按钮文字 / 按钮</span>
          <span class="ratio" :class="ratios.onAccent>=4.5?'ok':'bad'">{{ ratios.onAccent.toFixed(2) }}:1</span></div>
        <p class="muted">对比度默认已自动配好达标(≥4.5:1),不用你调;你随便换颜色,预览和导出都会自动把文字色推到达标。</p>
        <button type="button" class="big-btn ghost" @click="fixColors">重新自动配好对比度</button>
      </div>

      </details>
      <h2 class="section"><span v-html="icon('palette',20)"></span>布局模板 · 看图选</h2>
      <div class="theme-grid">
        <button type="button" v-for="l in LAYOUTS" :key="l.id" class="theme-card layout-card"
          :class="{sel:recipe.layoutTemplate===l.id}" @click="pickLayout(l.id)">
          <div class="layout-wire" :data-structure="l.structure"><i></i><i></i><i></i><i></i><i></i><i></i></div>
          <div class="t-main"><div class="t-name">{{ l.name }}</div>
          <div class="t-tag">{{ l.desc }}</div></div>
        </button>
      </div>

      <details v-if="advanced" class="fold">
      <summary>高级 · 独立设计维度 <button type="button" class="mini-btn" @click.prevent="resetGroup('dims')">恢复默认</button></summary>
      <h2 class="section"><span v-html="icon('palette',20)"></span>独立设计维度</h2>
      <div class="card field dim-grid">
        <label>图标形状<select v-model="recipe.design.iconography.shape">
          <option value="theme">跟随主题</option><option value="circle">圆形</option>
          <option value="squircle">圆润方</option><option value="rounded">圆角方</option>
          <option value="square">方角</option></select></label>
        <label>展示字体<select v-model="recipe.design.typography.display">
          <option value="theme">跟随主题</option><option value="system">系统黑体</option>
          <option value="serif">衬线</option><option value="mono">等宽</option>
          <option value="rounded">圆体</option><option value="custom">自传字体</option></select></label>
        <label>导航栏<select v-model="recipe.design.navigation.style">
          <option value="dock">Dock</option><option value="floating">悬浮</option>
          <option value="bar">底栏</option><option value="none">不要导航</option></select></label>
        <label>卡片阴影<select v-model="recipe.design.card.shadow">
          <option value="soft">柔和</option><option value="none">无阴影</option>
          <option value="hard">硬阴影</option></select></label>
        <label>卡片描边<select v-model="recipe.design.card.border">
          <option value="hairline">细线</option><option value="none">无描边</option>
          <option value="bold">粗描边</option></select></label>
        <label>气泡尾巴<select v-model="recipe.design.bubble.tail">
          <option value="soft">圆润</option><option value="sharp">尖角</option>
          <option value="none">无尾巴</option></select></label>
        <label>装饰<select v-model="recipe.design.decor.kind">
          <option value="theme">跟随主题</option><option value="none">无装饰</option>
          <option value="cherry">樱桃格纹</option><option value="moonlight">月夜星轨</option>
          <option value="matcha">抹茶波浪</option><option value="pixel">像素描金</option>
          <option value="mist">雾蓝细线</option></select></label>
        <label>动效<select v-model="recipe.design.motion.level">
          <option value="gentle">轻柔</option><option value="lively">活泼</option>
          <option value="none">关闭动效</option></select></label>
        <label>图标大小 {{ recipe.design.iconography.size }}px
          <input type="range" min="44" max="84" v-model.number="recipe.design.iconography.size"></label>
        <label>气泡圆角 {{ recipe.design.bubble.radius }}px
          <input type="range" min="4" max="28" v-model.number="recipe.design.bubble.radius"></label>
        <label>桌面间距 {{ recipe.design.spacing.gap }}px
          <input type="range" min="4" max="32" v-model.number="recipe.design.spacing.gap"></label>
        <label>页面边距 {{ recipe.design.spacing.padding }}px
          <input type="range" min="6" max="32" v-model.number="recipe.design.spacing.padding"></label>
        <label>装饰强度 {{ Math.round(recipe.design.decor.intensity*100) }}%
          <input type="range" min="0" max="1" step="0.1" v-model.number="recipe.design.decor.intensity"></label>
        <label>字号缩放 {{ recipe.design.typography.scale }}
          <input type="range" min="0.8" max="1.4" step="0.05" v-model.number="recipe.design.typography.scale"></label>
        <label class="check-line"><input type="checkbox" v-model="recipe.design.navigation.labels">导航显示文字</label>
        <label class="check-line"><input type="checkbox" v-model="recipe.design.lockscreen.enabled">启用主题开场锁屏（轻点解锁；已设置 PIN 时优先密码锁）</label>
        <label v-if="recipe.design.lockscreen.enabled || recipe.modules.includes('lockscreen-pin')">锁屏风格<select v-model="recipe.design.lockscreen.style"><option value="art">主题插画</option><option value="minimal">极简留白</option><option value="clock">大字时钟</option></select></label><p class="muted">动效随五主题和自定义壁纸变化，关闭动效或安全模式时自动停用。</p>
      </div>

      </details>
      <details v-if="advanced" class="fold">
      <summary>高级 · 我的素材 <button type="button" class="mini-btn" @click.prevent="resetGroup('assets')">清空素材</button></summary>
      <h2 class="section"><span v-html="icon('image',20)"></span>我的素材</h2>
      <div class="card field">
        <label class="file small">上传壁纸图片<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" @change="uploadWallpaper"></label>
        <label class="file small">上传字体(woff2/ttf)<input type="file" accept=".woff2,.woff,.ttf,.otf" @change="uploadFont"></label>
        <label>给哪个应用换图标<select v-model="iconTarget">
          <option v-for="m in available.filter(x=>x.runtime)" :key="m.id" :value="m.id">{{ m.name }}</option>
          <option v-for="c in recipe.customApps" :key="c.id" :value="'custom-'+c.id">{{ c.name }}</option>
        </select></label>
        <label class="file small">上传图标图片<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" @change="uploadIcon"></label>
        <div v-for="a in recipe.assets" :key="a.id" class="custom-item asset-row">
          <span><b>{{ a.name }}</b> <span class="muted">{{ a.kind==='image'?'图片':'字体' }}</span></span>
          <button type="button" class="mini-btn" @click="removeAsset(a.id)">移除</button>
        </div>
        <p class="muted">素材只进你自己的配方与成品,有体积上限;请只用自己有权使用的图片与字体。</p>
      </div>

      </details>
      <details v-if="advanced" class="fold">
      <summary>高级 · 主题混搭与另存</summary>
      <h2 class="section"><span v-html="icon('sparkle',20)"></span>主题混搭与另存</h2>
      <div class="card field">
        <label>从哪套主题抽维度<select v-model="mixFrom">
          <option v-for="t in THEMES" :key="t.id" :value="t.id">{{ t.name }}</option></select></label>
        <div class="chip-row">
          <label v-for="d in [['palette','配色'],['typography','字体'],['iconography','图标'],['card','卡片'],['bubble','气泡'],['decor','装饰'],['wallpaper','壁纸']]"
            :key="d[0]" class="chip-check"><input type="checkbox" :value="d[0]" v-model="mixDims">{{ d[1] }}</label>
        </div>
        <button type="button" class="big-btn ghost" @click="doMix">混搭到当前设计</button>
        <label>我的主题名<input type="text" v-model="themeName" maxlength="40" placeholder="比如:樱桃月夜混搭"></label>
        <button type="button" class="big-btn ghost" @click="saveThemeLocal">另存为我的主题</button>
        <button type="button" class="big-btn ghost" @click="exportTheme">导出主题配方</button>
        <label class="file small">导入主题配方<input type="file" accept=".json,application/json" @change="importTheme"></label>
        <div v-for="t in savedThemes" :key="t.name" class="custom-item asset-row">
          <span><b>{{ t.name }}</b></span>
          <button type="button" class="mini-btn" @click="applySavedTheme(t.json)">套用</button>
        </div>
      </div>
      </details>
      <p v-if="!advanced" class="muted">想要精细调整?打开顶部「高级模式」,配色、维度、素材、混搭都在折叠组里,每组可恢复默认,随时可撤销。</p>
      <button type="button" class="big-btn ghost" @click="undo">撤销一步</button>
    </section>

    <section v-if="tab==='preview'">
      <div class="preview-bar"><h2 class="section">实时预览</h2><select aria-label="直达应用" @change="openPreview"><option value="" disabled selected>直达应用</option><option value="home">返回桌面</option><option v-for="app in previewTargets" :key="app.id" :value="app.id">{{app.name}}</option></select></div>
      <p class="muted">点图标试用，左右滑动切页。预览数据不会带入成品。</p>
      <div class="phone-frame"><iframe :srcdoc="previewHtml" title="小手机预览"></iframe></div>
    </section>

    <section v-if="tab==='export'">
      <h2 class="section"><span v-html="icon('download',20)"></span>导出与分享</h2>
      <p v-for="i in issues" :key="i.code+i.message" :class="i.level">{{ i.message }}</p>
      <div class="export-group">
        <h3>① 成品小手机</h3>
        <p class="muted">导出的就是能直接用的小手机:单文件、离线运行,不依赖掌间造物。每次导出都有独立存档。换新版前，请先在旧成品设置里备份，再到新成品里恢复。</p>
        <button type="button" class="big-btn" @click="exportHtml"><span v-html="icon('download',21)"></span>导出小手机 HTML</button>
        <button type="button" class="big-btn gold" @click="shareHtml"><span v-html="icon('share',21)"></span>分享小手机给朋友</button>
        <p class="muted">APK 内保存到 Download/PocketForge-掌间造物/;HTML 版走浏览器下载。成品出问题时在地址后加 #rescue 打开救急页。</p>
      </div>
      <div class="export-group">
        <h3>② 以后还能改 · 成品再编辑</h3>
        <p class="muted">你导出的 HTML 成品里内嵌了创作配方:以后把那个 HTML 导回这里,就能接着编辑再导出,不用另存文件。配方只记功能、样子和布局,不含 API Key 和私人数据。</p>
        <button type="button" class="big-btn ghost" @click="exportRecipe">保存配方</button>
        <button type="button" class="big-btn ghost" @click="shareRecipe"><span v-html="icon('share',20)"></span>分享配方</button>
        <label class="file"><span v-html="icon('folder',20)"></span>导入自己的 HTML 成品 / 配方继续编辑
          <input type="file" accept=".html,.htm,.json,text/html,application/json" @change="importRecipe"></label>
        <p class="muted">也可以单独保存/分享配方文件给别人套用你的设计。导入前会先校验,坏文件整份拒绝不会写一半。</p>
      </div>
      <details class="fold"><summary>高级兼容 · 与独立项目小手机（p-ent-phone）互通</summary>
        <p class="muted">一般用不到。「小手机（p-ent-phone）」是安染另一个独立项目，不是掌间造物旧版。把自定义小页打包成兼容工坊包，在小手机（p-ent-phone）工坊导入； 兼容工坊包也可在上面②导入。生成版私人备份只能在生成的小手机内恢复。</p>
        <button type="button" class="big-btn ghost" @click="exportPentCustomPack">导出 p-ent 工坊包</button>
      </details>
      <div class="export-group">
        <h3>版本与更新</h3>
        <p class="muted">当前 {{VERSION}} · {{ updateType==='test'?'测试 APK（仅检测）':updateType==='release'?'正式 APK':'HTML 生成器' }}</p>
        <p class="muted" role="status">{{ updateText }}</p>
        <label class="check-row"><input type="checkbox" v-model="updateAuto"> 每天首次打开时检测正式发布版本</label>
        <button class="big-btn ghost" type="button" :disabled="updateBusy" @click="checkUpdates(true)">检查 GitHub 更新</button>
        <a v-if="updateLink && updateType!=='test'" class="big-btn ghost" :href="updateLink">下载对应正式版本</a>
        <a class="big-btn ghost" :href="RELEASE_PAGE">打开 GitHub 发布页</a>
        <p class="muted">检测只查询公开版本，不上传配方或数据。测试版不会自动下载/安装正式 APK。HTML 请另存新文件，先导出作品配方和成品私人备份，旧成品不会自动升级。</p>
        <h3>③ 其他</h3>
        <p class="muted">改错了可以退回一步;说明书和维护声明在下面,点开看。</p>
        <button type="button" class="big-btn ghost" @click="undo">撤销一步</button>
      </div>
      <div class="card"><h2 class="section">帮助与关于 · 关于项目维护</h2><p class="muted">掌间造物是个人兴趣驱动的免费、非商业实验性项目，现阶段以分享创造成果为主。</p><p class="muted">项目按现状提供，可能存在功能缺失、兼容性问题及 Bug。暂不提供专门的技术支持、问题反馈渠道或定期维护承诺，请根据自身需求自行决定是否使用，并注意备份重要数据。</p><p class="muted">后续更新随作者的兴趣、时间和精力而定。</p><p class="muted">希望大家享受自由创造的乐趣。</p></div>
      <details class="fold"><summary>📖 说明书 · 每个功能干什么</summary>
        <button type="button" class="big-btn ghost" @click="guideReplay">重看新手引导教程</button>
        <div v-for="sec in MANUAL_SECTIONS" :key="sec.title">
          <h3 class="section">{{ sec.title }}</h3>
          <p v-for="line in sec.lines" :key="line" class="muted">{{ line }}</p>
        </div>
        <h3 class="section">功能一览</h3>
        <p v-for="h in MODULE_HELP" :key="h.id" class="muted"><b>{{ h.name }}</b>:{{ h.what }}。{{ h.how }}</p>
        <h3 class="section">声明</h3>
        <p v-for="line in MAINTENANCE_NOTICE" :key="line" class="muted">{{ line }}</p>
      </details>
      <pre v-if="advanced">{{ JSON.stringify(recipe,null,2) }}</pre>
    </section>

    <div v-if="guideStep>=0" class="guide-mask" role="dialog" aria-modal="true" aria-label="新手引导">
      <div class="guide-card">
        <div class="guide-dots"><i v-for="(g,i) in GUIDE_STEPS" :key="g.title" :class="{on:i===guideStep}"></i></div>
        <h2>{{ GUIDE_STEPS[guideStep].title }}</h2>
        <p>{{ GUIDE_STEPS[guideStep].body }}</p>
        <div class="chip-row">
          <button type="button" class="chip-btn2" @click="guideSkip">跳过教程</button>
          <button type="button" class="big-btn guide-next" @click="guideNext">{{ guideStep===GUIDE_STEPS.length-1 ? '开始创造' : '下一步' }}</button>
        </div>
      </div>
    </div>
    <p v-if="msg" class="toast" role="status">{{ msg }}</p>
    <nav class="tabs">
      <button type="button" :class="{on:tab==='pick'}" @click="tab='pick'"><span v-html="icon('sparkle',22)"></span>选功能</button>
      <button type="button" :class="{on:tab==='theme'}" @click="tab='theme'"><span v-html="icon('palette',22)"></span>挑样子</button>
      <button type="button" :class="{on:tab==='preview'}" @click="tab='preview'"><span v-html="icon('image',22)"></span>预览</button>
      <button type="button" :class="{on:tab==='export'}" @click="tab='export'"><span v-html="icon('share',22)"></span>导出</button>
    </nav>
  </main>`,
}).mount('#app');
