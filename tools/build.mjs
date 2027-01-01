// 掌间造物 PocketForge 构建:Vue3+TS 编辑器打包 + 生成器自身单 HTML(dist/generator.html)
// 独立构建，依赖由当前项目的 package-lock.json 锁定。
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import {fileURLToPath} from 'node:url';
await import("./extensions.mjs");
const root=fileURLToPath(new URL('..',import.meta.url));
mkdirSync(root + 'dist', { recursive: true });
execFileSync(process.execPath, [root + 'tools/gen-art.mjs'], { stdio: 'inherit' });
await build({
  entryPoints: [root + 'src/editor/main.ts'], bundle: true, minify: true,
  format: 'iife', target: 'es2019', outfile: root + 'dist/editor.js',
  alias: { vue: root + 'node_modules/vue/dist/vue.esm-bundler.js' },
  define: { 'process.env.NODE_ENV': '"production"', __VUE_OPTIONS_API__: 'true',
    __VUE_PROD_DEVTOOLS__: 'false', __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false' },
});
// 核心库(供测试 import)
await build({
  entryPoints: ['extensions.generated','desktop','desktop-edit','skin','app-polish','transfer','pack','validate','resolve','ai-diff','features','themes','color','registry','meta','inspire','runtime','icons','art','types','help','compat'].map(n => root + 'src/' + n + '.ts'),
  bundle: false, format: 'esm', target: 'es2020', outdir: root + 'dist/core',
});
await build({entryPoints:readdirSync(root+'src/builtin').filter(f=>f.endsWith('.ts')).map(f=>root+'src/builtin/'+f),outdir:root+'dist/core/builtin',format:'esm',target:'es2020'});
// 核心库共享同一注册表实例(扩展注册跨模块生效):相对导入补 .js 后缀供 Node ESM
for (const f of readdirSync(root + 'dist/core')) {
  if (!f.endsWith('.js')) continue;
  const fp = root + 'dist/core/' + f;
  writeFileSync(fp, readFileSync(fp, 'utf8').replace(/from "(\.\/[^"]+?)"/g, 'from "$1.js"'));
}
await import('./verify.mjs');
// 生成器单 HTML:内联 editor.js
const editorJs = readFileSync(root + 'dist/editor.js', 'utf8')
  .replace(/<!--/g, '<\\!--').replace(/<(\/?script)/g, '<\\$1');
// 用函数式 replacer,避免 JS 里的 $& 等被当替换模式
const html = readFileSync(root + 'index.html', 'utf8')
  .replace('<!-- studio -->', () => '<style>'+readFileSync(root+'src/editor/studio.css','utf8')+'</style>')
  .replace('<script src="dist/editor.js"></script>', () => '<script>' + editorJs + '</script>');
writeFileSync(root + 'dist/generator.html', html);
console.log('BUILD_OK generator.html', html.length, 'bytes');
