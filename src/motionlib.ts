/**
 * MotionLib — mesin adegan motion graphic "story adegan".
 * Gemini TIDAK menggambar: Gemini hanya mengisi Plan (JSON) yang memilih
 * latar, tokoh, pose, ekspresi, benda, posisi, kamera, transisi, dan SFX dari daftar di bawah.
 */
import { stickLineBg } from './core';
import { Ctx, C, clamp, lerp, easeIO, easeOut, easeBack, seg, circ, ell, line, sh, rect, withT, blink, RS, rawDraw, WBP, setBoard, sparkle, tube } from './core';
import { BG, BGX, FG, drawMess, BACKGROUNDS, FOREGROUNDS, BgName, FgName, Frame, cloud } from './backgrounds';
import { WB_HOME } from './wb-home';
import { drawSketchPerson, drawChalkEmote, drawWbSet, WB_PROPS, WBT, WB_SETS, WbSetName, pen, pen as wbPen, shape, hatch, blank, hand, accI } from './wbart';
import { drawStickPerson, drawStickTube, drawTubeBust } from './stick';
import { drawPaperPuppet } from './puppet';
import { armsOf, shade } from './character';
import { KineticSpec, renderKinetic, kineticCues, K_ANIMS, K_THEMES, K_TRANS, K_FONTS } from './kinetic';
import { setVoice } from './wordsync';
import { EditorialSpec, renderEditorial, editorialCues, cleanEditorial, E_ACCENTS, E_TEXTURES } from './editorial';
import { NeonSpec, renderNeon, cleanNeon, neonCues } from './lemo/neon/index';
import { BlueprintSpec, renderBlueprint, cleanBlueprint, blueprintCues } from './lemo/blueprint/index';
import { DatavizSpec, renderDataviz, cleanDataviz, datavizCues } from './lemo/dataviz/index';
import { SilentSpec, renderSilent, cleanSilent, silentCues } from './lemo/silent-film/index';
import { UkiyoeSpec, renderUkiyoe, cleanUkiyoe, ukiyoeCues } from './lemo/ukiyoe/index';
import { drawWayangSet, WAYANG_PROPS, wayangProp, drawWayangEmote, drawClash, drawAji, drawKayonFx, drawWayangAnimal, WAYANG_ANIMALS, type WayangAnimal } from './wayang-set';
import { WAYANG_TOKOH, type WayangTokoh } from './character';
import { drawGunungan } from './wayang';
import { drawWayang, wayangScene, wayangGunungan, wayangAlone, wayangTimes, wayangTitle } from './wayang';
import { GlassSpec, renderGlass, cleanGlass, glassCues } from './lemo/stained-glass/index';
import { RisoSpec, renderRiso, cleanRiso, risoCues } from './lemo/risograph/index';
import { InkSpec, renderInk, cleanInk, inkCues } from './lemo/ink-wash/index';
import { WoodcutSpec, renderWoodcut, cleanWoodcut, woodcutCues } from './lemo/woodcut/index';
import { RubberSpec, renderRubber, cleanRubber, rubberCues } from './lemo/rubber-hose/index';
import { CrayonSpec, renderCrayon, cleanCrayon, crayonCues } from './lemo/crayon-book/index';
import { PaperRedSpec, renderPaperRed, cleanPaperRed, paperRedCues } from './lemo/papercut-red/index';
import { DecoSpec, renderDeco, cleanDeco, decoCues } from './lemo/art-deco/index';
import { CelSpec, renderCel, cleanCel, celCues } from './lemo/cel-anime/index';
import { SketchSpec, renderSketch, cleanSketch, sketchCues } from './lemo/urban-sketch/index';
import { ScifiSpec, renderScifi, cleanScifi, scifiCues } from './lemo/scifi-toon/index';
import { ImpastoSpec, renderImpasto, cleanImpasto, impastoCues } from './lemo/impasto/index';
import { SilhouetteSpec, renderSilhouette, cleanSilhouette, silhouetteCues } from './lemo/silhouette/index';
import { GildedSpec, renderGilded, cleanGilded, gildedCues } from './lemo/gilded/index';
import { OneLineSpec, renderOneLine, cleanOneLine, oneLineCues } from './lemo/one-line/index';
import { SpySpec, renderSpy, cleanSpy, spyCues } from './lemo/spy-titles/index';
import { PictoSpec, renderPicto, cleanPicto, pictoCues } from './lemo/pictogram/index';
import { SilkSpec, renderSilk, cleanSilk, silkCues } from './lemo/silkscreen/index';
import { ScratchSpec, renderScratch, cleanScratch, scratchCues } from './lemo/scratch-film/index';
import { AsciiSpec, renderAscii, cleanAscii, asciiCues } from './lemo/ascii-crt/index';
import { StickExSpec, renderStickEx, cleanStickEx, stickExCues } from './lemo/stick-explainer/index';
import { EngraveSpec, renderEngrave, cleanEngrave, engraveCues } from './lemo/engraving/index';
import { PixelSpec, renderPixelRpg, cleanPixel, pixelCues } from './lemo/pixel-rpg/index';
import { WatercolorSpec, renderWatercolor, cleanWatercolor, watercolorCues } from './lemo/watercolor/index';
import { resolvePlace, scanAll, Resolved } from './places';
import { drawWavingFlag, hasFlag, REGION_FLAG } from './flags';
import { MapSpec, proj, U, drawBaseMap, compass, agedPaper, yearRibbon, smoothPath, findCountry, hlColor, MAPC, countryAt, drawConvoyIcon, findProvince, provincePath, countryPath, DETAIL_SPAN, inCountry, provKey, provLabel, eraFor, findEra, ERA_NAMES, kabKey, idName, COUNTRY_ALIAS } from './map';
import { MT, MapTheme, MAP_THEMES, setMapTheme, guessMapTheme, tiltSrcW, tiltWarp, tiltFwd, drawGlobe, globeBackdrop, labelS, resetLabels, cityPin, attackArrow, EMPIRES, empireKey, landClip, growPath, MAP_EVENTS, EVENT_RULES, eventGround, eventSprite, drawDecor, themeOverlay, themeCompass, themeYear, yearAt, infoCards, comparePanel } from './mapfx';
import { findFigure, Figure } from './figures';
import { eraName, sideLegend, timelineBar, frontFor, drawFront, choroShape, drawChoro, choroCenter, choroLegend, spotlight, drawFlows, FlowKind, WORLD_DEST, drawNight, drawWeather, WEATHER_RULES, WEATHERS, pathKm, scaleBar, routeTag, fmtKm, siegeGround, siegeSprite , swipeBar , dataBar , choroColor } from './mapfx2';
import { drawCharacter, PRESETS, CHARACTERS, POSES, EXPRESSIONS, HAIRS, OUTFITS, CharacterName, PoseName, ExprName, Look, CharState, handPoint } from './character';
import { PROPS_ALL, PROP_NAMES, PROP_GROUPS, matchProp } from './props';
import { STYLES, STYLE_IDS, StyleId, SubtitleCue, drawSubtitle, HIDDEN_STYLES } from './styles';
declare const __ALL_STYLES__: boolean; // false saat build: 22 gaya tersembunyi tidak ikut dibundel
import { InteractSpec, cleanInteract, drawInteract, drawCalloutWords, mapAnchors } from './interact';
import { EMOTES, EmoteName, EMOTE_EXPR, drawEmote } from './emote';
import { CHORES, ChoreName, CHORE_POSE, CHORE_SEATED, ChoreEnv, choreBack, choreFront, drawSleep } from './chores';

export { BACKGROUNDS, FOREGROUNDS, CHARACTERS, POSES, EXPRESSIONS, HAIRS, OUTFITS, PROP_NAMES, PROP_GROUPS };
export type { BgName, FgName, CharacterName, PoseName, ExprName, Look };

// ===================== Tipe Plan =====================
export type Orientation = 'vertical' | 'horizontal';
export const SLOTS = ['center', 'left', 'right', 'top', 'top-left', 'top-right', 'mid', 'mid-left', 'mid-right',
  'bottom', 'bottom-left', 'bottom-right', 'ground', 'ground-left', 'ground-right', 'water', 'sky-left', 'sky-right'] as const;
export type SlotName = typeof SLOTS[number];
export const PROP_ANIMS = ['none', 'pop', 'float', 'fly-lr', 'fly-rl', 'drop', 'pulse', 'shake', 'spin', 'grow', 'sink', 'rise', 'vanish', 'bounce', 'fly-in-left', 'fly-in-right', 'spin-in', 'swing-in'] as const;
export const EXITS = ['shrink', 'slide-left', 'slide-right', 'fly-up', 'drop-down', 'spin-out'] as const;
export type ExitName = typeof EXITS[number];
export type PropAnim = typeof PROP_ANIMS[number];
export const PERSON_ANIMS = ['none', 'pop', 'walk-in-left', 'walk-in-right', 'walk-out-left', 'walk-out-right', 'float'] as const;
export type PersonAnim = typeof PERSON_ANIMS[number];
export const SHOTS = ['full', 'medium', 'close'] as const;
export type Shot = typeof SHOTS[number];
export const CAMERAS = ['static', 'dolly-in', 'dolly-out', 'push', 'pan-left', 'pan-right', 'orbit', 'zoom-fast', 'tilt-up', 'action'] as const;
export type CameraMove = typeof CAMERAS[number];
export const TRANSITIONS = ['blur', 'cut', 'cover-cloud', 'cover-water', 'cover-dark', 'zoom-through'] as const;
export type TransitionName = typeof TRANSITIONS[number];
export const LOOKS = ['center', 'left', 'right', 'up', 'down'] as const;
export type LookDir = typeof LOOKS[number];
export const SFX_NAMES = ['whoosh', 'whoosh-soft', 'pop', 'tick', 'hit', 'shimmer', 'riser', 'ping', 'splash', 'notification', 'typing', 'paper', 'glitch', 'swipe', 'drop', 'warning', 'scribble',
  'sweep', 'water', 'sizzle', 'washer', 'snore', 'tv', 'glass', 'steam', 'brush', 'motor', 'beep', 'ring', 'crunch', 'page', 'gong', 'keprak',
  'pin', 'march', 'gallop', 'jet', 'horn', 'wardrum', 'boom', 'rumble', 'radar', 'ocean', 'wind', 'hum'] as const;
export type SfxName = typeof SFX_NAMES[number];

export interface ActorEvent { t: number; pose?: PoseName; expr?: ExprName; look?: LookDir; emote?: EmoteName | 'none'; }
export interface Actor {
  kind: 'person' | 'prop';
  /** person: nama tokoh preset */ character?: CharacterName;
  /** wayang: raksasa (muka merah, taring), terbang, ajian (sinar dari tangan) */ giant?: boolean; fly?: boolean; aji?: boolean; putri?: boolean; /** wayang: tokoh terkenal dengan bentuk khas */ tokoh?: WayangTokoh; /** wayang: tokoh yang berbicara di kalimat ini */ speak?: boolean; /** wayang: memanah (anak panah melesat ke tokoh lain) */ shoot?: boolean;
  /** wayang: hewan pemeran (kancil, buaya, harimau…) / tunggangan */ animal?: WayangAnimal; mount?: 'horse' | 'elephant';
  /** wayang: punakawan (Semar, Gareng, Petruk, Bagong) */ pk?: 'semar' | 'gareng' | 'petruk' | 'bagong';
  /** person: ubah tampilan preset (warna baju, rambut, dll.) */ look?: Look;
  /** prop: nama benda */ name?: string;
  slot: SlotName; size?: number; enterAt?: number; exitAt?: number;
  anim?: PropAnim | PersonAnim; alive?: boolean; color?: string; inside?: string; rotate?: number; flip?: boolean;
  pose?: PoseName; expr?: ExprName; gaze?: LookDir; events?: ActorEvent[];
  /** person: framing tokoh */ shot?: Shot;
  /** person: benda yang dipegang */ holds?: string;
  /** prop (flat): diletakkan di meja kecil (tidak melayang) */ on?: 'table';
  /** cara keluar frame menjelang exitAt (atau akhir adegan bila exitAt kosong & exit diisi) */ exit?: ExitName;
  /** tulisan nama di bawah benda (mis. "MAJAPAHIT") */ label?: string;
  /** person (flat): efek ekspresi di kepala (asap, menangis, bom marah, ...) */ emote?: EmoteName; emoteAt?: number;
  /** person (flat): menggendong bayi/balita */ carry?: 'baby' | 'toddler';
  /** person (flat/whiteboard): pekerjaan rumah memakai barang (menyapu, mengepel, menyetrika, memasak, nonton TV, tidur, menjemur, mencuci) */ chore?: ChoreName; choreAt?: number;
}
/** latar luas: beberapa ruang bersambung; kamera bergeser dari ruang "from" ke "to" sambil tokoh berjalan */
export interface WideSet { rooms: BgName[]; from: number; to: number; fromX?: number; outdoor?: boolean; }
export interface Scene {
  start: number; end: number; text?: string; bg: BgName; bgColor?: string; beats?: { t: number; color: string }[];
  /** flat: latar dicerminkan (sisi lain ruangan, supaya ruang yang sama tidak terlihat berulang) */ bgFlip?: boolean;
  actors: Actor[]; camera?: CameraMove; focus?: SlotName; cameraAt?: number; fg?: FgName; transitionOut?: TransitionName;
  /** wayang: tokoh yang sedang bicara digerakkan dalang (lihat Actor.speak) */
  /** wayang: sisi bayangan (wayang jadi siluet hitam: mimpi, kenangan, kematian, gaib) */ shadow?: boolean;
  /** wayang: gunungan memerankan alam (api / angin topan / air bergelora) */ kayon?: 'fire' | 'wind' | 'water';
  /** wayang: perang tanding dua tokoh pertama; win = sisi pemenang */ duel?: { win?: 'left' | 'right' };
  /** whiteboard: kata kunci tulisan tangan (1–3 kata) */ keyword?: string; keywordAt?: number;
  /** whiteboard: tarik panah dari area sebelumnya */ connect?: boolean;
  /** gaya Peta: isi peta adegan ini */ map?: MapSpec;
  /** gaya Kinetic Typography */ kinetic?: KineticSpec;
  /** gaya Editorial */ editorial?: EditorialSpec;
  /** gaya neon (Lemo-Opuscar) */ neon?: NeonSpec;
  /** gaya blueprint (Lemo-Opuscar) */ blueprint?: BlueprintSpec;
  /** gaya dataviz (Lemo-Opuscar) */ dataviz?: DatavizSpec;
  /** gaya silent-film (Lemo-Opuscar) */ silent?: SilentSpec;
  /** gaya ukiyoe (Lemo-Opuscar) */ ukiyoe?: UkiyoeSpec;
  /** gaya stained-glass (Lemo-Opuscar) */ glass?: GlassSpec;
  /** gaya risograph (Lemo-Opuscar) */ riso?: RisoSpec;
  /** gaya ink-wash (Lemo-Opuscar) */ ink?: InkSpec;
  /** gaya woodcut (Lemo-Opuscar) */ woodcut?: WoodcutSpec;
  /** gaya rubber-hose (Lemo-Opuscar) */ rubber?: RubberSpec;
  /** gaya crayon-book (Lemo-Opuscar) */ crayon?: CrayonSpec;
  /** gaya papercut-red (Lemo-Opuscar) */ paperRed?: PaperRedSpec;
  /** gaya art-deco (Lemo-Opuscar) */ deco?: DecoSpec;
  /** gaya cel-anime-80s (Lemo-Opuscar) */ cel?: CelSpec;
  /** gaya urban-sketch (Lemo-Opuscar) */ sketch?: SketchSpec;
  /** gaya scifi-toon (Lemo-Opuscar) */ scifi?: ScifiSpec;
  /** gaya impasto (Lemo-Opuscar) */ impasto?: ImpastoSpec;
  /** gaya silhouette-rhythm (Lemo-Opuscar) */ silhouette?: SilhouetteSpec;
  /** gaya gilded-illumination (Lemo-Opuscar) */ gilded?: GildedSpec;
  /** gaya one-line (Lemo-Opuscar) */ oneline?: OneLineSpec;
  /** gaya spy-titles (Lemo-Opuscar) */ spy?: SpySpec;
  /** gaya pictogram-motion (Lemo-Opuscar) */ pictogram?: PictoSpec;
  /** gaya silkscreen-poster (Lemo-Opuscar) */ silk?: SilkSpec;
  /** gaya scratch-film (Lemo-Opuscar) */ scratch?: ScratchSpec;
  /** gaya ascii-crt (Lemo-Opuscar) */ ascii?: AsciiSpec;
  /** gaya stick-explainer (Lemo-Opuscar) */ stickx?: StickExSpec;
  /** gaya engraving (Lemo-Opuscar) */ engrave?: EngraveSpec;
  /** gaya Pixel RPG (Lemo-Opuscar) */ pixel?: PixelSpec;
  /** gaya Watercolor (Lemo-Opuscar) */ watercolor?: WatercolorSpec;
  /** latar luas bersambung */ set?: WideSet;
  /** whiteboard: efek pindah adegan */ wbFx?: 'erase' | 'line';
  /** whiteboard: latar sketsa sederhana (rumah, kantor, taman, …) */ wbSet?: WbSetName;
  /** perabot besar latar (sofa/kasur) disembunyikan — tokoh memakai perabotnya sendiri */ bare?: boolean;
  /** (flat) variasi latar (warna dinding/perabot) supaya ruang yang sama tidak kembar */ bgVar?: number;
  /** (flat) lantai berantakan (pakaian, kertas, mainan berserakan) */ mess?: boolean;
  /** (flat) waktu: malam (gelap + lampu) / senja (jingga) */ tod?: 'night' | 'dusk';
  /** (flat) hujan: 'out' = butir hujan di layar, 'in' = di dalam ruangan (redup + suara) */ rain?: 'in' | 'out';
  /** set besar interaktif (rumah berpintu, toko bertulisan, kapal, gua) */ stage?: StageSpec;
  /** set kedua di sisi lain (mis. toko A → toko B) */ stage2?: StageSpec;
  /** tokoh pendukung: orang-orang berjalan beriringan (walk) atau berdiri di latar (stand) */ crowd?: CrowdSpec;
  /** adegan interaktif (benda ↔ tubuh, fase sebelum/kejadian/sesudah) */ interact?: InteractSpec;
}
export interface CrowdSpec { mode: 'walk' | 'stand'; n?: number; from?: 'left' | 'right'; at?: number; /** efek ekspresi untuk sebagian orang */ emote?: EmoteName; }
export interface StageSpec { small?: boolean; kind: 'house' | 'store' | 'ark' | 'cave' | 'hut'; text?: string; colors?: [string, string]; ink?: string; enterAt?: number; side?: 'left' | 'right'; /** tokoh masuk (default) atau keluar lewat pintu */ mode?: 'enter' | 'exit'; }
export interface SfxEvent { t: number; name: SfxName; gain?: number; }
export interface Plan {
  orientation: Orientation; duration: number; voOffset?: number; scenes: Scene[]; sfx?: SfxEvent[];
  /** gaya visual (default 'flat') */ style?: StyleId;
  /** potongan subtitle */ subtitles?: SubtitleCue[];
  /** tampilkan subtitle? */ showSubtitles?: boolean;
  /** whiteboard: 'dark' (papan kapur hijau gelap) atau 'white' (papan putih) */ board?: 'dark' | 'white';
  /** whiteboard: kamera menjauh di akhir (default ya) */ wbZoomOut?: boolean;
  /** editorial: judul kartu pembuka & kalimat kartu penutup */ title?: string; outro?: string;
  /** editorial: caption kalimat di bawah (default ya), nama kanal, warna aksen & tekstur latar pilihan pengguna */ edCaption?: boolean; brand?: string; edAccent?: string; edTexture?: string;
  /** dataviz: anak judul tulisan tangan */ dvSub?: string;
  /** film bisu: anak judul kartu pembuka */ silentSub?: string;
  /** ukiyo-e: anak judul lembar judul */ ukSub?: string;
  /** wayang bayangan: anak judul papan */ spSub?: string;
  /** gaya peta: 'real' (peta dunia) atau 'imaginary' (pulau khayalan A–F untuk topik abstrak) */ mapWorld?: 'real' | 'imaginary';
  /** tampilan peta: kertas kuno / layar taktis gelap / modern terang (kosong = otomatis dari naskah) */ mapTheme?: MapTheme;
  /** peta dimiringkan seperti di meja (default ya) */ mapTilt?: boolean;
  /** garis waktu di bawah peta bila ada ≥3 tahun berbeda (false = matikan) */ mapTimeline?: boolean;
  /** bola dunia berputar di awal (default ya) */ mapIntro?: boolean;
  /** musik latar: suasana (happy/calm/sad/tense/horror/epic), 'none', atau kosong = otomatis dari naskah */ music?: string;
  /** keras-pelan suara VO, 50 nilai/dtk (diisi otomatis dari audio) → gerak bibir */ voiceEnv?: number[];
}

// ===================== Frame & slot =====================
export function frameOf(o: Orientation): Frame { return o === 'vertical' ? { W: 1080, H: 1920, floor: 1520, u: 1, v: true } : { W: 1920, H: 1080, floor: 940, u: .7, v: false }; }
export function canvasSize(o: Orientation) { const F = frameOf(o); return { width: F.W, height: F.H }; }

function slotPos(F: Frame, s: SlotName, kind: 'person' | 'prop'): [number, number] {
  const W = F.W, H = F.H, fl = F.floor, v = F.v;
  if (kind === 'person') { const xs: Record<string, number> = { left: v ? .31 : .28, right: v ? .69 : .72, 'mid-left': v ? .31 : .28, 'mid-right': v ? .69 : .72, 'ground-left': v ? .31 : .28, 'ground-right': v ? .69 : .72, 'bottom-left': v ? .31 : .28, 'bottom-right': v ? .69 : .72 }; return [W * (xs[s] ?? .5), fl]; }
  const T: Record<SlotName, [number, number]> = v ? {
    center: [.5, .6], left: [.27, .6], right: [.73, .6], top: [.5, .18], 'top-left': [.27, .2], 'top-right': [.73, .2],
    mid: [.5, .4], 'mid-left': [.27, .37], 'mid-right': [.73, .37], bottom: [.5, .9], 'bottom-left': [.25, .88], 'bottom-right': [.75, .88],
    ground: [.5, fl / H], 'ground-left': [.27, fl / H], 'ground-right': [.73, fl / H], water: [.5, (fl - 420) / H], 'sky-left': [.25, .3], 'sky-right': [.75, .3],
  } : {
    center: [.5, .55], left: [.25, .55], right: [.75, .55], top: [.5, .2], 'top-left': [.22, .22], 'top-right': [.78, .22],
    mid: [.5, .42], 'mid-left': [.25, .4], 'mid-right': [.75, .4], bottom: [.5, .86], 'bottom-left': [.2, .84], 'bottom-right': [.8, .84],
    ground: [.5, fl / H], 'ground-left': [.25, fl / H], 'ground-right': [.75, fl / H], water: [.5, (fl - 260 * .7) / H], 'sky-left': [.22, .3], 'sky-right': [.78, .3],
  };
  if ((RS as any).map && (s === 'mid-left' || s === 'mid-right')) return [W * (s === 'mid-left' ? (v ? .2 : .13) : (v ? .8 : .87)), H * (v ? .29 : .4)];
  const p = T[s] ?? T.center; return [W * p[0], H * p[1]];
}
const PROP_SIZE: Record<string, number> = { sofa: 1.1, bed: 1.1, wardrobe: 1.05, fridge: 1.05, bookshelf: 1.05, door: 1.05, crib: 1.05, motor: 1, gerobak: 1, mammoth: 1.1, dino: 1.1, fern: 1, 'candi-stupa': 1.3, 'candi-prambanan': 1.3, 'great-wall': 1.4, pyramid: 1.3, sphinx: 1.3, monas: 1.3, stonehenge: 1.3, colosseum: 1.3, pagoda: 1.2, moai: 1.1, 'gapura-bali': 1.3, 'taj-mahal': 1.3, eiffel: 1.3, castle: 1.3, plane: .75, ship: .9, 'sail-ship': .9, dragon: 1, house: 1, thought: .85, speech: .75, question: .8, exclaim: .8, sparkle: .9, 'big-tree': 1.2, tree: 1.1, mountain: 1.1, volcano: 1.1, 'magic-circle': 1.1, 'eyes-dark': 1.1, coffin: .9, statue: 1, tombstone: .9 };
const PROP_FOOT: Record<string, number> = { motor: 125, gerobak: 220, kipas: 232, galon: 200, mangkok: 140, mammoth: 190, dino: 180, fern: 200, 'cave-painting': 200, 'stone-wheel': 200, club: 230, spear: 260, 'stone-axe': 230, 'candi-stupa': 200, 'candi-prambanan': 200, 'great-wall': 200, pyramid: 200, sphinx: 200, monas: 200, stonehenge: 205, colosseum: 200, pagoda: 200, moai: 200, 'gapura-bali': 220, 'taj-mahal': 200, eiffel: 200, castle: 200, house: 180, car: 90, tree: 220, 'big-tree': 240, ship: 90, 'sail-ship': 130, mountain: 180, volcano: 180, tombstone: 230, coffin: 250, statue: 220, cannon: 170, flag: 240, tablet: 220, vase: 210, safe: 210, piggy: 180, 'money-stack': 130, coins: 82, gold: 100, bag: 200, candle: 210, skull: 150, doll: 240, 'medicine-bottle': 250, water: 220, scale: 200, dumbbell: 110, apple: 200, broccoli: 220, flower: 220, fire: 180, rock: 120, torch: 220, hourglass: 230, 'crystal-ball': 170, potion: 190, lamp: 90, raven: 230, 'ghost-sheet': 200, pocong: 250, laptop: 44, cup: 140, gift: 160, book: 150, calendar: 200, clock: 175, phone: 210, globe: 200 };

