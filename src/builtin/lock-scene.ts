// Both the decorative startup screen and PIN overlay use the same scene.
// The motion is CSS-only, compositor-friendly and respects the recipe and OS.
import {esc} from '../registry.js';
export function lockScene(theme:string,name:string,style:string){
 return `<div class="pf-lock-backdrop" aria-hidden="true"><div class="pf-lock-art"></div><i class="pf-lock-motif one"></i><i class="pf-lock-motif two"></i><i class="pf-lock-motif three"></i></div>
 <div class="pf-lock-heading" data-lock-style="${esc(style)}"><div class="pf-lock-brand">POCKETFORGE · ${esc(theme)}</div><div class="lock-time" data-widget-clock>--:--</div><div class="pf-lock-date" data-widget-date></div><div class="pf-lock-name">${esc(name)}</div></div>`;
}
export const LOCK_SCENE_CSS=String.raw`
[data-pf-lock]{isolation:isolate;overflow:auto;padding:max(18px,env(safe-area-inset-top)) 24px max(20px,env(safe-area-inset-bottom))!important;gap:13px!important}
[data-pf-lock]>*:not(.pf-lock-backdrop){position:relative;z-index:1;flex:none}
.pf-lock-backdrop{position:absolute;z-index:-1;inset:0;overflow:hidden;pointer-events:none;background:linear-gradient(160deg,var(--bg),var(--surface))}
.pf-lock-art{position:absolute;inset:0;background-image:linear-gradient(180deg,var(--bg) 0%,transparent 40%,var(--bg) 100%),var(--pf-lock-image,none);background-size:cover;background-position:center;opacity:.66;transform:scale(1.04);animation:pfLockDrift 13s ease-in-out infinite alternate}
.pf-lock-heading{width:min(100%,400px);text-align:center;padding:18px 10px;background:color-mix(in srgb,var(--bg) 85%,transparent);border-radius:var(--radius);box-shadow:0 12px 45px color-mix(in srgb,var(--text) 9%,transparent);border:1px solid var(--tile-border)}
.pf-lock-brand{font:600 10px/1.4 system-ui,sans-serif;letter-spacing:.18em;color:var(--muted);margin-bottom:12px}
.pf-lock-heading .lock-time{font-size:clamp(46px,14vw,76px);font-variant-numeric:tabular-nums;line-height:1.05;letter-spacing:-.025em}
.pf-lock-date{font-size:14px;color:var(--text);margin-top:9px}
.pf-lock-name{font-size:13px;color:var(--muted);margin-top:7px;overflow-wrap:anywhere}
.pf-lock-heading[data-lock-style="clock"] .lock-time{font-size:clamp(60px,19vw,100px)}
[data-pf-lock][data-lock-style="minimal"] .pf-lock-art{opacity:.22}
[data-pf-lock][data-lock-style="clock"] .pf-lock-art{opacity:.32}
.pf-lock-motif{display:block;position:absolute;aspect-ratio:1;width:44px;background:var(--accent);opacity:.23;animation:pfLockFloat 9s ease-in-out infinite alternate;left:10%;top:12%;border-radius:50%}
.pf-lock-motif.two{left:76%;top:27%;width:27px;animation-delay:-3s}
.pf-lock-motif.three{left:18%;top:80%;width:20px;animation-delay:-6s}
body[data-skin="moonlight"] .pf-lock-motif{background:#f4d48b;border-radius:0;clip-path:polygon(50% 0,60% 42%,100% 50%,60% 58%,50% 100%,40% 58%,0 50%,40% 42%);opacity:.68;animation-name:pfLockStar}
body[data-skin="matcha"] .pf-lock-motif{border-radius:85% 0 85% 0;background:#809c52;opacity:.45;animation-name:pfLockLeaf;width:52px}
body[data-skin="matcha"] .pf-lock-motif.two{width:32px}
body[data-skin="pixel"] .pf-lock-heading{border:2px solid var(--accent);border-radius:5px;box-shadow:5px 5px 0 #0005}
body[data-skin="pixel"] .pf-lock-motif{width:25px;border-radius:0;background:#ead18f;box-shadow:0 -8px 0 #ead18f55,8px 0 0 #ead18f55;animation:pfLockPixel 3s steps(3,end) infinite alternate}
body[data-skin="mist"] .pf-lock-motif{width:82px;background:#c0d8e7;box-shadow:inset 0 0 0 2px #fff5;opacity:.5;animation-name:pfLockMist}
body[data-skin="cherry"] .pf-lock-motif{width:36px;background:#e96c73;opacity:.38;border-radius:60% 45% 60% 45%;animation-name:pfLockCherry}
.pf-lock-action{width:min(100%,300px);min-height:48px}
.pf-lock-rescue{color:var(--text);margin-top:4px;font-size:13px;padding:9px 14px;border-radius:999px;background:var(--surface);border:1px solid var(--tile-border);text-decoration:none}
[data-pf-lock] .pf-lock-hint{max-width:280px;font-size:12px;color:var(--muted);line-height:1.5}
@keyframes pfLockDrift{from{transform:translate3d(-1%,0,0) scale(1.04)}to{transform:translate3d(1%,-1%,0) scale(1.08)}}
@keyframes pfLockFloat{from{transform:translate3d(0,10px,0)}to{transform:translate3d(0,-14px,0)}}
@keyframes pfLockStar{0%{transform:scale(.7) rotate(-8deg);opacity:.35}100%{transform:scale(1.1) rotate(12deg);opacity:.85}}
@keyframes pfLockLeaf{from{transform:translate3d(-10px,-10px,0) rotate(-18deg)}to{transform:translate3d(15px,40px,0) rotate(55deg)}}
@keyframes pfLockPixel{from{transform:translateY(0)}to{transform:translateY(-18px)}}
@keyframes pfLockMist{from{transform:translate3d(-30px,0,0) scale(.96)}to{transform:translate3d(36px,-15px,0) scale(1.1)}}
@keyframes pfLockCherry{from{transform:translate3d(-8px,15px,0) rotate(-14deg)}to{transform:translate3d(20px,-20px,0) rotate(25deg)}}
@media(max-height:530px){[data-pf-lock]{justify-content:flex-start!important}.pf-lock-heading{padding:8px}.pf-lock-heading .lock-time{font-size:42px}.pf-lock-brand{margin-bottom:3px}}
@media(prefers-reduced-motion:reduce){[data-pf-lock] *,[data-pf-lock] *::before,[data-pf-lock] *::after{animation:none!important;transition:none!important}}
`;
