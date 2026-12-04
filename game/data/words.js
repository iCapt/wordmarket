// WORDMARKET — the word list (hand-authored in this session, word by word).
// No dictionary was downloaded and no list was copied: every word below was
// typed here by the builder. Words are grouped by length into tiers; a
// longer word is worth more (see world.js, LENGTH_BONUS). Only words in
// this list count when a player sells — anything else is rejected with
// readable feedback. All words are plain English, uppercase, A-Z only,
// and every word is exactly the length of its tier.

// Tier 1 — 3 letters (275 words).
const TIER_3 = [
  'ACT', 'ADD', 'AID', 'AIM', 'ANT', 'APE',
  'ARC', 'ARK', 'ASH', 'ASK', 'ATE', 'BAR',
  'BAT', 'BED', 'BEE', 'BEG', 'BET', 'BID',
  'BIG', 'BIN', 'BIT', 'BOG', 'BOO', 'BOW',
  'BOX', 'BUG', 'BUS', 'BUY', 'CAB', 'CAN',
  'CAP', 'CAR', 'CAT', 'COG', 'COO', 'COP',
  'COW', 'CRY', 'CUE', 'CUP', 'CUT', 'DAM',
  'DAY', 'DID', 'DIE', 'DIG', 'DIM', 'DIN',
  'DIP', 'DOG', 'DOT', 'DRY', 'DYE', 'EAT',
  'EBB', 'EEL', 'EGG', 'ELK', 'ELM', 'END',
  'EYE', 'FAN', 'FED', 'FIB', 'FIG', 'FIN',
  'FIT', 'FIX', 'FLY', 'FOE', 'FOG', 'FOX',
  'FRY', 'FUN', 'GAB', 'GAG', 'GAP', 'GAS',
  'GEM', 'GET', 'GIG', 'GIN', 'GNU', 'GOT',
  'GUM', 'GUN', 'GUT', 'GUY', 'GYM', 'HAM',
  'HAT', 'HAY', 'HEN', 'HEW', 'HIP', 'HIT',
  'HOE', 'HOG', 'HOP', 'HOT', 'HUG', 'HUM',
  'HUT', 'ICE', 'ILL', 'IMP', 'INK', 'INN',
  'IRK', 'IVY', 'JAB', 'JAM', 'JAR', 'JAW',
  'JET', 'JIG', 'JOB', 'JOG', 'JOY', 'JUG',
  'KEG', 'KEY', 'KID', 'KIP', 'KIT', 'LAG',
  'LAP', 'LAY', 'LED', 'LEG', 'LET', 'LID',
  'LIE', 'LIP', 'LOG', 'LOP', 'LOW', 'MAD',
  'MAN', 'MAP', 'MAR', 'MAT', 'MET', 'MEW',
  'MIX', 'MOB', 'MOO', 'MOP', 'MOW', 'MUD',
  'MUG', 'NAG', 'NAP', 'NET', 'NEW', 'NIB',
  'NIP', 'NIT', 'NOD', 'NUT', 'OAK', 'OAR',
  'ODD', 'OIL', 'OLD', 'OPT', 'ORB', 'ORC',
  'OUT', 'OWL', 'OWN', 'PAD', 'PAN', 'PAT',
  'PAW', 'PAY', 'PEG', 'PEN', 'PET', 'PIE',
  'PIG', 'PIN', 'PIP', 'PIT', 'PLY', 'POD',
  'POP', 'POT', 'PRY', 'PUP', 'PUT', 'RAG',
  'RAM', 'RAN', 'RAP', 'RAT', 'RAY', 'RED',
  'RIB', 'RID', 'RIG', 'RIM', 'RIP', 'ROB',
  'ROT', 'ROW', 'RUB', 'RUG', 'RUN', 'RUT',
  'SAD', 'SAG', 'SAP', 'SAT', 'SAW', 'SAY',
  'SEA', 'SEE', 'SET', 'SEW', 'SHY', 'SIN',
  'SIP', 'SIT', 'SIX', 'SKI', 'SKY', 'SOB',
  'SOD', 'SOW', 'SPY', 'SUB', 'SUE', 'SUM',
  'SUN', 'SUP', 'TAG', 'TAN', 'TAP', 'TAR',
  'TAX', 'TEA', 'TIC', 'TIE', 'TIN', 'TIP',
  'TOE', 'TOP', 'TOW', 'TOY', 'TRY', 'TUB',
  'TUG', 'USE', 'VAN', 'VEX', 'VIE', 'VOW',
  'WAG', 'WAX', 'WED', 'WET', 'WIG', 'WIN',
  'WIT', 'WON', 'YAK', 'YAP', 'YEW', 'ZAG',
  'ZAP', 'ZIG', 'ZIP', 'ZIT', 'ZOO',
];