// ===================== Tokoh =====================
function personState(a: Actor, t: number, sc: Scene): CharState {
  const evs = (a.events ?? []).slice().sort((x, y) => x.t - y.t);
  let pose: PoseName = a.pose ?? 'idle', prev = pose, poseT = -1e9; let expr: ExprName = a.expr ?? 'neutral'; let gaze: LookDir = a.gaze ?? 'center';
  for (const e of evs) { if (e.t > t) break; if (e.pose && e.pose !== pose) { prev = pose; pose = e.pose; poseT = e.t; } if (e.expr) expr = e.expr; if (e.look) gaze = e.look; }
  const LV: Record<LookDir, [number, number]> = { center: [0, 0], left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  const an = (a.anim ?? 'none') as string; const t0 = a.enterAt ?? sc.start;
  const walking = pose === 'walk' || (an.startsWith('walk-in') && t < t0 + 1.2) || (an.startsWith('walk-out') && a.exitAt != null && t > a.exitAt - 1.2);
  // melirik sesekali bila tidak diarahkan (tokoh tidak menatap kosong)
  let look: [number, number] = LV[gaze] ?? [0, 0]; const ph = a.slot.length * 1.7 + (a.character?.length ?? 0);
  if (!a.gaze && gaze === 'center' && !walking) { const g = (t + ph) % 5.3; if (g > 4.1 && g < 5) look = [Math.sin(ph * 3) > 0 ? .8 : -.8, g < 4.5 ? 0 : .3]; }
  return { pose: walking && pose === 'idle' ? 'walk' : pose, prevPose: prev, poseK: easeBack(seg(t, poseT, poseT + (RS.mode === 'stick' ? .18 : .4))), expr, look,
    blink: blink(t, (a.slot.length % 3) * .7), mouth: mouthAt(t), walkPhase: t * 9, walking, running: pose === 'run', t };
}

function drawPerson(ctx: Ctx, F: Frame, a: Actor, t: number, sc: Scene) {
  const t0 = a.enterAt ?? sc.start; const lt = t - t0; const an = (a.anim ?? 'none') as string;
  const look: Look = { ...(PRESETS[a.character ?? 'man'] ?? PRESETS.man), ...(a.look ?? {}) }; if (a.carry && (RS.mode === 'flat' || RS.mode === 'whiteboard' || RS.mode === 'paper' || (RS.mode === 'stick' && !RS.cave)) && !look.baby) look.carry = a.carry;
  let [x, y] = slotPos(F, a.slot, 'person');
  const side = a.slot !== 'center' && (a.shot ?? 'full') === 'full';
  const base = (F.v ? (side ? 1.1 : 1.25) : 1.0) * F.u * (a.size ?? 1) * (look.scale ?? 1) * (RS.mode === 'stick' ? 1.15 : 1);
  let s = base, alpha = 1;
  const shot = a.shot ?? 'full';
  if (shot !== 'full') x = F.W / 2;
  if (shot === 'medium') { s = base * 1.6; y = F.floor + 560 * F.u; }
  if (shot === 'close') { s = base * 2.4; y = F.floor + 1100 * F.u; }
  if (an === 'pop') s *= easeBack(seg(lt, 0, .35));
  if (an === 'walk-in-left') x = lerp(-320 * F.u, x, easeOut(seg(lt, 0, 1.2)));
  if (an === 'walk-in-right') x = lerp(F.W + 320 * F.u, x, easeOut(seg(lt, 0, 1.2)));
  if (an.startsWith('walk-out') && a.exitAt != null) x = lerp(x, an.endsWith('left') ? -320 * F.u : F.W + 320 * F.u, easeIO(seg(t, a.exitAt - 1.2, a.exitAt)));
  if (an === 'float' || a.character === 'ghost') { y += Math.sin(t * 2) * 14 * F.u - 30 * F.u; alpha = .95; }
  const st = personState(a, t, sc);
  let flip = a.flip ? -1 : 1; let rot = 0;
  // latar luas: tokoh utama berjalan selama kamera bergeser ke ruang berikutnya
  const pan = sc.set && sc.set.from !== sc.set.to && a === sc.actors.find(q => q.kind === 'person') ? seg(t, sc.start, sc.start + SET_PAN) : -1;
  if (pan >= 0 && pan < 1) { st.pose = 'walk'; st.walking = true; st.poseK = 1; x = lerp(sc.set!.fromX ?? x, x, easeIO(pan)); flip = sc.set!.to > sc.set!.from ? 1 : -1; }
  // stage: tokoh berjalan ke pintu lalu masuk (atau keluar dari pintu)
  let enterK = 0; let doorClip: [number, number, number, number] | null = null, dark = 0;
  const lead = sc.stage && sc.stage.enterAt != null && a === sc.actors.find(q => q.kind === 'person');
  if (lead && realDoor(sc.stage!)) {
    // gaya flat: pintu dibuka dulu dengan tangan, baru masuk / keluar
    const D = doorGeom(F, sc.stage!); const u = t - sc.stage!.enterAt!; const home = x;
    if (sc.stage!.mode === 'exit') {
      if (u < .45) return;
      const em = seg(u, .45, 1.35), away = seg(u, 1.35, 2.5);
      x = lerp(D.x, home, easeIO(away)); st.pose = 'walk'; st.walking = em < 1 || (away > 0 && away < 1); st.poseK = 1; if (!st.walking) { st.pose = personState(a, t, sc).pose; }
      flip = away > 0 ? (home > D.x ? 1 : -1) : flip;
      if (em < 1) { doorClip = [D.x - D.w / 2, D.y - D.h, D.w, D.h]; dark = 1 - easeOut(em); s *= lerp(.8, 1, easeOut(em)); y -= 28 * F.u * (1 - easeOut(em)); }
    } else if (u > 0) {
      const toDoor = D.x > home ? 1 : -1; const stand = D.hx - toDoor * 125 * s;
      const walk = seg(u, 0, 1.0), inK = seg(u, 1.75, 2.6);
      x = lerp(home, stand, easeIO(walk)); flip = toDoor;
      if (walk < 1) { st.pose = 'walk'; st.walking = true; st.poseK = 1; }
      else if (inK <= 0) { st.prevPose = 'idle'; st.pose = 'present'; st.walking = false; st.poseK = easeBack(seg(u, 1.0, 1.3)); }
      if (inK > 0) { x = lerp(stand, D.x, easeIO(seg(inK, 0, .45))); st.pose = 'walk'; st.walking = true; st.poseK = 1; s *= lerp(1, .8, easeIO(inK)); y -= 28 * F.u * easeIO(inK);
        if (inK > .4) { doorClip = [D.x - D.w / 2, D.y - D.h, D.w, D.h]; dark = seg(inK, .4, 1); } }
      if (inK >= 1) return;
    }
  } else if (lead) {
    const e0 = sc.stage!.enterAt!; const door = stageDoor(F, sc.stage!); const k = seg(t, e0, e0 + 1.4);
    if (k > 0) { x = lerp(x, door[0], easeIO(Math.min(1, k * 1.25))); if (k < .8) { st.pose = 'walk'; st.walking = true; st.poseK = 1; } flip = door[0] > slotPos(F, a.slot, 'person')[0] ? 1 : -1; enterK = seg(t, e0 + 1.0, e0 + 1.6); s *= 1 - .18 * enterK; y -= 40 * F.u * enterK; if (sc.stage!.kind === 'ark') y -= 300 * F.u * (F.v ? .85 : 1) * easeIO(Math.min(1, k * 1.25)); }
    if (enterK >= 1) return;
  }
  // pekerjaan rumah: pose khusus + perabot/alat di sekitar tokoh
  const c0 = a.choreAt ?? t0 + (an.startsWith('walk-in') ? 1.2 : 0);
  const chore = a.chore && !RS.cave && shot === 'full' && !doorClip && enterK === 0 && !(pan >= 0 && pan < 1) && !look.carry && t >= c0 ? a.chore : undefined;
  if (chore) { const pz = CHORE_POSE[chore] as PoseName; if (st.pose !== pz) { st.prevPose = st.pose === 'walk' ? 'idle' : st.pose; st.pose = pz; st.poseK = easeBack(seg(t, c0, c0 + .4)); st.walking = false; } if (chore === 'sleep') { st.expr = 'sleepy'; st.mouth = 0; } if (chore === 'cry') { st.expr = 'sad'; st.mouth = .3 + .3 * Math.abs(Math.sin(t * 6)); } if (chore === 'jog') { st.walking = true; st.running = true; st.walkPhase = t * 12; } }
  const CE = (floor: number): ChoreEnv => ({ wb: RS.mode === 'whiteboard', stick: RS.mode === 'stick', t, floor, prop: (name, px, fy, k) => { const fn = PROPS_ALL[name] ? propFn(name) : undefined; if (fn) withT(ctx, px, fy - 200 * k, 0, k, () => fn(ctx, t, { progress: 1 })); },
    kid: (kx, ky, k, m) => withT(ctx, kx, ky, 0, k, () => { ctx.scale(-1, 1); drawBody(ctx, { ...PRESETS.toddler, scale: 1 }, 'toddler', { pose: 'idle', prevPose: 'idle', poseK: 1, expr: m > .5 ? 'happy' : 'talk', look: [1, 0], blink: (t % 3.1) < .12, mouth: m, walkPhase: 0, walking: false, running: false, t }); }) });
  if (chore === 'sleep' || chore === 'cry') {
    const k = (F.v ? .62 : .72) * (RS.mode === 'whiteboard' ? 1.3 : 1); ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s * flip * k, s * k);
    const sob = chore === 'cry' ? Math.abs(Math.sin(t * 7)) * 6 : 0;
    if (LY(2)) drawSleep(ctx, CE(0), () => withT(ctx, 40, -205 - sob, -90, 1, () => drawBody(ctx, look, a.character ?? 'man', st)), chore === 'cry'); ctx.restore();
    if (chore === 'cry' || !LY(RS.wayang ? 5 : 4)) return;
    // "Z z z" di dekat kepala yang berbaring
    const s2 = s * .8; ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x - flip * 290 * s * k, y - 205 * s * k + 330 * s2); ctx.scale(s2, s2); emoteOn(ctx, look, 'zzz', t, t - c0, flip); ctx.restore();
    return;
  }
  if (doorClip) { ctx.save(); ctx.beginPath(); ctx.rect(...doorClip); ctx.clip(); }
  const bodyPose = st.poseK > .5 ? st.pose : st.prevPose;
  if (bodyPose === 'jump') y -= Math.abs(Math.sin(t * 5.5)) * 110 * s;
  if (chore === 'jog') y -= Math.abs(Math.cos(t * 12)) * 16 * s;
  if (bodyPose === 'dance') { rot = Math.sin(t * 5) * 5; y -= Math.abs(Math.sin(t * 10)) * 18 * s; }
  let ajiK = 0;
  if (RS.wayang) { if (a.animal) look.baby = true; if (a.giant) look.giant = true; if (a.pk) look.pk = a.pk; if (a.tokoh) { look.tokoh = a.tokoh; if (a.tokoh === 'kresna' || a.tokoh === 'rahwana') look.crown = true; if (a.tokoh === 'rahwana') look.giant = true; } if (a.putri) look.putri = true; const m = wayangMotion(F, a, t, sc, x, s); x += m.dx; y += m.dy; rot += m.rot; if (m.flip) flip = m.flip; if (m.pose) { st.prevPose = st.pose; st.pose = m.pose; st.poseK = 1; st.walking = false; }
    // dialog: yang bicara digerakkan dalang (tangan bergantian, badan condong), lawan bicara diam
    const spk = sc.actors.find(q => q.kind === 'person' && q.speak);
    if (a.speak && !m.pose && !chore && !st.walking && GEST_OK.has(st.pose) && t > t0 + .3) {
      const u = (t - t0 - .3) / 1.45, i = Math.floor(u), G = GESTS[(a.slot.length + (a.character?.length ?? 0)) % GESTS.length];
      st.prevPose = G[(i + G.length - 1) % G.length]; st.pose = G[i % G.length]; st.poseK = easeBack(seg(u - i, 0, .28)); x += flip * 14 * s * Math.min(1, st.mouth * 3); rot += Math.sin(t * 7) * 1.2 * st.mouth;
      if (st.expr === 'neutral') st.expr = 'talk';
    } else if (spk && spk !== a) { st.mouth = 0; if (st.expr === 'talk') st.expr = 'neutral'; } if (a.aji) { ajiK = seg(t, t0 + .5, t0 + 1.1); if (ajiK > 0) { st.prevPose = st.pose; st.pose = 'point'; st.poseK = 1; } } }
  const seated = bodyPose === 'sit' || bodyPose === 'type' || bodyPose === 'remote' || bodyPose === 'eat' || bodyPose === 'write' || bodyPose === 'ride' || bodyPose === 'steer';
  ctx.save(); ctx.globalAlpha *= alpha * (1 - enterK);
  if (seated) { if (LY(3)) { ctx.save(); ctx.translate(x, y - 262 * s); ctx.scale(s, s); drawSeat(ctx, bodyPose, 'back', t); ctx.restore(); } ctx.beginPath(); ctx.rect(x - 900 * s, -F.H, 1800 * s, y - 20 * s + F.H); ctx.clip(); }
  ctx.translate(x, y - 262 * s + (seated ? 120 * s : 0)); ctx.rotate(rot * Math.PI / 180); ctx.scale(s * flip, s);
  if (chore && LY(3)) choreBack(ctx, chore, st, CE(seated ? 142 : 262));
  if (LY(2)) {
    if (RS.wayang && a.animal) drawWayangAnimal(ctx, a.animal, t, st.walking);
    else if (RS.wayang && a.mount) { withT(ctx, -10, a.mount === 'elephant' ? -210 : -115, 0, 1, () => drawBody(ctx, look, a.character ?? 'man', { ...st, walking: false })); withT(ctx, 30, 0, 0, a.mount === 'elephant' ? .95 : 1, () => drawWayangAnimal(ctx, a.mount!, t, st.walking)); }
    else drawBody(ctx, look, a.character ?? 'man', st);
  }
  if (chore && LY(4)) choreFront(ctx, chore, st, CE(seated ? 142 : 262));
  if (a.holds && hasProp(a.holds) && !seated && !chore && LY(4)) { let [hx, hy] = handPoint(st); if (RS.mode === 'stick') { hx *= .8; hy = hy + 40; } withT(ctx, hx, hy, 0, .32, () => propFn(a.holds!)(ctx, t, { progress: clamp(lt / 2) })); }
  ctx.restore();
  if (seated && LY(4)) { ctx.save(); ctx.translate(x, y - 262 * s); ctx.scale(s, s); drawSeat(ctx, bodyPose, 'front', t); ctx.restore(); }
  if (RS.wayang && a.shoot && LY(4)) { // memanah: anak panah melesat berulang ke lawan
    const [hx, hy] = handPoint(st); const x0 = x + flip * (hx + 30) * s, y0 = y - 262 * s + hy * s; const tg = sc.actors.find(q => q !== a && q.kind === 'person');
    const x1 = tg ? slotPos(F, tg.slot, 'person')[0] - flip * 60 * s : (flip > 0 ? F.W * 1.15 : -F.W * .15); const k = shotK(t, t0);
    if (k >= 0 && k < 1) withT(ctx, lerp(x0, x1, k), y0 - Math.sin(k * Math.PI) * 50 * s, flip > 0 ? 0 : 180, .42 * s, () => WAYANG_PROPS.arrow(ctx, t, { progress: 1 }));
  }
  if (ajiK > 0 && LY(5)) { const [hx, hy] = handPoint(st); drawAji(ctx, x + flip * (hx + 40) * s, y - 262 * s + hy * s, t, ajiK, s * .55); drawAjiBeam(ctx, x + flip * (hx + 40) * s, y - 262 * s + hy * s, flip, t, ajiK, s, F.W); }
  // efek ekspresi (tidak ikut dicerminkan supaya tanda ?/!/Z tetap terbaca)
  const em = emoteAt(a, t, sc);
  if (em && !RS.cave && shot !== 'close' && !doorClip && LY(RS.wayang ? 5 : 4)) { ctx.save(); ctx.globalAlpha *= alpha * (1 - enterK); ctx.translate(x, y - 262 * s + (seated ? 120 * s : 0)); ctx.rotate(rot * Math.PI / 180); ctx.scale(s, s); emoteOn(ctx, look, em[0], t, t - em[1], flip); ctx.restore(); }
  if (doorClip) { if (dark > 0 && LY(2)) { ctx.globalAlpha = dark * .92; ctx.fillStyle = RS.mode === 'whiteboard' ? (WBP.white ? '#3A3F4B' : '#0E1512') : '#2A2238'; ctx.fillRect(...doorClip); } ctx.restore(); }
}
const GEST_OK = new Set<PoseName>(['idle', 'present', 'point', 'wave', 'shrug', 'think', 'count']);
const GESTS: PoseName[][] = [['present', 'point', 'present', 'idle'], ['point', 'present', 'shrug', 'present'], ['present', 'count', 'point', 'idle']];
// ---- memanah: tiap 1,7 dtk sebatang anak panah, 0,55 dtk melayang
const SHOT_P = 1.7;
export function shotK(t: number, t0: number) { const u = t - t0 - .7; if (u < 0) return -1; return (u % SHOT_P) / .55; }
export function shotTimes(sc: Scene, a: Actor): number[] { const t0 = a.enterAt ?? sc.start; const out: number[] = []; for (let c = t0 + .7; c < sc.end - .3; c += SHOT_P) out.push(c); return out; }
// ---- gerak khusus wayang: perang tanding, terbang
const DUEL_P = 1.25;
export function duelInfo(sc: Scene) { const ps = sc.actors.filter(q => q.kind === 'person'); if (!sc.duel || ps.length < 2) return null; const d = sc.end - sc.start; return { ps, f0: sc.start + .35, f1: sc.start + Math.max(1.4, d * .68) }; }
/** saat-saat beradu senjata (untuk SFX) */
export function duelHits(sc: Scene): number[] { const D = duelInfo(sc); if (!D) return []; const out: number[] = []; for (let c = D.f0 + DUEL_P / 2; c < D.f1; c += DUEL_P) out.push(c); return out; }
function wayangMotion(F: Frame, a: Actor, t: number, sc: Scene, x: number, s: number) {
  const r = { dx: 0, dy: 0, rot: 0, pose: undefined as PoseName | undefined, flip: 0 };
  const D = duelInfo(sc); const i = D ? D.ps.indexOf(a) : -1;
  if (D && i >= 0 && i < 2) {
    const ox = slotPos(F, D.ps[1 - i].slot, 'person')[0]; const dir = Math.sign(ox - x) || (i ? -1 : 1); r.flip = dir;
    const loser = (x < ox) !== ((sc.duel!.win ?? 'left') === 'left');
    const spread = F.v ? .07 * F.W : .03 * F.W; r.dx = -dir * spread * easeIO(seg(t, sc.start, D.f0)); const gap = Math.abs(ox - x) + 2 * spread;
    if (t >= D.f0 && t < D.f1) { const k = ((t - D.f0) % DUEL_P) / DUEL_P; const l = k < .5 ? easeIO(k / .5) : 1 - easeIO((k - .5) / .5); r.dx += dir * Math.max(0, gap / 2 - 230 * s) * l; r.rot = dir * l * 9; r.pose = l > .25 ? 'point' : 'present'; }
    else if (t >= D.f1) { const k = seg(t, D.f1, D.f1 + 1.1); if (loser) { r.dx += -dir * easeOut(k) * F.W * .6; r.dy = -Math.sin(Math.PI * k) * F.H * .2; r.rot = -dir * 220 * easeIO(k); r.pose = 'shock'; } else r.pose = k > .3 ? 'cheer' : 'point'; }
  }
  if (a.fly) { const t0 = a.enterAt ?? sc.start; const k = easeOut(seg(t, t0 + .2, t0 + 1.4)); r.dy -= k * (F.H * .13 + Math.sin(t * 2.2) * 14 * F.u); r.rot += k * (a.flip ? -1 : 1) * 16; r.dx += k * Math.sin(t * .9) * 40 * F.u; if (k > .1) r.pose = r.pose ?? 'point'; }
  return r;
}
/** titik beradu senjata, digambar di atas tokoh */
function drawDuelClash(ctx: Ctx, F: Frame, sc: Scene, t: number) {
  const D = duelInfo(sc); if (!D || t < D.f0 || t >= D.f1) return; const k = ((t - D.f0) % DUEL_P) / DUEL_P;
  const [x0, y0] = slotPos(F, D.ps[0].slot, 'person'), [x1] = slotPos(F, D.ps[1].slot, 'person'); const s = (F.v ? 1.1 : 1) * F.u;
  drawClash(ctx, (x0 + x1) / 2, y0 - 420 * s, seg(k, .36, .7), s);
}
function drawAjiBeam(ctx: Ctx, x: number, y: number, dir: number, t: number, k: number, s: number, W: number) {
  const len = W * .9 * easeOut(seg(k, .2, 1)); if (len <= 0) return; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) { const w = (26 - i * 8) * s * (1 + .15 * Math.sin(t * 20 + i)); ctx.strokeStyle = i ? `rgba(255,236,170,${.5 + i * .2})` : 'rgba(255,170,60,.45)'; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); for (let j = 1; j <= 12; j++) ctx.lineTo(x + dir * len * j / 12, y + Math.sin(t * 14 + j * 1.3 + i) * 8 * s * (i ? 1 : 2)); ctx.stroke(); }
  ctx.restore();
}
/** efek ekspresi yang aktif pada waktu t: [nama, waktu mulai] */
function emoteAt(a: Actor, t: number, sc: Scene): [EmoteName, number] | undefined {
  let em: EmoteName | undefined = a.emote, t0 = a.emoteAt ?? (a.enterAt ?? sc.start) + .4;
  for (const e of (a.events ?? []).slice().sort((p, q) => p.t - q.t)) { if (e.t > t) break; if (e.emote) { em = e.emote === 'none' ? undefined : e.emote; t0 = e.t; } }
  return em && t >= t0 ? [em, t0] : undefined;
}
/** lapisan gambar yang aktif (wayang: 1 latar, 2 tokoh, 3 benda belakang, 4 benda depan; 0 = semua) */
const LY = (n: number) => RS.layer === 0 || RS.layer === n;
function emoteOn(ctx: Ctx, look: Look, em: EmoteName, t: number, u: number, dir = 1) {
  if (RS.mode === 'whiteboard') { if (look.baby) { drawChalkEmote(ctx, em, t, u, -100, 30, dir); return; } const hs = look.head ?? 1, hy = -330 - (hs - 1) * 92; drawChalkEmote(ctx, em, t, u, hy - 90 * hs, hy, dir); return; }
  if (RS.mode === 'stick') { if (look.baby) { drawEmote(ctx, em, t, u, -190, -50); return; } const hs = look.head ? 1.35 : 1, hy = -300 - (hs - 1) * 60; drawEmote(ctx, em, t, u, hy - 110 * hs, hy); return; }
  if (RS.wayang) { const hs = look.head ?? 1; drawWayangEmote(ctx, em, t, u, look.baby ? -200 : -330 - (hs - 1) * 80, look.baby ? -60 : -290, dir); return; }
  if (look.baby) { drawEmote(ctx, em, t, u, -260, -70); return; }
  const hs = look.head ?? 1, hy = -330 - (hs - 1) * 110; drawEmote(ctx, em, t, u, hy - 140 * hs, hy);
}
const SET_PAN = 1.6;
function drawBody(ctx: Ctx, look: Look, ch: CharacterName, st: CharState) {
  if (RS.mode === 'whiteboard') drawSketchPerson(ctx, look, st); else if (RS.mode === 'stick' && !RS.cave) drawStickTube(ctx, ch, st, look.carry); else if (RS.mode === 'stick') drawStickPerson(ctx, look, st, RS.cave); else if (RS.mode === 'paper') { if (RS.wayang && !look.baby) drawWayang(ctx, look, st); else drawPaperPuppet(ctx, look, st); } else drawCharacter(ctx, look, st);
}
const CROWD_CH: CharacterName[] = ['woman', 'man', 'kid', 'villager', 'elder', 'businessman', 'woman', 'man'];
const CROWD_TOP = ['#F59C8E', '#7EA8F3', '#9FD8BA', '#FFD97A', '#C9C3F6', '#F3B37A', '#8FD3E8', '#E8A0C8'];
/** tokoh pendukung: orang-orang berjalan beriringan dari kiri/kanan (atau dari pintu set kedua ke pintu set utama), atau berdiri mengobrol di latar */
function drawCrowd(ctx: Ctx, F: Frame, sc: Scene, t: number) {
  const cr = sc.crowd!; const n = clamp(cr.n ?? 4, 2, 7); const lead = sc.actors.find(a => a.kind === 'person')?.character;
  const chars = CROWD_CH.filter(c => c !== lead); const base = (F.v ? 1.1 : 1) * F.u * (RS.mode === 'stick' ? 1.15 : 1) * .62; const y = F.floor - 50 * F.u;
  const at = cr.at ?? sc.start + .4;
  for (let k = 0; k < n; k++) {
    const ch = chars[k % chars.length]; const look: Look = { ...(PRESETS[ch] ?? PRESETS.man), top: RS.mode === 'flat' || RS.mode === 'paper' ? CROWD_TOP[(k * 3) % CROWD_TOP.length] : undefined } as Look;
    let x: number, walking = cr.mode === 'walk', alpha = 1, dir = 1;
    if (cr.mode === 'walk') {
      const fromLeft = sc.stage2 ? sc.stage2.side === 'left' : (cr.from ?? 'left') === 'left'; dir = fromLeft ? 1 : -1;
      const x0 = sc.stage2 ? stageDoor(F, sc.stage2)[0] : fromLeft ? -150 * F.u : F.W + 150 * F.u;
      const x1 = sc.stage && sc.stage2 ? stageDoor(F, sc.stage)[0] : fromLeft ? F.W + 150 * F.u : -150 * F.u;
      const t0 = at + k * .5; const dur = Math.max(2, Math.min(4.2, sc.end - at - n * .5)); const p = seg(t, t0, t0 + dur); if (p <= 0) continue;
      x = lerp(x0, x1, p); if (sc.stage2) alpha = Math.min(seg(p, 0, .1), 1 - seg(p, .9, 1)); if (p >= 1) continue;
    } else { const xs = [.14, .86, .32, .68, .05, .95, .5]; x = F.W * xs[k % xs.length]; dir = x < F.W / 2 ? 1 : -1; if (t < at + k * .3) continue; alpha = seg(t, at + k * .3, at + k * .3 + .4); }
    const pose: PoseName = walking ? 'walk' : (['wave', 'point', 'idle', 'think', 'present'] as PoseName[])[(k + Math.floor(t / 2.2)) % 5];
    const st: CharState = { pose, prevPose: pose, poseK: 1, expr: cr.emote && k % 2 === 0 ? (EMOTE_EXPR[cr.emote] as ExprName) : k % 3 ? 'happy' : 'talk', look: [dir, 0], blink: blink(t, k * .9), mouth: walking ? 0 : Math.abs(Math.sin(t * 9 + k)) * (k % 2), walkPhase: t * 9 + k * 1.7, walking, running: false, t: t + k };
    const s = base * (1 - .05 * (k % 3));
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y - 262 * s + (walking ? Math.abs(Math.sin(st.walkPhase)) * -6 : 0)); ctx.scale(s * dir, s); drawBody(ctx, look, ch, st); ctx.restore();
    if (cr.emote && !RS.cave && k % 2 === 0) { ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y - 262 * s); ctx.scale(s, s); emoteOn(ctx, look, cr.emote, t + k, t - at - k * .3, dir); ctx.restore(); }
  }
}
/** kursi/sofa (duduk) atau meja + laptop (mengetik); 'back' digambar di belakang tokoh, 'front' di depan */
function drawSeat(ctx: Ctx, pose: string, layer: 'back' | 'front', t: number) {
  const paper = RS.mode === 'paper', stick = RS.mode === 'stick', wb = RS.mode === 'whiteboard';
  const wood = stickLineBg() ? '#FFFFFF' : paper ? '#C98B5A' : '#C88B5E', sofa = stickLineBg() ? '#FFFFFF' : paper ? '#6FA3C9' : '#7FA7E8';
  if (pose === 'ride' || pose === 'steer') return; // jok motor / mobil digambar oleh chores
  if (pose === 'eat' || pose === 'write') { // kursi (meja digambar oleh chores)
    if (layer === 'back') { rect(ctx, -170, -40, 340, 200, 30, wood); rect(ctx, -200, 150, 400, 40, 14, shade(wood, -.1)); } return; }
  if (pose === 'type') {
    if (layer === 'back') { rect(ctx, -190, 150, 380, 40, 14, shade(sofa, -.1)); return; }
    // meja
    rect(ctx, -330, 150, 660, 44, 10, wood); rect(ctx, -300, 194, 40, 70, 6, shade(wood, -.15)); rect(ctx, 260, 194, 40, 70, 6, shade(wood, -.15));
    // laptop dari belakang (layar menghadap tokoh)
    rect(ctx, -150, 20, 300, 140, 16, wb ? '#FFFFFF' : stick ? '#FFFFFF' : '#5B6270'); circ(ctx, 0, 88, 20, stick || wb ? null : '#E8ECF4', stick || wb ? C.O : null as any, 6);
    ctx.save(); ctx.globalAlpha *= .35 + .25 * Math.sin(t * 3); if (!stick && !wb) { ctx.fillStyle = '#BFE3F5'; ctx.fillRect(-170, 6, 340, 12); } ctx.restore();
    rect(ctx, -170, 150, 340, 14, 6, wb || stick ? '#FFFFFF' : '#3D424C');
    return;
  }
  if (layer === 'back') { rect(ctx, -230, -120, 460, 300, 60, sofa); return; }
  rect(ctx, -270, 150, 540, 110, 40, shade(sofa, -.08)); rect(ctx, -300, 60, 80, 200, 36, sofa); rect(ctx, 220, 60, 80, 200, 36, sofa);
}

