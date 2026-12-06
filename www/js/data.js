'use strict';

const SETS_META = [
  { code: 'FM1', name: 'Memórias Proibidas 1', year: '1999', coverId: 46986414, packImg: 'assets/packs/FM1.jpg', glow: 'rgba(245, 158, 11, 0.54)' },
  { code: 'FM2', name: 'Memórias Proibidas 2', year: '1999', coverId: 89631139, packImg: 'assets/packs/FM2.jpg', glow: 'rgba(56, 189, 248, 0.54)' }
];

const ICONIC_SPECIAL_IDS = new Set([89631139, 46986414, 74677422, 33396948, 70903634, 7902349, 8124921, 44519536, 70781052, 71625222, 23995346, 90660762, 54752875, 11901678, 25833572, 30208479, 5405694, 38999506, 69123138, 48579379, 50705071, 9293977, 12580477, 53129443, 18144507, 22046459]);

// As 3 cartas mais populares de cada coleção recebem variação Gold 24K (#XXXG) — SOMENTE MONSTROS
const GOLD_TOP3_BY_SET = {
  FM1: [46986414, 70781052, 25833572], // Mago Negro, Caveira Invocada, Guardião do Portão
  FM2: [89631139, 74677422, 23995346]  // Dragão Branco de Olhos Azuis, Dragão Negro de Olhos Vermelhos, Dragão Definitivo de Olhos Azuis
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
    "id": 89631139,
    "fmId": 1,
    "set": "FM2",
    "num": 1,
    "name": "Dragão Branco de Olhos Azuis",
    "nameEn": "Blue-Eyes White Dragon",
    "type": "Normal Monster",
    "race": "Dragon",
    "attribute": "LIGHT",
    "atk": 3000,
    "def": 2500,
    "level": 8,
    "rarity": "Ultra Rara",
    "desc": "Este dragão lendário é uma poderosa máquina de destruição. Praticamente invencível, muito poucos enfrentaram esta magnífica criatura e viveram para contar a história."
  },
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
    "id": 74677422,
    "fmId": 82,
    "set": "FM2",
    "num": 49,
    "name": "Dragão Negro de Olhos Vermelhos",
    "nameEn": "Red-Eyes Black Dragon",
    "type": "Normal Monster",
    "race": "Dragon",
    "attribute": "DARK",
    "atk": 2400,
    "def": 2000,
    "level": 7,
    "rarity": "Ultra Rara",
    "desc": "Um dragão feroz com um ataque letal."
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
    "rarity": "Secreta Rara",
    "desc": "Se você tiver \"Perna Direita de \"O Proibido\"\", \"Perna Esquerda de \"O Proibido\"\", \"Braço Direito de \"O Proibido\"\" e \"Braço Esquerdo de \"O Proibido\"\", além de este card na sua mão, você vence o Duelo."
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
    "id": 5053103,
    "fmId": 26,
    "set": "FM2",
    "num": 12,
    "name": "Touro Guerreiro",
    "nameEn": "Battle Ox",
    "type": "Normal Monster",
    "race": "Beast-Warrior",
    "attribute": "EARTH",
    "atk": 1700,
    "def": 1000,
    "level": 4,
    "rarity": "Ultra Rara",
    "desc": "Um monstro com tremendo poder que destrói seus inimigos com um único golpe do seu machado."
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
    "id": 28279543,
    "fmId": 39,
    "set": "FM2",
    "num": 18,
    "name": "Maldição do Dragão",
    "nameEn": "Curse of Dragon",
    "type": "Normal Monster",
    "race": "Dragon",
    "attribute": "DARK",
    "atk": 2000,
    "def": 1500,
    "level": 5,
    "rarity": "Ultra Rara",
    "desc": "Um dragão perverso que se apoia nas forças das trevas para executar um poderoso ataque."
  },
  {
    "id": 23995346,
    "fmId": 380,
    "set": "FM2",
    "num": 178,
    "name": "Dragão Definitivo de Olhos Azuis",
    "nameEn": "Blue-Eyes Ultimate Dragon",
    "type": "Fusion Monster",
    "race": "Dragon",
    "attribute": "LIGHT",
    "atk": 4500,
    "def": 3800,
    "level": 12,
    "rarity": "Secreta Rara",
    "desc": "\"Dragão Branco de Olhos Azuis\" + \"Dragão Branco de Olhos Azuis\" + \"Dragão Branco de Olhos Azuis\""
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
    "rarity": "Rara",
    "desc": "Um gênio da lâmpada que está sempre à disposição do seu mestre."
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
    "id": 12580477,
    "fmId": 337,
    "set": "FM2",
    "num": 161,
    "name": "Raigeki",
    "nameEn": "Raigeki",
    "type": "Spell Card",
    "race": "Normal",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Secreta Rara",
    "desc": "Destrua todos os monstros que seu oponente controla."
  },
  {
    "id": 84257640,
    "fmId": 342,
    "set": "FM2",
    "num": 165,
    "name": "Dian Keto, Mestre da Cura",
    "nameEn": "Dian Keto the Cure Master",
    "type": "Spell Card",
    "race": "Normal",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Super Rara",
    "desc": "Aumente os seus Life Points em 1000 pontos."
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
    "rarity": "Ultra Rara",
    "desc": "Durante o cálculo de dano, se um monstro do seu oponente atacar (Efeito Rápido): você pode descartar este card; você não sofre dano de batalha dessa batalha."
  },
  {
    "id": 88819587,
    "fmId": 4,
    "set": "FM2",
    "num": 3,
    "name": "Dragão Filhote",
    "nameEn": "Baby Dragon",
    "type": "Normal Monster",
    "race": "Dragon",
    "attribute": "WIND",
    "atk": 1200,
    "def": 700,
    "level": 3,
    "rarity": "Ultra Rara",
    "desc": "Muito mais que um filhote, este dragão é dotado de poderes ainda não revelados."
  },
  {
    "id": 41462083,
    "fmId": 69,
    "set": "FM2",
    "num": 40,
    "name": "Dragão Milenar",
    "nameEn": "Thousand Dragon",
    "type": "Fusion Monster",
    "race": "Dragon",
    "attribute": "WIND",
    "atk": 2400,
    "def": 2000,
    "level": 7,
    "rarity": "Ultra Rara",
    "desc": "\"Mago do Tempo\" + \"Dragão Filhote\""
  },
  {
    "id": 48305365,
    "fmId": 78,
    "set": "FM2",
    "num": 45,
    "name": "Predador com Machado",
    "nameEn": "Axe Raider",
    "type": "Normal Monster",
    "race": "Warrior",
    "attribute": "EARTH",
    "atk": 1700,
    "def": 1150,
    "level": 4,
    "rarity": "Rara",
    "desc": "Um monstro de tremenda força e agilidade que brande seu machado."
  },
  {
    "id": 76812113,
    "fmId": 62,
    "set": "FM2",
    "num": 34,
    "name": "Lady Harpia",
    "nameEn": "Harpie Lady",
    "type": "Normal Monster",
    "race": "Winged Beast",
    "attribute": "WIND",
    "atk": 1300,
    "def": 1400,
    "level": 4,
    "rarity": "Ultra Rara",
    "desc": "Este animal alado com forma humana, embora agrade aos olhos, é absolutamente letal em batalha."
  },
  {
    "id": 12206212,
    "fmId": 63,
    "set": "FM2",
    "num": 35,
    "name": "Irmãs de Lady Harpia",
    "nameEn": "Harpie Lady Sisters",
    "type": "Effect Monster",
    "race": "Winged Beast",
    "attribute": "WIND",
    "atk": 1950,
    "def": 2100,
    "level": 6,
    "rarity": "Ultra Rara",
    "desc": "Não pode ser Invocado por Invocação-Normal/Baixado. Primeiro deve ser Invocado por Invocação-Especial com \"Egotista Elegante\"."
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
    "id": 90660762,
    "fmId": 713,
    "set": "FM2",
    "num": 359,
    "name": "Dragão Negro Meteoro",
    "nameEn": "Meteor Black Dragon",
    "type": "Fusion Monster",
    "race": "Dragon",
    "attribute": "FIRE",
    "atk": 3500,
    "def": 2000,
    "level": 8,
    "rarity": "Secreta Rara",
    "desc": "\"Dragão Negro de Olhos Vermelhos\" + \"Dragão Meteoro\""
  },
  {
    "id": 54752875,
    "fmId": 613,
    "set": "FM2",
    "num": 306,
    "name": "Dragão do Trovão de Duas Cabeças",
    "nameEn": "Twin-Headed Thunder Dragon",
    "type": "Fusion Monster",
    "race": "Thunder",
    "attribute": "LIGHT",
    "atk": 2800,
    "def": 2100,
    "level": 7,
    "rarity": "Secreta Rara",
    "desc": "\"Dragão do Trovão\" + \"Dragão do Trovão\""
  },
  {
    "id": 11901678,
    "fmId": 217,
    "set": "FM2",
    "num": 109,
    "name": "Dragão Caveira Negro",
    "nameEn": "Black Skull Dragon",
    "type": "Fusion Monster",
    "race": "Dragon",
    "attribute": "DARK",
    "atk": 3200,
    "def": 2500,
    "level": 9,
    "rarity": "Secreta Rara",
    "desc": "\"Caveira Invocada\" + \"Dragão Negro de Olhos Vermelhos\"\n\n(Este card deve ser sempre considerado como um card \"Arquidemônio\".)"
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
    "id": 24311372,
    "fmId": 391,
    "set": "FM2",
    "num": 186,
    "name": "Zoa",
    "nameEn": "Zoa",
    "type": "Normal Monster",
    "race": "Fiend",
    "attribute": "DARK",
    "atk": 2600,
    "def": 1900,
    "level": 7,
    "rarity": "Ultra Rara",
    "desc": "Um monstro cujo máximo potencial pode ser alcançado em conjunto com \"Metalmorfo\"."
  },
  {
    "id": 50705071,
    "fmId": 392,
    "set": "FM2",
    "num": 187,
    "name": "Metalzoa",
    "nameEn": "Metalzoa",
    "type": "Effect Monster",
    "race": "Machine",
    "attribute": "DARK",
    "atk": 3000,
    "def": 2300,
    "level": 8,
    "rarity": "Secreta Rara",
    "desc": "Não pode ser Invocado por Invocação-Normal/Baixado. Você primeiro deve Invocá-lo por Invocação-Especial (do seu Deck) ao oferecer como Tributo \"Zoa\" equipada com \"Metalmorfo\"."
  },
  {
    "id": 22046459,
    "fmId": 657,
    "set": "FM2",
    "num": 322,
    "name": "Megamorfo",
    "nameEn": "Megamorph",
    "type": "Spell Card",
    "race": "Equip",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Secreta Rara",
    "desc": "Enquanto você tiver menos PV que seu oponente, o ATK do monstro equipado se torna o dobro do seu ATK original. Enquanto você tiver mais PV que seu oponente, o ATK do monstro equipado se torna metade do seu ATK original."
  },
  {
    "id": 18144507,
    "fmId": 672,
    "set": "FM2",
    "num": 332,
    "name": "Espanador de Penas da Harpia",
    "nameEn": "Harpie's Feather Duster",
    "type": "Spell Card",
    "race": "Normal",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Super Rara",
    "desc": "Destrua todas as Magias e Armadilhas que seu oponente controla."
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
    "rarity": "Super Rara",
    "desc": "Escolha 1 monstro em Posição de Defesa com a face para baixo no campo; vire-o com a face para cima e, depois, destrua-o se sua DEF for 2000 ou menos, ou coloque-o com a face para baixo se sua DEF for mais de 2000."
  },
  {
    "id": 77754944,
    "fmId": 686,
    "set": "FM2",
    "num": 342,
    "name": "Ruína Generalizada",
    "nameEn": "Widespread Ruin",
    "type": "Trap Card",
    "race": "Normal",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Ultra Rara",
    "desc": "Quando um monstro do oponente declarar um ataque: destrua o monstro em Posição de Ataque que seu oponente controla com o maior ATK (em caso de empate, você escolhe)."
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
    "id": 50913601,
    "fmId": 332,
    "set": "FM2",
    "num": 160,
    "name": "Montanha",
    "nameEn": "Mountain",
    "type": "Spell Card",
    "race": "Field",
    "attribute": "",
    "atk": 0,
    "def": 0,
    "level": 0,
    "rarity": "Comum",
    "desc": "Todos os monstros Dragão, Besta Alada e Trovão no campo ganham 200 de ATK/DEF."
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
        "id": 40640057,
        "name": "Kuriboh"
      },
      {
        "id": 41392891,
        "name": "Diabrete Selvagem"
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
        "id": 84257640,
        "name": "Dian Keto, Mestre da Cura"
      }
    ]
  },
  {
    "id": "seto_kaiba",
    "character": "Baralho de Seto Kaiba",
    "title": "Supremacia dos Dragões & Poder Bruto (15 Cartas)",
    "rewardPacks": 6,
    "cards": [
      {
        "id": 89631139,
        "name": "Dragão Branco de Olhos Azuis"
      },
      {
        "id": 23995346,
        "name": "Dragão Definitivo de Olhos Azuis"
      },
      {
        "id": 97590747,
        "name": "La Jinn, o Gênio Místico da Lâmpada"
      },
      {
        "id": 5053103,
        "name": "Touro Guerreiro"
      },
      {
        "id": 30113682,
        "name": "O Juiz"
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
        "id": 50913601,
        "name": "Montanha"
      },
      {
        "id": 1435851,
        "name": "Tesouro do Dragão"
      },
      {
        "id": 22046459,
        "name": "Megamorfo"
      },
      {
        "id": 12580477,
        "name": "Raigeki"
      },
      {
        "id": 57728570,
        "name": "Vírus Esmaga-Card"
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
        "id": 40619825,
        "name": "Machado do Desespero"
      }
    ]
  },
  {
    "id": "joey_wheeler",
    "character": "Baralho de Joey Wheeler",
    "title": "Dragão Negro, Sorte & Coragem (15 Cartas)",
    "rewardPacks": 5,
    "cards": [
      {
        "id": 74677422,
        "name": "Dragão Negro de Olhos Vermelhos"
      },
      {
        "id": 11901678,
        "name": "Dragão Caveira Negro"
      },
      {
        "id": 71625222,
        "name": "Mago do Tempo"
      },
      {
        "id": 88819587,
        "name": "Dragão Filhote"
      },
      {
        "id": 41462083,
        "name": "Dragão Milenar"
      },
      {
        "id": 45231177,
        "name": "Espadachim das Chamas"
      },
      {
        "id": 48305365,
        "name": "Predador com Machado"
      },
      {
        "id": 90844184,
        "name": "Espada Garma"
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
        "id": 68540059,
        "name": "Metalmorfo"
      },
      {
        "id": 41356845,
        "name": "Buraco Armadilha Ácido"
      },
      {
        "id": 77754944,
        "name": "Ruína Generalizada"
      },
      {
        "id": 73134082,
        "name": "Chama Final"
      }
    ]
  },
  {
    "id": "mai_valentine",
    "character": "Baralho de Mai Valentine",
    "title": "Esquadrão das Harpias & Ventos (15 Cartas)",
    "rewardPacks": 5,
    "cards": [
      {
        "id": 76812113,
        "name": "Lady Harpia"
      },
      {
        "id": 12206212,
        "name": "Irmãs de Lady Harpia"
      },
      {
        "id": 62340868,
        "name": "Kazejin"
      },
      {
        "id": 46696593,
        "name": "Pássaro-solar Carmesin"
      },
      {
        "id": 74703140,
        "name": "Águia Punida"
      },
      {
        "id": 88819587,
        "name": "Dragão Filhote"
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
        "id": 50913601,
        "name": "Montanha"
      },
      {
        "id": 98252586,
        "name": "Vento Seguidor"
      },
      {
        "id": 18144507,
        "name": "Espanador de Penas da Harpia"
      },
      {
        "id": 65169794,
        "name": "Pendente Negro"
      },
      {
        "id": 41356845,
        "name": "Buraco Armadilha Ácido"
      },
      {
        "id": 77754944,
        "name": "Ruína Generalizada"
      },
      {
        "id": 47852924,
        "name": "ALma do Puro"
      }
    ]
  },
  {
    "id": "bandit_keith",
    "character": "Baralho de Bandit Keith",
    "title": "Império das Máquinas & Metalzoa (15 Cartas)",
    "rewardPacks": 6,
    "cards": [
      {
        "id": 50705071,
        "name": "Metalzoa"
      },
      {
        "id": 24311372,
        "name": "Zoa"
      },
      {
        "id": 9293977,
        "name": "Dragão de Metal"
      },
      {
        "id": 99551425,
        "name": "Tanque do Labirinto"
      },
      {
        "id": 87322377,
        "name": "Aranha Lançadora"
      },
      {
        "id": 46700124,
        "name": "Rei Máquina"
      },
      {
        "id": 7359741,
        "name": "Caçador Mecânico"
      },
      {
        "id": 70781052,
        "name": "Caveira Invocada"
      },
      {
        "id": 25769732,
        "name": "Fábrica de Conversão de Máquina"
      },
      {
        "id": 68540059,
        "name": "Metalmorfo"
      },
      {
        "id": 22046459,
        "name": "Megamorfo"
      },
      {
        "id": 53129443,
        "name": "Buraco Negro"
      },
      {
        "id": 41356845,
        "name": "Buraco Armadilha Ácido"
      },
      {
        "id": 15361130,
        "name": "Fio Invisível"
      },
      {
        "id": 46918794,
        "name": "Fogo Medonho"
      }
    ]
  },
  {
    "id": "priest_seto",
    "character": "Baralho do Sacerdote Seto",
    "title": "Dragões Ancestrais & Dragão de Três Chifres (15 Cartas)",
    "rewardPacks": 7,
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
        "id": 66516792,
        "name": "Dragão-Serpente da Noite"
      },
      {
        "id": 70345785,
        "name": "Yamadron"
      },
      {
        "id": 66889139,
        "name": "Gaia, o Matador de Dragões"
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
        "id": 5053103,
        "name": "Touro Guerreiro"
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
        "id": 82878489,
        "name": "Palácio Brilhante"
      },
      {
        "id": 12580477,
        "name": "Raigeki"
      },
      {
        "id": 53129443,
        "name": "Buraco Negro"
      },
      {
        "id": 77754944,
        "name": "Ruína Generalizada"
      },
      {
        "id": 29267084,
        "name": "Feitiço Sombra"
      }
    ]
  },
  {
    "id": "heishin",
    "character": "Baralho do Supremo Heishin",
    "title": "Guardião do Portão & Dragão Meteoro Negro (15 Cartas)",
    "rewardPacks": 8,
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
        "id": 90660762,
        "name": "Dragão Negro Meteoro"
      },
      {
        "id": 54752875,
        "name": "Dragão do Trovão de Duas Cabeças"
      },
      {
        "id": 38999506,
        "name": "Rainha Cosmos"
      },
      {
        "id": 69123138,
        "name": "Zera o Mante"
      },
      {
        "id": 2504891,
        "name": "Cavaleiro Caveira"
      },
      {
        "id": 22046459,
        "name": "Megamorfo"
      },
      {
        "id": 12580477,
        "name": "Raigeki"
      },
      {
        "id": 53129443,
        "name": "Buraco Negro"
      },
      {
        "id": 18144507,
        "name": "Espanador de Penas da Harpia"
      },
      {
        "id": 77754944,
        "name": "Ruína Generalizada"
      },
      {
        "id": 57728570,
        "name": "Vírus Esmaga-Card"
      }
    ]
  },
  {
    "id": "darknite",
    "character": "Baralho de DarkNite",
    "title": "Exodia, Caos Supremo & Dragão Definitivo (15 Cartas)",
    "rewardPacks": 8,
    "cards": [
      {
        "id": 23995346,
        "name": "Dragão Definitivo de Olhos Azuis"
      },
      {
        "id": 25833572,
        "name": "Guardião do Portão"
      },
      {
        "id": 90660762,
        "name": "Dragão Negro Meteoro"
      },
      {
        "id": 30208479,
        "name": "Mago do Caos das Trevas"
      },
      {
        "id": 5405694,
        "name": "Soldado do Lustro Negro"
      },
      {
        "id": 48579379,
        "name": "Grande Moth Final Perfeito"
      },
      {
        "id": 76232340,
        "name": "Sengenjin"
      },
      {
        "id": 32012841,
        "name": "Escudo do Milênio"
      },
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
        "id": 12580477,
        "name": "Raigeki"
      },
      {
        "id": 22046459,
        "name": "Megamorfo"
      }
    ]
  }
];

