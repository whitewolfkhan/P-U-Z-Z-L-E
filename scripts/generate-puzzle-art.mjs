import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const imageDirectory = path.resolve('public/images')
const puzzleDirectory = path.join(imageDirectory, 'puzzles')
const scenes = [
  { file: 'coastal-puzzle.png', kind: 'coast', sky: '#83d3ee', horizon: '#7ab8a2', ground: '#56a578', water: '#35b5c5', accent: '#f6c65b', roof: '#d66c61' },
  { file: 'art-02.jpg', kind: 'sakura', sky: '#f5bfd4', horizon: '#8faec1', ground: '#5d9c86', water: '#63c4d2', accent: '#ee8fac', roof: '#bf6684' },
  { file: 'art-03.jpg', kind: 'forest', sky: '#a8d7ba', horizon: '#698c72', ground: '#3e805d', water: '#5aa79c', accent: '#e5c968', roof: '#9a624b' },
  { file: 'art-04.jpg', kind: 'alpine', sky: '#b7ddf0', horizon: '#8eaec2', ground: '#738e83', water: '#94d3dc', accent: '#ee9f68', roof: '#ae5c5e' },
  { file: 'art-05.jpg', kind: 'future-city', sky: '#c4b8fa', horizon: '#726fb4', ground: '#636b9e', water: '#47c7d0', accent: '#ff8cb0', roof: '#7866c7' },
  { file: 'art-06.jpg', kind: 'canal', sky: '#ffc99b', horizon: '#b97876', ground: '#826b7c', water: '#409cba', accent: '#ffdc72', roof: '#c66a61' },
  { file: 'art-07.jpg', kind: 'moon-garden', sky: '#363d76', horizon: '#576ca0', ground: '#526b73', water: '#548ba7', accent: '#d8b8ff', roof: '#8797cb' },
  { file: 'art-08.jpg', kind: 'castle', sky: '#a6c8ed', horizon: '#8497b2', ground: '#68836e', water: '#62a9bd', accent: '#f4d275', roof: '#855d78' },
  { file: 'art-09.jpg', kind: 'sunflower-road', sky: '#ffdf91', horizon: '#b8c17c', ground: '#6e9f4f', water: '#6ebbb8', accent: '#ed8b48', roof: '#c26452' },
  { file: 'art-10.jpg', kind: 'whale-bay', sky: '#8fe0dc', horizon: '#5db9bc', ground: '#52a88f', water: '#168db8', accent: '#ffdc8c', roof: '#4d8c91' },
  { file: 'art-11.jpg', kind: 'shrine-train', sky: '#acd9ca', horizon: '#768f72', ground: '#567b5e', water: '#609f9d', accent: '#d85c54', roof: '#8e5847' },
  { file: 'art-12.jpg', kind: 'desert-oasis', sky: '#ffd49a', horizon: '#d99c67', ground: '#ca9252', water: '#55b9b3', accent: '#67a976', roof: '#ad5f48' },
  { file: 'art-13.jpg', kind: 'dragon-school', sky: '#b4cdf0', horizon: '#8296bd', ground: '#64845f', water: '#6bb5c0', accent: '#e87b64', roof: '#765d91' },
  { file: 'art-14.jpg', kind: 'lantern-city', sky: '#303c77', horizon: '#68528d', ground: '#4d626e', water: '#315f91', accent: '#ffd36e', roof: '#df6674' },
  { file: 'art-15.jpg', kind: 'rocket-valley', sky: '#344982', horizon: '#637cb4', ground: '#5c8b80', water: '#5795b8', accent: '#ff9b72', roof: '#9063aa' },
  { file: 'art-16.jpg', kind: 'spring-town', sky: '#abe2df', horizon: '#9ac48c', ground: '#72aa68', water: '#68bdc3', accent: '#f296ac', roof: '#df746e' },
  { file: 'art-17.jpg', kind: 'flower-kingdom', sky: '#f6c6d9', horizon: '#98b97a', ground: '#68a263', water: '#70c1bd', accent: '#ee8bb3', roof: '#a568a1' },
  { file: 'art-18.jpg', kind: 'sky-airport', sky: '#96d4f1', horizon: '#92b8ce', ground: '#71a879', water: '#75c8d1', accent: '#ffc86b', roof: '#6683bd' },
  { file: 'art-19.jpg', kind: 'autumn-train', sky: '#f1bb91', horizon: '#a8786e', ground: '#8e8457', water: '#6caab0', accent: '#d96542', roof: '#73505a' },
  { file: 'art-20.jpg', kind: 'underwater-city', sky: '#378dab', horizon: '#347c9a', ground: '#287f82', water: '#36aabe', accent: '#f3a5bd', roof: '#54b7c0' },
  { file: 'art-21.png', kind: 'floating-market', sky: '#d1a9c5', horizon: '#806b91', ground: '#557d80', water: '#3a9eb0', accent: '#ffc966', roof: '#e27869' },
  { file: 'art-22.png', kind: 'aurora-observatory', sky: '#263d77', horizon: '#7086aa', ground: '#677f82', water: '#578eaa', accent: '#92e0c3', roof: '#d8c6a2' },
  { file: 'art-23.png', kind: 'cliffside-library', sky: '#a6cfdf', horizon: '#8aabb4', ground: '#6e8f7a', water: '#5ca8b0', accent: '#f0ce84', roof: '#9d685d' },
  { file: 'art-24.png', kind: 'coral-research', sky: '#7fd4d8', horizon: '#459eaa', ground: '#318b85', water: '#168db2', accent: '#ffb56e', roof: '#f18b91' },
  { file: 'art-25.png', kind: 'windmill-harvest', sky: '#f8d78e', horizon: '#a9b477', ground: '#7fa05c', water: '#77b9b3', accent: '#dc784d', roof: '#985c48' },
  { file: 'art-26.png', kind: 'sky-academy', sky: '#9bcdf0', horizon: '#819dd0', ground: '#64a784', water: '#68bfc9', accent: '#f2d074', roof: '#8368a8' },
]