// ===================== Benda =====================
function drawFace(ctx: Ctx, t: number, ph: number) {
  if (blink(t, ph)) { line(ctx, 'M-48,0 L-24,0', 7); line(ctx, 'M24,0 L48,0', 7); }
  else { circ(ctx, -36, 0, 12, C.O, false); circ(ctx, 36, 0, 12, C.O, false); circ(ctx, -32, -4, 4, C.white, false); circ(ctx, 40, -4, 4, C.white, false); }
  sh(ctx, 'M-18,26 Q0,48 18,26 Z', C.O, true, 4);
  ctx.save(); ctx.globalAlpha *= .7; ell(ctx, -64, 22, 14, 8, C.coral, false); ell(ctx, 64, 22, 14, 8, C.coral, false); ctx.restore();
}
function drawProp(ctx: Ctx, F: Frame, a: Actor, t: number, sc: Scene) {
  const t0 = a.enterAt ?? sc.start; const lt = t - t0; const dur = sc.end - t0; const progress = clamp(lt / Math.max(.5, dur));
  const anim = (a.anim ?? 'none') as string; const fn = hasProp(a.name) ? propFn(a.name!) : undefined; if (!fn) return;
  let [x, y] = slotPos(F, a.slot, 'prop');
  let s = (a.size ?? 1) * F.u * (PROP_SIZE[a.name ?? ''] ?? .9), rot = a.rotate ?? 0, sx = a.flip ? -1 : 1, sy = 1, alpha = 1;
  switch (anim) {
    case 'pop': s *= easeBack(seg(lt, 0, .35)); break;
    case 'float': y += Math.sin(t * 2) * 12 * F.u; break;
    case 'fly-lr': x = lerp(-.3 * F.W, 1.3 * F.W, progress); break;
    case 'fly-rl': x = lerp(1.3 * F.W, -.3 * F.W, progress); sx *= -1; break;
    case 'drop': { const k = seg(lt, 0, .6); y = lerp(-.3 * F.H, y, easeOut(k)); if (k >= 1) { const q = Math.exp(-(lt - .6) * 8) * Math.sin((lt - .6) * 25); sy = 1 - .15 * q; sx *= 1 + .15 * q; } break; }
    case 'pulse': s *= 1 + .06 * Math.sin(t * 6); break;
    case 'shake': rot += Math.sin(t * 40) * 5 * (1 - seg(lt, .2, .9)); break;
    case 'spin': rot += lt * 90; break;
    case 'grow': s *= easeOut(seg(lt, 0, .8)); break;
    case 'sink': y += easeIO(seg(lt, .3, dur - .2)) * .35 * F.H; alpha = 1 - seg(lt, dur - .8, dur); break;
    case 'rise': y = lerp(y + .3 * F.H, y, easeOut(seg(lt, 0, 1.2))); break;
    case 'vanish': { const v = seg(lt, .4, 1); alpha = v >= 1 ? 0 : v > 0 ? (Math.floor(lt * 16) % 2 ? 1 : .15) : 1; break; }
    case 'bounce': { const b = Math.abs(Math.sin(t * 4)); y -= b * 40 * F.u; sy = 1 - .08 * (1 - b); sx *= 1 + .06 * (1 - b); break; }
    case 'fly-in-left': { const k = seg(lt, 0, .7); x = lerp(-.35 * F.W, x, easeOut(k)); rot += (1 - easeOut(k)) * -25; break; }
    case 'fly-in-right': { const k = seg(lt, 0, .7); x = lerp(1.35 * F.W, x, easeOut(k)); rot += (1 - easeOut(k)) * 25; break; }
    case 'spin-in': { const k = seg(lt, 0, .6); s *= easeBack(k); rot += (1 - easeOut(k)) * 360; break; }
    case 'swing-in': { const k = seg(lt, 0, 1.2); s *= easeBack(seg(lt, 0, .3)); rot += Math.sin(lt * 9) * 22 * (1 - k); break; }
  }
  const ex = a.exit ? (a.exitAt ?? sc.end) : null;
  if (ex != null && a.exit) { const k = easeIO(seg(t, ex - .45, ex)); if (k > 0) switch (a.exit) {
    case 'shrink': s *= 1 - k; break; case 'slide-left': x = lerp(x, -.4 * F.W, k); break; case 'slide-right': x = lerp(x, 1.4 * F.W, k); break;
    case 'fly-up': y = lerp(y, -.4 * F.H, k); rot += k * 20; break; case 'drop-down': y = lerp(y, 1.4 * F.H, k); rot -= k * 30; break; case 'spin-out': s *= 1 - k; rot += k * 300; break; } }
  if (a.on === 'table' && RS.mode === 'flat' && !(RS as any).map) {
    // meja kecil di lantai; benda berdiri di atasnya
    const tx = slotPos(F, a.slot, 'prop')[0], ty = F.floor, tk = F.u * (F.v ? .95 : .85), top = ty - 330 * tk;
    if (LY(3)) { ctx.save(); ctx.globalAlpha *= alpha; withT(ctx, tx, ty, 0, tk, () => { ell(ctx, 0, 0, 190, 18, '#00000022', false);
      rect(ctx, -150, -300, 26, 300, 6, '#A9714A'); rect(ctx, 124, -300, 26, 300, 6, '#A9714A'); rect(ctx, -140, -120, 280, 20, 6, '#B98157');
      rect(ctx, -185, -335, 370, 44, 14, '#C98B5A'); rect(ctx, -170, -330, 340, 12, 6, '#E0A877', false); }); ctx.restore(); }
    const dy = y - slotPos(F, a.slot, 'prop')[1]; s *= .62; y = top - (PROP_FOOT[a.name ?? ''] ?? 200) * s + dy;
  } else if (a.slot.startsWith('ground')) y -= (PROP_FOOT[a.name ?? ''] ?? 200) * s;
  if (a.alive) { const hop = Math.max(0, Math.sin(t * 3.2)), land = Math.max(0, -Math.sin(t * 3.2)); y -= hop * 30 * F.u; sy *= 1 + .08 * hop - .1 * land; sx *= 1 - .05 * hop + .08 * land; }
  if (s <= .001 || alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(rot * Math.PI / 180); ctx.scale(s * sx, s * sy);
  fn(ctx, t, { color: a.color, progress, inside: a.inside });
  if (a.alive) { ctx.scale(sx < 0 ? -1 : 1, 1); ctx.scale(1.2, 1.2); drawFace(ctx, t, x * .001); }
  ctx.restore();
  if (a.label) propLabel(ctx, F, a.label, x, y + (a.slot.startsWith('ground') ? (PROP_FOOT[a.name ?? ''] ?? 200) : 230) * s + 30 * F.u, seg(lt, .35, .75) * alpha);
}
/** papan nama di bawah benda */
export function propLabel(ctx: Ctx, F: Frame, text: string, x: number, y: number, k: number, size = 46) {
  if (k <= 0) return; const sz = size * F.u; ctx.save(); ctx.font = `800 ${sz}px "Fredoka", "Poppins", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text.toUpperCase()).width + sz * 1.1, h = sz * 1.5; x = clamp(x, w / 2 + 16, F.W - w / 2 - 16);
  ctx.translate(x, y); const e = easeBack(k); ctx.scale(e, e);
  const map = RS.mode === 'flat' && (RS as any).map;
  ctx.fillStyle = map ? 'rgba(59,42,26,.9)' : RS.mode === 'whiteboard' ? 'rgba(0,0,0,0)' : '#1F2A44'; ctx.strokeStyle = map ? '#C9922E' : '#FFFFFF'; ctx.lineWidth = 5 * F.u;
  ctx.beginPath(); (ctx as any).roundRect(-w / 2, -h / 2, w, h, h / 2.4); ctx.fill(); if (RS.mode !== 'whiteboard') ctx.stroke();
  ctx.fillStyle = map ? '#F6E7C6' : RS.mode === 'whiteboard' ? WBP.ink : '#FFD84D'; ctx.fillText(text.toUpperCase(), 0, sz * .06); ctx.restore();
}

// ===================== Kamera & adegan =====================
/** kamera wayang: penonton di depan kelir — lebar & tenang, mendekat pelan ke yang bicara, bergetar saat senjata beradu, ikut naik saat terbang */
function wayangCam(F: Frame, sc: Scene, t: number): { z: number; cx: number; cy: number; r?: number } {
  const mx = F.W / 2, my = F.H / 2; let z = F.v && !sc.duel ? 1.08 : 1, cx = mx, cy = my + (F.v ? (sc.duel ? .03 : .05) * F.H : 0);
  const sp = sc.actors.find(a => a.kind === 'person' && a.speak); const big = sc.actors.some(a => a.giant || a.mount === 'elephant');
  if (sp && !sc.duel) { const k = easeIO(seg(t, sc.start + .6, Math.min(sc.end, sc.start + 3.8))); const [px] = slotPos(F, sp.slot, 'person'); z *= 1 + (big ? .04 : .1) * k; cx = lerp(cx, px, .35 * k); cy = lerp(cy, cy + .02 * F.H, k); }
  else if (sc.camera === 'dolly-in' && !sc.duel) { const k = easeIO(seg(t, sc.start + .5, sc.end)); z *= 1 + .06 * k; }
  if (sc.actors.some(a => a.fly)) { const k = easeIO(seg(t, sc.start + .2, sc.start + 1.6)); z = lerp(z, .96, k); cy = lerp(cy, my - .06 * F.H, k); }
  if (sc.duel) for (const h of duelHits(sc)) { const d = t - h; if (d > -.02 && d < .3) { const a = (1 - d / .3) * 9 * F.u; cx += Math.sin(d * 90) * a; cy += Math.cos(d * 70) * a * .6; } }
  return { z, cx, cy };
}
function cameraOf(F: Frame, sc: Scene, t: number) {
  if (RS.wayang) return wayangCam(F, sc, t);
  const mv = sc.camera ?? 'static'; const at = sc.cameraAt ?? sc.start + .4; const fa = sc.focus ? sc.actors.find(a => a.slot === sc.focus) : undefined;
  let focus: [number, number] = sc.focus ? slotPos(F, sc.focus, fa?.kind ?? 'prop') : [F.W / 2, F.H / 2];
  if (fa?.kind === 'person') focus = [focus[0], F.floor - 520 * F.u];
  const k = easeIO(seg(t, at, at + 1.6)); const mx = F.W / 2, my = F.H / 2;
  if (mv === 'action') { // kamera ikut aksi: mendekat pelan ke titik kegiatan (wajan, wajah saat menelepon, ...)
    const p = sc.actors.find(a => a.kind === 'person' && a.chore);
    if (p) { const [px, py, z1] = actionPoint(F, p); const q = easeIO(seg(t, sc.start + .9, sc.start + 2.9)); const z = lerp(1, z1, q);
      const hw = F.W / 2 / z, hh = F.H / 2 / z; return { z, cx: clamp(lerp(mx, px, q), hw, F.W - hw), cy: clamp(lerp(my, py, q), hh, F.H - hh) }; }
    return { z: lerp(1, 1.15, k), cx: lerp(mx, focus[0], k * .5), cy: lerp(my, focus[1], k * .5) };
  }
  switch (mv) {
    case 'dolly-in': return { z: lerp(1, 1.15, k), cx: lerp(mx, focus[0], k * .5), cy: lerp(my, focus[1], k * .5) };
    case 'dolly-out': return { z: lerp(1.2, 1, k), cx: lerp(focus[0], mx, k), cy: lerp(focus[1], my, k) };
    case 'push': return { z: lerp(1, 1.5, k), cx: lerp(mx, focus[0], k), cy: lerp(my, focus[1], k) };
    case 'pan-left': case 'pan-right': { const p = easeIO(seg(t, sc.start, sc.end)); const d = (mv === 'pan-left' ? 1 : -1) * .07 * F.W; return { z: 1.16, cx: mx + lerp(d, -d, p), cy: my }; }
    case 'tilt-up': { const p = easeIO(seg(t, sc.start, sc.end)); return { z: 1.14, cx: mx, cy: lerp(my + .06 * F.H, my - .05 * F.H, p) }; }
    case 'orbit': { const p = seg(t, sc.start, sc.end); const th = lerp(-1.2, 1.2, easeIO(p)); const fx = sc.focus ? focus[0] : mx, fy = sc.focus ? focus[1] : my;
      return { z: 1.22 + .06 * Math.sin(p * Math.PI), cx: lerp(mx, fx, .6) + Math.sin(th) * .06 * F.W, cy: lerp(my, fy, .6) + Math.cos(th) * .02 * F.H, r: Math.sin(th) * 3.5 }; }
    case 'zoom-fast': { const q = easeOut(seg(t, at, at + .35)); return { z: lerp(1, 1.32, q), cx: lerp(mx, focus[0], q * .7), cy: lerp(my, focus[1], q * .7) }; }
    default: return { z: 1, cx: mx, cy: my };
  }
}
const FACE_CHORES = new Set(['call', 'brush', 'eat', 'shower', 'phone']); const BODY_CHORES = new Set(['ride', 'tv', 'sleep', 'pray', 'study', 'jog', 'drive', 'laptop']);
/** titik aksi tokoh yang sedang berkegiatan (layar) + besar zoom */
function actionPoint(F: Frame, a: Actor): [number, number, number] {
  const look: Look = { ...(PRESETS[a.character ?? 'man'] ?? PRESETS.man), ...(a.look ?? {}) };
  const [x] = slotPos(F, a.slot, 'person'); const side = a.slot !== 'center';
  const s = (F.v ? (side ? 1.1 : 1.25) : 1) * F.u * (a.size ?? 1) * (look.scale ?? 1); const fl = a.flip ? -1 : 1; const hip = F.floor - 262 * s;
  const c = a.chore!;
  if (c === 'feed') return [x + fl * 260 * s, hip - 160 * s, 1.3];
  if (c === 'sleep' || c === 'cry') { const [hx, hy] = personHead(F, a); return [hx + fl * 120 * s, hy + 60 * s, 1.3]; }
  if (FACE_CHORES.has(c)) { const [hx, hy] = personHead(F, a); return [hx + fl * 40 * s, hy + 90 * s, 1.45]; }
  if (c === 'ride' || c === 'drive') return [x + fl * 40 * s, hip - 80 * s, 1.12];
  if (BODY_CHORES.has(c)) return [x + fl * 90 * s, hip - 120 * s + (CHORE_SEATED.has(c) ? 120 * s : 0), 1.22];
  return [x + fl * 170 * s, hip - 90 * s, 1.35];
}
function applyCam(ctx: Ctx, F: Frame, c: { z: number; cx: number; cy: number; r?: number }, depth: number) {
  const z = 1 + (c.z - 1) * depth; ctx.translate(F.W / 2, F.H / 2); if (c.r) ctx.rotate(c.r * depth * Math.PI / 180); ctx.scale(z, z); ctx.translate(-lerp(F.W / 2, c.cx, depth), -lerp(F.H / 2, c.cy, depth));
}
/** kotak perkiraan aktor (untuk efek digambar) */
/** titik di atas kepala tokoh (untuk panah whiteboard), memperhitungkan ukuran, duduk & tidur */
function personHead(F: Frame, a: Actor): [number, number] {
  const look: Look = { ...(PRESETS[a.character ?? 'man'] ?? PRESETS.man), ...(a.look ?? {}) };
  let [x] = slotPos(F, a.slot, 'person'); const side = a.slot !== 'center';
  const s = (F.v ? (side ? 1.1 : 1.25) : 1) * F.u * (a.size ?? 1) * (look.scale ?? 1); const flip = a.flip ? -1 : 1;
  if (a.chore === 'sleep' || a.chore === 'cry') { const k = (F.v ? .62 : .72) * (RS.mode === 'whiteboard' ? 1.3 : 1); return [x - flip * 290 * s * k, F.floor - 205 * s * k - 150 * s * k]; }
  const hs = look.head ?? 1; const sit = a.chore && CHORE_SEATED.has(a.chore) ? 120 * s : 0;
  return [x, F.floor - (262 + 330 + 150 * hs) * s + sit];
}
function actorBox(F: Frame, a: Actor): [number, number, number, number] {
  const [x, y] = slotPos(F, a.slot, a.kind);
  if (a.kind === 'person') {
    const shot = a.shot ?? 'full'; const s = F.u * (a.size ?? 1) * 1.2 * (shot === 'medium' ? 1.6 : shot === 'close' ? 2.4 : 1);
    const cx = shot === 'full' ? x : F.W / 2; const w = 600 * s, h = 780 * s; return [cx - w / 2, F.floor - h + (shot === 'full' ? 0 : 400 * s), w, h];
  }
  const s = F.u * (a.size ?? 1) * (PROP_SIZE[a.name ?? ''] ?? .9); const hw = 300 * s; let cy = y; if (a.slot.startsWith('ground')) cy -= (PROP_FOOT[a.name ?? ''] ?? 200) * s;
  return [x - hw, cy - hw, hw * 2, hw * 2];
}
/** tangan memegang spidol (whiteboard) — ujung spidol di (x,y) */
function drawPenHand(ctx: Ctx, F: Frame, x: number, y: number, t: number) {
  rawDraw(() => withT(ctx, x + Math.sin(t * 40) * 3 * F.u, y, -32, F.u * .78, () => {
    if (WBP.white) { sh(ctx, 'M-14,-2 L0,-30 L14,-2Z', '#262A36', true, 3); rect(ctx, -18, -4, 36, 200, 8, '#2F6FD6', true, 4); rect(ctx, -20, 150, 40, 70, 8, '#262A36', true, 4); } // spidol
    else rect(ctx, -16, -4, 32, 150, 10, '#F4F2EA', '#BDB8A8', 3); // kapur
    sh(ctx, 'M-70,120 Q-90,60 -40,40 Q0,30 40,60 Q90,90 90,170 Q100,260 40,330 L-80,380 Q-140,300 -120,220 Q-110,160 -70,120Z', '#F1C7A6', true, 5);
    line(ctx, 'M-40,70 Q-10,80 20,100 M-56,110 Q-20,120 16,140 M-66,150 Q-30,160 8,180', 4);
    sh(ctx, 'M-80,380 L40,330 L120,640 L-40,700Z', '#6A93E6', true, 5);
  }));
}
export function drawScene(ctx: Ctx, plan: Plan, sc: Scene, t: number) {
  const F = frameOf(plan.orientation);
  if (sc.interact && (RS.mode === 'flat' || RS.mode === 'paper')) { if (RS.wayang && LY(1)) drawWayangSet(ctx, F, sc.bg, t); if (LY(3)) drawInteract(ctx, F, sc, t); return; }
  const cam = cameraOf(F, sc, t);
  let col = sc.bgColor; for (const b of sc.beats ?? []) if (t >= b.t) col = b.color;
  if (LY(1)) { ctx.save(); applyCam(ctx, F, cam, sc.set ? .7 : .45); RS.bg = true; BGX.bare = !!sc.bare; BGX.variant = sc.bgVar ?? 0; try { if (sc.set) drawWideBg(ctx, F, sc, t, col); else if (RS.wayang) drawWayangSet(ctx, F, sc.bg, t); else { if (sc.bgFlip && RS.mode === 'flat') { ctx.translate(F.W, 0); ctx.scale(-1, 1); } (BG[sc.bg] ?? BG.plain)(ctx, F, t, col); } if (sc.mess && !RS.wayang) drawMess(ctx, F, t); if (sc.tod || sc.rain) todTint(ctx, F, sc, true); } finally { RS.bg = false; BGX.bare = false; BGX.variant = 0; } ctx.restore(); }
  if (RS.layer === 1) return;
  ctx.save(); applyCam(ctx, F, cam, 1);
  if (RS.wayang && sc.kayon && LY(3)) drawKayonFx(ctx, F, sc.kayon, t, Math.min(easeOut(seg(t, sc.start, sc.start + .8)), 1 - easeIO(seg(t, sc.end - .5, sc.end))), drawGunungan);
  if (sc.stage2 && LY(3)) drawStage(ctx, F, sc.stage2, t);
  if (sc.stage && LY(3)) drawStage(ctx, F, sc.stage, t);
  if (sc.crowd && LY(2)) drawCrowd(ctx, F, sc, t);
  const bubble = (a: Actor) => (a.name === 'thought' || a.name === 'speech') ? 2 : a.kind === 'person' ? 1 : 0;
  const ordered = sc.actors.map((a, i) => ({ a, i })).sort((p, q) => bubble(p.a) - bubble(q.a) || p.i - q.i).map(p => p.a);
  const wbMode = RS.mode === 'whiteboard'; let pen: [number, number] | null = null; let auto = 0;
  for (const a of ordered) {
    const t0 = a.enterAt ?? sc.start; if (t < t0) continue;
    const outAnim = ((a.anim ?? '') as string).startsWith('walk-out') || a.anim === 'vanish';
    if (a.exitAt != null && t > a.exitAt && !outAnim) continue;
    if (wbMode) {
      // whiteboard: benda/tokoh "digambar" kiri→kanan oleh tangan berspidol
      const rs = a.enterAt ?? (sc.start + .1 + (auto++) * .85); const k = seg(t, rs, rs + .9);
      if (k <= 0) continue;
      const doorLead = sc.stage?.enterAt != null && a === sc.actors.find(q => q.kind === 'person');
      if (k < 1 && !doorLead) {
        const [bx, by, bw, bh] = actorBox(F, a);
        ctx.save(); ctx.beginPath(); ctx.rect(bx - 20, by - 20, (bw + 40) * k, bh + 40); ctx.clip();
        if (a.kind === 'person') drawPerson(ctx, F, a, t, sc); else drawProp(ctx, F, a, t, sc);
        ctx.restore();
        const zig = Math.abs(((k * 7) % 2) - 1); pen = [bx + bw * k, by + bh * (.15 + .7 * zig)];
        continue;
      }
    }
    if (a.kind === 'person') drawPerson(ctx, F, a, t, sc); else if (LY(bubble(a) ? 4 : 3)) drawProp(ctx, F, a, t, sc);
  }
  if (pen) drawPenHand(ctx, F, pen[0], pen[1], t);
  if (sc.tod && LY(2)) todTint(ctx, F, sc, false);
  if ((sc.fg === 'desk' || sc.fg === 'counter') && LY(4)) FG[sc.fg](ctx, F, t);
  if (sc.duel && RS.wayang && LY(5)) drawDuelClash(ctx, F, sc, t);
  ctx.restore();
  if (sc.fg && sc.fg !== 'none' && sc.fg !== 'desk' && sc.fg !== 'counter' && LY(4)) { ctx.save(); applyCam(ctx, F, cam, 1.6); RS.bg = true; try { FG[sc.fg]?.(ctx, F, t); } finally { RS.bg = false; } ctx.restore(); }
  if (sc.rain === 'out' && LY(5)) drawRain(ctx, F, t);
}

/** suasana waktu (flat): malam = latar biru gelap + cahaya lampu hangat; senja = jingga. bg=true untuk lapisan latar, false = tokoh sedikit ikut gelap */
function todTint(ctx: Ctx, F: Frame, sc: Scene, bg: boolean) {
  const big = (fill: string) => { ctx.fillStyle = fill; ctx.fillRect(-F.W * 2, -F.H * 2, F.W * 5, F.H * 5); };
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  if (sc.tod === 'night') { ctx.globalAlpha = bg ? .62 : .22; big('#3B437E'); }
  else if (sc.tod === 'dusk') { ctx.globalAlpha = bg ? .38 : .12; big('#F29A5C'); }
  else if (sc.rain && bg) { ctx.globalAlpha = sc.rain === 'in' ? .28 : .32; big('#7F8DB0'); }
  ctx.restore();
  if (sc.tod === 'night' && bg) { // lampu ruangan menyala
    ctx.save(); ctx.globalCompositeOperation = 'screen'; const x = F.W * .5, y = F.floor - 700 * F.u, r = 900 * F.u;
    const g = ctx.createRadialGradient(x, y, 10, x, y, r); g.addColorStop(0, 'rgba(255,200,120,.45)'); g.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  }
}
/** butir hujan di layar (koordinat layar) */
function drawRain(ctx: Ctx, F: Frame, t: number) {
  ctx.save(); ctx.strokeStyle = 'rgba(220,235,255,.7)'; ctx.lineWidth = 3 * F.u; ctx.lineCap = 'round'; ctx.beginPath();
  for (let i = 0; i < 90; i++) { const x = ((i * 137.5) % F.W + t * 60) % F.W, y = ((i * 263.1) % F.H + t * 1500) % (F.H + 80) - 40; ctx.moveTo(x, y); ctx.lineTo(x - 10 * F.u, y + 46 * F.u); }
  ctx.stroke(); ctx.restore();
}
/** latar luas: ruang-ruang berjejer; kamera bergeser dari ruang from → to */
function drawWideBg(ctx: Ctx, F: Frame, sc: Scene, t: number, col?: string) {
  const S = sc.set!; const px = lerp(S.from, S.to, easeIO(seg(t, sc.start, sc.start + SET_PAN)));
  for (let k = 0; k < S.rooms.length; k++) {
    const off = (k - px) * F.W; if (Math.abs(off) > F.W * 1.6) continue;
    ctx.save(); ctx.translate(off, 0); ctx.beginPath(); ctx.rect(k === 0 ? -F.W * 2 : 0, -F.H * 2, (k === 0 ? F.W * 2 : 0) + (k === S.rooms.length - 1 ? F.W * 3 : F.W), F.H * 5); ctx.clip();
    if (RS.wayang) drawWayangSet(ctx, F, S.rooms[k], t); else (BG[S.rooms[k]] ?? BG.plain)(ctx, F, t, k === S.to ? col : undefined); ctx.restore();
  }
  if (!RS.wayang) for (let k = 1; k < S.rooms.length; k++) { const off = (k - px) * F.W; if (Math.abs(off - F.W / 2) > F.W) continue; ctx.save(); ctx.translate(off, 0); seamDivider(ctx, F, !!S.outdoor, t, k); ctx.restore(); }
}
/** sambungan antar ruang: dinding berpintu (dalam ruang) atau pohon/tiang (luar ruang) */
function seamDivider(ctx: Ctx, F: Frame, outdoor: boolean, t: number, k: number) {
  const fl = F.floor, u = F.u;
  if (outdoor) { withT(ctx, 0, fl - 330 * u, 0, 1.25 * u, () => (PROPS_ALL[RS.cave ? 'big-tree' : k % 2 ? 'tree' : 'big-tree'] ?? PROPS_ALL.tree)(ctx, t, { progress: 1 })); return; }
  const wall = stickLineBg() || RS.mode === 'whiteboard' ? '#FFFFFF' : RS.mode === 'paper' ? '#E9D9BC' : '#F3E6D3';
  rect(ctx, -70 * u, -F.H, 140 * u, F.H + fl, 0, wall); fl_(ctx, -70 * u, fl);
  rect(ctx, -58 * u, fl - 620 * u, 116 * u, 620 * u, 8, stickLineBg() ? '#FFFFFF' : '#B98A5E');
}
function fl_(ctx: Ctx, x: number, y: number) { line(ctx, `M${x},${y} L${-x},${y}`, 6); }

// ===================== Set besar interaktif =====================
/** pintu realistis (gaya flat, rumah & toko): ukuran, posisi gagang, waktu buka/tutup */
function realDoor(st: StageSpec) { return (RS.mode === 'flat' || RS.mode === 'whiteboard') && (st.kind === 'house' || st.kind === 'store'); }
/** benda: versi ikon sketchnote di gaya whiteboard bila ada */
function propFn(name: string) { return (RS.wayang && WAYANG_PROPS[name]) || (RS.mode === 'whiteboard' && (WB_PROPS[name] || WB_HOME[name])) || PROPS_ALL[name]; }
const hasProp = (name?: string) => !!name && (!!PROPS_ALL[name] || (RS.wayang && !!WAYANG_PROPS[name]));
function doorGeom(F: Frame, st: StageSpec) { const [x, y] = stageDoor(F, st); const k = F.u * (st.small ? .8 : 1); const w = (st.kind === 'store' ? 290 : 260) * k, h = 560 * k; const hand = st.side === 'left' ? 1 : -1; return { x, y, w, h, hand, hx: x + hand * w * .32 }; }
function doorState(st: StageSpec, t: number) {
  if (st.enterAt == null) return { open: 0, handle: 0 }; const u = t - st.enterAt;
  if (st.mode === 'exit') return { open: easeIO(seg(u, .15, .65)) - easeIO(seg(u, 1.75, 2.25)), handle: seg(u, 0, .15) - seg(u, .3, .4) };
  return { open: easeIO(seg(u, 1.3, 1.8)) - easeIO(seg(u, 2.75, 3.25)), handle: seg(u, 1.12, 1.3) - seg(u, 1.5, 1.6) };
}
function drawRealDoor(ctx: Ctx, F: Frame, st: StageSpec, t: number, col: string) {
  const D = doorGeom(F, st); const { open, handle } = doorState(st, t); const u = F.u; const L = D.x - D.w / 2, T = D.y - D.h;
  rect(ctx, L - 16 * u, T - 16 * u, D.w + 32 * u, D.h + 16 * u, 8, shade(col, -.25)); // kusen
  // ruang dalam: gelap dengan cahaya lampu hangat
  ctx.save(); ctx.fillStyle = '#2A2238'; ctx.fillRect(L, T, D.w, D.h);
  if (open > 0) { const g = ctx.createRadialGradient(D.x, D.y - D.h * .35, 10, D.x, D.y - D.h * .35, D.h * .7); g.addColorStop(0, `rgba(255,214,140,${.55 * open})`); g.addColorStop(1, 'rgba(255,214,140,0)'); ctx.fillStyle = g; ctx.fillRect(L, T, D.w, D.h);
    ctx.fillStyle = `rgba(120,90,70,${.6 * open})`; ctx.fillRect(L, D.y - D.h * .12, D.w, D.h * .12); }
  ctx.restore();
  if (open > 0) { ctx.save(); ctx.globalAlpha = .28 * open; sh(ctx, `M${L},${D.y} L${L + D.w},${D.y} L${L + D.w + 90 * u},${D.y + 120 * u} L${L - 90 * u},${D.y + 120 * u}Z`, '#FFE7A8', false); ctx.restore(); }
  // daun pintu berputar pada engsel (terbuka ke dalam: sisi bebas menjauh & mengecil)
  const a = open * Math.PI * .47, hinge = D.x - D.hand * D.w / 2, free = hinge + D.hand * D.w * Math.cos(a), sq = D.h * .07 * Math.sin(a);
  const P = (fx: number, fy: number) => [lerp(hinge, free, fx), lerp(T, T + sq, fx) + fy * (D.h - lerp(0, 2 * sq, fx))] as const;
  const quad = (x0: number, y0: number, x1: number, y1: number) => { const q = [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)]; return `M${q.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L')}Z`; };
  const face = open > .55 ? shade(col, -.22) : col;
  sh(ctx, quad(0, 0, 1, 1), face);
  for (const [y0, y1] of [[.08, .44], [.54, .92]]) sh(ctx, quad(.16, y0, .84, y1), shade(face, .08), true, 4);
  if (open < .6) { // gagang tuas: turun saat ditekan
    const [hx, hy] = P(.84, .52); withT(ctx, hx, hy, D.hand * 0 + 32 * handle * D.hand, u * (1 - open * .5), () => { circ(ctx, 0, 0, 14, '#F4C542', true, 4); tube(ctx, `M0,0 L${-D.hand * 46},0`, C.O, 22); tube(ctx, `M0,0 L${-D.hand * 46},0`, '#F4C542', 13); });
  }
}
function stageDoor(F: Frame, st: StageSpec): [number, number] { const x = st.side === 'left' ? F.W * (st.small ? .25 : .32) : F.W * (st.small ? .75 : .68); return [x, F.floor]; }
/** rumah berpintu, toko bertulisan, kapal (bahtera), gua, gubuk — tokoh bisa berjalan ke pintunya lalu masuk */
function drawStage(ctx: Ctx, F: Frame, st: StageSpec, t: number) {
  if (RS.mode === 'whiteboard' && realDoor(st)) { drawSketchStage(ctx, F, st, t); return; }
  const [dx, fy] = stageDoor(F, st); const u = F.u; const stick = RS.mode === 'whiteboard' || stickLineBg();
  const open = st.enterAt != null ? easeIO(seg(t, st.enterAt + .6, st.enterAt + 1.1)) : 0;
  const rd = realDoor(st); const W = Math.min((st.kind === 'ark' ? 980 : rd ? 820 : 760) * u, F.W * (st.kind === 'ark' ? .9 : st.small ? .45 : rd ? .7 : .6)), H = rd ? (st.kind === 'house' ? 1150 : 980) * u * (st.small ? .8 : 1) : (st.kind === 'ark' ? 720 : 760) * u * (F.v ? .85 : 1) * (st.small ? .85 : 1); const x0 = dx - W / 2;
  const c1 = st.colors?.[0] ?? (stick ? '#FFFFFF' : '#F2D7A6'), c2 = st.colors?.[1] ?? (stick ? '#FFFFFF' : '#D9534F');
  const door = (w: number, h: number, colr: string) => { if (rd) { drawRealDoor(ctx, F, st, t, colr); return; } rect(ctx, dx - w / 2, fy - h, w, h, 10, '#2A2238'); ctx.save(); ctx.translate(dx - w / 2, fy - h); ctx.scale(1 - .85 * open, 1); rect(ctx, 0, 0, w, h, 10, colr); circ(ctx, w * .82, h * .52, 9 * u, stick ? null : '#F4C542', C.O as any, 4); ctx.restore(); };
  switch (st.kind) {
    case 'house': case 'hut': {
      const hut = st.kind === 'hut';
      rect(ctx, x0, fy - H * .62, W, H * .62, 8, hut ? (stick ? '#FFFFFF' : '#C9A06A') : c1);
      sh(ctx, `M${x0 - 50 * u},${fy - H * .6} L${dx},${fy - H} L${x0 + W + 50 * u},${fy - H * .6}Z`, hut ? (stick ? '#FFFFFF' : '#9C7A43') : c2);
      if (hut && !stick) for (let i = 1; i < 6; i++) line(ctx, `M${dx},${fy - H} L${x0 - 50 * u + i * (W + 100 * u) / 6},${fy - H * .6}`, 3);
      if (!hut) for (const wx of [x0 + W * .16, x0 + W * .84 - 150 * u]) { rect(ctx, wx, fy - H * .48, 150 * u, 130 * u, 8, stick ? '#FFFFFF' : '#BFE3F5'); line(ctx, `M${wx + 75 * u},${fy - H * .48} L${wx + 75 * u},${fy - H * .48 + 130 * u} M${wx},${fy - H * .48 + 65 * u} L${wx + 150 * u},${fy - H * .48 + 65 * u}`, 5); }
      door(170 * u, 300 * u, hut ? '#7A5A2E' : stick ? '#FFFFFF' : '#9A6B43'); break;
    }
    case 'store': {
      rect(ctx, x0, fy - H * .72, W, H * .72, 8, stick ? '#FFFFFF' : '#F7F7F2');
      // papan nama khas: dua warna bergaris
      const bh = 150 * u; rect(ctx, x0 - 20 * u, fy - H * .72 - bh, W + 40 * u, bh, 10, c1);
      if (!stick) { ctx.save(); ctx.fillStyle = c2; ctx.fillRect(x0 - 20 * u, fy - H * .72 - bh * .32, W + 40 * u, bh * .32); ctx.restore(); }
      ctx.save(); ctx.font = `900 ${bh * .52}px "Fredoka", "Poppins", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const txt = (st.text ?? 'TOKO').toUpperCase().slice(0, 18); const sc2 = Math.min(1, (W - 40 * u) / Math.max(1, ctx.measureText(txt).width));
      ctx.translate(dx, fy - H * .72 - bh * .6); ctx.scale(sc2, sc2); ctx.lineJoin = 'round'; ctx.lineWidth = bh * .08; ctx.strokeStyle = stick ? '#111' : '#FFFFFF'; ctx.fillStyle = stick ? '#111' : (st.ink ?? '#1D4F9C');
      if (!stick) ctx.strokeText(txt, 0, 0); ctx.fillText(txt, 0, 0); ctx.restore();
      for (const wx of [x0 + 30 * u, dx + 110 * u]) { rect(ctx, wx, fy - H * .58, W * .5 - 140 * u, H * .42, 6, stick ? '#FFFFFF' : '#CFE8F7'); for (let r = 1; r < 3; r++) line(ctx, `M${wx},${fy - H * .58 + r * H * .14} L${wx + W * .5 - 140 * u},${fy - H * .58 + r * H * .14}`, 4); }
      door(190 * u, 330 * u, stick ? '#FFFFFF' : '#BFE3F5'); break;
    }
    case 'ark': {
      const bob = Math.sin(t * 1.3) * 6 * u;
      ctx.save(); ctx.translate(0, bob);
      sh(ctx, `M${x0},${fy - H * .5} L${x0 + W},${fy - H * .5} L${x0 + W - 90 * u},${fy - 20 * u} L${x0 + 90 * u},${fy - 20 * u}Z`, stick ? '#FFFFFF' : '#9B6A3C');
      if (!stick) for (let i = 1; i < 4; i++) line(ctx, `M${x0 + 30 * u * i},${fy - H * .5 + i * 70 * u} L${x0 + W - 30 * u * i},${fy - H * .5 + i * 70 * u}`, 4);
      rect(ctx, x0 + W * .18, fy - H * .86, W * .64, H * .36, 8, stick ? '#FFFFFF' : '#B98252');
      sh(ctx, `M${x0 + W * .14},${fy - H * .86} L${dx},${fy - H} L${x0 + W * .86},${fy - H * .86}Z`, stick ? '#FFFFFF' : '#7E5230');
      for (let i = 0; i < 4; i++) circ(ctx, x0 + W * (.27 + i * .15), fy - H * .7, 22 * u, stick ? null : '#2A2238', C.O as any, 4);
      ctx.restore();
      // jembatan papan menuju pintu
      sh(ctx, `M${dx - 420 * u},${fy} L${dx - 60 * u},${fy - H * .5 + bob} L${dx + 20 * u},${fy - H * .5 + bob} L${dx - 340 * u},${fy}Z`, stick ? '#FFFFFF' : '#C9965E');
      break;
    }
    case 'cave': {
      sh(ctx, `M${x0 - 60 * u},${fy} Q${x0 - 40 * u},${fy - H * .9} ${dx},${fy - H} Q${x0 + W + 40 * u},${fy - H * .9} ${x0 + W + 60 * u},${fy}Z`, stick ? '#FFFFFF' : '#8C8479');
      sh(ctx, `M${dx - 170 * u},${fy} Q${dx - 170 * u},${fy - 380 * u} ${dx},${fy - 390 * u} Q${dx + 170 * u},${fy - 380 * u} ${dx + 170 * u},${fy}Z`, '#1E1A22');
      break;
    }
  }
}

/** whiteboard: rumah / toko sketsa — dinding berarsir bata, atap berarsir, cerobong berasap, pintu berengsel terbuka */
function drawSketchStage(ctx: Ctx, F: Frame, st: StageSpec, t: number) {
  const D = doorGeom(F, st); const { open, handle } = doorState(st, t); const u = F.u; const house = st.kind === 'house';
  const W = Math.min(720 * u, F.W * .6), H = (house ? 1000 : 900) * u * (st.small ? .8 : 1); const x0 = D.x - W / 2, fy = D.y;
  const c1 = accI(house ? 0 : 1), c2 = accI(house ? 6 : 3);
  withT(ctx, 0, 0, 0, 1, () => {
    if (house) {
      const wt = fy - H * .62;
      shape(ctx, `M${x0},${fy} L${x0 + W},${fy} L${x0 + W},${wt} L${x0},${wt}Z`, null, 7);
      for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) { const bx = x0 + 30 * u + c * W / 4 + (r % 2) * 50 * u, by = wt + 60 * u + r * 70 * u; if (Math.abs(bx + 40 * u - D.x) > D.w * .8 && bx + 80 * u < x0 + W) pen(ctx, `M${bx},${by} l${70 * u},0 l0,${30 * u}`, 3); }
      pen(ctx, `M${x0 + W * .7},${fy - H * .82} L${x0 + W * .7},${fy - H * 1.02} L${x0 + W * .82},${fy - H * 1.02} L${x0 + W * .82},${fy - H * .74}`, 7);
      for (let i = 0; i < 3; i++) { const k = (t * .35 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= 1 - k; pen(ctx, `M${x0 + W * .76 + Math.sin(k * 6 + i) * 30 * u},${fy - H * 1.06 - k * 260 * u} m-${40 * u},0 a${40 * u * (1 + k)},${30 * u * (1 + k)} 0 1,0 ${80 * u},0 a${40 * u * (1 + k)},${30 * u * (1 + k)} 0 1,0 -${80 * u},0`, 4); ctx.restore(); }
      shape(ctx, `M${x0 - 60 * u},${wt + 10 * u} L${D.x - (D.x - (x0 + W / 2))},${fy - H} L${x0 + W + 60 * u},${wt + 10 * u}Z`, c1, 7, 14, 30);
      const wx = D.hand > 0 ? x0 + W * .62 : x0 + W * .1; const wy = wt + 110 * u, ww = W * .28, wh = 230 * u;
      shape(ctx, `M${wx},${wy} l${ww},0 l0,${wh} l${-ww},0Z`, null, 6); hatch(ctx, `M${wx},${wy} l${ww},0 l0,${wh} l${-ww},0Z`, accI(1), 26 * u, -40, 3);
      pen(ctx, `M${wx + ww / 2},${wy} l0,${wh} M${wx},${wy + wh / 2} l${ww},0`, 5); shape(ctx, `M${wx - 14 * u},${wy + wh} l${ww + 28 * u},0 l${-12 * u},${46 * u} l${-ww - 4 * u},0Z`, c2, 5, 10);
      for (let i = 0; i < 4; i++) pen(ctx, `M${wx + 20 * u + i * ww / 4},${wy + wh} q${-10 * u},${-40 * u} ${10 * u},${-56 * u} m0,0 a${10 * u},${10 * u} 0 1,1 0.1,0`, 4, accI(i % 2 ? 5 : 0));
    } else {
      const top = fy - H * .72, bh = 160 * u;
      shape(ctx, `M${x0},${fy} L${x0 + W},${fy} L${x0 + W},${top} L${x0},${top}Z`, null, 7);
      shape(ctx, `M${x0 - 20 * u},${top - bh} L${x0 + W + 20 * u},${top - bh} L${x0 + W + 20 * u},${top} L${x0 - 20 * u},${top}Z`, null, 7);
      let d = `M${x0 - 30 * u},${top + 10 * u}`; const n = 8; for (let i = 0; i < n; i++) d += ` q${(W + 60 * u) / n / 2},${70 * u} ${(W + 60 * u) / n},0`; d += ` L${x0 + W + 30 * u},${top - 20 * u} L${x0 - 30 * u},${top - 20 * u}Z`; shape(ctx, d, c1, 6, 14, 90);
      ctx.save(); ctx.font = `400 ${bh * .62}px "Permanent Marker", "Patrick Hand", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const txt = (st.text ?? 'TOKO').toUpperCase().slice(0, 16); const sc2 = Math.min(1, (W - 40 * u) / Math.max(1, ctx.measureText(txt).width)); ctx.translate(D.x, top - bh * .5); ctx.scale(sc2, sc2); ctx.rotate(-.02); ctx.fillStyle = accI(0); ctx.fillText(txt, 0, 0); ctx.restore();
      const wx = D.hand > 0 ? x0 + 40 * u : D.x + D.w * .75, ww = W * .5 - D.w * .5 - 80 * u;
      shape(ctx, `M${wx},${top + 140 * u} l${ww},0 l0,${H * .38} l${-ww},0Z`, null, 6); for (let r = 1; r < 3; r++) pen(ctx, `M${wx},${top + 140 * u + r * H * .127} l${ww},0`, 4);
      for (let i = 0; i < 3; i++) shape(ctx, `M${wx + 30 * u + i * ww / 3},${top + 140 * u + H * .127} l${50 * u},0 l0,${-70 * u} l${-50 * u},0Z`, accI(i + 1), 4, 9);
    }
    // pintu: lubang gelap berarsir rapat + daun pintu berputar di engsel
    const L0 = D.x - D.w / 2, T = D.y - D.h;
    pen(ctx, `M${L0 - 16 * u},${fy} L${L0 - 16 * u},${T - 16 * u} L${L0 + D.w + 16 * u},${T - 16 * u} L${L0 + D.w + 16 * u},${fy}`, 8);
    const hole = `M${L0},${fy} L${L0},${T} L${L0 + D.w},${T} L${L0 + D.w},${fy}Z`;
    blank(ctx, hole); if (open > 0) { ctx.save(); ctx.globalAlpha *= open; hatch(ctx, hole, WBP.ink, 9, 60, 3); ctx.restore(); }
    const a = open * Math.PI * .47, hinge = D.x - D.hand * D.w / 2, free = hinge + D.hand * D.w * Math.cos(a), sq = D.h * .07 * Math.sin(a);
    const Pp = (fx: number, fy2: number) => [lerp(hinge, free, fx), lerp(T, T + sq, fx) + fy2 * (D.h - lerp(0, 2 * sq, fx))];
    const quad = (x0q: number, y0: number, x1: number, y1: number) => { const q = [Pp(x0q, y0), Pp(x1, y0), Pp(x1, y1), Pp(x0q, y1)]; return `M${q.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L')}Z`; };
    shape(ctx, quad(0, 0, 1, 1), c2, 7, 18, 70);
    pen(ctx, quad(.16, .08, .84, .44), 4); pen(ctx, quad(.16, .54, .84, .92), 4);
    if (open < .6) { const [hx, hy] = Pp(.84, .52); withT(ctx, hx, hy, 32 * handle * D.hand, u * (1 - open * .5), () => { shape(ctx, 'M14,0 A14,14 0 1,1 13.9,0Z', null, 4); pen(ctx, `M0,0 L${-D.hand * 46},0`, 10); }); }
    if (open > .3) { ctx.save(); ctx.globalAlpha *= open; pen(ctx, `M${D.x - D.w * .4},${fy + 30 * u} l${-50 * u},${30 * u} M${D.x},${fy + 34 * u} l0,${40 * u} M${D.x + D.w * .4},${fy + 30 * u} l${50 * u},${30 * u}`, 4, accI(3)); ctx.restore(); }
  });
}
/** kotak (layar) bangunan stage untuk animasi gambar tangan */
function stageBox(F: Frame, st: StageSpec): [number, number, number, number] { const D = doorGeom(F, st); const W = Math.min(720 * F.u, F.W * .6), H = (st.kind === 'house' ? 1000 : 900) * F.u * (st.small ? .8 : 1) * (st.kind === 'house' ? 1.12 : 1.2); return [D.x - W / 2 - 70 * F.u, D.y - H, W + 140 * F.u, H + 40 * F.u]; }

// ===================== Frame lengkap + transisi =====================
/** Judul besar (hook) di atas: "BARIS KECIL|BARIS BESAR" — huruf tebal membulat, garis gelap, bayangan, muncul memantul. */
function drawCaption(ctx: Ctx, F: Frame, text: string, lt: number) {
  if (lt < 0) return; const k = easeBack(seg(lt, 0, .32));
  const parts = text.split('|').map(x => x.trim()).filter(Boolean); const small = parts.length > 1 ? parts[0] : ''; const big = parts.length > 1 ? parts[1] : parts[0];
  const font = (sz: number) => `800 ${sz}px "Fredoka", "Baloo 2", "Poppins", "Arial Rounded MT Bold", system-ui, sans-serif`;
  const drawLine = (txt: string, y: number, size: number, col: string) => {
    ctx.save(); ctx.font = font(size); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const sc = Math.min(1, F.W * .9 / Math.max(1, ctx.measureText(txt).width)); ctx.translate(F.W / 2, y); ctx.scale(sc * k, sc * k);
    ctx.lineJoin = 'round'; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillText(txt, 0, size * .07);
    ctx.lineWidth = size * .16; ctx.strokeStyle = '#1F2A44'; ctx.strokeText(txt, 0, 0); ctx.fillStyle = col; ctx.fillText(txt, 0, 0); ctx.restore();
  };
  const u = F.u, base = F.v ? F.H * .2 : F.H * .17;
  if (small) drawLine(small.toUpperCase(), base - 105 * u, 76 * u, '#FFFFFF');
  drawLine(big.toUpperCase(), base, 150 * u, '#FFC93C');
}
/** kata penekanan bergaya stiker: huruf tebal warna mencolok, garis gelap, miring sedikit, muncul memantul */
function drawEmphasis(ctx: Ctx, F: Frame, text: string, lt: number, left: number, paper: boolean) {
  if (lt < 0) return; const k = easeBack(seg(lt, 0, .3)) * (1 - easeIO(seg(.3 - left, 0, .3)));
  if (k <= 0) return; let h = 0; for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const COLS = ['#FFD84D', '#FF6B8B', '#4FD1C5', '#7C9CFF', '#FF9F43', '#B6F36B']; const col = COLS[h % COLS.length];
  const rot = ((h >> 3) % 2 ? 1 : -1) * (3 + (h % 4)) + Math.sin(lt * 3) * 1.2;
  const words = text.toUpperCase().split(/\s+/); const size = (words.join(' ').length > 12 ? 104 : 128) * F.u;
  ctx.save(); ctx.font = `900 ${size}px "Fredoka", "Baloo 2", "Poppins", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lines = words.join(' ').length > 12 && words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [words.join(' ')];
  const wMax = Math.max(...lines.map(l => ctx.measureText(l).width)); const fit = Math.min(1, F.W * .86 / Math.max(1, wMax));
  ctx.translate(F.W / 2, F.v ? F.H * .15 : F.H * .17); ctx.rotate(rot * Math.PI / 180); ctx.scale(k * fit, k * fit); ctx.lineJoin = 'round';
  if (paper) { ctx.fillStyle = '#FBF6EA'; const bw = wMax + size * .7, bh = lines.length * size * 1.05 + size * .5; ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowOffsetY = 8; ctx.shadowBlur = 10; ctx.fillRect(-bw / 2, -bh / 2, bw, bh); ctx.shadowColor = 'transparent'; }
  lines.forEach((l, i) => { const y = (i - (lines.length - 1) / 2) * size * 1.02;
    if (!paper) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillText(l, 8, y + 10); ctx.lineWidth = size * .2; ctx.strokeStyle = '#1F2A44'; ctx.strokeText(l, 0, y); ctx.lineWidth = size * .08; ctx.strokeStyle = '#FFFFFF'; ctx.strokeText(l, 0, y); }
    ctx.fillStyle = paper ? shade(col, -.25) : col; ctx.fillText(l, 0, y); });
  ctx.restore();
}
const lastPaper: { ctx: any; plan: any; t: number } = { ctx: null, plan: null, t: -1 };
let off: any = null;
function offCtx(W: number, H: number): Ctx { if (!off || off.width !== W || off.height !== H) off = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H }); return off.getContext('2d'); }
function waveCover(ctx: Ctx, F: Frame, y: number, t: number, col: string) { const p = new Path2D(); p.moveTo(-F.W, y); for (let x = -F.W; x <= F.W * 2; x += 20) p.lineTo(x, y + 40 * F.u * Math.sin(x / (300 * F.u) * Math.PI * 2 + t * 3)); p.lineTo(F.W * 2, F.H * 3); p.lineTo(-F.W, F.H * 3); p.closePath(); sh(ctx, p, col); }

// ---------- gerak bibir: mulut hanya bergerak saat narasi berbicara (per suku kata dari subtitle) ----------
let TALK: { start: number; end: number; n: number }[] | null = null; let TALK_SRC: unknown = null; let VENV: number[] | null = null;
function setTalk(cues?: SubtitleCue[], env?: number[]) {
  VENV = env?.length ? env : null;
  if (cues === TALK_SRC) return; TALK_SRC = cues;
  TALK = cues?.length ? cues.map(c => ({ start: c.start, end: c.end, n: Math.max(1, (c.text.toLowerCase().match(/[aiueo]+/g) ?? []).length) })) : null;
}
function mouthAt(t: number): number {
  if (VENV) { // dari audio VO: buka mulut sesuai keras suara, sedikit bergetar per suku kata
    const f = t * 50, i = Math.floor(f), a = VENV[i] ?? 0, b = VENV[i + 1] ?? 0, v = a + (b - a) * (f - i);
    return v < .08 ? 0 : Math.min(1, Math.pow(v, .7) * 1.15) * (.75 + .25 * Math.abs(Math.sin(t * 17)));
  }
  if (!TALK) return Math.abs(Math.sin(t * 14));
  const c = TALK.find(q => t >= q.start && t < q.end); if (!c) return 0;
  const ph = (t - c.start) / Math.max(.05, c.end - c.start) * c.n; const k = ph % 1;
  return Math.pow(Math.sin(Math.PI * k), .8) * (.65 + .35 * Math.abs(Math.sin(Math.floor(ph) * 2.3)));
}
export function renderFrame(ctx: Ctx, plan: Plan, t: number) {
  setTalk(plan.subtitles, plan.voiceEnv); setVoice(plan.voiceEnv);
  RS.mode = plan.style === 'whiteboard' ? 'whiteboard' : (plan.style === 'stickman' || plan.style === 'caveman') ? 'stick' : (plan.style === 'papercut' || plan.style === 'shadow-puppet') ? 'paper' : 'flat'; RS.cave = plan.style === 'caveman'; RS.wayang = plan.style === 'shadow-puppet'; RS.layer = 0;
  if (RS.mode === 'paper' && !RS.wayang) { // stop-motion 12 fps: frame kembar tidak digambar ulang
    t = Math.floor(t * 12) / 12;
    if (lastPaper.ctx === ctx && lastPaper.plan === plan && lastPaper.t === t) return;
    lastPaper.ctx = ctx; lastPaper.plan = plan; lastPaper.t = t;
  } else lastPaper.ctx = null;
  RS.t = t;
  if (plan.style === 'map') { RS.mode = 'flat'; return renderMap(ctx, plan, t); }
  if (plan.style === 'watercolor') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderWatercolor(ctx, plan, t, F.W, F.H); const sty = STYLES.watercolor; if (plan.showSubtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'neon') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderNeon(ctx, plan, t, F.W, F.H); const sty = STYLES['neon']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'blueprint') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderBlueprint(ctx, plan, t, F.W, F.H); const sty = STYLES['blueprint']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (plan.style === 'dataviz') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderDataviz(ctx, plan, t, F.W, F.H); const sty = STYLES['dataviz']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (plan.style === 'silent-film') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderSilent(ctx, plan, t, F.W, F.H); const sty = STYLES['silent-film']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'ukiyoe') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderUkiyoe(ctx, plan, t, F.W, F.H); const sty = STYLES['ukiyoe']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'stained-glass') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderGlass(ctx, plan, t, F.W, F.H); const sty = STYLES['stained-glass']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'risograph') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderRiso(ctx, plan, t, F.W, F.H); const sty = STYLES['risograph']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (plan.style === 'ink-wash') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderInk(ctx, plan, t, F.W, F.H); const sty = STYLES['ink-wash']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'woodcut') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderWoodcut(ctx, plan, t, F.W, F.H); const sty = STYLES['woodcut']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'rubber-hose') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderRubber(ctx, plan, t, F.W, F.H); const sty = STYLES['rubber-hose']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'crayon-book') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderCrayon(ctx, plan, t, F.W, F.H); const sty = STYLES['crayon-book']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'papercut-red') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderPaperRed(ctx, plan, t, F.W, F.H); const sty = STYLES['papercut-red']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'art-deco') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderDeco(ctx, plan, t, F.W, F.H); const sty = STYLES['art-deco']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'cel-anime-80s') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderCel(ctx, plan, t, F.W, F.H); const sty = STYLES['cel-anime-80s']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'urban-sketch') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderSketch(ctx, plan, t, F.W, F.H); const sty = STYLES['urban-sketch']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'scifi-toon') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderScifi(ctx, plan, t, F.W, F.H); const sty = STYLES['scifi-toon']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'impasto') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderImpasto(ctx, plan, t, F.W, F.H); const sty = STYLES['impasto']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'silhouette-rhythm') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderSilhouette(ctx, plan, t, F.W, F.H); const sty = STYLES['silhouette-rhythm']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (plan.style === 'gilded-illumination') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderGilded(ctx, plan, t, F.W, F.H); const sty = STYLES['gilded-illumination']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'one-line') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderOneLine(ctx, plan, t, F.W, F.H); const sty = STYLES['one-line']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'spy-titles') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderSpy(ctx, plan, t, F.W, F.H); const sty = STYLES['spy-titles']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'pictogram-motion') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderPicto(ctx, plan, t, F.W, F.H); const sty = STYLES['pictogram-motion']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'silkscreen-poster') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderSilk(ctx, plan, t, F.W, F.H); const sty = STYLES['silkscreen-poster']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'scratch-film') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderScratch(ctx, plan, t, F.W, F.H); const sty = STYLES['scratch-film']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (plan.style === 'ascii-crt') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderAscii(ctx, plan, t, F.W, F.H); const sty = STYLES['ascii-crt']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'stick-explainer') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderStickEx(ctx, plan, t, F.W, F.H); const sty = STYLES['stick-explainer']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (__ALL_STYLES__ && plan.style === 'engraving') { RS.mode = 'flat'; const F = frameOf(plan.orientation); renderEngrave(ctx, plan, t, F.W, F.H); const sty = STYLES['engraving']; if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, F.W, F.H, sty.subtitle, F.v ? 1 : .8); return; }
  if (plan.style === 'pixel-rpg') { RS.mode = 'flat'; const F = frameOf(plan.orientation); return renderPixelRpg(ctx, plan, t, F.W, F.H); }
  if (plan.style === 'editorial') { RS.mode = 'flat'; const F = frameOf(plan.orientation); return renderEditorial(ctx, plan.scenes, t, F.W, F.H, edInfo(plan), (c, name, tt) => (PROPS_ALL[name] ?? PROPS_ALL.sparkle)(c, tt, { progress: 1 })); }
  if (plan.style === 'kinetic') { RS.mode = 'flat'; const F = frameOf(plan.orientation); return renderKinetic(ctx, plan.scenes, t, F.W, F.H, plan.duration, (c, name, tt) => (PROPS_ALL[name] ?? PROPS_ALL.sparkle)(c, tt, { progress: 1 })); }
  if (RS.mode === 'whiteboard') { setBoard(plan.board); return renderWhiteboard(ctx, plan, t); }
  const F = frameOf(plan.orientation); const S = plan.scenes; const TR = .22;
  let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < (S[0]?.start ?? 0) ? 0 : S.length - 1;
  const cur = S[i], prev = S[i - 1], next = S[i + 1];
  const outT = cur.transitionOut ?? 'blur', inT = prev?.transitionOut ?? 'cut';
  let blur = 0, zoom = 1;
  if (next && (outT === 'blur' || outT === 'zoom-through') && t > cur.end - TR) { const k = easeIO(seg(t, cur.end - TR, cur.end)); blur = 30 * k; zoom = 1 + (outT === 'zoom-through' ? .5 : .06) * k; }
  if (prev && (inT === 'blur' || inT === 'zoom-through') && t < cur.start + TR) { const k = 1 - easeIO(seg(t, cur.start, cur.start + TR)); blur = Math.max(blur, 30 * k); zoom = 1 + (inT === 'zoom-through' ? -.15 : .06) * k; }
  ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, F.W, F.H);
  const ts = t;
  if (RS.wayang) wayangScene(ctx, F, t, (o, layer) => { RS.layer = layer; try { drawScene(o, plan, cur, ts); } finally { RS.layer = 0; } }, !wayangAlone(t, S[0]?.start ?? 0, S[S.length - 1]?.end ?? plan.duration, plan.duration), cur.shadow ? Math.min(easeIO(seg(t, cur.start, cur.start + .7)), 1 - easeIO(seg(t, cur.end - .5, cur.end))) : 0);
  else if (blur > .3) { const o = offCtx(F.W, F.H); o.save(); o.clearRect(0, 0, F.W, F.H); drawScene(o, plan, cur, ts); o.restore(); ctx.filter = `blur(${blur * F.u}px)`; ctx.translate(F.W / 2, F.H / 2); ctx.scale(zoom, zoom); ctx.translate(-F.W / 2, -F.H / 2); ctx.drawImage(off, 0, 0); ctx.filter = 'none'; }
  else drawScene(ctx, plan, cur, ts);
  ctx.restore();
  if (RS.mode === 'paper' && !RS.wayang) paperTexture(ctx, F);
  if (RS.wayang) wayangGunungan(ctx, F, t, wayangTimes(S, plan.duration).starts, S[0]?.start ?? 0, S[S.length - 1]?.end ?? plan.duration, plan.duration);
  if (RS.wayang) wayangTitle(ctx, F, t, plan.title, wayangTimes(S, plan.duration).open0);
  const cover = (kind: TransitionName, k: number) => {
    if (k <= 0) return;
    if (kind === 'cover-cloud') { cloud(ctx, lerp(F.W * 1.6, F.W * .65, k), lerp(F.H * 1.2, F.H * .52, k), lerp(2, 8, k) * F.u); cloud(ctx, lerp(-F.W * .6, F.W * .3, k), lerp(-F.H * .1, F.H * .45, k), lerp(2, 8, k) * F.u); }
    if (kind === 'cover-water') waveCover(ctx, F, lerp(F.H * 1.1, -F.H * .1, k), t, C.deep2);
    if (kind === 'cover-dark') { ctx.save(); ctx.fillStyle = C.dark2; ctx.beginPath(); ctx.rect(-F.W, -F.H, F.W * 3, F.H * 3); ctx.arc(F.W / 2, F.H / 2, Math.max(1, Math.hypot(F.W, F.H) * (1 - k) * .6), 0, Math.PI * 2, true); ctx.fill(); ctx.restore(); }
  };
  if (next && outT.startsWith('cover') && !RS.wayang) cover(outT, easeIO(seg(t, cur.end - .45, cur.end)));
  if (prev && inT.startsWith('cover') && !RS.wayang) cover(inT, 1 - easeIO(seg(t, cur.start, cur.start + .45)));
  if ((plan.style === 'stickman' || plan.style === 'caveman') && cur.keyword) drawCaption(ctx, F, cur.keyword, t - (cur.keywordAt ?? cur.start + .15));
  if ((plan.style === 'flat' || plan.style === 'papercut' || !plan.style) && cur.keyword && !cur.interact) drawEmphasis(ctx, F, cur.keyword, t - (cur.keywordAt ?? cur.start + .3), cur.end - t, plan.style === 'papercut');
  const sty = STYLES[plan.style ?? 'flat'] ?? STYLES.flat;
  const subOn = plan.showSubtitles && sty.subtitles && plan.subtitles?.length; const subScale = F.v ? 1 : .8;
  if (subOn) drawSubtitle(ctx, plan.subtitles!, t, F.W, F.H, sty.subtitle, subScale);
  if (cur.interact) drawCalloutWords(ctx, F, cur, subOn ? plan.subtitles : undefined, t, sty.subtitle, subScale);
  const fe = seg(t, plan.duration - .5, plan.duration); if (fe > 0) { ctx.save(); ctx.globalAlpha = fe; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, F.W, F.H); ctx.restore(); }
}

// ===================== Validasi Plan dari AI =====================
export function validatePlan(input: any): { plan: Plan; warnings: string[] } {
  const w: string[] = [];
  const pick = <T extends string>(arr: readonly T[], v: any, def: T, label: string): T => { if ((arr as readonly string[]).includes(v)) return v; if (v != null && v !== '') w.push(`${label} "${v}" tidak dikenal → "${def}"`); return def; };
  const plan: Plan = { orientation: input?.orientation === 'horizontal' ? 'horizontal' : 'vertical', duration: +input?.duration || 0, voOffset: input?.voOffset ?? 1, scenes: [], sfx: [],
    style: (STYLE_IDS as readonly string[]).includes(input?.style) && (__ALL_STYLES__ || !HIDDEN_STYLES.has(input.style)) ? input.style : 'flat',
    subtitles: Array.isArray(input?.subtitles) ? input.subtitles.filter((c: any) => c && typeof c.text === 'string').map((c: any) => ({ start: +c.start, end: +c.end, text: c.text })) : [],
    showSubtitles: input?.showSubtitles !== false, mapWorld: input?.mapWorld === 'imaginary' ? 'imaginary' : undefined, mapTheme: MAP_THEMES.includes(input?.mapTheme) ? input.mapTheme : undefined, mapTilt: input?.mapTilt === false ? false : undefined, mapIntro: input?.mapIntro === false ? false : undefined, mapTimeline: input?.mapTimeline === false ? false : undefined, board: input?.board === 'white' ? 'white' : input?.board === 'dark' ? 'dark' : undefined, wbZoomOut: input?.wbZoomOut === false ? false : undefined, title: typeof input?.title === 'string' && input.title.trim() ? input.title.trim().slice(0, 60) : undefined, outro: typeof input?.outro === 'string' && input.outro.trim() ? input.outro.trim().slice(0, 60) : undefined, edCaption: input?.edCaption === false ? false : undefined, brand: typeof input?.brand === 'string' && input.brand.trim() ? input.brand.trim().slice(0, 24) : undefined, edAccent: typeof input?.edAccent === 'string' ? input.edAccent : undefined, edTexture: typeof input?.edTexture === 'string' ? input.edTexture : undefined, spSub: typeof input?.spSub === 'string' && input.spSub.trim() ? input.spSub.trim().slice(0, 50) : undefined, ukSub: typeof input?.ukSub === 'string' && input.ukSub.trim() ? input.ukSub.trim().slice(0, 50) : undefined, silentSub: typeof input?.silentSub === 'string' && input.silentSub.trim() ? input.silentSub.trim().slice(0, 60) : undefined, dvSub: typeof input?.dvSub === 'string' && input.dvSub.trim() ? input.dvSub.trim().slice(0, 60) : undefined,
    music: typeof input?.music === 'string' && /^(happy|calm|sad|tense|horror|epic|none)$/.test(input.music) ? input.music : undefined, voiceEnv: Array.isArray(input?.voiceEnv) ? input.voiceEnv.map((x: any) => +x || 0) : undefined };
  const scenes = (Array.isArray(input?.scenes) ? input.scenes : []).slice().sort((a: any, b: any) => (+a.start) - (+b.start));
  for (const s of scenes) {
    const sc: Scene = { start: +s.start || 0, end: +s.end || 0, text: s.text, bg: pick(BACKGROUNDS, s.bg, 'plain', 'bg'), bgColor: s.bgColor, beats: Array.isArray(s.beats) ? s.beats : undefined,
      camera: pick(CAMERAS, s.camera ?? 'static', 'static', 'camera'), focus: s.focus ? pick(SLOTS, s.focus, 'center', 'focus') : undefined, cameraAt: s.cameraAt != null ? +s.cameraAt : undefined,
      fg: pick(FOREGROUNDS, s.fg ?? 'none', 'none', 'fg'), transitionOut: pick(TRANSITIONS, s.transitionOut ?? 'blur', 'blur', 'transitionOut'), actors: [],
      keyword: typeof s.keyword === 'string' && s.keyword.trim() ? s.keyword.trim().slice(0, 28) : undefined, keywordAt: s.keywordAt != null ? +s.keywordAt : undefined, connect: !!s.connect, duel: s.duel ? { win: s.duel.win === 'right' ? 'right' : 'left' } : undefined, shadow: s.shadow ? true : undefined, kayon: ['fire', 'wind', 'water'].includes(s.kayon) ? s.kayon : undefined, map: cleanMap(s.map), kinetic: cleanKinetic(s.kinetic), editorial: cleanEd(s.editorial), pixel: cleanPixel(s.pixel), engrave: __ALL_STYLES__ ? cleanEngrave(s.engrave) : undefined, stickx: __ALL_STYLES__ ? cleanStickEx(s.stickx) : undefined, ascii: cleanAscii(s.ascii), scratch: __ALL_STYLES__ ? cleanScratch(s.scratch) : undefined, silk: __ALL_STYLES__ ? cleanSilk(s.silk) : undefined, pictogram: __ALL_STYLES__ ? cleanPicto(s.pictogram) : undefined, spy: __ALL_STYLES__ ? cleanSpy(s.spy) : undefined, oneline: __ALL_STYLES__ ? cleanOneLine(s.oneline) : undefined, gilded: cleanGilded(s.gilded), silhouette: __ALL_STYLES__ ? cleanSilhouette(s.silhouette) : undefined, impasto: __ALL_STYLES__ ? cleanImpasto(s.impasto) : undefined, scifi: __ALL_STYLES__ ? cleanScifi(s.scifi) : undefined, sketch: __ALL_STYLES__ ? cleanSketch(s.sketch) : undefined, cel: __ALL_STYLES__ ? cleanCel(s.cel) : undefined, deco: __ALL_STYLES__ ? cleanDeco(s.deco) : undefined, paperRed: __ALL_STYLES__ ? cleanPaperRed(s.paperRed) : undefined, crayon: __ALL_STYLES__ ? cleanCrayon(s.crayon) : undefined, rubber: __ALL_STYLES__ ? cleanRubber(s.rubber) : undefined, woodcut: __ALL_STYLES__ ? cleanWoodcut(s.woodcut) : undefined, ink: cleanInk(s.ink), riso: __ALL_STYLES__ ? cleanRiso(s.riso) : undefined, glass: __ALL_STYLES__ ? cleanGlass(s.glass) : undefined, ukiyoe: __ALL_STYLES__ ? cleanUkiyoe(s.ukiyoe) : undefined, silent: cleanSilent(s.silent), dataviz: cleanDataviz(s.dataviz), blueprint: __ALL_STYLES__ ? cleanBlueprint(s.blueprint) : undefined, neon: __ALL_STYLES__ ? cleanNeon(s.neon) : undefined, watercolor: cleanWatercolor(s.watercolor), stage: cleanStage(s.stage), stage2: cleanStage(s.stage2), crowd: s.crowd && typeof s.crowd === 'object' ? { mode: s.crowd.mode === 'stand' ? 'stand' : 'walk', n: s.crowd.n != null ? clamp(+s.crowd.n || 4, 2, 7) : undefined, from: s.crowd.from === 'right' ? 'right' : 'left', at: s.crowd.at != null && isFinite(+s.crowd.at) ? +s.crowd.at : undefined, emote: (EMOTES as readonly string[]).includes(s.crowd.emote) ? s.crowd.emote : undefined } : undefined, set: cleanSet(s.set), wbFx: s.wbFx === 'erase' || s.wbFx === 'line' ? s.wbFx : undefined, wbSet: (WB_SETS as readonly string[]).includes(s.wbSet) ? s.wbSet : undefined, bare: s.bare ? true : undefined, interact: plan.style === 'flat' || plan.style === 'papercut' || plan.style === 'whiteboard' || !plan.style ? cleanInteract(s.interact) : undefined };
    if (sc.end - sc.start < 1.2) w.push(`Adegan ${sc.start}s terlalu pendek (<1,2 dtk)`);
    for (const a of (Array.isArray(s.actors) ? s.actors : []).slice(0, 5)) {
      const kind = a.kind === 'person' ? 'person' : 'prop';
      const act: Actor = { ...a, kind, slot: pick(SLOTS, a.slot, kind === 'person' ? 'center' : 'mid', 'slot'), size: clamp(+(a.size ?? 1) || 1, .3, 2.5) };
      if (a.enterAt != null) act.enterAt = +a.enterAt; if (a.exitAt != null) act.exitAt = +a.exitAt;
      if (kind === 'prop') {
        const nm = (plan.style === 'shadow-puppet' && wayangProp(a.name)) || matchProp(a.name); if (!nm || nm === 'question') { if (nm !== 'question') w.push(`benda "${a.name}" tidak dikenal → dilewati`); continue; }
        act.name = nm; act.anim = pick(PROP_ANIMS, a.anim ?? 'none', 'none', 'anim'); const ins = matchProp(a.inside); act.inside = ins && ins !== 'question' ? ins : undefined;
        if ((nm === 'thought' || nm === 'speech') && !act.inside) continue; // gelembung kosong tidak perlu
        if (a.exit) act.exit = a.exit;
      }
      else {
        act.character = pick(CHARACTERS, a.character ?? 'man', 'man', 'character');
        if (plan.style && !['flat', 'whiteboard', 'stickman', 'papercut', 'shadow-puppet'].includes(plan.style)) act.character = ({ youngman: 'man', youngwoman: 'woman', toddler: 'kid', baby: 'kid' } as Record<string, CharacterName>)[act.character!] ?? act.character;
        act.emote = (EMOTES as readonly string[]).includes(a.emote) ? a.emote : undefined; if (a.emoteAt != null && isFinite(+a.emoteAt)) act.emoteAt = +a.emoteAt;
        if (a.giant) act.giant = true; if ((WAYANG_TOKOH as readonly string[]).includes(a.tokoh)) act.tokoh = a.tokoh; if (a.speak) act.speak = true; if (a.shoot) act.shoot = true; if ((WAYANG_ANIMALS as readonly string[]).includes(a.animal)) act.animal = a.animal; if (a.mount === 'horse' || a.mount === 'elephant') act.mount = a.mount; if (a.putri) act.putri = true; if (/^(semar|gareng|petruk|bagong)$/.test(a.pk)) act.pk = a.pk; if (a.fly) act.fly = true; if (a.aji) act.aji = true;
        act.carry = a.carry === 'baby' || a.carry === 'toddler' ? a.carry : undefined; act.chore = (CHORES as readonly string[]).includes(a.chore) ? a.chore : undefined; if (act.chore && a.choreAt != null && isFinite(+a.choreAt)) act.choreAt = +a.choreAt; act.anim = pick(PERSON_ANIMS, a.anim ?? 'none', 'none', 'anim');
        act.pose = pick(POSES, a.pose ?? 'idle', 'idle', 'pose'); act.expr = pick(EXPRESSIONS, a.expr ?? 'neutral', 'neutral', 'expr'); act.shot = pick(SHOTS, a.shot ?? 'full', 'full', 'shot');
        if (a.gaze) act.gaze = pick(LOOKS, a.gaze, 'center', 'gaze'); if (a.holds) { const h = (plan.style === 'shadow-puppet' && wayangProp(a.holds)) || matchProp(a.holds); act.holds = h && h !== 'question' ? h : undefined; }
        act.events = (Array.isArray(a.events) ? a.events : []).map((e: any) => ({ t: +e.t, pose: e.pose ? pick(POSES, e.pose, 'idle', 'pose') : undefined, expr: e.expr ? pick(EXPRESSIONS, e.expr, 'neutral', 'expr') : undefined, look: e.look ? pick(LOOKS, e.look, 'center', 'look') : undefined, emote: e.emote === 'none' || (EMOTES as readonly string[]).includes(e.emote) ? e.emote : undefined }));
      }
      if (typeof a.label === 'string' && a.label.trim()) act.label = a.label.trim().slice(0, 22);
      sc.actors.push(act);
    }
    plan.scenes.push(sc);
  }
  for (let i = 0; i < plan.scenes.length - 1; i++) plan.scenes[i].end = plan.scenes[i + 1].start;
  for (let i = 0; i < plan.scenes.length - 1; i++) if (plan.scenes[i].interact && plan.scenes[i + 1].interact) plan.scenes[i].transitionOut = 'cut'; // satu kejadian bersambung
  if (plan.scenes.length) { plan.scenes[0].start = 0; const last = plan.scenes[plan.scenes.length - 1]; plan.duration = Math.max(plan.duration, last.end); last.end = plan.duration; }
  plan.sfx = (Array.isArray(input?.sfx) ? input.sfx : []).filter((e: any) => (SFX_NAMES as readonly string[]).includes(e?.name)).map((e: any) => ({ t: +e.t, name: e.name, gain: e.gain }));
  if (plan.style === 'map' && !plan.mapWorld) autoMap(plan);
  if (plan.style === 'map' && !plan.mapWorld) plan.sfx = mapCues(plan); // suara khas peta (selalu sesuai isi peta)
  else if (!plan.sfx!.length) plan.sfx = autoSfx(plan);
  return { plan, warnings: w };
}

/** SFX otomatis dari isi Plan */
/** SFX gerak wayang: perang tanding, memanah, ajian, terbang. only = hanya adegan/tokoh ini (dipakai enliven untuk gerak yang baru ditambahkan) */
export function wayangActSfx(plan: Plan, only?: Set<Scene | Actor>): SfxEvent[] {
  const out: SfxEvent[] = [];
  for (const sc of plan.scenes) {
    if ((!only || only.has(sc)) && sc.kayon) { const nm: SfxName = sc.kayon === 'fire' ? 'sizzle' : sc.kayon === 'water' ? 'water' : 'whoosh'; for (let c = sc.start + .2; c < sc.end - .5; c += 1.6) out.push({ t: +c.toFixed(2), name: nm, gain: c === sc.start + .2 ? .7 : .5 }); }
    if (!only || only.has(sc)) { // perang tanding: keprak + pukulan tiap beradu, desing saat yang kalah terlempar
      for (const h of duelHits(sc)) out.push({ t: h - .05, name: 'hit', gain: .7 }, { t: h - .02, name: 'keprak', gain: .55 });
      const D = duelInfo(sc); if (D) out.push({ t: D.f1 + .05, name: 'whoosh', gain: .7 }, { t: D.f1 + .9, name: 'drop', gain: .6 });
    }
    for (const a of sc.actors) { if (only && !only.has(a)) continue; const t0 = a.enterAt ?? sc.start; if (a.aji) out.push({ t: t0 + .5, name: 'riser', gain: .6 }, { t: t0 + .9, name: 'shimmer', gain: .6 }); if (a.shoot) for (const c of shotTimes(sc, a)) out.push({ t: c, name: 'whoosh', gain: .55 }, { t: c + .55, name: 'hit', gain: .4 }); if (a.fly) out.push({ t: t0 + .2, name: 'whoosh', gain: .6 }); }
  }
  return out;
}
/** suara khas peta: bola dunia, kamera terbang, pin, rombongan, panah serangan, kejadian, kartu angka */
function mapCues(plan: Plan): SfxEvent[] {
  const out: SfxEvent[] = []; const intro = mapIntroEnd(plan); const vin = (plan.mapTheme ?? 'vintage') === 'vintage';
  const add = (t: number, name: SfxName, gain = .6) => { if (t >= 0 && t < plan.duration - .2) out.push({ t: +t.toFixed(2), name, gain }); };
  if (intro) { add(.05, 'riser', .35); add(intro - .55, 'whoosh', .55); }
  // suara latar: dengung ruang komando (tema taktis) sepanjang video
  if (plan.mapTheme === 'tactical' && plan.mapWorld !== 'imaginary') for (let q = Math.max(.2, intro); q < plan.duration - 1.5; q += 5.4) add(q, 'hum', .22);
  plan.scenes.forEach((sc, i) => {
    const m = sc.map; if (!m) return; const T = mapTimeline(sc, sceneT0(plan, i));
    if (i > 0 && m.center) { const a0 = mapEnd(plan.scenes, i - 1, false); let dl = m.center[0] - a0.center[0]; if (dl > 180) dl -= 360; if (dl < -180) dl += 360;
      if (plan.mapWorld !== 'imaginary' && Math.hypot(dl, m.center[1] - a0.center[1]) >= 70) { add((m.flyAt ?? sc.start) + .15, 'whoosh', .55); add((m.flyAt ?? sc.start) + .9, 'whoosh-soft', .4); } // lompat lewat bola dunia
      else add(m.flyAt ?? sc.start, vin ? 'paper' : 'whoosh-soft', .45); }
    for (const k of m.keys ?? []) add(k.t, vin ? 'paper' : 'whoosh-soft', .35);
    let pins = 0; (m.markers ?? []).forEach((q, j) => { if (pins >= 2) return; pins++; add(T.mk[j], q.icon.startsWith('flag:') ? 'swipe' : 'pin', q.icon.startsWith('flag:') ? .3 : .55); });
    (m.highlights ?? []).forEach((h, j) => { if (j < 2) add(T.hl[j], h.grow ? 'riser' : 'shimmer', h.grow ? .4 : .25); if (h.by && h.takeAt != null) add(h.takeAt, 'riser', .38); });
    if (m.swipe) { const a = m.swipe.at ?? sc.start + 1; add(a, 'whoosh', .5); add(a + (m.swipe.dur ?? 2) - .2, 'swipe', .35); }
    (m.routes ?? []).forEach((r, j) => {
      const a = T.rt[j], d = r.dur ?? 2.2;
      if (r.style === 'attack') add(a, 'wardrum', .7);
      const snd: Partial<Record<string, SfxName>> = { soldier: 'march', horse: 'gallop', ship: 'horn', plane: 'jet', tank: 'motor' };
      const n = r.convoy ? snd[r.convoy] : 'whoosh-soft'; if (n) add(a + (r.convoy === 'plane' ? -.3 : .1), n, r.convoy === 'ship' ? .4 : .55);
      if (r.convoy === 'ship') add(a + .4, 'water', .3); if (r.convoy === 'soldier' && d > 2.6) add(a + 2.3, 'march', .45);
    });
    (m.events ?? []).forEach((e, j) => { const t = T.ev[j];
      if (e.kind === 'battle') { add(t, 'wardrum', .6); add(t + .5, 'hit', .5); add(t + 1.3, 'hit', .4); }
      if (e.kind === 'explosion') add(t, 'boom', .8); if (e.kind === 'volcano') { add(t, 'boom', .7); add(t + .4, 'rumble', .5); }
      if (e.kind === 'tsunami') { add(t, 'rumble', .6); add(t + .6, 'splash', .5); } if (e.kind === 'quake') add(t, 'rumble', .75);
      if (e.kind === 'storm') { add(t, 'whoosh', .5); add(t + 1.2, 'whoosh', .4); } if (e.kind === 'fire') add(t, 'sizzle', .5); if (e.kind === 'radar') add(t, 'radar', .55); });
    if (m.front) { add(T.fr, 'march', .5); add(T.fr + .4, 'wardrum', .45); }
    (m.flows ?? []).forEach((f, j) => { add(T.fl[j], f.kind === 'spread' ? 'shimmer' : 'whoosh-soft', .4); if (f.kind === 'trade') add(T.fl[j] + .5, 'horn', .25); });
    if (m.choro) m.choro.items.slice(0, 5).forEach((_, q) => add(T.ch + q * .28, 'pop', .3));
    (m.events ?? []).forEach((e, j) => { if (e.kind === 'siege') { add(T.ev[j], 'horn', .45); add(T.ev[j] + .6, 'wardrum', .5); } });
    if (m.weather === 'rain') { add(sc.start + .1, 'water', .3); add(sc.start + Math.min(2, (sc.end - sc.start) * .5), 'rumble', .35); }
    if (m.yearTo && m.year) for (let q = 0; q < 6; q++) add(sc.start + .5 + q * .22, 'tick', .25);
    // suara latar per adegan: laut (kapal, dagang, tsunami) atau angin (pandangan lebar)
    { const len = sc.end - sc.start; const sea = (m.routes ?? []).some(r => r.convoy === 'ship') || (m.flows ?? []).some(f => f.kind === 'trade') || (m.events ?? []).some(e => e.kind === 'tsunami' || e.kind === 'storm');
      const wide = !sea && ((m.span ?? 0) >= 90 || (!!m.calm && (m.span ?? 0) >= 40)); const amb: SfxName | null = sea ? 'ocean' : wide ? 'wind' : null;
      if (amb && len > 2.5) for (let q = sc.start + .1; q < sc.end - 2; q += 5.4) add(q, amb, amb === 'ocean' ? .3 : .26); }
    if (m.info?.length && !m.compare) add(Math.max(sc.start, i === 0 ? intro : 0) + .9, 'pop', .45);
    if (m.compare) { add(sc.start + .2, 'swipe', .55); add(sc.start + .55, 'hit', .45); }
  });
  return out.sort((a, b) => a.t - b.t);
}
/** waktu kartu judul & penutup Editorial (dipakai gambar dan SFX agar sama) */
function edInfo(plan: Plan) {
  return { title: plan.title, outro: plan.outro, duration: plan.duration, introEnd: plan.title ? (plan.voOffset ?? 1) : 0,
    outroStart: plan.outro ? Math.min(plan.duration - 1, Math.max(...(plan.subtitles ?? []).map(c => c.end), 0) + .35) : plan.duration,
    caption: plan.edCaption, brand: plan.brand, accent: (E_ACCENTS as readonly string[]).includes(plan.edAccent ?? '') ? plan.edAccent as any : undefined,
    texture: (E_TEXTURES as readonly string[]).includes(plan.edTexture ?? '') ? plan.edTexture as any : undefined };
}
export function autoSfx(plan: Plan): SfxEvent[] {
  const out: SfxEvent[] = [];
  if (plan.style === 'shadow-puppet') { // gong pembuka & penutup, keprak dalang saat gunungan melintas
    const W = wayangTimes(plan.scenes, plan.duration);
    out.push({ t: .05, name: 'gong', gain: .75 }, { t: W.open0 - .12, name: 'keprak', gain: .7 }, { t: W.close0 + .55, name: 'gong', gain: .7 });
    for (const b of W.starts) out.push({ t: b - .5, name: 'keprak', gain: .65 });
    out.push(...wayangActSfx(plan));
  }
  if (plan.style === 'watercolor') return watercolorCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.kind === 'paper' ? .7 : .6 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'neon') return neonCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'blueprint') return blueprintCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (plan.style === 'dataviz') return datavizCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (plan.style === 'silent-film') return silentCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'ukiyoe') return ukiyoeCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'stained-glass') return glassCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'risograph') return risoCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (plan.style === 'ink-wash') return inkCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'woodcut') return woodcutCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'rubber-hose') return rubberCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'crayon-book') return crayonCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'papercut-red') return paperRedCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'art-deco') return decoCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'cel-anime-80s') return celCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'urban-sketch') return sketchCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'scifi-toon') return scifiCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'impasto') return impastoCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'silhouette-rhythm') return silhouetteCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (plan.style === 'gilded-illumination') return gildedCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'one-line') return oneLineCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'spy-titles') return spyCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'pictogram-motion') return pictoCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'silkscreen-poster') return silkCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'scratch-film') return scratchCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (plan.style === 'ascii-crt') return asciiCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'stick-explainer') return stickExCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (__ALL_STYLES__ && plan.style === 'engraving') return engraveCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.gain ?? .7 } as SfxEvent));
  if (plan.style === 'pixel-rpg') return pixelCues(plan).map((c: any) => ({ t: c.t, name: c.kind, gain: c.kind === 'typing' ? .35 : c.kind === 'tick' ? .5 : .8 } as SfxEvent));
  if (plan.style === 'editorial') { setVoice(plan.voiceEnv); return editorialCues(plan.scenes, edInfo(plan)).filter(c => c.t >= 0 && c.t < plan.duration - .2).map(c => ({ t: c.t, name: c.kind === 'pop' ? 'pop' : c.kind === 'tick' ? 'tick' : 'whoosh-soft', gain: c.kind === 'pop' ? .45 : c.kind === 'tick' ? .4 : .75 } as SfxEvent)); }
  if (plan.style === 'kinetic') { setVoice(plan.voiceEnv); return kineticCues(plan.scenes).map(c => ({ t: c.t, name: c.kind === 'whoosh' ? 'whoosh-soft' : c.kind, gain: c.kind === 'hit' ? .5 : c.kind === 'pop' ? .4 : c.kind === 'tick' ? .35 : .75 } as SfxEvent)); }
  if (plan.style === 'whiteboard') { // goresan spidol tiap gambar & kata kunci, desis saat kamera bergeser
    plan.scenes.forEach((s, i) => { const { times, kw } = wbTimeline(s); if (i > 0) out.push({ t: s.start - .15, name: 'whoosh-soft', gain: .6 });
      for (const tt of times.values()) out.push({ t: tt, name: 'scribble', gain: .8 }); if (s.keyword) out.push({ t: kw, name: 'scribble' }); });
    return out.sort((a, b) => a.t - b.t);
  }
  plan.scenes.forEach((s, i) => {
    if (i < plan.scenes.length - 1) { const tr = s.transitionOut ?? 'blur'; out.push({ t: s.end - (tr.startsWith('cover') ? .45 : .25), name: tr === 'cover-water' ? 'splash' : tr === 'cut' ? 'swipe' : tr === 'zoom-through' ? 'whoosh' : 'whoosh-soft' }); }
    for (const a of s.actors) {
      const t0 = a.enterAt ?? s.start; const an = (a.anim ?? 'none') as string;
      if (t0 > s.start + .2 || an === 'pop' || an === 'drop') {
        const m: Record<string, SfxName> = { pop: 'pop', drop: 'drop', 'fly-lr': 'whoosh', 'fly-rl': 'whoosh', grow: 'riser', shake: 'warning', rise: 'shimmer', sink: 'whoosh', vanish: 'glitch', 'walk-in-left': 'whoosh-soft', 'walk-in-right': 'whoosh-soft' };
        let n: SfxName = m[an] ?? 'pop';
        if (['sparkle', 'bulb', 'crystal-ball', 'wand', 'amulet', 'gold', 'magic-circle'].includes(a.name ?? '')) n = 'shimmer';
        if (a.name === 'speech') n = 'notification'; if (['coin', 'coins', 'money', 'money-stack'].includes(a.name ?? '')) n = 'tick';
        if (['skull', 'ghost-sheet', 'pocong', 'eyes-dark', 'bat'].includes(a.name ?? '') || a.character === 'ghost') n = 'hit';
        out.push({ t: t0, name: n });
      }
      for (const e of a.events ?? []) if (e.pose === 'shock' || e.pose === 'scared' || e.expr === 'shock') out.push({ t: e.t, name: 'hit' });
    }
    for (const b of s.beats ?? []) out.push({ t: b.t, name: 'swipe' });
  });
  return out.sort((a, b) => a.t - b.t);
}

// =====================================================================
// WHITEBOARD: satu papan tulis panjang. Tiap adegan = satu area di papan.
// Tangan menggambar isi area; setelah selesai, tangan & kamera bergeser ke area berikutnya.
// Panah penghubung antar area, kata kunci tulisan tangan 3D, akhir: kamera mundur memperlihatkan papan.
// =====================================================================
const KW_COLORS = ['#FFE58A', '#FF9FB2', '#9FD8FF', '#B8F2A0', '#FFC38A']; // kapur warna
const KW_COLORS_W = ['#E8473F', '#2F7BE0', '#1FA35B', '#F08C1A', '#8E4FD6']; // spidol warna (papan putih)
function boardLayout(F: Frame, n: number) {
  const cols = F.v ? 2 : 3, gx = F.W * .18, gy = F.H * (F.v ? .06 : .12);
  return Array.from({ length: n }, (_, i) => { const row = Math.floor(i / cols); let col = i % cols; if (row % 2) col = cols - 1 - col; return { x: col * (F.W + gx), y: row * (F.H * .82 + gy), row, col }; });
}
function wbTimeline(sc: Scene) {
  const t0 = sc.start + (sc.wbSet || sc.stage ? 1.05 : .6); let auto = 0; const times = new Map<Actor, number>();
  const order = sc.actors.map((a, i) => ({ a, i })).sort((p, q) => (p.a.kind === 'person' ? 0 : 1) - (q.a.kind === 'person' ? 0 : 1) || p.i - q.i);
  for (const { a } of order) times.set(a, a.enterAt != null ? Math.max(a.enterAt, t0) : t0 + (auto++) * .95);
  const last = Math.max(t0, ...Array.from(times.values())) + .95;
  const kw = sc.keyword ? Math.max(t0, Math.min(Math.max(sc.keywordAt ?? last, t0), sc.end - 2.1)) : 0;
  return { times, kw };
}
function bez(p0: number[], p1: number[], p2: number[], k: number) { return [(1 - k) * (1 - k) * p0[0] + 2 * (1 - k) * k * p1[0] + k * k * p2[0], (1 - k) * (1 - k) * p0[1] + 2 * (1 - k) * k * p1[1] + k * k * p2[1]]; }
function drawKeyword(ctx: Ctx, F: Frame, text: string, k: number, colorIdx: number, t: number): [number, number] {
  const size = (F.v ? 118 : 96) * F.u * (text.length > 14 ? .78 : 1); const KC = WBP.white ? KW_COLORS_W : KW_COLORS; const col = KC[colorIdx % KC.length];
  ctx.save(); ctx.font = `400 ${size}px "Permanent Marker", "Bangers", "Arial Black", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const x = F.W / 2, y = F.H * (F.v ? .2 : .14); const tw = Math.min(F.W * .9, ctx.measureText(text).width); const x0 = x - tw / 2;
  ctx.beginPath(); ctx.rect(x0 - 30, y - size, (tw + 60) * k, size * 2.4); ctx.clip();
  ctx.translate(x, y); ctx.rotate(-.03);
  const sc = Math.min(1, F.W * .9 / Math.max(1, ctx.measureText(text).width)); ctx.scale(sc, sc);
  for (let d = 10; d >= 1; d--) { ctx.fillStyle = WBP.white ? (d > 7 ? '#262A36' : '#4A4F5C') : (d > 7 ? '#141E19' : '#1B2620'); ctx.fillText(text, d * .9, d); } // efek 3D
  ctx.fillStyle = col; ctx.fillText(text, 0, 0);
  ctx.lineWidth = 3; ctx.strokeStyle = WBP.white ? '#262A36' : 'rgba(242,241,234,.85)'; ctx.lineJoin = 'round'; ctx.strokeText(text, 0, 0);
  ctx.globalAlpha *= .9; ctx.lineWidth = 3; ctx.strokeStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(-tw / sc * .42, -size * .18); ctx.lineTo(-tw / sc * .34, -size * .22); ctx.stroke();
  ctx.restore();
  line(ctx, `M${x0},${y + size * .62} Q${x},${y + size * .72} ${x0 + tw},${y + size * .58}`, 9);
  return [x0 + tw * k, y + Math.sin(k * 40) * size * .25];
}
function renderWhiteboard(ctx: Ctx, plan: Plan, t: number) {
  const F = frameOf(plan.orientation); const S = plan.scenes; const L = boardLayout(F, S.length); WBT.t = t;
  let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < (S[0]?.start ?? 0) ? 0 : S.length - 1;
  const cur = S[i];
  // kamera: geser dari area sebelumnya ke area sekarang (pelan–cepat–pelan)
  const center = (j: number) => [L[j].x + F.W / 2, L[j].y + F.H / 2];
  const Z0 = F.v ? 1.14 : 1.08; let [cx, cy] = center(i); let z = Z0;
  if (i > 0) { const k = easeIO(seg(t, cur.start - .15, cur.start + .55)); const [px, py] = center(i - 1); cx = lerp(px, cx, k); cy = lerp(py, cy, k); }
  // akhir: mundur memperlihatkan seluruh papan
  // area yang sudah dihapus (efek penghapus) tidak digambar lagi
  let wipedBefore = 0; for (let k2 = 1; k2 <= i; k2++) if (S[k2].wbFx === 'erase' && t >= S[k2].start - .05) wipedBefore = k2;
  if (S.length >= 3 && i === S.length - 1 && plan.wbZoomOut !== false && i - wipedBefore >= 2) {
    const k = easeIO(seg(t, plan.duration - 2.4, plan.duration - 1.2));
    if (k > 0) { const LL = L.slice(Math.max(wipedBefore, L.length - 8)); const xs = LL.map(l => l.x), ys = LL.map(l => l.y); const bx0 = Math.min(...xs), bx1 = Math.max(...xs) + F.W, by0 = Math.min(...ys), by1 = Math.max(...ys) + F.H;
      const zf = Math.min(F.W / (bx1 - bx0), F.H / (by1 - by0)) * .95; cx = lerp(cx, (bx0 + bx1) / 2, k); cy = lerp(cy, (by0 + by1) / 2, k); z = lerp(Z0, zf, k); }
  }
  ctx.save(); ctx.fillStyle = WBP.board; ctx.fillRect(0, 0, F.W, F.H);
  ctx.translate(F.W / 2, F.H / 2); ctx.scale(z, z); ctx.translate(-cx, -cy);
  boardSmudges(ctx, L, F);
  let pen: [number, number] | null = null; let eraser: [number, number] | null = null; let pen_: [number, number] | null = null;
  const toScreen = (x: number, y: number): [number, number] => [(x - cx) * z + F.W / 2, (y - cy) * z + F.H / 2];
  // hanya area papan yang terlihat kamera yang digambar (video panjang tetap cepat)
  const vw = F.W / 2 / z, vh = F.H / 2 / z;
  const visible = (j: number) => L[j].x < cx + vw && L[j].x + F.W > cx - vw && L[j].y < cy + vh && L[j].y + F.H > cy - vh;
  for (let j = 0; j < S.length; j++) {
    const sc = S[j]; if (t < sc.start - .15) break;
    if (j < wipedBefore) continue;
    if (!visible(j) && !(j > 0 && visible(j - 1) && sc.connect)) continue;
    const ox = L[j].x, oy = L[j].y;
    // panah penghubung dari area sebelumnya
    if (j > 0 && sc.connect) {
      const k = easeIO(seg(t, sc.start - .15, sc.start + .55));
      const a = L[j - 1], b = L[j]; let p0: number[], p2: number[];
      if (a.row === b.row) { const dir = b.x > a.x ? 1 : -1; p0 = [a.x + F.W * (dir > 0 ? .86 : .14), a.y + F.H * .5]; p2 = [b.x + F.W * (dir > 0 ? .1 : .9), b.y + F.H * .5]; }
      else { p0 = [a.x + F.W * .5, a.y + F.H * .88]; p2 = [b.x + F.W * .5, b.y + F.H * .04]; }
      const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2 - F.H * .08];
      if (k > 0) { let d = `M${p0[0]},${p0[1]}`; const n = 16; for (let q = 1; q <= n; q++) { const pt = bez(p0, p1, p2, k * q / n); d += ` L${pt[0].toFixed(1)},${pt[1].toFixed(1)}`; } line(ctx, d, 10);
        const tip = bez(p0, p1, p2, k), pre = bez(p0, p1, p2, Math.max(0, k - .04)); if (k >= 1) { const ang = Math.atan2(tip[1] - pre[1], tip[0] - pre[0]); const L2 = 46 * F.u; line(ctx, `M${tip[0] - Math.cos(ang - .5) * L2},${tip[1] - Math.sin(ang - .5) * L2} L${tip[0]},${tip[1]} L${tip[0] - Math.cos(ang + .5) * L2},${tip[1] - Math.sin(ang + .5) * L2}`, 10); }
        if (k < 1) pen = toScreen(tip[0], tip[1]); }
    }
    const { times, kw } = wbTimeline(sc);
    ctx.save(); ctx.translate(ox, oy);
    // penghapus menyapu area ini menjelang adegan berikutnya
    const nx = S[j + 1]; let ek = -1;
    if (nx?.wbFx === 'erase') { ek = seg(t, nx.start - .8, nx.start - .1); if (ek > 0) { ctx.beginPath(); ctx.rect(F.W * ek * 1.1 - 60, -F.H, F.W * 3, F.H * 3); ctx.clip(); } }
    // latar sketsa / rumah-toko digambar dulu, baru tokoh & benda
    const bk = seg(t, sc.start + .1, sc.start + .95);
    if (sc.interact) { // adegan interaktif digambar sebagai sketsa di dalam bingkai area ini
      if (bk > 0) { ctx.save(); ctx.beginPath(); ctx.rect(F.W * .04, F.H * .04, F.W * .92 * bk, F.H * .92); ctx.clip(); drawInteract(ctx, F, sc, t); ctx.restore();
        wbPen(ctx, `M${F.W * .04},${F.H * .04} L${F.W * .96 * Math.max(.05, bk)},${F.H * .04} M${F.W * .04},${F.H * .96} L${F.W * .96 * Math.max(.05, bk)},${F.H * .96} M${F.W * .04},${F.H * .04} L${F.W * .04},${F.H * .96}${bk >= 1 ? ` M${F.W * .96},${F.H * .04} L${F.W * .96},${F.H * .96}` : ''}`, 7);
        if (j === i) mapAnchors((x, y) => toScreen(ox + x, oy + y));
        if (bk < 1) pen_ = toScreen(ox + F.W * .96 * bk, oy + F.H * (.2 + .6 * Math.abs(((bk * 5) % 2) - 1))); }
    }
    else if (sc.stage && bk > 0) { const [bx, by, bw, bh] = stageBox(F, sc.stage); ctx.save(); if (bk < 1) { ctx.beginPath(); ctx.rect(bx, by, bw * bk, bh); ctx.clip(); } drawStage(ctx, F, sc.stage, t); ctx.restore();
      wbPen(ctx, `M${F.W * .02},${F.floor + 6} Q${F.W * .5},${F.floor + 14} ${F.W * .98},${F.floor + 4}`, 6);
      if (bk < 1) { const zig = Math.abs(((bk * 6) % 2) - 1); pen_ = toScreen(ox + bx + bw * bk, oy + by + bh * (.1 + .8 * zig)); } }
    else if (sc.wbSet && bk > 0) { const p = drawWbSet(ctx, F, sc.wbSet, bk, t, sc.bare ? ['sofa', 'bed', 'counter'] : undefined); if (p) pen_ = toScreen(ox + p[0], oy + p[1]); }
    if (sc.crowd && t > sc.start + 1 && !sc.interact) drawCrowd(ctx, F, sc, t);
    for (const a of sc.interact ? [] : sc.actors) {
      const rs = times.get(a)!; const k = seg(t, rs, rs + .9); if (k <= 0) continue;
      if (a.exitAt != null && t > a.exitAt && a.anim !== 'vanish') continue;
      const doorLead = sc.stage?.enterAt != null && a === sc.actors.find(q => q.kind === 'person');
      if (k < 1 && !doorLead) {
        const [bx, by, bw, bh] = actorBox(F, a);
        ctx.save(); ctx.beginPath(); ctx.rect(bx - 20, by - 20, (bw + 40) * k, bh + 40); ctx.clip();
        if (a.kind === 'person') drawPerson(ctx, F, a, t, sc); else drawProp(ctx, F, a, t, sc); ctx.restore();
        const zig = Math.abs(((k * 7) % 2) - 1); pen = toScreen(ox + bx + bw * k, oy + by + bh * (.15 + .7 * zig));
      } else { if (a.kind === 'person') drawPerson(ctx, F, a, t, sc); else drawProp(ctx, F, a, t, sc); }
    }
    if (sc.keyword && t >= kw && !sc.interact) { const k = seg(t, kw, kw + 1.0); const tip = drawKeyword(ctx, F, sc.keyword, k, j, t); if (k < 1) pen = toScreen(ox + tip[0], oy + tip[1]);
      const ak = seg(t, kw + .85, kw + 1.35); if (ak > 0) { const tp = wbAnnotate(ctx, F, sc, ak, j, t); if (tp) pen = toScreen(ox + tp[0], oy + tp[1]); } }
    for (const a of sc.actors) if (a.kind === 'person' && a.label) { const lk = seg(t, times.get(a)! + 1.0, times.get(a)! + 1.5); if (lk > 0 && !(a.exitAt != null && t > a.exitAt)) { const tp = wbPersonLabel(ctx, F, a, lk, j); if (tp) pen = toScreen(ox + tp[0], oy + tp[1]); } }
    if (pen_) { pen = pen_; pen_ = null; }
    const dk = seg(t, sc.start + .9, sc.start + 2.2); if (dk > 0) chalkDoodles(ctx, F, j, dk, t);
    ctx.restore();
    if (ek > 0 && ek < 1) { // jejak hapusan + penghapus
      ctx.save(); ctx.translate(ox, oy); ctx.globalAlpha = .35 * (1 - ek); ctx.fillStyle = WBP.white ? '#D9DCE2' : '#5E7468';
      for (let q = 0; q < 6; q++) ctx.fillRect(0, F.H * (q / 6), F.W * ek * 1.1 - 60, F.H / 6 - 18);
      ctx.restore(); eraser = toScreen(ox + F.W * ek * 1.1 - 60, oy + F.H * (.5 + .32 * Math.sin(ek * 26)));
    }
  }
  ctx.restore();
  if (eraser) drawEraser(ctx, F, eraser[0], eraser[1], t);
  // garis pindah adegan: goresan spidol tebal menyapu layar
  if (cur.wbFx === 'line' && i > 0) { const k = seg(t, cur.start - .2, cur.start + .5), fo = 1 - seg(t, cur.start + .5, cur.start + .9); if (k > 0 && fo > 0) wbSweep(ctx, F, k, fo, i); }
  if (!WBP.white) chalkDust(ctx, F);
  if (pen) drawPenHand(ctx, F, pen[0], pen[1], t);
  const sty = STYLES[plan.style ?? 'flat'] ?? STYLES.flat;
  const wsub = WBP.white ? { ...sty.subtitle, color: '#262A36', stroke: '#F7F6F1' } : sty.subtitle; const wOn = plan.showSubtitles && sty.subtitles && plan.subtitles?.length;
  if (wOn) drawSubtitle(ctx, plan.subtitles!, t, F.W, F.H, wsub, F.v ? 1 : .8);
  if (cur.interact && t > cur.start + .6) drawCalloutWords(ctx, F, cur, wOn ? plan.subtitles : undefined, t, wsub, F.v ? 1 : .8);
  const fe = seg(t, plan.duration - .5, plan.duration); if (fe > 0) { ctx.save(); ctx.globalAlpha = fe; ctx.fillStyle = WBP.white ? '#FFFFFF' : '#0E1512'; ctx.fillRect(0, 0, F.W, F.H); ctx.restore(); }
}

