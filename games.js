// 島名：招牌、標題都跟著這裡變。換新字要先用 glyph.py 把字形加進 glyphs.js。
const ISLAND = '隨叫隨島';
// 島上每一款遊戲的資料。改文案、改人數、把「準備中」改成「有多人版」，都在這裡。
// live：多人連線版做好了沒。big：約 200 人以上。team／solo：分組、個人賽。sheep：羊年限定。play：試玩檔案，空的就是還沒開放。
const GAMES = [
  { id: 'cake', name: '這蛋糕會倒', place: '蛋糕工地', line: '吊車放蛋糕，歪一點整座就開始晃。全隊接力疊同一座，沒輪到的人負責頂住。', how: '拖曳、放手', time: '45 到 90 秒', live: 1, big: 1, team: 1, solo: 1, fit: '想看全隊一起尖叫', play: 'games/cake.html' },
  { id: 'race', name: '搖旗奪標', place: '霓虹賽道', line: '全隊一起狂搖手機，搖得越快，大螢幕上的賽車衝越快。', how: '搖手機，也能用滑的', time: '約 1 分鐘', live: 1, big: 2, team: 1, fit: '開場把氣氛一次拉滿', play: 'games/race/solo.html', note: '這裡試的是一對一單挑版，用手指左右滑就能玩。' },
  { id: 'hanabi', name: '滿天花火', place: '煙火碼頭', line: '往上滑把煙火送上天，圈圈縮到最小時引爆。開場先炸出你的公司名字。', how: '上滑、抓時機', time: '約 1 分半', live: 1, big: 1, team: 1, solo: 1, fit: '壓軸或倒數時刻', play: 'games/hanabi.html' },
  { id: 'beer', name: '老闆，接好！', place: '熱炒店', line: '把啤酒推過長桌，停得離老闆越近越高分。推過頭，老闆就濕了。', how: '手指一推', time: '約 1 分鐘', live: 1, big: 1, team: 1, solo: 1, fit: '酒過三巡、敬酒之後', play: 'games/beer.html' },
  { id: 'bonus', name: '年終掉下來', place: '發財大樓', line: '入帳通知和准假單從天上掉下來，閃開「在嗎」。最後 8 秒老闆按加碼，分數兩倍。', how: '狂點', time: '約 30 秒', live: 1, big: 1, team: 1, solo: 1, fit: '請老闆上台的那一刻', play: 'games/bonus.html' },
  { id: 'cat', name: '貓咪雨', place: '貓貓小店', line: '貓從天上掉下來，接就對了。小心小黃瓜。', how: '點一點', time: '25 秒', live: 1, big: 1, team: 1, solo: 1, fit: '誰都會玩的暖場', play: 'games/cat.html' },
  { id: 'gold', name: '金錶雨', place: '金錶鐘塔', line: '金錶、獎盃一路掉，炸彈別碰。25 秒比誰手最快。', how: '點一點', time: '25 秒', live: 1, big: 1, team: 1, solo: 1, fit: '抽大獎前熱手', play: 'games/gold.html' },
  { id: 'quiz', name: '快問快答', place: '答題攝影棚', line: '像益智節目一樣搶答，題目可以全部換成你們公司的梗。', how: '四選一搶答', time: '依題數', solo: 1, fit: '考考誰最懂老闆', play: 'games/quiz.html' },
  { id: 'art', name: '名畫怪怪的', place: '怪怪美術館', line: '蒙娜麗莎在喝珍奶？五幅名畫，每幅藏了五個不該出現的東西。', how: '找碴', time: '約 2 分鐘', solo: 1, fit: '用餐時間邊吃邊玩', play: 'games/art.html' },
  { id: 'space', name: '宇宙怪怪的', place: '怪怪天文台', line: '那顆星球，其實是荷包蛋。真的太空照裡，藏了一堆假的星星。', how: '找碴', time: '約 2 分鐘', solo: 1, fit: '科技業、年輕團隊', play: 'games/space.html' },
  { id: 'jelly', name: '水母下班了', place: '水母礁', line: '按住蓄力往上游，吃光點，躲開「再改一版」。最後全場水母聚成一隻大鯨魚。', how: '按住、放開', time: '45 秒', solo: 1, fit: '想讓大家拿手機拍照', play: 'games/jelly.html' },
  { id: 'bingo', name: '咩在怕', place: '年貨桌賽羊場', line: '聽叫號點賓果，點越快，你的羊跑越遠。連成一線就飛起來。', how: '賓果加賽跑', time: '約 80 秒', live: 1, big: 1, solo: 1, sheep: 1, fit: '2027 羊年春酒', play: 'games/bingo.html' },
  { id: 'soon', name: '羊年牧場', place: '羊年牧場', line: '兩款羊年新遊戲正在整修，羊毛還沒吹乾。', sheep: 1, team: 1, soon: 1 },
];
