// Each two-line note travels with its own reply all the way through the wish.
const notes={
  zh:[
    ['想送你一场雪，\n怕你冷，就换成了满天星。','满天星里，\n有一颗是你亲手点亮的。'],
    ['我把夜空折了折，\n装进了你刚打开的礼盒。','夜空又多了一颗星，\n这下可折不回去了。'],
    ['今晚的星星有些偏心，\n它们都想落在你身边。','最先落在枝头的那颗，\n悄悄记下了你的心愿。'],
    ['宇宙那么大，\n能遇见你，真是一件浪漫的事。','从今往后，\n有颗星星认得你了。'],
    ['这一年，辛苦啦。\n今晚，换星星陪你一会儿。','安心歇一会儿吧，\n你的星星会替你守夜。'],
    ['愿你有前进的勇气，\n也有停下来欣赏雪的闲情。','等你再出发时，\n抬头就能看见自己的星光。'],
    ['愿你赶路时有星光，\n回家时有灯火。','你点亮的这颗星，\n也会记得你回家的路。'],
    ['如果最近有些累，\n就在这片星空下坐一会儿吧。','把心事留在枝头吧，\n今晚，做个好梦。'],
    ['礼盒太小，装不下整片星空。\n所以，一打开就洒了出来。','现在，这片星空里，\n又多了一个属于你的秘密。'],
    ['圣诞老人偷偷告诉我，\n你值得世间所有的美好。','你的愿望已经交给星星，\n它知道雪橇会经过哪里。'],
    ['愿你在寻常的日子里，\n也有拆礼物的心情。','这次轮到你，\n送给冬夜一颗星星了。'],
    ['有人偷偷拜托了星星，\n要让你今晚开心一点。','刚才那颗星眨了眨眼，\n好像在问，你笑了吗？'],
    ['愿你惦记的人，\n也刚好在想你。','愿这颗星，\n也照进那个人的窗子。'],
    ['如果你也在看这场雪，\n就当我们一起过了圣诞。','下次想起这个冬天，\n就来看看我们一起点亮的星。'],
    ['有些话藏在冬天里，\n等一场雪，替我说给你听。','那些还没说出口的话，\n星星都听见了。'],
    ['岁末将至，\n愿我们都有值得期待的明天。','新年的第一缕晨光里，\n也会有你今晚许下的愿。']
  ],
  en:[
    ['I almost sent you snow.\nStars seemed a little warmer.','Of all the stars up there,\nyou lit this one yourself.'],
    ['I folded up the night sky\nand tucked it into your gift.','One more star, and now\nit won’t fold back up again.'],
    ['The stars are playing favorites.\nThey all want to be near you.','One just landed on a branch\nto hear your wish.'],
    ['In a universe this big,\nhow lovely that we met.','Somewhere in all that sky,\na star knows you by heart.'],
    ['It’s been quite a year.\nLet the stars keep you company.','Rest a little. Your star\nwill take the night watch.'],
    ['May you find the courage to go\nand the time to stop for snow.','When you set out again,\nlook up for your own star.'],
    ['May stars light your way\nand a lamp welcome you home.','The star you lit tonight\nknows the way home, too.'],
    ['If you’re feeling tired,\ncome sit under the stars.','Leave your cares on a branch.\nSleep well tonight.'],
    ['The box was a little too small.\nAll the stars spilled out.','And now this sky holds\na little secret of your own.'],
    ['Santa let me in on a secret.\nYou deserve every good thing.','Your star knows exactly\nwhere the sleigh will pass.'],
    ['May even ordinary days feel\nlike unwrapping a present.','This time you gave winter\na star of its own.'],
    ['Someone asked the stars\nto make you smile tonight.','That little wink was a star\nasking if it worked.'],
    ['May the one you miss\nbe thinking of you, too.','May your star shine\nthrough their window, too.'],
    ['Watching the same snow fall?\nThen we’re together tonight.','Come back to the star we lit\nwhen you think of this winter.'],
    ['I saved a few words for winter.\nThe snow will tell you the rest.','Your star heard the words\nyou never said out loud.'],
    ['As the year comes to a close,\nhere’s to all we look forward to.','The first light of the new year\nwill carry your wish, too.']
  ]
};

const session={};
// A separate deck for the print preview never spends a greeting on the tree.
export function cardGreetings(lang,reply) {
  return notes[lang].map(pair=>pair[Number(reply)]);
}
export function drawGreeting(lang) {
  const deck=notes[lang],key='starlit.greetings.'+lang+'.v1';
  let seen=session[lang]||[];
  try {
    const saved=session[lang]??JSON.parse(localStorage.getItem(key));
    if(Array.isArray(saved)) seen=saved.filter(i=>Number.isInteger(i) && deck[i]);
  } catch { /* Keep rotating in memory when storage is blocked. */ }
  const all=deck.map((_,i)=>i);
  let choices=all.filter(i=>!seen.includes(i));
  if(!choices.length) {
    choices=all.filter(i=>i!==seen[seen.length-1]);
    seen=[];
  }
  const index=choices[Math.floor(Math.random()*choices.length)];
  seen.push(index);
  try {
    localStorage.setItem(key,JSON.stringify(seen));
    delete session[lang];
  } catch {session[lang]=seen;}
  return deck[index];
}