/** penghapus papan (kayu + bludru) */
function drawEraser(ctx: Ctx, F: Frame, x: number, y: number, t: number) {
  rawDraw(() => withT(ctx, x, y + Math.sin(t * 30) * 4 * F.u, -12, F.u, () => {
    rect(ctx, -150, -60, 300, 80, 16, '#C8955F', true, 5); rect(ctx, -150, 20, 300, 44, 10, WBP.white ? '#3A3F4B' : '#E9E6DA', true, 5);
    line(ctx, 'M-120,-35 L120,-35', 4); sh(ctx, 'M-60,-60 Q-80,-140 -30,-170 Q20,-200 60,-150 Q90,-110 70,-60Z', '#F1C7A6', true, 5);
  }));
}
/** goresan lebar menyapu layar (pindah adegan) */
function wbSweep(ctx: Ctx, F: Frame, k: number, fo: number, seed: number) {
  ctx.save(); ctx.globalAlpha = fo; ctx.strokeStyle = WBP.white ? ['#2F6FD6', '#E0533D', '#2E9E5B'][seed % 3] : WBP.ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = 46 * F.u; ctx.beginPath(); const n = 40;
  for (let q = 0; q <= n * k; q++) { const u = q / n; const x = -F.W * .1 + u * F.W * 1.2, y = F.H * (.5 + .22 * Math.sin(u * Math.PI * 2.4 + seed)); q ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke(); ctx.restore();
}

// =====================================================================
// Paper cut: paku keling di sendi tokoh & tekstur serat kertas
// =====================================================================
function pin(ctx: Ctx, x: number, y: number) { rawDraw(() => { circ(ctx, x, y, 9, '#C9A24A', '#7A5C22', 2.5); circ(ctx, x - 3, y - 3, 3, '#F3DE9A', false); }); }
function paperPins(ctx: Ctx, st: CharState) {
  const A = armsOf(st);
  withT(ctx, 0, A.knee * .6, A.lean, 1, () => { pin(ctx, -92, -175); pin(ctx, 92, -175); pin(ctx, A.l.e[0], A.l.e[1]); pin(ctx, A.r.e[0], A.r.e[1]); });
  pin(ctx, -38, 14); pin(ctx, 38, 14);
}
let fiber: any = null;
function paperTexture(ctx: Ctx, F: Frame) {
  if (!fiber) {
    const N = 384; const c: any = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(N, N) : Object.assign(document.createElement('canvas'), { width: N, height: N });
    const g = c.getContext('2d'); let seed = 11; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 5000; i++) { const v = 205 + r() * 50; g.fillStyle = `rgba(${v},${v - 8},${v - 20},${.35 + r() * .4})`; g.fillRect(r() * N, r() * N, 1 + r() * 2, 1 + r() * 2); }
    g.strokeStyle = 'rgba(150,120,90,.16)'; g.lineWidth = 1; for (let i = 0; i < 260; i++) { const x = r() * N, y = r() * N, a = r() * Math.PI * 2, L = 6 + r() * 22; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 1) * L * .5, y + Math.sin(a + 1) * L * .5, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
    fiber = c;
  }
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; const p = ctx.createPattern(fiber, 'repeat'); if (p) { ctx.fillStyle = p; ctx.globalAlpha = .9; ctx.fillRect(0, 0, F.W, F.H); }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  const v = ctx.createRadialGradient(F.W / 2, F.H / 2, F.H * .35, F.W / 2, F.H / 2, F.H * .8); v.addColorStop(0, 'rgba(60,40,20,0)'); v.addColorStop(1, 'rgba(60,40,20,.28)'); ctx.fillStyle = v; ctx.fillRect(0, 0, F.W, F.H);
  ctx.restore();
}

