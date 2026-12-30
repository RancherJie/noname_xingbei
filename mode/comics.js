import { game, lib, ui } from "../noname.js";

function role(name, prefix, titles) {
	return {
		name: name + "教学",
		width: 1086,
		height: 1448,
		chapters: titles.map((title, index) => ({ title, image: `${prefix}-${index + 1}.webp` })),
	};
}

const categories = [
	{
		name: "新手教学",
		width: 1024,
		height: 1536,
		chapters: [
			{ title: "五大阵营一眼看懂", image: "tutorial-1.webp" },
			{ title: "认识卡牌构成", image: "tutorial-2.webp" },
			{ title: "回合、行动与特殊行动", image: "tutorial-3.webp" },
			{ title: "攻击、应战与资源", image: "tutorial-4.webp" },
		],
	},
	role("风之剑圣", "wind-sword-saint", ["技能入门", "三连击实战", "变招练习"]),
	role("狂战士", "berserker", ["技能入门", "伤害怎么算", "要用撕裂吗"]),
	role("神箭手", "archer", ["技能入门", "狙击实战", "圣盾怎么打"]),
	role("封印师", "sealer", ["技能入门", "火封实战", "五系束缚"]),
	role("暗杀者", "assassin", ["技能入门", "水影实战", "潜行出击"]),
	role("圣女", "saint", ["技能入门", "一牌四治疗", "怜悯接圣疗"]),
	role("守护天使", "guardian-angel", ["技能入门", "解毒再上盾", "神之庇护"]),
	role("魔法少女", "magical-girl", ["技能入门", "魔弹接力", "魔爆冲击"]),
	role("魔剑士", "magic-swordsman", ["技能入门", "修罗连斩", "暗影流星"]),
	role("圣枪骑士", "holy-lancer", ["技能入门", "惩戒接天枪", "地枪加伤"]),
	role("元素师", "elementalist", ["技能入门", "冰冻实战", "点燃接月光"]),
	role("冒险家", "adventurer", ["技能入门", "欺诈实战", "偷天换日"]),
	role("瘟疫法师", "plague-mage", ["技能入门", "群攻怎么选", "死亡之触"]),
	role("仲裁者", "arbiter", ["技能入门", "判决天平", "末日审判"]),
	role("神官", "priest", ["技能入门", "神圣契约", "神圣领域"]),
	role("祈祷师", "prayer", ["技能入门", "符文实战", "双赐福"]),
	role("贤者", "sage", ["技能入门", "法术反弹", "法典对比", "治疗抵伤", "法典接反弹", "连续反弹"]),
	role("灵符师", "talisman-master", ["技能入门", "攒妖力", "百鬼夜行"]),
	role("剑帝", "sword-emperor", ["技能入门", "剑魂变换", "追击实战"]),
	role("格斗家", "fighter", ["技能入门", "自伤怎么算", "百式幻龙拳"]),
	role("勇者", "hero", ["技能入门", "禁断之力", "精疲力竭"]),
	role("灵魂术士", "soul-mage", ["技能入门", "灵魂震爆", "灵魂链接"]),
	role("血之巫女", "blood-maiden", ["技能入门", "同生共死", "逆流退场"]),
	role("蝶舞者", "butterfly-dancer", ["技能入门", "镜花水月", "倒逆之蝶"]),
	role("女武神", "valkyrie", ["技能入门", "追击实战", "军神威光"]),
	role("魔弓", "arcane-archer", ["技能入门", "魔贯冲击", "雷光散射"]),
	role("红莲骑士", "crimson-knight", ["技能入门", "血印实战", "热血沸腾"]),
	role("英灵人形", "relic-doll", ["技能入门", "翻纹实战", "蓄势迸发"]),
	role("魔枪", "dark-lancer", ["技能入门", "充盈连枪", "幻影星辰"]),
	role("苍炎魔女", "azure-witch", ["技能入门", "魔女之怒", "天火断空", "受伤响应"]),
	role("吟游诗人", "bard", ["技能入门", "永恒乐章", "连攒灵感", "不谐和弦"]),
	role("精灵射手", "elf-archer", ["技能入门", "五种元素箭", "祝福实战"]),
	role("阴阳师", "onmyoji", ["技能入门", "转换应战", "生命结界", "式神咒束"]),
	role("血色剑灵", "crimson-sword-spirit", ["技能入门", "赤色一闪", "庭院实战"]),
	role("月之女神", "moon-goddess", ["技能入门", "暗月斩", "美杜莎之眼", "苍白之月"]),
	role("圣弓", "holy-bow", ["技能入门", "进入圣煌", "圣光爆裂", "圣煌辉光炮"]),
	role("兽灵武士", "beast-samurai", ["技能入门", "一击无念", "逆反居合斩"]),
	role("圣殿骑士", "special-templar", ["技能入门", "圣印怎么花", "圣炎形态"]),
	role("圣庭检察士", "special-inquisitor", ["技能入门", "帮队友挡伤", "支援与换牌"]),
	role("原初之弓", "special-primal-bow", ["技能入门", "攒信仰实战", "圣光爆裂", "辉光炮翻面"]),
	role("星坠女巫", "special-starfall-witch", ["技能入门", "快速攒卢恩", "三种律法"]),
	role("战斗法师", "special-battle-mage", ["技能入门", "三次行动", "追加伤害"]),
	role("猎巫人", "special-witch-hunter", ["技能入门", "一刀收两瓶", "偷袭怎么选"]),
	role("女仆长", "special-head-maid", ["技能入门", "没打中怎么办", "风穴怎么用", "影牢实战"]),
	role("矜贵之女", "special-noble-lady", ["技能入门", "翻牌实战", "友情羁绊"]),
	role("噬神者", "special-god-eater", ["技能入门", "魔刃实战", "双刃收尾"]),
	role("染污者", "special-defiler", ["技能入门", "两刀攒戾气", "狂戾攻防"]),
	role("结界师", "special-barrier-mage", ["技能入门", "撤掉哪一张", "绝界给谁"]),
	role("神秘学者", "special-mystic-scholar", ["技能入门", "言灵怎么用", "追击怎么选"]),
	role("红衣主教", "special-cardinal", ["技能入门", "边打边治", "切换形态"]),
	role("铸律者", "special-law-forger", ["技能入门", "命中怎么算", "再攻一刀", "王权宝珠"]),
	role("记录者", "special-chronicler", ["技能入门", "遗迹论破", "史书怎么用"]),
	role("传教士", "special-missionary", ["技能入门", "传道实战", "路标支援"]),
	role("异教徒", "special-heretic", ["技能入门", "放逐实战", "翻面算伤"]),
	role("暴食少女", "special-gluttony-girl", ["技能入门", "甜点冲击", "魔弹怎么用"]),
	role("游击士", "special-ranger", ["技能入门", "同系追击", "子弹怎么选"]),
	role("剑之魔女", "special-sword-witch", ["技能入门", "三连击实战", "怎么续刀"]),
	role("节日魔导", "special-holiday-mage", ["技能入门", "法术怎么选", "法力护盾"]),
	role("萝莉番长", "special-little-boss", ["技能入门", "普通一刀", "独有技选人"]),
	role("贪婪少女", "special-greed-girl", ["技能入门", "黑洞接魔弹", "金库算账"]),
	role("灵熙之潮", "special-spirit-tide", ["技能入门", "中毒实战", "怒潮算伤"]),
	role("见习制片", "special-trainee-producer", ["技能入门", "雷击攒元子", "法术速查"]),
	role("捣蛋萝莉", "special-prankster", ["技能入门", "落空也能打", "集体翻牌"]),
	role("乐团首席", "special-concertmaster", ["技能入门", "新乐章实战", "怎样换音符"]),
	role("咒符师", "special-talisman-mage", ["技能入门", "存妖力实战", "冻天怎么选"]),
	role("圣仲裁者", "special-holy-arbiter", ["技能入门", "天平实战", "双盘审判", "用罪放牌"]),
	role("怠惰少女", "special-sloth-girl", ["技能入门", "躺平实战", "法术选择"]),
	role("嫉妒少女", "special-envy-girl", ["技能入门", "命中接魔弹", "没中怎么办"]),
	role("剑之子", "special-sword-child", ["技能入门", "三刀实战", "觉醒检定", "魔女在场"]),
	role("魔弓EX", "special-magic-archer-ex", ["技能入门", "狙击接追射", "认牌选招"]),
	role("大罪司教", "special-archbishop-of-sin", ["技能入门", "路标实战", "弃牌给谁", "路标与神谕"]),
	role("古神祭祀", "special-old-god-priestess", ["技能入门", "入梦实战", "梦兆增减", "梦境翻面"]),
];

