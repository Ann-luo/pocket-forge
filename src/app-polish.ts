// 成品统一 UI 皮肤 · 0.7.3。只改变表现层，不触碰模块逻辑、存档或分页手势。
// 颜色继承主题及自定义令牌；雾面极简为共同骨架，主题用各自材质语言。
export const APP_CAPTIONS:Record<string,string>={
  'chat-core':'随时聊两句', 'memory-engine':'记忆 · 时间线 · 星图', clock:'时钟 · 秒表 · 本地提醒',
  calculator:'计算与历史', memo:'写下每一个小念头', calendar:'把日子整理好', todo:'一次做好一件事',
  music:'随身声音收藏', album:'留住此刻', forum:'自己的小小交流空间',
  workshop:'模板小页 · 自由创作', mood:'留一句给今天的自己', settings:'角色 · 偏好 · 数据管理',
  'lockscreen-pin':'本机安全设置', 'worldbook-app':'人物 · 世界观 · 背景设定',
};
export const appPolish=String.raw`
/* 统一应用空间：设备主题负责颜色，UI 负责层级、可读性与可触达。 */
.page{--app-pad:16px;--app-gutter:16px;--app-row:10px;--app-field:12px;--app-round:clamp(8px,var(--radius),26px);
  --app-line:color-mix(in srgb,var(--text) 12%,transparent);
  --app-tint:color-mix(in srgb,var(--accent) 7%,var(--surface));
  --app-panel:color-mix(in srgb,var(--surface) 94%,var(--bg));--app-shadow:0 3px 12px color-mix(in srgb,var(--text) 6%,transparent);
  --app-ink:var(--text);--app-sub:var(--muted);padding-inline:var(--app-gutter);padding-bottom:calc(28px + env(safe-area-inset-bottom));scroll-padding-top:84px;
  scrollbar-width:thin;overscroll-behavior-y:contain}
body[data-internal-density=compact] .page{--app-pad:12px;--app-gutter:12px;--app-row:7px;--app-field:9px}
body[data-internal-density=roomy] .page{--app-pad:21px;--app-gutter:19px;--app-row:15px;--app-field:14px}
.page .app-head{height:calc(72px + env(safe-area-inset-top));min-height:0;padding:env(safe-area-inset-top) var(--app-gutter) 0;margin-inline:calc(-1 * var(--app-gutter));gap:12px;background:color-mix(in srgb,var(--surface) 96%,var(--bg));backdrop-filter:none;border-bottom:1px solid var(--app-line);box-shadow:none}
.page .app-head-title{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.page .app-head-title h2{font-size:calc(21px * var(--type-scale));font-weight:720;letter-spacing:.015em;line-height:1.2;margin:0;color:var(--text);font-family:var(--font-display)}
.page .app-head-title small{font-size:calc(11px * var(--type-scale));color:var(--muted);line-height:1.4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.page .app-head-icon{width:41px;height:41px;margin:0 0 0 auto;border-radius:clamp(8px,var(--radius),14px);background:var(--app-tint);color:var(--icon-ink);border:1px solid var(--app-line);display:grid;place-items:center}
.page .app-head-icon svg{width:21px;height:21px}
.page .back-btn{width:43px;height:43px;flex:0 0 43px;background:var(--app-tint);border:1px solid var(--app-line);border-radius:clamp(8px,var(--radius),15px);color:var(--text)}
.page .back-btn:active{background:var(--tile);transform:translateX(-2px)}
.page .app:not(.chat-app):not(.memory-app):not(.settings-app):not(.manual-app){padding:var(--app-pad);margin:14px 0 12px;background:var(--app-panel);border:1px solid var(--app-line);border-radius:var(--app-round);box-shadow:var(--app-shadow)}
.page .sub-title{font-size:calc(12px * var(--type-scale));font-weight:680;line-height:1.5;color:var(--muted);letter-spacing:.025em;margin:16px 0 7px}
.page .app .muted,.page .muted{font-size:calc(12.5px * var(--type-scale));line-height:1.65;color:var(--muted)}
.page .app p,.page .note-body{line-height:1.75;font-size:calc(15px * var(--type-scale))}
.page :is(input:not([type=checkbox]):not([type=radio]),textarea,select){font-size:16px;min-width:0;max-width:100%;border-radius:clamp(8px,var(--radius),14px);background:var(--wash);border:1px solid var(--app-line);padding:var(--app-field);color:var(--text);margin:5px 0;min-height:44px}
.page :is(input,textarea)::placeholder{font-size:13.5px;color:var(--muted);opacity:.9}
.page textarea{resize:vertical;line-height:1.65}
.page label{font-size:calc(13px * var(--type-scale));color:var(--muted);line-height:1.5;font-weight:520;margin:10px 0 6px}
.page .btn-row{gap:8px;margin:var(--app-row) 0;align-items:center;flex-wrap:wrap;min-width:0}
.page .btn-row>input:not([type=checkbox]),.page .btn-row>textarea{flex:1 1 100px;width:auto;min-width:0}
.page .btn-row>select{min-width:0}
.page .primary-btn,.page .ghost-btn,.page .chip-btn{min-height:44px;border-radius:clamp(8px,var(--radius),13px);padding:9px 14px;font-size:calc(13.5px * var(--type-scale));line-height:1.35;font-weight:650;max-width:100%;white-space:normal;overflow-wrap:anywhere;box-shadow:none}
.page .primary-btn{background:var(--accent);color:var(--on-accent);border:1px solid transparent;box-shadow:0 3px 8px color-mix(in srgb,var(--accent) 18%,transparent)}
.page .ghost-btn{background:var(--surface);border:1px solid var(--app-line);color:var(--text)}
.page .chip-btn{background:var(--app-tint);border:1px solid var(--app-line);color:var(--text)}
.page .chip-btn[aria-pressed=true],.page .chip-btn.on,.page .chip-btn.sel{background:var(--accent);color:var(--on-accent);border-color:transparent}
.page .ghost-btn.danger{color:color-mix(in srgb,var(--text) 50%,#e04444);border-color:color-mix(in srgb,#dc5353 20%,transparent)}
.page .list-row,.page .check-row{padding:var(--app-row) 0;border-bottom:1px solid var(--app-line);gap:10px;min-width:0;color:var(--text)}
.page .check-row{align-items:flex-start}.page .check-row input{accent-color:var(--accent);margin:2px 0;flex:none}
.page .list-row button,.page .check-row button{flex:none;min-height:36px;padding:6px 9px}
.page .memo-card,.page .pf-panel{background:var(--surface);border:1px solid var(--app-line);border-radius:var(--app-round);padding:var(--app-pad);margin:10px 0;box-shadow:var(--app-shadow)}
.page .memo-card p{margin:8px 0 4px;font-size:calc(14px * var(--type-scale))}
.page .memo-card-head>span:first-child{font-weight:650;font-size:calc(15px * var(--type-scale))}
.page .memo-card-head>span:last-child{gap:6px}
.page .memo-card-head .ghost-btn{padding:6px 9px;min-height:34px;background:var(--app-tint);border-radius:9px}
.page .empty-state{background:var(--app-tint);border:1px dashed var(--app-line);border-radius:var(--app-round);padding:30px 14px;line-height:1.65}
.page .empty-icon{width:54px;height:54px;display:grid;place-items:center;background:var(--surface);border:1px solid var(--app-line);border-radius:clamp(10px,var(--radius),18px);font-size:26px;color:var(--icon-ink);margin:0 auto 12px}
.page .empty-state p{font-size:calc(13px * var(--type-scale));margin:6px 0;color:var(--muted)}
.page .empty-state strong{font-size:calc(17px * var(--type-scale));color:var(--text)}
.page .pf-fold,.page .manual-app,.page .set-group{margin:10px 0;padding:0 var(--app-pad);border:1px solid var(--app-line);border-radius:var(--app-round);background:var(--surface)}
.page :is(.pf-fold,.manual-app,.set-group)>summary{min-height:48px;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:calc(14px * var(--type-scale));padding:12px 0;font-weight:670;list-style:none}
.page :is(.pf-fold,.manual-app,.set-group)>summary:after{content:'＋';float:none;font-weight:400;color:var(--muted);flex:none}
.page :is(.pf-fold,.manual-app,.set-group)[open]>summary:after{content:'−'}
.page :is(.pf-fold,.manual-app,.set-group)[open]>summary{border-bottom:1px solid var(--app-line);margin-bottom:8px}
.page :is(.pf-fold,.manual-app,.set-group)[open]{padding-bottom:10px}
.page .pf-mount{margin-top:12px}.page .pf-panel h3{font-size:calc(16px * var(--type-scale));line-height:1.45}

/* 聊天：安静的对话区、在一屏内固定的真实输入及工具按钮。 */
#page-chat-core{padding-bottom:0;height:calc(var(--pf-height,100dvh) - 6px)}
#page-chat-core .chat-app{flex:1;min-height:0;display:flex;flex-direction:column;margin:0 0 env(safe-area-inset-bottom);padding:8px 0 10px!important;overflow:hidden}
#page-chat-core .chat-head{display:flex;gap:11px;flex:none;padding:10px 9px;margin:0 0 7px;background:var(--app-panel);border:1px solid var(--app-line);border-radius:var(--app-round)}
#page-chat-core .avatar{width:45px;height:45px;background:linear-gradient(145deg,var(--accent),color-mix(in srgb,var(--accent) 72%,var(--text)));border:2px solid var(--surface);box-shadow:0 0 0 1px var(--app-line);color:var(--on-accent);font-size:20px}
#page-chat-core .chat-name{font-size:calc(16px * var(--type-scale));font-weight:720;line-height:1.3}
#page-chat-core .chat-sign{font-size:11.5px;margin-top:3px}
#page-chat-core #chat-clear{font-size:12px;min-height:39px;padding:7px 11px}
#page-chat-core .chatlog{min-height:0;flex:1;max-height:none;padding:18px 8px 12px;gap:14px;border-radius:var(--app-round);background:linear-gradient(155deg,color-mix(in srgb,var(--surface) 70%,transparent),color-mix(in srgb,var(--bg) 75%,transparent));overflow-y:auto;overscroll-behavior-y:contain}
#page-chat-core .bubble{font-size:calc(15px * var(--type-scale));line-height:1.65;max-width:88%;padding:11px 14px;border:1px solid var(--app-line);box-shadow:0 2px 5px color-mix(in srgb,var(--text) 5%,transparent);border-radius:var(--bubble-radius)}
#page-chat-core .bubble-row.me .bubble{background:var(--bubble-self)}
#page-chat-core .bubble-row.ai .bubble{background:var(--bubble-other)}
#page-chat-core .bubble img{max-width:100%;height:auto}
#page-chat-core .chatlog .empty-state{border:0;background:none;margin:auto;padding:18px 8px}
#page-chat-core .more-chat{margin:7px 0 4px;flex:none;display:flex;gap:6px;overflow-x:auto;flex-wrap:nowrap;scrollbar-width:none}
#page-chat-core .more-chat .ghost-btn{flex:none;min-width:39px;min-height:38px;padding:6px 10px;border:1px solid var(--app-line);background:var(--app-panel);font-size:12px;border-radius:11px}
#page-chat-core .chat-input-row{flex:none;order:10;background:var(--app-panel);border:1px solid var(--app-line);padding:5px 6px;border-radius:var(--app-round);gap:6px;flex-wrap:nowrap}
#page-chat-core .chat-input-row input{border:0!important;background:transparent!important;min-height:46px;margin:0!important;flex:1 1 0;min-width:0;padding:8px 7px;box-shadow:none}
#page-chat-core .send-btn{border-radius:clamp(8px,var(--radius),12px);min-height:43px;flex:none;padding:8px 15px}
#page-chat-core :is(#chat-emoji,#chat-world-box,#chat-quote){flex:none;max-height:25dvh;border-radius:var(--app-round);background:var(--app-panel)}
#page-chat-core #chat-emoji{gap:4px;padding:6px}
#page-chat-core #chat-emoji button{min-width:0;padding:3px}

/* 工具各自的布局：计算器面板、时钟大数字、月历、清单和创作页。 */
#page-calculator .calc-app{background:transparent!important;padding:0!important;box-shadow:none!important;border:0!important}
#page-calculator .calc-display{min-height:135px;display:flex;flex-direction:column;justify-content:flex-end;gap:6px;padding:20px 17px;background:linear-gradient(145deg,var(--surface),var(--app-tint));border-radius:var(--app-round);border:1px solid var(--app-line)}
#page-calculator .calc-expr{font-size:clamp(34px,10vw,54px);font-family:var(--font-display);font-weight:650;font-variant-numeric:tabular-nums;letter-spacing:-.045em;line-height:1.2;color:var(--text)}
#page-calculator .calc-res{font-size:17px;line-height:1.5}
#page-calculator .calc-pad{gap:9px;margin:13px 0 16px}
#page-calculator .calc-key{min-height:clamp(49px,8dvh,66px);font-size:22px;font-weight:600;background:var(--surface);color:var(--text);border:1px solid var(--app-line);border-radius:var(--app-round)}
#page-calculator .calc-key.fn,#page-calculator .calc-key.op{background:var(--app-tint);color:var(--icon-ink)}
#page-calculator .calc-key.eq{grid-column:span 4;background:var(--accent);color:var(--on-accent);min-height:53px}
#page-calculator .calc-hist-wrap{padding:12px 16px;background:var(--app-panel);border-radius:var(--app-round);border:1px solid var(--app-line)}
#page-calculator .calc-hist-wrap .sub-title{margin-top:0}
#page-calculator .hist-item{min-height:44px;padding:10px 0;color:var(--text)}
#page-clock .clock-app{background:transparent!important;border:0!important;padding:0!important;box-shadow:none!important}
#page-clock .clock-app .seg,#page-memory-engine #mem-views{background:var(--app-tint);border:1px solid var(--app-line);border-radius:var(--app-round);padding:4px;gap:4px}
#page-clock .clock-app .seg button,#page-memory-engine #mem-views button{border:0;color:var(--muted);border-radius:clamp(7px,var(--radius),11px);font-size:13px;min-height:41px;padding:4px;background:transparent}
#page-clock .clock-app .seg button.on,#page-memory-engine #mem-views [aria-pressed=true]{color:var(--text);background:var(--surface);font-weight:700;box-shadow:0 2px 7px var(--app-line)}
#page-clock [data-cpane]{margin-top:14px;padding:20px 13px;background:linear-gradient(155deg,var(--surface),var(--app-tint));border:1px solid var(--app-line);border-radius:var(--app-round);min-width:0}
#page-clock [data-cpane=clk]{padding:32px 12px 34px;text-align:center}
#page-clock .clock-big{font-size:clamp(32px,10vw,48px);line-height:1.2;font-family:var(--font-display);font-variant-numeric:tabular-nums;letter-spacing:-.025em;font-weight:700;color:var(--hero-ink);padding:12px 0}
#page-clock #genclock-date{margin-top:6px;letter-spacing:.04em}
#page-clock .btn-row{justify-content:center}
#page-calendar .cal-app{padding:var(--app-pad)!important}
#page-calendar .cal-head{display:grid;grid-template-columns:36px minmax(0,1fr) 36px 49px;gap:4px;align-items:center}
#page-calendar .cal-head button{padding:3px;min-width:0;min-height:40px;font-size:14px}
#page-calendar .cal-title{font-size:clamp(14px,4.4vw,18px);font-weight:720;white-space:nowrap}
#page-calendar .cal-week{margin:16px 0 7px;font-weight:650;font-size:12px}
#page-calendar .cal-grid{gap:4px;grid-template-columns:repeat(7,minmax(0,1fr))}
#page-calendar .cal-day{min-width:0;min-height:43px;border-radius:clamp(6px,var(--radius),13px);font-variant-numeric:tabular-nums;font-weight:550;font-size:14px}
#page-calendar .cal-day.today:not(.sel){background:var(--app-tint)}
#page-calendar .cal-day.sel{color:var(--on-accent);background:var(--accent)}
#page-calendar #cal-sel-label{font-size:14px;color:var(--text);font-weight:700;border-top:1px solid var(--app-line);padding-top:18px;margin-top:19px}
#page-memo .memo-app,#page-todo .todo-app{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important}
#page-memo .memo-app>.btn-row:first-child,#page-todo .todo-app>.btn-row:first-child{padding:8px 10px;background:var(--app-panel);border:1px solid var(--app-line);border-radius:var(--app-round);margin:14px 0}
#page-memo .memo-app>.btn-row:first-child input,#page-todo .todo-app>.btn-row:first-child input{background:transparent;border:0;margin:0;outline-offset:0;padding:8px 5px}
#page-memo #memo-editor{background:var(--surface);border:1px solid var(--app-line);border-radius:var(--app-round);padding:var(--app-pad);margin:12px 0}
#page-memo #memo-title{font-weight:700}
#page-memo #memo-body{min-height:135px;background:repeating-linear-gradient(180deg,transparent 0,transparent 25px,var(--app-line) 26px,transparent 27px),var(--app-panel);line-height:27px}
#page-todo #todo-count:not(:empty){display:block;color:var(--icon-ink);padding:9px 13px;font-size:13px;font-weight:700;background:var(--app-tint);border-radius:12px;margin:10px 0;border:1px solid var(--app-line)}
#page-todo #todo-list:not(:empty){min-width:0}
#page-todo #todo-list .list-row,#page-todo #todo-list .check-row{background:var(--app-panel);border:1px solid var(--app-line);border-radius:var(--app-round);padding:12px 11px;margin:7px 0}
#page-todo #todo-clear-done{background:transparent}
#page-music .music-app,#page-album .album-app,#page-forum .forum-app,#page-workshop .workshop-app{padding:var(--app-pad)!important}
#page-music .music-app>.btn-row:first-child{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px}
#page-music .music-app>.btn-row:first-child label{grid-column:1/-1;justify-content:center;width:100%;border:1px dashed var(--app-line);background:var(--app-tint);margin:0 0 4px;min-height:48px}
#page-music .music-app>.btn-row:first-child input{width:100%;min-width:0}
#page-music #music-player:not(:empty),#page-music #music-listen:not(:empty){padding:12px;background:var(--app-tint);border:1px solid var(--app-line);border-radius:var(--app-round);margin:12px 0}
#page-music audio,#page-music video{max-width:100%;width:100%;margin-top:10px}
#page-album .album-app>div[data-requires]{padding:12px;background:var(--app-tint);border:1px dashed var(--app-line);border-radius:var(--app-round);text-align:center}
#page-album label.ghost-btn{justify-content:center;min-width:min(170px,100%);background:var(--surface);border-radius:var(--app-round)}
#page-album #album-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:7px!important}
#page-album #album-grid .muted{grid-column:1/-1;padding:20px;text-align:center}
#page-album #album-grid img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:clamp(7px,var(--radius),12px);border:1px solid var(--app-line)}
#page-album #album-view img{max-width:100%;height:auto;border-radius:var(--app-round)}
#page-forum .forum-app>div[data-requires],#page-workshop .workshop-app>div[data-requires]{padding:2px 0 15px;border-bottom:1px solid var(--app-line)}
#page-forum #forum-post,#page-workshop #ws-add{width:100%;margin:6px 0}
#page-mood .mood-options{gap:7px}.pf-mount .mood-options .chip-btn{min-width:62px;flex:1 1 75px}
#page-mood .pf-panel textarea{min-height:92px;margin:9px 0}
#page-mood .pf-panel .primary-btn{margin-top:8px;width:100%}
#page-settings .settings-app{background:transparent!important;padding:0!important}
#page-settings .transfer{background:linear-gradient(135deg,var(--surface),var(--app-tint));border-radius:var(--app-round);padding:17px 12px;min-height:70px;gap:12px;box-shadow:var(--app-shadow);font-size:15px}
#page-settings .transfer>svg{flex:none;color:var(--icon-ink)}
#page-settings .transfer small{font-size:11.5px}
#page-settings #gen-settings .set-group label{font-size:14px;color:var(--text);font-weight:560;margin-bottom:10px}
#page-settings #find-settings{border-radius:var(--app-round);background:var(--surface)}
#page-memory-engine .memory-app{padding:0!important;background:transparent!important}
#page-memory-engine #palace-cover{margin-top:13px;min-height:111px;border-radius:var(--app-round);background:linear-gradient(125deg,var(--surface),var(--app-tint));border:1px solid var(--app-line)}
#page-memory-engine #mem-today{padding:18px 32% 18px var(--app-pad)}
#page-memory-engine #mem-today b{font-size:23px;line-height:1.3}
#page-memory-engine #mem-today .muted{font-size:12px;line-height:1.5}
#page-memory-engine .memory-app>.btn-row{margin:7px 0 9px}
#page-memory-engine #mem-views{margin-top:13px}
#page-memory-engine #mem-list .memo-card{border-left:3px solid var(--accent)}
#page-memory-engine #mem-list .btn-row{gap:5px}
#page-memory-engine #mem-list .ghost-btn{min-height:36px;font-size:12px;padding:7px 9px}
#page-memory-engine #mem-sort,#page-memory-engine #mem-filter{flex:1 1 42%!important;min-width:0;font-size:14px}
#page-memory-engine #mem-extra svg{width:100%;max-width:100%;height:auto}
.page[data-app=custom] .note-body{white-space:pre-wrap;line-height:1.9;padding:6px 2px;min-height:100px}
.page[data-app=custom] .counter-num{font-size:clamp(50px,16vw,70px);font-variant-numeric:tabular-nums;line-height:1.2;padding:20px 0;color:var(--hero-ink);font-weight:700}
.page[data-app=custom] .btn-row.center{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.page[data-app=custom] .link-btn{width:100%;justify-content:center}

#page-worldbook-app .worldbook-app{padding:var(--app-pad)}
#page-worldbook-app #world-entry{min-height:105px}
#page-worldbook-app .memo-card .note-body{min-height:0;overflow-wrap:anywhere}
#page-settings .voice-fields{padding:9px 0}
#page-settings .voice-fields[hidden]{display:none}
#page-settings .voice-fields label{display:block}
#page-settings .voice-fields input{width:100%}
#page-settings .set-group[data-ai-group]{border-color:color-mix(in srgb,var(--accent) 35%,var(--app-line))}
#page-settings #ai-test-box{margin:10px 0;padding:12px;background:var(--app-tint);border-radius:var(--app-round)}
/* 不用虚构内容填满空白，空状态用小巧的主题化图形。 */
#page-clock [data-cpane=clk]{position:relative;isolation:isolate;display:grid;align-content:center;min-height:210px}
#page-clock [data-cpane=clk]::before{content:'';position:absolute;z-index:-1;width:min(180px,65%);aspect-ratio:1;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;border:1px solid var(--app-line);box-shadow:0 0 0 10px color-mix(in srgb,var(--accent) 4%,transparent),0 0 0 20px color-mix(in srgb,var(--accent) 2%,transparent)}
#page-clock [data-cpane=clk] .clock-big{font-size:clamp(35px,12vw,50px)}
#page-album #album-grid:has(>.muted){margin-top:12px;min-height:154px;display:grid;place-items:center;align-content:center;grid-template-columns:1fr!important;background:var(--app-tint);border:1px dashed var(--app-line);border-radius:var(--app-round)}
#page-album #album-grid:has(>.muted)::before{content:'';display:block;width:68px;height:49px;border:2px solid var(--app-line);border-radius:12px;background:radial-gradient(circle at 72% 26%,var(--accent) 0 5px,transparent 6px),linear-gradient(146deg,transparent 42%,var(--tile) 43% 63%,transparent 64%),linear-gradient(30deg,transparent 37%,var(--surface) 38% 69%,transparent 70%),var(--surface);transform:rotate(-4deg)}
#page-album #album-grid>.muted{margin:0;padding:8px 12px}
#page-music #music-list .empty-icon{border-radius:50%;background:radial-gradient(circle,var(--surface) 14%,var(--tile) 15% 31%,var(--surface) 32% 34%,var(--app-tint) 35%);width:80px;height:80px;font-size:31px}
#page-forum .forum-app>div[data-requires]::before,#page-workshop .workshop-app>div[data-requires]::before{display:block;margin:0 0 11px;font-size:calc(16px * var(--type-scale));font-weight:680;color:var(--text)}
#page-forum .forum-app>div[data-requires]::before{content:'写一条新帖子'}
#page-workshop .workshop-app>div[data-requires]::before{content:'创建我的小页'}
/* 主题差异不依赖新资源：清爽雾面 / 手帐纸页 / 月光星尘 / 方角像素 / 樱桃奶油。 */
body[data-skin=mist] .page .app-head{background:linear-gradient(145deg,var(--surface),color-mix(in srgb,var(--tile) 65%,var(--surface)))}
body[data-skin=mist] #page-chat-core .chatlog{background:radial-gradient(ellipse 100% 20% at 0% 100%,color-mix(in srgb,var(--accent) 10%,transparent),transparent 100%),radial-gradient(ellipse 90% 28% at 100% 100%,color-mix(in srgb,var(--tile) 60%,transparent),transparent 100%),color-mix(in srgb,var(--surface) 45%,var(--bg))}
body[data-skin=matcha] .page .app-head{background:linear-gradient(100deg,var(--surface),var(--tile));border-bottom:1px solid var(--app-line)}
body[data-skin=matcha] #page-chat-core .chatlog,body[data-skin=matcha] #page-memo #memo-editor{background:repeating-linear-gradient(0deg,transparent 0 27px,color-mix(in srgb,var(--text) 5%,transparent) 28px 29px),var(--surface)}
body[data-skin=matcha] #page-memo .memo-card{border-left:3px solid var(--accent)}
body[data-skin=moonlight] .page .app-head{background:radial-gradient(circle at 80% 25%,color-mix(in srgb,var(--accent) 10%,transparent),transparent 30%),linear-gradient(120deg,var(--bg),var(--surface))}
body[data-skin=moonlight] #page-chat-core .chatlog{background:radial-gradient(circle at 13% 20%,color-mix(in srgb,var(--accent) 24%,transparent) 0 1px,transparent 2px),radial-gradient(circle at 87% 42%,color-mix(in srgb,var(--accent) 19%,transparent) 0 1px,transparent 2px),radial-gradient(ellipse 120% 36% at 80% 90%,color-mix(in srgb,var(--bubble-self) 32%,transparent),transparent),var(--bg)}
body[data-skin=moonlight] #page-clock [data-cpane=clk]{background:radial-gradient(ellipse at 50% 70%,color-mix(in srgb,var(--accent) 6%,transparent),transparent 66%),linear-gradient(140deg,var(--surface),var(--tile))}
body[data-skin=cherry] .page .app-head{background:linear-gradient(120deg,var(--surface),var(--tile));border-bottom-color:var(--app-line)}
body[data-skin=cherry] #page-chat-core .chatlog{background:radial-gradient(ellipse 100% 20% at 100% 95%,color-mix(in srgb,var(--bubble-self) 48%,transparent),transparent),var(--surface)}
body[data-skin=pixel] .page{--app-round:var(--radius);--app-shadow:2px 2px 0 var(--app-line)}
body[data-skin=pixel] .page .app-head{background:linear-gradient(135deg,var(--bg),var(--tile));border-bottom:2px solid var(--tile-border)}
body[data-skin=pixel] .page .app-head-icon,body[data-skin=pixel] .page .back-btn{border-radius:var(--radius)}
body[data-skin=pixel] #page-chat-core .chatlog{background:linear-gradient(transparent 97%,color-mix(in srgb,var(--text) 6%,transparent) 98%),var(--bg);background-size:100% 24px}
body[data-card-border=none] .page .app,body[data-card-border=none] .page .pf-panel,body[data-card-border=none] .page .memo-card{border-color:transparent!important}
body[data-card-border=bold] .page .app:not(.chat-app):not(.memory-app):not(.settings-app),body[data-card-border=bold] .page .pf-panel,body[data-card-border=bold] .page .memo-card{border-width:2.5px!important}
body[data-card-shadow=none] .page .app,body[data-card-shadow=none] .page .pf-panel,body[data-card-shadow=none] .page .memo-card{box-shadow:none!important}
body[data-card-shadow=hard] .page .app:not(.chat-app):not(.memory-app):not(.settings-app),body[data-card-shadow=hard] .page .pf-panel,body[data-card-shadow=hard] .page .memo-card{box-shadow:3px 3px 0 var(--app-line)!important}
body[data-bubble-tail=soft] #page-chat-core .bubble-row.me .bubble{border-bottom-right-radius:min(6px,var(--bubble-radius))}
body[data-bubble-tail=soft] #page-chat-core .bubble-row.ai .bubble{border-bottom-left-radius:min(6px,var(--bubble-radius))}
body[data-bubble-tail=sharp] #page-chat-core .bubble-row.me .bubble{border-bottom-right-radius:2px}
body[data-bubble-tail=sharp] #page-chat-core .bubble-row.ai .bubble{border-bottom-left-radius:2px}
body[data-bubble-tail=none] #page-chat-core .bubble{border-radius:var(--bubble-radius)!important}
@media(max-width:350px){.page{--app-gutter:11px;--app-pad:12px}.page .app-head{gap:8px}.page .app-head-title h2{font-size:19px}.page .app-head-icon{width:36px;height:36px}.page .back-btn{width:38px;flex-basis:38px;height:38px}
 .page .primary-btn,.page .ghost-btn,.page .chip-btn{padding:8px 10px}.page .btn-row{gap:6px}
 #page-calendar .cal-head{grid-template-columns:30px minmax(0,1fr) 30px 43px;gap:3px}#page-calendar .cal-day{min-height:37px}
 #page-chat-core .chat-head{padding:8px 7px}#page-chat-core .send-btn{padding:8px 11px}}
@media(max-height:530px){.page .app-head{height:48px}.page .app-head-title small{display:none}#page-chat-core .chat-head{display:none}#page-chat-core .chat-app{overflow:visible}#page-chat-core .chatlog{min-height:20px}#page-calculator .calc-key{min-height:39px}}
`;