// Tier 2 — 4 letters (506 words).
const TIER_4 = [
  'ALLY', 'ARCH', 'AXES', 'BABY', 'BACK', 'BALE',
  'BALL', 'BAND', 'BANG', 'BANK', 'BARE', 'BARK',
  'BARN', 'BASE', 'BASH', 'BATH', 'BEAD', 'BEAK',
  'BEAM', 'BEAN', 'BEAR', 'BEAT', 'BECK', 'BEEF',
  'BEEN', 'BEEP', 'BEER', 'BELL', 'BELT', 'BEND',
  'BENT', 'BEST', 'BIKE', 'BILL', 'BIND', 'BIRD',
  'BITE', 'BLEW', 'BLOW', 'BLUR', 'BOAT', 'BOIL',
  'BOLT', 'BOMB', 'BOND', 'BONE', 'BOOK', 'BOOM',
  'BOOT', 'BORE', 'BORN', 'BOSS', 'BOWL', 'BRAG',
  'BRAY', 'BREW', 'BRIM', 'BUCK', 'BUFF', 'BULB',
  'BULK', 'BULL', 'BUMP', 'BUNK', 'BURN', 'BURP',
  'BURY', 'BUSH', 'BUTT', 'BUZZ', 'CAGE', 'CAKE',
  'CALL', 'CAME', 'CAMP', 'CANE', 'CAPE', 'CARD',
  'CARE', 'CARP', 'CART', 'CASE', 'CASH', 'CAST',
  'CAVE', 'CHAR', 'CHAT', 'CHEW', 'CHIN', 'CHIP',
  'CHOP', 'CHUM', 'CITE', 'CLAM', 'CLAP', 'CLAW',
  'CLIP', 'CLUB', 'CLUE', 'COAT', 'COAX', 'COCK',
  'CODE', 'COIL', 'COIN', 'COLD', 'COMB', 'COME',
  'COOK', 'COOL', 'COPE', 'COPY', 'CORD', 'CORE',
  'CORK', 'CORN', 'COST', 'COZY', 'CRAB', 'CRAM',
  'CREW', 'CRIB', 'CROP', 'CROW', 'CUBE', 'CUFF',
  'CULL', 'CURE', 'CURL', 'CUTE', 'DAMP', 'DARE',
  'DARK', 'DARN', 'DART', 'DASH', 'DATE', 'DAWN',
  'DAZE', 'DEAD', 'DEAL', 'DEAR', 'DECK', 'DEEP',
  'DEER', 'DEFT', 'DENT', 'DENY', 'DESK', 'DIAL',
  'DICE', 'DIED', 'DIET', 'DIME', 'DINE', 'DING',
  'DIRT', 'DISH', 'DISK', 'DIVE', 'DOCK', 'DOLL',
  'DOME', 'DONE', 'DOOR', 'DOES', 'DOPE', 'DOSE', 'DOTE',
  'DOVE', 'DOWN', 'DOZE', 'DRAG', 'DRAW', 'DREW',
  'DROP', 'DRUM', 'DUCK', 'DUEL', 'DULL', 'DUMB',
  'DUMP', 'DUSK', 'EARN', 'EASE', 'EASY', 'ECHO',
  'EDGE', 'EVEN', 'EVIL', 'EXIT', 'FACE', 'FADE',
  'FAIL', 'FAIR', 'FALL', 'FANG', 'FARE', 'FARM',
  'FAST', 'FATE', 'FEAR', 'FEED', 'FEEL', 'FEET',
  'FELL', 'FELT', 'FILE', 'FILL', 'FILM', 'FIND',
  'FINE', 'FIRE', 'FIRM', 'FISH', 'FIZZ', 'FLAG',
  'FLAP', 'FLAT', 'FLED', 'FLEE', 'FLEW', 'FLIP',
  'FLOW', 'FOIL', 'FOLD', 'FOLK', 'FOND', 'FOOL',
  'FOOT', 'FORD', 'FORK', 'FORM', 'FREE', 'FROG',
  'FULL', 'FUND', 'FUSE', 'FUSS', 'GASP', 'GAVE',
  'GIVE', 'GLAD', 'GLOW', 'GLUE', 'GNAW', 'GOAT', 'GOES',
  'GOLD', 'GONE', 'GRAB', 'GREW', 'GRIM', 'GROG',
  'GROW', 'GULL', 'HANG', 'HARD', 'HARP', 'HAVE',
  'HAZY', 'HEAR', 'HELD', 'HIDE', 'HIGH', 'HILL',
  'HISS', 'HOLD', 'HOLY', 'HOPE', 'HORN', 'HOWL',
  'HUGE', 'HULL', 'HUNG', 'HURT', 'HUSK', 'ICON',
  'IRON', 'JADE', 'JAZZ', 'JUMP', 'JUNE', 'JUST',
  'KALE', 'KEEN', 'KEEP', 'KEPT', 'KICK', 'KILN',
  'KILT', 'KIND', 'KING', 'KINK', 'KISS', 'KITE',
  'KIWI', 'KNEE', 'KNEW', 'KNIT', 'KNOB', 'KNOT',
  'KNOW', 'LAID', 'LAKE', 'LAMB', 'LATE', 'LAWN',
  'LAZY', 'LEAD', 'LEAF', 'LEAN', 'LEAP', 'LEFT',
  'LEND', 'LENT', 'LICK', 'LIFT', 'LIME', 'LION',
  'LOOK', 'LOSE', 'LOST', 'LOUD', 'LUTE', 'MADE',
  'MAKE', 'MALL', 'MASK', 'MEAN', 'MEET', 'MEND',
  'MEOW', 'MICE', 'MILD', 'MILK', 'MINT', 'MOON',
  'NAIL', 'NEAT', 'NECK', 'NEED', 'NEST', 'NEXT',
  'NICE', 'PAID', 'PEAR', 'PECK', 'PEEK', 'PIPE',
  'PLUM', 'POND', 'POOR', 'PORK', 'PULL', 'PUMP',
  'PURE', 'PURR', 'PUSH', 'QUIT', 'QUIZ', 'RAIN',
  'RARE', 'READ', 'REAL', 'RICH', 'RIDE', 'RING',
  'RIPE', 'RISE', 'ROAD', 'ROAR', 'ROCK', 'RODE',
  'ROLL', 'ROOF', 'ROPE', 'ROSE', 'RUBY', 'RUDE',
  'RUST', 'SACK', 'SAFE', 'SAID', 'SAND', 'SANE',
  'SEED', 'SEEK', 'SEEM', 'SEEN', 'SELL', 'SEND',
  'SENT', 'SHIP', 'SHOE', 'SHOT', 'SIGH', 'SILK',
  'SKIN', 'SLAP', 'SLED', 'SLIP', 'SLOT', 'SNAP',
  'SNIP', 'SNOW', 'SOAP', 'SOFA', 'SOIL', 'SOLD',
  'SONG', 'SPAN', 'SPAR', 'SPIN', 'SPIT', 'SPUN',
  'STAB', 'STAG', 'STAR', 'STAY', 'STEM', 'STEP',
  'STIR', 'STOP', 'STOW', 'STUB', 'STUN', 'SURE',
  'SWAB', 'SWAM', 'SWAN', 'SWAP', 'SWAY', 'SWIM',
  'TAIL', 'TAKE', 'TALK', 'TALL', 'TAME', 'TAPE',
  'TASK', 'TEAR', 'TELL', 'TEND', 'TEST', 'TEXT',
  'THAW', 'TICK', 'TIDE', 'TILL', 'TIME', 'TIRE',
  'TOAD', 'TOIL', 'TOLD', 'TOLL', 'TONE', 'TOOK',
  'TOOL', 'TORE', 'TOSS', 'TREE', 'TREK', 'TRIM',
  'TRIP', 'TROT', 'TYPE', 'WADE', 'WAGE', 'WAIL',
  'WAIT', 'WAKE', 'WALK', 'WALL', 'WANT', 'WARD',
  'WARM', 'WARN', 'WASH', 'WAVE', 'WEAK', 'WEAR',
  'WEEK', 'WEEP', 'WELD', 'WELL', 'WENT', 'WEPT',
  'WHIP', 'WIDE', 'WILL', 'WIND', 'WINE', 'WING',
  'WINK', 'WIPE', 'WISH', 'WOKE', 'WOLF', 'WORE',
  'WORK', 'WORM', 'WORN', 'WRAP', 'YAWN', 'YELL',
];

