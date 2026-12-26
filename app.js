const navItems = document.querySelectorAll(".nav-item[data-view]");
const views = document.querySelectorAll(".view");
const pageTitle = document.getElementById("pageTitle");
const titles = {
  today: "早上好，小明",
  library: "课程库",
  review: "复习计划",
  progress: "学习记录"
};
const storageKey = "xue-yidian-learning-v1";

function freshState() {
  return {
    minutesByDay: {},
    courseProgress: {},
    completedLessons: 0,
    reviewedIds: [],
    streak: 0,
    lastStudyDate: null
  };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (!saved || typeof saved !== "object") return freshState();
    return {
      minutesByDay: saved.minutesByDay && typeof saved.minutesByDay === "object" ? saved.minutesByDay : {},
      courseProgress: saved.courseProgress && typeof saved.courseProgress === "object" ? saved.courseProgress : {},
      completedLessons: Number.isFinite(saved.completedLessons) ? saved.completedLessons : 0,
      reviewedIds: Array.isArray(saved.reviewedIds) ? saved.reviewedIds : [],
      streak: Number.isFinite(saved.streak) ? saved.streak : 0,
      lastStudyDate: typeof saved.lastStudyDate === "string" ? saved.lastStudyDate : null
    };
  } catch (error) {
    console.error("读取学习记录失败：", error);
    return freshState();
  }
}

const state = loadState();

function saveState() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch (error) {
    console.error("保存学习记录失败：", error);
    alert("学习记录无法保存，请检查浏览器的存储空间或隐私设置。");
  }
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function updateDashboard() {
  const today = new Date();
  const weeklyKeys = [];
  const mondayOffset = (today.getDay() + 6) % 7;
  for (let day = 0; day < 7; day += 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - mondayOffset + day);
    weeklyKeys.push(dateKey(date));
  }

  const totalMinutes = Object.values(state.minutesByDay).reduce((sum, value) => sum + (Number(value) || 0), 0);
  const weeklyMinutes = weeklyKeys.reduce((sum, key) => sum + (Number(state.minutesByDay[key]) || 0), 0);
  document.getElementById("weeklyHours").textContent = (weeklyMinutes / 60).toFixed(1);
  document.getElementById("totalHours").textContent = (totalMinutes / 60).toFixed(1);
  document.getElementById("completedLessons").textContent = String(state.completedLessons);
  document.getElementById("streakDays").textContent = String(state.streak);
  document.getElementById("progressStreak").textContent = String(state.streak);

  const dailyMinutes = weeklyKeys.map(key => Number(state.minutesByDay[key]) || 0);
  const maxMinutes = Math.max(...dailyMinutes, 1);
  document.querySelectorAll(".bars [data-weekday]").forEach(bar => {
    const weekday = Number(bar.dataset.weekday);
    const minutes = Number(state.minutesByDay[weeklyKeys[(weekday + 6) % 7]]) || 0;
    const column = bar.querySelector("span");
    column.style.height = `${minutes ? Math.max(8, (minutes / maxMinutes) * 100) : 0}%`;
    column.classList.toggle("today", weekday === today.getDay());
  });
  document.querySelectorAll(".featured-course").forEach(card => {
    const courseId = card.dataset.course;
    const total = courseCatalog[courseId].lessons.length;
    const completed = Math.min(Number(state.courseProgress[courseId]) || 0, total);
    const percent = Math.round((completed / total) * 100);
    card.querySelector("[data-course-count]").textContent = `${completed}/${total} 节`;
    card.querySelector("[data-course-progress]").style.width = `${percent}%`;
    card.querySelector("[data-course-percent]").textContent = `${percent}%`;
  });
  document.querySelectorAll(".course-open").forEach(button => {
    const completed = Number(state.courseProgress[button.dataset.courseId]) || 0;
    const total = courseCatalog[button.dataset.courseId].lessons.length;
    if (completed >= total) {
      button.textContent = "已完成 ✓";
      button.disabled = true;
    } else {
      button.textContent = completed ? `继续学习 ${completed}/${total} →` : "开始微课 →";
      button.disabled = false;
    }
  });
  document.querySelector("#reviewCount").textContent = String(reviews.length - state.reviewedIds.length);
  document.querySelectorAll(".review-item").forEach((item, index) => {
    const done = state.reviewedIds.includes(String(index));
    const button = item.querySelector(".review-start");
    button.textContent = done ? "已复习" : "开始复习";
    button.disabled = done;
  });
}