export const type = "mode";
export default () => ({
	name: "comics",
	async start() {
		document.body.classList.add("comics-mode");
		document.querySelector('meta[name="viewport"]')?.setAttribute("content", "width=device-width, initial-scale=1, viewport-fit=cover");
		lib.init.css(lib.assetURL + "layout/mode", "comics");
		const imagePath = lib.assetURL + "image/comics/";
		const screen = document.createElement("main");
		screen.className = "xingbei-comics";
		screen.innerHTML = `
			<header class="comic-header">
				<h1>星杯小漫画</h1>
				<select class="comic-jump" aria-label="跳转到教学">
					<option value="" disabled selected>快速跳转</option>
				</select>
				<button type="button" class="comic-home">返回主页</button>
			</header>
			<section class="comic-library" aria-label="漫画目录"></section>
			<section class="comic-reader" aria-label="漫画阅读器" hidden>
				<nav class="comic-toolbar" aria-label="漫画阅读操作">
					<button type="button" class="comic-directory">目录</button>
					<button type="button" class="comic-previous">上一篇</button>
					<span class="comic-position" aria-live="polite"></span>
					<button type="button" class="comic-next">下一篇</button>
					<button type="button" class="comic-zoom" aria-pressed="false">放大</button>
				</nav>
				<article class="comic-page" tabindex="0" aria-label="漫画正文">
					<img alt="">
				</article>
			</section>`;

		const library = screen.querySelector(".comic-library");
		const jump = screen.querySelector(".comic-jump");
		const reader = screen.querySelector(".comic-reader");
		const directory = screen.querySelector(".comic-directory");
		const previous = screen.querySelector(".comic-previous");
		const position = screen.querySelector(".comic-position");
		const next = screen.querySelector(".comic-next");
		const zoom = screen.querySelector(".comic-zoom");
		const page = screen.querySelector(".comic-page");
		const image = page.querySelector("img");
		let category;
		let chapterIndex;
		let selectedCard;

		function showChapter(index) {
			chapterIndex = index;
			const chapter = category.chapters[index];
			image.width = category.width;
			image.height = category.height;
			image.alt = `${category.name}第 ${index + 1} 篇：${chapter.title}`;
			image.src = imagePath + chapter.image;
			position.textContent = `${index + 1} / ${category.chapters.length}`;
			position.setAttribute("aria-label", image.alt);
			previous.disabled = index === 0;
			next.disabled = index === category.chapters.length - 1;
			page.scrollTop = 0;
			page.scrollLeft = 0;
		}

		function setZoom(expanded) {
			page.classList.toggle("comic-enlarged", expanded);
			zoom.setAttribute("aria-pressed", String(expanded));
			zoom.textContent = expanded ? "适应宽度" : "放大";
		}

		for (const group of categories) {
			const section = document.createElement("section");
			jump.add(new Option(group.name, String(library.childElementCount)));
			const heading = document.createElement("h2");
			heading.textContent = group.name;
			const list = document.createElement("ul");
			list.className = "comic-grid";
			group.chapters.forEach((chapter, index) => {
				const item = document.createElement("li");
				const card = document.createElement("button");
				card.type = "button";
				card.className = "comic-card";
				const thumbnail = document.createElement("img");
				thumbnail.alt = "";
				thumbnail.width = group.width;
				thumbnail.height = group.height;
				thumbnail.loading = "lazy";
				thumbnail.src = imagePath + chapter.image;
				const title = document.createElement("span");
				title.textContent = `${index + 1}. ${chapter.title}`;
				card.append(thumbnail, title);
				card.addEventListener("click", () => {
					category = group;
					selectedCard = card;
					library.hidden = true;
					jump.hidden = true;
					reader.hidden = false;
					setZoom(false);
					showChapter(index);
					page.focus();
				});
				item.append(card);
				list.append(item);
			});
			section.append(heading, list);
			library.append(section);
		}

		jump.addEventListener("change", () => {
			library.scrollTop = library.children[jump.value].offsetTop;
			jump.selectedIndex = 0;
		});
		screen.querySelector(".comic-home").addEventListener("click", () => {
			sessionStorage.setItem(lib.configprefix + "returnToHome", true);
			game.reload();
		});
		directory.addEventListener("click", () => {
			reader.hidden = true;
			library.hidden = false;
			jump.hidden = false;
			selectedCard.focus();
		});
		previous.addEventListener("click", () => {
			showChapter(chapterIndex - 1);
			if (previous.disabled) page.focus();
		});
		next.addEventListener("click", () => {
			showChapter(chapterIndex + 1);
			if (next.disabled) page.focus();
		});
		zoom.addEventListener("click", () => setZoom(!page.classList.contains("comic-enlarged")));
		reader.addEventListener("keydown", event => {
			if (event.key === "Escape") directory.click();
		});
		// Keep game gestures from intercepting native touch scrolling.
		for (const gesture of ["touchstart", "touchmove", "touchend"]) {
			screen.addEventListener(gesture, event => event.stopPropagation(), { passive: true });
		}
		ui.window.append(screen);
		lib.init.onfree();
	},
});