// Tier 3 — 5 letters (286 words).
const TIER_5 = [
  'ANGER', 'ANGLE', 'APPLE', 'ASKED', 'BAKED', 'BASIL',
  'BEGAN', 'BEGIN', 'BERRY', 'BOUND', 'BOXER', 'BRAVE',
  'BREAD', 'BREAK', 'BRING', 'BROKE', 'BROOD', 'BROOK',
  'BROOM', 'BUZZY', 'CANDY', 'CARRY', 'CATCH', 'CHAIN',
  'CHAIR', 'CHALK', 'CHARM', 'CHART', 'CHASE', 'CHEAP',
  'CHECK', 'CHEER', 'CHILD', 'CHILL', 'CHIRP', 'CHORE',
  'CHOSE', 'CHUCK', 'CHURN', 'CLAIM', 'CLASH', 'CLASP',
  'CLASS', 'CLEAN', 'CLEAR', 'CLICK', 'CLIFF', 'CLIMB',
  'CLING', 'CLOAK', 'CLOCK', 'CLOSE', 'CLOUD', 'CLUMP',
  'CLUNG', 'COCOA', 'COMET', 'CORAL', 'CRACK', 'CRAFT',
  'CRANE', 'CRASH', 'CRAWL', 'CRAZE', 'CRAZY', 'CREAM',
  'CREEK', 'CREEP', 'CROSS', 'CROWD', 'CROWN', 'CRUDE',
  'CRUEL', 'CRUSH', 'CRUST', 'CURSE', 'CURVE', 'CYCLE',
  'DANCE', 'DEALT', 'DELAY', 'DENSE', 'DIRTY', 'DITCH',
  'DIZZY', 'DOING', 'DOUBT', 'DRAIN', 'DRANK', 'DRAPE', 'DREAD',
  'DREAM', 'DRESS', 'DRIED', 'DRIFT', 'DRILL', 'DRINK',
  'DRIVE', 'DRONE', 'DROOL', 'DROOP', 'DROVE', 'DROWN',
  'DUSTY', 'DWELL', 'DWELT', 'DYING', 'EAGLE', 'EARTH',
  'EATEN', 'ELBOW', 'ELECT', 'EMPTY', 'ENJOY', 'ENTER',
  'EQUAL', 'EQUIP', 'ERODE', 'ESSAY', 'EXACT', 'EXTRA',
  'FAINT', 'FALSE', 'FANCY', 'FAULT', 'FAVOR', 'FEAST',
  'FENCE', 'FERRY', 'FETCH', 'FIELD', 'FIGHT', 'FIXED',
  'FIZZY', 'FLAKE', 'FLAME', 'FLANK', 'FLARE', 'FLASH',
  'FLEET', 'FLICK', 'FLOAT', 'FLOCK', 'FLOOD', 'FLOOR',
  'FLUNG', 'FLUSH', 'FLUTE', 'FOCUS', 'FORCE', 'FORGE',
  'FOUND', 'FRAME', 'FRESH', 'FROZE', 'FRUIT', 'FUDGE',
  'FUNNY', 'GEESE', 'GLIDE', 'GOING', 'GOOSE', 'GRAND', 'GRAPE',
  'GREAT', 'GREEN', 'GRIND', 'GROWL', 'GROWN', 'HANDY',
  'HAPPY', 'HARSH', 'HEARD', 'HEART', 'HEAVY', 'HONEY',
  'HORSE', 'HURRY', 'JAZZY', 'JUMBO', 'KINDS', 'KINGS',
  'KITES', 'KOALA', 'LEAFY', 'LEAVE', 'LEMON', 'LIGHT',
  'LIKED', 'LUCKY', 'LUNAR', 'MAGIC', 'MANGO', 'MARCH',
  'MARRY', 'MEANT', 'MELON', 'MERRY', 'MISTY', 'MIXED',
  'MOUSE', 'NAKED', 'NASTY', 'NIGHT', 'NOBLE', 'OCEAN',
  'OLIVE', 'ONION', 'ORGAN', 'OXIDE', 'PANDA', 'PASTA',
  'PEACH', 'PEARL', 'PIANO', 'PILOT', 'PIXEL', 'PIZZA',
  'PLAIN', 'PROUD', 'QUEEN', 'QUICK', 'QUILT', 'RAINY',
  'RAPID', 'RIVER', 'ROBIN', 'ROCKY', 'RUGBY', 'RUSTY',
  'SALAD', 'SALTY', 'SANDY', 'SHAKE', 'SHARK', 'SHEEP',
  'SHOOK', 'SHOUT', 'SLEEP', 'SLEPT', 'SLIDE', 'SMOKY',
  'SNAKE', 'SNEAK', 'SNOWY', 'SOLAR', 'SPACE', 'SPEAK',
  'SPEED', 'SPEND', 'SPICE', 'SPICY', 'SPOKE', 'STEAK',
  'STING', 'STONE', 'STORM', 'STUDY', 'STUNG', 'SUGAR',
  'SUNNY', 'SWEAR', 'SWEET', 'SWING', 'TAXED', 'TEACH',
  'THICK', 'THINK', 'THREW', 'THROW', 'TIGER', 'TOPAZ',
  'TOWER', 'TULIP', 'WATCH', 'WATER', 'WAXED', 'WHALE',
  'WINDY', 'WORLD', 'WORRY', 'WRING', 'WRITE', 'WROTE',
  'YOUNG', 'ZEBRA',
];

// Tier 4 — 6 letters (135 words).
const TIER_6 = [
  'BANANA', 'BASKET', 'BEATEN', 'BECAME', 'BECOME', 'BETTER',
  'BITTER', 'BOOKED', 'BOTTLE', 'BRIDGE', 'BRIGHT', 'BRONZE',
  'BUTTER', 'BUZZER', 'CANDLE', 'CANTER', 'CANYON', 'CARROT',
  'CASTLE', 'CAUGHT', 'CHEESE', 'CHERRY', 'CHOOSE', 'CHOSEN',
  'CLEVER', 'CLOUDY', 'COFFEE', 'COOKED', 'COOKIE', 'COPPER',
  'DESERT', 'DINNER', 'DOCTOR', 'DONKEY', 'DRAGON', 'EXPERT',
  'FARMER', 'FIERCE', 'FLOWER', 'FOREST', 'FORGET', 'FORGOT',
  'FOUGHT', 'FREEZE', 'FROSTY', 'FROZEN', 'GALAXY', 'GALLOP',
  'GARDEN', 'GIGGLE', 'GOLDEN', 'GROUND', 'GUITAR', 'HIDDEN',
  'HOCKEY', 'ISLAND', 'JACKET', 'JUNGLE', 'KEEPER', 'KENNEL',
  'KETTLE', 'KEYPAD', 'KIDNEY', 'KINDLY', 'KISSED', 'KISSES',
  'KITTEN', 'KNIVES', 'KNOCKS', 'LETTER', 'LITTLE', 'LIZARD',
  'LOOKED', 'MARBLE', 'MARKET', 'MEADOW', 'METEOR', 'MIDDLE',
  'MIRROR', 'MODEST', 'MUFFIN', 'MUMBLE', 'MURMUR', 'NEBULA',
  'NEEDLE', 'ORANGE', 'OXYGEN', 'PALACE', 'PEPPER', 'PICKLE',
  'PILLOW', 'PLANET', 'POCKET', 'POLITE', 'POTATO', 'PRANCE',
  'PROPER', 'PURPLE', 'PUZZLE', 'QUARTZ', 'RABBIT', 'ROCKET',
  'SAILOR', 'SCREAM', 'SECRET', 'SILVER', 'SIMPLE', 'SINGER',
  'SLEEPY', 'SOCCER', 'SQUARE', 'STORMY', 'STREAM', 'STRIDE',
  'STROLL', 'STRONG', 'SUMMER', 'SUNSET', 'TALKED', 'TAUGHT',
  'TEMPLE', 'TENNIS', 'TICKET', 'TOMATO', 'TURKEY', 'TURTLE',
  'VALLEY', 'VIOLET', 'VIOLIN', 'WALKED', 'WINDOW', 'WINNER',
  'WINTER', 'WORKED', 'ZIGZAG',
];