function house(x, y, scale, wall, roof) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" stroke="#674f58" stroke-width="8" stroke-linejoin="round">
    <path d="M0 72 120 0 240 72Z" fill="${roof}"/><rect x="22" y="70" width="196" height="145" rx="8" fill="${wall}"/>
    <rect x="43" y="95" width="47" height="51" fill="#a8e1e1"/><rect x="151" y="95" width="47" height="51" fill="#a8e1e1"/>
    <path d="M66 95v51m-23-26h47m84-25v51m-23-26h47" stroke="#fff1d2" stroke-width="5"/>
    <path d="M102 215v-76q18-20 36 0v76" fill="#94606a"/><circle cx="128" cy="180" r="4" fill="#ffe59b" stroke="none"/>
  </g>`
}

function tree(x, y, scale, leaf) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M-23 0 0-205 28 0Z" fill="#75513f"/><path d="M-8-112-74-171m93 54 72-77" stroke="#75513f" stroke-width="22" stroke-linecap="round"/>
    <circle cx="-57" cy="-205" r="67" fill="${leaf}"/><circle cx="23" cy="-238" r="78" fill="${leaf}"/><circle cx="93" cy="-190" r="65" fill="${leaf}"/><circle cx="20" cy="-165" r="76" fill="${leaf}"/>
  </g>`
}

