# -*- coding: utf-8 -*-
"""RAZ 启蒙词库（5 岁前）· 词表数据源

【唯一数据源】改词表只改本文件，然后重跑：
    python build_raz_kids.py

分组原则
  - 每组 10-15 词（5 岁前单次学习量）
  - 每组一个独立牌组（raz-kids-<组id>）
  - level=1 为「5 岁前核心」，level=2 为「进阶」，网站按两段展示

词来源（src 字段，务必如实理解）
  AA  来自站点现有 data/raz-aa.js —— 已由 RAZ AA 书目逐页核对过
  A   依据 RAZ A 级书目标题/主题推断的词（如 My Face / Fruit / Going Places），
      **未逐页核对原书**，请以实际绘本为准
  X   5 岁前常见补充词（非 RAZ 词表内），用于把小组补到 10 词
"""

# ---------------------------------------------------------------
# 新增词（不在 data/raz-aa.js 里的）：en -> (zh, emoji, src)
# ---------------------------------------------------------------
NEW_WORDS = {
    # 动物
    'puppy':      ('小狗', '🐶', 'A'),
    'kitten':     ('小猫', '🐱', 'A'),
    'snail':      ('蜗牛', '🐌', 'A'),
    'shark':      ('鲨鱼', '🦈', 'X'),
    'ant':        ('蚂蚁', '🐜', 'X'),
    'ladybug':    ('瓢虫', '🐞', 'X'),
    'spider':     ('蜘蛛', '🕷️', 'X'),
    'worm':       ('蚯蚓', '🪱', 'X'),
    # 形状
    'rectangle':  ('长方形', '🟧', 'X'),
    'oval':       ('椭圆形', '🥚', 'X'),
    'diamond':    ('菱形', '🔶', 'X'),
    'line':       ('线', '➖', 'X'),
    'dot':        ('点', '⚫', 'X'),
    # 身体
    'hair':       ('头发', '💇', 'A'),
    'teeth':      ('牙齿', '🦷', 'A'),
    # 职业
    'nurse':      ('护士', '🧑‍⚕️', 'X'),
    'driver':     ('司机', '🚗', 'X'),
    'cook':       ('厨师', '🧑‍🍳', 'X'),
    # 水果 / 蔬菜 / 甜点
    'pear':       ('梨', '🍐', 'A'),
    'grapes':     ('葡萄', '🍇', 'A'),
    'strawberry': ('草莓', '🍓', 'A'),
    'watermelon': ('西瓜', '🍉', 'A'),
    'lemon':      ('柠檬', '🍋', 'A'),
    'broccoli':   ('西兰花', '🥦', 'A'),
    'ice cream':  ('冰淇淋', '🍦', 'X'),
    'chocolate':  ('巧克力', '🍫', 'X'),
    # 衣服 / 配饰
    'T-shirt':    ('T恤', '👕', 'X'),
    'pants':      ('裤子', '👖', 'A'),
    'gloves':     ('手套', '🧤', 'A'),
    'mask':       ('面具', '🎭', 'A'),
    # 玩具 / 运动
    'puzzle':     ('拼图', '🧩', 'X'),
    'teddy bear': ('泰迪熊', '🧸', 'X'),
    'skateboard': ('滑板', '🛹', 'X'),
    # 交通
    'train':      ('火车', '🚂', 'A'),
    'ship':       ('轮船', '🚢', 'X'),
    'helicopter': ('直升机', '🚁', 'X'),
    # 家具 / 厨房 / 学习 / 日常
    'sofa':       ('沙发', '🛋️', 'A'),
    'lamp':       ('台灯', '💡', 'A'),
    'fork':       ('叉子', '🍴', 'A'),
    'fridge':     ('冰箱', '🗄️', 'A'),
    'crayon':     ('蜡笔', '🖍️', 'A'),
    'ruler':      ('尺子', '📏', 'A'),
    'scissors':   ('剪刀', '✂️', 'A'),
    'mirror':     ('镜子', '🪞', 'A'),
    'towel':      ('毛巾', '🛁', 'A'),
    'soap':       ('肥皂', '🧼', 'A'),
    'toothbrush': ('牙刷', '🪥', 'A'),
    'basket':     ('篮子', '🧺', 'X'),
    'bucket':     ('桶', '🪣', 'X'),
    'ladder':     ('梯子', '🪜', 'X'),
    # 场所 / 自然
    'road':       ('马路', '🛣️', 'X'),
    'bridge':     ('桥', '🌉', 'X'),
    'fall':       ('秋天', '🍂', 'A'),
    'hill':       ('小山', '🏞️', 'X'),
    # 动作
    'stand':      ('站', '🧍', 'X'),
    'wash':       ('洗', '🚿', 'A'),
    'clap':       ('拍手', '👏', 'A'),
    # 形容词
    'heavy':      ('重的', '🏋️', 'X'),
    'light':      ('轻的', '🪶', 'X'),
    'angry':      ('生气的', '😠', 'A'),
    'sleepy':     ('困的', '😪', 'A'),
    'surprised':  ('惊讶的', '😲', 'A'),
    'silly':      ('傻傻的', '🤪', 'A'),
    'warm':       ('温暖的', '🌡️', 'A'),
    'cool':       ('凉爽的', '🍃', 'A'),
    'good':       ('好的', '👍', 'X'),
    'bad':        ('坏的', '👎', 'X'),
    'nice':       ('好的', '👌', 'X'),
    'quiet':      ('安静的', '🤫', 'X'),
    'loud':       ('大声的', '📢', 'X'),
    'soft':       ('软的', '🧸', 'X'),
    'hard':       ('硬的', '🧱', 'X'),
    'wet':        ('湿的', '💧', 'X'),
    # 方位 / 节日
    'out':        ('出去', '📤', 'A'),
    'Santa':      ('圣诞老人', '🎅', 'X'),
    'party':      ('派对', '🎉', 'A'),
}

