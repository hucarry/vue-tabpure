export interface HotItem {
  id: string
  rank: number
  title: string
  score: string
  trend: 'up' | 'down' | 'new' | 'hot' | 'normal'
  desc?: string
  category?: string
  url?: string
}

export type SourceId = 'weibo' | 'zhihu' | 'baidu'

export interface SourceConfig {
  id: SourceId
  name: string
  color: string
  bgColor: string
  icon: string
}

export const sources: SourceConfig[] = [
  { id: 'weibo', name: '微博热搜', color: '#ff8200', bgColor: 'rgba(255, 130, 0, 0.12)', icon: '🔥' },
  { id: 'zhihu', name: '知乎热榜', color: '#0084ff', bgColor: 'rgba(0, 132, 255, 0.12)', icon: '💡' },
  { id: 'baidu', name: '百度热搜', color: '#2932e1', bgColor: 'rgba(41, 50, 225, 0.12)', icon: '🔍' },
]

export const defaultMockData: Record<SourceId, HotItem[]> = {
  weibo: [
    { id: 'wb-1', rank: 1, title: 'AI 搜索引擎迎来颠覆式升级', score: '489万', trend: 'hot', desc: '全新一代AI搜索引擎上线，完美支持复杂意图理解与超长上下文逻辑推理。', category: '科技', url: 'https://s.weibo.com/weibo?q=AI%20%E6%90%9C%E7%B4%A2%E5%BC%95%E6%93%8E' },
    { id: 'wb-2', rank: 2, title: '苹果推出全新超薄折叠屏设备', score: '352万', trend: 'up', desc: '新款折叠屏设备厚度仅为4.9毫米，搭载自研M5系列高性能低功耗芯片。', category: '数码', url: 'https://s.weibo.com/weibo?q=%E8%8B%B9%E6%9E%9C%E6%8A%98%E5%8F%A0%E5%B1%8F' },
    { id: 'wb-3', rank: 3, title: '高校开设电子竞技与虚拟主播专业', score: '287万', trend: 'new', desc: '多所知名高校增设电竞产业运营与虚拟偶像数字人策划等前沿交叉专业。', category: '教育', url: 'https://s.weibo.com/weibo?q=%E9%AB%98%E6%A0%A1%E7%94%B5%E5%AD%90%E7%AB%9E%E6%8A%80%E4%B8%9F%E4%B8%9A' },
    { id: 'wb-4', rank: 4, title: '国产单机大作销量突破2500万套', score: '241万', trend: 'hot', desc: '国产动作角色扮演游戏在全球市场掀起狂潮，好评率高达96%。', category: '游戏', url: 'https://s.weibo.com/weibo?q=%E5%9B%BD%E4%BA%A7%E5%8D%95%E6%9C%BA%E5%A4%A7%E4%BD%9C' },
    { id: 'wb-5', rank: 5, title: '全国多地迎来首场夏季强降雨', score: '198万', trend: 'normal', desc: '气象部门发布强对流天气黄色预警，提醒广大市民注意防范城市内涝。', category: '社会', url: 'https://s.weibo.com/weibo?q=%E5%A4%8F%E5%AD%A3%E5%BC%BA%E9%99%8D%E9%9B%A8' },
    { id: 'wb-6', rank: 6, title: '太空望远镜发现宜居带超级地球', score: '165万', trend: 'up', desc: '距地球约40光年外发现一颗拥有大气层和液态水存在可能性的系外行星。', category: '科普', url: 'https://s.weibo.com/weibo?q=%E5%A4%AA%E7%A9%BA%E6%9C%9B%E8%BF%9C%E9%95%9C%E8%B6%85%E7%BA%A7%E5%9C%B0%E7%90%83' },
    { id: 'wb-7', rank: 7, title: '某老牌浏览器宣布正式停更', score: '143万', trend: 'down', desc: '陪伴用户二十余载的一代经典浏览器由于市场份额萎缩决定停止服务维护。', category: '互联网', url: 'https://s.weibo.com/weibo?q=%E6%B5%8F%E8%A7%88%E5%99%A8%E5%81%9C%E6%9B%B4' },
    { id: 'wb-8', rank: 8, title: '端午假期多地景区门票售罄', score: '122万', trend: 'up', desc: '传统民俗文化旅游备受青睐，各大历史古镇、文博场馆预约人数爆满。', category: '旅游', url: 'https://s.weibo.com/weibo?q=%E7%AB%AF%E5%8D%88%E5%81%87%E6%9C%9F%E6%99%AF%E5%8C%BA' },
    { id: 'wb-9', rank: 9, title: '2026高考录取分数线陆续公布', score: '99万', trend: 'new', desc: '各省市教育考试院正式向社会公布普通高校招生各批次录取控制分数线。', category: '教育', url: 'https://s.weibo.com/weibo?q=%E9%AB%98%E8%80%83%E5%88%86%E6%95%B0%E7%BA%BF' },
    { id: 'wb-10', rank: 10, title: '新能源汽车市场渗透率突破50%', score: '85万', trend: 'normal', desc: '行业协会最新数据显示，国内新能源乘用车月度零售销量首次超越传统燃油车。', category: '汽车', url: 'https://s.weibo.com/weibo?q=%E6%96%B0%E8%83%BD%E6%BA%90%E6%B1%BD%E8%BD%A6' },
  ],
  zhihu: [
    { id: 'zh-1', rank: 1, title: '如何看待新型固态电池宣布量产，将带来哪些行业变革？', score: '6200万热度', trend: 'hot', desc: '该固态电池能量密度达500Wh/kg，充电10分钟续航可达800公里，将颠覆电车出行体验。', category: '科学', url: 'https://www.zhihu.com/search?type=content&q=%E5%9B%BA%E6%80%81%E7%94%B5%E6%B1%A0%E9%87%8F%E4%BA%A7' },
    { id: 'zh-2', rank: 2, title: 'AI 程序员已经可以独立接单，初级程序员未来出路在哪里？', score: '4500万热度', trend: 'up', desc: '随着多模态大模型的迭代，AI不仅能写代码，还能独立部署调试，探讨未来的开发模式变化。', category: '职业', url: 'https://www.zhihu.com/search?type=content&q=AI%20%E7%A8%8B%E5%BA%8F%E5%91%98' },
    { id: 'zh-3', rank: 3, title: '有哪些看似反直觉但其实非常科学的冷知识？', score: '3800万热度', trend: 'normal', desc: '知友们分享了一系列在日常生活、物理学、生物学中颠覆常识的趣味科学原理。', category: '科普', url: 'https://www.zhihu.com/search?type=content&q=%E5%8F%8D%E7%9B%B4%E8%A7%89%E5%86%B7%E7%9F%A5%E8%AF%86' },
    { id: 'zh-4', rank: 4, title: '如何评价国产首艘电磁弹射航母顺利完成首次海试？', score: '3100万热度', trend: 'hot', desc: '海试检验了电磁弹射系统、动力系统及雷达通信设备的综合协调与实战效能。', category: '军事', url: 'https://www.zhihu.com/search?type=content&q=%E7%94%B5%E7%A3%81%E5%BC%B9%E5%B0%84%E8%88%AA%E6%AF%8D' },
    { id: 'zh-5', rank: 5, title: '如果每天坚持跑步五公里，身体会发生哪些神奇的改变？', score: '2700万热度', trend: 'up', desc: '运动医学专家与健身达人为您详细剖析长期有氧运动对心肺、骨骼及情绪的积极反馈。', category: '运动', url: 'https://www.zhihu.com/search?type=content&q=%E6%AF%8F%E5%A4%A9%E8%B7%91%E6%AD%A5%E4%BA%94%E5%85%AC%E9%87%8C' },
    { id: 'zh-6', rank: 6, title: '有哪些写得非常惊艳的科幻小说开头？', score: '2100万热度', trend: 'normal', desc: '从经典的宏大叙事到细腻的情感描摹，推荐那些在第一句就瞬间抓住读者眼球的作品。', category: '文学', url: 'https://www.zhihu.com/search?type=content&q=%E7%A7%91%E5%B9%BB%E5%B0%8F%E8%AF%B4%E5%BC%80%E5%A4%B4' },
    { id: 'zh-7', rank: 7, title: '大学毕业后，选择一线城市还是回老家发展，你后悔了吗？', score: '1800万热度', trend: 'down', desc: '打工人的真实心路历程分享：大城市的奋斗拼搏与小城市的安逸惬意，究竟该如何取舍。', category: '职场', url: 'https://www.zhihu.com/search?type=content&q=%E4%B8%80%E7%BA%BF%E5%9F%8E%E5%B8%82%E8%BF%98%E6%98%AF%E5%9B%9E%E8%80%85%E5%AE%B6' },
    { id: 'zh-8', rank: 8, title: '人工智能真的能具备真正的人类情感吗？', score: '1500万热度', trend: 'new', desc: '探讨强人工智能在模拟神经网络与情感回路方面的情感计算局限性与哲学悖论。', category: '科技', url: 'https://www.zhihu.com/search?type=content&q=%E4%BA%BA%E5%B7%A5%E6%99%BA%E8%83%BD%E4%BA%BA%E7%B1%BB%E6%83%85%E6%84%9F' },
    { id: 'zh-9', rank: 9, title: '怎么规划人生中的第一次自由行出国旅游？', score: '1200万热度', trend: 'up', desc: '从护照签证、路线规划、机票酒店预订到防骗指南，保姆级的出境自由行规划手册。', category: '旅行', url: 'https://www.zhihu.com/search?type=content&q=%E8%87%AA%E7%94%B1%E8%A1%8C%E5%87%BA%E5%9B%BD%E6%97%85%E6%B8%B8' },
    { id: 'zh-10', rank: 10, title: '有哪些让你欲罢不能的高分经典纪录片？', score: '980万热度', trend: 'normal', desc: '涵盖自然地理、人文历史、美食探索等维度的顶级视听名作，假期充电必备。', category: '影视', url: 'https://www.zhihu.com/search?type=content&q=%E9%AB%98%E5%88%86%E7%BA%AA%E5%BD%95%E7%89%87' },
  ],
  baidu: [
    { id: 'bd-1', rank: 1, title: '高考首封录取通知书送达', score: '522万', trend: 'hot', desc: '本届高考首份录取通知书由邮政EMS专车送达考生手中，开启了新的人生旅程。', category: '教育', url: 'https://www.baidu.com/s?wd=%E9%AB%98%E8%80%83%E9%A6%96%E5%B0%81%E5%BD%95%E5%8F%96%E9%80%9A%E7%9F%A5%E4%B9%A6' },
    { id: 'bd-2', rank: 2, title: '梅雨季节多防霉防潮小妙招', score: '411万', trend: 'up', desc: '教你如何利用活性炭、苏打粉和除湿盒快速解决梅雨季节墙壁发霉和衣物潮湿问题。', category: '生活', url: 'https://www.baidu.com/s?wd=%E6%A2%85%E9%9B%A8%E5%B0%8F%E5%A6%99%E6%8B%9B' },
    { id: 'bd-3', rank: 3, title: '中国女排夺得分站赛冠军', score: '389万', trend: 'hot', desc: '女排姑娘们在激烈的五局鏖战中以3-2艰难战胜强敌，成功捧得本站赛事桂冠。', category: '体育', url: 'https://www.baidu.com/s?wd=%E4%B8%8D%E5%9B%BD%E5%A5%B3%E6%8E%92' },
    { id: 'bd-4', rank: 4, title: '全新智能生态OS正式发布', score: '335万', trend: 'new', desc: '该系统主打万物互联，支持手机、电视、平板、车机等多终端无缝协同运行。', category: '科技', url: 'https://www.baidu.com/s?wd=%E6%99%BA%E8%83%BD%E7%94%9F%E6%80%81OS' },
    { id: 'bd-5', rank: 5, title: '多地夜市经济火爆出圈', score: '298万', trend: 'normal', desc: '创意夜市结合非遗民俗展演与潮流文创，成为拉动夜间消费和文旅新增长点。', category: '社会', url: 'https://www.baidu.com/s?wd=%E5%A4%9C%E5%B8%82%E7%BB%8F%E6%B5%8E' },
    { id: 'bd-6', rank: 6, title: '国产商业大飞机商业航线增新', score: '265万', trend: 'up', desc: '国产C919大型客机开启第三条商业定期航线运营，标志着国产大飞机正加速步入常态化商业运营。', category: '交通', url: 'https://www.baidu.com/s?wd=%E5%9B%BD%E4%BA%A7%E5%95%86%E4%B8%9A%E5%A4%A7%E9%A3%9E%E6%9C%BA' },
    { id: 'bd-7', rank: 7, title: '端午节吃粽子的由来与禁忌', score: '211万', trend: 'normal', desc: '专家解读吃粽子的传统文化内涵，并提醒肠胃虚弱或有特定慢性病的人群应适量食用。', category: '科普', url: 'https://www.baidu.com/s?wd=%E5%90%83%E7%B2%BD%E5%AD%90%E7%A6%81%E5%BF%8C' },
    { id: 'bd-8', rank: 8, title: '大熊猫双胞胎迎来周岁生日', score: '180万', trend: 'up', desc: '动物园为大熊猫兄弟举办了隆重的周岁庆生派对，定制了美味的特制冰蛋糕。', category: '趣闻', url: 'https://www.baidu.com/s?wd=%E5%A4%A7%E7%86%8A%E7%8C%AB%E5%8F%8C%E8%83%9E%E8%83%8E' },
    { id: 'bd-9', rank: 9, title: '暑期兼职求职谨防避坑指南', score: '142万', trend: 'down', desc: '防范“套路贷”、“刷单诈骗”及高额培训费陷阱，保障学生群体的合法兼职权益。', category: '指南', url: 'https://www.baidu.com/s?wd=%E6%9A%91%E6%9C%9F%E5%85%BC%E8%81%8C%E9%81%BF%E5%9D%91' },
    { id: 'bd-10', rank: 10, title: '新能源超充站实现全省覆盖', score: '110万', trend: 'new', desc: '全省高速公路服务区全面实现超级充电桩建设全覆盖，实现充电10分钟，续航400公里。', category: '科技', url: 'https://www.baidu.com/s?wd=%E8%B6%85%E5%85%85%E7%AB%99%E8%A6%86%E7%9B%96' },
  ],
}