// =====================================================================
// PETA SEJARAH: satu peta perkamen; kamera terbang antar adegan; wilayah menyala,
// rute + ikon bergerak, penanda ikon, label, pita tahun; tokoh hanya kepala dalam medali.
// =====================================================================
const HL_RED = '#B5452F';
const ll = (v: any): [number, number] | null => {
  if (v && !Array.isArray(v) && typeof v === 'object') v = [v.lon ?? v.lng ?? v.longitude, v.lat ?? v.latitude]; // {lat, lon} dari Gemini
  if (!Array.isArray(v) || v.length < 2 || !isFinite(+v[0]) || !isFinite(+v[1])) return null;
  let a = +v[0], b = +v[1]; if (Math.abs(b) > 90 && Math.abs(a) <= 90) [a, b] = [b, a]; // [lintang, bujur] tertukar
  return [clamp(a, -180, 180), clamp(b, -85, 85)];
};
/** potong teks di batas kata */
const cutWords = (x: string, n: number) => { x = x.trim(); if (x.length <= n) return x; const c = x.slice(0, n + 1); const i = c.lastIndexOf(' '); return (i > n * .45 ? c.slice(0, i) : x.slice(0, n)).replace(/[,.;:\-–]+$/, ''); };
const EVENT_ALIAS: Record<string, string> = { war: 'battle', perang: 'battle', pertempuran: 'battle', fight: 'battle', bomb: 'explosion', bom: 'explosion', ledakan: 'explosion', earthquake: 'quake', gempa: 'quake', hurricane: 'storm', typhoon: 'storm', badai: 'storm', eruption: 'volcano', letusan: 'volcano', kebakaran: 'fire', pengepungan: 'siege' };
/**
 * Peta nyata: cari nama tempat/negara yang disebut di kalimat adegan (dan di "focus"),
 * lalu kamera terbang & zoom ke sana tepat saat disebut, dengan penanda dan sorotan perbatasan.
 */
const MOVE_RE = /(menyerang|menyerbu|menyisir|bergerak|berlayar|menuju|dikirim|mengirim|invasi|menginvasi|bermigrasi|migrasi|berangkat|merebut|menaklukkan|ekspedisi|menyeberang|mengungsi|berbaris|maju ke|masuk ke|tiba di|sampai di|hingga ke|terbang ke|berbelok ke|terbawa|hanyut|mendarat di|\bdari\b.+\bke\b)/i;
const ANNEX_ACT = /\b(mencaplok|menganeksasi|menduduki|menguasai|merebut|menaklukkan|menjajah|menginvasi|mengambil alih)\b/i;
const ANNEX_PAS = /\b(dicaplok|dianeksasi|diduduki|dikuasai|direbut|ditaklukkan|dijajah|diambil alih|jatuh ke tangan)\b/i;
const SPLIT_RE = /(pecah|bubar|dibubarkan|runtuh|terpecah|bersatu|reunifikasi|berpisah|memisahkan diri|hilang dari peta|lenyap dari peta)/i;
const THEN_RE = /\b(dulu|dahulu|dulunya)\b[^.]*\b(kini|sekarang|saat ini|hari ini)\b/i;
const ATTACK_RE = /(menyerang|menyerbu|(pasukan|tentara|marinir|sekutu)[^.]*mendarat|serangan|invasi|menginvasi|merebut|menaklukkan|menggempur|menyisir|mengepung|ofensif|agresi)/i;
const PLANE_RE = /(pesawat|terbang|penerbangan|\bjet\b|maskapai|lepas landas|^(?!.*(pasukan|tentara|marinir|armada|kapal)).*mendarat)/i;
const CASTLE_RE = /(kerajaan|istana|keraton|kraton|benteng|kesultanan|kekaisaran|ibu kota kerajaan|kadipaten)/i;
const GROW_RE = /(meluas|perluasan|wilayah|kekuasaan|menguasai|membentang|kejayaan|ekspansi|menaklukkan|puncak|terbesar|mencakup|seluruh nusantara)/i;
const COMPARE_RE = /(dibandingkan|dibanding|versus|\bvs\.?\b|lebih (besar|luas|kecil|banyak|kaya|kuat|padat|sedikit|miskin|tinggi) (dari|daripada)|sementara itu)/i;
const YEAR_RE = /\b(?:tahun\s+)?(1[0-9]{3}|20[0-9]{2})\b/g;
const INFO_UNITS: [RegExp, string][] = [[/^(km|kilometer)$/i, 'Kilometer'], [/^mil$/i, 'Mil'], [/^(tentara|prajurit|pasukan|serdadu)$/i, 'Pasukan'], [/^(korban|jiwa|tewas|meninggal)$/i, 'Korban jiwa'],
  [/^penumpang$/i, 'Penumpang'], [/^(orang|warga)$/i, 'Orang'], [/^penduduk$/i, 'Penduduk'], [/^kapal$/i, 'Kapal'], [/^pesawat$/i, 'Pesawat'], [/^tank$/i, 'Tank'], [/^(hari)$/i, 'Hari'], [/^(meter|m)$/i, 'Meter'],
  [/^(persen|%)$/i, 'Persen'], [/^ton$/i, 'Ton'], [/^(pulau)$/i, 'Pulau'], [/^(dolar|usd)$/i, 'Dolar AS'], [/^(rupiah)$/i, 'Rupiah'], [/^(pengungsi)$/i, 'Pengungsi'], [/^(km2|km²)$/i, 'Kilometer persegi']];
/** angka penting di kalimat (bukan tahun) → kartu info */
function infoOf(tx: string): { value: string; label: string }[] {
  const out: { value: string; label: string }[] = [];
  const re = /(\d[\d.,]*)\s*(ribu|juta|miliar|triliun)?\s*(km²|km2|[a-zA-Z%]+)?/g; let m: RegExpExecArray | null;
  while ((m = re.exec(tx)) && out.length < 2) {
    const n = m[1].replace(/[.,]$/, ''); const unit = m[3] ?? ''; if (!unit && !m[2]) continue; if (/^(1[0-9]{3}|20[0-9]{2})$/.test(n) && !m[2] && !/^(km|tentara|prajurit|orang|jiwa|korban|penumpang|kapal)/i.test(unit)) continue;
    const u2 = INFO_UNITS.find(([r]) => r.test(unit)); if (!u2) continue;
    out.push({ value: n + (m[2] ? ' ' + m[2] : '') + (u2[1] === 'Persen' ? '%' : ''), label: u2[1] === 'Persen' ? 'Persentase' : u2[1] });
  }
  return out;
}
/** seberapa jauh posisi kata (0–1) di kalimat */
const posOf = (tx: string, re: RegExp) => { const m = re.exec(tx); re.lastIndex = 0; return m ? m.index / Math.max(1, tx.length) : -1; };
/** kalimat tanya / renungan / penutup → kamera tenang (pandangan lebar, mundur pelan) */
const CALM_RE = /(\?|^\s*(jadi|maka|lalu|apakah|mengapa|kenapa|bagaimana|siapa)\b|sebenarnya|menurutmu|menurut kalian|kesimpulan|pelajaran|renungkan|hingga kini|sampai sekarang|sampai hari ini|sejarah mencatat|warisan|selamanya|akankah|tak pernah terlupa)/i;
const FRONT_RE = /(garis depan|garis pertempuran|\bfront\b|terdesak|dipukul mundur|memukul mundur|mundur|merangsek|menerobos|bertahan|terus maju|semakin dalam)/i;
const BACK_RE = /(dipukul mundur|mundur|terdesak|terusir|ditarik|kalah)/i;
const PINCER_RE = /(menjepit|dari dua arah|dua arah|mengapit|gerakan capit|dari utara dan selatan|dari selatan dan utara|dari timur dan barat|dari barat dan timur|dari segala arah)/i;
const FLOW_RULES: [RegExp, FlowKind][] = [[/(menyebar|penyebaran|wabah|pandemi|virus|menular|tersebar)/i, 'spread'], [/(perdagangan|berdagang|jalur dagang|jalur rempah|jalur sutra|mengekspor|ekspor|impor|rempah-rempah|komoditas)/i, 'trade'],
  [/(migrasi|bermigrasi|merantau|perantau|diaspora|eksodus|pengungsi|mengungsi|transmigrasi|urbanisasi|berpindah ke|imigran)/i, 'people']];
