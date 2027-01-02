'use strict';

// Coleções ativas na Coleção/Loja/Fusão (Vol. 1 e Vol. 2 = 475 cartas mescladas; Vol. 5–6 em standby no banco!)
const REMOVED_NON_TCG_IDS = new Set([
  78977532, // Armadilha de Urso (Bear Trap)
  15361130, // Fio Invisível (Invisible Wire)
  94939166, // Trompetista Alado (Winged Trumpeter)
  69666645, // Quebra-Maldição (Cursebreaker)
  99000715, // Marionete Psíquica (Psycho-Puppet)
  99000720, // Máscara de Luz e Trevas (Mask of Shine & Dark)
  2304453,  // Contrato da Máscara (Contract of Mask)
  79699070, // Maldição do Dragão de Três Chifres
  4561679,  // Prece da Rainha do Cosmo
  16206366, // Renascimento de Sengenjin
  39411600, // Ressurreição do Dragão-Serpente da Noite
  17928958, // Ritual do Dragão Definitivo
  29089635, // Ritual de Yamadron
  56483330, // Ritual do Guardião do Portão
  83094937  // Maldição do Escudo do Milênio
]);
const ENABLED_SET_CODES = new Set(['FM1', 'FM2']);
const BOOSTER_SET_CODES = new Set(['FM1', 'FM2']);
const BOOSTER_INCLUDED_SETS = {
  FM1: ['FM1'], // Booster 1: Mago Negro & Caveira Invocada (235 cartas, #0001–#0235)
  FM2: ['FM2']  // Booster 2: Dragão Branco & Exodia (240 cartas, #0236–#0475)
};
function getBoosterIncludedSets(setCode) {
  return BOOSTER_INCLUDED_SETS[setCode] || [setCode];
}
const DECK_REQUIRED_SIZE = 30;

const ALL_SETS_META = [
  { code: 'FM1', name: 'Memórias Perdidas - Vol 1 - Soberania das Sombras', boosterTitle: 'Memórias Perdidas - Vol 1 - Soberania das Sombras', year: '1999', coverId: 46986414, packImg: 'assets/packs/FM1.jpg?v=4', glow: 'rgba(245, 158, 11, 0.54)' },
  { code: 'FM2', name: 'Memórias Perdidas - Vol 2 - Fúria do Proibido', boosterTitle: 'Memórias Perdidas - Vol 2 - Fúria do Proibido', year: '1999', coverId: 89631139, packImg: 'assets/packs/FM2.jpg?v=4', glow: 'rgba(56, 189, 248, 0.54)' },
  { code: 'FM5', name: 'Memórias Proibidas Vol. 5 — Fusões e Sacrifícios', year: '2001', coverId: 23995346, packImg: 'assets/packs/FM1.jpg', glow: 'rgba(236, 72, 153, 0.54)' },
  { code: 'FM6', name: 'Memórias Proibidas Vol. 6 — Rituais e Oferendas', year: '2001', coverId: 5405694, packImg: 'assets/packs/FM2.jpg', glow: 'rgba(59, 130, 246, 0.54)' }
];

const SETS_META = ALL_SETS_META.filter(s => ENABLED_SET_CODES.has(s.code));
const BOOSTER_SETS_META = ALL_SETS_META.filter(s => BOOSTER_SET_CODES.has(s.code));
const PACK_SETS = BOOSTER_SETS_META.map(s => ({ id: s.code, ...s }));

const ICONIC_SPECIAL_IDS = new Set([46986414, 89631139, 70781052, 33396948, 70903634, 7902349, 8124921, 44519536, 6368038, 39111158, 6740720, 69140098, 71625222, 53129443, 72302403, 41356845, 18807109, 29267084]);

// Cartas com variação Gold 24K (#XXXXG) por coleção
const GOLD_TOP3_BY_SET = {
  FM1: [46986414, 70781052],                               // Mago Negro + Caveira Invocada
  FM2: [89631139, 33396948, 70903634, 7902349, 8124921, 44519536], // Dragão Branco + 5 peças do Exodia Gold!
  FM5: [23995346, 90660762, 11901678],                     // Fusões lendárias (standby)
  FM6: [5405694, 30208479, 25833572]                       // Rituais lendários + Guardião do Portão (standby)
};

const BOOSTER_GOLD_COST = 400;
const BOOSTER_DUST_COST = 300;
const BOOSTER_DUST_UNLOCK_LEVEL = 20;

const RARITY_CONFIG = {
  'Comum':        { price: 100,   sell: 5,   borderClass: 'rarity-border-common', tagColor: '#a8a29e' },
  'Rara':         { price: 600,   sell: 15,  borderClass: 'rarity-border-rare',   tagColor: '#e2e8f0' },
  'Super Rara':   { price: 2000,  sell: 40,  borderClass: 'rarity-border-super',  tagColor: '#38bdf8' },
  'Ultra Rara':   { price: 6500,  sell: 100, borderClass: 'rarity-border-ultra',  tagColor: '#fde047' },
  'Secreta Rara': { price: 18000, sell: 250, borderClass: 'rarity-border-secret', tagColor: '#d8b4fe' }
};