const PRESTIGE_MILESTONES = [
  { id: 'attr_fire',  icon: '🔥', label: 'Colecionador de Fogo',   unit: 'cartas únicas de FOGO',    tiers: [5, 12, 24, 35] },
  { id: 'attr_dark',  icon: '🌑', label: 'Colecionador de Trevas', unit: 'cartas únicas de TREVAS',  tiers: [5, 15, 30, 50] },
  { id: 'attr_light', icon: '✨', label: 'Colecionador de Luz',    unit: 'cartas únicas de LUZ',     tiers: [5, 15, 30, 50] },
  { id: 'attr_earth', icon: '🪨', label: 'Colecionador de Terra',  unit: 'cartas únicas de TERRA',   tiers: [5, 15, 30, 50] },
  { id: 'attr_water', icon: '💧', label: 'Colecionador de Água',   unit: 'cartas únicas de ÁGUA',    tiers: [5, 15, 30, 50] },
  { id: 'attr_wind',  icon: '🌪️', label: 'Colecionador de Vento',  unit: 'cartas únicas de VENTO',   tiers: [5, 15, 28, 40] },
  { id: 'type_spell', icon: '🪄', label: 'Arquimago das Magias',   unit: 'Magias únicas',            tiers: [5, 15, 30, 50] },
  { id: 'type_trap',  icon: '🪤', label: 'Mestre das Armadilhas',  unit: 'Armadilhas únicas',        tiers: [3, 6, 10, 16] },
  { id: 'special_fg', icon: '💎', label: 'Caçador Especial (H/F/G)', unit: 'edições especiais únicas', tiers: [3, 10, 25, 50] },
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
      84257640
    ]
  },
  {
    "id": 1,
    "name": "Rex Raptor",
    "title": "Mestre dos Dinossauros",
    "reward": 200,
    "lp": 6000,
    "maxDeckPower": 3900,
    "portrait": "assets/bosses/boss_1.png",
    "aceIds": [
      16507828,
      94119974,
      23424603
    ]
  },
  {
    "id": 2,
    "name": "Weevil Underwood",
    "title": "Senhor dos Insetos",
    "reward": 230,
    "lp": 6500,
    "maxDeckPower": 4200,
    "portrait": "assets/bosses/boss_weevil.png",
    "aceIds": [
      48579379,
      94773007,
      87430998
    ]
  },
  {
    "id": 3,
    "name": "Mai Valentine",
    "title": "Rainha das Harpias",
    "reward": 270,
    "lp": 7000,
    "maxDeckPower": 4500,
    "portrait": "assets/bosses/boss_2.png",
    "aceIds": [
      76812113,
      12206212,
      18144507
    ]
  },
  {
    "id": 4,
    "name": "Bandit Keith",
    "title": "Mestre das Máquinas",
    "reward": 310,
    "lp": 7200,
    "maxDeckPower": 4800,
    "portrait": "assets/bosses/boss_keith.png",
    "aceIds": [
      50705071,
      99551425,
      68540059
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
      70781052,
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
      86164529,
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
      89631139,
      39111158,
      1435851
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
      48579379,
      76232340,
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
    "title": "Mago da Montanha",
    "reward": 700,
    "lp": 9000,
    "maxDeckPower": 7300,
    "portrait": "assets/bosses/boss_6.png",
    "aceIds": [
      54752875,
      90660762,
      50913601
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
      25955164,
      24311372,
      23424603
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
      90660762,
      22046459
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
      23995346,
      25833572,
      90660762
    ]
  }
];

