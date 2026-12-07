'use strict';

// Coleções ativas no momento (FM2 preservada intacta no banco para validação futura!)
const ENABLED_SET_CODES = new Set(['FM1']);

const ALL_SETS_META = [
  { code: 'FM1', name: 'Memórias Proibidas 1', year: '1999', coverId: 46986414, packImg: 'assets/packs/FM1.jpg', glow: 'rgba(245, 158, 11, 0.54)' },
  { code: 'FM2', name: 'Memórias Proibidas 2', year: '1999', coverId: 89631139, packImg: 'assets/packs/FM2.jpg', glow: 'rgba(56, 189, 248, 0.54)' }
];

const SETS_META = ALL_SETS_META.filter(s => ENABLED_SET_CODES.has(s.code));

const ICONIC_SPECIAL_IDS = new Set([46986414, 70781052, 33396948, 70903634, 7902349, 8124921, 44519536, 25833572, 5405694, 30208479, 38999506, 69123138, 2504891, 76232340, 25955164, 98434877, 62340868, 71625222, 53129443, 72302403, 41356845]);

// As 3 cartas mais populares de cada coleção recebem variação Gold 24K (#XXXG) — SOMENTE MONSTROS
const GOLD_TOP3_BY_SET = {
  FM1: [46986414, 70781052, 25833572], // Mago Negro, Caveira Invocada, Guardião do Portão
  FM2: [89631139, 74677422, 23995346]        // Reservado para quando FM2 for ativada
};

const RARITY_CONFIG = {
  'Comum':        { price: 60,    sell: 5,   borderClass: 'rarity-border-common', tagColor: '#a8a29e' },
  'Rara':         { price: 450,   sell: 15,  borderClass: 'rarity-border-rare',   tagColor: '#e2e8f0' },
  'Super Rara':   { price: 1500,  sell: 40,  borderClass: 'rarity-border-super',  tagColor: '#38bdf8' },
  'Ultra Rara':   { price: 5000,  sell: 100, borderClass: 'rarity-border-ultra',  tagColor: '#fde047' },
  'Secreta Rara': { price: 15000, sell: 250, borderClass: 'rarity-border-secret', tagColor: '#d8b4fe' }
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
    "rarity": "Super Rara",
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
    "rarity": "Comum",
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
    "rarity": "Rara",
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
    "rarity": "Comum",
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
    "rarity": "Super Rara",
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
    "rarity": "Super Rara",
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
    "rarity": "Super Rara",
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
    "rarity": "Rara",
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
    "rarity": "Comum",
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
    "rarity": "Ultra Rara",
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
    "rarity": "Comum",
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
    "rarity": "Super Rara",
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
    "rarity": "Super Rara",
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
    "id": 78977532,
    "fmId": 683,
    "set": "FM1",
    "num": 343,
    "name": "Armadilha de Urso",
    "nameEn": "Bear Trap",
    "type": "Trap Card",
    "race": "Normal",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Comum",
    "desc": "Quando o oponente invoca ou ataca com um monstro de 1500 ou menos de ATK, destrua-o."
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
    "rarity": "Comum",
    "desc": "Ative 1 ou os dois efeitos abaixo (simultaneamente).\n●Quando um monstro do oponente declarar um ataque: escolha o monstro atacante; mude o alvo para a Posição de Defesa.\n●Escolha 1 monstro com a face para cima que você controla; equipe este card no alvo. Ele ganha 500 de ATK."
  }
];