const FALLBACK_CARDS = [
  {
    "id": 46986414,
    "fmId": 35,
    "set": "FM1",
    "num": 19,
    "name": "Mago Negro",
    "nameEn": "Dark Magician",
    "type": "Normal Monster",
    "race": "Spellcaster",
    "attribute": "DARK",
    "atk": 2500,
    "def": 2100,
    "level": 7,
    "rarity": "Ultra Rara",
    "desc": "O mago definitivo em termos de ataque e defesa."
  },
  {
    "id": 70781052,
    "fmId": 22,
    "set": "FM1",
    "num": 13,
    "name": "Caveira Invocada",
    "nameEn": "Summoned Skull",
    "type": "Normal Monster",
    "race": "Fiend",
    "attribute": "DARK",
    "atk": 2500,
    "def": 1200,
    "level": 6,
    "rarity": "Ultra Rara",
    "desc": "Um demônio com poderes das trevas para confundir o inimigo. Entre os monstros do tipo demônio, é dos mais fortes.\n\n(Este card é tratado como um card \"Arquidemônio\".)"
  },
  {
    "id": 6368038,
    "fmId": 38,
    "set": "FM1",
    "num": 21,
    "name": "Gaia, o Cavaleiro Impetuoso",
    "nameEn": "Gaia The Fierce Knight",
    "type": "Normal Monster",
    "race": "Warrior",
    "attribute": "EARTH",
    "atk": 2300,
    "def": 2100,
    "level": 7,
    "rarity": "Ultra Rara",
    "desc": "Um cavaleiro com um cavalo que galopa mais rápido que o vento. Sua carga em batalha é de uma força avassaladora."
  },
  {
    "id": 91152256,
    "fmId": 41,
    "set": "FM1",
    "num": 22,
    "name": "Guardião Celta",
    "nameEn": "Celtic Guardian",
    "type": "Normal Monster",
    "race": "Warrior",
    "attribute": "EARTH",
    "atk": 1400,
    "def": 1200,
    "level": 4,
    "rarity": "Comum",
    "desc": "Um elfo que aprendeu a empunhar uma espada e confunde os inimigos com ataques relâmpagos."
  },
  {
    "id": 45231177,
    "fmId": 15,
    "set": "FM1",
    "num": 6,
    "name": "Espadachim das Chamas",
    "nameEn": "Flame Swordsman",
    "type": "Fusion Monster",
    "race": "Warrior",
    "attribute": "FIRE",
    "atk": 1800,
    "def": 1600,
    "level": 5,
    "rarity": "Super Rara",
    "desc": "\"Manipulador de Chamas\" + \"Masaki, o Espadachim Lendário\""
  },
  {
    "id": 97590747,
    "fmId": 379,
    "set": "FM1",
    "num": 202,
    "name": "La Jinn, o Gênio Místico da Lâmpada",
    "nameEn": "La Jinn the Mystical Genie of the Lamp",
    "type": "Normal Monster",
    "race": "Fiend",
    "attribute": "DARK",
    "atk": 1800,
    "def": 1000,
    "level": 4,
    "rarity": "Super Rara",
    "desc": "Um gênio da lâmpada que está sempre à disposição do seu mestre."
  },
  {
    "id": 69140098,
    "fmId": 532,
    "set": "FM1",
    "num": 267,
    "name": "Elfos Gêmeos",
    "nameEn": "Gemini Elf",
    "type": "Normal Monster",
    "race": "Spellcaster",
    "attribute": "EARTH",
    "atk": 1900,
    "def": 900,
    "level": 4,
    "rarity": "Secreta Rara",
    "desc": "Elfos gêmeos que alternam os seus ataques."
  },
  {
    "id": 21417692,
    "fmId": 551,
    "set": "FM1",
    "num": 276,
    "name": "Elfa Negra",
    "nameEn": "Dark Elf",
    "type": "Effect Monster",
    "race": "Spellcaster",
    "attribute": "DARK",
    "atk": 2000,
    "def": 800,
    "level": 4,
    "rarity": "Super Rara",
    "desc": "Este card requer um custo de 1000 Life Points para atacar."
  },
  {
    "id": 30113682,
    "fmId": 33,
    "set": "FM1",
    "num": 17,
    "name": "O Juiz",
    "nameEn": "Judge Man",
    "type": "Normal Monster",
    "race": "Warrior",
    "attribute": "EARTH",
    "atk": 2200,
    "def": 1500,
    "level": 6,
    "rarity": "Super Rara",
    "desc": "Este guerreiro luta até o fim com a sua clava e nunca se rende."
  },
  {
    "id": 71625222,
    "fmId": 16,
    "set": "FM1",
    "num": 7,
    "name": "Mago do Tempo",
    "nameEn": "Time Wizard",
    "type": "Effect Monster",
    "race": "Spellcaster",
    "attribute": "LIGHT",
    "atk": 500,
    "def": 400,
    "level": 2,
    "rarity": "Ultra Rara",
    "desc": "Uma vez por turno: você pode lançar uma moeda e escolher cara ou coroa. Se você ganhar, destrua todos os monstros que seu oponente controla. Se você perder, destrua tantos monstros que você controla quanto possível e, se isso acontecer, sofra dano igual à metade do ATK total que esses monstros destruídos tinham enquanto estavam com a face para cima no campo."
  },
  {
    "id": 40640057,
    "fmId": 58,
    "set": "FM1",
    "num": 27,
    "name": "Kuriboh",
    "nameEn": "Kuriboh",
    "type": "Effect Monster",
    "race": "Fiend",
    "attribute": "DARK",
    "atk": 300,
    "def": 200,
    "level": 1,
    "rarity": "Super Rara",
    "desc": "Durante o cálculo de dano, se um monstro do seu oponente atacar (Efeito Rápido): você pode descartar este card; você não sofre dano de batalha dessa batalha."
  },
  {
    "id": 26202165,
    "fmId": 48,
    "set": "FM1",
    "num": 26,
    "name": "Sangan",
    "nameEn": "Sangan",
    "type": "Effect Monster",
    "race": "Fiend",
    "attribute": "DARK",
    "atk": 1000,
    "def": 600,
    "level": 3,
    "rarity": "Rara",
    "desc": "Se este card for enviado do campo para o Cemitério: adicione 1 monstro com 1500 ou menos de ATK do seu Deck à sua mão, mas você não pode ativar cards, ou os efeitos de cards, com esse nome pelo resto deste turno. Você só pode usar este efeito de \"Sangan\" uma vez por turno."
  },
  {
    "id": 78010363,
    "fmId": 574,
    "set": "FM1",
    "num": 286,
    "name": "Bruxa da Floresta Negra",
    "nameEn": "Witch of the Black Forest",
    "type": "Effect Monster",
    "race": "Spellcaster",
    "attribute": "DARK",
    "atk": 1100,
    "def": 1200,
    "level": 4,
    "rarity": "Rara",
    "desc": "Se este card for enviado do campo para o Cemitério: adicione 1 monstro com 1500 ou menos de DEF do seu Deck à sua mão, mas você não pode ativar cards, ou os efeitos de cards, com esse nome pelo resto deste turno. Você só pode usar este efeito de \"Bruxa da Floresta Negra\" uma vez por turno."
  },
  {
    "id": 33396948,
    "fmId": 21,
    "set": "FM1",
    "num": 12,
    "name": "Exodia, \"O Proibido\"",
    "nameEn": "Exodia the Forbidden One",
    "type": "Effect Monster",
    "race": "Spellcaster",
    "attribute": "DARK",
    "atk": 1000,
    "def": 1000,
    "level": 3,
    "rarity": "Ultra Rara",
    "desc": "Se você tiver \"Perna Direita de \"O Proibido\"\", \"Perna Esquerda de \"O Proibido\"\", \"Braço Direito de \"O Proibido\"\" e \"Braço Esquerdo de \"O Proibido\"\", além de este card na sua mão, você vence o Duelo."
  },
  {
    "id": 70903634,
    "fmId": 19,
    "set": "FM1",
    "num": 10,
    "name": "Braço Direito de \"O Proibido\"",
    "nameEn": "Right Arm of the Forbidden One",
    "type": "Normal Monster",
    "race": "Spellcaster",
    "attribute": "DARK",
    "atk": 200,
    "def": 300,
    "level": 1,
    "rarity": "Ultra Rara",
    "desc": "Um braço direito, proibido e selado por magia. Qualquer um que romper este selo obterá poder infinito."
  },
  {
    "id": 7902349,
    "fmId": 20,
    "set": "FM1",
    "num": 11,
    "name": "Braço Esquerdo de \"O Proibido\"",
    "nameEn": "Left Arm of the Forbidden One",
    "type": "Normal Monster",
    "race": "Spellcaster",
    "attribute": "DARK",
    "atk": 200,
    "def": 300,
    "level": 1,
    "rarity": "Ultra Rara",
    "desc": "Um braço esquerdo, proibido e selado por magia. Qualquer um que romper este selo obterá poder infinito."
  },
  {
    "id": 8124921,
    "fmId": 17,
    "set": "FM1",
    "num": 8,
    "name": "Perna Direita de \"O Proibido\"",
    "nameEn": "Right Leg of the Forbidden One",
    "type": "Normal Monster",
    "race": "Spellcaster",
    "attribute": "DARK",
    "atk": 200,
    "def": 300,
    "level": 1,
    "rarity": "Ultra Rara",
    "desc": "Uma perna direita, proibida e selada por magia. Qualquer um que romper este selo obterá poder infinito."
  },
  {
    "id": 44519536,
    "fmId": 18,
    "set": "FM1",
    "num": 9,
    "name": "Perna Esquerda de \"O Proibido\"",
    "nameEn": "Left Leg of the Forbidden One",
    "type": "Normal Monster",
    "race": "Spellcaster",
    "attribute": "DARK",
    "atk": 200,
    "def": 300,
    "level": 1,
    "rarity": "Ultra Rara",
    "desc": "Uma perna esquerda, proibida e selada por magia. Qualquer um que romper este selo obterá poder infinito."
  },
  {
    "id": 25833572,
    "fmId": 374,
    "set": "FM1",
    "num": 198,
    "name": "Guardião do Portão",
    "nameEn": "Gate Guardian",
    "type": "Effect Monster",
    "race": "Warrior",
    "attribute": "DARK",
    "atk": 3750,
    "def": 3400,
    "level": 11,
    "rarity": "Secreta Rara",
    "desc": "Não pode ser Invocado por Invocação-Normal/Baixado. Você primeiro deve Invocá-lo por Invocação-Especial (da sua mão) ao oferecer como Tributo 1 \"Sanga do Trovão\", \"Kazejin\" e \"Suijin\"."
  },
  {
    "id": 25955164,
    "fmId": 371,
    "set": "FM1",
    "num": 195,
    "name": "Sanga do Trovão",
    "nameEn": "Sanga of the Thunder",
    "type": "Effect Monster",
    "race": "Thunder",
    "attribute": "LIGHT",
    "atk": 2600,
    "def": 2200,
    "level": 7,
    "rarity": "Ultra Rara",
    "desc": "Durante o cálculo de dano do turno do seu oponente, se este card estiver sendo atacado: você pode escolher o monstro atacante; o ATK do alvo se torna 0 apenas durante o cálculo de dano (este é um Efeito Rápido). Este efeito só pode ser usado uma vez enquanto este card estiver com a face para cima no campo."
  },
  {
    "id": 98434877,
    "fmId": 373,
    "set": "FM1",
    "num": 197,
    "name": "Suijin",
    "nameEn": "Suijin",
    "type": "Effect Monster",
    "race": "Aqua",
    "attribute": "WATER",
    "atk": 2500,
    "def": 2400,
    "level": 7,
    "rarity": "Ultra Rara",
    "desc": "Durante o cálculo de dano do turno do seu oponente, se este card estiver sendo atacado: você pode escolher o monstro atacante; o ATK do alvo se torna 0 apenas durante o cálculo de dano (este é um Efeito Rápido). Este efeito só pode ser usado uma vez enquanto este card estiver com a face para cima no campo."
  },
  {
    "id": 62340868,
    "fmId": 372,
    "set": "FM1",
    "num": 196,
    "name": "Kazejin",
    "nameEn": "Kazejin",
    "type": "Effect Monster",
    "race": "Spellcaster",
    "attribute": "WIND",
    "atk": 2400,
    "def": 2200,
    "level": 7,
    "rarity": "Ultra Rara",
    "desc": "Durante o cálculo de dano do turno do seu oponente, se este card estiver sendo atacado: você pode escolher o monstro atacante; o ATK do alvo se torna 0 apenas durante o cálculo de dano (este é um Efeito Rápido). Este efeito só pode ser usado uma vez enquanto este card estiver com a face para cima no campo."
  },
  {
    "id": 5405694,
    "fmId": 364,
    "set": "FM1",
    "num": 190,
    "name": "Soldado do Lustro Negro",
    "nameEn": "Black Luster Soldier",
    "type": "Ritual Monster",
    "race": "Warrior",
    "attribute": "EARTH",
    "atk": 3000,
    "def": 2500,
    "level": 8,
    "rarity": "Secreta Rara",
    "desc": "Você pode Invocar este card por Invocação-Ritual com \"Ritual do Lustro Negro\"."
  },
  {
    "id": 30208479,
    "fmId": 722,
    "set": "FM1",
    "num": 361,
    "name": "Mago do Caos das Trevas",
    "nameEn": "Magician of Black Chaos",
    "type": "Ritual Monster",
    "race": "Spellcaster",
    "attribute": "DARK",
    "atk": 2800,
    "def": 2600,
    "level": 8,
    "rarity": "Ultra Rara",
    "desc": "Você pode Invocar este card por Invocação-Ritual com \"Ritual de Magia Negra\"."
  },
  {
    "id": 38999506,
    "fmId": 708,
    "set": "FM1",
    "num": 352,
    "name": "Rainha Cosmos",
    "nameEn": "Cosmo Queen",
    "type": "Normal Monster",
    "race": "Spellcaster",
    "attribute": "DARK",
    "atk": 2900,
    "def": 2450,
    "level": 8,
    "rarity": "Secreta Rara",
    "desc": "Rainha das galáxias e patrona das estrelas."
  },
  {
    "id": 69123138,
    "fmId": 360,
    "set": "FM1",
    "num": 186,
    "name": "Zera o Mante",
    "nameEn": "Zera the Mant",
    "type": "Ritual Monster",
    "race": "Fiend",
    "attribute": "DARK",
    "atk": 2800,
    "def": 2300,
    "level": 8,
    "rarity": "Secreta Rara",
    "desc": "Esta carta só pode ser convocada por ritual com a carta de mágica de ritual, \"Zera Ritual\".\n"
  },
  {
    "id": 2504891,
    "fmId": 707,
    "set": "FM1",
    "num": 351,
    "name": "Cavaleiro Caveira",
    "nameEn": "Skull Knight",
    "type": "Fusion Monster",
    "race": "Spellcaster",
    "attribute": "DARK",
    "atk": 2650,
    "def": 2250,
    "level": 7,
    "rarity": "Ultra Rara",
    "desc": "\"Sabedoria Corrompida\" + \"Cérebro Ancião\""
  },
  {
    "id": 76232340,
    "fmId": 703,
    "set": "FM1",
    "num": 349,
    "name": "Sengenjin",
    "nameEn": "Sengenjin",
    "type": "Normal Monster",
    "race": "Beast-Warrior",
    "attribute": "EARTH",
    "atk": 2750,
    "def": 2500,
    "level": 8,
    "rarity": "Ultra Rara",
    "desc": "''Um selvágem incontrolável que carrega itens do milênio.''\n"
  },
  {
    "id": 53129443,
    "fmId": 336,
    "set": "FM1",
    "num": 176,
    "name": "Buraco Negro",
    "nameEn": "Dark Hole",
    "type": "Spell Card",
    "race": "Normal",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Ultra Rara",
    "desc": "Destrua todos os monstros no campo."
  },
  {
    "id": 72302403,
    "fmId": 348,
    "set": "FM1",
    "num": 180,
    "name": "Espadas da Luz Reveladora",
    "nameEn": "Swords of Revealing Light",
    "type": "Spell Card",
    "race": "Normal",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Ultra Rara",
    "desc": "Depois da ativação deste card, ele permanece no campo, mas você deve destruí-lo durante a Fase Final do 3º turno do seu oponente. Quando este card for ativado: se seu oponente controlar um monstro com a face para baixo, vire com a face para cima todos os monstros que ele controla. Enquanto este card estiver com a face para cima no campo, os monstros do seu oponente não podem declarar um ataque."
  },
  {
    "id": 59197169,
    "fmId": 335,
    "set": "FM1",
    "num": 175,
    "name": "Yami",
    "nameEn": "Yami",
    "type": "Spell Card",
    "race": "Field",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Comum",
    "desc": "Todos os monstros Demônio e Mago no campo ganham 200 de ATK/DEF e, além disso, todos os monstros Fada no campo perdem 200 de ATK/DEF."
  },
  {
    "id": 86318356,
    "fmId": 333,
    "set": "FM1",
    "num": 173,
    "name": "Sogen",
    "nameEn": "Sogen",
    "type": "Spell Card",
    "race": "Field",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Comum",
    "desc": "Todos os monstros Guerreiro e Besta-Guerreira no campo ganham 200 de ATK/DEF."
  },
  {
    "id": 87430998,
    "fmId": 330,
    "set": "FM1",
    "num": 172,
    "name": "Floresta",
    "nameEn": "Forest",
    "type": "Spell Card",
    "race": "Field",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Comum",
    "desc": "Todos os monstros Inseto, Besta, Planta e Besta-Guerreira no campo ganham 200 de ATK/DEF."
  },
  {
    "id": 22702055,
    "fmId": 334,
    "set": "FM1",
    "num": 174,
    "name": "Umi",
    "nameEn": "Umi",
    "type": "Spell Card",
    "race": "Field",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Comum",
    "desc": "Todos os monstros Peixe, Serpente Marinha, Trovão e Aqua no campo ganham 200 de ATK/DEF e, além disso, todos os monstros Máquina e Piro no campo perdem 200 de ATK/DEF."
  },
  {
    "id": 41356845,
    "fmId": 685,
    "set": "FM1",
    "num": 344,
    "name": "Buraco Armadilha Ácido",
    "nameEn": "Acid Trap Hole",
    "type": "Trap Card",
    "race": "Normal",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Secreta Rara",
    "desc": "Escolha 1 monstro em Posição de Defesa com a face para baixo no campo; vire-o com a face para cima e, depois, destrua-o se sua DEF for 2000 ou menos, ou coloque-o com a face para baixo se sua DEF for mais de 2000."
  },
  {
    "id": 18807109,
    "fmId": 349,
    "set": "FM1",
    "num": 181,
    "name": "Círculo da Profecia",
    "nameEn": "Spellbinding Circle",
    "type": "Trap Card",
    "race": "Continuous",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Ultra Rara",
    "desc": "Ative este card ao escolher 1 monstro que seu oponente controla; ele não pode atacar ou mudar sua posição de batalha. Quando esse monstro for destruído, destrua este card."
  },
  {
    "id": 29267084,
    "fmId": 669,
    "set": "FM1",
    "num": 339,
    "name": "Feitiço Sombra",
    "nameEn": "Shadow Spell",
    "type": "Trap Card",
    "race": "Continuous",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Ultra Rara",
    "desc": "Ative este card ao escolher 1 monstro com a face para cima que seu oponente controla; ele perde 700 de ATK e, além disso, ele não pode atacar ou mudar sua posição de batalha. Quando ele deixar o campo, destrua este card."
  },
  {
    "id": 37390589,
    "fmId": 651,
    "set": "FM1",
    "num": 334,
    "name": "Kunai com Corrente",
    "nameEn": "Kunai with Chain",
    "type": "Trap Card",
    "race": "Normal",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Rara",
    "desc": "Ative 1 ou os dois efeitos abaixo (simultaneamente).\n●Quando um monstro do oponente declarar um ataque: escolha o monstro atacante; mude o alvo para a Posição de Defesa.\n●Escolha 1 monstro com a face para cima que você controla; equipe este card no alvo. Ele ganha 500 de ATK."
  }
];

