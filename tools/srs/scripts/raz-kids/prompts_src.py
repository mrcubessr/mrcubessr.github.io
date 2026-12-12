# -*- coding: utf-8 -*-
"""RAZ 启蒙词库 · 配图提示词数据源（462 词全覆盖）

【设计原则】给 5 岁前儿童认读用
  1. 真实实物实景照片风格（real photograph），不用卡通/插画/3D
  2. 主体单一、居中、占画面主体，背景简洁不抢注意力
  3. 抽象词（动作/形容词/方位/虚词）用「一个具体情景」把词义演出来
  4. 画面内不出现文字、水印、商标（数字/字母教学词除外，见对应条目）

【怎么用】
  改提示词只改本文件，然后重跑 gen_images.py。
  词表增删词后本文件会报「未覆盖」，补上对应条目即可。

【字段】
  SUBJECTS[组id][英文] = 主体/情景描述（英文，不含风格词）
  风格词由 STYLE 统一追加，保证 462 张图画风一致。
"""

# ---------------------------------------------------------------------------
# 统一风格后缀：真实照片 + 自然光 + 干净背景 + 无文字
# ---------------------------------------------------------------------------
STYLE = (
    "real photograph, DSLR photo, natural daylight, soft even lighting, "
    "the subject centered and filling most of the frame, sharp focus on the subject, "
    "simple clean uncluttered background, true-to-life colors, high detail, "
    "no text, no letters, no captions, no watermark, no logo, no border"
)

