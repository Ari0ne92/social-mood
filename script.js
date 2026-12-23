/* ============================================================
   灵感配方 Social Mood — 交互脚本
   说明：优先请求本地 Python 后端 /api/generate；
        若后端未启动（例如直接双击打开 index.html），
        则使用下方内置的演示数据，保证页面依然可用。
   ============================================================ */

const API_URL = './api/generate';

/* ---------- 本地内置演示数据（后端未启动时的兜底） ---------- */
const FALLBACK_DATA = {
  copies: {
    朋友圈: [
      { text: '生活很吵，但今天的风刚刚好。', tags: '#日常 #随手记' },
      { text: '把普通的一天，过成值得纪念的一天。', tags: '#生活碎片' },
      { text: '没什么大事发生，这就很好。', tags: '#此刻' }
    ],
    小红书: [
      { text: '姐妹们！这家店我真的要吹爆，环境拍照一绝，出片率 100%✨', tags: '#探店 #周末去哪儿 #拍照打卡' },
      { text: '不化妆也能拍出氛围感的 3 个小技巧，最后一个我用了半年！', tags: '#氛围感 #拍照技巧 #新手友好' },
      { text: '花小钱办大事！今天这份快乐只花了 28 块', tags: '#性价比 #好物分享 #日常省钱' }
    ],
    抖音: [
      { text: '这一刻我突然不想发朋友圈了，只想发给你看。', tags: '#记录美好生活 #治愈系' },
      { text: '普通人的一天，也可以闪闪发光✨', tags: '#日常vlog #生活碎片' },
      { text: '别划走，这 3 秒真的很治愈。', tags: '#解压 #氛围感' }
    ]
  },
  bgm: [
    { title: '夏日漱石', artist: 'RADWIMPS', reason: '前奏一响就有电影感，适合城市街拍与傍晚光线。' },
    { title: '关于郑州的记忆', artist: '李志', reason: '叙事感强，适合配长句文案，情绪克制又耐听。' },
    { title: 'Sweet Night', artist: 'V', reason: '温柔的钢琴铺底，不抢画面，适合安静的生活片段。' },
    { title: '春を知らせるもの', artist: '羽毛田丈史', reason: '干净通透，适合浅色调照片，氛围轻盈。' },
    { title: 'Sunset Lover', artist: 'Petit Biscuit', reason: '节拍轻快，适合动态视频与快节奏剪辑。' },
    { title: '晚安', artist: '鹿先森乐队', reason: '尾音收得干净，适合作为图文结尾的情绪落点。' }
  ]
};

/* ---------- 页面状态 ---------- */
const state = {
  platform: '朋友圈',
  style: '高级感',
  hasPhoto: false,
  generating: false,
  lastCopies: [],
  labStyle: '高级感',
  imageRatio: '1:1',
  videoRatio: '16:9'
};

/* ---------- DOM ---------- */
const el = {
  photoInput: document.getElementById('photoInput'),
  dropzone: document.getElementById('dropzone'),
  dropzoneInner: document.getElementById('dropzoneInner'),
  previewWrap: document.getElementById('previewWrap'),
  previewImg: document.getElementById('previewImg'),
  removePhoto: document.getElementById('removePhoto'),
  platformGroup: document.getElementById('platformGroup'),
  styleGroup: document.getElementById('styleGroup'),
  generateBtn: document.getElementById('generateBtn'),
  regenerateBtn: document.getElementById('regenerateBtn'),
  statusText: document.getElementById('statusText'),
  emptyState: document.getElementById('emptyState'),
  loadingState: document.getElementById('loadingState'),
  resultsBody: document.getElementById('resultsBody'),
  copyList: document.getElementById('copyList'),
  bgmList: document.getElementById('bgmList'),
  copyMeta: document.getElementById('copyMeta'),
  demoTag: document.getElementById('demoTag'),
  toast: document.getElementById('toast'),
  labPrompt: document.getElementById('labPrompt'),
  copyPickGroup: document.getElementById('copyPickGroup'),
  labStyleGroup: document.getElementById('labStyleGroup'),
  imageRatioGroup: document.getElementById('imageRatioGroup'),
  videoRatioGroup: document.getElementById('videoRatioGroup'),
  imageBtn: document.getElementById('imageBtn'),
  videoBtn: document.getElementById('videoBtn'),
  imageStatus: document.getElementById('imageStatus'),
  videoStatus: document.getElementById('videoStatus'),
  imageResult: document.getElementById('imageResult'),
  videoResult: document.getElementById('videoResult')
};