const CHARACTER_DECKS = [
  {
    "id": "yugi_muto",
    "character": "Starter Deck: Yugi (SDY 2002)",
    "title": "Mago Negro, Gaia, Yami & Relíquias (15 Cartas)",
    "rewardPacks": 3,
    "cards": [
      {
        "id": 46986414,
        "name": "Mago Negro"
      },
      {
        "id": 6368038,
        "name": "Gaia, o Cavaleiro Impetuoso"
      },
      {
        "id": 28279543,
        "name": "Maldição do Dragão"
      },
      {
        "id": 91152256,
        "name": "Guardião Celta"
      },
      {
        "id": 15025844,
        "name": "Elfa Mística"
      },
      {
        "id": 13039848,
        "name": "Soldado de Pedra Gigante"
      },
      {
        "id": 54652250,
        "name": "Inseto Devorador de Homens"
      },
      {
        "id": 53129443,
        "name": "Buraco Negro"
      },
      {
        "id": 59197169,
        "name": "Yami"
      },
      {
        "id": 91595718,
        "name": "Livro das Artes Secretas"
      },
      {
        "id": 47852924,
        "name": "Alma do Puro"
      },
      {
        "id": 84257640,
        "name": "Dian Keto, Mestre da Cura"
      },
      {
        "id": 18807109,
        "name": "Círculo da Profecia"
      },
      {
        "id": 37390589,
        "name": "Kunai com Corrente"
      },
      {
        "id": 41356845,
        "name": "Buraco Armadilha Ácido"
      }
    ]
  },
  {
    "id": "joey_wheeler",
    "character": "Starter Deck: Kaiba (SDK 2002)",
    "title": "Dragão Branco, La Jinn & Poder Dracônico (15 Cartas)",
    "rewardPacks": 3,
    "cards": [
      {
        "id": 89631139,
        "name": "Dragão Branco de Olhos Azuis"
      },
      {
        "id": 97590747,
        "name": "La Jinn, o Gênio Místico da Lâmpada"
      },
      {
        "id": 30113682,
        "name": "O Juiz"
      },
      {
        "id": 39111158,
        "name": "Dragão de Três Chifres"
      },
      {
        "id": 6740720,
        "name": "Seiyaryu"
      },
      {
        "id": 50913601,
        "name": "Montanha"
      },
      {
        "id": 1435851,
        "name": "Tesouro do Dragão"
      },
      {
        "id": 86318356,
        "name": "Sogen"
      },
      {
        "id": 65169794,
        "name": "Pendente Negro"
      },
      {
        "id": 29267084,
        "name": "Feitiço Sombra"
      },
      {
        "id": 77754944,
        "name": "Ruína Generalizada"
      },
      {
        "id": 85639257,
        "name": "Aqua Madoor"
      },
      {
        "id": 23771716,
        "name": "Peixe de 7 Cores"
      },
      {
        "id": 69140098,
        "name": "Elfos Gêmeos"
      },
      {
        "id": 7359741,
        "name": "Caçador Mecânico"
      }
    ]
  },
  {
    "id": "yami_bakura",
    "character": "Baralho de Yami Bakura",
    "title": "Demônios, Zumbis & Trevas (15 Cartas)",
    "rewardPacks": 2,
    "cards": [
      {
        "id": 46986414,
        "name": "Mago Negro"
      },
      {
        "id": 89631139,
        "name": "Dragão Branco de Olhos Azuis"
      },
      {
        "id": 6368038,
        "name": "Gaia, o Cavaleiro Impetuoso"
      },
      {
        "id": 39111158,
        "name": "Dragão de Três Chifres"
      },
      {
        "id": 6740720,
        "name": "Seiyaryu"
      },
      {
        "id": 27054370,
        "name": "Pegasus Asas de Fogo"
      },
      {
        "id": 87322377,
        "name": "Aranha Lançadora"
      },
      {
        "id": 30113682,
        "name": "O Juiz"
      },
      {
        "id": 48649353,
        "name": "Ushi Oni"
      },
      {
        "id": 59197169,
        "name": "Yami"
      },
      {
        "id": 89832901,
        "name": "B. Dragon Jungle King"
      },
      {
        "id": 65169794,
        "name": "Pendente Negro"
      },
      {
        "id": 29267084,
        "name": "Feitiço Sombra"
      },
      {
        "id": 53129443,
        "name": "Buraco Negro"
      },
      {
        "id": 41356845,
        "name": "Buraco Armadilha Ácido"
      }
    ]
  },
  {
    "id": "mako_tsunami",
    "character": "Baralho de Mako / Isis",
    "title": "Mares Profundos & Leviatãs (15 Cartas)",
    "rewardPacks": 2,
    "cards": [
      {
        "id": 89631139,
        "name": "Dragão Branco de Olhos Azuis"
      },
      {
        "id": 46986414,
        "name": "Mago Negro"
      },
      {
        "id": 39111158,
        "name": "Dragão de Três Chifres"
      },
      {
        "id": 6368038,
        "name": "Gaia, o Cavaleiro Impetuoso"
      },
      {
        "id": 6740720,
        "name": "Seiyaryu"
      },
      {
        "id": 27054370,
        "name": "Pegasus Asas de Fogo"
      },
      {
        "id": 87322377,
        "name": "Aranha Lançadora"
      },
      {
        "id": 23771716,
        "name": "Peixe de 7 Cores"
      },
      {
        "id": 30113682,
        "name": "O Juiz"
      },
      {
        "id": 93920745,
        "name": "Soldado Pinguim"
      },
      {
        "id": 22702055,
        "name": "Umi"
      },
      {
        "id": 2370081,
        "name": "Concha de Aço"
      },
      {
        "id": 72302403,
        "name": "Espadas da Luz Reveladora"
      },
      {
        "id": 41356845,
        "name": "Buraco Armadilha Ácido"
      },
      {
        "id": 18807109,
        "name": "Círculo da Profecia"
      }
    ]
  },
  {
    "id": "paradox_bros",
    "character": "Irmãos Paradoxo (Labirinto)",
    "title": "Guardião do Portão & Paredes do Labirinto (15 Cartas)",
    "rewardPacks": 2,
    "cards": [
      {
        "id": 46986414,
        "name": "Mago Negro"
      },
      {
        "id": 89631139,
        "name": "Dragão Branco de Olhos Azuis"
      },
      {
        "id": 39111158,
        "name": "Dragão de Três Chifres"
      },
      {
        "id": 6740720,
        "name": "Seiyaryu"
      },
      {
        "id": 27054370,
        "name": "Pegasus Asas de Fogo"
      },
      {
        "id": 67284908,
        "name": "Paredes do Labirinto"
      },
      {
        "id": 87322377,
        "name": "Aranha Lançadora"
      },
      {
        "id": 30113682,
        "name": "O Juiz"
      },
      {
        "id": 48649353,
        "name": "Ushi Oni"
      },
      {
        "id": 6368038,
        "name": "Gaia, o Cavaleiro Impetuoso"
      },
      {
        "id": 59197169,
        "name": "Yami"
      },
      {
        "id": 89832901,
        "name": "B. Dragon Jungle King"
      },
      {
        "id": 29267084,
        "name": "Feitiço Sombra"
      },
      {
        "id": 41356845,
        "name": "Buraco Armadilha Ácido"
      },
      {
        "id": 77622396,
        "name": "Armadilha de Inversão"
      }
    ]
  },
  {
    "id": "high_mage_kepura",
    "character": "Grão-Mago Kepura",
    "title": "Arcanos Proibidos & Rainha Cosmos (15 Cartas)",
    "rewardPacks": 3,
    "cards": [
      {
        "id": 89631139,
        "name": "Dragão Branco de Olhos Azuis"
      },
      {
        "id": 39111158,
        "name": "Dragão de Três Chifres"
      },
      {
        "id": 6368038,
        "name": "Gaia, o Cavaleiro Impetuoso"
      },
      {
        "id": 46986414,
        "name": "Mago Negro"
      },
      {
        "id": 69140098,
        "name": "Elfos Gêmeos"
      },
      {
        "id": 6740720,
        "name": "Seiyaryu"
      },
      {
        "id": 27054370,
        "name": "Pegasus Asas de Fogo"
      },
      {
        "id": 78010363,
        "name": "Bruxa da Floresta Negra"
      },
      {
        "id": 87322377,
        "name": "Aranha Lançadora"
      },
      {
        "id": 30113682,
        "name": "O Juiz"
      },
      {
        "id": 59197169,
        "name": "Yami"
      },
      {
        "id": 91595718,
        "name": "Livro das Artes Secretas"
      },
      {
        "id": 65169794,
        "name": "Pendente Negro"
      },
      {
        "id": 53129443,
        "name": "Buraco Negro"
      },
      {
        "id": 29267084,
        "name": "Feitiço Sombra"
      }
    ]
  },
  {
    "id": "black_luster_knight",
    "character": "Cavaleiros do Lustro Negro",
    "title": "Espada, Honra & Ritual Ancestral (15 Cartas)",
    "rewardPacks": 3,
    "cards": [
      {
        "id": 46986414,
        "name": "Mago Negro"
      },
      {
        "id": 89631139,
        "name": "Dragão Branco de Olhos Azuis"
      },
      {
        "id": 39111158,
        "name": "Dragão de Três Chifres"
      },
      {
        "id": 6368038,
        "name": "Gaia, o Cavaleiro Impetuoso"
      },
      {
        "id": 30113682,
        "name": "O Juiz"
      },
      {
        "id": 6740720,
        "name": "Seiyaryu"
      },
      {
        "id": 27054370,
        "name": "Pegasus Asas de Fogo"
      },
      {
        "id": 87322377,
        "name": "Aranha Lançadora"
      },
      {
        "id": 48649353,
        "name": "Ushi Oni"
      },
      {
        "id": 89832901,
        "name": "B. Dragon Jungle King"
      },
      {
        "id": 86318356,
        "name": "Sogen"
      },
      {
        "id": 61854111,
        "name": "Espada Lendária"
      },
      {
        "id": 62762898,
        "name": "Dragão Papagaio"
      },
      {
        "id": 37390589,
        "name": "Kunai com Corrente"
      },
      {
        "id": 41356845,
        "name": "Buraco Armadilha Ácido"
      }
    ]
  },
  {
    "id": "exodia_pharaoh",
    "character": "Selo Proibido do Faraó",
    "title": "As 5 Partes de Exodia & Guardiões (15 Cartas)",
    "rewardPacks": 3,
    "cards": [
      {
        "id": 89631139,
        "name": "Dragão Branco de Olhos Azuis"
      },
      {
        "id": 39111158,
        "name": "Dragão de Três Chifres"
      },
      {
        "id": 6740720,
        "name": "Seiyaryu"
      },
      {
        "id": 27054370,
        "name": "Pegasus Asas de Fogo"
      },
      {
        "id": 87322377,
        "name": "Aranha Lançadora"
      },
      {
        "id": 46986414,
        "name": "Mago Negro"
      },
      {
        "id": 30113682,
        "name": "O Juiz"
      },
      {
        "id": 6368038,
        "name": "Gaia, o Cavaleiro Impetuoso"
      },
      {
        "id": 48649353,
        "name": "Ushi Oni"
      },
      {
        "id": 89832901,
        "name": "B. Dragon Jungle King"
      },
      {
        "id": 78010363,
        "name": "Bruxa da Floresta Negra"
      },
      {
        "id": 62762898,
        "name": "Dragão Papagaio"
      },
      {
        "id": 72302403,
        "name": "Espadas da Luz Reveladora"
      },
      {
        "id": 53129443,
        "name": "Buraco Negro"
      },
      {
        "id": 18807109,
        "name": "Círculo da Profecia"
      }
    ]
  }
];