function showView(viewName) {
  navItems.forEach(item => item.classList.toggle("active", item.dataset.view === viewName));
  views.forEach(view => view.classList.toggle("active", view.id === `${viewName}View`));
  pageTitle.textContent = titles[viewName] || "学习中心";
  document.getElementById("menuButton").focus({ preventScroll: true });
  document.querySelector(".sidebar").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

navItems.forEach(item => item.addEventListener("click", () => showView(item.dataset.view)));
document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => showView(button.dataset.go));
});

document.getElementById("menuButton").addEventListener("click", () => {
  document.querySelector(".sidebar").classList.toggle("open");
});

const courseCatalog = {
  thinking: {
    category: "思维方法", title: "高效思考与学习法", symbol: "思", cover: "cover-green", minutes: 18,
    lessons: [
      ["把问题说清楚", "先用一句话写下你要解决的问题，再区分事实、假设和未知。", "问题越明确，越容易找到可执行的下一步。"],
      ["从基本原理出发", "把复杂问题拆成组成部分，检查哪些条件是真正不能改变的。", "不要只问别人怎么做，也要问为什么这样做。"],
      ["用自己的话复述", "不看材料，用自己的话讲一遍，再找出说不清楚的部分。", "能够解释，才算真正理解。"]
    ]
  },
  writing: {
    category: "语言表达", title: "写出清晰有力的文字", symbol: "文", cover: "cover-blue", minutes: 20,
    lessons: [
      ["先写结论", "开头先告诉读者最重要的观点，再补充理由和背景。", "清晰的表达，先让人知道重点在哪里。"],
      ["一段只讲一件事", "用主题句概括段落，并删掉与主题无关的句子。", "结构清楚，读者才跟得上你的思路。"],
      ["删掉多余的词", "完成初稿后，检查重复表达、模糊词语和过长的句子。", "修改不是装饰文字，而是让意思更准确。"]
    ]
  },
  focus: {
    category: "时间管理", title: "用 25 分钟专注工作", symbol: "时", cover: "cover-peach", minutes: 25,
    lessons: [
      ["选定一个具体任务", "把“做项目”改成一个明确动作，例如“写出报告的三个小标题”。", "越具体的任务，越容易开始。"],
      ["安排一段专注时间", "设定 25 分钟计时器，暂时收起无关通知，只做选定的任务。", "专注是一种可以练习的环境设计。"],
      ["休息并记录进度", "计时结束后离开屏幕休息几分钟，记下完成情况和下一步。", "休息不是中断，而是让专注可以持续。"]
    ]
  },
  habits: {
    category: "习惯养成", title: "每天只需 15 分钟", symbol: "习", cover: "cover-green", minutes: 15,
    lessons: [
      ["把习惯连到日常动作", "选择一个稳定的日常时刻，把新习惯安排在它之后。", "明确的提示，比单靠意志力更可靠。"],
      ["把开始变简单", "提前准备好需要的材料，并把第一次行动缩小到两分钟。", "先让开始变容易，再逐步增加难度。"],
      ["用简单方式打卡", "完成后立刻做一个记录，每周看看什么环境最容易坚持。", "看见进步，能帮助习惯继续发生。"]
    ]
  },
  psychology: {
    category: "心理学", title: "理解你的情绪反应", symbol: "心", cover: "cover-peach", minutes: 24,
    lessons: [
      ["给情绪命名", "停下来描述此刻的情绪和身体感受，不急着评判它。", "识别感受，是回应它的第一步。"],
      ["区分事件与解释", "分别写下发生了什么，以及你当时如何理解这件事。", "我们的感受常常也受到解释方式影响。"],
      ["选择一个温和回应", "问问自己，现在最有帮助的一件小事是什么。", "不必一次解决所有问题，只需先照顾下一步。"]
    ]
  },
  reading: {
    category: "阅读方法", title: "深度阅读四步法", symbol: "阅", cover: "cover-blue", minutes: 32,
    lessons: [
      ["带着问题开始", "阅读前写下你想弄明白的问题，读完再检查是否有答案。", "问题让阅读从浏览变成主动探索。"],
      ["记下观点和依据", "用自己的话记下主要观点，并标注作者用来支持它的依据。", "摘要观点，也要保留它成立的理由。"],
      ["合上书回忆", "不看笔记，回想刚读过的内容，再补上遗漏部分。", "主动回忆能帮助你发现理解的空白。"]
    ]
  },
  communication: {
    category: "沟通", title: "在会议中清晰表达", symbol: "沟", cover: "cover-peach", minutes: 18,
    lessons: [
      ["先说你的重点", "先用一两句话说明结论或希望大家做出的决定。", "让听众先拿到主线，再理解细节。"],
      ["用事实支持观点", "挑选最相关的事实或例子，不用堆积所有背景信息。", "有依据的简洁表达，更容易被理解。"],
      ["确认下一步", "结束讨论前复述负责人、行动和完成时间。", "清晰的沟通最终要落到共同的行动上。"]
    ]
  },
  secondBrain: {
    category: "效率", title: "建立你的第二大脑", symbol: "效", cover: "cover-green", minutes: 28,
    lessons: [
      ["只记录有用信息", "保存能支持当前项目、决策或未来行动的内容。", "记录的价值在于以后能找到并用上。"],
      ["按行动场景整理", "按项目或正在推进的目标归类，而非堆进一个无限列表。", "贴近实际用途的分类更容易维护。"],
      ["定期回顾和清理", "每周花几分钟更新进度，删除过时内容并标记下一步。", "可靠的系统来自持续维护，而不是一次整理。"]
    ]
  }
};
const libraryCourseIds = ["thinking", "writing", "focus", "habits", "psychology", "reading", "communication", "secondBrain"];