/* ============================================================
   1. 图片上传与预览
   ============================================================ */
el.photoInput.addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (file) showPreview(file);
});

// 已选好照片后，点击预览图不再弹出文件选择框
el.dropzone.addEventListener('click', (e) => {
  if (state.hasPhoto && !e.target.closest('.preview-remove')) {
    e.preventDefault();
  }
});

// 支持点击「重新选择」时不再触发外层 label 的二次弹窗
el.removePhoto.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  resetPhoto();
  el.photoInput.click();
});

// 拖拽上传
['dragenter', 'dragover'].forEach((type) => {
  el.dropzone.addEventListener(type, (e) => {
    e.preventDefault();
    el.dropzone.classList.add('is-drag');
  });
});

['dragleave', 'drop'].forEach((type) => {
  el.dropzone.addEventListener(type, (e) => {
    e.preventDefault();
    el.dropzone.classList.remove('is-drag');
  });
});

el.dropzone.addEventListener('drop', (e) => {
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    showToast('请上传图片文件');
    return;
  }
  showPreview(file);
});

function showPreview(file) {
  if (!file.type.startsWith('image/')) {
    showToast('请上传图片文件');
    return;
  }
  const reader = new FileReader();
  reader.onload = (ev) => {
    el.previewImg.src = ev.target.result;
    el.dropzoneInner.hidden = true;
    el.previewWrap.hidden = false;
    state.hasPhoto = true;
    el.statusText.textContent = '照片已就绪，可以生成灵感了。';
  };
  reader.readAsDataURL(file);
}

function resetPhoto() {
  el.previewImg.removeAttribute('src');
  el.previewWrap.hidden = true;
  el.dropzoneInner.hidden = false;
  el.photoInput.value = '';
  state.hasPhoto = false;
  el.statusText.textContent = '提示：上传照片、选好平台与风格，点击生成即可。';
}

/* ============================================================
   2. 平台 / 风格的按钮选择
   ============================================================ */
function bindGroup(group, key) {
  group.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    group.querySelectorAll('.chip').forEach((c) => {
      c.classList.remove('is-active');
      c.setAttribute('aria-checked', 'false');
    });
    btn.classList.add('is-active');
    btn.setAttribute('aria-checked', 'true');
    state[key] = btn.dataset.value;
  });
}

bindGroup(el.platformGroup, 'platform');
bindGroup(el.styleGroup, 'style');

/* ============================================================
   3. 生成灵感
   ============================================================ */
el.generateBtn.addEventListener('click', () => generate());
el.regenerateBtn.addEventListener('click', () => generate(true));

async function generate(isRegenerate = false) {
  if (state.generating) return;

  if (!state.hasPhoto) {
    showToast('请先上传一张照片');
    return;
  }

  state.generating = true;
  el.generateBtn.disabled = true;
  el.generateBtn.textContent = '生成中…';

  // 切换为加载状态
  el.emptyState.hidden = true;
  el.resultsBody.hidden = true;
  el.loadingState.hidden = false;

  let data = null;

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        platform: state.platform,
        style: state.style,
        hasPhoto: state.hasPhoto
      })
    });
    if (res.ok) {
      data = await res.json();
    }
  } catch (err) {
    // 后端未启动，使用内置演示数据
    data = null;
  }

  if (!data) data = buildLocalDemo();

  // 模拟一点点“调配中”的等待，让过程更自然
  setTimeout(() => {
    renderResults(data);
    el.loadingState.hidden = true;
    el.resultsBody.hidden = false;
    el.resultsBody.classList.remove('fade-in');
    void el.resultsBody.offsetWidth;
    el.resultsBody.classList.add('fade-in');

    state.generating = false;
    el.generateBtn.disabled = false;
    el.generateBtn.textContent = '生成灵感';

    if (data.mock) {
      el.statusText.textContent = data.notice || '当前为演示数据（未接入真实模型）。';
    } else {
      el.statusText.textContent = '已由 ' + (data.source || 'AI 模型') + ' 生成。';
    }

    showToast(isRegenerate ? '已重新生成' : '灵感已就绪');
  }, 700);
}