const NIGHT_RE = /(malam hari|tengah malam|pada malam|malam itu|malam-malam|subuh|fajar|matahari terbenam|matahari terbit|zona waktu|siang dan malam|gelap gulita|dini hari)/i;
const DAYS_RE = /(\d+)\s*(hari|minggu|bulan|tahun)\b/i;
const CHORO_TITLE = /(utang|penduduk|populasi|kasus|korban|ekspor|impor|produksi|pdb|pendapatan|luas|kemiskinan|pengangguran|emisi|harga|cadangan|jumlah)/i;
/** angka berurutan per tempat di kalimat ("Jepang 260%, Yunani 180%, Italia 140%") → peta warna */
function choroOf(tx: string, hits: Resolved[]): MapSpec['choro'] {
  const low = tx.toLowerCase(); const H = hits.filter(h => h.country || h.prov).map(h => ({ h, i: low.indexOf(h.name) })).filter(x => x.i >= 0).sort((a, b) => a.i - b.i);
  if (H.length < 3) return; const items: { name: string; value: number; text: string }[] = []; let pct = false;
  H.forEach((x, j) => {
    const part = tx.slice(x.i + x.h.name.length, j + 1 < H.length ? H[j + 1].i : tx.length);
    const m = /(\d[\d.,]*)\s*(ribu|juta|miliar|triliun)?\s*(%|persen)?/i.exec(part); if (!m) return;
    const raw = m[1].replace(/[.,]$/, ''); const dot = /^\d{1,3}(\.\d{3})+$/.test(raw); const v = parseFloat(dot ? raw.replace(/\./g, '') : raw.replace(/\./g, '').replace(',', '.'));
    if (!isFinite(v)) return; const mul = { ribu: 1e3, juta: 1e6, miliar: 1e9, triliun: 1e12 }[(m[2] ?? '').toLowerCase() as 'ribu'] ?? 1; if (m[3]) pct = true;
    items.push({ name: x.h.prov ?? x.h.country!, value: v * mul, text: raw + (m[2] ? ' ' + m[2] : '') + (m[3] ? '%' : '') });
  });
  if (items.length < 3) return; const tt = CHORO_TITLE.exec(tx)?.[1];
  return { items, unit: pct ? 'Persen' : undefined, title: tt ? tt[0].toUpperCase() + tt.slice(1).toLowerCase() : undefined };
}
export function autoMap(plan: Plan) {
  // bendera umum dari Gemini → bendera negara di titik itu (bukan lagi bendera merah-putih untuk semua)
  for (const sc of plan.scenes) for (const k of sc.map?.markers ?? []) if (k.icon === 'flag') { const rg = REGION_FLAG[(k.label ?? '').toLowerCase()]; if (rg) { k.icon = 'flag:' + rg; continue; } const c = countryAt(k.at[0], k.at[1]); k.icon = c && hasFlag(c) ? 'flag:' + c : 'pin'; }
  const F = frameOf(plan.orientation); const aspect = F.W / F.H; const COLS = ['red', 'blue', 'green', 'gold', 'purple', 'orange'];
  const textOf = (sc: Scene) => sc.text || (plan.subtitles ?? []).filter(c => c.end > sc.start + .1 && c.start < sc.end - .1).map(c => c.text).join(' ');
  const title = (n: string) => n.replace(/\b\w/g, c => c.toUpperCase()).slice(0, 24);
  // tema peta otomatis dari isi naskah
  const allTx = plan.scenes.map(textOf).join(' '); const years = [...allTx.matchAll(YEAR_RE)].map(m => +m[1]);
  if (!plan.mapTheme) plan.mapTheme = guessMapTheme(allTx, years);
  const introEnd = mapIntroEnd(plan);
  // warna pihak tetap sama sepanjang video (Jerman selalu merah, Polandia selalu biru, ...)
  const sideCol = new Map<string, string>(); let colN = 0;
  const colorFor = (key?: string) => { if (!key) return COLS[col++ % COLS.length]; let c = sideCol.get(key); if (!c) { const used = new Set(sideCol.values()); c = COLS.find(x => !used.has(x)) ?? COLS[colN % COLS.length]; colN++; sideCol.set(key, c); } return c; };
  const sideName = (c: string) => findEra(c)?.name ?? idName(c) ?? c;
  let col = 0, routeN = 0; let prevPt: [number, number] | null = null; let cur: View | null = null; let curYear: number | undefined, yearSi = -9, calmNow = false, siNow = 0;
  const nm = (n: string) => { const c = COUNTRY_ALIAS[n] || findCountry(n)?.name.toLowerCase() === n ? idName(findCountry(n)?.name ?? n) : undefined; const er = findEra(n); const t = er?.name ?? c ?? provLabel(n) ?? title(n); return calmNow || siNow - yearSi > 1 ? t : eraName(t, curYear); };
  /** koordinat [lintang, bujur] tertukar yang masih dalam rentang: tukar bila versi tertukar jauh lebih dekat ke tempat yang disebut */
  const fixSwapped = (m: MapSpec, hits: Resolved[]) => {
    if (!hits.length) return;
    const dd = (p: [number, number]) => Math.min(...hits.map(h => Math.hypot(p[0] - h.center[0], p[1] - h.center[1]) / Math.max(4, h.span)));
    const fx = (p?: [number, number] | null) => { if (!p) return; const q: [number, number] = [p[1], p[0]]; if (dd(p) > .8 && dd(q) < .35 && dd(q) < dd(p) * .3) { p[0] = q[0]; p[1] = q[1]; } };
    fx(m.center); for (const k of m.markers ?? []) fx(k.at); for (const l of m.labels ?? []) fx(l.at); for (const e of m.events ?? []) fx(e.at);
    for (const r of m.routes ?? []) { const sw = r.path.map(p => [p[1], p[0]] as [number, number]); const a = r.path.reduce((x, p) => x + dd(p), 0), b = sw.reduce((x, p) => x + dd(p), 0); if (a > r.path.length * 1.2 && b < a * .4) r.path.forEach((p, j) => { p[0] = sw[j][0]; p[1] = sw[j][1]; }); }
  };
  const figShown = new Set<string>(); let figSide = 0;
  plan.scenes.forEach((sc, si) => {
    const len = Math.max(1.2, sc.end - sc.start); const t0 = Math.max(sc.start, si === 0 ? introEnd + .1 : sc.start);
    // tokoh sejarah disebut → medali kepala + nama + tahun hidup (sekali per tokoh, maks. satu per adegan)
    { const tx0 = textOf(sc) ?? ''; const fg = findFigure(tx0); const tag = (f: Figure) => f.name + '|' + f.years;
      for (const a of sc.actors) if (a.kind === 'person' && a.label && !a.label.includes('|')) { const g = findFigure(a.label); if (g) { a.label = tag(g.f); a.character = a.character ?? g.f.ch; figShown.add(g.f.name); } }
      if (fg && !figShown.has(fg.f.name)) { const pa = sc.actors.find(a => a.kind === 'person');
        if (pa) { if (!pa.label?.includes('|')) { pa.label = tag(fg.f); pa.character = fg.f.ch; } }
        else if (len >= 2.5) sc.actors.push({ kind: 'person', character: fg.f.ch, slot: figSide++ % 2 ? 'bottom-right' : 'bottom-left', label: tag(fg.f), enterAt: clamp(t0 + fg.pos * len * .5, t0 + .2, sc.end - 2) } as Actor);
        figShown.add(fg.f.name); } }
    const tx = textOf(sc) ?? ''; const last = si === plan.scenes.length - 1;
    const hits: (Resolved & { t: number })[] = [];
    const add = (name: string, t: number) => { const r = resolvePlace(name, aspect); if (r && !hits.some(h => h.name === r.name || (h.country && h.country === r.country) || (h.prov && r.prov && provKey(h.prov) === provKey(r.prov)))) hits.push({ ...r, t }); };
    for (const f of sc.map?.focus ?? []) add(f, t0);
    for (const h of scanAll(tx)) add(h.name, clamp(t0 + h.pos * len * .5 - .1, t0, sc.end - 1.4)); // disebut → muncul lebih awal (½ jalan kalimat)
    hits.sort((a, b) => a.t - b.t);
    // sebutan pendek di dalam sebutan panjang ("Jerman" di "Jerman Barat", "Pakistan" di "Pakistan Timur") dibuang
    { const lw = tx.toLowerCase(); const cnt = (w: string) => lw.split(w).length - 1;
      for (let q = hits.length - 1; q >= 0; q--) { const a = hits[q].name; const longer = hits.filter(b => b.name.startsWith(a + ' ') || b.name.endsWith(' ' + a)); if (longer.length >= 2 || (longer.length && cnt(a) <= longer.reduce((x, b) => x + cnt(b.name), 0))) hits.splice(q, 1); } }
    // tempat penting di dalam kota (Hotel Yamato, Monas): nama kotanya tidak ikut menarik kamera menjauh
    for (const lm of hits.filter(h => h.span < 1)) for (let q = hits.length - 1; q >= 0; q--) { const h = hits[q]; if (h !== lm && h.span > lm.span && !h.country && Math.hypot(h.center[0] - lm.center[0], h.center[1] - lm.center[1]) < Math.max(.6, h.span * .12)) hits.splice(q, 1); }
    // "bendera Belanda", "bahasa Inggris": bukan tempat
    { const lw0 = tx.toLowerCase(); if (hits.length > 1) for (let q = hits.length - 1; q >= 0; q--) { const ix = lw0.indexOf(hits[q].name); if (ix > 0 && /(bendera|bahasa|lagu|budaya|mata uang|masakan|gaya|bangsa)\s+$/.test(lw0.slice(Math.max(0, ix - 12), ix))) hits.splice(q, 1); } }
    // negara sebagai pelaku ("pasukan Belanda", "kekuasaan Belanda") tidak ikut menarik kamera bila ada tempat lain yang lebih khusus
    const low = tx.toLowerCase();
    const mv0 = MOVE_RE.test(tx); if ((hits.some(h => !h.country) || (!mv0 && hits.length > 1)) && !(mv0 && !prevPt && hits.length < 3)) for (let q = hits.length - 1; q >= 0; q--) { const h = hits[q]; if (!h.country) continue; const occ = [...low.matchAll(new RegExp(h.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'))].map(x => x.index!).filter(ix => !hits.some(o => o !== h && o.name.endsWith(' ' + h.name) && low.slice(Math.max(0, ix - o.name.length + h.name.length), ix + h.name.length) === o.name)); if (occ.length && occ.every(ix => ix > 0 && /(pasukan|tentara|armada|kapal|bangsa|orang|penjajah|kolonial|pemerintah|kerajaan|kekuasaan|serdadu|prajurit|kompeni|militer|dikuasai|dijajah|diduduki|milik|oleh|jajahan)\s+$/.test(low.slice(Math.max(0, ix - 14), ix)))) hits.splice(q, 1); }
    // nama perang ("Perang Jawa", "Perang Aceh") bukan tempat kejadian bila ada tempat lain yang disebut
    if (hits.length > 1) for (let q = hits.length - 1; q >= 0; q--) { const ix = low.indexOf(hits[q].name); if (ix > 0 && /perang\s+$/.test(low.slice(Math.max(0, ix - 8), ix))) hits.splice(q, 1); }
    // "dari X" = asal, "ke/menuju/hingga Y" = tujuan
    const near = (re: RegExp) => { let best: (typeof hits)[number] | undefined, bd = 1e9; for (const h of hits) { const ix = low.indexOf(h.name); if (ix < 0) continue; const pre = low.slice(Math.max(0, ix - 12), ix); const mm = re.exec(pre); if (mm && pre.length - mm.index < bd) { bd = pre.length - mm.index; best = h; } } return best; };
    const viaH = near(/\b(melalui|lewat|via|menembus|melewati)\s+(kota\s+)?$/), fromH = near(/\bdari\s+(kota\s+|pelabuhan\s+)?$/), toH = near(/\b(ke|menuju|hingga|sampai|tiba di|mendarat di)\s+(kota\s+|pelabuhan\s+)?$/);
    siNow = si;
    const m: MapSpec = sc.map ?? {}; sc.map = m;
    fixSwapped(m, hits);
    const gem = !!m.center; // pandangan dari Gemini dihormati (kecuali kalimat tenang)
    // tahun (dan tahun akhir untuk angka berputar)
    const ys = [...tx.matchAll(YEAR_RE)].map(x => x[1]); if (!m.year && ys[0]) m.year = ys[0];
    if (!m.yearTo && ys.length >= 2 && ys[1] !== m.year && /(hingga|sampai|sampai dengan|-|–|ke tahun|menjelang)/i.test(tx)) m.yearTo = ys[1];
    if (m.year && isFinite(parseInt(m.year, 10))) { curYear = parseInt(m.year, 10); yearSi = si; }
    // negara modern pada zamannya: Rusia 1960 → Uni Soviet, India 1900 → Hindia Britania
    if (curYear) for (const h of hits) { if (!h.country || ERA_NAMES.includes(h.name)) continue; const en = eraFor(h.country, curYear); if (en) { h.country = en; h.name = findEra(en)?.name.toLowerCase() ?? h.name; } }
    // peta sebelum-sesudah: negara lama pecah/bubar/bersatu, atau "dulu ... kini"
    if (!m.swipe && plan.mapWorld !== 'imaginary' && (SPLIT_RE.test(tx) || THEN_RE.test(tx))) {
      const er = hits.map(h => (h.country ? findEra(h.country) : undefined) ?? findEra(h.name)).find(Boolean);
      if (er) { const now = THEN_RE.test(tx) && !SPLIT_RE.test(tx); const a = Math.min(er.to, Math.max(er.from, curYear ?? er.to)), b = now ? 2025 : er.to + 1;
        m.swipe = { a, b, at: clamp(t0 + len * .3, t0 + .6, sc.end - 2.6), dur: 2, era: er.key }; if (!now) { m.year = String(a); m.yearTo = String(b); } curYear = b; yearSi = si; }
    }
    const moving = MOVE_RE.test(tx) || (PLANE_RE.test(tx) && hits.length === 1 && !!prevPt);
    const calm = m.calm ?? (CALM_RE.test(tx) || (last && !moving && !ANNEX_ACT.test(tx) && !ANNEX_PAS.test(tx))); if (calm) m.calm = true; calmNow = calm;
    const fk = FLOW_RULES.find(([re]) => re.test(tx));
    // cuaca & malam
    if (!m.weather) { const w = WEATHER_RULES.find(([re]) => re.test(tx)); if (w && !(w[1] === 'rain' && /(tsunami)/i.test(tx))) m.weather = w[1]; }
    if (m.night == null && NIGHT_RE.test(tx)) m.night = true;
    // peta warna data (≥3 tempat dengan angka)
    if (!m.choro) { const ch = choroOf(tx, hits); if (ch) m.choro = ch; }
    // perbandingan dua negara → layar dibagi dua
    const ctry = hits.filter(h => h.country);
    if (!m.compare && !m.choro && ctry.length >= 2 && COMPARE_RE.test(tx)) { const nums = infoOf(tx).map(x => x.value); m.compare = { a: ctry[0].country!, b: ctry[1].country!, stats: [nums[0], nums[1]] }; }
    if (!m.info?.length && !m.compare && !m.choro) { const inf = infoOf(tx).filter(x => !(moving && /^(Hari|Kilometer)$/.test(x.label))); if (inf.length) m.info = inf; }
    // kerajaan yang meluas
    const ek = empireKey(tx); let growView = false;
    if (ek && !m.choro && !calm && !(fk && hits.length) && (GROW_RE.test(tx) || (EMPIRES[ek].countries && /(jajahan|koloni|wilayah|daerah|menjajah|menguasai|kekuasaan|imperium|kekaisaran)/i.test(tx))) && !(m.highlights ?? []).some(h => h.grow)) {
      const E = EMPIRES[ek]; m.highlights = m.highlights ?? []; const c0 = colorFor('e:' + ek);
      if (E.region) {
        const reg = E.region; const seed = hits[0]?.center ?? reg.reduce((a, q) => [a[0] + q[0] / reg.length, a[1] + q[1] / reg.length], [0, 0] as [number, number]);
        m.highlights.push({ region: reg, color: c0, at: t0 + .2, grow: true, seed });
        if (!hits.length || hits.every(h => !h.area)) { const lo = reg.map(q => q[0]), la = reg.map(q => q[1]); m.center = [(Math.min(...lo) + Math.max(...lo)) / 2, (Math.min(...la) + Math.max(...la)) / 2]; m.span = clamp(Math.max(Math.max(...lo) - Math.min(...lo), (Math.max(...la) - Math.min(...la)) * aspect) * 1.25, 10, 140); m.flyAt = sc.start; growView = true; }
      } else if (E.countries) { // jajahan: negara menyala satu per satu dari pusat kerajaan
        const sd = E.seed ?? [0, 0]; const L = E.countries.map(n => ({ n, c: resolvePlace(n, aspect) })).filter(x => x.c).sort((a, b) => Math.hypot(a.c!.center[0] - sd[0], a.c!.center[1] - sd[1]) - Math.hypot(b.c!.center[0] - sd[0], b.c!.center[1] - sd[1]));
        const span = Math.max(1.4, len - 1.6); L.forEach((x, j) => m.highlights!.push({ country: x.c!.country ?? x.n, color: c0, at: t0 + .3 + span * j / Math.max(1, L.length) }));
        const lo = [sd[0], ...L.map(x => x.c!.center[0])], la = [sd[1], ...L.map(x => x.c!.center[1])];
        m.center = [(Math.min(...lo) + Math.max(...lo)) / 2, (Math.min(...la) + Math.max(...la)) / 2]; m.span = clamp(Math.max(Math.max(...lo) - Math.min(...lo), (Math.max(...la) - Math.min(...la)) * aspect) * 1.2, 20, 300); m.flyAt = sc.start; growView = true; m.spot = false;
        if (!m.labels?.length) m.labels = [{ at: sd, text: E.name.slice(0, 24), t: t0 + .3, big: true }];
      }
    }
    // kejadian (perang, pengepungan, ledakan, tsunami, gempa, badai, kebakaran, radar, gunung meletus)
    const evK = /\b(setelah|sesudah|pasca|usai|seusai|sejak)\s+(perang|pertempuran)\b/i.test(tx) ? undefined : EVENT_RULES.find(([re]) => re.test(tx)); // "setelah perang" = sudah lewat
    if (!m.events?.length && evK && !calm) {
      const tgt = (toH ?? hits.find(h => !h.country && !h.area) ?? hits[hits.length - 1])?.center ?? prevPt ?? m.center; const p = posOf(tx, evK[0]);
      if (tgt) m.events = [{ kind: evK[1], at: tgt, t: clamp(p >= 0 ? t0 + p * len * .55 : t0 + .6, t0 + .3, sc.end - 1) }];
    }
    if (!hits.length) {
      if (calm && cur) { m.center = cur.center; m.span = cur.span; m.flyAt = sc.start; } // penutup tanpa tempat: mundur pelan dari pandangan terakhir
      if (m.night && !m.center && cur) { m.center = cur.center; m.span = Math.max(cur.span, 40); }
      if (m.center) cur = { center: m.center, span: m.span ?? 40 };
      return;
    }
    const viewOf = (g: typeof hits): { center: [number, number]; span: number } => {
      if (g.length === 1) return { center: g[0].center, span: g[0].span };
      const lo = g.map(h => h.center[0]), la = g.map(h => h.center[1]);
      const dLon = Math.max(...lo) - Math.min(...lo), dLat = Math.max(...la) - Math.min(...la);
      return { center: [(Math.max(...lo) + Math.min(...lo)) / 2, (Math.max(...la) + Math.min(...la)) / 2], span: clamp(Math.max(dLon * 1.6, dLat * 1.6 * aspect, ...g.map(h => h.span * .8)), g.every(h => h.span < 1) ? .3 : 6, 140) };
    };
    const routeSides: (string | undefined)[] = [];
    // arus perpindahan (migrasi, perdagangan, penyebaran wabah/agama)
    if (!m.flows?.length && !m.routes?.length && !m.choro && !m.compare && fk && !ATTACK_RE.test(tx) && !PLANE_RE.test(tx) && (hits.length >= 2 || prevPt || fk[1] === 'spread')) {
      const one = hits.length === 1 && fk[1] !== 'spread' && !!prevPt && !fromH; const s0 = fromH ?? hits[0];
      const src = one ? prevPt! : s0.center; let dest = (one ? hits : hits.filter(h => h !== s0)).map(h => h.center).filter(d => Math.hypot(d[0] - src[0], d[1] - src[1]) > 1.5);
      if (!dest.length || (fk[1] === 'spread' && /(seluruh dunia|ke seluruh|berbagai negara|mendunia|global)/i.test(tx))) dest = WORLD_DEST.filter(d => Math.hypot(d[0] - src[0], d[1] - src[1]) > 20).slice(0, 6);
      if (dest.length) { m.flows = [{ from: src, to: dest.slice(0, 7), kind: fk[1], color: fk[1] === 'spread' ? 'red' : fk[1] === 'trade' ? 'gold' : COLS[col % COLS.length], at: t0 + .4 }];
        const v = viewOf([src, ...dest].map(c => ({ ...hits[0], center: c, span: 6 }))); m.center = v.center; m.span = clamp(v.span * 1.1, 10, 300); m.flyAt = sc.start; }
    }
    // gerakan (pasukan/armada/pesawat): dari tempat pertama ke terakhir, atau dari tempat terakhir adegan sebelumnya
    if (!m.routes?.length && !m.flows?.length && !m.compare && !m.choro && !calm && moving && (hits.length >= 2 || prevPt)) {
      // pelaku di awal kalimat ("Jerman menyerang Prancis") = asal rute
      const mvIx = MOVE_RE.exec(tx)?.index ?? -1; const subjFirst = hits.length >= 2 && !!hits[0].country && mvIx > 0 && low.indexOf(hits[0].name) >= 0 && low.indexOf(hits[0].name) < mvIx;
      const one = hits.length < 2 || (!!prevPt && !/\bdari\b/i.test(tx) && !subjFirst); const from = one ? { ...hits[0], name: '_prev', center: prevPt!, country: countryAt(prevPt![0], prevPt![1]), t: t0, span: 10 } as (Resolved & { t: number }) : fromH ?? (subjFirst ? hits[0] : hits.find(h => h.country) ?? hits[0]);
      const to = one ? (toH ?? [...hits].reverse().find(h => h !== viaH) ?? hits[hits.length - 1]) : (toH && toH !== from ? toH : [...hits].reverse().find(h => h !== from && h !== viaH) ?? [...hits].reverse().find(h => h !== from)!);
      const convoy = PLANE_RE.test(tx) ? 'plane' : /(armada|kapal|laut|berlayar|mendarat|angkatan laut|perahu|pelaut|terbawa arus|hanyut|puing)/i.test(tx) ? 'ship' : /(tank|lapis baja)/i.test(tx) ? 'tank' : /(kavaleri|berkuda|kuda|mongol)/i.test(tx) ? 'horse' : /(pasukan|tentara|prajurit|serang|serbu|invasi|sisir|militer|rakyat|pengungsi|migrasi|bala)/i.test(tx) ? 'soldier' : undefined;
      const b = to.center; let a = from.center; const sideA = from.country ?? countryAt(from.center[0], from.center[1]); const sideK = sideA && curYear ? eraFor(sideA, curYear) ?? sideA : sideA; const rc = colorFor(sideK); routeSides.push(sideK);
      if (!one && from.country && !inCountry(from.country, b[0], b[1])) { // mulai dari dalam wilayah asal, dekat perbatasan yang menghadap tujuan
        let inside: [number, number] | null = null;
        for (let q = 1; q <= 40; q++) { const u = q / 40; const p: [number, number] = [b[0] + (a[0] - b[0]) * u, b[1] + (a[1] - b[1]) * u]; if (inCountry(from.country, p[0], p[1])) { inside = p; break; } }
        if (inside) { const d = Math.hypot(a[0] - inside[0], a[1] - inside[1]); const di = Math.hypot(b[0] - inside[0], b[1] - inside[1]); const k2 = Math.min(1, (di < 6 ? Math.max(.9, di * .35) : Math.max(8, di)) / Math.max(.001, d)); a = [inside[0] + (a[0] - inside[0]) * k2, inside[1] + (a[1] - inside[1]) * k2]; }
      }
      const dx = b[0] - a[0], dy = b[1] - a[1]; const bend = (routeN % 2 ? -1 : 1) * .22;
      const mid: [number, number] = viaH && viaH !== from && viaH !== to ? viaH.center : [(a[0] + b[0]) / 2 - dy * bend, (a[1] + b[1]) / 2 + dx * bend];
      if (!one && a !== from.center) { from.center = a; from.span = Math.min(from.span, 30); }
      const attack = ATTACK_RE.test(tx) && convoy !== 'plane';
      const dur = clamp(len * .45, 1.6, 3); const at = clamp(Math.min(from.t, to.t) + .3, t0 + .2, Math.max(t0 + .2, sc.end - dur - .5));
      const dm = DAYS_RE.exec(tx); const days = dm ? clamp(+dm[1], 2, 999) : undefined; const dayUnit = dm ? ({ hari: 'Hari', minggu: 'Minggu', bulan: 'Bulan', tahun: 'Tahun' } as Record<string, string>)[dm[2].toLowerCase()] : undefined;
      if (attack && PINCER_RE.test(tx)) { // serangan menjepit: dua panah dari dua sisi
        const L = Math.hypot(dx, dy) || 1; const nx = -dy / L, ny = dx / L; const o = L * .45;
        const a1: [number, number] = [a[0] + nx * o, a[1] + ny * o], a2: [number, number] = [a[0] - nx * o, a[1] - ny * o];
        m.routes = [a1, a2].map((p, j) => ({ path: [p, [(p[0] + b[0]) / 2 + (j ? -1 : 1) * nx * o * .25, (p[1] + b[1]) / 2 + (j ? -1 : 1) * ny * o * .25] as [number, number], b], color: rc, at: at + j * .25, dur, style: 'attack' as const }));
      } else m.routes = [{ path: [a, mid, b], color: rc, at, dur, convoy, days, dayUnit, style: attack ? 'attack' : convoy === 'plane' ? 'dash' : (['dash', 'solid', 'dots', 'double'] as const)[routeN++ % 4] }];
      if (attack && FRONT_RE.test(tx) && !m.front) { const fr = frontFor(a, b, BACK_RE.test(tx)); m.front = { ...fr, at: at + .2, dur: Math.max(1.6, sc.end - at - .8), color: rc === 'red' ? 'black' : 'red' }; }
    }
    if (m.routes?.length || m.flows?.length) {
      if (m.routes?.length) {
        const rp = m.routes.flatMap(r => r.path); for (let q = hits.length - 1; q >= 0; q--) { const h = hits[q]; if (h.country && hits.length > 1 && !rp.some(p => Math.hypot(p[0] - h.center[0], p[1] - h.center[1]) < h.span * .7)) hits.splice(q, 1); } const pts = [...rp, ...hits.filter(h => !h.country || rp.some(p => Math.hypot(p[0] - h.center[0], p[1] - h.center[1]) < h.span * .7)).map(h => h.center), ...(m.front ? [...m.front.from, ...m.front.to] : [])];
        const v = viewOf(pts.map(c => ({ ...hits[0], center: c, span: 6 })));
        m.center = v.center; const tiny = rp.every(p => Math.hypot(p[0] - rp[0][0], p[1] - rp[0][1]) < .5); m.span = tiny ? clamp(Math.max(...rp.map(p => Math.hypot(p[0] - rp[0][0], p[1] - rp[0][1]))) * 3, .3, 1.2) : Math.max(v.span * 1.15, m.span ?? 0, F.v ? 9 : 12) || v.span; m.flyAt = sc.start;
        // kejadian di ujung rute terjadi setelah rombongan tiba
        const r0 = m.routes[0]; if (m.events?.length && r0.at != null) m.events[0].t = Math.max(m.events[0].t ?? 0, r0.at + (r0.dur ?? 2.2) * .85);
      }
      if (m.center && m.span && m.routes?.length) m.center = [m.center[0], m.center[1] - m.span / aspect * (F.v ? .07 : .02)]; // isi sedikit ke atas: bawah layar untuk subtitle
    } else if (m.choro) {
      const P = hits.filter(h => h.country || h.prov); const lo = P.map(h => h.center[0]), la = P.map(h => h.center[1]); m.center = [(Math.min(...lo) + Math.max(...lo)) / 2, (Math.min(...la) + Math.max(...la)) / 2 - (F.v ? 4 : 0)]; m.span = clamp(Math.max(Math.max(...lo) - Math.min(...lo) + 24, (Math.max(...la) - Math.min(...la) + 16) * aspect, ...P.map(h => h.span)) * 1.12, 10, 330); m.flyAt = sc.start; m.spot = false;
    } else if (!m.compare && !growView && (!gem || calm)) {
      const all = viewOf(hits);
      // sudah terlihat? kamera tidak berpindah (tidak memaksa zoom ke setiap nama)
      const seen = !!cur && hits.every(h => Math.abs(h.center[0] - cur!.center[0]) < cur!.span * .36 && Math.abs(h.center[1] - cur!.center[1]) < cur!.span / aspect * .36 && h.span >= cur!.span * .4) && all.span <= cur!.span * 1.25;
      if (calm) { // pertanyaan / renungan / penutup: satu pandangan lebar sejak awal, lalu mundur pelan
        const v = { center: all.center, span: clamp(all.span * 1.3, hits.every(h => h.span < 1) ? .4 : 12, 200) };
        if (!seen || !cur || v.span > cur.span * 1.2) { m.center = v.center; m.span = v.span; m.flyAt = sc.start; }
        else if (gem && cur) { m.center = cur.center; m.span = cur.span; m.flyAt = sc.start; }
      } else if (!seen) {
        // satu pindahan per kalimat; pindah lagi hanya bila tempat berikutnya jauh & ada jeda ≥2,2 dtk
        const groups: (typeof hits)[] = [];
        for (const h of hits) { const g = groups[groups.length - 1]; if (g && (h.t - g[0].t < 2.2 || h.t > sc.end - 1.8)) g.push(h); else groups.push([h]); }
        const v0 = viewOf(groups[0]); m.center = v0.center; m.span = v0.span;
        m.flyAt = clamp(groups[0][0].t - .45, sc.start, Math.max(sc.start, sc.end - 1.8));
        m.keys = groups.slice(1).map(g => ({ t: clamp(g[0].t - .4, sc.start, sc.end - 1.2), ...viewOf(g) })).filter((k, j, A) => { const p = j ? A[j - 1] : { center: m.center!, span: m.span! }; return Math.hypot(k.center[0] - p.center[0], k.center[1] - p.center[1]) > p.span * .3 || k.span < p.span * .45 || k.span > p.span * 2; });
        if (m.keys.length > 1) m.keys = [m.keys[m.keys.length - 1]];
      }
    }
    // penanda & sorotan (lebih cepat muncul); kalimat tenang: cukup sorotan & nama
    m.markers = m.markers ?? []; m.highlights = m.highlights ?? []; m.labels = m.labels ?? [];
    { const seenH = new Set<string>(); m.highlights = m.highlights.filter(h => { const k = h.country ? 'c:' + (findCountry(h.country)?.name ?? h.country) : h.prov ? 'p:' + provKey(h.prov) : ''; if (!k) return true; if (seenH.has(k)) return false; seenH.add(k); return true; });
      for (const h of m.highlights) { if (h.country) { h.country = findCountry(h.country)?.name ?? h.country; if (!h.grow) h.color = colorFor(h.country); } else if (h.prov && !h.grow) h.color = colorFor('p:' + provKey(h.prov)); else if (!h.color) h.color = COLS[col++ % COLS.length]; } }
    const castle = CASTLE_RE.test(tx); const ht = (h: { t: number }) => calm ? Math.max(h.t, t0 + .4) : h.t;
    if (!m.choro) for (const h of hits) {
      const tm = Math.min(ht(h) + .35, sc.end - .6);
      if (h.prov) { if (!m.highlights.some(x => x.prov && provKey(x.prov) === provKey(h.prov!)) && m.highlights.length < 6) m.highlights.push({ prov: h.prov, color: colorFor('p:' + provKey(h.prov)), at: ht(h) + .15 }); if (m.labels.length < 6) m.labels.push({ at: h.center, text: nm(h.name), t: ht(h) + .4, big: true }); continue; }
      if (h.country) { if (!m.highlights.some(x => x.country && findCountry(x.country)?.name === h.country) && m.highlights.length < 6) m.highlights.push({ country: h.country, color: colorFor(h.country), at: ht(h) + .15 }); if (!m.labels.some(l => Math.hypot(l.at[0] - h.center[0], l.at[1] - h.center[1]) < Math.min(3, h.span * .12)) && m.labels.length < 6) m.labels.push({ at: h.center, text: nm(h.name), t: ht(h) + .45, big: true, span: h.span } as any); }
      else if (h.area) { if (m.labels.length < 6) m.labels.push({ at: h.center, text: nm(h.name), t: ht(h) + .3, big: true }); }
      else if (!m.markers.some(k => Math.hypot(k.at[0] - h.center[0], k.at[1] - h.center[1]) < Math.max(1.5, h.span * .12)) && m.markers.length < 6) m.markers.push({ at: h.center, icon: calm ? 'label' : m.events?.some(e => Math.hypot(e.at[0] - h.center[0], e.at[1] - h.center[1]) < 1) || /^(gunung|selat|teluk|tanjung|danau|sungai)\b/i.test(h.name) ? 'label' : castle ? 'castle' : h.span <= 16 ? 'city' : 'pin', label: nm(h.name), t: tm });
      const fk2 = ERA_NAMES.includes(h.name) ? undefined : h.country && hasFlag(h.country) ? h.country : curYear && curYear < 1993 && REGION_FLAG[h.name] === '_EU' ? undefined : REGION_FLAG[h.name];
      if (!calm && fk2 && !m.markers.some(k => k.icon === 'flag:' + fk2) && m.markers.length < 6) m.markers.push({ at: [h.center[0], h.center[1] + h.span * .1], icon: 'flag:' + fk2, t: Math.min(h.t + .25, sc.end - .7) });
    }
    if (m.swipe) m.highlights = m.highlights.filter(h => !(h.country && findEra(h.country)));
    // dicaplok / dikuasai: warna penguasa menjalar ke wilayah sasaran dari arah penguasa
    if (!calm && !m.choro && !m.compare && !m.highlights.some(h => h.by)) { const act = ANNEX_ACT.exec(tx), pas = act ? null : ANNEX_PAS.exec(tx); const vm = act ?? pas;
      if (vm) { const vi = vm.index; const raw = scanAll(tx).map(x => ({ x, r: resolvePlace(x.name, aspect), ix: low.indexOf(x.name) })).filter(o => o.r && o.ix >= 0);
        const before = raw.filter(o => o.ix < vi), after = raw.filter(o => o.ix > vi);
        const actor = act ? [...before].reverse().find(o => o.r!.country) : (after.find(o => o.r!.country && /\b(oleh|ke tangan)\s+$/.test(low.slice(Math.max(0, o.ix - 12), o.ix))) ?? after.find(o => o.r!.country));
        const target = act ? after.find(o => o !== actor && (o.r!.country || o.r!.prov)) : [...before].reverse().find(o => o !== actor && (o.r!.country || o.r!.prov));
        if (actor && target && actor.r!.country !== target.r!.country) { const ac = actor.r!.country!; const acK = curYear ? eraFor(ac, curYear) ?? ac : ac; const tr = target.r!;
          let h = m.highlights.find(x => (tr.prov && x.prov && provKey(x.prov) === provKey(tr.prov)) || (tr.country && x.country && findCountry(x.country)?.name === findCountry(tr.country)?.name));
          if (!h) { h = tr.prov ? { prov: tr.prov, color: colorFor('p:' + provKey(tr.prov)), at: t0 + .3 } : { country: tr.country, color: colorFor(tr.country!), at: t0 + .3 }; m.highlights.push(h); }
          const r0 = m.routes?.[0]; h.by = colorFor(acK); h.from = actor.r!.center; h.takeAt = r0 ? (r0.at ?? t0) + (r0.dur ?? 2.2) * .85 : clamp(t0 + len * .45, t0 + .8, sc.end - 2.2);
          if (!m.legend?.length) m.legend = [{ text: sideName(acK), color: h.by }];
          // pandangan: sasaran di tengah; penguasa yang jauh lebih besar tidak ikut disorot
          const ar = actor.r!; if (ar.span > tr.span * 2.5) { m.highlights = m.highlights.filter(x => !(x.country && findCountry(x.country)?.name === findCountry(ac)?.name)); m.labels = m.labels.filter(l => Math.hypot(l.at[0] - ar.center[0], l.at[1] - ar.center[1]) > .5); }
          if (!m.routes?.length && !gem) { const d = Math.hypot(ar.center[0] - tr.center[0], ar.center[1] - tr.center[1]); m.center = tr.center; m.span = clamp(Math.max(tr.span * 1.6, 8, d < tr.span * 1.5 ? d * 1.6 : 0), 8, 120); m.keys = []; m.flyAt = sc.start; } } } }
    // sorotan negara jauh lebih besar dari pandangan
    // sorotan negara jauh lebih besar dari pandangan (mis. "Indonesia" saat zoom ke Jawa) hanya menutupi peta
    if (m.span) { const vs = m.span; m.highlights = m.highlights.filter(h => { if (!h.country || h.grow) return true; const r = resolvePlace(h.country, aspect); return !r || r.span < vs * 3.2 || hits.some(x => x.country === h.country); }); }
    for (const l of m.labels as any[]) { if (!l.span) continue; const sp = l.span; delete l.span; const th = Math.min(sp * .25, 1.4); if (m.markers.some(k => !k.icon.startsWith('flag:') && Math.hypot(k.at[0] - l.at[0], k.at[1] - l.at[1]) < th)) l.at = [l.at[0], l.at[1] - Math.min(sp * .2, th * 1.1)]; }
    // adegan perang: keterangan warna pihak
    if (!m.legend?.length && !calm && (m.routes?.some(r => r.style === 'attack') || m.events?.some(e => e.kind === 'battle' || e.kind === 'siege') || m.front)) {
      const L: { text: string; color: string }[] = []; const addS = (c?: string) => { if (!c || L.some(x => x.text === sideName(c))) return; L.push({ text: sideName(c), color: colorFor(c) }); };
      for (const sd of routeSides) addS(sd);
      for (const r of m.routes ?? []) { const b = r.path[r.path.length - 1]; const cb0 = countryAt(b[0], b[1]); const cb = cb0 && curYear ? eraFor(cb0, curYear) ?? cb0 : cb0;
        const city = hits.find(h => !h.country && !h.area && Math.hypot(h.center[0] - b[0], h.center[1] - b[1]) < 2); // sasaran kota: pakai nama kota (Malaka, bukan Malaysia)
        if (city && cb && routeSides.includes(cb)) continue; if (city && cb && !hits.some(h => h.country === cb)) { const tx2 = nm(city.name).split('|')[0]; if (!L.some(x => x.text === tx2)) L.push({ text: tx2, color: colorFor(cb) }); } else addS(cb); }
      for (const h of m.highlights) if (h.country && !h.grow) addS(h.country);
      if (L.length >= 2) { m.legend = L.slice(0, 3); for (const l of m.legend) { const h = m.highlights.find(x => x.country && sideName(x.country) === l.text); if (h) h.color = l.color; } }
    }
    // kejadian tanpa tempat khusus → di tempat terakhir yang disebut
    if (m.events?.length && !hits.length && prevPt) m.events[0].at = prevPt;
    prevPt = m.routes?.length ? m.routes[m.routes.length - 1].path[m.routes[m.routes.length - 1].path.length - 1] : hits[hits.length - 1].center;
    if (m.center) { const k = m.keys?.[m.keys.length - 1]; cur = k ? { center: k.center, span: k.span } : { center: m.center, span: m.span ?? 40 }; }
  });
}
function cleanMap(m: any): MapSpec | undefined {
  if (!m || typeof m !== 'object') return undefined; const c = ll(m.center) ?? undefined;
  const num = (x: any) => x != null && isFinite(+x) ? +x : undefined;
  const focus = (Array.isArray(m.focus) ? m.focus : typeof m.focus === 'string' ? [m.focus] : []).filter((x: any) => typeof x === 'string' && x.trim()).slice(0, 6).map((x: string) => x.trim());
  const CONV = ['soldier', 'ship', 'tank', 'horse', 'plane'], STY = ['dash', 'solid', 'dots', 'double', 'attack'];
  const str = (x: any, n: number) => typeof x === 'string' || typeof x === 'number' ? String(x).slice(0, n) : undefined;
  return { center: c, span: m.span != null && isFinite(+m.span) ? clamp(+m.span, 2, 360) : undefined, focus: focus.length ? focus : undefined, year: str(m.year, 16), yearTo: str(m.yearTo, 16),
    highlights: (Array.isArray(m.highlights) ? m.highlights : []).slice(0, 6).map((h: any) => ({ country: typeof h.country === 'string' && (h.country.trim().length === 1 || findCountry(h.country)) ? h.country : undefined, prov: typeof h.kab === 'string' && kabKey(h.kab) ? 'kab:' + kabKey(h.kab) : typeof h.prov === 'string' && findProvince(h.prov) ? h.prov.toLowerCase() : typeof h.prov === 'string' && kabKey(h.prov) ? 'kab:' + kabKey(h.prov) : undefined, region: Array.isArray(h.region) ? h.region.map(ll).filter(Boolean) : undefined, color: h.color, at: num(h.at), grow: !!h.grow || undefined, seed: ll(h.seed) ?? undefined })).filter((h: any) => h.country || h.prov || (h.region && h.region.length >= 3)),
    routes: (Array.isArray(m.routes) ? m.routes : []).slice(0, 4).map((r: any) => ({ path: (Array.isArray(r.path) ? r.path : []).map(ll).filter(Boolean), color: r.color, icon: PROPS_ALL[r.icon] && !CONV.includes(r.convoy) && r.icon !== 'plane' ? r.icon : undefined, at: num(r.at), dur: num(r.dur),
      convoy: CONV.includes(r.convoy) ? r.convoy : ['sail-ship', 'ship'].includes(r.icon) ? 'ship' : r.icon === 'plane' ? 'plane' : r.icon === 'sword' ? 'soldier' : undefined, style: STY.includes(r.style) ? r.style : undefined, days: num(r.days) != null ? clamp(Math.round(num(r.days)!), 2, 999) : undefined, dayUnit: str(r.dayUnit, 10), km: r.km === false ? false : undefined })).filter((r: any) => r.path.length >= 2).map((r: any, i: number) => { if (r.path.length === 2) { const [p, q] = r.path; const dx = q[0] - p[0], dy = q[1] - p[1]; const b = (i % 2 ? -.22 : .22); r.path = [p, [(p[0] + q[0]) / 2 - dy * b, (p[1] + q[1]) / 2 + dx * b], q]; } if (!r.style) r.style = (['dash', 'solid', 'dots', 'double'] as const)[i % 4]; return r; }),
    markers: (Array.isArray(m.markers) ? m.markers : []).slice(0, 6).map((k: any) => ({ at: ll(k.at), icon: typeof k.icon === 'string' && k.icon.startsWith('flag:') && hasFlag(k.icon.slice(5)) ? k.icon : ['city', 'castle', 'pin', 'label'].includes(k.icon) ? k.icon : matchProp(k.icon) ?? 'pin', label: typeof k.label === 'string' ? cutWords(k.label, 24) : undefined, t: num(k.t), size: num(k.size) })).filter((k: any) => k.at),
    labels: (Array.isArray(m.labels) ? m.labels : []).slice(0, 6).map((l: any) => ({ at: ll(l.at), text: cutWords(String(l.text ?? ''), 24), t: num(l.t), big: !!l.big })).filter((l: any) => l.at && l.text),
    events: (Array.isArray(m.events) ? m.events : []).slice(0, 3).map((e: any) => ({ kind: MAP_EVENTS.includes(e.kind) ? e.kind : EVENT_ALIAS[String(e.kind ?? '').toLowerCase()], at: ll(e.at), t: num(e.t) })).filter((e: any) => e.kind && e.at),
    info: (Array.isArray(m.info) ? m.info : []).slice(0, 2).map((x: any) => ({ value: str(x.value, 18), label: str(x.label, 26) ?? '' })).filter((x: any) => x.value),
    swipe: m.swipe && isFinite(+m.swipe.a) && isFinite(+m.swipe.b) && +m.swipe.a !== +m.swipe.b ? { a: clamp(Math.round(+m.swipe.a), -3000, 2030), b: clamp(Math.round(+m.swipe.b), -3000, 2030) } : undefined,
    legend: Array.isArray(m.legend) ? m.legend.slice(0, 3).map((l: any) => ({ text: String(l?.text ?? '').slice(0, 20), color: typeof l?.color === 'string' ? l.color : 'red' })).filter((l: any) => l.text) : undefined,
    calm: m.calm === true || undefined, spot: m.spot === false ? false : undefined, night: m.night === true || undefined, weather: WEATHERS.includes(m.weather) ? m.weather : undefined,
    front: m.front && Array.isArray(m.front.from) && Array.isArray(m.front.to) && m.front.from.map(ll).filter(Boolean).length >= 2 && m.front.to.map(ll).filter(Boolean).length >= 2 ? { from: m.front.from.map(ll).filter(Boolean), to: m.front.to.map(ll).filter(Boolean), at: num(m.front.at), dur: num(m.front.dur), color: m.front.color } : undefined,
    flows: (Array.isArray(m.flows) ? m.flows : []).slice(0, 2).map((f: any) => ({ from: ll(f.from), to: (Array.isArray(f.to) ? f.to : []).map(ll).filter(Boolean).slice(0, 8), kind: ['people', 'trade', 'spread'].includes(f.kind) ? f.kind : 'people', color: f.color, at: num(f.at) })).filter((f: any) => f.from && f.to.length),
    choro: m.choro && Array.isArray(m.choro.items) ? (() => { const it = m.choro.items.map((x: any) => ({ name: String(x?.name ?? ''), value: +x?.value, text: str(x?.text, 16) })).filter((x: any) => x.name && isFinite(x.value) && (findCountry(x.name) || findProvince(x.name))).slice(0, 20); return it.length >= 2 ? { items: it, unit: str(m.choro.unit, 20), title: str(m.choro.title, 30), at: num(m.choro.at) } : undefined; })() : undefined,
    compare: m.compare && typeof m.compare.a === 'string' && typeof m.compare.b === 'string' && findCountry(m.compare.a) && findCountry(m.compare.b) ? { a: m.compare.a, b: m.compare.b, stats: Array.isArray(m.compare.stats) ? [str(m.compare.stats[0], 18), str(m.compare.stats[1], 18)] : undefined } : undefined };
}
type View = { center: [number, number]; span: number };
const yearsCache = new WeakMap<Plan, { key: string; years: number[]; at: { t: number; y: number }[] }>();
/** tahun-tahun di peta (untuk garis waktu) */
function planYears(plan: Plan) {
  const key = plan.scenes.map(s => (s.map?.year ?? '') + '>' + (s.map?.yearTo ?? '') + '@' + s.start).join(); const c = yearsCache.get(plan); if (c && c.key === key) return c;
  const at: { t: number; y: number }[] = []; for (const s of plan.scenes) { const y = parseInt(s.map?.year ?? '', 10); if (isFinite(y)) at.push({ t: s.start, y }); const y2 = parseInt(s.map?.yearTo ?? '', 10); if (isFinite(y2)) at.push({ t: s.end - .8, y: y2 }); }
  const years = [...new Set(at.map(q => q.y))].sort((a, b) => a - b); const r = { key, years, at }; yearsCache.set(plan, r); return r;
}
/** tahun yang berlaku di adegan i (tahun adegan itu atau adegan sebelumnya) → batas negara sesuai zaman */
function sceneYear(S: Scene[], i: number): number | undefined { for (let j = i; j >= 0; j--) { if (j < i && S[j].map?.swipe) return S[j].map!.swipe!.b; const y = parseInt(S[j].map?.year ?? '', 10); if (isFinite(y)) return y; } }
const DRIFT = .08; // dorongan zoom pelan sepanjang adegan agar peta tidak diam
/** bola dunia pembuka: lama tampil (0 = tanpa) */
export function mapIntroEnd(plan: Plan) { return plan.style === 'map' && plan.mapWorld !== 'imaginary' && plan.mapIntro !== false && plan.scenes.length ? Math.min(1.6, Math.max(.9, (plan.scenes[0].end - plan.scenes[0].start) * .4)) : 0; }
/** daftar sasaran kamera adegan i: [awal (center), ...keys] */
function mapTargets(S: Scene[], i: number, imag: boolean): { t: number; v: View }[] {
  const m = S[i].map; const first: View = m?.center ? { center: m.center, span: m.span ?? 40 } : i > 0 ? mapEnd(S, i - 1, imag) : imag ? { center: [0, 0], span: 110 } : { center: [110, 0], span: 60 };
  return [{ t: m?.flyAt ?? S[i].start, v: first }, ...(m?.keys ?? []).map(k => ({ t: k.t, v: { center: k.center, span: k.span } }))];
}
/** pandangan kamera di akhir adegan i */
const driftOf = (sc: Scene) => sc.map?.calm ? -.32 : DRIFT;
function mapEnd(S: Scene[], i: number, imag: boolean): View { const T = mapTargets(S, i, imag); const v = T[T.length - 1].v; return { center: v.center, span: v.span * (1 - driftOf(S[i])) }; }
/** terbang a→b; menjauh dulu bila jaraknya jauh */
function flyView(a: View, b: View, k: number): View {
  if (k <= 0) return a; if (k >= 1) return b;
  const dist = Math.hypot(b.center[0] - a.center[0], b.center[1] - a.center[1]); const smid = Math.max(a.span, b.span, dist * 1.3);
  const span = k < .5 ? Math.exp(lerp(Math.log(a.span), Math.log(smid), easeIO(k * 2))) : Math.exp(lerp(Math.log(smid), Math.log(b.span), easeIO(k * 2 - 1)));
  const e = easeIO(k); return { center: [lerp(a.center[0], b.center[0], e), lerp(a.center[1], b.center[1], e)], span };
}
/** ujung rute (bujur, lintang) pada kemajuan k */
function routeTip(r: NonNullable<MapSpec['routes']>[number], k: number): [number, number] { const P = smoothPath(r.path, 120); return P[Math.max(0, Math.min(P.length - 1, Math.round((P.length - 1) * k)))]; }
/** waktu paling awal isi adegan i boleh muncul: setelah bola dunia pembuka / lompatan bola dunia */
function sceneT0(plan: Plan, i: number): number {
  if (i === 0) return mapIntroEnd(plan); if (plan.mapWorld === 'imaginary') return 0; const S = plan.scenes;
  const a = mapEnd(S, i - 1, false), T0 = mapTargets(S, i, false)[0]; let dl = T0.v.center[0] - a.center[0]; if (dl > 180) dl -= 360; if (dl < -180) dl += 360;
  const dist = Math.hypot(dl, T0.v.center[1] - a.center[1]); if (dist < 70) return 0;
  return T0.t + clamp(1.1 + dist / Math.max(4, Math.min(a.span, T0.v.span)) * .25, 1, S[i].map?.calm ? 2.2 : 1.8) * .8;
}
/** lompatan jauh antar adegan → bola dunia sesaat di tengah penerbangan */
function globeHop(S: Scene[], i: number, t: number): { a: number; lon: number; lat: number } | null {
  if (i <= 0) return null; const a = mapEnd(S, i - 1, false), T0 = mapTargets(S, i, false)[0]; let dl = T0.v.center[0] - a.center[0]; if (dl > 180) dl -= 360; if (dl < -180) dl += 360;
  const dist = Math.hypot(dl, T0.v.center[1] - a.center[1]); if (dist < 70) return null;
  const d = clamp(1.1 + dist / Math.max(4, Math.min(a.span, T0.v.span)) * .25, 1, S[i].map?.calm ? 2.2 : 1.8); const k = seg(t, T0.t, T0.t + d); if (k <= 0 || k >= 1) return null;
  const e = easeIO(k); const al = clamp((Math.sin(Math.PI * k) - .2) / .55, 0, 1); if (al <= 0) return null;
  return { a: easeIO(al), lon: a.center[0] + dl * e, lat: a.center[1] + (T0.v.center[1] - a.center[1]) * e };
}
function mapCamera(S: Scene[], i: number, imag: boolean, t: number, t0min = 0): View {
  const sc = S[i]; const T = mapTargets(S, i, imag); let v: View = i > 0 ? mapEnd(S, i - 1, imag) : T[0].v;
  for (let j = 0; j < T.length; j++) { const dist = Math.hypot(T[j].v.center[0] - v.center[0], T[j].v.center[1] - v.center[1]) / Math.max(4, Math.min(v.span, T[j].v.span)); const d = clamp((j === 0 ? 1.1 : 1.0) + dist * .25, 1, sc.map?.calm ? 2.2 : 1.8); v = flyView(v, T[j].v, seg(t, T[j].t, T[j].t + d)); }
  v = { center: v.center, span: v.span * (1 - driftOf(sc) * easeIO(seg(t, sc.start, sc.end))) };
  // kamera mengikuti pesawat/kapal/pasukan yang berjalan, lalu mundur memperlihatkan seluruh rute
  const r = sc.map?.routes?.[0];
  if (r && (r.convoy || r.icon) && r.style !== 'attack' && !imag) {
    const TL = mapTimeline(sc, t0min); const a = TL.rt[0], d = r.dur ?? 2.2;
    const w = Math.min(easeIO(seg(t, a - .3, a + .6)), 1 - easeIO(seg(t, a + d - .15, a + d + .8)));
    if (w > 0) { const tip = routeTip(r, easeIO(seg(t, a, a + d))); v = { center: [lerp(v.center[0], tip[0], w * .85), lerp(v.center[1], tip[1], w * .85)], span: v.span * lerp(1, .58, w) }; }
  }
  return v;
}
/** jadwal kemunculan isi peta adegan (otomatis berurutan bila waktu tidak diisi) */
function mapTimeline(sc: Scene, t0min = 0) {
  const m = sc.map; const t0 = Math.max(sc.start + .5, t0min); let k = 0; const step = Math.max(.7, Math.min(1.3, (sc.end - t0 - .6) / Math.max(1, (m?.highlights?.length ?? 0) + (m?.routes?.length ?? 0) + (m?.markers?.length ?? 0))));
  const at = (x?: number) => x != null ? Math.max(t0min, Math.max(sc.start, x)) : t0 + (k++) * step;
  return { hl: (m?.highlights ?? []).map(h => at(h.at)), rt: (m?.routes ?? []).map(r => at(r.at)), mk: (m?.markers ?? []).map(q => at(q.t)), lb: (m?.labels ?? []).map(l => Math.max(t0min, l.t ?? t0 + .3)), ev: (m?.events ?? []).map(e => at(e.t)),
    fr: m?.front ? Math.max(t0, m.front.at ?? t0 + .3) : 0, fl: (m?.flows ?? []).map(f => Math.max(t0, f.at ?? t0 + .3)), ch: m?.choro ? Math.max(t0, m.choro.at ?? t0 + .2) : 0 };
}
const hasItems = (m?: MapSpec) => !!m && !!((m.highlights?.length ?? 0) + (m.routes?.length ?? 0) + (m.markers?.length ?? 0) + (m.labels?.length ?? 0) + (m.events?.length ?? 0) + (m.flows?.length ?? 0) + (m.choro ? 1 : 0) + (m.front ? 1 : 0));
let mapSrc: any = null;
function mapSrcCtx(W: number, H: number): Ctx {
  if (!mapSrc || mapSrc.width !== W || mapSrc.height !== H) mapSrc = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = mapSrc.getContext('2d') as Ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H); return g;
}
/** lapisan datar di permukaan peta (ruang dunia): wilayah, rute, panah serangan, jejak kejadian */
function mapLayerA(g: Ctx, m: MapSpec, T: ReturnType<typeof mapTimeline>, tp: number, t: number, z: number, imag: boolean, alpha: number, view: [number, number, number, number], night: number, nightT0 = 0) {
  g.save(); g.globalAlpha *= alpha; const det = !imag && (view[2] - view[0]) / U < DETAIL_SPAN;
  const shapeOf = (h: NonNullable<MapSpec['highlights']>[number]): { p: Path2D; c: [number, number] } | null => {
    if (h.prov) { const pp = provincePath(h.prov); return pp ? { p: pp.path, c: [(pp.bbox[0] + pp.bbox[2]) / 2, (pp.bbox[1] + pp.bbox[3]) / 2] } : null; }
    if (h.country) { const cc = findCountry(h.country, imag); if (!cc) return null; return { p: (!imag && countryPath(cc.name, det)) || cc.path, c: [(cc.bbox[0] + cc.bbox[2]) / 2, (cc.bbox[1] + cc.bbox[3]) / 2] }; }
    return null;
  };
  // malam
  if (night > 0 && !imag) { const sp = (view[2] - view[0]) / U; drawNight(g, view, z, (view[0] + view[2]) / 2 / U - 180 - 90 + sp * .35 - (tp - nightT0) * sp * .1, night); }
  // peta warna data
  if (m.choro) drawChoro(g, m.choro, tp, T.ch, z, det);
  // sorot fokus: gelapkan selain wilayah yang disorot
  const spotH = (m.highlights ?? []).map((h, j) => ({ h, j })).filter(x => !x.h.grow && !x.h.region && (x.h.country || x.h.prov));
  if (m.spot !== false && !m.choro && !imag && spotH.length && spotH.length <= 3) { const k0 = Math.min(...spotH.map(x => T.hl[x.j])); const paths = spotH.map(x => shapeOf(x.h)?.p).filter(Boolean) as Path2D[]; spotlight(g, paths, view, easeIO(seg(tp, k0 + .2, k0 + .9)) * (m.calm ? .8 : 1)); }
  (m.highlights ?? []).forEach((h, j) => {
    const kk = seg(tp, T.hl[j], T.hl[j] + (h.grow ? 2.8 : .6)); if (kk <= 0) return; const col = hlColor(h.color);
    let p: Path2D | null = null; let c: [number, number] = [0, 0];
    if (h.country || h.prov) { const sh = shapeOf(h); if (sh) { p = sh.p; c = sh.c; } }
    else if (h.region) { const pts = smoothPath([...h.region, h.region[0]].map(q => proj(q[0], q[1])), 90); p = new Path2D(); pts.forEach((q, n) => n ? p!.lineTo(q[0], q[1]) : p!.moveTo(q[0], q[1])); p.closePath(); c = pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length], [0, 0]); }
    if (!p) return;
    g.save();
    if (h.grow) { // wilayah meluas dari titik benih, hanya di daratan
      const sd = proj(...(h.seed ?? [c[0] / U - 180, 90 - c[1] / U])); const far = Math.max(...(h.region ?? []).map(q => { const [x, y] = proj(q[0], q[1]); return Math.hypot(x - sd[0], y - sd[1]); }), 200);
      const gp = growPath(sd, far * 1.15 * easeOut(kk), tp); g.clip(gp); if (!imag) g.clip(landClip(det));
      g.globalAlpha *= .62; g.fillStyle = col; g.fill(p); g.globalAlpha /= .62; g.strokeStyle = col; g.lineWidth = 5 / z; g.setLineDash([18 / z, 10 / z]); g.lineDashOffset = -t * 30 / z; g.stroke(p); g.setLineDash([]);
      g.restore(); return;
    }
    if (MT.theme === 'vintage' && !h.region) { // tinta: garis batas ditelusuri pena, lalu warna meresap
      const bb = h.prov ? provincePath(h.prov)?.bbox : findCountry(h.country!, imag)?.bbox; const per = bb ? 3 * ((bb[2] - bb[0]) + (bb[3] - bb[1])) : 4000;
      const k1 = easeIO(seg(tp, T.hl[j], T.hl[j] + 1.1)), k2 = seg(tp, T.hl[j] + .7, T.hl[j] + 1.4);
      if (k2 > 0) { g.globalAlpha *= .5 * k2; g.fillStyle = col; g.fill(p); g.globalAlpha /= .5 * k2; }
      g.strokeStyle = k1 < 1 ? MAPC.ink : col; g.lineWidth = (k1 < 1 ? 4.5 : 6) / z; g.lineJoin = 'round'; if (k1 < 1) g.setLineDash([per * k1, per * 2]); g.stroke(p); g.setLineDash([]);
      if (k1 >= 1) { g.save(); g.strokeStyle = MAPC.halo; g.lineWidth = 2.5 / z; g.setLineDash([16 / z, 14 / z]); g.lineDashOffset = -t * 40 / z; g.stroke(p); g.restore(); const pulse = .5 + .5 * Math.sin(t * 4); g.globalAlpha *= .25 * pulse; g.lineWidth = 18 / z; g.strokeStyle = col; g.stroke(p); }
      g.restore();
    } else {
    g.translate(c[0], c[1]); const gs = h.region ? lerp(.55, 1, easeOut(kk)) : 1; g.scale(gs, gs); g.translate(-c[0], -c[1]);
    g.globalAlpha *= .5 * kk; g.fillStyle = col; g.fill(p); g.globalAlpha /= .5;
    g.strokeStyle = col; g.lineWidth = 6 / z; if (h.region) { g.setLineDash([22 / z, 12 / z]); g.lineDashOffset = -t * 30 / z; } g.stroke(p); g.setLineDash([]); g.lineDashOffset = 0;
    if (h.country || h.prov) { g.save(); g.strokeStyle = MAPC.halo; g.lineWidth = 2.5 / z; g.setLineDash([16 / z, 14 / z]); g.lineDashOffset = -t * 40 / z; g.stroke(p); g.restore(); }
    const pulse = .5 + .5 * Math.sin(t * 4); g.globalAlpha *= .25 * pulse; g.lineWidth = 18 / z; g.stroke(p); g.restore(); }
    if (h.by && h.takeAt != null && p) { const kA = easeIO(seg(tp, h.takeAt, h.takeAt + 2)); if (kA > 0) { // warna penguasa menjalar
      const bb = h.prov ? provincePath(h.prov)?.bbox : findCountry(h.country!, imag)?.core ?? findCountry(h.country!, imag)?.bbox; if (bb) { const cx3 = (bb[0] + bb[2]) / 2, cy3 = (bb[1] + bb[3]) / 2, R = Math.hypot(bb[2] - bb[0], bb[3] - bb[1]) / 2;
        const fp = h.from ? proj(h.from[0], h.from[1]) : [cx3 - R, cy3]; const dl = Math.hypot(fp[0] - cx3, fp[1] - cy3) || 1; const sd: [number, number] = [cx3 + (fp[0] - cx3) / dl * R * .85, cy3 + (fp[1] - cy3) / dl * R * .85];
        const cb = hlColor(h.by); g.save(); g.clip(growPath(sd, R * 2.1 * kA, tp)); g.globalAlpha *= .58; g.fillStyle = cb; g.fill(p); g.globalAlpha /= .58; g.strokeStyle = cb; g.lineWidth = 6 / z; g.stroke(p); g.restore();
        if (kA < 1) { g.save(); g.clip(p); g.strokeStyle = cb; g.globalAlpha *= .9 * (1 - kA); g.lineWidth = 10 / z; g.setLineDash([14 / z, 10 / z]); g.lineDashOffset = -t * 50 / z; g.beginPath(); g.arc(sd[0], sd[1], R * 2.1 * kA, 0, Math.PI * 2); g.stroke(); g.restore(); } } } }
    // negara/provinsi kecil di pandangan jauh: lingkaran penanda agar tetap terlihat
    const cc2 = h.country ? findCountry(h.country, imag) : null; const bb = h.prov ? provincePath(h.prov)?.bbox : (cc2?.core ?? cc2?.bbox);
    if (bb && Math.max(bb[2] - bb[0], bb[3] - bb[1]) * z < 60) { const cx2 = (bb[0] + bb[2]) / 2, cy2 = (bb[1] + bb[3]) / 2; g.save(); g.globalAlpha *= kk; g.strokeStyle = col; g.lineWidth = 6 / z; g.beginPath(); g.arc(cx2, cy2, (34 + 6 * Math.sin(t * 4)) / z, 0, Math.PI * 2); g.stroke(); g.globalAlpha *= .3; g.fillStyle = col; g.fill(); g.restore(); }
  });
  if (m.front) { const f = m.front; drawFront(g, f, seg(tp, T.fr, T.fr + (f.dur ?? 2.5)), hlColor(f.color ?? 'red'), z, t, seg(tp, T.fr - .3, T.fr + .2)); }
  (m.flows ?? []).forEach((f, j) => drawFlows(g, f, hlColor(f.color ?? 'red'), tp, T.fl[j], z));
  (m.routes ?? []).forEach((r, j) => {
    const dur = r.dur ?? 2.2; const kk = easeIO(seg(tp, T.rt[j], T.rt[j] + dur)); if (kk <= 0) return; const col = hlColor(r.color ?? 'black');
    const pts = smoothPath(r.path.map(q => proj(q[0], q[1])), 120);
    if (r.style === 'attack') { const L = pts.reduce((a, q, i) => i ? a + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0, 0); attackArrow(g, pts, kk, col, Math.min(L * .16, 150 / z), z); return; }
    const n = Math.max(2, Math.round(pts.length * kk));
    g.save(); g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
    const trace = () => { g.beginPath(); pts.slice(0, n).forEach((q, x) => x ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); };
    const sty = r.style ?? 'dash';
    if (sty === 'solid') { g.globalAlpha *= .35; g.lineWidth = 22 / z; trace(); g.globalAlpha /= .35; g.lineWidth = 9 / z; trace(); }
    else if (sty === 'dots') { g.lineWidth = 11 / z; g.setLineDash([.1, 22 / z]); g.lineDashOffset = -t * 40 / z; trace(); }
    else if (sty === 'double') { g.lineWidth = 16 / z; trace(); g.strokeStyle = MAPC.sea; g.lineWidth = 7 / z; trace(); g.strokeStyle = col; }
    else { g.lineWidth = 7 / z; g.setLineDash([26 / z, 16 / z]); g.lineDashOffset = -t * 30 / z; trace(); }
    g.setLineDash([]); g.lineDashOffset = 0;
    const tip = pts[n - 1], pre = pts[Math.max(0, n - 4)]; const ang = Math.atan2(tip[1] - pre[1], tip[0] - pre[0]);
    if ((!r.icon && !r.convoy) || kk >= 1) { g.fillStyle = col; g.beginPath(); const L2 = 34 / z; g.moveTo(tip[0] + Math.cos(ang) * L2 * .6, tip[1] + Math.sin(ang) * L2 * .6); g.lineTo(tip[0] + Math.cos(ang + 2.5) * L2, tip[1] + Math.sin(ang + 2.5) * L2); g.lineTo(tip[0] + Math.cos(ang - 2.5) * L2, tip[1] + Math.sin(ang - 2.5) * L2); g.closePath(); g.fill(); }
    g.restore();
  });
  (m.events ?? []).forEach((e, j) => { const [x, y] = proj(e.at[0], e.at[1]); const age = tp - T.ev[j]; if (e.kind === 'siege') siegeGround(g, x, y, z, age, Math.min(1, age / .4), hlColor('red')); else eventGround(g, e.kind, x, y, z, age, Math.min(1, age / .4)); });
  g.restore();
}
type ToS = (lon: number, lat: number) => [number, number, number];
/** lapisan tegak (ruang layar): rombongan, penanda, bendera, label, asap/api */
function mapLayerB(ctx: Ctx, F: Frame, m: MapSpec, T: ReturnType<typeof mapTimeline>, tp: number, t: number, toS: ToS, alpha: number, z = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; const u = F.u;
  (m.routes ?? []).forEach((r, j) => {
    const dur = r.dur ?? 2.2; const kk = easeIO(seg(tp, T.rt[j], T.rt[j] + dur)); if (kk <= 0) return; const col = hlColor(r.color ?? 'black');
    const P = smoothPath(r.path, 120); const n = Math.max(2, Math.round(P.length * kk)); const S = P.slice(0, n).map(q => toS(q[0], q[1]));
    if (r.convoy) {
      const N = r.convoy === 'plane' ? 1 : 6; const want = 62 * u; const idx: number[] = [n - 1]; let acc = 0;
      for (let ix = n - 2; ix >= 0 && idx.length < N; ix--) { acc += Math.hypot(S[ix + 1][0] - S[ix][0], S[ix + 1][1] - S[ix][1]); if (acc >= want) { idx.push(ix); acc = 0; } }
      for (let q = idx.length - 1; q >= 0; q--) { const ix = idx[q]; const p = S[ix], pp = S[Math.max(0, ix - 3)]; const dir = p[0] - pp[0] < 0 ? -1 : 1;
        ctx.save(); ctx.translate(p[0], p[1]); const s2 = 1.05 * p[2] * u * (r.convoy === 'plane' ? 1.25 : 1);
        if (r.convoy === 'plane') { ctx.rotate(Math.atan2(p[1] - pp[1], p[0] - pp[0])); ctx.scale(s2, s2); } else ctx.scale(s2 * dir, s2);
        drawConvoyIcon(ctx, r.convoy, col, t, q); ctx.restore(); }
    }
    // tag jarak & hitungan hari di ujung rute
    if (r.km !== false && !(r.style === 'attack' && !r.days)) { const km = pathKm(r.path); const tip = S[n - 1]; const fade = Math.min(seg(tp, T.rt[j] + .2, T.rt[j] + .5), 1 - seg(tp, T.rt[j] + dur + .9, T.rt[j] + dur + 1.3));
      const lines = [...(km > 150 ? [fmtKm(km * kk)] : []), ...(r.days ? [`${r.dayUnit ?? 'Hari'} ke-${Math.max(1, Math.ceil(r.days * kk))}`] : [])]; routeTag(ctx, tip[0], tip[1] - (r.convoy ? 150 : 90) * tip[2] * u, u * tip[2], lines, fade, F.W); }
    if (r.icon && kk < 1.0001 && PROPS_ALL[r.icon]) { const tip = S[n - 1], pre = S[Math.max(0, n - 4)]; const ang = Math.atan2(tip[1] - pre[1], tip[0] - pre[0]); const f = PROPS_ALL[r.icon]; ctx.save(); ctx.translate(tip[0], tip[1] - 30 * tip[2]); ctx.scale((Math.cos(ang) < 0 ? -1 : 1) * .3 * tip[2] * u, .3 * tip[2] * u); f(ctx, t, { progress: 0 }); ctx.restore(); }
  });
  (m.events ?? []).forEach((e, j) => { const [X, Y, k] = toS(e.at[0], e.at[1]); const age = tp - T.ev[j];
    if (e.kind === 'siege') { siegeSprite(ctx, X, Y, k * u * .9, age, Math.min(1, age / .35), hlColor('red'), 175 * k * u); }
    else eventSprite(ctx, e.kind, X, Y, k * u, age, Math.min(1, age / .35)); });
  if (m.choro) { const ord = [...m.choro.items].sort((a, b) => a.value - b.value);
    const hi = Math.max(...ord.map(o => o.value), 1e-9), lo = Math.min(...ord.map(o => o.value)); const maxH = (F.v ? F.H * .17 : F.H * .24);
    const bars = ord.map((it, i) => { const rp = resolvePlace(it.name, F.W / F.H); const c = rp && (rp.country || rp.prov) ? rp.center : choroCenter(it.name); if (!c) return null; const [x, y, k] = toS(c[0], c[1]); return { it, i, x, y, k }; }).filter(Boolean) as { it: typeof ord[number]; i: number; x: number; y: number; k: number }[];
    if (m.choro.bars !== false && bars.length <= 9) bars.sort((a, b) => a.y - b.y).forEach(b => { const kk = easeOut(seg(tp, T.ch + b.i * .28 + .3, T.ch + b.i * .28 + 1.1)); dataBar(ctx, b.x, b.y, maxH * Math.max(.08, b.it.value / hi) * kk * b.k, 40 * u * b.k, choroColor(b.it.value, lo, hi), kk > .6 ? (b.it.text ?? String(b.it.value)) + '' : '', u * Math.max(.75, b.k), kk); });
    else bars.forEach(b => { const kk = seg(tp, T.ch + b.i * .28 + .3, T.ch + b.i * .28 + .7); labelS(ctx, (b.it.text ?? String(b.it.value)) + '', b.x, b.y + 40 * b.k * u, b.k * u * .8, false, kk, F.W); }); }
  (m.markers ?? []).forEach((q, j) => {
    const kk = easeBack(seg(tp, T.mk[j], T.mk[j] + .35)); if (kk <= 0) return; const [x, y, k] = toS(q.at[0], q.at[1]); const s = k * u;
    if (q.icon.startsWith('flag:')) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); drawWavingFlag(ctx, q.icon.slice(5), t, 170 * (q.size ?? 1) * Math.max(.01, kk)); ctx.restore(); return; }
    if (q.icon === 'label') { if (q.label) labelS(ctx, q.label, x, y + 46 * s, s, false, seg(tp, T.mk[j], T.mk[j] + .4), F.W); return; }
    if (PROPS_ALL[q.icon] && q.icon !== 'castle' && q.icon !== 'city') { const ps = (q.size ?? 1) * .42 * s * kk; cityPin(ctx, x, y, s * .5, kk, tp - T.mk[j], 'pin', HL_RED); ctx.save(); ctx.strokeStyle = MAPC.ink; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 60 * s); ctx.stroke(); ctx.translate(x, y - 60 * s - 110 * ps); ctx.scale(ps, ps); PROPS_ALL[q.icon](ctx, t, { progress: 1 }); ctx.restore(); }
    else cityPin(ctx, x, y, s, kk, tp - T.mk[j], (q.icon === 'city' || q.icon === 'castle' ? q.icon : 'pin') as any, hlColor(MT.theme === 'tactical' ? 'red' : 'red'));
    if (q.label) labelS(ctx, q.label, x, y + 42 * s, s, false, seg(tp, T.mk[j] + .15, T.mk[j] + .5), F.W);
  });
  if (!m.choro) (m.labels ?? []).forEach((l, j) => { let [x, y, k] = toS(l.at[0], l.at[1]); const kk = seg(tp, T.lb[j], T.lb[j] + .45);
    // wilayah kecil di layar: nama digeser ke atas + garis penunjuk, agar bentuknya tidak tertutup
    const near = (m.highlights ?? []).map(h => { const bb = h.prov ? provincePath(h.prov)?.bbox : h.country ? (findCountry(h.country)?.core ?? findCountry(h.country)?.bbox) : undefined; if (!bb) return null; const cl = (bb[0] + bb[2]) / 2 / U - 180, ca = 90 - (bb[1] + bb[3]) / 2 / U; const d = Math.hypot(cl - l.at[0], ca - l.at[1]); return d > Math.max(h.prov?.startsWith('kab:') ? .3 : 3, (bb[2] - bb[0]) / U * .6) ? null : { bb, d }; }).filter(Boolean).sort((a, b) => a!.d - b!.d);
    for (const nb of near.slice(0, 1)) { const bb = nb!.bb;
      const cl = (bb[0] + bb[2]) / 2 / U - 180, ca = 90 - (bb[1] + bb[3]) / 2 / U;
      const sz = Math.max(bb[2] - bb[0], bb[3] - bb[1]) * z * k; if (sz > 170 * F.u) break; const [X0, Y0] = toS(cl, ca); const ny = Y0 - Math.max(sz * .55, 30 * F.u) - 70 * k * F.u;
      if (kk > 0) { ctx.save(); ctx.globalAlpha *= kk; ctx.strokeStyle = MT.theme === 'tactical' ? '#9FF3D6' : MAPC.ink; ctx.lineWidth = 3 * F.u; ctx.beginPath(); ctx.moveTo(X0, Y0 - sz * .3); ctx.lineTo(X0, ny + 30 * k * F.u); ctx.stroke(); ctx.restore(); }
      x = X0; y = ny; break; }
    labelS(ctx, l.text, x, y, k * F.u, !!l.big, kk, F.W); });
  ctx.restore();
}
function renderMap(ctx: Ctx, plan: Plan, t: number) {
  const F = frameOf(plan.orientation); const S = plan.scenes; const { W, H } = F;
  let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < (S[0]?.start ?? 0) ? 0 : S.length - 1;
  const imag = plan.mapWorld === 'imaginary'; setMapTheme(imag ? 'vintage' : plan.mapTheme);
  const intro = mapIntroEnd(plan); const t0min = sceneT0(plan, i);
  const sc = S[i]; const cam = mapCamera(S, i, imag, t, t0min); const [lon, lat] = cam.center; const span = cam.span;
  const z = W / (span * U); const [cx, cy] = proj(lon, lat);
  const oy = F.v ? H * .03 : 0; // pusat peta sedikit ke bawah: ruang atas untuk medali & label
  const m = sc.map; const T = mapTimeline(sc, t0min);
  // getaran kamera saat ledakan / gempa / perang
  let shx = 0, shy = 0; (m?.events ?? []).forEach((e, j) => { const age = t - T.ev[j]; if (age < 0 || age > 1.4) return; const a = (e.kind === 'quake' ? 16 : e.kind === 'explosion' ? 12 : e.kind === 'battle' ? 5 : 0) * (1 - age / 1.4) * F.u; shx += Math.sin(t * 61) * a; shy += Math.cos(t * 47) * a; });
  { const yy = F.v ? H * .1 : H * .12, u = F.u; resetLabels(m?.year && !m.compare ? [[W / 2 - 110 * u, yy - 48 * u, W / 2 + 110 * u, yy + 48 * u]] : []); } const tf = plan.mapTilt === false ? 0 : 1; const Ws = tf ? tiltSrcW(W, tf) : W; const ox = (Ws - W) / 2;
  const g = tf ? mapSrcCtx(Ws, H) : ctx;
  // dunia berputar sangat pelan (±2°) agar video panjang tidak terasa datar
  const rot = !imag && plan.duration > 12 && !m?.compare ? 2 * Math.PI / 180 * Math.sin(t * 2 * Math.PI / 40) * Math.min(1, t / 4) : 0; const cr = Math.cos(rot), sr = Math.sin(rot);
  const gBase = g.getTransform();
  g.save(); g.translate(ox + W / 2 + shx, H / 2 + oy + shy); if (rot) g.rotate(rot); g.scale(z, z); g.translate(-cx, -cy);
  const hw = ((W / 2 + ox) * Math.abs(cr) + (H / 2 + Math.abs(oy)) * Math.abs(sr)) / z, hh = ((W / 2 + ox) * Math.abs(sr) + (H / 2 + Math.abs(oy)) * Math.abs(cr)) / z;
  const view: [number, number, number, number] = rot ? [cx - hw, cy - hh, cx + hw, cy + hh] : [cx - (W / 2 + ox) / z, cy - (H / 2 + oy) / z, cx + (W / 2 + ox) / z, cy + (H / 2) / z];
  const swp = !imag ? m?.swipe : undefined; const swK = swp ? easeIO(seg(t, swp.at ?? sc.start + 1, (swp.at ?? sc.start + 1) + (swp.dur ?? 2))) : 0;
  drawBaseMap(g, z, view, imag, swp ? (swK >= 1 ? swp.b : swp.a) : sceneYear(S, i));
  if (swp && swK > 0 && swK < 1) { // garis menyapu: kiri = sesudah, kanan = sebelum
    const M = g.getTransform(); g.save(); g.setTransform(gBase); g.beginPath(); g.rect(0, 0, Ws * swK, H); g.setTransform(M); g.clip(); drawBaseMap(g, z, view, imag, swp.b); g.restore();
  }
  if (swp?.era) { const er = findEra('@' + swp.era); if (er) { // sebelum: satu warna; sesudah: tiap negara warna sendiri
    const det = (view[2] - view[0]) / U < DETAIL_SPAN; const kIn = seg(t, sc.start + .2, sc.start + .9); const PAL = ['#E5484D', '#3E8ED0', '#46A758', '#F5A524', '#8E4EC6', '#12A594', '#E2733C', '#D6409F', '#5B5BD6', '#978365', '#0D74CE', '#AB4ABA', '#29A383', '#CA244D', '#6E56CF'];
    const part = (x0: number, x1: number, fn: () => void) => { if (x1 <= x0) return; const M = g.getTransform(); g.save(); g.setTransform(gBase); g.beginPath(); g.rect(x0, 0, x1 - x0, H); g.setTransform(M); g.clip(); fn(); g.restore(); };
    const sx = swK <= 0 ? 0 : swK >= 1 ? Ws : Ws * swK;
    part(sx, Ws, () => er.members.forEach(mb => { const p = countryPath(mb, det); if (!p) return; g.globalAlpha = .42 * kIn; g.fillStyle = PAL[0]; g.fill(p); g.globalAlpha = .7 * kIn; g.strokeStyle = PAL[0]; g.lineWidth = 2.4 / z; g.stroke(p); }));
    part(0, sx, () => er.members.forEach((mb, j) => { const p = countryPath(mb, det); if (!p) return; g.globalAlpha = .5; g.fillStyle = PAL[(j + 1) % PAL.length]; g.fill(p); g.globalAlpha = .95; g.strokeStyle = '#fff'; g.lineWidth = 2.2 / z; g.stroke(p); }));
    g.globalAlpha = 1; } }
  if (!imag) drawDecor(g, z, view);
  // adegan tanpa isi sendiri → isi adegan sebelumnya tetap terlihat (redup), peta tidak pernah kosong
  // ... juga di awal adegan sebelum isi barunya muncul (memudar)
  const firstT = m && hasItems(m) ? Math.min(...T.hl, ...T.rt, ...T.mk, ...T.lb, ...T.ev, ...T.fl, ...(m.choro ? [T.ch] : []), ...(m.front ? [T.fr] : [])) : 0;
  const carry = i > 0 && hasItems(S[i - 1].map) && (!hasItems(m) || t < firstT) ? S[i - 1] : null;
  const carryA = !carry ? 0 : !hasItems(m) ? .5 : .5 * (1 - seg(t, firstT - .5, firstT));
  const Tc = carry ? mapTimeline(carry, sceneT0(plan, i - 1)) : null;
  const nightK = m?.night ? Math.min(easeIO(seg(t, sc.start, sc.start + .9)), 1 - seg(t, sc.end - .3, sc.end + .3)) : 0;
  if (carry && carryA > 0) mapLayerA(g, carry.map!, Tc!, carry.end + 5, t, z, imag, carryA, view, 0);
  if (m) mapLayerA(g, m, T, t, t, z, imag, 1, view, nightK, sc.start);
  g.restore();
  if (tf) tiltWarp(ctx, (g as any).canvas, W, H, ox, tf);
  const toS: ToS = (lo, la) => { const [px, py] = proj(lo, la); const qx = (px - cx) * z, qy = (py - cy) * z; return tiltFwd(W / 2 + shx + qx * cr - qy * sr, H / 2 + oy + shy + qx * sr + qy * cr, W, H, tf); };
  if (carry && carryA > 0) mapLayerB(ctx, F, carry.map!, Tc!, carry.end + 5, t, toS, carryA, z);
  if (m) mapLayerB(ctx, F, m, T, t, t, toS, 1, z);
  if (m?.weather) drawWeather(ctx, m.weather, W, H, F.u, t, Math.min(seg(t, sc.start, sc.start + .7), 1 - seg(t, sc.end - .35, sc.end)));
  if (MT.theme === 'vintage') agedPaper(ctx, W, H); else themeOverlay(ctx, W, H, t, lon, lat, F.u);
  if (!imag && span < 90 && !m?.compare) scaleBar(ctx, F.v ? 60 * F.u : 70 * F.u, F.v ? H * .055 + (MT.theme === 'tactical' ? 60 * F.u : 0) : H - 70 * F.u, F.u, z, lat, seg(t, intro, intro + .6));
  if (m?.choro) choroLegend(ctx, m.choro, W, H, F.u, F.v, seg(t, T.ch + .2, T.ch + .7) * (1 - seg(t, sc.end - .3, sc.end)));
  if (m?.legend?.length && !m.choro && !m.compare) { const a0 = Math.min(T.rt[0] ?? 99, T.ev[0] ?? 99, m.front ? T.fr : 99, sc.start + 1.2); sideLegend(ctx, m.legend, W, H, F.u, F.v, seg(t, a0, a0 + .5) * (1 - seg(t, sc.end - .3, sc.end)), hlColor); }
  themeCompass(ctx, W - 130 * F.u, F.v ? H * .12 : H * .2, .9 * F.u, compass);
  // layar perbandingan dua negara
  if (m?.compare) comparePanel(ctx, W, H, F.u, F.v, findCountry(m.compare.a)?.name === m.compare.a ? m.compare.a : m.compare.a, m.compare.b, m.compare.stats ?? [], [hlColor('blue'), hlColor('red')], t, Math.max(sc.start + .2, t0min), sc.end, drawWavingFlag, hasFlag);
  if (sc.keyword && !m?.compare && !sc.actors.some(a => a.label && a.label.toUpperCase() === sc.keyword!.replace('|', ' ').toUpperCase())) { (RS as any).map = true; propLabel(ctx, F, sc.keyword.replace('|', ' '), W / 2, F.v ? H * (m?.year ? .19 : .12) : H * (m?.year ? .24 : .13), seg(t, sc.keywordAt ?? sc.start + .5, (sc.keywordAt ?? sc.start + .5) + .4), 60); (RS as any).map = false; }
  const yrK = swp ? swK : seg(t, sc.start + .5, Math.max(sc.start + 1.5, sc.end - .8));
  if (swp && swK > 0 && swK < 1) swipeBar(ctx, Ws * swK - ox, W, H, F.u, F.v, String(swp.a), swp.b >= 2024 ? 'Kini' : String(swp.b), Math.min(1, swK * 8, (1 - swK) * 8));
  if (m?.year && !m.compare) themeYear(ctx, yearAt(m.year, m.yearTo, yrK), W / 2, F.v ? H * .1 : H * .12, F.u, easeBack(seg(t, Math.max(sc.start, t0min) + .2, Math.max(sc.start, t0min) + .6)), yearRibbon);
  // garis waktu: ≥3 tahun berbeda di naskah; titik bergerak ke tahun adegan ini
  { const TY = planYears(plan); if (TY.years.length >= 3 && plan.mapTimeline !== false && !m?.compare) {
    const yi = TY.at.filter(q => q.t <= t + 1e-6); const prev = yi.length > 1 ? yi[yi.length - 2] : yi[0]; const lastY = yi[yi.length - 1];
    let cur = lastY ? lastY.y : TY.years[0];
    if (lastY && prev && lastY !== prev) cur = prev.y + (lastY.y - prev.y) * easeIO(seg(t, lastY.t, lastY.t + 1)); // titik meluncur ke tahun baru
    if (m?.year && m.yearTo) { const yy = parseInt(yearAt(m.year, m.yearTo, yrK), 10); if (isFinite(yy)) cur = yy; }
    const endK = 1 - seg(t, plan.duration - .4, plan.duration); timelineBar(ctx, TY.years, cur, W, H, F.u, F.v, seg(t, intro + .3, intro + .9) * endK, t); } }
  if (m?.info?.length && !m.compare) infoCards(ctx, W, H, F.u, F.v, m.info, t, Math.max(sc.start, t0min) + .9, sc.end);
  // aktor layar: benda besar & tokoh (kepala dalam medali)
  if (!m?.compare) for (const a of sc.actors) {
    const t0 = Math.max(a.enterAt ?? sc.start + .8, t0min); if (t < t0 || (a.exitAt != null && t > a.exitAt)) continue;
    if (a.kind === 'prop') { (RS as any).map = true; try { drawProp(ctx, F, { ...a, enterAt: t0, size: (a.size ?? 1) * .75 }, t, sc); } finally { (RS as any).map = false; } continue; }
    (RS as any).map = true; const [x, y] = slotPos(F, a.slot, 'prop'); (RS as any).map = false; const kk = easeBack(seg(t, t0, t0 + .4)); const R = 125 * F.u * Math.min(1.2, a.size ?? 1) * kk; if (R <= 1) continue;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(40,25,10,.35)'; ctx.beginPath(); ctx.arc(8, 10, R + 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = MT.theme === 'tactical' ? '#1A4350' : MT.theme === 'modern' ? '#FFFFFF' : '#B08A4E'; ctx.beginPath(); ctx.arc(0, 0, R + 18, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = MT.theme === 'tactical' ? '#0C2230' : MAPC.halo; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = MT.theme === 'tactical' ? '#2E5A63' : MT.theme === 'modern' ? '#DCE7F0' : '#E9DDBF'; ctx.fillRect(-R, -R, R * 2, R * 2); ctx.translate(0, R * .2); const hs = R / 118; ctx.scale(hs, hs); drawTubeBust(ctx, a.character ?? 'man', personState(a, t, sc)); ctx.restore();
    ctx.strokeStyle = MT.theme === 'tactical' ? '#9FF3D6' : MAPC.ink; ctx.lineWidth = 5 * F.u; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, R + 18, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    if (a.label) { const [nmL, yrs] = a.label.split('|'); const kL = seg(t, t0 + .3, t0 + .7); (RS as any).map = true; propLabel(ctx, F, nmL, x, y + R + 50 * F.u, kL, nmL.length > 16 ? 38 : 46); (RS as any).map = false;
      if (yrs && kL > 0) { ctx.save(); ctx.globalAlpha *= seg(t, t0 + .55, t0 + .9); ctx.font = `700 ${34 * F.u}px ${MT.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const yx = clamp(x, 160 * F.u, W - 160 * F.u), yy = y + R + 112 * F.u;
        ctx.lineJoin = 'round'; ctx.lineWidth = 8 * F.u; ctx.strokeStyle = MT.theme === 'tactical' ? 'rgba(4,16,22,.9)' : MT.theme === 'modern' ? 'rgba(255,255,255,.95)' : MAPC.halo; ctx.strokeText(yrs, yx, yy); ctx.fillStyle = MT.theme === 'tactical' ? '#9FF3D6' : MT.theme === 'modern' ? '#1F2A44' : MAPC.ink; ctx.fillText(yrs, yx, yy); ctx.restore(); } }
  }
  // bola dunia pembuka: berputar lalu kamera menukik ke tempat pertama
  if (intro && t < intro) {
    const k = t / intro; const tgt = mapTargets(S, 0, imag)[0].v; const fade = 1 - easeIO(seg(k, .72, 1));
    ctx.save(); ctx.globalAlpha = fade; globeBackdrop(ctx, W, H, t);
    const e = easeIO(Math.min(1, k / .8)); const R0 = Math.min(W, H) * .4; const R = R0 * Math.exp(Math.log(Math.max(1.2, 160 / Math.max(6, tgt.span))) * easeIO(seg(k, .45, 1)));
    drawGlobe(ctx, W / 2, H / 2 + oy * .5, R, tgt.center[0] - 110 * (1 - e), tgt.center[1] * e * .9, t);
    ctx.restore();
  }
  // lompatan jauh (>70°) antar adegan: lewat bola dunia yang berputar
  const hop = !imag ? globeHop(S, i, t) : null;
  if (hop) { ctx.save(); ctx.globalAlpha = hop.a; globeBackdrop(ctx, W, H, t); const R = Math.min(W, H) * .42 * (1 + .35 * (1 - hop.a)); drawGlobe(ctx, W / 2, H / 2 + oy * .5, R, hop.lon, hop.lat, t); ctx.restore(); }
  const sty = STYLES[plan.style ?? 'flat'] ?? STYLES.flat;
  if (plan.showSubtitles && sty.subtitles && plan.subtitles?.length) drawSubtitle(ctx, plan.subtitles, t, W, H, MT.theme === 'vintage' ? sty.subtitle : { ...sty.subtitle, font: MT.theme === 'tactical' ? '600 {s}px "B612 Mono", monospace' : '700 {s}px "Outfit", sans-serif', box: MT.theme === 'tactical' ? 'rgba(4,16,22,.88)' : 'rgba(20,32,48,.82)', color: MT.theme === 'tactical' ? '#C8FFF0' : '#FFFFFF' }, F.v ? 1 : .8);
  const fe = seg(t, plan.duration - .5, plan.duration); if (fe > 0) { ctx.save(); ctx.globalAlpha = fe; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
}

function cleanSet(g: any): WideSet | undefined {
  if (!g || !Array.isArray(g.rooms)) return undefined; const rooms = g.rooms.filter((x: any) => (BACKGROUNDS as readonly string[]).includes(x)); if (rooms.length < 2) return undefined;
  const ix = (v: any) => clamp(Math.round(+v || 0), 0, rooms.length - 1); return { rooms, from: ix(g.from), to: ix(g.to), outdoor: !!g.outdoor };
}
function cleanStage(g: any): StageSpec | undefined {
  if (!g || typeof g !== 'object' || !['house', 'store', 'ark', 'cave', 'hut'].includes(g.kind)) return undefined;
  const hex = (c: any) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : undefined;
  const cols = Array.isArray(g.colors) ? g.colors.map(hex).filter(Boolean) : [];
  return { small: !!g.small || undefined, kind: g.kind, text: typeof g.text === 'string' ? g.text.slice(0, 18) : undefined, colors: cols.length >= 2 ? [cols[0], cols[1]] : undefined, enterAt: g.enterAt != null && isFinite(+g.enterAt) ? +g.enterAt : undefined, side: g.side === 'left' ? 'left' : 'right', mode: g.mode === 'exit' ? 'exit' : undefined };
}
function cleanEd(k: any): EditorialSpec | undefined { const e = cleanEditorial(k); if (e?.icon) e.icon = PROPS_ALL[e.icon] ? e.icon : matchProp(e.icon) ?? undefined; return e; }
function cleanKinetic(k: any): KineticSpec | undefined {
  if (!k || typeof k !== 'object') return undefined;
  return { emphasis: Array.isArray(k.emphasis) ? k.emphasis.filter((x: any) => typeof x === 'string').slice(0, 4) : undefined,
    anim: (K_ANIMS as readonly string[]).includes(k.anim) ? k.anim : undefined, theme: (K_THEMES as readonly string[]).includes(k.theme) ? k.theme : undefined,
    transition: (K_TRANS as readonly string[]).includes(k.transition) ? k.transition : undefined,
    icons: Array.isArray(k.icons) ? k.icons.filter((x: any) => typeof x === 'string' && PROPS_ALL[x]).slice(0, 2) : undefined, hatch: !!k.hatch || undefined,
    font: (K_FONTS as readonly string[]).includes(k.font) ? k.font : undefined };
}

// ---- papan kapur: bekas hapusan, debu kapur, coretan hiasan ----
function boardSmudges(ctx: Ctx, L: { x: number; y: number }[], F: Frame) {
  ctx.save(); for (let j = 0; j < L.length; j++) for (let i = 0; i < 3; i++) { const r = (n: number) => { const x = Math.sin((j * 7 + i) * 91.3 + n) * 43758.5; return x - Math.floor(x); };
    ctx.globalAlpha = (.05 + r(1) * .05) * (WBP.white ? .5 : 1); ctx.fillStyle = WBP.white ? '#B7BEC8' : '#9FB3A8'; ctx.beginPath(); ctx.ellipse(L[j].x + r(2) * F.W, L[j].y + r(3) * F.H, 160 + r(4) * 260, 60 + r(5) * 90, r(6) * 3, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
/** whiteboard: setelah kata kunci ditulis — lingkari benda atau tarik panah melengkung dari kata kunci ke tokoh/benda */
function wbAnnotate(ctx: Ctx, F: Frame, sc: Scene, k: number, j: number, t: number): [number, number] | null {
  const prop = sc.actors.find(a => a.kind === 'prop' && PROPS_ALL[a.name ?? '']), per = sc.actors.find(a => a.kind === 'person');
  const col = accI(j + 2); const size = (F.v ? 118 : 96) * F.u; const ky = F.H * (F.v ? .2 : .14) + size * .8;
  const useCircle = prop && (j % 2 === 0 || !per); const tgt = useCircle ? prop! : (per ?? prop); if (!tgt) return null;
  const [bx, by, bw, bh] = actorBox(F, tgt); const cx = bx + bw / 2;
  if (useCircle) { // lingkaran coretan (1¼ putaran) di sekeliling benda
    const rx = bw * .58, ry = bh * .56, cy = by + bh / 2; const n = 40, tot = 1.2 * k; let d = ''; let last: [number, number] = [cx, cy];
    for (let q = 0; q <= n; q++) { const a = -2.4 + tot * Math.PI * 2 * q / n; const r = 1 + .06 * Math.sin(q * .7 + j); const x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r; d += (q ? ' L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1); last = [x, y]; }
    pen(ctx, d, 8, col); return k < 1 ? last : null;
  }
  const head = tgt.kind === 'person'; const hp = head ? personHead(F, tgt) : null; const p2: [number, number] = hp ? [hp[0] + (hp[0] < F.W / 2 ? 30 : -30) * F.u, hp[1]] : [cx + (cx < F.W / 2 ? 30 : -30) * F.u, by - 10 * F.u];
  const p0: [number, number] = [F.W / 2 + (cx < F.W / 2 ? -1 : 1) * F.W * .12, ky]; if (p2[1] - p0[1] < 80 * F.u) return null;
  const p1 = [(p0[0] + p2[0]) / 2 + (cx < F.W / 2 ? -1 : 1) * 120 * F.u, (p0[1] + p2[1]) / 2 - 40 * F.u];
  let d = `M${p0[0]},${p0[1]}`; let tip = p0 as number[], pre = p0 as number[]; const n = 18;
  for (let q = 1; q <= n; q++) { pre = tip; tip = bez(p0, p1, p2, k * q / n); d += ` L${tip[0].toFixed(1)},${tip[1].toFixed(1)}`; }
  pen(ctx, d, 8, col);
  if (k >= 1) { const ang = Math.atan2(tip[1] - pre[1], tip[0] - pre[0]), L2 = 44 * F.u; pen(ctx, `M${tip[0] - Math.cos(ang - .5) * L2},${tip[1] - Math.sin(ang - .5) * L2} L${tip[0]},${tip[1]} L${tip[0] - Math.cos(ang + .5) * L2},${tip[1] - Math.sin(ang + .5) * L2}`, 8, col); return null; }
  return [tip[0], tip[1]];
}
/** whiteboard: label tulisan tangan (mis. "SUAMI", "BAYI") di samping kepala tokoh + panah kecil */
function wbPersonLabel(ctx: Ctx, F: Frame, a: Actor, k: number, j: number): [number, number] | null {
  const [bx, by, bw, bh] = actorBox(F, a); const cx = bx + bw / 2; const side = cx < F.W / 2 ? -1 : 1; const sz = (F.v ? 70 : 58) * F.u;
  const lx = clamp(cx + side * bw * .42, sz * 2.2, F.W - sz * 2.2), ly = by + bh * .06; const txt = a.label!.toUpperCase();
  ctx.save(); ctx.font = `400 ${sz}px "Patrick Hand", "Comic Sans MS", sans-serif`; const tw = ctx.measureText(txt).width; ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(lx - tw / 2 - 20, ly - sz, (tw + 40) * Math.min(1, k * 1.6), sz * 2); ctx.clip(); hand(ctx, txt, sz, lx, ly, accI(j + 4), -.04 * side); pen(ctx, `M${lx - tw / 2},${ly + sz * .5} Q${lx},${ly + sz * .62} ${lx + tw / 2},${ly + sz * .46}`, 5, accI(j + 4)); ctx.restore();
  const ak = seg(k, .55, 1); if (ak <= 0) return [lx - tw / 2 + (tw + 40) * Math.min(1, k * 1.6), ly];
  const p0 = [lx - side * tw * .2, ly + sz * .7], p2 = [cx + side * 70 * F.u, by + bh * .14], p1 = [(p0[0] + p2[0]) / 2, p0[1] + 10 * F.u];
  let d = `M${p0[0]},${p0[1]}`; let tip = p0; for (let q = 1; q <= 10; q++) { tip = bez(p0, p1, p2, ak * q / 10); d += ` L${tip[0].toFixed(1)},${tip[1].toFixed(1)}`; } pen(ctx, d, 5, accI(j + 4));
  if (ak >= 1) { pen(ctx, `M${p2[0] + side * 26 * F.u},${p2[1] - 8 * F.u} L${p2[0]},${p2[1]} L${p2[0] + side * 12 * F.u},${p2[1] - 28 * F.u}`, 5, accI(j + 4)); return null; }
  return [tip[0], tip[1]];
}
let dust: any = null;
function chalkDust(ctx: Ctx, F: Frame) {
  if (!dust) { const N = 256; const c: any = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(N, N) : Object.assign(document.createElement('canvas'), { width: N, height: N }); const g = c.getContext('2d'); let seed = 5; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() < .6 ? `rgba(36,51,44,${.35 + r() * .5})` : `rgba(230,235,228,${.04 + r() * .08})`; g.fillRect(r() * N, r() * N, 1 + r() * 2.2, 1 + r() * 2.2); } dust = c; }
  ctx.save(); const p = ctx.createPattern(dust, 'repeat'); if (p) { ctx.fillStyle = p; ctx.fillRect(0, 0, F.W, F.H); } ctx.restore();
}
/** coretan kecil di ruang kosong sekitar gambar (bintang, panah, spiral, titik, tanda seru, plus, zig-zag, hati) */
function chalkDoodles(ctx: Ctx, F: Frame, j: number, k: number, t: number) {
  const r = (n: number) => { const x = Math.sin((j + 1) * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
  const spots: [number, number][] = [[.1, .3], [.9, .28], [.08, .58], [.92, .55], [.14, .86], [.86, .86], [.5, .3], [.3, .12], [.72, .12]];
  const kinds = ['star', 'arrow', 'spiral', 'dots', 'excl', 'plus', 'zig', 'heart', 'spark'];
  const n = 6; ctx.save(); ctx.globalAlpha *= .85 * k; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const sp = spots[(j * 3 + i) % spots.length]; const x = F.W * sp[0] + (r(i) - .5) * 60 * F.u, y = F.H * sp[1] + (r(i + 9) - .5) * 60 * F.u; const kind = kinds[Math.floor(r(i + 20) * kinds.length)];
    const s = (.7 + r(i + 30) * .6) * F.u; const wob = Math.sin(t * 2 + i) * 2;
    withT(ctx, x, y, (r(i + 40) - .5) * 40 + wob, s, () => {
      switch (kind) {
        case 'star': line(ctx, 'M0,-30 L9,-9 L32,-9 L13,5 L20,28 L0,14 L-20,28 L-13,5 L-32,-9 L-9,-9Z', 5); break;
        case 'arrow': line(ctx, 'M-40,20 Q0,-30 40,-10 M28,-24 L42,-10 L24,2', 5); break;
        case 'spiral': line(ctx, 'M0,0 Q10,-10 16,0 Q20,18 0,22 Q-26,20 -26,-4 Q-24,-34 6,-36 Q38,-34 40,0', 5); break;
        case 'dots': for (let q = 0; q < 3; q++) circ(ctx, q * 22 - 22, Math.sin(q) * 8, 5, C.O, false); break;
        case 'excl': line(ctx, 'M0,-34 L-3,10 M-4,26 L-3,28', 7); break;
        case 'plus': line(ctx, 'M-18,0 L18,0 M0,-18 L0,18', 5); break;
        case 'zig': line(ctx, 'M-40,0 L-26,-14 L-12,0 L2,-14 L16,0 L30,-14', 5); break;
        case 'heart': line(ctx, 'M0,22 Q-34,-2 -22,-20 Q-10,-32 0,-14 Q10,-32 22,-20 Q34,-2 0,22Z', 5); break;
        default: sparkle(ctx, 0, 0, 1.6, C.O);
      }
    });
  }
  ctx.restore();
}
