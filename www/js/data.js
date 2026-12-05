'use strict';

const SETS_META = [
  { code: 'LOB', name: 'Legend of Blue Eyes White Dragon', year: '2002', coverId: 89631139, packImg: 'assets/packs/LOB.jpg', glow: 'rgba(56, 189, 248, 0.52)' },
  { code: 'MRD', name: 'Metal Raiders', year: '2002', coverId: 70781052, packImg: 'assets/packs/MRD.jpg', glow: 'rgba(148, 163, 184, 0.48)' },
  { code: 'MRL', name: 'Spell Ruler', year: '2002', coverId: 64631466, packImg: 'assets/packs/MRL.jpg', glow: 'rgba(16, 185, 129, 0.50)' },
  { code: 'PSV', name: "Pharaoh's Servant", year: '2002', coverId: 77585513, packImg: 'assets/packs/PSV.jpg', glow: 'rgba(239, 68, 68, 0.50)' },
  { code: 'LON', name: 'Labyrinth of Nightmare', year: '2003', coverId: 31829185, packImg: 'assets/packs/LON.jpg', glow: 'rgba(168, 85, 247, 0.54)' },
  { code: 'IOC', name: 'Invasion of Chaos', year: '2004', coverId: 72989439, packImg: 'assets/packs/IOC.jpg', glow: 'rgba(245, 158, 11, 0.52)' }
];

const ICONIC_SPECIAL_IDS = new Set([
  89631139, 46986414, 74677422, 33396948, 7902349, 70903634, 44519536, 8124921,
  70781052, 71625222, 44095762, 4031928,
  64631466, 53183600, 5318639,  82432018,
  77585513, 78193831, 63519819, 97077563,
  31829185, 69140098, 53582587, 56747793,
  72989439, 82301904, 40737112
]);

// As 3 cartas mais populares de cada coleção recebem variação Gold 24K (#XXXG) — SOMENTE MONSTROS
const GOLD_TOP3_BY_SET = {
  LOB: [89631139, 46986414, 74677422], // Dragão Branco de Olhos Azuis, Mago Negro, Dragão Negro de Olhos Vermelhos
  MRD: [70781052, 11901678, 71625222], // Caveira Invocada, Dragão Caveira Negro, Mago do Tempo
  MRL: [64631466, 53183600, 66516792], // Renunciado, Dragão Toon de Olhos Azuis, Dragão-Serpente da Noite
  PSV: [77585513, 78193831, 63519819], // Jinzo, Blader Notável, Restrição dos Mil Olhos
  LON: [31829185, 69140098, 49064413], // Necrofear das Trevas, Elfas Gêmeas, Demônio Mascarado
  IOC: [72989439, 82301904, 40737112]  // Soldado do Lustro Negro, Dragão Imperador do Caos, Mago Negro do Caos
};

const RARITY_CONFIG = {
  'Comum':        { price: 60,    sell: 5,   borderClass: 'rarity-border-common', tagColor: '#a8a29e' },
  'Rara':         { price: 450,   sell: 15,  borderClass: 'rarity-border-rare',   tagColor: '#e2e8f0' },
  'Super Rara':   { price: 1500,  sell: 40,  borderClass: 'rarity-border-super',  tagColor: '#38bdf8' },
  'Ultra Rara':   { price: 5000,  sell: 100, borderClass: 'rarity-border-ultra',  tagColor: '#fde047' },
  'Secreta Rara': { price: 15000, sell: 250, borderClass: 'rarity-border-secret', tagColor: '#d8b4fe' }
};