/* 本地兜底数据：按风格做简单改写 */
function buildLocalDemo() {
  const copies = FALLBACK_DATA.copies[state.platform] || FALLBACK_DATA.copies['朋友圈'];
  const decorated = copies.map((c) => ({
    text: decorate(c.text, state.style),
    tags: c.tags
  }));
  const bgm = shuffle(FALLBACK_DATA.bgm.slice()).slice(0, 3);
  return {
    mock: true,
    platform: state.platform,
    style: state.style,
    copies: decorated,
    bgm
  };
}

function decorate(text, style) {
  const map = {
    高级感: (t) => t,
    松弛感: (t) => `${t}（不着急，慢慢来就好）`,
    幽默: (t) => `${t} 反正没人看，我说了算。`,
    简约: (t) => t.replace(/[。！～]$/, ''),
    朋友圈日常: (t) => `今天也是普通又认真的一天。${t}`
  };
  return (map[style] || ((t) => t))(text);
}

/* ============================================================
   4. 渲染结果
   ============================================================ */
function renderResults(data) {
  // 文案
  el.copyList.innerHTML = '';
  el.copyMeta.textContent = `${data.platform} · ${data.style}`;

  // 记录本次文案文本，供「灵感视觉创作」快捷选择（仅新增，不改动原渲染结构）
  state.lastCopies = data.copies.map((c) => c.text);
  resetCopyPicks();

  data.copies.forEach((item, i) => {
    const li = document.createElement('li');
    li.className = 'copy-item';

    const idx = document.createElement('span');
    idx.className = 'copy-index';
    idx.textContent = String(i + 1);

    const body = document.createElement('div');
    body.className = 'copy-body';

    const p = document.createElement('p');
    p.className = 'copy-text';
    p.textContent = item.text;
    body.appendChild(p);

    if (item.tags) {
      const tags = document.createElement('p');
      tags.className = 'copy-tags';
      tags.textContent = item.tags;
      body.appendChild(tags);
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-copy';
    btn.textContent = '复制';
    btn.addEventListener('click', () => copyText(item, btn));

    li.append(idx, body, btn);
    el.copyList.appendChild(li);
  });

  // BGM
  el.bgmList.innerHTML = '';
  data.bgm.forEach((item, i) => {
    const li = document.createElement('li');
    li.className = 'bgm-item';

    const idx = document.createElement('span');
    idx.className = 'bgm-index';
    idx.textContent = String(i + 1);

    const body = document.createElement('div');
    body.className = 'bgm-body';

    const title = document.createElement('p');
    title.className = 'bgm-title';
    title.textContent = item.title;

    const artist = document.createElement('p');
    artist.className = 'bgm-artist';
    artist.textContent = item.artist;

    const reason = document.createElement('p');
    reason.className = 'bgm-reason';
    reason.textContent = item.reason;

    // 试听入口：搜索关键词由当前歌曲的「歌曲名 + 歌手名」动态生成并编码
    const keyword = encodeURIComponent(`${item.title} ${item.artist}`.trim());

    const listenStyle =
      'display:inline-block;font-size:12px;line-height:1;padding:6px 12px;'
      + 'border-radius:999px;text-decoration:none;color:#6F8570;'
      + 'background:#E4EBE1;border:1px solid #8CA08A;';

    const links = document.createElement('div');
    links.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;';

    const netease = document.createElement('a');
    netease.href = `https://music.163.com/#/search/m/?s=${keyword}&type=1`;
    netease.target = '_blank';
    netease.rel = 'noopener noreferrer';
    netease.textContent = '网易云音乐试听';
    netease.style.cssText = listenStyle;

    const qq = document.createElement('a');
    qq.href = `https://y.qq.com/n/ryqq/search?w=${keyword}`;
    qq.target = '_blank';
    qq.rel = 'noopener noreferrer';
    qq.textContent = 'QQ音乐试听';
    qq.style.cssText = listenStyle;

    links.append(netease, qq);

    body.append(title, artist, reason, links);
    li.append(idx, body);
    el.bgmList.appendChild(li);
  });

  el.demoTag.textContent = data.mock
    ? '演示数据 DEMO DATA'
    : 'AI 生成 · ' + (data.source || 'AI');
}

/* ============================================================
   5. 复制功能
   ============================================================ */
async function copyText(item, btn) {
  const content = item.tags ? `${item.text}\n${item.tags}` : item.text;
  const ok = await writeClipboard(content);

  if (ok) {
    btn.textContent = '已复制';
    btn.classList.add('is-done');
    showToast('文案已复制到剪贴板');
    setTimeout(() => {
      btn.textContent = '复制';
      btn.classList.remove('is-done');
    }, 1600);
  } else {
    showToast('复制失败，请手动选中复制');
  }
}

async function writeClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (err) {
    /* 继续走降级方案 */
  }

  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch (err) {
    return false;
  }
}