document.getElementById("libraryGrid").innerHTML = libraryCourseIds.map(id => {
  const course = courseCatalog[id];
  return `
  <article class="course-card">
    <div class="course-cover ${course.cover}">
      <div class="cover-symbol">${course.symbol}</div>
      <span>${course.minutes} 分钟</span>
    </div>
    <div class="course-info">
      <span class="course-tag">${course.category}</span>
      <h3>${course.title}</h3>
      <button class="text-button course-open" data-course-id="${id}" style="padding:0">开始微课 →</button>
    </div>
  </article>
`;
}).join("");

const reviews = [
  ["01", "费曼学习法", "来自《高效思考与学习法》"],
  ["02", "主题句的结构", "来自《写出清晰有力的文字》"],
  ["03", "番茄工作法", "来自《用 25 分钟专注工作》"]
];
document.getElementById("reviewList").innerHTML = reviews.map(review => `
  <article class="review-item">
    <div class="number">${review[0]}</div>
    <div><h3>${review[1]}</h3><p>${review[2]}</p></div>
    <button class="review-start">开始复习</button>
  </article>
`).join("");
updateDashboard();

const modal = document.getElementById("lessonModal");
const modalTitle = modal.querySelector("h2");
const modalText = modal.querySelector("p");
const modalQuote = modal.querySelector("blockquote");
const reviewCards = [
  ["费曼学习法", "学完后合上材料，用自己的话解释概念；如果卡住，就找到那个知识缺口。", "主动回忆能帮你确认自己是否真正理解。"],
  ["主题句的结构", "一段围绕一个观点展开：主题句先给观点，其余句子负责解释并举例。", "先说核心，再让证据支撑它。"],
  ["番茄工作法", "挑一个明确任务，专注 25 分钟，然后离开屏幕短暂休息。", "记录专注轮次，观察什么时候效率最好。"]
];
let cardIndex = 0;
let sessionMode = "lesson";
let reviewId = null;
let activeCourseId = "thinking";

