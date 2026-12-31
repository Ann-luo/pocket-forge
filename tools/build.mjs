// 掌间造物 PocketForge · 阶段0 构建
// Vue 3 + TS 编辑器打包 + 生成器自身单 HTML（dist/generator.html）。
// 依赖来自本项目自己的 package.json / package-lock.json，不再借用兄弟目录的 node_modules。
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
mkdirSync(join(root, 'dist'), { recursive: true });
await build({
  entryPoints: [join(root, 'src/editor/main.ts')], bundle: true, minify: true,
  format: 'iife', target: 'es2019', outfile: join(root, 'dist/editor.js'),
  alias: { vue: join(root, 'node_modules/vue/dist/vue.esm-bundler.js') },
  define: { 'process.env.NODE_ENV': '"production"', __VUE_OPTIONS_API__: 'true',
    __VUE_PROD_DEVTOOLS__: 'false', __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false' },
});
// 核心库（供测试 import）
await build({
  entryPoints: ['src/pack.ts', 'src/validate.ts', 'src/resolve.ts', 'src/ai-diff.ts'].map((p) => join(root, p)),
  bundle: true, format: 'esm', target: 'es2020', outdir: join(root, 'dist/core'),
});
// 生成器单 HTML：内联 editor.js
const editorJs = readFileSync(join(root, 'dist/editor.js'), 'utf8')
  .replace(/<!--/g, '<\\!--').replace(/<(\/?script)/g, '<\\$1');
// 用函数式 replacer，避免 JS 里的 $& 等被当替换模式
const html = readFileSync(join(root, 'index.html'), 'utf8')
  .replace('<script src="dist/editor.js"></script>', () => '<script>' + editorJs + '</script>');
writeFileSync(join(root, 'dist/generator.html'), html);
console.log('BUILD_OK generator.html', Buffer.byteLength(html), 'bytes,', html.length, 'chars');
