# 交互反馈与打断 · Motion feedback

Start from the user's action and the state that should remain after it. Keep standard controls native. Treat these timings as starting points.

| 场景 | 反馈方式 | 打断或恢复 | 减少动态效果 |
| --- | --- | --- | --- |
| 按下和释放 | 立即压低亮边或缩小 2%，松开约 140ms 恢复 | 滑出或取消不执行动作；键盘保留焦点环 | 用明暗或描边，不缩放 |
| 单选分段 | 选中态同步提交，底片沿原轨道滑动约 220ms | 快速换向从当前位置继续，最后一次输入生效 | 直接切换底片与文本 |
| 横拖和拨盘 | 手指移动时直接更新，放开后才补高精度绘制 | 主指针捕获；Escape、失焦或滚动取消时恢复起值。环形角度取最短弧 | 保留直接控制，取消惯性 |
| 颜色与材料 | 在固定光照下插值颜色或光泽约 300ms | 从当前材质换向，避免旧的结束回调覆盖新值 | 直接显示目标材质 |
| 排序和筛选 | 提交 DOM 后，从旧边界反向平移到新位置约 240ms | 在专用外层做位移。焦点留在同一个实体；删除后移到下一个有效项 | 按相同顺序直接更新 |
| 保存与错误 | 立即确认已按下，完成后再显示成功，错误紧邻输入 | 较旧请求不得覆盖新结果，失败保留内容和重试入口 | 保留文字与可读状态，去掉闪烁和抖动 |

## Offline utilities

Copy the kit with `node scripts/forge.mjs --kit .`. After loading craft-kit/craft-kit.js:

```js
const light = CraftKit.glide(0, drawLight, {duration: 320});
light.to(1);                  // a new call redirects from the current value
light.jump(.5);               // direct manipulation cancels the glide
const detach = CraftKit.scrub(canvas, range);
range.addEventListener('input', () => light.jump(range.valueAsNumber / 100));
const cancel = CraftKit.reorder(list.children, () => list.prepend(selected));
// In the component's unmount handler call cancel(), detach() and light.destroy().
```

Use one native horizontal range with an accessible label, finite bounds and keyboard steps. Keep touch scrolling around the target. The optional scrub surface handles pointer capture and cancellation. Listen to input for preview and change for committed edits. Reorder takes a synchronous mutation and is for retained elements. Avoid transforms on the animated wrappers. Do not animate every state globally.

Test rapid A → B → A, release outside, cancel, Tab + arrows, resizing halfway and changing the OS motion preference mid-flight. Always verify selected state and visible output agree. Pause idle work when hidden. Never promise a frame rate without measurements.