const PRESTIGE_MILESTONES = [
  { id: 'race_spellcaster',  icon: '🧙', label: 'Mestre dos Magos',        unit: 'Magos únicos',                 tiers: [4, 9, 15, 22] },
  { id: 'race_warrior',      icon: '⚔️', label: 'Senhor dos Guerreiros',   unit: 'Guerreiros únicos',            tiers: [4, 10, 18, 26] },
  { id: 'race_dragon',       icon: '🐉', label: 'Domador de Dragões',      unit: 'Dragões únicos',               tiers: [2, 4, 7, 10] },
  { id: 'race_fiend',        icon: '😈', label: 'Pacto dos Demônios',      unit: 'Demônios únicos',              tiers: [3, 7, 12, 16] },
  { id: 'race_beast',        icon: '🦁', label: 'Senhor das Bestas',       unit: 'Bestas / Aladas únicas',       tiers: [3, 7, 12, 17] },
  { id: 'race_machine',      icon: '⚙️', label: 'Engenheiro de Máquinas',  unit: 'Máquinas únicas',              tiers: [2, 5, 8, 11] },
  { id: 'race_insect_plant', icon: '🌿', label: 'Guardião da Floresta',    unit: 'Insetos / Plantas únicos',     tiers: [3, 8, 14, 19] },
  { id: 'race_aqua_fish',    icon: '🌊', label: 'Guardião dos Mares',      unit: 'Aqua / Peixes únicos',         tiers: [4, 10, 16, 22] },
  { id: 'race_zombie_rock',  icon: '🪨', label: 'Faraó das Criptas',       unit: 'Zumbis / Rochas únicos',       tiers: [3, 6, 10, 14] },
  { id: 'type_spell',        icon: '🪄', label: 'Arquimago das Magias',    unit: 'Magias únicas',                tiers: [5, 12, 20, 28] },
  { id: 'type_trap',         icon: '🪤', label: 'Mestre das Armadilhas',   unit: 'Armadilhas únicas',            tiers: [2, 4, 6, 8] },
  { id: 'special_fg',        icon: '👑', label: 'Relíquias do Milênio',    unit: 'Holo / Foil / Gold únicos',    tiers: [2, 5, 10, 16] }
];

