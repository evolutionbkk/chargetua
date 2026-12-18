// ios: เลข App Store ที่ตรวจชื่อแอปและผู้พัฒนาแล้ว (17 ธ.ค. 2026) · null = ยังยืนยันไม่ได้ ให้ค้นในสโตร์แทน
// connect: 'handoff' = ส่งต่อไปแอปของค่าย · เมื่อมีสัญญา roaming ให้เพิ่ม driver ที่มี start/status/stop แบบ EV.demo
window.OPERATORS = [
["pluz","EV Station PluZ",6535679105,"#1259a8"],["volta","PEA VOLTA",1503297093,"#6d2f8e"],["pupa","Termfai (PUPA)",6741893096,"#2b7a8c"],
["elexa","EleXA",1557651291,"#0a47c2"],["mea","MEA EV",1321755208,"#c94a0c"],["ea","EA Anywhere",6480576942,"#4b7a1c"],["rever","ReverSharger",1492566430,"#111111"],
["recharge","Recharge",null,"#2b62b5"],["altervim","Altervim",1623559338,"#3f7f12"],["onecharge","OneCharge",null,"#1b6fb8"],["evolt","EVolt",1471528625,"#b94a12"],
["ginka","Ginka",null,"#14453a"],["mecharge","MeCharge",null,"#222222"],["igreen","iGreen+",6459449843,"#0b7d54"],["spark","SPARK EV",6478201256,"#9a4312"],
["onion","on-ion",6670298971,"#1b1464"],["haup","Haup",1483563985,"#1556b8"],["chargeplus","CHARGE+",1481750244,"#1d7c36"],["eosvolt","EOSVOLT",6467691034,"#3f467f"],
["espro","ESPRO",6738077091,"#b8470f"],["gpowers","G Powers",6456386727,"#27768f"],["sunpower","Sun Power",null,"#3c7a2a"],["tocharge","ToCharge",6739337101,"#8a5a00"],
["evone","EV One",null,"#3f68b5"],["ponix","PONIX",6755293429,"#1f2f4f"],["wincharge","WinCharge",6817849241,"#1c5da8"],["charge24","Charge24",6458036154,"#11131c"],
["plux","Plux",6753805585,"#07583a"],["ei","EI Charge",6475749281,"#0b3389"],["kq","KQCharge",6744957409,"#7a5a00"],["terra","Terra Charge",6462874422,"#1a2fb0"],
["mobilix","MOBILIX EV",6480089596,"#8a5410"],["gentari","Gentari Go",6464343626,"#6b2bb3"],["voltx","VoltX",null,"#152238"],["evcloud","EV Cloud",null,"#0d3346"],
["atcharz","ATCharZ",null,"#0b3566"],["moonlight","Moonlight EV",null,"#2b2f8f"],["nexmoev","NexMoev",6737757574,"#0a44b0"],["galvanic","Galvanic",1639079783,"#43761a"],
["mg","MG",1614430167,"#b3121c"],["tesla","Tesla",582007913,"#c01230"],["planet","Planet Charge",6505101358,"#1a1a3a"]
].map(([id,name,ios,color]) => ({id,name,ios,color,connect:"handoff"}));
// ชื่อที่คนเรียกกันซึ่งไม่อยู่ในชื่อแอป ใช้ตอนค้นหาเท่านั้น
window.OP_ALIAS = {pluz:"PTT ปตท พีทีที OR โออาร์", volta:"PEA การไฟฟ้าส่วนภูมิภาค กฟภ", mea:"MEA การไฟฟ้านครหลวง กฟน", elexa:"EGAT กฟผ", ea:"EA Energy Absolute", tesla:"เทสลา"};
// จำนวนสาขาที่ค่ายประกาศ (มีแหล่งอ้างอิง) เพื่อบอกว่าแผนที่ยังไม่ครบ
window.OP_NETWORK = {pluz:{n:"กว่า 1,350 แห่ง", asof:"เม.ย. 2026", src:"https://www.thairath.co.th/news/auto/evcar/2937039"}};
