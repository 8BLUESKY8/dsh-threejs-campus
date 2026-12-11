# 交互与光照

## 1. 点选：只拾取楼层网格

**错误做法**：`raycaster.intersectObjects(scene.children, true)` —— 点湖面、草坪、树都会触发。

**正确做法**：建一个白名单数组，只有楼层网格进得去。

```js
const pickables = [];
// 建楼时：
m.userData.buildingId = b.id;
pickables.push(m);

// 拾取时：
const hits = raycaster.intersectObjects(pickables, false);
if (hits.length) selectBuilding(hits[0].object.userData.buildingId);
```

命中后：光环高亮 → 相机平滑飞行 → 右侧信息卡。

```js
const targetPos = new THREE.Vector3(x, height * 0.35, z);
const dir = new THREE.Vector3(0.72, 0.55, 0.72).normalize();
flyTo(targetPos.clone().add(dir.multiplyScalar(dist)), targetPos, 1100);
```

用 `easeInOut` 插值位置与 `controls.target`，不要用 `lookAt` 硬切。

## 2. 拆解：按绝对层号位移

**核心**：楼层的垂直位置只跟 `floorIndex`（绝对层号）有关，与它在数组里的次序无关。

```js
g.userData.floors.forEach(m => {
  m.position.y = m.userData.baseY + m.userData.floorIndex * CONFIG.explodeStep * k;
});
g.userData.tops.forEach(tp => {
  tp.group.position.y = tp.f * CONFIG.explodeStep * k;   // 屋顶按最高层数抬起
});
```

`k` 是 0→1 的插值量，来自滑杆：

```js
state.explode += (state.explodeTarget - state.explode) * Math.min(1, dt * 8);
```

**为什么不用 CSS/关键帧动画**：这是纯位移，一个 lerp 就够，每帧几十个矩阵更新，
60 帧稳定。关键帧反而会和相机飞行打架。

配套：地面、道路、绿化、水面同时下沉，让拆开的楼浮起来：

```js
const sink = state.explode * 3.2;
groups.roads.position.y = -sink;
groups.green.position.y = -sink * 0.6;
groups.water.position.y = -sink * 0.8;
```

### 挂载位置决定拆解行为

| 挂到 | 拆解时 | 放什么 |
|---|---|---|
| 楼层网格 | 随该层升起 | 阳台、窗台 |
| 屋顶组 `tops[i].group` | 随屋顶升起 | 光伏、风机、天线、楼梯间、空调机组 |
| 楼组 `root` | 不动 | 玻璃中庭、门廊、校名石 |
| 首层网格 | 不动 | 柱廊、雨棚 |

搞错这一条，会出现「屋顶设备留在半空」「柱子跟着飞」两种穿帮。

## 3. 图层

七个组，各自可见性开关：

```js
const groups = { ground, roads, water, green, buildings, phase2, cars, labels };
document.querySelectorAll('.layer').forEach(el => {
  el.addEventListener('click', () => {
    el.classList.toggle('on');
    groups[el.dataset.layer].visible = el.classList.contains('on');
  });
});
```

标签单独处理（`CSS2DObject` 的 element 用 `display` 控制）。

**在建/二期**单独成组（围挡、塔吊、未完工框架），可以一键隐藏——这是最能体现「信息量」的图层。

## 4. 相机与导览

- `OrbitControls`，`dampingFactor 0.06`，`maxPolarAngle = PI * 0.47`（不许翻到地下）
- 空闲 8 秒自动缓慢旋转（`autoRotate`），任何交互立即归零
- 双击空白复位
- 6 个机位存成 `{pos, tgt}`，按钮点击 → `flyTo`
- 自动巡游：极坐标绕场地转，同时 `y` 做正弦起伏

```js
const TOUR = {
  gate:    { pos: [-10, 24, -318], tgt: [-10, 8, -220] },
  library: { pos: [196, 62, 52],   tgt: [106, 24, -8] },
  bird:    { pos: [300, 270, 400], tgt: [0, 8, 0] }
};
```