// Tier 5 — 7 letters (58 words).
const TIER_7 = [
  'BALLOON', 'BLANKET', 'BROUGHT', 'BROWNIE', 'CAPTAIN', 'CHEETAH',
  'CHICKEN', 'CHUCKLE', 'COCONUT', 'CRICKET', 'CRYSTAL', 'CUPCAKE',
  'CURTAIN', 'DIAMOND', 'DOLPHIN', 'EMERALD', 'EVENING', 'FIREFLY',
  'GIRAFFE', 'GLACIER', 'GRANITE', 'HOLIDAY', 'JACKPOT', 'JOURNEY',
  'KICKING', 'KINGDOM', 'KITCHEN', 'LADYBUG', 'LANTERN', 'LEOPARD',
  'MISTAKE', 'MISTOOK', 'MORNING', 'MYSTERY', 'NETWORK', 'OCTOPUS',
  'PENGUIN', 'PHOENIX', 'POPCORN', 'PRAIRIE', 'QUICKLY', 'RAINBOW',
  'SAVANNA', 'SNICKER', 'SPARROW', 'STAMMER', 'STELLAR', 'STUTTER',
  'SUNBEAM', 'SUNRISE', 'TEACHER', 'THOUGHT', 'THUNDER', 'TORNADO',
  'UNICORN', 'VOLCANO', 'WEEKEND', 'WHISPER',
];

// Tier 6 — 8 letters (37 words).
const TIER_8 = [
  'ARMCHAIR', 'BACKPACK', 'BACKYARD', 'BASEBALL', 'BIRTHDAY', 'BLIZZARD',
  'CHECKOUT', 'CHILDREN', 'DAYDREAM', 'DAYLIGHT', 'DISCOVER', 'ELEPHANT',
  'FIREWORK', 'FOOTBALL', 'HEATWAVE', 'HEDGEHOG', 'HONEYBEE', 'KANGAROO',
  'KEYBOARD', 'KINDNESS', 'MATTRESS', 'MOONBEAM', 'MOONWALK', 'MOUNTAIN',
  'NOTEBOOK', 'RAINCOAT', 'RAINFALL', 'SANDWICH', 'SAPPHIRE', 'SEAHORSE',
  'SEASHELL', 'SNOWFALL', 'STARFISH', 'STARSHIP', 'SUNSHINE', 'TREASURE',
  'WORKSHOP',
];

// The full list, and a fast lookup set. Tiers are kept separate so the
// game can price a word by its length tier. (The v2 additions — K-words,
// double-letter words, rare-letter words for HIGH VALUE, and the authored
// irregular pasts — are merged into the tiers above by actual length;
// the batch history is in git, commits v2.1/v2.5 and the 3,000-word push.)
// --- v2 morphological expansion ---
// The base list (v1 tiers + v2 additions, 1297 words) is expanded in code
// with conservative suffix rules — no dictionary was downloaded. Every
// generated form was reviewed by the builder (see BLOCKLIST below): a
// form that is not a real English word is listed there and excluded.
// Rules: -s/-es/-ies (plurals), -ed (past), -ing, and -er/-est ONLY for
// stems in ER_STEMS (adjectives and agent verbs — -er on a noun stem
// like DOG would make a non-word). Irregular verbs in IRREGULAR_PAST
// take no -ed (their real past forms are authored in the base list
// instead: RAN, SAT, WON, ATE, FED, KEPT, SOLD, TOLD, WEPT, BORE,
// SLEPT, TAUGHT). Adverbs in NO_EXPAND take no suffix at all.

const BASE_WORDS = [...TIER_3, ...TIER_4, ...TIER_5, ...TIER_6, ...TIER_7, ...TIER_8];

const ER_STEMS = new Set([
  'BIG', 'HOT', 'WET', 'DRY', 'OLD', 'NEW', 'LOW', 'RED', 'GREEN', 'LIGHT',
  'DEEP', 'TALL', 'KIND', 'BRAVE', 'CLEVER', 'SIMPLE', 'HAPPY', 'LUCKY',
  'FUNNY', 'QUICK',
  // 3,000-word push: adjective-verbs — they take -er/-est AND their
  // regular -ed/-ing (CLEANED, SLOWED, LONGER…). Pure adjectives live
  // in ADJ_STEMS instead.
  'BOLD', 'BUSY', 'CALM', 'CLEAN', 'CLEAR', 'COOL', 'DIRTY', 'DULL',
  'DUMB', 'EMPTY', 'EVEN', 'FAINT', 'FAIR', 'FAST', 'FLAT', 'FLUSH',
  'FREE', 'FULL', 'FIRM', 'GENTLE', 'GRAY', 'HOLLOW', 'HUMBLE', 'IDLE',
  'JOLLY', 'KEEN', 'LONG', 'LOOSE', 'NEAR', 'OPEN', 'PALE', 'PINK',
  'PLUMP', 'PRETTY', 'PROMPT', 'QUIET', 'READY', 'RIGHT', 'ROUGH',
  'ROUND', 'SHARP', 'SMOOTH', 'TRUE', 'SOUR', 'THIN',
]);

// Agent-verb stems: they take -er (a doer) but never -est (they are not
// gradable adjectives — COOKEST, FISHEST, WORKEST are not words).
const AGENT_STEMS = new Set(['WORK', 'FISH', 'COOK', 'BAKE']);

