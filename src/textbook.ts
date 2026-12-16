import type { Word } from './quiz.ts'

// Preserve printed order within each lesson. Saved positions and attempts use these indices.
function lesson(unit: number, part: number, vocabulary: string, phrases: string, names = '') {
  const words: Word[] = []
  const categories: string[] = []
  for (const [category, rows] of [
    ['生词', vocabulary],
    ['短语与表达', phrases],
    ['专有名词', names],
  ]) {
    if (!rows) continue
    for (const row of rows.trim().split('\n')) {
      const [term, ...fields] = row.trim().split('|')
      const ipa = category === '短语与表达' ? '' : fields.shift()!
      if (category !== '生词') fields.unshift(category === '专有名词' ? '专名' : '短语')
      const meanings: string[] = []
      const groups: Word[3] = {}
      for (let i = 0; i < fields.length; i += 2) {
        groups[fields[i]] = fields[i + 1].split('，').map((m) => {
          const existing = meanings.indexOf(m)
          return existing < 0 ? meanings.push(m) - 1 : existing
        })
      }
      words.push([term, ipa, meanings, groups])
      categories.push(category)
    }
  }
  return { key: 'ix' + unit + part, label: `Unit ${unit} · iExplore ${part}`, unit, part, words, categories }
}

export const lessons = [
  lesson(1, 1, `
navigate|ˈnævɪɡeɪt|v.|理解，应付，导航，指引方向
campus|ˈkæmpəs|n.|校园
stain|steɪn|v.|玷污，留下污渍
mattress|ˈmætrəs|n.|床垫，褥垫
heartbeat|ˈhɑːtbiːt|n.|心跳，心搏，心跳声
literally|ˈlɪtərəli|adv.|确实地，真正地，不加夸张地
suburban|səˈbɜːbən|adj.|郊区的，市郊的
transition|trænˈzɪʃn|n.|过渡，转变，变革，变迁
complex|ˈkɒmpleks|adj.|复杂的，错综的，难懂的
brand-new|ˌbrænd ˈnjuː|adj.|全新的，崭新的，未用过的
disconnected|ˌdɪskəˈnektɪd|adj.|分离的，断开的，无关联的
kindergarten|ˈkɪndəɡɑːtn|n.|幼儿园，学前班
analyze|ˈænəlaɪz|vt.|分析，剖析
reconcile|ˈrekənsaɪl|vt.|调和，调解
versus|ˈvɜːsəs|prep.|与…相对，与…相比
sensation|senˈseɪʃn|n.|感受，感觉
uproot|ʌpˈruːt|v.|背井离乡，使某人背井离乡
drift|drɪft|vi.|漂流，飘移
lack|læk|vt.|没有，缺乏|n.|缺乏，没有
stable|ˈsteɪbl|adj.|稳定的，牢固的，不变的
foothold|ˈfʊthəʊld|n.|基础，立足点
bounce|baʊns|v.|弹起，反弹，反射，跳跃
adjust|əˈdʒʌst|vi.|适应
rhythm|ˈrɪðəm|n.|规则变化，节律模式，节奏，节律，节拍
constant|ˈkɒnstənt|n.|恒定的事物，不变的事|adj.|持续不断的，经常发生的
originally|əˈrɪdʒənəli|adv.|最初，原先
unique|juˈniːk|adj.|极好的，难得的，不同寻常的，特别的，独一无二的，独特的
autonomy|ɔːˈtɒnəmi|n.|自主能力，自主权
eventual|ɪˈventʃuəl|adj.|最终的，最后的
blossom|ˈblɒsəm|vi.|发展，成长，繁盛，兴旺，开花
`, `
in a way|在某种程度上，不完全地
turn out|最后结果是，最终成为
drop away|逐渐坠落，逐渐远去
stand out|显而易见，一目了然
back and forth|来回地
bridge the gap|缩短差距
come to terms with sth.|与某事妥协，对某事让步，接受
day in and day out|日复一日，天天
settle down|定居下来，过安定的生活
`, `
Penn|pen|宾夕法尼亚大学
California|ˌkælɪˈfɔːnjə|加利福尼亚
Mission Boulevard|ˌmɪʃn ˈbuːlvɑːd|米申大道
Niles|naɪlz|奈尔斯
Philadelphia|ˌfɪləˈdelfiə|费城
Fremont|ˈfriːmɑːnt|弗里蒙特
`),
  lesson(1, 2, `
parasite|ˈpærəsaɪt|n.|寄生植物，寄生动物，寄生虫
confident|ˈkɒnfɪdənt|adj.|自信的，有信心的
empower|ɪmˈpaʊə|vt.|使自主，使控制局面
tornado|tɔːˈneɪdəʊ|n.|龙卷风
undiagnosed|ˌʌndaɪəɡˈnəʊzd|adj.|未确诊的，未找出原因的
spiral|ˈspaɪrəl|vi.|急剧恶化，螺旋式上升，螺旋式下降
downward|ˈdaʊnwəd|adv.|向下
spring break||n.|春假
ultimately|ˈʌltɪmətli|adv.|最后，最终
diagnosis|ˌdaɪəɡˈnəʊsɪs|n.|诊断，判断
blame|bleɪm|vt.|责怪，指责，归咎于
whisper|ˈwɪspə|n.|低语，耳语
react|riˈækt|vi.|反应，作出回应
altogether|ˌɔːltəˈɡeðə|adv.|完全，全部
lodge|lɒdʒ|vt.|为…提供住处，安置
intestine|ɪnˈtestɪn|n.|肠
hesitate|ˈhezɪteɪt|vi.|犹豫，踌躇，迟疑
reevaluate|ˌriːɪˈvæljueɪt|vt.|重新考虑，再评价，再评估
takeaway|ˈteɪkəweɪ|n.|从…中了解到的主要信息，主要信息，外卖食品
creature|ˈkriːtʃə|n.|生物，动物
empathy|ˈempəθi|n.|同情，同感，共鸣
sympathetic|ˌsɪmpəˈθetɪk|adj.|同情的，有同情心的，表示同情的
sympathy|ˈsɪmpəθi|n.|同情，同情心
overcome|ˌəʊvəˈkʌm|v.|克服，战胜，攻克，解决
obstacle|ˈɒbstəkl|n.|障碍，阻碍，妨碍
empathetic|ˌempəˈθetɪk|adj.|能共情的，有同感的，产生共鸣的
vulnerable|ˈvʌlnərəbl|adj.|脆弱的，易受…伤害的
resistant|rɪˈzɪstənt|adj.|抵制的，反抗的，抗拒的，有抵抗力的，抵抗…的
struggle|ˈstrʌɡl|vi.|奋斗，努力，争取
stress|stres|n.|精神压力，心理负担，紧张
anxiety|æŋˈzaɪəti|n.|焦虑，忧虑
assumption|əˈsʌmpʃn|n.|假定，假设
gut|ɡʌt|n.|内心，直觉，本能
perception|pəˈsepʃn|n.|理解，看法，认识
incredibly|ɪnˈkredəbli|adv.|极端地，非常地
grateful|ˈɡreɪtfl|adj.|感激的，表示感激的
`, `
take sth. on|接受工作，承担责任，接受，承担
come your way|意外落在…头上，偶尔发生在…身上
in the wake of|随着…而来，作为…的结果
pick up|患病，染病
push through|坚持下去
little by little|逐渐地
in sb.'s shoes|处于某人的境地
deep down|在内心深处
other than|除了…以外，除外
stand up for|支持，维护
have sth. under your belt|获得某物
`),
  lesson(2, 1, `
clarify|ˈklærəfaɪ|vt.|澄清，讲清楚，阐明
frustrating|frʌˈstreɪtɪŋ|adj.|令人懊丧的，令人懊恼的，令人沮丧的
fruitless|ˈfruːtləs|adj.|无成效的，无结果的
practical|ˈpræktɪkl|adj.|实际的，真实的，客观存在的，切实可行的
semester|sɪˈmestə|n.|一学期，半学年
dedicated|ˈdedɪkeɪtɪd|adj.|献身的，一心一意的
slave|sleɪv|vi.|拼命干，苦干|n.|奴隶
flashcard|ˈflæʃkɑːd|n.|教学卡片，识字卡
preparation|ˌprepəˈreɪʃn|n.|预备，准备
presentation|ˌpreznˈteɪʃn|n.|报告，介绍，陈述，说明，授予，颁发
drawer|drɔː|n.|抽屉
silverware|ˈsɪlvəweə|n.|银餐具，金属餐具
dump|dʌmp|vt.|乱放，乱堆，乱扔
flight|flaɪt|n.|一段楼梯，一段阶梯，空中航行，航程
stair|steə|n.|楼梯
punctuation|ˌpʌŋktʃuˈeɪʃn|n.|标点符号，标点符号用法
forgive|fəˈɡɪv|v.|原谅，宽恕，饶恕
frustration|frʌˈstreɪʃn|n.|懊丧，懊恼，沮丧
hardship|ˈhɑːdʃɪp|n.|艰难，困苦，拮据
exhausting|ɪɡˈzɔːstɪŋ|adj.|使人精疲力竭的
devote|dɪˈvəʊt|vt.|致力于，献身于
depressing|dɪˈpresɪŋ|adj.|令人沮丧的，让人忧愁的
recipe|ˈresəpi|n.|可能会造成某事，烹饪法，食谱
disaster|dɪˈzɑːstə|n.|彻底失败的人，彻底失败的事，灾难，灾祸
exception|ɪkˈsepʃn|n.|例外，除外
assured|əˈʃʊəd|adj.|有把握的，自信的，肯定的
onus|ˈəʊnəs|n.|责任，义务
respectfully|rɪˈspektfəli|adv.|恭敬地
`, `
by and large|大体上，一般来说，总的说来
for all sth.|尽管某事如此
give up|投降，认输，放弃
at the same time|同时，也，然而，不过，一起
all too often|有太多时候，太过频繁
rest assured (that)|尽管放心
set aside|留出，拨出，暂时不考虑，放一放
for now|暂时，目前
`, `
Rorschach test||罗夏测验，罗夏墨迹测验
Samuel Dupont|ˌsæmjuəl djuˈpɒnt|塞缪尔·杜邦
`),
  lesson(2, 2, `
parkway|ˈpɑːkweɪ|n.|林园大道，林荫大道
driveway|ˈdraɪvweɪ|n.|私人车道
shipment|ˈʃɪpmənt|n.|货物，装运，运送
cargo|ˈkɑːɡəʊ|n.|货物
breathe|briːð|v.|呼吸
invisible|ɪnˈvɪzəbl|adj.|看不见的，隐形的
inescapable|ˌɪnɪˈskeɪpəbl|adj.|无法避免的，难免的，不可忽视的
indispensable|ˌɪndɪˈspensəbl|adj.|不可或缺的，必不可少的
escape|ɪˈskeɪp|v.|发出，说出|vi.|逃离，逃脱
explore|ɪkˈsplɔː|vt.|探讨，探究
paradox|ˈpærədɒks|n.|自相矛盾
darkroom|ˈdɑːkruːm|n.|暗室，暗房，黑房
nightmare|ˈnaɪtmeə|n.|噩梦，梦魇
tomboy|ˈtɒmbɔɪ|n.|野丫头，假小子
midwife|ˈmɪdwaɪf|n.|助产士，接生员
quicksand|ˈkwɪksænd|n.|流沙
plastic|ˈplæstɪk|n.|塑料
sweetbread|ˈswiːtbred|n.|胰脏
asylum|əˈsaɪləm|n.|精神病院
verbally|ˈvɜːbəli|adv.|言辞上
insane|ɪnˈseɪn|adj.|精神病患者
slim|slɪm|adj.|微小的，纤细的，苗条的，修长的
sharp|ʃɑːp|adj.|尖锐的，严厉的，锋利的，锐利的，尖的
blunt|blʌnt|adj.|不客气的，直言不讳的，耿直的
overlook|ˌəʊvəˈlʊk|vt.|忽视，忽略
oversee|ˌəʊvəˈsiː|vt.|监督，监视
essay|ˈeseɪ|n.|论文，小品文
marvel|ˈmɑːvl|v.|感到惊讶，钦佩
lunacy|ˈluːnəsi|n.|疯狂，疯狂的行为
alarm clock|əˈlɑːm klɒk|n.|闹钟
column|ˈkɒləm|n.|列，支柱，柱，圆柱
proclaim|prəˈkleɪm|vt.|宣布，声明
contradict|ˌkɒntrəˈdɪkt|vt.|与…相矛盾，与…抵触，违背
fearful|ˈfɪəfl|adj.|极坏的，极糟的，担心的，担忧的，忧虑的
asymmetry|eɪˈsɪmətri|n.|不对称
`, `
at least|至少，起码
take sth. for granted|视某事为理所当然
step back|退一步考虑
take place|发生，举行
(in) broad daylight|光天化日之下，光天化日
quite a lot / a bit / a few|许多，大量
wind up|摇动，上发条，使结束，结束
burn up|烧毁，烧尽
burn down|焚毁
slow up / down|慢下来，减速
fill in / out|填写
go off|响起来
add up|加起来
contradict yourself|自相矛盾
`, `
Walt Whitman|wɔːlt ˈwɪtmən|沃尔特·惠特曼
`),
  lesson(3, 1, `
cheek|tʃiːk|n.|面颊，脸颊
greet|ɡriːt|vt.|问候，迎接，招呼
midway|ˌmɪdˈweɪ|adv.|在中途，中途，在两地之间
arouse|əˈraʊz|vt.|引起，激起，唤起
breadth|bredθ|n.|宽度，阔度
finding|ˈfaɪndɪŋ|n.|研究的结果，发现
conclusion|kənˈkluːʒn|n.|结论
backwards|ˈbækwədz|adv.|向后，朝后
puzzled|ˈpʌzld|adj.|困惑的，无法理解的
crowded|ˈkraʊdɪd|adj.|挤满的，拥挤的
uneasy|ʌnˈiːzi|adj.|不舒服的，不踏实的，不安的，心神不安的，不自在的，忧虑的
weird|wɪəd|adj.|古怪的，奇异的
shop assistant|ˈʃɒp əsɪstənt|n.|售货员，店员
packet|ˈpækɪt|n.|小包，小盒，小袋
cigarette|ˌsɪɡəˈret|n.|香烟，纸烟
perceive|pəˈsiːv|vt.|看待，理解
rude|ruːd|adj.|粗鲁的，无礼的
reserve|rɪˈzɜːv|vt.|拥有，保持，保留，预订，预约
miserable|ˈmɪzərəbl|adj.|极不愉快的，痛苦的
convention|kənˈvenʃn|n.|习俗，常规，惯例
ritual|ˈrɪtʃuəl|n.|正式仪式，典礼
tolerance|ˈtɒlərəns|n.|忍受，容忍，宽容
suitable|ˈsuːtəbl|adj.|合适的，适合的，适宜的
chat|tʃæt|vi.|闲聊，闲谈，聊天
dressing gown|ˈdresɪŋ ɡaʊn|n.|晨衣
`, `
the length and breadth of|到处，处处，各地
get on|进展如何，干得怎么样
back away|后退
refer to|提到，谈到
get / grow tired of (doing) sth.|厌烦做某事，厌烦某事
turn round and do sth.|反过来做某事
come to an end|结束
`, `
Lyon|ˈljɒŋ|里昂
Auxerre|əʊˈseə|欧塞尔
Dijon|dɪˈʒɒŋ|第戎
Lille|liːl|里尔
`),
  lesson(3, 2, `
hospitality|ˌhɒspɪˈtæləti|n.|好客，殷勤
integral|ˈɪntɪɡrəl|adj.|必需的，不可或缺的
emphasize|ˈemfəsaɪz|vt.|强调，重视，着重
generosity|ˌdʒenəˈrɒsəti|n.|慷慨，大方，宽宏大量
promote|prəˈməʊt|vt.|促进，推动
interaction|ˌɪntərˈækʃn|n.|互动，交流
loyalty|ˈlɔɪəlti|n.|忠诚
mutual|ˈmjuːtʃuəl|adj.|相互的，彼此的
nurture|ˈnɜːtʃə|vt.|培养，养育，培育
facilitate|fəˈsɪlɪteɪt|vt.|促进，促使，使便利
favorable|ˈfeɪvərəbl|adj.|有利的，有助于…的，给人好印象的
conflict|ˈkɒnflɪkt|n.|抵触，冲突，矛盾
preserve|prɪˈzɜːv|vt.|保持，维护，保留
concept|ˈkɒnsept|n.|概念，观念
reputation|ˌrepjuˈteɪʃn|n.|名誉，名声
dignity|ˈdɪɡnəti|n.|庄重，庄严，尊严
embarrass|ɪmˈbærəs|vt.|使窘迫，使尴尬
subtle|ˈsʌtl|adj.|不易察觉的，不明显的，微妙的
gesture|ˈdʒestʃə|n.|手势，姿势，示意动作
convey|kənˈveɪ|vt.|表达，传递
harmonious|hɑːˈməʊniəs|adj.|友好和睦的，和谐的
atmosphere|ˈætməsfɪə|n.|气氛，氛围，大气，大气层
gracious|ˈɡreɪʃəs|adj.|好心的，善良的
compliment|ˈkɒmplɪmənt|n.|赞扬，称赞
modesty|ˈmɒdəsti|n.|谦虚，谦逊
deserve|dɪˈzɜːv|v.|应得，应受到
appreciate|əˈpriːʃieɪt|vt.|欣赏，赏识，重视
insincere|ˌɪnsɪnˈsɪə|adj.|不诚恳的，不真心的
gratitude|ˈɡrætɪtjuːd|n.|感激之情，感谢
customary|ˈkʌstəməri|adj.|习俗的，习惯的
token|ˈtəʊkən|n.|象征，标志
recipient|rɪˈsɪpiənt|n.|受方，接受者
evident|ˈevɪdənt|adj.|清楚的，显而易见的，显然的
negotiation|nɪˌɡəʊʃiˈeɪʃn|n.|谈判，磋商，协商
display|dɪˈspleɪ|vt.|显示，显露，表现，陈列，展出，展示
impress|ɪmˈpres|vt.|使钦佩，使留下深刻印象
partnership|ˈpɑːtnəʃɪp|n.|合作关系，合作
interact|ˌɪntərˈækt|vi.|交流，沟通，合作
frequently|ˈfriːkwəntli|adv.|频繁地，经常
afar|əˈfɑː|adv.|从远处
genuine|ˈdʒenjuɪn|adj.|真诚的，诚实的，可信赖的，真的，名副其实的
lasting|ˈlɑːstɪŋ|adj.|继续存在的，持久的，耐久的
`, `
be rooted in|起源于
go to great lengths|竭尽全力，不遗余力
be associated with|与…有关，与…有瓜葛
go out of one's way (to do sth.)|不怕麻烦地做某事，特别付出额外的努力
when it comes to sth.|在某个方面，说到某事
play down|减低…的重要性，贬低，淡化
attach importance to|重视
lay the foundation(s) for|为…打下基础
`, `
Confucius|kənˈfjuːʃəs|孔子
`),
  lesson(4, 1, `
technical|ˈteknɪkl|adj.|技术的，技术性的，工艺的
debut|ˈdeɪbjuː|n.|首次登台，初次亮相，问世
network|ˈnetwɜːk|vi.|交流，沟通，建立商业联络
potential|pəˈtenʃl|adj.|可能的，潜在的
locate|ləʊˈkeɪt|vt.|找出…的准确位置，确定…的准确地点
limit|ˈlɪmɪt|vt.|限制，制约，限定
commercial|kəˈmɜːʃl|adj.|商业的，商务的
revolution|ˌrevəˈluːʃn|n.|彻底变革，革命
secure|sɪˈkjʊə|vt.|获得，弄到
visa|ˈviːzə|n.|签证
versatile|ˈvɜːsətaɪl|adj.|有多种用途的，多功能的，万用的
device|dɪˈvaɪs|n.|设备，仪器，装置
revolutionize|ˌrevəˈluːʃənaɪz|vt.|使彻底变革，给…带来革命
convenient|kənˈviːniənt|adj.|方便的，省力的
efficient|ɪˈfɪʃnt|adj.|效率高的，有能力的
capability|ˌkeɪpəˈbɪləti|n.|能力，才能
ease|iːz|n.|容易，轻易，不费劲
transportation|ˌtrænspɔːˈteɪʃn|n.|交通运输系统，运输方式
update|ˈʌpdeɪt|n.|最新消息
route|ruːt|n.|路线，路途
destination|ˌdestɪˈneɪʃn|n.|目的地，终点
transform|trænsˈfɔːm|vt.|使改观，使变形，使转化
consume|kənˈsjuːm|vt.|消耗，消费
entertainment|ˌentəˈteɪnmənt|n.|娱乐节目，娱乐活动
stream|striːm|vt.|用流式传输，流播|n.|小河
portable|ˈpɔːtəbl|adj.|手提式的，便携式的，轻便的
platform|ˈplætfɔːm|n.|平台，戏台，舞台
content|ˈkɒntent|n.|主题，主要内容
mobile|ˈməʊbaɪl|adj.|非固定的，可移动的
finances|ˈfaɪnænsɪz|n.|财力，财源，财务管理
transfer|trænsˈfɜː|v.|转移，搬迁
deposit|dɪˈpɒzɪt|vt.|存入银行，存储
handle|ˈhændl|vt.|处理，应付
transaction|trænˈzækʃn|n.|交易，业务，买卖
`, `
go live|激活
bring about|导致，引起
thanks to|归功于，多亏了
keep / stay in touch|保持联系
get around|传播，流传，各处走动
on the go|随时随地
at your fingertips|近在手边，随时可供使用
`, `
Switzerland|ˈswɪtsələnd|瑞士
World Wide Web||万维网
`),
  lesson(4, 2, `
digital|ˈdɪdʒɪtl|adj.|数字的，数码的
pledge|pledʒ|vt.|保证给予，保证做，正式承诺
venue|ˈvenjuː|n.|发生地点，场所
digitization|ˌdɪdʒɪtaɪˈzeɪʃn|n.|数字化
utilize|ˈjuːtɪlaɪz|vt.|使用，利用，运用，应用
relic|ˈrelɪk|n.|遗物，遗迹，遗风，遗俗
prime|praɪm|adj.|典型的例子，有代表性的例证，最重要的，首要的
grotto|ˈɡrɒtəʊ|n.|小洞穴
heritage|ˈherɪtɪdʒ|n.|遗产，传统
mural|ˈmjʊərəl|n.|壁画
sculpture|ˈskʌlptʃə|n.|雕像，雕塑品，雕刻品
splendid|ˈsplendɪd|adj.|壮丽的，雄伟的，豪华的，华丽的
item|ˈaɪtəm|n.|一件商品，一件实物
fresco|ˈfreskəʊ|n.|湿壁画
steadily|ˈstedɪli|adv.|逐渐地，稳步地
deteriorate|dɪˈtɪəriəreɪt|vi.|变坏，恶化，退化
blister|ˈblɪstə|n.|泡，气泡，水泡
pigment|ˈpɪɡmənt|n.|颜料，色素
layer|ˈleɪə|n.|表层，层
expert|ˈekspɜːt|n.|专家，行家，能手
restore|rɪˈstɔː|vt.|修复，整修，使复原，恢复
permanently|ˈpɜːmənəntli|adv.|总是，持久地，永久地
scan|skæn|v.|扫描|vt.|细看，仔细察看，审视
format|ˈfɔːmæt|n.|格式
reconstruction|ˌriːkənˈstrʌkʃn|n.|重建，再建
artistic|ɑːˈtɪstɪk|adj.|艺术的，艺术家的
proportion|prəˈpɔːʃn|n.|比例，部分，份额
subsequent|ˈsʌbsɪkwənt|adj.|随后的，后来的，之后的，接后的
numerous|ˈnjuːmərəs|adj.|众多的，许多的
cave|keɪv|n.|山洞，洞穴
mature|məˈtʃʊə|adj.|经过充分考虑的，完善的，明白事理的，成熟的，像成人似的
revival|rɪˈvaɪvl|n.|复兴，重新流行
archive|ˈɑːkaɪv|n.|档案馆，档案室，档案
precious|ˈpreʃəs|adj.|宝贵的，珍贵的
pace|peɪs|n.|速度，步伐，节奏
gallery|ˈɡæləri|n.|陈列室，展览馆，画廊
integrate|ˈɪntɪɡreɪt|v.|合并，成为一体
artificial intelligence|ˌɑːtɪˈfɪʃl ɪnˈtelɪdʒəns|n.|人工智能
dynamic|daɪˈnæmɪk|adj.|动态的，发展变化的
terracotta|ˌterəˈkɒtə|n.|赤陶土
warrior|ˈwɒriə|n.|武士，勇士
augmented reality|ɔːɡˈmentɪd riˈæləti|n.|增强现实
generation|ˌdʒenəˈreɪʃn|n.|一代
gather|ˈɡæðə|vt.|收拢，归拢
virtual|ˈvɜːtʃuəl|adj.|虚拟的，实质上的，几乎相同的
civilization|ˌsɪvəlaɪˈzeɪʃn|n.|社会文明
`, `
fall off|掉下，脱落
put forward|提出
among other things / places / factors, etc.|除了其他东西，除了其他地方，除了其他因素
step up|使增加，使上升，使加快
`, `
Mogao Grottoes||莫高窟
UNESCO World Heritage||联合国教科文组织世界遗产
Dunhuang Academy||敦煌研究院
Emperor Qinshihuang's Mausoleum Site Museum||秦始皇帝陵博物院
`),
  lesson(5, 1, `
tender|ˈtendə|adj.|幼小的年龄，年幼时期，嫩的，软的
rented|ˈrentɪd|adj.|租用的，租借的
bay|beɪ|n.|专用空间，海湾
antsy|ˈæntsi|adj.|烦躁的，坐立不安的
yearn|jɜːn|vi.|渴望，渴求
bachelor's degree|ˈbætʃələz dɪˌɡriː|n.|学士学位
wrinkle|ˈrɪŋkl|n.|小问题，皱纹
part-time|ˌpɑːt ˈtaɪm|adv.|部分时间地，兼职地|adj.|部分时间的，兼职的
rekindle|ˌriːˈkɪndl|vt.|使重新活跃，使复苏
tuck|tʌk|vt.|把…塞进，把…夹入，把…藏入
poverty-stricken|ˈpɒvəti ˌstrɪkən|adj.|赤贫的，一贫如洗的
sibling|ˈsɪblɪŋ|n.|兄，弟，姐，妹
neighborhood|ˈneɪbəhʊd|n.|社区，住宅小区，四邻，街坊
expectation|ˌekspekˈteɪʃn|n.|期望，指望，预料，预期，期待
barrier|ˈbæriə|n.|障碍，阻力，关卡
pursue|pəˈsjuː|vt.|追求，致力于，执行，贯彻
favor|ˈfeɪvə|n.|赞同，支持，帮助，好事，恩惠
realistic|ˌrɪəˈlɪstɪk|adj.|明智的，恰如其分的，能够实现的
flatten|ˈflætn|vt.|轻易击败
skip|skɪp|vt.|不做，不参加|vi.|蹦蹦跳跳地走
physician|fɪˈzɪʃn|n.|医师，内科医生
therapist|ˈθerəpɪst|n.|治疗专家
end game||n.|结束阶段，尾声
spiel|ʃpiːl|n.|推销套话，油嘴滑舌的游说
intuition|ˌɪntjuˈɪʃn|n.|直觉，直觉力
ace|eɪs|vt.|在…中取得好成绩
auction|ˈɔːkʃn|vt.|拍卖
liberating|ˈlɪbəreɪtɪŋ|adj.|令人觉得自由的，令人觉得不受约束的
award|əˈwɔːd|vt.|授奖，授予
emergency|ɪˈmɜːdʒənsi|n.|紧急情况，不测事件
renowned|rɪˈnaʊnd|adj.|有名的，闻名的，受尊敬的
stimulation|ˌstɪmjuˈleɪʃn|n.|刺激，激励，兴奋作用
demographics|ˌdeməˈɡræfɪks|n.|人口统计数据
upbringing|ˈʌpbrɪŋɪŋ|n.|抚育，养育，教养，培养
`, `
go for|努力争取
tuck away|把…藏在某处
kind of|稍微，有几分，有点儿
in favor of|为获得，赞同，支持
knock ... around|接连敲击某人，接连敲击某物，粗暴对待
go through|执行，实行，履行
go a long way|将会成功
look up to|钦佩，仰慕，尊敬
`, `
Carl Allamby|ˈkɑːl ˈælæmbi|卡尔·阿兰比
Ohio|əʊˈhaɪəʊ|俄亥俄
Cleveland State University||克利夫兰州立大学
`),
  lesson(5, 2, `
athlete|ˈæθliːt|n.|运动员，田径运动员
compete|kəmˈpiːt|vi.|参加比赛，参加竞赛，竞争，对抗
boggle|ˈbɒɡl|v.|不知所措，犹豫不决
accomplish|əˈkʌmplɪʃ|vt.|完成，实现
feat|fiːt|n.|业绩，功绩，壮举
determination|dɪˌtɜːmɪˈneɪʃn|n.|决心，坚韧，毅力
pinnacle|ˈpɪnəkl|n.|巅峰，顶点，鼎盛时期
athletic|æθˈletɪk|adj.|运动的
foundational|faʊnˈdeɪʃənl|adj.|基础的，基本的
combination|ˌkɒmbɪˈneɪʃn|n.|结合，联合，混合，结合体，联合体，混合体
dedication|ˌdedɪˈkeɪʃn|n.|奉献，全身心投入
someday|ˈsʌmdeɪ|adv.|将来会有一天，有朝一日
gain|ɡeɪn|vt.|获得，赢得，博得，取得
insight|ˈɪnsaɪt|n.|洞悉，了解
vision|ˈvɪʒn|n.|构想，设想，念头，视力
focus|ˈfəʊkəs|n.|中心点，关注，引起关注|v.|集中
lately|ˈleɪtli|adv.|近来，最近
narrow|ˈnærəʊ|v.|变窄|adj.|狭窄的
perseverance|ˌpɜːsɪˈvɪərəns|n.|不屈不挠，坚持不懈
profound|prəˈfaʊnd|adj.|深刻的，极大的
persevere|ˌpɜːsɪˈvɪə|vi.|锲而不舍，坚持不懈
encounter|ɪnˈkaʊntə|vt.|遇到，遭遇
quit|kwɪt|vt.|停止，放弃
tempt|tempt|vt.|诱惑，引诱，诱使
fulfillment|fʊlˈfɪlmənt|n.|实现，履行，应验
combine|kəmˈbaɪn|v.|结合，组合，联合，混合
`, `
a level playing field|人人机会均等的情形，公平竞争的机会
sth. boggles the mind|某事使人无法想象，某事使人难以接受
set / put your mind to sth.|决意要做某事
at some point / moment|有时
after all|毕竟
narrow down|减小，使减小
to and fro|来回地，往复地
be well on the / your way to (doing) sth.|即将达到，将要成就
`),
]