const TROPHY_TIER_META = [
  { key: 'locked',   label: 'Bloqueado', xp: 0,   gold: 0,    dust: 0,   packs: 0 },
  { key: 'bronze',   label: 'Bronze',    xp: 50,  gold: 150,  dust: 25,  packs: 0 },
  { key: 'silver',   label: 'Prata',     xp: 120, gold: 300,  dust: 60,  packs: 0 },
  { key: 'gold',     label: 'Ouro',      xp: 250, gold: 500,  dust: 140, packs: 0 },
  { key: 'platinum', label: 'Platina',   xp: 500, gold: 1000, dust: 300, packs: 1 }
];

const TROPHY_DEFINITIONS = [
  // Duelos
  { id: 'duels_played',   cat: 'Duelos',   icon: 'assets/icons/arena.png',                         name: 'Veterano da Arena',     descTpl: 'Dispute {n} duelos em qualquer modo',       tiers: [10, 50, 100, 300] },
  { id: 'duels_won',      cat: 'Duelos',   icon: 'assets/icons/trophy.png',                        name: 'Cem Vitórias',          descTpl: 'Vença {n} duelos no total',                 tiers: [10, 50, 100, 250] },
  { id: 'pvp_won',        cat: 'Duelos',   icon: 'assets/icons/deck.png',                          name: 'Gladiador PvP',         descTpl: 'Vença {n} duelos na Arena PvP',             tiers: [5, 25, 50, 100] },
  { id: 'tournament_won', cat: 'Duelos',   icon: 'assets/icons/trophy.png',                        name: 'Campeão do Torneio',    descTpl: 'Vença {n} duelos no Torneio',               tiers: [5, 20, 50, 100] },
  { id: 'quiz_correct',   cat: 'Duelos',   icon: 'assets/icons/star.png',                          name: 'Oráculo do Quiz',       descTpl: 'Acerte {n} perguntas no Quiz',              tiers: [10, 40, 100, 250] },
  { id: 'training_won',   cat: 'Duelos',   icon: 'assets/icons/arena.png',                         name: 'Habitué do Café',       descTpl: 'Vença {n} duelos no Café dos Duelistas',    tiers: [5, 20, 50, 100] },
  // Boosters & Economia
  { id: 'packs_opened',   cat: 'Boosters', icon: 'assets/icons/pack.png',                          name: 'Caçador de Boosters',   descTpl: 'Abra {n} boosters na Loja de Cartas',       tiers: [15, 50, 100, 300] },
  { id: 'special_cards',  cat: 'Boosters', icon: 'assets/icons/star.png',                          name: 'Brilho do Milênio',     descTpl: 'Tire {n} cartas especiais (Holo/Foil/Gold)',tiers: [5, 20, 50, 100] },
  { id: 'fusions_done',   cat: 'Boosters', icon: 'assets/icons/shop.png',                          name: 'Alquimista das Cartas', descTpl: 'Realize {n} fusões na Loja de Cartas',      tiers: [5, 20, 50, 100] },
  // Cartas Tiradas por Tipo
  { id: 'pull_fiend',       cat: 'Tiradas', icon: 'assets/icons/types-nobg/type_fiend.png',       name: 'Invocador Abissal',     descTpl: 'Tire {n} cartas do tipo Demônio',           tiers: [15, 50, 100, 250] },
  { id: 'pull_spellcaster', cat: 'Tiradas', icon: 'assets/icons/types-nobg/type_spellcaster.png', name: 'Arcanista das Cartas',  descTpl: 'Tire {n} cartas do tipo Mago',              tiers: [15, 50, 100, 250] },
  { id: 'pull_warrior',     cat: 'Tiradas', icon: 'assets/icons/types-nobg/type_warrior.png',     name: 'Forjador de Lâminas',   descTpl: 'Tire {n} cartas do tipo Guerreiro',         tiers: [15, 50, 100, 250] },
  { id: 'pull_dragon',      cat: 'Tiradas', icon: 'assets/icons/types-nobg/type_dragon.png',      name: 'Guardião dos Dragões',  descTpl: 'Tire {n} cartas do tipo Dragão',            tiers: [10, 30, 75, 150] },
  { id: 'pull_spelltrap',   cat: 'Tiradas', icon: 'assets/icons/star.png',                        name: 'Grimório Arcano',       descTpl: 'Tire {n} cartas de Magia ou Armadilha',     tiers: [20, 60, 120, 300] },
  // Cartas Usadas em Duelo
  { id: 'use_spellcaster',  cat: 'Em Duelo', icon: 'assets/icons/types-nobg/type_spellcaster.png', name: 'Mestre dos Magos',     descTpl: 'Use {n} cartas do tipo Mago em duelos',     tiers: [10, 25, 50, 150] },
  { id: 'use_dragon',       cat: 'Em Duelo', icon: 'assets/icons/types-nobg/type_dragon.png',      name: 'Senhor dos Dragões',   descTpl: 'Use {n} cartas do tipo Dragão em duelos',   tiers: [10, 25, 50, 150] },
  { id: 'use_fiend',        cat: 'Em Duelo', icon: 'assets/icons/types-nobg/type_fiend.png',       name: 'Pacto das Sombras',    descTpl: 'Use {n} cartas do tipo Demônio em duelos',  tiers: [10, 25, 50, 150] },
  { id: 'use_warrior',      cat: 'Em Duelo', icon: 'assets/icons/types-nobg/type_warrior.png',     name: 'Comandante de Guerra', descTpl: 'Use {n} cartas do tipo Guerreiro em duelos',tiers: [10, 25, 50, 150] },
  // Coleção
  { id: 'unique_cards',     cat: 'Coleção', icon: 'assets/icons/collection.png',                   name: 'Curador do Museu',     descTpl: 'Descubra {n} cartas únicas na Coleção',     tiers: [50, 150, 300, 450] },
  { id: 'decks_sealed',     cat: 'Coleção', icon: 'assets/icons/deck.png',                         name: 'Mestre dos Baralhos',  descTpl: 'Sele {n} baralhos de personagens',          tiers: [1, 3, 5, 8] }
];

const MAIN_MISSIONS_DEF = [
  { id: 'm_pack1',      title: 'Abrir 1 booster',                  target: 1,   gold: 150,  dust: 0,   xp: 30,  packs: 0 },
  { id: 'm_win1',       title: 'Vencer 1 duelo',                   target: 1,   gold: 200,  dust: 30,  xp: 40,  packs: 0 },
  { id: 'm_deck30',     title: 'Montar 1 deck custom (30 cartas)', target: 1,   gold: 250,  dust: 40,  xp: 50,  packs: 0 },
  { id: 'm_quiz5',      title: 'Acertar 5 perguntas no Quiz',      target: 5,   gold: 200,  dust: 40,  xp: 40,  packs: 0 },
  { id: 'm_fusion1',    title: 'Realizar 1 fusão',                 target: 1,   gold: 250,  dust: 60,  xp: 50,  packs: 0 },
  { id: 'm_rank_gold',  title: 'Alcançar ranque Ouro',             target: 1,   gold: 400,  dust: 100, xp: 80,  packs: 1 },
  { id: 'm_cards100',   title: 'Descobrir 100 cartas únicas',      target: 100, gold: 500,  dust: 100, xp: 100, packs: 1 },
  { id: 'm_rank_champ', title: 'Alcançar ranque Campeão',          target: 1,   gold: 700,  dust: 150, xp: 120, packs: 1 },
  { id: 'm_relic1',     title: 'Conquistar 1 Relíquia do Milênio', target: 1,   gold: 500,  dust: 120, xp: 100, packs: 0 },
  { id: 'm_seal1',      title: 'Selar 1 Baralho de Personagem',    target: 1,   gold: 600,  dust: 150, xp: 120, packs: 0 },
  { id: 'm_tour_norm',  title: 'Concluir o Torneio (Normal)',      target: 11,  gold: 1000, dust: 250, xp: 200, packs: 2 },
  { id: 'm_rank_leg',   title: 'Alcançar ranque Lenda',            target: 1,   gold: 1500, dust: 350, xp: 300, packs: 2 }
];