/* ============================================================
   6. 小工具
   ============================================================ */
let toastTimer = null;

function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.hidden = false;
  requestAnimationFrame(() => el.toast.classList.add('is-show'));

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.classList.remove('is-show');
    setTimeout(() => {
      el.toast.hidden = true;
    }, 260);
  }, 2000);
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/* ============================================================
   7. 灵感视觉创作：AI 生图 / AI 生视频
   ============================================================ */
const labState = {
  imageBusy: false,
  videoBusy: false,
  videoTimer: null
};

// 风格 / 比例选择
bindLabGroup(el.labStyleGroup, 'labStyle');
bindLabGroup(el.imageRatioGroup, 'imageRatio');
bindLabGroup(el.videoRatioGroup, 'videoRatio');

function bindLabGroup(group, key) {
  group.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    group.querySelectorAll('.chip').forEach((c) => c.classList.remove('is-active'));
    btn.classList.add('is-active');
    state[key] = btn.dataset.value;
  });
}

// AI 文案快捷选择
function resetCopyPicks() {
  el.copyPickGroup.querySelectorAll('.chip').forEach((b) => b.classList.remove('is-active'));
}

el.copyPickGroup.addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  const i = Number(btn.dataset.index);
  const text = state.lastCopies[i];
  if (!text) {
    showToast('请先生成文案，再选择');
    return;
  }
  resetCopyPicks();
  btn.classList.add('is-active');
  el.labPrompt.value = text;
  showToast('已填入文案 ' + (i + 1));
});

function labPromptValue() {
  const v = el.labPrompt.value.trim();
  if (!v) {
    showToast('请先输入或选择一段灵感文案');
    return null;
  }
  return v;
}

/* ---------- AI 生图 ---------- */
el.imageBtn.addEventListener('click', generateImage);

async function generateImage() {
  if (labState.imageBusy) return;
  const prompt = labPromptValue();
  if (!prompt) return;

  labState.imageBusy = true;
  el.imageBtn.disabled = true;
  el.imageBtn.textContent = '生成中…';
  el.imageResult.hidden = true;
  el.imageStatus.hidden = false;
  el.imageStatus.textContent = '正在绘制画面，请稍候（约 15–60 秒）…';

  try {
    const res = await fetch('./api/image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, style: state.labStyle, ratio: state.imageRatio })
    });
    const data = await res.json();
    if (!data.ok || !data.image_url) {
      throw new Error(data.error || '图片生成失败');
    }
    el.imageStatus.hidden = true;
    renderImageResult(data.image_url);
    showToast('图片已生成');
  } catch (err) {
    el.imageStatus.textContent = '生成失败：' + err.message + '（可重试）';
    showToast('图片生成失败');
  } finally {
    labState.imageBusy = false;
    el.imageBtn.disabled = false;
    el.imageBtn.textContent = '生成图片';
  }
}