# ---------------------------------------------------------------------------
# 逐词主体 / 情景
# ---------------------------------------------------------------------------
SUBJECTS = {

    # ============================ 动物 ============================
    'animals-farm': {
        'chicken': 'a brown hen standing on green grass',
        'cow': 'a black and white dairy cow standing in a green field',
        'duck': 'a white duck standing at the edge of a pond',
        'goat': 'a white goat standing on a grassy hillside',
        'pig': 'a pink pig standing in a muddy farmyard',
        'sheep': 'a fluffy white sheep standing in a green meadow',
        'horse': 'a brown horse standing in a green pasture',
        'mouse': 'a small brown field mouse sitting on a wooden fence post',
        'farm': 'a red barn with a silo beside green fields and a wooden fence',
        'animals': 'a group of farm animals, a cow, a pig, a sheep and a chicken, standing together in a field',
    },
    'animals-pet': {
        'dog': 'a happy golden retriever dog sitting on a lawn',
        'cat': 'a tabby cat sitting on a wooden floor',
        'bird': 'a small songbird perched on a tree branch',
        'bunny': 'a fluffy white rabbit sitting on green grass',
        'goldfish': 'a bright orange goldfish swimming in clear water',
        'hamster': 'a small golden hamster holding a sunflower seed',
        'turtle': 'a small green turtle walking on a rock',
        'pet': 'a dog and a cat sitting together on a living room rug',
        'puppy': 'a small golden retriever puppy sitting on a lawn',
        'kitten': 'a small tabby kitten sitting on a soft blanket',
    },
    'animals-wild': {
        'elephant': 'a large gray elephant walking across a savanna',
        'giraffe': 'a tall giraffe standing beside an acacia tree',
        'zebra': 'a zebra standing on dry grassland',
        'lion': 'a male lion with a thick mane resting on a rock',
        'tiger': 'an orange tiger with black stripes walking through grass',
        'bear': 'a brown bear standing in a forest clearing',
        'monkey': 'a small monkey sitting on a tree branch',
        'panda': 'a giant panda sitting and eating bamboo',
        'camel': 'a camel standing on a sand dune',
        'deer': 'a young deer standing in a forest meadow',
        'fox': 'a red fox standing in a snowy field',
        'dinosaur': 'a life-size dinosaur model standing in a park',
        'crocodile': 'a crocodile lying on a muddy river bank',
        'snake': 'a green snake coiled on a tree branch',
    },
    'animals-water': {
        'fish': 'a bright orange fish swimming in clear blue water',
        'whale': 'a large whale surfacing in the open ocean',
        'dolphin': 'a dolphin leaping out of the sea',
        'octopus': 'an octopus resting on a rock under water',
        'crab': 'a red crab on a sandy beach',
        'starfish': 'an orange starfish on wet sand',
        'frog': 'a green frog sitting on a lily pad',
        'pond': 'a small calm pond with lily pads and reeds',
        'snail': 'a snail crawling on a green leaf',
        'shark': 'a shark swimming in deep blue ocean water',
    },
    'animals-bug': {
        'butterfly': 'a colorful butterfly resting on a flower',
        'bee': 'a honeybee sitting on a yellow flower',
        'beetle': 'a shiny green beetle on a leaf',
        'bug': 'a small green bug on a leaf',
        'ant': 'a black ant on a sandy path',
        'ladybug': 'a red ladybug with black spots on a green leaf',
        'spider': 'a spider sitting in its web',
        'worm': 'a pink earthworm on dark soil',
        'wing': 'a close-up of a bird with its wings spread open',
        'tail': 'a close-up of a dog wagging its tail',
        'beak': 'a close-up of a bird showing its beak',
        'feather': 'a single bird feather lying on a wooden table',
    },

    # ============================ 基础认知 ============================
    'colors': {
        'red': 'a red apple, a red strawberry and a red toy car on a white table',
        'blue': 'a blue toy car, a blue balloon and a blue mug on a white table',
        'green': 'a green apple, green grapes and a green leaf on a white table',
        'yellow': 'a yellow banana, a yellow lemon and a yellow rubber duck on a white table',
        'orange': 'an orange fruit, orange carrots and an orange ball on a white table',
        'pink': 'a pink flower, a pink cupcake and a pink balloon on a white table',
        'purple': 'purple grapes, a purple eggplant and a purple flower on a white table',
        'brown': 'a brown teddy bear, a brown potato and a brown leather shoe on a white table',
        'black': 'a black hat, a black umbrella and a black shoe on a white table',
        'white': 'a white egg, a white cup and a white flower on a dark wooden table',
        'colorful': 'a bunch of balloons in many bright colors floating against a blue sky',
    },
    'numbers': {
        'one': 'one single red apple on a wooden table',
        'two': 'two red apples side by side on a wooden table',
        'three': 'three red apples in a row on a wooden table',
        'four': 'four red apples in a row on a wooden table',
        'five': 'five red apples in a row on a wooden table',
        'six': 'six red apples in a row on a wooden table',
        'seven': 'seven red apples in a row on a wooden table',
        'eight': 'eight red apples in a row on a wooden table',
        'nine': 'nine red apples in a row on a wooden table',
        'ten': 'ten red apples in a row on a wooden table',
        'number': 'a pile of colorful wooden toy blocks stacked on a table',
    },
    'shapes': {
        'circle': 'a round white plate seen from above on a wooden table',
        'square': 'a square wooden cutting board seen from above on a table',
        'triangle': 'a triangular slice of watermelon on a white plate',
        'heart': 'a red heart-shaped cookie on a white plate',
        'star': 'a golden star-shaped cookie on a white plate',
        'rectangle': 'a rectangular brown envelope on a wooden table',
        'oval': 'an oval white plate seen from above on a wooden table',
        'diamond': 'a diamond-shaped wooden tile on a table',
        'line': 'a single long straight pencil lying on a white sheet of paper',
        'dot': 'a white sheet of paper with one single round black dot in the center',
    },

    # ============================ 身体与人 ============================
    'body': {
        'eye': 'a close-up of a young child showing one brown eye',
        'ear': 'a close-up of a young child showing one ear',
        'nose': 'a close-up of a young child showing the nose',
        'mouth': 'a close-up of a young child smiling with an open mouth',
        'face': 'a close-up portrait of a young child face',
        'head': 'a portrait of a young child from the shoulders up',
        'hair': 'a close-up of a young child with thick brown hair',
        'hand': 'a close-up of a young child open hand',
        'arm': 'a young child raising one arm',
        'leg': 'a young child sitting on a step showing both legs',
        'foot': 'a close-up of a young child bare foot',
        'body': 'a full-body photo of a young child standing on a lawn',
        'teeth': 'a close-up of a young child smiling showing white teeth',
    },
    'family': {
        'mom': 'a young mother holding her small child',
        'dad': 'a father playing with his small child on a lawn',
        'baby': 'a baby sitting on a soft blanket',
        'boy': 'a five year old boy smiling at the camera',
        'girl': 'a five year old girl smiling at the camera',
        'sister': 'a girl hugging her younger sister',
        'brother': 'a boy playing with his little brother',
        'grandma': 'a grandmother reading a book with her grandchild',
        'grandpa': 'a grandfather walking with his grandchild in a park',
        'family': 'a family of four walking together in a park',
        'friend': 'two children playing together on a lawn',
        'people': 'a small group of people walking on a city sidewalk',
    },
    'jobs': {
        'doctor': 'a doctor in a white coat with a stethoscope around the neck',
        'nurse': 'a nurse in blue scrubs standing in a hospital corridor',
        'firefighter': 'a firefighter in full gear standing next to a red fire truck',
        'police': 'a police officer in uniform standing next to a patrol car',
        'farmer': 'a farmer in overalls and a straw hat standing in a field',
        'mail carrier': 'a mail carrier with a shoulder mail bag next to a mailbox',
        'student': 'a school student wearing a backpack',
        'teacher': 'a teacher standing in front of a classroom blackboard',
        'driver': 'a bus driver sitting at the steering wheel of a bus',
        'cook': 'a cook in a white chef hat standing in a kitchen',
    },

    # ============================ 食物 ============================
    'food-fruit': {
        'apple': 'a single red apple on a wooden table',
        'banana': 'a single yellow banana on a wooden table',
        'orange': 'a single whole orange fruit on a wooden table',
        'pear': 'a single yellow pear on a wooden table',
        'grapes': 'a bunch of purple grapes on a wooden table',
        'strawberry': 'a single red strawberry on a wooden table',
        'watermelon': 'a slice of red watermelon on a white plate',
        'lemon': 'a single yellow lemon on a wooden table',
        'blueberries': 'a small bowl of fresh blueberries on a wooden table',
        'melon': 'a halved cantaloupe melon showing the orange flesh',
        'fruit': 'a bowl of mixed fresh fruit, apple, banana, orange and grapes',
    },
    'food-veg': {
        'vegetable': 'a basket of fresh vegetables, carrots, tomatoes and broccoli',
        'carrots': 'three fresh carrots on a wooden table',
        'corn': 'a fresh ear of yellow corn on a wooden table',
        'pea': 'fresh green peas in an open pea pod',
        'bean': 'a pile of dried beans on a wooden table',
        'potato': 'a single brown potato on a wooden table',
        'tomato': 'a single ripe red tomato on a wooden table',
        'onion': 'a single yellow onion on a wooden table',
        'pumpkin': 'a large orange pumpkin on a wooden floor',
        'broccoli': 'a fresh green broccoli on a wooden table',
    },
    'food-daily': {
        'bread': 'a loaf of fresh bread on a wooden cutting board',
        'egg': 'a single brown egg on a wooden table',
        'milk': 'a glass of white milk on a wooden table',
        'water': 'a clear glass of water on a wooden table',
        'rice': 'a bowl of cooked white rice',
        'noodles': 'a bowl of cooked noodles',
        'soup': 'a bowl of hot vegetable soup',
        'juice': 'a glass of orange juice on a wooden table',
        'meat': 'a cooked piece of meat on a white plate',
        'cereal': 'a bowl of breakfast cereal with milk',
        'pizza': 'a round cheese pizza on a wooden board',
        'food': 'a plate of food with rice, vegetables and meat on a table',
        'lunch': 'a lunch tray with a sandwich, fruit and a glass of milk',
    },
    'food-sweet': {
        'cookie': 'a single chocolate chip cookie on a white plate',
        'cake': 'a round layer cake with cream on a cake stand',
        'cupcake': 'a single cupcake with pink frosting',
        'candy': 'a small pile of colorful wrapped candies',
        'pie': 'a slice of apple pie on a white plate',
        'brownie': 'a square chocolate brownie on a white plate',
        'ice cream': 'a scoop of vanilla ice cream in a waffle cone',
        'chocolate': 'a bar of milk chocolate on a white plate',
        'snack': 'a small bowl of crackers and nuts',
        'cream': 'a dollop of white whipped cream on a slice of cake',
    },

    # ============================ 穿戴 ============================
    'clothes': {
        'hat': 'a straw hat with a ribbon on a wooden table',
        'cap': 'a blue baseball cap on a wooden table',
        'shirt': 'a folded light blue button shirt on a wooden table',
        'T-shirt': 'a folded plain white T-shirt on a wooden table',
        'dress': 'a pink dress hanging on a hanger',
        'coat': 'a warm winter coat hanging on a coat rack',
        'jacket': 'a denim jacket hanging on a hook',
        'sweater': 'a folded knitted sweater on a wooden table',
        'pants': 'a pair of folded trousers on a wooden table',
        'jeans': 'a pair of blue jeans folded on a wooden table',
        'socks': 'a pair of striped socks on a wooden table',
        'shoes': 'a pair of small sneakers on a wooden floor',
        'boots': 'a pair of brown rain boots on a wooden floor',
        'scarf': 'a knitted red scarf on a wooden table',
        'clothes': 'a neat pile of folded children clothes on a wooden table',
    },
    'clothes-acc': {
        'belt': 'a brown leather belt coiled on a wooden table',
        'sunglasses': 'a pair of sunglasses on a wooden table',
        'helmet': 'a bicycle helmet on a wooden table',
        'swimsuit': 'a child swimsuit laid flat on a wooden table',
        'skates': 'a pair of roller skates on a wooden floor',
        'mitten': 'a single knitted mitten on a wooden table',
        'gloves': 'a pair of winter gloves on a wooden table',
        'bow': 'a pink ribbon bow on a wooden table',
        'cape': 'a red superhero cape hanging on a hook',
        'mask': 'a colorful eye mask on a wooden table',
    },

    # ============================ 物品 ============================
    'toys': {
        'toy': 'a pile of colorful toys on a play rug',
        'ball': 'a single colorful rubber ball on a lawn',
        'blocks': 'a stack of colorful wooden building blocks on a rug',
        'doll': 'a rag doll sitting on a wooden chair',
        'kite': 'a colorful kite flying in a blue sky',
        'robot': 'a small toy robot standing on a wooden floor',
        'drum': 'a small toy drum on a wooden floor',
        'swing': 'a swing hanging from a tree branch in a garden',
        'slide': 'a playground slide in a park',
        'puzzle': 'a wooden jigsaw puzzle with large pieces on a table',
        'game': 'two children playing a board game at a table',
        'teddy bear': 'a brown teddy bear sitting on a bed',
        'paint': 'a set of colorful paint pots with a brush on a table',
    },
    'sports': {
        'baseball': 'a white baseball on a grass field',
        'basketball': 'an orange basketball on a wooden gym floor',
        'football': 'a brown American football on a grass field',
        'soccer': 'a black and white soccer ball on a grass field',
        'tennis': 'a yellow tennis ball on a tennis court',
        'golf': 'a white golf ball on a green golf course',
        'volleyball': 'a white volleyball on a sand court',
        'bat': 'a wooden baseball bat lying on a grass field',
        'team': 'a children soccer team standing together on a grass field',
        'skateboard': 'a skateboard on a sidewalk',
    },
    'vehicles': {
        'car': 'a small family car parked on a street',
        'bus': 'a yellow school bus parked on a street',
        'truck': 'a large delivery truck on a road',
        'train': 'a passenger train on a railway track',
        'plane': 'a passenger airplane flying in a blue sky',
        'boat': 'a small wooden boat floating on a lake',
        'bike': 'a child bicycle standing on a garden path',
        'taxi': 'a yellow taxi cab on a city street',
        'wagon': 'a horse drawn wagon on a country road',
        'ship': 'a large ship sailing on the sea',
        'helicopter': 'a helicopter flying in a blue sky',
    },
    'home': {
        'house': 'a cozy family house with a garden',
        'door': 'a wooden front door of a house',
        'window': 'a house window with white curtains',
        'room': 'a bright living room with a sofa and a window',
        'bed': 'a child bed with a blanket and a pillow',
        'table': 'a wooden dining table in a room',
        'chair': 'a single wooden chair in a room',
        'desk': 'a wooden desk with a lamp in a room',
        'sofa': 'a gray sofa in a living room',
        'lamp': 'a table lamp on a wooden table',
        'pillow': 'a soft pillow on a bed',
        'blanket': 'a folded knitted blanket on a bed',
        'rug': 'a round rug on a wooden floor',
        'wall': 'a plain painted wall of a room with a window',
        'bathtub': 'a white bathtub in a bathroom',
    },
    'kitchen': {
        'cup': 'a single ceramic cup on a wooden table',
        'bowl': 'a single ceramic bowl on a wooden table',
        'plate': 'a single white plate on a wooden table',
        'spoon': 'a single metal spoon on a wooden table',
        'fork': 'a single metal fork on a wooden table',
        'napkin': 'a folded cloth napkin on a wooden table',
        'bottle': 'a glass bottle on a wooden table',
        'pot': 'a cooking pot on a kitchen stove',
        'box': 'a closed cardboard box on a wooden table',
        'bag': 'a paper shopping bag on a wooden table',
        'fridge': 'a white refrigerator in a kitchen',
    },
    'school': {
        'book': 'a closed picture book on a wooden table',
        'pencil': 'a single yellow pencil on a wooden table',
        'paper': 'a stack of white paper sheets on a wooden table',
        'eraser': 'a single pink eraser on a wooden table',
        'crayon': 'a few colorful crayons on a wooden table',
        'backpack': 'a child backpack on a wooden floor',
        'ruler': 'a wooden ruler on a wooden table',
        'scissors': 'a pair of scissors on a wooden table',
        'glue': 'a glue stick on a wooden table',
        'letter': 'a single wooden alphabet block on a table',
        'word': 'a child pointing at a picture book on a table',
        'page': 'an open book with a blank white page',
    },
    'daily': {
        'key': 'a single metal key on a wooden table',
        'clock': 'a round wall clock in a room',
        'phone': 'a smartphone on a wooden table',
        'umbrella': 'an open umbrella standing on a sidewalk',
        'map': 'a folded paper map on a wooden table',
        'suitcase': 'a small suitcase standing on a floor',
        'TV': 'a television in a living room',
        'mirror': 'a wall mirror in a room',
        'towel': 'a folded towel on a bathroom shelf',
        'soap': 'a bar of soap on a bathroom sink',
        'toothbrush': 'a single toothbrush on a bathroom sink',
        'basket': 'a woven basket on a wooden table',
    },
    'tools': {
        'hammer': 'a claw hammer on a wooden workbench',
        'drill': 'a power drill on a wooden workbench',
        'saw': 'a hand saw on a wooden workbench',
        'rake': 'a garden rake leaning on a garden fence',
        'shovel': 'a shovel leaning against a garden wall',
        'hose': 'a green garden hose coiled on a lawn',
        'bench': 'a wooden bench in a park',
        'fence': 'a white wooden fence around a garden',
        'bucket': 'a metal bucket on a lawn',
        'ladder': 'a wooden ladder leaning against a wall',
    },

    # ============================ 场所 ============================
    'places': {
        'home': 'a cozy house with a lit window at dusk',
        'school': 'a school building with a playground in front',
        'classroom': 'an empty classroom with desks and a blackboard',
        'library': 'a library room with shelves full of books',
        'park': 'a city park with trees, a lawn and a path',
        'zoo': 'elephants in a zoo enclosure with visitors watching',
        'store': 'a grocery store aisle with shelves of food',
        'beach': 'a sandy beach with the sea and waves',
        'city': 'a city skyline with tall buildings',
        'garden': 'a flower garden with blooming flowers',
        'backyard': 'a backyard with a lawn, a fence and a tree',
        'playground': 'a playground with swings and a slide',
        'gym': 'an indoor gym with a basketball court',
        'bookstore': 'a bookstore with shelves of books',
    },
    'street': {
        'street': 'a city street with cars and buildings',
        'sidewalk': 'a sidewalk with a tree and a street lamp',
        'building': 'a tall building against a blue sky',
        'step': 'stone steps leading up to a door',
        'gate': 'a wooden garden gate',
        'mailbox': 'a red mailbox on a post beside a sidewalk',
        'seat': 'a wooden seat on a park bench',
        'road': 'a road stretching into the distance',
        'bridge': 'a bridge over a river',
        'lunchroom': 'a school cafeteria with tables and benches',
    },

    # ============================ 自然 ============================
    'sky': {
        'sun': 'the bright sun in a clear blue sky',
        'moon': 'the full moon in a dark night sky',
        'sky': 'a clear blue sky with a few white clouds',
        'cloud': 'a single fluffy white cloud in a blue sky',
        'rain': 'rain falling on a green lawn',
        'snow': 'snow falling on a field',
        'wind': 'a flag blowing strongly in the wind',
        'storm': 'a dark stormy sky with heavy rain and lightning',
        'rainbow': 'a rainbow across the sky after rain',
        'weather': 'a sky showing sun, clouds and rain in one view',
        'sunshine': 'bright sunshine shining through green tree leaves',
    },
    'season': {
        'spring': 'a spring scene with blooming flowers and green trees',
        'summer': 'a sunny summer beach scene with the sea',
        'fall': 'autumn trees with orange and yellow leaves',
        'winter': 'a winter scene with snow covering the ground and trees',
        'tree': 'a single large green tree in a field',
        'flower': 'a single blooming flower in a garden',
        'grass': 'close-up of fresh green grass blades',
        'leaf': 'a single green leaf lying on a wooden table',
        'seed': 'a small pile of seeds on a wooden table',
        'plant': 'a green potted plant on a windowsill',
        'acorn': 'a single brown acorn on a wooden table',
        'snowman': 'a snowman with a scarf and a carrot nose in a snowy field',
        'sled': 'a wooden sled standing on snow',
    },
    'earth': {
        'rock': 'a single gray rock on the ground',
        'mountain': 'a tall mountain with a snowy peak',
        'sand': 'close-up of golden sand on a beach',
        'dirt': 'a pile of brown dirt on the ground',
        'mud': 'wet brown mud on a path',
        'hole': 'a round hole dug in the ground',
        'log': 'a cut wooden log lying on the ground',
        'fire': 'a campfire burning with orange flames',
        'ice': 'clear ice cubes on a wooden table',
        'hill': 'a small green grassy hill',
    },
    'ocean': {
        'ocean': 'the open ocean with blue water to the horizon',
        'wave': 'a large ocean wave breaking',
        'lake': 'a calm lake with mountains behind',
        'river': 'a river flowing through a forest',
        'coast': 'a rocky coastline with the sea',
        'cliff': 'a high cliff above the sea',
        'seaweed': 'green seaweed underwater',
        'coral': 'colorful coral reef underwater',
        'dock': 'a wooden dock on a lake',
        'lighthouse': 'a lighthouse on a rocky shore',
    },

    # ============================ 动作（用情景演示） ============================
    'actions-body': {
        'go': 'a young child walking away down a garden path, seen from behind',
        'come': 'a young child walking toward the camera on a garden path',
        'walk': 'a young child walking in a park',
        'run': 'a young child running on a grass lawn',
        'jump': 'a young child jumping in the air on a grass lawn',
        'sit': 'a young child sitting on a wooden bench',
        'stand': 'a young child standing on a grass lawn',
        'sleep': 'a young child sleeping in bed under a blanket',
        'eat': 'a young child eating a sandwich at a table',
        'drink': 'a young child drinking milk from a glass',
        'swim': 'a young child swimming in a swimming pool',
        'fly': 'a bird flying in the sky with its wings spread',
        'play': 'a young child playing with toy blocks on a rug',
    },
    'actions-daily': {
        'look': 'a young child looking at a butterfly on a flower',
        'see': 'a young child looking out of a window at a garden',
        'read': 'a young child reading a picture book',
        'sing': 'a young child singing with an open mouth',
        'draw': 'a young child drawing with crayons on paper',
        'write': 'a young child writing with a pencil in a notebook',
        'open': 'a young child hand opening a wooden door',
        'close': 'a young child hand closing a wooden door',
        'make': 'a young child building a tower with wooden blocks',
        'find': 'a young child discovering a ladybug on a leaf',
        'help': 'an older child helping a toddler walk',
        'ride': 'a young child riding a bicycle',
        'wash': 'a young child washing hands under running water',
    },
    'actions-feel': {
        'hug': 'a mother and her child hugging',
        'kiss': 'a mother kissing her child on the cheek',
        'smile': 'a young child with a big smile',
        'laugh': 'a young child laughing happily',
        'cry': 'a young child crying with tears on the cheeks',
        'love': 'a mother holding her baby lovingly',
        'pat': 'a young child hand gently patting a dog',
        'wink': 'a young child winking one eye',
        'clap': 'a young child clapping hands',
        'fun': 'children laughing on a playground slide',
    },

    # ============================ 形容词（用对比情景演示） ============================
    'adj-size': {
        'big': 'a big elephant standing next to a small kitten',
        'small': 'a small kitten sitting next to a big dog',
        'little': 'a little bird perched on a branch',
        'long': 'a long snake stretched out on the ground',
        'short': 'a short pencil lying next to a long pencil',
        'tall': 'a tall giraffe standing next to a short goat',
        'round': 'a round orange fruit on a wooden table',
        'thin': 'a thin pencil lying next to a thick marker',
        'wide': 'a wide river seen from the bank',
        'heavy': 'a large heavy watermelon on a wooden table',
        'light': 'a light feather floating in the air',
        'many': 'many colorful balloons floating in the sky',
        'curly': 'a young child with curly hair',
    },
    'adj-feel': {
        'happy': 'a young child with a big happy smile and raised arms',
        'sad': 'a young child with a sad face looking down',
        'angry': 'a young child with an angry frowning face',
        'sleepy': 'a sleepy young child yawning in bed',
        'surprised': 'a young child with a surprised face and open mouth',
        'silly': 'a young child making a silly face with the tongue out',
        'hot': 'a steaming bowl of hot soup on a wooden table',
        'cold': 'a snow covered field in winter',
        'warm': 'a warm cup of cocoa with steam on a wooden table',
        'cool': 'a cool glass of lemonade with ice on a wooden table',
        'clean': 'a clean shiny white plate on a wooden table',
        'dirty': 'a pair of muddy dirty shoes on a doorstep',
        'fast': 'a cheetah running fast across a savanna',
        'slow': 'a snail moving slowly on a green leaf',
    },
    'adj-state': {
        'new': 'a new shiny pair of shoes in an open shoe box',
        'old': 'an old worn leather book on a wooden table',
        'good': 'a young child giving a thumbs up with a smile',
        'bad': 'a broken cracked plate on a wooden table',
        'nice': 'a nicely decorated birthday cake on a table',
        'quiet': 'a quiet empty library room',
        'loud': 'a cheering crowd of people in a stadium',
        'soft': 'a soft fluffy pillow on a bed',
        'hard': 'a hard gray rock on the ground',
        'wet': 'a wet puddle on a sidewalk after rain',
    },

    # ============================ 方位与时间（用情景演示） ============================
    'position-time': {
        'on': 'a cat sitting on top of a wooden table',
        'in': 'a toy car inside an open cardboard box',
        'under': 'a ball under a wooden table',
        'over': 'a bird flying over a lake',
        'up': 'a young child climbing up a ladder',
        'down': 'a young child sliding down a playground slide',
        'behind': 'a dog hiding behind a tree trunk',
        'next to': 'a cat sitting next to a dog',
        'out': 'a young child stepping out of a house door',
        'day': 'a bright sunny daytime scene in a park',
        'night': 'a night scene with a dark sky and stars',
        'morning': 'a sunrise over a field in the early morning',
        'evening': 'a sunset over a field in the evening',
    },

    # ============================ 高频词（用情景演示） ============================
    'sight': {
        'I': 'a young child touching his own chest with one hand, smiling at the camera',
        'me': 'a young child pointing at his own chest with one finger, smiling at the camera',
        'my': 'a young child holding his own toy against his chest with both hands',
        'you': 'a young child pointing toward the camera with one finger',
        'we': 'three young children holding hands together',
        'it': 'a young child pointing at a small bird on a branch',
        'is': 'a single red apple on a wooden table',
        'can': 'a young child proudly holding up a drawing he made',
        'like': 'a young child happily hugging a puppy',
        'yes': 'a young child nodding with a big smile and a thumbs up',
        'no': 'a young child shaking his head with a raised hand',
        'not': 'a young child pushing a plate of food away',
    },

    # ============================ 节日 ============================
    'holiday': {
        'birthday': 'a birthday cake with lit candles on a table',
        'party': 'children at a birthday party with balloons',
        'gift': 'a wrapped gift box with a ribbon on a table',
        'card': 'a handmade greeting card on a wooden table',
        'candle': 'a single lit candle on a wooden table',
        'Christmas': 'a decorated Christmas tree with ornaments',
        'Santa': 'a person dressed as Santa Claus',
        'lights': 'a string of warm glowing fairy lights',
        'stocking': 'a red Christmas stocking hanging on a wall',
        'balloon': 'a single red balloon floating in the air',
    },
}

