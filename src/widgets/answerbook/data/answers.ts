import type { OracleWord } from '../types'

/** 经典原版与哲理禅意答案库 */
export const builtinAnswers: { text: string; category: 'classic' | 'zen' | 'healing' | 'rational' | 'humorous' }[] = [
  // 经典原版 (Classic)
  { text: '毫无疑问', category: 'classic' },
  { text: '答案就在你心中', category: 'classic' },
  { text: '静待时机', category: 'classic' },
  { text: '大胆尝试', category: 'classic' },
  { text: '不要犹豫，即刻出发', category: 'classic' },
  { text: '再给自己一点时间', category: 'classic' },
  { text: '结果会出乎你的意料', category: 'classic' },
  { text: '倾听长者的建议', category: 'classic' },
  { text: '专注于最重要的那一件事', category: 'classic' },
  { text: '放手也许是更好的选择', category: 'classic' },
  { text: '保持耐心，转机将至', category: 'classic' },
  { text: '去寻找更多可能性', category: 'classic' },
  { text: '遵循最初的直觉', category: 'classic' },
  { text: '保持现状即可', category: 'classic' },
  { text: '你已经知道该怎么做了', category: 'classic' },
  { text: '换个角度看世界', category: 'classic' },
  { text: '相信你的判断力', category: 'classic' },
  { text: '需要做出妥协', category: 'classic' },

  // 禅意哲理 (Zen)
  { text: '风起于青萍之末，顺其自然', category: 'zen' },
  { text: '万物皆有其时，不必急于求成', category: 'zen' },
  { text: '心如止水，自能映见明月', category: 'zen' },
  { text: '不忘初心，方得始终', category: 'zen' },
  { text: '物来则应，过去不留', category: 'zen' },
  { text: '行到水穷处，坐看云起时', category: 'zen' },
  { text: '山重水复，柳暗花明就在眼前', category: 'zen' },
  { text: '虚怀若谷，才能容纳海阔天空', category: 'zen' },
  { text: '流水不争先，争的是滔滔不绝', category: 'zen' },
  { text: '一念放下，万般自在', category: 'zen' },
  { text: '当下即是最好的安排', category: 'zen' },

  // 治愈温暖 (Healing)
  { text: '你比想象中更加坚韧', category: 'healing' },
  { text: '累了就先歇一歇，明天太阳依然升起', category: 'healing' },
  { text: '允许自己偶尔不完美', category: 'healing' },
  { text: '每一个微小的进步都值得被肯定', category: 'healing' },
  { text: '世界正悄悄爱着努力的你', category: 'healing' },
  { text: '温柔对待自己，也温柔对待岁月', category: 'healing' },
  { text: '所有的等待都在沉淀惊喜', category: 'healing' },
  { text: '去吹吹晚风，把烦恼留在昨天', category: 'healing' },
  { text: '不必迎合所有人，做真实的自己', category: 'healing' },

  // 理性建议 (Rational)
  { text: '先制定一份详细的计划', category: 'rational' },
  { text: '用数据说话，避免情绪化决策', category: 'rational' },
  { text: '设立清晰的止损点', category: 'rational' },
  { text: '小步快跑，快速验证你的想法', category: 'rational' },
  { text: '先完成，再完美', category: 'rational' },
  { text: '审视潜在的风险与收益比', category: 'rational' },
  { text: '向行业内有经验的人请教', category: 'rational' },
  { text: '分清轻重缓急，拒绝盲目内耗', category: 'rational' },

  // 幽默轻松 (Humorous)
  { text: '先吃顿好的，吃饱了再想', category: 'humorous' },
  { text: '抛硬币吧，抛出的瞬间你就懂了', category: 'humorous' },
  { text: '睡一觉起来，问题可能就不是问题了', category: 'humorous' },
  { text: '别问了，去喝杯奶茶吧', category: 'humorous' },
  { text: '遇事不决，量子力学', category: 'humorous' },
  { text: '如果今天不行，那就后天再说', category: 'humorous' },
]

/** 1x1 神谕单字灵感库 */
export const oracleWords: OracleWord[] = [
  { word: '吉', pinyin: 'jí', desc: '祥云瑞气 · 万事顺遂', tag: '上吉', color: '#f59e0b' },
  { word: '行', pinyin: 'xíng', desc: '即刻启程 · 莫负韶华', tag: '进取', color: '#10b981' },
  { word: '定', pinyin: 'dìng', desc: '气定神闲 · 稳扎稳打', tag: '笃定', color: '#3b82f6' },
  { word: '等', pinyin: 'děng', desc: '静候佳音 · 蓄势待发', tag: '静候', color: '#8b5cf6' },
  { word: '变', pinyin: 'biàn', desc: '破局革新 · 别开生面', tag: '转机', color: '#ec4899' },
  { word: '顺', pinyin: 'shùn', desc: '随遇而安 · 顺应天时', tag: '通达', color: '#14b8a6' },
  { word: '专', pinyin: 'zhuān', desc: '心无旁骛 · 聚沙成塔', tag: '专注', color: '#6366f1' },
  { word: '舍', pinyin: 'shě', desc: '有舍有得 · 去繁就简', tag: '释怀', color: '#f97316' },
  { word: '和', pinyin: 'hé', desc: '和光同尘 · 以和为贵', tag: '圆融', color: '#06b6d4' },
  { word: '诚', pinyin: 'chéng', desc: '真诚待人 · 精诚所至', tag: '本真', color: '#eab308' },
  { word: '明', pinyin: 'míng', desc: '心明眼亮 · 洞察秋毫', tag: '通透', color: '#38bdf8' },
  { word: '止', pinyin: 'zhǐ', desc: '知止不殆 · 适可而止', tag: '审慎', color: '#ef4444' },
]

/** 预设热门启发问题 */
export const presetQuestions: string[] = [
  '我该坚持现在的选择吗？',
  '今天适合开始一件新计划吗？',
  '我心中的愿望近期能实现吗？',
  '当下的困惑能迎刃而解吗？',
  '是否需要主动迈出第一步？',
  '要不要换一个全新的方向？',
]
