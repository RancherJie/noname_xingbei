const { readFileSync } = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const { test } = require("node:test");

function loadPack() {
    let pack;
    const players = [];
    const lib = {
        config: { background_speak: true },
        skill: { _heCheng: { filter: () => true, chooseButton: { select: 3 } } },
        filter: { cardDiscardable: () => true },
    };
    const status = {};
    const ui = { special: {}, discardPile: { childNodes: [] } };
    const game = {
        jiChuXiaoGuo: { all_xiaoGuo: ["_zhongDu", "_xuRuo", "_shengDun"] },
        playedAudio: [],
        async cardsDiscard(cards) { for (const card of cards) card.position = "d"; },
        playAudio(options) { this.playedAudio.push(options); },
        broadcastAll(callback, ...args) { callback(...args); },
        import(type, factory) {
            assert.equal(type, "extension");
            pack = factory(lib, game, ui, {
                zhanJi: () => game.stones,
                owner: card => card.owner,
                position: card => card.position,
                type: (card, player) => card.typesByPlayer?.get(player) ?? card.type,
            }, {}, status);
        },
        hasPlayer: predicate => players.some(predicate),
        countPlayer: predicate => players.filter(predicate).length,
        findPlayer: predicate => players.find(predicate),
        createCard2: name => ({ name, position: "s" }),
    };
    vm.runInNewContext(readFileSync(path.join(__dirname, "../extension.js"), "utf8"), { game });
    return { lib, game, status, ui, players, pack, skills: pack.package.skill.skill };
}

function player(group, side = true) {
    const hand = [];
    return {
        group, side, hand, expansions: [], linked: false, storage: {}, activeSkills: new Set(), money: 0,
        isIn: () => true,
        isLinked() { return this.linked; },
        addSkill(id) { this.activeSkills.add(id); },
        hasSkill(id) { return this.activeSkills.has(id); },
        removeSkill(id) { this.activeSkills.delete(id); delete this.storage[id]; },
        async hengZhi() { this.linked = true; },
        async chongZhi() { this.linked = false; },
        getCards() { return this.hand.slice(); },
        countCards() { return this.hand.length; },
        getExpansions() { return this.expansions.slice(); },
        async give(cards, target) {
            for (const card of cards) {
                assert.ok(this.hand.includes(card));
                this.hand.splice(this.hand.indexOf(card), 1);
                target.hand.push(card);
            }
        },
        chooseCard(zone, count) { return { forResultCards: async () => this.hand.slice(0, count) }; },
        countZhiShiWu() { return this.money; },
        async removeZhiShiWu(name, count) { this.money -= count; },
        addToExpansion(cards) {
            return { gaintag: new Set(), then: done => { this.expansions.push(...cards); done(); } };
        },
        lose(cards) {
            return {
                set() { return this; },
                then: done => {
                    for (const card of cards) {
                        this.expansions.splice(this.expansions.indexOf(card), 1);
                        card.position = "s";
                    }
                    done();
                },
            };
        },
    };
}

test("ZIP 导入可以读取扩展配置项", () => {
    const { pack } = loadPack();
    assert.deepEqual(Object.keys(pack.config), []);
});

