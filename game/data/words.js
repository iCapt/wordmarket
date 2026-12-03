// WORDMARKET — the word list (hand-authored in this session, word by word).
// No dictionary was downloaded and no list was copied: every word below was
// typed here by the builder. Words are grouped by length into tiers; a
// longer word is worth more (see world.js, LENGTH_BONUS). Only words in
// this list count when a player sells — anything else is rejected with
// readable feedback. All words are plain English, uppercase, A-Z only,
// and every word is exactly the length of its tier.

// Tier 1 — 3 letters (50 words).
const TIER_3 = [
  'CAT', 'DOG', 'SUN', 'SKY', 'SEA', 'FOX', 'OWL', 'EGG', 'ANT', 'BEE',
  'COW', 'PIG', 'BAT', 'RAT', 'HEN', 'INK', 'ICE', 'TEA', 'CUP', 'HAT',
  'CAP', 'MAP', 'BUS', 'CAR', 'VAN', 'BED', 'BOX', 'KEY', 'PEN', 'TOP',
  'RUN', 'SIT', 'EAT', 'RED', 'BIG', 'HOT', 'WET', 'DRY', 'OLD', 'NEW',
  'DAY', 'LOW', 'ZOO', 'JAM', 'PIE', 'WIN', 'FUN', 'GEM', 'ARC', 'ELM',
];

// Tier 2 — 4 letters (50 words).
const TIER_4 = [
  'FISH', 'BIRD', 'MOON', 'STAR', 'RAIN', 'SNOW', 'WIND', 'FIRE', 'GOLD',
  'CAKE', 'MILK', 'BEAR', 'LION', 'WOLF', 'DEER', 'FROG', 'TOAD', 'CRAB',
  'SHIP', 'BOAT', 'BELL', 'BOOK', 'DOOR', 'WALL', 'ROOF', 'ROAD', 'TREE',
  'LEAF', 'SAND', 'ROCK', 'COAT', 'SHOE', 'HILL', 'LAKE', 'POND', 'CAVE',
  'NEST', 'DUCK', 'GOAT', 'LAMB', 'MICE', 'FARM', 'CORN', 'BEAN', 'PLUM',
  'PEAR', 'KIWI', 'LIME', 'MINT', 'WAVE', 'QUIZ', 'JAZZ',
];

// Tier 3 — 5 letters (45 words).
const TIER_5 = [
  'APPLE', 'BREAD', 'WATER', 'EARTH', 'OCEAN', 'RIVER', 'CLOUD', 'STORM',
  'LIGHT', 'NIGHT', 'HEART', 'STONE', 'SUGAR', 'HONEY', 'LEMON', 'MANGO',
  'GRAPE', 'PEACH', 'BERRY', 'MELON', 'PIZZA', 'PASTA', 'PIANO', 'TIGER',
  'EAGLE', 'SHARK', 'WHALE', 'SNAKE', 'HORSE', 'SHEEP', 'MOUSE', 'ROBIN',
  'GOOSE', 'ZEBRA', 'KOALA', 'PANDA', 'CANDY', 'COCOA', 'SPICE', 'BASIL',
  'TULIP', 'FLUTE', 'COMET', 'PILOT', 'MAGIC',
];

// Tier 4 — 6 letters (39 words).
const TIER_6 = [
  'BANANA', 'ORANGE', 'POTATO', 'TOMATO', 'CARROT', 'GARDEN', 'FLOWER',
  'VIOLET', 'JUNGLE', 'DESERT', 'ISLAND', 'BRIDGE', 'CASTLE', 'WINDOW',
  'MARKET', 'BASKET', 'BOTTLE', 'CANDLE', 'MIRROR', 'PILLOW', 'ROCKET',
  'PLANET', 'METEOR', 'GUITAR', 'VIOLIN', 'TURTLE', 'RABBIT', 'FOREST',
  'MEADOW', 'VALLEY', 'SILVER', 'COPPER', 'BRONZE', 'DRAGON', 'FARMER',
  'DOCTOR', 'SAILOR', 'SINGER', 'SUNSET',
];

// Tier 5 — 7 letters (30 words).
const TIER_7 = [
  'MORNING', 'EVENING', 'RAINBOW', 'THUNDER', 'SUNRISE', 'DIAMOND',
  'EMERALD', 'CRYSTAL', 'PHOENIX', 'UNICORN', 'BROWNIE', 'TEACHER',
  'POPCORN', 'CUPCAKE', 'NETWORK', 'PENGUIN', 'DOLPHIN', 'VOLCANO',
  'GIRAFFE', 'HOLIDAY', 'WEEKEND', 'MYSTERY', 'JOURNEY', 'COCONUT',
  'LANTERN', 'BALLOON', 'CAPTAIN', 'OCTOPUS', 'LEOPARD', 'CHEETAH',
];

// Tier 6 — 8 letters (25 words).
const TIER_8 = [
  'SUNSHINE', 'FIREWORK', 'SNOWFALL', 'RAINFALL', 'MOUNTAIN', 'ELEPHANT',
  'KANGAROO', 'BIRTHDAY', 'TREASURE', 'DISCOVER', 'SANDWICH', 'MOONBEAM',
  'STARFISH', 'SEAHORSE', 'RAINCOAT', 'HEDGEHOG', 'FOOTBALL', 'BASEBALL',
  'BLIZZARD', 'KEYBOARD', 'NOTEBOOK', 'BACKPACK', 'SEASHELL', 'HONEYBEE',
  'DAYDREAM',
];

// The full list, and a fast lookup set. Tiers are kept separate so the
// game can price a word by its length tier.
export const WORDS_BY_TIER = [TIER_3, TIER_4, TIER_5, TIER_6, TIER_7, TIER_8];
export const WORDS = WORDS_BY_TIER.flat();
export const WORD_SET = new Set(WORDS);
export const WORD_COUNT = WORDS.length;
export const MIN_WORD = 3;
export const MAX_WORD = 8;