const FALLBACK_CARDS = [
  { id: 89631139, set: 'LOB', num: 1, name: 'Dragão Branco de Olhos Azuis', nameEn: 'Blue-Eyes White Dragon', type: 'Normal Monster', race: 'Dragon', attribute: 'LIGHT', atk: 3000, def: 2500, level: 8, rarity: 'Ultra Rara', desc: 'Este dragão lendário é uma poderosa máquina de destruição.' },
  { id: 46986414, set: 'LOB', num: 2, name: 'Mago Negro', nameEn: 'Dark Magician', type: 'Normal Monster', race: 'Spellcaster', attribute: 'DARK', atk: 2500, def: 2100, level: 7, rarity: 'Ultra Rara', desc: 'O mago definitivo em termos de ataque e defesa.' },
  { id: 74677422, set: 'LOB', num: 3, name: 'Red-Eyes B. Dragon', type: 'Normal Monster', race: 'Dragon', attribute: 'DARK', atk: 2400, def: 2000, level: 7, rarity: 'Ultra Rara', desc: 'Um dragão feroz com um ataque mortal.' },
  { id: 33396948, set: 'LOB', num: 4, name: 'Exodia, "O Proibido"', nameEn: 'Exodia the Forbidden One', type: 'Effect Monster', race: 'Spellcaster', attribute: 'DARK', atk: 1000, def: 1000, level: 3, rarity: 'Ultra Rara', desc: 'Se você tiver todas as 5 partes de Exodia na mão, você vence o duelo.' },
  { id: 91152256, set: 'LOB', num: 5, name: 'Guardião Celta', nameEn: 'Celtic Guardian', type: 'Normal Monster', race: 'Warrior', attribute: 'EARTH', atk: 1400, def: 1200, level: 4, rarity: 'Super Rara', desc: 'Um elfo que aprendeu a manejar a espada.' },
  { id: 5053103,  set: 'LOB', num: 6, name: 'Boi de Batalha', nameEn: 'Battle Ox', type: 'Normal Monster', race: 'Beast-Warrior', attribute: 'EARTH', atk: 1700, def: 1000, level: 4, rarity: 'Comum', desc: 'Um monstro com poder tremendo que destrói inimigos com seu machado.' },
  { id: 6368038,  set: 'LOB', num: 7, name: 'Gaia, o Cavaleiro Impetuoso', nameEn: 'Gaia The Fierce Knight', type: 'Normal Monster', race: 'Warrior', attribute: 'EARTH', atk: 2300, def: 2100, level: 7, rarity: 'Ultra Rara', desc: 'Um cavaleiro cujo cavalo galopa mais rápido que o vento.' },
  { id: 28279543, set: 'LOB', num: 8, name: 'Maldição do Dragão', nameEn: 'Curse of Dragon', type: 'Normal Monster', race: 'Dragon', attribute: 'DARK', atk: 2000, def: 1500, level: 5, rarity: 'Super Rara', desc: 'Um dragão maligno que invoca forças das trevas.' },
  { id: 83764718, set: 'LOB', num: 9, name: 'Reviver Monstro', nameEn: 'Monster Reborn', type: 'Spell Card', race: 'Normal', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Ultra Rara', desc: 'Escolha 1 monstro em qualquer Cemitério e invoque-o por Invocação-Especial.' },
  { id: 23995346, set: 'LOB', num: 10, name: 'Dragão Definitivo de Olhos Azuis', nameEn: 'Blue-Eyes Ultimate Dragon', type: 'Fusion Monster', race: 'Dragon', attribute: 'LIGHT', atk: 4500, def: 3800, level: 12, rarity: 'Secreta Rara', desc: 'Fusão suprema de três Dragões Brancos de Olhos Azuis.' },
  { id: 97590747, set: 'LOB', num: 11, name: 'La Jinn, o Gênio Místico da Lâmpada', nameEn: 'La Jinn the Mystical Genie of the Lamp', type: 'Normal Monster', race: 'Fiend', attribute: 'DARK', atk: 1800, def: 1000, level: 4, rarity: 'Comum', desc: 'Um gênio místico da lâmpada que obedece ao mestre.' },
  { id: 17985575, set: 'LOB', num: 12, name: 'Senhor de D.', nameEn: 'Lord of D.', type: 'Effect Monster', race: 'Spellcaster', attribute: 'DARK', atk: 1200, def: 1100, level: 4, rarity: 'Super Rara', desc: 'Nenhum jogador pode escolher monstros Dragão no campo como alvo de efeitos.' },
  { id: 43973174, set: 'LOB', num: 13, name: 'A Flauta para Invocar Dragões', nameEn: 'The Flute of Summoning Dragon', type: 'Spell Card', race: 'Normal', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Super Rara', desc: 'Invoque por Invocação-Especial até 2 monstros Dragão da sua mão.' },
  { id: 45231177, set: 'LOB', num: 14, name: 'Espadachim das Chamas', nameEn: 'Flame Swordsman', type: 'Fusion Monster', race: 'Warrior', attribute: 'FIRE', atk: 1800, def: 1600, level: 5, rarity: 'Super Rara', desc: 'Um espadachim lendário que ataca com chamas ardentes.' },
  { id: 53129443, set: 'LOB', num: 15, name: 'Buraco Negro', nameEn: 'Dark Hole', type: 'Spell Card', race: 'Normal', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Super Rara', desc: 'Destrói todos os monstros no campo.' },
  { id: 12580477, set: 'LOB', num: 16, name: 'Raigeki', type: 'Spell Card', race: 'Normal', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Super Rara', desc: 'Destrói todos os monstros que seu oponente controla.' },
  { id: 19523799, set: 'LOB', num: 17, name: 'Dian Keto, o Mestre da Cura', nameEn: 'Dian Keto the Cure Master', type: 'Spell Card', race: 'Normal', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Comum', desc: 'Aumenta seus Pontos de Vida em 1000.' },
  { id: 4206964,  set: 'LOB', num: 18, name: 'Buraco Armadilha', nameEn: 'Trap Hole', type: 'Trap Card', race: 'Normal', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Super Rara', desc: 'Quando seu oponente invoca um monstro com 1000 ou mais de ATK, destrua-o.' },

  { id: 70781052, set: 'MRD', num: 1, name: 'Caveira Invocada', nameEn: 'Summoned Skull', type: 'Normal Monster', race: 'Fiend', attribute: 'DARK', atk: 2500, def: 1200, level: 6, rarity: 'Ultra Rara', desc: 'Um demônio com poderes sombrios que usa relâmpagos.' },
  { id: 71625222, set: 'MRD', num: 2, name: 'Mago do Tempo', nameEn: 'Time Wizard', type: 'Effect Monster', race: 'Spellcaster', attribute: 'LIGHT', atk: 500, def: 400, level: 2, rarity: 'Ultra Rara', desc: 'Jogue uma moeda para avançar o tempo no campo.' },
  { id: 44095762, set: 'MRD', num: 3, name: 'Força do Espelho', nameEn: 'Mirror Force', type: 'Trap Card', race: 'Normal', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Ultra Rara', desc: 'Destrói todos os monstros em Posição de Ataque do oponente.' },
  { id: 4031928,  set: 'MRD', num: 4, name: 'Mudança de Opinião', nameEn: 'Change of Heart', type: 'Spell Card', race: 'Normal', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Ultra Rara', desc: 'Tome o controle de 1 monstro do oponente até o fim do turno.' },
  { id: 26202165, set: 'MRD', num: 5, name: 'Sangan', type: 'Effect Monster', race: 'Fiend', attribute: 'DARK', atk: 1000, def: 600, level: 3, rarity: 'Rara', desc: 'Quando enviado do campo ao cemitério, adicione 1 monstro com 1500 ou menos de ATK.' },
  { id: 40640057, set: 'MRD', num: 6, name: 'Kuriboh', type: 'Effect Monster', race: 'Fiend', attribute: 'DARK', atk: 300, def: 200, level: 1, rarity: 'Super Rara', desc: 'Descarte para reduzir o dano de batalha a 0.' },
  { id: 88819587, set: 'MRD', num: 7, name: 'Dragão Filhote', nameEn: 'Baby Dragon', type: 'Normal Monster', race: 'Dragon', attribute: 'WIND', atk: 1200, def: 700, level: 3, rarity: 'Comum', desc: 'Apesar de pequeno, possui um potencial oculto gigantesco.' },
  { id: 41462083, set: 'MRD', num: 8, name: 'Dragão Milenar', nameEn: 'Thousand Dragon', type: 'Fusion Monster', race: 'Dragon', attribute: 'WIND', atk: 2400, def: 2000, level: 7, rarity: 'Secreta Rara', desc: 'Evolução milenar de Baby Dragon sob a magia do Mago do Tempo.' },
  { id: 48305365, set: 'MRD', num: 9, name: 'Invasor do Machado', nameEn: 'Axe Raider', type: 'Normal Monster', race: 'Warrior', attribute: 'EARTH', atk: 1700, def: 1150, level: 4, rarity: 'Rara', desc: 'Um guerreiro feroz que maneja um machado pesado com destreza.' },
  { id: 76812113, set: 'MRD', num: 10, name: 'Lady Harpia', nameEn: 'Harpie Lady', type: 'Normal Monster', race: 'Winged Beast', attribute: 'WIND', atk: 1300, def: 1400, level: 4, rarity: 'Comum', desc: 'Criatura alada humana que corta os céus com garras afiadas.' },
  { id: 12206212, set: 'MRD', num: 11, name: 'Irmãs de Lady Harpia', nameEn: 'Harpie Lady Sisters', type: 'Effect Monster', race: 'Winged Beast', attribute: 'WIND', atk: 1950, def: 2100, level: 6, rarity: 'Super Rara', desc: 'O trio mortal das irmãs Harpia em formação de ataque.' },
  { id: 98434877, set: 'MRD', num: 12, name: 'Suijin', type: 'Effect Monster', race: 'Aqua', attribute: 'WATER', atk: 2500, def: 2400, level: 7, rarity: 'Super Rara', desc: 'Guardião ancestral das águas profundas.' },

  { id: 64631466, set: 'MRL', num: 1, name: 'Renunciado', nameEn: 'Relinquished', type: 'Ritual Monster', race: 'Spellcaster', attribute: 'DARK', atk: 0, def: 0, level: 1, rarity: 'Ultra Rara', desc: 'Absorve um monstro do oponente e assume seu ATK e DEF.' },
  { id: 53183600, set: 'MRL', num: 2, name: 'Dragão Toon de Olhos Azuis', nameEn: 'Blue-Eyes Toon Dragon', type: 'Toon Monster', race: 'Dragon', attribute: 'LIGHT', atk: 3000, def: 2500, level: 8, rarity: 'Secreta Rara', desc: 'Dragão Branco em versão Toon capaz de atacar diretamente.' },
  { id: 91842653, set: 'MRL', num: 3, name: 'Caveira Invocada Toon', nameEn: 'Toon Summoned Skull', type: 'Toon Monster', race: 'Fiend', attribute: 'DARK', atk: 2500, def: 1200, level: 6, rarity: 'Ultra Rara', desc: 'Caveira Invocada transformada pelo Mundo Toon de Pegasus.' },
  { id: 15259703, set: 'MRL', num: 4, name: 'Mundo Toon', nameEn: 'Toon World', type: 'Spell Card', race: 'Continuous', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Super Rara', desc: 'Ative pagando 1000 LP para liberar o reino dos monstros Toon.' },
  { id: 5318639,  set: 'MRL', num: 5, name: 'Tufão Espacial Místico', nameEn: 'Mystical Space Typhoon', type: 'Spell Card', race: 'Quick-Play', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Ultra Rara', desc: 'Destrói 1 Card de Magia ou Armadilha no campo.' },
  { id: 82432018, set: 'MRL', num: 6, name: 'Roubo Precipitado', nameEn: 'Snatch Steal', type: 'Spell Card', race: 'Equip', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Ultra Rara', desc: 'Equipe a um monstro do oponente para tomar controle dele.' },

  { id: 77585513, set: 'PSV', num: 1, name: 'Jinzo', type: 'Effect Monster', race: 'Machine', attribute: 'DARK', atk: 2400, def: 1500, level: 6, rarity: 'Secreta Rara', desc: 'Cards de Armadilha não podem ser ativados e seus efeitos são negados.' },
  { id: 78193831, set: 'PSV', num: 2, name: 'Blader Notável', nameEn: 'Buster Blader', type: 'Effect Monster', race: 'Warrior', attribute: 'EARTH', atk: 2600, def: 2300, level: 7, rarity: 'Ultra Rara', desc: 'Ganha 500 de ATK para cada monstro Dragão do oponente.' },
  { id: 63519819, set: 'PSV', num: 3, name: 'Restrição dos Mil Olhos', nameEn: 'Thousand-Eyes Restrict', type: 'Fusion Monster', race: 'Spellcaster', attribute: 'DARK', atk: 0, def: 0, level: 1, rarity: 'Ultra Rara', desc: 'Outros monstros no campo não podem mudar de posição nem atacar.' },
  { id: 423705,   set: 'PSV', num: 4, name: 'Gearfried, o Cavaleiro de Ferro', nameEn: 'Gearfried the Iron Knight', type: 'Effect Monster', race: 'Warrior', attribute: 'EARTH', atk: 1800, def: 1600, level: 4, rarity: 'Super Rara', desc: 'Cavaleiro blindado que destrói qualquer carta equipada a ele.' },
  { id: 97077563, set: 'PSV', num: 5, name: 'Chamado dos Assombrados', nameEn: 'Call of the Haunted', type: 'Trap Card', race: 'Continuous', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Ultra Rara', desc: 'Invoque por Invocação-Especial 1 monstro do seu Cemitério.' },

  { id: 31829185, set: 'LON', num: 1, name: 'Necrofear das Trevas', nameEn: 'Dark Necrofear', type: 'Effect Monster', race: 'Fiend', attribute: 'DARK', atk: 2200, def: 2800, level: 8, rarity: 'Ultra Rara', desc: 'Espírito sombrio que possui monstros inimigos.' },
  { id: 69140098, set: 'LON', num: 2, name: 'Elfos Gêmeos', nameEn: 'Gemini Elf', type: 'Normal Monster', race: 'Spellcaster', attribute: 'EARTH', atk: 1900, def: 900, level: 4, rarity: 'Secreta Rara', desc: 'Elfas gêmeas que atacam em perfeita sincronia.' },
  { id: 53582587, set: 'LON', num: 3, name: 'Tributo Torrencial', nameEn: 'Torrential Tribute', type: 'Trap Card', race: 'Normal', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Ultra Rara', desc: 'Quando um monstro é invocado, destrua todos os monstros no campo.' },
  { id: 56747793, set: 'LON', num: 4, name: 'Juntos Resistiremos', nameEn: 'United We Stand', type: 'Spell Card', race: 'Equip', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Ultra Rara', desc: 'O monstro equipado ganha 800 de ATK/DEF para cada monstro que você controla.' },

  { id: 72989439, set: 'IOC', num: 1, name: 'Soldado do Lustro Negro - Enviado do Princípio', nameEn: 'Black Luster Soldier - Envoy of the Beginning', type: 'Effect Monster', race: 'Warrior', attribute: 'LIGHT', atk: 3000, def: 2500, level: 8, rarity: 'Ultra Rara', desc: 'Pode banir um monstro ou atacar duas vezes seguidas.' },
  { id: 82301904, set: 'IOC', num: 2, name: 'Dragão Imperador do Caos - Enviado do Fim', nameEn: 'Chaos Emperor Dragon - Envoy of the End', type: 'Effect Monster', race: 'Dragon', attribute: 'DARK', atk: 3000, def: 2500, level: 8, rarity: 'Secreta Rara', desc: 'Envia todas as cartas das mãos e do campo ao cemitério causando dano.' },
  { id: 40737112, set: 'IOC', num: 3, name: 'Mago Negro do Caos', nameEn: 'Dark Magician of Chaos', type: 'Effect Monster', race: 'Spellcaster', attribute: 'DARK', atk: 2800, def: 2600, level: 8, rarity: 'Ultra Rara', desc: 'Recupera 1 Magia do Cemitério quando invocado.' },
  { id: 38033121, set: 'IOC', num: 4, name: 'Pequena Maga Negra', nameEn: 'Dark Magician Girl', type: 'Effect Monster', race: 'Spellcaster', attribute: 'DARK', atk: 2000, def: 1700, level: 6, rarity: 'Ultra Rara', desc: 'Ganha 300 de ATK para cada Dark Magician nos Cemitérios.' },
  { id: 34460851, set: 'LOB', num: 19, name: 'Manipulador de Chamas', nameEn: 'Flame Manipulator', type: 'Normal Monster', race: 'Spellcaster', attribute: 'FIRE', atk: 900, def: 1000, level: 3, rarity: 'Comum', desc: 'Mago que conjura mares de fogo contra seus inimigos.' },
  { id: 96851799, set: 'LOB', num: 20, name: 'Alma Hinotama', nameEn: 'Hinotama Soul', type: 'Normal Monster', race: 'Pyro', attribute: 'FIRE', atk: 600, def: 500, level: 2, rarity: 'Comum', desc: 'Uma esfera flamejante dotada de vontade própria.' },
  { id: 13429800, set: 'LOB', num: 21, name: 'Grande Tubarão Branco', nameEn: 'Great White', type: 'Normal Monster', race: 'Fish', attribute: 'WATER', atk: 1600, def: 800, level: 4, rarity: 'Comum', desc: 'Um tubarão branco gigante com mandíbulas devastadoras.' },
  { id: 66788016, set: 'LOB', num: 22, name: 'Fissura', nameEn: 'Fissure', type: 'Spell Card', race: 'Normal', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Rara', desc: 'Destrói o monstro com face para cima com menor ATK do oponente.' },
  { id: 55144522, set: 'LOB', num: 23, name: 'Pote da Ganância', nameEn: 'Pot of Greed', type: 'Spell Card', race: 'Normal', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Rara', desc: 'Compre 2 cards do seu Deck.' },
  { id: 54652250, set: 'LOB', num: 24, name: 'Inseto Devorador de Homens', nameEn: 'Man-Eater Bug', type: 'Flip Effect Monster', race: 'Insect', attribute: 'EARTH', atk: 450, def: 600, level: 2, rarity: 'Super Rara', desc: 'VIRE: Destrói 1 monstro no campo.' },
  { id: 23771716, set: 'MRD', num: 13, name: 'Peixe de 7 Cores', nameEn: '7 Colored Fish', type: 'Normal Monster', race: 'Fish', attribute: 'WATER', atk: 1800, def: 800, level: 4, rarity: 'Comum', desc: 'Peixe arco-íris raríssimo e veloz dos oceanos profundos.' },
  { id: 62340868, set: 'MRD', num: 14, name: 'Kazejin', type: 'Effect Monster', race: 'Spellcaster', attribute: 'WIND', atk: 2400, def: 2200, level: 7, rarity: 'Super Rara', desc: 'Guardião ancestral dos furacões e tempestades.' },
  { id: 25955164, set: 'MRD', num: 15, name: 'Sanga do Trovão', nameEn: 'Sanga of the Thunder', type: 'Effect Monster', race: 'Thunder', attribute: 'LIGHT', atk: 2600, def: 2200, level: 7, rarity: 'Super Rara', desc: 'Guardião ancestral dos raios e trovões.' },
  { id: 12607053, set: 'MRD', num: 16, name: 'Waboku', type: 'Trap Card', race: 'Normal', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Comum', desc: 'Reduz o dano de batalha sofrido neste turno a 0.' },
  { id: 31560081, set: 'MRD', num: 17, name: 'Maga da Fé', nameEn: 'Magician of Faith', type: 'Flip Effect Monster', race: 'Spellcaster', attribute: 'LIGHT', atk: 300, def: 400, level: 1, rarity: 'Rara', desc: 'VIRE: Adicione 1 Card de Magia do seu Cemitério à sua mão.' },
  { id: 34124316, set: 'MRL', num: 7, name: 'Jarro Cibernético', nameEn: 'Cyber Jar', type: 'Flip Effect Monster', race: 'Rock', attribute: 'DARK', atk: 900, def: 900, level: 3, rarity: 'Rara', desc: 'VIRE: Destrói todos os monstros no campo.' },
  { id: 79575620, set: 'LON', num: 5, name: 'Fada da Injeção Lily', nameEn: 'Injection Fairy Lily', type: 'Effect Monster', race: 'Spellcaster', attribute: 'EARTH', atk: 400, def: 1500, level: 3, rarity: 'Secreta Rara', desc: 'Durante o cálculo de dano, ganha 3000 de ATK.' },
  { id: 76067258, set: 'IOC', num: 5, name: 'Inferno', type: 'Effect Monster', race: 'Insect', attribute: 'FIRE', atk: 1100, def: 1900, level: 4, rarity: 'Comum', desc: 'Espírito elemental das chamas eternas.' },
  { id: 83968380, set: 'IOC', num: 6, name: 'Jarra da Ganância', nameEn: 'Jar of Greed', type: 'Trap Card', race: 'Normal', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Comum', desc: 'Compre 1 card do seu Deck.' },
  { id: 30113682, set: 'LOB', num: 25, name: 'Homem Juiz', nameEn: 'Judge Man', type: 'Normal Monster', race: 'Warrior', attribute: 'EARTH', atk: 2200, def: 1500, level: 6, rarity: 'Rara', desc: 'Este guerreiro da clava detesta perder e esmaga oponentes sem piedade.' },
  { id: 65458948, set: 'MRL', num: 8, name: 'Sereia Toon', nameEn: 'Toon Mermaid', type: 'Toon Monster', race: 'Aqua', attribute: 'WATER', atk: 1400, def: 1500, level: 4, rarity: 'Super Rara', desc: 'Sereia do Mundo Toon que pode ser invocada por Invocação-Especial.' },
  { id: 90219263, set: 'MRD', num: 18, name: 'Egotista Elegante', nameEn: 'Elegant Egotist', type: 'Spell Card', race: 'Normal', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Rara', desc: 'Se Harpie Lady estiver no campo, invoque Harpie Lady Sisters.' },
  { id: 18144506, set: 'PSV', num: 6, name: "Harpie's Feather Duster", type: 'Spell Card', race: 'Normal', attribute: '', atk: 0, def: 0, level: 0, rarity: 'Ultra Rara', desc: 'Destrói todos os Cards de Magia e Armadilha que seu oponente controla.' }
];

const CHARACTER_DECKS = [
  {
    id: 'yugi_muto',
    character: 'Starter Deck: Yugi (SDY)',
    title: 'Baralho Inicial Clássico do Yugi (15 Cartas)',
    rewardPacks: 6,
    cards: [
      { id: 46986414, name: 'Dark Magician' },
      { id: 70781052, name: 'Summoned Skull' },
      { id: 6368038,  name: 'Gaia The Fierce Knight' },
      { id: 28279543, name: 'Curse of Dragon' },
      { id: 91152256, name: 'Celtic Guardian' },
      { id: 40640057, name: 'Kuriboh' },
      { id: 54652250, name: 'Man-Eater Bug' },
      { id: 26202165, name: 'Sangan' },
      { id: 31560081, name: 'Magician of Faith' },
      { id: 83764718, name: 'Monster Reborn' },
      { id: 4031928,  name: 'Change of Heart' },
      { id: 53129443, name: 'Dark Hole' },
      { id: 66788016, name: 'Fissure' },
      { id: 19523799, name: 'Dian Keto the Cure Master' },
      { id: 4206964,  name: 'Trap Hole' }
    ]
  },
  {
    id: 'seto_kaiba',
    character: 'Starter Deck: Kaiba (SDK)',
    title: 'Baralho Inicial Clássico do Kaiba (15 Cartas)',
    rewardPacks: 6,
    cards: [
      { id: 89631139, name: 'Blue-Eyes White Dragon' },
      { id: 5053103,  name: 'Battle Ox' },
      { id: 97590747, name: 'La Jinn the Mystical Genie of the Lamp' },
      { id: 17985575, name: 'Lord of D.' },
      { id: 43973174, name: 'The Flute of Summoning Dragon' },
      { id: 30113682, name: 'Judge Man' },
      { id: 23771716, name: '7 Colored Fish' },
      { id: 13429800, name: 'Great White' },
      { id: 69140098, name: 'Gemini Elf' },
      { id: 83764718, name: 'Monster Reborn' },
      { id: 53129443, name: 'Dark Hole' },
      { id: 66788016, name: 'Fissure' },
      { id: 12580477, name: 'Raigeki' },
      { id: 4206964,  name: 'Trap Hole' },
      { id: 12607053, name: 'Waboku' }
    ]
  },
  {
    id: 'joey_wheeler',
    character: 'Starter Deck: Joey (SDJ)',
    title: 'Baralho Inicial Clássico do Joey (15 Cartas)',
    rewardPacks: 5,
    cards: [
      { id: 74677422, name: 'Red-Eyes B. Dragon' },
      { id: 71625222, name: 'Time Wizard' },
      { id: 88819587, name: 'Baby Dragon' },
      { id: 41462083, name: 'Thousand Dragon' },
      { id: 45231177, name: 'Flame Swordsman' },
      { id: 423705,   name: 'Gearfried the Iron Knight' },
      { id: 48305365, name: 'Axe Raider' },
      { id: 77585513, name: 'Jinzo' },
      { id: 34460851, name: 'Flame Manipulator' },
      { id: 96851799, name: 'Hinotama Soul' },
      { id: 82432018, name: 'Snatch Steal' },
      { id: 56747793, name: 'United We Stand' },
      { id: 66788016, name: 'Fissure' },
      { id: 12607053, name: 'Waboku' },
      { id: 83968380, name: 'Jar of Greed' }
    ]
  },
  {
    id: 'maximillion_pegasus',
    character: 'Starter Deck: Pegasus (SDP)',
    title: 'Baralho Inicial Clássico do Pegasus (15 Cartas)',
    rewardPacks: 5,
    cards: [
      { id: 64631466, name: 'Relinquished' },
      { id: 63519819, name: 'Thousand-Eyes Restrict' },
      { id: 53183600, name: 'Blue-Eyes Toon Dragon' },
      { id: 91842653, name: 'Toon Summoned Skull' },
      { id: 15259703, name: 'Toon World' },
      { id: 65458948, name: 'Toon Mermaid' },
      { id: 34124316, name: 'Cyber Jar' },
      { id: 31560081, name: 'Magician of Faith' },
      { id: 54652250, name: 'Man-Eater Bug' },
      { id: 5318639,  name: 'Mystical Space Typhoon' },
      { id: 55144522, name: 'Pot of Greed' },
      { id: 4031928,  name: 'Change of Heart' },
      { id: 53129443, name: 'Dark Hole' },
      { id: 4206964,  name: 'Trap Hole' },
      { id: 12607053, name: 'Waboku' }
    ]
  },
  {
    id: 'yugi_evolution',
    character: 'Starter Deck: Yugi Evolution (SYE)',
    title: 'Evolução do Rei dos Jogos & Caos (15 Cartas)',
    rewardPacks: 8,
    cards: [
      { id: 72989439, name: 'Black Luster Soldier - Envoy of the Beginning' },
      { id: 46986414, name: 'Dark Magician' },
      { id: 38033121, name: 'Dark Magician Girl' },
      { id: 40737112, name: 'Dark Magician of Chaos' },
      { id: 78193831, name: 'Buster Blader' },
      { id: 33396948, name: 'Exodia the Forbidden One' },
      { id: 70781052, name: 'Summoned Skull' },
      { id: 40640057, name: 'Kuriboh' },
      { id: 26202165, name: 'Sangan' },
      { id: 55144522, name: 'Pot of Greed' },
      { id: 83764718, name: 'Monster Reborn' },
      { id: 5318639,  name: 'Mystical Space Typhoon' },
      { id: 4031928,  name: 'Change of Heart' },
      { id: 44095762, name: 'Mirror Force' },
      { id: 97077563, name: 'Call of the Haunted' }
    ]
  },
  {
    id: 'kaiba_evolution',
    character: 'Starter Deck: Kaiba Evolution (SKE)',
    title: 'Evolução do Dragão Branco & Imperador (15 Cartas)',
    rewardPacks: 8,
    cards: [
      { id: 89631139, name: 'Blue-Eyes White Dragon' },
      { id: 23995346, name: 'Blue-Eyes Ultimate Dragon' },
      { id: 82301904, name: 'Chaos Emperor Dragon - Envoy of the End' },
      { id: 17985575, name: 'Lord of D.' },
      { id: 43973174, name: 'The Flute of Summoning Dragon' },
      { id: 69140098, name: 'Gemini Elf' },
      { id: 97590747, name: 'La Jinn the Mystical Genie of the Lamp' },
      { id: 5053103,  name: 'Battle Ox' },
      { id: 30113682, name: 'Judge Man' },
      { id: 12580477, name: 'Raigeki' },
      { id: 5318639,  name: 'Mystical Space Typhoon' },
      { id: 55144522, name: 'Pot of Greed' },
      { id: 53582587, name: 'Torrential Tribute' },
      { id: 97077563, name: 'Call of the Haunted' },
      { id: 44095762, name: 'Mirror Force' }
    ]
  },
  {
    id: 'mai_valentine',
    character: 'Deck Temático: Mai Valentine',
    title: 'Esquadrão das Harpias & Ventos (15 Cartas)',
    rewardPacks: 5,
    cards: [
      { id: 76812113, name: 'Harpie Lady' },
      { id: 12206212, name: 'Harpie Lady Sisters' },
      { id: 90219263, name: 'Elegant Egotist' },
      { id: 18144506, name: "Harpie's Feather Duster" },
      { id: 44095762, name: 'Mirror Force' },
      { id: 5318639,  name: 'Mystical Space Typhoon' },
      { id: 88819587, name: 'Baby Dragon' },
      { id: 62340868, name: 'Kazejin' },
      { id: 23771716, name: '7 Colored Fish' },
      { id: 13429800, name: 'Great White' },
      { id: 4031928,  name: 'Change of Heart' },
      { id: 4206964,  name: 'Trap Hole' },
      { id: 12607053, name: 'Waboku' },
      { id: 56747793, name: 'United We Stand' },
      { id: 83764718, name: 'Monster Reborn' }
    ]
  },
  {
    id: 'bakura_ryou',
    character: 'Deck Temático: Yami Bakura',
    title: 'Labirinto dos Pesadelos & Trevas (15 Cartas)',
    rewardPacks: 6,
    cards: [
      { id: 31829185, name: 'Dark Necrofear' },
      { id: 34124316, name: 'Cyber Jar' },
      { id: 26202165, name: 'Sangan' },
      { id: 54652250, name: 'Man-Eater Bug' },
      { id: 79575620, name: 'Injection Fairy Lily' },
      { id: 98434877, name: 'Suijin' },
      { id: 62340868, name: 'Kazejin' },
      { id: 25955164, name: 'Sanga of the Thunder' },
      { id: 76067258, name: 'Inferno' },
      { id: 4031928,  name: 'Change of Heart' },
      { id: 53129443, name: 'Dark Hole' },
      { id: 82432018, name: 'Snatch Steal' },
      { id: 53582587, name: 'Torrential Tribute' },
      { id: 97077563, name: 'Call of the Haunted' },
      { id: 83968380, name: 'Jar of Greed' }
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
  { id: 'type_trap',  icon: '🪤', label: 'Mestre das Armadilhas',  unit: 'Armadilhas únicas',        tiers: [5, 15, 30, 50] },
  { id: 'special_fg', icon: '💎', label: 'Caçador Especial (H/F/G)', unit: 'edições especiais únicas', tiers: [3, 10, 25, 50] },
  { id: 'duels_won',  icon: '⚔️', label: 'Gladiador da Arena',     unit: 'duelos vencidos',          tiers: [5, 25, 75, 200] },
  { id: 'packs_open', icon: '📦', label: 'Abridor de Relíquias',   unit: 'boosters abertos',         tiers: [10, 50, 150, 500] }
];

const CAMPAIGN_BOSSES = [
  { id: 0,  name: 'Simon Muran',         title: 'Guardião do Palácio',        reward: 160,  lp: 5500,  maxDeckPower: 7000,  portrait: 'assets/bosses/boss_0.png',        aceIds: [91152256, 5053103, 19523799] },
  { id: 1,  name: 'Rex Raptor',          title: 'Mestre dos Dinossauros',     reward: 200,  lp: 6000,  maxDeckPower: 7600,  portrait: 'assets/bosses/boss_1.png',        aceIds: [5053103, 28279543, 66788016] },
  { id: 2,  name: 'Weevil Underwood',    title: 'Senhor dos Insetos',         reward: 230,  lp: 6500,  maxDeckPower: 8200,  portrait: 'assets/bosses/boss_weevil.png',   aceIds: [54652250, 4206964, 12607053] },
  { id: 3,  name: 'Mai Valentine',       title: 'Rainha das Harpias',         reward: 270,  lp: 7000,  maxDeckPower: 8600,  portrait: 'assets/bosses/boss_2.png',        aceIds: [76812113, 12206212, 18144506] },
  { id: 4,  name: 'Bandit Keith',        title: 'Mestre das Máquinas',        reward: 310,  lp: 7200,  maxDeckPower: 9600,  portrait: 'assets/bosses/boss_keith.png',    aceIds: [70781052, 5318639, 6368038] },
  { id: 5,  name: 'Shadi',               title: 'Guardião das Relíquias',     reward: 350,  lp: 7500,  maxDeckPower: 9800,  portrait: 'assets/bosses/boss_3.png',        aceIds: [64631466, 4031928, 31560081] },
  { id: 6,  name: 'Bakura',              title: 'Portador do Anel',           reward: 390,  lp: 7800,  maxDeckPower: 10200, portrait: 'assets/bosses/boss_bakura.png',   aceIds: [31829185, 34124316, 26202165] },
  { id: 7,  name: 'Isis',                title: 'Sacerdotisa da Água',        reward: 440,  lp: 8000,  maxDeckPower: 10400, portrait: 'assets/bosses/boss_isis.png',     aceIds: [23771716, 13429800, 44095762] },
  { id: 8,  name: 'Priest Seto',         title: 'Sacerdote Real',             reward: 500,  lp: 8000,  maxDeckPower: 10800, portrait: 'assets/bosses/boss_4.png',        aceIds: [89631139, 30113682, 97590747] },
  { id: 9,  name: 'High Mage Anubisius', title: 'Mago da Floresta',           reward: 560,  lp: 8500,  maxDeckPower: 11200, portrait: 'assets/bosses/boss_5.png',        aceIds: [69140098, 56747793, 78193831] },
  { id: 10, name: 'High Mage Secmeton',  title: 'Mago do Oceano',             reward: 620,  lp: 8500,  maxDeckPower: 11600, portrait: 'assets/bosses/boss_secmeton.png', aceIds: [53582587, 65458948, 83764718] },
  { id: 11, name: 'High Mage Atenza',    title: 'Mago da Montanha',           reward: 700,  lp: 9000,  maxDeckPower: 12000, portrait: 'assets/bosses/boss_6.png',        aceIds: [74677422, 62340868, 12580477] },
  { id: 12, name: 'High Mage Martis',    title: 'Mago do Deserto',            reward: 780,  lp: 9000,  maxDeckPower: 12400, portrait: 'assets/bosses/boss_martis.png',   aceIds: [77585513, 25955164, 97077563] },
  { id: 13, name: 'High Mage Kepura',    title: 'Grão-Mago das Trevas',       reward: 900,  lp: 9500,  maxDeckPower: 12800, portrait: 'assets/bosses/boss_7.png',        aceIds: [40737112, 63519819, 53129443] },
  { id: 14, name: 'Heishin',             title: 'Supremo Sacerdote Sombrio',  reward: 1250, lp: 10000, maxDeckPower: 13500, portrait: 'assets/bosses/boss_8.png',        aceIds: [72989439, 89631139, 44095762] },
  { id: 15, name: 'DarkNite',            title: 'Imperador das Trevas',       reward: 2000, lp: 12000, maxDeckPower: 14500, portrait: 'assets/bosses/boss_9.png',        aceIds: [82301904, 89631139, 72989439] }
];

// Decks fixos de 30 cartas inspirados em Yu-Gi-Oh! Forbidden Memories para cada um dos 16 chefes
const CAMPAIGN_BOSS_DECKS = {
  // 0. Simon Muran (Guardião do Palácio — intro acessível, Guerreiros/Bestas clássicos)
  0: [
    91152256, 91152256, 91152256, 5053103, 5053103, 13039848, 13039848, 76184692, 76184692, 93221206,
    93221206, 87796900, 87796900, 88819587, 88819587, 55444629, 55444629, 20277860, 20277860, 73481154,
    28279543, 45231177, 19523799, 19523799, 61854111, 61854111, 86318356, 66788016, 4206964, 12607053
  ],
  // 1. Rex Raptor (Dinossauros + Terra Árida + Temperatura Corporal)
  1: [
    1784619, 1784619, 1784619, 2671330, 2671330, 2671330, 79870141, 79870141, 79870141, 45894482,
    45894482, 40374923, 40374923, 5053103, 5053103, 76909279, 76909279, 65287621, 65287621, 38670435,
    38670435, 23424603, 23424603, 51267887, 51267887, 51267887, 66788016, 66788016, 4206964, 12607053
  ],
  // 2. Weevil Underwood (Insetos + Floresta + Armadura Canhão Laser)
  2: [
    16587243, 16587243, 16587243, 84620194, 84620194, 84620194, 3134241, 3134241, 84834865, 84834865,
    54652250, 54652250, 94773007, 94773007, 94773007, 37957847, 37957847, 58818411, 58818411, 14141448,
    14141448, 87430998, 87430998, 77007920, 77007920, 77007920, 66788016, 4206964, 4206964, 12607053
  ],
  // 3. Mai Valentine (Harpias & Bestas Aladas + Montanha + Vento Seguidor + Corrente de Ar)
  3: [
    76812113, 76812113, 76812113, 30532390, 30532390, 30532390, 41396436, 41396436, 12800777, 12800777,
    30914564, 30914564, 10202894, 10202894, 12206212, 12206212, 12206212, 20624263, 74703140, 74703140,
    50913601, 45778932, 98252586, 98252586, 98252586, 65169794, 66788016, 4206964, 4206964, 12607053
  ],
  // 4. Bandit Keith (Máquinas + Fábrica de Conversão + 7 Completados + Dragão Revólver)
  4: [
    47879985, 47879985, 47879985, 2311603, 2311603, 99050989, 99050989, 58314394, 58314394, 64342551,
    64342551, 90908427, 90908427, 3797883, 3797883, 87322377, 87322377, 99551425, 81480460, 81480460,
    70781052, 25769732, 25769732, 86198326, 86198326, 5318639, 66788016, 4206964, 4206964, 12607053
  ],
  // 5. Shadi (Magos + Renunciado + Yami + Livro das Artes Secretas)
  5: [
    21417692, 21417692, 69140098, 69140098, 88240808, 88240808, 93013676, 93013676, 93221206, 93221206,
    9596126, 9596126, 46986414, 46986414, 2504891, 64631466, 64631466, 64631466, 62340868, 59197169,
    59197169, 91595718, 91595718, 83746708, 4031928, 55144522, 66788016, 4206964, 4206964, 12607053
  ],
  // 6. Bakura (Demônios + Necrofear + Yami + Zona de Plasma + Energia das Trevas)
  6: [
    96890582, 96890582, 12953226, 12953226, 71107816, 71107816, 91996584, 91996584, 24611934, 24611934,
    26202165, 26202165, 34124316, 34124316, 11761845, 11761845, 70781052, 70781052, 31829185, 31829185,
    56647086, 59197169, 18161786, 4614116, 4614116, 4031928, 83764718, 66788016, 4206964, 53582587
  ],
  // 7. Isis (Água/Peixe/Aqua + Umi + Umiiruka + Força do Espelho)
  7: [
    23771716, 23771716, 23771716, 54579801, 54579801, 46534755, 46534755, 40916023, 40916023, 13429800,
    13429800, 85802526, 85802526, 78060096, 78060096, 67371383, 67371383, 98434877, 91782219, 37721209,
    22702055, 82999629, 77027445, 77027445, 66788016, 55144522, 83764718, 44095762, 4206964, 12607053
  ],
  // 8. Priest Seto (Dragão Branco + La Jinn + Homem Juiz + Tesouro do Dragão + Montanha)
  8: [
    97590747, 97590747, 97590747, 5053103, 5053103, 69140098, 69140098, 17985575, 17985575, 17881964,
    17881964, 87564352, 87564352, 30113682, 30113682, 28279543, 39111158, 39111158, 89631139, 89631139,
    89631139, 50913601, 1435851, 1435851, 40619825, 66788016, 83764718, 53129443, 44095762, 4206964
  ],
  // 9. High Mage Anubisius (Mago da Floresta — Bestas/Guerreiros + Floresta + Poder de Gaia)
  9: [
    39168895, 39168895, 39168895, 79182538, 79182538, 21340051, 21340051, 69140098, 69140098, 59784896,
    59784896, 76909279, 76909279, 77121851, 77121851, 49888191, 49888191, 78193831, 78193831, 42129512,
    42129512, 87430998, 56594520, 40619825, 40619825, 56747793, 83764718, 53129443, 44095762, 53582587
  ],
  // 10. High Mage Secmeton (Mago do Oceano — Daedalus + Suijin + Umiiruka + Tributo Torrencial)
  10: [
    23771716, 23771716, 23771716, 54579801, 54579801, 40916023, 40916023, 46534755, 46534755, 13429800,
    78060096, 78060096, 78060096, 67371383, 67371383, 98434877, 98434877, 91782219, 91782219, 37721209,
    37721209, 82999629, 82999629, 40619825, 55144522, 83764718, 12580477, 53582587, 53582587, 44095762
  ],
  // 11. High Mage Atenza (Mago da Montanha — Dragões & Trovão + Duas Cabeças + Dragão Caveira Negro)
  11: [
    30532390, 30532390, 69140098, 69140098, 84926738, 84926738, 17881964, 17881964, 9653271, 9653271,
    74677422, 74677422, 62340868, 62340868, 25955164, 25955164, 54752875, 54752875, 11901678, 11901678,
    89631139, 50913601, 1435851, 40619825, 40619825, 12580477, 83764718, 55144522, 44095762, 53582587
  ],
  // 12. High Mage Martis (Mago do Deserto — Jinzo + Sanga + Tyranno + Dragão Revólver + Megamorfo)
  12: [
    47606319, 47606319, 65475294, 65475294, 423705, 423705, 76305638, 76305638, 39168895, 39168895,
    57281778, 57281778, 77585513, 77585513, 77585513, 38670435, 38670435, 81480460, 81480460, 25955164,
    25955164, 23424603, 40619825, 40619825, 22046459, 12580477, 53129443, 83764718, 97077563, 44095762
  ],
  // 13. High Mage Kepura (Grão-Mago das Trevas — Mago Negro do Caos + Demônio Mascarado + Restrição)
  13: [
    21417692, 21417692, 96890582, 96890582, 69140098, 69140098, 88240808, 88240808, 63519819, 63519819,
    70781052, 70781052, 46986414, 46986414, 2504891, 2504891, 40737112, 40737112, 56647086, 49064413,
    49064413, 18161786, 83746708, 40619825, 12580477, 53129443, 4031928, 83764718, 44095762, 53582587
  ],
  // 14. Heishin (Supremo Sacerdote Sombrio — Guardião do Portão 3750 + Dragão Caveira Negro + BLS + BEWD)
  14: [
    39168895, 39168895, 65475294, 65475294, 96890582, 96890582, 69140098, 69140098, 70781052, 70781052,
    77585513, 77585513, 54752875, 54752875, 89631139, 89631139, 72989439, 72989439, 11901678, 49064413,
    25833572, 25833572, 12580477, 53129443, 4031928, 55144522, 83764718, 40619825, 56747793, 44095762
  ],
  // 15. DarkNite (Imperador das Trevas — Dragão Definitivo 4500 + Guardião do Portão 3750 + Caos + BLS + BEWD)
  15: [
    39168895, 39168895, 65475294, 65475294, 96890582, 96890582, 69140098, 69140098, 77585513, 77585513,
    54752875, 40737112, 89631139, 89631139, 72989439, 72989439, 82301904, 82301904, 11901678, 49064413,
    25833572, 23995346, 23995346, 12580477, 53129443, 4031928, 55144522, 83764718, 56747793, 44095762
  ]
};

const ARENA_CHALLENGES = [
  {
    id: 'ch_rookie',
    icon: '🪶',
    name: 'Prova dos Iniciantes',
    desc: 'Monte um deck tático de baixo poder (até 6.800 DP).',
    maxDeckPower: 6800,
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
    desc: 'Mín. 8 monstros de FOGO • Poder Máx. 8.200 DP.',
    maxDeckPower: 8200,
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
    desc: 'Mín. 8 monstros de ÁGUA • Poder Máx. 8.200 DP.',
    maxDeckPower: 8200,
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
    desc: 'Mín. 8 monstros de TERRA • Poder Máx. 9.200 DP.',
    maxDeckPower: 9200,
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
    desc: 'Mín. 8 monstros de VENTO • Poder Máx. 9.200 DP.',
    maxDeckPower: 9200,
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
    desc: 'Mín. 8 monstros de LUZ • Poder Máx. 10.800 DP.',
    maxDeckPower: 10800,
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
    desc: 'Mín. 8 monstros de TREVAS • Poder Máx. 10.800 DP.',
    maxDeckPower: 10800,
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
    desc: 'Apenas monstros de até 4 ★ • Poder Máx. 7.400 DP.',
    maxDeckPower: 7400,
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
  77585513: 'Enquanto estiver no campo, bloqueia e nega todas as Armadilhas.',
  40640057: 'Na mão, descarta-se automaticamente para anular dano letal ou ≥ 1200 LP.',
  38033121: 'Ganha +300 ATK para cada Dark Magician / DMoC nos Cemitérios.',
  78193831: 'Ganha +500 ATK para cada Dragão no campo ou Cemitério rival.',
  64631466: 'Ao invocar, absorve o monstro rival mais forte e soma seu ATK/DEF.',
  63519819: 'Ao invocar, absorve o monstro rival mais forte e soma seu ATK/DEF.',
  71625222: 'Ao invocar, joga a moeda: 50% destrói todos os rivais; 50% se destrói (-500 LP).',
  54652250: 'VIRE (DEF): ao ser destruído em defesa, destrói o monstro atacante mais forte.',
  34124316: 'VIRE (DEF): ao ser destruído em defesa, destrói todos os monstros no campo.'
};

function getDuelMonsterEffect(card) {
  if (!card) return '';
  if (DUEL_MONSTER_EFFECTS[card.id]) return DUEL_MONSTER_EFFECTS[card.id];
  const n = String(card.name || '');
  if (n === 'Jinzo') return DUEL_MONSTER_EFFECTS[77585513];
  if (n === 'Kuriboh') return DUEL_MONSTER_EFFECTS[40640057];
  if (n === 'Dark Magician Girl') return DUEL_MONSTER_EFFECTS[38033121];
  if (n === 'Buster Blader') return DUEL_MONSTER_EFFECTS[78193831];
  return '';
}
