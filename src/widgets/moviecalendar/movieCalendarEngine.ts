export interface MovieCalendarEntry {
  id: string
  title: string
  originalTitle?: string
  rating: number
  genres: string[]
  year: number
  region: string
  director: string
  quote: string
  synopsis: string
  sourceUrl: string
  accentColor: string
  secondaryColor: string
  posterUrl?: string
}

export interface MovieDateInfo {
  month: number
  day: number
  weekday: string
  dateKey: string
}

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export function getMovieDateInfo(date: Date = new Date()): MovieDateInfo {
  const month = date.getMonth() + 1
  const day = date.getDate()
  const weekday = WEEKDAYS[date.getDay()] ?? '周一'
  const dateKey = `${date.getFullYear()}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  return { month, day, weekday, dateKey }
}

/**
 * Generates a crisp, atmospheric offline SVG poster data URL for any movie entry
 * so cards and modals never show broken images even without network access.
 */
export function buildFallbackPosterSvg(movie: MovieCalendarEntry): string {
  const safeTitle = escapeXml(movie.originalTitle || movie.title)
  const safeSub = escapeXml(`${movie.year} · ${movie.director}`)
  const accent = movie.accentColor || '#22c55e'
  const secondary = movie.secondaryColor || '#0f172a'

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="400" height="600">
  <defs>
    <radialGradient id="g1" cx="55%" cy="48%" r="58%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.55"/>
      <stop offset="55%" stop-color="${secondary}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#070a0d" stop-opacity="1"/>
    </radialGradient>
    <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#05080b" stop-opacity="0.88"/>
      <stop offset="35%" stop-color="#05080b" stop-opacity="0.15"/>
      <stop offset="100%" stop-color="#05080b" stop-opacity="0.92"/>
    </linearGradient>
  </defs>
  <rect width="400" height="600" fill="#080c10"/>
  <rect width="400" height="600" fill="url(#g1)"/>
  <circle cx="205" cy="310" r="145" fill="none" stroke="${accent}" stroke-opacity="0.28" stroke-width="2"/>
  <circle cx="205" cy="310" r="118" fill="none" stroke="${accent}" stroke-opacity="0.16" stroke-width="1"/>
  <path d="M140,420 C120,330 155,215 235,195 C285,182 325,225 295,280 C272,322 225,318 215,360 C205,400 245,445 205,470 C175,488 150,458 140,420 Z" fill="${accent}" fill-opacity="0.22"/>
  <rect width="400" height="600" fill="url(#g2)"/>
  <text x="200" y="76" text-anchor="middle" fill="${accent}" fill-opacity="0.92" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="700" letter-spacing="5">${safeTitle}</text>
  <text x="200" y="555" text-anchor="middle" fill="#cbd5e1" fill-opacity="0.58" font-family="system-ui, -apple-system, sans-serif" font-size="13" letter-spacing="2">${safeSub}</text>
</svg>`

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

// Curated 31-day classic film library; index 16 (day 17) is 异形3.
export const MOVIE_CALENDAR_LIST: MovieCalendarEntry[] = [
  {
    id: 'shawshank-1994',
    title: '肖申克的救赎',
    originalTitle: 'THE SHAWSHANK REDEMPTION',
    rating: 9.7,
    genres: ['剧情', '犯罪'],
    year: 1994,
    region: '美国',
    director: '弗兰克·德拉邦特',
    quote: '希望是件好东西，也许是世间最好的东西，好东西永远不会消逝。',
    synopsis:
      '银行家安迪被冤枉杀害妻子及其情人而入狱。在肖申克监狱漫长的岁月中，他凭借智慧、韧性与对自由的信念，不仅改变了狱友瑞德的人生，也完成了一场跨越二十年的自我救赎。',
    sourceUrl: 'https://movie.douban.com/subject/1292052/',
    accentColor: '#f59e0b',
    secondaryColor: '#1e293b',
  },
  {
    id: 'farewell-my-concubine-1993',
    title: '霸王别姬',
    originalTitle: 'FAREWELL MY CONCUBINE',
    rating: 9.6,
    genres: ['剧情', '爱情', '同性'],
    year: 1993,
    region: '中国大陆 / 中国香港',
    director: '陈凯歌',
    quote: '说好了是一辈子，差一年，一个月，一天，一个时辰，都不算一辈子。',
    synopsis:
      '段小楼与程蝶衣是一对自幼相依为命的京剧师兄弟。在半个世纪的时代洪流中，程蝶衣人戏不分、执着艺术与师兄，最终在时代变迁与命运碰撞中走向悲壮的谢幕。',
    sourceUrl: 'https://movie.douban.com/subject/1291546/',
    accentColor: '#ef4444',
    secondaryColor: '#271212',
  },
  {
    id: 'spirited-away-2001',
    title: '千与千寻',
    originalTitle: 'SPIRITED AWAY',
    rating: 9.4,
    genres: ['剧情', '动画', '奇幻'],
    year: 2001,
    region: '日本',
    director: '宫崎骏',
    quote: '不管前方的路有多苦，只要走的方向正确，不管多么崎岖不平，都比站在原地更接近幸福。',
    synopsis:
      '十岁的少女千寻与父母误入神灵异世界，父母因贪吃变成猪，千寻在神秘少年白龙的帮助下进入汤屋工作，经历重重考验，最终找回名字并救出父母。',
    sourceUrl: 'https://movie.douban.com/subject/1291561/',
    accentColor: '#14b8a6',
    secondaryColor: '#1e1b4b',
  },
  {
    id: 'leon-1994',
    title: '这个杀手不太冷',
    originalTitle: 'LÉON',
    rating: 9.4,
    genres: ['剧情', '动作', '犯罪'],
    year: 1994,
    region: '法国 / 美国',
    director: '吕克·贝松',
    quote: '人生总是这么痛苦吗？还是只有小时候这样？——总是如此。',
    synopsis:
      '孤独的职业杀手莱昂意外收留了全家遭黑警灭门的小女孩玛蒂尔达。一盆万年青、一杯牛奶，让两个孤独的灵魂在纽约的暗夜里彼此照亮与守护。',
    sourceUrl: 'https://movie.douban.com/subject/1295644/',
    accentColor: '#eab308',
    secondaryColor: '#1c1917',
  },
  {
    id: 'forrest-gump-1994',
    title: '阿甘正传',
    originalTitle: 'FORREST GUMP',
    rating: 9.5,
    genres: ['剧情', '爱情'],
    year: 1994,
    region: '美国',
    director: '罗伯特·泽米吉斯',
    quote: '生活就像一盒巧克力，你永远不知道下一块是什么味道。',
    synopsis:
      '先天智商只有75的阿甘，凭借母亲的鼓励和纯粹善良的本心，在人生的跑道上不断奔跑，阴差阳错地见证并参与了美国战后数十年的历史瞬间。',
    sourceUrl: 'https://movie.douban.com/subject/1292720/',
    accentColor: '#38bdf8',
    secondaryColor: '#1e293b',
  },
  {
    id: 'inception-2010',
    title: '盗梦空间',
    originalTitle: 'INCEPTION',
    rating: 9.4,
    genres: ['剧情', '科幻', '悬疑'],
    year: 2010,
    region: '美国 / 英国',
    director: '克里斯托弗·诺兰',
    quote: '你必须敢于做更大的梦，亲爱的。',
    synopsis:
      '造梦师柯布擅长潜入他人潜意识窃取机密，这一次他接到一项逆向任务：在目标人物脑海深处植入一个想法。多层梦境嵌套与时间膨胀的冒险就此展开。',
    sourceUrl: 'https://movie.douban.com/subject/3541415/',
    accentColor: '#60a5fa',
    secondaryColor: '#0f172a',
  },
  {
    id: 'interstellar-2014',
    title: '星际穿越',
    originalTitle: 'INTERSTELLAR',
    rating: 9.4,
    genres: ['剧情', '科幻', '冒险'],
    year: 2014,
    region: '美国 / 英国',
    director: '克里斯托弗·诺兰',
    quote: '不要温和地走进那个良夜，怒斥吧，怒斥光明的消逝。',
    synopsis:
      '地球环境恶化之际，前宇航员库珀告别年幼的女儿墨菲，穿过土星附近的虫洞前往遥远星系寻找人类新家园。爱成为唯一可以超越时间与维度的力量。',
    sourceUrl: 'https://movie.douban.com/subject/1889243/',
    accentColor: '#f97316',
    secondaryColor: '#090d16',
  },
  {
    id: 'truman-show-1998',
    title: '楚门的世界',
    originalTitle: 'THE TRUMAN SHOW',
    rating: 9.4,
    genres: ['剧情', '科幻'],
    year: 1998,
    region: '美国',
    director: '彼得·威尔',
    quote: '假如再也碰不见你，祝你早安、午安、晚安。',
    synopsis:
      '楚门自出生起就生活在一档全天候直播的真人秀摄影棚中，身边所有人都是演员。当他逐渐察觉世界的破绽，他决定驶向大海尽头，推开那扇通往真实世界的门。',
    sourceUrl: 'https://movie.douban.com/subject/1292064/',
    accentColor: '#38bdf8',
    secondaryColor: '#172554',
  },
  {
    id: 'legend-of-1900-1998',
    title: '海上钢琴师',
    originalTitle: 'THE LEGEND OF 1900',
    rating: 9.3,
    genres: ['剧情', '音乐'],
    year: 1998,
    region: '意大利',
    director: '朱塞佩·托纳托雷',
    quote: '键盘有始有终，你知道那有八十八个键，它们不是无限的，你才是无限的。',
    synopsis:
      '被遗弃在豪华邮轮头等舱的婴儿“1900”终身未曾踏上陆地，却成为天赋异禀的钢琴大师。他在八十八个琴键上弹出整个世界，最终选择与弗吉尼亚号共存亡。',
    sourceUrl: 'https://movie.douban.com/subject/1292001/',
    accentColor: '#fbbf24',
    secondaryColor: '#1c1917',
  },
  {
    id: 'chorus-2004',
    title: '放牛班的春天',
    originalTitle: 'LES CHORISTES',
    rating: 9.3,
    genres: ['剧情', '音乐'],
    year: 2004,
    region: '法国 / 瑞士',
    director: '克里斯托夫·巴拉蒂',
    quote: '每一颗心都需要爱，需要温柔，需要宽容，需要理解。',
    synopsis:
      '怀才不遇的音乐老师马修来到“池塘之底”寄宿学校，用合唱与耐心感化了一群被视为问题少年的孩子，在严厉压抑的校园里种下音乐与希望的种子。',
    sourceUrl: 'https://movie.douban.com/subject/1291549/',
    accentColor: '#a3e635',
    secondaryColor: '#14261c',
  },
  {
    id: 'titanic-1997',
    title: '泰坦尼克号',
    originalTitle: 'TITANIC',
    rating: 9.5,
    genres: ['剧情', '爱情', '灾难'],
    year: 1997,
    region: '美国',
    director: '詹姆斯·卡梅隆',
    quote: '赢得那张船票是我这辈子做过的最棒的事，它让我遇见了你。',
    synopsis:
      '1912年豪华邮轮泰坦尼克号处女航上，穷画家杰克与贵族少女露丝冲破世俗偏见坠入爱河。当巨轮撞上冰山，他们必须在生死瞬间守望彼此。',
    sourceUrl: 'https://movie.douban.com/subject/1292722/',
    accentColor: '#0ea5e9',
    secondaryColor: '#0c192c',
  },
  {
    id: 'coco-2017',
    title: '寻梦环游记',
    originalTitle: 'COCO',
    rating: 9.1,
    genres: ['喜剧', '动画', '奇幻', '音乐'],
    year: 2017,
    region: '美国',
    director: '李·昂克里奇',
    quote: '真正的死亡是世界上再没有一个人记得你。',
    synopsis:
      '热爱音乐的墨西哥男孩米格在亡灵节误入绚烂奇幻的亡灵世界，在寻找曾曾祖父与音乐梦想的旅程中，揭开了家族尘封已久的记忆与羁绊。',
    sourceUrl: 'https://movie.douban.com/subject/20495023/',
    accentColor: '#f97316',
    secondaryColor: '#2e1065',
  },
  {
    id: 'love-letter-1995',
    title: '情书',
    originalTitle: 'LOVE LETTER',
    rating: 8.9,
    genres: ['剧情', '爱情'],
    year: 1995,
    region: '日本',
    director: '岩井俊二',
    quote: '你好吗？我很好。',
    synopsis:
      '渡边博子出于对亡夫藤井树的思念，寄出一封发往天国的信，却意外收到同名同姓女子的回信。一段尘封在中学图书馆借书卡背面的暗恋往事缓缓浮现。',
    sourceUrl: 'https://movie.douban.com/subject/1292220/',
    accentColor: '#93c5fd',
    secondaryColor: '#1e293b',
  },
  {
    id: 'chungking-express-1994',
    title: '重庆森林',
    originalTitle: 'CHUNGKING EXPRESS',
    rating: 8.8,
    genres: ['剧情', '爱情'],
    year: 1994,
    region: '中国香港',
    director: '王家卫',
    quote: '不知道从什么时候开始，在什么东西上面都有个日期，秋刀鱼会过期，肉罐头会过期，连保鲜纸都会过期。',
    synopsis:
      '两个失恋的香港警察，在重庆大厦与午夜快餐店之间，与神秘的金发女郎和古灵精怪的阿菲擦出微妙而短暂的情感火花，捕捉城市孤独与流动的浪漫。',
    sourceUrl: 'https://movie.douban.com/subject/1291999/',
    accentColor: '#facc15',
    secondaryColor: '#132a13',
  },
  {
    id: 'in-the-mood-for-love-2000',
    title: '花样年华',
    originalTitle: 'IN THE MOOD FOR LOVE',
    rating: 8.8,
    genres: ['剧情', '爱情'],
    year: 2000,
    region: '中国香港',
    director: '王家卫',
    quote: '如果我多一张船票，你会不会跟我一起走？',
    synopsis:
      '1962年的香港，报馆编辑周慕云与苏丽珍同时发现各自的配偶有染。两人在试探、克制与暧昧的巷弄灯光中互相慰藉，最终把秘密留在了吴哥窟的树洞里。',
    sourceUrl: 'https://movie.douban.com/subject/1291557/',
    accentColor: '#dc2626',
    secondaryColor: '#1f1209',
  },
  {
    id: 'the-matrix-1999',
    title: '黑客帝国',
    originalTitle: 'THE MATRIX',
    rating: 9.1,
    genres: ['动作', '科幻'],
    year: 1999,
    region: '美国',
    director: '莉莉·沃卓斯基 / 拉娜·沃卓斯基',
    quote: '记住，我提供的只有真相，别无其他。',
    synopsis:
      '白领程序员尼奥在墨菲斯的引导下吞下红色药丸，醒来后发现人类其实被机器圈养在虚拟矩阵之中。他必须唤醒潜能，成为改变人类命运的“救世主”。',
    sourceUrl: 'https://movie.douban.com/subject/1291843/',
    accentColor: '#22c55e',
    secondaryColor: '#052e16',
  },
  {
    id: 'alien-3-1992',
    title: '异形3',
    originalTitle: 'ALIEN³',
    rating: 7.3,
    genres: ['动作', '科幻', '恐怖'],
    year: 1992,
    region: '美国',
    director: '大卫·芬奇',
    quote: '因为每一颗种子，必将长出花朵，每次死亡，无论多么微不足道，总有一个新生命，一个新的开始。',
    synopsis:
      '经过长时间的飞行，蕾普莉（西格妮·韦弗 Sigourney Weaver 饰）搭乘的飞船并没有飞回地球！飞船返航途中发生意外，低温休眠舱在母船爆炸前脱离主船，掉进了一个黑暗、寒冷的星球。除了残存的主教外，只有蕾普莉一人生还。这里是地球的一个外星废弃矿井，现在成了一个管制危险犯人的监狱。蕾普莉在医生的救助下恢复了健康。随着蕾普莉的到来，这里的犯人开始一个一个被神秘杀害。当局以为是犯人内部的犯罪，然而蕾普莉隐隐知道没这么简单。当她找出主教的残体连接上电脑查看飞行记录后，证实了她的想法：异形来了。',
    sourceUrl: 'https://movie.douban.com/subject/1297478/',
    accentColor: '#4ade80',
    secondaryColor: '#0a140d',
  },
  {
    id: 'blade-runner-2049',
    title: '银翼杀手2049',
    originalTitle: 'BLADE RUNNER 2049',
    rating: 8.3,
    genres: ['剧情', '动作', '科幻'],
    year: 2017,
    region: '美国 / 英国',
    director: '丹尼斯·维伦纽瓦',
    quote: '为伟大的事业而死，是我们能做的最具人性的事。',
    synopsis:
      '2049年，新一代银翼杀手K在执行任务时发现了一个足以颠覆人类与复制人界限的惊天秘密，为了寻找真相，他踏上了寻找失踪已久的戴克之旅。',
    sourceUrl: 'https://movie.douban.com/subject/10512661/',
    accentColor: '#fb923c',
    secondaryColor: '#1e1b24',
  },
  {
    id: 'dark-knight-2008',
    title: '蝙蝠侠：黑暗骑士',
    originalTitle: 'THE DARK KNIGHT',
    rating: 9.2,
    genres: ['剧情', '动作', '科幻', '犯罪'],
    year: 2008,
    region: '美国 / 英国',
    director: '克里斯托弗·诺兰',
    quote: '要么作为英雄死去，要么活得足够久，眼睁睁看着自己变成恶棍。',
    synopsis:
      '哥谭市迎来前所未有的混乱制造者“小丑”，他不断挑战蝙蝠侠、戈登局长与检察官哈维·登特的道德底线，逼迫整座城市直面人性的黑暗面。',
    sourceUrl: 'https://movie.douban.com/subject/1851857/',
    accentColor: '#6366f1',
    secondaryColor: '#09090b',
  },
  {
    id: 'godfather-1972',
    title: '教父',
    originalTitle: 'THE GODFATHER',
    rating: 9.3,
    genres: ['剧情', '犯罪'],
    year: 1972,
    region: '美国',
    director: '弗朗西斯·福特·科波拉',
    quote: '我会给他一个无法拒绝的条件。',
    synopsis:
      '纽约黑手党柯里昂家族在老教父维托·柯里昂遇刺后陷入危机。原本远离家族生意的小儿子迈克尔被迫挺身而出，一步步成长为冷静果决的新一代教父。',
    sourceUrl: 'https://movie.douban.com/subject/1291841/',
    accentColor: '#d97706',
    secondaryColor: '#1a0f0a',
  },
  {
    id: 'pulp-fiction-1994',
    title: '低俗小说',
    originalTitle: 'PULP FICTION',
    rating: 8.9,
    genres: ['剧情', '喜剧', '犯罪'],
    year: 1994,
    region: '美国',
    director: '昆汀·塔伦蒂诺',
    quote: '只有在两个人能够舒服地保持沉默时，才算真正找到了特别的人。',
    synopsis:
      '黑帮杀手、拳击手、老大女人和抢劫犯的命运在环形叙事结构中交错碰撞，用充满黑色幽默的对白和荒诞巧合重构了现代犯罪电影的边界。',
    sourceUrl: 'https://movie.douban.com/subject/1291832/',
    accentColor: '#f43f5e',
    secondaryColor: '#1f1215',
  },
  {
    id: 'fight-club-1999',
    title: '搏击俱乐部',
    originalTitle: 'FIGHT CLUB',
    rating: 9.0,
    genres: ['剧情', '动作', '悬疑'],
    year: 1999,
    region: '美国 / 德国',
    director: '大卫·芬奇',
    quote: '你所拥有的东西，最终会反过来占有你。',
    synopsis:
      '深受失眠症困扰的白领杰克在飞机上结识了卖肥皂的泰勒·德顿，两人共同创立地下“搏击俱乐部”。随着组织失控扩张，一个隐藏在意识深处的真相逐渐揭开。',
    sourceUrl: 'https://movie.douban.com/subject/1292000/',
    accentColor: '#ec4899',
    secondaryColor: '#18181b',
  },
  {
    id: 'before-sunrise-1995',
    title: '爱在黎明破晓前',
    originalTitle: 'BEFORE SUNRISE',
    rating: 8.8,
    genres: ['剧情', '爱情'],
    year: 1995,
    region: '美国 / 奥地利',
    director: '理查德·林克莱特',
    quote: '如果世上真有魔法，那一定存在于理解彼此的尝试之中。',
    synopsis:
      '美国青年杰西在开往维也纳的火车上邂逅了法国女生席琳，两人在维也纳的街头彻夜漫步、畅谈人生与爱情，并约定半年后在同一站台重逢。',
    sourceUrl: 'https://movie.douban.com/subject/1296339/',
    accentColor: '#fb7185',
    secondaryColor: '#1e1b2e',
  },
  {
    id: 'let-the-bullets-fly-2010',
    title: '让子弹飞',
    originalTitle: 'LET THE BULLETS FLY',
    rating: 9.0,
    genres: ['剧情', '喜剧', '动作'],
    year: 2010,
    region: '中国大陆 / 中国香港',
    director: '姜文',
    quote: '让子弹飞一会儿。',
    synopsis:
      '北洋年间，悍匪张麻子劫持了买官赴任的马邦德，冒名顶替前往鹅城当县长，与当地恶霸黄四郎展开一场智勇交锋、酣畅淋漓的较量。',
    sourceUrl: 'https://movie.douban.com/subject/3742360/',
    accentColor: '#f59e0b',
    secondaryColor: '#1c140d',
  },
  {
    id: 'chinese-odyssey-1995',
    title: '大话西游之大圣娶亲',
    originalTitle: 'A CHINESE ODYSSEY',
    rating: 9.2,
    genres: ['喜剧', '爱情', '奇幻'],
    year: 1995,
    region: '中国香港 / 中国大陆',
    director: '刘镇伟',
    quote: '曾经有一份真诚的爱情放在我面前，我没有珍惜，等我失去的时候我才后悔莫及。',
    synopsis:
      '至尊宝为救白晶晶使用月光宝盒回到五百年前，却遇见紫霞仙子并拔出紫青宝剑。为了拯救所爱之人，他必须戴上金箍，在爱与宿命之间做出抉择。',
    sourceUrl: 'https://movie.douban.com/subject/1292213/',
    accentColor: '#f59e0b',
    secondaryColor: '#29170b',
  },
  {
    id: '3-idiots-2009',
    title: '三傻大闹宝莱坞',
    originalTitle: '3 IDIOTS',
    rating: 9.2,
    genres: ['剧情', '喜剧', '爱情'],
    year: 2009,
    region: '印度',
    director: '拉吉库马尔·希拉尼',
    quote: '追求卓越，成功就会在不经意间追上你。',
    synopsis:
      '兰彻、法尔汉和拉杜是帝国理工学院的室友。兰彻用特立独行的方式挑战死记硬背的教育体制，帮助两位好友找回真正的梦想与勇气。',
    sourceUrl: 'https://movie.douban.com/subject/3793023/',
    accentColor: '#22d3ee',
    secondaryColor: '#0f172a',
  },
  {
    id: 'zootopia-2016',
    title: '疯狂动物城',
    originalTitle: 'ZOOTOPIA',
    rating: 9.2,
    genres: ['喜剧', '动画', '冒险'],
    year: 2016,
    region: '美国',
    director: '拜伦·霍华德 / 瑞奇·摩尔',
    quote: '生活总会有点不顺意，我们都会犯错。但无论如何，试着让世界变得更好一点。',
    synopsis:
      '梦想成为警察的兔子朱迪来到现代化大都市动物城，被迫与狡猾的狐狸尼克联手调查一宗神秘的动物失踪案，揭开隐藏在偏见背后的阴谋。',
    sourceUrl: 'https://movie.douban.com/subject/25662329/',
    accentColor: '#34d399',
    secondaryColor: '#0f291e',
  },
  {
    id: 'lotr-return-2003',
    title: '指环王：王者无敌',
    originalTitle: 'THE RETURN OF THE KING',
    rating: 9.3,
    genres: ['剧情', '动作', '奇幻', '冒险'],
    year: 2003,
    region: '美国 / 新西兰',
    director: '彼得·杰克逊',
    quote: '我不能替你背负重担，但我可以背起你一起走。',
    synopsis:
      '魔戒远征队迎来终极之战。弗罗多与山姆在孤立无援中艰难逼近末日火山，阿拉贡则号召中土各族在帕兰诺平原背水一战，迎接黎明。',
    sourceUrl: 'https://movie.douban.com/subject/1291552/',
    accentColor: '#eab308',
    secondaryColor: '#1a160c',
  },
  {
    id: '2001-space-odyssey-1968',
    title: '2001太空漫游',
    originalTitle: '2001: A SPACE ODYSSEY',
    rating: 8.9,
    genres: ['科幻', '惊悚', '冒险'],
    year: 1968,
    region: '英国 / 美国',
    director: '斯坦利·库布里克',
    quote: '我的天啊，里面全是星星。',
    synopsis:
      '一块神秘的黑色石碑贯穿了人类从猿人进化到星际航行的漫长历史。宇航员鲍曼在前往木星的任务中面对失控的AI“HAL 9000”，最终跨越时空进入星孩的纪元。',
    sourceUrl: 'https://movie.douban.com/subject/1292226/',
    accentColor: '#60a5fa',
    secondaryColor: '#030712',
  },
  {
    id: 'to-live-1994',
    title: '活着',
    originalTitle: 'TO LIVE',
    rating: 9.3,
    genres: ['剧情', '历史', '家庭'],
    year: 1994,
    region: '中国大陆 / 中国香港',
    director: '张艺谋',
    quote: '小鸡长大了就变成了鹅，鹅长大了就变成了羊，羊长大了就变成了牛，牛以后就是共产主义了。',
    synopsis:
      '福贵从嗜赌成性的少爷跌落为普通百姓，历经内战、大跃进与时代动荡，在一次次失去亲人的苦难中，依然与家珍和外孙馒头坚韧地活着。',
    sourceUrl: 'https://movie.douban.com/subject/1292365/',
    accentColor: '#d97706',
    secondaryColor: '#1c1917',
  },
  {
    id: 'dead-poets-society-1989',
    title: '死亡诗社',
    originalTitle: 'DEAD POETS SOCIETY',
    rating: 9.1,
    genres: ['剧情'],
    year: 1989,
    region: '美国',
    director: '彼得·威尔',
    quote: '及时采撷你的时光，因为青春转瞬即逝。',
    synopsis:
      '威尔顿预备学院的新任文学老师基廷以反叛传统的方式点燃了学生们对诗歌与自由思考的热情，教会他们站在课桌上用全新的视角看待世界。',
    sourceUrl: 'https://movie.douban.com/subject/1291548/',
    accentColor: '#f59e0b',
    secondaryColor: '#1e293b',
  },
]

export function getMovieForDate(date: Date = new Date()): MovieCalendarEntry {
  const dayIndex = (date.getDate() - 1) % MOVIE_CALENDAR_LIST.length
  return MOVIE_CALENDAR_LIST[dayIndex] ?? MOVIE_CALENDAR_LIST[0]!
}

export function getRatingStars(rating: number): Array<'full' | 'half' | 'empty'> {
  const outOfFive = Math.max(0, Math.min(5, rating / 2))
  const stars: Array<'full' | 'half' | 'empty'> = []
  for (let i = 0; i < 5; i++) {
    if (outOfFive >= i + 0.75) stars.push('full')
    else if (outOfFive >= i + 0.25) stars.push('half')
    else stars.push('empty')
  }
  return stars
}