const IRREGULAR_PAST = new Set([
  'RUN', 'SIT', 'WIN', 'EAT', 'KEEP', 'SLEEP', 'FALL', 'SELL', 'TELL',
  'FEED', 'WEEP', 'KNOW', 'BEAR', 'HIT', 'CUT', 'PUT', 'DIG',
  'BITE', 'HIDE', 'CATCH', 'SLIDE', 'STRIDE',
  // Top-up (reach 2,000): THROW/THREW, HOLD/HELD, SWIM/SWAM, RIDE/RODE,
  // DRIVE/DROVE, WRITE/WROTE, READ/READ, WEAR/WORE — take no -ed.
  'THROW', 'HOLD', 'SWIM', 'RIDE', 'DRIVE', 'WRITE', 'READ', 'WEAR',
  // 3,000-word push: BET/BET, BUY/BOUGHT, DO/DID, FEEL/FELT, GET/GOT,
  // GIVE/GAVE, GO/WENT, LAY/LAID, LEND/LENT, MEET/MET, PAY/PAID,
  // SAY/SAID, SEE/SAW, SEND/SENT, SET/SET, SPIN/SPUN, SPIT/SPAT,
  // SWEAR/SWORE, SWING/SWUNG, TAKE/TOOK, TEAR/TORE, WAKE/WOKE,
  // WRING/WRUNG, LIE/LAY — take no -ed (pasts authored as bases).
  'BET', 'BUY', 'DO', 'FEEL', 'GET', 'GIVE', 'GO', 'LAY', 'LEND',
  'MEET', 'PAY', 'SAY', 'SEE', 'SEND', 'SET', 'SPIN', 'SPIT', 'SWEAR',
  'SWING', 'TAKE', 'TEAR', 'WAKE', 'WRING', 'LIE',
  // 3,000-word push: BEAT/BEATEN, BEND/BENT, BIND/BOUND, BLOW/BLEW,
  // BREAK/BROKE, BRING/BROUGHT, CAST/CAST, CHOOSE/CHOSE, CLING/CLUNG,
  // COME/CAME, COST/COST, DEAL/DEALT, DRAW/DREW, DRINK/DRANK,
  // DWELL/DWELT, FIGHT/FOUGHT, FIND/FOUND, FLEE/FLED, FLING/FLUNG,
  // FORGET/FORGOT, FREEZE/FROZE, BECOME/BECAME, BEGIN/BEGAN, GRIND/GROUND,
  // GROW/GREW, HANG/HUNG, HAVE/HAD, HEAR/HEARD, HURT/HURT, LEAVE/LEFT,
  // LET/LET, LOSE/LOST, MAKE/MADE, MEAN/MEANT, MISTAKE/MISTOOK,
  // RISE/ROSE, SHAKE/SHOOK, SPEAK/SPOKE, SPEND/SPENT, STING/STUNG,
  // TEACH/TAUGHT, THINK/THOUGHT.
  'BEAT', 'BEND', 'BIND', 'BLOW', 'BREAK', 'BRING', 'CAST', 'CHOOSE',
  'CLING', 'COME', 'COST', 'DEAL', 'DRAW', 'DRINK', 'DWELL', 'FIGHT',
  'FIND', 'FLEE', 'FLING', 'FORGET', 'FREEZE', 'BECOME', 'BEGIN', 'GRIND',
  'GROW', 'HANG', 'HAVE', 'HEAR', 'HURT', 'LEAVE', 'LET', 'LOSE', 'MAKE',
  'MEAN', 'MISTAKE', 'RISE', 'SHAKE', 'SPEAK', 'SPEND', 'STING', 'TEACH',
  'THINK',
]);

// Nouns whose only real suffixed form is the plural: LEDS, NITS, ZITS,
// FIGS, GROGS, ICONS. Their -ed/-ing forms are not words (LEDDING,
// ZITTED, FIGGED, GROGGED, ICONED), so they take the plural and
// nothing else. Stretch 3 adds the pure nouns from the 2,000-word
// expansion (APPLES, CHERRIES, MOUNTAINS …) — same rule.
const NO_ED_ING = new Set([
  'LED', 'NIT', 'ZIT', 'FIG', 'GROG', 'ICON', 'TIC',
  'ORC', 'EEL', 'ELK', 'GNU', 'GYM', 'FOE', 'YEW',
  'LUTE', 'ORGAN', 'SONG',
  'APPLE', 'LEMON', 'OLIVE', 'ONION', 'SALAD', 'STEAK', 'DOVE', 'WORLD', 'CLIFF',
  'CHERRY', 'BANANA', 'ORANGE', 'COOKIE', 'MUFFIN', 'TURKEY', 'LIZARD',
  'DONKEY', 'PALACE', 'TEMPLE', 'CANYON', 'JUNGLE', 'GALAXY', 'NEBULA',
  'CHICKEN', 'SPARROW', 'PRAIRIE', 'SAVANNA', 'GLACIER', 'RAINBOW', 'SUNRISE',
  'FIREFLY', 'LADYBUG', 'CORAL', 'PEARL', 'DIAMOND', 'RUBY', 'TOPAZ',
  'QUARTZ', 'GRANITE', 'TORNADO', 'CRICKET',
  'MOUNTAIN', 'SAPPHIRE', 'MATTRESS', 'ARMCHAIR', 'SUNSHINE', 'RAINFALL',
  'SNOWFALL', 'HEATWAVE', 'SUNBEAM', 'STARSHIP',
  // SOFA: SOFAS only (SOFAED/SOFAING are not words).
  'SOFA',
  // 3,000-word push: DIRT (DIRTS only), EVIL (EVILS only), LAWN
  // (LAWNS only), BARN (BARNS only), BULB (BULBS only), CREEK (CREEKS
  // only), DIME (DIMES only).
  'DIRT', 'EVIL', 'LAWN', 'BARN', 'BULB', 'CREEK', 'DIME',
  // 3,000-word push: DOING and GOING are authored directly (their stems
  // DO and GO are 2 letters, below the game's 3-letter floor) — plural
  // only (DOINGS, GOINGS); -ed/-ing on these would be non-words.
  'DOING', 'GOING',
]);

