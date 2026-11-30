/* STOMPGAME! 参数设置面板 — settings.js
 * 私有离线版的本地化补丁。原作出品：ikkimikka。
 *
 * 存取策略：
 *   - 每个角色一套独立配置（key 带角色名），选人不会互相串。
 *   - 脚掌 / 角色（paw）**不做记忆**：每次选人后都回到该角色 settings.json 里的数值，
 *     也就是"选人后重置为所选角色的数值"。
 *   - 其余分组按角色分别记住。
 */
(function () {
'use strict';

var LANG = window.STOMP_LANG || 'zh';
var LEGACY_STORE = 'stomp_cfg';        /* 旧版全局 key，做一次性迁移 */
var PANEL_ID = 'stomp-cfg';

/* ---------------- 角色身份与存储 key ---------------- */

function charKey() {
	var q = new URLSearchParams(location.search);
	var f = q.get('folder');
	if (f) return 'f:' + f;
	var c = q.get('character');
	if (c) return 'c:' + c;
	var z = q.get('zip');
	if (z) return 'z:' + z;
	return 'f:_default';
}

function storeKey() {
	return 'stomp_cfg:' + charKey();
}

/* 旧版把参数存在一个全局 key 里，导致换角色串参数。
   迁移时只带走非脚掌的条目——脚掌按新规则一律用角色自己的数值。 */
function migrateLegacy() {
	var raw = null;
	try { raw = localStorage.getItem(LEGACY_STORE); } catch (e) { return; }
	if (!raw) return;
	try { localStorage.removeItem(LEGACY_STORE); } catch (e) {}

	var parsed;
	try { parsed = JSON.parse(raw); } catch (e) { return; }

	var keep = {};
	Object.keys(parsed).forEach(function (k) {
		if (k.indexOf('paw.') === 0) return;
		keep[k] = parsed[k];
	});
	if (!Object.keys(keep).length) return;
	try {
		if (!localStorage.getItem(storeKey()))
			localStorage.setItem(storeKey(), JSON.stringify(keep));
	} catch (e) {}
}

/* ---------------- 运行时对象 ---------------- */

function root() {
	try {
		return { set: set, paw: paw, bug: bug, ego: ego, stain: stain };
	} catch (e) {
		return null;
	}
}

/* ---- 参数表：t = num | bool | color | text；i = 数组下标；persist=false 表示不记忆 ---- */
var SCHEMA = [
	{
		key: 'set', title: '玩法', items: [
			{ k: 'starter_bugs', l: '初始小人', t: 'num', min: 0, max: 500, step: 5 },
			{ k: 'spawn_rng', l: '刷怪频率', t: 'num', min: 0, max: 1, step: 0.01 },
			{ k: 'spawn_ego_base', l: '高满足加成刷怪', t: 'num', min: 0, max: 1, step: 0.01 },
			{ k: 'combo_duration', l: '连杀窗口(秒)', t: 'num', min: 0.2, max: 10, step: 0.1 },
			{ k: 'closed_walls', l: '人数上限(0=不限)', t: 'num', min: 0, max: 2000, step: 25 },
			{ k: 'seconds_in_day', l: '一天长度(秒)', t: 'num', min: 60, max: 6000, step: 30 },
			{ k: 'day_night_cycle', l: '昼夜循环', t: 'bool' },
			{ k: 'bug_love', l: '情侣小人', t: 'bool' },
			{ k: 'love_chance', l: '情侣出现率', t: 'num', min: 0, max: 1, step: 0.01 },
			{ k: 'attachment_dist', l: '情侣牵手距离', t: 'num', min: 0, max: 100, step: 1 },
			{ k: 'attachment_rng', l: '情侣距离浮动', t: 'num', min: 0, max: 100, step: 1 },
			{ k: 'show_pressure', l: '显示压力条', t: 'bool' },
			{ k: 'show_time', l: '显示计时', t: 'bool' },
			{ k: 'show_kills', l: '显示连杀数', t: 'bool' },
			{ k: 'show_leaves', l: '显示逃跑数', t: 'bool' },
			{ k: 'small_score', l: '小字飘分', t: 'bool' },
			{ k: 'bg_color', l: '页面底色', t: 'color' },
			{ k: 'tiny_name', l: '小人称呼', t: 'text' },
			{ k: 'tiny_name_plural', l: '小人称呼(复数)', t: 'text' },
			{ k: 'special_name', l: '特殊品种称呼', t: 'text' },
			{ k: 'floor_name', l: '地面称呼', t: 'text' }
		]
	},
	{
		key: 'paw', title: '脚掌 / 角色', persist: false, items: [
			{ k: 'width', l: '脚掌宽度', t: 'num', min: 80, max: 400, step: 10 },
			{ k: 'strength', l: '踩踏力量', t: 'num', min: 0.1, max: 10, step: 0.1 },
			{ k: 'speed', i: 0, l: '横移速度', t: 'num', min: 1, max: 40, step: 1 },
			{ k: 'speed', i: 1, l: '下落速度', t: 'num', min: 1, max: 20, step: 1 },
			{ k: 'max_velocity', l: '速度上限', t: 'num', min: 500, max: 5000, step: 100 },
			{ k: 'friction', l: '踩地摩擦', t: 'num', min: 0, max: 10, step: 0.5 },
			{ k: 'offset', l: '水平偏移', t: 'num', min: -64, max: 64, step: 1 },
			{ k: 'left_limit', l: '左边界', t: 'num', min: -160, max: 0, step: 4 },
			{ k: 'right_limit', l: '右边界', t: 'num', min: 0, max: 160, step: 4 },
			{ k: 'steamroller', l: '碾压模式(不闪躲)', t: 'bool' },
			{ k: 'stam_on', l: '开启体力', t: 'bool' },
			{ k: 'stam_max', l: '体力上限', t: 'num', min: 1, max: 30, step: 1 },
			{ k: 'stam_loss', l: '抬脚耗体力', t: 'num', min: 0, max: 3, step: 0.1 },
			{ k: 'stam_gain', l: '踩空回体力', t: 'num', min: 0, max: 20, step: 1 },
			{ k: 'stam_press_mul', l: '压人耗体力倍率', t: 'num', min: 0, max: 30, step: 1 },
			{ k: 'stam_sway', l: '力竭摇晃阈值', t: 'num', min: 0, max: 20, step: 1 },
			{ k: 'stam_sway_amount', l: '摇晃幅度', t: 'num', min: 0, max: 40, step: 1 },
			{ k: 'stam_exhaust_gain_mul', l: '力竭恢复倍率', t: 'num', min: 0, max: 10, step: 1 },
			{ k: 'exhaust_pressure', l: '力竭时压力', t: 'num', min: 0, max: 1, step: 0.05 },
			{ k: 'exhaust_paw_speed', l: '力竭时抬脚速度', t: 'num', min: 1, max: 20, step: 1 },
			{ k: 'shake_max', l: '震屏强度上限', t: 'num', min: 0, max: 8, step: 0.5 },
			{ k: 'shake_factor', l: '震屏系数', t: 'num', min: 0, max: 1, step: 0.05 },
			{ k: 'shake_reduce', l: '震屏衰减', t: 'num', min: 0, max: 20, step: 1 },
			{ k: 'strand_damp', l: '血丝拖拽阻力', t: 'num', min: 0, max: 6, step: 0.5 },
			{ k: 'wetness', l: '脚底湿润度', t: 'num', min: 0, max: 1, step: 0.05 },
			{ k: 'back_paw_x', l: '后脚横向位置', t: 'num', min: 0, max: 1, step: 0.05 },
			{ k: 'back_paw_y', l: '后脚纵向位置', t: 'num', min: 0, max: 1.5, step: 0.05 },
			{ k: 'push_droplets', l: '推挤血滴', t: 'bool' },
			{ k: 'shadow_lattice', l: '阴影网格对齐', t: 'bool' },
			{ k: 'back_paw_shadow', l: '后脚阴影', t: 'bool' },
			{ k: 'show_stickers_on_upper_state', l: '抬脚时显示粘人', t: 'bool' }
		]
	},
	{
		key: 'bug', title: '小人', items: [
			{ k: 'width', l: '宽度(刷怪间距)', t: 'num', min: 8, max: 128, step: 4 },
			{ k: 'max_ego', l: '满足度上限', t: 'num', min: 1, max: 500, step: 5 },
			{ k: 'ego_base', l: '基础满足值', t: 'num', min: 0, max: 50, step: 1 },
			{ k: 'ego_rng', l: '满足值浮动', t: 'num', min: 0, max: 50, step: 1 },
			{ k: 'suffer_mul', l: '受苦加成倍率', t: 'num', min: 0, max: 10, step: 0.5 },
			{ k: 'strength_base', l: '基础抗压', t: 'num', min: 0, max: 1, step: 0.05 },
			{ k: 'strength_rng', l: '抗压浮动', t: 'num', min: 0, max: 1, step: 0.05 },
			{ k: 'sticky_rand', l: '粘脚概率', t: 'num', min: 0, max: 1, step: 0.05 },
			{ k: 'peel_rng', l: '脱落概率', t: 'num', min: 0, max: 1, step: 0.005 },
			{ k: 'friction', l: '滚动摩擦', t: 'num', min: 0, max: 200, step: 4 },
			{ k: 'roll_fr', l: '滚动帧速', t: 'num', min: 0, max: 2, step: 0.05 },
			{ k: 'roll_frames', l: '滚动帧数', t: 'num', min: 1, max: 16, step: 1 },
			{ k: 'chance', l: '出现权重', t: 'num', min: 0, max: 200, step: 5 },
			{ k: 'walk_rate', l: '走路间隔', t: 'num', min: 1, max: 60, step: 1 },
			{ k: 'limp_rate', l: '受伤后瘸行间隔', t: 'num', min: 1, max: 60, step: 1 },
			{ k: 'drop_on', l: '会流血滴', t: 'bool' },
			{ k: 'drop_spread', l: '血滴散布', t: 'num', min: 0, max: 32, step: 1 },
			{ k: 'drop_grav', l: '血滴重力', t: 'num', min: 0, max: 2000, step: 50 },
			{ k: 'drop_pull_x', l: '血滴横甩', t: 'num', min: 0, max: 100, step: 5 },
			{ k: 'drop_pull_y', l: '血滴纵甩', t: 'num', min: 0, max: 200, step: 10 },
			{ k: 'drop_splash_frames', l: '血滴飞溅帧数', t: 'num', min: 0, max: 12, step: 1 },
			{ k: 'faller_descent', l: '坠落下落速度', t: 'num', min: 0, max: 100, step: 2 },
			{ k: 'faller_fr', l: '坠落动画帧速', t: 'num', min: 0, max: 30, step: 1 },
			{ k: 'strand_hold', l: '血丝断裂距离', t: 'num', min: 0, max: 200, step: 4 },
			{ k: 'strand_init_frames', l: '血丝起始帧', t: 'num', min: 1, max: 12, step: 1 },
			{ k: 'strand_frames', l: '血丝持续帧', t: 'num', min: 1, max: 40, step: 1 },
			{ k: 'strand_fall_fr', l: '血丝下落帧速', t: 'num', min: 0, max: 40, step: 2 },
			{ k: 'strand_fall_speed', l: '血丝下落速度', t: 'num', min: 0, max: 400, step: 10 },
			{ k: 'special', l: '特殊品种', t: 'bool' },
			{ k: 'special_kill', l: '击杀特殊品种计数', t: 'bool' }
		]
	},
	{
		key: 'ego', title: '满足度计量', items: [
			{ k: 'on', l: '启用满足度', t: 'bool' },
			{ k: 'numbers_on', l: '显示飘分', t: 'bool' },
			{ k: 'gain_mul', l: '获得倍率', t: 'num', min: 0, max: 10, step: 0.1 },
			{ k: 'loss_mul', l: '损失倍率', t: 'num', min: 0, max: 10, step: 0.1 },
			{ k: 'step', l: '每级所需', t: 'num', min: 100, max: 20000, step: 100 },
			{ k: 'levels', l: '等级数', t: 'num', min: 1, max: 12, step: 1 },
			{ k: 'passive_loss', l: '被动衰减', t: 'num', min: 0, max: 20, step: 0.5 },
			{ k: 'phase_boost', l: '升级时奖励', t: 'num', min: 0, max: 500, step: 10 }
		]
	},
	{
		key: 'stain', title: '污渍', items: [
			{ k: 'buckets_max', l: '每格污渍上限', t: 'num', min: 0, max: 64, step: 1 }
		]
	}
];

/* ---------------- 值读写 ---------------- */

function itemId(g, it) {
	return g + '.' + it.k + (it.i != null ? '[' + it.i + ']' : '');
}

function readVal(group, item, R) {
	var o = R[group];
	if (!o) return null;
	return item.i != null ? o[item.k][item.i] : o[item.k];
}

function writeVal(group, item, v, R) {
	var o = R[group];
	if (!o) return;
	if (item.i != null) {
		if (Array.isArray(o[item.k])) o[item.k][item.i] = v;
	} else {
		if (item.k === 'closed_walls') v = (v > 0) ? v : null;
		o[item.k] = v;
		if (item.k === 'bg_color') document.body.style.background = v;
	}
}

/* 只保存标记了 persist 的分组 */
function save() {
	var R = root();
	if (!R) return;
	var out = {};
	SCHEMA.forEach(function (g) {
		if (g.persist === false) return;
		if (!R[g.key]) return;
		g.items.forEach(function (it) {
			out[itemId(g.key, it)] = readVal(g.key, it, R);
		});
	});
	try { localStorage.setItem(storeKey(), JSON.stringify(out)); } catch (e) {}
}

/* 把本角色存过的值叠到运行时对象上（脚掌分组不参与） */
function applySaved() {
	var R = root();
	if (!R) return;
	migrateLegacy();

	var raw = null;
	try { raw = localStorage.getItem(storeKey()); } catch (e) { return; }
	if (!raw) return;

	var saved;
	try { saved = JSON.parse(raw); } catch (e) { return; }

	SCHEMA.forEach(function (g) {
		if (g.persist === false) return;
		g.items.forEach(function (it) {
			var id = itemId(g.key, it);
			if (!(id in saved)) return;
			writeVal(g.key, it, saved[id], R);
		});
	});
}

/* ---------------- 默认值快照（还原用） ---------------- */

var DEFAULTS = null;

function snapshot() {
	var R = root();
	if (!R) return;
	DEFAULTS = {};
	SCHEMA.forEach(function (g) {
		if (!R[g.key]) return;
		DEFAULTS[g.key] = {};
		g.items.forEach(function (it) {
			var v = readVal(g.key, it, R);
			if (it.i != null) {
				if (!Array.isArray(DEFAULTS[g.key][it.k])) DEFAULTS[g.key][it.k] = [];
				DEFAULTS[g.key][it.k][it.i] = v;
			} else {
				DEFAULTS[g.key][it.k] = v;
			}
		});
	});
}

function defaultOf(group, it) {
	if (!DEFAULTS || !DEFAULTS[group]) return undefined;
	if (it.i != null) {
		var arr = DEFAULTS[group][it.k];
		return Array.isArray(arr) ? arr[it.i] : undefined;
	}
	return DEFAULTS[group][it.k];
}

/* ---------------- 面板 ---------------- */

var CSS = [
	'#stomp-cfg{position:fixed;right:12px;top:12px;bottom:60px;width:352px;z-index:99999;',
	'background:rgba(8,8,10,.92);color:#eee;border:1px solid rgba(255,255,255,.22);',
	'border-radius:8px;display:none;flex-direction:column;',
	"font:12px/1.35 'Microsoft YaHei','PingFang SC','Noto Sans SC',sans-serif;",
	'box-shadow:0 8px 28px rgba(0,0,0,.55);}',
	'#stomp-cfg.open{display:flex;}',
	'#stomp-cfg h3{margin:0;padding:9px 12px;font-size:13px;font-weight:600;',
	'border-bottom:1px solid rgba(255,255,255,.16);display:flex;align-items:center;gap:8px;}',
	'#stomp-cfg h3 span{flex:1;}',
	'#stomp-cfg h3 button{font:inherit;font-size:11px;padding:4px 8px;cursor:pointer;',
	'background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.25);',
	'border-radius:4px;}',
	'#stomp-cfg h3 button:hover{background:rgba(255,255,255,.25);}',
	'#stomp-cfg .body{overflow-y:auto;padding:4px 10px 14px;}',
	'#stomp-cfg h4{margin:14px 0 6px;font-size:11px;letter-spacing:1px;color:#8fd0ff;',
	'text-transform:uppercase;border-bottom:1px dashed rgba(255,255,255,.18);padding-bottom:4px;}',
	'#stomp-cfg h4 em{font-style:normal;color:#c98;font-size:10px;float:right;letter-spacing:0;}',
	'#stomp-cfg .row{display:flex;align-items:center;gap:6px;height:24px;}',
	'#stomp-cfg .row label{width:104px;flex:none;overflow:hidden;white-space:nowrap;',
	'text-overflow:ellipsis;color:#d8d8d8;}',
	'#stomp-cfg .row label code{color:#666;font-size:10px;margin-left:3px;}',
	'#stomp-cfg input[type=range]{flex:1;min-width:0;height:14px;accent-color:#7cc6ff;}',
	'#stomp-cfg input[type=number]{width:56px;flex:none;font:inherit;font-size:11px;',
	'padding:2px 3px;text-align:center;background:rgba(255,255,255,.1);color:#fff;',
	'border:1px solid rgba(255,255,255,.2);border-radius:3px;}',
	'#stomp-cfg input[type=text]{flex:1;min-width:0;font:inherit;font-size:11px;padding:2px 5px;',
	'background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:3px;}',
	'#stomp-cfg input[type=color]{width:44px;height:18px;padding:0;border:1px solid rgba(255,255,255,.25);',
	'background:none;cursor:pointer;}',
	'#stomp-cfg input[type=checkbox]{width:16px;height:16px;accent-color:#7cc6ff;cursor:pointer;}',
	'#stomp-cfg .hint{color:#888;font-size:11px;padding:6px 2px 0;line-height:1.5;}'
].join('');

function el(tag, cls, txt) {
	var e = document.createElement(tag);
	if (cls) e.className = cls;
	if (txt != null) e.textContent = txt;
	return e;
}

function fmt(v) {
	if (typeof v !== 'number') return String(v);
	if (!isFinite(v)) return '0';
	if (Number.isInteger(v)) return String(v);
	return String(Math.round(v * 1000) / 1000);
}

var uiRefs = null;
var panelEl = null;

/* 参数被外部重写（换角色 / 还原）后把控件刷成当前值 */
function refreshUI() {
	if (!uiRefs) return;
	var R = root();
	if (!R) return;
	uiRefs.forEach(function (rec) {
		var v = readVal(rec.g, rec.it, R);
		var a = rec.inputs[0], b = rec.inputs[1];
		if (!a) return;
		if (a.type === 'checkbox') a.checked = !!v;
		else if (a.type === 'range') {
			a.value = v;
			if (b) b.value = v;
		} else {
			a.value = v == null ? '' : v;
		}
	});
}

function build() {
	var R = root();
	if (!R) return null;

	var st = document.createElement('style');
	st.textContent = CSS;
	document.head.appendChild(st);

	var panel = el('div');
	panel.id = PANEL_ID;

	var head = el('h3');
	var title = el('span', null, LANG === 'zh' ? '参数设置' : 'Settings');
	var resetAll = el('button', null, LANG === 'zh' ? '全部还原' : 'Reset all');
	var close = el('button', null, LANG === 'zh' ? '关闭' : 'Close');
	head.appendChild(title);
	head.appendChild(resetAll);
	head.appendChild(close);
	panel.appendChild(head);

	var body = el('div', 'body');
	panel.appendChild(body);

	var refs = [];
	uiRefs = refs;

	SCHEMA.forEach(function (g) {
		if (!R[g.key]) return;

		var h4 = el('h4', null, LANG === 'zh' ? g.title : g.key);
		if (g.persist === false)
			h4.appendChild(el('em', null, LANG === 'zh' ? '选人后重置' : 'reset on pick'));
		body.appendChild(h4);

		g.items.forEach(function (it) {
			var v = readVal(g.key, it, R);
			var row = el('div', 'row');
			var id = itemId(g.key, it);
			row.setAttribute('data-id', id);

			var lab = el('label', null, LANG === 'zh' ? it.l : it.k);
			lab.appendChild(el('code', null, it.i != null ? it.k + '[' + it.i + ']' : it.k));
			lab.title = (LANG === 'zh' ? it.l + '  ' : '') + id;
			row.appendChild(lab);

			var rec = { g: g.key, it: it, persist: g.persist !== false, inputs: [] };

			if (it.t === 'bool') {
				var cb = document.createElement('input');
				cb.type = 'checkbox';
				cb.checked = !!v;
				cb.addEventListener('change', function () {
					writeVal(g.key, it, cb.checked, root());
					if (rec.persist) save();
				});
				row.appendChild(cb);
				rec.inputs.push(cb);
			} else if (it.t === 'color') {
				var cp = document.createElement('input');
				cp.type = 'color';
				cp.value = /^#[0-9a-f]{6}$/i.test(String(v)) ? v : '#dae5d6';
				cp.addEventListener('input', function () {
					writeVal(g.key, it, cp.value, root());
					if (rec.persist) save();
				});
				row.appendChild(cp);
				rec.inputs.push(cp);
			} else if (it.t === 'text') {
				var tx = document.createElement('input');
				tx.type = 'text';
				tx.value = v == null ? '' : v;
				tx.addEventListener('input', function () {
					writeVal(g.key, it, tx.value, root());
					if (rec.persist) save();
				});
				row.appendChild(tx);
				rec.inputs.push(tx);
			} else {
				var rg = document.createElement('input');
				rg.type = 'range';
				rg.min = it.min; rg.max = it.max; rg.step = it.step;
				rg.value = v;
				var nb = document.createElement('input');
				nb.type = 'number';
				nb.min = it.min; nb.max = it.max; nb.step = it.step;
				nb.value = v;
				rg.addEventListener('input', function () {
					var x = parseFloat(rg.value);
					nb.value = x;
					writeVal(g.key, it, x, root());
					if (rec.persist) save();
				});
				nb.addEventListener('change', function () {
					var x = parseFloat(nb.value);
					if (!isFinite(x)) return;
					rg.value = x;
					writeVal(g.key, it, x, root());
					if (rec.persist) save();
				});
				row.appendChild(rg);
				row.appendChild(nb);
				rec.inputs.push(rg, nb);
			}
			body.appendChild(row);
			refs.push(rec);
		});
	});

	body.appendChild(el('div', 'hint', LANG === 'zh'
		? '改动立即生效。「玩法/小人/满足度/污渍」按角色分别记住；「脚掌/角色」每次选人都回到该角色自己的数值。'
		: 'Changes apply live. Rules/tinies/ego/stain are remembered per character; paw always resets to the character\'s own values.'));

	close.addEventListener('click', function () { panel.classList.remove('open'); });

	resetAll.addEventListener('click', function () {
		var R2 = root();
		if (!R2) return;
		refs.forEach(function (r) {
			var dv = defaultOf(r.g, r.it);
			if (dv === undefined) return;
			writeVal(r.g, r.it, dv, R2);
		});
		try { localStorage.removeItem(storeKey()); } catch (e) {}
		save();
		refreshUI();
	});

	document.body.appendChild(panel);
	return panel;
}

function open() {
	if (!panelEl) panelEl = build();
	if (panelEl) {
		refreshUI();
		panelEl.classList.toggle('open');
	}
}

window.STOMP_SETTINGS = {
	open: open,
	applySaved: applySaved,
	refresh: refreshUI,
	storeKey: storeKey,
	charKey: charKey
};

/* ---------------- 挂到游戏加载流程上 ----------------
 * 角色 settings.json 由 apply_settings() 应用；我们在它之后立刻拍默认值快照，
 * 再叠上本角色存过的参数。这样"脚掌"永远是角色自带的数值。
 */
var armedApply = false;
var armedDone = false;

function onCharacterReady() {
	snapshot();
	applySaved();
	refreshUI();
}

function hookApply() {
	if (typeof window.apply_settings !== 'function') return false;
	if (armedApply) return true;
	armedApply = true;
	var orig = window.apply_settings;
	window.apply_settings = function (o) {
		var r = orig.apply(this, arguments);
		try { onCharacterReady(); } catch (e) {}
		return r;
	};
	return true;
}

function hookDone() {
	if (typeof window.done_loading !== 'function') return false;
	if (armedDone) return true;
	armedDone = true;
	var orig = window.done_loading;
	window.done_loading = function () {
		if (!armedApply || !DEFAULTS) {
			try { onCharacterReady(); } catch (e) {}
		}
		return orig.apply(this, arguments);
	};
	return true;
}

var tries = 0;
function arm() {
	var a = hookApply();
	var d = hookDone();
	if (a && d) return;
	if (++tries > 400) return;
	setTimeout(arm, 15);
}

arm();

/* 兜底：万一两个钩子都没抓到，至少把存过的参数应用上 */
window.addEventListener('load', function () {
	setTimeout(function () {
		if (!DEFAULTS) {
			try { onCharacterReady(); } catch (e) {}
		}
	}, 300);
});

/* ---------------- 工具栏按钮 ---------------- */

function attach() {
	var bar = document.getElementById('stomp-bar');
	if (!bar) { setTimeout(attach, 60); return; }
	if (document.getElementById('stomp-cfg-btn')) return;
	var b = document.createElement('button');
	b.type = 'button';
	b.id = 'stomp-cfg-btn';
	b.textContent = (LANG === 'zh') ? '设置' : 'Setup';
	b.title = (LANG === 'zh') ? '调整玩法 / 脚掌 / 小人 / 满足度参数' : 'Tune rules / paw / tinies / ego';
	b.addEventListener('click', function (e) {
		e.preventDefault();
		e.stopPropagation();
		open();
	});
	bar.insertBefore(b, bar.firstChild);
}

if (document.readyState === 'loading')
	document.addEventListener('DOMContentLoaded', attach);
else
	attach();

})();