// Decks fixos de 30 cartas 100% Forbidden Memories para cada um dos 16 chefes
const CAMPAIGN_BOSS_DECKS = {
  "0": [
    91152256,
    91152256,
    91152256,
    13039848,
    13039848,
    13039848,
    32452818,
    32452818,
    32452818,
    76184692,
    76184692,
    76184692,
    41392891,
    41392891,
    41392891,
    15025844,
    15025844,
    15025844,
    88819587,
    88819587,
    45231177,
    45231177,
    28279543,
    84257640,
    84257640,
    61854111,
    61854111,
    86318356,
    78977532,
    41356845
  ],
  "1": [
    1784619,
    1784619,
    1784619,
    94119974,
    94119974,
    94119974,
    38289717,
    38289717,
    38289717,
    5053103,
    5053103,
    5053103,
    75390004,
    75390004,
    75390004,
    33691040,
    33691040,
    16507828,
    16507828,
    66672569,
    66672569,
    23424603,
    23424603,
    51267887,
    51267887,
    51267887,
    63102017,
    78977532,
    41356845,
    77754944
  ],
  "2": [
    94773007,
    94773007,
    94773007,
    52584282,
    52584282,
    52584282,
    95144193,
    95144193,
    95144193,
    14141448,
    14141448,
    48579379,
    78780140,
    78780140,
    78780140,
    32485271,
    32485271,
    32452818,
    32452818,
    5053103,
    5053103,
    87430998,
    87430998,
    77007920,
    77007920,
    77007920,
    41356845,
    41356845,
    78977532,
    77754944
  ],
  "3": [
    76812113,
    76812113,
    76812113,
    12206212,
    12206212,
    12206212,
    46696593,
    46696593,
    46696593,
    74703140,
    74703140,
    74703140,
    88819587,
    88819587,
    62340868,
    62340868,
    23771716,
    23771716,
    5053103,
    5053103,
    50913601,
    50913601,
    98252586,
    98252586,
    98252586,
    65169794,
    18144507,
    41356845,
    41356845,
    77754944
  ],
  "4": [
    7359741,
    7359741,
    7359741,
    46700124,
    46700124,
    46700124,
    87322377,
    87322377,
    87322377,
    99551425,
    99551425,
    99551425,
    24311372,
    24311372,
    50705071,
    50705071,
    9293977,
    70781052,
    70781052,
    5053103,
    5053103,
    25769732,
    25769732,
    25769732,
    68540059,
    68540059,
    15361130,
    41356845,
    77754944,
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
    28279543,
    28279543,
    13039848,
    13039848,
    59197169,
    59197169,
    91595718,
    91595718,
    72302403,
    18807109,
    41356845,
    77754944
  ],
  "6": [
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
    65393205,
    65393205,
    69123138,
    69123138,
    29155212,
    29155212,
    54622031,
    54622031,
    66672569,
    66672569,
    59197169,
    59197169,
    4614116,
    4614116,
    29267084,
    29267084,
    53129443,
    77754944
  ],
  "7": [
    23771716,
    23771716,
    23771716,
    13429800,
    13429800,
    13429800,
    19066538,
    19066538,
    19066538,
    76634149,
    76634149,
    76634149,
    86164529,
    86164529,
    86164529,
    91782219,
    91782219,
    98434877,
    98434877,
    32751480,
    32751480,
    22702055,
    22702055,
    77027445,
    77027445,
    77027445,
    47852924,
    41356845,
    77754944,
    18807109
  ],
  "8": [
    97590747,
    97590747,
    97590747,
    69140098,
    69140098,
    69140098,
    5053103,
    5053103,
    5053103,
    30113682,
    30113682,
    30113682,
    28279543,
    28279543,
    6740720,
    6740720,
    39111158,
    39111158,
    89631139,
    89631139,
    89631139,
    50913601,
    50913601,
    1435851,
    1435851,
    40619825,
    82878489,
    53129443,
    77754944,
    29267084
  ],
  "9": [
    69140098,
    69140098,
    69140098,
    5053103,
    5053103,
    5053103,
    94905343,
    94905343,
    94905343,
    43352213,
    43352213,
    43352213,
    32485271,
    32485271,
    76232340,
    76232340,
    76232340,
    48579379,
    48579379,
    94773007,
    94773007,
    87430998,
    87430998,
    46009906,
    46009906,
    40619825,
    40619825,
    53129443,
    77754944,
    57728570
  ],
  "10": [
    23771716,
    23771716,
    23771716,
    13429800,
    13429800,
    86164529,
    86164529,
    86164529,
    76634149,
    76634149,
    76634149,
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
    22702055,
    22702055,
    77027445,
    77027445,
    22046459,
    12580477,
    53129443,
    77754944,
    15361130
  ],
  "11": [
    31786629,
    31786629,
    31786629,
    46696593,
    46696593,
    46696593,
    6740720,
    6740720,
    74677422,
    74677422,
    62340868,
    62340868,
    25955164,
    25955164,
    54752875,
    54752875,
    54752875,
    11901678,
    11901678,
    90660762,
    90660762,
    50913601,
    50913601,
    1435851,
    1435851,
    22046459,
    12580477,
    18144507,
    77754944,
    77754944
  ],
  "12": [
    7359741,
    7359741,
    7359741,
    30113682,
    30113682,
    90844184,
    90844184,
    90844184,
    24311372,
    24311372,
    24311372,
    50705071,
    50705071,
    99551425,
    99551425,
    25955164,
    25955164,
    25955164,
    76232340,
    76232340,
    60862676,
    60862676,
    23424603,
    23424603,
    40619825,
    40619825,
    22046459,
    12580477,
    53129443,
    77754944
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
    30208479,
    30208479,
    69123138,
    69123138,
    59197169,
    59197169,
    91595718,
    91595718,
    22046459,
    12580477,
    53129443,
    29267084,
    57728570
  ],
  "14": [
    69140098,
    69140098,
    69140098,
    21417692,
    21417692,
    21417692,
    24311372,
    24311372,
    50705071,
    50705071,
    54752875,
    54752875,
    54752875,
    89631139,
    89631139,
    11901678,
    11901678,
    90660762,
    90660762,
    25833572,
    25833572,
    38999506,
    22046459,
    22046459,
    82878489,
    12580477,
    53129443,
    18144507,
    77754944,
    57728570
  ],
  "15": [
    69140098,
    69140098,
    69140098,
    21417692,
    21417692,
    54752875,
    54752875,
    54752875,
    5405694,
    5405694,
    30208479,
    30208479,
    89631139,
    89631139,
    90660762,
    90660762,
    90660762,
    25833572,
    25833572,
    23995346,
    23995346,
    48579379,
    22046459,
    22046459,
    82878489,
    12580477,
    53129443,
    18144507,
    77754944,
    57728570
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
    desc: 'Mín. 8 monstros de FOGO • Poder Máx. 4.600 DP.',
    maxDeckPower: 4600,
    requiredAttr: 'FIRE',
    minAttrCount: 8,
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
    desc: 'Mín. 8 monstros de VENTO • Poder Máx. 5.200 DP.',
    maxDeckPower: 5200,
    requiredAttr: 'WIND',
    minAttrCount: 8,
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
  71625222: 'Ao invocar, joga a moeda: 50% destrói todos os rivais; 50% se destrói (-500 LP).',
  54652250: 'VIRE (DEF): ao ser destruído em defesa, destrói o monstro atacante mais forte.'
};

function getDuelMonsterEffect(card) {
  if (!card) return '';
  if (DUEL_MONSTER_EFFECTS[card.id]) return DUEL_MONSTER_EFFECTS[card.id];
  const n = String(card.name || '');
  if (n === 'Kuriboh') return DUEL_MONSTER_EFFECTS[40640057];
  return '';
}
