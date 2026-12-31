import { createApp, ref, computed, watch } from 'vue';
import type { Recipe } from '../types';
import { REGISTRY } from '../registry';
import { validateRecipe } from '../validate';
import { resolveModules } from '../resolve';
import { packRecipe } from '../pack';

const THEMES = [
  { id:'cherry', name:'樱桃汽水', bg:'#fff6f0', surface:'#ffffff', text:'#40222a', muted:'#8a5a66', accent:'#d63a4e', onAccent:'#ffffff', radius:18 },
  { id:'moon', name:'月夜星尘', bg:'#10182e', surface:'#1b2745', text:'#eef2ff', muted:'#a9b6d8', accent:'#d9b45b', onAccent:'#231a05', radius:16 },
  { id:'matcha', name:'抹茶奶盖', bg:'#f4f8ec', surface:'#ffffff', text:'#2c3a22', muted:'#6d7f5c', accent:'#6f9e4f', onAccent:'#ffffff', radius:20 },
  { id:'pixel', name:'像素王宫', bg:'#241a33', surface:'#37294d', text:'#ffe9b8', muted:'#c9a86a', accent:'#b8860b', onAccent:'#1d1403', radius:4 },
  { id:'mist', name:'雾蓝海盐', bg:'#eef4f7', surface:'#ffffff', text:'#233845', muted:'#6b8594', accent:'#4a7d99', onAccent:'#ffffff', radius:14 },
];
const defaultRecipe = (): Recipe => ({
  schemaVersion: 1, name: '我的小手机',
  modules: REGISTRY.filter(m => m.available && m.defaultOn).map(m => m.id),
  theme: { ...THEMES[0] }, layout: [], options: {}, customApps: [],
});