function renderImageResult(url) {
  el.imageResult.innerHTML = '';
  const img = document.createElement('img');
  img.className = 'lab-media';
  img.src = url;
  img.alt = 'AI 生成图片';
  el.imageResult.append(img, buildDownloadRow(url, 'image'));
  el.imageResult.hidden = false;
}

/* ---------- AI 生视频 ---------- */
el.videoBtn.addEventListener('click', generateVideo);

async function generateVideo() {
  if (labState.videoBusy) return;
  const prompt = labPromptValue();
  if (!prompt) return;

  labState.videoBusy = true;
  el.videoBtn.disabled = true;
  el.videoBtn.textContent = '提交中…';
  el.videoResult.hidden = true;
  el.videoStatus.hidden = false;
  el.videoStatus.textContent = '正在创建视频任务…';

  let data = null;
  try {
    const res = await fetch('./api/video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, style: state.labStyle, ratio: state.videoRatio })
    });
    data = await res.json();
  } catch (err) {
    data = { ok: false, error: '网络异常，请稍后重试' };
  }

  if (!data || !data.ok) {
    const msg = (data && data.error) || '视频任务创建失败';
    el.videoStatus.textContent = msg + '（可重试）';
    showToast(data && data.busy ? '视频队列繁忙，请稍后重试' : '视频生成失败');
    resetVideoBtn();
    return;
  }

  el.videoStatus.textContent = '排队中…';
  el.videoBtn.textContent = '生成中…';
  pollVideoStatus(data.video_id, Date.now());
}

function pollVideoStatus(videoId, startedAt) {
  const MAX_WAIT = 300 * 1000;
  const INTERVAL = 4000;

  labState.videoTimer = setTimeout(async () => {
    if (Date.now() - startedAt > MAX_WAIT) {
      el.videoStatus.textContent = '生成超时，请稍后重试。';
      showToast('视频生成超时');
      resetVideoBtn();
      return;
    }

    let data = null;
    try {
      const res = await fetch('./api/video/status?video_id=' + encodeURIComponent(videoId));
      data = await res.json();
    } catch (err) {
      data = { ok: false };
    }

    if (!data || !data.ok) {
      el.videoStatus.textContent = ((data && data.error) || '状态查询失败') + '，继续重试…';
      pollVideoStatus(videoId, startedAt);
      return;
    }

    const status = (data.status || '').toLowerCase();
    const progress = data.progress != null ? ' ' + data.progress + '%' : '';

    if (['completed', 'success', 'succeeded'].includes(status) && data.video_url) {
      el.videoStatus.hidden = true;
      renderVideoResult(data.video_url);
      resetVideoBtn();
      showToast('视频已生成');
      return;
    }
    if (['failed', 'error'].includes(status)) {
      el.videoStatus.textContent = '生成失败：' + (data.error || '未知错误') + '（可重试）';
      showToast('视频生成失败');
      resetVideoBtn();
      return;
    }

    let label = '生成中';
    if (['queued', 'pending', 'waiting'].includes(status)) {
      label = '排队中';
    } else if (['in_progress', 'processing', 'running'].includes(status)) {
      label = '生成中';
    }
    el.videoStatus.textContent = label + progress + '…';
    pollVideoStatus(videoId, startedAt);
  }, INTERVAL);
}

function resetVideoBtn() {
  labState.videoBusy = false;
  el.videoBtn.disabled = false;
  el.videoBtn.textContent = '生成视频';
}

function renderVideoResult(url) {
  el.videoResult.innerHTML = '';
  const video = document.createElement('video');
  video.className = 'lab-media';
  video.src = url;
  video.controls = true;
  video.playsInline = true;
  el.videoResult.append(video, buildDownloadRow(url, 'video'));
  el.videoResult.hidden = false;
}