机位要**绕着楼取景**（相机与目标的距离 ≈ 楼宽的 2–2.5 倍），太近会穿模。

### 第一人称漫游

WASD + 鼠标视角，`y` 锁 1.7 m，活动范围 clamp 在场地内，ESC 退出。
退出时把相机复位到鸟瞰，否则会卡在墙里。

## 5. 时钟光照（0–24 连续）

不要做「白天/黑夜」两档，做一个钟。

```js
function applyTime(h){
  TIME.h = ((h % 24) + 24) % 24;
  const ang = (TIME.h - 6) / 12 * Math.PI;   // 6 点日出、12 点最高、18 点日落
  const elev = Math.sin(ang);                // -1 .. 1
  const day = smoothstep(-0.14, 0.26, elev); // 0 夜 .. 1 昼
  const dusk = Math.max(0, 1 - Math.abs(elev) / 0.34) * (0.5 + 0.5 * (1 - day));

  // 天空：夜蓝 → 日蓝 → 黄昏橙
  const sky = SKY_NIGHT.clone().lerp(SKY_DAY, day).lerp(SKY_DUSK, dusk * 0.45);
  scene.background = sky;
  scene.fog.color.copy(sky);

  // 太阳：位置、强度、色温
  const az = (TIME.h / 24) * Math.PI * 2 - Math.PI / 2;
  sun.position.set(Math.cos(az) * 520, Math.max(30, elev * 520), Math.sin(az) * 520);
  sun.intensity = 0.12 + day * 1.7;
  sun.color.copy(SUN_WARM).lerp(SUN_COOL, smoothstep(0.12, 0.55, elev));

  // 环境、曝光、泛光
  hemi.intensity = 0.95 + day * 0.8;
  ambient.intensity = 0.45 + (1 - day) * 0.2;
  bloom.strength = 0.16 + (1 - day) * 0.6;
  renderer.toneMappingExposure = 1.32 - day * 0.05;

  // 窗光：夜里才亮
  const lit = 0.95 * (1 - day) + 0.05;
  for (const g of Object.values(buildingsById))
    for (const m of g.userData.floors || [])
      m.material[0].emissiveIntensity = lit;
}
```

`smoothstep(a,b,x)` 就是三次平滑，用它把「临界点」做得不突兀。

UI：24 小时表盘（Canvas 画），拖动指针改时间；再配一个 0–24 滑杆和四个预设（黎明/正午/黄昏/夜晚）。
**整体偏暗的常见原因**：忘了加 `AmbientLight`。半球光单独撑不起暗部。

## 6. 性能预算

| 指标 | 目标 | 手段 |
|---|---|---|
| draw call | < 300 | 树/路灯/柱廊用 `InstancedMesh`；同色共用材质 |
| 三角面 | < 60 万 | 盒子不细分；拱顶用 7 段折面而不是真曲面 |
| 像素比 | ≤ 2 | `setPixelRatio(Math.min(devicePixelRatio, 2))` |
| 阴影 | 1 盏平行光 | `mapSize 2048`，`PCFSoftShadowMap` |
| 移动端 | 降级 | 关阴影、降 Bloom、减树 |

移动端检测：

```js
const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
if (mobile){ renderer.shadowMap.enabled = false; bloom.enabled = false; }
```

## 7. 截图

```js
composer.render();                              // 确保后处理已出图
renderer.domElement.toDataURL('image/png');
```

需要 `preserveDrawingBuffer: true`，否则导出会是空白。

## 8. 常见陷阱

| 现象 | 原因 |
|---|---|
| 点了没反应 | 楼层网格没进 `pickables` |
| 点哪都选中同一栋 | `userData.buildingId` 没更新 |
| 拆开后屋顶留在半空 | 屋顶没挂进 `tops` 组 |
| 相机穿进楼里 | 飞行目标点用了楼心而不是包围盒中心 |
| 夜景没变化 | `emissiveIntensity` 改的是克隆材质，不是实例 |
| 手机上转不动 | CSS 里 canvas 被覆盖层挡住，`pointer-events` 没放开 |