const DAILY_MISSIONS_DEF = [
  { id: 'd_pack1', title: 'Abrir 1 booster',                   metric: 'packsOpened', target: 1, gold: 100, dust: 0,  xp: 20, packs: 0 },
  { id: 'd_win1',  title: 'Vencer 1 duelo',                    metric: 'duelsWon',    target: 1, gold: 150, dust: 25, xp: 25, packs: 0 },
  { id: 'd_win3',  title: 'Vencer 3 duelos',                   metric: 'duelsWon',    target: 3, gold: 250, dust: 45, xp: 40, packs: 0 },
  { id: 'd_quiz3', title: 'Acertar 3 perguntas no Quiz',       metric: 'quizCorrect', target: 3, gold: 150, dust: 35, xp: 25, packs: 0 },
  { id: 'd_shop1', title: 'Fazer 1 fusão ou vender repetidas', metric: 'shopAction',  target: 1, gold: 150, dust: 30, xp: 25, packs: 0 }
];

const WEEKLY_MISSIONS_DEF = [
  { id: 'w_days5',   title: 'Entrar em 5 dias da semana',   metric: 'daysActive',  target: 5,  gold: 500, dust: 120, xp: 100, packs: 0 },
  { id: 'w_daily20', title: 'Concluir 20 missões diárias',  metric: 'dailyDone',   target: 20, gold: 600, dust: 150, xp: 120, packs: 0 },
  { id: 'w_pack25',  title: 'Abrir 25 boosters na semana',  metric: 'packsOpened', target: 25, gold: 600, dust: 140, xp: 100, packs: 0 },
  { id: 'w_quiz35',  title: 'Acertar 35 perguntas no Quiz', metric: 'quizCorrect', target: 35, gold: 550, dust: 150, xp: 100, packs: 0 },
  { id: 'w_win30',   title: 'Vencer 30 duelos na semana',   metric: 'duelsWon',    target: 30, gold: 800, dust: 200, xp: 140, packs: 0 }
];

const MISSION_BONUS_DEF = {
  daily:  { required: 5, gold: 0, dust: 80,  xp: 60,  packs: 1, title: 'Bônus Diário (5/5)' },
  weekly: { required: 5, gold: 0, dust: 300, xp: 250, packs: 2, title: 'Bônus Semanal (5/5)' }
};

const TOURNAMENT_DIFFICULTIES = {
  normal: { key: 'normal', title: 'Normal',   sub: 'Deck Campeão · 1x',   requiredRankIdx: 5, lp: 8000, rewardMult: 1.0, dpMul: 1.0,  topPoolRatio: 0.24, minFrontAtk: 1550, aceCopies: 2, highCount: 5, spellCount: 9, stapleQuota: 4, allowPowerSpells: true, replayGoldCap: 320, replayDustCap: 35, championBonus: { packs: 1, dust: 200, xp: 150 }, dailyClearBonus: { packs: 1, xp: 80 } },
  hard:   { key: 'hard',   title: 'Avançado', sub: 'Deck Elite · 1.4x',   requiredRankIdx: 6, lp: 8000, rewardMult: 1.4, dpMul: 1.25, topPoolRatio: 0.16, minFrontAtk: 1680, aceCopies: 2, highCount: 6, spellCount: 9, stapleQuota: 6, allowPowerSpells: true, replayGoldCap: 440, replayDustCap: 45, championBonus: { packs: 2, dust: 350, xp: 250 }, dailyClearBonus: { packs: 1, xp: 110 } },
  legend: { key: 'legend', title: 'Difícil',  sub: 'Deck Supremo · 1.8x', requiredRankIdx: 7, lp: 8000, rewardMult: 1.8, dpMul: 1.5,  topPoolRatio: 0.10, minFrontAtk: 1780, aceCopies: 2, highCount: 6, spellCount: 9, stapleQuota: 8, allowPowerSpells: true, replayGoldCap: 560, replayDustCap: 55, championBonus: { packs: 3, dust: 500, xp: 400 }, dailyClearBonus: { packs: 1, xp: 150 } }
};
const TOURNAMENT_REPLAY_REWARD_MULT = 0.35;
const TOURNAMENT_REPLAY_DROP_CHANCE = 0.25;

const CAMPAIGN_BOSSES = [
  {
    id: 0, round: 'Fase 1 · Eliminatórias', name: 'Joey Wheeler', title: 'Duelista da Cidade',
    themeLabel: '⚔️ Guerreiros & Dragão Negro', races: ['Warrior', 'Beast-Warrior', 'Dragon'],
    reward: 250, dustReward: 25, lp: 8000, maxDeckPower: 5500, portrait: 'assets/bosses/tour_joey.png',
    aceIds: [74677422, 6368038, 30113682],
    lines: [
      'E aí! Nada melhor do que abrir o Torneio Mundial enfrentando um amigo de verdade.',
      'Não vou pegar leve — segura a força dos meus Guerreiros e do Dragão Negro!'
    ]
  },
  {
    id: 1, round: 'Fase 1 · Eliminatórias', name: 'Rex Raptor', title: 'Rei dos Dinossauros',
    themeLabel: '🦕 Dinossauros & Dragões Selvagens', races: ['Dinosaur', 'Reptile', 'Dragon'],
    reward: 325, dustReward: 30, lp: 8000, maxDeckPower: 5650, portrait: 'assets/bosses/tour_rex.png',
    aceIds: [66516792, 75390004, 13069066],
    lines: [
      'Hahaha! Achou mesmo que ia passar das eliminatórias sem enfrentar meus Dinossauros?',
      'Prepara o seu deck — vou esmagar seus monstros em dois turnos!'
    ]
  },
  {
    id: 2, round: 'Fase 1 · Eliminatórias', name: 'Weevil Underwood', title: 'Campeão dos Insetos',
    themeLabel: '🐛 Insetos', races: ['Insect'],
    reward: 400, dustReward: 35, lp: 8000, maxDeckPower: 5800, portrait: 'assets/bosses/tour_weevil.png',
    aceIds: [14141448, 94773007, 54652250],
    lines: [
      'Hehehe... Meu enxame de Insetos já cercou o campo inteiro antes mesmo de você comprar a primeira carta.',
      'Vamos ver quanto tempo você aguenta antes de cair na minha armadilha!'
    ]
  },
  {
    id: 3, round: 'Fase 1 · Eliminatórias', name: 'Mai Valentine', title: 'Dama das Harpias',
    themeLabel: '🪶 Harpias & Fadas', races: ['Winged Beast', 'Fairy'],
    reward: 500, dustReward: 40, lp: 8000, maxDeckPower: 5950, portrait: 'assets/bosses/tour_mai.png',
    aceIds: [52040216, 12206212, 27054370],
    lines: [
      'Espero que você saiba jogar de verdade — minhas Harpias não têm paciência com amadores.',
      'Mostre o que tem, duelista!'
    ]
  },
  {
    id: 4, round: 'Fase 2 · Quartas de Final', name: 'Bandit Keith', title: 'Campeão Intercontinental',
    themeLabel: '⚙️ Máquinas', races: ['Machine'],
    reward: 625, dustReward: 50, lp: 8000, maxDeckPower: 6200, portrait: 'assets/bosses/tour_keith.png',
    aceIds: [50705071, 87322377, 7359741],
    lines: [
      'Acha que sorte vence aço puro? Minhas Máquinas foram feitas pra destruir qualquer estratégia.',
      'Pode vir — o prêmio desse torneio já tem dono!'
    ]
  },
  {
    id: 5, round: 'Fase 2 · Quartas de Final', name: 'Shadi', title: 'Guardião das Relíquias',
    themeLabel: '🔮 Magos & Guardiões', races: ['Spellcaster', 'Rock'],
    reward: 750, dustReward: 60, lp: 8000, maxDeckPower: 6400, portrait: 'assets/bosses/tour_shadi.png',
    aceIds: [62340868, 47986555, 69140098],
    lines: [
      'As Relíquias do Milênio testam apenas aqueles de coração firme e mente serena.',
      'Mostre-me a verdade do seu baralho neste duelo!'
    ]
  },
  {
    id: 6, round: 'Fase 2 · Quartas de Final', name: 'Yami Bakura', title: 'Portador do Anel',
    themeLabel: '😈 Demônios & Zumbis', races: ['Fiend', 'Zombie'],
    reward: 900, dustReward: 65, lp: 8000, maxDeckPower: 6600, portrait: 'assets/bosses/tour_bakura.png',
    aceIds: [70781052, 48649353, 29155212],
    lines: [
      'Que fascinante... Sinto o poder das Relíquias pulsando perto de você.',
      'Se perder aqui, sua alma e suas cartas pertencem às Sombras!'
    ]
  },
  {
    id: 7, round: 'Fase 3 · Semifinal & Final', name: 'Isis', title: 'Guardiã do Destino',
    themeLabel: '🌊 Água & Fadas', races: ['Aqua', 'Fairy', 'Fish'],
    reward: 1100, dustReward: 75, lp: 8000, maxDeckPower: 6850, portrait: 'assets/bosses/tour_isis.png',
    aceIds: [98434877, 31122090, 23771716],
    lines: [
      'O Colar do Milênio já me revelou o fluxo desta partida... Mas um verdadeiro duelista pode desafiar o destino.',
      'Aceite o meu desafio!'
    ]
  },
  {
    id: 8, round: 'Fase 3 · Semifinal & Final', name: 'Maximillion Pegasus', title: 'Criador do Duelo de Monstros',
    themeLabel: '✨ Ilusões, Fadas & Magos', races: ['Spellcaster', 'Fairy', 'Fiend'],
    reward: 1300, dustReward: 90, lp: 8000, maxDeckPower: 7100, portrait: 'assets/bosses/tour_pegasus.png',
    aceIds: [38999506, 46986414, 33508719],
    lines: [
      'Ah, meu caro duelista... O Olho do Milênio já enxergou cada segredo escondido na sua mão.',
      'Vamos tornar este espetáculo inesquecível!'
    ]
  },
  {
    id: 9, round: 'Fase 3 · Semifinal & Final', name: 'Seto Kaiba', title: 'Presidente da KaibaCorp',
    themeLabel: '🐉 Dragões (Olhos Azuis) & Arsenal Kaiba', races: ['Dragon', 'Fiend', 'Machine'],
    reward: 1600, dustReward: 110, lp: 8000, maxDeckPower: 7400, portrait: 'assets/bosses/tour_kaiba.png',
    aceIds: [89631139, 39111158, 6740720],
    lines: [
      'Chegou até aqui? Impressionante... mas contra a fúria dos meus Dragões, coragem não basta.',
      'Duelo! Mostre se é digno de encarar o Dragão Branco de Olhos Azuis!'
    ]
  },
  {
    id: 10, round: 'Fase 3 · Semifinal & Final', name: 'Yami Yugi', title: 'Rei dos Jogos',
    themeLabel: '👑 Magos & Guerreiros do Faraó', races: ['Spellcaster', 'Warrior', 'Fiend'],
    reward: 2500, dustReward: 150, lp: 8000, maxDeckPower: 7800, portrait: 'assets/bosses/tour_yugi.png',
    aceIds: [46986414, 70781052, 76232340],
    lines: [
      'A grande final do Torneio Mundial! Sinto a confiança que você deposita no coração das cartas.',
      'É hora do duelo! Vamos decidir quem é o verdadeiro Campeão!'
    ]
  }
];

