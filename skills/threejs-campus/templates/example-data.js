/* 真实案例：安徽理工大学合肥校区（19 栋）
 * 用法：把下面这段整体替换掉 templates/index.html 里的 CAMPUS_DATA。
 * 说明：布局参考 2024 批前公示总平面图与 2025 迎新地图；
 *       坐标与层数为示意值，非测绘数据。
 * 校验：python scripts/plan_check.py templates/example-data.js
 */

const CAMPUS_DATA = [
  { id:'field', name:'操场', en:'Athletics Field', cat:'运动', zone:'北区',
    x:0, z:-168, w:150, d:90, floors:0, color:0x8a4a34, accent:0x6cf0b4,
    keys:['400m 跑道','足球场','看台'], desc:'校园北侧的 400m 标准田径场，含足球场与看台，是校园最大的开放空间。' },

  { id:'northGate', name:'北门（主入口）', en:'North Gate', cat:'入口', zone:'北区',
    x:-10, z:-220, color:0x8a4a3c, accent:0x35e0ff,
    keys:['主入口','校名石','迎新报到处'], desc:'校园主入口，正对主教学楼与中心广场，迎新季的联合报到处设在这里。',
    blocks:[{ w:30, d:6, floors:1 }] },

  { id:'gym', name:'风雨操场（在建）', en:'Indoor Sports Hall', cat:'运动', zone:'西北区',
    x:-142, z:-186, color:0x7d4438, accent:0x6cf0b4,
    keys:['大跨屋盖','篮球馆','在建'], desc:'拱形大跨屋盖的室内体育空间，位于北门西侧，目前仍在建设。',
    blocks:[{ w:56, d:36, floors:2, roof:'barrel' }] },

  { id:'canteen', name:'食堂（学生活动中心）', en:'Canteen & Student Center', cat:'生活', zone:'北区',
    x:108, z:-176, color:0x8e4a3c, accent:0xffb454,
    keys:['三层餐饮','活动中心','锯齿天窗'], desc:'食堂与学生活动中心合建，锯齿形天窗屋面，是北区的生活核心。',
    blocks:[{ w:46, d:36, floors:3, roof:'saw' }] },

  { id:'service', name:'生活服务次中心', en:'Service Center', cat:'生活', zone:'东北区',
    x:152, z:-144, color:0x8a4a3c, accent:0xffb454,
    keys:['超市','快递','文印'], desc:'宿舍组团旁的生活配套，布置超市、快递与文印。',
    blocks:[{ w:28, d:22, floors:3 }] },

  { id:'dorm3', name:'3号学生公寓', en:'Dormitory 3', cat:'生活', zone:'东北区',
    x:206, z:-170, color:0xa3574a, accent:0x7cc4ff,
    keys:['七层','通长阳台','电梯'], desc:'东北角的高层公寓，两端设楼梯电梯间，南向通长阳台。',
    blocks:[{ w:58, d:16, floors:7, balconies:true },
            { dx:-33.5, dz:0, w:9, d:19, floors:7 },
            { dx:33.5, dz:0, w:9, d:19, floors:7 }] },

  { id:'dorm1', name:'1号学生公寓', en:'Dormitory 1', cat:'生活', zone:'东区',
    x:150, z:-98, color:0xa3574a, accent:0x7cc4ff,
    keys:['六层','通长阳台','内院'], desc:'东侧宿舍组团的第一栋，南向阳台面向中心绿地。',
    blocks:[{ w:58, d:16, floors:6, balconies:true }, { dx:-33, dz:0, w:9, d:19, floors:6 }] },

  { id:'dorm2', name:'2号学生公寓', en:'Dormitory 2', cat:'生活', zone:'东区',
    x:238, z:-96, color:0xa3574a, accent:0x7cc4ff,
    keys:['六层','通长阳台','连廊'], desc:'与 1 号楼平行布置，间距按日照标准控制，之间以连廊相接。',
    blocks:[{ w:58, d:16, floors:6, balconies:true }] },

  { id:'dorm4', name:'4号学生公寓', en:'Dormitory 4', cat:'生活', zone:'东南区',
    x:202, z:-38, color:0xa3574a, accent:0x7cc4ff,
    keys:['六层','通长阳台','无障碍'], desc:'靠近图书馆与生活服务带，设无障碍宿舍与洗衣房。',
    blocks:[{ w:58, d:16, floors:6, balconies:true }, { dx:33, dz:0, w:9, d:19, floors:6 }] },

  { id:'library', name:'图书馆', en:'Library', cat:'核心', zone:'中轴东侧',
    x:106, z:-8, color:0x8f4437, accent:0xffd166,
    keys:['二层基座','退台','玻璃中庭'], desc:'二层基座托起上部体量，形成明显退台；入口为通高玻璃中庭，是校园的视觉地标。',
    blocks:[{ w:54, d:46, floors:2 }, { w:40, d:34, floors:3, f0:2 }, { w:16, d:16, floors:2, f0:5 }] },

  { id:'teachMain', name:'主教学楼', en:'Main Teaching Building', cat:'教学', zone:'中轴',
    x:-10, z:-96, color:0x9a5040, accent:0x9fd4ff,
    keys:['96m 长板楼','两端端头','中央门廊'], desc:'沿中轴展开的长板楼，两端做加厚端头，中央凸出门廊作为主入口，是全校公共课的主要载体。',
    blocks:[{ w:96, d:20, floors:5 },
            { dx:-44, dz:0, w:18, d:28, floors:5 },
            { dx:44, dz:0, w:18, d:28, floors:5 },
            { dx:0, dz:15, w:30, d:10, floors:2 }] },

  { id:'teachA', name:'教学楼（西）', en:'Teaching Building West', cat:'教学', zone:'中西区',
    x:-106, z:-78, color:0x9a5040, accent:0x9fd4ff,
    keys:['L 形平面','阶梯教室','连廊'], desc:'L 形平面，短翼布置阶梯教室，长边为标准教室，转角处设连廊。',
    blocks:[{ w:58, d:18, floors:4 }, { dx:-22, dz:17, w:16, d:30, floors:4 }] },

  { id:'teachB', name:'教学楼（东）', en:'Teaching Building East', cat:'教学', zone:'中东区',
    x:68, z:-62, color:0x9a5040, accent:0x9fd4ff,
    keys:['L 形平面','研讨室','连廊'], desc:'与西教学楼成组布置，短翼朝南，围合出次一级的院落。',
    blocks:[{ w:52, d:18, floors:4 }, { dx:18, dz:15, w:16, d:26, floors:4 }] },

  { id:'admin', name:'行政楼', en:'Administration Building', cat:'办公', zone:'中西区',
    x:-126, z:-14, color:0x8a4a3c, accent:0xffd166,
    keys:['门厅','塔楼','办公'], desc:'行政办公与接待，主入口做两层通高门厅，西端设竖向塔楼强化转角。',
    blocks:[{ w:44, d:22, floors:5 },
            { dx:-14, dz:0, w:12, d:24, floors:6 },
            { dx:0, dz:13, w:18, d:8, floors:1 }] },

  { id:'training', name:'联合培训中心', en:'Joint Training Center', cat:'培训', zone:'西南区',
    x:-206, z:48, color:0x8a4a3c, accent:0xffb454,
    keys:['培训','住宿','会议'], desc:'面向社会培训与会议，主体为长板楼，西端设六层塔楼。',
    blocks:[{ w:54, d:18, floors:5 }, { dx:-22, dz:0, w:16, d:24, floors:6 }] },

  { id:'lab', name:'实验楼（在建）', en:'Laboratory Building', cat:'实验', zone:'西北区',
    x:-216, z:-88, color:0x94483a, accent:0x9fe8ff,
    keys:['大空间','实验车间','在建'], desc:'大跨度实验楼，层高高、荷载大，目前仍在施工。',
    blocks:[{ w:60, d:26, floors:4 }, { dx:20, dz:-16, w:20, d:14, floors:2 }] },

  { id:'trainingCenter', name:'实训中心楼', en:'Training Center', cat:'实训', zone:'中南区',
    x:-20, z:56, color:0x9a5040, accent:0x9fe8ff,
    keys:['U 形内院','实训车间','大空间'], desc:'U 形平面围合内部实训庭院，两翼为实训车间，南侧连廊串起各实训单元。',
    blocks:[{ dx:-26, dz:0, w:20, d:56, floors:4 },
            { dx:26, dz:0, w:20, d:56, floors:4 },
            { dx:0, dz:20, w:32, d:18, floors:4 },
            { dx:0, dz:-20, w:36, d:12, floors:2 }] },

  { id:'research', name:'研究中心（在建）', en:'Research Center', cat:'科研', zone:'东南区',
    x:156, z:96, color:0x94483a, accent:0x7ef0c0,
    keys:['屋顶光伏','中试','在建'], desc:'屋顶铺满光伏板的研究中心，东南角为中试基地，目前在建。',
    blocks:[{ w:56, d:22, floors:4 }, { dx:8, dz:-16, w:24, d:14, floors:2, roof:'saw' }] },

  { id:'westGate', name:'西门（在建）', en:'West Gate', cat:'入口', zone:'西南区',
    x:-252, z:160, color:0x8a4a3c, accent:0x35e0ff,
    keys:['次入口','在建'], desc:'校园西侧次入口，连接西侧道路，目前在建。',
    blocks:[{ w:18, d:5, floors:1 }] }
];
