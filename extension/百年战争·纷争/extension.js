// 百年战争·纷争。角色规则与制作状态见同目录 README.md。
// 本文件是唯一技能源码，直接维护，无需构建；角色肖像与专属指示物图标均位于本扩展根目录。
game.import('extension', function (lib, game, ui, get, ai, _status) {
    'use strict';
    const skills = {}, translate = {}, characters = {}, cards = {}, cardTranslate = {};
    const bnzzFzMarkImage = id => 'extension/百年战争·纷争/mark_bnzz_' + id + '.webp';
    function bnzzFzExclusiveMark(card, ...tags) {
        return function (dialog, storage, player) {
            dialog.addText(lib.translate[card + '_info'], false);
            const cards = tags.flatMap(tag => player.getExpansions(tag));
            if (cards.length) dialog.addAuto(cards);
        };
    }
    function bnzzFzDiscardableHand(player, skill) {
        const cards = player.getCards('h');
        if (player.hasSkill('bnzz_fz_hunYuZhiBi')) cards.push(...youna_cards(player));
        return cards.filter(card => lib.filter.cardDiscardable(card, player, skill));
    }
    function bnzzFzDiscardHand(player, count, skill, prompt) {
        count = Math.min(count, bnzzFzDiscardableHand(player, skill).length);
        if (count > 0) {
            return player.chooseToDiscard('h', count, true, prompt);
        }
    }
    const bnzzFzMarkFiles = [
        'mark_bnzz_lingShi.webp', 'mark_bnzz_huoLi.webp', 'mark_bnzz_zhuiLie.webp', 'mark_bnzz_benYuan.webp',
        'mark_bnzz_jiJie.webp', 'mark_bnzz_yingHuo.webp', 'mark_bnzz_wangHun.webp', 'mark_bnzz_wangLingGuLong.webp', 'mark_bnzz_aoShu.webp', 'mark_bnzz_paiChi.webp',
        'mark_bnzz_yuanSuFuWen.webp', 'mark_bnzz_lingJi.webp', 'mark_bnzz_yueShu.webp', 'mark_bnzz_yaoGuang.webp',
        'mark_bnzz_ningShi.webp', 'mark_bnzz_meng.webp', 'mark_bnzz_lingHun.webp', 'mark_bnzz_jingHun.webp',
        'mark_bnzz_siZhao.webp', 'mark_bnzz_shiXiangShenYin.webp', 'mark_bnzz_yiYanXingTai.webp',
        'mark_bnzz_qingLong.webp', 'mark_bnzz_baiHu.webp', 'mark_bnzz_zhuQue.webp', 'mark_bnzz_xuanWu.webp',
        'mark_bnzz_wuGuangXingTai.webp', 'mark_bnzz_ningZhiXingTai.webp', 'mark_bnzz_lieHunJinDan.webp',
        'mark_bnzz_shiXueZhiRen.webp', 'mark_bnzz_gaoSuShanBi.webp'
    ];

    // Shared AI scoring helpers. Keep choice callbacks free of import-time closures;
    // each role skill calls this registered helper through lib.skill on both clients.
    skills.bnzz_fz_ai = {
        charlotte: true,
        resourceRoom(player, id, limit) {
            if (!player) return 0;
            return Math.max(0, Number(limit) - player.countZhiShiWu(id));
        }
    };

    // 沉默之手·符天
    function futian_parent(event) {
        return event && (typeof event.getParent === 'function' ? event.getParent() : event.parent);
    }
    function futian_action(event, player) {
        if (!event || event.yingZhan === true || event.player !== player) return null;
        if (event.extraXingDongType === 'gongJi') return event;
        const seen = new Set();
        for (let current = event; current && !seen.has(current); current = futian_parent(current)) {
            seen.add(current);
            if (current !== event && (current.name === 'useCard' || current.name === 'useSkill')) return null;
            if (current.action === true) return current.player === player ? current : null;
            if (current.name === 'xingDong' || current.name === 'phase') return null;
        }
        return null;
    }
    function futian_virtual(card) {
        const suit = get.xiBie(card);
        const names = { shui: 'shuiLianZhan', huo: 'huoYanZhan', feng: 'fengShenZhan', lei: 'leiGuangZhan', di: 'diLieZhan', guang: 'shuiLianZhan' };
        return names[suit] ? { name: names[suit], xiBie: suit, isCard: true } : null;
    }
    function futian_copyCounter(event, player) {
        if (!event || event.yingZhan !== true) return false;
        const response = futian_parent(event);
        if (!response || response.name !== 'yingZhan') return false;
        const seen = new Set();
        for (let current = futian_parent(response); current && !seen.has(current); current = futian_parent(current)) {
            seen.add(current);
            if (current.name === 'useCard') return current.player === player && current.customArgs?.bnzz_fz_jiZhiFuKe === true;
            if (current.name === 'phase' || current.name === 'xingDong') return false;
        }
        return false;
    }
    Object.assign(skills, {
        bnzz_fz_miLingZhiLi: {
            audio: false, forced: true,
            trigger: { source: 'gongJiWeiMingZhong' },
            filter(event, player) {
                return _status.currentPhase === player && event.yingZhan !== true &&
                    !event.customArgs?.bnzz_fz_lingMeiGanShe;
            },
            async content(event, trigger, player) { await player.addZhiShiWu('bnzz_fz_lingShi', 1); },
            group: 'bnzz_fz_miLingZhiLi_tag',
            subSkill: {
                tag: {
                    audio: false, forced: true, popup: false, firstDo: true, priority: 200,
                    trigger: { player: 'gongJiBefore' },
                    filter(event, player) { return !!futian_action(event, player)?.bnzz_fz_lingMeiGanShe; },
                    async content(event, trigger) {
                        trigger.customArgs ??= {};
                        trigger.customArgs.bnzz_fz_lingMeiGanShe = true;
                    }
                }
            }
        },
        bnzz_fz_lingMeiGanShe: {
            audio: false, type: 'faShu', enable: 'faShu',
            position: 'h', selectCard: 2, discard: false, lose: false, delay: false,
            filter(event, player) {
                const counts = {};
                return player.getCards('h').some(card => {
                    if (!lib.filter.cardDiscardable(card, player, 'bnzz_fz_lingMeiGanShe')) return false;
                    const suit = get.xiBie(card);
                    return suit && (counts[suit] = (counts[suit] || 0) + 1) >= 2;
                });
            },
            filterCard(card, player) {
                return lib.filter.cardDiscardable(card, player, 'bnzz_fz_lingMeiGanShe') &&
                    (!ui.selected.cards.length || get.xiBie(card) === get.xiBie(ui.selected.cards[0]));
            },
            check(card) { return 8 - get.value(card); },
            async content(event, trigger, player) {
                const cards = event.cards || [];
                if (cards.length !== 2 || get.xiBie(cards[0]) !== get.xiBie(cards[1]) ||
                    cards.some(card => !player.getCards('h').includes(card) || !lib.filter.cardDiscardable(card, player, 'bnzz_fz_lingMeiGanShe'))) return;
                await player.discard(cards).set('showCards', true);
                await player.draw(1);
                await player.addZhiShiWu('bnzz_fz_lingShi', 1);
                player.addExtraXingDong({ xingDong: 'gongJi', bnzz_fz_lingMeiGanShe: true, prompt: '灵媒干涉：额外攻击（不触发秘灵之力）' });
                player.syncStorage('extraXingDong');
            },
            ai: {
                order: 6,
                result: {
                    player(player) {
                        const hasPair = player.countCards('h', card => {
                            const suit = get.xiBie(card, player);
                            return !!suit && player.countCards('h', other => get.xiBie(other, player) === suit) >= 2;
                        }) > 0;
                        if (!hasPair) return 0;
                        const hasAttack = player.getCards('h').some(card => get.type(card) === 'gongJi' && player.hasUseTargetXingBei(card));
                        const markRoom = lib.skill.bnzz_fz_ai.resourceRoom(player, 'bnzz_fz_lingShi', 4);
                        return 0.8 + (hasAttack ? 0.9 : 0) + (markRoom ? 0.35 : 0);
                    }
                }
            }
        },
        bnzz_fz_dongChaZhiTong: {
            audio: false, usable: 1,
            trigger: { global: 'changeZhiShiWuAfter' },
            filter(event, player) {
                return event.player && event.player !== player && event.num > 0 && !!event.zhiShiWu;
            },
            async cost(event, trigger, player) {
                const markRoom = Math.max(0, 4 - player.countZhiShiWu('bnzz_fz_lingShi'));
                const markGain = Math.min(trigger.num, markRoom);
                const selfDamage = Math.max(0, trigger.num - 1);
                const worth = markGain > 0 && player.hp > selfDamage &&
                    markGain * 0.85 > selfDamage * 1.15;
                event.result = await player.chooseBool('洞察之瞳：对自己造成' + selfDamage + '点法术伤害，获得' + trigger.num + '【灵识】？')
                    .set('choice', worth).set('bnzzFzAiWorth', worth)
                    .set('ai', function () { return _status.event.bnzzFzAiWorth === true; }).forResult();
            },
            async content(event, trigger, player) {
                const count = trigger.num;
                if (count > 1) await player.faShuDamage(count - 1, player, 'nocard');
                await player.addZhiShiWu('bnzz_fz_lingShi', count);
            }
        },
        bnzz_fz_jiZhiFuKe: {
            audio: false, firstDo: true, priority: 20,
            trigger: { global: 'gongJiEnd' },
            filter(event, player) {
                const card = event.card && futian_virtual(event.card);
                return _status.currentPhase && _status.currentPhase !== player && !player.isHengZhi() &&
                    player.countZhiShiWu('bnzz_fz_lingShi') >= 2 && !!futian_action(event, event.player) &&
                    !!card && game.hasPlayer(target => player.canUse(card, target));
            },
            async cost(event, trigger, player) {
                const card = futian_virtual(trigger.card);
                event.result = await player.chooseTarget('技之复刻：横置并移除2【灵识】，发动同系主动攻击（伤害-1，应战视为抵挡）', function (card, player, target) {
                    return player.canUse(_status.event.bnzzFzVirtual, target);
                }).set('bnzzFzVirtual', card).set('ai', target => get.damageEffect2(target, _status.event.player, 1)).forResult();
            },
            async content(event, trigger, player) {
                const target = event.targets?.[0], card = futian_virtual(trigger.card);
                if (!target || !card || player.isHengZhi() || player.countZhiShiWu('bnzz_fz_lingShi') < 2 || !player.canUse(card, target)) return;
                await player.hengZhi();
                player.addSkill('bnzz_fz_jiZhiFuKe_reset');
                await player.removeZhiShiWu('bnzz_fz_lingShi', 2);
                // This is a direct attack, not an extra attack action.
                await player.useCard(card, [], target).set('customArgs', { bnzz_fz_jiZhiFuKe: true }).set('damageNum', 1);
            },
            group: 'bnzz_fz_jiZhiFuKe_counter',
            subSkill: {
                counter: {
                    audio: false, forced: true, popup: false, firstDo: true, priority: -100,
                    trigger: { global: 'gongJiBefore' },
                    filter(event, player) { return futian_copyCounter(event, player); },
                    async content(event, trigger) {
                        // Core's firstDo _yingZhan_weiMingZhong has already emitted
                        // the original attack's miss. Stop before counterattack skills.
                        trigger.cancel();
                    }
                },
                reset: {
                    audio: false, forced: true, popup: false, firstDo: true, priority: 100,
                    trigger: { player: 'phaseBegin' },
                    async content(event, trigger, player) {
                        player.removeSkill('bnzz_fz_jiZhiFuKe_reset');
                        if (player.isHengZhi()) await player.chongZhi();
                    }
                }
            }
        },
        bnzz_fz_guiYuJingMo: {
            audio: false, trigger: { player: 'gongJiShi' },
            filter(event, player) { return event.yingZhan !== true && player.canBiShaBaoShi() && player.countZhiShiWu('bnzz_fz_lingShi') >= 1; },
            async cost(event, trigger, player) {
                const choices = Array.from({ length: Math.min(3, player.countZhiShiWu('bnzz_fz_lingShi')) }, (_, i) => String(i + 1));
                const target = trigger.target;
                const baseDamage = Math.max(1, Number(trigger.damageNum) || 1);
                let best = { control: '取消', score: 0 };
                if (target?.isIn() && target.side !== player.side) {
                    const base = get.damageEffect2(target, player, baseDamage);
                    for (const choice of choices) {
                        const count = Number(choice);
                        const damageGain = get.damageEffect2(target, player, baseDamage + count) - base;
                        const missRisk = target.countCards('h') > 0 ? player.countCards('h') * 0.75 : 0.25;
                        const score = damageGain - count * 0.55 - missRisk - 1.1;
                        if (score > best.score) best = { control: choice, score };
                    }
                }
                const result = await player.chooseControl(choices.concat('取消')).set('prompt', '归于静默：支付1【宝石】并选择移除的灵识数；未命中弃掉全部手牌')
                    .set('bnzzFzCount', best.control)
                    .set('ai', function () { return _status.event.bnzzFzCount; }).forResult();
                const count = Number(result?.control);
                event.result = { bool: choices.includes(result?.control), cost_data: count };
            },
            async content(event, trigger, player) {
                const count = event.cost_data;
                if (!Number.isInteger(count) || count < 1 || count > 3 || player.countZhiShiWu('bnzz_fz_lingShi') < count || !player.canBiShaBaoShi()) return;
                await player.removeBiShaBaoShi();
                await player.removeZhiShiWu('bnzz_fz_lingShi', count);
                trigger.changeDamageNum(count);
                trigger.customArgs ??= {};
                trigger.customArgs.bnzz_fz_guiYuJingMo = { owner: player.playerid, outside: _status.currentPhase !== player };
            },
            group: ['bnzz_fz_guiYuJingMo_miss', 'bnzz_fz_guiYuJingMo_reward'],
            subSkill: {
                miss: {
                    audio: false, forced: true,
                    trigger: { source: 'gongJiWeiMingZhong' },
                    filter(event, player) { return event.customArgs?.bnzz_fz_guiYuJingMo?.owner === player.playerid && player.countCards('h') > 0; },
                    async content(event, trigger, player) {
                        const cards = player.getCards('h');
                        if (cards.length && cards.every(card => lib.filter.cardDiscardable(card, player, 'bnzz_fz_guiYuJingMo_miss'))) {
                            await player.discard(cards);
                        }
                    }
                },
                reward: {
                    audio: false, forced: true, popup: false, firstDo: true, priority: 100,
                    trigger: { player: 'changeZhanJiBefore' },
                    filter(event, player) {
                        const reward = futian_parent(event);
                        if (event.xingShi !== 'baoShi' || reward?.name !== '_gongJiXingShi') return false;
                        const data = reward.getTrigger?.()?.customArgs?.bnzz_fz_guiYuJingMo;
                        return data?.owner === player.playerid && data.outside === true;
                    },
                    async content(event, trigger) { trigger.cancel(); }
                }
            },
            ai: { baoShi: true }
        },
        bnzz_fz_lingShi: {
            markimage: bnzzFzMarkImage('lingShi'),
            intro: { name: '灵识', content: 'mark', max: 4 }, onremove: 'storage'
        }
    });
    Object.assign(translate, {
        bnzz_fz_chenMoZhiShou: '沉默之手', bnzz_fz_chenMoZhiShou_name: '符天',
        bnzz_fz_miLingZhiLi: '被动【秘灵之力】',
        bnzz_fz_miLingZhiLi_info: '（你的回合内，主动攻击未命中时②）+1【灵识】。',
        bnzz_fz_lingMeiGanShe: '法术【灵媒干涉】',
        bnzz_fz_lingMeiGanShe_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（弃2张同系手牌【展示】）</span>摸1张牌，+1<span style=\"color:#8E44AD\">【灵识】</span>，+1【攻击行动】；本次额外攻击不触发【秘灵之力】。",
        bnzz_fz_dongChaZhiTong: '响应【洞察之瞳】',
        bnzz_fz_dongChaZhiTong_info: "【回合限定】<!--diy-skill-description--><span style=\"color:#E6B85C\">（其他角色实际+X指示物时）</span>对自己造成（X-1）点法术伤害③，+X<span style=\"color:#8E44AD\">【灵识】</span>。",
        bnzz_fz_jiZhiFuKe: '响应【技之复刻】',
        bnzz_fz_jiZhiFuKe_info: "【优先响应】<!--diy-skill-description--><span style=\"color:#E6B85C\">（其他角色在其回合内执行的非暗系【攻击行动】结束时，未【横置】，移除2</span><span style=\"color:#8E44AD\">【灵识】</span><span style=\"color:#E6B85C\">并【横置】）</span>视为发动1次同系主动攻击，本次攻击伤害-1，被应战时视为抵挡。<span style=\"color:#E6B85C\">（你的回合开始时）</span>【重置】。",
        bnzz_fz_guiYuJingMo: '响应【归于静默】',
        bnzz_fz_guiYuJingMo_info: "<!--diy-skill-description--><span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">（主动攻击时①，移除X</span><span style=\"color:#8E44AD\">【灵识】</span><span style=\"color:#E6B85C\">，X≤3）</span>本次攻击伤害+X；<span style=\"color:#E6B85C\">（若此次攻击未命中②）</span>你弃掉所有手牌。<br><span style=\"color:#E6B85C\">（回合外发动时）</span>本次攻击命中不获得<span style=\"color:#E02B17\">【宝石】</span>。",
        bnzz_fz_lingShi: '【灵识】', bnzz_fz_lingShi_info: '专属指示物，上限为4。'
    });
    characters.bnzz_fz_chenMoZhiShou = ['bnzz_fz_chenMoZhiShou_name', 'jiGroup', 4,
        ['bnzz_fz_miLingZhiLi', 'bnzz_fz_lingMeiGanShe', 'bnzz_fz_dongChaZhiTong', 'bnzz_fz_jiZhiFuKe', 'bnzz_fz_guiYuJingMo', 'bnzz_fz_lingShi'], []];


// 兽灵探险家·猫猫（战技殿堂）。独立片段，无其他扩展依赖。
function maomao_discardable(card, player, skill) {
    return !!card && player.getCards('h').includes(card) && lib.filter.cardDiscardable(card, player, skill);
}
function maomao_counterCard(card, player) {
    const xiBie = get.xiBie(card, player);
    const names = { shui: 'shuiLianZhan', huo: 'huoYanZhan', feng: 'fengShenZhan', lei: 'leiGuangZhan', di: 'diLieZhan', an: 'anMie' };
    return names[xiBie] ? { name: names[xiBie], xiBie: xiBie } : null;
}
Object.assign(skills, {
    bnzz_fz_reShen: {
        audio: false,
        trigger: { player: 'xingDongBefore' },
        forced: true,
        async content(event, trigger, player) {
            await player.addZhiShiWu('bnzz_fz_huoLi', 1);
        }
    },
    bnzz_fz_maoMaoQuan: {
        audio: false,
        trigger: { player: 'gongJiShi' },
        filter(event) {
            return event.yingZhan !== true && !!event.card;
        },
        async cost(event, trigger, player) {
            const suit = get.xiBie(trigger.card);
            const result = await player.chooseCard('h', 1, '猫猫拳：弃置1张同系手牌【展示】，本次攻击伤害+1', function (card, player) {
                return get.xiBie(card, player) === _status.event.bnzzFzSuit && lib.filter.cardDiscardable(card, player, 'bnzz_fz_maoMaoQuan');
            }).set('bnzzFzSuit', suit).set('bnzzFzGood', !!trigger.target && get.damageEffect2(trigger.target, player, 1) > 0)
                .set('ai', function (card) { return _status.event.bnzzFzGood ? 9 - get.value(card, _status.event.player) : 0; }).forResult();
            const card = result?.cards?.[0];
            event.result = result?.bool && result.cards?.length === 1 &&
                maomao_discardable(card, player, 'bnzz_fz_maoMaoQuan') && get.xiBie(card, player) === suit ? result : { bool: false };
        },
        async content(event, trigger, player) {
            const card = event.cards?.[0];
            if (!maomao_discardable(card, player, 'bnzz_fz_maoMaoQuan') || get.xiBie(card, player) !== get.xiBie(trigger.card)) return;
            await player.discard([card]).set('showCards', true);
            trigger.changeDamageNum(1);
            trigger.customArgs ||= {};
            trigger.customArgs.bnzz_fz_maoMaoQuan = { owner: player.playerid, resolved: false };
        },
        group: 'bnzz_fz_maoMaoQuan_miss',
        subSkill: {
            miss: {
                audio: false, forced: true, popup: false,
                trigger: { source: 'gongJiWeiMingZhong' },
                filter(event, player) {
                    const data = event.customArgs?.bnzz_fz_maoMaoQuan;
                    return event.yingZhan !== true && data?.owner === player.playerid && !data.resolved;
                },
                async content(event, trigger, player) {
                    const data = trigger.customArgs.bnzz_fz_maoMaoQuan;
                    data.resolved = true;
                    await player.draw(1);
                    const discard = bnzzFzDiscardHand(player, 1, 'bnzz_fz_maoMaoQuan_miss', '猫猫拳：弃置1张手牌');
                    if (discard) await discard.set('ai', function (card) { return 7 - get.value(card, _status.event.player); });
                }
            }
        }
    },
    bnzz_fz_maoTiaoBu: {
        audio: false,
        trigger: { target: 'shouDaoGongJiBefore' },
        usable: 1,
        filter(event, player) {
            return event.target === player && player.countZhiShiWu('bnzz_fz_huoLi') >= (event.canYingZhan === false ? 4 : 2);
        },
        async cost(event, trigger, player) {
            const amount = trigger.canYingZhan === false ? 4 : 2;
            const source = trigger.player;
            const incoming = Math.max(1, Number(trigger.damageNum) || 1);
            const worth = !!source?.isIn() && source.side !== player.side &&
                (player.hp <= incoming || incoming >= 2 || player.countZhiShiWu('bnzz_fz_huoLi') - amount >= 2);
            const result = await player.chooseBool('猫跳步：移除' + amount + '【活力】，视为抵挡本次攻击？')
                .set('choice', worth).set('bnzzFzAiWorth', worth)
                .set('ai', function () { return _status.event.bnzzFzAiWorth === true; }).forResult();
            event.result = { bool: !!result?.bool, cost_data: amount };
        },
        async content(event, trigger, player) {
            const amount = trigger.canYingZhan === false ? 4 : 2;
            if (event.cost_data !== amount || trigger.target !== player || player.countZhiShiWu('bnzz_fz_huoLi') < amount) return;
            await player.removeZhiShiWu('bnzz_fz_huoLi', amount);
            const source = trigger.player;
            trigger.weiMingZhong();
            // 抵挡须触发未命中窗口，不能以伤害归零替代；不产生应战攻击。
            const miss = game.createEvent('bnzz_fz_maoTiaoBu_miss');
            miss.player = player;
            miss.source = source;
            miss.card = trigger.card;
            miss.customArgs = trigger.customArgs;
            miss.yingZhan = trigger.yingZhan === true;
            miss.cause = 'bnzz_fz_maoTiaoBu';
            miss.setContent(async function (event) { await event.trigger('gongJiWeiMingZhong'); });
            await miss;
            event.bnzzFzDefenseSkill = 'bnzz_fz_maoTiaoBu';
            await event.trigger('bnzz_fz_maomaoDefenseResolved');
        }
    },
    bnzz_fz_fanDaQuan: {
        audio: false,
        trigger: { target: 'gongJiMingZhong' },
        usable: 1,
        filter(event, player) {
            return event.target === player && !!event.player?.isIn() && event.player !== player &&
                player.countZhiShiWu('bnzz_fz_huoLi') >= 3;
        },
        check(event, player) {
            return !!event.player?.isIn() && event.player.side !== player.side &&
                get.damageEffect2(event.player, player, 1) > 0;
        },
        async cost(event, trigger, player) {
            const result = await player.chooseCard('h', 1, '反打拳：弃置1张攻击牌【展示】并移除3【活力】，反击攻击来源', function (card, player) {
                return get.type(card) === 'gongJi' && ['shui', 'huo', 'feng', 'lei', 'di', 'an'].includes(get.xiBie(card, player)) &&
                    lib.filter.cardDiscardable(card, player, 'bnzz_fz_fanDaQuan');
            }).set('bnzzFzGood', get.damageEffect2(trigger.player, player, 1) > 0)
                .set('ai', function (card) { return _status.event.bnzzFzGood ? 10 - get.value(card, _status.event.player) : 0; }).forResult();
            const card = result?.cards?.[0];
            event.result = result?.bool && result.cards?.length === 1 &&
                lib.skill.bnzz_fz_fanDaQuan.filter(trigger, player) &&
                maomao_discardable(card, player, 'bnzz_fz_fanDaQuan') && get.type(card) === 'gongJi' &&
                maomao_counterCard(card, player) ? result : { bool: false };
        },
        async content(event, trigger, player) {
            const card = event.cards?.[0], source = trigger.player;
            if (!source?.isIn() || !maomao_discardable(card, player, 'bnzz_fz_fanDaQuan') || get.type(card) !== 'gongJi' || player.countZhiShiWu('bnzz_fz_huoLi') < 3) return;
            const attack = maomao_counterCard(card, player);
            if (!attack) return;
            await player.discard([card]).set('showCards', true);
            await player.removeZhiShiWu('bnzz_fz_huoLi', 3);
            if (source.isIn() && player.isIn()) {
                // 仅继承费用牌系别，不复制其命格、独有技或实体牌；这是主动攻击，非应战。
                await player.useCard(attack, source).set('yingZhan', false).set('bnzz_fz_fanDaQuan', true);
            }
            event.bnzzFzDefenseSkill = 'bnzz_fz_fanDaQuan';
            await event.trigger('bnzz_fz_maomaoDefenseResolved');
        },
        group: 'bnzz_fz_fanDaQuan_attack',
        subSkill: {
            attack: {
                audio: false, forced: true, popup: false, firstDo: true, priority: 100,
                trigger: { player: 'gongJiBefore' },
                filter(event) { return event.bnzz_fz_fanDaQuan === true; },
                async content(event, trigger) {
                    trigger.qiangZhiMingZhong();
                    trigger.changeDamageNum(-1);
                }
            }
        }
    },
    bnzz_fz_maoLiuShi: {
        audio: false,
        trigger: { player: 'bnzz_fz_maomaoDefenseResolved' },
        filter(event, player) { return player.canBiShaShuiJing() && ['bnzz_fz_maoTiaoBu', 'bnzz_fz_fanDaQuan'].includes(event.bnzzFzDefenseSkill); },
        async cost(event, trigger, player) {
            const healingRoom = player.zhiLiao < player.getZhiLiaoLimit();
            const vigorRoom = player.countZhiShiWu('bnzz_fz_huoLi') < 5;
            const healingValue = healingRoom ? get.zhiLiaoEffect2(player, player, 1) : 0;
            const vigorValue = vigorRoom ? (5 - player.countZhiShiWu('bnzz_fz_huoLi')) * 0.5 : 0;
            const worth = Math.max(healingValue, vigorValue) > 0;
            event.result = await player.chooseBool('猫流式：支付1【水晶】，+1【治疗】、+1【活力】？')
                .set('choice', worth).set('bnzzFzAiWorth', worth)
                .set('ai', function () { return _status.event.bnzzFzAiWorth === true; }).forResult();
        },
        async content(event, trigger, player) {
            if (!player.canBiShaShuiJing()) return;
            await player.removeBiShaShuiJing();
            await player.changeZhiLiao(1, player);
            await player.addZhiShiWu('bnzz_fz_huoLi', 1);
        },
        ai: { shuiJing: true }
    },
    bnzz_fz_hongMingQuan: {
        audio: false,
        trigger: { player: 'gongJiShi' },
        filter(event, player) { return event.yingZhan !== true && !!event.target && player.canBiShaShuiJing() && player.countZhiShiWu('bnzz_fz_huoLi') >= 2; },
        check(event, player) {
            return !!event.target && event.target.side !== player.side &&
                (event.canYingZhan !== false || event.target.hasExpansions('_shengDun'));
        },
        async cost(event, trigger, player) {
            event.result = await player.chooseBool('轰鸣拳：支付1【水晶】并移除2【活力】，无视圣盾并限制应战牌？')
                .set('choice', trigger.target?.side !== player.side && (trigger.canYingZhan !== false || trigger.target?.hasExpansions('_shengDun')))
                .set('bnzzFzWorth', trigger.target?.side !== player.side && (trigger.canYingZhan !== false || trigger.target?.hasExpansions('_shengDun')))
                .set('ai', function () { return _status.event.bnzzFzWorth === true; }).forResult();
        },
        async content(event, trigger, player) {
            if (!player.canBiShaShuiJing() || player.countZhiShiWu('bnzz_fz_huoLi') < 2) return;
            await player.removeBiShaShuiJing();
            await player.removeZhiShiWu('bnzz_fz_huoLi', 2);
            trigger.wuFaShengDun();
            trigger.customArgs ||= {};
            trigger.customArgs.bnzz_fz_hongMingQuan = { owner: player.playerid, resolved: false };
        },
        ai: { shuiJing: true },
        global: 'bnzz_fz_hongMingQuan_response',
        group: 'bnzz_fz_hongMingQuan_miss',
        subSkill: {
            miss: {
                audio: false, forced: true, popup: false,
                trigger: { source: 'gongJiWeiMingZhong' },
                filter(event, player) {
                    const data = event.customArgs?.bnzz_fz_hongMingQuan;
                    return _status.currentPhase === player && event.yingZhan !== true && data?.owner === player.playerid && !data.resolved;
                },
                async content(event, trigger, player) {
                    trigger.customArgs.bnzz_fz_hongMingQuan.resolved = true;
                    player.addGongJi();
                }
            },
            response: {
                // 不给目标放跨攻击的临时状态；只检查当前应战选择及其直接原攻击。
                attackForResponse(player) {
                    let current = _status.event;
                    const seen = new Set();
                    while (current && !seen.has(current)) {
                        seen.add(current);
                        if (current.name === 'yingZhan') {
                            if (current.player !== player) return null;
                            const attack = typeof current.getTrigger === 'function' ? current.getTrigger() : null;
                            return attack?.customArgs?.bnzz_fz_hongMingQuan && attack.target === player ? attack : null;
                        }
                        // 正在解析另一张攻击时，不误用更外层应战事件。
                        if (current.name === 'useCard') return null;
                        current = typeof current.getParent === 'function' ? current.getParent() : current.parent;
                    }
                    return null;
                },
                mod: {
                    cardEnabled(card, player) {
                        if (get.type(card) !== 'gongJi') return;
                        const attack = lib.skill.bnzz_fz_hongMingQuan_response.attackForResponse(player);
                        if (attack && (get.xiBie(card, player) !== get.xiBie(attack.card) || get.mingGe(card, player) !== get.mingGe(attack.card))) return false;
                    }
                }
            }
        }
    },
    bnzz_fz_huoLi: {
        intro: { name: '活力', content: 'mark', max: 5 },
        onremove: 'storage',
        markimage: bnzzFzMarkImage('huoLi')
    }
});
Object.assign(translate, {
    bnzz_fz_shouLingTanXianJia: '兽灵探险家',
    bnzz_fz_shouLingTanXianJia_name: '猫猫',
    bnzz_fz_reShen: '被动【热身】',
    bnzz_fz_reShen_info: '（你的行动阶段开始时）+1【活力】。',
    bnzz_fz_maoMaoQuan: '响应【猫猫拳】',
    bnzz_fz_maoMaoQuan_info: '（主动攻击时①，弃置1张与攻击牌同系的手牌【展示】）本次攻击伤害+1；（若未命中②）你摸1张牌，弃置1张手牌。',
    bnzz_fz_maoMaoQuan_miss: '猫猫拳',
    bnzz_fz_maoTiaoBu: '响应【猫跳步】',
    bnzz_fz_maoTiaoBu_info: "【回合限定】<!--diy-skill-description--><span style=\"color:#E6B85C\">（受到攻击时①，若本次攻击可以应战，移除2</span><span style=\"color:#537D28\">【活力】</span><span style=\"color:#E6B85C\">；若本次攻击无法应战，移除4</span><span style=\"color:#537D28\">【活力】</span><span style=\"color:#E6B85C\">）</span>视为抵挡本次攻击。",
    bnzz_fz_fanDaQuan: '响应【反打拳】',
    bnzz_fz_fanDaQuan_info: "【回合限定】<!--diy-skill-description--><span style=\"color:#E6B85C\">（被攻击命中时②，弃1张攻击牌【展示】，移除3</span><span style=\"color:#537D28\">【活力】</span><span style=\"color:#E6B85C\">）</span>视为对攻击来源发动1次与弃牌同系的主动攻击，本次攻击强制命中，伤害-1。",
    bnzz_fz_fanDaQuan_attack: '反打拳',
    bnzz_fz_maoLiuShi: '响应【猫流式】',
    bnzz_fz_maoLiuShi_info: '【水晶】（【猫跳步】或【反打拳】结算后）+1【治疗】，+1【活力】。',
    bnzz_fz_hongMingQuan: '响应【轰鸣拳】',
    bnzz_fz_hongMingQuan_info: "<!--diy-skill-description--><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（主动攻击时①，移除2</span><span style=\"color:#537D28\">【活力】</span><span style=\"color:#E6B85C\">）</span>本次攻击无视【圣盾】，攻击目标只能用与攻击牌同系且同命格的牌应战；<span style=\"color:#E6B85C\">（本次攻击未命中时②）</span>+1【攻击行动】。",
    bnzz_fz_hongMingQuan_miss: '轰鸣拳',
    bnzz_fz_hongMingQuan_response: '轰鸣拳·应战限制',
    bnzz_fz_huoLi: '活力',
    bnzz_fz_huoLi_info: '专属指示物，上限为5。'
});
characters.bnzz_fz_shouLingTanXianJia = ['bnzz_fz_shouLingTanXianJia_name', 'jiGroup', 4,
    ['bnzz_fz_reShen', 'bnzz_fz_maoMaoQuan', 'bnzz_fz_maoTiaoBu', 'bnzz_fz_fanDaQuan', 'bnzz_fz_maoLiuShi', 'bnzz_fz_hongMingQuan', 'bnzz_fz_huoLi'], []];


// 赤槌斗士·猫猫。独立片段；外层提供 lib/game/ui/get/ai/_status 及 skills/translate/characters。
Object.assign(skills, {
    bnzz_fz_xuLi: {
        audio: false,
        type: 'qiDong',
        trigger: { player: 'qiDong' },
        async content(event, trigger, player) {
            await player.faShuDamage(1, player, 'nocard');
            player.addTempSkill('bnzz_fz_zhenDangChongJi_blocked', { global: 'phaseAfter' });
            if (!player.hasSkill('bnzz_fz_zhongXuLiXingTai')) return;
            await player.chongZhi();
            player.removeSkill('bnzz_fz_zhongXuLiXingTai');
            const canDiscard = bnzzFzDiscardableHand(player, 'bnzz_fz_xuLi').length > 0;
            const options = canDiscard ? ['摸1张牌', '弃置1张手牌'] : ['摸1张牌'];
            const control = await player.chooseControl(options).set('prompt', '蓄力：选择摸牌或弃牌')
                .set('bnzzFzCanDiscard', canDiscard)
                .set('ai', function () {
                    return _status.event.bnzzFzCanDiscard && _status.event.player.countCards('h') >= _status.event.player.getHandcardLimit() ? '弃置1张手牌' : '摸1张牌';
                }).forResultControl();
            if (control === '弃置1张手牌') {
                await bnzzFzDiscardHand(player, 1, 'bnzz_fz_xuLi', '蓄力：弃置1张手牌');
            } else if (control === '摸1张牌') await player.draw(1);
        },
        check(event, player) { return player.hasSkill('bnzz_fz_zhongXuLiXingTai'); }
    },
    bnzz_fz_zhongJi: {
        audio: false,
        trigger: { player: 'gongJiBefore' },
        filter(event, player) {
            return event.yingZhan !== true && !!event.card && get.type(event.card) === 'gongJi' &&
                player.countCards('h') >= 2;
        },
        validCards(player, cards) {
            if (!cards || cards.length < 2 || new Set(cards).size !== cards.length) return false;
            const hand = player.getCards('h'), element = get.xiBie(cards[0]);
            return cards.every(card => hand.includes(card) && get.xiBie(card) === element &&
                lib.filter.cardDiscardable(card, player, 'bnzz_fz_zhongJi'));
        },
        check(event, player) {
            const target = event.target;
            if (!target?.isIn() || target.side === player.side ||
                get.damageEffect2(target, player, Math.max(1, Number(event.damageNum) || 1)) <= 0) return false;
            return Math.max(0, ...['feng', 'huo', 'shui', 'di', 'lei', 'guang', 'an'].map(suit =>
                player.countCards('h', card => get.xiBie(card) === suit && lib.filter.cardDiscardable(card, player, 'bnzz_fz_zhongJi')))) >= 2;
        },
        async cost(event, trigger, player) {
            const target = trigger.target;
            const beneficial = target?.side !== player.side && get.damageEffect2(target, player, Math.max(1, Number(trigger.damageNum) || 1)) > 0;
            let desiredCount = beneficial && trigger.canYingZhan !== false ? 3 : 2;
            if (beneficial && trigger.canYingZhan !== false && (target.hp <= 2 || target.hasExpansions('_shengDun'))) desiredCount = 4;
            const bestSuitCount = Math.max(0, ...['feng', 'huo', 'shui', 'di', 'lei', 'guang', 'an'].map(suit =>
                player.countCards('h', card => get.xiBie(card) === suit && lib.filter.cardDiscardable(card, player, 'bnzz_fz_zhongJi'))));
            desiredCount = Math.min(desiredCount, bestSuitCount, 4);
            const result = await player.chooseCard('h', [2, Infinity], '重击：弃置至少2张同系手牌【展示】，叠加所有达到的2／3／4张效果',
                function (card, player) {
                    if (!lib.filter.cardDiscardable(card, player, 'bnzz_fz_zhongJi')) return false;
                    return ui.selected.cards.length === 0 || get.xiBie(card) === get.xiBie(ui.selected.cards[0]);
                }).set('complexCard', true).set('ai', function (card) {
                    const wanted = Number(_status.event.bnzzFzDesiredCount) || 2;
                    const selected = ui.selected.cards.filter(held => get.xiBie(held) === get.xiBie(card)).length;
                    return selected < wanted ? 7 - get.value(card) : 0;
                }).set('bnzzFzDesiredCount', desiredCount).forResult();
            event.result = result?.bool && lib.skill.bnzz_fz_zhongJi.validCards(player, result.cards)
                ? result : { bool: false };
        },
        async content(event, trigger, player) {
            const cards = event.cards;
            if (trigger.yingZhan === true || !lib.skill.bnzz_fz_zhongJi.validCards(player, cards)) return;
            await player.discard(cards).set('showCards', true);
            trigger.changeDamageNum(1);
            if (cards.length >= 3) trigger.wuFaYingZhan();
            if (cards.length >= 4) trigger.qiangZhiMingZhong();
        }
    },
    bnzz_fz_zhenDangChongJi: {
        audio: false,
        trigger: { source: 'gongJiWeiMingZhong' },
        filter(event, player) {
            if (event.yingZhan === true || !event.card || get.type(event.card) !== 'gongJi' ||
                player.hasSkill('bnzz_fz_zhenDangChongJi_blocked')) return false;
            return game.hasPlayer(function (target) { return target !== player && target !== event.player; });
        },
        async cost(event, trigger, player) {
            event.result = await player.chooseTarget('震荡冲击：对攻击目标以外的1名其他角色造成1点法术伤害',
                function (card, player, target) { return target !== player && target !== _status.event.bnzzFzMissTarget; })
                .set('bnzzFzMissTarget', trigger.player)
                .set('ai', function (target) { return get.damageEffect2(target, _status.event.player, 1); }).forResult();
        },
        async content(event, trigger, player) {
            const target = event.targets?.[0];
            if (!target?.isIn() || target === player || target === trigger.player ||
                player.hasSkill('bnzz_fz_zhenDangChongJi_blocked')) return;
            await target.faShuDamage(1, player, 'nocard');
        }
    },
    bnzz_fz_zhenDangChongJi_blocked: {
        charlotte: true,
        mark: true,
        marktext: '蓄',
        intro: { content: '本回合不能发动【震荡冲击】。' }
    },
    bnzz_fz_qianJunChui: {
        audio: false,
        trigger: { source: 'gongJiMingZhong' },
        filter(event, player) {
            return event.yingZhan !== true && !!event.card && get.type(event.card) === 'gongJi' && player.canBiShaBaoShi();
        },
        async cost(event, trigger, player) {
            const target = trigger.target;
            const worth = target?.side !== player.side && get.damageEffect2(target, player, Math.max(1, Number(trigger.damageNum) || 1) + 2) > 0 &&
                player.hp > 1 && (target.countZhiLiao() < target.getZhiLiaoLimit() || trigger.damageNum >= 2);
            event.result = await player.chooseBool('千钧锤：支付【宝石】，本次攻击伤害+2且不能用治疗抵御，横置进入重蓄力形态？')
                .set('choice', worth).set('bnzzFzWorth', worth)
                .set('ai', function () { return _status.event.bnzzFzWorth === true; }).forResult();
        },
        async content(event, trigger, player) {
            if (!player.canBiShaBaoShi()) return;
            await player.removeBiShaBaoShi();
            trigger.changeDamageNum(2);
            trigger.bnzzFzQianJunChui = true;
            trigger.customArgs = trigger.customArgs || {};
            trigger.customArgs.bnzzFzQianJunChui = true;
            await player.hengZhi();
            player.addSkill('bnzz_fz_zhongXuLiXingTai');
        },
        group: 'bnzz_fz_qianJunChui_noHeal',
        ai: { baoShi: true }
    },
    bnzz_fz_qianJunChui_noHeal: {
        audio: false,
        forced: true,
        popup: false,
        firstDo: true,
        priority: 100,
        trigger: { source: 'shouDaoShangHai' },
        filter(event) {
            const attack = lib.skill.bnzz_fz_zhongXuLiXingTai.getAttack(event);
            return !!attack && attack.bnzzFzQianJunChui === true;
        },
        async content(event, trigger) { trigger.canZhiLiao = false; }
    },
    bnzz_fz_zhongXuLiXingTai: {
        audio: false,
        charlotte: true,
        mark: true,
        marktext: '重',
        intro: { name: '重蓄力形态', content: '受到攻击造成的伤害+1，但至多为5。' },
        getAttack(event) {
            if (!event || !event.card) return null;
            const cardEffect = typeof event.getParent === 'function' ? event.getParent() : event.parent;
            const attack = cardEffect && (typeof cardEffect.getParent === 'function' ? cardEffect.getParent() : cardEffect.parent);
            if (!attack || attack.name !== 'useCard' || !attack.card || get.type(attack.card) !== 'gongJi') return null;
            if (cardEffect.name !== get.name(attack.card) || event.card !== attack.card || event.source !== attack.player) return null;
            return attack;
        },
        trigger: { player: 'shouDaoShangHai' },
        forced: true,
        lastDo: true,
        priority: -100,
        filter(event) { return !!lib.skill.bnzz_fz_zhongXuLiXingTai.getAttack(event); },
        async content(event, trigger) {
            trigger.changeDamageNum(1);
            if (trigger.num > 5) trigger.changeDamageNum(5 - trigger.num);
        },
        group: 'bnzz_fz_zhongXuLiXingTai_reset'
    },
    bnzz_fz_zhongXuLiXingTai_reset: {
        audio: false,
        forced: true,
        popup: false,
        trigger: { player: 'chongZhiAfter' },
        async content(event, trigger, player) { player.removeSkill('bnzz_fz_zhongXuLiXingTai'); }
    }
});

Object.assign(translate, {
    bnzz_fz_chiChuiDouShi: '赤槌斗士',
    bnzz_fz_chiChuiDouShi_name: '猫猫',
    bnzz_fz_xuLi: '启动【蓄力】',
    bnzz_fz_xuLi_info: "<!--diy-skill-description-->对自己造成1点法术伤害③，本回合不能发动【震荡冲击】；<span style=\"color:#E6B85C\">（若处于</span><span style=\"color:#A13F32\">【重蓄力形态】</span><span style=\"color:#E6B85C\">）</span>【重置】，选择摸1张牌或弃1张手牌。",
    bnzz_fz_zhongJi: '响应【重击】',
    bnzz_fz_zhongJi_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（主动攻击时①，弃X张同系手牌【展示】,X＞1）</span>执行所有满足的效果：<br>·<span style=\"color:#E6B85C\">（X≥2）</span>本次攻击伤害+1。<br>·<span style=\"color:#E6B85C\">（X≥3）</span>本次攻击无法应战。<br>·<span style=\"color:#E6B85C\">（X≥4）</span>本次攻击强制命中。",
    bnzz_fz_zhenDangChongJi: '响应【震荡冲击】',
    bnzz_fz_zhenDangChongJi_info: '（主动攻击未命中时②）对攻击目标以外的1名其他角色造成1点法术伤害③。',
    bnzz_fz_zhenDangChongJi_blocked: '蓄力',
    bnzz_fz_qianJunChui: '响应【千钧锤】',
    bnzz_fz_qianJunChui_info: "<!--diy-skill-description--><span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">（主动攻击命中时②）</span>本次攻击伤害+2，且不能用【治疗】抵御；【横置】并进入<span style=\"color:#A13F32\">【重蓄力形态】</span>。<br><span style=\"color:#E6B85C\">（此形态下）</span>你受到的攻击伤害+1，至多为5。",
    bnzz_fz_qianJunChui_noHeal: '千钧锤',
    bnzz_fz_zhongXuLiXingTai: '重蓄力形态',
    bnzz_fz_zhongXuLiXingTai_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（此形态下）</span>你受到的攻击伤害+1，至多为5。",
    bnzz_fz_zhongXuLiXingTai_reset: '重蓄力形态'
});

characters.bnzz_fz_chiChuiDouShi = ['bnzz_fz_chiChuiDouShi_name', 'xueGroup', 3.5, [
    'bnzz_fz_xuLi', 'bnzz_fz_zhongJi', 'bnzz_fz_zhenDangChongJi', 'bnzz_fz_qianJunChui'
], []];


// 黑光猎人·里奥多。裁定见百年战争·纷争 README。
function liaoduo_shape(player) { return player.isHengZhi() && player.hasSkill('bnzz_fz_yiYanXingTai'); }
function liaoduo_parent(event, name) {
    const seen = new Set();
    while (event && !seen.has(event)) {
        if (event.name === name) return event;
        seen.add(event);
        event = typeof event.getParent === 'function' ? event.getParent() : event.parent;
    }
    return null;
}
async function liaoduo_removeBullet(owner) {
    for (const target of game.filterPlayer()) {
        const list = target.getExpansions('bnzz_fz_lieHunJinDan_cardEffect').filter(c => c.storage?.bnzzFzHunter === owner.playerid);
        if (list.length) await target.loseToDiscardpile(list);
        if (!target.getExpansions('bnzz_fz_lieHunJinDan_cardEffect').length) target.removeSkill('bnzz_fz_lieHunJinDan_cardEffect');
    }
}
async function liaoduo_clearLock(owner) {
    for (const target of game.filterPlayer()) {
        const list = target.storage.bnzz_fz_lieHunJinDan_lock;
        if (!Array.isArray(list)) continue;
        game.broadcastAll(function (target, remaining) {
            target.storage.bnzz_fz_lieHunJinDan_lock = remaining;
        }, target, list.filter(id => id !== owner.playerid));
        if (!target.storage.bnzz_fz_lieHunJinDan_lock.length) target.removeSkill('bnzz_fz_lieHunJinDan_lock');
    }
}
Object.assign(cards, {
    bnzz_fz_lieHunJinDan_card: { type: 'zhuanShu', enable: false, vanish: true, fullskin: true, image: 'ext:百年战争·纷争/mark_bnzz_lieHunJinDan.webp' }
});
Object.assign(cardTranslate, {
    bnzz_fz_lieHunJinDan_card: '猎魂烬弹'
});
Object.assign(skills, {
    bnzz_fz_wuJinZhuiZhu: {
        audio: false, forced: true, usable: 1,
        trigger: { player: 'gongJiEnd' },
        filter(event, player) { return event.yingZhan !== true && event.player === player && get.is.xingDong(event); },
        async content(event, trigger, player) { await player.addZhiShiWu('bnzz_fz_zhuiLie', 1); }
    },
    bnzz_fz_shenYuanLiRen: {
        audio: false, forced: true, popup: false,
        trigger: { source: 'zaoChengShangHai' },
        filter(event, player) { return player.countZhiShiWu('bnzz_fz_zhuiLie') === 0; },
        async content(event, trigger, player) {
            trigger.canZhiLiao = false;
            game.trySkillAudio('bnzz_fz_shenYuanLiRen', player);
        },
        group: 'bnzz_fz_shenYuanLiRen_full',
        subSkill: {
            full: {
                audio: false, forced: true,
                trigger: { player: 'changeZhiShiWuAfter' },
                filter(event, player) { return event.zhiShiWu === 'bnzz_fz_zhuiLie' && player.isZhiShiWuMax('bnzz_fz_zhuiLie'); },
                async content(event, trigger, player) {
                    await player.removeZhiShiWu('bnzz_fz_zhuiLie', player.countZhiShiWu('bnzz_fz_zhuiLie'));
                    await player.addZhiShiWu('bnzz_fz_benYuan', 1);
                }
            }
        }
    },
    bnzz_fz_huiGuiBenYuan: {
        audio: false, trigger: { player: 'gongJiShi' },
        filter(event, player) { return event.yingZhan !== true && player.countZhiShiWu('bnzz_fz_benYuan') >= 1; },
        async cost(event, trigger, player) {
            const result = await player.chooseBool('回归本源：移除1【本源】，本次攻击无法应战？')
                .set('choice', trigger.target?.side !== player.side && trigger.canYingZhan !== false)
                .set('bnzzFzWorth', trigger.target?.side !== player.side && trigger.canYingZhan !== false)
                .set('ai', function () { return _status.event.bnzzFzWorth === true; }).forResult();
            if (!result?.bool) { event.result = { bool: false }; return; }
            const optional = await player.chooseCard('h', 1, '可以额外弃置1张法术牌【展示】；同系则命中后令1名角色弃1张手牌', function (card, player) {
                return get.type(card) === 'faShu' && lib.filter.cardDiscardable(card, player, 'bnzz_fz_huiGuiBenYuan');
            }).set('bnzzFzSuit', get.xiBie(trigger.card)).set('ai', function (card) {
                return get.xiBie(card) === _status.event.bnzzFzSuit ? 8 - get.value(card, _status.event.player) : 0;
            }).forResult();
            event.result = { bool: true, cards: optional?.bool ? optional.cards : [] };
        },
        async content(event, trigger, player) {
            if (player.countZhiShiWu('bnzz_fz_benYuan') < 1) return;
            const card = event.cards?.[0];
            if (card && (!player.getCards('h').includes(card) || get.type(card) !== 'faShu' || !lib.filter.cardDiscardable(card, player, 'bnzz_fz_huiGuiBenYuan'))) return;
            const same = !!card && get.xiBie(card, player) === get.xiBie(trigger.card);
            await player.removeZhiShiWu('bnzz_fz_benYuan', 1);
            if (card) await player.discard([card]).set('showCards', true);
            trigger.wuFaYingZhan();
            if (same) { trigger.customArgs ||= {}; trigger.customArgs.bnzz_fz_huiGuiBenYuan = true; }
        },
        group: 'bnzz_fz_huiGuiBenYuan_hit',
        subSkill: {
            hit: {
                audio: false, forced: true, popup: false, trigger: { player: 'gongJiMingZhong' },
                filter(event) { return !!event.customArgs?.bnzz_fz_huiGuiBenYuan && !!event.target; },
                async content(event, trigger, player) {
                    const result = await player.chooseTarget('回归本源：令1名角色弃1张手牌', true)
                        .set('ai', target => -get.attitude(_status.event.player, target) * Number(target.countCards('h') > 0)).forResult();
                    const target = result.targets?.[0];
                    if (target?.isIn()) await bnzzFzDiscardHand(target, 1, 'bnzz_fz_huiGuiBenYuan_hit', '回归本源：弃置1张手牌');
                }
            }
        }
    },
    bnzz_fz_lieHunJinDan: {
        audio: false, trigger: { player: 'bnzz_fz_enterYiYan' },
        filter(event, player) { return game.hasPlayer(t => t.side !== player.side); },
        async cost(event, trigger, player) {
            event.result = await player.chooseTarget('猎魂烬弹：选择1名对手', function (card, player, target) { return target.side !== player.side; })
                .set('ai', function (target) { return get.damageEffect2(target, _status.event.player, 1); }).forResult();
        },
        async content(event, trigger, player) {
            const target = event.targets?.[0];
            if (!target?.isIn() || target.side === player.side) return;
            await liaoduo_removeBullet(player);
            const card = game.createCard2('bnzz_fz_lieHunJinDan_card', '', '');
            card.storage ||= {}; card.storage.bnzzFzHunter = player.playerid;
            target.addSkill('bnzz_fz_lieHunJinDan_cardEffect');
            await target.addToExpansion(card, 'gain2').set('gaintag', ['bnzz_fz_lieHunJinDan_cardEffect']);
            player.storage.bnzz_fz_lieHunJinDan = { target: target.playerid, dealt: false };
            player.syncStorage('bnzz_fz_lieHunJinDan');
        },
        group: ['bnzz_fz_lieHunJinDan_damage', 'bnzz_fz_lieHunJinDan_end', 'bnzz_fz_lieHunJinDan_clear'],
        subSkill: {
            damage: {
                audio: false, forced: true, popup: false, priority: 20,
                trigger: { source: 'zaoChengShangHai' },
                filter(event, player) {
                    const data = player.storage.bnzz_fz_lieHunJinDan;
                    return _status.currentPhase === player && data?.target === event.player?.playerid && event.player.getExpansions('bnzz_fz_lieHunJinDan_cardEffect').some(c => c.storage?.bnzzFzHunter === player.playerid);
                },
                async content(event, trigger, player) {
                    trigger.changeDamageNum(1);
                    player.storage.bnzz_fz_lieHunJinDan.dealt = true;
                    player.syncStorage('bnzz_fz_lieHunJinDan');
                }
            },
            end: {
                audio: false, forced: true, popup: false, lastDo: true,
                trigger: { player: 'phaseEnd' },
                filter(event, player) { return !!player.storage.bnzz_fz_lieHunJinDan; },
                async content(event, trigger, player) {
                    const data = player.storage.bnzz_fz_lieHunJinDan;
                    const target = game.findPlayer(t => t.playerid === data.target);
                    await liaoduo_removeBullet(player);
                    if (!data.dealt && target?.isIn()) {
                        const owners = target.storage.bnzz_fz_lieHunJinDan_lock ||= [];
                        if (!owners.includes(player.playerid)) owners.push(player.playerid);
                        target.addSkill('bnzz_fz_lieHunJinDan_lock');
                        target.markSkill('bnzz_fz_lieHunJinDan_lock');
                        target.syncStorage('bnzz_fz_lieHunJinDan_lock');
                    }
                    game.broadcastAll(function (owner) { delete owner.storage.bnzz_fz_lieHunJinDan; }, player);
                }
            },
            clear: {
                audio: false, forced: true, popup: false, firstDo: true,
                trigger: { player: ['phaseBegin', 'dieAfter'] },
                async content(event, trigger, player) {
                    await liaoduo_clearLock(player);
                    await liaoduo_removeBullet(player);
                    game.broadcastAll(function (owner) { delete owner.storage.bnzz_fz_lieHunJinDan; }, player);
                }
            }
        }
    },
    bnzz_fz_lieHunJinDan_cardIntro: { charlotte: true, audio: false },
    bnzz_fz_lieHunJinDan_cardEffect: {
        mark: true, markimage: bnzzFzMarkImage('lieHunJinDan'),
        intro: {
            name: '猎魂烬弹', content: 'expansion', markcount(storage, player) {
                const count = player.countExpansions('bnzz_fz_lieHunJinDan_cardEffect');
                return count > 1 ? count : 0;
            },
            mark: bnzzFzExclusiveMark('bnzz_fz_lieHunJinDan_card', 'bnzz_fz_lieHunJinDan_cardEffect')
        },
        onremove(player, skill) { const list = player.getExpansions(skill); if (list.length) player.loseToDiscardpile(list); }
    },
    bnzz_fz_lieHunJinDan_lock: {
        charlotte: true, mark: true, markimage: bnzzFzMarkImage('lieHunJinDan'), onremove: 'storage',
        intro: { content: '不能获得【治疗】，持续到施放者的下个回合开始前。' },
        audio: false, forced: true, popup: false, trigger: { player: 'changeZhiLiaoBefore' },
        filter(event, player) { return event.num > 0 && player.storage.bnzz_fz_lieHunJinDan_lock?.length > 0; },
        async content(event, trigger) { trigger.cancel(); }
    },
    bnzz_fz_geLieYiShan: {
        audio: false, trigger: { source: 'zaoChengShangHai' },
        filter(event, player) { return event.num > 0 && liaoduo_shape(player); },
        async cost(event, trigger, player) {
            event.result = await player.chooseBool('割裂一闪：强制尽可能使用治疗；剩余伤害改为士气-1并【重置】？')
                .set('choice', trigger.player?.side !== player.side).forResult();
        },
        async content(event, trigger, player) { trigger.bnzz_fz_geLieYiShan = player.playerid; },
        group: ['bnzz_fz_geLieYiShan_heal', 'bnzz_fz_geLieYiShan_replace'],
        subSkill: {
            heal: {
                audio: false, forced: true, popup: false, lastDo: true, priority: -100,
                trigger: { source: 'shouDaoShangHai' },
                filter(event, player) { return event.bnzz_fz_geLieYiShan === player.playerid; },
                async content(event, trigger, player) {
                    const target = trigger.player;
                    // 独立治疗设置窗口保留“每次至多使用1治疗”等本体修正；随后代替可选治疗。
                    trigger.canZhiLiao = false;
                    const heal = game.createEvent('bnzz_fz_geLieYiShan_forcedHeal');
                    heal.player = target; heal.source = player; heal.damageEvent = trigger;
                    heal.card = trigger.card; heal.faShu = trigger.faShu; heal.num = trigger.num;
                    heal.setContent(async function (event) {
                        await event.trigger('zhiLiaoSheZhi');
                        const limit = Number.isFinite(event.zhiLiaoLimit) ? event.zhiLiaoLimit : Infinity;
                        const amount = Math.max(0, Math.min(event.player.zhiLiao, event.damageEvent.num, limit));
                        if (amount > 0) {
                            await event.player.changeZhiLiao(-amount, event.player).set('type', 'damage');
                            event.damageEvent.changeDamageNum(-amount);
                            game.log(event.player, '因【割裂一闪】使用', amount, '点【治疗】');
                        }
                    });
                    await heal;
                }
            },
            replace: {
                audio: false, forced: true, popup: false, lastDo: true, priority: -100,
                trigger: { source: 'chengShouShangHai' },
                filter(event, player) { return event.bnzz_fz_geLieYiShan === player.playerid && event.num > 0; },
                async content(event, trigger, player) {
                    trigger.changeDamageNum(-trigger.num);
                    await trigger.player.changeShiQi(-1);
                    await player.chongZhi();
                    player.removeSkill('bnzz_fz_yiYanXingTai');
                }
            }
        }
    },
    bnzz_fz_siZhiXiuYin: {
        audio: false, type: 'qiDong', trigger: { player: 'qiDong' },
        filter(event, player) { return player.canBiShaShuiJing(); },
        async cost(event, trigger, player) {
            const controls = ['增加1追猎'];
            if (player.countZhiShiWu('bnzz_fz_zhuiLie') > 0) controls.push('移除1追猎');
            controls.push('取消');
            const preferred=player.countZhiShiWu('bnzz_fz_zhuiLie')>=3?'移除1追猎':'增加1追猎';
            const result = await player.chooseControl(controls).set('prompt', '死之嗅印：支付1【水晶】，进入异焰形态并+1攻击行动')
                .set('bnzzFzHuntChoice',preferred).set('ai',function(){return _status.event.bnzzFzHuntChoice;}).forResult();
            event.result = { bool: !!result && result.control !== '取消', cost_data: result?.control };
        },
        async content(event, trigger, player) {
            if (!player.canBiShaShuiJing()) return;
            const remove = event.cost_data === '移除1追猎';
            if (remove && player.countZhiShiWu('bnzz_fz_zhuiLie') < 1) return;
            await player.removeBiShaShuiJing();
            if (remove) await player.removeZhiShiWu('bnzz_fz_zhuiLie', 1);
            else await player.addZhiShiWu('bnzz_fz_zhuiLie', 1);
            const entered = !liaoduo_shape(player);
            await player.hengZhi(); player.addSkill('bnzz_fz_yiYanXingTai');
            player.addGongJi();
            if (entered) await event.trigger('bnzz_fz_enterYiYan');
        },
        ai: { shuiJing: true }
    },
    bnzz_fz_yiYanXingTai: {
        charlotte: true, mark: true, markimage: bnzzFzMarkImage('yiYanXingTai'),
        intro: { content: '可以发动【割裂一闪】。' },
        audio: false, forced: true, popup: false,
        trigger: { player: 'chongZhiAfter' },
        async content(event, trigger, player) { player.removeSkill('bnzz_fz_yiYanXingTai'); },
        group: ['bnzz_fz_yiYanXingTai_morale', 'bnzz_fz_yiYanXingTai_damageEnd'],
        subSkill: {
            morale: {
                audio: false, forced: true, popup: false, trigger: { global: 'changeShiQiEnd' },
                filter(event, player) { const damage = liaoduo_parent(event, 'damage'); return event.num < 0 && event.side === player.side && damage?.player === player && damage.num > 0; },
                async content(event, trigger) { liaoduo_parent(trigger, 'damage').bnzz_fz_yiYanLostMorale = true; }
            },
            damageEnd: {
                audio: false, forced: true, popup: false, trigger: { player: 'chengShouShangHaiAfter' },
                filter(event) { return event.bnzz_fz_yiYanLostMorale === true; },
                async content(event, trigger, player) { await player.chongZhi(); player.removeSkill('bnzz_fz_yiYanXingTai'); }
            }
        }
    },
    bnzz_fz_zhuiLie: { intro: { name: '追猎', content: 'mark', max: 3 }, onremove: 'storage', markimage: bnzzFzMarkImage('zhuiLie') },
    bnzz_fz_benYuan: { intro: { name: '本源', content: 'mark', max: 1 }, onremove: 'storage', markimage: bnzzFzMarkImage('benYuan') }
});
Object.assign(translate, {
    bnzz_fz_heiGuangLieRen: '黑光猎人', bnzz_fz_heiGuangLieRen_name: '里奥多',
    bnzz_fz_wuJinZhuiZhu: '被动【无尽追逐】', bnzz_fz_wuJinZhuiZhu_info: '【回合限定】（【攻击行动】结束时）+1【追猎】。',
    bnzz_fz_shenYuanLiRen: '被动【深渊利刃】', bnzz_fz_shenYuanLiRen_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（</span><span style=\"color:#A13F32\">【追猎】</span><span style=\"color:#E6B85C\">为0时）</span>你造成的伤害不能用【治疗】抵御；<br><span style=\"color:#E6B85C\">（</span><span style=\"color:#A13F32\">【追猎】</span><span style=\"color:#E6B85C\">达到上限时，移除所有</span><span style=\"color:#A13F32\">【追猎】</span><span style=\"color:#E6B85C\">）</span>+1<span style=\"color:#9A7027\">【本源】</span>。",
    bnzz_fz_huiGuiBenYuan: '响应【回归本源】', bnzz_fz_huiGuiBenYuan_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（主动攻击时①，移除1</span><span style=\"color:#9A7027\">【本源】</span><span style=\"color:#E6B85C\">）</span>本次攻击无法应战，你可以弃1张法术牌【展示】；<span style=\"color:#E6B85C\">（若弃牌与攻击牌同系且本次攻击命中②）</span>目标角色弃1张手牌。",
    bnzz_fz_lieHunJinDan: '响应【猎魂烬弹】', bnzz_fz_lieHunJinDan_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（进入</span><span class='hong'>【异焰形态】</span><span style=\"color:#E6B85C\">时）</span>将<span style=\"color:#A13F32\">【猎魂烬弹】</span>放置在1名对手面前。",
    bnzz_fz_lieHunJinDan_cardEffect: '专属【猎魂烬弹】', bnzz_fz_lieHunJinDan_cardEffect_info: "<!--diy-skill-description--><span class='greentext'>被动【猎魂烬弹】</span><br>黑光猎人对你造成的伤害+1。<br><span style=\"color:#E6B85C\">（黑光猎人的回合结束时）</span>移除<span style=\"color:#A13F32\">【猎魂烬弹】</span>；<span style=\"color:#E6B85C\">（若本回合黑光猎人未对你造成伤害）</span>直到黑光猎人的下个回合开始前，你不能获得【治疗】。",
    bnzz_fz_lieHunJinDan_lock: '猎魂烬弹·禁疗', bnzz_fz_lieHunJinDan_lock_info: '直到施放者的下个回合开始前，你不能获得【治疗】。',
    bnzz_fz_geLieYiShan: '响应【割裂一闪】', bnzz_fz_geLieYiShan_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（</span><span class='hong'>【异焰形态】</span><span style=\"color:#E6B85C\">下，你造成伤害时③）</span>本次伤害须尽可能用【治疗】抵御，优先于【深渊利刃】的禁疗；<span style=\"color:#E6B85C\">（治疗后仍将实际造成伤害⑤）</span>抵御剩余伤害，目标方士气-1，你【重置】。",
    bnzz_fz_siZhiXiuYin: '启动【死之嗅印】', bnzz_fz_siZhiXiuYin_info: "<!--diy-skill-description--><span class='lan'>【水晶】</span>+1<span style=\"color:#A13F32\">【追猎】</span>或移除1<span style=\"color:#A13F32\">【追猎】</span>，【横置】进入<span class='hong'>【异焰形态】</span>，本回合+1【攻击行动】。<span style=\"color:#E6B85C\">（你实际承受伤害导致我方士气下降，结算完成后）</span>【重置】。",
    bnzz_fz_yiYanXingTai: '异焰形态', bnzz_fz_yiYanXingTai_info: "<!--diy-skill-description-->可以发动【割裂一闪】。",
    bnzz_fz_zhuiLie: '追猎', bnzz_fz_zhuiLie_info: '专属指示物，上限为3。', bnzz_fz_benYuan: '本源', bnzz_fz_benYuan_info: '专属指示物，上限为1。'
});
characters.bnzz_fz_heiGuangLieRen = ['bnzz_fz_heiGuangLieRen_name', 'jiGroup', 4.5,
    ['bnzz_fz_wuJinZhuiZhu', 'bnzz_fz_shenYuanLiRen', 'bnzz_fz_huiGuiBenYuan', 'bnzz_fz_lieHunJinDan', 'bnzz_fz_geLieYiShan', 'bnzz_fz_siZhiXiuYin', 'bnzz_fz_lieHunJinDan_cardIntro', 'bnzz_fz_zhuiLie', 'bnzz_fz_benYuan'], []];


async function fz_placeSingle(player,cards,tag) {
    await player.addGaiPai(cards,tag,true);
    const held=player.getGaiPai(tag);
    if(held.length>1){
        const result=await player.chooseCardButton(held,held.length-1,true,get.translation(tag)).set('ai',b=>8-get.value(b.link)).forResult();
        await player.discard(result.links,tag).set('visible',true);
    }
    return player.getGaiPai(tag)[0];
}

// 四季旅狐·月铃。独立片段；外层提供 lib/game/ui/get/ai/_status 及 skills/translate/characters。
Object.assign(skills, {
    bnzz_fz_shiJieJiangLin: {
        audio: false,
        type: 'qiDong',
        trigger: { player: 'qiDong' },
        filter(event, player) {
            return player.countCards('h') > 0;
        },
        async cost(event, trigger, player) {
            event.result = await player.chooseCard('h', 1, '时节降临：展示1张手牌并放置为【季节】')
                .set('ai', function (card) {
                    const player = _status.event.player;
                    let score = 5 - get.value(card);
                    for (const held of player.getCards('h')) {
                        if (held !== card && get.type(held) === 'gongJi' && get.xiBie(held) === get.xiBie(card)) score += 1.5;
                    }
                    if (['feng', 'huo', 'di', 'shui'].includes(get.xiBie(card))) score += 1;
                    return score;
                }).forResult();
        },
        async content(event, trigger, player) {
            const card = event.cards?.[0];
            if (!card || !player.getCards('h').includes(card)) return;
            await player.showCards([card], '时节降临：展示【季节】');
            if (!player.getCards('h').includes(card)) return;
            const season = await fz_placeSingle(player, [card], 'bnzz_fz_jiJie');
            if (!season) return;
            game.broadcastAll(function (target, element) {
                target.storage.bnzz_fz_shiJieJiangLin_bonus = element;
            }, player, get.xiBie(season));
            player.syncStorage('bnzz_fz_shiJieJiangLin_bonus');
            player.addTempSkill('bnzz_fz_shiJieJiangLin_bonus', { global: 'phaseAfter' });
        }
    },
    bnzz_fz_huiXuanShanWu: {
        audio: false,
        type: 'faShu',
        enable: 'faShu',
        usable: 1,
        selectTarget: 1,
        filterTarget: true,
        async content(event, trigger, player) {
            const target = event.target;
            if (!target || !target.isIn()) return;
            await target.faShuDamage(1, player, 'nocard');
            await player.faShuDamage(1, player, 'nocard');
        },
        ai: {
            order: 4,
            result: {
                player(player) { return get.damageEffect(player, 1); },
                target(player, target) { return get.damageEffect(target, 1); }
            }
        }
    },
    bnzz_fz_shiJieSiFeng: {
        audio: false,
        trigger: { player: 'faShuEnd' },
        getAction(event, player) {
            if (!event || event.player !== player || !['useCard', 'useSkill'].includes(event.name)) return null;
            if (event.yingZhan === true) return null;
            const seen = new Set();
            for (let current = event; current && !seen.has(current);) {
                seen.add(current);
                if (current !== event && ['useCard', 'useSkill'].includes(current.name)) return null;
                if (current.action === true) return current.player === player ? current : null;
                if (['xingDong', 'phase'].includes(current.name)) return null;
                current = typeof current.getParent === 'function' ? current.getParent() : current.parent;
            }
            return null;
        },
        getSeason(player) {
            const card = player.getGaiPai('bnzz_fz_jiJie')[0];
            return card ? get.xiBie(card) : null;
        },
        filter(event, player) {
            const action = lib.skill.bnzz_fz_shiJieSiFeng.getAction(event, player);
            if (!action || action.bnzzFzSiFengResolved) return false;
            const element = lib.skill.bnzz_fz_shiJieSiFeng.getSeason(player);
            if (!['feng', 'huo', 'di', 'shui'].includes(element)) return false;
            return element !== 'feng' || game.hasPlayer(function (target) { return target.hasNengLiang(); });
        },
        async cost(event, trigger, player) {
            const element = lib.skill.bnzz_fz_shiJieSiFeng.getSeason(player);
            const prompts = {
                feng: '时节四风·和风：令1名拥有能量的角色+1【治疗】',
                huo: '时节四风·熏风：对1名角色造成1点法术伤害',
                di: '时节四风·金风：令1名角色摸1张牌，但不超过手牌上限',
                shui: '时节四风·朔风：令1名角色弃置1张手牌'
            };
            if (!prompts[element]) { event.result = { bool: false }; return; }
            event.result = await player.chooseTarget(prompts[element], function (card, player, target) {
                return _status.event.bnzzFzSeasonElement !== 'feng' || target.hasNengLiang();
            }).set('bnzzFzSeasonElement', element).set('ai', function (target) {
                const player = _status.event.player;
                const element = _status.event.bnzzFzSeasonElement;
                if (element === 'huo') return get.damageEffect2(target, player, 1);
                if (element === 'feng') return target.zhiLiao < target.getZhiLiaoLimit() ? get.attitude(player, target) : 0;
                if (element === 'di') return target.countCards('h') < target.getHandcardLimit() ? get.attitude(player, target) : 0;
                return target.countCards('h') > 0 ? -get.attitude(player, target) : 0;
            }).forResult();
            if (event.result?.bool) event.result.cost_data = element;
        },
        async content(event, trigger, player) {
            const target = event.targets?.[0], element = event.cost_data;
            const action = lib.skill.bnzz_fz_shiJieSiFeng.getAction(trigger, player);
            if (!target?.isIn() || !action || action.bnzzFzSiFengResolved ||
                element !== lib.skill.bnzz_fz_shiJieSiFeng.getSeason(player)) return;
            if (element === 'feng' && !target.hasNengLiang()) return;
            action.bnzzFzSiFengResolved = true;
            if (element === 'feng') await target.changeZhiLiao(1, player);
            else if (element === 'huo') await target.faShuDamage(1, player, 'nocard');
            else if (element === 'di') {
                if (target.countCards('h') < target.getHandcardLimit()) await target.draw(1);
            } else if (element === 'shui') {
                await bnzzFzDiscardHand(target, 1, 'bnzz_fz_shiJieSiFeng', '时节四风·朔风：弃置1张手牌');
            } else return;
            event.bnzzFzSiFengCompleted = true;
        }
    },
    bnzz_fz_yuanSuYongDong: {
        audio: false,
        usable: 1,
        trigger: { player: 'bnzz_fz_shiJieSiFengAfter' },
        filter(event, player) { return event.bnzzFzSiFengCompleted === true && player.canBiShaShuiJing(); },
        async cost(event, trigger, player) {
            const worth=player.canFaShu()&&player.countCards('h',card=>get.type(card)==='faShu')>0;
            event.result = await player.chooseBool('元素涌动：支付【水晶】，额外+1【法术行动】？')
                .set('choice', worth).set('bnzzFzWorth',worth)
                .set('ai',function(){return _status.event.bnzzFzWorth===true;}).forResult();
        },
        async content(event, trigger, player) {
            if (!trigger.bnzzFzSiFengCompleted || !player.canBiShaShuiJing()) return;
            await player.removeBiShaShuiJing();
            player.addFaShu(1);
        },
        ai: { shuiJing: true }
    },
    bnzz_fz_shiJieLengJing: {
        audio: false,
        type: 'faShu',
        enable: 'faShu',
        position: 'h',
        selectCard: [3, Infinity],
        selectTarget: 1,
        filterTarget: true,
        complexCard: true,
        discard: false,
        lose: false,
        filter(event, player) {
            if (!player.canBiShaBaoShi()) return false;
            const elements = new Set();
            for (const card of player.getCards('h')) {
                if (lib.filter.cardDiscardable(card, player, 'bnzz_fz_shiJieLengJing')) elements.add(get.xiBie(card));
            }
            return elements.size >= 3;
        },
        filterCard(card, player) {
            if (!lib.filter.cardDiscardable(card, player, 'bnzz_fz_shiJieLengJing')) return false;
            return !ui.selected.cards.some(function (selected) { return get.xiBie(selected) === get.xiBie(card); });
        },
        check(card) {
            if(ui.selected.cards.length>=4)return 0;
            const target=ui.selected.targets?.[0];
            const effective=target?get.damageEffect2(target,_status.event.player,Math.max(1,ui.selected.cards.length-1)):1;
            return ui.selected.cards.length>=3&&effective<=1?0:7-get.value(card);
        },
        async content(event, trigger, player) {
            const cards = event.cards || [], target = event.target;
            if (cards.length < 3 || !target?.isIn() || !player.canBiShaBaoShi()) return;
            const hand = player.getCards('h');
            const elements = new Set();
            for (const card of cards) {
                if (!hand.includes(card) || !lib.filter.cardDiscardable(card, player, 'bnzz_fz_shiJieLengJing')) return;
                elements.add(get.xiBie(card));
            }
            if (elements.size !== cards.length) return;
            await player.removeBiShaBaoShi();
            for (const card of cards) {
                if (!player.getCards('h').includes(card) || !lib.filter.cardDiscardable(card, player, 'bnzz_fz_shiJieLengJing')) return;
            }
            await player.discard(cards).set('showCards', true);
            if (target.isIn()) await target.faShuDamage(cards.length - 2, player, 'nocard');
        },
        ai: {
            baoShi: true, order: 4,
            result: { target(player, target) { return get.damageEffect(target, Math.max(1, ui.selected.cards.length - 2)); } }
        }
    },
    bnzz_fz_jiJie: {
        intro: { name: '季节', content: 'gaiPai', markcount: 'gaiPai', max: 1, show: true },
        markimage: bnzzFzMarkImage('jiJie'),
        audio: false,
        forced: true,
        trigger: { global: 'phaseEnd' },
        filter(event, player) { return event?.player === player && player.hasGaiPai('bnzz_fz_jiJie'); },
        async content(event, trigger, player) {
            const cards = player.getGaiPai('bnzz_fz_jiJie');
            if (cards.length) await player.gain(cards, 'gain2');
        }
    },
    bnzz_fz_shiJieJiangLin_bonus: {
        audio: false,
        charlotte: true,
        forced: true,
        popup: false,
        trigger: { player: 'gongJiBefore' },
        filter(event, player) {
            return !!event.card && get.type(event.card) === 'gongJi' &&
                get.xiBie(event.card) === player.storage.bnzz_fz_shiJieJiangLin_bonus;
        },
        async content(event, trigger) { trigger.changeDamageNum(1); },
        onremove(player, skill) {
            game.broadcastAll(function (target, id) { delete target.storage[id]; }, player, skill);
        }
    }
});

Object.assign(translate, {
    bnzz_fz_siJiLvHu: '四季旅狐',
    bnzz_fz_siJiLvHu_name: '月铃',
    bnzz_fz_shiJieJiangLin: '启动【时节降临】',
    bnzz_fz_shiJieJiangLin_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（将1张手牌【展示】并置为</span><span style=\"color:#537D28\">【季节】</span><span style=\"color:#E6B85C\">）</span>本回合你发动的与<span style=\"color:#537D28\">【季节】</span>同系的攻击伤害+1。<br><span style=\"color:#E6B85C\">（你的回合结束时）</span>将<span style=\"color:#537D28\">【季节】</span>加入手牌。",
    bnzz_fz_huiXuanShanWu: '法术【回旋扇舞】',
    bnzz_fz_huiXuanShanWu_info: '【回合限定】对1名角色和你各造成1点法术伤害③。',
    bnzz_fz_shiJieSiFeng: '响应【时节四风】',
    bnzz_fz_shiJieSiFeng_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（你的【法术行动】结束时）</span>按<span style=\"color:#537D28\">【季节】</span>的系别选择目标角色并执行对应效果：<br>·【和风】<span style=\"color:#E6B85C\">（风系）</span>拥有【能量】的目标角色+1【治疗】。<br>·【熏风】<span style=\"color:#E6B85C\">（火系）</span>对目标角色造成1点法术伤害③。<br>·【金风】<span style=\"color:#E6B85C\">（地系）</span>目标角色摸1张牌，不超过手牌上限。<br>·【朔风】<span style=\"color:#E6B85C\">（水系）</span>目标角色弃1张手牌。",
    bnzz_fz_yuanSuYongDong: '响应【元素涌动】',
    bnzz_fz_yuanSuYongDong_info: '【回合限定】【水晶】（【时节四风】结算完成后）+1【法术行动】。',
    bnzz_fz_shiJieLengJing: '法术【时节棱镜】',
    bnzz_fz_shiJieLengJing_info: "<!--diy-skill-description--><span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">（弃X张异系的手牌【展示】，X＞2）</span>对1名角色造成（X-2）点法术伤害③。",
    bnzz_fz_jiJie: '季节',
    bnzz_fz_jiJie_info: "<!--diy-skill-description-->展示型盖牌，上限是1。",
    bnzz_fz_shiJieJiangLin_bonus: '时节降临'
});

characters.bnzz_fz_siJiLvHu = ['bnzz_fz_siJiLvHu_name', 'huanGroup', 4, [
    'bnzz_fz_shiJieJiangLin', 'bnzz_fz_huiXuanShanWu', 'bnzz_fz_shiJieSiFeng',
    'bnzz_fz_yuanSuYongDong', 'bnzz_fz_shiJieLengJing', 'bnzz_fz_jiJie'
], []];


// 提灯人·希尔。萤火采用本体盖牌接口；耗尽响应在支付所属技能完成后开启。
function xier_ready(player) { return !player.hasSkill('bnzz_fz_wuGuangXingTai'); }
function xier_action(event, player) { return event.player === player && event.yingZhan !== true && get.is.xingDong(event); }
function xier_contains(event, ancestor) {
    const seen = new Set();
    while (event && !seen.has(event)) {
        if (event === ancestor) return true;
        seen.add(event); event = typeof event.getParent === 'function' ? event.getParent() : event.parent;
    }
    return false;
}
async function xier_spend(player, list, event) {
    const held = player.getGaiPai('bnzz_fz_yingHuo');
    const cards = [...new Set(list || [])];
    if (!cards.length || cards.some(card => !held.includes(card))) return false;
    await player.discard(cards, 'bnzz_fz_yingHuo').set('showHiddenCards', true);
    if (held.length > 0 && !player.countGaiPai('bnzz_fz_yingHuo')) event.bnzzFzFireflyEmptied = true;
    return true;
}
async function xier_finishSpend(player, event) {
    if (event.bnzzFzFireflyEmptied && player.countGaiPai('bnzz_fz_yingHuo') === 0) await event.trigger('bnzz_fz_fireflySpentResolved');
}
function xier_clearLocks(source) {
    for (const target of game.filterPlayer()) {
        const list = target.storage.bnzz_fz_wuGuang_lock;
        if (!Array.isArray(list)) continue;
        target.storage.bnzz_fz_wuGuang_lock = list.filter(item => item.source !== source.playerid);
        target.syncStorage('bnzz_fz_wuGuang_lock');
        if (!target.storage.bnzz_fz_wuGuang_lock.length) target.removeSkill('bnzz_fz_wuGuang_lock');
    }
}
Object.assign(skills, {
    bnzz_fz_tanZhiHeiAn: {
        audio: false, usable: 1, trigger: { player: ['gongJiEnd', 'faShuEnd'] },
        filter(event, player) {
            return xier_ready(player) && xier_action(event, player) && !player.storage.bnzz_fz_tanZhiBlocked && player.countGaiPai('bnzz_fz_yingHuo') < 3 && player.countCards('h') > 0;
        },
        async cost(event, trigger, player) {
            event.result = await player.chooseCard('h', 1, '探知黑暗：将1张手牌作为【萤火】，本回合不能发动辉光逸散')
                .set('ai', function (card) { return 8 - get.value(card, _status.event.player); }).forResult();
        },
        async content(event, trigger, player) {
            const card = event.cards?.[0];
            if (!card || !player.getCards('h').includes(card) || player.countGaiPai('bnzz_fz_yingHuo') >= 3) return;
            await player.addGaiPai(card, player, 'bnzz_fz_yingHuo');
            if (player.getGaiPai('bnzz_fz_yingHuo').includes(card)) {
                player.storage.bnzz_fz_huiGuangBlocked = true;
                player.syncStorage('bnzz_fz_huiGuangBlocked');
            }
        }
    },
    bnzz_fz_zhiYinWeiGuang: {
        audio: false, trigger: { global: 'teShuEnd' },
        filter(event, player) { return xier_ready(player) && event.player?.side === player.side && player.countGaiPai('bnzz_fz_yingHuo') > 0; },
        async cost(event, trigger, player) {
            const result = await player.chooseCardButton(player.getGaiPai('bnzz_fz_yingHuo'), '指引微光：移除1个萤火，特殊行动者+1治疗', 1)
                .set('bnzzFzUseful', trigger.player.zhiLiao < trigger.player.getZhiLiaoLimit())
                .set('ai', function (button) { return _status.event.bnzzFzUseful ? 8 - get.value(button.link, _status.event.player) : 0; }).forResult();
            event.result = { bool: !!result?.bool, cost_data: result?.links || [] };
        },
        async content(event, trigger, player) {
            if (!trigger.player?.isIn() || !await xier_spend(player, event.cost_data, event)) return;
            await trigger.player.changeZhiLiao(1, player);
            await xier_finishSpend(player, event);
        }
    },
    bnzz_fz_huiGuangYiSan: {
        audio: false, usable: 1, trigger: { player: 'gongJiEnd' },
        filter(event, player) { return xier_ready(player) && xier_action(event, player) && !player.storage.bnzz_fz_huiGuangBlocked && player.countGaiPai('bnzz_fz_yingHuo') > 0; },
        async cost(event, trigger, player) {
            const material = await player.chooseCardButton(player.getGaiPai('bnzz_fz_yingHuo'), '辉光逸散：移除1个萤火', 1)
                .set('ai', function (button) { return 8 - get.value(button.link, _status.event.player); }).forResult();
            if (!material?.bool) { event.result = { bool: false }; return; }
            const attackReady=player.getCards('h').some(card=>get.type(card)==='gongJi'&&player.hasUseTargetXingBei(card));
            const healValue=Math.max(0,...game.players.filter(target=>target.isIn()).map(target=>get.zhiLiaoEffect2(target,player,1)));
            const effectValues={'额外攻击行动':attackReady?2.1:0,'令目标获得治疗':healValue,'取消':0};
            const choice = await player.chooseControl(['额外攻击行动', '令目标获得治疗', '取消']).set('prompt', '辉光逸散：选择效果')
                .set('bnzzFzEffectValues',effectValues)
                .set('ai',function(){const scores=_status.event.bnzzFzEffectValues;let best='取消',value=0;for(const item of ['额外攻击行动','令目标获得治疗'])if((scores[item]||0)>value){best=item;value=scores[item]||0;}return best;}).forResult();
            if (!choice || choice.control === '取消') { event.result = { bool: false }; return; }
            let targets = [];
            if (choice.control === '令目标获得治疗') {
                const result = await player.chooseTarget('辉光逸散：选择1名角色+1治疗', function () { return true; })
                    .set('ai', function (target) { return get.zhiLiaoEffect2(target,_status.event.player,1); }).forResult();
                if (!result?.bool) { event.result = { bool: false }; return; }
                targets = result.targets;
            }
            event.result = { bool: true, targets: targets, cost_data: { cards: material.links, mode: choice.control } };
        },
        async content(event, trigger, player) {
            const data = event.cost_data;
            if (!data || (data.mode === '令目标获得治疗' && !event.targets?.[0]?.isIn())) return;
            if (!await xier_spend(player, data.cards, event)) return;
            player.storage.bnzz_fz_tanZhiBlocked = true;
            player.syncStorage('bnzz_fz_tanZhiBlocked');
            if (data.mode === '额外攻击行动') player.addGongJi();
            else await event.targets[0].changeZhiLiao(1, player);
            await xier_finishSpend(player, event);
        }
    },
    bnzz_fz_yingRan: {
        audio: false, trigger: { global: 'zaoChengShangHai' },
        // 只认最近技能结算内真实从手牌支付的牌；普通攻击/法术牌伤害不算技能效果。
        materialCards(damage) {
            const source = damage.source;
            if (!source) return [];
            let current = typeof damage.getParent === 'function' ? damage.getParent() : damage.parent;
            const seen = new Set();
            let skillEvent = null;
            while (current && !seen.has(current)) {
                seen.add(current);
                if (current.name === 'useCard') break;
                const skill = current.skill || current.name;
                if (current.player === source && lib.skill[skill] && !String(skill).startsWith('_')) { skillEvent = current; break; }
                current = typeof current.getParent === 'function' ? current.getParent() : current.parent;
            }
            if (!skillEvent) return [];
            const declared = Array.isArray(skillEvent.cards) ? skillEvent.cards : [];
            const result = [];
            for (const loss of source.getHistory('lose')) {
                if (!xier_contains(loss, skillEvent)) continue;
                const hs = loss.hs || [];
                let paid = hs.filter(card => declared.includes(card));
                let parent = typeof loss.getParent === 'function' ? loss.getParent() : loss.parent;
                const visited = new Set();
                while (parent && parent !== skillEvent && !visited.has(parent)) {
                    visited.add(parent);
                    if (parent.name === 'discard' && parent.showCards === true) { paid = hs; break; }
                    parent = typeof parent.getParent === 'function' ? parent.getParent() : parent.parent;
                }
                for (const card of paid) if (!result.includes(card)) result.push(card);
            }
            return result;
        },
        suitCounts(damage) {
            const counts = {};
            for (const card of lib.skill.bnzz_fz_yingRan.materialCards(damage)) {
                const suit = get.xiBie(card, false);
                if (suit) counts[suit] = (counts[suit] || 0) + 1;
            }
            return counts;
        },
        filter(event, player) {
            return xier_ready(player) && !!event.source && event.source !== player && event.num > 0 &&
                player.countGaiPai('bnzz_fz_yingHuo') > 0 && lib.skill.bnzz_fz_yingRan.materialCards(event).length > 0;
        },
        canSpend(player, cards, counts) {
            if (!cards?.length || new Set(cards).size !== cards.length) return false;
            const held = player.getGaiPai('bnzz_fz_yingHuo'), remaining = { ...counts };
            return cards.every(card => {
                const suit = get.xiBie(card, false);
                if (!held.includes(card) || !(remaining[suit] > 0)) return false;
                remaining[suit]--;
                return true;
            });
        },
        check(event, player) { return !!event.player?.isIn() && event.player.side === player.side && event.num > 0; },
        async cost(event, trigger, player) {
            const counts = lib.skill.bnzz_fz_yingRan.suitCounts(trigger);
            const held = player.getGaiPai('bnzz_fz_yingHuo');
            const result = await player.chooseCardButton(held, '萤燃：按费用牌逐张匹配同系萤火，伤害-X', [1, held.length])
                .set('bnzzFzSuitCounts', counts).set('bnzzFzDamage', trigger.num)
                .set('filterButton', function (button) {
                    const suit = get.xiBie(button.link, false);
                    const used = ui.selected.buttons.filter(item => get.xiBie(item.link, false) === suit).length;
                    return used < (_status.event.bnzzFzSuitCounts[suit] || 0);
                }).set('ai', function (button) {
                    return ui.selected.buttons.length < _status.event.bnzzFzDamage ? 8 - get.value(button.link, _status.event.player) : 0;
                }).forResult();
            event.result = result?.bool && lib.skill.bnzz_fz_yingRan.canSpend(player, result.links, counts)
                ? { bool: true, cost_data: result.links } : { bool: false };
        },
        async content(event, trigger, player) {
            const selected = event.cost_data, skill = lib.skill.bnzz_fz_yingRan;
            if (trigger.num <= 0 || !skill.canSpend(player, selected, skill.suitCounts(trigger))) return;
            if (!await xier_spend(player, selected, event)) return;
            trigger.changeDamageNum(-selected.length);
            await xier_finishSpend(player, event);
        }
    },
    bnzz_fz_yingHuoNingZhao: {
        audio: false, type: 'qiDong', trigger: { player: 'qiDong' },
        filter(event, player) { return player.canBiShaShuiJing(); },
        async cost(event, trigger, player) {
            event.result = await player.chooseBool('萤火凝照：支付1【水晶】，从牌堆获得2张牌作为萤火？')
                .set('choice', player.countGaiPai('bnzz_fz_yingHuo') < 3).forResult();
        },
        async content(event, trigger, player) {
            if (!player.canBiShaShuiJing()) return;
            await player.removeBiShaShuiJing();
            const list = get.cards(2);
            await player.addGaiPai(list, 'bnzz_fz_yingHuo');
        },
        ai: { shuiJing: true }
    },
    bnzz_fz_guangMangXiaoShi: {
        audio: false, trigger: { player: 'bnzz_fz_fireflySpentResolved' },
        filter(event, player) { return event.bnzzFzFireflyEmptied === true && !player.countGaiPai('bnzz_fz_yingHuo') && player.canBiShaBaoShi() && game.hasPlayer(t => t !== player); },
        async cost(event, trigger, player) {
            const controls = ['索取指定系列'];
            if (player.countCards('h') && game.hasPlayer(t => t.side !== player.side)) controls.unshift('展示萤火封锁');
            controls.push('取消');
            const mode = await player.chooseControl(controls).set('prompt', '光芒消逝：支付1【宝石】，横置进入无光形态')
                .set('bnzzFzLightOptions',controls).set('ai',function(){
                    const options=_status.event.bnzzFzLightOptions,player=_status.event.player;
                    const enemy=game.players.find(target=>target.isIn()&&target.side!==player.side);
                    if(options.includes('展示萤火封锁')&&enemy&&enemy.countCards('h')>=2)return '展示萤火封锁';
                    return '索取指定系列';
                }).forResult();
            if (!mode || mode.control === '取消') { event.result = { bool: false }; return; }
            let material = [];
            if (mode.control === '展示萤火封锁') {
                const cards = await player.chooseCard('h', 1, '展示1张手牌作为萤火，封锁对手从手中打出同系牌')
                    .set('ai', function (card) { return 8 - get.value(card, _status.event.player); }).forResult();
                if (!cards?.bool) { event.result = { bool: false }; return; }
                material = cards.cards;
            }
            const chosen = await player.chooseTarget('光芒消逝：选择目标', function (card, player, target) {
                return _status.event.bnzzFzSeal ? target.side !== player.side : target !== player;
            }).set('bnzzFzSeal', mode.control === '展示萤火封锁')
                .set('ai', function (target) {
                    const player=_status.event.player;
                    if(_status.event.bnzzFzSeal)return -get.attitude(player,target)+target.countCards('h')*0.15;
                    if(target.side!==player.side)return 2+target.countCards('h')*0.1;
                    return target.countCards('h')?0.5:0;
                }).forResult();
            if (!chosen?.bool) { event.result = { bool: false }; return; }
            let suit = null;
            if (mode.control === '索取指定系列') {
                const enemy = chosen.targets[0].side !== player.side;
                const suits = ['feng', 'huo', 'shui', 'di', 'lei', 'guang', 'an'].filter(s => !enemy || !['guang', 'an'].includes(s));
                const suitScores={};
                for(const suit of suits)suitScores[suit]=chosen.targets[0].countCards('h',card=>get.xiBie(card,chosen.targets[0])===suit);
                const result = await player.chooseControl(suits).set('prompt', '指定需要交出的牌系别')
                    .set('bnzzFzSuitScores',suitScores).set('bnzzFzSuitOptions',suits)
                    .set('bnzzFzSuitTargetIsEnemy',enemy)
                    .set('ai',function(){const scores=_status.event.bnzzFzSuitScores,options=_status.event.bnzzFzSuitOptions,enemy=_status.event.bnzzFzSuitTargetIsEnemy;return options.reduce((best,item)=>enemy?scores[item]<scores[best]?item:best:scores[item]>scores[best]?item:best,options[0]);}).forResult();
                suit = result?.control;
                if (!suits.includes(suit)) { event.result = { bool: false }; return; }
            }
            event.result = { bool: true, targets: chosen.targets, cards: material, cost_data: { mode: mode.control, suit: suit } };
        },
        async content(event, trigger, player) {
            const target = event.targets?.[0], data = event.cost_data, card = event.cards?.[0];
            if (!target?.isIn() || !data || !player.canBiShaBaoShi()) return;
            if (data.mode === '展示萤火封锁' && (!card || !player.getCards('h').includes(card) || target.side === player.side)) return;
            const suit = card ? get.xiBie(card, player) : data.suit;
            await player.removeBiShaBaoShi();
            await player.hengZhi(); player.addSkill('bnzz_fz_wuGuangXingTai');
            if (data.mode === '展示萤火封锁') {
                await player.addGaiPai(card, player, 'bnzz_fz_yingHuo', true);
                if (player.getGaiPai('bnzz_fz_yingHuo').includes(card)) {
                    const list = target.storage.bnzz_fz_wuGuang_lock ||= [];
                    list.push({ source: player.playerid, suit: suit });
                    target.addSkill('bnzz_fz_wuGuang_lock'); target.markSkill('bnzz_fz_wuGuang_lock');
                    target.syncStorage('bnzz_fz_wuGuang_lock');
                }
            } else {
                const result = await target.chooseCard('h', 1, '光芒消逝：可以交出1张' + get.translation(suit) + '系手牌；否则受到2点法术伤害', function (card, player) {
                    return get.xiBie(card, player) === _status.event.bnzzFzSuit;
                }).set('bnzzFzSuit', suit).set('ai', function (card) { return 12 - get.value(card, _status.event.player); }).forResult();
                const given = result?.bool ? result.cards || [] : [];
                if (given.length && target.getCards('h').includes(given[0]) && get.xiBie(given[0], target) === suit) {
                    await target.showCards(given, '光芒消逝');
                    await target.give(given, player);
                } else {
                    await target.faShuDamage(2, player);
                    await player.addZhanJi('baoShi', 1);
                }
            }
        },
        ai: { baoShi: true }
    },
    bnzz_fz_wuGuangXingTai: {
        charlotte: true, mark: true, markimage: bnzzFzMarkImage('wuGuangXingTai'),
        intro: { content: '不能发动其他响应技。你的回合开始时【重置】；封锁随形态结束。' },
        init(player, skill) { player.addSkillBlocker(skill); },
        onremove(player, skill) { player.removeSkillBlocker(skill); xier_clearLocks(player); },
        skillBlocker(skill) {
            if (skill === 'bnzz_fz_guangMangXiaoShi' || lib.skill[skill]?.charlotte) return false;
            return String(lib.translate[skill] || '').startsWith('响应【');
        },
        audio: false, forced: true, popup: false, firstDo: true,
        trigger: { player: ['phaseBegin', 'chongZhiAfter', 'dieAfter'] },
        async content(event, trigger, player) {
            if (event.triggername === 'phaseBegin') await player.chongZhi();
            player.removeSkill('bnzz_fz_wuGuangXingTai');
        }
    },
    bnzz_fz_wuGuang_lock: {
        charlotte: true, mark: true, markimage: bnzzFzMarkImage('wuGuangXingTai'), onremove: 'storage',
        intro: { content(storage) { return '不能从手中打出：' + [...new Set((storage || []).map(item => get.translation(item.suit)))].join('、') + '系牌。'; } },
        blocks(card, player) {
            const materials = get.itemtype(card) === 'card' ? [card] : (card.cards || []);
            if (!materials.some(c => player.getCards('h').includes(c))) return false;
            return (player.storage.bnzz_fz_wuGuang_lock || []).some(item => item.suit === get.xiBie(card, player));
        },
        mod: {
            cardEnabled(card, player) { if (lib.skill.bnzz_fz_wuGuang_lock.blocks(card, player)) return false; },
            cardEnabled2(card, player) { if (lib.skill.bnzz_fz_wuGuang_lock.blocks(card, player)) return false; },
            cardRespondable(card, player) { if (lib.skill.bnzz_fz_wuGuang_lock.blocks(card, player)) return false; }
        }
    },
    bnzz_fz_yingHuo: {
        intro: { name: '萤火', content: 'gaiPai', markcount: 'gaiPai', max: 3 },
        markimage: bnzzFzMarkImage('yingHuo'),
        onremove(player, skill) { const list = player.getGaiPai(skill); if (list.length) player.loseToDiscardpile(list); },
        audio: false, forced: true, popup: false,
        trigger: { player: 'addGaiPaiAfter' },
        filter(event, player) { return event.gaiPai === 'bnzz_fz_yingHuo' && player.countGaiPai('bnzz_fz_yingHuo') > 3; },
        async content(event, trigger, player) {
            const held = player.getGaiPai('bnzz_fz_yingHuo'), excess = held.length - 3;
            if (excess <= 0) return;
            const list = await player.chooseCardButton(held, true, excess, '萤火上限为3：移除多余盖牌')
                .set('ai', function (button) { return 8 - get.value(button.link, _status.event.player); }).forResultLinks() || [];
            if (list.length === excess) await player.discard(list, 'bnzz_fz_yingHuo').set('showHiddenCards', true);
        },
        group: 'bnzz_fz_yingHuo_turnEnd',
        subSkill: {
            turnEnd: {
                audio: false, forced: true, popup: false, charlotte: true,
                trigger: { global: 'phaseAfter' },
                async content(event, trigger, player) {
                    delete player.storage.bnzz_fz_tanZhiBlocked;
                    delete player.storage.bnzz_fz_huiGuangBlocked;
                    player.syncStorage('bnzz_fz_tanZhiBlocked'); player.syncStorage('bnzz_fz_huiGuangBlocked');
                }
            }
        }
    }
});
Object.assign(translate, {
    bnzz_fz_tiDengRen: '提灯人', bnzz_fz_tiDengRen_name: '希尔',
    bnzz_fz_tanZhiHeiAn: '响应【探知黑暗】', bnzz_fz_tanZhiHeiAn_info: "【回合限定】<!--diy-skill-description--><span style=\"color:#E6B85C\">（【攻击行动】或【法术行动】结束时，</span><span style=\"color:#9A7027\">【萤火】</span><span style=\"color:#E6B85C\">未满）</span>将1张手牌盖放为<span style=\"color:#9A7027\">【萤火】</span>，本回合不能再发动【辉光逸散】。",
    bnzz_fz_zhiYinWeiGuang: '响应【指引微光】', bnzz_fz_zhiYinWeiGuang_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（我方角色执行【特殊行动】后，移除1张</span><span style=\"color:#9A7027\">【萤火】</span><span style=\"color:#E6B85C\">）</span>该角色+1【治疗】。",
    bnzz_fz_huiGuangYiSan: '响应【辉光逸散】', bnzz_fz_huiGuangYiSan_info: "【回合限定】<!--diy-skill-description--><span style=\"color:#E6B85C\">（【攻击行动】结束时，移除1张</span><span style=\"color:#9A7027\">【萤火】</span><span style=\"color:#E6B85C\">）</span>选择一项：<br>·+1【攻击行动】。<br>·目标角色+1【治疗】。<br>本回合不能再发动【探知黑暗】。",
    bnzz_fz_yingRan: '响应【萤燃】', bnzz_fz_yingRan_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（其他角色造成技能伤害时③，且该效果以打出手牌为条件，移除X张与费用牌逐张同系的</span><span style=\"color:#9A7027\">【萤火】</span><span style=\"color:#E6B85C\">）</span>本次伤害-X。每张费用牌至多匹配1张<span style=\"color:#9A7027\">【萤火】</span>。",
    bnzz_fz_yingHuoNingZhao: '启动【萤火凝照】', bnzz_fz_yingHuoNingZhao_info: '【水晶】从牌堆获得2张牌作为【萤火】。',
    bnzz_fz_guangMangXiaoShi: '响应【光芒消逝】', bnzz_fz_guangMangXiaoShi_info: "<!--diy-skill-description--><span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">（</span><span style=\"color:#9A7027\">【萤火】</span><span style=\"color:#E6B85C\">耗尽且所属技能结算后）</span>【横置】进入<span style=\"color:#666666\">【无光形态】</span>，选择一项：<br>·将1张手牌【展示】并作为<span style=\"color:#9A7027\">【萤火】</span>，目标对手不能从手中打出与之同系的牌，直到你退出此形态。<br>·令1名其他角色交给你1张指定系别的手牌【展示】<span style=\"color:#E6B85C\">（目标为对手时，不能指定光系或暗系）</span>；<span style=\"color:#E6B85C\">（若该角色未交牌）</span>对其造成2点法术伤害③，我方战绩区+1<span style=\"color:#E02B17\">【宝石】</span>。<br><span style=\"color:#E6B85C\">（此形态下）</span>不能发动其他响应技；<span style=\"color:#E6B85C\">（你的回合开始时）</span>【重置】。",
    bnzz_fz_wuGuangXingTai: '无光形态', bnzz_fz_wuGuangXingTai_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（此形态下）</span>不能发动其他响应技；<span style=\"color:#E6B85C\">（你的回合开始时）</span>【重置】。",
    bnzz_fz_wuGuang_lock: '无光封锁', bnzz_fz_wuGuang_lock_info: '不能从手中打出被指定系列的牌，直到施放者退出【无光形态】。',
    bnzz_fz_yingHuo: '萤火', bnzz_fz_yingHuo_info: '盖牌，上限为3；超过上限时由持有者移除至上限。'
});
characters.bnzz_fz_tiDengRen = ['bnzz_fz_tiDengRen_name', 'huanGroup', 5,
    ['bnzz_fz_tanZhiHeiAn', 'bnzz_fz_zhiYinWeiGuang', 'bnzz_fz_huiGuangYiSan', 'bnzz_fz_yingRan', 'bnzz_fz_yingHuoNingZhao', 'bnzz_fz_guangMangXiaoShi', 'bnzz_fz_yingHuo'], []];


// 葬魂者·摩拉苏恩
function mola_hasDragon(player) { return player.hasExpansions('bnzz_fz_wangLingGuLong'); }
function mola_dragonPresent() { return game.hasPlayer(p => mola_hasDragon(p)); }
function mola_canStack(player, card) {
    const pile = player.getExpansions('bnzz_fz_longZhiCanQu');
    return mola_hasDragon(player) && pile.length < 7 && !pile.some(c => get.xiBie(c) === get.xiBie(card));
}
async function mola_stack(player, chosen) {
    for (const card of chosen) {
        if (!mola_canStack(player, card)) continue;
        const fromHand = player.getCards('h').includes(card);
        const fromSoul = player.getGaiPai('bnzz_fz_wangHun').includes(card);
        if (!fromHand && !fromSoul) continue;
        // GaiPai cards share the core's expansion zone ('x'). addToExpansion
        // rejects a card that is already in that zone, so move a soul to the
        // discard pile first, then place the same physical card on the dragon.
        if (fromSoul) await player.loseToDiscardpile([card]);
        const next = player.addToExpansion([card], 'give');
        next.gaintag.add('bnzz_fz_longZhiCanQu');
        await next;
        if (mola_hasDragon(player)) player.markSkill('bnzz_fz_wangLingGuLong');
    }
}
function mola_endUsed(event, player) { return (event.bnzzFzDragonEnd || []).includes(player.playerid); }
function mola_useEnd(event, player) {
    event.bnzzFzDragonEnd = event.bnzzFzDragonEnd || [];
    event.bnzzFzDragonEnd.push(player.playerid);
}
Object.assign(skills, {
    bnzz_fz_fuXiu: {
        audio:false, forced:true, trigger:{player:'changeShiQiAfter'},
        filter(e,p) { return e.num < 0 && e.side === p.side && e.cause === 'damage' && p.hasGaiPai('bnzz_fz_wangHun'); },
        async content(e,t,p) {
            const list=p.getGaiPai('bnzz_fz_wangHun');
            const links=await p.chooseCardButton(list,true,'腐朽：交出1个亡魂').set('ai',b=>6-get.value(b.link,_status.event.player)).forResultLinks() || [];
            if (!links.length) return;
            const targets=await p.chooseTarget(true,'腐朽：选择获得亡魂实体牌的角色',function(){return true;})
                .set('ai',function(target){return get.attitude(_status.event.player,target);}).forResultTargets() || [];
            if(targets[0]?.isIn() && p.getGaiPai('bnzz_fz_wangHun').includes(links[0])) await targets[0].gain(links,p,'giveAuto');
        }
    },
    bnzz_fz_zangHun: {
        audio:false,usable:1,trigger:{global:'daChuPai'},
        filter(e,p){return e.player!==p && p.countGaiPai('bnzz_fz_wangHun')<2 && p.countCards('h')>0;},
        async cost(e,t,p){e.result=await p.chooseCard('h',1,'葬魂：将1张手牌盖放为亡魂').set('ai',c=>6-get.value(c)).forResult();},
        async content(e,t,p){const c=e.cards?.[0];if(c&&p.getCards('h').includes(c)&&p.countGaiPai('bnzz_fz_wangHun')<2)await p.addGaiPai([c],'bnzz_fz_wangHun');}
    },
    bnzz_fz_huanHun: {
        audio:false,trigger:{target:'gongJiMingZhong'},
        filter(e,p){return !!e.card && p.countGaiPai('bnzz_fz_wangHun')>0;},
        async cost(e,t,p){
            const element=get.xiBie(t.card);
            const result=await p.chooseCardButton(p.getGaiPai('bnzz_fz_wangHun'),'唤魂：移除1个与攻击同系的亡魂【展示】')
                .set('bnzzFzSuit',element).set('filterButton',function(b){return get.xiBie(b.link)===_status.event.bnzzFzSuit;})
                .set('ai',b=>8-get.value(b.link,_status.event.player)).forResult();
            const card=result?.links?.[0];
            e.result=result?.bool&&result.links?.length===1&&p.getGaiPai('bnzz_fz_wangHun').includes(card)&&get.xiBie(card)===element
                ?{bool:true,cost_data:card}:{bool:false};
        },
        async content(e,t,p){
            const first=e.cost_data, element=get.xiBie(t.card);
            if(!p.getGaiPai('bnzz_fz_wangHun').includes(first)||get.xiBie(first)!==element)return;
            await p.discard([first],'bnzz_fz_wangHun').set('showCards',true);
            const pile=p.getExpansions('bnzz_fz_longZhiCanQu');
            if(!mola_hasDragon(p)||pile.length>=7||!p.countGaiPai('bnzz_fz_wangHun')||!p.countCards('h')||
                get.zhanJi(p.side).filter(s=>s==='shuiJing').length<2)return;
            const result=await p.chooseCard('h',1,'唤魂：再移除1个同系亡魂和战绩区2水晶，叠放1张合法手牌',function(card){
                return _status.event.bnzzFzHasSameSoul&&!_status.event.bnzzFzDragonSuits.includes(get.xiBie(card));
            }).set('bnzzFzHasSameSoul',p.getGaiPai('bnzz_fz_wangHun').some(c=>get.xiBie(c)===element))
                .set('bnzzFzDragonSuits',pile.map(c=>get.xiBie(c)))
                .set('ai',card=>7-get.value(card,_status.event.player)).forResult();
            if(!result?.bool||result.cards?.length!==1)return;
            const card=result.cards[0], second=p.getGaiPai('bnzz_fz_wangHun').find(c=>get.xiBie(c)===element);
            if(!second||!p.getCards('h').includes(card)||!mola_canStack(p,card)||get.zhanJi(p.side).filter(s=>s==='shuiJing').length<2)return;
            await p.discard([second],'bnzz_fz_wangHun').set('showCards',true);
            await p.changeZhanJi('shuiJing',-2);
            await mola_stack(p,[card]);
        }
    },
    bnzz_fz_longJi: {
        audio:false,trigger:{player:'phaseEnd'},
        filter(e,p){
            return !mola_endUsed(e,p)&&!p.hasSkill('bnzz_fz_hunJi_noLongJi')&&p.countGaiPai('bnzz_fz_wangHun')>0&&
                mola_hasDragon(p)&&p.getExpansions('bnzz_fz_longZhiCanQu').length<7;
        },
        async cost(e,t,p){
            const result=await p.chooseCardButton(p.getGaiPai('bnzz_fz_wangHun'),'龙汲：将1个亡魂叠放于骨龙；本次不发动苏醒意志')
                .set('bnzzFzDragonSuits',p.getExpansions('bnzz_fz_longZhiCanQu').map(c=>get.xiBie(c)))
                .set('filterButton',function(b){return !_status.event.bnzzFzDragonSuits.includes(get.xiBie(b.link));})
                .set('ai',b=>8-get.value(b.link,_status.event.player)).forResult();
            const card=result?.links?.[0];
            e.result=result?.bool&&result.links?.length===1&&lib.skill.bnzz_fz_longJi.filter(t,p)&&
                p.getGaiPai('bnzz_fz_wangHun').includes(card)&&mola_canStack(p,card)
                ?{bool:true,cost_data:card}:{bool:false};
        },
        async content(e,t,p){if(mola_endUsed(t,p)||!p.getGaiPai('bnzz_fz_wangHun').includes(e.cost_data)||!mola_canStack(p,e.cost_data))return;mola_useEnd(t,p);await mola_stack(p,[e.cost_data]);}
    },
    bnzz_fz_hunJi: {
        audio:false,type:'qiDong',trigger:{player:'qiDong'},
        filter(e,p){return p.canBiShaShuiJing()&&(!mola_dragonPresent()||p.hasGaiPai('bnzz_fz_wangHun'));},
        async content(e,t,p){
            if(!p.canBiShaShuiJing())return;
            const present=mola_dragonPresent();
            if(present&&!p.hasGaiPai('bnzz_fz_wangHun'))return;
            let sacrifice;
            if(present){sacrifice=(await p.chooseCardButton(p.getGaiPai('bnzz_fz_wangHun'),true,'魂祭：移除1个亡魂').set('ai',b=>8-get.value(b.link,_status.event.player)).forResultLinks()||[])[0];if(!sacrifice)return;}
            await p.removeBiShaShuiJing();
            if(present){
                if(!p.getGaiPai('bnzz_fz_wangHun').includes(sacrifice))return;
                await p.discard([sacrifice],'bnzz_fz_wangHun');
                p.addTempSkill('bnzz_fz_hunJi_boost',{global:'phaseAfter'});
                return;
            }
            if(mola_dragonPresent())return;
            const next=p.addToExpansion(game.createCard2('bnzz_fz_wangLingGuLong_card', '', ''),'gain2');next.gaintag.add('bnzz_fz_wangLingGuLong');await next;
            p.addTempSkill('bnzz_fz_hunJi_noLongJi',{global:'phaseAfter'});
            const souls=p.getGaiPai('bnzz_fz_wangHun').filter(c=>mola_canStack(p,c));
            if(!souls.length)return;
            const chosen=await p.chooseCardButton(souls,[1,Math.min(2,souls.length)],'魂祭：可以叠放至多2个异系亡魂')
                .set('filterButton',function(b){return !ui.selected.buttons.some(s=>get.xiBie(s.link)===get.xiBie(b.link));})
                .set('ai',b=>8-get.value(b.link,_status.event.player)).forResultLinks()||[];
            await mola_stack(p,chosen);
        },ai:{shuiJing:true}
    },
    bnzz_fz_hunJi_boost:{charlotte:true,mark:true,marktext:'祭',intro:{content:'本回合苏醒意志前三档的1改为2。'}},
    bnzz_fz_hunJi_noLongJi:{charlotte:true},
    bnzz_fz_zhuanHun: {
        audio:false,type:'faShu',enable:'faShu',selectTarget:-1,filterTarget(c,p,t){return t===p;},
        filter(e,p){return p.canBiShaShuiJing();},
        async content(e,t,p){
            if(!p.canBiShaShuiJing())return;
            const drawTwo=p.countCards('h')+2<=p.getHandcardLimit();
            const n=await p.chooseControl('摸1张牌','摸2张牌').set('prompt','转魂：选择摸牌数量')
                .set('bnzzFzDrawCount',drawTwo?'摸2张牌':'摸1张牌')
                .set('ai',function(){return _status.event.bnzzFzDrawCount;}).forResultControl();
            if(!n)return;
            await p.removeBiShaShuiJing();await p.draw(n==='摸2张牌'?2:1);
            const old=p.getGaiPai('bnzz_fz_wangHun'), hand=p.getCards('h'), pool=old.concat(hand);
            if(pool.length){
                const result=await p.chooseCardButton(pool,[0,Math.min(2,pool.length)],true,'转魂：选出转换后保留为亡魂的牌，其余原亡魂回到手牌')
                    .set('bnzzFzHasDragon',mola_hasDragon(p)).set('bnzzFzDragonRoom',mola_hasDragon(p)?Math.max(0,7-p.getExpansions('bnzz_fz_longZhiCanQu').length):0)
                    .set('ai',function(button){
                        const card=button.link, player=_status.event.player, inSoul=player.getGaiPai('bnzz_fz_wangHun').includes(card);
                        const room=Number(_status.event.bnzzFzDragonRoom)||0;
                        const stack=player.getExpansions('bnzz_fz_longZhiCanQu');
                        if(_status.event.bnzzFzHasDragon&&(stack.length>=7||stack.some(item=>get.xiBie(item)===get.xiBie(card))))return -100;
                        if(!_status.event.bnzzFzHasDragon&&inSoul)return 2;
                        if(_status.event.bnzzFzHasDragon&&room>0)return 8-get.value(card,player);
                        return 6-get.value(card,player);
                    }).forResult();
                if(result.bool){
                    const final=result.links||[];
                    const back=old.filter(c=>!final.includes(c)), put=final.filter(c=>hand.includes(c));
                    if(back.length)await p.lose(back,ui.special).set('type','bnzzFzSoulExchange');
                    if(put.length)await p.addGaiPai(put,'bnzz_fz_wangHun');
                    if(back.length)await p.gain(back,'gain2');
                }
            }
            p.addGongJi(1);
        },ai:{shuiJing:true,order:4,result:{player:1}}
    },
    bnzz_fz_suXingYiZhi: {
        audio:false,trigger:{player:'phaseEnd'},
        filter(e,p){return mola_hasDragon(p)&&!mola_endUsed(e,p)&&p.getExpansions('bnzz_fz_longZhiCanQu').length>=2;},
        async cost(e,t,p){
            const n=p.getExpansions('bnzz_fz_longZhiCanQu').length,amount=p.hasSkill('bnzz_fz_hunJi_boost')?2:1;
            const options=['移除治疗'];if(n>=3)options.push('法术伤害');if(n>=4){options.push('目标弃牌');if(p.countGaiPai('bnzz_fz_wangHun')>=amount)options.push('移除亡魂');}if(n>=5)options.push('额外回合','重击对手');
            const values={};
            const enemies=game.filterPlayer(target=>target.side!==p.side&&target.isIn());
            const allies=game.filterPlayer(target=>target.side===p.side&&target.isIn());
            const maxEnemyDamage=Math.max(0,...enemies.map(target=>get.damageEffect2(target,p,amount)));
            const maxEnemyHeavy=Math.max(0,...enemies.map(target=>get.damageEffect2(target,p,3)));
            const maxEnemyDiscard=enemies.some(target=>bnzzFzDiscardableHand(target,'bnzz_fz_suXingYiZhi').length>=amount)?amount:0;
            values['移除治疗']=Math.max(0,...enemies.map(target=>Math.min(amount,target.countZhiLiao())*0.9));
            values['法术伤害']=maxEnemyDamage;
            values['目标弃牌']=maxEnemyDiscard;
            values['移除亡魂']=p.countGaiPai('bnzz_fz_wangHun')>=amount?0.1:0;
            values['额外回合']=4.2;
            values['重击对手']=maxEnemyHeavy;
            if(allies.some(target=>target.countCards('h')<target.getHandcardLimit())) values['额外回合']+=0.4;
            const dragonOptions=options.concat('cancel2');
            const control=await p.chooseControl(dragonOptions).set('prompt','苏醒意志：选择满足叠牌数量的效果；本次不发动龙汲')
                .set('bnzzFzDragonValues',values).set('bnzzFzDragonOptions',dragonOptions).set('ai',function(){
                    const values=_status.event.bnzzFzDragonValues;
                    const options=_status.event.bnzzFzDragonOptions||[];
                    let best='cancel2',score=0;
                    for(const option of options){if((values[option]||0)>score){best=option;score=values[option];}}
                    return best;
                }).forResultControl();
            e.result={bool:options.includes(control),cost_data:control};
        },
        async content(e,t,p){
            if(mola_endUsed(t,p)||!mola_hasDragon(p))return;
            const mode=e.cost_data, amount=p.hasSkill('bnzz_fz_hunJi_boost')?2:1;
            const stack=p.getExpansions('bnzz_fz_longZhiCanQu'), need=mode==='移除治疗'?2:mode==='法术伤害'?3:['目标弃牌','移除亡魂'].includes(mode)?4:5;
            if(stack.length<need)return;
            mola_useEnd(t,p);
            if(mode==='额外回合'||mode==='重击对手'){
                const paid=await p.chooseCardButton(stack,3,true,'苏醒意志：移除3张叠牌').set('ai',b=>8-get.value(b.link,_status.event.player)).forResultLinks()||[];
                if(paid.length!==3)return;await p.loseToDiscardpile(paid);
                if (mola_hasDragon(p)) p.markSkill('bnzz_fz_wangLingGuLong');
                if(mode==='额外回合'){p.insertPhase('bnzz_fz_suXingYiZhi');return;}
            }
            if(mode==='移除亡魂'){
                const souls=p.getGaiPai('bnzz_fz_wangHun');if(souls.length<amount)return;
                const paid=await p.chooseCardButton(souls,amount,true,'苏醒意志：移除亡魂').set('ai',b=>8-get.value(b.link,_status.event.player)).forResultLinks()||[];
                if(paid.length===amount)await p.discard(paid,'bnzz_fz_wangHun');return;
            }
            const targets=await p.chooseTarget(true,'苏醒意志：'+mode,function(c,p,target){return _status.event.bnzzFzDragonMode!=='重击对手'||target.side!==p.side;})
                .set('bnzzFzDragonMode',mode).set('ai',function(target){return -get.attitude(_status.event.player,target);}).forResultTargets()||[];
            const target=targets[0];if(!target?.isIn())return;
            if(mode==='移除治疗')await target.changeZhiLiao(-amount,p);
            else if(mode==='法术伤害'||mode==='重击对手')await target.faShuDamage(mode==='重击对手'?3:amount,p,'nocard');
            else if(mode==='目标弃牌')await bnzzFzDiscardHand(target,amount,'bnzz_fz_suXingYiZhi','苏醒意志：弃置手牌');
        }
    },
    bnzz_fz_wangLingGuLong: {
        markimage: bnzzFzMarkImage('wangLingGuLong'),
        intro: {
            name: '亡灵骨龙',
            markcount(storage, player) { return player.countExpansions('bnzz_fz_longZhiCanQu'); },
            mark(dialog, storage, player) {
                const dragon = player.getExpansions('bnzz_fz_wangLingGuLong');
                if (!dragon.length) return;
                const stack = player.getExpansions('bnzz_fz_longZhiCanQu');
                dialog.addSmall(dragon);
                dialog.addText('叠放牌（' + stack.length + '／7）');
                if (stack.length) dialog.addAuto(stack);
            }
        }
    },
    bnzz_fz_longZhiCanQu: { charlotte: true },
    bnzz_fz_wangHun:{markimage:bnzzFzMarkImage('wangHun'),intro:{name:'亡魂',content:'gaiPai',markcount:'gaiPai',max:2}}
});
Object.assign(cards,{bnzz_fz_wangLingGuLong_card:{type:'special',enable:false,fullskin:true,image:'ext:百年战争·纷争/mark_bnzz_wangLingGuLong.webp'}});
Object.assign(cardTranslate, { bnzz_fz_wangLingGuLong_card: '亡灵骨龙' });
Object.assign(translate,{
bnzz_fz_zangHunZhe:'葬魂者',bnzz_fz_zangHunZhe_name:'摩拉苏恩',
bnzz_fz_fuXiu:'被动【腐朽】',bnzz_fz_fuXiu_info:"<!--diy-skill-description--><span style=\"color:#E6B85C\">（你承受伤害导致我方士气下降时）</span>将1张<span style=\"color:#655078\">【亡魂】</span>交给目标角色。",
bnzz_fz_zangHun:'响应【葬魂】',bnzz_fz_zangHun_info:"【回合限定】<!--diy-skill-description--><span style=\"color:#E6B85C\">（其他角色打出牌时，</span><span style=\"color:#655078\">【亡魂】</span><span style=\"color:#E6B85C\">未满）</span>将1张手牌盖放为<span style=\"color:#655078\">【亡魂】</span>。",
bnzz_fz_huanHun:'响应【唤魂】',bnzz_fz_huanHun_info:"<!--diy-skill-description--><span style=\"color:#E6B85C\">（你被攻击命中时②）</span>移除1张与攻击牌同系的<span style=\"color:#655078\">【亡魂】</span>【展示】；<span style=\"color:#E6B85C\">（若你额外移除1张同系</span><span style=\"color:#655078\">【亡魂】</span><span style=\"color:#E6B85C\">【展示】和我方战绩区2</span><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">）</span>将1张手牌叠放于<span style=\"color:#80602C\">【亡灵骨龙】</span>上。",
bnzz_fz_longJi:'响应【龙汲】',bnzz_fz_longJi_info:"<!--diy-skill-description--><span style=\"color:#E6B85C\">（你的回合结束时，拥有</span><span style=\"color:#80602C\">【亡灵骨龙】</span><span style=\"color:#E6B85C\">）</span>将1张<span style=\"color:#655078\">【亡魂】</span>叠放于其上；不能与【苏醒意志】同时发动。",
bnzz_fz_hunJi:'启动【魂祭】',bnzz_fz_hunJi_info:"<!--diy-skill-description--><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（</span><span style=\"color:#80602C\">【亡灵骨龙】</span><span style=\"color:#E6B85C\">未在场）</span>将其放置于你面前，可以将至多2张异系<span style=\"color:#655078\">【亡魂】</span>叠放于其上，本回合不能发动【龙汲】。<br><span style=\"color:#E6B85C\">（</span><span style=\"color:#80602C\">【亡灵骨龙】</span><span style=\"color:#E6B85C\">已在场）</span>移除1张<span style=\"color:#655078\">【亡魂】</span>，本回合【苏醒意志】的前3档效果中的1改为2。",
bnzz_fz_hunJi_boost:'魂祭',bnzz_fz_zhuanHun:'法术【转魂】',bnzz_fz_zhuanHun_info:"<!--diy-skill-description--><span class='lan'>【水晶】</span>摸1～2张牌，任意转换手牌与<span style=\"color:#655078\">【亡魂】</span><span style=\"color:#E6B85C\">（</span><span style=\"color:#655078\">【亡魂】</span><span style=\"color:#E6B85C\">不能因此超过上限）</span>，+1【攻击行动】。",
bnzz_fz_suXingYiZhi:'响应【苏醒意志】',bnzz_fz_suXingYiZhi_info:"<!--diy-skill-description--><span style=\"color:#E6B85C\">（你的回合结束时）</span>按<span style=\"color:#80602C\">【亡灵骨龙】</span>的叠牌数选择一项：<br>·<span style=\"color:#E6B85C\">（至少2张）</span>移除目标角色1【治疗】。<br>·<span style=\"color:#E6B85C\">（至少3张）</span>对目标角色造成1点法术伤害③。<br>·<span style=\"color:#E6B85C\">（至少4张）</span>目标角色弃1张手牌，或移除1张<span style=\"color:#655078\">【亡魂】</span>。<br>·<span style=\"color:#E6B85C\">（至少5张，移除3张叠牌）</span>额外获得1个完整回合，或对目标对手造成3点法术伤害③。<br>不能与【龙汲】同时发动。",
bnzz_fz_wangLingGuLong:'亡灵骨龙',bnzz_fz_longZhiCanQu:'专属【亡灵骨龙】',bnzz_fz_longZhiCanQu_info:"<!--diy-skill-description--><span class='greentext'>被动【龙之残躯】</span><br><span style=\"color:#80602C\">【亡灵骨龙】</span>上的叠牌互相异系，上限为7张。<br><span class='greentext'>响应【苏醒意志】</span><br><span style=\"color:#E6B85C\">（你的回合结束时）</span>按<span style=\"color:#80602C\">【亡灵骨龙】</span>的叠牌数选择一项：<br>·<span style=\"color:#E6B85C\">（至少2张）</span>移除目标角色1【治疗】。<br>·<span style=\"color:#E6B85C\">（至少3张）</span>对目标角色造成1点法术伤害③。<br>·<span style=\"color:#E6B85C\">（至少4张）</span>目标角色弃1张手牌，或移除1张<span style=\"color:#655078\">【亡魂】</span>。<br>·<span style=\"color:#E6B85C\">（至少5张，移除3张叠牌）</span>额外获得1个完整回合，或对目标对手造成3点法术伤害③。<br>不能与【龙汲】在同一次回合结束时发动。",bnzz_fz_wangHun:'亡魂',bnzz_fz_wangHun_info:"<!--diy-skill-description-->盖牌，上限为2张。"
});
characters.bnzz_fz_zangHunZhe=['bnzz_fz_zangHunZhe_name','huanGroup',5,['bnzz_fz_fuXiu','bnzz_fz_zangHun','bnzz_fz_huanHun','bnzz_fz_longJi','bnzz_fz_hunJi','bnzz_fz_zhuanHun','bnzz_fz_suXingYiZhi','bnzz_fz_wangLingGuLong','bnzz_fz_longZhiCanQu','bnzz_fz_wangHun'],[]];


// 奥术之魂·黎赛特
function lisa_hasRepulsion(p){return p.hasExpansions('bnzz_fz_paiChi');}
function lisa_active(p){return lisa_hasRepulsion(p)&&p.storage.bnzz_fz_paiChi_active===true&&_status.currentPhase===p;}
async function lisa_store(p,list){if(!list.length||!lisa_hasRepulsion(p))return;const next=p.addToExpansion(list,'give');next.gaintag.add('bnzz_fz_paiChi_pile');await next;if(lisa_hasRepulsion(p))p.markSkill('bnzz_fz_paiChi');}
Object.assign(skills,{
    bnzz_fz_jiNengZhiShi: {
        audio: false, forced: true, trigger: { player: 'daChuPai' },
        filter(event, player) { return !!event.card && get.type(event.card, player) === 'faShu'; },
        async content(event, trigger, player) { await player.addZhiShiWu('bnzz_fz_aoShu', 1); }
    },
    bnzz_fz_mingXiang:{
        audio:false,type:'faShu',enable:'faShu',position:'h',selectCard:[1,Infinity],complexCard:true,discard:false,lose:false,
        filter(e,p){return p.countCards('h',c=>lib.filter.cardDiscardable(c,p,'bnzz_fz_mingXiang'))>0;},
        filterCard(c,p){return lib.filter.cardDiscardable(c,p,'bnzz_fz_mingXiang')&&(!ui.selected.cards.length||get.mingGe(c)===get.mingGe(ui.selected.cards[0]));},
        check(c){
            const player=_status.event.player,markRoom=Math.max(0,3-player.countZhiShiWu('bnzz_fz_aoShu'));
            const same=ui.selected.cards.filter(card=>get.mingGe(card)===get.mingGe(c)).length;
            const gem= get.mingGe(c)==='yong'||ui.selected.cards.length>=3;
            return 6-get.value(c)+(markRoom>same?0.7:0)+(gem&&get.zhanJi(player.side).filter(item=>item==='baoShi').length<4?0.6:0);
        },
        async content(e,t,p){
            const list=e.cards||[];if(!list.length)return;const m=get.mingGe(list[0]);
            if(!list.every(c=>p.getCards('h').includes(c)&&get.mingGe(c)===m&&lib.filter.cardDiscardable(c,p,'bnzz_fz_mingXiang')))return;
            await p.discard(list).set('showCards',true);
            if(list.length>1)await p.addZhiShiWu('bnzz_fz_aoShu',list.length-1);
            if(m==='yong'||list.length>3)await p.addZhanJi('baoShi',1);
        },ai:{order:3,result:{player:1}}
    },
    bnzz_fz_mingLiCaoKong:{
        audio:false,trigger:{global:'phaseBegin'},filter(e,p){return e.player!==p&&p.countZhiShiWu('bnzz_fz_aoShu')>0;},
        async cost(e,t,p){
            const target=t.player;
            const drawScore=(p.countCards('h')<p.getHandcardLimit()?0.9:0)+(target.countCards('h')<target.getHandcardLimit()?(target.side===p.side?0.9:-0.7):0);
            const discardScore=(target.side!==p.side&&target.countCards('h')?1.6:0)+(p.countCards('h')>3?0.6:0)-(p.countCards('h')?0.8:0);
            const scores={'各摸1张':drawScore,'各弃1张':discardScore};
            const control=await p.chooseControl('各摸1张','各弃1张','cancel2').set('prompt','命理操控：移除1奥术，你与当前回合角色执行同一选项')
                .set('bnzzFzChoiceScores',scores).set('ai',function(){const values=_status.event.bnzzFzChoiceScores;return values['各弃1张']>values['各摸1张']&&values['各弃1张']>0?'各弃1张':values['各摸1张']>0?'各摸1张':'cancel2';}).forResultControl();
            e.result={bool:['各摸1张','各弃1张'].includes(control),cost_data:control};
        },
        async content(e,t,p){
            if(p.countZhiShiWu('bnzz_fz_aoShu')<1)return;await p.removeZhiShiWu('bnzz_fz_aoShu',1);
            for(const target of [p,t.player])if(target?.isIn()){
                if(e.cost_data==='各摸1张'){if(target.countCards('h')<target.getHandcardLimit())await target.draw(1);}
                else await bnzzFzDiscardHand(target,1,'bnzz_fz_mingLiCaoKong','命理操控：弃置1张手牌');
            }
        }
    },
    bnzz_fz_aoNengGuanShu:{
        audio:false,trigger:{global:'zaoChengShangHai'},
        filter(e,p){return e.faShu===true&&e.num>0&&p.canBiShaShuiJing();},
        async cost(e,t,p){
            const target=t.player,oldDamage=Math.max(0,Number(t.num)||0),newDamage=oldDamage+1;
            const worth=target?.side!==p.side&&get.damageEffect2(target,p,newDamage)-get.damageEffect2(target,p,oldDamage)>
                0.7+(newDamage>2&&p.countZhiShiWu('bnzz_fz_aoShu')>0?0.55:0);
            e.result=await p.chooseBool('奥能灌输：支付1【水晶】，本次法术伤害+1；若增伤后大于2，移除1【奥术】')
                .set('bnzzFzWorth',worth).set('ai',function(){return _status.event.bnzzFzWorth===true;}).forResult();
        },
        async content(e,t,p){
            if(!p.canBiShaShuiJing())return;
            await p.removeBiShaShuiJing();
            t.changeDamageNum(1);
            if(t.num>2&&p.countZhiShiWu('bnzz_fz_aoShu')>0)await p.removeZhiShiWu('bnzz_fz_aoShu',1);
        },ai:{shuiJing:true}
    },
    bnzz_fz_aoShuChongQi:{
        audio:false,type:'qiDong',trigger:{player:'qiDong'},filter(e,p){return p.canBiShaShuiJing();},
        async cost(e,t,p){
            const ownValues=p.getCards('h').map(c=>get.value(c,p)),ownAverage=ownValues.length?ownValues.reduce((a,b)=>a+b,0)/ownValues.length:0;
            const targets=game.players.filter(target=>target.isIn());
            const scores={};
            for(const target of targets){
                const hand=target.getCards('h');
                scores[target.playerid]=target===p?(p.countZhiShiWu('bnzz_fz_aoShu')<3&&ownAverage<4.5?2.4:0.4):
                    (target.side!==p.side?Math.min(2,hand.length*0.55):0);
            }
            e.result=await p.chooseTarget('奥术重启：支付水晶，令1名角色弃掉全部手牌并摸等量牌',function(){return true;})
                .set('bnzzFzRestartScores',scores).set('ai',function(target){return _status.event.bnzzFzRestartScores[target.playerid]||0;}).forResult();
        },
        async content(e,t,p){
            const target=e.targets?.[0];if(!target?.isIn()||!p.canBiShaShuiJing())return;
            await p.removeBiShaShuiJing();
            const list=target.getCards('h');
            if(list.length&&list.every(card=>lib.filter.cardDiscardable(card,target,'bnzz_fz_aoShuChongQi'))){
                await target.discard(list);
                await target.draw(list.length);
            }
            if(target===p)await p.addZhiShiWu('bnzz_fz_aoShu',1);
        },ai:{shuiJing:true}
    },
    bnzz_fz_aoShuQianFan:{
        audio:false,type:'faShu',enable:'faShu',
        init(){['bnzz_fz_paiChi','bnzz_fz_paiChi_pile','bnzz_fz_paiChi_begin','bnzz_fz_paiChi_lossBefore','bnzz_fz_paiChi_lossAfter','bnzz_fz_paiChi_ordering','bnzz_fz_paiChi_finish'].forEach(id=>game.addGlobalSkill(id));},
        filter(e,p){return p.canBiShaBaoShi()&&p.countZhiShiWu('bnzz_fz_aoShu')>0&&game.hasPlayer(t=>t!==p&&!lisa_hasRepulsion(t));},
        filterTarget(c,p,t){return t!==p&&!lisa_hasRepulsion(t);},
        async content(e,t,p){const target=e.target;if(!target?.isIn()||lisa_hasRepulsion(target)||!p.canBiShaBaoShi()||p.countZhiShiWu('bnzz_fz_aoShu')<1)return;await p.removeBiShaBaoShi();await p.removeZhiShiWu('bnzz_fz_aoShu',1);const next=target.addToExpansion(game.createCard2('bnzz_fz_paiChi_card', '', ''),'gain2');next.gaintag.add('bnzz_fz_paiChi');await next;},
        ai:{baoShi:true,order:3,result:{target(player,target){return -get.attitude(player,target)*(1+target.countCards('h')*0.12);}}}
    },
    bnzz_fz_paiChi: {
        charlotte: true,
        markimage: bnzzFzMarkImage('paiChi'),
        intro: {
            name: '排斥', content: 'expansion',
            markcount(storage, player) { return player.countExpansions('bnzz_fz_paiChi_pile'); },
            mark: bnzzFzExclusiveMark('bnzz_fz_paiChi_card', 'bnzz_fz_paiChi', 'bnzz_fz_paiChi_pile')
        }
    },
    bnzz_fz_paiChi_pile:{charlotte:true},
    bnzz_fz_paiChi_begin:{
        audio:false,forceaudio:true,charlotte:true,forced:true,popup:false,firstDo:true,priority:100,trigger:{player:'phaseBegin'},
        filter(e,p){return lisa_hasRepulsion(p)&&!p.storage.bnzz_fz_paiChi_active;},
        async content(e,t,p){
            game.broadcastAll(function(target){target.storage.bnzz_fz_paiChi_active=true;},p);
            p._bnzzFzPaiChiUses=[];
            game.trySkillAudio('bnzz_fz_paiChi_begin',p);
        }
    },
    bnzz_fz_paiChi_lossBefore:{
        audio:false,charlotte:true,forced:true,popup:false,firstDo:true,priority:100,trigger:{player:'loseBefore'},
        filter(e,p){return !e.bnzzFzPaiChiIgnore&&lisa_active(p)&&(e.type==='discard'||e.type==='use')&&(e.cards||[]).some(c=>p.getCards('h').includes(c));},
        async content(e,t,p){
            const hs=p.getCards('h'), list=t.cards.filter(c=>hs.includes(c));
            if(t.type==='use'){
                const use=t.getParent();
                if(use?.name==='useCard'){p._bnzzFzPaiChiUses=p._bnzzFzPaiChiUses||[];p._bnzzFzPaiChiUses.push({event:use,cards:list.slice()});}
                return;
            }
            if(t.position!==ui.discardPile)return;
            const other=t.cards.filter(c=>!list.includes(c));
            // Split mixed-zone discards; only the original hand cards change destination.
            if(other.length){t.cards=t.cards.filter(c=>list.includes(c));await p.lose(other,ui.discardPile).set('type','discard').set('bnzzFzPaiChiIgnore',true);}
            t.position=ui.special;t.bnzzFzPaiChiRedirect=list.slice();
        }
    },
    bnzz_fz_paiChi_lossAfter:{
        audio:false,charlotte:true,forced:true,popup:false,trigger:{player:'loseAfter'},
        filter(e,p){return lisa_active(p)&&Array.isArray(e.bnzzFzPaiChiRedirect);},
        async content(e,t,p){await lisa_store(p,t.bnzzFzPaiChiRedirect.filter(c=>get.position(c,true)==='s'));}
    },
    bnzz_fz_paiChi_ordering:{
        audio:false,charlotte:true,forced:true,popup:false,firstDo:true,priority:100,trigger:{global:'cardsDiscardBefore'},
        filter(e,p){
            if(!lisa_active(p))return false;const use=e.getParent()?.relatedEvent;
            return (p._bnzzFzPaiChiUses||[]).some(record=>record.event===use&&record.cards.some(c=>(e.cards||[]).includes(c)&&get.position(c,true)==='o'));
        },
        async content(e,t,p){
            const use=t.getParent()?.relatedEvent;
            const list=(p._bnzzFzPaiChiUses||[]).filter(r=>r.event===use).flatMap(r=>r.cards).filter(c=>(t.cards||[]).includes(c)&&get.position(c,true)==='o');
            if(!list.length)return;t.cards=t.cards.filter(c=>!list.includes(c));await lisa_store(p,list);
        }
    },
    bnzz_fz_paiChi_finish:{
        audio:false,charlotte:true,forced:true,popup:false,trigger:{player:'phaseEnd'},
        filter(e,p){return lisa_hasRepulsion(p)&&p.storage.bnzz_fz_paiChi_active===true;},
        async content(e,t,p){
            game.broadcastAll(function(target){delete target.storage.bnzz_fz_paiChi_active;},p);delete p._bnzzFzPaiChiUses;
            const pile=p.getExpansions('bnzz_fz_paiChi_pile');if(pile.length)await p.gain(pile,'gain2');
            const special=p.getExpansions('bnzz_fz_paiChi');if(special.length)await p.lose(special,ui.special).set('type','exclusiveCardRemove').set('getlx',false);
            p.unmarkSkill('bnzz_fz_paiChi');
        }
    },
    bnzz_fz_aoShu:{markimage:bnzzFzMarkImage('aoShu'),intro:{name:'奥术',content:'mark',max:3}}
});
Object.assign(cards,{bnzz_fz_paiChi_card:{type:'special',enable:false,fullskin:true,image:'ext:百年战争·纷争/mark_bnzz_paiChi.webp'}});
Object.assign(cardTranslate,{bnzz_fz_paiChi_card:'排斥'});
Object.assign(translate,{
bnzz_fz_aoShuZhiHun:'奥术之魂',bnzz_fz_aoShuZhiHun_name:'黎赛特',bnzz_fz_jiNengZhiShi:'被动【汲能之石】',bnzz_fz_jiNengZhiShi_info:'（使用法术牌时）+1【奥术】。',
bnzz_fz_mingXiang:'法术【冥想】',bnzz_fz_mingXiang_info:"<!--diy-skill-description--><span style=\"color:#E6B85C\">（弃X张同命格手牌【展示】）</span>+（X-1）<span style=\"color:#8E44AD\">【奥术】</span>；<span style=\"color:#E6B85C\">（若弃牌均为咏命格或X＞3）</span>我方战绩区+1<span style=\"color:#E02B17\">【宝石】</span>。",
bnzz_fz_mingLiCaoKong:'响应【命理操控】',bnzz_fz_mingLiCaoKong_info:"<!--diy-skill-description--><span style=\"color:#E6B85C\">（其他角色回合开始时，移除1</span><span style=\"color:#8E44AD\">【奥术】</span><span style=\"color:#E6B85C\">）</span>选择一项：<br>·你与该角色各摸1张牌，不超过各自的手牌上限。<br>·你与该角色各弃1张手牌。",
bnzz_fz_aoNengGuanShu:'响应【奥能灌输】',bnzz_fz_aoNengGuanShu_info:"<!--diy-skill-description--><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（任意角色造成法术伤害时③）</span>本次伤害+1，<span style=\"color:#E6B85C\">（若增伤后伤害＞2）</span>你移除1<span style=\"color:#8E44AD\">【奥术】</span>。",
bnzz_fz_aoShuChongQi:'启动【奥术重启】',bnzz_fz_aoShuChongQi_info:"<!--diy-skill-description--><span class='lan'>【水晶】</span>目标角色弃掉所有手牌，摸相同数量的牌；<span style=\"color:#E6B85C\">（若目标是你）</span>+1<span style=\"color:#8E44AD\">【奥术】</span>。",
bnzz_fz_aoShuQianFan:'法术【奥术遣返】',bnzz_fz_aoShuQianFan_info:'【宝石】（移除1【奥术】）将【排斥】放置在1名其他角色面前。',
bnzz_fz_paiChi:'专属【排斥】',bnzz_fz_paiChi_info:"<!--diy-skill-description--><span class='greentext'>被动【排斥】</span><br><span style=\"color:#E6B85C\">（你的下个回合内）</span>从手牌打出或弃置且原本要进入弃牌堆的牌，改为面朝上置于【排斥】上。<br><span style=\"color:#E6B85C\">（该回合结束时）</span>将这些牌全部加入手牌，移除【排斥】。",bnzz_fz_paiChi_pile:'排斥收集牌',bnzz_fz_aoShu:'奥术',bnzz_fz_aoShu_info:"<!--diy-skill-description-->专属指示物，上限为3。"
});
characters.bnzz_fz_aoShuZhiHun=['bnzz_fz_aoShuZhiHun_name','yongGroup',4,['bnzz_fz_jiNengZhiShi','bnzz_fz_mingXiang','bnzz_fz_mingLiCaoKong','bnzz_fz_aoNengGuanShu','bnzz_fz_aoShuChongQi','bnzz_fz_aoShuQianFan','bnzz_fz_paiChi','bnzz_fz_aoShu'],[]];


// 四象神使·五十岚睦月。神印及叠牌均为真实实体；仅神使的原始神印可返回给她。
function muyue_seal(p){return p.getExpansions('bnzz_fz_siXiangShenYin')[0];}
function muyue_pile(p){return p.getExpansions('bnzz_fz_shenYin_pile');}
function muyue_source(p){const id=p.storage.bnzz_fz_shenYin_source;return game.players.find(q=>q.playerid===id);}
function muyue_holder(p){return game.players.find(q=>muyue_seal(q)&&q.storage.bnzz_fz_shenYin_source===p.playerid);}
function muyue_isDeity(p){return muyue_source(p)===p&&p.hasSkill('bnzz_fz_siXiangJieFang');}
function muyue_options(p){
    if(!muyue_seal(p))return [];
    const present=muyue_pile(p).map(c=>get.xiBie(c));
    const isDeity=muyue_isDeity(p);
    if(!isDeity&&!p.countCards('h'))return [];
    return ['feng','di','huo','shui'].filter(x=>isDeity?present.includes(x):!present.includes(x));
}
function muyue_setSource(p,source){
    game.broadcastAll(function(target,id){if(id)target.storage.bnzz_fz_shenYin_source=id;else delete target.storage.bnzz_fz_shenYin_source;},p,source?.playerid||null);
}
function muyue_action(e,p,kind){
    if(!e||e.player!==p||!['useCard','useSkill'].includes(e.name)||e.yingZhan===true)return null;
    const type=e.name==='useCard'?get.type(e.card):lib.skill[e.skill]?.type;
    if(kind&&type!==kind)return null;
    const seen=new Set();
    for(let n=e;n&&!seen.has(n);n=typeof n.getParent==='function'?n.getParent():n.parent){
        seen.add(n);
        if(n!==e&&['useCard','useSkill'].includes(n.name))return null;
        if(n.action===true)return n.player===p?n:null;
        if(n.name==='xingDong')return type==='teShu'&&n.player===p?n:null;
        if(n.name==='phase')return null;
    }
    return null;
}
async function muyue_removeSeal(p){
    const list=p.getExpansions('bnzz_fz_siXiangShenYin');
    if(list.length)await p.lose(list,ui.special).set('type','exclusiveCardRemove').set('getlx',false);
    muyue_setSource(p,null);p.unmarkSkill('bnzz_fz_siXiangShenYin');
}
Object.assign(skills,{
    bnzz_fz_shenShiZhiYi:{
        audio:false,forced:true,trigger:{global:'gameStart'},group:'bnzz_fz_shenShiZhiYi_end',
        async content(e,t,p){await p.addNengLiang('shuiJing',1);}
    },
    bnzz_fz_shenShiZhiYi_end:{
        audio:false,forced:true,trigger:{player:'phaseEnd'},filter(e,p){return p.hasNengLiang('shuiJing');},
        async content(e,t,p){if(!p.hasNengLiang('shuiJing'))return;await p.removeNengLiang('shuiJing',1);await p.addNengLiang('baoShi',1);p.removeSkill('bnzz_fz_shenShiZhiYi');}
    },
    bnzz_fz_lingHunTongDiao:{
        audio:false,usable:1,trigger:{player:['daChuPai','addJiChuXiaoGuoBefore']},
        filter(e,p){
            const holder=muyue_holder(p);if(!holder)return false;
            const elements=muyue_pile(holder).map(c=>get.xiBie(c));
            return (e.card?[e.card]:e.cards||[]).some(c=>elements.includes(get.xiBie(c)));
        },
        async cost(e,t,p){e.result=await p.chooseBool('灵魂同调：+1治疗，可以额外移除2治疗，将1水晶转换为宝石').set('ai',()=>true).forResult();},
        async content(e,t,p){
            await p.addZhiLiao(1);
            if(p.zhiLiao<2||!p.hasNengLiang('shuiJing'))return;
            const yes=await p.chooseBool('灵魂同调：移除2治疗，将1水晶转换为1宝石？').set('ai',()=>_status.event.player.zhiLiao>=_status.event.player.getZhiLiaoLimit()).forResultBool();
            if(!yes||p.zhiLiao<2||!p.hasNengLiang('shuiJing'))return;
            await p.removeZhiLiao(2);await p.removeNengLiang('shuiJing',1);await p.addNengLiang('baoShi',1);
        }
    },
    bnzz_fz_siXiangJieFang:{audio:false},
    bnzz_fz_shenShiChuanDao:{
        audio:false,trigger:{global:'bnzz_fz_shenYinDraw'},
        filter(e,p){return e.source===p&&e.player!==p&&e.player?.side===p.side&&!e.replaced&&p.canBiShaShuiJing()&&p.countCards('h')>0;},
        async cost(e,t,p){e.result=await p.chooseCard('h',1,'神识传导：支付水晶，给神印拥有者1张手牌，代替其摸牌').set('ai',c=>6-get.value(c)).forResult();},
        async content(e,t,p){
            const c=e.cards?.[0],target=t.player;
            if(t.replaced||!target?.isIn()||!c||!p.getCards('h').includes(c)||!p.canBiShaShuiJing())return;
            await p.removeBiShaShuiJing();
            if(!p.getCards('h').includes(c))return;
            await target.gain([c],p,'giveAuto');t.replaced=true;
        },ai:{shuiJing:true}
    },
    bnzz_fz_lianJieYiShi:{
        audio:false,type:'faShu',enable:'faShu',discard:false,lose:false,
        init(){['bnzz_fz_siXiangShenYin','bnzz_fz_shenYin_pile','bnzz_fz_shenYinJiaHu','bnzz_fz_siXiangJiaoTi'].forEach(id=>game.addGlobalSkill(id));},
        filter(e,p){return p.canBiShaBaoShi()&&!muyue_holder(p)&&game.hasPlayer(t=>t!==p&&t.side===p.side&&!muyue_seal(t));},
        filterTarget(c,p,t){return t!==p&&t.side===p.side&&!muyue_seal(t);},
        async content(e,t,p){
            const target=e.target;
            if(!target?.isIn()||target===p||target.side!==p.side||muyue_seal(target)||muyue_holder(p)||!p.canBiShaBaoShi())return;
            await p.removeBiShaBaoShi();
            const next=target.addToExpansion(game.createCard2('bnzz_fz_siXiangShenYin_card', '', ''),'gain2');next.gaintag.add('bnzz_fz_siXiangShenYin');await next;
            muyue_setSource(target,p);
            await bnzzFzDiscardHand(p,1,'bnzz_fz_lianJieYiShi','链接仪式：弃置1张手牌');
        },ai:{baoShi:true,order:3,result:{target:1}}
    },
    bnzz_fz_siXiangShenYin:{
        audio:false,marktext:'印',markimage:bnzzFzMarkImage('shiXiangShenYin'),
        intro: {
            name: '四象神印', content: 'expansion',
            markcount(storage, player) { return player.countExpansions('bnzz_fz_shenYin_pile'); },
            mark: bnzzFzExclusiveMark('bnzz_fz_siXiangShenYin_card', 'bnzz_fz_siXiangShenYin', 'bnzz_fz_shenYin_pile')
        },
    },
    bnzz_fz_shenYin_pile: { charlotte: true },
    bnzz_fz_shenYinJiaHu:{
        audio:false,forceaudio:true,direct:true,trigger:{player:'phaseBegin'},
        filter(e,p){return muyue_options(p).length>0;},
        aiScore(p,element){
            if(element==='feng')return p.hp>3?(_status.currentPhase===p&&p.canGongJi()?2.4:1.2):-4;
            if(element==='di')return p.countCards('h')>0?-0.5:0.2;
            if(element==='huo')return p.getCards('h').some(c=>get.type(c)==='gongJi'&&p.hasUseTargetXingBei(c))?2.1:0.8;
            if(element==='shui')return (p.canTeShu?.()?1.8:0.7)+(p.zhiLiao<p.getZhiLiaoLimit()?0.4:0);
            return 0;
        },
        async content(e,t,p){
            const labels={feng:'青龙',di:'白虎',huo:'朱雀',shui:'玄武'};
            while(p.isIn()&&muyue_seal(p)){
                const source=muyue_source(p),isDeity=muyue_isDeity(p),options=muyue_options(p);if(!options.length)break;
                let element;
                if(isDeity){
                    const choices=options.map(x=>[x,labels[x]]);
                    const control=await p.chooseControl(choices.map(choice=>choice[1]).concat('cancel2'))
                        .set('prompt','四象解放：移除对应叠牌，发动加护；可以继续选择其他加护')
                        .set('bnzzFzSealChoices',choices)
                        .set('ai',function(event,player){
                            let best='cancel2',score=0;
                            for(const [x,label] of _status.event.bnzzFzSealChoices){
                                const value=lib.skill.bnzz_fz_shenYinJiaHu.aiScore(player,x);
                                if(value>score){best=label;score=value;}
                            }
                            return best;
                        }).forResultControl();
                    element=choices.find(choice=>choice[1]===control)?.[0];
                    if(!muyue_options(p).includes(element))break;
                    const c=muyue_pile(p).find(card=>get.xiBie(card)===element);if(!c)break;
                    p.logSkill('bnzz_fz_siXiangJieFang');
                    await p.lose([c],ui.discardPile).set('type','exclusivePileRemove');
                }else{
                    const chosen=await p.chooseCard('h',1,'神印加护：选择1张尚未叠放系别的手牌弃置并叠放')
                        .set('prompt2','风系：青龙，地系：白虎，火系：朱雀，水系：玄武')
                        .set('bnzzFzSealOptions',options)
                        .set('filterCard',function(card,player){
                            return _status.event.bnzzFzSealOptions.includes(get.xiBie(card))&&lib.filter.cardDiscardable(card,player,'bnzz_fz_shenYinJiaHu');
                        })
                        .set('ai',function(card){
                            const player=_status.event.player;
                            const score=lib.skill.bnzz_fz_shenYinJiaHu.aiScore(player,get.xiBie(card))+0.8;
                            return score>0?score+0.1/(1+Math.max(0,get.value(card))):0;
                        }).forResult();
                    const c=chosen?.cards?.[0];
                    if(!chosen?.bool||chosen.cards?.length!==1||!p.getCards('h').includes(c))break;
                    element=get.xiBie(c);
                    if(!muyue_options(p).includes(element)||!lib.filter.cardDiscardable(c,p,'bnzz_fz_shenYinJiaHu'))break;
                    p.logSkill('bnzz_fz_shenYinJiaHu');
                    await p.discard([c]).set('showCards',true);
                    if(get.position(c)!=='d'||!muyue_seal(p))break;
                    const next=p.addToExpansion([c],'gain2');next.gaintag.add('bnzz_fz_shenYin_pile');await next;
                    if(!muyue_pile(p).includes(c))break;
                }
                if(muyue_seal(p))p.markSkill('bnzz_fz_siXiangShenYin');
                const drawEvent=game.createEvent('bnzz_fz_shenYinDraw',false);drawEvent.player=p;drawEvent.source=source;drawEvent.replaced=false;
                drawEvent.setContent(async function(event){await event.trigger('bnzz_fz_shenYinDraw');if(!event.replaced&&event.player.isIn())await event.player.draw(1);});
                await drawEvent;
                p.addTempSkill('bnzz_fz_shenYin_'+element,{global:'phaseAfter'});
                if(isDeity&&muyue_pile(p).length===0){
                    const targets=await p.chooseTarget(true,'四象解放：对1名角色造成1点法术伤害',function(){return true;})
                        .set('ai',function(target){return get.damageEffect2(target,_status.event.player,1);}).forResultTargets();
                    if(targets?.[0]?.isIn())await targets[0].faShuDamage(1,p,'nocard');
                    if(muyue_seal(p))await muyue_removeSeal(p);
                    break;
                }
                if(!isDeity)break;
            }
        }
    },
    bnzz_fz_siXiangJiaoTi:{
        audio:false,forceaudio:true,forced:true,trigger:{player:'phaseEnd'},
        filter(e,p){const source=muyue_source(p);return !!muyue_seal(p)&&muyue_pile(p).length===4&&source?.isIn()&&source!==p&&!muyue_seal(source);},
        async content(e,t,p){
            const source=muyue_source(p),seal=muyue_seal(p),pile=muyue_pile(p);
            if(!source?.isIn()||source===p||!seal||pile.length!==4||muyue_seal(source))return;
            const next=source.addToExpansion([seal],p,'give');next.gaintag.add('bnzz_fz_siXiangShenYin');await next;
            const stack=source.addToExpansion(pile,p,'give');stack.gaintag.add('bnzz_fz_shenYin_pile');await stack;
            if(muyue_seal(source))source.markSkill('bnzz_fz_siXiangShenYin');
            muyue_setSource(source,source);muyue_setSource(p,null);
            p.unmarkSkill('bnzz_fz_siXiangShenYin');
        }
    },
    bnzz_fz_shenYin_feng:{
        audio:false,mark:true,marktext:'龙',markimage:bnzzFzMarkImage('qingLong'),intro:{content:'本回合限1次，攻击行动或法术行动结束时，你可以对自己造成3点法术伤害，+1同类行动。'},
        trigger:{player:['gongJiEnd','faShuEnd']},
        filter(e,p){return _status.currentPhase===p&&!p.hasSkill('bnzz_fz_shenYin_feng_used')&&!!muyue_action(e,p);},
        async cost(e,t,p){
            const choice=p.hp>3;
            e.result=await p.chooseBool('是否发动【青龙加护】？对自己造成3点法术伤害，+1同类行动。')
                .set('choice',choice).set('ai',function(){return _status.event.choice;}).forResult();
        },
        async content(e,t,p){
            if(!muyue_action(t,p)||p.hasSkill('bnzz_fz_shenYin_feng_used'))return;
            p.addTempSkill('bnzz_fz_shenYin_feng_used',{global:'phaseAfter'});
            const type=t.name==='useCard'?get.type(t.card):lib.skill[t.skill]?.type;
            game.trySkillAudio('bnzz_fz_shenYin_feng',p,true,null,null,[true]);
            await p.faShuDamage(3,p,'nocard');
            if(type==='gongJi')await p.addGongJi(1);else if(type==='faShu')await p.addFaShu(1);
        }
    },
    bnzz_fz_shenYin_feng_used:{charlotte:true},
    bnzz_fz_shenYin_di:{
        audio:false,mark:true,marktext:'虎',markimage:bnzzFzMarkImage('baiHu'),intro:{content:'本回合攻击行动或法术行动结束时，你可以弃置1张牌。'},
        trigger:{player:['gongJiEnd','faShuEnd']},
        filter(e,p){return _status.currentPhase===p&&p.countCards('h')>0&&!!muyue_action(e,p);},
        async cost(e,t,p){
            e.result=await p.chooseCard('h',1,'是否发动【白虎加护】？选择1张手牌弃置。')
                .set('filterCard',function(card,player){return lib.filter.cardDiscardable(card,player,'bnzz_fz_shenYin_di');})
                .set('ai',function(card){return 4-get.value(card);}).forResult();
        },
        async content(e,t,p){
            const card=e.cards?.[0];
            if(!card||!p.getCards('h').includes(card)||!lib.filter.cardDiscardable(card,p,'bnzz_fz_shenYin_di'))return;
            await p.discard([card]);
            if(!p.getCards('h').includes(card))game.trySkillAudio('bnzz_fz_shenYin_di',p,true,null,null,[true]);
        }
    },
    bnzz_fz_shenYin_huo:{
        audio:false,mark:true,marktext:'雀',markimage:bnzzFzMarkImage('zhuQue'),intro:{content:'本回合发动的攻击伤害+1，包括应战攻击。'},
        forced:true,trigger:{player:'gongJiShi'},
        filter(e,p){return e.name==='useCard'&&get.type(e.card)==='gongJi';},
        async content(e,t,p){
            t.changeDamageNum(1);
            game.trySkillAudio('bnzz_fz_shenYin_huo',p,true,null,null,[true]);
        }
    },
    bnzz_fz_shenYin_shui:{
        audio:false,mark:true,marktext:'武',markimage:bnzzFzMarkImage('xuanWu'),intro:{content:'本回合特殊行动后+1治疗；购买增加的星石均改为宝石。'},
        group:'bnzz_fz_shenYin_shui_buy',forced:true,trigger:{player:'teShuEnd'},
        filter(e,p){return _status.currentPhase===p&&!!muyue_action(e,p,'teShu');},
        async content(e,t,p){
            const heal=p.addZhiLiao(1);
            await heal;
            if(heal.num>0&&!t.bnzzFzXuanWuVoicePlayed)game.trySkillAudio('bnzz_fz_shenYin_shui',p,true,null,null,[true]);
        }
    },
    bnzz_fz_shenYin_shui_buy:{
        audio:false,forced:true,firstDo:true,priority:100,trigger:{player:'changeZhanJiBefore'},
        filter(e,p){
            if(e.num<=0||e.xingShi!=='shuiJing'||e.side!==p.side)return false;
            const seen=new Set();
            for(let n=e.getParent();n&&!seen.has(n);n=typeof n.getParent==='function'?n.getParent():n.parent){
                seen.add(n);if(n.name==='_gouMai'&&n.player===p)return true;
                if(n.name==='useCard'||n.name==='phase'||(n.name==='useSkill'&&n.skill!=='_gouMai'))return false;
            }
            return false;
        },async content(e,t,p){
            t.xingShi='baoShi';
            const purchase=t.getParent('useSkill',true);
            if(purchase?.bnzzFzXuanWuVoicePlayed)return;
            if(purchase)purchase.bnzzFzXuanWuVoicePlayed=true;
            game.trySkillAudio('bnzz_fz_shenYin_shui',p,true,null,null,[true]);
        }
    }
});
Object.assign(cards,{bnzz_fz_siXiangShenYin_card:{type:'special',enable:false,fullskin:true,image:'ext:百年战争·纷争/mark_bnzz_shiXiangShenYin.webp'}});
Object.assign(cardTranslate,{
    bnzz_fz_siXiangShenYin_card:'四象神印',
    bnzz_fz_siXiangShenYin_card_info:"<span class='greentext'>被动【四象交替】</span><br><span style=\"color:#E6B85C\">（当前系别已有叠牌时）</span>其他我方角色不能选择该系发动【神印加护】。<br><span style=\"color:#E6B85C\">（持有者回合结束时，已叠放4张牌）</span>将<span style=\"color:#9A7027\">【四象神印】</span>及其叠牌交给四象神使。<br><span class='greentext'>响应【神印加护】</span><br><span style=\"color:#E6B85C\">（你的回合开始时，弃1张尚未叠放系别的手牌【展示】并叠放，摸1张牌）</span>按弃牌系别执行对应效果：<br>·【青龙】<span style=\"color:#E6B85C\">（风系）</span>本回合限1次，<span style=\"color:#E6B85C\">（你的【攻击行动】或【法术行动】结束时）</span>你可以对自己造成3点法术伤害③，+1同类行动。<br>·【白虎】<span style=\"color:#E6B85C\">（地系，本回合你的【攻击行动】或【法术行动】结束时）</span>你可以弃1张牌。<br>·【朱雀】<span style=\"color:#E6B85C\">（火系）</span>本回合你发动的攻击伤害+1。<br>·【玄武】<span style=\"color:#E6B85C\">（水系，本回合执行【特殊行动】后）</span>+1【治疗】；本回合【购买】增加的【星石】改为<span style=\"color:#E02B17\">【宝石】</span>。"
});
Object.assign(translate,{
    bnzz_fz_siXiangShenShi:'四象神使',bnzz_fz_siXiangShenShi_name:'五十岚睦月',
    bnzz_fz_shenShiZhiYi:'被动【神使之仪】',bnzz_fz_shenShiZhiYi_info:"<!--diy-skill-description--><span style=\"color:#E6B85C\">（游戏开始时）</span>+1<span class='lan'>【水晶】</span>；<br><span style=\"color:#E6B85C\">（你的回合结束时，拥有</span><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">）</span>将1<span class='lan'>【水晶】</span>转换为1<span style=\"color:#E02B17\">【宝石】</span>，失去【神使之仪】。",
    bnzz_fz_shenShiZhiYi_end:'神使之仪',
    bnzz_fz_lingHunTongDiao:'响应【灵魂同调】',bnzz_fz_lingHunTongDiao_info:"【回合限定】<!--diy-skill-description--><span style=\"color:#E6B85C\">（你使用牌或成为基础效果的目标时，若其与自己的</span><span style=\"color:#9A7027\">【四象神印】</span><span style=\"color:#E6B85C\">上的任一叠牌同系）</span>+1【治疗】；可以额外移除2【治疗】，将1<span class='lan'>【水晶】</span>转换为1<span style=\"color:#E02B17\">【宝石】</span>。",
    bnzz_fz_siXiangJieFang:'被动【四象解放】',bnzz_fz_siXiangJieFang_info:"<!--diy-skill-description--><span style=\"color:#E6B85C\">（你发动【神印加护】时）</span>改为移除对应系别的叠牌作为费用，仍摸1张牌，可以继续发动其他符合条件的加护。<br><span style=\"color:#E6B85C\">（移除全部叠牌后）</span>对目标角色造成1点法术伤害③，移除<span style=\"color:#9A7027\">【四象神印】</span>。",
    bnzz_fz_shenShiChuanDao:'响应【神识传导】',bnzz_fz_shenShiChuanDao_info:"<!--diy-skill-description--><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（队友发动你的</span><span style=\"color:#9A7027\">【四象神印】</span><span style=\"color:#E6B85C\">的【神印加护】时）</span>将该角色的摸牌改为你交给该角色1张手牌。",
    bnzz_fz_lianJieYiShi:'法术【链接仪式】',bnzz_fz_lianJieYiShi_info:"<!--diy-skill-description--><span style=\"color:#E02B17\">【宝石】</span>将<span style=\"color:#9A7027\">【四象神印】</span>放置于目标队友面前，你弃1张牌。",
    bnzz_fz_siXiangShenYin:'专属【四象神印】',bnzz_fz_siXiangShenYin_info:"<!--diy-skill-description--><span class='greentext'>被动【四象交替】</span><br><span style=\"color:#E6B85C\">（当前系别已有叠牌时）</span>其他我方角色不能选择该系发动【神印加护】。<br><span style=\"color:#E6B85C\">（持有者回合结束时，已叠放4张牌）</span>将<span style=\"color:#9A7027\">【四象神印】</span>及其叠牌交给四象神使。<br><span class='greentext'>响应【神印加护】</span><br><span style=\"color:#E6B85C\">（你的回合开始时，弃1张尚未叠放系别的手牌【展示】并叠放，摸1张牌）</span>按弃牌系别执行对应效果：<br>·【青龙】<span style=\"color:#E6B85C\">（风系）</span>本回合限1次，<span style=\"color:#E6B85C\">（你的【攻击行动】或【法术行动】结束时）</span>你可以对自己造成3点法术伤害③，+1同类行动。<br>·【白虎】<span style=\"color:#E6B85C\">（地系）（本回合你的【攻击行动】或【法术行动】结束时）</span>你可以弃1张牌。<br>·【朱雀】<span style=\"color:#E6B85C\">（火系）</span>本回合你发动的攻击伤害+1。<br>·【玄武】<span style=\"color:#E6B85C\">（水系）（本回合执行【特殊行动】后）</span>+1【治疗】；本回合【购买】增加的【星石】改为<span style=\"color:#E02B17\">【宝石】</span>。",
    bnzz_fz_shenYin_pile:'神印叠牌',bnzz_fz_shenYin_pile_info:"<!--diy-skill-description-->展示型叠牌，每系至多1张，随<span style=\"color:#9A7027\">【四象神印】</span>一同转移。",
    bnzz_fz_siXiangJiaoTi:'被动【四象交替】',bnzz_fz_siXiangJiaoTi_info:"<!--diy-skill-description--><span style=\"color:#E6B85C\">（当前系别已有叠牌时）</span>其他我方角色不能选择该系发动【神印加护】。<br><span style=\"color:#E6B85C\">（持有者回合结束时，已叠放4张牌）</span>将<span style=\"color:#9A7027\">【四象神印】</span>及其叠牌交给四象神使。",
    bnzz_fz_shenYinJiaHu:'响应【神印加护】',bnzz_fz_shenYinJiaHu_info:"<!--diy-skill-description--><span style=\"color:#E6B85C\">（你的回合开始时，弃1张尚未叠放系别的手牌【展示】并叠放，摸1张牌）</span>按弃牌系别执行对应效果：<br>·【青龙】<span style=\"color:#E6B85C\">（风系）</span>本回合限1次，<span style=\"color:#E6B85C\">（你的【攻击行动】或【法术行动】结束时）</span>你可以对自己造成3点法术伤害③，+1同类行动。<br>·【白虎】<span style=\"color:#E6B85C\">（地系）（本回合你的【攻击行动】或【法术行动】结束时）</span>你可以弃1张牌。<br>·【朱雀】<span style=\"color:#E6B85C\">（火系）</span>本回合你发动的攻击伤害+1。<br>·【玄武】<span style=\"color:#E6B85C\">（水系）（本回合执行【特殊行动】后）</span>+1【治疗】；本回合【购买】增加的【星石】改为<span style=\"color:#E02B17\">【宝石】</span>。",
    bnzz_fz_shenYin_feng:'青龙',bnzz_fz_shenYin_di:'白虎',bnzz_fz_shenYin_huo:'朱雀',bnzz_fz_shenYin_shui:'玄武',bnzz_fz_shenYin_shui_buy:'玄武',bnzz_fz_shenYin_feng_used:'青龙已触发'
});
characters.bnzz_fz_siXiangShenShi=['bnzz_fz_siXiangShenShi_name','yongGroup',4.5,['bnzz_fz_shenShiZhiYi','bnzz_fz_lingHunTongDiao','bnzz_fz_siXiangJieFang','bnzz_fz_shenShiChuanDao','bnzz_fz_lianJieYiShi','bnzz_fz_siXiangShenYin'],[]];


// 符文学者·米帕
const mipa_rune = 'bnzz_fz_yuanSuFuWen';
const mipa_basis = 'bnzz_fz_lingJi';
const mipa_stack = 'bnzz_fz_fuWenDiePai';
function mipa_has(player) { return player.getExpansions(mipa_rune).length > 0; }
function mipa_base(player) { return player.getExpansions(mipa_basis)[0]; }
async function mipa_addStack(player, cards) {
    await player.addGaiPai(cards, mipa_stack, true);
    if (mipa_has(player)) player.markSkill(mipa_rune);
}
function mipa_parent(event) { return event && (typeof event.getParent === 'function' ? event.getParent() : event.parent); }
async function mipa_place(player) {
    if (game.hasPlayer(p => mipa_has(p))) return false;
    const card = game.createCard2('bnzz_fz_yuanSuFuWen_card', '', '');
    const next = player.addToExpansion(card, 'gain2'); next.gaintag.add(mipa_rune); await next;
    return mipa_has(player);
}
async function mipa_activate(player, skipSelf, removeCard) {
    if (player.storage.bnzz_fz_mipaRemoving || !mipa_has(player)) return;
    player.storage.bnzz_fz_mipaRemoving = true;
    try {
        const pile = player.getExpansions(mipa_basis).concat(player.getExpansions(mipa_stack));
        const num = pile.length;
        if (num) await player.discard(pile).set('visible', true);
        // Direct activation bypasses the loseBefore skill log and its audio.
        if (removeCard) game.trySkillAudio('bnzz_fz_fuWenJiHuo', player);
        if (!skipSelf) await player.faShuDamage(2, player, 'nocard');
        if (num && game.hasPlayer(p => p.side !== player.side)) {
            const result = await player.chooseTarget(true, '符文激活：对1名对手造成' + num + '点法术伤害', (card, player, target) => target.side !== player.side)
                .set('bnzzFzDamage', num).set('ai', target => get.damageEffect2(target, _status.event.player, _status.event.bnzzFzDamage)).forResult();
            if (result.bool) await result.targets[0].faShuDamage(num, player, 'nocard');
        }
        if (removeCard) {
            const rune = player.getExpansions(mipa_rune);
            if (rune.length) await player.lose(rune, ui.special).set('type', 'exclusiveRemove').set('getlx', false);
        }
    } finally { delete player.storage.bnzz_fz_mipaRemoving; }
}
function mipa_response(player) {
    const seen = new Set();
    for (let current = _status.event; current && !seen.has(current); current = mipa_parent(current)) {
        seen.add(current);
        if (current.name === 'yingZhan' && current.player === player) return current;
        if (current.name === 'useCard' || current.name === 'useSkill' || current.name === 'phase') return null;
    }
    return null;
}
function mipa_redirectable(event, player) {
    if (!mipa_has(player) || event.bnzz_fz_mipaRedirected || player.storage.bnzz_fz_mipaRemoving) return null;
    if (event.card && (get.type(event.card) === 'gongJi' || get.tag(event.card, 'damage'))) return null;
    if (event.name === 'damage' || event.faShu === true || event.name === 'changeShiQi') return null;
    const direct = ['useCard', 'useSkill'].includes(event.name);
    const receiving = event.player === player && !direct;
    if (!receiving && event.target !== player && !event.targets?.includes(player)) return null;
    let source = direct ? event.player : event.source;
    let targeted = direct || event.target === player || event.targets?.includes(player);
    const seen = new Set();
    for (let current = direct ? event : mipa_parent(event); current && !seen.has(current); current = mipa_parent(current)) {
        seen.add(current);
        if (current.name === 'damage' || (current.card && get.type(current.card) === 'gongJi')) return null;
        const info = lib.skill[current.skill] || lib.skill[current.name];
        if (info || current.name === 'useCard' || current.name === 'useSkill') {
            if (info && (info.ai?.tag?.damage || /\.(?:faShuDamage|damage)\s*\(/.test(String(info.content)))) return null;
            source ||= current.player;
            targeted ||= current.target === player || current.targets?.includes(player);
            // 单个基础效果放置明确给出接收者，等同实际指定。
            if (event.name === 'addJiChuXiaoGuo' && event.source) targeted = true;
            break;
        }
        if (current.name === 'phase' || current.name === 'xingDong') break;
    }
    return source && source !== player && targeted ? { receiving, source } : null;
}

Object.assign(skills, {
    bnzz_fz_shanYaoMingKe: {
        audio: false, type: 'faShu', enable: 'faShu',
        filter(event, player) {
            return player.countCards('h', c => get.mingGe(c) === 'yong' && lib.filter.cardDiscardable(c, player, 'bnzz_fz_shanYaoMingKe')) > 0 ||
                game.hasPlayer(p => p !== player && p.side === player.side && p.countCards('h', c => get.name(c) !== 'shengGuang' && lib.filter.cardDiscardable(c, p, 'bnzz_fz_shanYaoMingKe')) > 0);
        },
        async content(event, trigger, player) {
            const options = [];
            if (game.hasPlayer(p => p !== player && p.side === player.side && p.countCards('h', c => get.name(c) !== 'shengGuang' && lib.filter.cardDiscardable(c, p, 'bnzz_fz_shanYaoMingKe')) > 0)) options.push('队友弃牌，复制行动');
            if (player.countCards('h', c => get.mingGe(c) === 'yong' && lib.filter.cardDiscardable(c, player, 'bnzz_fz_shanYaoMingKe'))) options.push('弃咏命格牌，获得水晶');
            if (!options.length) return;
            const branchValues={
                '队友弃牌，复制行动':options.includes('队友弃牌，复制行动')?(_status.currentPhase===player?2.2:1.25):0,
                '弃咏命格牌，获得水晶':options.includes('弃咏命格牌，获得水晶')&&player.hasNengLiang('shuiJing')<player.getNengLiangLimit('shuiJing')?1.5:0
            };
            const choice = options.length === 1 ? options[0] : await player.chooseControl(options).set('prompt', '闪耀铭刻：选择独立分支')
                .set('bnzzFzBranchValues',branchValues).set('bnzzFzBranchOptions',options)
                .set('ai',function(){const values=_status.event.bnzzFzBranchValues,choices=_status.event.bnzzFzBranchOptions;return choices.reduce((best,item)=>(values[item]||0)>(values[best]||0)?item:best,choices[0]);}).forResultControl();
            if (choice === '弃咏命格牌，获得水晶') {
                const paid = await player.chooseToDiscard('h', 1, true, '弃置1张咏命格牌【展示】', card => get.mingGe(card) === 'yong').set('showCards', true).forResult();
                if (paid.bool) await player.addNengLiang('shuiJing', 1);
                return;
            }
            const selected = await player.chooseTarget(true, '闪耀铭刻：选择弃牌的其他我方角色', function (card, player, target) {
                return target !== player && target.side === player.side && target.countCards('h', c => get.name(c) !== 'shengGuang' && lib.filter.cardDiscardable(c, target, 'bnzz_fz_shanYaoMingKe')) > 0;
            }).set('ai', target => get.attitude(_status.event.player, target)).forResult();
            if (!selected.bool) return;
            const paid = await selected.targets[0].chooseToDiscard('h', 1, true, '闪耀铭刻：弃1张非圣光牌【展示】', card => get.name(card) !== 'shengGuang').set('showCards', true).forResult();
            const card = paid.cards?.[0];
            if (!paid.bool || !card || get.position(card, true) !== 'd') return;
            await player.chooseUseTarget(card, true).set('action', true);
        },
        ai: { order: 5, result: { player: 1 } },
    },
    bnzz_fz_fuWenChongZhi: {
        audio: false, type: 'faShu', enable: 'faShu', usable: 1,
        position: 'h', selectCard: 1, filterCard: true, discard: false, lose: false,
        filter(event, player) { return mipa_has(player) && !!mipa_base(player) && player.getExpansions(mipa_stack).length > 0 && player.countCards('h') > 0; },
        async content(event, trigger, player) {
            const base = mipa_base(player), incoming = event.cards?.[0], pile = player.getExpansions(mipa_stack);
            if (!base || !incoming || !pile.length) return;
            const chosen = await player.chooseCardButton(pile, true, '符文重置：选择移除的1张叠牌').set('ai',b=>8-get.value(b.link,_status.event.player)).forResult();
            if (!chosen.bool) return;
            await player.discard([base, chosen.links[0]]).set('visible', true);
            await player.addGaiPai([incoming], mipa_basis, true);
            if (mipa_has(player)) player.markSkill(mipa_rune);
            player.addGongJiOrFaShu(1);
        },
        check(card) { return 5 - get.value(card); },
        ai: { order: 5, result: { player: 1 } },
    },
    bnzz_fz_shenKongHuiXiang: {
        audio: false, type: 'faShu', enable: 'faShu',
        filter(event, player) { return !player.hasSkill('bnzz_fz_fuWenKeYin_block') && game.hasPlayer(p => mipa_has(p)); },
        async content(event, trigger, player) {
            const pile = player.getExpansions(mipa_stack);
            const max = Math.min(2, pile.length, player.countCards('h'));
            if (max > 0) {
                const selected = await player.chooseCard('h', [1, max], '深空回响：可以用1～2张手牌交换等量叠牌').set('ai', card => 5 - get.value(card)).forResult();
                if (selected.bool) {
                    const replacement = await player.chooseCardButton(pile, selected.cards.length, true, '选择交换入手的叠牌').set('ai',b=>get.value(b.link,_status.event.player)).forResult();
                    if (replacement.bool) {
                        await player.lose(replacement.links, ui.special).set('type', 'exchange').set('getlx', false);
                        await mipa_addStack(player, selected.cards);
                        await player.gain(replacement.links, 'gain2');
                    }
                }
            }
            for (const owner of game.filterPlayer(p => mipa_has(p))) await mipa_activate(owner, true, true);
        },
        ai: { order: 7, result: { player: 1 } },
    },
    bnzz_fz_fuWenKeYin: {
        audio: false, type: 'qiDong', trigger: { player: 'qiDong' },
        filter(event, player) { return player.canBiShaShuiJing() && player.countCards('h') > 0 && !game.hasPlayer(p => mipa_has(p)); },
        async cost(event, trigger, player) { event.result = await player.chooseCard('h', '符文刻印：支付1【水晶】，选择1张手牌作为【灵基】').set('ai', card => 5 - get.value(card)).forResult(); },
        async content(event, trigger, player) {
            if (!event.cards?.length || !player.canBiShaShuiJing()) return;
            await player.removeBiShaShuiJing();
            if (!await mipa_place(player)) return;
            await player.addGaiPai(event.cards, mipa_basis, true);
            player.addTempSkill('bnzz_fz_fuWenKeYin_block', { global: 'phaseAfter' });
        },
        ai: { shuiJing: true },
    },
    bnzz_fz_fuWenKeYin_block: { charlotte: true },
    bnzz_fz_tianGuangShiZi: {
        audio: false, usable: 1, trigger: { target: 'shouDaoGongJi' },
        filter(event, player) { return player.canBiShaShuiJing(); },
        async cost(event, trigger, player) {
            event.result = await player.chooseTarget('天光十字：支付1【水晶】，令1名我方角色弃1张牌【展示】', (card, player, target) => target.side === player.side)
                .set('ai', target => target.countCards('h') ? (target === _status.event.player ? 1 : 2) : 0).forResult();
        },
        async content(event, trigger, player) {
            const target = event.targets?.[0]; if (!target?.isIn() || target.side !== player.side || !player.canBiShaShuiJing()) return;
            await player.removeBiShaShuiJing();
            const discard = bnzzFzDiscardHand(target, 1, 'bnzz_fz_tianGuangShiZi', '天光十字：弃1张牌【展示】');
            if (!discard) return;
            const paid = await discard.set('showCards', true).forResult();
            if (!paid.cards?.length || !mipa_has(player)) return;
            if (get.mingGe(paid.cards[0]) !== 'yong' && get.name(paid.cards[0]) !== 'shengGuang') return;
            const drawRune=player.hp>2&&player.getExpansions(mipa_stack).length<5;
            if ((await player.chooseBool('天光十字：从牌堆取1张牌叠放于【元素符文】？').set('choice', drawRune)
                .set('bnzzFzDrawRune',drawRune).set('ai',function(){return _status.event.bnzzFzDrawRune===true;}).forResult()).bool)
                await mipa_addStack(player, get.cards(1));
        },
        ai: { shuiJing: true },
    },
    bnzz_fz_yuanSuFuWen: {
        markimage: bnzzFzMarkImage('yuanSuFuWen'),
        intro: {
            name: '元素符文', content: 'expansion', show: true,
            markcount(storage, player) { return player.countExpansions(mipa_stack); },
            mark(dialog, storage, player) {
                const rune = player.getExpansions(mipa_rune);
                if (!rune.length) return;
                const stack = player.getExpansions(mipa_stack);
                dialog.addSmall(rune);
                dialog.addText('叠放牌（' + stack.length + '）');
                if (stack.length) dialog.addAuto(stack);
            }
        },
        group: ['bnzz_fz_yuanSuChongYing', 'bnzz_fz_yiGouChongDao', 'bnzz_fz_yuanSuTiaoHe', 'bnzz_fz_fuWenJiHuo'],
    },
    bnzz_fz_yuanSuChongYing: {
        audio: false, trigger: { player: ['daChuPai', 'respondAfter'] },
        filter(event, player) {
            const base = mipa_base(player);
            return mipa_has(player) && !player.storage.bnzz_fz_mipaRemoving && !!base && !!event.card &&
                ['guang', 'an', get.xiBie(base)].includes(get.xiBie(event.card));
        },
        check() { return true; },
        async content(event, trigger, player) { await mipa_addStack(player, get.cards(1)); },
    },
    bnzz_fz_yiGouChongDao: {
        audio: false, usable: 1, firstDo: true, priority: 70,
        trigger: { global: ['useCardBefore', 'useSkillBefore', 'addJiChuXiaoGuoBefore', 'chooseToDiscardBefore', 'gainPlayerCardBefore', 'discardPlayerCardBefore', 'drawBefore', 'gainBefore', 'changeZhiLiaoBefore', 'changeZhiShiWuBefore', 'changeNengLiangBefore', 'hengZhiBefore', 'chongZhiBefore', 'addGaiPaiBefore', 'addToExpansionBefore'] },
        filter(event, player) { return !!mipa_redirectable(event, player) && game.hasPlayer(p => p !== player && p.side === player.side); },
        async cost(event, trigger, player) {
            event.result = await player.chooseTarget('异构重导：摸1张牌【展示】，将本次非攻击、非伤害效果改向其他我方角色', (card, player, target) => target !== player && target.side === player.side)
                .set('ai', target => target.countCards('h') < target.getHandcardLimit() ? 1 : 0).forResult();
        },
        async content(event, trigger, player) {
            const route = mipa_redirectable(trigger, player), target = event.targets?.[0];
            if (!route || !target) return;
            trigger.bnzz_fz_mipaRedirected = true;
            if (route.receiving) trigger.player = target;
            if (trigger.target === player) trigger.target = target;
            if (trigger.targets?.includes(player)) trigger.targets = trigger.targets.map(p => p === player ? target : p);
            const drawn = await player.draw(1).forResult();
            if (Array.isArray(drawn) && drawn.length) await player.showCards(drawn, '异构重导');
        },
    },
    bnzz_fz_yuanSuTiaoHe: {
        audio: false, forced: true, trigger: { target: 'gongJiMingZhong' },
        filter(event, player) { return mipa_has(player) && !!mipa_base(player) && event.yingZhan !== true && get.xiBie(event.card) === get.xiBie(mipa_base(player)); },
        async content(event, trigger, player) { trigger.setDamageNum(0); await mipa_activate(player, false, true); },
        mod: {
            cardEnabled2(card, player) {
                if (!mipa_has(player) || !mipa_base(player)) return;
                const response = mipa_response(player);
                if (response && response.card && get.position(card) === 'h' &&
                    get.xiBie(response.card) === get.xiBie(mipa_base(player)) && get.xiBie(card) === get.xiBie(mipa_base(player))) return false;
            },
        },
    },
    bnzz_fz_fuWenJiHuo: {
        audio: false, forced: true, firstDo: true, priority: 100,
        trigger: { player: 'loseBefore' },
        filter(event, player) { return !player.storage.bnzz_fz_mipaRemoving && mipa_has(player) && event.cards?.some(c => player.getExpansions(mipa_rune).includes(c)); },
        async content(event, trigger, player) { await mipa_activate(player, false, false); },
    },
    bnzz_fz_lingJi: { markimage: bnzzFzMarkImage('lingJi'), intro: { name: '灵基', content: 'expansion', show: true, max: 1 }, onremove: 'discard' },
    bnzz_fz_fuWenDiePai: { nopop: true, onremove: 'discard' },
});
Object.assign(cards, { bnzz_fz_yuanSuFuWen_card: { type: 'special', enable: false, fullskin: true, image: 'ext:百年战争·纷争/mark_bnzz_yuanSuFuWen.webp' } });
Object.assign(cardTranslate, { bnzz_fz_yuanSuFuWen_card: '元素符文' });
Object.assign(translate, {
    bnzz_fz_fuWenXueZhe: '符文学者', bnzz_fz_fuWenXueZhe_name: '米帕',
    bnzz_fz_shanYaoMingKe: '法术【闪耀铭刻】', bnzz_fz_shanYaoMingKe_info: "<!--diy-skill-description-->选择一项：<br>·<span style=\"color:#E6B85C\">（目标队友弃1张非【圣光】手牌【展示】）</span>你视为使用该牌执行相应行动。<br>·<span style=\"color:#E6B85C\">（弃1张咏命格手牌【展示】）</span>+1<span class='lan'>【水晶】</span>。",
    bnzz_fz_fuWenChongZhi: '法术【符文重置】【回合限定】', bnzz_fz_fuWenChongZhi_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（移除</span><span style=\"color:#8E44AD\">【元素符文】</span><span style=\"color:#E6B85C\">的1张叠牌和</span><span style=\"color:#80602C\">【灵基】</span><span style=\"color:#E6B85C\">）</span>将1张手牌【展示】并置为<span style=\"color:#80602C\">【灵基】</span>，+1【攻击行动】或【法术行动】。",
    bnzz_fz_shenKongHuiXiang: '法术【深空回响】', bnzz_fz_shenKongHuiXiang_info: "<!--diy-skill-description-->可以将1～2张手牌与等量<span style=\"color:#8E44AD\">【元素符文】</span>叠牌交换；移除在场的<span style=\"color:#8E44AD\">【元素符文】</span>，以此发动的【符文激活】不对你造成伤害。",
    bnzz_fz_fuWenKeYin: '启动【符文刻印】', bnzz_fz_fuWenKeYin_info: "<!--diy-skill-description--><span class='lan'>【水晶】</span>将<span style=\"color:#8E44AD\">【元素符文】</span>放置于你面前，将1张手牌【展示】并置为<span style=\"color:#80602C\">【灵基】</span>；本回合不能发动【深空回响】。",
    bnzz_fz_tianGuangShiZi: '响应【天光十字】【回合限定】', bnzz_fz_tianGuangShiZi_info: "<!--diy-skill-description--><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（受到攻击时①）</span>目标我方角色弃1张手牌【展示】；<span style=\"color:#E6B85C\">（若弃牌为咏命格或【圣光】）</span>可以从牌堆取1张牌叠放于<span style=\"color:#8E44AD\">【元素符文】</span>上。",
    bnzz_fz_yuanSuFuWen: '专属【元素符文】', bnzz_fz_yuanSuFuWen_info: "<!--diy-skill-description--><span style=\"color:#8E44AD\">【元素符文】</span>的叠牌无上限。<br><span class='greentext'>响应【元素充盈】</span><br><span style=\"color:#E6B85C\">（打出或使用光系、暗系或与</span><span style=\"color:#80602C\">【灵基】</span><span style=\"color:#E6B85C\">同系的牌时）</span>从牌堆取1张牌叠放于<span style=\"color:#8E44AD\">【元素符文】</span>上。<br><span class='greentext'>响应【异构重导】&#12304;回合限定&#12305;</span><br><span style=\"color:#E6B85C\">（其他角色指定你为非攻击、非伤害效果的目标时）</span>摸1张牌【展示】，将本次效果的目标改为1名队友。<br><span class='greentext'>被动【元素调和】</span><br><span style=\"color:#E6B85C\">（受到与</span><span style=\"color:#80602C\">【灵基】</span><span style=\"color:#E6B85C\">同系的攻击时①）</span>不能从手中打出该系牌应战；<br><span style=\"color:#E6B85C\">（被该系主动攻击命中时②）</span>本次攻击不造成伤害，移除<span style=\"color:#8E44AD\">【元素符文】</span>。<br><span class='greentext'>被动【符文激活】</span><br><span style=\"color:#E6B85C\">（移除</span><span style=\"color:#8E44AD\">【元素符文】</span><span style=\"color:#E6B85C\">前，移除</span><span style=\"color:#80602C\">【灵基】</span><span style=\"color:#E6B85C\">和全部叠牌）</span>对自己造成2点法术伤害③，对目标对手造成X点法术伤害③，X为移除的<span style=\"color:#80602C\">【灵基】</span>和叠牌总数。",
    bnzz_fz_yuanSuChongYing: '响应【元素充盈】', bnzz_fz_yuanSuChongYing_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（打出或使用光系、暗系或与</span><span style=\"color:#80602C\">【灵基】</span><span style=\"color:#E6B85C\">同系的牌时）</span>从牌堆取1张牌叠放于<span style=\"color:#8E44AD\">【元素符文】</span>上。",
    bnzz_fz_yiGouChongDao: '响应【异构重导】【回合限定】', bnzz_fz_yiGouChongDao_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（其他角色指定你为非攻击、非伤害效果的目标时）</span>摸1张牌【展示】，将本次效果的目标改为1名队友。",
    bnzz_fz_yuanSuTiaoHe: '被动【元素调和】', bnzz_fz_yuanSuTiaoHe_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（受到与</span><span style=\"color:#80602C\">【灵基】</span><span style=\"color:#E6B85C\">同系的攻击时①）</span>不能从手中打出该系牌应战；<br><span style=\"color:#E6B85C\">（被该系主动攻击命中时②）</span>本次攻击不造成伤害，移除<span style=\"color:#8E44AD\">【元素符文】</span>。",
    bnzz_fz_fuWenJiHuo: '被动【符文激活】', bnzz_fz_fuWenJiHuo_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（移除</span><span style=\"color:#8E44AD\">【元素符文】</span><span style=\"color:#E6B85C\">前，移除</span><span style=\"color:#80602C\">【灵基】</span><span style=\"color:#E6B85C\">和全部叠牌）</span>对自己造成2点法术伤害③，对目标对手造成X点法术伤害③，X为移除的<span style=\"color:#80602C\">【灵基】</span>和叠牌总数。",
    bnzz_fz_lingJi: '【灵基】', bnzz_fz_lingJi_info: '展示型盖牌，上限为1。',
    bnzz_fz_fuWenDiePai: '【元素符文叠牌】', bnzz_fz_fuWenDiePai_info: '展示叠牌，无上限。',
});
characters.bnzz_fz_fuWenXueZhe = ['bnzz_fz_fuWenXueZhe_name', 'yongGroup', 5,
    ['bnzz_fz_shanYaoMingKe', 'bnzz_fz_fuWenChongZhi', 'bnzz_fz_shenKongHuiXiang', 'bnzz_fz_fuWenKeYin', 'bnzz_fz_tianGuangShiZi', 'bnzz_fz_yuanSuFuWen', 'bnzz_fz_lingJi', 'bnzz_fz_fuWenDiePai'], []];


// 圣殿法官·卡利博
const kalibo_book = 'bnzz_fz_yueShu';
function kalibo_cards(player) { return player.getExpansions(kalibo_book); }
async function kalibo_refill(player) {
    if (player.storage.bnzz_fz_kaliboChanging || player.countCards('h') >= 2) return;
    player.storage.bnzz_fz_kaliboChanging = true;
    try {
        game.trySkillAudio('bnzz_fz_zhiXingChengXu', player);
        await player.draw(2 - player.countCards('h'));
    } finally {
        delete player.storage.bnzz_fz_kaliboChanging;
    }
}
async function kalibo_heal(player, num, distinct) {
    const chosen = [];
    for (let i = 0; i < num; i++) {
        if (!game.hasPlayer(p => (!distinct || !chosen.includes(p)) && (!distinct ? p.side === player.side : true))) break;
        const result = await player.chooseTarget(true, '分配第' + (i + 1) + '点【治疗】', function (card, player, target) {
            return (_status.event.bnzzFzDistinct || target.side === player.side) &&
                (!_status.event.bnzzFzDistinct || !_status.event.bnzzFzChosen.includes(target));
        }).set('bnzzFzDistinct', distinct).set('bnzzFzChosen', chosen.slice())
            .set('ai', target => get.attitude(_status.event.player, target) * Math.max(0, target.getZhiLiaoLimit() - target.countZhiLiao())).forResult();
        if (!result.bool) break;
        chosen.push(result.targets[0]);
        await result.targets[0].addZhiLiao(1);
    }
}

Object.assign(skills, {
    bnzz_fz_shenFaZuiZhuang: {
        audio: false, forced: true, trigger: { player: 'phaseBegin' },
        async content(event, trigger, player) {
            const book = await fz_placeSingle(player, get.cards(1), kalibo_book);
            if (!book) return;
            event.bnzzFzBook = true;
            event.bnzzFzShown = [book];
            await event.trigger('bnzz_fz_kaliboBookPlaced');
        },
        group: 'bnzz_fz_shenFaZuiZhuang_remove',
        subSkill: {
            remove: {
                audio: false, forced: true, popup: false, trigger: { player: 'phaseEnd' },
                filter(event, player) { return kalibo_cards(player).length > 0; },
                async content(event, trigger, player) { await player.discard(kalibo_cards(player), kalibo_book).set('visible', true); },
            },
        },
    },
    bnzz_fz_zhiXingChengXu: {
        audio: false, forced: true, trigger: { player: 'phaseEnd' },
        filter(event, player) { return player.countCards('h') > 4; },
        async content(event, trigger, player) { await player.addZhiLiao(1); },
        group: 'bnzz_fz_zhiXingChengXu_refill',
        subSkill: {
            refill: {
                audio: false, forced: true, popup: false,
                trigger: { player: ['loseAfter', 'gainAfter', 'phaseBegin'], global: ['loseAsyncAfter', 'addToExpansionAfter', 'addGaiPaiAfter'] },
                filter(event, player) { return !player.storage.bnzz_fz_kaliboChanging && player.countCards('h') < 2; },
                async content(event, trigger, player) { await kalibo_refill(player); },
            },
        },
    },
    bnzz_fz_lianZuoChengChu: {
        audio: false, type: 'faShu', enable: 'faShu', position: 'h', selectCard: [2, 3],
        complexCard: true, discard: false, lose: false, multitarget: true, multiline: true,
        filter(event, player) { return kalibo_cards(player).some(c => get.type(c) === 'gongJi') && player.countCards('h') >= 2; },
        filterCard(card, player) {
            return lib.filter.cardDiscardable(card, player, 'bnzz_fz_lianZuoChengChu') &&
                (!ui.selected.cards.length || get.xiBie(card) === get.xiBie(ui.selected.cards[0]));
        },
        selectTarget() { return ui.selected.cards.length; }, filterTarget: true,
        async content(event, trigger, player) {
            const cards = event.cards || [], targets = event.targets || [];
            if (cards.length < 2 || cards.length > 3 || targets.length !== cards.length || new Set(cards).size !== cards.length) return;
            const hand = player.getCards('h').filter(card => lib.filter.cardDiscardable(card, player, 'bnzz_fz_lianZuoChengChu'));
            const suit = get.xiBie(cards[0]);
            if (!cards.every(card => hand.includes(card) && get.xiBie(card) === suit)) return;
            await player.discard(cards).set('showCards', true);
            await player.draw(1);
            for (const target of targets) if (target.isIn()) await target.faShuDamage(1, player, 'nocard');
            await kalibo_heal(player, cards.length - 1, true);
        },
        check(card) { return 7 - get.value(card); },
        ai: { order: 5, result: { target(player, target) { return get.damageEffect(target, 1); } } },
    },
    bnzz_fz_jiEDuanZui: {
        audio: false, type: 'faShu', enable: 'faShu', position: 'h', selectCard: [2, 3], complexCard: true,
        discard: false, lose: false,
        filter(event, player) { return kalibo_cards(player).some(c => get.type(c) === 'faShu') && player.countCards('h') >= 2; },
        filterCard(card, player) { return lib.filter.cardDiscardable(card, player, 'bnzz_fz_jiEDuanZui') && !ui.selected.cards.some(c => get.xiBie(c) === get.xiBie(card)); },
        filterTarget(card, player, target) { return target.side !== player.side; },
        async content(event, trigger, player) {
            const cards = event.cards || [];
            if (cards.length < 2 || cards.length > 3) return;
            const hand = player.getCards('h').filter(card => lib.filter.cardDiscardable(card, player, 'bnzz_fz_jiEDuanZui'));
            if (!cards.every(card => hand.includes(card)) || new Set(cards.map(card => get.xiBie(card))).size !== cards.length) return;
            await player.discard(cards).set('showCards', true);
            await event.target.faShuDamage(cards.length - 1, player, 'nocard');
        },
        check(card) { return 7 - get.value(card); },
        ai: { order: 5, result: { target(player, target) { return get.damageEffect(target, Math.max(1, ui.selected.cards.length - 1)); } } },
    },
    bnzz_fz_yiDuanZhongJie: {
        audio: false, type: 'faShu', enable: 'faShu',
        filter(event, player) { return player.canBiShaShuiJing() && Math.abs(get.shiQi(true) - get.shiQi(false)) >= 3; },
        async content(event, trigger, player) {
            await player.removeBiShaShuiJing();
            const shown = get.cards(2);
            if (shown.length < 2) return;
            await game.cardsGotoOrdering(shown);
            await player.showCards(shown, '异端终结');
            event.bnzzFzShown = shown;
            event.bnzzFzSame = get.xiBie(shown[0]) === get.xiBie(shown[1]);
            event.bnzzFzBonus = 0;
            await event.trigger('bnzz_fz_kaliboJudgementShown');
            const same = get.xiBie(shown[0]) === get.xiBie(shown[1]);
            await game.cardsDiscard(shown.slice());
            if (same) await kalibo_heal(player, 3 + event.bnzzFzBonus, false);
            else {
                const result = await player.chooseTarget(true, '异端终结：选择1名对手', (card, player, target) => target.side !== player.side)
                    .set('bnzzFzDamage', 2 + event.bnzzFzBonus)
                    .set('ai', target => get.damageEffect2(target, _status.event.player, _status.event.bnzzFzDamage)).forResult();
                if (result.bool) await result.targets[0].faShuDamage(2 + event.bnzzFzBonus, player, 'nocard');
            }
            const count = player.countCards('h');
            const hand=player.getCards('h'),average=hand.length?hand.reduce((sum,card)=>sum+get.value(card,player),0)/hand.length:0;
            const redrawWorth=count>=2&&average<4.5;
            if (count && hand.every(card=>lib.filter.cardDiscardable(card,player,'bnzz_fz_yiDuanZhongJie')) && (await player.chooseBool('异端终结：弃掉全部手牌，再补至' + count + '张？').set('choice', redrawWorth)
                .set('bnzzFzRedrawWorth',redrawWorth).set('ai',function(){return _status.event.bnzzFzRedrawWorth===true;}).forResult()).bool) {
                const remaining = player.getCards('h');
                if (!remaining.length || !remaining.every(card=>lib.filter.cardDiscardable(card,player,'bnzz_fz_yiDuanZhongJie'))) return;
                player.storage.bnzz_fz_kaliboChanging = true;
                try {
                    await player.discard(remaining);
                    const missing = count - player.countCards('h');
                    if (missing > 0) await player.draw(missing);
                } finally { delete player.storage.bnzz_fz_kaliboChanging; }
                await kalibo_refill(player);
            }
        },
        ai: { order: 6, shuiJing: true, result: { player: 1 } },
    },
    bnzz_fz_tianQiZhiShu: {
        audio: false, trigger: { player: ['bnzz_fz_kaliboBookPlaced', 'bnzz_fz_kaliboJudgementShown'] },
        filter(event, player) { return player.canBiShaShuiJing() && player.countCards('h') > 0 && event.bnzzFzShown?.length > 0; },
        async cost(event, trigger, player) {
            const selected = await player.chooseCard('h', '天启之书：支付1【水晶】，将1张手牌与展示牌实体交换').set('ai', card => 6 - get.value(card)).forResult();
            if (!selected.bool) { event.result = { bool: false }; return; }
            let old = trigger.bnzzFzShown[0];
            if (trigger.bnzzFzShown.length > 1) {
                const choice = await player.chooseCardButton(trigger.bnzzFzShown, true, '天启之书：选择换入手牌的展示牌').set('ai',b=>get.value(b.link,_status.event.player)).forResult();
                if (!choice.bool) { event.result = { bool: false }; return; }
                old = choice.links[0];
            }
            event.result = { bool: true, cards: selected.cards, cost_data: old };
        },
        async content(event, trigger, player) {
            const incoming = event.cards?.[0], outgoing = event.cost_data;
            const index = trigger.bnzzFzShown.indexOf(outgoing);
            if (!incoming || index < 0 || !player.getCards('h').includes(incoming) || !player.canBiShaShuiJing()) return;
            await player.removeBiShaShuiJing();
            player.storage.bnzz_fz_kaliboChanging = true;
            try {
                await player.lose(incoming, ui.ordering).set('type', 'exchange').set('getlx', false).set('noOrdering', true);
                if (trigger.bnzzFzBook) {
                    await player.lose(outgoing, ui.ordering).set('type', 'exchange').set('getlx', false).set('noOrdering', true);
                    await player.addGaiPai([incoming], kalibo_book, true);
                }
                await player.gain(outgoing, 'gain2');
                trigger.bnzzFzShown[index] = incoming;
                await player.showCards(trigger.bnzzFzShown, '天启之书：交换后的牌');
                if (!trigger.bnzzFzBook) {
                    const same = get.xiBie(trigger.bnzzFzShown[0]) === get.xiBie(trigger.bnzzFzShown[1]);
                    trigger.bnzzFzBonus = same !== trigger.bnzzFzSame ? 1 : 0;
                }
            } finally { delete player.storage.bnzz_fz_kaliboChanging; }
            await kalibo_refill(player);
        },
        ai: { shuiJing: true },
    },
    bnzz_fz_yueShu: {
        markimage: bnzzFzMarkImage('yueShu'), intro: { name: '月书', content: 'expansion', show: true, max: 1 },
        onremove: 'discard',
    },
});
Object.assign(translate, {
    bnzz_fz_shengDianFaGuan: '圣殿法官', bnzz_fz_shengDianFaGuan_name: '卡利博',
    bnzz_fz_shenFaZuiZhuang: '被动【神罚罪状】',
    bnzz_fz_shenFaZuiZhuang_info: '（你的回合开始时）从牌堆取1张牌作为【月书】【展示】；（回合结束时）移除【月书】。',
    bnzz_fz_zhiXingChengXu: '被动【执行程序】',
    bnzz_fz_zhiXingChengXu_info: '（你的回合结束时，手牌数＞4）+1【治疗】；（手牌数＜2时）立即将手牌补至2张。',
    bnzz_fz_lianZuoChengChu: '法术【连坐惩处】',
    bnzz_fz_lianZuoChengChu_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（</span><span style=\"color:#8C6AA6\">【月书】</span><span style=\"color:#E6B85C\">为攻击牌，弃2-3张同系手牌【展示】，摸1张牌）</span>对X名角色各造成1点法术伤害③，另选（X-1）名角色各+1【治疗】，X为弃牌数。",
    bnzz_fz_jiEDuanZui: '法术【极恶断罪】',
    bnzz_fz_jiEDuanZui_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（</span><span style=\"color:#8C6AA6\">【月书】</span><span style=\"color:#E6B85C\">为法术牌，弃2-3张异系的手牌【展示】，X≤3）</span>对目标对手造成（X-1）点法术伤害③，X为弃牌数。",
    bnzz_fz_yiDuanZhongJie: '法术【异端终结】',
    bnzz_fz_yiDuanZhongJie_info: "<!--diy-skill-description--><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（双方士气相差至少3点）</span>弃置牌堆顶2张牌【展示】：<br>·<span style=\"color:#E6B85C\">（两张牌异系）</span>对目标对手造成2点法术伤害③。<br>·<span style=\"color:#E6B85C\">（两张牌同系）</span>将3【治疗】任意分配给我方角色。<br>结算后，可以弃掉所有手牌，再将手牌补至原数量。",
    bnzz_fz_tianQiZhiShu: '响应【天启之书】',
    bnzz_fz_tianQiZhiShu_info: "<!--diy-skill-description--><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（【神罚罪状】或【异端终结】展示牌时）</span>将1张手牌与其中1张展示牌交换；<span style=\"color:#E6B85C\">（若改变了【异端终结】的判定结果）</span>本次伤害或【治疗】总额+1。",
    bnzz_fz_yueShu: '【月书】', bnzz_fz_yueShu_info: '专属盖牌，上限为1。',
});
characters.bnzz_fz_shengDianFaGuan = ['bnzz_fz_shengDianFaGuan_name', 'shengGroup', 4.5,
    ['bnzz_fz_shenFaZuiZhuang', 'bnzz_fz_zhiXingChengXu', 'bnzz_fz_lianZuoChengChu', 'bnzz_fz_jiEDuanZui', 'bnzz_fz_yiDuanZhongJie', 'bnzz_fz_tianQiZhiShu', 'bnzz_fz_yueShu'], []];


// 原初精灵·玛娜。独有技适配范围为当前本体 shiZhouNian 登记的24项。
const mana_form = 'bnzz_fz_ningZhiXingTai';
const mana_scrollChildren = ['bnzz_fz_shiKongJuanTu_attack', 'bnzz_fz_shiKongJuanTu_hit'];
const mana_protected = new WeakMap();
const mana_attackNames = { shui: 'shuiLianZhan', huo: 'huoYanZhan', feng: 'fengShenZhan', lei: 'leiGuangZhan', di: 'diLieZhan', an: 'anMie', guang: 'anMie' };
const mana_attackTechniques = ['lieFengJi', 'jiFengJi', 'xueYingKuangDao', 'xueXingPaoXiao', 'jingZhunSheJi'];
const mana_spellTechniques = ['zhiLiaoShu', 'zhiYuZhiGuang', 'diZhiFengYin', 'shuiZhiFengYin', 'huoZhiFengYin', 'fengZhiFengYin', 'leiZhiFengYin', 'tianShiZhiQiang', 'shanGuangXianJing', 'yunShi', 'bingDong', 'huoQou', 'fengRen', 'leiJi', 'weiLiCiFu', 'xunJieCiFu', 'lingHunZhenBao', 'lingHunFuYu', 'xueZhiBeiMing'];
function mana_parent(event) { return event && (typeof event.getParent === 'function' ? event.getParent() : event.parent); }
function mana_attack(card) {
    const suit = get.xiBie(card), name = mana_attackNames[suit];
    return name ? { name, xiBie: suit === 'guang' ? 'an' : suit, mingGe: get.mingGe(card), duYou: get.duYou(card), isCard: true } : null;
}
function mana_basic(card) {
    if (!card) return false;
    const name = get.name(card);
    return name === 'shengDun' || name === 'zhongDu' || !!lib.skill[name + '_xiaoGuo']?.tag?.jiChuXiaoGuo || !!lib.skill['_' + name]?.tag?.jiChuXiaoGuo;
}
function mana_isResponse(event) {
    const seen = new Set();
    for (let current = event; current && !seen.has(current); current = mana_parent(current)) {
        seen.add(current);
        if (current.yingZhan === true || current.name === 'yingZhan') return true;
        if (current.name === 'useCard' || current.name === 'useSkill' || current.name === 'phase') return false;
    }
    return false;
}
// 通过技能祖先识别来源；纯牌的常规结算并不自动变成技能效果。
function mana_skillEffect(event, player) {
    const seen = new Set();
    for (let current = event; current && !seen.has(current); current = mana_parent(current)) {
        seen.add(current);
        if (current.bnzzFzManaManagement === player.playerid) return false;
        const id = current.skill || (lib.skill[current.name] ? current.name : '');
        if (id) {
            if (id.startsWith(mana_form) && current.player === player) return false;
            if (id === 'bnzz_fz_chaoXianNingZhi' && current.player === player) return false;
            const info = lib.skill[id];
            if (info?.tag?.jiChuXiaoGuo || !id.startsWith('_')) return true;
        }
        if (current.name === 'phase' || current.name === 'xingDong') return false;
    }
    return false;
}
function mana_outgoingSkill(event, player) {
    const seen = new Set();
    for (let current = event; current && !seen.has(current); current = mana_parent(current)) {
        seen.add(current);
        if (current.bnzzFzManaManagement === player.playerid) return false;
        const id = current.skill || (lib.skill[current.name] ? current.name : '');
        if (id && !id.startsWith('_')) {
            return current.player === player && !id.startsWith(mana_form) && id !== 'bnzz_fz_chaoXianNingZhi';
        }
        if (current.name === 'phase' || current.name === 'xingDong') return false;
    }
    return false;
}
function mana_installProtection(player) {
    if (mana_protected.has(player)) return;
    const saved = new Map();
    // 此处只装在本玩家实例上；离开形态时还原，不改核心类或其他玩家。
    for (const name of ['addMark', 'removeMark', 'addSkill', 'removeSkill', 'addAdditionalSkill', 'removeAdditionalSkill', 'disableSkill', 'enableSkill', 'addSkillBlocker', 'removeSkillBlocker']) {
        if (typeof player[name] !== 'function') continue;
        const own = Object.prototype.hasOwnProperty.call(player, name), original = player[name];
        const wrapper = function (...args) {
            if (mana_protected.has(this) && mana_skillEffect(_status.event, this)) return this;
            return original.apply(this, args);
        };
        saved.set(name, { own, original, wrapper });
        player[name] = wrapper;
    }
    mana_protected.set(player, saved);
}
function mana_restoreProtection(player) {
    const saved = mana_protected.get(player);
    if (!saved) return;
    mana_protected.delete(player);
    for (const [name, item] of saved) if (player[name] === item.wrapper) {
        if (item.own) player[name] = item.original;
        else delete player[name];
    }
}
function mana_scrollReady(player, technique) {
    if (player.hasSkill(mana_form) || !player.canBiShaShuiJing() || player.storage.bnzz_fz_scrollTurn === game.phaseNumber) return false;
    const info = lib.skill[technique];
    if (!info) return false;
    if (typeof info.usable === 'number' && get.skillCount(technique, player) >= info.usable) return false;
    return player.countCards('h', card => card.hasDuYou(technique) && lib.filter.cardDiscardable(card, player, 'bnzz_fz_shiKongJuanTu')) >= 2;
}
function mana_recordScroll(player, technique) {
    player.storage.bnzz_fz_scrollTurn = game.phaseNumber;
    const info = lib.skill[technique];
    if (info?.usable !== undefined) {
        if (info.trigger) {
            player.addSkill('counttrigger');
            player.storage.counttrigger ||= {};
            player.storage.counttrigger[technique] = (player.storage.counttrigger[technique] || 0) + 1;
        } else {
            const stats = player.getStat('skill');
            stats[technique] = (stats[technique] || 0) + 1;
        }
    }
}
function mana_spellTarget(technique, player, target) {
    if (technique.endsWith('ZhiFengYin')) return target.side !== player.side && lib.filter.targetEnabled({ name: technique }, player, target);
    if (technique === 'weiLiCiFu' || technique === 'xunJieCiFu') return target !== player && target.side === player.side && lib.filter.targetEnabled({ name: technique }, player, target);
    if (technique === 'tianShiZhiQiang') return lib.filter.targetEnabled({ name: 'shengDun' }, player, target);
    return true;
}
async function mana_spell(event, player, technique) {
    const pair = event.cards || [], targets = event.targets || (event.target ? [event.target] : []);
    if (pair.length !== 2 || !targets.length || !player.canBiShaShuiJing()) return;
    await player.removeBiShaShuiJing();
    mana_recordScroll(player, technique);
    await player.discard(pair).set('showCards', true);
    const carrier = pair[0], target = targets[0];
    if (technique.endsWith('ZhiFengYin')) {
        await target.addFengYin(technique + '_xiaoGuo', [carrier], player); return;
    }
    if (technique === 'tianShiZhiQiang') {
        await target.addJiChuXiaoGuo('_shengDun', [carrier], player); return;
    }
    if (technique === 'weiLiCiFu' || technique === 'xunJieCiFu') {
        target.addSkill(technique + '_xiaoGuo');
        await target.addJiChuXiaoGuo(technique + '_xiaoGuo', [carrier], player); return;
    }
    if (technique === 'zhiLiaoShu') { await target.addZhiLiao(2); return; }
    if (technique === 'zhiYuZhiGuang') { for (const receiver of targets) await receiver.addZhiLiao(1); return; }
    if (technique === 'shanGuangXianJing') { await target.faShuDamage(2, player, 'nocard'); return; }
    if (technique === 'lingHunZhenBao') {
        await target.faShuDamage(3 + (target.countCards('h') < 3 && target.getHandcardLimit() > 5 ? 2 : 0), player, 'nocard'); return;
    }
    if (technique === 'lingHunFuYu') { await target.addNengLiang('baoShi', 2); return; }
    if (technique === 'xueZhiBeiMing') {
        // 原独有技的X在效果公式中取0～2；不是新增的0点发动费用。
        const scores={};
        for(const amount of [1,2,3])scores[String(amount)]=player.hp>amount?get.damageEffect2(target,player,amount)-amount*0.65:-10;
        const control = await player.chooseControl(['1', '2', '3']).set('prompt', '血之悲鸣：选择双方各承受的法术伤害')
            .set('bnzzFzBloodScreamScores',scores).set('ai',function(){const values=_status.event.bnzzFzBloodScreamScores;return ['1','2','3'].reduce((best,item)=>values[item]>values[best]?item:best,'1');}).forResultControl();
        const num = Number(control);
        await target.faShuDamage(num, player, 'nocard');
        await player.faShuDamage(num, player, 'nocard'); return;
    }
    const element = { yunShi: 'di', bingDong: 'shui', huoQou: 'huo', fengRen: 'feng', leiJi: 'lei' }[technique];
    let extra = 0;
    if (element && player.countCards('h', card => get.xiBie(card) === element && lib.filter.cardDiscardable(card, player, 'bnzz_fz_shiKongJuanTu'))) {
        const paid = await player.chooseToDiscard('h', 1, '可以额外弃1张' + get.translation(element) + '系牌【展示】，本次伤害+1', function (card) {
            return get.xiBie(card) === _status.event.bnzzFzElement;
        }).set('bnzzFzElement', element).set('showCards', true).forResult();
        if (paid.bool) extra = 1;
    }
    await target.faShuDamage((technique === 'huoQou' ? 2 : 1) + extra, player, 'nocard');
    if (technique === 'yunShi') player.addFaShu(1);
    if (technique === 'fengRen') player.addGongJi(1);
    if (technique === 'leiJi') await player.changeZhanJi('baoShi', 1);
    if (technique === 'bingDong') {
        const selected = await player.chooseTarget(true, '冰冻：1名角色+1【治疗】').set('ai', target => get.zhiLiaoEffect2(target, _status.event.player, 1)).forResult();
        if (selected.bool) await selected.targets[0].addZhiLiao(1);
    }
}

Object.assign(skills, {
    bnzz_fz_yuanChuShuShi: {
        audio: false, enable: ['gongJi', 'gongJiOrFaShu', 'yingZhan'], type: 'gongJi', position: 'h', selectCard: 1,
        filter(event, player) { return !player.hasSkill(mana_form) && player.countCards('h', card => get.type(card) === 'faShu' && !!mana_attack(card)) > 0; },
        filterCard(card) { return get.type(card) === 'faShu' && !!lib.skill.bnzz_fz_shiKongJuanTu.attackCard(card); },
        viewAs(cards) { return cards.length ? lib.skill.bnzz_fz_shiKongJuanTu.attackCard(cards[0]) : { name: 'shuiLianZhan' }; },
        check(card) { return 7 - get.value(card); },
        ai: { order: 4, respondSha: true },
    },
    bnzz_fz_diCengFuXie: {
        audio: false, usable: 1, trigger: { player: 'gongJiShi' },
        filter(event, player) { return !player.hasSkill(mana_form) && event.skill === 'bnzz_fz_yuanChuShuShi'; },
        async cost(event, trigger, player) {
            const options = ['目标角色+1治疗'];
            if (game.hasPlayer(p => p !== player && p.side === player.side && p.countCards('h') > 0)) options.unshift('队友交牌');
            const values={'目标角色+1治疗':Math.max(0,...game.players.filter(target=>target.isIn()).map(target=>get.zhiLiaoEffect2(target,player,1)))};
            if(options.includes('队友交牌'))values['队友交牌']=_status.currentPhase===player&&player.canGongJi()?2.3:0.9;
            const controls=options.concat('取消');
            const choice = await player.chooseControl(controls).set('prompt', '底层复写：选择分支')
                .set('bnzzFzBranchValues',values).set('bnzzFzBranchOptions',options)
                .set('ai',function(){const scores=_status.event.bnzzFzBranchValues,choices=_status.event.bnzzFzBranchOptions;let best='取消',score=0;for(const item of choices){if((scores[item]||0)>score){best=item;score=scores[item]||0;}}return best;}).forResultControl();
            if (choice === '取消') { event.result = { bool: false }; return; }
            const result = await player.chooseTarget('底层复写：选择目标', function (card, player, target) {
                return _status.event.bnzzFzBranch !== '队友交牌' || (target !== player && target.side === player.side && target.countCards('h') > 0);
            }).set('bnzzFzBranch', choice).set('ai', function(target){
                const player=_status.event.player;
                if(_status.event.bnzzFzBranch==='队友交牌'){
                    const cards=target.getCards('h');
                    if(!cards.length)return 0;
                    return 1+Math.max(...cards.map(card=>get.value(card,player)))*0.15+(_status.currentPhase===player?1:0);
                }
                return get.zhiLiaoEffect2(target,player,1);
            }).forResult();
            event.result = { bool: result.bool, targets: result.targets, cost_data: choice };
        },
        async content(event, trigger, player) {
            const target = event.targets?.[0]; if (!target) return;
            if (event.cost_data === '队友交牌') {
                const result = await target.chooseCard('h', 1, true, '底层复写：交给玛娜1张手牌').set('ai', card => 7 - get.value(card)).forResult();
                if (result.bool) await target.give(result.cards, player);
                if (_status.currentPhase === player) player.addGongJi(1);
            } else await target.addZhiLiao(1);
        },
    },
    bnzz_fz_zaiShengZhiXue: {
        audio: false, trigger: { player: 'phaseEnd' },
        filter(event, player) { return !player.hasSkill(mana_form) && game.hasPlayer(p => p !== player && p.side === player.side); },
        async cost(event, trigger, player) {
            const scores={};
            for(let amount=1;amount<=Math.min(3,player.hp-1);amount++){
                const rooms=game.players.filter(target=>target!==player&&target.side===player.side&&target.isIn())
                    .map(target=>Math.max(0,target.getZhiLiaoLimit()-target.countZhiLiao())).sort((a,b)=>b-a);
                const healing=Math.min(amount,rooms[0]||0)+Math.min(amount,rooms[1]||0);
                scores[String(amount)]=healing*0.9-amount*1.15;
            }
            const choice = await player.chooseControl(['1', '2', '3', '取消']).set('prompt', '再生之血：选择自身法术伤害，分配等量治疗给1～2名队友')
                .set('bnzzFzHealCostScores',scores).set('ai',function(){const values=_status.event.bnzzFzHealCostScores;let best='取消',score=0;for(const amount of ['1','2','3'])if((values[amount]||0)>score){best=amount;score=values[amount]||0;}return best;}).forResultControl();
            if (choice === '取消') { event.result = { bool: false }; return; }
            const num = Number(choice);
            const result = await player.chooseTarget([1, Math.min(2, num)], '再生之血：选择治疗接收者', (card, player, target) => target !== player && target.side === player.side)
                .set('ai', target => get.zhiLiaoEffect2(target, _status.event.player, 1)).forResult();
            event.result = { bool: result.bool, targets: result.targets, cost_data: num };
        },
        async content(event, trigger, player) {
            const num = event.cost_data, targets = event.targets || [];
            if (!targets.length || num < 1 || num > 3) return;
            await player.faShuDamage(num, player, 'nocard');
            if (targets.length === 1) { await targets[0].addZhiLiao(num); return; }
            const options = Array.from({ length: num - 1 }, (_, i) => String(i + 1));
            const splitScores={};
            for(const value of options.map(Number))splitScores[String(value)]=get.zhiLiaoEffect2(targets[0],player,value)+get.zhiLiaoEffect2(targets[1],player,num-value);
            const first = options.length === 1 ? 1 : Number(await player.chooseControl(options).set('prompt', '给' + get.translation(targets[0]) + '分配多少治疗？其余分配给另一名目标')
                .set('bnzzFzHealSplitScores',splitScores).set('bnzzFzHealSplitOptions',options)
                .set('ai',function(){const scores=_status.event.bnzzFzHealSplitScores,choices=_status.event.bnzzFzHealSplitOptions;return choices.reduce((best,item)=>(scores[item]||0)>(scores[best]||0)?item:best,choices[0]);}).forResultControl());
            await targets[0].addZhiLiao(first); await targets[1].addZhiLiao(num - first);
        },
    },
    bnzz_fz_chaoXianNingZhi: {
        audio: false, trigger: { player: 'changeShiQiEnd' },
        filter(event, player) { return !player.hasSkill(mana_form) && event.side === player.side && event.num < 0 && event.baoPai === true && player.canBiShaShuiJing(); },
        check(event, player) { return player.countCards('h') >= player.getHandcardLimit(); },
        async content(event, trigger, player) {
            await player.removeBiShaShuiJing();
            event.bnzzFzManaManagement = player.playerid;
            player.storage.bnzz_fz_manaSkip = true;
            player.addSkill(mana_form);
            await player.hengZhi();
        },
        ai: { shuiJing: true },
    },
    bnzz_fz_ningZhiXingTai: {
        audio: false, charlotte: true, mark: true, markimage: bnzzFzMarkImage('ningZhiXingTai'),
        intro: { content: '凝滞：不受技能效果影响；不能被主动攻击或基础效果指定，基础效果暂停。跳过下个行动阶段后，于该回合结束【重置】、弃至4张并令全体我方角色+1治疗。' },
        init(player, skill) { player.addSkillBlocker(skill); mana_installProtection(player); },
        onremove(player, skill) { mana_restoreProtection(player); player.removeSkillBlocker(skill); delete player.storage.bnzz_fz_manaSkip; delete player.storage.bnzz_fz_manaSkippedTurn; },
        skillBlocker(skill) {
            if (skill.startsWith(mana_form) || lib.skill[skill]?.charlotte) return false;
            if (lib.skill[skill]?.tag?.jiChuXiaoGuo) return true;
            return !skill.startsWith('_') && (!!lib.skill[skill]?.trigger || !!lib.skill[skill]?.enable || !!lib.skill[skill]?.mod);
        },
        hookTrigger: {
            block(event, player, name, skill) {
                if (skill.startsWith(mana_form)) return false;
                if (lib.skill[skill]?.tag?.jiChuXiaoGuo) return true;
                return !skill.startsWith('_') && !lib.skill[skill]?.charlotte;
            },
        },
        mod: {
            targetEnabled(card, player, target) {
                if (mana_basic(card)) return false;
                if (get.type(card) === 'gongJi' && !mana_isResponse(_status.event)) return false;
            },
            maxHandcardWuShi() { return game.handcardLimit; },
            maxZhiLiao() { return game.zhiLiaoMax; },
            maxNengLiang() { return game.nengLiangMax; },
        },
        group: ['bnzz_fz_ningZhiXingTai_skip', 'bnzz_fz_ningZhiXingTai_exit', 'bnzz_fz_ningZhiXingTai_cancelAttack', 'bnzz_fz_ningZhiXingTai_guard', 'bnzz_fz_ningZhiXingTai_targets', 'bnzz_fz_ningZhiXingTai_outgoing'],
    },
    bnzz_fz_ningZhiXingTai_skip: {
        audio: false, charlotte: true, forced: true, firstDo: true, priority: 10000,
        trigger: { player: 'xingDongBefore' },
        filter(event, player) { return player.storage.bnzz_fz_manaSkip === true; },
        async content(event, trigger, player) {
            player.storage.bnzz_fz_manaSkip = false;
            player.storage.bnzz_fz_manaSkippedTurn = game.phaseNumber;
            trigger.cancel();
        },
    },
    bnzz_fz_ningZhiXingTai_exit: {
        audio: false, charlotte: true, forced: true, priority: 10000,
        trigger: { player: 'phaseEnd' },
        filter(event, player) { return player.storage.bnzz_fz_manaSkip === false && player.storage.bnzz_fz_manaSkippedTurn === game.phaseNumber; },
        async content(event, trigger, player) {
            event.bnzzFzManaManagement = player.playerid;
            player.removeSkill(mana_form);
            await player.chongZhi();
            const num = player.countCards('h') - 4;
            if (num > 0 && player.countCards('h', card => lib.filter.cardDiscardable(card, player, 'bnzz_fz_ningZhiXingTai_exit')) >= num) {
                await player.chooseToDiscard('h', num, true, '超限凝滞：弃至4张手牌', card => get.position(card) === 'h');
            }
            for (const target of game.filterPlayer(p => p.side === player.side)) await target.addZhiLiao(1);
        },
    },
    bnzz_fz_ningZhiXingTai_cancelAttack: {
        audio: false, charlotte: true, forced: true, firstDo: true, priority: 10000,
        trigger: { target: 'shouDaoGongJiBefore' },
        async content(event, trigger) { trigger.cancel(); },
    },
    bnzz_fz_ningZhiXingTai_guard: {
        audio: false, charlotte: true, forced: true, popup: false, firstDo: true, priority: 10000,
        trigger: { player: ['damageBefore', 'drawBefore', 'gainBefore', 'loseBefore', 'discardBefore', 'chooseToDiscardBefore', 'tiaoZheng_chooseToDiscardBefore', 'addToExpansionBefore', 'addGaiPaiBefore', 'addJiChuXiaoGuoBefore', 'changeZhiLiaoBefore', 'changeZhiShiWuBefore', 'changeNengLiangBefore', 'hengZhiBefore', 'chongZhiBefore', 'linkBefore', 'turnOverBefore', 'changeHpBefore', 'changeMaxHpBefore'] },
        filter(event, player) { return event.name === 'addJiChuXiaoGuo' || !!event.jiChuXiaoGuo || mana_skillEffect(event, player); },
        async content(event, trigger) {
            trigger.result = trigger.name === 'draw' ? [] : { bool: false, cards: [], targets: [], links: [] };
            trigger.cancel();
        },
    },
    bnzz_fz_ningZhiXingTai_targets: {
        audio: false, charlotte: true, forced: true, popup: false, firstDo: true, priority: 10000,
        trigger: { global: ['useSkillBefore', 'useCardBefore', 'discardPlayerCardBefore', 'gainPlayerCardBefore', 'loseAsyncBefore'] },
        filter(event, player) {
            if (event.name === 'useCard' && get.type(event.card) === 'gongJi' && !event.yingZhan) return event.targets?.includes(player);
            if (event.name === 'useCard' && mana_basic(event.card)) return event.targets?.includes(player);
            if (!mana_skillEffect(event, player)) return false;
            return event.target === player || event.targets?.includes(player) || event.gain_list?.some(row => row[0] === player) || event.lose_list?.some(row => row[0] === player);
        },
        async content(event, trigger, player) {
            if (trigger.gain_list) trigger.gain_list = trigger.gain_list.filter(row => row[0] !== player);
            if (trigger.lose_list) trigger.lose_list = trigger.lose_list.filter(row => row[0] !== player);
            if (trigger.targets) trigger.targets = trigger.targets.filter(target => target !== player);
            if (trigger.target === player) trigger.target = undefined;
            if ((!trigger.targets || !trigger.targets.length) && !trigger.gain_list?.length && !trigger.lose_list?.length) {
                trigger.result = { bool: false, cards: [], targets: [] }; trigger.cancel();
            }
        },
    },
    bnzz_fz_ningZhiXingTai_outgoing: {
        audio: false, charlotte: true, forced: true, popup: false, firstDo: true, priority: 10000,
        trigger: { global: ['damageBefore', 'drawBefore', 'gainBefore', 'loseBefore', 'discardBefore', 'chooseToDiscardBefore', 'changeZhiLiaoBefore', 'changeZhiShiWuBefore', 'changeNengLiangBefore', 'changeShiQiBefore', 'changeZhanJiBefore', 'addJiChuXiaoGuoBefore', 'addGaiPaiBefore', 'addToExpansionBefore', 'useCardBefore', 'hengZhiBefore', 'chongZhiBefore'] },
        filter(event, player) { return mana_outgoingSkill(event, player); },
        async content(event, trigger) {
            // 例如再生之血的自伤使玛娜进入凝滞后，未结算的队友治疗也暂停。
            trigger.result = trigger.name === 'draw' ? [] : { bool: false, cards: [], targets: [], links: [] };
            trigger.cancel();
        },
    },
    bnzz_fz_shiKongJuanTu: {
        audio: false, group: mana_scrollChildren,
        // 在线选择回调只通过已注册技能取helper，不捕获模块工厂或循环变量。
        attackCard: mana_attack,
        spellTarget: mana_spellTarget,
        currentTechnique(event) {
            return lib.skill[event?.skill]?.bnzzFzTechnique || event?.bnzzFzScrollTechnique || '';
        },
        intro: { content: '每回合限一次。弃2张同记独有技的牌并支付1水晶，选择其一适配项；第1张作为攻击或基础效果载体。' },
    },
    bnzz_fz_shiKongJuanTu_attack: {
        audio: false, forced: true, popup: false, trigger: { player: 'gongJiShi' },
        filter(event) { return mana_attackTechniques.includes(event.customArgs?.bnzz_fz_scrollTechnique); },
        async content(event, trigger, player) {
            const id = trigger.customArgs.bnzz_fz_scrollTechnique;
            if (id === 'lieFengJi' && trigger.target?.hasJiChuXiaoGuo('_shengDun')) { trigger.wuFaShengDun(); trigger.wuFaYingZhan(); }
            if (id === 'jiFengJi' && trigger.yingZhan !== true) player.addGongJi(1);
            if (id === 'xueXingPaoXiao' && trigger.yingZhan !== true && trigger.target?.countZhiLiao() === 2) trigger.qiangZhiMingZhong();
            if (id === 'jingZhunSheJi') { trigger.qiangZhiMingZhong(); trigger.changeDamageNum(-1); }
        },
    },
    bnzz_fz_shiKongJuanTu_hit: {
        audio: false, forced: true, popup: false, priority: 0.5, trigger: { source: 'gongJiMingZhong' },
        filter(event) { return event.yingZhan !== true && event.customArgs?.bnzz_fz_scrollTechnique === 'xueYingKuangDao'; },
        async content(event, trigger) {
            const count = trigger.target.countCards('h');
            if (count === 2) trigger.changeDamageNum(2);
            else if (count === 3) trigger.changeDamageNum(1);
        },
    },
});

const mana_labels = {
    lieFengJi: '烈风技', jiFengJi: '疾风技', xueYingKuangDao: '血影狂刀', xueXingPaoXiao: '血腥咆哮', jingZhunSheJi: '精准射击',
    zhiLiaoShu: '治疗术', zhiYuZhiGuang: '治愈之光', diZhiFengYin: '地之封印', shuiZhiFengYin: '水之封印', huoZhiFengYin: '火之封印', fengZhiFengYin: '风之封印', leiZhiFengYin: '雷之封印',
    tianShiZhiQiang: '天使之墙', shanGuangXianJing: '闪光陷阱', yunShi: '陨石', bingDong: '冰冻', huoQou: '火球', fengRen: '风刃', leiJi: '雷击',
    weiLiCiFu: '威力赐福', xunJieCiFu: '迅捷赐福', lingHunZhenBao: '灵魂震爆', lingHunFuYu: '灵魂赋予', xueZhiBeiMing: '血之悲鸣',
};
// 采用固定子技能注册，避免将依赖闭包的临时backup函数传给联机客机。
for (const technique of mana_attackTechniques) {
    const id = 'bnzz_fz_shiKongJuanTu_' + technique;
    mana_scrollChildren.push(id);
    skills[id] = {
        audio: false, type: 'gongJi', enable: ['gongJi', 'gongJiOrFaShu', 'yingZhan'],
        sourceSkill: 'bnzz_fz_shiKongJuanTu', bnzzFzTechnique: technique, position: 'h', selectCard: 2, complexCard: true,
        discard: false, lose: false,
        filter(event, player) {
            if (!mana_scrollReady(player, technique)) return false;
            if (event.name === 'yingZhan' && ['jiFengJi', 'xueYingKuangDao', 'xueXingPaoXiao'].includes(technique)) return false;
            return true;
        },
        filterCard(card, player) {
            const helper = lib.skill.bnzz_fz_shiKongJuanTu;
            const technique = helper.currentTechnique(_status.event);
            return !!technique && card.hasDuYou(technique) && !!helper.attackCard(card) && lib.filter.cardDiscardable(card, player, 'bnzz_fz_shiKongJuanTu');
        },
        viewAs(cards) { return cards.length ? lib.skill.bnzz_fz_shiKongJuanTu.attackCard(cards[0]) : { name: 'shuiLianZhan' }; },
        filterTarget(card, player, target) {
            const choice = _status.event;
            const technique = lib.skill.bnzz_fz_shiKongJuanTu.currentTechnique(choice);
            if (!technique) return false;
            if (choice._backup?.filterTarget && !choice._backup.filterTarget(card, player, target)) return false;
            if (!lib.filter.targetEnabled(card, player, target)) return false;
            return technique !== 'lieFengJi' || target.hasJiChuXiaoGuo('_shengDun');
        },
        async precontent(event, trigger, player) {
            const pair = event.result.cards.slice();
            if (pair.length !== 2 || !player.canBiShaShuiJing()) { event.result.bool = false; return; }
            await player.removeBiShaShuiJing();
            mana_recordScroll(player, technique);
            await player.discard(pair).set('showCards', true);
            // 两张先支付弃牌费用；第1张实体从弃牌堆进入正常攻击用牌流程。
            const carrier = pair[0];
            event.result.cards = [carrier];
            event.result.card = mana_attack(carrier);
            event.result._apply_args = { customArgs: { bnzz_fz_scrollTechnique: technique } };
        },
        check(card) { return 7 - get.value(card); },
        ai: { order: 4, shuiJing: true },
    };
    translate[id] = '卷图·' + mana_labels[technique];
    translate[id + '_info'] = '【水晶】（本回合未发动【时空卷图】，弃2张同记【' + mana_labels[technique] + '】的手牌【展示】）以第1张为攻击牌，在原独有技的合法攻击／应战时点发动【' + mana_labels[technique] + '】；与其他卷图分支共用次数。';
}
for (const technique of mana_spellTechniques) {
    const id = 'bnzz_fz_shiKongJuanTu_' + technique;
    mana_scrollChildren.push(id);
    skills[id] = {
        audio: false, type: 'faShu', enable: 'faShu', sourceSkill: 'bnzz_fz_shiKongJuanTu', bnzzFzTechnique: technique,
        position: 'h', selectCard: 2, complexCard: true, discard: false, lose: false,
        multitarget: true, multiline: true,
        filter(event, player) { return mana_scrollReady(player, technique) && game.hasPlayer(target => mana_spellTarget(technique, player, target)); },
        filterCard(card, player) {
            const technique = lib.skill.bnzz_fz_shiKongJuanTu.currentTechnique(_status.event);
            return !!technique && card.hasDuYou(technique) && lib.filter.cardDiscardable(card, player, 'bnzz_fz_shiKongJuanTu');
        },
        selectTarget: technique === 'zhiYuZhiGuang' ? [1, 3] : 1,
        filterTarget(card, player, target) {
            const helper = lib.skill.bnzz_fz_shiKongJuanTu;
            const technique = helper.currentTechnique(_status.event);
            return !!technique && helper.spellTarget(technique, player, target);
        },
        async content(event, trigger, player) { await mana_spell(event, player, technique); },
        check(card) { return 7 - get.value(card); },
        ai: {
            order: 5, shuiJing: true,
            result: {
                target(player, target) {
                    const technique = lib.skill.bnzz_fz_shiKongJuanTu.currentTechnique(_status.event);
                    if (!technique) return 0;
                    if (['zhiLiaoShu', 'zhiYuZhiGuang', 'tianShiZhiQiang', 'weiLiCiFu', 'xunJieCiFu', 'lingHunFuYu'].includes(technique)) return 1;
                    return get.damageEffect(target, technique === 'lingHunZhenBao' ? 3 : 2);
                },
            },
        },
    };
    translate[id] = '卷图·' + mana_labels[technique];
    translate[id + '_info'] = '【水晶】（本回合未发动【时空卷图】，弃2张同记【' + mana_labels[technique] + '】的手牌【展示】）发动【' + mana_labels[technique] + '】，无视其指示物费用和形态要求；保留额外弃牌、目标及次数限制。若为基础效果，以第1张实体放置。';
}
Object.assign(translate, {
    bnzz_fz_yuanChuJingLing: '原初精灵', bnzz_fz_yuanChuJingLing_name: '玛娜',
    bnzz_fz_yuanChuShuShi: '被动【原初术式】', bnzz_fz_yuanChuShuShi_info: "<!--diy-skill-description-->手牌中的法术牌可以作为同系攻击牌使用，光系视为暗系。",
    bnzz_fz_diCengFuXie: '响应【底层复写】【回合限定】', bnzz_fz_diCengFuXie_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（以【原初术式】转换牌并发动攻击时①）</span>选择一项：<br>·目标队友交给你1张手牌；<span style=\"color:#E6B85C\">（在你的回合内）</span>+1【攻击行动】。<br>·目标角色+1【治疗】。",
    bnzz_fz_zaiShengZhiXue: '响应【再生之血】', bnzz_fz_zaiShengZhiXue_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（你的回合结束时，对自己造成1～3点法术伤害③）</span>将等量【治疗】分配给1～2名队友。",
    bnzz_fz_chaoXianNingZhi: '响应【超限凝滞】', bnzz_fz_chaoXianNingZhi_info: "<!--diy-skill-description--><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（你因手牌超过上限弃牌导致我方士气下降时）</span>【横置】进入<span style=\"color:#8C6AA6\">【凝滞形态】</span>。<br><span style=\"color:#E6B85C\">（此形态下）</span>不受其他角色的技能和基础效果影响，你面前的基础效果及自身常规技能暂停；不能成为主动攻击的目标，<span style=\"color:#E6B85C\">（受到应战攻击时①）</span>取消该攻击。<br>跳过你的下个行动阶段；<span style=\"color:#E6B85C\">（该回合结束时）</span>【重置】，弃至4张手牌，我方所有角色各+1【治疗】。",
    bnzz_fz_ningZhiXingTai: '【凝滞形态】', bnzz_fz_ningZhiXingTai_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（此形态下）</span>不受其他角色的技能和基础效果影响，你面前的基础效果及自身常规技能暂停；不能成为主动攻击的目标，<span style=\"color:#E6B85C\">（受到应战攻击时①）</span>取消该攻击。形态解除及必要的资源清理仍会结算。",
    bnzz_fz_shiKongJuanTu: '响应【时空卷图】【回合限定】', bnzz_fz_shiKongJuanTu_info: "<!--diy-skill-description--><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（弃2张记述同一独有技的手牌【展示】）</span>选择两张牌共同记述的1项独有技，在其合法时机发动。无视额外指示物、对应费用及形态要求，保留星石费用、额外弃牌、目标及次数限制。基础效果以其中1张实体牌放置，攻击以其中1张为攻击牌。",
    bnzz_fz_shiKongJuanTu_attack: '时空卷图', bnzz_fz_shiKongJuanTu_hit: '时空卷图',
});
characters.bnzz_fz_yuanChuJingLing = ['bnzz_fz_yuanChuJingLing_name', 'shengGroup', 4.5,
    ['bnzz_fz_yuanChuShuShi', 'bnzz_fz_diCengFuXie', 'bnzz_fz_zaiShengZhiXue', 'bnzz_fz_chaoXianNingZhi', 'bnzz_fz_shiKongJuanTu'], []];


// 摇光使者·尤娜·米拉。摇光以本体特殊手牌 s 承载，不计入普通手牌数量。
function youna_cards(p){return p.getCards('s',c=>c.hasGaintag('bnzz_fz_yaoGuang'));}
function youna_limit(p){return p.zhiLiao>2?4:5;}
function youna_refresh(p){if(youna_cards(p).length)p.markSkill('bnzz_fz_yaoGuang');else p.unmarkSkill('bnzz_fz_yaoGuang');p.update();}
async function youna_cap(p){
    if(p._bnzzFzYaoGuangCapping)return;
    p._bnzzFzYaoGuangCapping=true;
    try{
        while(p.isIn()&&youna_cards(p).length>youna_limit(p)){
            const list=youna_cards(p),n=list.length-youna_limit(p);
            const result=await p.chooseButton(['摇光超过上限：选择弃置'+n+'张',list],n,true).set('ai',b=>6-get.value(b.link)).forResult();
            const chosen=(result.links||[]).filter(c=>youna_cards(p).includes(c));
            if(chosen.length!==n)break;
            await p.discard(chosen,'bnzz_fz_yaoGuang').set('showCards',true);
        }
    }finally{delete p._bnzzFzYaoGuangCapping;youna_refresh(p);}
}
async function youna_place(p,list){
    if(!list.length)return;
    await p.showCards(list,'展示【摇光】');
    const held=list.filter(c=>p.getCards('h').includes(c));if(!held.length)return;
    const gainsWall=!youna_cards(p).length;
    await p.loseToSpecial(held,'bnzz_fz_yaoGuang',p);
    if(gainsWall&&youna_cards(p).length)game.trySkillAudio('bnzz_fz_hunYuZhiBi',p);
    youna_refresh(p);await youna_cap(p);
}
Object.assign(skills,{
    bnzz_fz_hunYuZhiBi:{
        audio:false,
        init(p){
            game.broadcastAll(function(player){
                if(player._bnzzFzYaoGuangMethods)return;
                const previous={can:player.canXingDong,discard:player.chooseToDiscard,
                    ownCan:Object.prototype.hasOwnProperty.call(player,'canXingDong'),ownDiscard:Object.prototype.hasOwnProperty.call(player,'chooseToDiscard')};
                previous.canWrapper=function(type){
                    const old=this._bnzzFzYaoGuangMethods;
                    if(old.can.call(this,type))return true;
                    if(!this.hasSkill('bnzz_fz_hunYuZhiBi'))return false;
                    return this.getCards('s',function(c){return c.hasGaintag('bnzz_fz_yaoGuang');})
                        .some(c=>(!type||get.type(c)===type)&&this.hasUseTarget(c));
                };
                previous.discardWrapper=function(){
                    const next=this._bnzzFzYaoGuangMethods.discard.apply(this,arguments);
                    if(this.hasSkill('bnzz_fz_hunYuZhiBi'))lib.skill.bnzz_fz_hunYuZhiBi.prepareDiscard(next);
                    return next;
                };
                player._bnzzFzYaoGuangMethods=previous;player.canXingDong=previous.canWrapper;player.chooseToDiscard=previous.discardWrapper;
            },p);
        },
        onremove(p){
            game.broadcastAll(function(player){
                const old=player._bnzzFzYaoGuangMethods;if(!old)return;
                if(player.canXingDong===old.canWrapper){if(old.ownCan)player.canXingDong=old.can;else delete player.canXingDong;}
                if(player.chooseToDiscard===old.discardWrapper){if(old.ownDiscard)player.chooseToDiscard=old.discard;else delete player.chooseToDiscard;}
                delete player._bnzzFzYaoGuangMethods;
            },p);
        },
        prepareDiscard(next){
            const position=next.position||'h';if(!position.includes('h'))return;
            const info=lib.skill.bnzz_fz_hunYuZhiBi;
            if(next.filterCard!==info.filterDiscard){
                next.bnzzFzYaoGuangDiscardFilter=next.filterCard;
                if(!next.bnzzFzYaoGuangDiscardPosition||position!=='hs')next.bnzzFzYaoGuangDiscardPosition=position;
            }
            if(!position.includes('s'))next.position=position+'s';
            next.filterCard=info.filterDiscard;
        },
        filterDiscard(card,player,event){
            const current=event||_status.event,originalPosition=current.bnzzFzYaoGuangDiscardPosition||'h';
            if(get.position(card)==='s'&&!originalPosition.includes('s')&&!card.hasGaintag('bnzz_fz_yaoGuang'))return false;
            const filter=current.bnzzFzYaoGuangDiscardFilter;
            return !filter||filter.call(current,card,player,current);
        },
        group:['bnzz_fz_hunYuZhiBi_discard','bnzz_fz_yaoGuang_manage'],
        mod:{
            maxZhiLiao(p,n){return n+youna_cards(p).length;},
            maxHandcard(p,n){if(!youna_cards(p).length&&p.zhiLiao>2)return n-1;},
            maxHandcardWuShi(p,n){const x=youna_cards(p).length;if(x>0)return Math.max(0,game.handcardLimit-1-x-(p.zhiLiao>2?1:0));}
        }
    },
    bnzz_fz_hunYuZhiBi_discard:{
        charlotte:true,forced:true,popup:false,firstDo:true,priority:100,trigger:{player:'chooseToDiscardBefore'},
        async content(e,t){lib.skill.bnzz_fz_hunYuZhiBi.prepareDiscard(t);}
    },
    bnzz_fz_yaoGuang_manage:{
        charlotte:true,forced:true,popup:false,lastDo:true,priority:-100,
        trigger:{player:['changeZhiLiaoAfter','loseAfter','loseAsyncAfter','gainAfter']},
        async content(e,t,p){await youna_cap(p);}
    },
    bnzz_fz_yaoGuangShouHu:{
        audio:false,trigger:{player:'xingDongEnd'},
        filter(e,p){return p.countCards('h')>0&&youna_cards(p).length>0;},
        async cost(e,t,p){
            const count=Math.min(p.countCards('h'),youna_cards(p).length);
            const r=await p.chooseCard('h',[1,count],'摇光守护：选择与摇光等量交换的普通手牌').set('ai',c=>6-get.value(c,_status.event.player)).forResult();
            if(!r.bool){e.result={bool:false};return;}
            const old=await p.chooseButton(['摇光守护：选择换回手牌的'+r.cards.length+'张摇光',youna_cards(p)],r.cards.length,true).set('ai',b=>get.value(b.link)).forResult();
            e.result={bool:!!old.bool&&old.links?.length===r.cards.length,cards:r.cards,cost_data:old.links||[]};
        },
        async content(e,t,p){
            const incoming=e.cards||[],outgoing=e.cost_data||[];
            if(!incoming.length||incoming.length!==outgoing.length||!incoming.every(c=>p.getCards('h').includes(c))||!outgoing.every(c=>youna_cards(p).includes(c)))return;
            await p.showCards(incoming,'摇光守护：展示换入的【摇光】');
            // 先移出旧摇光，避免等量交换期间暂时超过摇光上限。
            await p.lose(outgoing,ui.special).set('type','bnzzFzYaoGuangExchange').set('getlx',false);
            const toStore=incoming.filter(c=>p.getCards('h').includes(c));
            if(toStore.length)await p.loseToSpecial(toStore,'bnzz_fz_yaoGuang',p);
            const toHand=outgoing.filter(c=>get.position(c)==='s'&&!get.owner(c));
            if(toHand.length)await p.gain(toHand,'gain2');
            await youna_cap(p);
            e.bnzzFzYaoGuangGuardComplete=toStore.length===incoming.length&&toHand.length===outgoing.length&&incoming.every(c=>youna_cards(p).includes(c));
        }
    },
    bnzz_fz_lingHunJiaoRong:{
        audio:false,trigger:{player:'phaseBegin'},
        filter(e,p){return p.isHengZhi()||youna_cards(p).filter(c=>lib.filter.cardDiscardable(c,p,'bnzz_fz_lingHunJiaoRong')).length>=2;},
        async cost(e,t,p){
            if(p.isHengZhi()){
                const worth=p.hp>1;
                const r=await p.chooseBool('灵魂交融：对自己造成1点法术伤害并重置？')
                    .set('bnzzFzResetWorth',worth).set('ai',function(){return _status.event.bnzzFzResetWorth===true;}).forResult();
                e.result={bool:!!r.bool,cost_data:{reset:true}};
            }else{
                const r=await p.chooseButton(['灵魂交融：弃置2张摇光，摸1张牌并横置',youna_cards(p)],2)
                    .set('filterButton',function(b){return lib.filter.cardDiscardable(b.link,_status.event.player,'bnzz_fz_lingHunJiaoRong');})
                    .set('ai',b=>6-get.value(b.link)).forResult();
                e.result={bool:!!r.bool&&r.links?.length===2,cost_data:{reset:false,cards:r.links||[]}};
            }
        },
        async content(e,t,p){
            const data=e.cost_data;if(!data)return;
            if(data.reset){if(!p.isHengZhi())return;await p.faShuDamage(1,p,'nocard');await p.chongZhi();return;}
            const list=data.cards||[];
            if(p.isHengZhi()||list.length!==2||!list.every(c=>youna_cards(p).includes(c)&&lib.filter.cardDiscardable(c,p,'bnzz_fz_lingHunJiaoRong')))return;
            await p.discard(list,'bnzz_fz_yaoGuang').set('showCards',true);await p.draw(1);await p.hengZhi();
        }
    },
    bnzz_fz_yaoGuangJiangLin:{
        audio:false,usable:1,trigger:{player:'chengShouShangHaiAfter'},
        filter(e,p){return e.num>0&&p.countCards('h')>0;},
        async cost(e,t,p){e.result=await p.chooseCard('h',1,'摇光降临：将1张手牌作为摇光，+1治疗；圣命格再对1名对手造成1点法术伤害').set('ai',c=>get.mingGe(c)==='sheng'?9-get.value(c):6-get.value(c)).forResult();},
        async content(e,t,p){
            const c=e.cards?.[0];if(!c||!p.getCards('h').includes(c))return;const holy=get.mingGe(c)==='sheng';
            await youna_place(p,[c]);
            await p.addZhiLiao(1);
            if(holy&&game.hasPlayer(q=>q.side!==p.side)){
                const targets=await p.chooseTarget(true,'摇光降临：对1名对手造成1点法术伤害',lib.filter.opponent)
                    .set('ai',function(target){return get.damageEffect2(target,_status.event.player,1);}).forResultTargets();
                if(targets?.[0]?.isIn())await targets[0].faShuDamage(1,p,'nocard');
            }
        }
    },
    bnzz_fz_guangHuiDianRan:{
        audio:false,trigger:{player:'bnzz_fz_yaoGuangShouHuAfter'},
        filter(e,p){return e.bnzzFzYaoGuangGuardComplete===true&&p.canBiShaShuiJing();},
        async cost(e,t,p){
            const options=['自己+2治疗'];
            if(youna_cards(p).length>1&&game.hasPlayer(q=>q!==p&&q.side===p.side))options.push('交出1张摇光并治疗队友');
            options.push('cancel2');
            const selfValue=get.zhiLiaoEffect2(p,p,2);
            const allyValue=Math.max(0,...game.players.filter(q=>q!==p&&q.side===p.side&&q.isIn()).map(q=>get.attitude(p,q)+(q.zhiLiao<q.getZhiLiaoLimit()?1.5:0)));
            const scores={'自己+2治疗':selfValue,'交出1张摇光并治疗队友':youna_cards(p).length>1?allyValue-0.6:0,'cancel2':0};
            const control=await p.chooseControl(options).set('prompt','光辉点燃：支付水晶，选择一项')
                .set('bnzzFzLightScores',scores).set('bnzzFzLightOptions',options)
                .set('ai',function(){const values=_status.event.bnzzFzLightScores,choices=_status.event.bnzzFzLightOptions;let best='cancel2',score=0;for(const item of choices){if((values[item]||0)>score){best=item;score=values[item]||0;}}return best;}).forResultControl();
            if(control==='自己+2治疗'){e.result={bool:true,cost_data:{self:true}};return;}
            if(control!=='交出1张摇光并治疗队友'){e.result={bool:false};return;}
            const chosen=await p.chooseButton(['光辉点燃：交出1张摇光，仍须保留至少1张',youna_cards(p)],1,true).set('ai',b=>6-get.value(b.link)).forResult();
            const targets=await p.chooseTarget(true,'光辉点燃：选择获得摇光与1治疗的其他我方角色',function(c,player,target){return target!==player&&target.side===player.side;})
                .set('ai',function(target){return get.attitude(_status.event.player,target)+(target.zhiLiao<target.getZhiLiaoLimit()?2:0);}).forResultTargets();
            e.result={bool:!!chosen.bool&&!!targets?.length,targets:targets||[],cost_data:{self:false,card:chosen.links?.[0]}};
        },
        async content(e,t,p){
            const data=e.cost_data;if(!data||!p.canBiShaShuiJing())return;
            if(data.self){await p.removeBiShaShuiJing();await p.addZhiLiao(2);return;}
            const target=e.targets?.[0],c=data.card;
            if(!target?.isIn()||target===p||target.side!==p.side||youna_cards(p).length<2||!youna_cards(p).includes(c))return;
            await p.removeBiShaShuiJing();
            if(youna_cards(p).length<2||!youna_cards(p).includes(c))return;
            await target.gain([c],p,'giveAuto');await target.addZhiLiao(1);youna_refresh(p);
        },ai:{shuiJing:true}
    },
    bnzz_fz_rongHunBuQue:{
        audio:false,type:'qiDong',trigger:{player:'qiDong'},
        filter(e,p){return p.canBiShaShuiJing()&&p.zhiLiao>0&&game.hasPlayer(q=>q!==p&&q.side===p.side&&q.zhiLiao<3);},
        async cost(e,t,p){
            const max=Math.min(2,p.zhiLiao);
            const result=await p.chooseTarget([1,max],'融魂补缺：支付水晶，向1～2名其他我方角色分配自己的治疗（各至多3）',function(c,player,target){return target!==player&&target.side===player.side&&target.zhiLiao<3;})
                .set('ai',function(target){return get.attitude(_status.event.player,target)*Math.max(0,3-target.zhiLiao);}).forResult();
            if(!result.bool){e.result={bool:false};return;}
            const targets=result.targets,amounts=[];let remain=p.zhiLiao;
            for(let i=0;i<targets.length;i++){
                const cap=Math.min(3-targets[i].zhiLiao,remain-(targets.length-i-1));
                if(cap<1){e.result={bool:false};return;}
                const values=Array.from({length:cap},(_,j)=>String(j+1));
                const scores={};
                for(const value of values.map(Number))scores[String(value)]=get.zhiLiaoEffect2(targets[i],p,value)-value*(p.zhiLiao<=1?1.1:0.35);
                const choice=await p.chooseControl(values).set('prompt','融魂补缺：分配给'+get.translation(targets[i])+'的治疗数')
                    .set('bnzzFzTransferScores',scores).set('bnzzFzTransferOptions',values)
                    .set('ai',function(){const scores=_status.event.bnzzFzTransferScores,options=_status.event.bnzzFzTransferOptions;return options.reduce((best,item)=>(scores[item]||0)>(scores[best]||0)?item:best,options[0]);}).forResultControl();
                const n=Number(choice);if(!Number.isInteger(n)||n<1||n>cap){e.result={bool:false};return;}
                amounts.push(n);remain-=n;
            }
            e.result={bool:true,targets,cost_data:amounts};
        },
        async content(e,t,p){
            const targets=e.targets||[],amounts=e.cost_data||[],sum=amounts.reduce((a,b)=>a+b,0);
            if(!targets.length||targets.length>2||amounts.length!==targets.length||sum<1||sum>p.zhiLiao||!p.canBiShaShuiJing())return;
            if(!targets.every((q,i)=>q.isIn()&&q!==p&&q.side===p.side&&amounts[i]>=1&&q.zhiLiao+amounts[i]<=3))return;
            await p.removeBiShaShuiJing();
            if(p.zhiLiao<sum)return;
            await p.removeZhiLiao(sum);
            for(let i=0;i<targets.length;i++)if(targets[i].isIn())await targets[i].changeZhiLiao(amounts[i],3,p);
        },ai:{shuiJing:true}
    },
    bnzz_fz_yaoGuangBaoLie:{
        audio:false,type:'faShu',enable:'faShu',position:'s',selectCard:[2,Infinity],discard:false,lose:false,
        prompt:'摇光爆裂：弃置至少2张摇光，对1名对手造成X-1法术伤害；横置时也可选择其他我方角色，重置并令其弃X张牌。随后摸X-2张牌。',
        filter(e,p){return p.canBiShaBaoShi()&&youna_cards(p).filter(c=>lib.filter.cardDiscardable(c,p,'bnzz_fz_yaoGuangBaoLie')).length>=2;},
        filterCard(c,p){return c.hasGaintag('bnzz_fz_yaoGuang')&&lib.filter.cardDiscardable(c,p,'bnzz_fz_yaoGuangBaoLie');},
        check(c){return 7-get.value(c);},
        filterTarget(c,p,target){return target.side!==p.side||(p.isHengZhi()&&target!==p&&target.side===p.side);},
        async content(e,t,p){
            const list=e.cards||[],target=e.target,ally=target?.side===p.side;
            if(!target?.isIn()||list.length<2||!p.canBiShaBaoShi()||(ally&&(!p.isHengZhi()||target===p)))return;
            if(!list.every(c=>youna_cards(p).includes(c)&&lib.filter.cardDiscardable(c,p,'bnzz_fz_yaoGuangBaoLie')))return;
            const x=list.length;await p.removeBiShaBaoShi();await p.discard(list,'bnzz_fz_yaoGuang').set('showCards',true);
            if(ally){await p.chongZhi();await bnzzFzDiscardHand(target,x,'bnzz_fz_yaoGuangBaoLie','摇光爆裂：弃置'+x+'张牌');}
            else await target.faShuDamage(x-1,p,'nocard');
            if(x>2)await p.draw(x-2);
        },ai:{baoShi:true,order:4,result:{target(p,t){const n=Math.max(2,ui.selected.cards.length);return t.side!==p.side?get.damageEffect(t,n-1):(t.countCards('h')>3?1:0);}}}
    },
    bnzz_fz_yaoGuang:{
        audio:false,marktext:'摇',markimage:bnzzFzMarkImage('yaoGuang'),
        intro:{
            name:'摇光',
            mark(dialog,storage,p){const list=p.getCards('s',c=>c.hasGaintag('bnzz_fz_yaoGuang'));if(list.length)dialog.addAuto(list);dialog.addText('展示型特殊手牌，上限'+(p.zhiLiao>2?4:5)+'；不计入普通手牌数。');},
            markcount(storage,p){return p.getCards('s',c=>c.hasGaintag('bnzz_fz_yaoGuang')).length;}
        },
        onremove(p){const list=youna_cards(p);if(list.length)p.loseToDiscardpile(list);}
    }
});
Object.assign(translate,{
    bnzz_fz_yaoGuangShiZhe:'摇光使者',bnzz_fz_yaoGuangShiZhe_name:'尤娜·米拉',
    bnzz_fz_hunYuZhiBi:'被动【魂御之壁】',bnzz_fz_hunYuZhiBi_info:"<!--diy-skill-description--><span style=\"color:#E6B85C\">（拥有</span><span style=\"color:#9A7027\">【摇光】</span><span style=\"color:#E6B85C\">时）</span>你的手牌上限不受其他角色影响，手牌上限-1；<br><span style=\"color:#E6B85C\">（你的【治疗】＞2时）</span>手牌上限-1。<br>你的【治疗】上限+X、手牌上限-X，X为<span style=\"color:#9A7027\">【摇光】</span>数。<br>你可以将<span style=\"color:#9A7027\">【摇光】</span>作为手牌打出、使用或弃置。",
    bnzz_fz_yaoGuangShouHu:'响应【摇光守护】',bnzz_fz_yaoGuangShouHu_info:"<!--diy-skill-description--><span style=\"color:#E6B85C\">（你的行动阶段结束时）</span>将任意张普通手牌与等量<span style=\"color:#9A7027\">【摇光】</span>交换。",
    bnzz_fz_lingHunJiaoRong:'响应【灵魂交融】',bnzz_fz_lingHunJiaoRong_info:"<!--diy-skill-description--><span style=\"color:#E6B85C\">（你的回合开始时）</span>执行对应效果：<br>·<span style=\"color:#E6B85C\">（未【横置】，弃2张</span><span style=\"color:#9A7027\">【摇光】</span><span style=\"color:#E6B85C\">）</span>摸1张牌并【横置】。<br>·<span style=\"color:#E6B85C\">（已【横置】）</span>对自己造成1点法术伤害③并【重置】。",
    bnzz_fz_yaoGuangJiangLin:'响应【摇光降临】',bnzz_fz_yaoGuangJiangLin_info:"【回合限定】<!--diy-skill-description--><span style=\"color:#E6B85C\">（实际承受伤害后，将1张普通手牌翻转为</span><span style=\"color:#9A7027\">【摇光】</span><span style=\"color:#E6B85C\">）</span>+1【治疗】；<span style=\"color:#E6B85C\">（若此牌为圣命格）</span>对目标对手造成1点法术伤害③。",
    bnzz_fz_guangHuiDianRan:'响应【光辉点燃】',bnzz_fz_guangHuiDianRan_info:"<!--diy-skill-description--><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（【摇光守护】完成实际交换后）</span>选择一项：<br>·+2【治疗】。<br>·<span style=\"color:#E6B85C\">（</span><span style=\"color:#9A7027\">【摇光】</span><span style=\"color:#E6B85C\">至少2张）</span>将1张<span style=\"color:#9A7027\">【摇光】</span>交给目标队友，该角色+1【治疗】。",
    bnzz_fz_rongHunBuQue:'启动【融魂补缺】',bnzz_fz_rongHunBuQue_info:"<!--diy-skill-description--><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（移除任意数量的【治疗】）</span>将等量【治疗】分配给1～2名队友，无视其通常上限，但每名目标的【治疗】总量至多为3。",
    bnzz_fz_yaoGuangBaoLie:'法术【摇光爆裂】',bnzz_fz_yaoGuangBaoLie_info:"<!--diy-skill-description--><span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">（弃X张</span><span style=\"color:#9A7027\">【摇光】</span><span style=\"color:#E6B85C\">，X≥2）</span>对目标对手造成（X-1）点法术伤害③；<span style=\"color:#E6B85C\">（若已【横置】）</span>可以【重置】，改为令目标队友弃X张牌。结算后，摸（X-2）张牌。",
    bnzz_fz_yaoGuang:'摇光',bnzz_fz_yaoGuang_info:"<!--diy-skill-description-->展示型盖牌，不计入普通手牌数，不用于交出或交换普通手牌。上限为5张，<span style=\"color:#E6B85C\">（你的【治疗】＞2时）</span>上限为4张。超出上限时，选择弃至上限。"
});
characters.bnzz_fz_yaoGuangShiZhe=['bnzz_fz_yaoGuangShiZhe_name','shengGroup',4.5,['bnzz_fz_hunYuZhiBi','bnzz_fz_yaoGuangShouHu','bnzz_fz_lingHunJiaoRong','bnzz_fz_yaoGuangJiangLin','bnzz_fz_guangHuiDianRan','bnzz_fz_rongHunBuQue','bnzz_fz_yaoGuangBaoLie','bnzz_fz_yaoGuang'],[]];


// 黑鸦末裔·瓦兰西娅·夏蕾
function xialei_parent(e) { return e && (typeof e.getParent === 'function' ? e.getParent() : e.parent); }
function xialei_ancestry(event, predicate) {
    const seen = new Set();
    for (let e = event; e && !seen.has(e); e = xialei_parent(e)) { seen.add(e); if (predicate(e)) return e; }
    return null;
}
function xialei_overflow(event) { return !!xialei_ancestry(event, e => e.baoPai === true); }
function xialei_discardPool(event) { return (event.cards || []).filter(c => get.position(c, true) === 'd'); }
async function xialei_place(owner, cards, from) {
    if (!cards?.length) return;
    await owner.addGaiPai(cards, from || owner, 'bnzz_fz_ningShi');
    const excess = owner.countGaiPai('bnzz_fz_ningShi') - 6;
    if (excess > 0) {
        const result = await owner.chooseCardButton(owner.getGaiPai('bnzz_fz_ningShi'), excess, true, '凝视超过上限：选择弃置多出的牌').set('ai', b => 8 - get.value(b.link)).forResult();
        if (result?.links?.length === excess) await owner.discard(result.links, 'bnzz_fz_ningShi');
    }
}
async function xialei_takeGaze(owner, target, prompt) {
    if (!target?.isIn() || !target.countCards('h')) return;
    const held = await target.chooseCard('h', 1, true, prompt).set('ai', c => 8 - get.value(c)).forResult();
    if (held?.cards?.length === 1) await xialei_place(owner, held.cards, target);
}
const xialei_basicTags = { shengDun: '_shengDun', zhongDu: '_zhongDu', xuRuo: '_xuRuo' };
function xialei_basicHolders(tag) {
    return tag ? game.filterPlayer(target => target.getExpansions(tag).length > 0) : [];
}
function xialei_exchangeableGazes(player) {
    const gazes = player.getGaiPai('bnzz_fz_ningShi');
    if (player.countCards('h')) return gazes;
    return gazes.filter(gaze => xialei_basicHolders(xialei_basicTags[get.name(gaze)]).length > 0);
}
function xialei_validPair(player, cards) {
    if (cards?.length !== 2 || cards[0] === cards[1]) return false;
    const held = player.getGaiPai('bnzz_fz_ningShi');
    return cards.every(card => held.includes(card)) && get.xiBie(cards[0]) === get.xiBie(cards[1]);
}
Object.assign(skills, {
    bnzz_fz_miFaDongCha: {
        audio: false, usable: 1, trigger: { global: 'discardAfter' },
        filter(event, player) {
            return xialei_overflow(event) && !xialei_ancestry(event, e => e.bnzzFzWeakPoint === true) &&
                player.countGaiPai('bnzz_fz_ningShi') < 6 && xialei_discardPool(event).length > 0;
        },
        async cost(event, trigger, player) {
            const cards = xialei_discardPool(trigger), max = player.countGaiPai('bnzz_fz_ningShi') > 0 ? 1 : cards.length;
            const result = await player.chooseCardButton(cards, [1, max], '秘法洞察：将爆牌弃牌作为【凝视】').set('ai', b => 5 + get.value(b.link)).forResult();
            event.result = { bool: !!result?.bool, cost_data: result?.links };
        },
        async content(event, trigger, player) {
            const held = player.countGaiPai('bnzz_fz_ningShi');
            const cards = (event.cost_data || []).filter(c => get.position(c, true) === 'd');
            if (!cards.length || held >= 6 || (held && cards.length > 1)) return;
            await xialei_place(player, cards);
        }
    },
    bnzz_fz_niZhuanQiShu: {
        audio: false, type: 'faShu', enable: 'faShu', usable: 1,
        filter(event, player) { return xialei_exchangeableGazes(player).length > 0; },
        async content(event, trigger, player) {
            const gazes = xialei_exchangeableGazes(player);
            if (!gazes.length) return;
            const result = await player.chooseCardButton(gazes, 1, true, '逆转奇术：选择并展示1个【凝视】').set('ai', b => 5 - get.value(b.link)).forResult();
            const gaze = result?.links?.[0];
            if (!gaze || !player.getGaiPai('bnzz_fz_ningShi').includes(gaze)) return;
            await player.showCards([gaze], '逆转奇术');
            const tag = xialei_basicTags[get.name(gaze)];
            const holders = xialei_basicHolders(tag);
            const options = [];
            if (player.countCards('h')) options.push('与手牌交换');
            if (holders.length) options.push('与基础效果交换');
            if (!options.length) return;
            const gazeValue=get.value(gaze,player);
            const effectValues={};
            for(const holder of holders){const card=holder.getExpansions(tag)[0];if(card)effectValues[holder.playerid]=get.value(card,player)-gazeValue+0.25;}
            const modeValues={'与手牌交换':Math.max(0,7-gazeValue),'与基础效果交换':Math.max(0,...Object.values(effectValues))};
            const mode = await player.chooseControl(options).set('prompt', '逆转奇术：选择交换位置')
                .set('bnzzFzModeScores',modeValues).set('bnzzFzModeOptions',options)
                .set('ai',function(){const values=_status.event.bnzzFzModeScores,choices=_status.event.bnzzFzModeOptions;return choices.reduce((best,item)=>(values[item]||0)>(values[best]||0)?item:best,choices[0]);}).forResult();
            if (mode?.control === '与基础效果交换') {
                const chosen = await player.chooseTarget('逆转奇术：选择被替换的同名基础效果', true,
                    (card, p, target) => _status.event.bnzzFzEffectHolders.includes(target))
                    .set('bnzzFzEffectHolders', holders).set('ai', t => get.attitude(_status.event.player,t)+t.countCards('h')*0.1).forResult();
                const holder = chosen?.targets?.[0];
                if (!holder || !holder.getExpansions(tag).length) return;
                const oldResult = await player.chooseCardButton(holder.getExpansions(tag), 1, true, '逆转奇术：选择交换的基础效果牌').set('ai',b=>get.value(b.link,_status.event.player)).forResult();
                const old = oldResult?.links?.[0];
                if (!old || !player.getGaiPai('bnzz_fz_ningShi').includes(gaze)) return;
                // Same-name replacement preserves the effect tag and its source queue.
                const poisonSources = tag === '_zhongDu' ? (holder.storage.zhongDu || []).slice() : null;
                await holder.addToExpansion([gaze], player, 'give').set('gaintag', [tag]);
                await xialei_place(player, [old], holder);
                if (poisonSources) game.broadcastAll(function (target, sources) { target.storage.zhongDu = sources; }, holder, poisonSources);
            } else if (mode?.control === '与手牌交换') {
                const handResult = await player.chooseCard('h', 1, true, '逆转奇术：选择与凝视交换的手牌').set('ai', c => 8 - get.value(c)).forResult();
                const held = handResult?.cards?.[0];
                if (!held || !player.getGaiPai('bnzz_fz_ningShi').includes(gaze)) return;
                await player.addGaiPai([held], player, 'bnzz_fz_ningShi');
                await player.gain([gaze], 'gain2');
            } else return;
            await bnzzFzDiscardHand(player, 1, 'bnzz_fz_niZhuanQiShu', '逆转奇术：弃置1张手牌');
            const action = await player.chooseControl(['攻击行动', '法术行动']).set('prompt', '逆转奇术：选择额外行动')
                .set('bnzzFzActionChoice',player.canGongJi()?'攻击行动':'法术行动')
                .set('ai',function(){return _status.event.bnzzFzActionChoice;}).forResult();
            if (action?.control === '法术行动') player.addFaShu(); else player.addGongJi();
        },
        ai: { order: 6, result: { player: 1 } }
    },
    bnzz_fz_yongHengZhiXue: {
        audio: false, trigger: { player: 'phaseEnd' },
        filter(event, player) { return player.hasGaiPai('bnzz_fz_ningShi') && game.hasPlayer(t => t !== player && t.side === player.side); },
        async cost(event, trigger, player) {
            const card = await player.chooseCardButton(player.getGaiPai('bnzz_fz_ningShi'), 1, '永恒之血：移除1个凝视，令队友+1治疗').set('ai', b => 8 - get.value(b.link)).forResult();
            if (!card?.bool) { event.result = { bool: false }; return; }
            const target = await player.chooseTarget('永恒之血：选择队友', true, (c, p, t) => t !== p && t.side === p.side).set('ai', t => t.getZhiLiaoLimit() - t.countZhiLiao()).forResult();
            event.result = { bool: !!target?.bool, targets: target?.targets, cost_data: card.links };
        },
        async content(event, trigger, player) {
            const cards = event.cost_data || [], target = event.targets?.[0];
            if (!target || cards.length !== 1 || !player.getGaiPai('bnzz_fz_ningShi').includes(cards[0])) return;
            await player.discard(cards, 'bnzz_fz_ningShi');
            await target.changeZhiLiao(1, player);
            const remaining = player.getGaiPai('bnzz_fz_ningShi');
            if (remaining.length < 3) return;
            const extra = await player.chooseCardButton(remaining, 3, '永恒之血：可额外移除3个异系凝视【展示】，获得1宝石')
                .set('filterButton', b => !ui.selected.buttons.some(x => get.xiBie(x.link) === get.xiBie(b.link))).set('ai', b => 8 - get.value(b.link)).forResult();
            if (extra?.bool && extra.links?.length === 3 && extra.links.every(c => player.getGaiPai('bnzz_fz_ningShi').includes(c)) &&
                new Set(extra.links.map(c => get.xiBie(c))).size === 3) {
                await player.discard(extra.links, 'bnzz_fz_ningShi').set('showCards', true);
                await player.addNengLiang('baoShi', 1);
            }
        }
    },
    bnzz_fz_huanXiangChongXian: {
        audio: false, trigger: { player: 'changeShiQiAfter' },
        filter(event, player) {
            return event.side === player.side && event.num < 0 && xialei_overflow(event) && player.countGaiPai('bnzz_fz_ningShi') >= 2;
        },
        async cost(event, trigger, player) {
            const result = await player.chooseCardButton(player.getGaiPai('bnzz_fz_ningShi'), 2, '幻象重现：移除2个同系凝视【展示】')
                .set('filterButton', b => !ui.selected.buttons.length || get.xiBie(b.link) === get.xiBie(ui.selected.buttons[0].link))
                .set('ai', b => 8 - get.value(b.link)).forResult();
            event.result = result?.bool && xialei_validPair(player, result.links)
                ? { bool: true, cost_data: result.links } : { bool: false };
        },
        async content(event, trigger, player) {
            const cards = event.cost_data;
            if (!xialei_validPair(player, cards)) return;
            await player.discard(cards, 'bnzz_fz_ningShi').set('showCards', true);
            const result = await player.chooseTarget('幻象重现：选择我方角色将1张手牌作为你的凝视', true, (c, p, t) => t.side === p.side)
                .set('ai', t => t.countCards('h')).forResult();
            const target = result?.targets?.[0];
            if (target?.side === player.side) await xialei_takeGaze(player, target, '幻象重现：选择盖放为凝视的手牌');
        }
    },
    bnzz_fz_qiGuiXunYing: {
        audio: false, trigger: { global: 'phaseAfter' }, lastDo: true,
        filter(event, player) { return event.player !== player && !player.isHengZhi() && !player.hasSkill('bnzz_fz_qiGuiXunYing_skip') && player.canBiShaBaoShi(); },
        check(event,player){return player.hp>1&&player.canBiShaBaoShi();},
        async cost(event, trigger, player) {
            event.result = await player.chooseTarget('奇诡迅影：支付宝石，令目标盖1张手牌为凝视，立即获得完整回合并跳过其后下个回合', () => true)
                .set('ai', t => t.side === _status.event.player.side ? 1 : 2+t.countCards('h')*0.25).forResult();
        },
        async content(event, trigger, player) {
            const target = event.targets?.[0];
            if (!target?.isIn() || player.isHengZhi() || !player.canBiShaBaoShi()) return;
            await player.removeBiShaBaoShi();
            await xialei_takeGaze(player, target, '奇诡迅影：选择盖放为凝视的手牌');
            await player.hengZhi();
            player.addSkill('bnzz_fz_qiGuiXunYing_skip');
            const next = player.insertPhase('bnzz_fz_qiGuiXunYing');
            next.bnzzFzRavenExtra = true;
            const queue = trigger.parent?.next;
            const currentIndex = queue?.indexOf(trigger) ?? -1;
            const nextIndex = queue?.indexOf(next) ?? -1;
            if (currentIndex >= 0 && nextIndex > currentIndex + 1) {
                // 保留正在结算的队首。先插入再移除旧位置，避免事件队列重新登记处理器。
                queue.splice(currentIndex + 1, 0, next);
                queue.splice(nextIndex + 1, 1);
            }
        },
        ai: { baoShi: true },
        subSkill: {
            skip: {
                audio: false, forced: true, firstDo: true, priority: 1000, mark: true, marktext: '影',
                intro: { content: '跳过下一个非奇诡迅影授予的回合，然后重置。' },
                trigger: { player: 'phaseBefore' },
                filter(event) { return !event.bnzzFzRavenExtra; },
                async content(event, trigger, player) {
                    player.removeSkill('bnzz_fz_qiGuiXunYing_skip');
                    trigger.cancel();
                    await player.chongZhi();
                }
            }
        }
    },
    bnzz_fz_ruoDianKanPo: {
        audio: false, type: 'faShu', enable: 'faShu',
        filter(event, player) { return player.canBiShaBaoShi() && player.hasGaiPai('bnzz_fz_ningShi'); },
        filterTarget(card, player, target) { return target.side !== player.side; },
        async content(event, trigger, player) {
            if (!event.target || !player.canBiShaBaoShi() || !player.hasGaiPai('bnzz_fz_ningShi')) return;
            await player.removeBiShaBaoShi();
            const cards = player.getGaiPai('bnzz_fz_ningShi'), counts = {};
            for (const c of cards) counts[get.xiBie(c)] = (counts[get.xiBie(c)] || 0) + 1;
            await player.discard(cards, 'bnzz_fz_ningShi').set('showCards', true);
            const draw = player.getHandcardLimit() - player.countCards('h');
            if (draw > 0) await player.draw(draw);
            if (!player.getCards('h').some(c => counts[get.xiBie(c)] > 0 && lib.filter.cardDiscardable(c, player, 'bnzz_fz_ruoDianKanPo'))) return;
            const result = await player.chooseCard('h', [1, cards.length], true, '弱点看破：弃置与已移除凝视逐张同系对应的手牌', function (card, player) {
                const counts = _status.event.bnzzFzGazeCounts;
                return lib.filter.cardDiscardable(card, player, 'bnzz_fz_ruoDianKanPo') &&
                    ui.selected.cards.filter(c => get.xiBie(c) === get.xiBie(card)).length < (counts[get.xiBie(card)] || 0);
            }).set('bnzzFzGazeCounts', counts).set('complexCard', true).set('ai', c => 10 - get.value(c)).forResult();
            if (!result?.cards?.length) return;
            await player.discard(result.cards).set('showCards', true);
            await event.target.faShuDamage(result.cards.length, player, 'nocard').set('bnzzFzWeakPoint', true);
        },
        ai: { baoShi: true, order: 7, result: { target(player, target) { return get.damageEffect(target, Math.max(1, player.countGaiPai('bnzz_fz_ningShi') - 1)); } } }
    },
    bnzz_fz_ningShi: {
        intro: { name: '凝视', content: 'gaiPai', markcount: 'gaiPai', max: 6 },
        markimage: bnzzFzMarkImage('ningShi'),
        onremove(player) { const cards = player.getGaiPai('bnzz_fz_ningShi'); if (cards.length) player.loseToDiscardpile(cards); }
    }
});
Object.assign(translate, {
    bnzz_fz_heiYaMoYi: '黑鸦末裔', bnzz_fz_heiYaMoYi_name: '瓦兰西娅·夏蕾',
    bnzz_fz_miFaDongCha: '响应【秘法洞察】', bnzz_fz_miFaDongCha_info: "【回合限定】<!--diy-skill-description--><span style=\"color:#E6B85C\">（任意角色因手牌超过上限弃牌时，</span><span style=\"color:#B33D75\">【凝视】</span><span style=\"color:#E6B85C\">未满）</span>选择X张弃牌盖放为<span style=\"color:#B33D75\">【凝视】</span>；<span style=\"color:#E6B85C\">（已有</span><span style=\"color:#B33D75\">【凝视】</span><span style=\"color:#E6B85C\">时）</span>只能选择1张。",
    bnzz_fz_niZhuanQiShu: '法术【逆转奇术】', bnzz_fz_niZhuanQiShu_info: "【回合限定】<!--diy-skill-description--><span style=\"color:#E6B85C\">（选择1张符合交换条件的</span><span style=\"color:#B33D75\">【凝视】</span><span style=\"color:#E6B85C\">【展示】）</span>与1张手牌或场上同名基础效果交换，弃1张手牌，+1【攻击行动】或【法术行动】。",
    bnzz_fz_yongHengZhiXue: '响应【永恒之血】', bnzz_fz_yongHengZhiXue_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（你的回合结束时，移除1张</span><span style=\"color:#B33D75\">【凝视】</span><span style=\"color:#E6B85C\">）</span>目标队友+1【治疗】；<span style=\"color:#E6B85C\">（若你额外移除3张异系</span><span style=\"color:#B33D75\">【凝视】</span><span style=\"color:#E6B85C\">【展示】）</span>+1<span style=\"color:#E02B17\">【宝石】</span>。",
    bnzz_fz_huanXiangChongXian: '响应【幻象重现】', bnzz_fz_huanXiangChongXian_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（你因手牌超过上限弃牌导致我方士气下降后，移除2张同系</span><span style=\"color:#B33D75\">【凝视】</span><span style=\"color:#E6B85C\">【展示】）</span>目标我方角色将1张手牌盖放为你的<span style=\"color:#B33D75\">【凝视】</span>。",
    bnzz_fz_qiGuiXunYing: '响应【奇诡迅影】', bnzz_fz_qiGuiXunYing_info: "<!--diy-skill-description--><span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">（其他角色的回合结束并结算完成后，未【横置】）</span>目标角色将1张手牌盖放为你的<span style=\"color:#B33D75\">【凝视】</span>；你【横置】，立即获得1个完整回合。跳过其后的下个自身回合，【重置】。",
    bnzz_fz_ruoDianKanPo: '法术【弱点看破】', bnzz_fz_ruoDianKanPo_info: "<!--diy-skill-description--><span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">（拥有</span><span style=\"color:#B33D75\">【凝视】</span><span style=\"color:#E6B85C\">，移除所有</span><span style=\"color:#B33D75\">【凝视】</span><span style=\"color:#E6B85C\">【展示】）</span>将手牌补至上限，弃X张与移除的<span style=\"color:#B33D75\">【凝视】</span>逐张同系对应的手牌，对目标对手造成X点法术伤害③；由本次伤害引发的爆牌不能响应【秘法洞察】。",
    bnzz_fz_ningShi: '【凝视】', bnzz_fz_ningShi_info: "<!--diy-skill-description-->盖牌，上限为6张；超出上限时，选择弃至上限。"
});
characters.bnzz_fz_heiYaMoYi = ['bnzz_fz_heiYaMoYi_name', 'xueGroup', 4.5, ['bnzz_fz_miFaDongCha', 'bnzz_fz_niZhuanQiShu', 'bnzz_fz_yongHengZhiXue', 'bnzz_fz_huanXiangChongXian', 'bnzz_fz_qiGuiXunYing', 'bnzz_fz_ruoDianKanPo', 'bnzz_fz_ningShi'], []];


// 死神·忒洛希尔
function sishen_discardable(player, card, id) { return player.getCards('h').includes(card) && lib.filter.cardDiscardable(card, player, id); }
async function sishen_number(player, max, prompt, cancel, preferred) {
    if (max < 1) return 0;
    const list = Array.from({ length: max }, (_, i) => String(i + 1));
    const choices=cancel ? list.concat('取消') : list;
    const scores={};
    for(const item of list){
        const amount=Number(item);
        scores[item]=preferred?get.damageEffect2(preferred.target,player,amount)-amount*0.55:-amount;
    }
    const initial=cancel?'取消':list[0];
    const result = await player.chooseControl(choices).set('prompt', prompt)
        .set('bnzzFzNumberScores',scores).set('bnzzFzNumberOptions',choices).set('bnzzFzNumberInitial',initial)
        .set('ai',function(){const values=_status.event.bnzzFzNumberScores,options=_status.event.bnzzFzNumberOptions;let best=_status.event.bnzzFzNumberInitial,score=values[best]||0;for(const option of options){if(option==='取消')continue;if((values[option]||0)>score){best=option;score=values[option]||0;}}return score<=0&&options.includes('取消')?'取消':best;}).forResult();
    return list.includes(result?.control) ? Number(result.control) : 0;
}
Object.assign(skills, {
    bnzz_fz_jiSuZhiLian: {
        audio: false, trigger: { source: 'zaoChengShangHai' },
        filter(event, player) { return event.num > 0 && player.countZhiShiWu('bnzz_fz_lingHun') > 0; },
        check(event, player) { return player.countZhiShiWu('bnzz_fz_jingHun') < 2; },
        async content(event, trigger, player) {
            await player.removeZhiShiWu('bnzz_fz_lingHun', 1).set('bnzzFzSoulConversion', true);
            await player.addZhiShiWu('bnzz_fz_jingHun', 1);
        }
    },
    bnzz_fz_lingHunTiQu: {
        audio: false, forced: true, trigger: { player: 'xingDongEnd' },
        async content(event, trigger, player) { await player.addZhiShiWu('bnzz_fz_lingHun', 1); },
        group: ['bnzz_fz_lingHunTiQu_remove', 'bnzz_fz_lingHunTiQu_limit'],
        subSkill: {
            remove: {
                audio: false, forced: true, trigger: { player: 'changeZhiShiWuAfter' },
                filter(event) { return event.zhiShiWu === 'bnzz_fz_lingHun' && event.num < 0 && !event.bnzzFzSoulConversion; },
                async content(event, trigger, player) {
                    const before = player.countZhiShiWu('bnzz_fz_jingHun');
                    await player.addZhiShiWu('bnzz_fz_jingHun', 1);
                    if (player.countZhiShiWu('bnzz_fz_jingHun') > before) game.trySkillAudio('bnzz_fz_lingHunTiQu', player);
                }
            },
            limit: {
                audio: false, forced: true, popup: false, firstDo: true, priority: 1000,
                trigger: { player: 'changeZhiShiWuBefore' },
                filter(event) { return event.num > 0 && ['bnzz_fz_lingHun', 'bnzz_fz_jingHun'].includes(event.zhiShiWu); },
                async content(event, trigger, player) {
                    const room = Math.max(0, 6 - player.countZhiShiWu('bnzz_fz_lingHun') - player.countZhiShiWu('bnzz_fz_jingHun'));
                    trigger.num = Math.min(trigger.num, room);
                    if (!trigger.num) trigger.cancel();
                }
            }
        }
    },
    bnzz_fz_yanMieZhan: {
        audio: false, trigger: { source: 'gongJiMingZhong' },
        filter(event, player) { return event.yingZhan !== true && player.countZhiShiWu('bnzz_fz_lingHun') >= 3; },
        async cost(event, trigger, player) {
            const x = await sishen_number(player, player.countZhiShiWu('bnzz_fz_lingHun') - 2, '湮灭斩：选择X，移除X+2【灵魂】，伤害+X', true, {target:trigger.target});
            event.result = { bool: x > 0, cost_data: x };
        },
        async content(event, trigger, player) {
            const x = event.cost_data;
            if (!(x > 0) || player.countZhiShiWu('bnzz_fz_lingHun') < x + 2) return;
            await player.removeZhiShiWu('bnzz_fz_lingHun', x + 2);
            trigger.changeDamageNum(x);
        }
    },
    bnzz_fz_lingHunJiaoYi: {
        audio: false, type: 'faShu', enable: 'faShu', position: 'h', selectCard: 2, discard: false, lose: false,
        filter(event, player) { return player.countZhiShiWu('bnzz_fz_jingHun') > 0 && player.countCards('h', c => get.type(c) === 'faShu' && sishen_discardable(player, c, 'bnzz_fz_lingHunJiaoYi')) >= 2; },
        filterCard(card, player) { return get.type(card) === 'faShu' && lib.filter.cardDiscardable(card, player, 'bnzz_fz_lingHunJiaoYi'); },
        filterTarget: true, check(card) { return 8 - get.value(card); },
        async content(event, trigger, player) {
            if (!event.target || event.cards?.length !== 2 || player.countZhiShiWu('bnzz_fz_jingHun') < 1) return;
            if (!event.cards.every(c => sishen_discardable(player, c, 'bnzz_fz_lingHunJiaoYi') && get.type(c) === 'faShu')) return;
            await player.discard(event.cards).set('showCards', true);
            await player.removeZhiShiWu('bnzz_fz_jingHun', 1);
            await event.target.addNengLiang('shuiJing', 1);
        },
        ai: { order: 5, result: { target(player, target) { return target.side===player.side&&target.countNengLiangAll()<target.getNengLiangLimit()?2:-1; } } }
    },
    bnzz_fz_feiZhanGuiWei: {
        audio: false, trigger: { player: 'xingDongBefore' },
        check(event,player){return player.isHengZhi()&&player.hp>1;},
        async cost(event, trigger, player) {
            const worth=player.isHengZhi()&&player.hp>1;
            event.result = await player.chooseBool('绯斩·归位：发动（可自伤1点；横置时造成攻击伤害并重置）？')
                .set('bnzzFzWorth',worth).set('ai',function(){return _status.event.bnzzFzWorth===true;}).forResult();
        },
        async content(event, trigger, player) {
            const self = await player.chooseBool('绯斩·归位：是否对自己造成1点法术伤害？')
                .set('bnzzFzSelfDamageWorth',player.isHengZhi()&&player.hp>1)
                .set('ai',function(){return _status.event.bnzzFzSelfDamageWorth===true;}).forResult();
            if (self?.bool) await player.faShuDamage(1, player, 'nocard');
            if (!player.isHengZhi()) return;
            const result = await player.chooseTarget('绯斩·归位：选择攻击伤害目标', true).set('ai', t => get.damageEffect2(t, _status.event.player, 1)).forResult();
            if (!result?.targets?.length) return;
            let num = 1;
            if (player.countZhiShiWu('bnzz_fz_jingHun') > 0) {
                const worth=result.targets[0].side!==player.side&&get.damageEffect2(result.targets[0],player,2)>get.damageEffect2(result.targets[0],player,1)+0.5;
                const extra = await player.chooseBool('绯斩·归位：移除1【精魂】，本次伤害+1？')
                    .set('bnzzFzExtraDamageWorth',worth).set('ai',function(){return _status.event.bnzzFzExtraDamageWorth===true;}).forResult();
                if (extra?.bool && player.countZhiShiWu('bnzz_fz_jingHun') > 0) { await player.removeZhiShiWu('bnzz_fz_jingHun', 1); num++; }
            }
            await result.targets[0].damage(num, player, 'nocard');
            await player.chongZhi();
        }
    },
    bnzz_fz_mengYanYinDao: {
        audio: false, trigger: { source: 'zaoChengShangHai' },
        filter(event, player) { return event.num > 0 && !!event.player && player.countGaiPai('bnzz_fz_meng') > 0; },
        check(event, player) { return !!event.player?.isIn() && event.player.side === player.side && event.num > 0; },
        async cost(event, trigger, player) {
            event.result = await player.chooseCardButton(player.getGaiPai('bnzz_fz_meng'), [1, Math.min(trigger.num, player.countGaiPai('bnzz_fz_meng'))],
                '梦魇引导：将X个【梦】交入受伤角色手牌，本次伤害-X')
                .set('ai', b => 10 - get.value(b.link,_status.event.player)).forResult();
            if (event.result?.bool) event.result.cost_data = event.result.links;
        },
        async content(event, trigger, player) {
            const chosen = event.cost_data || [];
            if (!chosen.length || chosen.length > trigger.num || !chosen.every(c => player.getGaiPai('bnzz_fz_meng').includes(c))) return;
            await trigger.player.gain(chosen, player, 'giveAuto');
            trigger.changeDamageNum(-chosen.length);
        }
    },
    bnzz_fz_xingHongHuGuang: {
        audio: false, type: 'faShu', enable: 'faShu',
        filter(event, player) { return !player.isHengZhi() && player.canBiShaShuiJing(); },
        filterTarget(card, player, target) { return target.side !== player.side; },
        async content(event, trigger, player) {
            if (!event.target || player.isHengZhi() || !player.canBiShaShuiJing()) return;
            await player.removeBiShaShuiJing();
            await player.hengZhi();
            const options = [];
            if (player.countZhiShiWu('bnzz_fz_lingHun') >= 2) options.push('灵魂→精魂');
            if (player.countZhiShiWu('bnzz_fz_jingHun') >= 2) options.push('精魂→灵魂');
            if (options.length) {
                const modeValues={
                    '灵魂→精魂':player.countZhiShiWu('bnzz_fz_jingHun')<2&&player.countZhiShiWu('bnzz_fz_lingHun')>2?1.4:0,
                    '精魂→灵魂':player.countZhiShiWu('bnzz_fz_lingHun')<3&&player.countZhiShiWu('bnzz_fz_jingHun')>2?1.2:0,
                    '不转换':0
                };
                const modeOptions=options.concat('不转换');
                const mode = await player.chooseControl(modeOptions).set('prompt', '猩红弧光：选择2:1转换方向')
                    .set('bnzzFzConversionScores',modeValues).set('bnzzFzConversionOptions',modeOptions)
                    .set('ai',function(){const scores=_status.event.bnzzFzConversionScores,choices=_status.event.bnzzFzConversionOptions;return choices.reduce((best,item)=>(scores[item]||0)>(scores[best]||0)?item:best,choices[0]);}).forResult();
                if (options.includes(mode?.control)) {
                    const from = mode.control === '灵魂→精魂' ? 'bnzz_fz_lingHun' : 'bnzz_fz_jingHun';
                    const to = from === 'bnzz_fz_lingHun' ? 'bnzz_fz_jingHun' : 'bnzz_fz_lingHun';
                    const n = await sishen_number(player, Math.floor(player.countZhiShiWu(from) / 2), '猩红弧光：选择转换组数（每2个换1个）', false);
                    if (n > 0) {
                        await player.removeZhiShiWu(from, n * 2);
                        await player.addZhiShiWu(to, n);
                    }
                }
            }
            if (event.target.isIn()) await event.target.damage(1, player, 'nocard');
        },
        ai: { shuiJing: true, order: 5.5, result: { target(player, target) { return get.damageEffect(target, 1); } } }
    },
    bnzz_fz_mengJingMenFei: {
        audio: false, type: 'qiDong', trigger: { player: 'qiDong' },
        check(event,player){return player.hp>1&&game.hasPlayer(target=>target.side!==player.side&&target.countCards('h')>0);},
        filter(event, player) {
            if (!player.canBiShaBaoShi() || player.countZhiShiWu('bnzz_fz_jingHun') < 1) return false;
            const suits = {};
            return player.getCards('h').some(c => sishen_discardable(player, c, 'bnzz_fz_mengJingMenFei') && (suits[get.xiBie(c)] = (suits[get.xiBie(c)] || 0) + 1) >= 2);
        },
        async cost(event, trigger, player) {
            event.result = await player.chooseCard('h', 2, '梦境门扉：支付【宝石】及1【精魂】，弃2张同系牌【展示】', function (card, player) {
                return lib.filter.cardDiscardable(card, player, 'bnzz_fz_mengJingMenFei') && (!ui.selected.cards.length || get.xiBie(card) === get.xiBie(ui.selected.cards[0]));
            }).set('complexCard', true).set('ai', card => 8 - get.value(card)).forResult();
        },
        async content(event, trigger, player) {
            const cards = event.cards || [];
            if (cards.length !== 2 || !player.canBiShaBaoShi() || player.countZhiShiWu('bnzz_fz_jingHun') < 1 ||
                !cards.every(c => sishen_discardable(player, c, 'bnzz_fz_mengJingMenFei')) || get.xiBie(cards[0]) !== get.xiBie(cards[1])) return;
            await player.removeBiShaBaoShi();
            await player.removeZhiShiWu('bnzz_fz_jingHun', 1);
            await player.discard(cards).set('showCards', true);
            player.addSkill('bnzz_fz_mengJingMenFei_hold');
            try {
                await player.draw(2);
                const count = Math.min(2, player.countCards('h'));
                if (count > 0) {
                    const result = await player.chooseCard('h', count, true, '梦境门扉：展示并放置2张手牌作为【梦】').set('ai', function(card){
                        const player=_status.event.player, name=get.name(card);
                        const blocked=game.players.filter(target=>target.isIn()&&target.side!==player.side)
                            .reduce((total,target)=>total+target.countCards('h',held=>get.name(held)===name),0);
                        return 8-get.value(card,player)+blocked*1.25;
                    }).forResult();
                    if (result?.cards?.length) {
                        await player.showCards(result.cards, '梦境门扉');
                        await player.addGaiPai(result.cards, player, 'bnzz_fz_meng', true);
                    }
                }
            } finally {
                player.removeSkill('bnzz_fz_mengJingMenFei_hold');
                if (player.isIn()) await player.qiPai();
            }
        },
        ai: { baoShi: true },
        group: 'bnzz_fz_mengJingMenFei_clear',
        subSkill: {
            clear: {
                audio: false, forced: true, popup: false, trigger: { player: 'xingDongBegin' },
                filter(event, player) { return player.hasGaiPai('bnzz_fz_meng'); },
                async content(event, trigger, player) { await player.discard(player.getGaiPai('bnzz_fz_meng'), 'bnzz_fz_meng').set('visible', true); }
            },
            hold: { charlotte: true, mod: { maxHandcardFinal() { return Infinity; } } }
        }
    },
    bnzz_fz_meng: {
        intro: { name: '梦', content: 'gaiPai', markcount: 'gaiPai', show: true, max: Infinity },
        markimage: bnzzFzMarkImage('meng'),
        global: 'bnzz_fz_meng_lock',
        onremove(player) { const cards = player.getGaiPai('bnzz_fz_meng'); if (cards.length) player.loseToDiscardpile(cards); }
    },
    bnzz_fz_meng_lock: {
        blocked(card, player) {
            const hand = player.getCards('hs');
            const materials = Array.isArray(card.cards) ? card.cards : [];
            const selecting = _status.event?.player === player && ['chooseToUse', 'chooseToRespond', 'yingZhan', 'gongJi', 'faShu'].includes(_status.event.name);
            const fromHand = hand.includes(card) || materials.some(c => hand.includes(c)) ||
                (selecting && ui.selected.cards.some(c => hand.includes(c)));
            if (!fromHand) return false;
            return game.hasPlayer(owner => owner.side !== player.side && owner.hasSkill('bnzz_fz_meng') &&
                owner.getGaiPai('bnzz_fz_meng').some(c => get.name(c) === get.name(card)));
        },
        mod: {
            cardEnabled(card, player) { if (lib.skill.bnzz_fz_meng_lock.blocked(card, player)) return false; },
            cardRespondable(card, player) { if (lib.skill.bnzz_fz_meng_lock.blocked(card, player)) return false; }
        }
    },
    bnzz_fz_lingHun: { markimage: bnzzFzMarkImage('lingHun'), intro: { name: '灵魂', content: 'mark', max: 6 }, onremove: 'storage' },
    bnzz_fz_jingHun: { markimage: bnzzFzMarkImage('jingHun'), intro: { name: '精魂', content: 'mark', max: 6 }, onremove: 'storage' }
});
Object.assign(translate, {
    bnzz_fz_siShen: '死神', bnzz_fz_siShen_name: '忒洛希尔',
    bnzz_fz_jiSuZhiLian: '被动【寄宿之镰】', bnzz_fz_jiSuZhiLian_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（你造成伤害时③）</span>可以将1<span style=\"color:#655078\">【灵魂】</span>转换为1<span style=\"color:#9A7027\">【精魂】</span>，不视为移除。",
    bnzz_fz_lingHunTiQu: '被动【灵魂提取】', bnzz_fz_lingHunTiQu_info: '（行动阶段结束时）+1【灵魂】；（每次移除【灵魂】时）+1【精魂】。',
    bnzz_fz_yanMieZhan: '响应【湮灭斩】', bnzz_fz_yanMieZhan_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（主动攻击命中时②，移除（X+2）</span><span style=\"color:#655078\">【灵魂】</span><span style=\"color:#E6B85C\">）</span>本次攻击伤害+X。",
    bnzz_fz_lingHunJiaoYi: '法术【灵魂交易】', bnzz_fz_lingHunJiaoYi_info: '（弃2张法术牌【展示】，移除1【精魂】）目标角色+1【水晶】。',
    bnzz_fz_feiZhanGuiWei: '响应【绯斩·归位】', bnzz_fz_feiZhanGuiWei_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（行动阶段开始前）</span>可以对自己造成1点法术伤害③。<br><span style=\"color:#E6B85C\">（若已【横置】）</span>对目标角色造成1点攻击伤害③并【重置】；<span style=\"color:#E6B85C\">（若你额外移除1</span><span style=\"color:#9A7027\">【精魂】</span><span style=\"color:#E6B85C\">）</span>使本次攻击伤害+1。",
    bnzz_fz_mengYanYinDao: '响应【梦魇引导】', bnzz_fz_mengYanYinDao_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（对目标角色造成伤害时③，将X张</span><span style=\"color:#8C6AA6\">【梦】</span><span style=\"color:#E6B85C\">交给该角色，X不超过本次伤害）</span>本次伤害-X。",
    bnzz_fz_xingHongHuGuang: '法术【猩红弧光】', bnzz_fz_xingHongHuGuang_info: "<!--diy-skill-description--><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（未【横置】）</span>【横置】，可以选择一个方向以2:1转换<span style=\"color:#655078\">【灵魂】</span>与<span style=\"color:#9A7027\">【精魂】</span>，对目标对手造成1点攻击伤害③。",
    bnzz_fz_mengJingMenFei: '启动【梦境门扉】', bnzz_fz_mengJingMenFei_info: "<!--diy-skill-description--><span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">（移除1</span><span style=\"color:#9A7027\">【精魂】</span><span style=\"color:#E6B85C\">，弃2张同系手牌【展示】）</span>摸2张牌，将2张手牌【展示】并置为<span style=\"color:#8C6AA6\">【梦】</span>；所有对手不能从手中打出或使用与<span style=\"color:#8C6AA6\">【梦】</span>同名的牌。<br><span style=\"color:#E6B85C\">（你的行动阶段开始后）</span>移除所有<span style=\"color:#8C6AA6\">【梦】</span>。",
    bnzz_fz_meng: '【梦】', bnzz_fz_meng_info: '展示型盖牌，无上限。',
    bnzz_fz_lingHun: '【灵魂】', bnzz_fz_lingHun_info: "<!--diy-skill-description-->专属指示物，与<span style=\"color:#9A7027\">【精魂】</span>共用6点上限。",
    bnzz_fz_jingHun: '【精魂】', bnzz_fz_jingHun_info: "<!--diy-skill-description-->专属指示物，与<span style=\"color:#655078\">【灵魂】</span>共用6点上限。"
});
characters.bnzz_fz_siShen = ['bnzz_fz_siShen_name', 'xueGroup', 5, ['bnzz_fz_jiSuZhiLian', 'bnzz_fz_lingHunTiQu', 'bnzz_fz_yanMieZhan', 'bnzz_fz_lingHunJiaoYi', 'bnzz_fz_feiZhanGuiWei', 'bnzz_fz_mengYanYinDao', 'bnzz_fz_xingHongHuGuang', 'bnzz_fz_mengJingMenFei', 'bnzz_fz_meng', 'bnzz_fz_lingHun', 'bnzz_fz_jingHun'], []];


// 兽灵影刺·奇拉。此片段只依赖外层 lib/game/ui/get/ai/_status。
const qila_mark = 'bnzz_fz_siZhao';
const qila_blood = 'bnzz_fz_shiXueZhiRen';
const qila_lock = 'bnzz_fz_gaoSuShanBi_zhuangTai';

function qila_parent(event) {
    return event && (typeof event.getParent === 'function' ? event.getParent() : event.parent);
}

// 主动攻击并不都属于攻击行动；也不能继承外层 useCard/useSkill 的行动标记。
function qila_attackAction(event, player) {
    if (!event || event.player !== player || event.yingZhan === true) return null;
    const seen = new Set();
    for (let current = event; current && !seen.has(current); current = qila_parent(current)) {
        seen.add(current);
        if (current !== event && (current.name === 'useCard' || current.name === 'useSkill')) return null;
        if (current.action === true) return current.player === player ? current : null;
        if (current.name === 'xingDong' || current.name === 'phase') return null;
    }
    return null;
}

function qila_phase(event) {
    const seen = new Set();
    for (let current = event; current && !seen.has(current); current = qila_parent(current)) {
        seen.add(current);
        if (current.name === 'phase') return current;
    }
    return null;
}

function qila_bloodCount(player, event) {
    const phase = qila_phase(event);
    return _status.currentPhase === player && phase && phase.player === player &&
        player._bnzzFzQilaBloodPhase === phase ? Number(player.storage[qila_blood] || 0) : 0;
}

// 仅限制正在选择的额外行动。行动内部的响应、应战和嵌套攻击不继承限制。
function qila_restrictedAction(player) {
    const seen = new Set();
    for (let current = _status.event; current && !seen.has(current); current = qila_parent(current)) {
        seen.add(current);
        if (current.name === 'useCard' || current.name === 'useSkill') return null;
        if (current.action === true) {
            return current.player === player && current.bnzz_fz_qilaSuit ? current : null;
        }
        if (current.name === 'xingDong' || current.name === 'phase') return null;
    }
    return null;
}

function qila_dodgeCards(player, cards) {
    if (cards?.length !== 2 || cards[0] === cards[1]) return false;
    const hand = player.getCards('h');
    return cards.every(card => hand.includes(card) && lib.filter.cardDiscardable(card, player, 'bnzz_fz_gaoSuShanBi')) &&
        get.xiBie(cards[0]) === get.xiBie(cards[1]) && cards.some(card => get.type(card) === 'faShu');
}

Object.assign(skills, {
    bnzz_fz_shiXueZhiRen: {
        audio: false,
        trigger: { source: 'gongJiMingZhong' },
        forced: true,
        filter(event, player) {
            const phase = qila_phase(event);
            return _status.currentPhase === player && phase && phase.player === player;
        },
        async content(event, trigger, player) {
            const phase = qila_phase(trigger);
            if (player._bnzzFzQilaBloodPhase !== phase) player.storage[qila_blood] = 0;
            player._bnzzFzQilaBloodPhase = phase;
            // 已确认：每次命中累加1层；本次命中不追溯增加本次攻击伤害。
            const count = Number(player.storage[qila_blood] || 0) + 1;
            game.broadcastAll(function (target, skill, value) {
                target.storage[skill] = value;
                target.markSkill(skill, null, null, true);
            }, player, qila_blood, count);
            player.syncStorage(qila_blood);
        },
        markimage: bnzzFzMarkImage('shiXueZhiRen'),
        intro: {
            content(storage) { return '本回合后续主动攻击伤害额外+' + Number(storage || 0); },
        },
        onremove(player) {
            delete player._bnzzFzQilaBloodPhase;
            game.broadcastAll(function (target, skill) {
                delete target.storage[skill];
                target.unmarkSkill(skill, true);
            }, player, qila_blood);
            game.addVideo('storage', player, [qila_blood, 0]);
        },
        group: ['bnzz_fz_shiXueZhiRen_zengShang', 'bnzz_fz_shiXueZhiRen_weiMingZhong', 'bnzz_fz_shiXueZhiRen_qingLi'],
    },
    bnzz_fz_shiXueZhiRen_zengShang: {
        audio: false,
        trigger: { player: 'gongJiSheZhi' },
        forced: true,
        popup: false,
        filter(event, player) { return event.yingZhan !== true && qila_bloodCount(player, event) > 0; },
        async content(event, trigger, player) { trigger.changeDamageNum(qila_bloodCount(player, trigger)); },
    },
    bnzz_fz_shiXueZhiRen_weiMingZhong: {
        audio: false,
        trigger: { source: 'gongJiWeiMingZhong' },
        forced: true,
        filter(event) { return event.yingZhan !== true; },
        async content(event, trigger, player) { await player.addZhiShiWu(qila_mark, 1); },
    },
    bnzz_fz_shiXueZhiRen_qingLi: {
        audio: false,
        charlotte: true,
        trigger: { global: ['phaseBefore', 'phaseAfter'] },
        forced: true,
        popup: false,
        lastDo: true,
        priority: -100,
        filter(event, player) { return !!player.storage[qila_blood] || !!player._bnzzFzQilaBloodPhase; },
        async content(event, trigger, player) {
            delete player._bnzzFzQilaBloodPhase;
            game.broadcastAll(function (target, skill) {
                delete target.storage[skill];
                target.unmarkSkill(skill, true);
            }, player, qila_blood);
            game.addVideo('storage', player, [qila_blood, 0]);
        },
    },
    bnzz_fz_kuangFengZhouYu: {
        audio: false,
        trigger: { player: 'gongJiEnd' },
        usable: 1,
        filter(event, player) { return !!qila_attackAction(event, player); },
        check(event, player) {
            const sameSuitAttack=player.countCards('h',card=>get.type(card)==='gongJi'&&get.xiBie(card)===get.xiBie(event.card)&&player.hasUseTargetXingBei(card))>0;
            return sameSuitAttack||player.countCards('h')<player.getHandcardLimit()-1;
        },
        async content(event, trigger, player) {
            const suit = get.xiBie(trigger.card);
            await player.draw(1);
            player.addExtraXingDong({
                xingDong: 'gongJi',
                forced: true,
                bnzz_fz_qilaSuit: suit,
                prompt: '狂风骤雨：' + get.translation(suit) + '系【攻击行动】',
                filterCard(card, currentPlayer, currentEvent) {
                    const choice = currentEvent || _status.event;
                    return get.type(card) === 'gongJi' && get.xiBie(card) === choice.bnzz_fz_qilaSuit &&
                        lib.filter.cardEnabled(card, currentPlayer, 'forceEnable');
                },
                filterTarget(card, currentPlayer, target) {
                    return get.type(card) === 'gongJi' && get.xiBie(card) === _status.event.bnzz_fz_qilaSuit &&
                        lib.filter.targetEnabled(card, currentPlayer, target);
                },
                // 核心将 oncard 传到 useCard；记录实际额外行动的系列而不依赖外层闭包。
                oncard(card) {
                    const attack = _status.event;
                    const choice = attack.getParent();
                    attack.customArgs = attack.customArgs || {};
                    attack.customArgs.bnzz_fz_qilaSuit = choice.bnzz_fz_qilaSuit;
                },
            });
            game.log(player, '额外+1' + get.translation(suit) + '系【攻击行动】');
        },
        group: 'bnzz_fz_kuangFengZhouYu_xianZhi',
    },
    bnzz_fz_kuangFengZhouYu_xianZhi: {
        charlotte: true,
        mod: {
            cardEnabled(card, player) {
                const action = qila_restrictedAction(player);
                if (action && (get.type(card) !== 'gongJi' || get.xiBie(card) !== action.bnzz_fz_qilaSuit)) return false;
            },
            // viewAs技能可以替换filterCard/filterTarget；仍按最终虚拟攻击牌判断系列。
            playerEnabled(card, player) {
                const action = qila_restrictedAction(player);
                if (action && (get.type(card) !== 'gongJi' || get.xiBie(card) !== action.bnzz_fz_qilaSuit)) return false;
            },
        },
    },
    bnzz_fz_siZhaoJueMing: {
        audio: false,
        trigger: { player: 'gongJiBefore' },
        filter(event, player) { return event.yingZhan !== true && player.countZhiShiWu(qila_mark) >= 3; },
        check(event, player) {
            return player.countCards('h') < player.getHandcardLimit() || event.canYingZhan !== false;
        },
        async content(event, trigger, player) {
            await player.removeZhiShiWu(qila_mark, 3);
            trigger.wuFaYingZhan();
            trigger.customArgs = trigger.customArgs || {};
            trigger.customArgs.bnzz_fz_siZhaoJueMing = true;
        },
        group: 'bnzz_fz_siZhaoJueMing_mingZhong',
    },
    bnzz_fz_siZhaoJueMing_mingZhong: {
        audio: false,
        trigger: { source: 'gongJiMingZhong' },
        forced: true,
        popup: false,
        filter(event) { return event.yingZhan !== true && event.customArgs?.bnzz_fz_siZhaoJueMing === true; },
        async content(event, trigger, player) {
            delete trigger.customArgs.bnzz_fz_siZhaoJueMing;
            const num = player.getHandcardLimit() - player.countCards('h');
            if (num > 0) await player.draw(num);
        },
    },
    bnzz_fz_gaoSuShanBi: {
        audio: false,
        trigger: { target: 'shouDaoGongJi' },
        usable: 1,
        priority: 10,
        filter(event, player) {
            return event.target === player && !player.hasSkill(qila_lock) &&
                !(event.canYingZhan === false && event.canShengGuang === false && event.canShengDun === false);
        },
        check(event,player){
            const incoming=Math.max(1,Number(event.damageNum)||Number(event.num)||1);
            const source=event.player;
            return !!source&&source.side!==player.side&&(player.hp<=incoming||incoming>=2&&player.countCards('h')>3);
        },
        async cost(event, trigger, player) {
            const result = await player.chooseCard('h', 2, '高速闪避：弃2张含有法术牌的同系牌【展示】，抵挡此次攻击', function (card, currentPlayer) {
                if (!lib.filter.cardDiscardable(card, currentPlayer, 'bnzz_fz_gaoSuShanBi')) return false;
                const selected = ui.selected.cards;
                if (selected.length) {
                    return get.xiBie(card) === get.xiBie(selected[0]) &&
                        (get.type(card) === 'faShu' || get.type(selected[0]) === 'faShu');
                }
                return currentPlayer.getCards('h').some(other => other !== card &&
                    lib.filter.cardDiscardable(other, currentPlayer, 'bnzz_fz_gaoSuShanBi') &&
                    get.xiBie(other) === get.xiBie(card) &&
                    (get.type(other) === 'faShu' || get.type(card) === 'faShu'));
            }).set('complexCard', true).set('filterOk', function () {
                const cards = ui.selected.cards;
                return cards.length === 2 && get.xiBie(cards[0]) === get.xiBie(cards[1]) && cards.some(card => get.type(card) === 'faShu');
            }).set('ai', card => 7 - get.value(card)).forResult();
            event.result = result?.bool && lib.skill.bnzz_fz_gaoSuShanBi.filter(trigger, player) &&
                qila_dodgeCards(player, result.cards) ? result : { bool: false };
        },
        async content(event, trigger, player) {
            const cards = event.cards;
            if (!lib.skill.bnzz_fz_gaoSuShanBi.filter(trigger, player) || !qila_dodgeCards(player, cards)) return;
            const source = trigger.player;
            await player.discard(cards).set('showCards', true);
            trigger.weiMingZhong();
            trigger.canYingZhan = false;
            trigger.canShengGuang = false;
            trigger.canShengDun = false;
            player.addSkill(qila_lock);
            await player.hengZhi();
            // weiMingZhong只清除target；完整抵挡必须补发攻击未命中②。
            const miss = game.createEvent('bnzz_fz_gaoSuShanBi_weiMingZhong', false);
            miss.player = player;
            miss.source = source;
            miss.card = trigger.card;
            miss.cards = trigger.cards;
            miss.customArgs = trigger.customArgs;
            miss.yingZhan = trigger.yingZhan;
            miss.cause = 'bnzz_fz_gaoSuShanBi';
            miss.causeCard = cards[0];
            miss.setContent(async function (event) { await event.trigger('gongJiWeiMingZhong'); });
            await miss;
        },
    },
    bnzz_fz_gaoSuShanBi_zhuangTai: {
        audio: false,
        charlotte: true,
        mark: true,
        markimage: bnzzFzMarkImage('gaoSuShanBi'),
        intro: { content: '不能发动【高速闪避】和【暗影夹击】；你的回合开始前【重置】并解除此限制。' },
        trigger: { player: 'phaseBefore' },
        forced: true,
        popup: false,
        firstDo: true,
        priority: 100,
        async content(event, trigger, player) {
            player.removeSkill(qila_lock);
            await player.chongZhi();
        },
    },
    bnzz_fz_tuXiMoSha: {
        audio: false,
        trigger: { player: 'gongJiEnd' },
        usable: 1,
        filter(event, player) { return !!qila_attackAction(event, player) && player.canBiShaShuiJing(); },
        check(event, player) { return player.countCards('h', card => get.type(card) === 'gongJi' && player.hasUseTargetXingBei(card)) > 0; },
        async content(event, trigger, player) {
            await player.removeBiShaShuiJing();
            player.addGongJi();
        },
        ai: { shuiJing: true },
    },
    bnzz_fz_anYingJiaJi: {
        audio: false,
        trigger: { global: 'gongJiMingZhong' },
        usable: 1,
        filter(event, player) {
            return event.player && event.player !== player && event.player.side === player.side &&
                event.yingZhan !== true && !!event.target && player.canBiShaBaoShi() && !player.hasSkill(qila_lock);
        },
        check(event, player) { return event.target.side !== player.side&&get.damageEffect2(event.target,player,2)>0.7; },
        async content(event, trigger, player) {
            const target = trigger.target;
            await player.removeBiShaBaoShi();
            await target.damage(2, player, 'nocard');
            await player.draw(1);
            await player.addZhiShiWu(qila_mark, 1);
        },
        ai: { baoShi: true },
    },
    bnzz_fz_siZhao: {
        markimage: bnzzFzMarkImage('siZhao'),
        intro: { name: '死兆', content: 'mark', max: 3 },
        onremove: 'storage',
    },
});

Object.assign(translate, {
    bnzz_fz_shouLingYingCi: '兽灵影刺',
    bnzz_fz_shouLingYingCi_name: '奇拉',
    bnzz_fz_shiXueZhiRen: '被动【嗜血之刃】',
    bnzz_fz_shiXueZhiRen_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（你的回合内，每次攻击命中时②）</span>本回合后续的主动攻击伤害累计额外+1；<br><span style=\"color:#E6B85C\">（主动攻击未命中时②）</span>+1<span style=\"color:#A13F32\">【死兆】</span>。",
    bnzz_fz_shiXueZhiRen_zengShang: '嗜血之刃',
    bnzz_fz_shiXueZhiRen_weiMingZhong: '嗜血之刃',
    bnzz_fz_shiXueZhiRen_qingLi: '嗜血之刃',
    bnzz_fz_kuangFengZhouYu: '响应【狂风骤雨】',
    bnzz_fz_kuangFengZhouYu_info: "【回合限定】<!--diy-skill-description--><span style=\"color:#E6B85C\">（【攻击行动】结束时）</span>摸1张牌，+1同系【攻击行动】。",
    bnzz_fz_kuangFengZhouYu_xianZhi: '狂风骤雨',
    bnzz_fz_siZhaoJueMing: '响应【死兆绝命】',
    bnzz_fz_siZhaoJueMing_info: "<!--diy-skill-description--><span style=\"color:#E6B85C\">（主动攻击前①，移除3</span><span style=\"color:#A13F32\">【死兆】</span><span style=\"color:#E6B85C\">）</span>本次攻击无法应战；<span style=\"color:#E6B85C\">（命中时②）</span>将手牌补至上限。",
    bnzz_fz_siZhaoJueMing_mingZhong: '死兆绝命',
    bnzz_fz_gaoSuShanBi: '响应【高速闪避】',
    bnzz_fz_gaoSuShanBi_info: "【回合限定】<!--diy-skill-description--><span style=\"color:#E6B85C\">（受到非强制命中的攻击时①，弃2张同系手牌【展示】，其中至少1张为法术牌）</span>抵挡本次攻击，【横置】。此后不能发动【高速闪避】与【暗影夹击】；<span style=\"color:#E6B85C\">（你的回合开始前）</span>【重置】。",
    bnzz_fz_gaoSuShanBi_zhuangTai: '高速闪避',
    bnzz_fz_tuXiMoSha: '响应【突袭抹杀】',
    bnzz_fz_tuXiMoSha_info: "【回合限定】<!--diy-skill-description--><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（【攻击行动】结束时）</span>+1【攻击行动】。",
    bnzz_fz_anYingJiaJi: '响应【暗影夹击】',
    bnzz_fz_anYingJiaJi_info: "【回合限定】<!--diy-skill-description--><span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">（队友主动攻击命中时②）</span>对攻击目标造成2点攻击伤害③，摸1张牌，+1<span style=\"color:#A13F32\">【死兆】</span>。",
    bnzz_fz_siZhao: '死兆',
    bnzz_fz_siZhao_info: "<!--diy-skill-description-->专属指示物，上限为3。",
});

characters.bnzz_fz_shouLingYingCi = ['bnzz_fz_shouLingYingCi_name', 'xueGroup', 4, [
    'bnzz_fz_shiXueZhiRen', 'bnzz_fz_kuangFengZhouYu', 'bnzz_fz_siZhaoJueMing',
    'bnzz_fz_gaoSuShanBi', 'bnzz_fz_tuXiMoSha', 'bnzz_fz_anYingJiaJi', 'bnzz_fz_siZhao',
], []];

    const characterImage = id => 'ext:百年战争·纷争/bnzz_' + id.replace(/^bnzz_fz_/, '') + '.webp';
    const characterTranslate = {};
    for (const [id, data] of Object.entries(characters)) {
        data[4].push(characterImage(id));
        characterTranslate[id] = translate[id];
        characterTranslate[data[0]] = translate[data[0]];
        delete translate[id];
        delete translate[data[0]];
    }
    // 只在展示层着色，README与translate保留相同的触发、费用和效果。
    const fzResourceColors = {
        "水晶": "#0C9CE6",
        "宝石": "#E02B17",
        "灵识": "#8E44AD",
        "活力": "#537D28",
        "追猎": "#A13F32",
        "本源": "#9A7027",
        "季节": "#537D28",
        "萤火": "#9A7027",
        "亡魂": "#655078",
        "奥术": "#8E44AD",
        "元素符文": "#8E44AD",
        "灵基": "#80602C",
        "月书": "#8C6AA6",
        "摇光": "#9A7027",
        "凝视": "#B33D75",
        "梦": "#8C6AA6",
        "灵魂": "#655078",
        "精魂": "#9A7027",
        "死兆": "#A13F32",
        "四象神印": "#9A7027",
        "猎魂烬弹": "#A13F32",
        "亡灵骨龙": "#80602C",
        "重蓄力形态": "#A13F32",
        "异焰形态": "#CB690B",
        "无光形态": "#666666",
        "凝滞形态": "#8C6AA6"
    };
    function formatInfo(text) {
        return text.replace(/（([^（）]*(?:（[^（）]*）[^（）]*)*)）/g, '<span style="color:#e6b85c">（$1）</span>')
            .replace(/【([^【】]+)】/g, (label, name) => fzResourceColors[name]
                ? '<span style="color:' + fzResourceColors[name] + '">' + label + '</span>' : label);
    }
    for (const [key, value] of Object.entries(translate)) {
        if (!key.endsWith('_info') || typeof value !== 'string') continue;
        const id = key.slice(0, -5);
        let info = value;
        for (const label of ['【回合限定】', '【优先响应】']) {
            if (info.includes(label) && translate[id]) {
                if (!translate[id].includes(label)) translate[id] += label;
                info = info.replace(label, '');
            }
        }
        translate[key] = (info.startsWith('<!--diy-skill-description-->') ? info.slice(28) : formatInfo(info));
    }
    translate.bnzz_fz_lieHunJinDan_cardIntro = translate.bnzz_fz_lieHunJinDan_cardEffect;
    translate.bnzz_fz_lieHunJinDan_cardIntro_info = translate.bnzz_fz_lieHunJinDan_cardEffect_info;
    cardTranslate.bnzz_fz_lieHunJinDan_card_info = translate.bnzz_fz_lieHunJinDan_cardEffect_info;
    cardTranslate.bnzz_fz_paiChi_card_info = translate.bnzz_fz_paiChi_info;

    const characterSkillAudio = {
        bnzz_fz_miLingZhiLi: 'audio/skill/chenMoZhiShou/miLingZhiLi.mp3',
        bnzz_fz_lingMeiGanShe: 'audio/skill/chenMoZhiShou/lingMeiGanShe.mp3',
        bnzz_fz_dongChaZhiTong: 'audio/skill/chenMoZhiShou/dongChaZhiTong.mp3',
        bnzz_fz_jiZhiFuKe: 'audio/skill/chenMoZhiShou/jiZhiFuKe.mp3',
        bnzz_fz_guiYuJingMo: 'audio/skill/chenMoZhiShou/guiYuJingMo.mp3',
        bnzz_fz_reShen: 'audio/skill/shouLingTanXianJia/reShen.mp3',
        bnzz_fz_maoMaoQuan: 'audio/skill/shouLingTanXianJia/maoMaoQuan.mp3',
        bnzz_fz_maoTiaoBu: 'audio/skill/shouLingTanXianJia/maoTiaoBu.mp3',
        bnzz_fz_fanDaQuan: 'audio/skill/shouLingTanXianJia/fanDaQuan.mp3',
        bnzz_fz_maoLiuShi: 'audio/skill/shouLingTanXianJia/maoLiuShi.mp3',
        bnzz_fz_hongMingQuan: 'audio/skill/shouLingTanXianJia/hongMingQuan.mp3',
        bnzz_fz_xuLi: 'audio/skill/chiChuiDouShi/xuLi.mp3',
        bnzz_fz_zhongJi: 'audio/skill/chiChuiDouShi/zhongJi.mp3',
        bnzz_fz_zhenDangChongJi: 'audio/skill/chiChuiDouShi/zhenDangChongJi.mp3',
        bnzz_fz_qianJunChui: 'audio/skill/chiChuiDouShi/qianJunChui.mp3',
        bnzz_fz_wuJinZhuiZhu: 'audio/skill/heiGuangLieRen/wuJinZhuiZhu.mp3',
        bnzz_fz_shenYuanLiRen: 'audio/skill/heiGuangLieRen/shenYuanLiRen.mp3',
        bnzz_fz_huiGuiBenYuan: 'audio/skill/heiGuangLieRen/huiGuiBenYuan.mp3',
        bnzz_fz_lieHunJinDan: 'audio/skill/heiGuangLieRen/lieHunJinDan.mp3',
        bnzz_fz_geLieYiShan: 'audio/skill/heiGuangLieRen/geLieYiShan.mp3',
        bnzz_fz_siZhiXiuYin: 'audio/skill/heiGuangLieRen/siZhiXiuYin.mp3',
        bnzz_fz_shiJieJiangLin: 'audio/skill/siJiLvHu/shiJieJiangLin.mp3',
        bnzz_fz_huiXuanShanWu: 'audio/skill/siJiLvHu/huiXuanShanWu.mp3',
        bnzz_fz_shiJieSiFeng: 'audio/skill/siJiLvHu/shiJieSiFeng.mp3',
        bnzz_fz_yuanSuYongDong: 'audio/skill/siJiLvHu/yuanSuYongDong.mp3',
        bnzz_fz_shiJieLengJing: 'audio/skill/siJiLvHu/shiJieLengJing.mp3',
        bnzz_fz_tanZhiHeiAn: 'audio/skill/tiDengRen/tanZhiHeiAn.mp3',
        bnzz_fz_zhiYinWeiGuang: 'audio/skill/tiDengRen/zhiYinWeiGuang.mp3',
        bnzz_fz_huiGuangYiSan: 'audio/skill/tiDengRen/huiGuangYiSan.mp3',
        bnzz_fz_yingHuoNingZhao: 'audio/skill/tiDengRen/yingHuoNingZhao.mp3',
        bnzz_fz_guangMangXiaoShi: 'audio/skill/tiDengRen/guangMangXiaoShi.mp3',
        bnzz_fz_fuXiu: 'audio/skill/zangHunZhe/fuXiu.mp3',
        bnzz_fz_zangHun: 'audio/skill/zangHunZhe/zangHun.mp3',
        bnzz_fz_huanHun: 'audio/skill/zangHunZhe/huanHun.mp3',
        bnzz_fz_longJi: 'audio/skill/zangHunZhe/longJi.mp3',
        bnzz_fz_hunJi: 'audio/skill/zangHunZhe/hunJi.mp3',
        bnzz_fz_zhuanHun: 'audio/skill/zangHunZhe/zhuanHun.mp3',
        bnzz_fz_suXingYiZhi: 'audio/skill/zangHunZhe/suXingYiZhi.mp3',
        bnzz_fz_jiNengZhiShi: 'audio/skill/aoShuZhiHun/jiNengZhiShi.mp3',
        bnzz_fz_mingXiang: 'audio/skill/aoShuZhiHun/mingXiang.mp3',
        bnzz_fz_mingLiCaoKong: 'audio/skill/aoShuZhiHun/mingLiCaoKong.mp3',
        bnzz_fz_aoNengGuanShu: 'audio/skill/aoShuZhiHun/aoNengGuanShu.mp3',
        bnzz_fz_aoShuChongQi: 'audio/skill/aoShuZhiHun/aoShuChongQi.mp3',
        bnzz_fz_aoShuQianFan: 'audio/skill/aoShuZhiHun/aoShuQianFan.mp3',
        bnzz_fz_paiChi_begin: 'audio/skill/aoShuZhiHun/paiChi.mp3',
        bnzz_fz_shenShiZhiYi: 'audio/skill/siXiangShenShi/shenShiZhiYi.mp3',
        bnzz_fz_lingHunTongDiao: 'audio/skill/siXiangShenShi/lingHunTongDiao.mp3',
        bnzz_fz_siXiangJieFang: 'audio/skill/siXiangShenShi/siXiangJieFang.mp3',
        bnzz_fz_shenShiChuanDao: 'audio/skill/siXiangShenShi/shenShiChuanDao.mp3',
        bnzz_fz_lianJieYiShi: 'audio/skill/siXiangShenShi/lianJieYiShi.mp3',
        bnzz_fz_siXiangJiaoTi: 'audio/skill/siXiangShenShi/siXiangJiaoTi.mp3',
        bnzz_fz_shenYinJiaHu: 'audio/skill/siXiangShenShi/shenYinJiaHu.mp3',
        bnzz_fz_shenYin_feng: 'audio/skill/siXiangShenShi/qingLongJiaHu.mp3',
        bnzz_fz_shenYin_di: 'audio/skill/siXiangShenShi/baiHuJiaHu.mp3',
        bnzz_fz_shenYin_huo: 'audio/skill/siXiangShenShi/zhuQueJiaHu.mp3',
        bnzz_fz_shenYin_shui: 'audio/skill/siXiangShenShi/xuanWuJiaHu.mp3',
        bnzz_fz_shanYaoMingKe: 'audio/skill/fuWenXueZhe/shanYaoMingKe.mp3',
        bnzz_fz_fuWenChongZhi: 'audio/skill/fuWenXueZhe/fuWenChongZhi.mp3',
        bnzz_fz_shenKongHuiXiang: 'audio/skill/fuWenXueZhe/shenKongHuiXiang.mp3',
        bnzz_fz_fuWenKeYin: 'audio/skill/fuWenXueZhe/fuWenKeYin.mp3',
        bnzz_fz_tianGuangShiZi: 'audio/skill/fuWenXueZhe/tianGuangShiZi.mp3',
        bnzz_fz_yuanSuChongYing: 'audio/skill/fuWenXueZhe/yuanSuChongYing.mp3',
        bnzz_fz_yiGouChongDao: 'audio/skill/fuWenXueZhe/yiGouChongDao.mp3',
        bnzz_fz_yuanSuTiaoHe: 'audio/skill/fuWenXueZhe/yuanSuTiaoHe.mp3',
        bnzz_fz_fuWenJiHuo: 'audio/skill/fuWenXueZhe/fuWenJiHuo.mp3',
        bnzz_fz_shenFaZuiZhuang: 'audio/skill/shengDianFaGuan/shenFaZuiZhuang.mp3',
        bnzz_fz_zhiXingChengXu: 'audio/skill/shengDianFaGuan/zhiXingChengXu.mp3',
        bnzz_fz_lianZuoChengChu: 'audio/skill/shengDianFaGuan/lianZuoChengChu.mp3',
        bnzz_fz_jiEDuanZui: 'audio/skill/shengDianFaGuan/jiEDuanZui.mp3',
        bnzz_fz_yiDuanZhongJie: 'audio/skill/shengDianFaGuan/yiDuanZhongJie.mp3',
        bnzz_fz_tianQiZhiShu: 'audio/skill/shengDianFaGuan/tianQiZhiShu.mp3',
        bnzz_fz_yuanChuShuShi: 'audio/skill/yuanChuJingLing/yuanChuShuShi.mp3',
        bnzz_fz_diCengFuXie: 'audio/skill/yuanChuJingLing/diCengFuXie.mp3',
        bnzz_fz_zaiShengZhiXue: 'audio/skill/yuanChuJingLing/zaiShengZhiXue.mp3',
        bnzz_fz_chaoXianNingZhi: 'audio/skill/yuanChuJingLing/chaoXianNingZhi.mp3',
        bnzz_fz_shiKongJuanTu: 'audio/skill/yuanChuJingLing/shiKongJuanTu.mp3',
        bnzz_fz_hunYuZhiBi: 'audio/skill/yaoGuangShiZhe/hunYuZhiBi.mp3',
        bnzz_fz_yaoGuangShouHu: 'audio/skill/yaoGuangShiZhe/yaoGuangShouHu.mp3',
        bnzz_fz_lingHunJiaoRong: 'audio/skill/yaoGuangShiZhe/lingHunJiaoRong.mp3',
        bnzz_fz_yaoGuangJiangLin: 'audio/skill/yaoGuangShiZhe/yaoGuangJiangLin.mp3',
        bnzz_fz_guangHuiDianRan: 'audio/skill/yaoGuangShiZhe/guangHuiDianRan.mp3',
        bnzz_fz_rongHunBuQue: 'audio/skill/yaoGuangShiZhe/rongHunBuQue.mp3',
        bnzz_fz_yaoGuangBaoLie: 'audio/skill/yaoGuangShiZhe/yaoGuangBaoLie.mp3',
        bnzz_fz_miFaDongCha: 'audio/skill/heiYaMoYi/miFaDongCha.mp3',
        bnzz_fz_niZhuanQiShu: 'audio/skill/heiYaMoYi/niZhuanQiShu.mp3',
        bnzz_fz_yongHengZhiXue: 'audio/skill/heiYaMoYi/yongHengZhiXue.mp3',
        bnzz_fz_huanXiangChongXian: 'audio/skill/heiYaMoYi/huanXiangChongXian.mp3',
        bnzz_fz_qiGuiXunYing: 'audio/skill/heiYaMoYi/qiGuiXunYing.mp3',
        bnzz_fz_ruoDianKanPo: 'audio/skill/heiYaMoYi/ruoDianKanPo.mp3',
        bnzz_fz_shiXueZhiRen: 'audio/skill/shouLingYingCi/shiXueZhiRen.mp3',
        bnzz_fz_kuangFengZhouYu: 'audio/skill/shouLingYingCi/kuangFengZhouYu.mp3',
        bnzz_fz_siZhaoJueMing: 'audio/skill/shouLingYingCi/siZhaoJueMing.mp3',
        bnzz_fz_gaoSuShanBi: 'audio/skill/shouLingYingCi/gaoSuShanBi.mp3',
        bnzz_fz_tuXiMoSha: 'audio/skill/shouLingYingCi/tuXiMoSha.mp3',
        bnzz_fz_anYingJiaJi: 'audio/skill/shouLingYingCi/anYingJiaJi.mp3',
        bnzz_fz_jiSuZhiLian: 'audio/skill/siShen/jiSuZhiLian.mp3',
        bnzz_fz_lingHunTiQu: 'audio/skill/siShen/lingHunTiQu.mp3',
        bnzz_fz_yanMieZhan: 'audio/skill/siShen/yanMieZhan.mp3',
        bnzz_fz_lingHunJiaoYi: 'audio/skill/siShen/lingHunJiaoYi.mp3',
        bnzz_fz_feiZhanGuiWei: 'audio/skill/siShen/feiZhanGuiWei.mp3',
        bnzz_fz_mengYanYinDao: 'audio/skill/siShen/mengYanYinDao.mp3',
        bnzz_fz_xingHongHuGuang: 'audio/skill/siShen/xingHongHuGuang.mp3',
        bnzz_fz_mengJingMenFei: 'audio/skill/siShen/mengJingMenFei.mp3'
    };
    for (const technique of [...mana_attackTechniques, ...mana_spellTechniques]) {
        characterSkillAudio['bnzz_fz_shiKongJuanTu_' + technique] = characterSkillAudio.bnzz_fz_shiKongJuanTu;
    }
    const voiceActions = ['gouMai', 'tiLian', 'heCheng'];
    const actionVoiceFolders = {
        bnzz_fz_chenMoZhiShou: 'chenMoZhiShou',
        bnzz_fz_shouLingTanXianJia: 'shouLingTanXianJia',
        bnzz_fz_chiChuiDouShi: 'chiChuiDouShi',
        bnzz_fz_heiGuangLieRen: 'heiGuangLieRen',
        bnzz_fz_siJiLvHu: 'siJiLvHu',
        bnzz_fz_tiDengRen: 'tiDengRen',
        bnzz_fz_zangHunZhe: 'zangHunZhe',
        bnzz_fz_aoShuZhiHun: 'aoShuZhiHun',
        bnzz_fz_siXiangShenShi: 'siXiangShenShi',
        bnzz_fz_fuWenXueZhe: 'fuWenXueZhe',
        bnzz_fz_shengDianFaGuan: 'shengDianFaGuan',
        bnzz_fz_yuanChuJingLing: 'yuanChuJingLing',
        bnzz_fz_yaoGuangShiZhe: 'yaoGuangShiZhe',
        bnzz_fz_heiYaMoYi: 'heiYaMoYi',
        bnzz_fz_shouLingYingCi: 'shouLingYingCi',
        bnzz_fz_siShen: 'siShen'
    };
    function actionVoiceFolder(player) {
        const id = [player.name, player.name1, player.name2].find(name => Object.hasOwn(actionVoiceFolders, name));
        return actionVoiceFolders[id];
    }
    function setCharacterVoiceAudio(enabled) {
        for (const [id, file] of Object.entries(characterSkillAudio)) {
            const audio = enabled ? 'ext:百年战争·纷争/' + file : false;
            skills[id].audio = audio;
            if (lib.skill[id]) lib.skill[id].audio = audio;
        }
    }
    for (const id of Object.keys(characterSkillAudio)) {
        // The core caches static skill audio. Read the current setting on every activation.
        skills[id].logAudio = () => skills[id].audio;
    }
    for (const id of ['bnzz_fz_shenYin_feng','bnzz_fz_shenYin_di','bnzz_fz_shenYin_huo','bnzz_fz_shenYin_shui']) {
        // Playback comes from the resolved effect rather than the core's pre-effect log.
        skills[id].logAudio = effect => effect === true && skills[id].audio;
    }
    return {
        name: '百年战争·纷争', version: '0.1.3-dev', connect: true, editable: false,
        content: function () {}, help: {},
        config: {
            voiceAudio: {
                name: '角色语音', init: true,
                intro: '控制本扩展的技能与购买、提炼、合成语音。',
                onclick(enabled) {
                    game.saveExtensionConfig('百年战争·纷争', 'voiceAudio', enabled);
                    setCharacterVoiceAudio(enabled);
                }
            }
        },
        precontent() {
            setCharacterVoiceAudio(game.getExtensionConfig('百年战争·纷争', 'voiceAudio') !== false);
            lib.skill.bnzz_fz_characterActionAudio = {
                audio: false, forced: true, popup: false, charlotte: true, firstDo: true,
                trigger: { player: voiceActions },
                getVoiceFolder: actionVoiceFolder,
                filter(event, player) {
                    return Boolean(actionVoiceFolder(player));
                },
                content(event, trigger, player) {
                    // StepCompiler recompiles this callback without the extension's closure.
                    const folder = lib.skill.bnzz_fz_characterActionAudio.getVoiceFolder(player);
                    if (!folder) return;
                    const path = 'ext:百年战争·纷争/audio/action/' + folder + '/' + event.triggername + '.mp3';
                    game.broadcastAll(function (audioPath, speaker) {
                        if (!lib.config.background_speak || game.getExtensionConfig('百年战争·纷争', 'voiceAudio') === false) return;
                        game.playAudio({ path: audioPath, spatialPlayer: speaker, addVideo: false, onError: function () {} });
                    }, path, player);
                }
            };
            game.addGlobalSkill('bnzz_fz_characterActionAudio');
        },
        package: {
            character: { connect: true, character: characters, translate: characterTranslate },
            skill: { skill: skills, translate: translate },
            card: { card: cards, translate: cardTranslate, list: [] },
            intro: '百年战争系列第二篇，收录16名原创角色及其技能、专属牌与资源机制，呈现五大阵营冲突中的策略交锋与角色协作。',
            author: '北风/蒙牛', diskURL: '', forumURL: '', version: '0.1.3-dev'
        },
        files: {
            character: Object.keys(characters).map(id => 'bnzz_' + id.replace(/^bnzz_fz_/, '') + '.webp'),
            card: [], skill: bnzzFzMarkFiles,
            audio: [...new Set(Object.values(characterSkillAudio)), ...Object.values(actionVoiceFolders).flatMap(folder =>
                voiceActions.map(action => 'audio/action/' + folder + '/' + action + '.mp3'))]
        }
    };
});