// Decks fixos de 30 cartas 100% FM1 para cada um dos 16 chefes
const CAMPAIGN_BOSS_DECKS = {
  "0": [
    86318356,
    61854111,
    61854111,
    47852924,
    73134082,
    15083728,
    37390589,
    15083728,
    37390589,
    97612389,
    97612389,
    29616941,
    29616941,
    91152256,
    91152256,
    13039848,
    13039848,
    18180762,
    18180762,
    82065276,
    82065276,
    93900406,
    93900406,
    71068263,
    71068263,
    78010363,
    38982356,
    38982356,
    38942059,
    38942059
  ],
  "1": [
    86318356,
    61854111,
    61854111,
    73134082,
    47852924,
    15083728,
    41356845,
    37390589,
    37390589,
    30113682,
    30113682,
    97612389,
    97612389,
    26378150,
    32452818,
    32452818,
    28003512,
    28003512,
    91152256,
    91152256,
    12829151,
    12829151,
    45121025,
    45121025,
    82065276,
    82065276,
    93900406,
    93900406,
    76184692,
    76184692
  ],
  "2": [
    50913601,
    65169794,
    65169794,
    47852924,
    73134082,
    15083728,
    41356845,
    37390589,
    18807109,
    4179849,
    4179849,
    10538007,
    10538007,
    33878931,
    54652250,
    54652250,
    41762634,
    41762634,
    53606874,
    53606874,
    53829412,
    53829412,
    84990171,
    84990171,
    7225792,
    7225792,
    56283725,
    56283725,
    55210709,
    55210709
  ],
  "3": [
    50913601,
    91595718,
    91595718,
    73134082,
    46918794,
    37390589,
    37390589,
    41356845,
    18807109,
    27054370,
    27054370,
    31122090,
    31122090,
    2971090,
    69140098,
    69140098,
    10202894,
    10202894,
    75582395,
    75582395,
    66602787,
    66602787,
    93221206,
    93221206,
    10189126,
    10189126,
    68401546,
    68401546,
    82085619,
    82085619
  ],
  "4": [
    59197169,
    65169794,
    65169794,
    46918794,
    73134082,
    41356845,
    41356845,
    29267084,
    37390589,
    28563545,
    28563545,
    48649353,
    48649353,
    72299832,
    72299832,
    7359741,
    7359741,
    91996584,
    91996584,
    24611934,
    24611934,
    47060154,
    47060154,
    93889755,
    93889755,
    72520073,
    72520073,
    732302,
    732302,
    74277583
  ],
  "5": [
    59197169,
    91595718,
    91595718,
    47852924,
    72302403,
    18807109,
    18807109,
    41356845,
    37390589,
    46986414,
    46986414,
    28546905,
    28546905,
    68171737,
    68171737,
    66602787,
    66602787,
    93221206,
    93221206,
    10189126,
    10189126,
    68401546,
    68401546,
    82085619,
    82085619,
    18180762,
    18180762,
    97590747,
    97590747,
    23771716
  ],
  "6": [
    59197169,
    65169794,
    65169794,
    46918794,
    53129443,
    29267084,
    29267084,
    41356845,
    37390589,
    28563545,
    28563545,
    46986414,
    46986414,
    48649353,
    48649353,
    97590747,
    97590747,
    71107816,
    71107816,
    91996584,
    91996584,
    24611934,
    24611934,
    66602787,
    66602787,
    47060154,
    47060154,
    93221206,
    93221206,
    10189126
  ],
  "7": [
    22702055,
    2370081,
    2370081,
    77027445,
    72302403,
    41356845,
    18807109,
    37390589,
    77754944,
    23659124,
    23659124,
    46986414,
    46986414,
    6740720,
    23771716,
    23771716,
    58831685,
    58831685,
    93920745,
    93920745,
    29380133,
    29380133,
    81563416,
    81563416,
    53713014,
    53713014,
    2118022,
    2118022,
    72053645,
    72053645
  ],
  "8": [
    50913601,
    1435851,
    1435851,
    53129443,
    46918794,
    41356845,
    18807109,
    29267084,
    77754944,
    6740720,
    6740720,
    28279543,
    28279543,
    46986414,
    46986414,
    69140098,
    69140098,
    16899564,
    16899564,
    66602787,
    66602787,
    93221206,
    93221206,
    7359741,
    7359741,
    97590747,
    97590747,
    23771716,
    23771716,
    58831685
  ],
  "9": [
    86318356,
    61854111,
    65169794,
    46918794,
    72302403,
    41356845,
    41356845,
    37390589,
    18807109,
    6368038,
    6368038,
    30113682,
    30113682,
    68171737,
    68171737,
    5053103,
    5053103,
    16899564,
    16899564,
    32452818,
    32452818,
    69140098,
    69140098,
    7359741,
    7359741,
    97590747,
    97590747,
    23771716,
    23771716,
    58831685
  ],
  "10": [
    22702055,
    2370081,
    77027445,
    53129443,
    84257640,
    41356845,
    29267084,
    18807109,
    77754944,
    46986414,
    46986414,
    28546905,
    28546905,
    6740720,
    6740720,
    85639257,
    85639257,
    58831685,
    58831685,
    69140098,
    69140098,
    23771716,
    23771716,
    29380133,
    29380133,
    81563416,
    81563416,
    53713014,
    53713014,
    2118022
  ],
  "11": [
    59197169,
    91595718,
    65169794,
    53129443,
    46918794,
    41356845,
    29267084,
    18807109,
    77754944,
    46986414,
    46986414,
    6368038,
    6368038,
    30113682,
    30113682,
    69140098,
    69140098,
    97590747,
    97590747,
    71107816,
    71107816,
    91996584,
    91996584,
    24611934,
    24611934,
    16899564,
    16899564,
    7359741,
    7359741,
    23771716
  ],
  "12": [
    50913601,
    1435851,
    65169794,
    53129443,
    72302403,
    41356845,
    37390589,
    29267084,
    77754944,
    39111158,
    39111158,
    6368038,
    6368038,
    6740720,
    6740720,
    97590747,
    97590747,
    71107816,
    71107816,
    91996584,
    91996584,
    24611934,
    24611934,
    16899564,
    16899564,
    69140098,
    69140098,
    7359741,
    7359741,
    23771716
  ],
  "13": [
    59197169,
    65169794,
    65169794,
    98495314,
    53129443,
    72302403,
    41356845,
    29267084,
    37390589,
    77754944,
    46986414,
    46986414,
    6740720,
    6740720,
    89631139,
    89631139,
    69140098,
    69140098,
    7359741,
    7359741,
    97590747,
    97590747,
    23771716,
    23771716,
    54652250,
    54652250,
    71107816,
    71107816,
    40640057,
    13039848
  ],
  "14": [
    50913601,
    1435851,
    65169794,
    98495314,
    53129443,
    72302403,
    41356845,
    29267084,
    37390589,
    77754944,
    89631139,
    89631139,
    39111158,
    39111158,
    46986414,
    46986414,
    69140098,
    69140098,
    97590747,
    97590747,
    71107816,
    71107816,
    91996584,
    91996584,
    54652250,
    54652250,
    7359741,
    23771716,
    23771716,
    40640057
  ],
  "15": [
    50913601,
    65169794,
    65169794,
    98495314,
    53129443,
    72302403,
    41356845,
    29267084,
    37390589,
    37390589,
    77754944,
    89631139,
    89631139,
    46986414,
    46986414,
    39111158,
    39111158,
    69140098,
    69140098,
    97590747,
    97590747,
    71107816,
    71107816,
    91996584,
    91996584,
    54652250,
    54652250,
    23771716,
    23771716,
    40640057
  ]
};