test("角色姓名和称号独立翻译，条件使用浅金色", () => {
    const { pack } = loadPack();
    const { character, translate } = pack.package.character;
    const labels = {
        kessoku_hitori: ["后藤一里", "吉他英雄"],
        kessoku_nijika: ["伊地知虹夏", "下北泽小天使"],
        kessoku_ikuyo: ["喜多郁代", "归来去兮女士"],
        kessoku_ryo: ["山田凉", "屑贝斯手"],
    };
    for (const [id, [name, title]] of Object.entries(labels)) {
        assert.equal(translate[id], title);
        assert.equal(translate[character[id][0]], name);
    }
    assert.match(translate.kessoku_loan_info, /color:#E6B85C/);
    assert.match(translate.kessoku_shopping_info, /color:#A67C00'>【钱】/);
    for (const [key, text] of Object.entries(translate)) {
        if (key.endsWith("_info")) assert.doesNotMatch(text, /#836D1F|class='tiaoJian'/);
    }
});

test("借钱封锁已横置和未清债务的角色，到期只还一次", async () => {
    const { players, skills } = loadPack();
    const ryo = player("jiGroup"), hitori = player("xueGroup");
    players.push(ryo, hitori);
    const payment = {}, interest = {};
    ryo.hand.push(payment);
    hitori.hand.push(interest);
    const draw = { num: 1, getParent: () => ({}) };
    const loan = skills.kessoku_loan;
    assert.equal(loan.filter(draw, ryo), true);
    ryo.linked = true;
    await loan.content({ targets: [hitori], cards: [payment] }, draw, ryo);
    assert.equal(ryo.hand.length, 1);
    assert.equal(loan.filter(draw, ryo), false);
    ryo.linked = false;
    await loan.content({ targets: [hitori], cards: [payment] }, draw, ryo);
    assert.equal(ryo.isLinked(), true);
    assert.equal(ryo.hand.length, 0);
    assert.equal(loan.filter(draw, ryo), false);
    ryo.linked = false;
    assert.equal(loan.filter(draw, ryo), false, "其他技能的重置没有提前取消债务");
    await skills.kessoku_loan_due.content({}, {}, ryo);
    assert.equal(skills.kessoku_loan_due.filter({}, ryo), false);
    assert.equal(ryo.isLinked(), false);
    assert.equal(ryo.hand.length, 2);
    assert.equal(loan.filter(draw, ryo), true);
});

test("购物狂只替代本次购买的摸牌和普通购买台词", async () => {
    const { players, skills, pack, game, lib } = loadPack();
    const ryo = player("jiGroup"), purchase = {};
    ryo.name = "kessoku_ryo";
    const marker = path.basename(skills.kessoku_money.markimage);
    assert.ok(pack.files.skill.includes(marker));
    assert.equal(readFileSync(path.join(__dirname, "..", marker)).subarray(1, 4).toString(), "PNG");
    players.push(ryo, player("xueGroup"));
    ryo.money = 2;
    await skills.kessoku_shopping.content({}, purchase, ryo);
    assert.equal(ryo.money, 1);
    const actionVoice = skills.kessoku_action_voice;
    const purchaseEvent = { triggername: "gouMai" };
    assert.equal(actionVoice.content.constructor.name, "AsyncFunction");
    await actionVoice.content(purchaseEvent, purchase, ryo);
    assert.equal(game.playedAudio.length, 0);
    await actionVoice.content(purchaseEvent, {}, ryo);
    assert.equal(game.playedAudio[0].path, "ext:结束乐队/audio/action/kessoku_ryo/gouMai.mp3");
    assert.equal(game.playedAudio[0].spatialPlayer, ryo);
    lib.config.background_speak = false;
    await actionVoice.content(purchaseEvent, {}, ryo);
    assert.equal(game.playedAudio.length, 1);
    let cancelled = false;
    const draw = { cause: "teShuXingDong", num: 3, getParent: () => purchase, cancel() { cancelled = true; } };
    assert.equal(skills.kessoku_shopping_skip.filter(draw), true);
    assert.equal(skills.kessoku_shopping_skip.filter({ ...draw, cause: "damage" }), false);
    assert.equal(skills.kessoku_shopping_skip.filter({ ...draw, getParent: () => ({}) }), false);
    assert.equal(skills.kessoku_loan.filter(draw, ryo), false);
    skills.kessoku_shopping_skip.content({}, draw);
    assert.equal(cancelled, true);
});

test("吉他solo保留语音函数的作用域并取消能量增加", async () => {
    const { game, skills } = loadPack();
    const solo = skills.kessoku_solo;
    const hitori = player("xueGroup");
    const trigger = { cancel() { this.cancelled = true; } };
    assert.equal(solo.content.constructor.name, "AsyncFunction");
    await solo.content({}, trigger, hitori);
    assert.equal(trigger.cancelled, true);
    assert.equal(game.playedAudio[0].path, "ext:结束乐队/audio/skill/kessoku_solo.mp3");
    assert.equal(game.playedAudio[0].spatialPlayer, hitori);
});

test("社恐在基础效果放置前结算，按所选分支阻止放置或令队友摸牌", async () => {
    const { game, skills, players } = loadPack();
    const social = skills.kessoku_social;
    const hitori = player("xueGroup"), ally = player("shengGroup"), enemy = player("jiGroup", false);
    players.push(hitori, ally, enemy);
    assert.deepEqual(Array.from(social.trigger.player), ["addJiChuXiaoGuoBefore", "addToExpansionBefore"]);
    assert.equal(Boolean(social.filter({ cards: [{}], gaintag: ["kessoku_bass"] })), false);
    assert.equal(Boolean(social.filter({ cards: [], gaintag: ["_zhongDu"] })), false);

    const poison = { position: "o" };
    hitori.storage.zhongDu = [enemy];
    hitori.draw = async count => hitori.hand.push(...Array.from({ length: count }, () => ({})));
    let option = 0;
    hitori.chooseControl = choices => ({ set() { return this; }, forResultControl: async () => choices[option] });
    const incomingPoison = { cards: [poison], gaintag: ["_zhongDu"], source: enemy, cancel() { this.cancelled = true; } };
    assert.equal(social.filter(incomingPoison), true);
    await social.content({}, incomingPoison, hitori);
    assert.equal(incomingPoison.cancelled, true);
    assert.equal(hitori.hand.length, 2);
    assert.equal(hitori.storage.zhongDu.length, 0);
    assert.equal(poison.position, "d");

    option = 1;
    ally.draw = async count => ally.hand.push(...Array.from({ length: count }, () => ({})));
    hitori.chooseToDiscard = async (zone, count) => hitori.hand.splice(0, count);
    hitori.chooseTarget = (forced, prompt, filter) => {
        assert.equal(filter(null, hitori, hitori), false);
        assert.equal(filter(null, hitori, enemy), false);
        assert.equal(filter(null, hitori, ally), true);
        return { set() { return this; }, forResultTargets: async () => [ally] };
    };
    const incomingShield = { cards: [{}], gaintag: ["_shengDun"], cancel() { assert.fail("这项保留基础效果"); } };
    await social.content({}, incomingShield, hitori);
    assert.equal(hitori.hand.length, 1);
    assert.equal(ally.hand.length, 2);
    assert.deepEqual(game.playedAudio.map(audio => audio.path), [
        "ext:结束乐队/audio/skill/kessoku_social_remove.mp3",
        "ext:结束乐队/audio/skill/kessoku_social_draw.mp3",
    ]);
});

test("六弦贝斯转移同一张牌，并按新持有者的系别生效", async () => {
    const { players, skills } = loadPack();
    const kita = player("yongGroup"), ryo = player("jiGroup");
    players.push(kita, ryo);
    await skills.kessoku_guitar_question.content({}, { name: "gameDraw" }, kita);
    const [card] = kita.expansions;
    assert.ok(card);
    assert.equal(skills.kessoku_bass_draw.filter({}, kita), true);
    ryo.money = 3;
    assert.equal(skills.kessoku_collector.filter({}, ryo), true);
    await skills.kessoku_collector.content({}, {}, ryo);
    assert.deepEqual(ryo.expansions, [card]);
    assert.equal(ryo.money, 0);
    assert.equal(skills.kessoku_guitar_question.filter({ name: "lose", cards: [card] }, kita), true);
    assert.equal(skills.kessoku_bass_draw.filter({}, kita), false);
    assert.equal(skills.kessoku_bass_miss.filter({ yingZhan: false }, ryo), true);
    assert.equal(skills.kessoku_bass_miss.filter({ yingZhan: true }, ryo), false);
});

test("感动监听打出牌时机，并按出牌者实际使用的牌类别判定", () => {
    const { players, skills } = loadPack();
    const kita = player("yongGroup"), ally = player("shengGroup"), enemy = player("jiGroup", false);
    players.push(kita, enemy);
    const moved = skills.kessoku_moved;
    assert.equal(moved.trigger.player, "daChuPai");
    assert.equal(moved.filter({ card: { type: "faShu" } }, kita), false);
    players.push(ally);
    assert.equal(moved.filter({ card: { type: "gongJi" } }, kita), false);
    assert.equal(moved.filter({ skill: "kessoku_return" }, kita), false);
    const spell = { type: "gongJi", typesByPlayer: new Map([[kita, "faShu"]]) };
    assert.equal(moved.filter({ card: spell }, kita), true);
});

test("结束乐队在队友不足两人时仍可支付能量治疗", async () => {
    const { players, skills } = loadPack();
    const nijika = player("shengGroup"), ally = player("xueGroup"), enemy = player("jiGroup", false);
    players.push(nijika, ally, enemy);
    const band = skills.kessoku_band;
    let crystals = 0;
    let healing = 0;
    nijika.canBiShaShuiJing = () => crystals > 0;
    nijika.removeBiShaShuiJing = async () => { crystals--; };
    enemy.addZhiLiao = async count => { healing += count; };
    assert.equal(band.filter({}, nijika), false);
    crystals = 1;
    assert.equal(band.filter({}, nijika), true);
    nijika.chooseTarget = prompt => {
        assert.match(prompt, /获得治疗/);
        return { set() { return this; }, forResultTargets: async () => [] };
    };
    const cancelled = {};
    await band.cost(cancelled, {}, nijika);
    assert.equal(cancelled.result.bool, false);
    assert.equal(crystals, 1);
    nijika.chooseTarget = prompt => {
        assert.match(prompt, /获得治疗/);
        return { set() { return this; }, forResultTargets: async () => [enemy] };
    };
    const activated = {};
    await band.cost(activated, {}, nijika);
    assert.equal(activated.result.bool, true);
    assert.equal(activated.result.cost_data.length, 0);
    await band.content(activated.result, {}, nijika);
    assert.equal(crystals, 0);
    assert.equal(healing, 1);
});

test("合成按角色使用四颗星石、禁用或保留本体规则", () => {
    const { pack, lib, status, game } = loadPack();
    const hitori = player("xueGroup"), nijika = player("shengGroup"), ryo = player("jiGroup");
    hitori.addSkill("kessoku_solo");
    nijika.addSkill("kessoku_expressions");
    pack.precontent();
    pack.content();
    game.stones = ["baoShi", "shuiJing", "shuiJing"];
    const synthesis = lib.skill._heCheng;
    assert.equal(synthesis.filter({}, hitori), false);
    assert.equal(synthesis.filter({}, ryo), true);
    game.stones.push("baoShi");
    assert.equal(synthesis.filter({}, hitori), true);
    assert.equal(synthesis.filter({}, nijika), false);
    status.event = { player: hitori };
    assert.equal(synthesis.chooseButton.select(), 4);
    status.event.player = ryo;
    assert.equal(synthesis.chooseButton.select(), 3);
});
