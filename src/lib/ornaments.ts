export type OrnamentCategory = 'classic' | 'quirky';
export type TreeTheme = 'pine' | 'frost' | 'fireplace';

export interface OrnamentDef {
  id: string;
  name: string;
  tag: string;
  blurb: string;
  category: OrnamentCategory;
  image: string;
}

export const ORNAMENTS: OrnamentDef[] = [
  // Quirky first! (High viral appeal)
  {
    id: 'sweetpotato',
    name: '流蜜烤红薯',
    tag: '冬日热乎',
    blurb: '冒着焦糖热气，冬天最实在的浪漫',
    category: 'quirky',
    image: '/assets/ornaments/sweetpotato.png',
  },
  {
    id: 'americano',
    name: '续命冰美式',
    tag: '清醒挂件',
    blurb: '零下五度也要加冰，早八人精神图腾',
    category: 'quirky',
    image: '/assets/ornaments/americano.png',
  },
  {
    id: 'haircharm',
    name: '防脱发御守',
    tag: '发量守护',
    blurb: '挂上这枚护身符，2027 秀发浓密如松针',
    category: 'quirky',
    image: '/assets/ornaments/haircharm.png',
  },
  {
    id: 'lazyfish',
    name: '围巾摸鱼鱼',
    tag: '带薪发呆',
    blurb: '一条淡定围着圣诞围巾的摸鱼鱼',
    category: 'quirky',
    image: '/assets/ornaments/lazyfish.png',
  },
  {
    id: 'koi',
    name: '圣诞锦鲤',
    tag: '稳稳上岸',
    blurb: '戴圣诞帽的锦鲤，绩点 offer 全拿捏',
    category: 'quirky',
    image: '/assets/ornaments/koi.png',
  },
  {
    id: 'milktea',
    name: '回血热奶茶',
    tag: '全糖去冰',
    blurb: '黑糖珍珠加厚奶盖，今天辛苦啦',
    category: 'quirky',
    image: '/assets/ornaments/milktea.png',
  },
  {
    id: 'yuanbao',
    name: '暴富小元宝',
    tag: '财源滚滚',
    blurb: '扎好红丝带，祝你新年钱包鼓鼓',
    category: 'quirky',
    image: '/assets/ornaments/yuanbao.png',
  },
  {
    id: 'sleepmoon',
    name: '早睡晚安符',
    tag: '告别熬夜',
    blurb: '今晚十二点前一定要乖乖睡觉呀',
    category: 'quirky',
    image: '/assets/ornaments/sleepmoon.png',
  },
  {
    id: 'catpaw',
    name: '猫爪暖手宝',
    tag: '软呼呼',
    blurb: '把毛茸茸的冬日温度揣进口袋里',
    category: 'quirky',
    image: '/assets/ornaments/catpaw.png',
  },
  // Classic Storybook Ornaments
  {
    id: 'bell',
    name: '丝绒铜铃铛',
    tag: '经典圣诞',
    blurb: '风一吹就响起平安夜的清脆铃声',
    category: 'classic',
    image: '/assets/ornaments/bell.png',
  },
  {
    id: 'santacat',
    name: '圣诞打盹橘',
    tag: '暖烘烘',
    blurb: '戴着小红帽蜷成一团的治愈小猫',
    category: 'classic',
    image: '/assets/ornaments/santacat.png',
  },
  {
    id: 'gingerbread',
    name: '微笑姜饼人',
    tag: '香甜烘焙',
    blurb: '刚出炉的肉桂香，笑眯眯守护你',
    category: 'classic',
    image: '/assets/ornaments/gingerbread.png',
  },
  {
    id: 'stocking',
    name: '针织圣诞袜',
    tag: '藏满惊喜',
    blurb: '里面偷偷塞了好多不好意思当面说的话',
    category: 'classic',
    image: '/assets/ornaments/stocking.png',
  },
  {
    id: 'giftbox',
    name: '松绿丝带盒',
    tag: '拆礼期待',
    blurb: '系着金色缎带，等你零点亲手拆封',
    category: 'classic',
    image: '/assets/ornaments/giftbox.png',
  },
  {
    id: 'hotcocoa',
    name: '棉花糖可可',
    tag: '壁炉标配',
    blurb: '捧一杯热可可，融化一整个冬天的疲惫',
    category: 'classic',
    image: '/assets/ornaments/hotcocoa.png',
  },
  {
    id: 'snowglobe',
    name: '迷你雪景球',
    tag: '小小童话',
    blurb: '摇一摇，把一整场初雪装进玻璃里',
    category: 'classic',
    image: '/assets/ornaments/snowglobe.png',
  },
  {
    id: 'candycane',
    name: '冬青拐杖糖',
    tag: '薄荷甜蜜',
    blurb: '红白条纹拐杖糖，甜度刚刚好',
    category: 'classic',
    image: '/assets/ornaments/candycane.png',
  },
  {
    id: 'goldstar',
    name: '古董大金星',
    tag: '闪闪发光',
    blurb: '愿你新的一年永远像星星一样耀眼',
    category: 'classic',
    image: '/assets/ornaments/goldstar.png',
  },
];

