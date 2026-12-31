// 把 assets/themes 的主题插画(复用小手机 V4 本体原创素材)内嵌为 data URI,
// 供编辑器主题卡与成品打包共用;成品只带所选主题一张,控制体积。
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('..', import.meta.url));
const dir = root + 'assets/themes/';
const entries = readdirSync(dir).sort().map(f => {
  const key = f.replace(/\.(webp|svg)$/, '');
  const mime = f.endsWith('.webp') ? 'image/webp' : 'image/svg+xml';
  const b64 = readFileSync(dir + f).toString('base64');
  return `  ${JSON.stringify(key)}: 'data:${mime};base64,${b64}',`;
});
writeFileSync(root + 'src/art.ts',
  '// 自动生成(tools/gen-art.mjs):主题插画 data URI,勿手改。\n' +
  '// 素材复用小手机 V4 本体 assets/*-art(同项目原创,CC BY-NC 4.0)。\n' +
  'export const THEME_ART: Record<string, string> = {\n' + entries.join('\n') + '\n};\n');
console.log('ART_OK', entries.length, 'images');
