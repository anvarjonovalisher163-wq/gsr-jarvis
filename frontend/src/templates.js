import { Cake, Gift, Mountain, Package, Snowflake, Sparkles, Landmark, Cat, Soup } from 'lucide-react'

// Prompt presets for the studio. `prompt` is sent to the model; `fill` asks the user for a detail.
export const TEMPLATES = [
  { key: 'snowglobe', title: 'Qorli shar ichida', kind: 'image', grad: ['#9cc9ff', '#e9f3ff'], emoji: Snowflake,
    prompt: 'A cozy family scene inside a glass snow globe, soft falling snow, warm lights, cinematic, highly detailed' },
  { key: 'newyear', title: 'Yangi yil kartasi', kind: 'image', grad: ['#ff9a8b', '#ffe3c2'], emoji: Gift,
    prompt: 'Festive New Year greeting card, decorated fir tree, garlands, gifts, warm bokeh lights, cheerful mood' },
  { key: 'clay', title: 'Plastilin uslub', kind: 'image', grad: ['#ffd36e', '#fff1c7'], emoji: Cake,
    prompt: 'Cute claymation style character, soft studio lighting, pastel background, handmade plasticine texture' },
  { key: 'anime', title: 'Anime qahramon', kind: 'image', grad: ['#c3a6ff', '#efe6ff'], emoji: Sparkles,
    prompt: 'Anime style portrait of a young hero, vibrant colors, cherry blossoms, detailed eyes, studio quality' },
  { key: 'product', title: 'Mahsulot surati', kind: 'image', grad: ['#7fe0c0', '#e3fbf2'], emoji: Package,
    fill: 'Qanday mahsulot?',
    prompt: 'Professional e-commerce product photo on a clean gradient background, soft shadow, studio lighting:' },
  { key: 'samarkand', title: 'Samarqand kechasi', kind: 'image', grad: ['#3a4a9f', '#9fb2ff'], emoji: Landmark,
    prompt: 'Registan square in Samarkand at night, glowing blue tiles, starry sky, cinematic wide shot' },
  { key: 'cat', title: 'Mushuk tartibsizligi', kind: 'video', grad: ['#ffb37a', '#ffe9d6'], emoji: Cat,
    prompt: 'A fluffy cat knocks over a Christmas tree in a cozy living room, ornaments rolling, comedic, realistic' },
  { key: 'drone', title: 'Tog\'lar uzra parvoz', kind: 'video', grad: ['#6fb1ff', '#d7ebff'], emoji: Mountain,
    prompt: 'Cinematic drone flight over snowy Chimgan mountains at sunrise, smooth camera movement' },
  { key: 'plov', title: 'Osh damlanmoqda', kind: 'video', grad: ['#f2b14d', '#fff0d1'], emoji: Soup,
    prompt: 'Close-up of Uzbek plov cooking in a big kazan, steam rising, warm light, appetizing, slow motion' },
]