function openLesson(mode = "lesson", id = null) {
  sessionMode = mode;
  reviewId = mode === "review" ? id : null;
  activeCourseId = mode === "lesson" && courseCatalog[id] ? id : "thinking";
  cardIndex = mode === "review" ? 0 : Math.min(
    Number(state.courseProgress[activeCourseId]) || 0,
    courseCatalog[activeCourseId].lessons.length - 1
  );
  updateCard();
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

function updateCard() {
  const activeCard = sessionMode === "review"
    ? reviewCards[Number(reviewId)]
    : courseCatalog[activeCourseId].lessons[cardIndex];
  modalTitle.textContent = activeCard[0];
  modalText.textContent = activeCard[1];
  modalQuote.textContent = `“${activeCard[2]}”`;
  modal.querySelector(".eyebrow").textContent =
    `${sessionMode === "review" ? "复习卡片" : courseCatalog[activeCourseId].title} · 0${cardIndex + 1}`;
  document.getElementById("nextCard").innerHTML =
    cardIndex === activeCards().length - 1 ? "完成并保存 <span>✓</span>" : "下一条 <span>→</span>";
}

function activeCards() {
  return sessionMode === "review" ? [reviewCards[Number(reviewId)]] : courseCatalog[activeCourseId].lessons;
}

function closeLesson() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

function completeSession() {
  const today = dateKey(new Date());
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = dateKey(yesterdayDate);
  if (state.lastStudyDate !== today) {
    state.streak = state.lastStudyDate === yesterday ? state.streak + 1 : 1;
    state.lastStudyDate = today;
  }
  const minutes = sessionMode === "review" ? 5 : courseCatalog[activeCourseId].minutes;
  state.minutesByDay[today] = (Number(state.minutesByDay[today]) || 0) + minutes;
  if (sessionMode === "review") {
    if (!state.reviewedIds.includes(reviewId)) state.reviewedIds.push(reviewId);
  } else {
    state.courseProgress[activeCourseId] = Math.min(
      courseCatalog[activeCourseId].lessons.length,
      (Number(state.courseProgress[activeCourseId]) || 0) + 1
    );
    state.completedLessons = Object.values(state.courseProgress).reduce((sum, count) => sum + count, 0);
  }
  saveState();
  updateDashboard();
  closeLesson();
}

document.getElementById("startLearning").addEventListener("click", () => openLesson("lesson", "thinking"));
document.getElementById("continueLesson").addEventListener("click", () => openLesson("lesson", "thinking"));
document.getElementById("modalClose").addEventListener("click", closeLesson);
modal.addEventListener("click", event => {
  if (event.target === modal) closeLesson();
});
document.getElementById("nextCard").addEventListener("click", () => {
  if (cardIndex < activeCards().length - 1) {
    cardIndex += 1;
    updateCard();
  } else {
    completeSession();
  }
});
document.getElementById("prevCard").addEventListener("click", () => {
  cardIndex = Math.max(0, cardIndex - 1);
  updateCard();
});

document.getElementById("settingsButton").addEventListener("click", () => {
  alert("学习记录会自动保存在当前浏览器设备中。本网页暂不提供系统通知。");
});

document.querySelectorAll(".course-open").forEach(button => {
  button.addEventListener("click", () => openLesson("lesson", button.dataset.courseId));
});
document.querySelectorAll(".review-start").forEach((button, index) => {
  button.addEventListener("click", () => openLesson("review", String(index)));
});

const now = new Date();
const weekdays = ["星期日","星期一","星期二","星期三","星期四","星期五","星期六"];
document.getElementById("todayDate").textContent =
  `${weekdays[now.getDay()]}，${now.getFullYear()}年${now.getMonth()+1}月${now.getDate()}日`;
updateDashboard();