# ---------------------------------------------------------------------------
# 统一风格后缀 · 部位/表情特写专用
# 强调「只露该部位」+ 解剖正确，专治「画成整张小孩正脸」和「手脚混淆」
# ---------------------------------------------------------------------------
STYLE_MACRO = (
    "extreme macro close-up photograph, DSLR photo, "
    "the subject fills the entire frame, cropped tightly so that only the subject is visible, "
    "sharp focus, soft even natural lighting, plain simple uncluttered background, "
    "true-to-life colors, high detail, anatomically correct, natural proportions, "
    "no text, no letters, no captions, no watermark, no logo, no border"
)

# 少数「教学内容本身就是文字」的词（word / letter / numbers 等）用这个后缀：
# 去掉 no text 约束，但仍然禁止水印与边框。
# 航拍全景后缀：用于「农场」这类需要一眼看出整体的上位词
STYLE_AERIAL = (
    "aerial drone photograph, real photograph, DSLR photo, natural daylight, soft even lighting, "
    "sharp focus across the whole picture, true-to-life colors, high detail, "
    "no text, no letters, no captions, no watermark, no logo, no border"
)

STYLE_TEXT = (
    "real photograph, DSLR photo, natural daylight, soft even lighting, "
    "the subject centered and filling most of the frame, sharp focus on the subject, "
    "simple clean uncluttered background, true-to-life colors, high detail, "
    "no watermark, no logo, no border"
)

