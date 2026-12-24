import { game, lib, ui } from "../noname.js";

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
	{
		name: "风之剑圣教学",
		width: 1086,
		height: 1448,
		chapters: [
			{ title: "技能入门", image: "wind-sword-saint-1.webp" },
			{ title: "三连击实战", image: "wind-sword-saint-2.webp" },
			{ title: "变招练习", image: "wind-sword-saint-3.webp" },
		],
	},
	{
		name: "狂战士教学",
		width: 1086,
		height: 1448,
		chapters: [
			{ title: "技能入门", image: "berserker-1.webp" },
			{ title: "伤害怎么算", image: "berserker-2.webp" },
			{ title: "要用撕裂吗", image: "berserker-3.webp" },
		],
	},
	{
		name: "神箭手教学",
		width: 1086,
		height: 1448,
		chapters: [
			{ title: "技能入门", image: "archer-1.webp" },
			{ title: "狙击实战", image: "archer-2.webp" },
			{ title: "圣盾怎么打", image: "archer-3.webp" },
		],
	},
	{
		name: "封印师教学",
		width: 1086,
		height: 1448,
		chapters: [
			{ title: "技能入门", image: "sealer-1.webp" },
			{ title: "火封实战", image: "sealer-2.webp" },
			{ title: "五系束缚", image: "sealer-3.webp" },
		],
	},
	{
		name: "暗杀者教学",
		width: 1086,
		height: 1448,
		chapters: [
			{ title: "技能入门", image: "assassin-1.webp" },
			{ title: "水影实战", image: "assassin-2.webp" },
			{ title: "潜行出击", image: "assassin-3.webp" },
		],
	},
	{
		name: "圣女教学",
		width: 1086,
		height: 1448,
		chapters: [
			{ title: "技能入门", image: "saint-1.webp" },
			{ title: "一牌四治疗", image: "saint-2.webp" },
			{ title: "怜悯接圣疗", image: "saint-3.webp" },
		],
	},
	{
		name: "瘟疫法师教学",
		width: 1086,
		height: 1448,
		chapters: [
			{ title: "技能总览", image: "plague-mage-1.webp" },
			{ title: "【瘟疫】压场教学", image: "plague-mage-2.webp" },
			{ title: "【死亡之触】爆发教学", image: "plague-mage-3.webp" },
			{ title: "【剧毒新星】收桌教学", image: "plague-mage-4.webp" },
			{ title: "实战循环与常见误区", image: "plague-mage-5.webp" },
		],
	},
];

export const type = "mode";
export default () => ({
	name: "comics",
	async start() {
		document.querySelector('meta[name="viewport"]')?.setAttribute("content", "width=device-width, initial-scale=1, viewport-fit=cover");
		lib.init.css(lib.assetURL + "layout/mode", "comics");
		const imagePath = lib.assetURL + "image/comics/";
		const screen = document.createElement("main");
		screen.className = "xingbei-comics";
		screen.innerHTML = `
			<header class="comic-header">
				<h1>星杯小漫画</h1>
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

		screen.querySelector(".comic-home").addEventListener("click", () => {
			sessionStorage.setItem(lib.configprefix + "returnToHome", true);
			game.reload();
		});
		directory.addEventListener("click", () => {
			reader.hidden = true;
			library.hidden = false;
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