# ---------------------------------------------------------------
# 对现有 AA 词的修正：en -> (zh, emoji)  留空则沿用 raz-aa.js 原值
# ---------------------------------------------------------------
OVERRIDE = {
    # 原词表写作 'orange color'，统一成 orange（橙色）；水果组另有 orange（橙子）
    'orange color': ('橙色', '🟠'),
}

# 旧词表 en -> 新词表 en：仅用于「学习进度迁移」时对齐，输出到 legacyEn 字段
LEGACY_ALIAS = {
    'orange': 'orange color',   # 颜色组的 orange 继承旧卡 'orange color' 的进度
}

# 允许跨组同形的词（英文拼写相同但词义不同，5 岁前两个都要学）
#   orange：颜色组=橙色，水果组=橙子
ALLOW_DUP = {'orange'}

# 配图文件名覆盖：仅在同形词需要区分文件时使用，(组id, en) -> 文件名（不含目录与扩展名）
SLUG_BY_GROUP = {
    ('colors', 'orange'): 'orange-color',   # 颜色组；水果组的 orange 用默认 orange.jpg
}

# ---------------------------------------------------------------
# 分组定义（顺序即网站展示顺序）
#   id     牌组 id 后缀（ASCII，勿改，改了会丢进度）
#   name   牌组名
#   cat    大类（仅展示用）
#   level  1=5岁前核心  2=进阶
#   words  词列表（AA 词直接写 en；新词见 NEW_WORDS）
# ---------------------------------------------------------------
GROUPS = [
    # ---------------- 动物 ----------------
    dict(id='animals-farm', name='动物·农场', cat='动物', level=1, emoji='🐮',
         words=['chicken', 'cow', 'duck', 'goat', 'pig', 'sheep', 'horse',
                'mouse', 'farm', 'animals']),
    dict(id='animals-pet', name='动物·宠物', cat='动物', level=1, emoji='🐶',
         words=['dog', 'cat', 'bird', 'bunny', 'goldfish', 'hamster',
                'turtle', 'pet', 'puppy', 'kitten']),
    dict(id='animals-wild', name='动物·野生', cat='动物', level=1, emoji='🦁',
         words=['elephant', 'giraffe', 'zebra', 'lion', 'tiger', 'bear',
                'monkey', 'panda', 'camel', 'deer', 'fox', 'dinosaur',
                'crocodile', 'snake']),
    dict(id='animals-water', name='动物·水边', cat='动物', level=1, emoji='🐟',
         words=['fish', 'whale', 'dolphin', 'octopus', 'crab', 'starfish',
                'frog', 'pond', 'snail', 'shark']),
    dict(id='animals-bug', name='昆虫与动物身体', cat='动物', level=2, emoji='🐞',
         words=['butterfly', 'bee', 'beetle', 'bug', 'ant', 'ladybug',
                'spider', 'worm', 'wing', 'tail', 'beak', 'feather']),

    # ---------------- 颜色 / 数字 / 形状 ----------------
    dict(id='colors', name='颜色', cat='基础认知', level=1, emoji='🎨',
         words=['red', 'blue', 'green', 'yellow', 'orange color', 'pink',
                'purple', 'brown', 'black', 'white', 'colorful']),
    dict(id='numbers', name='数字', cat='基础认知', level=1, emoji='🔢',
         words=['one', 'two', 'three', 'four', 'five', 'six', 'seven',
                'eight', 'nine', 'ten', 'number']),
    dict(id='shapes', name='形状', cat='基础认知', level=1, emoji='🔷',
         words=['circle', 'square', 'triangle', 'heart', 'star',
                'rectangle', 'oval', 'diamond', 'line', 'dot']),

    # ---------------- 身体 / 人 ----------------
    dict(id='body', name='身体', cat='身体与人', level=1, emoji='👤',
         words=['eye', 'ear', 'nose', 'mouth', 'face', 'head', 'hair',
                'hand', 'arm', 'leg', 'foot', 'body', 'teeth']),
    dict(id='family', name='家人', cat='身体与人', level=1, emoji='👨‍👩‍👧',
         words=['mom', 'dad', 'baby', 'boy', 'girl', 'sister', 'brother',
                'grandma', 'grandpa', 'family', 'friend', 'people']),
    dict(id='jobs', name='职业', cat='身体与人', level=2, emoji='👩‍⚕️',
         words=['doctor', 'nurse', 'firefighter', 'police', 'farmer',
                'mail carrier', 'student', 'teacher', 'driver', 'cook']),

    # ---------------- 食物 ----------------
    dict(id='food-fruit', name='水果', cat='食物', level=1, emoji='🍎',
         words=['apple', 'banana', 'orange', 'pear', 'grapes', 'strawberry',
                'watermelon', 'lemon', 'blueberries', 'melon', 'fruit']),
    dict(id='food-veg', name='蔬菜', cat='食物', level=1, emoji='🥕',
         words=['vegetable', 'carrots', 'corn', 'pea', 'bean', 'potato',
                'tomato', 'onion', 'pumpkin', 'broccoli']),
    dict(id='food-daily', name='主食与饮品', cat='食物', level=1, emoji='🍚',
         words=['bread', 'egg', 'milk', 'water', 'rice', 'noodles', 'soup',
                'juice', 'meat', 'cereal', 'pizza', 'food', 'lunch']),
    dict(id='food-sweet', name='甜点与零食', cat='食物', level=2, emoji='🍰',
         words=['cookie', 'cake', 'cupcake', 'candy', 'pie', 'brownie',
                'ice cream', 'chocolate', 'snack', 'cream']),

    # ---------------- 衣服 ----------------
    dict(id='clothes', name='衣服', cat='穿戴', level=1, emoji='👕',
         words=['hat', 'cap', 'shirt', 'T-shirt', 'dress', 'coat', 'jacket',
                'sweater', 'pants', 'jeans', 'socks', 'shoes', 'boots',
                'scarf', 'clothes']),
    dict(id='clothes-acc', name='穿戴与配饰', cat='穿戴', level=2, emoji='🧤',
         words=['belt', 'sunglasses', 'helmet', 'swimsuit', 'skates',
                'mitten', 'gloves', 'bow', 'cape', 'mask']),

    # ---------------- 物品 ----------------
    dict(id='toys', name='玩具', cat='物品', level=1, emoji='🧸',
         words=['toy', 'ball', 'blocks', 'doll', 'kite', 'robot', 'drum',
                'swing', 'slide', 'puzzle', 'game', 'teddy bear', 'paint']),
    dict(id='sports', name='运动', cat='物品', level=2, emoji='⚽',
         words=['baseball', 'basketball', 'football', 'soccer', 'tennis',
                'golf', 'volleyball', 'bat', 'team', 'skateboard']),
    dict(id='vehicles', name='交通工具', cat='物品', level=1, emoji='🚗',
         words=['car', 'bus', 'truck', 'train', 'plane', 'boat', 'bike',
                'taxi', 'wagon', 'ship', 'helicopter']),
    dict(id='home', name='家具与房间', cat='物品', level=2, emoji='🛏️',
         words=['house', 'door', 'window', 'room', 'bed', 'table', 'chair',
                'desk', 'sofa', 'lamp', 'pillow', 'blanket', 'rug', 'wall',
                'bathtub']),
    dict(id='kitchen', name='厨房用品', cat='物品', level=2, emoji='🍽️',
         words=['cup', 'bowl', 'plate', 'spoon', 'fork', 'napkin', 'bottle',
                'pot', 'box', 'bag', 'fridge']),
    dict(id='school', name='学习用品', cat='物品', level=2, emoji='🎒',
         words=['book', 'pencil', 'paper', 'eraser', 'crayon', 'backpack',
                'ruler', 'scissors', 'glue', 'letter', 'word', 'page']),
    dict(id='daily', name='日常物品', cat='物品', level=2, emoji='🔑',
         words=['key', 'clock', 'phone', 'umbrella', 'map', 'suitcase',
                'TV', 'mirror', 'towel', 'soap', 'toothbrush', 'basket']),
    dict(id='tools', name='工具与户外', cat='物品', level=2, emoji='🔨',
         words=['hammer', 'drill', 'saw', 'rake', 'shovel', 'hose', 'bench',
                'fence', 'bucket', 'ladder']),

    # ---------------- 场所 ----------------
    dict(id='places', name='场所', cat='场所', level=2, emoji='🏫',
         words=['home', 'school', 'classroom', 'library', 'park', 'zoo',
                'store', 'beach', 'city', 'garden', 'backyard',
                'playground', 'gym', 'bookstore']),
    dict(id='street', name='街道', cat='场所', level=2, emoji='🛣️',
         words=['street', 'sidewalk', 'building', 'step', 'gate', 'mailbox',
                'seat', 'road', 'bridge', 'lunchroom']),

    # ---------------- 自然 ----------------
    dict(id='sky', name='天空与天气', cat='自然', level=1, emoji='🌤️',
         words=['sun', 'moon', 'sky', 'cloud', 'rain', 'snow', 'wind',
                'storm', 'rainbow', 'weather', 'sunshine']),
    dict(id='season', name='四季与植物', cat='自然', level=1, emoji='🌱',
         words=['spring', 'summer', 'fall', 'winter', 'tree', 'flower',
                'grass', 'leaf', 'seed', 'plant', 'acorn', 'snowman',
                'sled']),
    dict(id='earth', name='大地', cat='自然', level=1, emoji='⛰️',
         words=['rock', 'mountain', 'sand', 'dirt', 'mud', 'hole', 'log',
                'fire', 'ice', 'hill']),
    dict(id='ocean', name='海洋与水', cat='自然', level=2, emoji='🌊',
         words=['ocean', 'wave', 'lake', 'river', 'coast', 'cliff',
                'seaweed', 'coral', 'dock', 'lighthouse']),

    # ---------------- 动作 ----------------
    dict(id='actions-body', name='动作·身体', cat='动作', level=1, emoji='🏃',
         words=['go', 'come', 'walk', 'run', 'jump', 'sit', 'stand',
                'sleep', 'eat', 'drink', 'swim', 'fly', 'play']),
    dict(id='actions-daily', name='动作·日常', cat='动作', level=2, emoji='✏️',
         words=['look', 'see', 'read', 'sing', 'draw', 'write', 'open',
                'close', 'make', 'find', 'help', 'ride', 'wash']),
    dict(id='actions-feel', name='动作·情感', cat='动作', level=1, emoji='🤗',
         words=['hug', 'kiss', 'smile', 'laugh', 'cry', 'love', 'pat',
                'wink', 'clap', 'fun']),

    # ---------------- 形容词 ----------------
    dict(id='adj-size', name='形容词·大小', cat='形容词', level=2, emoji='📏',
         words=['big', 'small', 'little', 'long', 'short', 'tall', 'round',
                'thin', 'wide', 'heavy', 'light', 'many', 'curly']),
    dict(id='adj-feel', name='形容词·感受', cat='形容词', level=1, emoji='😊',
         words=['happy', 'sad', 'angry', 'sleepy', 'surprised', 'silly',
                'hot', 'cold', 'warm', 'cool', 'clean', 'dirty', 'fast',
                'slow']),
    dict(id='adj-state', name='形容词·状态', cat='形容词', level=2, emoji='✨',
         words=['new', 'old', 'good', 'bad', 'nice', 'quiet', 'loud',
                'soft', 'hard', 'wet']),

    # ---------------- 方位 / 高频词 / 节日 ----------------
    dict(id='position-time', name='方位与时间', cat='基础词', level=1, emoji='🧭',
         words=['on', 'in', 'under', 'over', 'up', 'down', 'behind',
                'next to', 'out', 'day', 'night', 'morning', 'evening']),
    dict(id='sight', name='高频词', cat='基础词', level=2, emoji='💬',
         words=['I', 'me', 'my', 'you', 'we', 'it', 'is', 'can', 'like',
                'yes', 'no', 'not']),
    dict(id='holiday', name='节日与庆祝', cat='基础词', level=2, emoji='🎂',
         words=['birthday', 'party', 'gift', 'card', 'candle', 'Christmas',
                'Santa', 'lights', 'stocking', 'balloon']),
]