/* ============================================================
   9. 意见反馈：弹窗、邮箱复制、二维码、管理员上传与持久化
   ============================================================ */
const fbEl = {
  fab: document.getElementById('fbFab'),
  overlay: document.getElementById('fbOverlay'),
  close: document.getElementById('fbClose'),
  email: document.getElementById('fbEmail'),
  copyEmail: document.getElementById('fbCopyEmail'),
  mailto: document.getElementById('fbMailto'),
  qr: document.getElementById('fbQr'),
  qrEmpty: document.getElementById('fbQrEmpty'),
  qrSource: document.getElementById('fbQrSource'),
  loginBtn: document.getElementById('fbLoginBtn'),
  loginRow: document.getElementById('fbLoginRow'),
  pwd: document.getElementById('fbPwd'),
  loginSubmit: document.getElementById('fbLoginSubmit'),
  adminArea: document.getElementById('fbAdminArea'),
  qrInput: document.getElementById('fbQrInput'),
  logout: document.getElementById('fbLogout'),
  persist: document.getElementById('fbPersist'),
  saveStatus: document.getElementById('fbSaveStatus'),
  copyPersist: document.getElementById('fbCopyPersist')
};

let fbCurrentQr = null;

function fbOpen() { fbEl.overlay.hidden = false; }
function fbCloseModal() { fbEl.overlay.hidden = true; }

fbEl.fab.addEventListener('click', fbOpen);
fbEl.close.addEventListener('click', fbCloseModal);
fbEl.overlay.addEventListener('click', (e) => {
  if (e.target === fbEl.overlay) fbCloseModal();
});

function fbRenderQr(dataUrl, source) {
  fbCurrentQr = dataUrl || null;
  if (dataUrl) {
    fbEl.qr.src = dataUrl;
    fbEl.qr.hidden = false;
    fbEl.qrEmpty.hidden = true;
  } else {
    fbEl.qr.removeAttribute('src');
    fbEl.qr.hidden = true;
    fbEl.qrEmpty.hidden = false;
  }
  if (fbEl.qrSource) {
    if (source === 'runtime') {
      fbEl.qrSource.textContent = '当前：本次上传（运行时文件，重启后可能丢失）';
    } else if (source === 'env') {
      fbEl.qrSource.textContent = '当前：Render 持久化配置';
    } else {
      fbEl.qrSource.textContent = '当前：二维码暂未设置';
    }
  }
}

fbEl.qr.addEventListener('error', () => {
  fbEl.qr.hidden = true;
  fbEl.qrEmpty.hidden = false;
  fbEl.qrEmpty.textContent = '二维码加载失败，请管理员重新上传';
  showToast('二维码加载失败，请重新上传');
});

function fbRenderAdmin(isAdmin) {
  fbEl.adminArea.hidden = !isAdmin;
  fbEl.loginBtn.hidden = isAdmin;
  fbEl.loginRow.hidden = true;
  if (fbEl.persist) fbEl.persist.hidden = !isAdmin;
}

async function fbFetchAdminState() {
  try {
    const res = await fetch('./api/feedback/config');
    const data = await res.json();
    if (data.ok) {
      const isAdmin = !!data.admin;
      fbRenderAdmin(isAdmin);
      return isAdmin;
    }
    return null;
  } catch (err) {
    return null;
  }
}

async function fbLoadConfig() {
  try {
    const res = await fetch('./api/feedback/config');
    const data = await res.json();
    if (data.ok) {
      fbEl.email.textContent = data.email || fbEl.email.textContent;
      fbEl.mailto.href = 'mailto:' + (data.email || '');
      fbRenderQr(data.qr, data.qr_source);
      fbRenderAdmin(!!data.admin);
      if (!data.login_available) {
        fbEl.loginBtn.hidden = true;
      }
    }
  } catch (err) {
    showToast('无法连接后端，反馈配置加载失败');
  }
}

fbEl.copyEmail.addEventListener('click', async () => {
  const ok = await writeClipboard(fbEl.email.textContent.trim());
  showToast(ok ? '邮箱已复制' : '复制失败，请手动复制');
});