# ---------------------------------------------------------------------------
# v2 重写层（2026-12-11）
#
# 【为什么】首轮 462 张图用本机视觉模型（ollama qwen2.5vl:7b）逐张质检 +
#   人工复核后，发现两类系统性问题：
#   1. 身体部位/表情类：提示词用 "a young child ..." 作主语 → 模型画出整个小孩正脸，
#      eye/nose/ear/mouth 四张几乎一样，毫无区分度；foot 甚至出现「手长成脚」的错误。
#   2. 部分抽象词的情景没把词义演出来：sun 图里没有太阳、under 的球在桌上而非桌下、
#      hot 的汤没有蒸汽、tail/beak 看不到目标部位、eight/nine/ten 一排苹果被画面裁切。
#
# 【怎么改】只重写有问题的词，其余沿用原提示词。改法原则：
#   - 部位：主体直接写部位本身，不出现 "child"，用 STYLE_MACRO 强制特写
#   - 抽象词：必须有「一眼可辨」的视觉线索（蒸汽/冰/对比参照/明确参照物）
#   - 数量词：改成两排或网格，避免被画面裁切
#   - 去掉画面里的文字（贺卡、胶水标签、警车字样等）
#
# 【怎么用】改完跑 `python gen_images.py --redo --only <组id>` 重做对应组，
#   或 `python regen_v2.py` 一次重做本表全部词。
# ---------------------------------------------------------------------------
V2_SUBJECTS = {
    # ---------------- body：13 个全部重写为部位特写 ----------------
    'body': {
        'eye': ('macro', 'an extreme macro close-up of a single human eye, showing the brown iris, '
                         'the eyelashes and the eyebrow'),
        'ear': ('macro', 'an extreme close-up of a single human ear seen from the side, '
                         'with a little hair visible beside it'),
        'nose': ('macro', 'an extreme close-up of a human nose seen from the front, '
                          'showing only the nose and a little of both cheeks'),
        'mouth': ('macro', 'an extreme close-up of a human mouth with the lips slightly parted'),
        'teeth': ('macro', 'an extreme close-up of a wide smile showing a row of white teeth, '
                           'only the mouth and teeth are visible'),
        'hair': ('macro', 'an extreme close-up of a head of thick brown hair seen from behind, '
                          'the hair fills the frame'),
        'hand': ('macro', 'an extreme close-up of a single open human hand with five fingers '
                          'spread apart, the palm facing the camera'),
        'arm': ('std', 'one single bare human arm raised straight up vertically, '
                       'showing the whole arm from the shoulder to the open hand, '
                       'only one arm in the frame'),
        'leg': ('std', 'one single bare human leg seen from the side, showing the whole leg '
                       'from the hip down to the bare foot, standing on a wooden floor, '
                       'only one leg in the frame'),
        'foot': ('macro', 'an extreme close-up of a single bare human foot seen from the side, '
                          'standing on a wooden floor'),
        'face': ('std', 'a close-up portrait of a young child whole face, front view, '
                        'the face fills the frame'),
        'head': ('std', 'a close-up of a young child whole head in side profile view, '
                        'the head fills the frame'),
        'body': ('std', 'a full body photograph of a young child standing upright with both arms '
                        'hanging at the sides, the whole body from head to feet is visible'),
    },

    # ---------------- adj-feel：表情夸张化 + 温度加视觉线索 ----------------
    'adj-feel': {
        'happy': ('macro', 'an extreme close-up of a young child face with a huge joyful smile, '
                           'both arms raised high in the air'),
        'sad': ('macro', 'an extreme close-up of a young child face crying, with tears running '
                         'down both cheeks and a downturned mouth'),
        'angry': ('macro', 'an extreme close-up of a young child face with a furious frown, '
                           'deeply furrowed eyebrows and clenched teeth'),
        'sleepy': ('macro', 'an extreme close-up of a sleepy young child face yawning with a wide '
                            'open mouth and half closed eyes'),
        'surprised': ('macro', 'an extreme close-up of a young child face with a shocked '
                               'expression, both eyes wide open and the mouth wide open'),
        'silly': ('macro', 'an extreme close-up of a young child face making a silly expression '
                           'with the tongue sticking out and both eyes crossed'),
        'hot': ('std', 'a bowl of hot soup with thick white steam rising high above the bowl, '
                       'the steam is clearly visible'),
        'cold': ('std', 'a glass of water with ice cubes and white frost covering the outside '
                        'of the glass, on a wooden table'),
        'warm': ('std', 'a cup of hot cocoa with thick white steam rising from the cup, '
                        'the steam is clearly visible'),
        'cool': ('std', 'a glass of cold lemonade with ice cubes floating in it and water drops '
                        'on the outside of the glass'),
    },

    # ---------------- adj-size：对比必须一眼可见 ----------------
    'adj-size': {
        'big': ('std', 'a huge elephant standing right beside a tiny kitten on a lawn, '
                       'the elephant is many times larger than the kitten'),
        'small': ('std', 'a tiny kitten sitting right beside a huge elephant on a lawn, '
                         'the kitten is many times smaller than the elephant'),
        'little': ('std', 'a tiny baby bird sitting right beside a large adult bird on a branch, '
                          'the baby bird is far smaller than the adult bird'),
        'short': ('std', 'a very short stubby pencil lying right next to a very long pencil, '
                         'the two pencils are clearly different lengths'),
    },

    # ---------------- adj-state：nice 去掉文字 ----------------
    'adj-state': {
        'nice': ('std', 'a beautifully decorated birthday cake with colorful sprinkles and '
                        'cream flowers on a cake stand, no writing on the cake'),
    },

    # ---------------- position-time：方位关系必须清晰 ----------------
    'position-time': {
        'on': ('std', 'a red apple resting on top of a wooden table, the apple clearly sits '
                      'on the table surface'),
        'in': ('std', 'a small toy car sitting inside an open cardboard box, '
                      'the car is clearly inside the box'),
        'under': ('std', 'a red ball lying on the floor directly underneath a wooden table, '
                         'the ball is clearly below the table top'),
        'over': ('std', 'a wide calm blue lake filling the lower half of the frame, with one bird '
                        'flying in the sky directly above the water, the bird is small and '
                        'clearly above the lake'),
        'behind': ('std', 'a dog partly hidden behind a thick tree trunk, only the dog head '
                          'peeks out from behind the tree'),
        'next to': ('std', 'a cat and a dog sitting side by side next to each other on a rug'),
        'day': ('std', 'a bright sunny blue sky with the sun high above a green field, '
                       'no people in the scene'),
        'night': ('std', 'a deep blue night sky filled with many bright stars and a large glowing '
                         'full moon above a small house with lit windows, no people'),
    },

    # ---------------- sky：主体必须是天体/天气本身 ----------------
    'sky': {
        'sun': ('std', 'the bright round sun shining in a clear blue sky, '
                       'the sun is the only subject, no people'),
        'rain': ('std', 'heavy rain falling with visible rain streaks and puddles on a lawn, '
                        'no people in the scene'),
        'storm': ('std', 'a dark stormy sky with heavy rain and a bright lightning bolt '
                         'striking down, no people in the scene'),
        'sunshine': ('std', 'bright golden sunbeams streaming down through the leaves of a tree, '
                            'clear visible rays of light against a blue sky, no people'),
        'weather': ('std', 'a sky showing the sun, white clouds and falling rain all in one view, '
                           'no people in the scene'),
    },

    # ---------------- sight：代词手势必须明确可区分 ----------------
    'sight': {
        'I': ('std', 'a young child with one hand pressed flat on his own chest, '
                     'smiling at the camera'),
        'me': ('std', 'a young child pointing at his own nose with one finger, '
                      'looking down at his own finger'),
        'my': ('std', 'a young child hugging his own teddy bear tightly against his chest '
                      'with both arms'),
        'you': ('std', 'a young child pointing one finger straight at the camera, '
                       'looking straight at the viewer'),
        'we': ('std', 'three young children standing together holding hands, all smiling'),
        'no': ('std', 'a young child crossing both arms in front of his chest in a clear '
                      'refusal gesture, shaking his head'),
    },

    # ---------------- shapes：形状本身必须是主体 ----------------
    'shapes': {
        'oval': ('std', 'an oval shaped white plate seen from above on a wooden table, '
                        'the plate is clearly longer than it is wide'),
        'line': ('std', 'a single long straight black line drawn across a white sheet of paper, '
                        'nothing else on the paper'),
    },

    # ---------------- animals-bug：部位必须是主体 ----------------
    'animals-bug': {
        'tail': ('macro', 'an extreme close-up of a fluffy dog tail sticking up, '
                          'the tail fills the frame'),
        'beak': ('macro', 'an extreme close-up of a bird beak seen from the side, '
                          'the beak fills the frame'),
        'ant': ('macro', 'an extreme macro close-up of a single black ant on a sandy path, '
                         'the ant fills the frame'),
    },

    # ---------------- numbers：两排排列，避免裁切 ----------------
    'numbers': {
        'eight': ('std', 'eight red apples arranged in two neat rows of four on a wooden table, '
                         'all eight apples fully visible'),
        'nine': ('std', 'nine red apples arranged in three neat rows of three on a wooden table, '
                        'all nine apples fully visible'),
        'ten': ('std', 'ten red apples arranged in two neat rows of five on a wooden table, '
                       'all ten apples fully visible'),
    },

    # ---------------- family：brother 要有两个人 ----------------
    'family': {
        'brother': ('std', 'two brothers, an older boy with his arm around his little brother, '
                           'both smiling at the camera'),
    },

    # ---------------- holiday：party 要有派对气氛，card 要有图案 ----------------
    'holiday': {
        'party': ('std', 'a birthday party scene with a group of children wearing party hats, '
                         'colorful balloons and streamers, a cake on the table'),
        'card': ('std', 'a handmade greeting card with a colorful flower drawing on the front, '
                        'standing open on a wooden table, no writing on the card'),
        'birthday': ('std', 'a birthday cake with lit candles on a table, '
                            'no writing on the cake'),
    },

    # ---------------- places：bookstore 要与 library 区分，gym 去掉人物 ----------------
    'places': {
        'bookstore': ('std', 'a bookstore interior with a display table of colorful picture books '
                             'in the middle and bookshelves behind'),
        'gym': ('std', 'an empty indoor gym with a basketball court, a basketball hoop '
                       'and wooden floor, no people'),
        'zoo': ('std', 'elephants in a zoo enclosure with a fence and green trees, '
                       'no signs or text'),
        'store': ('std', 'a grocery store aisle with shelves of colorful fruits and vegetables, '
                         'no price tags or text'),
    },

    # ---------------- school：word 要能看出「单词」 ----------------
    'school': {
        'word': ('text', 'a white flashcard with the single English word CAT printed in large '
                        'bold black letters, the card lies on a wooden table'),
        'glue': ('std', 'a white glue stick standing on a wooden table, '
                        'the glue stick has a plain blank label with no writing'),
    },

    # ---------------- street：sidewalk 要突出人行道 ----------------
    'street': {
        'sidewalk': ('std', 'a clean paved sidewalk running alongside a road with a street lamp, '
                            'the sidewalk fills the lower half of the frame'),
    },

    # ---------------- vehicles：taxi 去掉文字 ----------------
    'vehicles': {
        'taxi': ('std', 'a yellow taxi cab with a roof light on a city street, '
                        'no text or letters on the car'),
    },
}