function chibi(x, y, scale, hair, coat) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" stroke="#42364b" stroke-width="5" stroke-linejoin="round">
    <path d="M-22-43-30 0m44-43 12 43" fill="none" stroke-linecap="round"/>
    <path d="M-34-91Q0-105 34-91L30-39Q0-26-30-39Z" fill="${coat}"/>
    <circle cy="-126" r="39" fill="#ffdbc2"/><path d="M-39-135Q-48-181-5-183 37-184 43-145L31-147Q8-166-3-151-21-137-39-135Z" fill="${hair}"/>
    <ellipse cx="-14" cy="-127" rx="5" ry="8" fill="#453547" stroke="none"/><ellipse cx="14" cy="-127" rx="5" ry="8" fill="#453547" stroke="none"/>
    <path d="M-8-108q8 8 16 0" fill="none" stroke="#c96d6c" stroke-width="4"/><circle cx="-24" cy="-112" r="5" fill="#f49a9c" stroke="none"/><circle cx="24" cy="-112" r="5" fill="#f49a9c" stroke="none"/>
  </g>`
}

function buildings(kind, p) {
  const night = ['future-city', 'moon-garden', 'lantern-city', 'rocket-valley'].includes(kind)
  const blocks = Array.from({ length: 9 }, (_, i) => {
    const x = 70 + i * 171
    const height = 145 + ((i * 73) % 165)
    const width = 115 + ((i * 29) % 45)
    const y = 665 - height
    const windows = Array.from({ length: 8 }, (_, j) => {
      const wx = x + 20 + (j % 3) * 31
      const wy = y + 22 + Math.floor(j / 3) * 40
      return `<rect x="${wx}" y="${wy}" width="12" height="18" rx="3" fill="${night ? '#ffe49a' : '#c5ebdf'}" opacity=".92"/>`
    }).join('')
    return `<g><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="7" fill="${i % 2 ? p.roof : p.wall}"/>${windows}</g>`
  }).join('')
  return `<g>${blocks}<path d="M0 665h1536" stroke="${p.accent}" stroke-width="12" opacity=".75"/></g>`
}

function hero(scene, p) {
  const shop = house(1020, 435, 1.15, p.wall, p.roof)
  const oak = tree(300, 760, 1.05, p.leaf)
  const traveler = chibi(650, 800, 1.1, '#46344e', p.accent)
  switch (scene.kind) {
    case 'coast':
      return `${tree(250,760,1,p.leaf)}${shop}<path d="M560 646q150-120 305 0" fill="none" stroke="#fff4d0" stroke-width="18"/><path d="M780 600v85h118q-25-60-118-85Z" fill="#f6eee1" stroke="#785c59" stroke-width="8"/><path d="M780 604v-78" stroke="#785c59" stroke-width="8"/>${traveler}${chibi(760,805,.94,'#5180a7','#f397a4')}`
    case 'sakura':
      return `<path d="M420 650V410h370v240M420 490h370" fill="none" stroke="#b94e70" stroke-width="36"/><path d="M385 410q220-115 440 0" fill="none" stroke="#d06c89" stroke-width="26"/><g fill="#ffd7e5">${Array.from({length:20},(_,i)=>`<circle cx="${430+(i*79)%380}" cy="${345+(i*43)%110}" r="${18+(i%3)*5}"/>`).join('')}</g>${house(1010,470,1,p.wall,p.roof)}${chibi(570,815,1,'#56334d','#f28da5')}${chibi(690,815,.9,'#80604d','#78c8d1')}`
    case 'forest':
      return `${tree(520,790,1.8,p.leaf)}<g transform="translate(480 500)">${house(0,0,.72,p.wall,p.roof)}</g><path d="M370 515q150-40 300 0" fill="none" stroke="#e9cb7b" stroke-width="18"/>${traveler}`
    case 'alpine':
      return `<path d="m60 710 265-460 250 460m300 0 240-430 280 430" fill="#edf8f7" stroke="#a9c8d3" stroke-width="18"/><path d="m250 420 75-170 90 170-90-70Z" fill="#fff"/><path d="m790 420 65-140 90 140-75-63Z" fill="#fff"/>${house(935,485,1.45,p.wall,p.roof)}<path d="M170 485q200 120 410 0" fill="none" stroke="${p.accent}" stroke-width="14"/>`
    case 'future-city':
      return `${buildings(scene.kind,p)}<path d="M320 480q150-110 300 0t300 0" fill="none" stroke="#75f4e3" stroke-width="12"/><ellipse cx="770" cy="533" rx="90" ry="22" fill="#fd9fca"/><path d="M680 532v-33h150v33" fill="#ffb5d3"/>${chibi(1010,650,.78,'#543b81','#66e4de')}`
    case 'canal':
      return `${buildings('town',p)}<path d="M0 680q270-55 510 0t520 0 506 0v344H0Z" fill="${p.water}"/><path d="M540 750h380l-60 80H610Z" fill="#f2d7ac" stroke="#725560" stroke-width="10"/><path d="M730 750v-110" stroke="#fff0d3" stroke-width="10"/><path d="M730 650 850 750H730Z" fill="#fff1d6"/>`
    case 'moon-garden':
      return `<circle cx="1120" cy="240" r="150" fill="#ffeac1"/><g fill="${p.roof}"><circle cx="300" cy="575" r="120"/><circle cx="620" cy="590" r="95"/><circle cx="900" cy="560" r="130"/></g><g fill="#d9f4df" stroke="#fff1d3" stroke-width="12"><circle cx="300" cy="575" r="72"/><circle cx="620" cy="590" r="58"/><circle cx="900" cy="560" r="80"/></g><path d="M0 720q250-90 510 0t520 0 506 0v304H0Z" fill="${p.ground}"/>`
    case 'castle':
      return `<path d="M340 695V430h145V340h115v90h180v-90h115v90h145v265Z" fill="${p.wall}" stroke="#715567" stroke-width="14"/><path d="M315 435v-120h70v120m515 0V315h70v120m-360 0V255h80v180" fill="${p.roof}" stroke="#715567" stroke-width="12"/><path d="M677 695v-130q55-100 110 0v130" fill="#72526c"/><g fill="#ffe49a"><rect x="397" y="495" width="22" height="52"/><rect x="785" y="495" width="22" height="52"/></g>`
    case 'sunflower-road':
      return `<path d="M0 600h1536v424H0Z" fill="#81a94f"/>${Array.from({length:16},(_,i)=>`<g transform="translate(${65+i*96} ${510+(i%3)*60})"><path d="M0 0v220" stroke="#4f8752" stroke-width="12"/><circle r="38" fill="#7d513b"/>${Array.from({length:8},(_,j)=>`<ellipse transform="rotate(${j*45})" cy="-54" rx="16" ry="34" fill="#ffd34e"/>`).join('')}</g>`).join('')}<g transform="translate(660 710)"><rect width="300" height="115" rx="35" fill="#f3f0e2" stroke="#7b5d54" stroke-width="12"/><path d="M190 0h80l30 52H190Z" fill="#8bd3df"/><circle cx="65" cy="118" r="28" fill="#454957"/><circle cx="245" cy="118" r="28" fill="#454957"/></g>`
    case 'whale-bay':
      return `<path d="M0 560q300-100 600 0t600 0 336 0v464H0Z" fill="${p.water}"/><path d="M430 610q60-130 200-100 95 20 154 92-105 10-168 77-90 37-186-5l-64 39 22-83Z" fill="#538dc0" stroke="#e5f7f1" stroke-width="13"/><circle cx="694" cy="574" r="8" fill="#183d62"/><path d="M865 620q35-75 72 0" fill="none" stroke="#fff" stroke-width="12"/><path d="M1200 260q120-180 240 0" fill="none" stroke="#fff4da" stroke-width="24"/><path d="M1320 290v355" stroke="#765945" stroke-width="25"/>${tree(180,760,.68,p.leaf)}`
    case 'shrine-train':
      return `<path d="M345 650V455h350v195m-390-195q205-130 430 0m-390 72h350" fill="none" stroke="#c84f4a" stroke-width="30"/><g transform="translate(730 645)"><rect width="455" height="135" rx="35" fill="#e75e54" stroke="#714b4f" stroke-width="12"/><rect x="280" y="-70" width="150" height="85" rx="22" fill="#f2cc75" stroke="#714b4f" stroke-width="12"/><path d="M45 32h95m50 0h95" stroke="#c9eef0" stroke-width="30"/><circle cx="100" cy="140" r="34" fill="#493f4a"/><circle cx="350" cy="140" r="34" fill="#493f4a"/></g>${tree(180,770,.85,p.leaf)}${chibi(580,820,.9,'#513a4e','#f2c56a')}${chibi(680,820,.82,'#a04f56','#82cbd1')}`
    case 'desert-oasis':
      return `<path d="M0 660q260-260 530 0t500 0 506 0v364H0Z" fill="#e7ad68"/><path d="M80 720q250-190 465 0t500 0 491 0v304H80Z" fill="#d18d52"/><ellipse cx="830" cy="700" rx="260" ry="75" fill="${p.water}"/><path d="M280 625V380m0 65q-100-100-170-15m170 15q80-140 180-65m-180 65q80-70 160 25" fill="none" stroke="#6b8c54" stroke-width="25"/><path d="m1010 610 160-180 160 180Z" fill="#c47b4d"/><path d="m1170 430 40-45 38 45" fill="#f6d69d"/>`
    case 'dragon-school':
      return `<path d="M440 680V485h650V680Z" fill="${p.wall}" stroke="#66567b" stroke-width="14"/><path d="M400 490 770 280l375 210Z" fill="${p.roof}" stroke="#66567b" stroke-width="14"/><path d="M545 485V360h115v125m225 0V360h115v125" fill="#b9dbe5" stroke="#66567b" stroke-width="12"/><path d="M695 680v-130q75-110 150 0v130" fill="#765879"/><path d="M1100 390q100-110 185-30l-60 20 42 45-84-5-40 58-15-64-75-24Z" fill="#e77a61"/><path d="M1200 390q55-50 95-30" fill="none" stroke="#e77a61" stroke-width="20"/>${chibi(310,820,.92,'#563957','#f07f71')}${chibi(420,820,.82,'#a35b4e','#6c8bd0')}`
    case 'lantern-city':
      return `${buildings(scene.kind,p)}<path d="M0 665q260 45 510 0t520 0 506 0v359H0Z" fill="${p.water}"/><g fill="#ffd46e" stroke="#fff2b0" stroke-width="5">${[250,520,790,1060,1330].map((x,i)=>`<path d="M${x} 405q-56 49 0 98 56-49 0-98Zm0 98v30M${x-12} 425h24"/>`).join('')}</g><path d="M170 700q170-110 340 0m440 0q170-110 340 0" fill="none" stroke="#ffd46e" stroke-width="8"/>`
    case 'rocket-valley':
      return `<path d="M0 690q230-190 470 0t480 0 586 0v334H0Z" fill="${p.ground}"/><g transform="translate(730 430)"><path d="M0 250Q0 45 130-80q130 125 130 330l-65 65H65Z" fill="#f5eee0" stroke="#695873" stroke-width="12"/><circle cx="130" cy="115" r="45" fill="#76d4dc" stroke="#695873" stroke-width="12"/><path d="m65 265-85 95 95-20m120-75 85 95-95-20" fill="#f28a69" stroke="#695873" stroke-width="12"/><path d="M85 355q45 110 90 0" fill="#ffb95e"/></g><circle cx="350" cy="230" r="68" fill="#ffd989"/><path d="M0 635h1536" stroke="#d1efbc" stroke-width="10"/>`
    case 'spring-town':
      return `${house(240,470,1,p.wall,p.roof)}${house(665,420,1.25,'#f1bfd0','#916ca4')}${house(1120,485,.9,'#f5d992','#6388a8')}${Array.from({length:22},(_,i)=>`<circle cx="${50+i*69}" cy="${690+(i%4)*40}" r="${13+(i%3)*5}" fill="${i%2?p.accent:'#fff0af'}"/>`).join('')}${chibi(520,825,.92,'#603a51','#71c8d0')}${chibi(650,825,.86,'#ab6156','#f08ca4')}`
    case 'flower-kingdom':
      return `<path d="M280 710V420m0 0q-160-155 0-195 150 44 0 195Zm250 210V350m0 0q-140-150 0-205 150 50 0 205Zm730 155V440m0 0q-130-130 0-185 140 45 0 185Z" fill="#5b995f" stroke="#47784e" stroke-width="18"/><g fill="${p.accent}" stroke="#fff0d6" stroke-width="8"><circle cx="280" cy="385" r="48"/><circle cx="530" cy="310" r="55"/><circle cx="1260" cy="410" r="43"/></g><g fill="#ffe16f"><circle cx="280" cy="385" r="17"/><circle cx="530" cy="310" r="19"/><circle cx="1260" cy="410" r="16"/></g><path d="M510 715V600q170-140 340 0v115Z" fill="${p.roof}"/>`
    case 'sky-airport':
      return `<path d="M120 640q-50-65 35-90 35-110 155-50 82-80 155 10 92 20 50 130Z" fill="#f8f6e8"/><path d="M875 490q-45-70 35-95 35-120 155-60 88-70 150 5 100 35 45 150Z" fill="#f8f6e8"/><g transform="translate(500 430)"><path d="M0 100q210-160 450 0-220 85-450 0Z" fill="#a36c91"/><path d="M160 75v-75q70-60 140 0v75" fill="#f1ca76"/><path d="M60 100q-60 100-20 160 60-60 70-140m210-20q100 80 75 160-75-45-90-130" fill="#629e86"/></g><path d="M0 745q300-120 650 0t886 0v279H0Z" fill="${p.ground}"/>`
    case 'autumn-train':
      return `<path d="M0 650 240 390 470 650 700 355 940 650 1200 385 1536 670v354H0Z" fill="${p.horizon}"/><g transform="translate(420 645)"><rect width="675" height="150" rx="35" fill="#b95042" stroke="#564651" stroke-width="13"/><rect x="450" y="-72" width="170" height="88" rx="25" fill="#e5b05c" stroke="#564651" stroke-width="12"/><path d="M55 35h110m60 0h110m60 0h80" stroke="#bde3e5" stroke-width="28"/><circle cx="130" cy="150" r="40" fill="#3c3b46"/><circle cx="525" cy="150" r="40" fill="#3c3b46"/><path d="M-70 168h840" stroke="#544853" stroke-width="12"/></g>${Array.from({length:18},(_,i)=>`<path d="M${50+i*87} ${330+(i%5)*54}q35-60 70 0-35 60-70 0" fill="${i%2?'#df7248':'#f1b85c'}"/>`).join('')}`
    case 'underwater-city':
      return `<path d="M0 260q220-100 450 0t450 0 636 0v764H0Z" fill="#2388a1"/><g fill="#bce9e4" fill-opacity=".72" stroke="#e5f4dd" stroke-width="13">${[270,620,970,1270].map((x,i)=>`<path d="M${x-110} 730V${520-i%2*70}a110 110 0 0 1 220 0v210Z"/>`).join('')}</g><path d="M0 820q240-100 480 0t480 0 576 0v204H0Z" fill="#f17e8e"/><g fill="#ffd27b">${Array.from({length:18},(_,i)=>`<circle cx="${40+i*87}" cy="${250+(i*47)%390}" r="${8+i%3*3}"/>`).join('')}</g><path d="M120 650q45-65 90 0m1050-110q45-65 90 0" fill="none" stroke="#fff" stroke-width="10"/>`
    case 'floating-market':
      return `<path d="M0 575q260-75 520 0t520 0 496 0v449H0Z" fill="${p.water}"/>${[150,440,730,1020,1310].map((x,i)=>`<g transform="translate(${x} 440)"><path d="M-85 100 0 0 85 100Z" fill="${i%2?p.roof:p.accent}"/><rect x="-72" y="100" width="144" height="130" fill="${i%2?'#ffe4b2':'#f4c8a9'}"/><rect x="-48" y="128" width="32" height="44" fill="#83d5d9"/><rect x="17" y="128" width="32" height="44" fill="#83d5d9"/></g>`).join('')}<path d="M150 790h320l-50 75H205Zm500-25h320l-50 75H555Zm480 30h320l-50 75h-235Z" fill="#e4b46e" stroke="#6a5361" stroke-width="8"/><g fill="#ffd574">${[300,590,880,1170].map((x)=>`<circle cx="${x}" cy="390" r="24"/>`).join('')}</g>${chibi(615,835,.84,'#503947','#f2c56a')}${chibi(760,835,.8,'#9b5757','#84cdd0')}`
    case 'aurora-observatory':
      return `<path d="M0 680 280 330 520 680 800 260 1110 680 1320 355 1536 680v344H0Z" fill="#d6e5e9"/><path d="M0 260q250-220 500 0t500 0 536 0" fill="none" stroke="#8fe2c9" stroke-width="45" opacity=".8"/><path d="M0 325q250-180 500 0t500 0 536 0" fill="none" stroke="#d29bd5" stroke-width="25" opacity=".8"/><path d="M590 690a180 180 0 0 1 360 0Z" fill="#9ebad0" stroke="#f6ead3" stroke-width="14"/><path d="M770 545v-100m-50 50h100" stroke="#f6ead3" stroke-width="12"/>`
    case 'cliffside-library':
      return `<path d="M0 720 260 420l130 140 180-250 200 245 170-185 260 275 180-220 156 295v304H0Z" fill="#8e7468"/><path d="M320 715V390h680v325Z" fill="#efd5a8" stroke="#6d5961" stroke-width="14"/><path d="M270 400 650 245l400 155Z" fill="${p.roof}" stroke="#6d5961" stroke-width="14"/><g fill="#9acdd4" stroke="#6d5961" stroke-width="8">${[390,520,650,780,910].map((x)=>`<rect x="${x}" y="450" width="72" height="92" rx="30"/>`).join('')}</g><path d="M0 790q350-55 700 0t836 0v234H0Z" fill="${p.ground}"/><g fill="#f4d58c">${[430,535,640,745,850].map((x,i)=>`<rect x="${x}" y="${590+i%2*24}" width="70" height="12"/>`).join('')}</g>`
    case 'coral-research':
      return `<path d="M0 650q260-130 520 0t500 0 516 0v374H0Z" fill="${p.water}"/><g transform="translate(640 530)"><ellipse cx="180" cy="105" rx="190" ry="83" fill="#f3a578" stroke="#fff0d7" stroke-width="12"/><circle cx="70" cy="99" r="43" fill="#79d7dd" stroke="#fff0d7" stroke-width="10"/><path d="M340 100h110l-85 70Z" fill="#e88391"/><path d="M90 180v80m90-80v80m90-80v80" stroke="#f5ecd6" stroke-width="12"/></g><path d="M210 780v-130m0 45q-100-85-145-10m145 10q80-120 140-45m740 120V625m0 80q-80-90-130-24m130 24q70-110 150-45" fill="none" stroke="#ef9b79" stroke-width="22"/>`
    case 'windmill-harvest':
      return `<path d="M0 660q350-150 700 0t836 0v364H0Z" fill="#d8ae5a"/><path d="M0 750q300-100 600 0t936 0" fill="none" stroke="#75964f" stroke-width="38"/><g transform="translate(900 625)"><path d="M-85 100 0-175 85 100Z" fill="#f2dfbd" stroke="#795b4b" stroke-width="12"/><circle cy="-120" r="22" fill="#795b4b"/><path d="M0-120V-315m0 195 180-75M0-120v190m0-190-175-70" stroke="#f4ead2" stroke-width="22" stroke-linecap="round"/></g>${house(250,475,1.05,p.wall,p.roof)}`
    case 'sky-academy':
      return `<path d="M140 550q-50-80 50-115 40-145 190-70 110-95 210 5 105 35 55 180Z" fill="#fff8e9"/><path d="M775 535q-35-75 55-110 40-135 175-72 105-90 195 0 96 30 55 182Z" fill="#fff8e9"/><path d="M450 550V390h600v160Z" fill="${p.wall}" stroke="#65577a" stroke-width="14"/><path d="M400 400 750 230l350 170Z" fill="${p.roof}" stroke="#65577a" stroke-width="14"/><path d="M680 550v-95q70-85 140 0v95" fill="#83cbd2"/><path d="M180 680q580-70 1170 0" fill="none" stroke="#73bf87" stroke-width="52"/><g fill="#548f62"><circle cx="300" cy="650" r="70"/><circle cx="1240" cy="650" r="90"/></g>`
    default:
      return `${oak}${shop}${traveler}`
  }
}

function createSvg(scene, index) {
  const night = ['moon-garden', 'lantern-city', 'rocket-valley', 'aurora-observatory'].includes(scene.kind)
  const stars = Array.from({ length: 32 }, (_, i) => {
    const x = (i * 173 + 71) % 1536
    const y = 45 + ((i * 89 + index * 31) % 340)
    return `<path d="M${x} ${y - 6}l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff4c9" opacity=".85"/>`
  }).join('')
  const far = `<path d="M0 620 180 410 340 570 545 330 760 590 980 370 1170 580 1370 350 1536 560v240H0Z" fill="${scene.horizon}" opacity=".72"/>`
  const hills = `<path d="M0 715q220-105 460 0t470 0 606 0v309H0Z" fill="${scene.ground}"/><path d="M0 760q250-70 490 0t500 0 546 0" fill="none" stroke="#ffffff" stroke-width="12" opacity=".16"/>`
  const water = `<path d="M0 660q260-65 520 0t520 0 496 0v364H0Z" fill="${scene.water}"/><path d="M70 740q150-28 300 0m340 42q140-25 280 0m250-55q110-20 220 0" fill="none" stroke="#e5f9e9" stroke-width="8" opacity=".5"/>`
  const skyLight = night
    ? `<circle cx="1230" cy="175" r="75" fill="#fff0ca"/>${stars}`
    : `<circle cx="1230" cy="175" r="90" fill="${scene.accent}" opacity=".8"/><g fill="#fff8e4" opacity=".75"><ellipse cx="290" cy="215" rx="100" ry="28"/><ellipse cx="330" cy="198" rx="55" ry="45"/><ellipse cx="1000" cy="280" rx="78" ry="22"/></g>`
  const p = {
    ...scene,
    leaf: scene.kind === 'sakura' ? '#e891ad' : scene.kind.includes('autumn') ? '#c76944' : '#4e936b',
    wall: '#f4d9b0',
    roof: scene.roof,
    ground: scene.ground,
  }
  const land = ['canal', 'whale-bay', 'underwater-city', 'floating-market', 'coral-research'].includes(scene.kind)
    ? water
    : hills
  const details = Array.from({ length: 28 }, (_, i) => {
    const x = 28 + ((i * 127 + index * 41) % 1480)
    const y = 800 + ((i * 53 + index * 17) % 190)
    const color = i % 2 ? scene.accent : '#fff1be'
    return `<circle cx="${x}" cy="${y}" r="${5 + (i % 4) * 2}" fill="${color}" opacity=".82"/>`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="1024" viewBox="0 0 1536 1024">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${scene.sky}"/><stop offset="1" stop-color="${scene.horizon}"/></linearGradient>
      <filter id="shadow" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="14" stdDeviation="15" flood-color="#27334a" flood-opacity=".2"/></filter>
    </defs>
    <rect width="1536" height="1024" fill="url(#sky)"/>
    ${skyLight}${far}<path d="M0 625q190-100 390 0t390 0 390 0 366 0v150H0Z" fill="${scene.ground}" opacity=".6"/>
    ${land}<g filter="url(#shadow)">${hero(scene, p)}</g>
    ${details}<path d="M0 1003q320-44 620 0t916-8v29H0Z" fill="#314e53" opacity=".12"/>
  </svg>`
}

for (let index = 0; index < scenes.length; index += 1) {
  const scene = scenes[index]
  const destination = scene.file === 'coastal-puzzle.png'
    ? path.join(imageDirectory, scene.file)
    : path.join(puzzleDirectory, scene.file)
  const image = sharp(Buffer.from(createSvg(scene, index))).resize(1536, 1024)
  if (scene.file.endsWith('.jpg')) {
    await image.jpeg({ quality: 90, mozjpeg: true }).toFile(destination)
  } else {
    await image.png({ compressionLevel: 9, palette: true }).toFile(destination)
  }
}

console.log(`Generated ${scenes.length} distinct puzzle illustrations.`)