// Base words that take NO suffix at all: they are already suffixed forms
// (ASKED, KINGS, KISSES…), plurals (MICE, AXES, KNIVES), irregular pasts
// (RAN, SAT, KEPT…), or abstract nouns whose expansions are all
// non-words (KINDNESS). Expanding them only makes double-suffix garbage
// (ASKEDDED, KINGSES, KISSESES).
const NO_EXPAND = new Set([
  'QUICKLY', 'KINDLY', 'ASKED', 'LIKED', 'BAKED', 'NAKED', 'FIXED',
  'MIXED', 'WAXED', 'TAXED', 'COOKED', 'LOOKED', 'BOOKED', 'WORKED',
  'TALKED', 'WALKED', 'KISSED', 'KINGS', 'KINDS', 'KITES', 'KISSES',
  'KICKED', 'KICKING', 'SLEPT', 'TAUGHT', 'KNEW', 'SOLD', 'TOLD', 'WEPT',
  'KEPT', 'RAN', 'SAT', 'WON', 'ATE', 'FED', 'KNIVES', 'MICE', 'AXES',
  'KINDNESS', 'KNOCKS', 'NEXT', 'JUST',
  // Stretch 3: uncountable nouns and adjectives with no suffixed form
  // (LUNAR, SOLAR, STELLAR, TENNIS, SOCCER, HOCKEY, RUGBY), the irregular
  // plural FEET (FOOT keeps its own -s/-ed/-ing), and GEESE (GOOSE is
  // already in the list with its own forms).
  'LUNAR', 'SOLAR', 'STELLAR', 'TENNIS', 'SOCCER', 'HOCKEY', 'RUGBY',
  'FEET', 'GEESE',
  // Irregular pasts authored as bases (THREW, DROVE, WROTE, HELD, SWAM,
  // RODE, WORE) — their -s/-ed/-ing forms are all non-words.
  'THREW', 'DROVE', 'WROTE', 'HELD', 'SWAM', 'RODE', 'WORE',
  // 3,000-word push: GOT, GAVE, WENT, MET, PAID, SAID, SENT, SPUN,
  // TOOK, TORE, WOKE, FELT, LENT, LAID, DID, WORN.
  'GOT', 'GAVE', 'WENT', 'MET', 'PAID', 'SAID', 'SENT', 'SPUN', 'TOOK',
  'TORE', 'WOKE', 'FELT', 'LENT', 'LAID', 'DID', 'WORN',
  // 3,000-word push: BEATEN, BENT, BOUND, BLEW, BROUGHT, CLUNG, CAME,
  // DEALT, DREW, DRANK, DWELT, FOUGHT, FOUND, FLED, FLUNG, FORGOT,
  // FROZE, GROUND, HUNG, HEARD, LEFT, LOST, MADE, MEANT, MISTOOK, ROSE,
  // SHOOK, STUNG, THOUGHT, CHOSEN, CHOSE, BECAME, BEGAN, BROKE, CAUGHT,
  // BEEN, BORN, DIED, DONE, FLEW, FRIED, GONE, GREW, KNOWN, SEEN, SHOT,
  // SHOWN, EATEN, DRIED, DYING, CHILD, CHILDREN.
  'BEATEN', 'BENT', 'BOUND', 'BLEW', 'BROUGHT', 'CLUNG', 'CAME', 'DEALT',
  'DREW', 'DRANK', 'DWELT', 'FOUGHT', 'FOUND', 'FLED', 'FLUNG', 'FORGOT',
  'FROZE', 'GROUND', 'HUNG', 'HEARD', 'LEFT', 'LOST', 'MADE', 'MEANT',
  'MISTOOK', 'ROSE', 'SHOOK', 'STUNG', 'THOUGHT', 'CHOSEN', 'CHOSE',
  'BECAME', 'BEGAN', 'BROKE', 'CAUGHT', 'BEEN', 'BORN', 'DIED', 'DONE',
  'FLEW', 'FRIED', 'GONE', 'GREW', 'KNOWN', 'SEEN', 'SHOT', 'SHOWN',
  'EATEN', 'DRIED', 'DYING', 'CHILD', 'CHILDREN',
  // 3,000-word push: SPOKE (past of SPEAK) and GROWN (participle of GROW)
  // are authored bases that take no suffix.
  'SPOKE', 'GROWN',
  // 3,000-word push: DOES and GOES are authored directly (their stems
  // DO and GO are 2 letters, below the game's 3-letter floor, so the
  // stems are not bases — see the tier re-sort note in the file header).
  'DOES', 'GOES',
]);

// -y adjectives: they do not verb, so they take no -ed and no -ing, and
// -ies only where the -ies form is a real noun (FUNNIES, SUNNIES,
// ROCKIES). The three exceptions take their attested forms: DIZZY takes
// all three (DIZZIED, DIZZIES, DIZZYING); FIZZY takes -ed and -ies
// (FIZZIED, FIZZIES); JAZZY takes -ed only (JAZZIED).
const Y_ADJ = new Set([
  'HAPPY', 'LUCKY', 'FUNNY', 'RAINY', 'SNOWY', 'SUNNY', 'WINDY', 'DUSTY',
  'SANDY', 'ROCKY', 'LEAFY', 'MISTY', 'SMOKY', 'SPICY', 'SALTY', 'SLEEPY',
  'CLOUDY', 'STORMY', 'FROSTY', 'JAZZY', 'FIZZY', 'BUZZY', 'DIZZY', 'HAZY',
  'COZY', 'LAZY',
]);
const Y_PLURAL = new Set(['FUNNY', 'SUNNY', 'ROCKY']);