const CHARACTER_DECKS = [
  {
    "id": "yugi_muto",
    "character": "Baralho do Faraó Yugi",
    "title": "Magos, Guerreiros & Relíquias do Egito (15 Cartas)",
    "rewardPacks": 6,
    "cards": [
      {
        "id": 46986414,
        "name": "Mago Negro"
      },
      {
        "id": 70781052,
        "name": "Caveira Invocada"
      },
      {
        "id": 6368038,
        "name": "Gaia, o Cavaleiro Impetuoso"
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
        "id": 40640057,
        "name": "Kuriboh"
      },
      {
        "id": 41392891,
        "name": "Diabrete Selvagem"
      },
      {
        "id": 31560081,
        "name": "Maga da Fé"
      },
      {
        "id": 59197169,
        "name": "Yami"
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
        "id": 91595718,
        "name": "Livro das Artes Secretas"
      },
      {
        "id": 18807109,
        "name": "Círculo da Profecia"
      },
      {
        "id": 47852924,
        "name": "ALma do Puro"
      }
    ]
  },
  {
    "id": "joey_wheeler",
    "character": "Baralho de Joey Wheeler",
    "title": "Guerreiros, Sorte & Coragem (15 Cartas)",
    "rewardPacks": 5,
    "cards": [
      {
        "id": 45231177,
        "name": "Espadachim das Chamas"
      },
      {
        "id": 71625222,
        "name": "Mago do Tempo"
      },
      {
        "id": 54541900,
        "name": "Guerreiro Karbonala"
      },
      {
        "id": 90844184,
        "name": "Espada Garma"
      },
      {
        "id": 40453765,
        "name": "Guarda de Batalha do Pântano"
      },
      {
        "id": 20394040,
        "name": "Guarda de Batalha da Lava"
      },
      {
        "id": 51828629,
        "name": "Giltia, o Cavaleiro D."
      },
      {
        "id": 50005633,
        "name": "Espadachim Sorrateiro"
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
        "id": 37390589,
        "name": "Kunai com Corrente"
      },
      {
        "id": 41356845,
        "name": "Buraco Armadilha Ácido"
      },
      {
        "id": 78977532,
        "name": "Armadilha de Urso"
      },
      {
        "id": 73134082,
        "name": "Chama Final"
      },
      {
        "id": 46918794,
        "name": "Fogo Medonho"
      }
    ]
  },
  {
    "id": "yami_bakura",
    "character": "Baralho de Yami Bakura",
    "title": "Demônios, Zumbis & Trevas (15 Cartas)",
    "rewardPacks": 6,
    "cards": [
      {
        "id": 69123138,
        "name": "Zera o Mante"
      },
      {
        "id": 70781052,
        "name": "Caveira Invocada"
      },
      {
        "id": 65393205,
        "name": "Chakra"
      },
      {
        "id": 72869010,
        "name": "Caçador de Almas"
      },
      {
        "id": 69455834,
        "name": "Rei de Yamimakai"
      },
      {
        "id": 29155212,
        "name": "Pumpking, O Rei dos Fantasmas"
      },
      {
        "id": 62121,
        "name": "Castelo das Ilusões Sombrias"
      },
      {
        "id": 26202165,
        "name": "Sangan"
      },
      {
        "id": 33508719,
        "name": "Jarro Metamórfico"
      },
      {
        "id": 59197169,
        "name": "Yami"
      },
      {
        "id": 4614116,
        "name": "Energia das Trevas"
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
    "rewardPacks": 5,
    "cards": [
      {
        "id": 98434877,
        "name": "Suijin"
      },
      {
        "id": 91782219,
        "name": "Tartaruga Caranguejo"
      },
      {
        "id": 62337487,
        "name": "Baleia Fortaleza"
      },
      {
        "id": 40173854,
        "name": "Amphibious Bugroth"
      },
      {
        "id": 80727036,
        "name": "Tubarão Negro Devorador de Homens"
      },
      {
        "id": 28593363,
        "name": "Tubarão das Profundezas do Mar"
      },
      {
        "id": 29929832,
        "name": "Besta Marinha"
      },
      {
        "id": 23771716,
        "name": "Peixe de 7 Cores"
      },
      {
        "id": 13429800,
        "name": "O Grande Branco"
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
    "rewardPacks": 7,
    "cards": [
      {
        "id": 25833572,
        "name": "Guardião do Portão"
      },
      {
        "id": 25955164,
        "name": "Sanga do Trovão"
      },
      {
        "id": 98434877,
        "name": "Suijin"
      },
      {
        "id": 62340868,
        "name": "Kazejin"
      },
      {
        "id": 63162310,
        "name": "Parede das Sombras"
      },
      {
        "id": 67284908,
        "name": "Paredes do Labirinto"
      },
      {
        "id": 32012841,
        "name": "Escudo do Milênio"
      },
      {
        "id": 32751480,
        "name": "Areia Mística"
      },
      {
        "id": 47986555,
        "name": "Golem Milênio"
      },
      {
        "id": 56483330,
        "name": "Ritual do Guardião do Portão"
      },
      {
        "id": 59197169,
        "name": "Yami"
      },
      {
        "id": 99597615,
        "name": "Nuzzler Maléfica"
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
    "rewardPacks": 7,
    "cards": [
      {
        "id": 38999506,
        "name": "Rainha Cosmos"
      },
      {
        "id": 30208479,
        "name": "Mago do Caos das Trevas"
      },
      {
        "id": 2504891,
        "name": "Cavaleiro Caveira"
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
        "id": 21417692,
        "name": "Elfa Negra"
      },
      {
        "id": 93013676,
        "name": "Maha Vailo"
      },
      {
        "id": 78010363,
        "name": "Bruxa da Floresta Negra"
      },
      {
        "id": 99000720,
        "name": "Máscara de Luz e Trevas"
      },
      {
        "id": 76792184,
        "name": "Ritual de Magia Negra"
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
    "rewardPacks": 7,
    "cards": [
      {
        "id": 5405694,
        "name": "Soldado do Lustro Negro"
      },
      {
        "id": 76232340,
        "name": "Sengenjin"
      },
      {
        "id": 90844184,
        "name": "Espada Garma"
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
        "id": 15237615,
        "name": "Juíza Imperatriz"
      },
      {
        "id": 3627449,
        "name": "Guardião da Caveira"
      },
      {
        "id": 37043180,
        "name": "Guerreiro D.D."
      },
      {
        "id": 56413937,
        "name": "Guerreira de Tradição"
      },
      {
        "id": 55761792,
        "name": "Ritual do Lustro Negro"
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
        "id": 38552107,
        "name": "Chifre de Luz"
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
    "rewardPacks": 8,
    "cards": [
      {
        "id": 33396948,
        "name": "Exodia, \"O Proibido\""
      },
      {
        "id": 70903634,
        "name": "Braço Direito de \"O Proibido\""
      },
      {
        "id": 7902349,
        "name": "Braço Esquerdo de \"O Proibido\""
      },
      {
        "id": 8124921,
        "name": "Perna Direita de \"O Proibido\""
      },
      {
        "id": 44519536,
        "name": "Perna Esquerda de \"O Proibido\""
      },
      {
        "id": 46986414,
        "name": "Mago Negro"
      },
      {
        "id": 25833572,
        "name": "Guardião do Portão"
      },
      {
        "id": 5405694,
        "name": "Soldado do Lustro Negro"
      },
      {
        "id": 30208479,
        "name": "Mago do Caos das Trevas"
      },
      {
        "id": 26202165,
        "name": "Sangan"
      },
      {
        "id": 78010363,
        "name": "Bruxa da Floresta Negra"
      },
      {
        "id": 33508719,
        "name": "Jarro Metamórfico"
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
  { id: 'attr_fire',  icon: '🔥', label: 'Colecionador de Fogo',   unit: 'cartas únicas de FOGO',    tiers: [3, 8, 15, 22] },
  { id: 'attr_dark',  icon: '🌑', label: 'Colecionador de Trevas', unit: 'cartas únicas de TREVAS',  tiers: [5, 15, 30, 50] },
  { id: 'attr_light', icon: '✨', label: 'Colecionador de Luz',    unit: 'cartas únicas de LUZ',     tiers: [5, 12, 24, 38] },
  { id: 'attr_earth', icon: '🪨', label: 'Colecionador de Terra',  unit: 'cartas únicas de TERRA',   tiers: [5, 15, 30, 50] },
  { id: 'attr_water', icon: '💧', label: 'Colecionador de Água',   unit: 'cartas únicas de ÁGUA',    tiers: [5, 15, 30, 48] },
  { id: 'attr_wind',  icon: '🌪️', label: 'Colecionador de Vento',  unit: 'cartas únicas de VENTO',   tiers: [3, 8, 15, 22] },
  { id: 'type_spell', icon: '🪄', label: 'Arquimago das Magias',   unit: 'Magias únicas',            tiers: [5, 12, 20, 30] },
  { id: 'type_trap',  icon: '🪤', label: 'Mestre das Armadilhas',  unit: 'Armadilhas únicas',        tiers: [2, 4, 7, 9] },
  { id: 'special_fg', icon: '💎', label: 'Caçador Especial (H/F/G)', unit: 'edições especiais únicas', tiers: [3, 8, 15, 26] },
  { id: 'duels_won',  icon: '⚔️', label: 'Gladiador da Arena',     unit: 'duelos vencidos',          tiers: [5, 25, 75, 200] },
  { id: 'packs_open', icon: '📦', label: 'Abridor de Relíquias',   unit: 'boosters abertos',         tiers: [10, 50, 150, 500] }
];

const CAMPAIGN_BOSSES = [
  {
    "id": 0,
    "name": "Simon Muran",
    "title": "Guardião do Palácio",
    "reward": 160,
    "lp": 5500,
    "maxDeckPower": 3600,
    "portrait": "assets/bosses/boss_0.png",
    "aceIds": [
      91152256,
      13039848,
      47852924
    ]
  },
  {
    "id": 1,
    "name": "Rex Raptor",
    "title": "Guerreiro Selvagem",
    "reward": 200,
    "lp": 6000,
    "maxDeckPower": 3900,
    "portrait": "assets/bosses/boss_1.png",
    "aceIds": [
      40453765,
      20394040,
      86318356
    ]
  },
  {
    "id": 2,
    "name": "Weevil Underwood",
    "title": "Mestre da Floresta",
    "reward": 230,
    "lp": 6500,
    "maxDeckPower": 4200,
    "portrait": "assets/bosses/boss_weevil.png",
    "aceIds": [
      32485271,
      78780140,
      87430998
    ]
  },
  {
    "id": 3,
    "name": "Mai Valentine",
    "title": "Guardiã dos Ventos",
    "reward": 270,
    "lp": 7000,
    "maxDeckPower": 4500,
    "portrait": "assets/bosses/boss_2.png",
    "aceIds": [
      62340868,
      69140098,
      37390589
    ]
  },
  {
    "id": 4,
    "name": "Bandit Keith",
    "title": "Caçador de Almas",
    "reward": 310,
    "lp": 7200,
    "maxDeckPower": 4800,
    "portrait": "assets/bosses/boss_keith.png",
    "aceIds": [
      70781052,
      72869010,
      41356845
    ]
  },
  {
    "id": 5,
    "name": "Shadi",
    "title": "Guardião das Relíquias",
    "reward": 350,
    "lp": 7500,
    "maxDeckPower": 5100,
    "portrait": "assets/bosses/boss_3.png",
    "aceIds": [
      46986414,
      32012841,
      59197169
    ]
  },
  {
    "id": 6,
    "name": "Bakura",
    "title": "Portador do Anel",
    "reward": 390,
    "lp": 7800,
    "maxDeckPower": 5400,
    "portrait": "assets/bosses/boss_bakura.png",
    "aceIds": [
      69123138,
      29155212,
      29267084
    ]
  },
  {
    "id": 7,
    "name": "Isis",
    "title": "Sacerdotisa da Água",
    "reward": 440,
    "lp": 8000,
    "maxDeckPower": 5700,
    "portrait": "assets/bosses/boss_isis.png",
    "aceIds": [
      40173854,
      98434877,
      22702055
    ]
  },
  {
    "id": 8,
    "name": "Priest Seto",
    "title": "Sacerdote Real",
    "reward": 500,
    "lp": 8000,
    "maxDeckPower": 6100,
    "portrait": "assets/bosses/boss_4.png",
    "aceIds": [
      97590747,
      30113682,
      76232340
    ]
  },
  {
    "id": 9,
    "name": "High Mage Anubisius",
    "title": "Mago da Floresta",
    "reward": 560,
    "lp": 8500,
    "maxDeckPower": 6500,
    "portrait": "assets/bosses/boss_5.png",
    "aceIds": [
      76232340,
      32485271,
      87430998
    ]
  },
  {
    "id": 10,
    "name": "High Mage Secmeton",
    "title": "Mago do Oceano",
    "reward": 620,
    "lp": 8500,
    "maxDeckPower": 6900,
    "portrait": "assets/bosses/boss_secmeton.png",
    "aceIds": [
      98434877,
      91782219,
      22702055
    ]
  },
  {
    "id": 11,
    "name": "High Mage Atenza",
    "title": "Mago da Tempestade",
    "reward": 700,
    "lp": 9000,
    "maxDeckPower": 7300,
    "portrait": "assets/bosses/boss_6.png",
    "aceIds": [
      25955164,
      62340868,
      2504891
    ]
  },
  {
    "id": 12,
    "name": "High Mage Martis",
    "title": "Mago do Deserto",
    "reward": 780,
    "lp": 9000,
    "maxDeckPower": 7700,
    "portrait": "assets/bosses/boss_martis.png",
    "aceIds": [
      90844184,
      25955164,
      5405694
    ]
  },
  {
    "id": 13,
    "name": "High Mage Kepura",
    "title": "Grão-Mago das Trevas",
    "reward": 900,
    "lp": 9500,
    "maxDeckPower": 8200,
    "portrait": "assets/bosses/boss_7.png",
    "aceIds": [
      38999506,
      30208479,
      2504891
    ]
  },
  {
    "id": 14,
    "name": "Heishin",
    "title": "Supremo Sacerdote Sombrio",
    "reward": 1250,
    "lp": 10000,
    "maxDeckPower": 8800,
    "portrait": "assets/bosses/boss_8.png",
    "aceIds": [
      25833572,
      38999506,
      69123138
    ]
  },
  {
    "id": 15,
    "name": "DarkNite",
    "title": "Imperador das Trevas",
    "reward": 2000,
    "lp": 12000,
    "maxDeckPower": 9600,
    "portrait": "assets/bosses/boss_9.png",
    "aceIds": [
      25833572,
      5405694,
      30208479
    ]
  }
];

// Decks fixos de 30 cartas 100% FM1 para cada um dos 16 chefes
const CAMPAIGN_BOSS_DECKS = {
  "0": [
    91152256,
    91152256,
    91152256,
    13039848,
    13039848,
    13039848,
    41392891,
    41392891,
    41392891,
    15025844,
    15025844,
    15025844,
    20277860,
    20277860,
    20277860,
    45231177,
    45231177,
    54541900,
    54541900,
    54541900,
    51828629,
    51828629,
    47852924,
    47852924,
    61854111,
    61854111,
    86318356,
    78977532,
    78977532,
    41356845
  ],
  "1": [
    54541900,
    54541900,
    54541900,
    40453765,
    40453765,
    40453765,
    20394040,
    20394040,
    20394040,
    51828629,
    51828629,
    51828629,
    56413937,
    56413937,
    50005633,
    50005633,
    50005633,
    30113682,
    30113682,
    66672569,
    66672569,
    66672569,
    86318356,
    86318356,
    61854111,
    61854111,
    37390589,
    78977532,
    41356845,
    73134082
  ],
  "2": [
    84990171,
    84990171,
    84990171,
    78780140,
    78780140,
    78780140,
    4179849,
    4179849,
    4179849,
    32485271,
    32485271,
    32485271,
    32751480,
    32751480,
    47986555,
    47986555,
    13039848,
    13039848,
    13039848,
    87430998,
    87430998,
    65169794,
    65169794,
    99597615,
    99597615,
    41356845,
    41356845,
    78977532,
    15083728,
    46918794
  ],
  "3": [
    69140098,
    69140098,
    69140098,
    93013676,
    93013676,
    93013676,
    23771716,
    23771716,
    23771716,
    13429800,
    13429800,
    13429800,
    62340868,
    62340868,
    62340868,
    56413937,
    56413937,
    56413937,
    37043180,
    37043180,
    65169794,
    65169794,
    39897277,
    39897277,
    37390589,
    37390589,
    41356845,
    41356845,
    18807109,
    47852924
  ],
  "4": [
    71107816,
    71107816,
    71107816,
    69455834,
    69455834,
    69455834,
    31890399,
    31890399,
    31890399,
    72869010,
    72869010,
    72869010,
    70781052,
    70781052,
    70781052,
    48649353,
    48649353,
    48649353,
    8353769,
    8353769,
    59197169,
    59197169,
    4614116,
    4614116,
    99597615,
    99597615,
    41356845,
    41356845,
    29267084,
    46918794
  ],
  "5": [
    21417692,
    21417692,
    21417692,
    69140098,
    69140098,
    69140098,
    15025844,
    15025844,
    15025844,
    32012841,
    32012841,
    46986414,
    46986414,
    46986414,
    2504891,
    2504891,
    62340868,
    62340868,
    99000720,
    99000720,
    31560081,
    31560081,
    59197169,
    59197169,
    91595718,
    91595718,
    72302403,
    18807109,
    41356845,
    41356845
  ],
  "6": [
    66672569,
    66672569,
    66672569,
    30778711,
    30778711,
    30778711,
    29155212,
    29155212,
    29155212,
    62121,
    62121,
    54622031,
    54622031,
    54622031,
    99721536,
    99721536,
    70781052,
    70781052,
    70781052,
    69123138,
    69123138,
    26202165,
    59197169,
    59197169,
    4614116,
    4614116,
    29267084,
    29267084,
    53129443,
    41356845
  ],
  "7": [
    23771716,
    23771716,
    23771716,
    13429800,
    13429800,
    13429800,
    29929832,
    29929832,
    29929832,
    28593363,
    28593363,
    28593363,
    80727036,
    80727036,
    80727036,
    40173854,
    40173854,
    40173854,
    91782219,
    91782219,
    98434877,
    98434877,
    93920745,
    93920745,
    22702055,
    22702055,
    2370081,
    2370081,
    18807109,
    41356845
  ],
  "8": [
    97590747,
    97590747,
    97590747,
    69140098,
    69140098,
    69140098,
    21417692,
    21417692,
    21417692,
    30113682,
    30113682,
    30113682,
    15237615,
    15237615,
    15237615,
    6368038,
    6368038,
    6368038,
    76232340,
    76232340,
    68171737,
    68171737,
    86318356,
    86318356,
    61854111,
    61854111,
    99597615,
    53129443,
    29267084,
    41356845
  ],
  "9": [
    69140098,
    69140098,
    69140098,
    78780140,
    78780140,
    78780140,
    4179849,
    4179849,
    4179849,
    32485271,
    32485271,
    32485271,
    32751480,
    32751480,
    32751480,
    47986555,
    47986555,
    76232340,
    76232340,
    76232340,
    3627449,
    3627449,
    87430998,
    87430998,
    99597615,
    99597615,
    65169794,
    53129443,
    29267084,
    41356845
  ],
  "10": [
    23771716,
    23771716,
    23771716,
    80727036,
    80727036,
    80727036,
    40173854,
    40173854,
    40173854,
    62337487,
    62337487,
    62337487,
    91782219,
    91782219,
    91782219,
    98434877,
    98434877,
    98434877,
    47986555,
    47986555,
    32751480,
    32751480,
    93920745,
    93920745,
    22702055,
    22702055,
    2370081,
    53129443,
    29267084,
    41356845
  ],
  "11": [
    97590747,
    97590747,
    97590747,
    69140098,
    69140098,
    69140098,
    21417692,
    21417692,
    21417692,
    62340868,
    62340868,
    62340868,
    25955164,
    25955164,
    25955164,
    2504891,
    2504891,
    2504891,
    46986414,
    46986414,
    70781052,
    70781052,
    59197169,
    59197169,
    65169794,
    65169794,
    99597615,
    53129443,
    29267084,
    41356845
  ],
  "12": [
    21417692,
    21417692,
    21417692,
    30113682,
    30113682,
    30113682,
    90844184,
    90844184,
    90844184,
    6368038,
    6368038,
    6368038,
    25955164,
    25955164,
    25955164,
    76232340,
    76232340,
    76232340,
    5405694,
    5405694,
    63162310,
    63162310,
    86318356,
    86318356,
    61854111,
    61854111,
    37390589,
    53129443,
    29267084,
    41356845
  ],
  "13": [
    21417692,
    21417692,
    21417692,
    69140098,
    69140098,
    69140098,
    70781052,
    70781052,
    70781052,
    46986414,
    46986414,
    46986414,
    2504891,
    2504891,
    2504891,
    38999506,
    38999506,
    38999506,
    30208479,
    30208479,
    69123138,
    69123138,
    59197169,
    59197169,
    91595718,
    91595718,
    65169794,
    53129443,
    29267084,
    18807109
  ],
  "14": [
    69140098,
    69140098,
    69140098,
    21417692,
    21417692,
    21417692,
    70781052,
    70781052,
    70781052,
    2504891,
    2504891,
    2504891,
    69123138,
    69123138,
    38999506,
    38999506,
    38999506,
    25955164,
    25955164,
    76232340,
    76232340,
    25833572,
    25833572,
    30208479,
    59197169,
    59197169,
    99597615,
    53129443,
    29267084,
    41356845
  ],
  "15": [
    69140098,
    69140098,
    69140098,
    21417692,
    21417692,
    21417692,
    2504891,
    2504891,
    69123138,
    69123138,
    38999506,
    38999506,
    38999506,
    5405694,
    5405694,
    5405694,
    30208479,
    30208479,
    30208479,
    25833572,
    25833572,
    25833572,
    76232340,
    76232340,
    59197169,
    59197169,
    99597615,
    53129443,
    29267084,
    18807109
  ]
};

const ARENA_CHALLENGES = [
  {
    id: 'ch_rookie',
    icon: '🪶',
    name: 'Prova dos Iniciantes',
    desc: 'Monte um deck tático de baixo poder (até 3.500 DP).',
    maxDeckPower: 3500,
    requiredAttr: null,
    minAttrCount: 0,
    maxStars: null,
    lp: 6000,
    aiAtkCap: 1500,
    rewardGold: 350,
    rewardPacks: 1
  },
  {
    id: 'ch_fire',
    icon: '🔥',
    name: 'Chama Primordial',
    desc: 'Mín. 6 monstros de FOGO • Poder Máx. 4.600 DP.',
    maxDeckPower: 4600,
    requiredAttr: 'FIRE',
    minAttrCount: 6,
    maxStars: null,
    lp: 6500,
    aiAtkCap: 1850,
    rewardGold: 450,
    rewardPacks: 1
  },
  {
    id: 'ch_water',
    icon: '💧',
    name: 'Maré Abissal',
    desc: 'Mín. 8 monstros de ÁGUA • Poder Máx. 4.600 DP.',
    maxDeckPower: 4600,
    requiredAttr: 'WATER',
    minAttrCount: 8,
    maxStars: null,
    lp: 6500,
    aiAtkCap: 1850,
    rewardGold: 450,
    rewardPacks: 1
  },
  {
    id: 'ch_earth',
    icon: '🪨',
    name: 'Fúria da Terra',
    desc: 'Mín. 8 monstros de TERRA • Poder Máx. 5.200 DP.',
    maxDeckPower: 5200,
    requiredAttr: 'EARTH',
    minAttrCount: 8,
    maxStars: null,
    lp: 7000,
    aiAtkCap: 2100,
    rewardGold: 500,
    rewardPacks: 1
  },
  {
    id: 'ch_wind',
    icon: '🌪️',
    name: 'Tempestade Alada',
    desc: 'Mín. 6 monstros de VENTO • Poder Máx. 5.200 DP.',
    maxDeckPower: 5200,
    requiredAttr: 'WIND',
    minAttrCount: 6,
    maxStars: null,
    lp: 7000,
    aiAtkCap: 2100,
    rewardGold: 500,
    rewardPacks: 1
  },
  {
    id: 'ch_light',
    icon: '✨',
    name: 'Santuário da Luz',
    desc: 'Mín. 8 monstros de LUZ • Poder Máx. 6.200 DP.',
    maxDeckPower: 6200,
    requiredAttr: 'LIGHT',
    minAttrCount: 8,
    maxStars: null,
    lp: 8000,
    aiAtkCap: 2450,
    rewardGold: 600,
    rewardPacks: 2
  },
  {
    id: 'ch_dark',
    icon: '🌑',
    name: 'Domínio das Trevas',
    desc: 'Mín. 8 monstros de TREVAS • Poder Máx. 6.200 DP.',
    maxDeckPower: 6200,
    requiredAttr: 'DARK',
    minAttrCount: 8,
    maxStars: null,
    lp: 8000,
    aiAtkCap: 2450,
    rewardGold: 600,
    rewardPacks: 2
  },
  {
    id: 'ch_featherweight',
    icon: '⭐',
    name: 'Liga Peso-Pena (★ ≤ 4)',
    desc: 'Apenas monstros de até 4 ★ • Poder Máx. 3.900 DP.',
    maxDeckPower: 3900,
    requiredAttr: null,
    minAttrCount: 0,
    maxStars: 4,
    lp: 7000,
    aiAtkCap: 1950,
    rewardGold: 800,
    rewardPacks: 2
  }
];

const RANKED_TIERS = ['MADEIRA', 'FERRO', 'BRONZE', 'PRATA', 'OURO', 'PLATINA', 'REI DOS JOGOS'];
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
const FREE_PACK_MAX = 3;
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