def get_subject(group, en):
    """取某组某词的主体描述；未覆盖时返回 None（由调用方报错）

    优先级：v3 层 > v2 层 > 原始 SUBJECTS。
    返回 (风格, 主体) 元组时由 build_prompt 选择风格后缀。
    """
    for layer in (V3_SUBJECTS, V2_SUBJECTS):
        g = layer.get(group)
        if g and en in g:
            return g[en]
    g = SUBJECTS.get(group)
    if not g:
        return None
    return g.get(en)


def build_prompt(group, en):
    """生成完整提示词；未覆盖返回 None

    v2 / v3 层的条目是 (风格, 主体) 元组：风格 'macro' 用 STYLE_MACRO，
    'text' 用 STYLE_TEXT，'aerial' 用 STYLE_AERIAL，'std' 用 STYLE。
    """
    s = get_subject(group, en)
    if not s:
        return None
    if isinstance(s, (tuple, list)):
        style = {'macro': STYLE_MACRO, 'text': STYLE_TEXT, 'aerial': STYLE_AERIAL}.get(s[0], STYLE)
        return s[1] + ', ' + style
    return s + ', ' + STYLE


def is_v2(group, en):
    """该词是否已按 v2 或 v3 重写（供 regen 脚本挑词）"""
    for layer in (V3_SUBJECTS, V2_SUBJECTS):
        g = layer.get(group)
        if g and en in g:
            return True
    return False