fbEl.loginBtn.addEventListener('click', () => {
  fbEl.loginRow.hidden = !fbEl.loginRow.hidden;
});

fbEl.loginSubmit.addEventListener('click', fbLogin);
fbEl.pwd.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') fbLogin();
});

async function fbLogin() {
  const password = fbEl.pwd.value;
  if (!password) {
    showToast('请输入管理员口令');
    return;
  }
  try {
    const res = await fetch('./api/feedback/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });
    const data = await res.json();
    if (data.ok) {
      fbEl.pwd.value = '';
      const state = await fbFetchAdminState();
      showToast(state === true ? '管理员已登录' : '登录状态未确认，请重试');
    } else {
      showToast(data.error || '登录失败');
    }
  } catch (err) {
    showToast('登录失败，请检查后端');
  }
}

fbEl.logout.addEventListener('click', async () => {
  let data = null;
  try {
    const res = await fetch('./api/feedback/logout', { method: 'POST' });
    data = await res.json();
    if (!res.ok || !data.ok) {
      showToast((data && data.error) || '退出失败，请重试');
      return;
    }
  } catch (err) {
    showToast('退出失败，请检查网络');
    return;
  }
  const state = await fbFetchAdminState();
  if (state === false) {
    showToast('已退出管理员');
  } else if (state === true) {
    showToast('退出状态未确认，请重试');
  } else {
    showToast('退出状态未确认，请检查网络');
  }
});

fbEl.qrInput.addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (file) fbUploadQr(file);
  e.target.value = '';
});

function fbReadFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.readAsDataURL(file);
  });
}

async function fbUploadQr(file) {
  if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
    showToast('仅支持 PNG / JPG / JPEG 格式');
    return;
  }
  if (!fbEl.saveStatus) return;
  fbEl.saveStatus.textContent = '上传中…';
  let dataUrl;
  try {
    dataUrl = await fbReadFile(file);
  } catch (err) {
    fbEl.saveStatus.textContent = '读取图片失败，二维码未变更。';
    showToast('读取图片失败，二维码未变更');
    return;
  }
  try {
    const res = await fetch('./api/feedback/qr', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl })
    });
    const data = await res.json();
    if (data.ok) {
      fbRenderQr(data.qr, 'runtime');
      fbEl.saveStatus.textContent = '已保存到运行时文件（重启后可能丢失）——尚未完成永久持久化。';
      showToast('上传成功（仅运行时，需复制持久化配置）');
    } else {
      fbEl.saveStatus.textContent = '上传失败：' + (data.error || '未知错误') + '（原二维码未变更）';
      showToast(data.error || '上传失败');
    }
  } catch (err) {
    fbEl.saveStatus.textContent = '上传失败：无法连接后端（原二维码未变更）。';
    showToast('上传失败，请检查后端');
  }
}

if (fbEl.copyPersist) {
  fbEl.copyPersist.addEventListener('click', async () => {
    if (!fbCurrentQr) {
      showToast('暂无可复制的二维码');
      return;
    }
    const ok = await writeClipboard('FEEDBACK_QR_BASE64=' + fbCurrentQr);
    showToast(ok ? '已复制，请粘贴到 Render 环境变量并重新部署' : '复制失败，请手动复制');
  });
}

fbLoadConfig();

/* ---------- 打开 / 尝试下载 ---------- */
function buildDownloadRow(url, kind) {
  const row = document.createElement('div');
  row.className = 'lab-actions';

  const open = document.createElement('a');
  open.href = url;
  open.target = '_blank';
  open.rel = 'noopener noreferrer';
  open.className = 'btn-ghost btn-link';
  open.textContent = kind === 'video' ? '打开视频' : '打开原图';

  const dl = document.createElement('a');
  dl.href = url;
  dl.download = '';
  dl.target = '_blank';
  dl.rel = 'noopener noreferrer';
  dl.className = 'btn-ghost btn-link';
  dl.textContent = '尝试下载';

  row.append(open, dl);
  return row;
}
