// 百年战争·变局。唯一技能源码；角色规则与实现口径见同目录 README.md。
// 本文件可直接加载，不依赖开发缓存或构建脚本。验证范围见 README。
game.import('extension', function (lib, game, ui, get, ai, _status) {
    'use strict';
    const skills = {}, translate = {}, characters = {}, cards = {}, cardTranslate = {};
    const bnzzBjMarkImage = id => 'extension/百年战争·变局/mark_bnzz_' + id + '.webp';
    const bnzzBjMarkFiles = ['mark_bnzz_xinJian.webp', 'mark_bnzz_hunDunSuoLian.webp', 'mark_bnzz_hunDunSuoLianActive.webp', 'mark_bnzz_huiLu.webp', 'mark_bnzz_jinMoLingYu.webp', 'mark_bnzz_zhou.webp', 'mark_bnzz_weiXingBei.webp', 'mark_bnzz_xuYuan.webp', 'mark_bnzz_poSuiXingChen.webp', 'mark_bnzz_qiHeiXingTuan.webp', 'mark_bnzz_taDian.webp', 'mark_bnzz_riZhaoTaStack.webp', 'mark_bnzz_shenWeiTaStack.webp', 'mark_bnzz_shengJianTaStack.webp', 'mark_bnzz_wanXiangTaStack.webp', 'mark_bnzz_jianYin.webp', 'mark_bnzz_shengYuJieJieDome.webp', 'mark_bnzz_zhuangYao.webp', 'mark_bnzz_wuXinXingTai.webp', 'mark_bnzz_jiaJi.webp', 'mark_bnzz_longYueQiShan.webp', 'mark_bnzz_duSu.webp', 'mark_bnzz_anHun.webp', 'mark_bnzz_fuLing.webp', 'mark_bnzz_baoNueXingTai.webp'];

// 信使·翎
function ling_attack(e,p){
    const seen=new Set();
    while(e&&!seen.has(e)){
        seen.add(e);
        if(e.name==='useCard'&&e.player===p&&e.yingZhan!==true&&get.type(e.card)==='gongJi')return e;
        e=e.getParent?.();
    }
    return null;
}
async function ling_zoneStone(p){
    const opts=['shuiJing','baoShi'].filter(x=>get.zhanJi(p.side).includes(x));if(!opts.length)return false;
    const r=await p.chooseControl(opts).set('prompt','速递：移除我方战绩区1星石').set('ai',()=>0).forResult();
    await p.removeZhanJi(r.control,1);return true;
}
async function bj_place(p,cards,tag,source){
    await p.addGaiPai(cards,tag,source);
    const held=p.getGaiPai(tag),excess=held.length-lib.skill[tag].intro.max;
    if(excess<=0)return;
    const r=await p.chooseCardButton(held,excess,true,get.translation(tag)).set('ai',b=>8-get.value(b.link)).forResult();
    if(tag==='bnzz_bj_huiLu')await messer_discard(p,r.links,false);
    else await p.discard(r.links,tag);
}
async function ling_collect(p,q){
    if(!q?.isIn()||!q.countCards('h'))return;
    const r=await q.chooseToDiscard('h',1,true,'收件：弃1张牌作为信件').set('ai',c=>6-get.value(c)).forResult();
    const c=r.cards?.[0];if(c&&get.position(c,true)==='d')await bj_place(p,c,'bnzz_bj_xinJian',p);
}
function ling_clearExtra(p){
    p.storage.extraXingDong=[];p.storage.gongJi=0;p.storage.faShu=0;p.storage.gongJiOrFaShu=0;
    for(const k of ['extraXingDong','gongJi','faShu','gongJiOrFaShu'])p.syncStorage(k);
}
Object.assign(skills,{
    bnzz_bj_suDi:{
        audio:false,trigger:{player:'gongJiShi'},
        filter(e,p){return e.yingZhan!==true&&get.zhanJi(p.side).length>0;},
        check(e,p){return e.target?.side!==p.side&&e.canYingZhan!==false&&(e.damageNum||2)>1;},
        async content(e,t,p){if(await ling_zoneStone(p)){t.wuFaYingZhan();t.changeDamageNum(-1);}}
    },
    bnzz_bj_shouJian:{
        audio:false,trigger:{source:'gongJiMingZhong'},
        filter(e,p){return e.yingZhan!==true&&e.target?.countCards('h')>0;},
        check(e,p){return e.target?.side!==p.side||e.target.countCards('h')>=e.target.getHandcardLimit();},
        async content(e,t,p){await ling_collect(p,t.target);}
    },
    bnzz_bj_chengFengYuBu:{
        audio:false,usable:1,firstDo:true,priority:500,trigger:{source:'gongJiWeiMingZhong'},
        filter(e,p){return e.yingZhan!==true&&ling_attack(e,p)?.oriTarget?.isIn()&&p.countCards('h')>0;},
        async cost(e,t,p){
            const choice=p.chooseCard('h',1,'乘风驭步：弃风系或地系法术牌，要求原目标弃同系牌，否则取消应战并改为命中',function(c,p){
                return get.type(c)==='faShu'&&['feng','di'].includes(get.xiBie(c))&&lib.filter.cardDiscardable(c,p,'bnzz_bj_chengFengYuBu');
            }).set('ai',c=>8-get.value(c));
            const r=await choice.forResult();
            e.result=r.bool&&r.cards?.length===1&&p.getCards('h').includes(r.cards[0])&&choice.filterCard(r.cards[0],p)?r:{bool:false};
        },
        async content(e,t,p){
            const attack=ling_attack(t,p),c=e.cards?.[0],q=attack?.oriTarget;
            if(!attack||!c||!q?.isIn())return;
            await p.discard(c).set('showCards',true);
            const r=await q.chooseToDiscard('h',1,'乘风驭步：弃1张同系牌，否则原攻击改为命中',function(c){return get.xiBie(c)===_status.event.lingSuit;})
                .set('lingSuit',get.xiBie(c)).set('showCards',true).set('ai',c=>9-get.value(c)).forResult();
            if(r.bool)return;
            // 应战选择及其费用已经完成；取消应战攻击，原攻击继续命中流程。
            let n=t,seen=new Set();
            while(n&&n!==attack&&!seen.has(n)){
                seen.add(n);
                if(n.name==='useCard'&&n.yingZhan===true)n.cancel();
                if(n.name==='_yingZhan')n.finish();
                n=n.getParent?.();
            }
            t.untrigger(true);
            attack.target=q;attack.targets=[q];
            attack.setDamageNum(Math.max(1,(attack.damageNum||0)-1));
            attack.customArgs||={};attack.customArgs.bnzz_bj_chengFengHit=true;
        }
    },
    // 【双头讨伐】等在技能正文中选人，发动日志里没有这些目标。
    bnzz_bj_youQiuBiYing_target:{
        silent:true,forced:true,popup:false,trigger:{global:['chooseTargetAfter','chooseCardTargetAfter']},
        filter(e,p){
            if(!e.result?.bool||!e.result.targets?.includes(p)||e.player===p||e.player.side!==p.side)return false;
            const root=e.getParent(2);
            return ['trigger','useSkill'].includes(root.name)&&root.player===e.player&&root.skill===e.getParent().name;
        },
        async content(e,t,p){
            const root=t.getParent(2);
            (root.bnzzBjLingTargets??=new Set()).add(p);
        }
    },
    bnzz_bj_youQiuBiYing:{
        audio:false,usable:1,group:'bnzz_bj_youQiuBiYing_target',trigger:{global:['logSkill','triggerAfter','useSkillAfter']},
        filter(e,p){
            const q=e.player;if(!q||q===p||q.side!==p.side||!q.isIn())return false;
            if(!e.bnzzBjLingTargets?.has(p)&&!e.targets?.includes(p))return false;
            if((e.log_event||e).bnzzBjLingAsked?.has(p))return false;
            return lib.skill.bnzz_bj_youQiuBiYing.options(p,q).length>0;
        },
        options(p,q){
            const opts=[];
            if(q===_status.currentPhase&&q.canGongJi())opts.push('令队友立即攻击');
            else if(q!==_status.currentPhase&&p.countGaiPai('bnzz_bj_xinJian'))opts.push('交给队友1信件');
            if(q.countCards('h'))opts.push('收取队友弃牌');
            return opts;
        },
        async cost(e,t,p){
            const root=t.log_event||t;
            (root.bnzzBjLingAsked??=new Set()).add(p);
            const opts=lib.skill.bnzz_bj_youQiuBiYing.options(p,t.player);
            const r=await p.chooseControl(opts.concat('取消')).set('prompt','有求必应').set('ai',()=>0).forResult();
            e.result={bool:r.control!=='取消',cost_data:r.control};
        },
        async content(e,t,p){
            const q=t.player;
            if(e.cost_data==='令队友立即攻击'){
                const r=await q.chooseBool('有求必应：立即执行1次攻击行动，此后本回合不能执行额外行动？')
                    .set('choice',q.countCards('h',c=>get.type(c)==='gongJi')>0).forResult();
                if(r.bool){
                    const action=q.gongJi({prompt:'有求必应：立即执行攻击行动'}).set('action',true).set('bnzz_bj_lingImmediate',true);
                    const done=await action.forResult();
                    if(done?.bool){q.addTempSkill('bnzz_bj_lingNoExtra',{global:'phaseAfter'});ling_clearExtra(q);}
                }
            }else if(e.cost_data==='交给队友1信件'){
                const r=await p.chooseCardButton(p.getGaiPai('bnzz_bj_xinJian'),true,'有求必应：交给队友1信件',1).set('ai',b=>get.value(b.link)).forResult();
                if(r.links?.length)await q.gain(r.links,p,'give');
            }else await ling_collect(p,q);
        }
    },
    bnzz_bj_lingNoExtra:{
        charlotte:true,mark:true,marktext:'止',intro:{content:'本回合不能再执行额外行动。'},
        init(p,id){p.addSkillBlocker(id);},onremove(p,id){p.removeSkillBlocker(id);},
        skillBlocker(id){
            const n=_status.event;
            return ['gongJi','faShu'].includes(lib.skill[id]?.type)&&['gongJi','faShu','gongJiOrFaShu'].includes(n.name)&&!n.firstAction;
        },
        mod:{cardEnabled(c,p){
            let n=_status.event;
            if(['gongJi','faShu','gongJiOrFaShu'].includes(n.name)&&!n.firstAction)return false;
        }},
        trigger:{player:['useCardAfter','useSkillAfter','gongJiAfter','faShuAfter']},forced:true,popup:false,lastDo:true,priority:-10000,
        async content(e,t,p){ling_clearExtra(p);}
    },
    bnzz_bj_tePaiXingDong:{
        audio:false,type:'faShu',enable:'faShu',
        effects(c){
            const result=[];
            if(['shengDun','xuRuo','zhongDu'].includes(get.name(c)))result.push(get.name(c));
            for(const id of (get.duYou(c)||'').split('|'))if(lib.skill[id+'_xiaoGuo']?.tag?.jiChuXiaoGuo)result.push(id);
            return [...new Set(result)];
        },
        canPlace(c,p,q,id){
            if(['shengDun','xuRuo','zhongDu'].includes(id))return p.canUse({name:id,xiBie:get.xiBie(c)},q);
            if(!lib.skill[id+'_xiaoGuo']||q.hasJiChuXiaoGuo(id+'_xiaoGuo'))return false;
            return lib.skill[id]?.filterTarget?lib.skill[id].filterTarget(c,p,q):true;
        },
        filter(e,p){return p.canBiShaShuiJing()&&p.countGaiPai('bnzz_bj_xinJian')>0;},
        async content(e,t,p){
            await p.removeBiShaShuiJing();
            const letters=p.getGaiPai('bnzz_bj_xinJian'),opts=['交给等量角色'];
            if(letters.some(c=>lib.skill.bnzz_bj_tePaiXingDong.effects(c).some(id=>game.hasPlayer(q=>lib.skill.bnzz_bj_tePaiXingDong.canPlace(c,p,q,id)))))opts.push('放置基础效果');
            const mode=await p.chooseControl(opts).set('prompt','特派行动').set('ai',()=>0).forResult();
            if(mode.control==='交给等量角色'){
                const chosen=await p.chooseCardButton(letters,true,[1,Math.min(letters.length,game.countPlayer())],'特派行动：选择信件')
                    .set('ai',b=>6-get.value(b.link)).forResult();
                const used=[];
                for(const c of chosen.links||[]){
                    const r=await p.chooseTarget(true,'特派行动：选择1名尚未收件的角色',function(c,p,q){return !_status.event.lingUsed.includes(q.playerid);})
                        .set('lingUsed',used).set('ai',q=>get.attitude(_status.event.player,q)).forResult();
                    if(r.targets?.[0]){used.push(r.targets[0].playerid);await r.targets[0].gain(c,p,'give');}
                }
            }else{
                const chosen=await p.chooseCardButton(letters,true,1,'特派行动：选择可放置基础效果的信件')
                    .set('filterButton',function(b){return lib.skill.bnzz_bj_tePaiXingDong.effects(b.link).some(id=>game.hasPlayer(q=>lib.skill.bnzz_bj_tePaiXingDong.canPlace(b.link,_status.event.player,q,id)));})
                    .set('ai',b=>6-get.value(b.link)).forResult();
                const c=chosen.links?.[0];if(c){
                    const options=lib.skill.bnzz_bj_tePaiXingDong.effects(c).filter(id=>game.hasPlayer(q=>lib.skill.bnzz_bj_tePaiXingDong.canPlace(c,p,q,id)));
                    const choice=await p.chooseControl(options).set('prompt','特派行动：选择基础效果').set('ai',()=>0).forResult();
                    const id=choice.control;
                    const r=await p.chooseTarget(true,'特派行动：选择基础效果目标',function(card,p,q){return lib.skill.bnzz_bj_tePaiXingDong.canPlace(_status.event.lingCard,p,q,_status.event.lingEffect);})
                        .set('lingCard',c).set('lingEffect',id).set('ai',function(q){return (_status.event.lingEffect==='shengDun'||/CiFu/.test(_status.event.lingEffect)?1:-1)*get.attitude(_status.event.player,q);}).forResult();
                    const q=r.targets?.[0];
                    if(q){
                        if(['shengDun','xuRuo','zhongDu'].includes(id))await p.useCard({name:id,xiBie:get.xiBie(c),mingGe:get.mingGe(c),isCard:true},[c],q);
                        else if(/ZhiFengYin$/.test(id))await q.addFengYin(id+'_xiaoGuo',[c],p);
                        else await q.addJiChuXiaoGuo(c,p,id+'_xiaoGuo');
                    }
                }
            }
            if(!p.countGaiPai('bnzz_bj_xinJian')&&p.countCards('h')){
                const r=await p.chooseCard('h',1,'特派行动：可将1张手牌作为信件').set('ai',c=>6-get.value(c)).forResult();
                if(r.cards?.length)await bj_place(p,r.cards,'bnzz_bj_xinJian',p);
            }
            await p.chooseToDiscard('h',1,true,'特派行动：弃1张牌').set('ai',c=>6-get.value(c));
        },
        ai:{order:4.5,shuiJing:true,result:{player:1}}
    },
    bnzz_bj_xinJian:{markimage: bnzzBjMarkImage('xinJian'),intro:{name:'信件',content:'gaiPai',markcount:'gaiPai',max:2}}
});
Object.assign(translate,{bnzz_bj_lingNoExtra:'有求必应：停止额外行动'});
characters.bnzz_bj_xinShi=['bnzz_bj_xinShi_name','jiGroup',4,[
    'bnzz_bj_suDi','bnzz_bj_shouJian','bnzz_bj_chengFengYuBu','bnzz_bj_youQiuBiYing','bnzz_bj_tePaiXingDong','bnzz_bj_xinJian'
],[]];

Object.assign(translate, {
    "bnzz_bj_xinShi": "信使",
    "bnzz_bj_xinShi_name": "翎",
    "bnzz_bj_suDi": "响应【速递】",
    "bnzz_bj_suDi_info": "<span style=\"color:#E6B85C\">（主动攻击前①，移除我方战绩区1【星石】）</span>本次攻击无法应战，攻击伤害-1。",
    "bnzz_bj_shouJian": "响应【收件】",
    "bnzz_bj_shouJian_info": "<span style=\"color:#E6B85C\">（主动攻击命中时②，目标角色弃1张牌）</span>将弃牌作为<span style=\"color:#9A7027\">【信件】</span>。",
    "bnzz_bj_chengFengYuBu": "响应【乘风驭步】【回合限定】【优先响应】",
    "bnzz_bj_chengFengYuBu_info": "<span style=\"color:#E6B85C\">（主动攻击未命中时②，你弃1张风系或地系的法术牌【展示】）</span>攻击目标需弃1张与之同系的牌【展示】；<span style=\"color:#E6B85C\">（若他不如此做）</span>本次攻击的结果改为命中，但伤害-1<span style=\"color:#E6B85C\">（至少为1）</span>。",
    "bnzz_bj_youQiuBiYing": "响应【有求必应】【回合限定】",
    "bnzz_bj_youQiuBiYing_info": "<span style=\"color:#E6B85C\">（队友指定你为技能目标，效果结算后）</span>选择一项执行：<br>• <span style=\"color:#E6B85C\">（若在该队友的回合内）</span>他可立即额外执行一次【攻击行动】，本回合不能再执行额外行动；<span style=\"color:#E6B85C\">（若在他的回合外）</span>将1个<span style=\"color:#9A7027\">【信件】</span>交给他。<br>• 该队友弃1张牌作为<span style=\"color:#9A7027\">【信件】</span>。",
    "bnzz_bj_tePaiXingDong": "法术【特派行动】",
    "bnzz_bj_tePaiXingDong_info": "<span class='lan'>【水晶】</span>选择一项发动：<br>• 将任意数量的<span style=\"color:#9A7027\">【信件】</span>交给等量的角色。<br>• 将1个<span style=\"color:#9A7027\">【信件】</span>作为此牌牌名或独有技对应的基础效果，放置在目标角色面前。<br>无论选择哪一项，<span style=\"color:#E6B85C\">（若因此移除了所有</span><span style=\"color:#9A7027\">【信件】</span><span style=\"color:#E6B85C\">）</span>你可将1张手牌面朝下作为<span style=\"color:#9A7027\">【信件】</span>；<span style=\"color:#E6B85C\">（此技能结算完成后）</span>你弃1张牌。",
    "bnzz_bj_xinJian": "【信件】",
    "bnzz_bj_xinJian_info": "盖牌，上限是2。"
});

// 代理人·梅瑟尔-α
function messer_up(p,c){return (p.storage.bnzz_bj_huiLuUp||[]).includes(c.cardid);}
function messer_cards(p,up){return p.getGaiPai('bnzz_bj_huiLu').filter(c=>up===undefined||messer_up(p,c)===up);}
async function messer_flip(p,list){
    const held=p.getGaiPai('bnzz_bj_huiLu');list=list.filter(c=>held.includes(c));
    if(!list.length)return;
    p.storage.bnzz_bj_huiLuUp=[...new Set((p.storage.bnzz_bj_huiLuUp||[]).concat(list.map(c=>c.cardid)))];
    p.syncStorage('bnzz_bj_huiLuUp');await p.showHiddenCards(list,'回路翻为面朝上');p.markSkill('bnzz_bj_huiLu');
}
async function messer_discard(p,list,show=true){
    if(!list.length||list.some(c=>!p.getGaiPai('bnzz_bj_huiLu').includes(c)))return false;
    await p.discard(list,'bnzz_bj_huiLu').set('showHiddenCards',show);
    const held=p.getGaiPai('bnzz_bj_huiLu').map(c=>c.cardid);
    p.storage.bnzz_bj_huiLuUp=(p.storage.bnzz_bj_huiLuUp||[]).filter(id=>held.includes(id));p.syncStorage('bnzz_bj_huiLuUp');
    return true;
}
function messer_virtual(c){
    const xi=get.xiBie(c),names={shui:'shuiLianZhan',huo:'huoYanZhan',feng:'fengShenZhan',di:'diLieZhan',lei:'leiGuangZhan',an:'anMie',guang:'shuiLianZhan'};
    return {name:names[xi]||'shuiLianZhan',xiBie:xi,isCard:true};
}
function messer_chain(p){
    if(!p.getExpansions('bnzz_bj_hunDunSuoLian').length)return null;
    return p.storage.bnzz_bj_chain||null;
}
function messer_endpoint(p,q){const s=messer_chain(p);return !!s&&[s.a,s.b].includes(q?.playerid);}
function messer_marks(p,s){
    const chain=p.storage.bnzz_bj_chain;
    if(!chain)return;
    for(const [id,other] of [[chain.a,chain.b],[chain.b,chain.a]]){
        const q=game.findPlayer(z=>z.playerid===id)||game.dead.find(z=>z.playerid===id);
        if(!q)continue;
        for(const key of ['bnzz_bj_chainIdle','bnzz_bj_chainActive']){
            const links=q.storage[key]||{};
            if(key===s)links[p.playerid]=other;
            else if(Object.hasOwn(links,p.playerid))delete links[p.playerid];
            else continue;
            if(Object.keys(links).length){
                q.storage[key]=links;
                q.markSkill(key,true);
            }else{
                delete q.storage[key];
                q.syncStorage(key);
                q.unmarkSkill(key);
            }
        }
    }
}
function messer_tap(p){
    const s=messer_chain(p);if(!s)return;
    s.tapped=true;delete s.busy;p.syncStorage('bnzz_bj_chain');
    messer_marks(p,'bnzz_bj_chainActive');
}
async function messer_remove(p){
    const cs=p.getExpansions('bnzz_bj_hunDunSuoLian');if(cs.length)await p.lose(cs,ui.special).set('type','exclusiveCardRemove').set('getlx',false);
    messer_marks(p);
    delete p.storage.bnzz_bj_chain;p.syncStorage('bnzz_bj_chain');
}
for(const active of [false,true]){
    const key=active?'bnzz_bj_chainActive':'bnzz_bj_chainIdle';
    const card=active?'bnzz_bj_hunDunSuoLianActive_card':'bnzz_bj_hunDunSuoLian_card';
    const image=bnzzBjMarkImage(active?'hunDunSuoLianActive':'hunDunSuoLian');
    cards[card]={type:'special',enable:false,fullskin:true,image:image.replace('extension/','ext:')};
    cardTranslate[card]='混沌锁链';
    translate[key]='混沌锁链';
    skills[key]={charlotte:true,markimage:image,intro:{
        name:'混沌锁链',nocount:true,
        mark(dialog,links){
            dialog.addSmall([[[null,null,card]],'vcard']);
            dialog.addText(active?'已激发 · 代理人一方士气至少为1':'未激发');
            for(const [owner,other] of Object.entries(links||{})){
                const label=id=>get.translation(game.findPlayer(q=>q.playerid===id)||game.dead.find(q=>q.playerid===id))||id;
                dialog.addText('来源：'+label(owner)+'　另一端：'+label(other));
            }
        }
    }};
}
Object.assign(skills,{
    bnzz_bj_ziDongHuiLuCA:{
        audio:false,forced:true,trigger:{player:['changeZhiLiaoAfter','phaseEnd']},
        mod:{maxHandcardFinal(){return 6;},maxZhiLiao(){return 0;}},
        filter(e,p){return e.name==='phase'||e.num>0||e.yiChu===true;},
        async content(e,t,p){await bj_place(p,get.cards(1),'bnzz_bj_huiLu');}
    },
    bnzz_bj_ziDongHuiLuCB:{
        audio:false,trigger:{player:'shouDaoShangHai'},
        filter(e,p){return e.num>0&&messer_cards(p,true).length>0;},
        async cost(e,t,p){
            const r=await p.chooseCardButton(messer_cards(p,true),[1,2],'自动回路·CB：移除1个↑回路，或2个↑同系回路抵御等量伤害')
                .set('filterButton',function(b){return !ui.selected.buttons.length||get.xiBie(b.link)===get.xiBie(ui.selected.buttons[0].link);})
                .set('messerDamage',t.num).set('ai',function(b){return ui.selected.buttons.length>=_status.event.messerDamage?0:8-get.value(b.link);}).forResult();
            e.result={bool:r.bool,cost_data:r.links};
        },
        async content(e,t,p){
            const cs=e.cost_data||[];if(!await messer_discard(p,cs))return;
            t.changeDamageNum(-cs.length);
            const down=messer_cards(p,false);if(!down.length)return;
            const r=await p.chooseCardButton(down,1,'自动回路·CB：可以翻开1个回路').set('ai',b=>get.value(b.link)).forResult();
            if(r.links?.length)await messer_flip(p,r.links);
        }
    },
    bnzz_bj_xingChenSheXian:{
        audio:false,type:'faShu',enable:'faShu',usable:1,position:'h',selectCard:1,discard:false,lose:false,
        filter(e,p){return p.getCards('h').some(c=>lib.skill.bnzz_bj_xingChenSheXian.filterCard(c,p));},
        pair(c,p){return lib.filter.cardDiscardable(c,p,'bnzz_bj_xingChenSheXian')&&messer_cards(p).some(r=>get.xiBie(c)==='guang'||get.xiBie(r)==='guang'||get.xiBie(c)===get.xiBie(r));},
        filterCard(c,p){return lib.skill.bnzz_bj_xingChenSheXian.pair(c,p)&&game.hasPlayer(q=>q.side!==p.side&&q.countCards('h')<q.getHandcardLimit()&&p.canUse(messer_virtual(c),q));},
        filterTarget(c,p,q){const fee=ui.selected.cards[0];return q.side!==p.side&&q.countCards('h')<q.getHandcardLimit()&&(!fee||p.canUse(messer_virtual(fee),q));},
        check(c){return 7-get.value(c);},
        async content(e,t,p){
            const c=e.cards?.[0];if(!c)return;
            const r=await p.chooseCardButton(messer_cards(p),true,1,'星尘射线：选择匹配回路')
                .set('messerSuit',get.xiBie(c)).set('filterButton',function(b){
                    return _status.event.messerSuit==='guang'||get.xiBie(b.link)==='guang'||get.xiBie(b.link)===_status.event.messerSuit;
                }).set('ai',b=>7-get.value(b.link)).forResult();
            const circuit=r.links?.[0];if(!circuit)return;
            const force=get.xiBie(c)==='guang'||get.xiBie(circuit)==='guang',v=messer_virtual(c);
            await p.discard(c).set('showCards',true);await messer_discard(p,[circuit]);
            if(e.target?.isIn())await p.useCard(v,[],e.target).set('bnzz_bj_messerRay',force?'force':'uncounter');
        },
        group:'bnzz_bj_xingChenSheXian_attack',
        subSkill:{attack:{audio:false,forced:true,popup:false,firstDo:true,priority:100,trigger:{player:'gongJiBefore'},filter(e){return !!e.bnzz_bj_messerRay;},async content(e,t){if(t.bnzz_bj_messerRay==='force')t.qiangZhiMingZhong();else t.wuFaYingZhan();}}},
        ai:{order:6,result:{target(p,q){return get.damageEffect2(q,p,2);}}}
    },
    bnzz_bj_chiLiSiLie:{
        audio:false,usable:1,trigger:{source:'gongJiMingZhong'},
        filter(e,p){return e.yingZhan!==true&&messer_cards(p,true).some(c=>get.xiBie(c)===get.xiBie(e.card))&&[e.target?.getPrevious(),e.target?.getNext()].some(q=>q?.isIn());},
        async cost(e,t,p){
            const r=await p.chooseCardButton(messer_cards(p,true).filter(c=>get.xiBie(c)===get.xiBie(t.card)),1,'斥力撕裂：移除1个与攻击同系的面朝上回路').set('ai',b=>6-get.value(b.link)).forResult();
            if(!r.bool){e.result={bool:false};return;}
            const target=await p.chooseTarget('斥力撕裂：令攻击目标的相邻角色弃1张牌',function(c,p,q){
                return _status.event.messerAdjacent.includes(q.playerid);
            }).set('messerAdjacent',[t.target.getPrevious(),t.target.getNext()].filter(Boolean).map(q=>q.playerid))
                .set('ai',q=>-get.attitude(_status.event.player,q)).forResult();
            e.result={bool:target.bool,targets:target.targets,cost_data:r.links};
        },
        async content(e,t,p){if(await messer_discard(p,e.cost_data||[]))await e.targets[0].chooseToDiscard('h',1,true,'斥力撕裂').set('ai',c=>6-get.value(c));}
    },
    bnzz_bj_hunDunLianJie:{
        audio:false,type:'qiDong',trigger:{player:'qiDong'},
        filter(e,p){return p.canBiShaShuiJing()&&p.countCards('h')>0&&messer_cards(p,false).length>0&&!messer_chain(p)&&game.hasPlayer(q=>q!==p&&q.getNext()!==p);},
        async cost(e,t,p){
            const hand=await p.chooseCard('h',1,'混沌链接：弃1张牌并翻开1回路').set('ai',c=>6-get.value(c)).forResult();
            if(!hand.bool){e.result={bool:false};return;}
            const cir=await p.chooseCardButton(messer_cards(p,false),true,1,'混沌链接：选择翻开的回路').set('ai',b=>get.value(b.link)).forResult();
            const ends=await p.chooseTarget(2,'混沌链接：选择除你以外的2名相邻角色',function(c,p,q){
                return q!==p&&(!ui.selected.targets.length||q===ui.selected.targets[0].getNext()||q===ui.selected.targets[0].getPrevious());
            }).set('ai',q=>-get.attitude(_status.event.player,q)).forResult();
            e.result={bool:ends.bool&&cir.bool,cards:hand.cards,targets:ends.targets,cost_data:cir.links};
        },
        async content(e,t,p){
            await p.removeBiShaShuiJing();await p.discard(e.cards).set('showCards',true);await messer_flip(p,e.cost_data);
            const card=game.createCard2('bnzz_bj_hunDunSuoLian_card', '', ''),next=p.addToExpansion(card,'gain2');next.gaintag.add('bnzz_bj_hunDunSuoLian');await next;
            p.storage.bnzz_bj_chain={a:e.targets[0].playerid,b:e.targets[1].playerid,tapped:false};p.syncStorage('bnzz_bj_chain');messer_marks(p,'bnzz_bj_chainIdle');
        },
        ai:{shuiJing:true}
    },
    bnzz_bj_rongShiWuZhuang:{
        audio:false,type:'qiDong',trigger:{player:'qiDong'},
        filter(e,p){return p.canBiShaBaoShi();},
        check(e,p){return p.countGaiPai('bnzz_bj_huiLu')<5;},
        async content(e,t,p){
            await p.removeBiShaBaoShi();p.addSkill('bnzz_bj_messerHandLimit');
            try{
                await p.draw(4);
                const n=Math.min(4,p.countCards('h'));
                if(n>0){
                    const r=await p.chooseCard('h',[0,n],true,'融式武装：至多4张手牌作为回路').set('ai',c=>6-get.value(c)).forResult();
                    if(r.cards?.length)await bj_place(p,r.cards,'bnzz_bj_huiLu',p);
                }
                const by={};for(const c of messer_cards(p,false))(by[get.xiBie(c)]||=[]).push(c);
                const opts=Object.keys(by).filter(k=>by[k].length>=2);
                while(opts.length){
                    const r=await p.chooseControl(opts.concat('完成')).set('prompt','融式武装：选择一组同系回路翻开，可选择多组').set('ai',()=>0).forResult();
                    if(r.control==='完成')break;
                    await messer_flip(p,by[r.control]);opts.splice(opts.indexOf(r.control),1);
                }
            }finally{p.removeSkill('bnzz_bj_messerHandLimit');}
            const overflow=p.qiPai();if(overflow)await overflow;
        },
        ai:{baoShi:true}
    },
    bnzz_bj_messerHandLimit:{charlotte:true,mod:{maxHandcardWuShi(){return 99999;}}},
    bnzz_bj_hunDunSuoLian:{
        audio:false,
        group:['bnzz_bj_hunDunSuoLian_extra','bnzz_bj_hunDunSuoLian_redirect','bnzz_bj_hunDunSuoLian_damage','bnzz_bj_hunDunSuoLian_react','bnzz_bj_hunDunSuoLian_floor','bnzz_bj_hunDunSuoLian_cleanup'],
        subSkill:{
            extra:{
                name:'压迫剑刃',audio:false,usable:1,forced:true,trigger:{player:'gongJiEnd'},
                filter(e,p){
                    const s=messer_chain(p);
                    return !!s&&!s.tapped&&e.yingZhan!==true&&get.is.xingDong(e)&&messer_endpoint(p,e.oriTarget);
                },
                async content(e,t,p){
                    p.addGongJi();
                    if(t.gongJiMingZhong)messer_tap(p);
                }
            },
            redirect:{
                name:'压迫剑刃',audio:false,trigger:{source:'gongJiMingZhong'},
                filter(e,p){return !!messer_chain(p)&&!messer_chain(p).tapped&&e.yingZhan!==true&&messer_endpoint(p,e.target);},
                check(e,p){const s=messer_chain(p),id=s.a===e.target.playerid?s.b:s.a,q=game.findPlayer(z=>z.playerid===id);return q&&get.damageEffect2(q,p,e.damageNum||2)>get.damageEffect2(e.target,p,e.damageNum||2);},
                async content(e,t,p){
                    const s=messer_chain(p),id=s.a===t.target.playerid?s.b:s.a;
                    t.customArgs||={};t.customArgs.bnzz_bj_chainRedirect=id; t.customArgs.bnzz_bj_chainOwner=p.playerid;
                    messer_tap(p);
                }
            },
            damage:{
                audio:false,forced:true,popup:false,firstDo:true,priority:200,trigger:{source:'zaoChengShangHai'},
                filter(e,p){
                    const parent=e.getParent();
                    return parent?.type==='card'&&parent.target===e.player&&parent.customArgs?.bnzz_bj_chainOwner===p.playerid&&!!parent.customArgs.bnzz_bj_chainRedirect;
                },
                async content(e,t){
                    const id=t.getParent().customArgs.bnzz_bj_chainRedirect;
                    const q=game.findPlayer(z=>z.playerid===id);
                    if(q)t.player=q;
                }
            },
            react:{
                audio:false,trigger:{global:'shouDaoShangHai'},
                filter(e,p){const s=messer_chain(p);return s&&!s.tapped&&!s.busy&&e.num>1&&messer_endpoint(p,e.player);},
                async cost(e,t,p){
                    const up=messer_cards(p,true);
                    const pairs=up.filter(c=>up.some(other=>other!==c&&get.xiBie(other)===get.xiBie(c)));
                    const opts=['转移给代理人'];if(pairs.length)opts.push('移除回路追加攻击伤害');
                    const r=await p.chooseControl(opts.concat('取消')).set('prompt','连锁反应：选择效果，结算后激发锁链')
                        .set('messerFriend',t.player.side===p.side).set('ai',function(){return _status.event.messerFriend?'转移给代理人':_status.event.controls.includes('移除回路追加攻击伤害')?'移除回路追加攻击伤害':'取消';}).forResult();
                    if(r.control==='取消'){e.result={bool:false};return;}
                    let cs=[];
                    if(r.control==='移除回路追加攻击伤害'){
                        const pick=await p.chooseCardButton(pairs,2,'连锁反应：选择2个面朝上的同系回路')
                            .set('filterButton',b=>!ui.selected.buttons.length||get.xiBie(b.link)===get.xiBie(ui.selected.buttons[0].link)).set('ai',b=>6-get.value(b.link)).forResult();
                        if(!pick.bool||pick.links?.length!==2){e.result={bool:false};return;}cs=pick.links;
                    }
                    e.result={bool:true,cost_data:{mode:r.control,cs}};
                },
                async content(e,t,p){
                    const s=messer_chain(p);if(!s||s.tapped)return;s.busy=true;
                    try{
                        if(e.cost_data.mode==='转移给代理人')t.player=p;
                        else if(await messer_discard(p,e.cost_data.cs))await t.player.damage(e.cost_data.cs.length,p,'nocard');
                    }finally{messer_tap(p);}
                }
            },
            floor:{
                audio:false,forced:true,popup:false,lastDo:true,priority:-1000,trigger:{global:'changeShiQiBefore'},
                filter(e,p){return messer_chain(p)?.tapped&&e.side===p.side&&e.num<0&&get.shiQi(e.side)+e.num<1;},
                async content(e,t){t.num=Math.min(0,1-get.shiQi(t.side));if(t.result)t.result.num=t.num;}
            },
            cleanup:{
                audio:false,forced:true,popup:false,firstDo:true,priority:100,forceDie:true,trigger:{player:['phaseBegin','dieBegin']},
                filter(e,p){return !!messer_chain(p)&&(e.name==='die'||messer_chain(p).tapped);},
                async content(e,t,p){await messer_remove(p);}
            }
        }
    },
    bnzz_bj_huiLu:{
        markimage: bnzzBjMarkImage('huiLu'),
        intro:{name:'回路',markcount:'gaiPai',max:6,
            mark(dialog,storage,p){
                const up=messer_cards(p,true),down=messer_cards(p,false);
                dialog.addText('面朝上（'+up.length+'张）');
                if(up.length)dialog.addAuto(up);
                dialog.addText('面朝下（'+down.length+'张）');
                if(down.length&&p.isUnderControl(true))dialog.addAuto(down);
            }
        },
        onremove(p){delete p.storage.bnzz_bj_huiLuUp;}
    }
});
characters.bnzz_bj_daiLiRen=['bnzz_bj_daiLiRen_name','jiGroup',5,[
    'bnzz_bj_ziDongHuiLuCA','bnzz_bj_ziDongHuiLuCB','bnzz_bj_xingChenSheXian','bnzz_bj_chiLiSiLie',
    'bnzz_bj_hunDunLianJie','bnzz_bj_rongShiWuZhuang','bnzz_bj_hunDunSuoLian','bnzz_bj_huiLu'
],[]];

Object.assign(translate, {
    "bnzz_bj_daiLiRen": "代理人",
    "bnzz_bj_daiLiRen_name": "梅瑟尔-α",
    "bnzz_bj_ziDongHuiLuCA": "被动【自动回路·CA】",
    "bnzz_bj_ziDongHuiLuCA_info": "你的手牌上限为6【恒定】，【治疗】上限为0【恒定】；<br><span style=\"color:#E6B85C\">（你获得【治疗】或你的回合结束时）</span>从牌堆摸1张牌面朝下作为<span class='lan'>【回路】</span>。",
    "bnzz_bj_ziDongHuiLuCB": "响应【自动回路·CB】",
    "bnzz_bj_ziDongHuiLuCB_info": "<span style=\"color:#E6B85C\">（你受到伤害时③，移除1个面朝上的</span><span class='lan'>【回路】</span><span style=\"color:#E6B85C\">或移除2个面朝上的同系</span><span class='lan'>【回路】</span><span style=\"color:#E6B85C\">）</span>抵御等量的本次伤害，然后可将1个<span class='lan'>【回路】</span>从面朝下改为面朝上。",
    "bnzz_bj_xingChenSheXian": "法术【星尘射线】【回合限定】",
    "bnzz_bj_xingChenSheXian_info": "<span style=\"color:#E6B85C\">（弃1张牌【展示】，移除1个与此牌同系的</span><span class='lan'>【回路】</span><span style=\"color:#E6B85C\">【展示】）</span>视为对1名手牌未达到上限的对手发动一次对应系列的主动攻击，本次攻击无法应战；<span style=\"color:#E6B85C\">（若弃牌或移除的</span><span class='lan'>【回路】</span><span style=\"color:#E6B85C\">为光系）</span>不再有同系要求，本次攻击强制命中。",
    "bnzz_bj_chiLiSiLie": "响应【斥力撕裂】【回合限定】",
    "bnzz_bj_chiLiSiLie_info": "<span style=\"color:#E6B85C\">（主动攻击命中时②，移除1个面朝上的同系</span><span class='lan'>【回路】</span><span style=\"color:#E6B85C\">）</span>攻击目标相邻的1名角色弃1张牌。",
    "bnzz_bj_hunDunLianJie": "启动【混沌链接】",
    "bnzz_bj_hunDunLianJie_info": "<span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（弃1张牌【展示】，将1个</span><span class='lan'>【回路】</span><span style=\"color:#E6B85C\">从面朝下改为面朝上）</span>将<span style=\"color:#655078\">【混沌锁链】</span>放置在除你以外的2名相邻角色之间。",
    "bnzz_bj_rongShiWuZhuang": "启动【融式武装】",
    "bnzz_bj_rongShiWuZhuang_info": "<span style=\"color:#E02B17\">【宝石】</span>你无视上限摸4张牌，将至多4张手牌面朝下作为<span class='lan'>【回路】</span>；<span style=\"color:#E6B85C\">（若存在任意组面朝下的同系</span><span class='lan'>【回路】</span><span style=\"color:#E6B85C\">）</span>可选择其中任意组改为面朝上。",
    "bnzz_bj_hunDunSuoLian": "专属【混沌锁链】",
    "bnzz_bj_hunDunSuoLian_info": "默认处于未激发态。<br><span class='greentext'>被动【压迫剑刃】【回合限定】</span><br><span style=\"color:#E6B85C\">（代理人的【攻击行动】结束时，若攻击的是此牌一端的角色）</span>代理人额外+1【攻击行动】，若该次攻击命中②，【激发】此牌。<span style=\"color:#E6B85C\">（代理人对此牌一端的角色主动攻击命中时②，他可【激发】此牌）</span>该次攻击的伤害由另一端承受。<br><span class='greentext'>响应【连锁反应】</span><br><span style=\"color:#E6B85C\">（此牌一端的角色受到大于1点的伤害时③）</span>代理人选择一项效果发动，结算后【激发】此牌：<br>• 将本次伤害转移给代理人。<br>•<span style=\"color:#E6B85C\">（代理人移除2个面朝上的同系</span><span class='lan'>【回路】</span><span style=\"color:#E6B85C\">）</span>对该角色造成2点【攻击伤害】③。<br><span class='greentext'>被动【解离领域】</span><br><span style=\"color:#E6B85C\">（此牌已【激发】时）</span>代理人一方士气至少为1【恒定】，此牌上的其他技能无效；他的回合开始时移除此牌。",
    "bnzz_bj_huiLu": "【回路】",
    "bnzz_bj_huiLu_info": "部分展示型盖牌，上限是6。"
});

// 青之咒师·望月岚
function wangyue_field(){return game.hasPlayer(p=>p.getExpansions('bnzz_bj_jinMoLingYu').length>0);}
function wangyue_actionChoice(){
    let n=_status.event,seen=new Set();
    while(n&&!seen.has(n)){
        seen.add(n);
        if(n.name==='yingZhan'||n.name==='moDan'||n.name==='useCard'||n.name==='useSkill')return false;
        if(['faShu','gongJiOrFaShu','gongJi'].includes(n.name))return true;
        if(n.name==='xingDong'||n.action===true)return true;
        n=n.getParent?.();
    }
    return false;
}
async function wangyue_removeField(p){
    const list=p.getExpansions('bnzz_bj_jinMoLingYu');
    if(list.length)await p.lose(list,ui.special).set('type','exclusiveCardRemove').set('getlx',false);
    p.unmarkSkill('bnzz_bj_jinMoLingYu');
    if(!wangyue_field())for(const q of game.filterPlayer())q.removeSkill('bnzz_bj_jinMoRestriction');
}
Object.assign(cards,{bnzz_bj_jinMoLingYu_card:{type:'special',enable:false,fullskin:true,image:'ext:百年战争·变局/mark_bnzz_jinMoLingYu.webp'}});
Object.assign(skills,{
    bnzz_bj_zhouWenChongNeng:{
        audio:false,forced:true,trigger:{player:'daChuPai'},
        filter(e){return e.name==='useCard'&&get.mingGe(e.card)==='huan';},
        async content(e,t,p){await p.chooseToDiscard('h',1,true,'咒文充能：弃1张牌').set('ai',c=>6-get.value(c));await p.addZhiShiWu('bnzz_bj_zhou',1);}
    },
    bnzz_bj_moNengDaoLiu:{
        audio:false,trigger:{global:'drawBefore'},
        filter(e,p){return e.player?.side===p.side&&e.cause!=='damage'&&e.num>0&&!e.wangyueFlow&&p.countZhiShiWu('bnzz_bj_zhou')>0&&game.hasPlayer(q=>q.side===p.side&&q!==e.player);},
        async cost(e,t,p){
            const max=Math.min(p.countZhiShiWu('bnzz_bj_zhou'),t.player.countCards('h')+t.num);
            const overflow=t.player.countCards('h')+t.num-t.player.getHandcardLimit();
            const space=Math.max(0,...game.filterPlayer(q=>q.side===p.side&&q!==t.player).map(q=>q.getHandcardLimit()-q.countCards('h')));
            const transfer=Math.min(max,overflow,space);
            const r=await p.chooseControl(Array.from({length:max},(_,i)=>String(i+1)).concat('取消')).set('prompt','魔能导流：移除X咒，摸牌无视上限后交出X张牌')
                .set('bnzzFlowCount',transfer>0?String(transfer):'取消').set('ai',()=>_status.event.bnzzFlowCount).forResult();
            const x=Number(r.control);if(!(x>0)){e.result={bool:false};return;}
            const target=await p.chooseTarget('魔能导流：选择接收手牌的另一名我方角色',function(c,p,q){return q.side===p.side&&q!==_status.event.wangyueDraw;})
                .set('wangyueDraw',t.player).set('ai',q=>q.getHandcardLimit()-q.countCards('h')+1).forResult();
            e.result={bool:target.bool,cost_data:{x,to:target.targets?.[0]?.playerid}};
        },
        async content(e,t,p){
            const data=e.cost_data;if(!data||p.countZhiShiWu('bnzz_bj_zhou')<data.x)return;
            await p.removeZhiShiWu('bnzz_bj_zhou',data.x);
            t.wangyueFlow={source:p.playerid,to:data.to,x:data.x};
            t.player.storage.bnzz_bj_wangyueDrawDepth=(t.player.storage.bnzz_bj_wangyueDrawDepth||0)+1;
            t.player.addSkill('bnzz_bj_wangyueDrawLimit');
        },
        group:'bnzz_bj_moNengDaoLiu_after',
        subSkill:{after:{
            audio:false,forced:true,popup:false,trigger:{global:'drawAfter'},
            filter(e,p){return e.wangyueFlow?.source===p.playerid;},
            async content(e,t,p){
                const data=t.wangyueFlow,owner=t.player,to=game.findPlayer(q=>q.playerid===data.to);
                try{
                    if(to&&owner.countCards('h')){
                        const count=Math.min(data.x,owner.countCards('h'));
                        const r=await owner.chooseCard('h',count,true,'魔能导流：交出'+count+'张手牌').set('ai',c=>6-get.value(c)).forResult();
                        if(r.cards?.length)await owner.give(r.cards,to);
                    }
                }finally{
                    owner.storage.bnzz_bj_wangyueDrawDepth=Math.max(0,(owner.storage.bnzz_bj_wangyueDrawDepth||1)-1);
                    if(!owner.storage.bnzz_bj_wangyueDrawDepth)owner.removeSkill('bnzz_bj_wangyueDrawLimit');
                }
                const overflow=owner.qiPai();if(overflow)await overflow;
            }
        }}
    },
    bnzz_bj_wangyueDrawLimit:{charlotte:true,mod:{maxHandcardWuShi(){return 99999;}},onremove(p){delete p.storage.bnzz_bj_wangyueDrawDepth;}},
    bnzz_bj_shiLiZhouWen:{
        audio:false,trigger:{global:'gongJiMingZhong'},
        filter(e,p){return e.yingZhan!==true&&e.player?.side!==p.side&&p.countZhiShiWu('bnzz_bj_zhou')>=(p.storage.bnzz_bj_shiLiCount||0)+1;},
        check(e,p){return e.target?.side===p.side&&e.damageNum>0;},
        async content(e,t,p){
            const x=(p.storage.bnzz_bj_shiLiCount||0)+1;
            await p.removeZhiShiWu('bnzz_bj_zhou',x);
            p.storage.bnzz_bj_shiLiCount=x;p.syncStorage('bnzz_bj_shiLiCount');
            e.wangyueBonus=0;await e.trigger('bnzz_bj_wangyueAmplify');
            t.changeDamageNum(-(1+e.wangyueBonus));
        },
        group:'bnzz_bj_shiLiZhouWen_reset',
        subSkill:{reset:{audio:false,forced:true,popup:false,trigger:{global:'phaseAfter'},async content(e,t,p){delete p.storage.bnzz_bj_shiLiCount;p.syncStorage('bnzz_bj_shiLiCount');}}}
    },
    bnzz_bj_faShuFanZhi:{
        audio:false,usable:1,trigger:{global:'faShuEnd'},
        filter(e,p){return e.player?.side!==p.side&&get.is.xingDong(e)&&p.countZhiShiWu('bnzz_bj_zhou')>0;},
        async cost(e,t,p){
            const max=p.countZhiShiWu('bnzz_bj_zhou');
            const r=await p.chooseControl(Array.from({length:max},(_,i)=>String(i+1)).concat('取消')).set('prompt','法术反制：选择移除的咒数量')
                .set('wangyueMax',max).set('ai',function(){return String(_status.event.wangyueMax);}).forResult();
            const x=Number(r.control);e.result={bool:x>0,cost_data:x};
        },
        async content(e,t,p){
            const x=e.cost_data;await p.removeZhiShiWu('bnzz_bj_zhou',x);
            if(x>1&&p.countCards('h',c=>get.type(c)==='faShu')){
                await p.chooseToDiscard('h',[0,x-1],'法术反制：可以弃至多'+(x-1)+'张法术牌',function(c){return get.type(c)==='faShu';})
                    .set('showCards',true).set('ai',c=>_status.event.player.countCards('h')>=_status.event.player.getHandcardLimit()?6-get.value(c):0);
            }
            e.wangyueBonus=0;await e.trigger('bnzz_bj_wangyueAmplify');
            const n=x-1+e.wangyueBonus;if(n>0&&t.player?.isIn())await t.player.faShuDamage(n,p,'nocard');
        }
    },
    bnzz_bj_jingZhunZhiDi:{
        audio:false,trigger:{player:['bnzz_bj_wangyueAmplify','gongJiBefore']},
        filter(e,p){return p.canBiShaShuiJing()&&(e.name!=='useCard'||e.yingZhan!==true);},
        check(e,p){return e.name!=='useCard'||get.mingGe(e.card)!=='huan'&&p.countZhiShiWu('bnzz_bj_zhou')<3;},
        async content(e,t,p){
            await p.removeBiShaShuiJing();
            if(t.name==='useCard')t.card.mingGe='huan';
            else t.wangyueBonus=(t.wangyueBonus||0)+1;
        },
        ai:{shuiJing:true}
    },
    bnzz_bj_jinMoHuiHuan:{
        audio:false,type:'qiDong',trigger:{player:'qiDong'},
        filter(e,p){return p.canBiShaBaoShi()&&!p.getExpansions('bnzz_bj_jinMoLingYu').length;},
        check(e,p){return game.countPlayer(q=>q.side!==p.side&&q.countCards('h')>1)>0;},
        async content(e,t,p){
            await p.removeBiShaBaoShi();
            const card=game.createCard2('bnzz_bj_jinMoLingYu_card', '', '');
            const add=p.addToExpansion(card,'gain2');add.gaintag.add('bnzz_bj_jinMoLingYu');await add;
            if(p.getExpansions('bnzz_bj_jinMoLingYu').includes(card))for(const q of game.filterPlayer())q.addSkill('bnzz_bj_jinMoRestriction');
            await p.addZhiShiWu('bnzz_bj_zhou',1,Infinity);
            await p.chooseToDiscard('h',1,true,'禁魔回环：弃1张牌').set('ai',c=>6-get.value(c));
        },
        ai:{baoShi:true}
    },
    bnzz_bj_jinMoLingYu:{
        audio:false,markimage: bnzzBjMarkImage('jinMoLingYu'),intro:{name:'禁魔领域',content:'expansion',nocount:true},
        trigger:{player:['phaseBegin','phaseEnd']},
        filter(e,p){return p.getExpansions('bnzz_bj_jinMoLingYu').length>0;},
        forced:true,
        async content(e,t,p){
            if(e.triggername==='phaseBegin'){
                const r=await p.chooseControl(['承受3点法术伤害','移除领域并+1咒']).set('prompt','领域续存')
                    .set('ai',function(){return _status.event.player.countCards('h')+3>_status.event.player.getHandcardLimit()?'移除领域并+1咒':'承受3点法术伤害';}).forResult();
                if(r.control==='承受3点法术伤害')await p.faShuDamage(3,p,'nocard');
                else{await wangyue_removeField(p);await p.addZhiShiWu('bnzz_bj_zhou',1);}
            }else if(p.countZhiShiWu('bnzz_bj_zhou')>=p.getZhiShiWuLimit('bnzz_bj_zhou')){
                const r=await p.chooseTarget('禁魔领域：移除所有咒，对1名角色造成2点法术伤害？')
                    .set('ai',q=>get.damageEffect2(q,_status.event.player,2)).forResult();
                if(r.bool){await p.removeZhiShiWu('bnzz_bj_zhou',p.countZhiShiWu('bnzz_bj_zhou'));await r.targets[0].faShuDamage(2,p,'nocard');}
            }
        },
        group:'bnzz_bj_jinMoLingYu_die',
        subSkill:{die:{audio:false,forced:true,forceDie:true,popup:false,trigger:{player:'dieBegin'},async content(e,t,p){await wangyue_removeField(p);}}}
    },
    bnzz_bj_jinMoRestriction:{
        charlotte:true,init(p,id){p.addSkillBlocker(id);},onremove(p,id){p.removeSkillBlocker(id);},
        skillBlocker(id){return wangyue_field()&&lib.skill[id]?.type==='faShu';},
        mod:{cardEnabled(c){if(wangyue_field()&&get.type(c)==='faShu'&&wangyue_actionChoice())return false;}},
        trigger:{player:['xingDongBegin','faShuBefore']},forced:true,popup:false,firstDo:true,priority:150,
        filter(e,p){return wangyue_field()&&(e.name==='xingDong'?!p.canGongJi()&&!p.canTeShu():e.name==='useCard'||e.name==='useSkill');},
        async content(e,t,p){
            if(t.name==='xingDong'){t.skipped=true;t.finish();}
            else{
                t.cancel();
                let n=t.getParent?.('xingDong');
                if(n?.name==='xingDong'){n.skipped=true;p.storage.faShu=0;}
            }
        }
    },
    bnzz_bj_zhou:{markimage: bnzzBjMarkImage('zhou'),intro:{name:'咒',content:'mark',max:3},onremove:'storage'}
});
Object.assign(translate,{bnzz_bj_jinMoRestriction:'禁魔领域',bnzz_bj_wangyueDrawLimit:'魔能导流'});
characters.bnzz_bj_qingZhiZhouShi=['bnzz_bj_qingZhiZhouShi_name','huanGroup',4.5,[
    'bnzz_bj_zhouWenChongNeng','bnzz_bj_moNengDaoLiu','bnzz_bj_shiLiZhouWen','bnzz_bj_faShuFanZhi',
    'bnzz_bj_jingZhunZhiDi','bnzz_bj_jinMoHuiHuan','bnzz_bj_jinMoLingYu','bnzz_bj_zhou'
],[]];

Object.assign(translate, {
    "bnzz_bj_qingZhiZhouShi": "青之咒师",
    "bnzz_bj_qingZhiZhouShi_name": "望月岚",
    "bnzz_bj_zhouWenChongNeng": "被动【咒文充能】",
    "bnzz_bj_zhouWenChongNeng_info": "<span style=\"color:#E6B85C\">（使用幻命格牌时）</span>你弃1张牌，+1<span style=\"color:#8E44AD\">【咒】</span>。",
    "bnzz_bj_moNengDaoLiu": "响应【魔能导流】",
    "bnzz_bj_moNengDaoLiu_info": "<span style=\"color:#E6B85C\">（我方角色进行非伤害摸牌前，移除X点</span><span style=\"color:#8E44AD\">【咒】</span><span style=\"color:#E6B85C\">）</span>他此次摸牌无视手牌上限，然后将X张牌交给我方另一角色。",
    "bnzz_bj_shiLiZhouWen": "响应【失力咒文】",
    "bnzz_bj_shiLiZhouWen_info": "<span style=\"color:#E6B85C\">（目标对手主动攻击命中时②，移除X点</span><span style=\"color:#8E44AD\">【咒】</span><span style=\"color:#E6B85C\">）</span>本次攻击伤害-1<span style=\"color:#E6B85C\">（X为你本回合发动此技能的次数）</span>。",
    "bnzz_bj_faShuFanZhi": "响应【法术反制】【回合限定】",
    "bnzz_bj_faShuFanZhi_info": "<span style=\"color:#E6B85C\">（目标对手的【法术行动】结束后，移除X点</span><span style=\"color:#8E44AD\">【咒】</span><span style=\"color:#E6B85C\">）</span>你可弃最多<span style=\"color:#E6B85C\">（X-1）</span>张法术牌【展示】，然后对他造成（X-1）点法术伤害③。",
    "bnzz_bj_jingZhunZhiDi": "响应【精准制敌】",
    "bnzz_bj_jingZhunZhiDi_info": "<span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（发动【失力咒文】或【法术反制】时）</span>本次伤害变化的效果值额外+1；<br><span style=\"color:#E6B85C\">（主动攻击前发动①）</span>本次的攻击牌视为幻命格。",
    "bnzz_bj_jinMoHuiHuan": "启动【禁魔回环】",
    "bnzz_bj_jinMoHuiHuan_info": "<span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">（将禁魔领域放置到场上）</span>你无视上限+1<span style=\"color:#8E44AD\">【咒】</span>，然后弃1张牌。",
    "bnzz_bj_jinMoLingYu": "专属【禁魔领域】",
    "bnzz_bj_jinMoLingYu_info": "<span class='greentext'>被动【禁魔领域】</span><br>此牌在场时，场上所有角色不能执行【法术行动】，若他无法满足则跳过行动阶段；<span style=\"color:#E6B85C\">（青之咒师的回合结束时，若他的</span><span style=\"color:#8E44AD\">【咒】</span><span style=\"color:#E6B85C\">达到上限）</span>他可移除所有<span style=\"color:#8E44AD\">【咒】</span>，对目标角色造成2点【法术伤害】③。<br><span class='greentext'>被动【领域续存】</span><br><span style=\"color:#E6B85C\">（青之咒师的回合开始时）</span>执行一项：<br>• 他对自己造成3点【法术伤害】③。<br>• 移除此牌，他+1<span style=\"color:#8E44AD\">【咒】</span>。",
    "bnzz_bj_zhou": "【咒】",
    "bnzz_bj_zhou_info": "专属指示物，上限是3。"
});

// 守秘人·迪洛洛
function dilolo_coverTag(c){
    return Array.from(c.gaintag||[]).find(k=>lib.skill[k]?.intro?.markcount==='gaiPai'||lib.skill[k]?.intro?.content==='gaiPai');
}
function dilolo_left(p){
    let q=p.getPrevious(),seen=new Set([p]);
    while(q&&!seen.has(q)){if(q.isIn())return q.countNengLiangAll()>0?q:null;seen.add(q);q=q.getPrevious();}
    return null;
}
async function dilolo_flip(p,q){
    const opts=['shuiJing','baoShi'].filter(k=>q.countNengLiang(k)>0);
    if(!opts.length)return;
    const r=await p.chooseControl(opts).set('prompt','选择翻面的能量').set('ai',function(){
        const target=_status.event.diloloTarget;
        return target.side===_status.event.player.side&&target.countNengLiang('shuiJing')?'shuiJing':target.countNengLiang('baoShi')?'baoShi':'shuiJing';
    }).set('diloloTarget',q).forResult();
    await q.removeNengLiang(r.control,1);await q.addNengLiang(r.control==='shuiJing'?'baoShi':'shuiJing',1);
}
Object.assign(skills,{
    bnzz_bj_jianMoShouZe:{
        audio:false,init(p,id){p.addSkillBlocker(id);},onremove(p,id){p.removeSkillBlocker(id);},
        skillBlocker(id){return id==='_tiLian'||id==='_tiLian_backup';},
        mod:{maxNengLiang(p,n){return n+3;}},
        trigger:{player:'tiLian'},forced:true,popup:false,firstDo:true,priority:1000,
        async content(e,t){t.finish();}
    },
    bnzz_bj_youYingFeiXiao:{
        audio:false,trigger:{player:'gongJiShi'},
        filter(e){return e.yingZhan!==true&&get.mingGe(e.card)==='huan'&&/lingHun(FuYu|CiYu|ZhenBao)/.test(get.duYou(e.card)||'');},
        check(e,p){return e.target?.side!==p.side;},
        async content(e,t,p){
            const names=(get.duYou(t.card)||'').split('|');
            t.customArgs||={};
            if(names.includes('lingHunFuYu')||names.includes('lingHunCiYu')){
                t.changeDamageNum(-1);t.customArgs.bnzz_bj_diloloGift=p.playerid;
            }
            if(names.includes('lingHunZhenBao'))t.customArgs.bnzz_bj_diloloBlast=p.playerid;
        },
        group:['bnzz_bj_youYingFeiXiao_hit','bnzz_bj_youYingFeiXiao_miss'],
        subSkill:{
            hit:{
                audio:false,forced:true,trigger:{source:'gongJiMingZhong'},
                filter(e,p){return e.customArgs?.bnzz_bj_diloloGift===p.playerid;},
                async content(e,t,p){await p.changeZhanJi('shuiJing',-1,p.side);await p.changeZhanJi('shuiJing',-1,!p.side);await p.addNengLiang('baoShi',1);}
            },
            miss:{
                audio:false,forced:true,trigger:{source:'gongJiWeiMingZhong'},
                filter(e,p){return e.customArgs?.bnzz_bj_diloloBlast===p.playerid;},
                async content(e,t,p){
                    let n=t,attack=null,seen=new Set();
                    while(n&&!seen.has(n)){seen.add(n);if(n.name==='useCard'&&n.player===p&&n.customArgs?.bnzz_bj_diloloBlast===p.playerid){attack=n;break;}n=n.getParent?.();}
                    const q=attack?.oriTarget||t.player;
                    if(q?.isIn()&&q!==p)await q.damage(2,p,'nocard');
                }
            }
        }
    },
    bnzz_bj_heiAnJiaoYi:{
        audio:false,trigger:{player:'gouMai'},
        check(e,p){return p.countNengLiangAll()<p.getNengLiangLimit();},
        async content(e,t,p){
            t.finish();
            await p.draw(2).set('cause','teShuXingDong');
            const opts=['获得2水晶'];
            if(p.countNengLiang('shuiJing'))opts.push('转化1水晶为宝石并获得1水晶');
            const r=await p.chooseControl(opts).set('prompt','黑暗交易').set('ai',function(){
                return _status.event.controls.includes('转化1水晶为宝石并获得1水晶')?'转化1水晶为宝石并获得1水晶':'获得2水晶';
            }).forResult();
            if(r.control==='获得2水晶')await p.addNengLiang('shuiJing',2);
            else{await p.removeNengLiang('shuiJing',1);await p.addNengLiang('baoShi',1);await p.addNengLiang('shuiJing',1);}
        }
    },
    bnzz_bj_qieDuoYinMi:{
        audio:false,trigger:{player:'useSkillAfter'},
        filter(e,p){return e.skill==='_gouMai'&&p.countCards('h')>0;},
        async cost(e,t,p){
            e.result=await p.chooseCard('h',1,'窃夺隐秘：将1张手牌放在牌库顶').set('ai',c=>5-get.value(c)).forResult();
        },
        async content(e,t,p){
            const c=e.cards?.[0];if(!c||!p.getCards('h').includes(c))return;
            await p.lose(c,ui.cardPile,'insert').set('type','put').set('getlx',false);
            if(!get.zhanJi(p.side).includes('shuiJing'))return;
            const opts=[];
            if(p.countCards('h'))opts.push('弃1张牌');
            if(dilolo_left(p))opts.push('翻面左方最近角色的能量');
            if(!opts.length)return;
            opts.push('不支付');
            const r=await p.chooseControl(opts).set('prompt','窃夺隐秘：支付我方战绩区1水晶？')
                .set('ai',function(){return _status.event.controls.includes('弃1张牌')&&_status.event.player.countCards('h')>=_status.event.player.getHandcardLimit()?'弃1张牌':'不支付';}).forResult();
            if(r.control==='不支付')return;
            await p.removeZhanJi('shuiJing',1);
            if(r.control==='弃1张牌')await p.chooseToDiscard('h',1,true).set('ai',c=>6-get.value(c));
            else {const q=dilolo_left(p);if(q)await dilolo_flip(p,q);}
        }
    },
    bnzz_bj_guiZhaZhiXiang:{
        audio:false,type:'faShu',enable:'faShu',
        filter(e,p){return p.canBiShaShuiJing()&&game.hasPlayer(q=>q!==p&&q.side===p.side&&(q.countCards('h')||q.getCards('x').some(dilolo_coverTag)));},
        filterTarget(c,p,q){return q!==p&&q.side===p.side&&(q.countCards('h')>0||q.getCards('x').some(dilolo_coverTag));},
        async content(e,t,p){
            const q=e.target;
            await p.removeBiShaShuiJing();
            const opts=[];if(q.countCards('h'))opts.push('查看手牌');if(q.getCards('x').some(dilolo_coverTag))opts.push('查看盖牌');
            const choice=await p.chooseControl(opts).set('prompt','诡诈之箱').set('ai',()=>0).forResult();
            const hidden=choice.control==='查看盖牌',pool=hidden?q.getCards('x').filter(dilolo_coverTag):q.getCards('h');
            const pick=await p.chooseCardButton(pool,'诡诈之箱：查看并选择交换的1张牌（可以取消）',1)
                .set('ai',b=>get.value(b.link,_status.event.player)).forResult();
            if(pick.bool&&p.countCards('h')){
                const hand=await p.chooseCard('h',1,'诡诈之箱：选择交给队友的1张手牌').set('ai',c=>6-get.value(c)).forResult();
                const old=pick.links?.[0],fresh=hand.cards?.[0];
                if(fresh&&pool.includes(old)){
                    if(!hidden)await p.swapHandcards(q,[fresh],[old]);
                    else{
                        const tag=dilolo_coverTag(old);
                    const circuit=tag==='bnzz_bj_huiLu';
                    const show=circuit?messer_up(q,old):!!lib.skill[tag]?.intro?.show;
                        await q.lose(old,ui.ordering).set('type','exchange').set('getlx',false);
                        await q.addGaiPai(fresh,p,tag,show);
                    if(circuit){
                        const up=new Set(q.storage.bnzz_bj_huiLuUp||[]);
                        up.delete(old.cardid);
                        up.delete(fresh.cardid);
                        if(show)up.add(fresh.cardid);
                        q.storage.bnzz_bj_huiLuUp=q.getGaiPai(tag).filter(c=>up.has(c.cardid)).map(c=>c.cardid);
                        q.syncStorage('bnzz_bj_huiLuUp');
                        q.markSkill(tag);
                    }
                        await p.gain(old,'gain2');
                    }
                }
            }
            p.addFaShu();
            const n=(p.storage.bnzz_bj_diloloBox||0)+1;p.storage.bnzz_bj_diloloBox=n;p.syncStorage('bnzz_bj_diloloBox');
            if(n>1){
                const opts=['shuiJing','baoShi'].filter(x=>get.zhanJi(p.side).includes(x));
                if(opts.length){const r=await p.chooseControl(opts).set('prompt','诡诈之箱：移除我方战绩区1星石').set('ai',()=>0).forResult();await p.removeZhanJi(r.control,1);}
            }
        },
        group:'bnzz_bj_guiZhaZhiXiang_reset',
        subSkill:{reset:{audio:false,forced:true,popup:false,trigger:{global:'phaseAfter'},async content(e,t,p){delete p.storage.bnzz_bj_diloloBox;p.syncStorage('bnzz_bj_diloloBox');}}},
        ai:{order:4.2,shuiJing:true,result:{player:0.5,target:0.6}}
    },
    bnzz_bj_eMoTianPing:{
        audio:false,type:'faShu',enable:'faShu',
        filter(e,p){return p.canBiShaBaoShi()&&game.hasPlayer(q=>q!==p&&q.side===p.side);},
        filterTarget(c,p,q){return q!==p&&q.side===p.side;},
        async content(e,t,p){
            await p.removeBiShaBaoShi();
            const q=e.target;
            const r=await p.chooseControl(['你调整手牌','队友调整手牌']).set('prompt','恶魔天平：选择调整手牌的一方')
                .set('diloloFriend',q).set('ai',function(){return _status.event.player.countCards('h')>_status.event.diloloFriend.countCards('h')?'你调整手牌':'队友调整手牌';}).forResult();
            const who=r.control==='你调整手牌'?p:q,other=who===p?q:p,targetCount=other.countCards('h'),now=who.countCards('h');
            if(now>targetCount)await who.chooseToDiscard('h',now-targetCount,true,'恶魔天平：调整手牌').set('ai',c=>6-get.value(c));
            else if(now<targetCount)await who.draw(targetCount-now);
            if(p.countNengLiang('shuiJing')&&(await p.chooseBool('恶魔天平：额外移除1水晶，使队友的能量数量及类型与你一致？')
                .set('choice',p.countNengLiangAll()>q.countNengLiangAll()).forResult()).bool){
                await p.removeNengLiang('shuiJing',1);
                const wanted={shuiJing:p.countNengLiang('shuiJing'),baoShi:p.countNengLiang('baoShi')};
                for(const kind of ['shuiJing','baoShi'])if(q.countNengLiang(kind)>wanted[kind])await q.removeNengLiang(kind,q.countNengLiang(kind)-wanted[kind]);
                for(const kind of ['baoShi','shuiJing'])if(q.countNengLiang(kind)<wanted[kind])await q.addNengLiang(kind,wanted[kind]-q.countNengLiang(kind));
            }
        },
        ai:{order:3.5,baoShi:true,result:{player:0.5,target:1}}
    }
});
characters.bnzz_bj_shouMiRen=['bnzz_bj_shouMiRen_name','huanGroup',4.5,[
    'bnzz_bj_jianMoShouZe','bnzz_bj_youYingFeiXiao','bnzz_bj_heiAnJiaoYi','bnzz_bj_qieDuoYinMi','bnzz_bj_guiZhaZhiXiang','bnzz_bj_eMoTianPing'
],[]];

Object.assign(translate, {
    "bnzz_bj_shouMiRen": "守秘人",
    "bnzz_bj_shouMiRen_name": "迪洛洛",
    "bnzz_bj_jianMoShouZe": "被动【缄默守则】",
    "bnzz_bj_jianMoShouZe_info": "你的【能量】上限+3，你无法执行【提炼】。",
    "bnzz_bj_youYingFeiXiao": "响应【幽影飞枭】",
    "bnzz_bj_youYingFeiXiao_info": "<span style=\"color:#E6B85C\">（主动攻击时①，若攻击牌为幻命格）</span>根据攻击牌上的独有技，发动对应效果：<br>•<span style=\"color:#E6B85C\">（【灵魂赐予】）</span>本次攻击伤害-1；<span style=\"color:#E6B85C\">（若命中②）</span>移除双方战绩区各1<span class='lan'>【水晶】</span>，你+1<span style=\"color:#E02B17\">【宝石】</span>。<br>•<span style=\"color:#E6B85C\">（【灵魂震爆】）（本次攻击未命中时②）</span>对攻击目标造成2点攻击伤害③。",
    "bnzz_bj_heiAnJiaoYi": "响应【黑暗交易】",
    "bnzz_bj_heiAnJiaoYi_info": "<span style=\"color:#E6B85C\">（执行【购买】时）</span>改为摸2张牌，选择一项发动：<br>• 你+2<span class='lan'>【水晶】</span>。<br>• 将你的1<span class='lan'>【水晶】</span>转换为<span style=\"color:#E02B17\">【宝石】</span>，你+1<span class='lan'>【水晶】</span>。",
    "bnzz_bj_qieDuoYinMi": "响应【窃夺隐秘】",
    "bnzz_bj_qieDuoYinMi_info": "<span style=\"color:#E6B85C\">（执行【购买】后）</span>将1张手牌放在牌库顶；<span style=\"color:#E6B85C\">（若移除我方战绩区1</span><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">）</span>选择一项发动：<br>• 你弃1张牌<br>• 将左手边目标的1个【能量】翻面。",
    "bnzz_bj_guiZhaZhiXiang": "法术【诡诈之箱】",
    "bnzz_bj_guiZhaZhiXiang_info": "<span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（查看目标队友的手牌或其所有盖牌）</span>你可选择其中1张牌与你的1张手牌交换。额外+1【法术行动】，<span style=\"color:#E6B85C\">（本回合非第一次发动此技能，结算后）</span>移除我方战绩区1【星石】。",
    "bnzz_bj_eMoTianPing": "法术【恶魔天平】",
    "bnzz_bj_eMoTianPing_info": "<span style=\"color:#E02B17\">【宝石】</span>指定你与1名队友，选择一人调整自己的手牌数，直到与另一方相同；<span style=\"color:#E6B85C\">（若额外移除1</span><span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">）</span>他将自己的【能量】数量和类型调整为与你一致。"
});

// 伪造师·法尔琪
function farkie_pool(p){
    const out=[];
    for(const kind of get.zhanJi(p.side))out.push({zone:true,kind,label:'我方战绩区·'+get.translation(kind)});
    for(const q of game.filterPlayer(q=>q.side===p.side))for(const kind of ['shuiJing','baoShi']){
        for(let i=0;i<q.countNengLiang(kind);i++)out.push({owner:q.playerid,kind,label:get.translation(q)+'·'+get.translation(kind)});
    }
    return out;
}
function farkie_fake(p){return p.getExpansions('bnzz_bj_weiXingBei')[0];}
function farkie_fakeOwners(side){return game.filterPlayer(p=>farkie_fake(p)&&p.storage.bnzz_bj_fakeSide===side);}
function farkie_fixed(p){
    for(const mod of ['maxHandcardBase','maxHandcardFinal']){
        const a=game.checkMod(p,0,mod,p),b=game.checkMod(p,99,mod,p);
        if(typeof a==='number'&&a===b)return true;
    }
    return false;
}
async function farkie_removeFake(p,changeCount){
    const c=farkie_fake(p);if(!c)return;
    const side=p.storage.bnzz_bj_fakeSide;
    await p.lose(c,ui.special).set('type','exclusiveCardRemove').set('getlx',false);
    delete p.storage.bnzz_bj_fakeSide;p.syncStorage('bnzz_bj_fakeSide');p.unmarkSkill('bnzz_bj_weiXingBei');
    if(changeCount&&get.xingBei(side)>0)await p.changeXingBei(-1,side).set('bnzz_bj_fakeManaged',true);
}
async function farkie_moveXu(card,from,to){
    if(from===to)return;
    if(from)await from.lose(card,ui.ordering).set('type','exclusiveCardTransfer').set('getlx',false);
    to.addSkill('bnzz_bj_xuYuan');
    const next=to.addToExpansion(card,'gain2');next.gaintag.add('bnzz_bj_xuYuan');await next;
    if(from&&!from.getExpansions('bnzz_bj_xuYuan').length){from.unmarkSkill('bnzz_bj_xuYuan');if(!from.hasSkill('bnzz_bj_anDuo'))from.removeSkill('bnzz_bj_xuYuan');}
}
async function farkie_placeXu(p,to){
    let holder=null,card=null;
    for(const q of game.filterPlayer())for(const c of q.getExpansions('bnzz_bj_xuYuan'))if(c.storage?.bnzz_bj_xuOwner===p.playerid){holder=q;card=c;}
    if(!card){card=game.createCard2('bnzz_bj_xuYuan_card', '', '');card.storage||={};card.storage.bnzz_bj_xuOwner=p.playerid;}
    await farkie_moveXu(card,holder,to);
}
async function farkie_flipEnergy(p,q){
    const opts=['shuiJing','baoShi'].filter(k=>q.countNengLiang(k)>0);if(!opts.length)return;
    const r=await p.chooseControl(opts).set('prompt','破魔：选择翻面的能量').set('farkieTarget',q).set('ai',function(){
        const q=_status.event.farkieTarget;return q.side===_status.event.player.side&&q.countNengLiang('shuiJing')?'shuiJing':q.countNengLiang('baoShi')?'baoShi':'shuiJing';
    }).forResult();
    await q.removeNengLiang(r.control,1);await q.addNengLiang(r.control==='shuiJing'?'baoShi':'shuiJing',1);
}
Object.assign(cards,{
    bnzz_bj_weiXingBei_card:{type:'special',enable:false,fullskin:true,image:'ext:百年战争·变局/mark_bnzz_weiXingBei.webp'},
    bnzz_bj_xuYuan_card:{type:'special',enable:false,fullskin:true,image:'ext:百年战争·变局/mark_bnzz_xuYuan.webp'}
});
Object.assign(skills,{
    bnzz_bj_jingLian:{
        audio:false,forced:true,trigger:{global:'teShuBefore'},
        filter(e,p){return e.player&&e.player!==p;},
        async content(e,t,p){await p.addZhiShiWu('bnzz_bj_poSuiXingChen',1);await p.changeZhiLiao(1,p);}
    },
    bnzz_bj_anDuo:{
        audio:false,type:'faShu',enable:'faShu',
        filter(e,p){return !p.isHengZhi()&&p.countZhiShiWu('bnzz_bj_poSuiXingChen')>=5&&farkie_pool(p).length>=2&&game.hasPlayer(q=>q!==p&&q.side===p.side);},
        filterTarget(c,p,q){return q!==p&&q.side===p.side;},
        async content(e,t,p){
            const pool=farkie_pool(p),dialog=['暗夺：合计选择2个我方战绩星石或角色能量',[pool.map((x,i)=>[String(i),x.label]),'tdnodes']];
            const picked=await p.chooseButton(dialog,2,true).set('farkiePool',pool).set('ai',function(b){
                const x=_status.event.farkiePool[Number(b.link)];return (x.kind==='shuiJing'?3:1)+(x.zone?0.5:0);
            }).forResult();
            if(picked.links?.length!==2)return;
            const plan=picked.links.map(x=>pool[Number(x)]),grouped={};
            for(const item of plan){const k=(item.zone?'zone':item.owner)+'|'+item.kind;grouped[k]=(grouped[k]||0)+1;}
            for(const key in grouped){
                const [owner,kind]=key.split('|'),n=grouped[key];
                if(owner==='zone'){if(get.zhanJi(p.side).filter(x=>x===kind).length<n)return;}
                else{const q=game.findPlayer(x=>x.playerid===owner);if(!q||q.countNengLiang(kind)<n)return;}
            }
            for(const key in grouped){
                const [owner,kind]=key.split('|'),n=grouped[key];
                if(owner==='zone')await p.removeZhanJi(kind,n);else await game.findPlayer(x=>x.playerid===owner).removeNengLiang(kind,n);
            }
            await p.removeZhiShiWu('bnzz_bj_poSuiXingChen',5);
            await p.hengZhi();
            if(get.xingBei(!p.side)>0)await p.changeXingBei(-1,!p.side);
            await p.addZhiShiWu('bnzz_bj_qiHeiXingTuan',1);
            await e.target.chooseToDiscard('h',1,true,'暗夺：弃1张牌').set('ai',c=>6-get.value(c));
            await p.chooseToDiscard('h',1,true,'暗夺：弃1张牌').set('ai',c=>6-get.value(c));
        },
        ai:{order:7,result:{player:1.5,target:0.2}}
    },
    bnzz_bj_zaoYan:{
        audio:false,trigger:{player:'teShuBefore'},
        filter(e,p){return p.isHengZhi()&&p.countZhiShiWu('bnzz_bj_qiHeiXingTuan')>0&&!farkie_fake(p);},
        check(){return true;},
        async content(e,t,p){
            await p.removeZhiShiWu('bnzz_bj_qiHeiXingTuan',1);
            const c=game.createCard2('bnzz_bj_weiXingBei_card', '', ''),next=p.addToExpansion(c,'gain2');next.gaintag.add('bnzz_bj_weiXingBei');await next;
            if(!farkie_fake(p))return;
            p.storage.bnzz_bj_fakeSide=p.side;p.syncStorage('bnzz_bj_fakeSide');p.markSkill('bnzz_bj_weiXingBei');
            await p.changeXingBei(1,p.side).set('bnzz_bj_fakeManaged',true);
            await p.chooseToDiscard('h',1,true,'造赝：弃1张牌').set('ai',c=>6-get.value(c));
            if(p.countCards('h')){
                const r=await p.chooseCardTarget({
                    prompt:'造赝：可以交给1名队友1张手牌',position:'h',selectCard:1,filterCard:true,
                    filterTarget(c,p,q){return q!==p&&q.side===p.side;},
                    ai1(c){return 6-get.value(c);},ai2(q){return get.attitude(_status.event.player,q);}
                }).forResult();
                if(r.bool)await p.give(r.cards,r.targets[0]);
            }
        }
    },
    bnzz_bj_diaoBao:{
        audio:false,type:'qiDong',trigger:{player:'qiDong'},
        filter(e,p){return p.isHengZhi();},
        check(){return true;},
        async content(e,t,p){
            const opts=[];
            if(farkie_fake(p)&&p.storage.bnzz_bj_fakeSide===p.side)opts.push('转移伪星杯');
            const a=get.zhanJi(p.side).filter(x=>x==='shuiJing').length,b=get.zhanJi(!p.side).filter(x=>x==='baoShi').length;
            if(a>0||b>0)opts.push('交换全部战绩水晶和宝石');
            await p.chongZhi();if(!opts.length)return;
            const r=await p.chooseControl(opts).set('prompt','调包：选择效果').set('ai',function(){return _status.event.controls.includes('转移伪星杯')?'转移伪星杯':0;}).forResult();
            if(r.control==='转移伪星杯'){
                const enemyReal=Math.max(0,get.xingBei(!p.side)-farkie_fakeOwners(!p.side).length);
                await p.changeXingBei(-1,p.side).set('bnzz_bj_fakeManaged',true);
                p.storage.bnzz_bj_fakeSide=!p.side;p.syncStorage('bnzz_bj_fakeSide');p.markSkill('bnzz_bj_weiXingBei');
                if(!enemyReal)await p.changeXingBei(1,!p.side).set('bnzz_bj_fakeManaged',true);
                else game.log(p,'以【伪·星杯】替换对方1个星杯，星杯总数不变');
            }else{
                if(a)await p.changeZhanJi('shuiJing',-a,p.side);
                if(b)await p.changeZhanJi('baoShi',-b,!p.side);
                if(b)await p.changeZhanJi('baoShi',b,p.side);
                if(a)await p.changeZhanJi('shuiJing',a,!p.side);
            }
        }
    },
    bnzz_bj_zhongSu:{
        audio:false,trigger:{player:'xingDongEnd'},
        filter(e,p){return p.canBiShaShuiJing();},
        async cost(e,t,p){
            const opts=['shuiJing','baoShi'].filter(x=>p.countNengLiang(x)>0);
            const r=await p.chooseControl(opts.concat('取消')).set('prompt','重塑：选择支付的能量（宝石支付后+1水晶）').set('ai',()=>0).forResult();
            e.result={bool:r.control!=='取消',cost_data:r.control};
        },
        async content(e,t,p){
            const type=e.cost_data;await p.removeNengLiang(type,1);
            const r=await p.chooseControl(['破碎星尘','治疗']).set('prompt','重塑：选择增加1的资源')
                .set('ai',function(){return _status.event.player.countZhiShiWu('bnzz_bj_poSuiXingChen')<5?'破碎星尘':'治疗';}).forResult();
            if(r.control==='破碎星尘')await p.addZhiShiWu('bnzz_bj_poSuiXingChen',1);else await p.changeZhiLiao(1,p);
            if(type==='baoShi')await p.addNengLiang('shuiJing',1);
        },ai:{shuiJing:true}
    },
    bnzz_bj_poMo:{
        audio:false,trigger:{source:'gongJiMingZhong'},
        filter(e,p){return e.yingZhan!==true&&p.canBiShaShuiJing()&&p.countZhiShiWu('bnzz_bj_poSuiXingChen')>=3&&(get.zhanJi(p.side).length>=2||game.hasPlayer(q=>((q!==p&&q.side===p.side)||q===e.target)&&q.countNengLiangAll()>0));},
        async cost(e,t,p){
            const opts=[];
            if(get.zhanJi(p.side).length>=2)opts.push('翻面我方2星石');
            if(game.hasPlayer(q=>((q!==p&&q.side===p.side)||q===t.target)&&q.countNengLiangAll()>0))opts.push('翻面角色1能量');
            const r=await p.chooseControl(opts.concat('取消')).set('prompt','破魔：支付1水晶及3破碎星尘，选择翻面对象').set('ai',()=>0).forResult();
            let target=null;
            if(r.control==='翻面角色1能量'){
                const tr=await p.chooseTarget('破魔：选择队友或本次攻击目标',function(c,p,q){return ((q!==p&&q.side===p.side)||q===_status.event.farkieAttackTarget)&&q.countNengLiangAll()>0;})
                    .set('farkieAttackTarget',t.target).set('ai',function(q){return q.side===_status.event.player.side?q.countNengLiang('shuiJing'):q.countNengLiang('baoShi');}).forResult();
                if(!tr.bool){e.result={bool:false};return;}target=tr.targets[0];
            }
            e.result={bool:r.control!=='取消',targets:target?[target]:[],cost_data:r.control};
        },
        async content(e,t,p){
            await p.removeBiShaShuiJing();await p.removeZhiShiWu('bnzz_bj_poSuiXingChen',3);
            if(e.cost_data==='翻面角色1能量'){if(e.targets?.[0])await farkie_flipEnergy(p,e.targets[0]);return;}
            const sj=get.zhanJi(p.side).filter(x=>x==='shuiJing').length,bj=get.zhanJi(p.side).filter(x=>x==='baoShi').length,opts=[];
            if(sj>=2)opts.push('2水晶');if(sj&&bj)opts.push('水晶宝石各1');if(bj>=2)opts.push('2宝石');
            if(!opts.length)return;
            const r=await p.chooseControl(opts).set('prompt','破魔：选择原本的2个星石').set('ai',()=>0).forResult();
            const water=r.control==='2水晶'?2:r.control==='水晶宝石各1'?1:0,gem=2-water;
            if(water)await p.removeZhanJi('shuiJing',water);if(gem)await p.removeZhanJi('baoShi',gem);
            if(water)await p.addZhanJi('baoShi',water);if(gem)await p.addZhanJi('shuiJing',gem);
        },ai:{shuiJing:true}
    },
    bnzz_bj_weiXingBei:{
        audio:false,markimage: bnzzBjMarkImage('weiXingBei'),
        intro:{content(s,p){return farkie_fake(p)?'【伪·星杯】位于'+(p.storage.bnzz_bj_fakeSide===p.side?'我方':'对方')+'战绩区，已计入星杯数。':'未在场';}},
        trigger:{player:'xingDongEnd'},
        filter(e,p){return !!farkie_fake(p)&&p.storage.bnzz_bj_fakeSide!==p.side;},
        async cost(e,t,p){
            e.result=await p.chooseTarget('伪灾：将虚源放置在1名对手面前',function(c,p,q){return q.side!==p.side;})
                .set('ai',q=>-get.attitude(_status.event.player,q)*(q.countCards('h')+1)).forResult();
        },
        async content(e,t,p){
            await farkie_placeXu(p,e.targets[0]);
            const r=await p.chooseTarget(true,'伪灾：选择1名我方角色弃1张牌',function(c,p,q){return q.side===p.side;})
                .set('ai',q=>q.countCards('h')-q.getHandcardLimit()).forResult();
            if(r.targets?.[0])await r.targets[0].chooseToDiscard('h',1,true,'伪灾：弃1张牌').set('ai',c=>6-get.value(c));
        },
        group:['bnzz_bj_weiXingBei_watch','bnzz_bj_weiXingBei_remove','bnzz_bj_weiXingBei_die'],
        subSkill:{
            watch:{
                audio:false,forced:true,popup:false,firstDo:true,priority:200,trigger:{global:'changeXingBeiBefore'},
                filter(e,p){return !e.bnzz_bj_fakeManaged&&e.num<0&&!!farkie_fake(p)&&p.storage.bnzz_bj_fakeSide===e.side;},
                async content(e,t){
                    if(t.bnzz_bj_fakeSnapshot)return;
                    const owners=farkie_fakeOwners(t.side);
                    t.bnzz_bj_fakeSnapshot={real:Math.max(0,get.xingBei(t.side)-owners.length),owners:owners.map(p=>p.playerid)};
                }
            },
            remove:{
                audio:false,forced:true,popup:false,trigger:{global:'changeXingBeiAfter'},
                filter(e,p){return e.num<0&&e.bnzz_bj_fakeSnapshot?.owners.includes(p.playerid)&&!!farkie_fake(p);},
                async content(e,t,p){
                    const data=t.bnzz_bj_fakeSnapshot,n=Math.max(0,-t.num-data.real);
                    if(data.owners.slice(0,n).includes(p.playerid))await farkie_removeFake(p,false);
                }
            },
            die:{
                audio:false,forced:true,forceDie:true,popup:false,trigger:{player:'dieBegin'},
                async content(e,t,p){
                    await farkie_removeFake(p,true);
                    for(const q of game.filterPlayer())for(const c of q.getExpansions('bnzz_bj_xuYuan').slice()){
                        if(c.storage?.bnzz_bj_xuOwner!==p.playerid)continue;
                        await q.lose(c,ui.special).set('type','exclusiveCardRemove').set('getlx',false);
                        if(!q.getExpansions('bnzz_bj_xuYuan').length){q.unmarkSkill('bnzz_bj_xuYuan');if(!q.hasSkill('bnzz_bj_anDuo'))q.removeSkill('bnzz_bj_xuYuan');}
                    }
                }
            }
        }
    },
    bnzz_bj_xuYuan:{
        audio:false,charlotte:true,markimage: bnzzBjMarkImage('xuYuan'),intro:{content:'expansion',nocount:true},
        mod:{
            maxHandcard(p,n){if(p.getExpansions('bnzz_bj_xuYuan').length&&!farkie_fixed(p))return n-2;},
            maxZhiLiao(p,n){if(p.getExpansions('bnzz_bj_xuYuan').length&&farkie_fixed(p))return n-1;},
            maxNengLiang(p,n){if(p.getExpansions('bnzz_bj_xuYuan').length&&farkie_fixed(p))return n-2;}
        },
        trigger:{global:'useSkillAfter'},
        filter(e,p){return p.getExpansions('bnzz_bj_xuYuan').length>0&&e.player!==p&&e.player?.side===p.side&&['_gouMai','_heCheng','_heCheng_backup'].includes(e.skill)&&(e.player.countNengLiangAll()>0||get.zhanJi(p.side).includes('baoShi'));},
        async cost(e,t,p){
            const opts=[];if(t.player.countNengLiangAll())opts.push('移除行动者1能量');if(get.zhanJi(p.side).includes('baoShi'))opts.push('移除我方战绩1宝石');
            const r=await p.chooseControl(opts.concat('取消')).set('prompt','交汇：支付费用，+1治疗并转移虚源').set('ai',()=>0).forResult();
            e.result={bool:r.control!=='取消',cost_data:r.control};
        },
        async content(e,t,p){
            const q=t.player;
            if(e.cost_data==='移除行动者1能量'){
                const opts=['shuiJing','baoShi'].filter(k=>q.countNengLiang(k)>0);if(!opts.length)return;
                const r=await p.chooseControl(opts).set('prompt','交汇：选择移除的能量').set('ai',()=>0).forResult();await q.removeNengLiang(r.control,1);
            }else await p.removeZhanJi('baoShi',1);
            await p.changeZhiLiao(1,p);
            await q.chooseToDiscard('h',1,true,'交汇：弃1张牌并获得虚源').set('ai',c=>6-get.value(c));
            const c=p.getExpansions('bnzz_bj_xuYuan')[0];if(c)await farkie_moveXu(c,p,q);
        }
    },
    bnzz_bj_poSuiXingChen:{markimage: bnzzBjMarkImage('poSuiXingChen'),intro:{name:'破碎星尘',content:'mark',max:5},onremove:'storage'},
    bnzz_bj_qiHeiXingTuan:{markimage: bnzzBjMarkImage('qiHeiXingTuan'),intro:{name:'漆黑星团',content:'mark',max:1},onremove:'storage'}
});
characters.bnzz_bj_weiZaoShi=['bnzz_bj_weiZaoShi_name','huanGroup',5,[
    'bnzz_bj_jingLian','bnzz_bj_anDuo','bnzz_bj_zaoYan','bnzz_bj_diaoBao','bnzz_bj_zhongSu','bnzz_bj_poMo',
    'bnzz_bj_weiXingBei','bnzz_bj_xuYuan','bnzz_bj_poSuiXingChen','bnzz_bj_qiHeiXingTuan'
],[]];

Object.assign(translate, {
    "bnzz_bj_weiZaoShi": "伪造师",
    "bnzz_bj_weiZaoShi_name": "法尔琪",
    "bnzz_bj_jingLian": "被动【精炼】",
    "bnzz_bj_jingLian_info": "<span style=\"color:#E6B85C\">（其他角色执行【特殊行动】时）</span>你+1<span style=\"color:#8C6AA6\">【破碎星尘】</span>，+1【治疗】。",
    "bnzz_bj_anDuo": "法术【暗夺】",
    "bnzz_bj_anDuo_info": "<span style=\"color:#E6B85C\">（未【横置】时，移除5点【破碎星尘】，并移除我方战绩区X【星石】和我方角色合计Y个【能量】，X+Y=2且可单独取0）</span>你【横置】，移除对方战绩区1个【星杯】；你+1<span style=\"color:#655078\">【漆黑星团】</span>，指定目标队友与你各弃1张牌。",
    "bnzz_bj_zaoYan": "响应【造赝】",
    "bnzz_bj_zaoYan_info": "<span style=\"color:#E6B85C\">（已【横置】且执行【特殊行动】时，移除1点</span><span style=\"color:#655078\">【漆黑星团】</span><span style=\"color:#E6B85C\">）</span>将场外的<span style=\"color:#655078\">【伪·星杯】</span>放置于我方战绩区，你弃1张牌；你可交给目标队友1张手牌。",
    "bnzz_bj_diaoBao": "启动【调包】",
    "bnzz_bj_diaoBao_info": "<span style=\"color:#E6B85C\">（已【横置】时）</span>【重置】，选择一项发动：<br>• 将我方战绩区的<span style=\"color:#655078\">【伪·星杯】</span>转移到对方战绩区，<span style=\"color:#E6B85C\">（若对方战绩区有【星杯】）</span>替换该星杯<br>• 将我方战绩区的<span class='lan'>【水晶】</span>与对方战绩区的<span style=\"color:#E02B17\">【宝石】</span>互换。",
    "bnzz_bj_zhongSu": "响应【重塑】",
    "bnzz_bj_zhongSu_info": "<span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（行动阶段结束时）</span>你+1<span style=\"color:#8C6AA6\">【破碎星尘】</span>或+1【治疗】；<span style=\"color:#E6B85C\">（若以</span><span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">发动）</span>你+1<span class='lan'>【水晶】</span>。",
    "bnzz_bj_poMo": "响应【破魔】",
    "bnzz_bj_poMo_info": "<span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（主动攻击命中时②，移除3点</span><span style=\"color:#8C6AA6\">【破碎星尘】</span><span style=\"color:#E6B85C\">）</span><span class='lan'>选择一项发动：</span><span style=\"color:#E6B85C\"><br></span><span class='lan'>• </span>将我方战绩区2【星石】翻面<br>• 将目标队友的1【能量】翻面<br>• 将攻击目标的1【能量】翻面",
    "bnzz_bj_weiXingBei": "专属【伪·星杯】",
    "bnzz_bj_weiXingBei_info": "<span class='greentext'>被动【星源】</span><br>此牌在战绩区时也视为【星杯】。<br><span class='greentext'>响应【伪灾】</span><br><span style=\"color:#E6B85C\">（伪造师的行动阶段结束时，此牌存在于对方战绩区，将</span><span style=\"color:#537D28\">【虚源】</span><span style=\"color:#E6B85C\">放置在目标对手面前）</span>目标我方角色弃1张牌。",
    "bnzz_bj_xuYuan": "专属【虚源】",
    "bnzz_bj_xuYuan_info": "<span class='greentext'>被动【虚源】</span><br><span style=\"color:#E6B85C\">（拥有此牌的角色获得）</span>手牌上限-2；<span style=\"color:#E6B85C\">（若手牌上限恒定）</span>【治疗】上限-1，【能量】上限-2。<br><span class='greentext'>响应【交汇】</span><br><span style=\"color:#E6B85C\">（拥有此牌的角色获得）（你的队友执行【合成】或【购买】后，移除他的1【能量】或我方战绩区1</span><span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">）</span>你+1【治疗】；他弃1张牌，将此牌转移到他面前。",
    "bnzz_bj_poSuiXingChen": "【破碎星尘】",
    "bnzz_bj_poSuiXingChen_info": "专属指示物，上限是5。",
    "bnzz_bj_qiHeiXingTuan": "【漆黑星团】",
    "bnzz_bj_qiHeiXingTuan_info": "专属指示物，上限是1。"
});

// 炼金学者·莱恩·索拉卡
Object.assign(skills,{
 bnzz_bj_dengJiaJiaoHuan:{forced:true,trigger:{player:'shouDaoShangHai'},filter(e){return e.faShu!==true;},async content(e,t){t.canZhiLiao=false;},group:'bnzz_bj_dengJiaJiaoHuan_discard'},
 bnzz_bj_dengJiaJiaoHuan_discard:{forced:true,trigger:{player:'changeZhiLiaoAfter'},filter(e,p){return _status.currentPhase!==p&&e.num<0&&e.type==='damage'&&e.getParent('damage')?.faShu===true;},async content(e,t,p){await p.chooseToDiscard('h',1,true,'等价交换：弃置1张牌');}},
 bnzz_bj_peiFangJiLu:{type:'qiDong',trigger:{player:'qiDong'},async cost(e,t,p){e.result=await p.chooseTarget('配方记录：摸1张牌并展示，令1名角色弃1张牌',function(){return true;}).set('ai',function(q){const p=_status.event.player;return p.countCards('h')+1<=p.getHandcardLimit()?get.attitude(p,q)*(q.countCards('h')?1:0):-1;}).forResult();},async content(e,t,p){const q=e.targets?.[0];if(!q?.isIn())return;const drawn=await p.draw(1).forResult();if(Array.isArray(drawn)&&drawn.length)await p.showCards(drawn,'配方记录');await q.chooseToDiscard('h',1,true,'配方记录：弃置1张牌');}},
 bnzz_bj_shiYanHeCheng:{type:'faShu',enable:'faShu',position:'h',selectCard:2,discard:false,lose:false,filter(e,p){return p.countCards('h',c=>lib.filter.cardDiscardable(c,p,'bnzz_bj_shiYanHeCheng'))>=2;},filterCard(c,p){return lib.filter.cardDiscardable(c,p,'bnzz_bj_shiYanHeCheng');},check(c){return 6-get.value(c);},
  async content(e,t,p){const list=e.cards||[];if(list.length!==2||!list.every(c=>p.getCards('h').includes(c)&&lib.filter.cardDiscardable(c,p,'bnzz_bj_shiYanHeCheng')))return;const match=get.xiBie(list[0])===get.xiBie(list[1])&&list.some(c=>get.type(c)==='faShu');await p.discard(list).set('showCards',true);await p.faShuDamage(1,p,'nocard');if(!match)return;
   const enemy=await p.chooseTarget(true,'试验合成：对1名对手造成1点法术伤害',lib.filter.opponent).set('ai',q=>get.damageEffect2(q,_status.event.player,1)).forResultTargets()||[];if(enemy[0]?.isIn())await enemy[0].faShuDamage(1,p,'nocard');
   if(game.hasPlayer(q=>q!==p&&q.side===p.side)){const ally=await p.chooseTarget(true,'试验合成：1名其他我方角色弃1张牌',function(c,p,q){return q!==p&&q.side===p.side;}).set('ai',q=>q.countCards('h')).forResultTargets()||[];if(ally[0]?.isIn())await ally[0].chooseToDiscard('h',1,true,'试验合成：弃置1张牌');}},ai:{order:3,result:{player:1}}
 },
 bnzz_bj_jinJiLianCheng:{type:'faShu',enable:'faShu',filter(e,p){return p.countCards('h')<4;},
  async content(e,t,p){
   const n=Math.max(0,p.getHandcardLimit()-p.countCards('h'));if(n)await p.draw(n);
   const opts=[];if(get.zhanJi(p.side).includes('shuiJing'))opts.push('转换我方战绩区水晶');if(game.hasPlayer(q=>q.hasNengLiang('shuiJing')))opts.push('转换角色的1水晶');if(!opts.length)return;const choice=await p.chooseControl(opts).set('prompt','禁忌炼成：选择转换区域').set('ai',()=>0).forResultControl();let target;
   if(choice==='转换角色的1水晶'){const ts=await p.chooseTarget(true,'禁忌炼成：选择拥有水晶的角色',function(c,p,q){return q.hasNengLiang('shuiJing');}).set('ai',q=>get.attitude(_status.event.player,q)).forResultTargets()||[];target=ts[0];if(!target)return;}else if(choice!=='转换我方战绩区水晶')return;
   if(target){if(target.isIn()&&target.hasNengLiang('shuiJing')){await target.removeNengLiang('shuiJing',1);await target.addNengLiang('baoShi',1);}}
   else{const x=get.zhanJi(p.side).filter(v=>v==='shuiJing').length;if(x){await p.removeZhanJi('shuiJing',x);await p.addZhanJi('baoShi',x);}}},ai:{order:3.5,result:{player:1}}
 },
 bnzz_bj_baiYinXuLie:{usable:1,trigger:{player:'bnzz_bj_alchemyHandEdge'},init(p){p._bnzzBjAlchemyHand=p.countCards('h');},onremove(p){delete p._bnzzBjAlchemyHand;},group:'bnzz_bj_baiYinXuLie_track',
  filter(e,p){return [1,5].includes(e.bnzzBjAlchemyHand)&&p.countCards('h')===e.bnzzBjAlchemyHand&&(p.zhiLiao<p.getZhiLiaoLimit()||game.players.length>=4);},
  check(e,p){return p.zhiLiao<p.getZhiLiaoLimit()||game.players.filter(q=>q.side!==p.side).length>=3;},
  async content(e,t,p){const heal=p.addZhiLiao(1);await heal;if(!heal.yiChu)return;const n=p.zhiLiao;if(n>0)await p.changeZhiLiao(-n,p).set('bnzzHealEffect',true);if(game.players.length<4)return;const ts=await p.chooseTarget(4,true,'白银序列：对4名不同角色各造成1点法术伤害',function(){return true;}).set('ai',q=>get.damageEffect2(q,_status.event.player,1)).forResultTargets()||[];if(ts.length!==4)return;for(const q of ts.sortBySeat(p))if(q.isIn())await q.faShuDamage(1,p,'nocard');}
 },
 bnzz_bj_baiYinXuLie_track:{forced:true,popup:false,trigger:{player:['gainAfter','loseAfter','loseAsyncAfter']},async content(e,t,p){const now=p.countCards('h'),old=p._bnzzBjAlchemyHand;p._bnzzBjAlchemyHand=now;if(now!==old&&[1,5].includes(now)){e.bnzzBjAlchemyHand=now;await e.trigger('bnzz_bj_alchemyHandEdge');}}},
 bnzz_bj_luZhaChongLian:{type:'qiDong',trigger:{player:'qiDong'},filter(e,p){return p.canBiShaShuiJing()&&p.countCards('h')>0&&game.hasPlayer(q=>q!==p&&q.side===p.side&&q.countCards('h')>0);},
  async cost(e,t,p){e.result=await p.chooseTarget('炉渣重炼：支付水晶，与其他我方角色交换1张手牌',function(c,p,q){return q!==p&&q.side===p.side&&q.countCards('h')>0;}).set('ai',q=>get.attitude(_status.event.player,q)).forResult();},
  async content(e,t,p){const q=e.targets?.[0];if(!q?.isIn()||!q.countCards('h')||!p.countCards('h')||!p.canBiShaShuiJing())return;const a=await p.chooseCard('h',1,true,'炉渣重炼：选择交出的手牌').set('ai',c=>6-get.value(c)).forResultCards()||[];const b=await q.chooseCard('h',1,true,'炉渣重炼：选择交换的手牌').set('ai',c=>6-get.value(c)).forResultCards()||[];if(!a.length||!b.length||!p.getCards('h').includes(a[0])||!q.getCards('h').includes(b[0]))return;await p.removeBiShaShuiJing();await p.swapHandcards(q,a,b);},ai:{shuiJing:true}
 },
 bnzz_bj_chaoFanRongHe:{type:'faShu',enable:'faShu',position:'h',selectCard:2,complexCard:true,discard:false,lose:false,
  filter(e,p){const list=p.getCards('h',c=>lib.filter.cardDiscardable(c,p,'bnzz_bj_chaoFanRongHe'));return p.canBiShaBaoShi()&&list.some((a,i)=>list.some((b,j)=>i!==j&&((get.type(a)==='faShu'&&get.type(b)==='faShu')||get.xiBie(a)===get.xiBie(b))));},
  filterCard(c,p){const a=ui.selected.cards[0];return lib.filter.cardDiscardable(c,p,'bnzz_bj_chaoFanRongHe')&&(!a||(get.type(c)==='faShu'&&get.type(a)==='faShu')||get.xiBie(c)===get.xiBie(a));},check(c){return 6-get.value(c);},filterTarget:true,
  async content(e,t,p){const list=e.cards||[],q=e.target;if(!q?.isIn()||!p.canBiShaBaoShi()||list.length!==2||!list.every(c=>p.getCards('h').includes(c)&&lib.filter.cardDiscardable(c,p,'bnzz_bj_chaoFanRongHe'))||!((list.every(c=>get.type(c)==='faShu'))||get.xiBie(list[0])===get.xiBie(list[1])))return;await p.removeBiShaBaoShi();await p.discard(list).set('showCards',true);await q.addNengLiang('baoShi',1);},ai:{baoShi:true,order:3,result:{target(p,q){return q.countEmptyNengLiang()>0?1:0;}}}
 }
});
Object.assign(translate,{
 bnzz_bj_lianJinXueZhe:"炼金学者",bnzz_bj_lianJinXueZhe_name:"莱恩·索拉卡",
 bnzz_bj_dengJiaJiaoHuan:"被动【等价交换】",bnzz_bj_dengJiaJiaoHuan_info:"你的【治疗】只能抵御法术伤害；<span style=\"color:#E6B85C\">（你在回合外如此做时）</span>弃1张牌。",bnzz_bj_dengJiaJiaoHuan_discard:'等价交换',
 bnzz_bj_peiFangJiLu:"启动【配方记录】",bnzz_bj_peiFangJiLu_info:"<span style=\"color:#E6B85C\">（你摸1张牌【展示】）</span>目标角色弃1张牌。",
 bnzz_bj_shiYanHeCheng:"法术【试验合成】",bnzz_bj_shiYanHeCheng_info:"<span style=\"color:#E6B85C\">（弃2张牌【展示】）</span>对自己造成1点法术伤害③；<span style=\"color:#E6B85C\">（若弃牌为同系，且含法术牌）</span>对目标对手造成1点法术伤害③，目标队友弃1张牌。",
 bnzz_bj_jinJiLianCheng:"法术【禁忌炼成】",bnzz_bj_jinJiLianCheng_info:"<span style=\"color:#E6B85C\">（手牌数＜4时）</span>你将手牌数补到上限，选择一项发动：<br>• 将我方战绩区的所有<span class='lan'>【水晶】</span>转换为<span style=\"color:#E02B17\">【宝石】</span><br>• 将目标角色的1<span class='lan'>【水晶】</span>转换为<span style=\"color:#E02B17\">【宝石】</span>",
 bnzz_bj_baiYinXuLie:"响应【白银序列】【回合限定】",bnzz_bj_baiYinXuLie_info:"<span style=\"color:#E6B85C\">（你的手牌数变为1或5时）</span>你+1【治疗】；<span style=\"color:#E6B85C\">（若因此【治疗】溢出，移除所有【治疗】）</span>对4名目标角色各造成1点法术伤害③。",
 bnzz_bj_luZhaChongLian:"启动【炉渣重炼】",bnzz_bj_luZhaChongLian_info:"<span style=\"color:#0C9CE6\">【水晶】</span>你与目标队友【交换】1张手牌。",
 bnzz_bj_chaoFanRongHe:"法术【超凡融合】",bnzz_bj_chaoFanRongHe_info:"<span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">（弃2张法术牌或2张同系牌【展示】）</span>目标角色+1<span style=\"color:#E02B17\">【宝石】</span>。"
});
characters.bnzz_bj_lianJinXueZhe=['bnzz_bj_lianJinXueZhe_name','yongGroup',4,['bnzz_bj_dengJiaJiaoHuan','bnzz_bj_peiFangJiLu','bnzz_bj_shiYanHeCheng','bnzz_bj_jinJiLianCheng','bnzz_bj_baiYinXuLie','bnzz_bj_luZhaChongLian','bnzz_bj_chaoFanRongHe'],[]];

// 黄金圣座·赫卡尔特
Object.assign(cards,{
 bnzz_bj_riZhaoTa_card:{type:'special',enable:false,fullskin:true,image:'ext:百年战争·变局/mark_bnzz_riZhaoTaStack.webp'},
 bnzz_bj_shenWeiTa_card:{type:'special',enable:false,fullskin:true,image:'ext:百年战争·变局/mark_bnzz_shenWeiTaStack.webp'},
 bnzz_bj_shengJianTa_card:{type:'special',enable:false,fullskin:true,image:'ext:百年战争·变局/mark_bnzz_shengJianTaStack.webp'},
 bnzz_bj_wanXiangTa_card:{type:'special',enable:false,fullskin:true,image:'ext:百年战争·变局/mark_bnzz_wanXiangTaStack.webp'}
});
function towerMark(kind,name){
 const id='bnzz_bj_'+kind+'Ta';
 return {
  charlotte:true,markimage:bnzzBjMarkImage(kind+'TaStack'),
  intro:{
   name,content:'expansion',show:true,nocount:true,
   mark(dialog,storage,player){
    const cards=player.getExpansions(id),stack=player.getExpansions(id+'Stack');
    if(!cards.length)return;
    dialog.addSmall(cards);
    dialog.addText('叠放牌（'+stack.length+'）');
    if(stack.length)dialog.addAuto(stack);
   }
  }
 };
}
Object.assign(skills,{
 bnzz_bj_towerRules:{
  charlotte:true,
  kinds:['riZhao','shenWei','shengJian','wanXiang'],
  find(k){for(const p of game.filterPlayer()){const card=p.getExpansions('bnzz_bj_'+k+'Ta').find(c=>c.name==='bnzz_bj_'+k+'Ta_card');if(card)return {p,card,k,stack:p.getExpansions('bnzz_bj_'+k+'TaStack')};}return null;},
  all(){return lib.skill.bnzz_bj_towerRules.kinds.map(k=>lib.skill.bnzz_bj_towerRules.find(k)).filter(Boolean);},
  owner(t){return game.filterPlayer().find(p=>p.playerid===t?.card.storage?.bnzzTowerOwner);},
  action(e,p){if(!e||e.player!==p||e.yingZhan)return null;let n=e;for(let i=0;n&&i<24;i++,n=n.parent||n.getParent?.()){if(n!==e&&(n.name==='useCard'||n.name==='useSkill'))return null;if(n.action||n.extraXingDongType)return n;if(n.name==='phase'||n.name==='xingDong')return null;}return null;},
  async obtain(p,k){if(lib.skill.bnzz_bj_towerRules.find(k))return;const c=game.createCard2('bnzz_bj_'+k+'Ta_card', '', '');game.broadcastAll(function(c,id){c.storage??={};c.storage.bnzzTowerOwner=id;},c,p.playerid);await p.addGaiPai(c,p,'bnzz_bj_'+k+'Ta',true);},
  async remove(t){if(!t)return;const cs=t.p.getExpansions('bnzz_bj_'+t.k+'TaStack');if(cs.length)await t.p.discard(cs,'bnzz_bj_'+t.k+'TaStack');if(t.p.getExpansions('bnzz_bj_'+t.k+'Ta').includes(t.card))await t.p.lose(t.card,ui.special).set('type','exclusiveCardRemove').set('getlx',false);},
  async transfer(t,q){if(!t||q===t.p)return;const cs=t.p.getExpansions('bnzz_bj_'+t.k+'TaStack');await q.addGaiPai(t.card,t.p,'bnzz_bj_'+t.k+'Ta',true);if(cs.length&&q.getExpansions('bnzz_bj_'+t.k+'Ta').includes(t.card))await q.addGaiPai(cs,t.p,'bnzz_bj_'+t.k+'TaStack',true);}
 },
 bnzz_bj_shengZuoZhiJu:{
  init(){for(const s of ['bnzz_bj_shengJianTa','bnzz_bj_riZhaoTaStack','bnzz_bj_shenWeiTaStack','bnzz_bj_shengJianTaStack','bnzz_bj_wanXiangTaStack','bnzz_bj_shenEnZhiJuSuo','bnzz_bj_shenEnZhiJuSuo_end','bnzz_bj_shenWeiZhiShiFeng','bnzz_bj_chiJieZhiShengLing','bnzz_bj_gongWeiZhiLiQi','bnzz_bj_gongWeiZhiLiQi_bind','bnzz_bj_gongWeiZhiLiQi_expire','bnzz_bj_jianChaZhiShengYan'])game.addGlobalSkill(s);},
  forced:true,trigger:{global:'gameStart'},async content(e,t,p){await lib.skill.bnzz_bj_towerRules.obtain(p,'riZhao');},group:'bnzz_bj_shengZuoZhiJu_heal',
  onremove:async function(p){for(const t of lib.skill.bnzz_bj_towerRules.all())if(t.card.storage?.bnzzTowerOwner===p.playerid)await lib.skill.bnzz_bj_towerRules.remove(t);}
 },
 bnzz_bj_shengZuoZhiJu_heal:{forced:true,trigger:{player:'phaseEnd'},filter(e,p){const sun=lib.skill.bnzz_bj_towerRules.find('riZhao');if(!sun||lib.skill.bnzz_bj_towerRules.owner(sun)!==p)return false;return lib.skill.bnzz_bj_towerRules.all().some(t=>t.k!=='riZhao'&&t.stack.some(c=>sun.stack.some(d=>get.xiBie(c)===get.xiBie(d))));},async content(e,t,p){const ts=await p.chooseTarget(true,'圣座之居：我方1名角色获得1治疗',function(c,p,q){return q.side===p.side;}).set('ai',q=>q.getZhiLiaoLimit()-q.zhiLiao).forResultTargets()||[];if(ts[0])await ts[0].addZhiLiao(1,p);}},
 bnzz_bj_peiLiMuZhiShengQuan:{trigger:{player:'phaseEnd'},filter(e,p){return get.zhanJi(p.side).length>0&&lib.skill.bnzz_bj_towerRules.all().length<4;},
  async cost(e,t,p){const ks=lib.skill.bnzz_bj_towerRules.kinds.filter(k=>!lib.skill.bnzz_bj_towerRules.find(k)),opts=ks.map(k=>'bnzz_bj_'+k+'Ta_card');const c=await p.chooseControl(opts.concat('cancel2')).set('prompt','佩利穆之圣权：移除1战绩星石，获得未在场的塔').set('ai',()=>0).forResultControl();e.result={bool:opts.includes(c),cost_data:ks[opts.indexOf(c)]};},
  async content(e,t,p){const k=e.cost_data;if(!k||lib.skill.bnzz_bj_towerRules.find(k)||!get.zhanJi(p.side).length)return;const opts=['shuiJing','baoShi'].filter(x=>get.zhanJi(p.side).includes(x));const c=opts.length===1?opts[0]:await p.chooseControl(opts).set('prompt','选择移除的战绩星石').set('ai',()=>0).forResultControl();if(!opts.includes(c)||!get.zhanJi(p.side).includes(c))return;await p.removeZhanJi(c,1);await lib.skill.bnzz_bj_towerRules.obtain(p,k);}
 },
 bnzz_bj_huangJinShengGe:{type:'faShu',enable:'faShu',filter(e,p){return p.canBiShaShuiJing()&&p.countCards('h',c=>lib.filter.cardDiscardable(c,p,'bnzz_bj_huangJinShengGe'))>0;},selectCard:1,position:'h',filterCard(c,p){return lib.filter.cardDiscardable(c,p,'bnzz_bj_huangJinShengGe');},discard:false,lose:false,filterTarget:true,
  async content(e,t,p){const q=e.target,c=e.cards?.[0];if(!q?.isIn()||!p.canBiShaShuiJing()||!c||!p.getCards('h').includes(c)||!lib.filter.cardDiscardable(c,p,'bnzz_bj_huangJinShengGe'))return;await p.removeBiShaShuiJing();await p.discard(c);let n=1;const towers=lib.skill.bnzz_bj_towerRules.all(),cs=towers.flatMap(t=>t.stack),xis=[...new Set(cs.map(c=>get.xiBie(c)))];
   if(xis.length){const xi=await p.chooseControl(xis).set('prompt','黄金圣歌：选择叠牌系列').set('bnzzTowerCounts',Object.fromEntries(xis.map(x=>[x,cs.filter(c=>get.xiBie(c)===x).length]))).set('ai',function(){const m=_status.event.bnzzTowerCounts;return Object.keys(m).sort((a,b)=>m[b]-m[a])[0];}).forResultControl();
    n=cs.filter(c=>get.xiBie(c)===xi).length||1;const r=await p.chooseButton(['黄金圣歌：选择移除1座塔',towers.map(t=>t.card)],true).set('ai',()=>1).forResult();const tower=towers.find(t=>t.card===r?.links?.[0]);if(tower)await lib.skill.bnzz_bj_towerRules.remove(tower);
   }
   if(q.isIn())await q.faShuDamage(n,p,'nocard');
  },ai:{shuiJing:true,order:4,result:{target(p,q){return get.damageEffect(q,1);}}}
 },
 bnzz_bj_riZhaoTa:towerMark('riZhao','日照塔'),
 bnzz_bj_shenWeiTa:towerMark('shenWei','神威塔'),
 bnzz_bj_shengJianTa:towerMark('shengJian','圣剑塔'),
 bnzz_bj_wanXiangTa:towerMark('wanXiang','万象塔'),
 bnzz_bj_riZhaoTaStack:{charlotte:true},
 bnzz_bj_shenWeiTaStack:{charlotte:true},
 bnzz_bj_shengJianTaStack:{charlotte:true},
 bnzz_bj_wanXiangTaStack:{charlotte:true},
 bnzz_bj_shenEnZhiJuSuo:{trigger:{player:'xingDongBegin'},filter(e,p){const t=lib.skill.bnzz_bj_towerRules.find('riZhao');return t?.p===p&&t.stack.length>0;},
  async cost(e,t,p){const c=await p.chooseControl('叠牌入手','移除并重新叠牌','cancel2').set('prompt','神恩之居所').set('ai',()=>0).forResultControl();e.result={bool:c!=='cancel2'&&!!c,cost_data:c};},
  async content(e,t,p){const tower=lib.skill.bnzz_bj_towerRules.find('riZhao');if(tower?.p!==p||!tower.stack.length)return;if(e.cost_data==='叠牌入手')await p.gain(tower.stack,'gain2');else{await p.discard(tower.stack,'bnzz_bj_riZhaoTaStack');const cs=get.cards(1);if(cs.length)await p.addGaiPai(cs,'bnzz_bj_riZhaoTaStack',true);}}
 },
 bnzz_bj_shenEnZhiJuSuo_end:{trigger:{player:'xingDongEnd'},filter(e,p){const t=lib.skill.bnzz_bj_towerRules.find('riZhao');return t?.p===p&&!t.stack.length&&p.countCards('h')>0;},
  async cost(e,t,p){const r=await p.chooseCard('h','神恩之居所：将1张手牌叠放于日照塔').set('ai',c=>4-get.value(c)).forResult();e.result={bool:!!r?.bool,cards:r?.cards||[]};},
  async content(e,t,p){const tower=lib.skill.bnzz_bj_towerRules.find('riZhao'),c=e.cards?.[0];if(tower?.p===p&&!tower.stack.length&&p.getCards('h').includes(c))await p.addGaiPai(c,p,'bnzz_bj_riZhaoTaStack',true);}
 },
 bnzz_bj_shenWeiZhiShiFeng:{trigger:{player:'phaseBegin'},filter(e,p){const t=lib.skill.bnzz_bj_towerRules.find('shenWei'),o=lib.skill.bnzz_bj_towerRules.owner(t);return !!o&&o.side===p.side&&(t.stack.length>0||p.countCards('h')>0);},check(){return true;},
  async content(e,t,p){const tower=lib.skill.bnzz_bj_towerRules.find('shenWei'),o=lib.skill.bnzz_bj_towerRules.owner(tower);if(!o||o.side!==p.side)return;if(tower.stack.length){await p.gain(tower.stack,'gain2');await lib.skill.bnzz_bj_towerRules.remove(tower);}else{const r=await p.chooseCard('h',1,true,'神威之侍奉：叠放1张手牌').set('ai',c=>4-get.value(c)).forResult();if(r?.cards?.length)await tower.p.addGaiPai(r.cards,p,'bnzz_bj_shenWeiTaStack',true);}}
 },
 bnzz_bj_chiJieZhiShengLing:{type:'qiDong',trigger:{player:'qiDong'},canOrder(p,tower){return tower?.p===p&&[p.name,p.name1,p.name2].includes('bnzz_bj_huangJinShengZuo');},
  filter(e,p){return lib.skill.bnzz_bj_chiJieZhiShengLing.canOrder(p,lib.skill.bnzz_bj_towerRules.find('shengJian'))&&p.countCards('h')>0&&game.hasPlayer(q=>q!==p&&q.side===p.side);},
  async cost(e,t,p){const r=await p.chooseCardTarget({prompt:'持节之圣令：叠放1手牌并将圣剑塔转移给队友',position:'h',selectCard:1,filterCard:true,filterTarget(c,p,q){return q!==p&&q.side===p.side;},ai1(c){return 5-get.value(c);},ai2(q){return q.countCards('h');}}).forResult();e.result={bool:!!r?.bool,cards:r?.cards||[],targets:r?.targets||[]};},
  async content(e,t,p){const tower=lib.skill.bnzz_bj_towerRules.find('shengJian'),c=e.cards?.[0],q=e.targets?.[0];if(!lib.skill.bnzz_bj_chiJieZhiShengLing.canOrder(p,tower)||!q?.isIn()||q===p||q.side!==p.side||!p.getCards('h').includes(c))return;await p.addGaiPai(c,p,'bnzz_bj_shengJianTaStack',true);await lib.skill.bnzz_bj_towerRules.transfer(tower,q);}
 },
 bnzz_bj_gongWeiZhiLiQi:{trigger:{player:'gongJiEnd'},filter(e,p){const t=lib.skill.bnzz_bj_towerRules.find('shengJian'),o=lib.skill.bnzz_bj_towerRules.owner(t);return t?.p===p&&!!o&&o!==p&&o.side===p.side&&t.stack.length>0&&!!lib.skill.bnzz_bj_towerRules.action(e,p);},check(e,p){return p.countCards('h',c=>get.type(c)==='gongJi')>0;},
  async content(e,t,p){const tower=lib.skill.bnzz_bj_towerRules.find('shengJian');if(tower?.p!==p||!tower.stack.length)return;const xis=[...new Set(tower.stack.map(c=>get.xiBie(c)))];await p.discard(tower.stack,'bnzz_bj_shengJianTaStack');p.addExtraXingDong({xingDong:'gongJi',bnzzTowerXi:xis,prompt:'拱卫之利器：同系额外攻击伤害+1'});game.broadcastAll(function(p,id){p.storage.bnzz_bj_swordTowerExpire=id;},p,tower.card.cardid);}
 },
 bnzz_bj_gongWeiZhiLiQi_bind:{forced:true,trigger:{player:'gongJiBefore'},filter(e,p){const a=lib.skill.bnzz_bj_towerRules.action(e,p);return !!a?.bnzzTowerXi?.includes(get.xiBie(e.card));},async content(e,t){t.changeDamageNum(1);}},
 bnzz_bj_gongWeiZhiLiQi_expire:{forced:true,trigger:{global:'phaseEnd'},filter(e,p){return !!p.storage.bnzz_bj_swordTowerExpire;},async content(e,t,p){const id=p.storage.bnzz_bj_swordTowerExpire;game.broadcastAll(function(p){delete p.storage.bnzz_bj_swordTowerExpire;},p);const tower=lib.skill.bnzz_bj_towerRules.find('shengJian');if(tower?.card.cardid===id)await lib.skill.bnzz_bj_towerRules.remove(tower);}},
 bnzz_bj_jianChaZhiShengYan:{trigger:{player:'xingDongEnd'},filter(e,p){return lib.skill.bnzz_bj_towerRules.find('wanXiang')?.p===p&&ui.discardPile.childNodes.length>0;},check(){return true;},
  async content(e,t,p){const cs=Array.from(ui.discardPile.childNodes).randomGets(4);if(!cs.length)return;await p.showCards(cs,'监察之圣眼');const r=await p.chooseButton(['监察之圣眼：可获得1张展示牌',cs]).set('ai',b=>get.value(b.link)).forResult();const c=r?.links?.[0];if(c&&get.position(c)==='d')await p.gain(c,'gain2').set('shiQiXiaJiang',false);}
 }
});
Object.assign(translate,{
 bnzz_bj_huangJinShengZuo:"黄金圣座",bnzz_bj_huangJinShengZuo_name:"赫卡尔特",
 bnzz_bj_shengZuoZhiJu:"被动【圣座之居】",bnzz_bj_shengZuoZhiJu_info:"<span style=\"color:#E6B85C\">（游戏开始时）</span>获得<span style=\"color:#9A7027\">【日照塔】</span>；<span style=\"color:#E6B85C\">（回合结束时，</span><span style=\"color:#9A7027\">【日照塔】</span><span style=\"color:#E6B85C\">与其他</span><span style=\"color:#9A7027\">【塔】</span><span style=\"color:#E6B85C\">上已叠放的牌存在同系）</span>目标我方角色+1【治疗】。",
 bnzz_bj_peiLiMuZhiShengQuan:"响应【佩利穆之圣权】",bnzz_bj_peiLiMuZhiShengQuan_info:"<span style=\"color:#E6B85C\">（你的回合结束时，移除我方战绩区1【星石】）</span>选择获得一个未在场的<span style=\"color:#9A7027\">【塔】</span>。",
 bnzz_bj_huangJinShengGe:"法术【神术·黄金圣歌】",bnzz_bj_huangJinShengGe_info:"<span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（你弃1张牌）</span>对1名角色造成1点法术伤害③；<span style=\"color:#E6B85C\">（若在场的</span><span style=\"color:#9A7027\">【塔】</span><span style=\"color:#E6B85C\">上有X张已叠放的同系牌）</span>选择1个<span style=\"color:#9A7027\">【塔】</span>移除，本次伤害额外+（X-1）。",
 bnzz_bj_riZhaoTa:'专属【日照塔】',
 bnzz_bj_riZhaoTa_info:"<span class='greentext'>响应【神恩之居所】</span><br><span style=\"color:#E6B85C\">（行动阶段开始时，若此牌有叠牌）</span>选择一项发动：<br>• 将叠牌加入手牌<br>• 移除叠牌，从牌堆顶取1张牌叠放在此牌上。<br><span style=\"color:#E6B85C\">（你的行动阶段结束时，若此牌没有叠牌）</span>将1张手牌面朝上叠放在此牌上。",
 bnzz_bj_shenWeiTa:'专属【神威塔】',
 bnzz_bj_shenWeiTa_info:"<span class='greentext'>响应【神威之侍奉】</span><br><span style=\"color:#E6B85C\">（黄金圣座一方的角色获得）（你的回合开始时，若此牌上没有叠放牌）</span>将1张手牌面朝上叠放在此专属牌上，<span style=\"color:#E6B85C\">（若有叠放牌）</span>将其加入手牌，移除此专属牌。",
 bnzz_bj_shengJianTa:'专属【圣剑塔】',
 bnzz_bj_shengJianTa_info:"<span class='greentext'>启动【持节之圣令】</span><br><span style=\"color:#E6B85C\">（仅黄金圣座可用）</span>将1张手牌叠放在此牌上，然后将此牌转移至任意队友面前。<br><span class='greentext'>响应【拱卫之利器】</span><br><span style=\"color:#E6B85C\">（黄金圣座的队友拥有此牌时获得）（【攻击行动】结束时，移除此牌上叠放的牌）</span>额外+1【攻击行动】；<span style=\"color:#E6B85C\">（若本次额外攻击与任一移除牌同系）</span>本次攻击伤害额外+1。<span style=\"color:#E6B85C\">（回合结束时）</span>移除此牌。",
 bnzz_bj_wanXiangTa:'专属【万象塔】',
 bnzz_bj_wanXiangTa_info:"<span class='greentext'>响应【监察之圣眼】</span><br><span style=\"color:#E6B85C\">（你的行动阶段结束后）</span>随机展示弃牌堆4张牌，可选择将其中1张加入手牌，因此导致的爆牌不会导致士气下降。",
 bnzz_bj_riZhaoTaStack:'日照塔叠牌',bnzz_bj_shenWeiTaStack:'神威塔叠牌',bnzz_bj_shengJianTaStack:'圣剑塔叠牌',bnzz_bj_wanXiangTaStack:'万象塔叠牌',
 bnzz_bj_shenEnZhiJuSuo:'响应【神恩之居所】',
 bnzz_bj_shenWeiZhiShiFeng:'响应【神威之侍奉】',
 bnzz_bj_chiJieZhiShengLing:'启动【持节之圣令】',
 bnzz_bj_gongWeiZhiLiQi:'响应【拱卫之利器】',
 bnzz_bj_jianChaZhiShengYan:'响应【监察之圣眼】'
});
characters.bnzz_bj_huangJinShengZuo=['bnzz_bj_huangJinShengZuo_name','yongGroup',5,['bnzz_bj_shengZuoZhiJu','bnzz_bj_peiLiMuZhiShengQuan','bnzz_bj_huangJinShengGe','bnzz_bj_riZhaoTa','bnzz_bj_shenWeiTa','bnzz_bj_shengJianTa','bnzz_bj_wanXiangTa'],[]];

// 颂法者·羽方
Object.assign(skills,{
 bnzz_bj_yufangRules:{
  charlotte:true,
  action(e,p){if(!e||e.player!==p||e.yingZhan)return null;let n=e;for(let i=0;n&&i<24;i++,n=n.parent||n.getParent?.()){if(n!==e&&(n.name==='useCard'||n.name==='useSkill'))return null;if(n.action||n.extraXingDongType)return n;if(n.name==='phase'||n.name==='xingDong')return null;}return null;}
 },
 bnzz_bj_jianBingFaZe:{forced:true,trigger:{player:'changeNengLiangBefore'},filter(e){return e.num>0&&e.xingShi==='baoShi';},mod:{maxNengLiang(p,n){return n+1;}},async content(e,t,p){t.xingShi='shuiJing';t.num=Math.min(t.num*2,Math.max(0,p.getNengLiangLimit()-p.countNengLiangAll()));}},
 bnzz_bj_jianYinGouZhu:{trigger:{player:'gongJiEnd'},filter(e,p){return !!lib.skill.bnzz_bj_yufangRules.action(e,p);},check(){return true;},
  async content(e,t,p){const cs=get.cards(1);if(cs.length)await bj_place(p,cs,'bnzz_bj_jianYin',true);await e.trigger('bnzz_bj_jianYinBuilt');}
 },
 bnzz_bj_yunLvZhiRen:{
  forced:true,trigger:{player:'useCardBefore'},filter(e,p){return !!e.card&&(e.cards||[]).some(c=>p.getCards('h').includes(c))&&p.getExpansions('bnzz_bj_jianYin').some(c=>get.name(c)===get.name(e.card));},
  async content(e,t){t.bnzzYufangHand=true;},group:'bnzz_bj_yunLvZhiRen_effect'
 },
 bnzz_bj_yunLvZhiRen_effect:{forced:true,trigger:{player:['gongJiBefore','faShuBefore','shengGuang']},filter(e){return e.bnzzYufangHand;},
  async content(e,t,p){delete t.bnzzYufangHand;const name=get.name(t.card);
   if(get.type(t.card)==='gongJi'){t.changeDamageNum(1);return;}
   if(name==='xuRuo'){await p.draw(1);await p.chooseToDiscard('h',1,true);return;}
   if(name==='moDan'){
    if(!await p.chooseBool('韵律之刃：逆向传递本次魔弹？').set('ai',()=>true).forResultBool())return;
    game.broadcastAll(function(){game.moDanFangXiang=game.moDanFangXiang==='zuo'?'you':'zuo';});
    let q=p;for(let i=0;i<game.players.length;i++){q=game.moDanFangXiang==='zuo'?q.getPrevious():q.getNext();if(q.side!==p.side&&!q.hasMark('_moDan'))break;}
    if(q!==p&&q.side!==p.side&&!q.hasMark('_moDan')){t.target=q;t.targets=[q];}return;
   }
   if(!['zhongDu','shengDun','shengGuang'].includes(name))return;
   const ts=await p.chooseTarget(true,'韵律之刃：选择效果目标',function(c,p,q){return _status.event.bnzzYufangName!=='zhongDu'||q!==p;}).set('bnzzYufangName',name).set('ai',function(q){const n=_status.event.bnzzYufangName,p=_status.event.player;return n==='zhongDu'?get.damageEffect2(q,p,1):n==='shengDun'?get.attitude(p,q)*(q.countCards('h')>0?1:0):get.attitude(p,q)*(q.zhiLiao<q.getZhiLiaoLimit()?1:0);}).forResultTargets()||[];
   const q=ts[0];if(!q?.isIn())return;if(name==='zhongDu')await q.faShuDamage(1,p,'nocard');else if(name==='shengDun')await q.chooseToDiscard('h',1,true);else await q.addZhiLiao(1,p);
  }
 },
 bnzz_bj_erChongPoSui:{trigger:{player:'bnzz_bj_jianYinBuilt'},filter(e,p){const cs=p.getExpansions('bnzz_bj_jianYin');return cs.some((c,i)=>cs.slice(i+1).some(d=>get.name(c)===get.name(d)));},
  async cost(e,t,p){const r=await p.chooseTarget('二重破碎：移除全部剑印，对你和目标各造成2点法术伤害').set('ai',function(q){return get.damageEffect2(q,_status.event.player,2)+get.damageEffect2(_status.event.player,_status.event.player,2);}).forResult();e.result={bool:!!r?.bool,targets:r?.targets||[]};},
  async content(e,t,p){const cs=p.getExpansions('bnzz_bj_jianYin'),q=e.targets?.[0];if(!cs.length||!q?.isIn())return;await p.discard(cs,'bnzz_bj_jianYin');await p.faShuDamage(2,p,'nocard');if(q.isIn())await q.faShuDamage(2,p,'nocard');}
 },
 bnzz_bj_qiYuanGongShi:{usable:1,trigger:{player:'gongJiEnd'},filter(e,p){return p.canBiShaShuiJing()&&!!lib.skill.bnzz_bj_yufangRules.action(e,p);},check(){return true;},
  async content(e,t,p){if(!p.canBiShaShuiJing())return;await p.removeBiShaShuiJing();
   if(p.countCards('h')&&p.getExpansions('bnzz_bj_jianYin').length){
    const r=await p.chooseCard('h','起源公式：可选择1张手牌与剑印交换').set('ai',c=>4-get.value(c)).forResult();
    if(r?.bool&&p.getCards('h').includes(r.cards[0])){
     const x=await p.chooseButton(['选择换入手牌的剑印',p.getExpansions('bnzz_bj_jianYin')],true).set('ai',b=>get.value(b.link)).forResult();
     const old=x?.links?.[0],hand=r.cards[0];
     if(old&&p.getExpansions('bnzz_bj_jianYin').includes(old)&&p.getCards('h').includes(hand)){await p.lose([old],ui.special).set('type','bnzzSwordSealExchange');await p.addGaiPai([hand],p,'bnzz_bj_jianYin',true);await p.gain([old],'gain2');}
    }
   }
   const choice=await p.chooseControl('攻击行动','法术行动').set('prompt','起源公式：选择额外行动').set('ai',function(){return _status.event.player.countCards('h',c=>get.type(c)==='gongJi')?0:1;}).forResultControl();
   p.addExtraXingDong({xingDong:choice==='攻击行动'?'gongJi':'faShu',prompt:'起源公式：额外行动'});
  },ai:{shuiJing:true}
 },
 bnzz_bj_jianYin:{intro:{name:'剑印',content:'gaiPai',markcount:'gaiPai',show:true,max:3},markimage: bnzzBjMarkImage('jianYin'),onremove:async function(p,s){const cs=p.getExpansions(s);if(cs.length)await p.discard(cs,s);}}
});
Object.assign(translate,{
 bnzz_bj_songFaZhe:"颂法者",bnzz_bj_songFaZhe_name:"羽方",
 bnzz_bj_jianBingFaZe:"被动【兼并法则】",bnzz_bj_jianBingFaZe_info:"你的【能量】上限+1；<span style=\"color:#E6B85C\">（你获得</span><span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">时）</span>转换为2<span class='lan'>【水晶】</span>。",
 bnzz_bj_jianYinGouZhu:"响应【剑印构筑】",bnzz_bj_jianYinGouZhu_info:"<span style=\"color:#E6B85C\">（【攻击行动】结束时）</span>从牌堆抽一张牌作为<span class='lan'>【剑印】</span>。",
 bnzz_bj_yunLvZhiRen:"被动【韵律之刃】",bnzz_bj_yunLvZhiRen_info:"<span style=\"color:#E6B85C\">（使用与</span><span class='lan'>【剑印】</span><span style=\"color:#E6B85C\">同名的手牌时）</span>根据此牌的牌名发动效果：<br>•<span style=\"color:#E6B85C\">（同名攻击牌）</span>本次攻击的伤害额外+1。<br>•<span style=\"color:#E6B85C\">（【中毒】）</span>对1名其他角色造成1点法术伤害③。<br>•<span style=\"color:#E6B85C\">（【虚弱】）</span>你摸1张牌，弃1张牌。<br>•<span style=\"color:#E6B85C\">（【圣盾】）</span>目标角色弃1张牌。<br>•<span style=\"color:#E6B85C\">（【圣光】）</span>目标角色+1【治疗】。<br>•<span style=\"color:#E6B85C\">（【魔弹】）</span>你可以逆向传递之。",
 bnzz_bj_erChongPoSui:"响应【二重破碎】",bnzz_bj_erChongPoSui_info:"<span style=\"color:#E6B85C\">（【剑印构筑】结算后，存在同名</span><span class='lan'>【剑印】</span><span style=\"color:#E6B85C\">，移除你的所有</span><span class='lan'>【剑印】</span><span style=\"color:#E6B85C\">）</span>对你和目标角色各造成2点法术伤害③。",
 bnzz_bj_qiYuanGongShi:"响应【起源公式】【回合限定】",bnzz_bj_qiYuanGongShi_info:"<span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（【攻击行动】结束时）</span>你可将1张手牌与1个<span class='lan'>【剑印】</span>交换；额外+1【攻击行动】或【法术行动】。",
 bnzz_bj_jianYin:"【剑印】",bnzz_bj_jianYin_info:"展示型盖牌，上限是3。",bnzz_bj_yunLvZhiRen_effect:'韵律之刃'
});
characters.bnzz_bj_songFaZhe=['bnzz_bj_songFaZhe_name','yongGroup',4,['bnzz_bj_jianBingFaZe','bnzz_bj_jianYinGouZhu','bnzz_bj_yunLvZhiRen','bnzz_bj_erChongPoSui','bnzz_bj_qiYuanGongShi','bnzz_bj_jianYin'],[]];

// 枪炮师·诺贝尔
Object.assign(skills,{
 bnzz_bj_gangTieZhiXin:{forced:true,lastDo:true,priority:-100,trigger:{player:'shouDaoShangHai'},filter(e){return e.num>4;},async content(e,t){t.setDamageNum(4);}},
 bnzz_bj_wuBeiJiaShe:{
  type:'qiDong',trigger:{player:'qiDong'},
  filter(e,p){return p.countCards('h',c=>get.xiBie(c)==='huo'&&lib.filter.cardDiscardable(c,p,'bnzz_bj_wuBeiJiaShe'))>0||p.countCards('h',c=>get.type(c)==='faShu'&&lib.filter.cardDiscardable(c,p,'bnzz_bj_wuBeiJiaShe'))>=2;},
  async cost(e,t,p){
   const opts=[];if(p.countCards('h',c=>get.xiBie(c)==='huo'&&lib.filter.cardDiscardable(c,p,'bnzz_bj_wuBeiJiaShe')))opts.push('火系牌：+1装药');if(p.countCards('h',c=>get.type(c)==='faShu'&&lib.filter.cardDiscardable(c,p,'bnzz_bj_wuBeiJiaShe'))>=2)opts.push('2张法术：+3装药并进入形态');
   const choice=await p.chooseControl(opts.concat('cancel2')).set('prompt','武备架设：本回合不能锁定').set('bnzzNobelWorth',p.countZhiShiWu('bnzz_bj_zhuangYao')<2).set('ai',function(){return _status.event.bnzzNobelWorth?0:'cancel2';}).forResultControl();
   if(!opts.includes(choice)){e.result={bool:false};return;}const form=choice===opts.find(v=>v.startsWith('2张'));
   const r=await p.chooseCard('h',form?2:1,true,'武备架设：弃置费用牌').set('bnzzNobelForm',form).set('filterCard',function(c,p){return (_status.event.bnzzNobelForm?get.type(c)==='faShu':get.xiBie(c)==='huo')&&lib.filter.cardDiscardable(c,p,'bnzz_bj_wuBeiJiaShe');}).set('ai',c=>6-get.value(c)).forResult();
   e.result={bool:!!r?.bool,cards:r?.cards||[],cost_data:form};
  },
  async content(e,t,p){const form=e.cost_data,list=e.cards||[];if(list.length!==(form?2:1)||!list.every(c=>p.getCards('h').includes(c)&&(form?get.type(c)==='faShu':get.xiBie(c)==='huo')&&lib.filter.cardDiscardable(c,p,'bnzz_bj_wuBeiJiaShe')))return;
   await p.discard(list).set('showCards',true);p.addTempSkill('bnzz_bj_suoDingBlocked',{global:'phaseAfter'});await p.addZhiShiWu('bnzz_bj_zhuangYao',form?3:1);if(form){p.addSkill('bnzz_bj_huoLiJiuXu');await p.hengZhi();}}
 },
 bnzz_bj_suoDingBlocked:{charlotte:true},
 bnzz_bj_huoLiJiuXu:{charlotte:true,mark:true,marktext:'炮',intro:{content:'回合结束时：装药为0则重置退出，否则弃2张牌并受到2点法术伤害。'}},
 bnzz_bj_canShuTiaoJie:{forced:true,trigger:{player:'phaseEnd'},filter(e,p){return p.hasSkill('bnzz_bj_huoLiJiuXu');},async content(e,t,p){if(!p.countZhiShiWu('bnzz_bj_zhuangYao')){p.removeSkill('bnzz_bj_huoLiJiuXu');await p.chongZhi();}else{await p.chooseToDiscard('h',2,true,'参数调节：弃置2张牌');await p.faShuDamage(2,p,'nocard');}}},
 bnzz_bj_jiQiangLianShe:{
  trigger:{player:'gongJiBefore'},filter(e,p){return e.yingZhan!==true&&!!e.target&&p.countZhiShiWu('bnzz_bj_zhuangYao')>0;},
  check(e,p){return e.target.side!==p.side;},
  async content(e,t,p){if(p.countZhiShiWu('bnzz_bj_zhuangYao')<1)return;await p.removeZhiShiWu('bnzz_bj_zhuangYao',1);e.bnzzNobelBonus=0;e.bnzzNobelLockMax=1;e.bnzzNobelTarget=t.target;e.bnzzNobelDamage=(t.damageNum??2)+1;await e.trigger('bnzz_bj_nobelAmmoPaid');t.changeDamageNum(1+e.bnzzNobelBonus);t.customArgs??={};t.customArgs.bnzzNobelBurst={target:t.target?.playerid,bonus:e.bnzzNobelBonus};},
  group:'bnzz_bj_jiQiangLianShe_miss'
 },
 bnzz_bj_jiQiangLianShe_miss:{forced:true,trigger:{player:'gongJiEnd'},filter(e,p){return !e.target&&!!e.customArgs?.bnzzNobelBurst&&game.hasPlayer(q=>q.side!==p.side&&q.playerid!==e.customArgs.bnzzNobelBurst.target);},
  async content(e,t,p){const data=t.customArgs.bnzzNobelBurst;delete t.customArgs.bnzzNobelBurst;
   const targets=await p.chooseTarget(true,'机枪连射：对原攻击目标以外的1名对手造成附加攻击伤害',function(c,p,q){return q.side!==p.side&&q.playerid!==_status.event.bnzzNobelExcluded;}).set('bnzzNobelExcluded',data.target).set('bnzzNobelDamage',1+data.bonus).set('ai',function(q){return get.damageEffect2(q,_status.event.player,_status.event.bnzzNobelDamage);}).forResultTargets()||[];
   if(targets[0]?.isIn())await targets[0].damage(1+data.bonus,p,'nocard');}
 },
 bnzz_bj_chuanJiaFeiDan:{type:'faShu',enable:'faShu',filter(e,p){return p.countZhiShiWu('bnzz_bj_zhuangYao')>=2&&game.hasPlayer(q=>q.side!==p.side);},filterTarget:lib.filter.opponent,
  async content(e,t,p){if(!e.target?.isIn()||p.countZhiShiWu('bnzz_bj_zhuangYao')<2)return;await p.removeZhiShiWu('bnzz_bj_zhuangYao',2);e.bnzzNobelBonus=0;e.bnzzNobelLockMax=1;e.bnzzNobelTarget=e.target;e.bnzzNobelDamage=2;await e.trigger('bnzz_bj_nobelAmmoPaid');await e.target.faShuDamage(2+e.bnzzNobelBonus,p,'nocard');},ai:{order:4,result:{target(p,q){return get.damageEffect(q,2);}}}
 },
 bnzz_bj_suoDing:{trigger:{player:'bnzz_bj_nobelAmmoPaid'},filter(e,p){return !p.hasSkill('bnzz_bj_suoDingBlocked')&&get.zhanJi(p.side).includes('baoShi');},
  async cost(e,t,p){
   const max=Math.min(t.bnzzNobelLockMax||1,get.zhanJi(p.side).filter(x=>x==='baoShi').length);
   const opts=Array.from({length:max},(_,i)=>String(i+1));
   const target=t.bnzzNobelTarget;
   let preferred='cancel2', best=0;
   if(target?.isIn()&&target.side!==p.side&&!target.hasSkillTag('noShiQiXiaJiang')){
    const capacity=Math.max(0,target.getHandcardLimit()-target.countCards('h'))+target.countZhiLiao();
    const base=t.bnzzNobelDamage;
    const morale=get.shiQi(target.side);
    const existing=Math.min(morale,Math.max(0,base-capacity));
    for(const option of opts){
     const cost=Number(option), overflow=Math.min(morale,Math.max(0,base+cost-capacity));
     const value=2*(overflow-existing)-cost+(overflow>=morale&&existing<morale?3:0);
     if(value>best){best=value;preferred=option;}
    }
   }
   const choice=await p.chooseControl(opts.concat('cancel2'))
    .set('prompt','锁定：移除等量战绩区宝石，增加本次技能伤害')
    .set('bnzzNobelLockChoice',preferred).set('ai',()=>_status.event.bnzzNobelLockChoice).forResultControl();
   e.result={bool:opts.includes(choice),cost_data:Number(choice)};
  },
  async content(e,t,p){const n=e.cost_data;if(p.hasSkill('bnzz_bj_suoDingBlocked')||!Number.isInteger(n)||n<1||n>(t.bnzzNobelLockMax||1)||get.zhanJi(p.side).filter(x=>x==='baoShi').length<n)return;await p.removeZhanJi('baoShi',n);t.bnzzNobelBonus=n;}
 },
 bnzz_bj_shiRiPaoJi:{type:'faShu',enable:'faShu',filter(e,p){return p.canBiShaBaoShi()&&p.countZhiShiWu('bnzz_bj_zhuangYao')>=3&&game.hasPlayer(q=>q.side!==p.side);},filterTarget:lib.filter.opponent,
  async content(e,t,p){if(!e.target?.isIn()||!p.canBiShaBaoShi()||p.countZhiShiWu('bnzz_bj_zhuangYao')<3)return;await p.removeBiShaBaoShi();await p.removeZhiShiWu('bnzz_bj_zhuangYao',3);e.bnzzNobelBonus=0;e.bnzzNobelLockMax=2;e.bnzzNobelTarget=e.target;e.bnzzNobelDamage=3;await e.trigger('bnzz_bj_nobelAmmoPaid');await e.target.faShuDamage(3+e.bnzzNobelBonus,p,'nocard');},ai:{baoShi:true,order:4.2,result:{target(p,q){return get.damageEffect(q,3);}}}
 },
 bnzz_bj_zhuangYao:{intro:{name:'装药',content:'mark',max:3},markimage: bnzzBjMarkImage('zhuangYao'),onremove:'storage'}
});
Object.assign(translate,{
 bnzz_bj_qiangPaoShi:"枪炮师",bnzz_bj_qiangPaoShi_name:"诺贝尔",
 bnzz_bj_gangTieZhiXin:"被动【钢铁之心】",bnzz_bj_gangTieZhiXin_info:"每次你受到的伤害至多为4点③。",
 bnzz_bj_wuBeiJiaShe:"启动【武备架设】",bnzz_bj_wuBeiJiaShe_info:"选择一项执行，本回合不能发动【锁定】：<br>•<span style=\"color:#E6B85C\">（弃1张火系牌【展示】）</span>你+1<span style=\"color:#A13F32\">【装药】</span>。<br>•<span style=\"color:#E6B85C\">（弃2张法术牌【展示】）</span>你+3<span style=\"color:#A13F32\">【装药】</span>，【横置】进入【火力就绪形态】。",
 bnzz_bj_canShuTiaoJie:"被动【参数调节】",bnzz_bj_canShuTiaoJie_info:"<span style=\"color:#E6B85C\">（【火力就绪形态】下，回合结束时，</span><span style=\"color:#A13F32\">【装药】</span><span style=\"color:#E6B85C\">为0）</span>【重置】；<span style=\"color:#E6B85C\">（若不为0）</span>你弃2张牌，对自己造成2点法术伤害③。",
 bnzz_bj_jiQiangLianShe:"响应【机枪连射】",bnzz_bj_jiQiangLianShe_info:"<span style=\"color:#E6B85C\">（主动攻击前①，移除1点</span><span style=\"color:#A13F32\">【装药】</span><span style=\"color:#E6B85C\">）</span>本次攻击伤害额外+1；<span style=\"color:#E6B85C\">（若未命中②）</span>你对攻击目标以外的另一对手造成1点攻击伤害③。",bnzz_bj_jiQiangLianShe_miss:'机枪连射',
 bnzz_bj_chuanJiaFeiDan:"法术【穿甲飞弹】",bnzz_bj_chuanJiaFeiDan_info:"<span style=\"color:#E6B85C\">（移除2点</span><span style=\"color:#A13F32\">【装药】</span><span style=\"color:#E6B85C\">）</span>对目标对手造成2点法术伤害③。",
 bnzz_bj_suoDing:"响应【锁定】",bnzz_bj_suoDing_info:"<span style=\"color:#E6B85C\">（移除</span><span style=\"color:#A13F32\">【装药】</span><span style=\"color:#E6B85C\">时，移除我方战绩区1</span><span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">）</span>本次技能造成的伤害额外+1。",
 bnzz_bj_shiRiPaoJi:"法术【蚀日炮击】",bnzz_bj_shiRiPaoJi_info:"<span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">（移除3点</span><span style=\"color:#A13F32\">【装药】</span><span style=\"color:#E6B85C\">）</span>对目标对手造成3点法术伤害③；<span style=\"color:#E6B85C\">（若响应【锁定】）</span>技能条件、效果中的“1”改为“X”<span style=\"color:#E6B85C\">（X＜3）</span>。",
 bnzz_bj_zhuangYao:"【装药】",bnzz_bj_zhuangYao_info:"专属指示物，上限是3。",bnzz_bj_huoLiJiuXu:'火力就绪形态',bnzz_bj_suoDingBlocked:'本回合不能锁定'
});
characters.bnzz_bj_qiangPaoShi=['bnzz_bj_qiangPaoShi_name','yongGroup',4.5,['bnzz_bj_gangTieZhiXin','bnzz_bj_wuBeiJiaShe','bnzz_bj_canShuTiaoJie','bnzz_bj_jiQiangLianShe','bnzz_bj_chuanJiaFeiDan','bnzz_bj_suoDing','bnzz_bj_shiRiPaoJi','bnzz_bj_zhuangYao'],[]];

// 圣庭裁决官·诺瓦
Object.assign(cards,{bnzz_bj_shengYuJieJie_card:{type:'special',enable:false,fullskin:true,image:'ext:百年战争·变局/mark_bnzz_shengYuJieJieDome.webp'}});
Object.assign(skills,{
 bnzz_bj_shengYuJieJie_cardIntro:{charlotte:true,audio:false},
 bnzz_bj_novaRules:{
  charlotte:true,
  action(e,p){if(!e||e.player!==p||e.yingZhan)return null;let n=e;for(let i=0;n&&i<24;i++,n=n.parent||n.getParent?.()){if(n!==e&&(n.name==='useCard'||n.name==='useSkill'))return null;if(n.action||n.extraXingDongType)return n;if(n.name==='phase'||n.name==='xingDong')return null;}return null;},
  counter(e){for(let i=0;e&&i<24;i++,e=e.parent||e.getParent?.()){if(e.yingZhan===true||e.name==='yingZhan'||e.name==='_yingZhan')return true;if(e.name==='xingDong'||e.name==='phase')return false;}return false;},
  attack(e){for(let i=0;e&&i<30;i++,e=e.parent||e.getParent?.()){if(e.name==='useCard'&&get.type(e.card)==='gongJi')return e;}return null;},
  async remove(p){const cs=p.getExpansions('bnzz_bj_shengYuJieJie');if(cs.length)await p.lose(cs,ui.special).set('type','exclusiveCardRemove').set('getlx',false);game.broadcastAll(function(q){delete q.storage.bnzz_bj_shengYuOwner;q.removeSkill('bnzz_bj_shengYuJieJie');},p);}
 },
 bnzz_bj_jingHuaZhiRen:{usable:1,trigger:{player:'gongJiMingZhong'},filter(e,p){return !e.yingZhan&&p.countCards('h')>0;},
  async cost(e,t,p){const r=await p.chooseCard('h','净化之刃：弃1张与本次攻击同系的法术牌').set('bnzzNovaXi',get.xiBie(t.card)).set('filterCard',function(c,p){return get.type(c)==='faShu'&&get.xiBie(c)===_status.event.bnzzNovaXi&&lib.filter.cardDiscardable(c,p,'bnzz_bj_jingHuaZhiRen');}).set('ai',c=>5-get.value(c)).forResult();
   const c=r?.cards?.[0];e.result=r?.bool&&r.cards?.length===1&&p.getCards('h').includes(c)&&get.type(c)==='faShu'&&get.xiBie(c)===get.xiBie(t.card)&&lib.filter.cardDiscardable(c,p,'bnzz_bj_jingHuaZhiRen')?r:{bool:false};
  },
  async content(e,t,p){const c=e.cards?.[0];if(!c||!p.getCards('h').includes(c)||get.type(c)!=='faShu'||get.xiBie(c)!==get.xiBie(t.card)||!lib.filter.cardDiscardable(c,p,'bnzz_bj_jingHuaZhiRen'))return;await p.discard(c).set('showCards',true);t.customArgs??={};t.customArgs.bnzzNovaNoHeal=true;},
  group:'bnzz_bj_jingHuaZhiRen_damage'
 },
 bnzz_bj_jingHuaZhiRen_damage:{forced:true,firstDo:true,trigger:{source:'zaoChengShangHai'},filter(e){return !!e.getParent()?.customArgs?.bnzzNovaNoHeal;},async content(e,t){t.canZhiLiao=false;}},
 bnzz_bj_lunHuiZhiRen:{forced:true,usable:1,trigger:{player:'gongJiEnd'},
  recoverable(e){return (e.cards||[]).filter(c=>c&&!c.destroyed&&['o','d'].includes(get.position(c,true)));},
  filter(e){return !e.yingZhan&&!e.target&&!e.gongJiMingZhong&&get.xiBie(e.card)!=='an'&&lib.skill.bnzz_bj_lunHuiZhiRen.recoverable(e).length>0;},
  async content(e,t,p){const cs=lib.skill.bnzz_bj_lunHuiZhiRen.recoverable(t);if(cs.length)await p.gain(cs,'gain2');}
 },
 bnzz_bj_zuiEDiDang:{usable:1,trigger:{source:'gongJiWeiMingZhong'},filter(e){const a=lib.skill.bnzz_bj_novaRules.attack(e);return !!a&&!a.yingZhan;},check(e,p){return p.zhiLiao<p.getZhiLiaoLimit()||p.hasSkill('bnzz_bj_lingHunJiuShu');},async content(e,t,p){await p.addZhiLiao(1);}},
 bnzz_bj_lianXieZhan:{usable:1,trigger:{player:'gongJiEnd'},filter(e,p){return !!lib.skill.bnzz_bj_novaRules.action(e,p);},check(e,p){return p.countCards('h',c=>get.type(c)==='gongJi')>0;},async content(e,t,p){p.addExtraXingDong({xingDong:'gongJi',bnzzNovaCombo:true,prompt:'连携斩：伤害-1，不获得攻击命中宝石'});},group:['bnzz_bj_lianXieZhan_bind','bnzz_bj_lianXieZhan_gem','bnzz_bj_lianXieZhan_heal']},
 bnzz_bj_lianXieZhan_bind:{forced:true,firstDo:true,trigger:{player:'gongJiBefore'},filter(e,p){return !!lib.skill.bnzz_bj_novaRules.action(e,p)?.bnzzNovaCombo;},async content(e,t){t.customArgs??={};t.customArgs.bnzzNovaCombo=true;t.changeDamageNum(-1);}},
 bnzz_bj_lianXieZhan_gem:{forced:true,firstDo:true,priority:100,trigger:{player:'changeZhanJiBefore'},filter(e){if(e.num<=0||e.xingShi!=='baoShi')return false;let n=e,hit=false;for(let i=0;n&&i<24;i++,n=n.parent||n.getParent?.()){if(n.name==='_gongJiXingShi')hit=true;if(n.name==='useCard')return hit&&!!n.customArgs?.bnzzNovaCombo;}return false;},async content(e,t){t.cancel();}},
 bnzz_bj_lianXieZhan_heal:{trigger:{player:'gongJiMingZhong'},filter(e){return !!e.customArgs?.bnzzNovaCombo;},check(e,p){return p.zhiLiao<p.getZhiLiaoLimit()||p.hasSkill('bnzz_bj_lingHunJiuShu');},async content(e,t,p){await p.addZhiLiao(1);}},
 bnzz_bj_lingHunJiuShu:{usable:1,trigger:{player:'zhiLiaoYiChu'},
  async cost(e,t,p){const opts=['队友获得治疗'];if(game.hasPlayer(q=>q.zhiLiao>0))opts.push('移除目标治疗');const choice=await p.chooseControl(opts.concat('cancel2')).set('prompt','灵魂救赎').set('ai',()=>0).forResultControl();if(!opts.includes(choice)){e.result={bool:false};return;}
   const r=await p.chooseTarget(true,'灵魂救赎：选择目标',function(c,p,q){return _status.event.bnzzNovaRemove?q.zhiLiao>0:q!==p&&q.side===p.side;}).set('bnzzNovaRemove',choice===opts[1]).set('ai',function(q){return get.attitude(_status.event.player,q)*(_status.event.bnzzNovaRemove?-1:1);}).forResult();e.result={bool:!!r?.bool,targets:r?.targets||[],cost_data:choice===opts[1]};},
  filter(e,p){return game.hasPlayer(q=>q!==p&&q.side===p.side)||game.hasPlayer(q=>q.zhiLiao>0);},
  async content(e,t,p){const q=e.targets?.[0];if(!q?.isIn())return;let n=1;if(p.zhiLiao>=2&&await p.chooseBool('灵魂救赎：移除自身2治疗，将效果提升为2？').set('ai',()=>false).forResultBool()){await p.removeZhiLiao(2);n=2;}if(e.cost_data){if(q.zhiLiao>0)await q.changeZhiLiao(-Math.min(n,q.zhiLiao),p).set('bnzzHealEffect',true);}else await q.addZhiLiao(n,p);}
 },
 bnzz_bj_jieJieBiHu:{type:'qiDong',trigger:{player:'qiDong'},filter(e,p){return p.canBiShaShuiJing()&&game.hasPlayer(q=>!q.hasSkill('bnzz_bj_shengYuJieJie'));},
  async cost(e,t,p){const r=await p.chooseTarget('结界庇护：支付1水晶，放置圣域结界',function(c,p,q){return !q.hasSkill('bnzz_bj_shengYuJieJie');}).set('ai',function(q){return get.attitude(_status.event.player,q)*(q.countCards('h')+1);}).forResult();e.result={bool:!!r?.bool,targets:r?.targets||[]};},
  async content(e,t,p){const q=e.targets?.[0];if(!q?.isIn()||q.hasSkill('bnzz_bj_shengYuJieJie')||!p.canBiShaShuiJing())return;await p.removeBiShaShuiJing();game.broadcastAll(function(q,id){q.storage.bnzz_bj_shengYuOwner=id;q.addSkill('bnzz_bj_shengYuJieJie');},q,p.playerid);await q.addGaiPai(game.createCard2('bnzz_bj_shengYuJieJie_card', '', ''),p,'bnzz_bj_shengYuJieJie',true);},group:'bnzz_bj_jieJieBiHu_upkeep',ai:{shuiJing:true}
 },
 bnzz_bj_jieJieBiHu_upkeep:{forced:true,trigger:{player:'phaseBegin'},filter(e,p){return game.hasPlayer(q=>q.storage.bnzz_bj_shengYuOwner===p.playerid&&q.getExpansions('bnzz_bj_shengYuJieJie').length>0);},async content(e,t,p){for(const q of game.filterPlayer(q=>q.storage.bnzz_bj_shengYuOwner===p.playerid&&q.getExpansions('bnzz_bj_shengYuJieJie').length>0)){if(p.zhiLiao>=2&&await p.chooseBool('圣域结界：移除2治疗，维持'+get.translation(q)+'面前的结界？').set('ai',()=>false).forResultBool())await p.removeZhiLiao(2);else await lib.skill.bnzz_bj_novaRules.remove(q);}}},
 bnzz_bj_shengYuJieJie:{charlotte:true,nopop:true,mark:true,markimage:bnzzBjMarkImage('shengYuJieJieDome'),intro:{name:'圣域结界',content:'expansion',show:true,nocount:true},mod:{targetEnabled(c,p,q){if(get.type(c)==='gongJi'&&!lib.skill.bnzz_bj_novaRules.counter(_status.event))return false;}},
  forced:true,firstDo:true,priority:1000,trigger:{target:'shouDaoMoDan'},filter(e){return !!e.target;},async content(e,t){t.weiMingZhong();t.untrigger();game.resetMoDan();},
  onremove:async function(p,s){delete p.storage.bnzz_bj_shengYuOwner;const cs=p.getExpansions(s);if(cs.length)await p.lose(cs,ui.special).set('type','exclusiveCardRemove').set('getlx',false);}
 }
});
Object.assign(translate,{
 bnzz_bj_shengTingCaiJueGuan:"圣庭裁决官",bnzz_bj_shengTingCaiJueGuan_name:"诺瓦",
 bnzz_bj_jingHuaZhiRen:"响应【净化之刃】【回合限定】",bnzz_bj_jingHuaZhiRen_info:"<span style=\"color:#E6B85C\">（主动攻击命中时②，弃1张与攻击同系的法术牌【展示】）</span>本次攻击伤害不能用【治疗】抵御。",
 bnzz_bj_lunHuiZhiRen:"被动【轮回之刃】【回合限定】",bnzz_bj_lunHuiZhiRen_info:"<span style=\"color:#E6B85C\">（主动攻击未命中时②，若攻击牌非暗系）</span>将其加入手牌。",
 bnzz_bj_zuiEDiDang:"响应【罪恶涤荡】【回合限定】",bnzz_bj_zuiEDiDang_info:"<span style=\"color:#E6B85C\">（主动攻击未命中时②）</span>你+1【治疗】。",
 bnzz_bj_lianXieZhan:"响应【连携斩】【回合限定】",bnzz_bj_lianXieZhan_info:"<span style=\"color:#E6B85C\">（【攻击行动】结束时）</span>额外+1【攻击行动】，本次攻击伤害-1；<br><span style=\"color:#E6B85C\">（若命中②，你可额外+1【治疗】）</span>本次攻击不获得<span style=\"color:#E02B17\">【宝石】</span>。",
 bnzz_bj_lingHunJiuShu:"响应【灵魂救赎】【回合限定】",bnzz_bj_lingHunJiuShu_info:"<span style=\"color:#E6B85C\">（你的【治疗】溢出时）</span>目标队友+1【治疗】，或移除目标角色1【治疗】；<br><span style=\"color:#E6B85C\">（若你额外移除自身2【治疗】）</span>本次效果中的“1”变为“2”。",
 bnzz_bj_jieJieBiHu:"启动【结界庇护】",bnzz_bj_jieJieBiHu_info:"<span style=\"color:#0C9CE6\">【水晶】</span>将【圣域结界】放置在目标角色面前。",
 bnzz_bj_shengYuJieJie:"专属【圣域结界】",bnzz_bj_shengYuJieJie_info:"<span class='greentext'>被动【圣域结界】</span><br>你不能成为主动攻击的目标，且成为【魔弹】的目标时视为未命中；<br><span style=\"color:#E6B85C\">（圣庭裁决官的回合开始时）</span>选择一项发动：<br>• <span style=\"color:#E6B85C\">（移除他的2【治疗】）</span><br>• 移除此牌。",
 bnzz_bj_lianXieZhan_heal:'连携斩',bnzz_bj_jieJieBiHu_upkeep:'圣域结界'
});
characters.bnzz_bj_shengTingCaiJueGuan=['bnzz_bj_shengTingCaiJueGuan_name','shengGroup',4,['bnzz_bj_jingHuaZhiRen','bnzz_bj_lunHuiZhiRen','bnzz_bj_zuiEDiDang','bnzz_bj_lianXieZhan','bnzz_bj_lingHunJiuShu','bnzz_bj_jieJieBiHu','bnzz_bj_shengYuJieJie_cardIntro'],[]];

// 缔约者·白。
function bai_routes(player) {
    const routes = [];
    for (const from of game.filterPlayer()) for (const kind of from.jiChuXiaoGuoList()) {
        const cards = from.getJiChuXiaoGuo(kind);
        const name = kind.startsWith('_') ? kind.slice(1) : kind.replace(/_xiaoGuo$/, '');
        for (const to of game.filterPlayer(p => p !== from && (from === player || p === player))) {
            if (kind !== '_zhongDu' && to.hasJiChuXiaoGuo(kind)) continue;
            if (!lib.filter.targetEnabled({ name }, player, to)) continue;
            for (const card of cards) routes.push({ from, to, kind, card });
        }
    }
    return routes;
}
async function bai_move(route, player) {
    const { from, to, kind, card } = route;
    const cards = from.getJiChuXiaoGuo(kind), index = cards.indexOf(card); if (index < 0) return false;
    let source = from.storage[kind];
    if (kind === '_zhongDu') source = (from.storage.zhongDu || []).splice(index, 1)[0];
    await from.lose(card, ui.ordering).set('type', 'basicEffectTransfer').set('getlx', false).set('noOrdering', true);
    card.removeGaintag(kind);
    if (!game.jiChuXiaoGuo.pai_xiaoGuo.includes(kind) && !from.getJiChuXiaoGuo(kind).length) from.removeSkill(kind);
    if (kind === '_zhongDu') { to.storage.zhongDu ||= []; to.storage.zhongDu.push(source || player); }
    else if (!game.jiChuXiaoGuo.pai_xiaoGuo.includes(kind)) { to.storage[kind] = source || player; to.addSkill(kind); }
    await to.addJiChuXiaoGuo([card], source || player, kind); return true;
}
Object.assign(skills, {
    bnzz_bj_xiuMianGuanLi: {
        audio: false,
        trigger: { global: 'gameStart', player: 'hengZhiEnd' }, forced: true, silent: true, popup: false,
        filter(event, player, name) { return name === 'gameStart' || !player.hasSkill('bnzz_bj_wuXinXingTai'); },
        async content(event, trigger, player) {
            if (event.triggername === 'hengZhiEnd') {
                player.addSkill('bnzz_bj_wuXinXingTai');
                return;
            }
            if (lib.skill.bnzz_bj_xiuMianGuanLi.audio) game.trySkillAudio('bnzz_bj_xiuMianGuanLi', player, true);
            await player.hengZhi();
        },
        init(player) { if (!player.storage.bnzzBjBaiInitialized) { player.storage.bnzzBjBaiInitialized = true; player.addSkill('bnzz_bj_wuXinXingTai'); } },
        mod: { maxHandcardWuShi(player) { return player.hasSkill('bnzz_bj_wuXinXingTai') ? 7 : 5; } },
    },
    bnzz_bj_wuXinXingTai: {
        charlotte: true, nopop: true, mark: true, markimage: bnzzBjMarkImage('wuXinXingTai'), intro: { content: '无心形态：手牌上限恒定为7。' },
        trigger: { player: 'chongZhiAfter' }, forced: true, popup: false,
        async content(event, trigger, player) { player.removeSkill('bnzz_bj_wuXinXingTai'); },
    },
    bnzz_bj_shiWuChuLi: {
        audio: false, forced: true, trigger: { global: 'teShuEnd' },
        filter(event, player) { return event.player !== player; },
        async content(event, trigger, player) { await player.addZhiShiWu('bnzz_bj_jiaJi', 1); },
        group: ['bnzz_bj_shiWuChuLi_full', 'bnzz_bj_shiWuChuLi_end', 'bnzz_bj_shiWuChuLi_skip'],
    },
    bnzz_bj_shiWuChuLi_full: {
        audio: false, forced: true, trigger: { player: 'changeZhiShiWuAfter' },
        filter(event, player) { return event.zhiShiWu === 'bnzz_bj_jiaJi' && player.countZhiShiWu('bnzz_bj_jiaJi') >= player.getZhiShiWuLimit('bnzz_bj_jiaJi'); },
        async content(event, trigger, player) {
            await player.removeZhiShiWu('bnzz_bj_jiaJi', player.countZhiShiWu('bnzz_bj_jiaJi'));
            await player.chooseToDiscard('h', 1, true, '事务处理：弃1张牌');
            player.removeSkill('bnzz_bj_wuXinXingTai'); await player.chongZhi();
        },
    },
    bnzz_bj_shiWuChuLi_end: {
        audio: false, forced: true, trigger: { player: 'phaseEnd' },
        filter(event, player) { return !player.hasSkill('bnzz_bj_wuXinXingTai'); },
        async content(event, trigger, player) {
            await player.hengZhi();
        },
    },
    bnzz_bj_shiWuChuLi_skip: {
        audio: false, forced: true, trigger: { player: 'xingDongSkipped' },
        filter(event, player) { return !player.hasSkill('bnzz_bj_wuXinXingTai') && player.countCards('h') > 3; },
        async content(event, trigger, player) { await player.chooseToDiscard('h', player.countCards('h') - 3, true, '事务处理：弃至3张手牌'); },
    },
    bnzz_bj_baiTaZhiHuan: {
        audio: false,
        hookTrigger: { block(event, player, name, skill) { return skill !== '_xuRuo' && skill !== '_xuRuo_xiaoGuo' && !!lib.skill[skill]?.tag?.jiChuXiaoGuo; } },
    },
    bnzz_bj_changShiGuanZhi: {
        audio: false, type: 'qiDong', trigger: { player: 'qiDong' },
        filter(event, player) { return player.hasSkill('bnzz_bj_wuXinXingTai'); },
        check() { return true; },
        async content(event, trigger, player) {
            event.bnzzBjBaiReplaced = false; await event.trigger('bnzzBjBaiControl');
            if (!event.bnzzBjBaiReplaced) await player.chooseToDiscard('h', 1, true, '常时管制：弃1张牌');
            const list = ['加急+1']; if (player.countZhiShiWu('bnzz_bj_jiaJi') > 0) list.push('加急-1');
            const choice = list.length === 1 ? list[0] : await player.chooseControl(list).set('prompt', '常时管制').set('ai', function () {
                const player = _status.event.player;
                return player.countZhiShiWu('bnzz_bj_jiaJi') + 1 >= player.getZhiShiWuLimit('bnzz_bj_jiaJi') ? '加急-1' : '加急+1';
            }).forResultControl();
            if (choice === '加急+1') await player.addZhiShiWu('bnzz_bj_jiaJi', 1);
            else if (choice === '加急-1') await player.removeZhiShiWu('bnzz_bj_jiaJi', 1);
        },
    },
    bnzz_bj_suZhanSuJue: {
        audio: false, usable: 1, trigger: { player: 'gongJiShi' },
        filter(event, player) { return event.yingZhan !== true && !player.hasSkill('bnzz_bj_wuXinXingTai'); },
        check() { return true; },
        async content(event, trigger) { trigger.wuFaYingZhan(); trigger.customArgs ||= {}; trigger.customArgs.bnzzBjBaiSwift = true; },
        group: 'bnzz_bj_suZhanSuJue_miss',
    },
    bnzz_bj_suZhanSuJue_miss: {
        audio: false, forced: true, popup: false, trigger: { source: 'gongJiWeiMingZhong' },
        filter(event) { return event.customArgs?.bnzzBjBaiSwift === true; },
        async content(event, trigger, player) { delete trigger.customArgs.bnzzBjBaiSwift; await player.changeZhanJi('baoShi', 1); },
    },
    bnzz_bj_teQuanYuanZhu: {
        audio: false, type: 'faShu', enable: 'faShu', position: 'h', selectCard: 1, discard: false, lose: false,
        filter(event, player) { return game.hasPlayer(q => q !== player) && player.countCards('h', c => lib.skill.bnzz_bj_teQuanYuanZhu.filterCard(c, player)) >= 1; },
        filterCard(card, player) { return get.type(card) === 'faShu' && lib.filter.cardDiscardable(card, player, 'bnzz_bj_teQuanYuanZhu'); },
        filterTarget(card, player, target) { return target !== player; },
        async content(event, trigger, player) {
            await player.discard(event.cards).set('showCards', true); await player.draw(1);
            await player.addZhiLiao(1); await event.target.addZhiLiao(1).set('bnzzBjBaiAid', player.playerid);
        },
        check(card) { return 6 - get.value(card); }, ai: { order: 5, result: { target: 1, player: 1 } },
    },
    bnzz_bj_linShiXieYue: {
        audio: false, trigger: { player: 'bnzzBjBaiControl' },
        filter(event, player) { return player.canBiShaShuiJing() && bai_routes(player).length > 0; },
        async cost(event, trigger, player) {
            const routes = bai_routes(player), labels = routes.map((r, i) => (i + 1) + '：' + get.translation(r.from) + '→' + get.translation(r.to) + '【' + get.translation(r.kind) + '】');
            const choice = await player.chooseControl(labels.concat('取消')).set('prompt', '临时协约：支付1水晶，转移1个基础效果替代弃牌').set('ai', () => 0).forResultControl();
            event.result = { bool: choice !== '取消', cost_data: routes[labels.indexOf(choice)] };
        },
        async content(event, trigger, player) {
            if (!event.cost_data) return; await player.removeBiShaShuiJing();
            trigger.bnzzBjBaiReplaced = await bai_move(event.cost_data, player);
        }, group: 'bnzz_bj_linShiXieYue_sleep', ai: { shuiJing: true },
    },
    bnzz_bj_linShiXieYue_sleep: {
        audio: false, trigger: { player: 'hengZhiAfter' },
        filter(event, player) { return player.canBiShaShuiJing(); },
        async cost(event, trigger, player) {
            event.result = await player.chooseTarget('临时协约：支付1水晶，令1名我方角色+2治疗', (card, player, target) => target.side === player.side)
                .set('ai', target => get.zhiLiaoEffect2(target, _status.event.player, 2)).forResult();
        },
        async content(event, trigger, player) { await player.removeBiShaShuiJing(); await event.targets[0].addZhiLiao(2); },
    },
    bnzz_bj_teQuanTiaoJi: {
        audio: false, trigger: { global: 'zhiLiaoYiChu' },
        filter(event, player) { return event.bnzzBjBaiAid === player.playerid && event.player.side !== player.side && !player.hasSkill('bnzz_bj_wuXinXingTai') && player.canBiShaBaoShi() && game.hasPlayer(p => p.countZhiLiao() > 0); },
        async cost(event, trigger, player) {
            event.result = await player.chooseTarget([1, 3], '特权调剂：支付1宝石，移除至多3名角色各1治疗', (card, player, target) => target.countZhiLiao() > 0)
                .set('ai', target => target.side !== _status.event.player.side ? 2 : 0.1).forResult();
        },
        async content(event, trigger, player) {
            await player.removeBiShaBaoShi(); const targets = event.targets || [];
            for (const target of targets) await target.removeZhiLiao(1);
            if (targets.length) await trigger.player.faShuDamage(targets.length, player, 'nocard');
        }, ai: { baoShi: true },
    },
    bnzz_bj_jiaJi: { markimage: bnzzBjMarkImage('jiaJi'), intro: { name: '加急', content: 'mark', max: 3 }, onremove: 'storage' },
});
Object.assign(translate, {
    bnzz_bj_diYueZhe: "缔约者", bnzz_bj_diYueZhe_name: "白",
    bnzz_bj_xiuMianGuanLi: "被动【休眠管理】", bnzz_bj_xiuMianGuanLi_info: "<span style=\"color:#E6B85C\">（游戏初始时）</span>你【横置】为<span style=\"color:#655078\">【无心形态】</span>，<span style=\"color:#E6B85C\">（此形态下）</span>手牌上限为7◉。",
    bnzz_bj_shiWuChuLi: "被动【事务处理】", bnzz_bj_shiWuChuLi_info: "<span style=\"color:#E6B85C\">（其他角色执行【特殊行动】后）</span>+1<span class='hong'>【加急】</span>；<br><span style=\"color:#E6B85C\">（</span><span class='hong'>【加急】</span><span style=\"color:#E6B85C\">达到上限时，移除所有</span><span class='hong'>【加急】</span><span style=\"color:#E6B85C\">，弃1张牌）</span>【重置】；<br><span style=\"color:#E6B85C\">（【普通形态】下）</span>你的手牌上限为5【恒定】，<span style=\"color:#E6B85C\">（回合结束时）</span>【横置】，<span style=\"color:#E6B85C\">（跳过行动阶段时）</span>你弃到3张牌。",
    bnzz_bj_baiTaZhiHuan: "被动【白塔之环】", bnzz_bj_baiTaZhiHuan_info: "你面前的基础效果除【虚弱】外无法触发。",
    bnzz_bj_changShiGuanZhi: "启动【常时管制】", bnzz_bj_changShiGuanZhi_info: "<span style=\"color:#E6B85C\">（</span><span style=\"color:#655078\">【无心形态】</span><span style=\"color:#E6B85C\">下）</span>你弃1张牌，+1或-1点<span class='hong'>【加急】</span>。",
    bnzz_bj_suZhanSuJue: "响应【速战速决】【回合限定】", bnzz_bj_suZhanSuJue_info: "<span style=\"color:#E6B85C\">（【普通形态】下，主动攻击时发动①）</span>本次攻击无法应战；<span style=\"color:#E6B85C\">（若未命中②）</span>我方战绩区+1<span style=\"color:#E02B17\">【宝石】</span>。",
    bnzz_bj_teQuanYuanZhu: "法术【特权援助】", bnzz_bj_teQuanYuanZhu_info: "<span style=\"color:#E6B85C\">（弃1张法术牌【展示】，摸1张牌）</span>你和1名其他角色各+1【治疗】。",
    bnzz_bj_linShiXieYue: "响应【临时协约】", bnzz_bj_linShiXieYue_info: "<span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（发动【常时管制】时）</span>将“你弃1张牌”改为“将场上的1个基础效果转移到你面前，或将你面前的1个基础效果转移给其他角色”；<span style=\"color:#E6B85C\">（【横置】时）</span>我方目标角色+2【治疗】。",
    bnzz_bj_linShiXieYue_sleep: '临时协约',
    bnzz_bj_teQuanTiaoJi: "响应【特权调剂】", bnzz_bj_teQuanTiaoJi_info: "<span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">（仅【普通形态】下，因【特权援助】使目标对手的【治疗】溢出时，移除场上X名角色的1【治疗】）</span>对他造成X点法术伤害③<span style=\"color:#E02B17\">（X＜4）</span>。",
    bnzz_bj_jiaJi: "【加急】", bnzz_bj_jiaJi_info: "专属指示物，上限是3。",
    bnzz_bj_wuXinXingTai: '【无心形态】', bnzz_bj_wuXinXingTai_info: "手牌上限恒定为7，可发动【常时管制】。",
});
characters.bnzz_bj_diYueZhe = ['bnzz_bj_diYueZhe_name', 'shengGroup', 5, ['bnzz_bj_xiuMianGuanLi', 'bnzz_bj_shiWuChuLi', 'bnzz_bj_baiTaZhiHuan', 'bnzz_bj_changShiGuanZhi', 'bnzz_bj_suZhanSuJue', 'bnzz_bj_teQuanYuanZhu', 'bnzz_bj_linShiXieYue', 'bnzz_bj_teQuanTiaoJi', 'bnzz_bj_jiaJi'], []];

// 歌姬·爱丽丝·天音。
function alice_otherSkillDiscard(event, player) {
    const seen = new Set();
    for (let e = event; e && !seen.has(e); e = typeof e.getParent === 'function' ? e.getParent() : e.parent) {
        seen.add(e); const id = e.skill || (lib.skill[e.name] ? e.name : '');
        if (id && !id.startsWith('_')) return !!e.player && e.player !== player;
        if (e.name === 'phase') break;
    }
    return false;
}
Object.assign(skills, {
    bnzz_bj_zhuiYiZhiGe: {
        audio: false, usable: 1, priority: 20, trigger: { player: 'discard' },
        playable(card, player) {
            if (get.name(card) === 'shengGuang') return false;
            if (_status.currentPhase !== player && get.type(card) !== 'faShu') return false;
            return player.hasUseTarget({ name: get.name(card), xiBie: get.xiBie(card), mingGe: get.mingGe(card), duYou: get.duYou(card), isCard: true });
        },
        filter(event, player) {
            return !event.showCards && !event.showHiddenCards && !event.visible && !event.gaiPai && event.cards?.length > 0 &&
                (!alice_otherSkillDiscard(event, player) || event.cards.length > 1);
        },
        async cost(event, trigger, player) {
            const result = await player.chooseCardButton(trigger.cards, '追忆之歌：展示并立即使用其中1张牌')
                .set('filterButton', button => lib.skill.bnzz_bj_zhuiYiZhiGe.playable(button.link, _status.event.player))
                .set('ai', button => _status.event.player.getUseValue(button.link)).forResult();
            const card = result.links?.[0];
            event.result = { bool: !!result.bool && trigger.cards.includes(card) && lib.skill.bnzz_bj_zhuiYiZhiGe.playable(card, player), cost_data: card };
        },
        async content(event, trigger, player) {
            const card = event.cost_data; if (!card) return;
            await player.showCards([card], '追忆之歌');
            const copy = { name: get.name(card), xiBie: get.xiBie(card), mingGe: get.mingGe(card), duYou: get.duYou(card), isCard: true };
            await player.chooseUseTarget(copy, [card], true).set('action', false);
        },
    },
    bnzz_bj_yiWangZhiGe: {
        audio: false, type: 'faShu', enable: 'faShu', usable: 1, position: 'h', selectCard: 2, complexCard: true,
        discard: false, lose: false,
        filter(event, player) {
            if (!game.hasPlayer(q => q !== player)) return false;
            const cards = player.getCards('h', c => lib.filter.cardDiscardable(c, player, 'bnzz_bj_yiWangZhiGe'));
            return new Set(cards.map(c => get.xiBie(c))).size < cards.length;
        },
        filterCard(card, player) { return lib.filter.cardDiscardable(card, player, 'bnzz_bj_yiWangZhiGe') && (!ui.selected.cards.length || get.xiBie(card) === get.xiBie(ui.selected.cards[0])); },
        filterTarget(card, player, target) { return target !== player; },
        async content(event, trigger, player) {
            event.bnzzBjSong = 'yiWang'; event.bnzzBjSongTargets = [event.target]; await event.trigger('bnzzBjSongStart');
            await player.discard(event.cards).set('showCards', true);
            await event.target.chooseToDiscard('h', 1 + (event.bnzzBjStrong ? 1 : 0), true, '遗忘之歌：弃牌');
            await player.addZhiLiao(1);
            if (player.storage.bnzzBjAliceOverflow === game.phaseNumber) { await player.draw(1); await player.chooseToDiscard('h', 1, true, '遗忘之歌：弃1张牌'); }
        },
        check(card) { return 7 - get.value(card); }, ai: { order: 5, result: { target: -1 } },
        group: 'bnzz_bj_geJi_overflow',
    },
    bnzz_bj_geJi_overflow: {
        audio: false, forced: true, popup: false, trigger: { player: 'zhiLiaoYiChu' },
        async content(event, trigger, player) { player.storage.bnzzBjAliceOverflow = game.phaseNumber; },
    },
    bnzz_bj_zhiYuZhiGe: {
        audio: false, type: 'faShu', enable: 'faShu', usable: 1, position: 'h', selectCard: 2,
        discard: false, lose: false,
        filter(event, player) { return game.hasPlayer(q => q !== player) && player.countCards('h', c => lib.skill.bnzz_bj_zhiYuZhiGe.filterCard(c, player)) >= 2; },
        filterCard(card, player) { return get.xiBie(card) === 'shui' && lib.filter.cardDiscardable(card, player, 'bnzz_bj_zhiYuZhiGe'); },
        filterTarget(card, player, target) { return target !== player; },
        async content(event, trigger, player) {
            event.bnzzBjSong = 'zhiYu'; event.bnzzBjSongTargets = [event.target]; await event.trigger('bnzzBjSongStart');
            await player.discard(event.cards).set('showCards', true);
            await player.addZhiLiao(1); for (const target of event.bnzzBjSongTargets) await target.addZhiLiao(1);
            if (player.countNengLiangAll() === 0) await player.addNengLiang('shuiJing', 1);
        },
        check(card) { return 7 - get.value(card); }, ai: { order: 5, result: { target: 1, player: 1 } },
    },
    bnzz_bj_kuTongZhiGe: {
        audio: false, type: 'faShu', enable: 'faShu', usable: 1, position: 'h', selectCard: 2,
        discard: false, lose: false, selectTarget: 2, filterTarget: true, multitarget: true, multiline: true,
        filter(event, player) { return game.hasPlayer(q => q !== player) && player.countCards('h', c => lib.skill.bnzz_bj_kuTongZhiGe.filterCard(c, player)) >= 2; },
        filterCard(card, player) { return get.xiBie(card) === 'huo' && lib.filter.cardDiscardable(card, player, 'bnzz_bj_kuTongZhiGe'); },
        async content(event, trigger, player) {
            event.bnzzBjSong = 'kuTong'; event.bnzzBjSongTargets = event.targets.slice(); await event.trigger('bnzzBjSongStart');
            await player.discard(event.cards).set('showCards', true);
            for (const target of event.targets) await target.faShuDamage(1 + (event.bnzzBjStrongTarget === target.playerid ? 1 : 0), player, 'nocard');
            await player.addZhiLiao(1);
        },
        check(card) { return 7 - get.value(card); }, ai: { order: 5.5, result: { target(player, target) { return get.damageEffect(target, 1); } } },
    },
    bnzz_bj_lingYinShengHua: {
        audio: false, type: 'faShu', enable: 'faShu', usable: 1, position: 'h', selectCard: 1, discard: false, lose: false,
        selectTarget: 2, filterTarget: true, multitarget: true, multiline: true,
        filter(event, player) { return player.canBiShaShuiJing() && player.countCards('h') > 0 && game.hasPlayer(q => q !== player); },
        filterCard(card, player) { return lib.filter.cardDiscardable(card, player, 'bnzz_bj_lingYinShengHua'); },
        async content(event, trigger, player) {
            await player.removeBiShaShuiJing(); await player.discard(event.cards); await player.draw(2);
            for (const target of event.targets) await target.addZhiLiao(1); player.addFaShu(1);
        }, check(card) { return 7 - get.value(card); }, ai: { order: 6, shuiJing: true, result: { target: 1 } },
    },
    bnzz_bj_qiangYinGuanEr: {
        audio: false, trigger: { player: 'bnzzBjSongStart' },
        filter(event, player) {
            return player.canBiShaShuiJing() && (event.bnzzBjSong !== 'zhiYu' || game.hasPlayer(p => p !== player && !event.bnzzBjSongTargets.includes(p)));
        },
        check(event, player) {
                const targets = event.bnzzBjSongTargets;
                if (event.bnzzBjSong === 'zhiYu') return game.hasPlayer(q => q !== player && q.side === player.side && !targets.includes(q) && q.countZhiLiao() < q.getZhiLiaoLimit());
                if (event.bnzzBjSong === 'yiWang') return targets[0].side !== player.side && targets[0].countCards('h') >= 2;
                return targets.some(q => q.side !== player.side && !q.hasSkillTag('noShiQiXiaJiang') && q.getHandcardLimit() - q.countCards('h') + q.countZhiLiao() < 2);
            },
        async content(event, trigger, player) {
            await player.removeBiShaShuiJing(); trigger.bnzzBjStrong = true;
            if (trigger.bnzzBjSong === 'kuTong') {
                const result = await player.chooseTarget(true, '强音贯耳：选择增加伤害的原目标', (card, player, target) => _status.event.bnzzBjTargets.includes(target))
                    .set('bnzzBjTargets', trigger.bnzzBjSongTargets).set('ai', target => get.damageEffect2(target, _status.event.player, 1)).forResult();
                if (result.bool) trigger.bnzzBjStrongTarget = result.targets[0].playerid;
            } else if (trigger.bnzzBjSong === 'zhiYu') {
                const result = await player.chooseTarget(true, '强音贯耳：选择第2名其他角色', (card, player, target) => target !== player && !_status.event.bnzzBjTargets.includes(target))
                    .set('bnzzBjTargets', trigger.bnzzBjSongTargets).set('ai', target => get.zhiLiaoEffect2(target, _status.event.player, 1)).forResult();
                if (result.bool) trigger.bnzzBjSongTargets.push(result.targets[0]);
            }
        }, ai: { shuiJing: true },
    },
});
Object.assign(translate, {
    bnzz_bj_geJi: "歌姬", bnzz_bj_geJi_name: "爱丽丝·天音",
    bnzz_bj_zhuiYiZhiGe: "响应【追忆之歌】【回合限定】【优先响应】", bnzz_bj_zhuiYiZhiGe_info: "<span style=\"color:#E6B85C\">（你弃X张牌且无需展示时，展示其中1张【展示】）</span>立即发动其效果（【圣光】无效）；<span style=\"color:#E6B85C\">（若你在回合外）</span>只能展示法术牌，<span style=\"color:#E6B85C\">（其他人通过技能效果使你弃牌时）</span>X需＞1。",
    bnzz_bj_yiWangZhiGe: "法术【遗忘之歌】【回合限定】", bnzz_bj_yiWangZhiGe_info: "<span style=\"color:#E6B85C\">（弃2张同系牌【展示】）</span>指定1名其他角色弃1张牌，你+1【治疗】；<span style=\"color:#E6B85C\">（结算完成后，若本回合你的【治疗】产生过溢出）</span>摸1张牌，弃1张牌。",
    bnzz_bj_zhiYuZhiGe: "法术【治愈之歌】【回合限定】", bnzz_bj_zhiYuZhiGe_info: "<span style=\"color:#E6B85C\">（弃2张水系牌【展示】）</span>你和1名其他角色各+1【治疗】；<span style=\"color:#E6B85C\">（若你的【能量】数为0）</span>你+1<span class='lan'>【水晶】</span>。",
    bnzz_bj_kuTongZhiGe: "法术【苦痛之歌】【回合限定】", bnzz_bj_kuTongZhiGe_info: "<span style=\"color:#E6B85C\">（弃2张火系牌【展示】）</span>对2名目标角色各造成1点法术伤害③；你+1【治疗】。",
    bnzz_bj_lingYinShengHua: "法术【灵音升华】【回合限定】", bnzz_bj_lingYinShengHua_info: "<span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（弃1张牌，摸2张牌）</span>指定2名角色+1【治疗】；额外+1【法术行动】。",
    bnzz_bj_qiangYinGuanEr: "响应【强音贯耳】", bnzz_bj_qiangYinGuanEr_info: "<span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（发动【苦痛之歌】时）</span>其中1次法术伤害额外+1；<br><span style=\"color:#E6B85C\">（发动【治愈之歌】时）</span>“1名”改为“2名”；<br><span style=\"color:#E6B85C\">（发动【遗忘之歌】时）</span>该角色的弃牌数+1。",
});
characters.bnzz_bj_geJi = ['bnzz_bj_geJi_name', 'shengGroup', 4, ['bnzz_bj_zhuiYiZhiGe', 'bnzz_bj_yiWangZhiGe', 'bnzz_bj_zhiYuZhiGe', 'bnzz_bj_kuTongZhiGe', 'bnzz_bj_lingYinShengHua', 'bnzz_bj_qiangYinGuanEr'], []];

// 忍术少女·夕川响。
function xiang_action(event, player) {
    if (event.player !== player || event.yingZhan === true) return false;
    if (event.extraXingDongType) return true;
    const seen = new Set();
    for (let e = event; e && !seen.has(e); e = typeof e.getParent === 'function' ? e.getParent() : e.parent) {
        seen.add(e);
        if (e !== event && ['useCard', 'useSkill'].includes(e.name)) return false;
        if (e.action === true) return e.player === player;
        if (['phase', 'xingDong'].includes(e.name)) return false;
    }
    return false;
}
function xiang_counter(event, player) {
    const response = typeof event.getParent === 'function' ? event.getParent() : event.parent;
    if (event.yingZhan !== true || response?.name !== 'yingZhan') return false;
    const seen = new Set();
    for (let e = typeof response.getParent === 'function' ? response.getParent() : response.parent; e && !seen.has(e); e = typeof e.getParent === 'function' ? e.getParent() : e.parent) {
        seen.add(e);
        if (e.customArgs?.bnzzBjYingRenOwner === player.playerid) return true;
        if (['useCard', 'useSkill', 'phase'].includes(e.name)) return false;
    }
    return false;
}
Object.assign(skills, {
    bnzz_bj_weiWanZhiQu: {
        audio: false, mod: { maxHandcardWuShi(player) { return player.hasSkill('bnzz_bj_longYueQiShan_state') ? Infinity : 5; } },
    },
    bnzz_bj_erChongLongYue: {
        audio: false, forced: true, usable: 1, trigger: { player: ['gongJiEnd', 'faShuEnd', 'teShuEnd'] },
        filter(event, player) { return xiang_action(event, player); },
        async content(event, trigger, player) { player.addGongJi(1); },
        group: ['bnzz_bj_erChongLongYue_record', 'bnzz_bj_erChongLongYue_hit', 'bnzz_bj_erChongLongYue_special', 'bnzz_bj_erChongLongYue_end'],
    },
    bnzz_bj_erChongLongYue_record: {
        audio: false, forced: true, popup: false, firstDo: true, priority: 100, trigger: { player: 'gongJiShi' },
        filter(event) { return event.yingZhan !== true; },
        async content(event, trigger, player) {
            if (player.storage.bnzzBjXiangTurn !== game.phaseNumber) { player.storage.bnzzBjXiangTurn = game.phaseNumber; player.storage.bnzzBjXiangAttacks = 0; player.storage.bnzzBjXiangHit = false; }
            player.storage.bnzzBjXiangAttacks++;
        },
    },
    bnzz_bj_erChongLongYue_hit: {
        audio: false, forced: true, popup: false, firstDo: true, trigger: { source: 'gongJiMingZhong' },
        filter(event) { return event.yingZhan !== true; },
        async content(event, trigger, player) {
            player.storage.bnzzBjXiangTurn = game.phaseNumber; player.storage.bnzzBjXiangHit = true;
            if (trigger.customArgs?.bnzzBjYingRenOwner === player.playerid) {
                const list = trigger.customArgs.bnzzBjYingRenHits;
                if (trigger.target && !list.includes(trigger.target.playerid)) list.push(trigger.target.playerid);
            }
        },
    },
    bnzz_bj_erChongLongYue_special: {
        audio: false, forced: true, popup: false, trigger: { player: 'teShuEnd' },
        filter(event, player) { return xiang_action(event, player); },
        async content(event, trigger, player) { player.storage.bnzzBjXiangSpecial = game.phaseNumber; },
    },
    bnzz_bj_erChongLongYue_end: {
        audio: false, forced: true, trigger: { player: 'phaseEnd' },
        filter(event, player) { return player.storage.bnzzBjXiangTurn === game.phaseNumber && player.storage.bnzzBjXiangAttacks > 0 && !player.storage.bnzzBjXiangHit; },
        async content(event, trigger, player) { await player.addZhiLiao(1); },
    },
    bnzz_bj_yingRen: {
        audio: false, usable: 1, priority: 10, trigger: { player: 'gongJiShi' },
        filter(event, player) {
            return event.yingZhan !== true && player.storage.bnzzBjXiangSpecial !== game.phaseNumber && get.zhanJi(player.side).length > 0 &&
                game.hasPlayer(p => !event.targets?.includes(p) && player.canUse(event.card, p, false));
        },
        async cost(event, trigger, player) {
            event.result = await player.chooseTarget([1, get.zhanJi(player.side).length], '影刃：每个额外目标需移除战绩区1星石', (card, player, target) => !_status.event.bnzzBjExisting.includes(target) && player.canUse(_status.event.bnzzBjAttack, target, false))
                .set('bnzzBjExisting', trigger.targets || [trigger.target]).set('bnzzBjAttack', trigger.card)
                .set('ai', target => get.damageEffect2(target, _status.event.player, 2)).forResult();
        },
        async content(event, trigger, player) {
            const extras = [];
            for (const target of event.targets.slice().sortBySeat(player)) {
                if (!target.isIn() || !player.canUse(trigger.card, target, false)) continue;
                const list = [...new Set(get.zhanJi(player.side))];
                if (!list.length) break;
                const type = list.length === 1 ? list[0] : await player.chooseControl(list).set('prompt', '影刃：选择移除的星石').set('ai', () => 'shuiJing').forResultControl();
                if (!get.zhanJi(player.side).includes(type)) continue;
                const payment = player.removeZhanJi(type, 1);
                await payment;
                if (!payment.cancelled && payment.num < 0) extras.push(target);
            }
            if (!extras.length) return;
            trigger.customArgs ||= {};
            trigger.customArgs.bnzzBjYingRenOwner = player.playerid;
            trigger.customArgs.bnzzBjYingRenHits = [];
            trigger.bnzzBjYingRenExtra = extras; trigger.bnzzBjYingRenPaid = extras.length;
            for (const target of extras) if (!trigger.targets.includes(target)) trigger.targets.push(target);
            player.line(extras);
        },
        hookTrigger: { block(event, player, name, skill) { return skill === '_gongJiXingShi' && event.customArgs?.bnzzBjYingRenOwner === player.playerid; } },
        group: ['bnzz_bj_yingRen_snapshot', 'bnzz_bj_yingRen_counter', 'bnzz_bj_yingRen_blockCause', 'bnzz_bj_yingRen_finish'],
    },
    bnzz_bj_yingRen_snapshot: {
        audio: false, forced: true, popup: false, lastDo: true, priority: -1000, trigger: { player: 'gongJiSheZhi' },
        filter(event) { return !!event.bnzzBjYingRenExtra; },
        async content(event, trigger) {
            trigger.bnzzBjYingRenBase = { damageNum: trigger.damageNum, canYingZhan: trigger.canYingZhan, canShengGuang: trigger.canShengGuang, canShengDun: trigger.canShengDun, canAnMie: trigger.canAnMie };
        },
    },
    bnzz_bj_yingRen_counter: {
        audio: false, forced: true, popup: false, firstDo: true, priority: -100, trigger: { global: 'gongJiBefore' },
        filter(event, player) { return xiang_counter(event, player); },
        async content(event, trigger) { trigger.cancel(); },
    },
    bnzz_bj_yingRen_blockCause: {
        audio: false, forced: true, popup: false, firstDo: true, priority: 1000, trigger: { source: 'gongJiWeiMingZhong' },
        filter(event, player) { return event.cause === 'yingZhan' && event.customArgs?.bnzzBjYingRenOwner === player.playerid; },
        async content(event, trigger) { trigger.cause = 'bnzzBjYingRenBlock'; },
    },
    bnzz_bj_yingRen_finish: {
        audio: false, forced: true, popup: false, firstDo: true, priority: 1000, trigger: { player: 'gongJiEnd' },
        filter(event) { return !!event.bnzzBjYingRenExtra && !event.bnzzBjYingRenDone; },
        async content(event, trigger, player) {
            trigger.bnzzBjYingRenDone = true;
            for (const target of trigger.bnzzBjYingRenExtra) {
                if (!target.isIn()) continue;
                const next = game.createEvent('bnzzBjYingRenTarget');
                Object.assign(next, trigger.bnzzBjYingRenBase, { player, source: player, target, oriTarget: target, targets: [target], card: trigger.card, cards: trigger.cards, yingZhan: false, customArgs: trigger.customArgs });
                next.setContent(async function (event, trigger, player) {
                    await event.trigger('shouDaoGongJiBefore');
                    if (event.finished || !event.target) return;
                    await event.trigger('shouDaoGongJi');
                    if (event.finished || !event.target) return;
                    event.gongJiMingZhong = true;
                    await event.trigger('gongJiMingZhong'); await event.trigger('gongJiMingZhongAfter');
                    if (event.finished || !event.target) return;
                    const effect = game.createEvent(get.name(event.card));
                    Object.assign(effect, { player, target: event.target, card: event.card, cards: event.cards, damageNum: event.damageNum, customArgs: event.customArgs, type: 'card' });
                    effect.setContent(lib.card[get.name(event.card)].content); await effect;
                }); await next;
            }
            const hits = trigger.customArgs.bnzzBjYingRenHits.length;
            const paid = trigger.bnzzBjYingRenPaid;
            if (paid > 0 && hits === paid && player.storage.bnzzBjXiangBurst !== game.phaseNumber) {
                await player.addZhiShiWu('bnzz_bj_duSu', paid);
            }
        },
    },
    bnzz_bj_duZhiZhouFa: {
        audio: false, usable: 1, trigger: { player: 'gongJiShi' },
        filter(event, player) { return event.yingZhan !== true && player.countZhiLiao() > 0 && (event.targets || []).some(p => p.countZhiLiao() > 0); },
        async cost(event, trigger, player) {
            event.result = await player.chooseTarget('毒之咒法：移除自己1治疗，并移除1名攻击目标的1治疗', (card, player, target) => _status.event.bnzzBjTargets.includes(target) && target.countZhiLiao() > 0)
                .set('bnzzBjTargets', trigger.targets || [trigger.target]).set('ai', target => -get.attitude(_status.event.player, target)).forResult();
        },
        async content(event, trigger, player) { await player.removeZhiLiao(1); await event.targets[0].changeZhiLiao(-1, player).set('bnzzHealEffect', true); },
    },
    bnzz_bj_juDuBaoFa: {
        audio: false, usable: 1, trigger: { source: 'gongJiMingZhong' },
        filter(event, player) { return event.yingZhan !== true && player.storage.bnzzBjXiangSpecial !== game.phaseNumber && player.countZhiShiWu('bnzz_bj_duSu') > 0; },
        async cost(event, trigger, player) {
            const options = Array.from({ length: Math.min(3, player.countZhiShiWu('bnzz_bj_duSu')) }, (_, i) => String(i + 1));
            const choice = await player.chooseControl(options.concat('取消')).set('prompt', '剧毒爆发：1～2毒素造成等量法术伤害，3毒素改为移除目标1能量').set('ai', () => '1').forResultControl();
            event.result = { bool: choice !== '取消', cost_data: Number(choice) };
        },
        async content(event, trigger, player) {
            const num = event.cost_data; player.storage.bnzzBjXiangBurst = game.phaseNumber;
            await player.removeZhiShiWu('bnzz_bj_duSu', num);
            if (num < 3) await trigger.target.faShuDamage(num, player, 'nocard');
            else {
                const types = ['baoShi', 'shuiJing'].filter(t => trigger.target.countNengLiang(t) > 0);
                if (types.length) {
                    const type = types.length === 1 ? types[0] : await player.chooseControl(types).set('prompt', '剧毒爆发：移除目标的能量').set('ai', () => 'baoShi').forResultControl();
                    await trigger.target.removeNengLiang(type, 1);
                }
            }
        },
    },
    bnzz_bj_yanWuDan: {
        audio: false, usable: 1, trigger: { player: 'shouDaoShangHai' },
        filter(event, player) { return event.faShu !== true && event.num > 0 && player.countCards('h') > 0; },
        async cost(event, trigger, player) {
            const choice = player.chooseCard('h', 1, '烟雾弹：仅弃1张法术牌【展示】', (card, player) => get.type(card) === 'faShu' && lib.filter.cardDiscardable(card, player, 'bnzz_bj_yanWuDan'))
                .set('ai', card => _status.event.player.countCards('h') >= _status.event.player.getHandcardLimit() - 1 ? 6 - get.value(card) : 0);
            const result = await choice.forResult();
            const card = result.cards?.[0];
            event.result = result.bool && result.cards?.length === 1 && player.getCards('h').includes(card) && choice.filterCard(card, player) ? result : { bool: false };
        },
        async content(event, trigger, player) { await player.discard(event.cards).set('showCards', true); },
    },
    bnzz_bj_huoLuanLunYue: {
        audio: false, trigger: { player: 'changeZhiShiWuAfter' },
        filter(event, player) { return event.zhiShiWu === 'bnzz_bj_duSu' && event.num < 0 && player.countZhiShiWu('bnzz_bj_duSu') === 0 && player.canBiShaShuiJing() && Math.max(1, player.countNengLiangAll() - 1) <= game.countPlayer(); },
        check(event, player) { return player.countCards('h') < player.getHandcardLimit(); },
        async content(event, trigger, player) {
            await player.removeBiShaShuiJing(); const num = Math.max(1, player.countNengLiangAll());
            const chosen = await player.chooseTarget(num, true, '惑乱·轮月：选择' + num + '名摸牌角色').set('ai', target => get.attitude(_status.event.player, target) * (target.countCards('h') < target.getHandcardLimit() ? 1 : -1)).forResult();
            await player.damage(num, player, 'nocard');
            if (chosen.bool) for (const target of chosen.targets.sortBySeat(player)) if (target.isIn()) await target.draw(1);
        }, ai: { shuiJing: true },
    },
    bnzz_bj_longYueQiShan: {
        audio: false, type: 'qiDong', trigger: { player: 'qiDong' },
        filter(event, player) { return player.canBiShaBaoShi() && !player.hasSkill('bnzz_bj_longYueQiShan_state'); },
        check(event, player) { return player.countCards('h', c => get.type(c) === 'gongJi') > 0; },
        async content(event, trigger, player) { await player.removeBiShaBaoShi(); player.addSkill('bnzz_bj_longYueQiShan_state'); await player.hengZhi(); }, ai: { baoShi: true },
    },
    bnzz_bj_longYueQiShan_state: {
        audio: false, charlotte: true, mark: true, markimage: bnzzBjMarkImage('longYueQiShan'), intro: { content: '手牌无上限。对其他角色造成伤害时，替其摸牌，再交给他等量手牌。回合结束重置。' },
        trigger: { global: 'drawBefore' }, forced: true, firstDo: true, priority: 100,
        filter(event, player) { return event.cause === 'damage' && event.source === player && event.player !== player && !event.bnzzBjQiShanRecipient; },
        async content(event, trigger, player) { trigger.bnzzBjQiShanRecipient = trigger.player; trigger.player = player; },
        group: ['bnzz_bj_longYueQiShan_give', 'bnzz_bj_longYueQiShan_end', 'bnzz_bj_longYueQiShan_clear'],
    },
    bnzz_bj_longYueQiShan_give: {
        audio: false, charlotte: true, forced: true, popup: false, trigger: { player: 'drawAfter' },
        filter(event) { return !!event.bnzzBjQiShanRecipient; },
        async content(event, trigger, player) {
            const target = trigger.bnzzBjQiShanRecipient;
            const num = Math.min(Array.isArray(trigger.result) ? trigger.result.length : trigger.num, player.countCards('h'));
            if (num <= 0 || !target.isIn()) return;
            const chosen = await player.chooseCard('h', num, true, '胧月·七闪：交给原伤害目标' + num + '张手牌').set('ai', card => 7 - get.value(card)).forResult();
            if (chosen.bool) {
                const next = player.give(chosen.cards, target).set('cause', 'damage').set('faShu', trigger.faShu === true).set('source', player);
                if (trigger.shiQiXiaJiang === false) next.set('shiQiXiaJiang', false);
                if (typeof trigger.shiQiMax === 'number') next.set('shiQiMax', trigger.shiQiMax);
                await next;
            }
        },
    },
    bnzz_bj_longYueQiShan_end: {
        audio: false, charlotte: true, forced: true, trigger: { player: 'phaseEnd' },
        async content(event, trigger, player) { player.removeSkill('bnzz_bj_longYueQiShan_state'); await player.chongZhi(); await player.qiPai(); },
    },
    bnzz_bj_longYueQiShan_clear: {
        audio: false, charlotte: true, forced: true, popup: false, trigger: { player: 'chongZhiAfter' },
        async content(event, trigger, player) { player.removeSkill('bnzz_bj_longYueQiShan_state'); },
    },
    bnzz_bj_duSu: { markimage: bnzzBjMarkImage('duSu'), intro: { name: '毒素', content: 'mark', max: 5 }, onremove: 'storage' },
});
Object.assign(translate, {
    bnzz_bj_renShuShaoNv: "忍术少女", bnzz_bj_renShuShaoNv_name: "夕川响",
    bnzz_bj_weiWanZhiQu: "被动【未完之躯】", bnzz_bj_weiWanZhiQu_info: "你的手牌上限恒定为5。",
    bnzz_bj_erChongLongYue: "被动【二重胧月】【回合限定】", bnzz_bj_erChongLongYue_info: "<span style=\"color:#E6B85C\">（你执行任意行动后）</span>额外+1【攻击行动】，<span style=\"color:#E6B85C\">（若执行【特殊行动】）</span>该次攻击不能发动【剧毒爆发】和【影刃】；<span style=\"color:#E6B85C\">（回合结束时，若本回合主动攻击均未命中）</span>+1【治疗】。",
    bnzz_bj_yingRen: "响应【影刃】【回合限定】", bnzz_bj_yingRen_info: "<span style=\"color:#E6B85C\">（主动攻击前发动①）</span>移除我方战绩区X【星石】，本次攻击额外指定X个合理目标，<span style=\"color:#FFC000\">（若其应战）</span>视为直接抵挡该次攻击；<span style=\"color:#FFC000\">（攻击命中时②）</span>不获得额外<span style=\"color:#E02B17\">【宝石】</span>；<span style=\"color:#E6B85C\">（结算后，若命中了X个目标，且未发动过【剧毒爆发】）</span>你+X<span style=\"color:#537D28\">【毒素】</span>。",
    bnzz_bj_duZhiZhouFa: "响应【毒之咒法】【回合限定】", bnzz_bj_duZhiZhouFa_info: "<span style=\"color:#E6B85C\">（主动攻击时发动①，移除你的1【治疗】）</span>移除1个攻击目标的1【治疗】。",
    bnzz_bj_juDuBaoFa: "响应【剧毒爆发】【回合限定】", bnzz_bj_juDuBaoFa_info: "<span style=\"color:#E6B85C\">（主动攻击命中时②，移除X点</span><span style=\"color:#537D28\">【毒素】</span><span style=\"color:#E6B85C\">）</span>你对该攻击目标造成X点法术伤害③<span style=\"color:#E6B85C\">（X＜4）</span>；<span style=\"color:#E6B85C\">（若X为3）</span>不造成本次伤害，改为移除攻击目标的1【能量】。",
    bnzz_bj_yanWuDan: "响应【烟雾弹】【回合限定】", bnzz_bj_yanWuDan_info: "<span style=\"color:#E6B85C\">（你受到攻击伤害时③）</span>弃1张法术牌【展示】。",
    bnzz_bj_huoLuanLunYue: "响应【惑乱·轮月】", bnzz_bj_huoLuanLunYue_info: "<span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（</span><span style=\"color:#537D28\">【毒素】</span><span style=\"color:#E6B85C\">减少到0时）</span>你对自己造成X点攻击伤害③，X名目标角色摸1张牌<span style=\"color:#E6B85C\">（X为你剩余的【能量】数，但至少为1）</span>。",
    bnzz_bj_longYueQiShan: "启动【胧月·七闪】", bnzz_bj_longYueQiShan_info: "<span style=\"color:#E02B17\">【宝石】</span>【横置】持续到本回合结束前，你的手牌无上限，<span style=\"color:#FFC000\">（对其他角色造成伤害时③）</span>替其摸牌，然后将与摸牌数等量的手牌交给他。<span style=\"color:#FFC000\">（回合结束时）</span>【重置】。",
    bnzz_bj_longYueQiShan_state: '【胧月·七闪】', bnzz_bj_duSu: "【毒素】", bnzz_bj_duSu_info: "专属指示物，上限是5。",
});
characters.bnzz_bj_renShuShaoNv = ['bnzz_bj_renShuShaoNv_name', 'xueGroup', 5, ['bnzz_bj_weiWanZhiQu', 'bnzz_bj_erChongLongYue', 'bnzz_bj_yingRen', 'bnzz_bj_duZhiZhouFa', 'bnzz_bj_juDuBaoFa', 'bnzz_bj_yanWuDan', 'bnzz_bj_huoLuanLunYue', 'bnzz_bj_longYueQiShan', 'bnzz_bj_duSu'], []];

// 黯魂射手·兰狄雅。
function landiya_action(event, player) {
    if (event.player !== player || event.yingZhan === true) return false;
    if (event.extraXingDongType === 'gongJi') return true;
    const seen = new Set();
    for (let e = event; e && !seen.has(e); e = typeof e.getParent === 'function' ? e.getParent() : e.parent) {
        seen.add(e);
        if (e !== event && ['useCard', 'useSkill'].includes(e.name)) return false;
        if (e.action === true) return e.player === player;
        if (['phase', 'xingDong'].includes(e.name)) return false;
    }
    return false;
}
Object.assign(skills, {
    bnzz_bj_anHunMiYi: {
        audio: false, forced: true, trigger: { player: 'drawAfter' },
        filter(event) { return event.result?.length === 1; },
        async content(event, trigger, player) { await player.addZhiShiWu('bnzz_bj_anHun', 1); },
        group: ['bnzz_bj_anHunMiYi_damage', 'bnzz_bj_anHunMiYi_record', 'bnzz_bj_anHunMiYi_end'],
    },
    bnzz_bj_anHunMiYi_damage: {
        audio: false, forced: true, popup: false, trigger: { player: 'gongJiShi' },
        filter(event, player) { return event.yingZhan !== true && player.countZhiShiWu('bnzz_bj_anHun') >= player.getZhiShiWuLimit('bnzz_bj_anHun'); },
        async content(event, trigger) { trigger.changeDamageNum(1); },
    },
    bnzz_bj_anHunMiYi_record: {
        audio: false, forced: true, popup: false, trigger: { global: 'changeShiQiEnd' },
        filter(event, player) { return event.num < 0 && event.source === player && event.side !== player.side; },
        async content(event, trigger, player) { player.storage.bnzzBjLandiyamorale = game.phaseNumber; },
    },
    bnzz_bj_anHunMiYi_end: {
        audio: false, forced: true, trigger: { player: 'phaseEnd' },
        filter(event, player) { return player.storage.bnzzBjLandiyamorale === game.phaseNumber && player.countZhiShiWu('bnzz_bj_anHun') >= player.getZhiShiWuLimit('bnzz_bj_anHun'); },
        async content(event, trigger, player) { await player.removeZhiShiWu('bnzz_bj_anHun', player.countZhiShiWu('bnzz_bj_anHun') - 1); },
    },
    bnzz_bj_sheHunFuLing: {
        audio: false, forced: true, trigger: { player: 'changeShiQiEnd' },
        filter(event, player) { return event.side === player.side && event.num < 0 && event.cause === 'damage' && event.faShu === true; },
        async content(event, trigger, player) { await player.addZhiShiWu('bnzz_bj_fuLing', 1); await player.addZhiLiao(1); },
        mod: { maxHandcardFinal(player) { return game.handcardLimit + player.countZhiShiWu('bnzz_bj_fuLing'); } },
    },
    bnzz_bj_liuXingChuanShe: {
        audio: false, usable: 1, trigger: { player: 'gongJiShi' },
        filter(event, player) { return event.yingZhan !== true && player.countZhiShiWu('bnzz_bj_fuLing') > 0; },
        check(event) { return !!event.target; },
        async content(event, trigger, player) { await player.removeZhiShiWu('bnzz_bj_fuLing', 1); trigger.wuFaShengDun(); trigger.wuFaYingZhan(); },
    },
    bnzz_bj_anHunXianYue: {
        audio: false, usable: 1, trigger: { source: 'gongJiWeiMingZhong' },
        filter(event, player) { return event.yingZhan !== true && player.countZhiShiWu('bnzz_bj_anHun') > 0 && !!event.player; },
        async cost(event, trigger, player) {
            const list = Array.from({ length: player.countZhiShiWu('bnzz_bj_anHun') }, (_, i) => String(i + 1));
            const target = trigger.player;
            const room = q => Math.max(0, q.getHandcardLimit() - q.countCards('h')) + q.countZhiLiao();
            let preferred = '取消', best = 0;
            if (target.side !== player.side && !target.hasSkillTag('noShiQiXiaJiang')) {
                for (const option of list) {
                    const x = Number(option);
                    const loss = Math.max(0, x - 1 - room(player));
                    if (loss >= get.shiQi(player.side)) continue;
                    const dealt = Math.min(get.shiQi(target.side), Math.max(0, x - room(target)));
                    const score = dealt - loss + (dealt >= get.shiQi(target.side) ? 3 : 0);
                    if (score > best) { best = score; preferred = option; }
                }
            }
            const result = await player.chooseControl(list.concat('取消')).set('prompt', '黯魂弦月：移除多少黯魂？')
                .set('bnzzMoonCount', preferred).set('ai', () => _status.event.bnzzMoonCount).forResultControl();
            event.result = { bool: result !== '取消', cost_data: Number(result) };
        },
        async content(event, trigger, player) {
            const num = event.cost_data; if (!(num > 0)) return;
            await player.removeZhiShiWu('bnzz_bj_anHun', num);
            await trigger.player.faShuDamage(num, player, 'nocard');
            if (num > 1) await player.faShuDamage(num - 1, player, 'nocard');
        },
    },
    bnzz_bj_suShe: {
        audio: false, usable: 1, trigger: { player: 'gongJiEnd' },
        filter(event, player) { return player.countCards('h') > 0 && landiya_action(event, player); },
        async cost(event, trigger, player) {
            event.result = await player.chooseToDiscard('h', 1, '速射：弃1张牌，摸1张牌，+1攻击行动').set('ai', card => 6 - get.value(card)).forResult();
        },
        async content(event, trigger, player) { await player.draw(1); player.addGongJi(1); },
    },
    bnzz_bj_ranXueZhiGong: {
        audio: false, type: 'qiDong', trigger: { player: 'qiDong' },
        filter(event, player) { return player.canBiShaShuiJing(); },
        check(event, player) { return player.countCards('h') < player.getHandcardLimit() + 1; },
        async content(event, trigger, player) {
            const before = player.countNengLiang('baoShi'); await player.removeBiShaShuiJing();
            const gem = player.countNengLiang('baoShi') < before;
            const key = 'bnzzBjLandiyaLock_' + player.playerid;
            const others = game.filterPlayer(p => p !== player);
            for (const target of others) target.addAdditionalSkill(key, 'bnzz_bj_ranXueZhiGong_noResponse');
            let hurt;
            try {
                hurt = player.faShuDamage(1, player, 'nocard').set('bnzzBjLandiyaSelf', player.playerid);
                await hurt;
            } finally { for (const target of others) target.removeAdditionalSkill(key); }
            if (gem && hurt?.num > 0 && player.getHistory('damage').includes(hurt)) player.addTempSkill('bnzz_bj_ranXueZhiGong_noHeal', { global: 'phaseAfter' });
        }, ai: { shuiJing: true },
    },
    bnzz_bj_ranXueZhiGong_noResponse: {
        charlotte: true,
        hookTrigger: { block(event, player, name, skill) {
            if (skill.startsWith('_') || lib.skill[skill]?.forced) return false;
            const seen = new Set();
            for (let e = event; e && !seen.has(e); e = typeof e.getParent === 'function' ? e.getParent() : e.parent) {
                seen.add(e);
                if (e.bnzzBjLandiyaSelf) return e.bnzzBjLandiyaSelf !== player.playerid;
                if (e.name === 'phase') break;
            }
            return false;
        } },
    },
    bnzz_bj_ranXueZhiGong_noHeal: {
        audio: false, charlotte: true, forced: true, popup: false, trigger: { source: 'zaoChengShangHai' },
        filter(event, player) { return event.player?.side !== player.side; },
        async content(event, trigger) { trigger.canZhiLiao = false; },
    },
    bnzz_bj_anHun: { markimage: bnzzBjMarkImage('anHun'), intro: { name: '黯魂', content: 'mark', max: 3 }, onremove: 'storage' },
    bnzz_bj_fuLing: { markimage: bnzzBjMarkImage('fuLing'), intro: { name: '附灵', content: 'mark', max: 2 }, onremove: 'storage' },
});
Object.assign(translate, {
    bnzz_bj_anHunSheShou: "黯魂射手", bnzz_bj_anHunSheShou_name: "兰狄雅",
    bnzz_bj_anHunMiYi: "被动【黯魂秘仪】", bnzz_bj_anHunMiYi_info: "<span style=\"color:#E6B85C\">（摸牌恰好为1时）</span>+1<span style=\"color:#655078\">【黯魂】</span>；<span style=\"color:#E6B85C\">（</span><span style=\"color:#655078\">【黯魂】</span><span style=\"color:#E6B85C\">达到上限时）</span>你的主动攻击伤害+1，<span style=\"color:#FFC000\">（回合结束时，若造成过对方士气下降）</span>移除<span style=\"color:#655078\">【黯魂】</span>至1点。",
    bnzz_bj_sheHunFuLing: "被动【摄魂附灵】", bnzz_bj_sheHunFuLing_info: "你的手牌上限+X（X为<span style=\"color:#9A7027\">【附灵】</span>数）【恒定】；<span style=\"color:#E6B85C\">（你承受法术伤害导致我方士气下降时）</span>+1<span style=\"color:#9A7027\">【附灵】</span>，+1【治疗】。",
    bnzz_bj_liuXingChuanShe: "响应【流星穿射】【回合限定】", bnzz_bj_liuXingChuanShe_info: "<span style=\"color:#E6B85C\">（主动攻击前发动①，移除1点</span><span style=\"color:#9A7027\">【附灵】</span><span style=\"color:#E6B85C\">）</span>本次攻击无法应战且无视【圣盾】。",
    bnzz_bj_anHunXianYue: "响应【黯魂弦月】【回合限定】", bnzz_bj_anHunXianYue_info: "<span style=\"color:#E6B85C\">（主动攻击未命中时②，移除X点</span><span style=\"color:#655078\">【黯魂】</span><span style=\"color:#E6B85C\">）</span>对攻击目标造成X点法术伤害③，对自己造成（X-1）点法术伤害③。",
    bnzz_bj_suShe: "响应【速射】【回合限定】", bnzz_bj_suShe_info: "<span style=\"color:#E6B85C\">（【攻击行动】结束时，弃1张牌，摸1张牌）</span>额外+1【攻击行动】。",
    bnzz_bj_ranXueZhiGong: "启动【燃血之弓】", bnzz_bj_ranXueZhiGong_info: "<span class='lan'>【水晶】</span>对自己造成1点法术伤害③，该次伤害不能被其他角色响应；<span style=\"color:#E6B85C\">（若使用</span><span style=\"color:#E02B17\">【宝石】</span><span style=\"color:#E6B85C\">发动，且你实际承受了该次伤害）</span>本回合你对对手造成的伤害均无法用【治疗】抵御。",
    bnzz_bj_ranXueZhiGong_noHeal: '燃血之弓',
    bnzz_bj_anHun: "【黯魂】", bnzz_bj_anHun_info: "专属指示物，上限是3。",
    bnzz_bj_fuLing: "【附灵】", bnzz_bj_fuLing_info: "专属指示物，上限是2。",
});
characters.bnzz_bj_anHunSheShou = ['bnzz_bj_anHunSheShou_name', 'xueGroup', 4.5, ['bnzz_bj_anHunMiYi', 'bnzz_bj_sheHunFuLing', 'bnzz_bj_liuXingChuanShe', 'bnzz_bj_anHunXianYue', 'bnzz_bj_suShe', 'bnzz_bj_ranXueZhiGong', 'bnzz_bj_anHun', 'bnzz_bj_fuLing'], []];

// 奈落天使·菲尔；只依赖当前本体。
function naifei_action(event, player) {
    if (!event || event.player !== player || event.yingZhan === true) return false;
    if (event.extraXingDongType === 'gongJi') return true;
    const seen = new Set();
    for (let e = event; e && !seen.has(e); e = typeof e.getParent === 'function' ? e.getParent() : e.parent) {
        seen.add(e);
        if (e !== event && ['useCard', 'useSkill'].includes(e.name)) return false;
        if (e.action === true) return e.player === player;
        if (['phase', 'xingDong'].includes(e.name)) break;
    }
    return false;
}
Object.assign(skills, {
    bnzz_bj_naiLuoYinJi: {
        audio: false, forced: true, trigger: { player: 'zhiLiaoSheZhi' },
        async content(event, trigger) { trigger.zhiLiaoLimit = Math.min(trigger.zhiLiaoLimit ?? Infinity, 1); },
        mod: {
            maxZhiLiao(player, num) { return num + 1; },
            cardEnabled(card) { if (get.name(card) === 'shengGuang' && _status.event.skill !== 'bnzz_bj_naiLuoYinJi_anMie') return false; },
        },
        group: 'bnzz_bj_naiLuoYinJi_anMie',
    },
    bnzz_bj_naiLuoYinJi_anMie: {
        audio: false, type: 'gongJi', enable: ['gongJi', 'yingZhan'],
        filter(event, player) {
            const skill = lib.skill.bnzz_bj_naiLuoYinJi_anMie;
            if (!player.countCards('h', skill.filterCard)) return false;
            if (event.name !== 'yingZhan') return player.hasUseTarget(skill.viewAs);
            return event.canYingZhan !== false && game.hasPlayer(q => q !== event.source && q.side !== player.side && event.filterTarget(skill.viewAs, player, q));
        },
        position: 'h', selectCard: 1, filterCard(card) { return get.name(card) === 'shengGuang'; },
        viewAs: { name: 'anMie', xiBie: 'an', isCard: true },
        check(card) { return 7 - get.value(card); }, ai: { order: 4, respondSha: true },
    },
    bnzz_bj_yiHuaJianRen: {
        audio: false, usable: 1, trigger: { player: 'gongJiShi' },
        filter(event, player) { return event.yingZhan !== true && !player.hasSkill('bnzz_bj_baoNueXingTai'); },
        check() { return true; },
        async content(event, trigger, player) {
            trigger.customArgs ||= {}; trigger.customArgs.bnzzBjYiHua = true;
            await player.addZhiLiao(1);
        },
        group: ['bnzz_bj_yiHuaJianRen_hit', 'bnzz_bj_yiHuaJianRen_miss', 'bnzz_bj_yiHuaJianRen_end'],
    },
    bnzz_bj_yiHuaJianRen_hit: {
        audio: false, forced: true, popup: false, trigger: { source: 'gongJiMingZhong' },
        filter(event) { return event.customArgs?.bnzzBjYiHua === true; },
        async content(event, trigger, player) { await player.addZhiLiao(1); },
    },
    bnzz_bj_yiHuaJianRen_miss: {
        audio: false, forced: true, popup: false, trigger: { source: 'gongJiWeiMingZhong' },
        filter(event) { return event.customArgs?.bnzzBjYiHua === true && !event.customArgs.bnzzBjYiHuaMiss; },
        async content(event, trigger, player) {
            trigger.customArgs.bnzzBjYiHuaMiss = true;
            await player.faShuDamage(1, player, 'nocard');
        },
    },
    bnzz_bj_yiHuaJianRen_end: {
        audio: false, forced: true, popup: false, trigger: { player: 'gongJiEnd' },
        filter(event) { return event.customArgs?.bnzzBjYiHuaMiss === true; },
        async content(event, trigger, player) { delete trigger.customArgs.bnzzBjYiHuaMiss; player.addGongJi(1); },
    },
    bnzz_bj_mieJinZhiHun: {
        audio: false, trigger: { player: 'zhiLiaoYiChu' },
        filter(event, player) { return player.countZhiLiao() > 0; },
        check(event, player) { return player.countCards('h') <= player.getHandcardLimit(); },
        async content(event, trigger, player) {
            await player.removeZhiLiao(player.countZhiLiao());
            player.addSkill('bnzz_bj_baoNueXingTai'); await player.hengZhi();
        },
    },
    bnzz_bj_baoNueXingTai: {
        audio: false, charlotte: true, nopop: true, mark: true, markimage: bnzzBjMarkImage('baoNueXingTai'),
        intro: { content: '所有攻击无法应战。回合结束对自己造成1点法术伤害，重置并解除。' },
        trigger: { player: 'gongJiSheZhi' }, forced: true, popup: false,
        async content(event, trigger) { trigger.wuFaYingZhan(); },
        group: ['bnzz_bj_baoNueXingTai_end', 'bnzz_bj_baoNueXingTai_clear'],
    },
    bnzz_bj_baoNueXingTai_end: {
        audio: false, charlotte: true, forced: true, trigger: { player: 'phaseEnd' },
        async content(event, trigger, player) {
            await player.faShuDamage(1, player, 'nocard');
            player.removeSkill('bnzz_bj_baoNueXingTai'); await player.chongZhi();
        },
    },
    bnzz_bj_baoNueXingTai_clear: {
        audio: false, charlotte: true, forced: true, popup: false, trigger: { player: 'chongZhiAfter' },
        async content(event, trigger, player) { player.removeSkill('bnzz_bj_baoNueXingTai'); },
    },
    bnzz_bj_suoMingYiZhan: {
        audio: false, usable: 1, trigger: { player: 'gongJiEnd' },
        filter(event, player) { return player.canBiShaShuiJing() && naifei_action(event, player); },
        check(event, player) { return player.countCards('h', c => get.type(c) === 'gongJi' || get.name(c) === 'shengGuang') > 0; },
        async content(event, trigger, player) { await player.removeBiShaShuiJing(); player.addGongJi(1); },
        ai: { shuiJing: true },
    },
    bnzz_bj_nuYiBaoFa: {
        audio: false, trigger: { global: 'changeShiQiEnd' },
        filter(event, player) { return event.side === player.side && event.num < 0 && player.canBiShaShuiJing(); },
        check(event, player) { return player.countCards('h') < player.getHandcardLimit() || !player.hasSkill('bnzz_bj_baoNueXingTai'); },
        async content(event, trigger, player) {
            await player.removeBiShaShuiJing(); player.addSkill('bnzz_bj_baoNueXingTai'); await player.hengZhi();
            const num = player.getHandcardLimit() - player.countCards('h'); if (num > 0) await player.draw(num);
        }, ai: { shuiJing: true },
    },
    bnzz_bj_hunShiJinMie: {
        audio: false, type: 'faShu', enable: 'faShu', position: 'h', selectCard: [1, Infinity], discard: false, lose: false,
        filter(event, player) { return player.canBiShaShuiJing() && player.countZhiLiao() > 0 && game.hasPlayer(q => q.side !== player.side) && player.countCards('h', c => lib.skill.bnzz_bj_hunShiJinMie.filterCard(c, player)) > 0; },
        filterCard(card, player) { return get.type(card) === 'faShu' && lib.filter.cardDiscardable(card, player, 'bnzz_bj_hunShiJinMie'); },
        filterTarget(card, player, target) { return target.side !== player.side; },
        async content(event, trigger, player) {
            await player.removeBiShaShuiJing(); await player.removeZhiLiao(1);
            const num = event.cards.length - 1; await player.discard(event.cards).set('showCards', true);
            const damage = num + (player.hasSkill('bnzz_bj_baoNueXingTai') ? 1 : 0);
            if (damage > 0) await event.target.faShuDamage(damage, player, 'nocard');
            if (num > 0) await player.faShuDamage(num, player, 'nocard');
        },
        check(card) { return ui.selected.cards.length < 2 ? 7 - get.value(card) : 0; },
        ai: { order: 5, shuiJing: true, result: { target(player, target) { return get.damageEffect(target, Math.max(1, ui.selected.cards.length - 1)); } } },
    },
});
Object.assign(translate, {
    bnzz_bj_naiLuoTianShi: "奈落天使", bnzz_bj_naiLuoTianShi_name: "菲尔",
    bnzz_bj_naiLuoYinJi: "被动【奈落印记】", bnzz_bj_naiLuoYinJi_info: "你的【治疗】上限+1，每次抵御伤害只能使用1点；你的【圣光】视为【暗灭】。",
    bnzz_bj_naiLuoYinJi_anMie: '奈落印记·暗灭',
    bnzz_bj_yiHuaJianRen: "响应【异化剑刃】【回合限定】", bnzz_bj_yiHuaJianRen_info: "<span style=\"color:#E6B85C\">（【普通形态】下，主动攻击时发动①）</span>+1【治疗】；<span style=\"color:#E6B85C\">（若命中②）</span>额外+1【治疗】；<span style=\"color:#E6B85C\">（若未命中②）</span>对自己造成1点法术伤害③，额外+1【攻击行动】。",
    bnzz_bj_mieJinZhiHun: "响应【灭烬之魂】", bnzz_bj_mieJinZhiHun_info: "<span style=\"color:#E6B85C\">（【治疗】溢出时，移除所有【治疗】）</span>【横置】进入<span style=\"color:#A13F32\">【暴虐形态】</span>，此形态下你发动的所有攻击均无法应战；<span style=\"color:#E6B85C\">（【暴虐形态】下，回合结束时）</span>对自己造成1点法术伤害③，【重置】脱离此形态。",
    bnzz_bj_baoNueXingTai: '【暴虐形态】', bnzz_bj_baoNueXingTai_info: "所有攻击无法应战；你的回合结束时，对自己造成1点法术伤害③，【重置】脱离此形态。",
    bnzz_bj_suoMingYiZhan: "响应【索命一斩】【回合限定】", bnzz_bj_suoMingYiZhan_info: "<span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（【攻击行动】结束时）</span>额外+1【攻击行动】。",
    bnzz_bj_nuYiBaoFa: "响应【怒意爆发】", bnzz_bj_nuYiBaoFa_info: "<span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（我方士气下降时发动）</span>【横置】进入<span style=\"color:#A13F32\">【暴虐形态】</span>，将手牌补到上限。",
    bnzz_bj_hunShiJinMie: "法术【魂蚀尽灭】", bnzz_bj_hunShiJinMie_info: "<span class='lan'>【水晶】</span><span style=\"color:#E6B85C\">（移除你的1【治疗】，弃X张法术牌【展示】）</span>对目标对手和你各造成（X-1）点法术伤害③；<span style=\"color:#E6B85C\">（若你处于</span><span style=\"color:#A13F32\">【暴虐形态】</span><span style=\"color:#E6B85C\">）</span>对他造成的本次伤害额外+1。",
});
characters.bnzz_bj_naiLuoTianShi = ['bnzz_bj_naiLuoTianShi_name', 'xueGroup', 4, ['bnzz_bj_naiLuoYinJi', 'bnzz_bj_yiHuaJianRen', 'bnzz_bj_mieJinZhiHun', 'bnzz_bj_suoMingYiZhan', 'bnzz_bj_nuYiBaoFa', 'bnzz_bj_hunShiJinMie'], []];

    // 专属牌与角色介绍共用一份文案。诺瓦的保护技能只授予实际持牌者。
    for (const card of Object.keys(cards)) {
        if (!card.endsWith('_card')) continue;
        const id = card === 'bnzz_bj_hunDunSuoLianActive_card' ? 'bnzz_bj_hunDunSuoLian' : card.slice(0, -5);
        cardTranslate[card] = translate[id];
        cardTranslate[card + '_info'] = translate[id + '_info'];
    }
    translate.bnzz_bj_shengYuJieJie_cardIntro = translate.bnzz_bj_shengYuJieJie;
    translate.bnzz_bj_shengYuJieJie_cardIntro_info = translate.bnzz_bj_shengYuJieJie_info;

    // 塔内技能的提示只显示对应段落。标题排版被改动时保留完整规则。
    function towerHints(tower, ...ids) {
        const info = translate[tower + '_info'];
        const lines = info.split('<br>');
        const headings = ids.map(id => lines.findIndex(line => line.replace(/<[^>]+>/g, '') === translate[id]));
        for (const [i, id] of ids.entries()) {
            const start = headings[i], end = headings[i + 1] ?? lines.length;
            translate[id + '_info'] = start >= 0 && end > start + 1 ? lines.slice(start + 1, end).join('<br>') : info;
        }
    }
    towerHints('bnzz_bj_riZhaoTa', 'bnzz_bj_shenEnZhiJuSuo');
    towerHints('bnzz_bj_shenWeiTa', 'bnzz_bj_shenWeiZhiShiFeng');
    towerHints('bnzz_bj_shengJianTa', 'bnzz_bj_chiJieZhiShengLing', 'bnzz_bj_gongWeiZhiLiQi');
    towerHints('bnzz_bj_wanXiangTa', 'bnzz_bj_jianChaZhiShengYan');

    // 角色立绘以内置扩展资源加载，文件名沿用百年战争统一前缀。
    const characterTranslate = {
        "bnzz_bj_xinShi": "信使",
        "bnzz_bj_xinShi_name": "翎",
        "bnzz_bj_daiLiRen": "代理人",
        "bnzz_bj_daiLiRen_name": "梅瑟尔-α",
        "bnzz_bj_qingZhiZhouShi": "青之咒师",
        "bnzz_bj_qingZhiZhouShi_name": "望月岚",
        "bnzz_bj_shouMiRen": "守秘人",
        "bnzz_bj_shouMiRen_name": "迪洛洛",
        "bnzz_bj_weiZaoShi": "伪造师",
        "bnzz_bj_weiZaoShi_name": "法尔琪",
        "bnzz_bj_lianJinXueZhe": "炼金学者",
        "bnzz_bj_lianJinXueZhe_name": "莱恩·索拉卡",
        "bnzz_bj_huangJinShengZuo": "黄金圣座",
        "bnzz_bj_huangJinShengZuo_name": "赫卡尔特",
        "bnzz_bj_songFaZhe": "颂法者",
        "bnzz_bj_songFaZhe_name": "羽方",
        "bnzz_bj_qiangPaoShi": "枪炮师",
        "bnzz_bj_qiangPaoShi_name": "诺贝尔",
        "bnzz_bj_shengTingCaiJueGuan": "圣庭裁决官",
        "bnzz_bj_shengTingCaiJueGuan_name": "诺瓦",
        "bnzz_bj_diYueZhe": "缔约者",
        "bnzz_bj_diYueZhe_name": "白",
        "bnzz_bj_geJi": "歌姬",
        "bnzz_bj_geJi_name": "爱丽丝·天音",
        "bnzz_bj_renShuShaoNv": "忍术少女",
        "bnzz_bj_renShuShaoNv_name": "夕川响",
        "bnzz_bj_anHunSheShou": "黯魂射手",
        "bnzz_bj_anHunSheShou_name": "兰狄雅",
        "bnzz_bj_naiLuoTianShi": "奈落天使",
        "bnzz_bj_naiLuoTianShi_name": "菲尔"
};
    const characterImage = id => 'ext:百年战争·变局/bnzz_' + id.replace(/^bnzz_bj_/, '') + '.webp';
    const characterImages = Object.keys(characters).map(id => 'bnzz_' + id.replace(/^bnzz_bj_/, '') + '.webp');
    for (const [id, data] of Object.entries(characters)) {
        data[4] ||= [];
        data[4].push(characterImage(id));
    }
    const voiceActions = ['gouMai', 'tiLian', 'heCheng'];
    const voiceFolders = ['daiLiRen', 'xinShi', 'qingZhiZhouShi', 'shouMiRen', 'lianJinXueZhe', 'weiZaoShi', 'huangJinShengZuo', 'songFaZhe', 'qiangPaoShi', 'diYueZhe', 'geJi', 'shengTingCaiJueGuan', 'renShuShaoNv', 'anHunSheShou', 'naiLuoTianShi'];
    function actionsFor(folder) {
        return folder === 'shouMiRen' ? ['gouMai', 'heCheng'] : voiceActions;
    }
    function actionVoiceFolder(player) {
        for (const id of [player.name, player.name1, player.name2]) {
            const folder = voiceFolders.find(name => id === 'bnzz_bj_' + name);
            if (folder) return folder;
        }
    }
    const skillVoices = ['ziDongHuiLuCA', 'ziDongHuiLuCB', 'xingChenSheXian', 'chiLiSiLie',
        'hunDunLianJie', 'yaPoJianRen', 'rongShiWuZhuang'].map(name => {
        const skill = name === 'yaPoJianRen' ? skills.bnzz_bj_hunDunSuoLian.subSkill.extra : skills['bnzz_bj_' + name];
        skill.logAudio = () => skill.audio;
        return { skill, file: 'audio/skill/daiLiRen/' + name + '.mp3' };
    });
    for (const name of ['suDi', 'shouJian', 'chengFengYuBu', 'youQiuBiYing', 'tePaiXingDong']) {
        const skill = skills['bnzz_bj_' + name];
        skill.logAudio = () => skill.audio;
        skillVoices.push({ skill, file: 'audio/skill/xinShi/' + name + '.mp3' });
    }
    for (const name of ['zhouWenChongNeng', 'moNengDaoLiu', 'shiLiZhouWen', 'faShuFanZhi', 'jingZhunZhiDi', 'jinMoHuiHuan']) {
        const skill = skills['bnzz_bj_' + name];
        skill.logAudio = () => skill.audio;
        skillVoices.push({ skill, file: 'audio/skill/qingZhiZhouShi/' + name + '.mp3' });
    }
    for (const name of ['youYingFeiXiao', 'heiAnJiaoYi', 'qieDuoYinMi', 'guiZhaZhiXiang', 'eMoTianPing']) {
        const skill = skills['bnzz_bj_' + name];
        skill.logAudio = () => skill.audio;
        skillVoices.push({ skill, file: 'audio/skill/shouMiRen/' + name + '.mp3' });
    }
    for (const name of ['dengJiaJiaoHuan', 'peiFangJiLu', 'shiYanHeCheng', 'jinJiLianCheng', 'baiYinXuLie', 'luZhaChongLian', 'chaoFanRongHe']) {
        const skill = name === 'dengJiaJiaoHuan' ? skills.bnzz_bj_dengJiaJiaoHuan_discard : skills['bnzz_bj_' + name];
        skill.logAudio = () => skill.audio;
        skillVoices.push({ skill, file: 'audio/skill/lianJinXueZhe/' + name + '.mp3' });
    }
    const exclusiveVoices = { weiZai: 'weiXingBei', jiaoHui: 'xuYuan' };
    for (const name of ['jingLian', 'anDuo', 'zaoYan', 'diaoBao', 'zhongSu', 'poMo', 'weiZai', 'jiaoHui']) {
        const skill = skills['bnzz_bj_' + (exclusiveVoices[name] || name)];
        skill.logAudio = () => skill.audio;
        skillVoices.push({ skill, file: 'audio/skill/weiZaoShi/' + name + '.mp3' });
    }
    const towerVoices = ['shenEnZhiJuSuo', 'shenWeiZhiShiFeng', 'chiJieZhiShengLing', 'gongWeiZhiLiQi', 'jianChaZhiShengYan'];
    for (const name of ['shengZuoZhiJu', 'peiLiMuZhiShengQuan', 'huangJinShengGe', ...towerVoices]) {
        const skill = skills['bnzz_bj_' + name];
        if (towerVoices.includes(name)) skill.forceaudio = true;
        skill.logAudio = () => skill.audio;
        skillVoices.push({ skill, file: 'audio/skill/huangJinShengZuo/' + name + '.mp3' });
    }
    skills.bnzz_bj_shenEnZhiJuSuo_end.forceaudio = true;
    skills.bnzz_bj_shenEnZhiJuSuo_end.logAudio = skills.bnzz_bj_shenEnZhiJuSuo.logAudio;
    skills.bnzz_bj_shengZuoZhiJu_heal.logAudio = skills.bnzz_bj_shengZuoZhiJu.logAudio;
    for (const name of ['jianBingFaZe', 'jianYinGouZhu', 'yunLvZhiRen', 'erChongPoSui', 'qiYuanGongShi']) {
        const skill = skills['bnzz_bj_' + name];
        skill.logAudio = () => skill.audio;
        skillVoices.push({ skill, file: 'audio/skill/songFaZhe/' + name + '.mp3' });
    }
    for (const name of ['gangTieZhiXin', 'wuBeiJiaShe', 'canShuTiaoJie', 'jiQiangLianShe', 'chuanJiaFeiDan', 'suoDing', 'shiRiPaoJi']) {
        const skill = skills['bnzz_bj_' + name];
        skill.logAudio = () => skill.audio;
        skillVoices.push({ skill, file: 'audio/skill/qiangPaoShi/' + name + '.mp3' });
    }
    for (const name of ['xiuMianGuanLi', 'shiWuChuLi', 'changShiGuanZhi', 'suZhanSuJue', 'teQuanYuanZhu', 'linShiXieYue', 'teQuanTiaoJi']) {
        const skill = name === 'shiWuChuLi' ? skills.bnzz_bj_shiWuChuLi_full : skills['bnzz_bj_' + name];
        skill.logAudio = () => skill.audio;
        skillVoices.push({ skill, file: 'audio/skill/diYueZhe/' + name + '.mp3' });
    }
    skills.bnzz_bj_linShiXieYue_sleep.logAudio = skills.bnzz_bj_linShiXieYue.logAudio;
    for (const name of ['zhuiYiZhiGe', 'yiWangZhiGe', 'zhiYuZhiGe', 'kuTongZhiGe', 'lingYinShengHua', 'qiangYinGuanEr']) {
        const skill = skills['bnzz_bj_' + name];
        skill.logAudio = () => skill.audio;
        skillVoices.push({ skill, file: 'audio/skill/geJi/' + name + '.mp3' });
    }
    for (const name of ['jingHuaZhiRen', 'lunHuiZhiRen', 'zuiEDiDang', 'lianXieZhan', 'lingHunJiuShu', 'jieJieBiHu']) {
        const skill = skills['bnzz_bj_' + name];
        skill.logAudio = () => skill.audio;
        skillVoices.push({ skill, file: 'audio/skill/shengTingCaiJueGuan/' + name + '.mp3' });
    }
    for (const name of ['erChongLongYue', 'yingRen', 'duZhiZhouFa', 'juDuBaoFa', 'yanWuDan', 'huoLuanLunYue', 'longYueQiShan']) {
        const skill = skills['bnzz_bj_' + name];
        skill.logAudio = () => skill.audio;
        skillVoices.push({ skill, file: 'audio/skill/renShuShaoNv/' + name + '.mp3' });
    }
    for (const name of ['anHunMiYi', 'sheHunFuLing', 'liuXingChuanShe', 'anHunXianYue', 'suShe', 'ranXueZhiGong']) {
        const skill = skills['bnzz_bj_' + name];
        skill.logAudio = () => skill.audio;
        skillVoices.push({ skill, file: 'audio/skill/anHunSheShou/' + name + '.mp3' });
    }
    for (const name of ['naiLuoYinJi', 'yiHuaJianRen', 'mieJinZhiHun', 'suoMingYiZhan', 'nuYiBaoFa', 'hunShiJinMie']) {
        const skill = name === 'naiLuoYinJi' ? skills.bnzz_bj_naiLuoYinJi_anMie : skills['bnzz_bj_' + name];
        skill.logAudio = () => skill.audio;
        skillVoices.push({ skill, file: 'audio/skill/naiLuoTianShi/' + name + '.mp3' });
    }
    function setVoiceAudio(enabled) {
        for (const { skill, file } of skillVoices) {
            skill.audio = enabled ? 'ext:百年战争·变局/' + file : false;
        }
        skills.bnzz_bj_linShiXieYue_sleep.audio = skills.bnzz_bj_linShiXieYue.audio;
        skills.bnzz_bj_shenEnZhiJuSuo_end.audio = skills.bnzz_bj_shenEnZhiJuSuo.audio;
        skills.bnzz_bj_shengZuoZhiJu_heal.audio = skills.bnzz_bj_shengZuoZhiJu.audio;
    }
    return {
        name: '百年战争·变局', version: '0.1.0-dev', connect: true, editable: false,
        content: function () {}, help: {},
        config: {
            voiceAudio: {
                name: '角色语音', init: true,
                onclick(enabled) {
                    game.saveExtensionConfig('百年战争·变局', 'voiceAudio', enabled);
                    setVoiceAudio(enabled);
                }
            }
        },
        precontent() {
            setVoiceAudio(game.getExtensionConfig('百年战争·变局', 'voiceAudio') !== false);
            lib.skill.bnzz_bj_characterActionAudio = {
                audio: false, forced: true, popup: false, charlotte: true, firstDo: true,
                trigger: { player: voiceActions },
                filter(event, player, triggername) {
                    const folder = actionVoiceFolder(player);
                    return !!folder && actionsFor(folder).includes(triggername);
                },
                async content(event, trigger, player) {
                    const path = 'ext:百年战争·变局/audio/action/' + actionVoiceFolder(player) + '/' + event.triggername + '.mp3';
                    game.broadcastAll(function (audioPath, speaker) {
                        if (!lib.config.background_speak || game.getExtensionConfig('百年战争·变局', 'voiceAudio') === false) return;
                        game.playAudio({ path: audioPath, spatialPlayer: speaker, addVideo: false });
                    }, path, player);
                }
            };
            game.addGlobalSkill('bnzz_bj_characterActionAudio');
        },
        package: {
            character: { connect: true, character: characters, translate: characterTranslate },
            skill: { skill: skills, translate: translate },
            card: { card: cards, translate: cardTranslate, list: [] },
            intro: "百年战争系列第三篇，收录15名原创角色及其技能、专属牌与资源机制，展开星界势力变化下的新战局。",
            author: '北风/蒙牛', diskURL: '', forumURL: '', version: '0.1.0-dev'
        },
        files: { character: characterImages, card: [], skill: bnzzBjMarkFiles,
            audio: [...skillVoices.map(v => v.file), ...voiceFolders.flatMap(folder => actionsFor(folder).map(name => 'audio/action/' + folder + '/' + name + '.mp3'))] }
    };
});