def is_v3(group, en):
    """该词是否已按 v3 重写"""
    g = V3_SUBJECTS.get(group)
    return bool(g and en in g)


def v3_words():
    """返回 v3 重写的全部 (组id, 英文)"""
    out = []
    for g, d in V3_SUBJECTS.items():
        for en in d:
            out.append((g, en))
    return out


def v2_words():
    """返回 v2 / v3 重写的全部 (组id, 英文)"""
    out = []
    for layer in (V3_SUBJECTS, V2_SUBJECTS):
        for g, d in layer.items():
            for en in d:
                out.append((g, en))
    return out


# ---------------------------------------------------------------------------
# v3 层：身体部位二次修正（2026-12-11）
#
# 【为什么再改】v2 把身体部位改成「孤立特写」后解决了区分度，但解剖结构不稳：
#   nose  写 "seen from the front" 被画成从下方仰视 → 鼻孔像眼睛，整张像怪脸
#   hand  写 "five fingers spread apart" 反而画出 6 根手指
#   arm   写 "raised straight up" → 露出腋毛，构图也不像手臂
#   leg   写 "one single leg from the hip" → 像断肢
#   foot  侧面特写 → 脚踝出现异常褶皱
#
# 【怎么改的】
#   1. 保留人体上下文（不追求"只露部位"），模型有上下文时解剖更准
#   2. 明确视角：camera at eye level / straight on，禁止仰视
#   3. 数量写死：one thumb and four fingers / exactly five toes
#   4. 负面词加：extra fingers, six fingers, fused fingers, body hair, armpit hair
#   5. 每词出 4 个候选（test_v3.py），人工放大核对后挑一张
#
# 【已选定的候选】在 scripts/raz-kids/_test/v3/ 下，落地时直接复制：
#   nose → noseE_1.jpg（俯视，鼻孔朝下不可见；noseD_1 是仰视鼻孔，已弃用）
#   hand → hand_1.jpg    arm → arm_1.jpg
#   leg  → leg_1.jpg      foot → foot_2.jpg
#   farm → _test/farm/farm_4.jpg（航拍全景：原图是红谷仓近景，看不出"农场"整体）
#
# 【怎么用】改完跑 `python regen_v2.py`（已兼容 v3 层）。
# ---------------------------------------------------------------------------
V3_SUBJECTS = {
    'body': {
        'nose': ('std', 'a photograph of a human nose taken from above, the camera looks down at '
                        'the nose, the nose tip points down toward the bottom of the picture, '
                        'the nostrils are completely hidden from view, only the nose bridge and '
                        'the rounded tip are visible, the frame is cropped so that no eyes and '
                        'no mouth are visible'),
        'hand': ('std', 'a close-up of a single open human hand held up, palm facing the camera, '
                        'the hand has exactly five digits: one thumb and four fingers, '
                        'all five digits are clearly separated and visible, '
                        'correct human hand anatomy'),
        'arm': ('std', 'a single bare human arm stretched out horizontally to the side, '
                       'seen from the front, showing the whole arm from the shoulder to the hand, '
                       'smooth hairless skin, the arm is the only subject in the frame'),
        'leg': ('std', 'the two bare legs of a young child standing on a wooden floor, '
                       'seen from the front, showing both legs from the shorts down to the bare '
                       'feet, the upper body is outside the frame, smooth hairless skin'),
        'foot': ('std', 'the two bare feet of a young child standing side by side on a wooden '
                        'floor, seen from the front at eye level, each foot has five toes, '
                        'correct human foot anatomy'),
    },
    # ---------------- 上位词：整体场景用航拍全景 ----------------
    'animals-farm': {
        'farm': ('aerial', 'an aerial photograph of a countryside farm taken from a drone, '
                           'the whole farm spreads out below, large crop fields, a red barn, '
                           'a silo, a farmhouse with a garden, a tractor, and sheep and cows '
                           'grazing in a fenced field'),
    },
}
