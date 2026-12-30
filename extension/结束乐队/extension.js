game.import("extension", function (lib, game, ui, get, ai, _status) {
    "use strict";

    const characters = {
        kessoku_hitori: ["kessoku_hitori_name","xueGroup",4,["kessoku_dark","kessoku_social","kessoku_hero","kessoku_busking","kessoku_solo","kessoku_theater","kessoku_action_voice"],["ext:结束乐队/kessoku_hitori.webp"]],
        kessoku_nijika: ["kessoku_nijika_name","shengGroup",3.5,["kessoku_guitar","kessoku_retort","kessoku_expressions","kessoku_beat","kessoku_angel","kessoku_band","kessoku_action_voice"],["ext:结束乐队/kessoku_nijika.webp"]],
        kessoku_ikuyo: ["kessoku_ikuyo_name","yongGroup",4,["kessoku_guitar_question","kessoku_moved","kessoku_return","kessoku_kitaan","kessoku_omelet","kessoku_vocals","kessoku_bass","kessoku_action_voice"],["ext:结束乐队/kessoku_ikuyo.webp"]],
        kessoku_ryo: ["kessoku_ryo_name","jiGroup",4.5,["kessoku_work","kessoku_grass","kessoku_shopping","kessoku_loan","kessoku_collector","kessoku_alone","kessoku_bass","kessoku_action_voice","kessoku_money"],["ext:结束乐队/kessoku_ryo.webp"]],
    };

    const translate = {
        kessoku_bass_card: "（专）【六弦贝斯】",
        kessoku_loan_due: "负债形态",
        kessoku_shopping_attack: "响应【购物狂】",
        kessoku_bass_miss: "被动【和音】",
        kessoku_bass_draw: "被动【逃走的吉他手】",
        kessoku_hitori: "吉他英雄",
        kessoku_hitori_name: "后藤一里",
        kessoku_dark: "被动【阴暗环境】",
        kessoku_dark_info: "<span style='color:#E6B85C'>（场上触发【中毒】后）</span>目标角色摸1张牌。<br><span style='color:#E6B85C'>（场上触发【虚弱】后）</span>你弃2张牌。",
        kessoku_social: "被动【社恐】",
        kessoku_social_info: "<span style='color:#E6B85C'>（基础效果以你为目标时）</span>选择一项。<br>· 你摸2张牌，移除该基础牌，本次基础效果不结算。<br>· 你弃1张牌，目标队友摸2张牌。",
        kessoku_hero: "被动【吉他英雄】",
        kessoku_hero_info: "<span style=\"color:#E6B85C\">（我方士气单次下降超过2点时）</span>按导致本次士气下降的伤害类型结算。<br><span style=\"color:#E6B85C\">（若为攻击伤害）</span>我方战绩区无视上限+1<span style=\"color:#E02B17\">【宝石】</span>。<br><span style=\"color:#E6B85C\">（若为法术伤害）</span>目标队友+1【治疗】，你+1<span class='lan'>【水晶】</span>。",
        kessoku_busking: "响应【单眼路演】",
        kessoku_busking_info: "<span style='color:#E6B85C'>（仅在【提炼】1颗星石时）</span>摸1张牌，弃2张牌。",
        kessoku_solo: "被动【吉他solo】",
        kessoku_solo_info: "你始终无法因其他角色的技能增加能量。<br><span style=\"color:#E6B85C\">（你执行【合成】）</span>改为消耗4颗星石。",
        kessoku_theater: "法术【脑内剧场】",
        kessoku_theater_info: "【X<span class='lan'>水晶</span>】<span style='color:#E6B85C'>（摸7−X张牌）</span>我方+1【星杯】。",
        kessoku_nijika: "下北泽小天使",
        kessoku_nijika_name: "伊地知虹夏",
        kessoku_guitar: "响应【吉他——！】",
        kessoku_guitar_info: "<span style='color:#E6B85C'>（你的【攻击行动】结束后）</span>目标队友弃1张牌。",
        kessoku_retort: "法术【吐槽役】",
        kessoku_retort_info: "<span style='color:#E6B85C'>（弃2张命格相同的牌）</span>目标角色+1【治疗】。",
        kessoku_expressions: "被动【颜艺】",
        kessoku_expressions_info: "你的能量上限−1，你不能执行【合成】。<br><span style=\"color:#E6B85C\">（你的回合结束时）</span>你弃1张牌。",
        kessoku_beat: "法术【节奏鼓点】",
        kessoku_beat_info: "<span style='color:#E6B85C'>（你的手牌少于3张）</span>目标队友弃1张牌，我方战绩区+1<span style='color:#E02B17'>【宝石】</span>。",
        kessoku_angel: "启动【下北泽大天使】",
        kessoku_angel_info: "<span style='color:#E02B17'>【宝石】</span>你+1<span style='color:#0C9CE6'>【水晶】</span>，选择一项。<br>· 我方所有角色各弃1张牌，对方所有角色各+1【治疗】。<br>· 我方所有角色各+1【治疗】，对方所有角色各弃1张牌。",
        kessoku_band: "启动【结束乐队(?)】",
        kessoku_band_info: "<span style='color:#0C9CE6'>【水晶】</span>2名队友各选自己1张手牌并【交换】，目标角色+1【治疗】。",
        kessoku_ikuyo: "归来去兮女士",
        kessoku_ikuyo_name: "喜多郁代",
        kessoku_guitar_question: "被动【吉他？】",
        kessoku_guitar_question_info: "游戏开始时，你拥有<span style=\"color:#8566A8\">【六弦贝斯】</span>。<span style=\"color:#E6B85C\">（失去</span><span style=\"color:#8566A8\">【六弦贝斯】</span><span style=\"color:#E6B85C\">时）</span>你弃1张牌。",
        kessoku_moved: "响应【感动~】",
        kessoku_moved_info: "<span style='color:#E6B85C'>（你使用法术牌时）</span>目标队友弃1张牌。",
        kessoku_return: "法术【归来去兮】",
        kessoku_return_info: "<span style='color:#E6B85C'>（弃2张牌【展示】）</span>对目标对手造成1点法术伤害③。若支付弃牌费用前你的手牌少于3张，摸1张牌，本次伤害+1。",
        kessoku_kitaan: "响应【キターン！】",
        kessoku_kitaan_info: "<span style=\"color:#E6B85C\">（你展示弃牌时，若其中包含【圣光】或【暗灭】）</span>对所有敌方角色各造成1点法术伤害。",
        kessoku_omelet: "法术【奇迹~ 心动☆ 蛋包饭】",
        kessoku_omelet_info: "<span style=\"color:#E02B17\">【宝石】</span>目标队友选择以下两项，按选择顺序执行。<br>· 弃1张牌。<br>· 从弃牌堆获得1张【中毒】，加入手牌。<br>· 选择1名对手，对其造成1点法术伤害③。",
        kessoku_vocals: "响应【主唱】",
        kessoku_vocals_info: "<span style='color:#0C9CE6'>【水晶】</span><span style='color:#E6B85C'>（每当有角色造成法术伤害时③）</span>本次伤害+1。",
        kessoku_ryo: "屑贝斯手",
        kessoku_ryo_name: "山田凉",
        kessoku_money: "指示物【钱】",
        kessoku_money_info: "山田凉专属指示物，上限为3。",
        kessoku_work: "响应【打工】",
        kessoku_work_info: "<span style='color:#E6B85C'>（主动攻击命中时②）</span>+1<span style='color:#A67C00'>【钱】</span>。",
        kessoku_grass: "被动【吃草】",
        kessoku_grass_info: "<span style='color:#E6B85C'>（每当</span><span style='color:#A67C00'>【钱】</span><span style='color:#E6B85C'>下降至0时）</span>我方士气−1。",
        kessoku_shopping: "响应【购物狂】",
        kessoku_shopping_info: "<span style='color:#E6B85C'>（执行【购买】时，移除1</span><span style='color:#A67C00'>【钱】</span><span style='color:#E6B85C'>）</span>以该支付取代摸3张牌。<br><span style='color:#E6B85C'>（主动攻击前①，移除1</span><span style='color:#A67C00'>【钱】</span><span style='color:#E6B85C'>）</span>本次攻击伤害+1。",
        kessoku_loan: "响应【借钱】",
        kessoku_loan_info: "<span style=\"color:#E6B85C\">（你摸牌前，若未【横置】，将X张手牌交给1名血系队友，X＜3）</span>【横置】进入<span style=\"color:#537D28\">【负债形态】</span>。<span style=\"color:#E6B85C\">（你的下个回合开始时）</span>【重置】，该队友将X+1张手牌交给你。",
        kessoku_collector: "法术【收藏家】",
        kessoku_collector_info: "<span style='color:#E6B85C'>（移除3</span><span style='color:#A67C00'>【钱】</span><span style='color:#E6B85C'>）</span>将场上的<span style='color:#8566A8'>【六弦贝斯】</span>放置在自己面前。",
        kessoku_alone: "法术【独来独往】",
        kessoku_alone_info: "<span style=\"color:#E02B17\">【宝石】</span>摸或弃1张牌，+1<span style=\"color:#A67C00\">【钱】</span>，+1【攻击行动】。",
        kessoku_bass: "专属【六弦贝斯】",
        kessoku_bass_info: "此牌全场唯一。<br><span class='greentext'>被动【逃走的吉他手】</span><br><span style='color:#E6B85C'>（持有者为咏系角色，且其回合结束时）</span>目标我方角色摸1张牌。<br><span class='greentext'>被动【和音】</span><br><span style='color:#E6B85C'>（持有者为技系角色，主动攻击未命中时②）</span>+1【攻击行动】。",
    };

    const money = "kessoku_money";
    const bass = "kessoku_bass";
    const debt = "kessoku_loan_due";
    const voiceLines = {
        "skill/kessoku_dark_poison": "这边暗一点，应该没人注意到吧。",
        "skill/kessoku_dark_weakness": "怎、怎么我也跟着没力气了……",
        "skill/kessoku_social_remove": "那个……能不能当我没来过？",
        "skill/kessoku_social_draw": "我能帮的……大概就这些了。",
        "skill/kessoku_hero_attack": "大家听我这一拍！",
        "skill/kessoku_hero_spell": "还站得稳吗？跟着我的琴声。",
        "skill/kessoku_busking": "只睁一只眼，观众就少了一半……",
        "skill/kessoku_solo": "谢谢……这段我想自己来。",
        "skill/kessoku_theater": "等、等一下，我连谢幕词都想好了！",
        "action/kessoku_hitori/gouMai": "钱放这儿，我可以走了吗？",
        "action/kessoku_hitori/tiLian": "我在角落慢慢弄就好。",
        "action/kessoku_hitori/heCheng": "这个……可以放在排练室吗？",
        "skill/kessoku_guitar": "听着鼓点，接下去！",
        "skill/kessoku_retort": "倒下也算休息啊？来，手给我。",
        "skill/kessoku_expressions": "别拍！我脸还没收回来呢！",
        "skill/kessoku_beat": "一、二、三、四！跟上！",
        "skill/kessoku_angel_enemies": "先停一下！那边受伤的也过来。",
        "skill/kessoku_angel_allies": "到我这边来。先把气喘匀！",
        "skill/kessoku_band": "你俩把不顺手的换一下。来，下一遍！",
        "action/kessoku_nijika/gouMai": "把收据带上，回去还要算团费。",
        "action/kessoku_nijika/tiLian": "先攒一点。后面还有力气活儿呢。",
        "skill/kessoku_guitar_gain": "我把指法练熟了！诶，这个低音正常吗？",
        "skill/kessoku_guitar_lose": "欸，它真的是贝斯？我连和弦都背好了！",
        "skill/kessoku_moved": "诶，刚刚那一下好帅！我也来！",
        "skill/kessoku_return": "我回来了。接下来的部分交给我吧！",
        "skill/kessoku_kitaan": "笑一下嘛！我都看见你啦！",
        "skill/kessoku_omelet": "请慢用！小心烫，刚从锅里出来呢。",
        "skill/kessoku_vocals": "抬头。下一句交给我！",
        "skill/kessoku_bass_draw": "谢幕之前，再送你一小段！",
        "action/kessoku_ikuyo/gouMai": "可以买两份吗？另一份我想带给朋友。",
        "action/kessoku_ikuyo/tiLian": "好亮呀！这个颜色蛮适合做舞台灯的。",
        "action/kessoku_ikuyo/heCheng": "真的做成了！可以一起拍张照吗？",
        "skill/kessoku_work": "打卡。记我一份工钱。",
        "skill/kessoku_grass": "今天省饭钱。明天也省。",
        "skill/kessoku_shopping": "这笔算器材费。伙食费下个月再算。",
        "skill/kessoku_shopping_attack": "再加一点预算。把音量开大。",
        "skill/kessoku_loan": "先押你那儿。下轮结账。",
        "skill/kessoku_loan_due": "账本带了。就差你那份。",
        "skill/kessoku_collector": "弦旧了点。正好，我喜欢。",
        "skill/kessoku_alone": "下一段我自己弹。",
        "skill/kessoku_bass_miss": "弹空了。再来一下。",
        "action/kessoku_ryo/gouMai": "这个能分期吗？……我替朋友问的。",
        "action/kessoku_ryo/tiLian": "成色不错。",
        "action/kessoku_ryo/heCheng": "奖杯归你们。奖金有吗？",
    };
    for (const [clip, line] of Object.entries(voiceLines)) {
        translate["#ext:结束乐队/audio/" + clip] = line;
    }

    function voicePath(clip) {
        return "ext:结束乐队/audio/" + clip + ".mp3";
    }

    function playVoice(player, clip) {
        game.broadcastAll(function (path, speaker) {
            if (!lib.config.background_speak) return;
            game.playAudio({ path, spatialPlayer: speaker, addVideo: false, onError() {} });
        }, voicePath(clip), player);
    }

    function teammate(card, player, target) {
        return target !== player && target.side === player.side;
    }

    function enemy(card, player, target) {
        return target.side !== player.side;
    }

    function bloodTeammate(card, player, target) {
        return target !== player && target.side === player.side && target.group === "xueGroup";
    }

    async function discard(player, count, prompt) {
        if (player.isIn() && player.countCards("h", card => lib.filter.cardDiscardable(card, player)) >= count) {
            await player.chooseToDiscard("h", count, true, prompt);
        }
    }

    function availableBass() {
        return game.findPlayer(target => target.getExpansions(bass).length > 0);
    }

    async function placeBass(player, card) {
        const next = player.addToExpansion([card], "gain2");
        next.gaintag.add(bass);
        await next;
    }

    function skillActor(event) {
        for (let current = event.getParent(1, true); current; current = current.getParent(1, true)) {
            if (current.name === "useCard" && !current.skill) continue;
            if (current.player && lib.skill[current.skill || current.name]) return current.player;
        }
    }

    function installSynthesisRules() {
        const synthesis = lib.skill._heCheng;
        if (!synthesis?.chooseButton || synthesis.kessokuRules) return;
        const originalFilter = synthesis.filter;
        const originalSelect = synthesis.chooseButton.select;
        synthesis.filter = function (event, player) {
            if (player.hasSkill("kessoku_expressions")) return false;
            if (player.hasSkill("kessoku_solo") && get.zhanJi(player.side).length < 4) return false;
            return originalFilter.call(this, event, player);
        };
        synthesis.chooseButton.select = function (...args) {
            if (_status.event.player?.hasSkill("kessoku_solo")) return 4;
            return typeof originalSelect === "function" ? originalSelect.apply(this, args) : originalSelect;
        };
        synthesis.kessokuRules = true;
    }

    function handCanDiscard(player, card, skill) {
        return player.getCards("h").includes(card) && lib.filter.cardDiscardable(card, player, skill);
    }

    const skills = {
        kessoku_action_voice: {
            audio: false,
            charlotte: true,
            silent: true,
            forced: true,
            lastDo: true,
            trigger: { player: ["gouMai", "tiLian", "heCheng"] },
            async content(event, trigger, player) {
                const action = event.triggername;
                if (action === "gouMai" && trigger.kessokuPaidPurchase) return;
                for (const id of [player.name, player.name1, player.name2]) {
                    const clip = "action/" + id + "/" + action;
                    if (voiceLines[clip]) {
                        playVoice(player, clip);
                        break;
                    }
                }
            },
        },
        kessoku_dark: {
            audio: [voicePath("skill/kessoku_dark_poison"), voicePath("skill/kessoku_dark_weakness")],
            logAudio(trigger) { return voicePath(trigger?.name === "_xuRuo" ? "skill/kessoku_dark_weakness" : "skill/kessoku_dark_poison"); },
            forced: true,
            trigger: { global: ["_zhongDuAfter", "_xuRuoAfter"] },
            async content(event, trigger, player) {
                if (trigger.name === "_xuRuo") {
                    await discard(player, 2, "阴暗环境：弃2张牌");
                    return;
                }
                const targets = await player.chooseTarget(true, "阴暗环境：令1名角色摸1张牌")
                    .set("ai", target => get.attitude(_status.event.player, target)).forResultTargets();
                if (targets?.[0]?.isIn()) await targets[0].draw();
            },
        },
        kessoku_social: {
            audio: [voicePath("skill/kessoku_social_remove"), voicePath("skill/kessoku_social_draw")],
            logAudio() { return false; },
            forced: true,
            trigger: { player: ["addJiChuXiaoGuoBefore", "addToExpansionBefore"] },
            filter(event) {
                return event.cards?.length > 0 && event.gaintag?.some(tag =>
                    game.jiChuXiaoGuo.all_xiaoGuo.includes(tag) || lib.skill[tag]?.tag?.jiChuXiaoGuo);
            },
            async content(event, trigger, player) {
                const choices = ["摸2张牌并移除基础牌"];
                if (game.hasPlayer(target => teammate(null, player, target))) choices.push("弃1张牌，令目标队友摸2张牌");
                const choice = choices.length === 1 ? choices[0] : await player.chooseControl(choices)
                    .set("prompt", "社恐：选择一项")
                    .set("ai", () => _status.event.player.countEmptyCards() >= 2 ? 0 : 1).forResultControl();
                playVoice(player, choice === choices[0] ? "skill/kessoku_social_remove" : "skill/kessoku_social_draw");
                if (choice === choices[0]) {
                    trigger.cancel();
                    const poison = player.storage.zhongDu;
                    if (trigger.gaintag.includes("_zhongDu") && Array.isArray(poison) &&
                        poison.length > player.getExpansions("_zhongDu").length && poison.at(-1) === trigger.source) {
                        poison.pop();
                    }
                    await player.draw(2);
                    for (const card of trigger.cards) {
                        const owner = get.owner(card);
                        if (owner) await owner.lose([card], ui.discardPile).set("visible", true);
                        else if (get.position(card, true) !== "d") await game.cardsDiscard([card]);
                    }
                    return;
                }
                await discard(player, 1, "社恐：弃1张牌");
                const targets = await player.chooseTarget(true, "社恐：令1名队友摸2张牌", teammate)
                    .set("ai", target => get.attitude(_status.event.player, target)).forResultTargets();
                if (targets?.[0]?.isIn()) await targets[0].draw(2);
            },
        },
        kessoku_hero: {
            audio: [voicePath("skill/kessoku_hero_attack"), voicePath("skill/kessoku_hero_spell")],
            logAudio(trigger) { return voicePath(trigger?.faShu ? "skill/kessoku_hero_spell" : "skill/kessoku_hero_attack"); },
            forced: true,
            trigger: { global: "changeShiQiEnd" },
            filter(event, player) {
                return event.side === player.side && event.num < -2 && event.cause === "damage";
            },
            async content(event, trigger, player) {
                if (!trigger.faShu) {
                    const gain = player.changeZhanJi("baoShi", 1);
                    gain.num = 1;
                    gain.yiChu = false;
                    await gain;
                    return;
                }
                if (game.hasPlayer(target => teammate(null, player, target))) {
                    const targets = await player.chooseTarget(true, "吉他英雄：令1名队友+1【治疗】", teammate)
                        .set("ai", target => get.attitude(_status.event.player, target)).forResultTargets();
                    if (targets?.[0]?.isIn()) await targets[0].addZhiLiao(1);
                }
                await player.addNengLiang("shuiJing", 1);
            },
        },
        kessoku_busking: {
            audio: voicePath("skill/kessoku_busking"),
            trigger: { player: "_tiLian_backupEnd" },
            filter(event) {
                return event.links?.length === 1;
            },
            async content(event, trigger, player) {
                await player.draw();
                await discard(player, 2, "单眼路演：弃2张牌");
            },
        },
        kessoku_solo: {
            audio: voicePath("skill/kessoku_solo"),
            forced: true,
            popup: false,
            trigger: { player: "changeNengLiangBefore" },
            filter(event, player) {
                const actor = event.num > 0 && skillActor(event);
                return !!actor && actor !== player;
            },
            async content(event, trigger, player) {
                playVoice(player, "skill/kessoku_solo");
                trigger.cancel();
            },
        },
        kessoku_theater: {
            audio: voicePath("skill/kessoku_theater"),
            type: "faShu",
            enable: "faShu",
            filter(event, player) {
                return player.countNengLiangAll() > 0;
            },
            async content(event, trigger, player) {
                const max = Math.min(7, player.countNengLiangAll());
                if (!max) return;
                const options = Array.from({ length: max }, (_, index) => String(index + 1));
                const count = Number(await player.chooseControl(options).set("prompt", "脑内剧场：选择支付的星石数量")
                    .set("kessokuMax", max)
                    .set("ai", () => Math.max(0, Math.min(_status.event.kessokuMax - 1, 6 - _status.event.player.countEmptyCards())))
                    .forResultControl());
                if (!options.includes(String(count))) return;
                for (let paid = 0; paid < count; paid++) {
                    if (!player.canBiShaShuiJing()) return;
                    await player.removeBiShaShuiJing();
                }
                if (count < 7) await player.draw(7 - count);
                await player.changeXingBei(1);
            },
            ai: { order: 5, result: { player: 1 } },
        },
        kessoku_guitar: {
            audio: voicePath("skill/kessoku_guitar"),
            trigger: { player: ["useCardAfter", "useSkillAfter"] },
            filter(event, player) {
                const action = event.getParent(1, true);
                if (!action?.action || action.player !== player || !["gongJi", "gongJiOrFaShu"].includes(action.name)) return false;
                const isAttack = event.card ? get.type(event.card) === "gongJi" && event.yingZhan !== true :
                    lib.skill[event.skill]?.type === "gongJi";
                return isAttack && game.hasPlayer(target => teammate(null, player, target));
            },
            async cost(event, trigger, player) {
                event.result = await player.chooseTarget("吉他——！：令1名队友弃1张牌", teammate)
                    .set("ai", target => get.attitude(_status.event.player, target)).forResult();
            },
            async content(event) {
                if (event.targets?.[0]) await discard(event.targets[0], 1, "吉他——！：弃1张牌");
            },
        },
        kessoku_retort: {
            audio: voicePath("skill/kessoku_retort"),
            type: "faShu",
            enable: "faShu",
            discard: false,
            lose: false,
            position: "h",
            selectCard: 2,
            filter(event, player) {
                const cards = player.getCards("h", card => lib.filter.cardDiscardable(card, player, "kessoku_retort"));
                return cards.some((card, index) => cards.slice(index + 1).some(other => get.mingGe(card) === get.mingGe(other)));
            },
            filterCard(card, player) {
                return lib.filter.cardDiscardable(card, player, "kessoku_retort") &&
                    (!ui.selected.cards.length || get.mingGe(ui.selected.cards[0]) === get.mingGe(card));
            },
            filterTarget: true,
            async content(event, trigger, player) {
                const cards = event.cards || [];
                if (cards.length !== 2 || !cards.every(card => handCanDiscard(player, card, "kessoku_retort")) ||
                    get.mingGe(cards[0]) !== get.mingGe(cards[1])) return;
                await player.discard(cards);
                if (event.target?.isIn()) await event.target.addZhiLiao(1);
            },
            ai: { order: 3, result: { target: 1 } },
        },
        kessoku_expressions: {
            audio: voicePath("skill/kessoku_expressions"),
            forced: true,
            mod: {
                maxNengLiang(player, count) { return count - 1; },
            },
            trigger: { player: "phaseEnd" },
            async content(event, trigger, player) {
                await discard(player, 1, "颜艺：弃1张牌");
            },
        },
        kessoku_beat: {
            audio: voicePath("skill/kessoku_beat"),
            type: "faShu",
            enable: "faShu",
            filter(event, player) {
                return player.countCards("h") < 3 && game.hasPlayer(target => teammate(null, player, target));
            },
            filterTarget: teammate,
            async content(event, trigger, player) {
                if (event.target) await discard(event.target, 1, "节奏鼓点：弃1张牌");
                await player.addZhanJi("baoShi", 1);
            },
            ai: { order: 4, result: { player: 1 } },
        },
        kessoku_angel: {
            audio: [voicePath("skill/kessoku_angel_enemies"), voicePath("skill/kessoku_angel_allies")],
            logAudio() { return false; },
            type: "qiDong",
            trigger: { player: "qiDong" },
            filter(event, player) { return player.canBiShaBaoShi(); },
            async content(event, trigger, player) {
                if (!player.canBiShaBaoShi()) return;
                await player.removeBiShaBaoShi();
                await player.addNengLiang("shuiJing", 1);
                const options = ["我方各弃1张牌，对方各+1【治疗】", "我方各+1【治疗】，对方各弃1张牌"];
                const choice = await player.chooseControl(options).set("prompt", "下北泽大天使：选择一项").forResultControl();
                playVoice(player, choice === options[0] ? "skill/kessoku_angel_enemies" : "skill/kessoku_angel_allies");
                const discardSide = choice === options[0] ? player.side : !player.side;
                for (const side of [player.side, !player.side]) {
                    const targets = game.filterPlayer(target => target.side === side).sortBySeat(player);
                    for (const target of targets) {
                        if (!target.isIn()) continue;
                        if (side === discardSide) await discard(target, 1, "下北泽大天使：弃1张牌");
                        else await target.addZhiLiao(1);
                    }
                }
            },
            ai: { baoShi: true },
        },
        kessoku_band: {
            audio: voicePath("skill/kessoku_band"),
            type: "qiDong",
            trigger: { player: "qiDong" },
            filter(event, player) { return player.canBiShaShuiJing(); },
            async cost(event, trigger, player) {
                let pair = [];
                if (game.countPlayer(target => teammate(null, player, target)) >= 2) {
                    pair = await player.chooseTarget(2, "结束乐队(?)：选择要交换手牌的2名队友", teammate).forResultTargets();
                    if (pair?.length !== 2) {
                        event.result = { bool: false };
                        return;
                    }
                }
                const heal = await player.chooseTarget("结束乐队(?)：选择获得治疗的角色")
                    .set("ai", target => get.attitude(_status.event.player, target)).forResultTargets();
                event.result = heal?.length ? { bool: true, targets: heal, cost_data: pair } : { bool: false };
            },
            async content(event, trigger, player) {
                const [first, second] = event.cost_data || [];
                const heal = event.targets?.[0];
                if (!heal?.isIn() || !player.canBiShaShuiJing()) return;
                await player.removeBiShaShuiJing();
                if (first?.isIn() && second?.isIn() && first.countCards("h") && second.countCards("h")) {
                    const gaveFirst = await first.chooseCard("h", 1, true, "结束乐队(?)：选择自己要交换的1张手牌").forResultCards();
                    const gaveSecond = await second.chooseCard("h", 1, true, "结束乐队(?)：选择自己要交换的1张手牌").forResultCards();
                    if (first.isIn() && second.isIn() && first.getCards("h").includes(gaveFirst?.[0]) &&
                        second.getCards("h").includes(gaveSecond?.[0])) {
                        await first.swapHandcards(second, gaveFirst, gaveSecond);
                    }
                }
                if (heal.isIn()) await heal.addZhiLiao(1);
            },
            ai: { shuiJing: true },
        },
        kessoku_guitar_question: {
            audio: [voicePath("skill/kessoku_guitar_gain"), voicePath("skill/kessoku_guitar_lose")],
            logAudio(trigger) { return voicePath(trigger?.name === "lose" ? "skill/kessoku_guitar_lose" : "skill/kessoku_guitar_gain"); },
            forced: true,
            trigger: { global: "gameDrawAfter", player: "loseAfter" },
            filter(event, player) {
                if (event.name === "lose") {
                    return !player.getExpansions(bass).length && event.cards?.some(card => card.name === "kessoku_bass_card");
                }
                return !game.kessokuBassDealt;
            },
            async content(event, trigger, player) {
                if (trigger.name === "lose") {
                    if (player.isIn()) await discard(player, 1, "吉他？：弃1张牌");
                    return;
                }
                if (game.kessokuBassDealt) return;
                game.kessokuBassDealt = true;
                await placeBass(player, game.createCard2("kessoku_bass_card", "", ""));
            },
        },
        kessoku_moved: {
            audio: voicePath("skill/kessoku_moved"),
            trigger: { player: "daChuPai" },
            filter(event, player) {
                return !!event.card && get.type(event.card, player) === "faShu" && game.hasPlayer(target => teammate(null, player, target));
            },
            async cost(event, trigger, player) {
                event.result = await player.chooseTarget("感动~：令1名队友弃1张牌", teammate)
                    .set("ai", target => get.attitude(_status.event.player, target)).forResult();
            },
            async content(event) {
                if (event.targets?.[0]) await discard(event.targets[0], 1, "感动~：弃1张牌");
            },
        },
        kessoku_return: {
            audio: voicePath("skill/kessoku_return"),
            type: "faShu",
            enable: "faShu",
            discard: false,
            lose: false,
            position: "h",
            selectCard: 2,
            filter(event, player) {
                return player.countCards("h", card => lib.filter.cardDiscardable(card, player, "kessoku_return")) >= 2;
            },
            filterCard(card, player) { return lib.filter.cardDiscardable(card, player, "kessoku_return"); },
            filterTarget: enemy,
            async content(event, trigger, player) {
                const cards = event.cards || [];
                if (cards.length !== 2 || !cards.every(card => handCanDiscard(player, card, "kessoku_return"))) return;
                const boost = player.countCards("h") < 3;
                await player.discard(cards).set("showCards", true);
                if (boost && player.isIn()) await player.draw();
                if (event.target?.isIn()) await event.target.faShuDamage(boost ? 2 : 1, player, "nocard");
            },
            ai: { order: 4, result: { target: -1 } },
        },
        kessoku_kitaan: {
            audio: voicePath("skill/kessoku_kitaan"),
            trigger: { player: "showCardsAfter" },
            filter(event) {
                return event.discard === true && event.cards?.some(card => card.name === "shengGuang" || get.xiBie(card) === "an" && get.type(card) === "gongJi");
            },
            async content(event, trigger, player) {
                const targets = game.filterPlayer(target => enemy(null, player, target)).sortBySeat(player);
                for (const target of targets) {
                    if (target.isIn()) await target.faShuDamage(1, player, "nocard");
                }
            },
        },
        kessoku_omelet: {
            audio: voicePath("skill/kessoku_omelet"),
            type: "faShu",
            enable: "faShu",
            filter(event, player) {
                return player.canBiShaBaoShi() && game.hasPlayer(target => teammate(null, player, target));
            },
            filterTarget: teammate,
            async content(event, trigger, player) {
                const target = event.target;
                if (!target?.isIn() || !player.canBiShaBaoShi()) return;
                await player.removeBiShaBaoShi();
                const discardOption = "弃1张牌";
                const poisonOption = "从弃牌堆获得1张【中毒】";
                const damageOption = "对1名对手造成1点法术伤害";
                const options = [discardOption, poisonOption, damageOption];
                const first = await target.chooseControl(options).set("prompt", "蛋包饭：选择先执行的一项").forResultControl();
                if (!options.includes(first)) return;
                const second = await target.chooseControl(options.filter(option => option !== first))
                    .set("prompt", "蛋包饭：选择再执行的一项").forResultControl();
                for (const choice of [first, second]) {
                    if (!target.isIn()) break;
                    if (choice === discardOption) {
                        await discard(target, 1, "蛋包饭：弃1张牌");
                    } else if (choice === poisonOption) {
                        const pool = Array.from(ui.discardPile.childNodes).filter(card => card.name === "zhongDu");
                        if (!pool.length) continue;
                        const chosen = pool.length === 1 ? pool[0] :
                            (await target.chooseButton(["蛋包饭：选择1张【中毒】", pool], true).forResultLinks())?.[0];
                        if (chosen?.parentNode === ui.discardPile) await target.gain(chosen, "gain2");
                    } else if (choice === damageOption && game.hasPlayer(other => enemy(null, target, other))) {
                        const targets = await target.chooseTarget(true, "蛋包饭：选择1名承受法术伤害的对手", enemy)
                            .set("ai", other => -get.attitude(_status.event.player, other)).forResultTargets();
                        if (targets?.[0]?.isIn()) await targets[0].faShuDamage(1, target, "nocard");
                    }
                }
            },
            ai: { baoShi: true, order: 4, result: { target: 1 } },
        },
        kessoku_vocals: {
            audio: voicePath("skill/kessoku_vocals"),
            trigger: { global: "zaoChengShangHai" },
            filter(event, player) {
                return event.faShu === true && !!event.source && event.num > 0 && player.canBiShaShuiJing();
            },
            async content(event, trigger, player) {
                if (!player.canBiShaShuiJing()) return;
                await player.removeBiShaShuiJing();
                trigger.num++;
            },
            check(event, player) { return get.attitude(player, event.player) < 0; },
        },
        kessoku_money: {
            markimage: "extension/结束乐队/mark_kessoku_money.png",
            intro: { name: "钱", max: 3, content: "mark" },
        },
        kessoku_work: {
            audio: voicePath("skill/kessoku_work"),
            trigger: { source: "gongJiMingZhong" },
            filter(event) { return event.yingZhan !== true; },
            async content(event, trigger, player) { await player.addZhiShiWu(money, 1); },
        },
        kessoku_grass: {
            audio: voicePath("skill/kessoku_grass"),
            forced: true,
            trigger: { player: "changeZhiShiWuAfter" },
            filter(event, player) {
                return event.zhiShiWu === money && event.num < 0 && player.countZhiShiWu(money) === 0;
            },
            async content(event, trigger, player) { await player.changeShiQi(-1); },
        },
        kessoku_shopping: {
            audio: voicePath("skill/kessoku_shopping"),
            trigger: { player: "gouMai" },
            filter(event, player) {
                return player.countZhiShiWu(money) > 0;
            },
            async content(event, trigger, player) {
                if (!player.countZhiShiWu(money)) return;
                await player.removeZhiShiWu(money, 1);
                trigger.kessokuPaidPurchase = true;
            },
            group: ["kessoku_shopping_attack", "kessoku_shopping_skip"],
        },
        kessoku_shopping_skip: {
            charlotte: true,
            silent: true,
            forced: true,
            firstDo: true,
            trigger: { player: "drawBefore" },
            filter(event) {
                return event.cause === "teShuXingDong" && event.getParent()?.kessokuPaidPurchase === true;
            },
            content(event, trigger) { trigger.cancel(); },
        },
        kessoku_shopping_attack: {
            audio: voicePath("skill/kessoku_shopping_attack"),
            trigger: { player: "gongJiSheZhi" },
            filter(event, player) {
                return event.yingZhan !== true && player.countZhiShiWu(money) > 0;
            },
            async content(event, trigger, player) {
                if (!player.countZhiShiWu(money)) return;
                await player.removeZhiShiWu(money, 1);
                trigger.damageNum = (trigger.damageNum ?? 2) + 1;
            },
        },
        kessoku_loan: {
            audio: voicePath("skill/kessoku_loan"),
            trigger: { player: "drawBefore" },
            filter(event, player) {
                return event.num > 0 && !event.getParent()?.kessokuPaidPurchase && !player.isLinked() && !player.storage[debt] &&
                    game.hasPlayer(target => bloodTeammate(null, player, target));
            },
            async cost(event, trigger, player) {
                const targets = await player.chooseTarget("借钱：选择1名血系队友", bloodTeammate).forResultTargets();
                if (!targets?.length) {
                    event.result = { bool: false };
                    return;
                }
                const cards = await player.chooseCard("h", [1, 2], "借钱：交给该队友1至2张手牌").forResultCards();
                event.result = cards?.length ? { bool: true, targets, cards } : { bool: false };
            },
            async content(event, trigger, player) {
                const target = event.targets?.[0], cards = event.cards || [];
                if (player.isLinked() || player.storage[debt] || !target?.isIn() || !bloodTeammate(null, player, target) ||
                    cards.length < 1 || cards.length > 2 || !cards.every(card => player.getCards("h").includes(card))) return;
                player.storage[debt] = { target, count: cards.length + 1 };
                player.addSkill(debt);
                await player.give(cards, target);
                await player.hengZhi();
            },
        },
        kessoku_loan_due: {
            audio: voicePath("skill/kessoku_loan_due"),
            charlotte: true,
            mark: true,
            markimage: "extension/结束乐队/mark_kessoku_debt.png",
            intro: { content: "下个回合开始时结清借款。" },
            forced: true,
            trigger: { player: "phaseBegin" },
            onremove: true,
            filter(event, player) { return !!player.storage[debt]; },
            async content(event, trigger, player) {
                const { target, count } = player.storage[debt];
                try {
                    await player.chongZhi();
                    if (!target.isIn() || !player.isIn()) return;
                    const payable = Math.min(count, target.countCards("h"));
                    if (!payable) return;
                    const cards = await target.chooseCard("h", payable, true, "借钱：归还手牌").forResultCards();
                    if (cards?.length && player.isIn() && target.isIn()) await target.give(cards, player);
                } finally {
                    player.removeSkill(debt);
                }
            },
        },
        kessoku_collector: {
            audio: voicePath("skill/kessoku_collector"),
            type: "faShu",
            enable: "faShu",
            filter(event, player) {
                const holder = availableBass();
                return !!holder && holder !== player && player.countZhiShiWu(money) >= 3;
            },
            async content(event, trigger, player) {
                const holder = availableBass();
                if (!holder || holder === player || player.countZhiShiWu(money) < 3) return;
                const card = holder.getExpansions(bass)[0];
                await player.removeZhiShiWu(money, 3);
                if (!player.isIn() || !holder.getExpansions(bass).includes(card)) return;
                await holder.lose([card], ui.special).set("type", "kessokuBassTransfer").set("getlx", false);
                if (player.isIn() && get.position(card, true) === "s") await placeBass(player, card);
            },
            ai: { order: 4, result: { player: 1 } },
        },
        kessoku_alone: {
            audio: voicePath("skill/kessoku_alone"),
            type: "faShu",
            enable: "faShu",
            filter(event, player) { return player.canBiShaBaoShi(); },
            async content(event, trigger, player) {
                if (!player.canBiShaBaoShi()) return;
                await player.removeBiShaBaoShi();
                const choice = await player.chooseControl("摸1张牌", "弃1张牌").set("prompt", "独来独往：选择一项")
                    .set("ai", () => _status.event.player.countEmptyCards() >= 1 ? 0 : 1).forResultControl();
                if (choice === "摸1张牌") await player.draw();
                else if (choice === "弃1张牌") await discard(player, 1, "独来独往：弃1张牌");
                await player.addZhiShiWu(money, 1);
                player.addGongJi(1);
            },
            ai: { baoShi: true, order: 4, result: { player: 1 } },
        },
        kessoku_bass: {
            markimage: "extension/结束乐队/mark_kessoku_bass.png",
            intro: { name: "六弦贝斯", content: "expansion", nocount: true },
            group: ["kessoku_bass_draw", "kessoku_bass_miss"],
        },
        kessoku_bass_draw: {
            audio: voicePath("skill/kessoku_bass_draw"),
            forced: true,
            trigger: { player: "phaseEnd" },
            filter(event, player) {
                return player.group === "yongGroup" && player.getExpansions(bass).length > 0;
            },
            async content(event, trigger, player) {
                const targets = await player.chooseTarget(true, "逃走的吉他手：令1名我方角色摸1张牌",
                    (card, source, target) => source.side === target.side)
                    .set("ai", target => get.attitude(_status.event.player, target)).forResultTargets();
                if (targets?.[0]?.isIn()) await targets[0].draw();
            },
        },
        kessoku_bass_miss: {
            audio: voicePath("skill/kessoku_bass_miss"),
            forced: true,
            trigger: { source: "gongJiWeiMingZhong" },
            filter(event, player) {
                return event.yingZhan !== true && player.group === "jiGroup" && player.getExpansions(bass).length > 0;
            },
            content(event, trigger, player) { player.addGongJi(1); },
        },
    };

    const cards = {
        kessoku_bass_card: { type: "special", enable: false, fullskin: true, image: "ext:结束乐队/mark_kessoku_bass.png" },
    };

    return {
        name: "结束乐队",
        connect: true,
        precontent: installSynthesisRules,
        content: installSynthesisRules,
        config: {},
        package: {
            character: { connect: true, character: characters, translate },
            card: { card: cards, translate: { kessoku_bass_card: "（专）【六弦贝斯】" }, list: [] },
            skill: { skill: skills, translate },
            intro: "《孤独摇滚！》结束乐队的四名星杯角色。",
            version: "0.1.0",
        },
        files: {
            character: ["kessoku_hitori.webp", "kessoku_nijika.webp", "kessoku_ikuyo.webp", "kessoku_ryo.webp"],
            card: [],
            skill: ["mark_kessoku_money.png", "mark_kessoku_debt.png", "mark_kessoku_bass.png"],
            audio: Object.keys(voiceLines).map(clip => "audio/" + clip + ".mp3"),
        },
    };
});