// Generated forms the builder read in the full sorted list and rejected
// as non-words (181 entries over three review rounds). Every entry here was
// judged word by word from the expansion output (tools/expand-words.mjs);
// the rule fixes above already remove the systematic classes
// (double-suffixed forms, -est on agent verbs, polysyllabic doubling),
// and this list holds the irregular remainder.
const BLOCKLIST = new Set([
  'APPLED', 'APPLING', 'BASILED', 'BASILING', 'BEED', 'BEEING', 'BEERED',
  'BEERING', 'BIGGED', 'BIGGING', 'BOXERED', 'BOXERING', 'BROWNIED',
  'CARRED', 'CARRING', 'CARROTED', 'CARROTING', 'CATTED', 'CATTING',
  'CLEVERS', 'COCOAED', 'COCOAING', 'COFFEED', 'COMETED', 'COMETING',
  'CUPCAKED', 'DAYED', 'DAYING', 'DEEPED', 'DEEPING', 'DEERED', 'DEERING',
  'DEERS', 'DESKED', 'DESKING', 'DISKED', 'DISKING', 'DUSKED', 'DUSKING',
  'EELED', 'EELING', 'ELKED', 'ELKING', 'ELMED', 'ELMING', 'EXPERTED',
  'EXTRAED', 'EXTRAING', 'FROZENS', 'GOATED', 'GOATING', 'GOLDED',
  'GOLDING', 'HENNED', 'HIDDENS', 'HOTTED', 'HOTTING', 'ILLED', 'ILLING',
  'JUMBOED', 'JUMBOING', 'LAKED', 'LAKING', 'LIONED', 'LIONING', 'LITTLED',
  'LITTLING', 'MAGICED', 'MAGICING', 'MANGOED', 'MANGOING', 'MEADOWED',
  'MELONED', 'METEORED', 'NIGHTING', 'OAKING', 'OCEANED', 'OCEANING',
  'ODDED', 'ODDING', 'OLDED', 'OLDING', 'ORANGED', 'ORANGING', 'PANDAED',
  'PANDAING', 'PASTAED', 'PASTAING', 'PEARED', 'PEARING', 'PIANOED',
  'PIANOING', 'PIZZAED', 'PIZZAING', 'PONDED', 'PONDING', 'POTATOED',
  'TOMATOED', 'QUARTZED', 'QUICKED', 'QUICKING', 'REDDED', 'REDDING',
  'RIVERED', 'ROBINED', 'SEEKED', 'SHEEPED', 'SHEEPING', 'SHEEPS',
  'SIMPLED', 'SIMPLING', 'SIXED', 'SIXING', 'SKYING', 'TEAED', 'TEAING',
  'TIGERED', 'TOOKED', 'TOOKING', 'TOOKS', 'TULIPED', 'VALLEYED',
  'WEEKED', 'WEEKING', 'ZEBRAED', 'ZEBRAING', 'ZOOED', 'ZOOING', 'FUNNED',
  'JAZZIES', 'JAZZYING', 'FIZZYING', 'BUZZIED', 'BUZZIES', 'BUZZYING',
  // Round-2 review (tools/expand-words.mjs output, 1,298 words): noun+ED
  // forms that are not verbs, and -ing forms of non-verbs.
  'BANANAED', 'BUZZERED', 'CLEVERED', 'FARMERED', 'KEEPERED', 'SINGERED',
  'WINNERED', 'HIDDENED', 'FROZENED', 'GUITARED', 'VIOLINED', 'KEYPADED',
  'VIOLETED', 'PLANETED', 'TULIPING', 'SUNRISED', 'SUNSETED', 'FOLKED',
  'FOLKING', 'LEMONED', 'LEMONING', 'MELONING', 'RIVERING', 'ROBINING',
  'TIGERING', 'JUNED', 'JUNING', 'KALED', 'KALING', 'KIWIED', 'KIWIING',
  'KINDED', 'KINDING', 'KOALAED', 'KOALAING', 'SEAED', 'SEAING', 'NEWED',
  'NEWING', 'TALLED', 'TALLING', 'FUNNING', 'HENNING', 'GIRAFFED',
  // Stretch-3 review (tools/expand-words.mjs output, 1,973 words):
  // IVYING is not a word (IVY takes -ies/-ied only); CHEESING is not
  // standard (CHEESED is attested slang; CHEESES is the plural).
  'IVYING', 'CHEESING',
  // 3,000-word push: EQUIPED, EQUIPING (correct: EQUIPPED, EQUIPPING),
  // BEGINING (correct: BEGINNING — 9 letters, filtered anyway), GROWNS,
  // GROWNED, GROWNING (GROWN is an authored participle), SPOKES, SPOKED,
  // SPOKING (SPOKE is an authored past).
  'EQUIPED', 'EQUIPING', 'BEGINING', 'GROWNS', 'GROWNED', 'GROWNING',
  'SPOKES', 'SPOKED', 'SPOKING',
]);

function isVowel(c) { return 'AEIOU'.includes(c); }
function isConsonant(c) { return c >= 'A' && c <= 'Z' && !isVowel(c); }

// How many vowel groups a word has (a = one syllable, roughly).
function vowelGroups(w) {
  let n = 0;
  let prev = false;
  for (const c of w) {
    const v = isVowel(c);
    if (v && !prev) n += 1;
    prev = v;
  }
  return n;
}

// CVC doubling: only for monosyllabic words ending consonant-vowel-
// consonant, final consonant not W/X/Y. Polysyllabic words never double
// (EXITED not EXITTED, COMETED not COMETTED, PILOTED not PILOTTED).
// Exception: QUIT — its UI is one short vowel sound, so it doubles
// (QUITTED, QUITTING); the plain rule misses it because the third-from-
// last letter is a vowel. Same for QUIZ (QUIZZED, QUIZZES, QUIZZING);
// polysyllabic -Z words (TOPAZ) never double (TOPAZES, not TOPAZZES).
// Stress-double: polysyllabic verbs whose FINAL syllable is stressed and
// ends CVC double the final consonant (EQUIPPED, BEGINNING, FORGETTING).
// Only the three bases in the list are in the set; add a verb here only
// when its stressed-final form is verified (ADMIT, COMMIT, OCCUR, REFER,
// REGRET, PERMIT, SUBMIT, CONTROL, PATROL, REBEL, COMPEL, EXPEL, PROPEL
// are the same pattern but are NOT bases in this list).
const STRESS_DOUBLE = new Set(['EQUIP', 'BEGIN', 'FORGET']);
function cvcDouble(w) {
  if (w === 'QUIT' || w === 'QUIZ') return true;
  if (STRESS_DOUBLE.has(w)) return true;
  if (vowelGroups(w) !== 1) return false;
  if (w.length < 3) return false;
  const a = w[w.length - 3], b = w[w.length - 2], c = w[w.length - 1];
  return isConsonant(a) && isVowel(b) && isConsonant(c) && !'WXY'.includes(c);
}

// Words ending in a consonant + O take -ES (POTATOES, TOMATOES, MANGOES,
// VOLCANOES); every other -O word takes -S (PIANOS, JUMBOS). GO and DO
// are the vowel + O exceptions: GOES, DOES.
const O_ES = new Set(['POTATO', 'TOMATO', 'MANGO', 'VOLCANO', 'GO', 'DO']);

function pluralForm(w) {
  if (O_ES.has(w)) return w + 'ES';
  // -Z words double the Z only when they double elsewhere (QUIZ ->
  // QUIZZES); polysyllabic -Z words take plain -ES (TOPAZ -> TOPAZES).
  if (w.endsWith('Z') && w.length > 1 && w[w.length - 2] !== 'Z') return cvcDouble(w) ? w + 'ZES' : w + 'ES';
  if (w.endsWith('S') || w.endsWith('X') || w.endsWith('Z') || w.endsWith('CH') || w.endsWith('SH')) return w + 'ES';
  if (w.endsWith('Y') && w.length > 1 && isConsonant(w[w.length - 2])) return w.slice(0, -1) + 'IES';
  return w + 'S';
}