export const ORNAMENT_MAP: Record<string, OrnamentDef> = Object.fromEntries(
  ORNAMENTS.map((item) => [item.id, item])
);

export function getOrnament(id: string): OrnamentDef {
  return ORNAMENT_MAP[id] ?? ORNAMENTS[0];
}

export interface ThemeMeta {
  id: TreeTheme;
  name: string;
  subtitle: string;
  image: string;
  bgColor: string;
  accentColor: string;
  pageSize: number;
  isFireplace: boolean;
  /** Slots in percentage coordinates (x, y) over the 3:4 backdrop image */
  slots: Array<{ x: number; y: number; scale: number; delay: number }>;
}

/** 10 carefully staggered triangular pine-branch positions (3:4 tree frame, zero badge overlap) */
const TREE_SLOTS: Array<{ x: number; y: number; scale: number; delay: number }> = [
  { x: 50, y: 21.5, scale: 0.9, delay: 0.0 },
  { x: 38, y: 34.5, scale: 0.94, delay: 0.6 },
  { x: 62, y: 35.5, scale: 0.94, delay: 1.2 },
  { x: 29, y: 49.0, scale: 0.98, delay: 0.3 },
  { x: 50, y: 48.0, scale: 1.0, delay: 1.5 },
  { x: 71, y: 50.0, scale: 0.96, delay: 0.9 },
  { x: 23, y: 65.0, scale: 1.0, delay: 1.8 },
  { x: 41, y: 65.5, scale: 1.0, delay: 0.4 },
  { x: 59, y: 66.0, scale: 1.0, delay: 1.1 },
  { x: 77, y: 65.5, scale: 0.96, delay: 2.1 },
];

/** 5 staggered hook coordinates beneath the walnut mantel on wall-fireplace.jpg (zero horizontal overlap) */
const FIREPLACE_SLOTS: Array<{ x: number; y: number; scale: number; delay: number }> = [
  { x: 23.2, y: 40.5, scale: 0.96, delay: 0.0 },
  { x: 36.6, y: 44.2, scale: 0.96, delay: 0.7 },
  { x: 50.0, y: 40.5, scale: 0.98, delay: 1.4 },
  { x: 63.4, y: 44.2, scale: 0.96, delay: 0.4 },
  { x: 76.8, y: 40.5, scale: 0.96, delay: 1.1 },
];

export const THEMES: Record<TreeTheme, ThemeMeta> = {
  pine: {
    id: 'pine',
    name: '冬夜冷杉圣诞树',
    subtitle: '经典深绿雪松 · 暖金串灯',
    image: '/assets/tree-pine.jpg',
    bgColor: '#0d211a',
    accentColor: '#e2b055',
    pageSize: 10,
    isFireplace: false,
    slots: TREE_SLOTS,
  },
  frost: {
    id: 'frost',
    name: '霜雪星夜白松树',
    subtitle: '厚雪松枝 · 雾粉树裙星夜',
    image: '/assets/tree-frost.jpg',
    bgColor: '#111b2e',
    accentColor: '#f0d8a8',
    pageSize: 10,
    isFireplace: false,
    slots: TREE_SLOTS,
  },
  fireplace: {
    id: 'fireplace',
    name: '暖炉壁炉袜子墙',
    subtitle: '红砖壁炉 · 5 枚黄铜挂钩',
    image: '/assets/wall-fireplace.jpg',
    bgColor: '#1a1311',
    accentColor: '#e8823a',
    pageSize: 5,
    isFireplace: true,
    slots: FIREPLACE_SLOTS,
  },
};

export const HINT_PRESETS = [
  '和你吃过火锅的人',
  '微信置顶前十的某位',
  '经常偷偷看你朋友圈的人',
  '某个嘴硬心软的家伙',
  '今年被你治愈过一次的人',
  '和你一起吐槽过生活的人',
  '一直觉得你超厉害的朋友',
];

export const MELODY_OPTIONS = [
  { id: 'silent_night', name: '平安夜 Silent Night', mood: '温柔治愈' },
  { id: 'jingle_bells', name: '铃儿响叮当 Jingle Bells', mood: '欢快轻盈' },
  { id: 'we_wish', name: 'We Wish You a Merry Christmas', mood: '温暖祝福' },
  { id: 'deck_halls', name: 'Deck the Halls', mood: '复古圣诞' },
] as const;

export type MelodyId = (typeof MELODY_OPTIONS)[number]['id'];