const ARENA_CHALLENGES = [
  {
    id: 'cafe_villager1',
    icon: '☕',
    name: 'Villager 1',
    desc: 'Morador da Vila · Deck Iniciante (Fácil)',
    portrait: 'assets/bosses/cafe_villager1.png',
    maxDeckPower: null,
    requiredAttr: null,
    minAttrCount: 0,
    maxStars: null,
    lp: 8000,
    aiAtkCap: 1300,
    aiDefCap: 1400,
    aiTargetDP: 1950,
    aiCommonOnly: true,
    aiHighQuota: 0,
    aiAllowEffects: false,
    rewardGold: 160,
    rewardPacks: 1
  },
  {
    id: 'cafe_villager2',
    icon: '☕',
    name: 'Villager 2',
    desc: 'Duelista Local · Monstros Comuns',
    portrait: 'assets/bosses/cafe_villager2.png',
    maxDeckPower: null,
    requiredAttr: null,
    minAttrCount: 0,
    maxStars: null,
    lp: 8000,
    aiAtkCap: 1500,
    aiDefCap: 1650,
    aiTargetDP: 2450,
    aiCommonOnly: false,
    aiHighQuota: 1,
    aiAllowEffects: false,
    rewardGold: 190,
    rewardPacks: 1
  },
  {
    id: 'cafe_villager3',
    icon: '☕',
    name: 'Villager 3',
    desc: 'Veterano do Café · Estratégia Equilibrada',
    portrait: 'assets/bosses/cafe_villager3.png',
    maxDeckPower: null,
    requiredAttr: null,
    minAttrCount: 0,
    maxStars: null,
    lp: 8000,
    aiAtkCap: 1600,
    aiDefCap: 1750,
    aiTargetDP: 3050,
    aiCommonOnly: false,
    aiHighQuota: 2,
    aiAllowEffects: true,
    rewardGold: 220,
    rewardPacks: 1
  },
  {
    id: 'cafe_teana',
    icon: '✨',
    name: 'Teana',
    desc: 'Amiga de Infância · Fadas & Magos',
    portrait: 'assets/bosses/cafe_teana.png',
    maxDeckPower: null,
    requiredAttr: null,
    minAttrCount: 0,
    maxStars: null,
    lp: 8000,
    aiAtkCap: 1900,
    aiDefCap: 2100,
    aiTargetDP: 3900,
    aiRaces: ['Fairy', 'Spellcaster'],
    aiHighQuota: 3,
    aiAllowEffects: true,
    rewardGold: 260,
    rewardPacks: 1
  },
  {
    id: 'cafe_jono',
    icon: '⚔️',
    name: 'Joey (Jono)',
    desc: 'Melhor Amigo · Guerreiros & Coragem',
    portrait: 'assets/bosses/cafe_jono.png',
    maxDeckPower: null,
    requiredAttr: null,
    minAttrCount: 0,
    maxStars: null,
    lp: 8000,
    aiAtkCap: 2150,
    aiDefCap: 2300,
    aiTargetDP: 4700,
    aiRaces: ['Warrior', 'Beast-Warrior', 'Dragon'],
    aiHighQuota: 4,
    aiAllowEffects: true,
    rewardGold: 300,
    rewardPacks: 1
  },
  {
    id: 'cafe_simon',
    icon: '🏛️',
    name: 'Simon Muran',
    desc: 'Mestre Ancião · Guardiões Clássicos',
    portrait: 'assets/bosses/cafe_simon.png',
    maxDeckPower: null,
    requiredAttr: null,
    minAttrCount: 0,
    maxStars: null,
    lp: 8000,
    aiAtkCap: 2500,
    aiDefCap: 3000,
    aiTargetDP: 5500,
    aiRaces: ['Spellcaster', 'Rock', 'Fiend', 'Warrior'],
    aiHighQuota: 5,
    aiAllowEffects: true,
    rewardGold: 360,
    rewardPacks: 1
  }
];

const RANKED_TIERS = [
  'BRONZE',
  'PRATA',
  'OURO',
  'DIAMANTE',
  'ESMERALDA',
  'CAMPEÃO',
  'LENDA',
  'MESTRE DOS DUELISTAS'
];
const TOURNAMENT_REQUIRED_RANK_IDX = 5; // CAMPEÃO
const RANKED_DP_CAPS = [2400, 3000, 3700, 4500, 5300, 6100, 7000, null]; // null = sem limite no Mestre dos Duelistas

function getTournamentDifficultyReqRank(diffKey) {
  const cfg = (typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[diffKey])
    ? TOURNAMENT_DIFFICULTIES[diffKey]
    : null;
  return cfg && Number.isFinite(Number(cfg.requiredRankIdx)) ? Number(cfg.requiredRankIdx) : TOURNAMENT_REQUIRED_RANK_IDX;
}
function getTournamentBossReward(boss, diffKey, isFirstClearForDiff) {
  const cfg = (typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[diffKey])
    ? TOURNAMENT_DIFFICULTIES[diffKey]
    : { rewardMult: 1, replayGoldCap: 320, replayDustCap: 35 };
  if (isFirstClearForDiff) {
    const mult = cfg.rewardMult || 1;
    const gold = Math.max(50, Math.round((Number(boss && boss.reward) || 250) * mult));
    const dust = Math.max(8, Math.round((Number(boss && boss.dustReward) || 25) * mult));
    return { gold, dust };
  }
  const stageFrac = Math.max(0, Math.min(1, (Number(boss && boss.id) || 0) / 10));
  const maxG = Number(cfg.replayGoldCap) || 320;
  const minG = Math.round(maxG * 0.28);
  const maxD = Number(cfg.replayDustCap) || 35;
  const minD = Math.round(maxD * 0.28);
  const gold = Math.round(minG + stageFrac * (maxG - minG));
  const dust = Math.round(minD + stageFrac * (maxD - minD));
  return { gold, dust };
}
function canRestartTournamentToday() {
  if (typeof state === 'undefined' || !state) return false;
  return state.tournamentReplayDate !== getTodayStr();
}

function getCurrentSeasonKey() {
  if (typeof window !== 'undefined' && window._serverSeasonKey) {
    return window._serverSeasonKey;
  }
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${d.getFullYear()}-${m}`;
}
function isCurrentSeasonTournamentCleared() {
  if (typeof state === 'undefined' || !state) return false;
  return Boolean(state.tournamentSeasonCleared && state.tournamentSeasonCleared[getCurrentSeasonKey()]);
}
function hasUnlockedCafeTournamentDuelists() {
  if (typeof state === 'undefined' || !state) return false;
  if (state.campaignClearedFinal) return true;
  return Boolean(state.tournamentSeasonCleared && Object.keys(state.tournamentSeasonCleared).length > 0);
}
const FUSION_DUST_COST = {
  'Comum': 50,
  'Rara': 150,
  'Super Rara': 400,
  'Ultra Rara': 1000
};
const DUPLICATE_DUST_GAIN = {
  'Comum': 10,
  'Rara': 25,
  'Super Rara': 60,
  'Ultra Rara': 150,
  'Secreta Rara': 350
};
const SAVE_KEY = 'ygo_tcg_fm_save_v25';
const ENERGY_MAX = 10;
const ENERGY_REGEN_MS = 5 * 60 * 1000;
const FREE_PACK_MAX = 4;
const FREE_PACK_REGEN_MS = 12 * 60 * 60 * 1000;

function getCardArtUrl(cardId) {
  return `assets/cards/${cardId}.jpg`;
}
function getCardFullUrl(cardId) {
  return `assets/cards-full/${cardId}.jpg`;
}

const DUEL_MONSTER_EFFECTS = {
  33396948: 'Reúna as 5 partes do Exodia na mão para vencer instantaneamente!',
  7902349:  'Parte do Exodia: reúna as 5 peças na mão para vitória instantânea!',
  70903634: 'Parte do Exodia: reúna as 5 peças na mão para vitória instantânea!',
  44519536: 'Parte do Exodia: reúna as 5 peças na mão para vitória instantânea!',
  8124921:  'Parte do Exodia: reúna as 5 peças na mão para vitória instantânea!',
  40640057: 'Na mão, descarta-se automaticamente para anular dano letal ou ≥ 1200 LP.',
  71625222: 'Ao invocar, joga a moeda: 50% destrói todos os rivais; 50% se destrói (-500 LP).'
};

function getDuelMonsterEffect(card) {
  if (!card) return '';
  if (DUEL_MONSTER_EFFECTS[card.id]) return DUEL_MONSTER_EFFECTS[card.id];
  const n = String(card.name || '');
  if (n === 'Kuriboh') return DUEL_MONSTER_EFFECTS[40640057];
  return '';
}