function pastForm(w) {
  if (w.endsWith('Z') && w.length > 1 && w[w.length - 2] !== 'Z') return cvcDouble(w) ? w + 'ZED' : w + 'ED';
  if (w.endsWith('E')) return w + 'D';
  if (w.endsWith('Y') && isConsonant(w[w.length - 2])) return w.slice(0, -1) + 'IED';
  if (cvcDouble(w)) return w + w[w.length - 1] + 'ED';
  return w + 'ED';
}

function ingForm(w) {
  if (w.endsWith('Z') && w.length > 1 && w[w.length - 2] !== 'Z') return cvcDouble(w) ? w + 'ZING' : w + 'ING';
  // -IE verbs drop the IE and take -YING (DIE -> DYING, TIE -> TYING,
  // LIE -> LYING, VIE -> VYING); -IE nouns keep the E (PIE -> PIEING,
  // SHOE -> SHOEING).
  if (IE_Y.has(w)) return w.slice(0, -2) + 'YING';
  if (w.endsWith('IE') || w.endsWith('OE')) return w + 'ING';
  if (w.endsWith('E') && !w.endsWith('EE')) return w.slice(0, -1) + 'ING';
  if (cvcDouble(w)) return w + w[w.length - 1] + 'ING';
  return w + 'ING';
}

function erForm(w) {
  if (w.endsWith('E')) return w + 'R';
  if (w.endsWith('Y') && isConsonant(w[w.length - 2])) return w.slice(0, -1) + 'IER';
  if (cvcDouble(w)) return w + w[w.length - 1] + 'ER';
  return w + 'ER';
}

function estForm(w) {
  if (w.endsWith('E')) return w + 'ST';
  if (w.endsWith('Y') && isConsonant(w[w.length - 2])) return w.slice(0, -1) + 'IEST';
  if (cvcDouble(w)) return w + w[w.length - 1] + 'EST';
  return w + 'EST';
}

// -IE verbs: their -ing drops the IE (DYING, TYING, LYING, VYING),
// unlike -IE nouns (PIEING, SHOEING), which keep the E.
const IE_Y = new Set(['DIE', 'TIE', 'LIE', 'VIE']);

// Pure adjectives: they take -er/-est only — no plural, no -ed, no
// -ing (COLDED, COLDING, WIDED are not words). Adjectives that are
// also verbs (FAST, SLOW, LONG, SHORT, THIN, FLAT, ROUND, SHARP,
// SMOOTH, ROUGH, QUIET, EMPTY, FULL, TRUE, FAIR, NEAR, SOUR, CALM)
// stay normal verbs and go in ER_STEMS instead.
const ADJ_STEMS = new Set([
  'COLD', 'WIDE', 'DARK', 'BRIGHT', 'SWEET', 'RICH', 'POOR', 'YOUNG',
  'GLAD', 'SAD', 'MAD', 'PROUD', 'STRONG', 'WEAK', 'THICK', 'LOUD',
  'HEAVY', 'NEAT', 'PURE', 'SURE', 'DEAR', 'HIGH', 'EASY',
  // 3,000-word push.
  'CHEAP', 'CRUDE', 'CUTE', 'FALSE', 'FIERCE', 'FOND', 'FRESH', 'GRAND',
  'GREAT', 'GRIM', 'HANDY', 'HARD', 'HARSH', 'HOLY', 'HUGE', 'LARGE',
  'LATE', 'MERRY', 'MILD', 'MODEST', 'NASTY', 'NICE', 'NOBLE', 'PLAIN',
  'POLITE', 'PROPER', 'RAPID', 'RARE', 'REAL', 'RIPE', 'RUDE', 'RUSTY',
  'SAFE', 'SANE', 'SECRET', 'DEAD', 'DEFT', 'DENSE', 'CRAZY', 'CRUEL',
]);

// Nouns that take a -Y adjective (FOG -> FOGGY, MILK -> MILKY): one
// form each. Only unambiguous stems — no -E stems (SNAKE -> SNAKY vs
// SNAKEY), no WOOL (WOOLLY vs WOOLY). CVC stems double (FOGGY, MUDDY).
const Y_STEMS = new Set([
  'FOG', 'BOG', 'MUD', 'MILK', 'SILK', 'STAR', 'MOON', 'FISH', 'BIRD',
  'DOG', 'CAT', 'PIG', 'FROG', 'WOLF', 'BEEF', 'PORK', 'CHALK', 'RUST',
  'OIL', 'SOAP', 'SUGAR',
]);

function yForm(w) {
  if (cvcDouble(w)) return w + w[w.length - 1] + 'Y';
  return w + 'Y';
}

function expandWord(w) {
  const out = [];
  if (NO_EXPAND.has(w)) return out;
  if (ADJ_STEMS.has(w)) return [erForm(w), estForm(w)];
  if (NO_ED_ING.has(w)) return [pluralForm(w)];
  if (Y_ADJ.has(w)) {
    if (w === 'DIZZY') {
      out.push(pastForm(w), pluralForm(w), ingForm(w));
    } else if (w === 'FIZZY') {
      out.push(pastForm(w), pluralForm(w));
    } else if (w === 'JAZZY') {
      out.push(pastForm(w));
    } else if (Y_PLURAL.has(w)) {
      out.push(pluralForm(w));
    }
    return out;
  }
  out.push(pluralForm(w));
  if (!IRREGULAR_PAST.has(w)) out.push(pastForm(w));
  out.push(ingForm(w));
  if (Y_STEMS.has(w)) out.push(yForm(w));
  if (ER_STEMS.has(w)) {
    out.push(erForm(w));
    out.push(estForm(w));
  } else if (AGENT_STEMS.has(w)) {
    out.push(erForm(w));
  }
  return out;
}

// The expanded list, in a fixed deterministic order: base words first
// (tier order, then additions), then each base word's generated forms.
// Filtered to 3–8 letters, A-Z only, unique, and never blocklisted.
const EXPANDED = (() => {
  const seen = new Set();
  const list = [];
  const take = (w) => {
    if (w.length < 3 || w.length > 8) return;
    if (!/^[A-Z]+$/.test(w)) return;
    if (BLOCKLIST.has(w)) return;
    if (seen.has(w)) return;
    seen.add(w);
    list.push(w);
  };
  for (const w of BASE_WORDS) take(w);
  for (const w of BASE_WORDS) for (const f of expandWord(w)) take(f);
  return list;
})();

// The full list, and a fast lookup set. Tiers are kept separate so the
// game can price a word by its length tier.
export const WORDS_BY_TIER = [3, 4, 5, 6, 7, 8].map((len) => EXPANDED.filter((w) => w.length === len));
export const WORDS = EXPANDED;
export const WORD_SET = new Set(WORDS);
export const WORD_COUNT = WORDS.length;
export const BASE_COUNT = BASE_WORDS.length;
export const MIN_WORD = 3;
export const MAX_WORD = 8;