createApp({
  setup() {
    const tab = ref<'pick'|'theme'|'preview'|'export'>('pick');
    const advanced = ref(false);
    const recipe = ref<Recipe>(defaultRecipe());
    const history = ref<string[]>([]);
    const msg = ref('');
    const available = REGISTRY.filter(m => m.available);
    const issues = computed(() => validateRecipe(recipe.value));
    const resolved = computed(() => resolveModules(recipe.value.modules));
    const previewHtml = computed(() => {
      try { return packRecipe(recipe.value); } catch (e) { return '<p>' + String(e) + '</p>'; }
    });
    watch(recipe, (v, old) => { if (old) history.value.push(JSON.stringify(old)); }, { deep: true });
    const undo = () => { const prev = history.value.pop(); if (prev) recipe.value = JSON.parse(prev); };
    const toggle = (id: string, on: boolean) => {
      recipe.value.modules = on
        ? [...new Set([...recipe.value.modules, id])]
        : recipe.value.modules.filter(m => m !== id);
    };
    function saveFile(name: string, mime: string, content: string) {
      const w = window as unknown as { PentNative?: { saveTextFile(t:string,n:string,m:string,c:string):boolean };
        __pentBridgeToken?: string };
      if (w.PentNative?.saveTextFile?.(w.__pentBridgeToken ?? '', name, mime, content)) {
        msg.value = '已保存到 Download/PocketForge/' + name; return;
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([content], { type: mime }));
      a.download = name; a.click(); msg.value = '已开始下载 ' + name;
    }
    const exportHtml = () => saveFile(recipe.value.name + '.html', 'text/html', packRecipe(recipe.value));
    const exportRecipe = () => saveFile(recipe.value.name + '-配方.json', 'application/json',
      JSON.stringify(recipe.value, null, 2));
    const importRecipe = (ev: Event) => {
      const f = (ev.target as HTMLInputElement).files?.[0]; if (!f) return;
      f.text().then(text => {
        const r = JSON.parse(text) as Recipe;
        const errs = validateRecipe(r).filter(i => i.level === 'error');
        if (errs.length) { msg.value = '配方有问题:' + errs.map(e => e.message).join(';'); return; }
        recipe.value = r; msg.value = '配方已导入,可继续编辑';
      }).catch(() => { msg.value = '配方文件读不了'; });
    };
    return { tab, advanced, recipe, msg, available, THEMES, issues, resolved, previewHtml,
      undo, toggle, exportHtml, exportRecipe, importRecipe };
  },
  template: `
  <main>
    <header><h1><svg width="34" height="34" viewBox="0 0 512 512" style="vertical-align:-8px"><rect x="156" y="72" width="200" height="368" rx="44" fill="#efeaff" stroke="#9a7fe0" stroke-width="20"/><path d="M256 168 L282 238 L352 256 L282 274 L256 344 L230 274 L160 256 L230 238 Z" fill="#8b6fe8"/><path d="M382 84 L392 116 L424 126 L392 136 L382 168 L372 136 L340 126 L372 116 Z" fill="#f2c14e"/><circle cx="128" cy="368" r="16" fill="#9a7fe0"/><rect x="222" y="392" width="68" height="14" rx="7" fill="#9a7fe0"/></svg> 掌间造物 <small>PocketForge · 测试版</small></h1>
      <label class="mode"><input type="checkbox" v-model="advanced"> 高级模式</label></header>
    <p class="muted">将想象装进口袋。自由创造 · 无需编程 · 无限可能。选功能、挑样子、预览满意就导出一个独立小手机文件。免费非商业(CC BY-NC 4.0)。</p>
    <section v-if="tab==='pick'">
      <label>小手机名字 <input v-model="recipe.name" maxlength="40"></label>
      <div v-for="m in available" :key="m.id" class="card">
        <label><input type="checkbox" :checked="recipe.modules.includes(m.id)"
          :disabled="!m.removable" @change="toggle(m.id, $event.target.checked)">
          {{ m.icon }} {{ m.name }}</label>
        <span v-if="m.cost!=='free'" class="badge">可用 API,默认不烧</span>
        <p v-if="advanced" class="muted">{{ m.layer }} · 需要 {{ m.requires.join(',') || '无' }} · {{ m.source }}</p>
      </div>
      <p v-if="resolved.autoAdded.length" class="muted">已自动补齐依赖:{{ resolved.autoAdded.join('、') }}</p>
      <p v-for="d in resolved.degraded" :key="d" class="muted">{{ d }}</p>
    </section>
    <section v-if="tab==='theme'">
      <div class="row"><button v-for="t in THEMES" :key="t.id" @click="recipe.theme={...t}">{{ t.name }}</button></div>
      <label>背景 <input type="color" v-model="recipe.theme.bg"></label>
      <label>文字 <input type="color" v-model="recipe.theme.text"></label>
      <label>强调色 <input type="color" v-model="recipe.theme.accent"></label>
      <label>圆角 <input type="range" min="0" max="32" v-model.number="recipe.theme.radius"></label>
    </section>
    <section v-if="tab==='preview'">
      <p class="muted">预览与导出用同一打包器,所见即所得。</p>
      <iframe :srcdoc="previewHtml" title="小手机预览"></iframe>
    </section>
    <section v-if="tab==='export'">
      <p v-for="i in issues" :key="i.code+i.message" :class="i.level">{{ i.message }}</p>
      <button class="big" @click="exportHtml">导出小手机 HTML(独立运行)</button>
      <button class="big" @click="exportRecipe">保存配方(可分享/再编辑)</button>
      <label class="big file">导入配方 <input type="file" accept=".json,application/json" @change="importRecipe"></label>
      <button class="big" @click="undo">撤销一步</button>
      <p class="muted">配方不含 API Key 与私人数据;成品离线可用,救急页在地址后加 #rescue。</p>
      <pre v-if="advanced">{{ JSON.stringify(recipe,null,2) }}</pre>
    </section>
    <p v-if="msg" class="toast">{{ msg }}</p>
    <nav>
      <button :class="{on:tab==='pick'}" @click="tab='pick'">选功能</button>
      <button :class="{on:tab==='theme'}" @click="tab='theme'">挑样子</button>
      <button :class="{on:tab==='preview'}" @click="tab='preview'">预览</button>
      <button :class="{on:tab==='export'}" @click="tab='export'">导出</button>
    </nav>
  </main>`,
}).mount('#app');
