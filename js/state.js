/* Central app state, theme registry, CRUD & analytics */
window.AppState = (function () {
  const THEMES = [
    { id: 'light', name: 'Claro', sub: 'Limpio y luminoso', bg: '#F4F6FB', accent: '#2563EB', metaColor: '#F4F6FB' },
    { id: 'dark', name: 'Oscuro', sub: 'Suave para la vista', bg: '#0F172A', accent: '#3B82F6', metaColor: '#0F172A' },
    { id: 'neon', name: 'Neón', sub: 'Cyber de alto brillo', bg: '#0B0718', accent: '#00F0FF', metaColor: '#0B0718' },
    { id: 'ocean', name: 'Océano', sub: 'Azul sólido', bg: '#0B3E6E', accent: '#38BDF8', metaColor: '#0B3E6E' },
    { id: 'emerald', name: 'Bosque', sub: 'Verde sólido', bg: '#0B423B', accent: '#FCD34D', metaColor: '#0B423B' },
    { id: 'grape', name: 'Uva', sub: 'Morado sólido', bg: '#361A61', accent: '#FF8A65', metaColor: '#361A61' }
  ];

  const FOLDER_COLORS = [
    '#E11D48', // Rojo coral
    '#2563EB', // Azul rey
    '#7C3AED', // Violeta
    '#059669', // Esmeralda
    '#D97706', // Ámbar
    '#0891B2', // Cian
    '#DB2777', // Rosa
    '#4F46E5', // Índigo
    '#EA580C', // Naranja
    '#16A34A', // Verde
    '#475569', // Pizarra
    '#9333EA'  // Púrpura
  ];

  let data = window.AppStorage.load();
  if (!data || !Array.isArray(data.courses)) {
    data = window.AppSeed.createInitialData();
    window.AppStorage.save(data);
  }

  // Ephemeral navigation & session state
  const ui = {
    activeTab: 'home',       // 'home' | 'courses' | 'history'
    screen: 'home',          // 'home' | 'courses' | 'history' | 'config' | 'quiz' | 'results' | 'correction'
    expandedCourses: {},     // courseId -> boolean
    config: {
      selectedPdfIds: [],
      amount: 10,
      expandedCourseIds: {}
    },
    quiz: null,              // active attempt object
    lastResult: null,        // completed history entry currently viewed
    correctionSource: null,  // history entry shown in correction view
    correctionFilter: 'pending', // 'pending' (falladas/omitidas) | 'all'
    correctionReturnTo: 'results'
  };

  function persist() {
    window.AppStorage.save(data);
  }

  function uid(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function applyTheme(themeId) {
    const found = THEMES.find((t) => t.id === themeId) || THEMES[0];
    data.theme = found.id;
    document.documentElement.setAttribute('data-theme', found.id);
    const meta = document.getElementById('meta-theme-color');
    if (meta) meta.setAttribute('content', found.metaColor);
    persist();
    return found;
  }

  function getTheme() {
    return THEMES.find((t) => t.id === data.theme) || THEMES[0];
  }

  // Lookups
  function getCourses() { return data.courses; }
  function getCourse(id) { return data.courses.find((c) => c.id === id) || null; }
  function getTopics(courseId) {
    return courseId ? data.topics.filter((t) => t.courseId === courseId) : data.topics;
  }
  function getTopic(id) { return data.topics.find((t) => t.id === id) || null; }
  function getPdfs({ courseId, topicId } = {}) {
    return data.pdfs.filter((p) => {
      if (courseId && p.courseId !== courseId) return false;
      if (topicId !== undefined && p.topicId !== topicId) return false;
      return true;
    });
  }
  function getPdf(id) { return data.pdfs.find((p) => p.id === id) || null; }
  function getQuestions(filter = {}) {
    return data.questions.filter((q) => {
      if (filter.courseId && q.courseId !== filter.courseId) return false;
      if (filter.topicId && q.topicId !== filter.topicId) return false;
      if (filter.pdfId && q.pdfId !== filter.pdfId) return false;
      if (filter.pdfIds && !filter.pdfIds.includes(q.pdfId)) return false;
      return true;
    });
  }
  function getQuestion(id) { return data.questions.find((q) => q.id === id) || null; }
  function getHistory() { return data.history; }

  // CRUD: Courses
  function addCourse(name, color) {
    const course = {
      id: uid('c'),
      name: name.trim(),
      color: color || FOLDER_COLORS[0],
      createdAt: new Date().toISOString()
    };
    data.courses.push(course);
    ui.expandedCourses[course.id] = true;
    persist();
    return course;
  }

  function updateCourse(id, name, color) {
    const c = getCourse(id);
    if (!c) return null;
    c.name = name.trim();
    c.color = color || c.color;
    persist();
    return c;
  }

  function deleteCourse(id) {
    data.courses = data.courses.filter((c) => c.id !== id);
    data.topics = data.topics.filter((t) => t.courseId !== id);
    data.pdfs = data.pdfs.filter((p) => p.courseId !== id);
    data.questions = data.questions.filter((q) => q.courseId !== id);
    if (data.lastCourseId === id) {
      data.lastCourseId = data.courses[0] ? data.courses[0].id : null;
    }
    persist();
  }

  // CRUD: Topics (Subfolders)
  function addTopic(courseId, name, color) {
    const course = getCourse(courseId);
    const topic = {
      id: uid('t'),
      courseId,
      name: name.trim(),
      color: color || (course ? course.color : FOLDER_COLORS[0])
    };
    data.topics.push(topic);
    persist();
    return topic;
  }

  function updateTopic(id, name, color) {
    const t = getTopic(id);
    if (!t) return null;
    t.name = name.trim();
    t.color = color || t.color;
    persist();
    return t;
  }

  function deleteTopic(id) {
    data.topics = data.topics.filter((t) => t.id !== id);
    data.pdfs = data.pdfs.filter((p) => p.topicId !== id);
    data.questions = data.questions.filter((q) => q.topicId !== id);
    persist();
  }

  // CRUD: PDFs (Real extracted questions only — raw PDF binary is never stored)
  function addExtractedPdf({ courseId, topicId, name, pages, questions }) {
    const course = getCourse(courseId);
    if (!course || !Array.isArray(questions) || questions.length === 0) return null;
    const topic = topicId ? getTopic(topicId) : null;
    const safeName = name.trim().toLowerCase().endsWith('.pdf') ? name.trim() : `${name.trim()}.pdf`;
    const pdf = {
      id: uid('p'),
      courseId,
      topicId: topic ? topic.id : null,
      name: safeName,
      pages: pages || 1,
      uploadedAt: new Date().toISOString(),
      isMock: false
    };
    data.pdfs.push(pdf);

    const savedQs = questions.map((q, idx) => ({
      id: uid(`q-${idx}`),
      courseId,
      topicId: topic ? topic.id : null,
      pdfId: pdf.id,
      originalNumber: q.originalNumber || idx + 1,
      stem: q.stem || '',
      statements: Array.isArray(q.statements) ? q.statements.map((s) => ({ ...s })) : [],
      questionTail: q.questionTail || '',
      options: Array.isArray(q.options) ? q.options.slice(0, 5) : [],
      correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
      hasKey: q.hasKey !== false,
      explanation: q.explanation || ''
    }));

    data.questions.push(...savedQs);
    ui.expandedCourses[courseId] = true;
    persist();
    return { pdf, count: savedQs.length };
  }

  function deletePdf(id) {
    data.pdfs = data.pdfs.filter((p) => p.id !== id);
    data.questions = data.questions.filter((q) => q.pdfId !== id);
    persist();
  }

  // History & Analytics
  function dateKey(iso) {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function recordAttempt(attempt) {
    data.history.unshift(attempt);
    if (attempt.courseIds && attempt.courseIds.length > 0) {
      data.lastCourseId = attempt.courseIds[0];
    }
    persist();
  }

  function clearHistory() {
    data.history = [];
    persist();
  }

  // Paused / saved quiz session ("Salir y guardar" -> "Continuar práctica")
  function getSavedSession() {
    const s = data.savedSession;
    if (!s || !Array.isArray(s.questionIds) || s.questionIds.length === 0) return null;
    const validQuestions = s.questionIds.map((id) => getQuestion(id)).filter(Boolean);
    if (validQuestions.length === 0) return null;
    return {
      ...s,
      resolvedQuestions: validQuestions,
      answeredCount: Array.isArray(s.answers) ? s.answers.filter(Boolean).length : 0
    };
  }

  function saveQuizSession(quiz) {
    if (!quiz || !Array.isArray(quiz.questions) || quiz.questions.length === 0) return;
    data.savedSession = {
      title: quiz.title || 'Práctica',
      questionIds: quiz.questions.map((q) => q.id),
      index: Math.max(0, Math.min(quiz.index || 0, quiz.questions.length - 1)),
      selectedOption: quiz.selectedOption !== undefined ? quiz.selectedOption : null,
      phase: quiz.phase || 'answering',
      answers: Array.isArray(quiz.answers) ? quiz.answers.slice() : new Array(quiz.questions.length).fill(null),
      savedAt: new Date().toISOString()
    };
    persist();
  }

  function clearSavedSession() {
    if (data.savedSession) {
      data.savedSession = null;
      persist();
    }
  }

  function getLastCourse() {
    return getCourse(data.lastCourseId) || data.courses[0] || null;
  }

  // Returns unique question IDs that were wrong or unanswered in the user's most recent attempt on each question
  function getFailedQuestionIds() {
    const latestByQuestion = {};
    // history is newest-first
    for (const h of data.history) {
      for (const ans of h.answers || []) {
        if (!(ans.questionId in latestByQuestion)) {
          latestByQuestion[ans.questionId] = ans.status;
        }
      }
    }
    return Object.keys(latestByQuestion).filter((qId) => {
      const status = latestByQuestion[qId];
      return (status === 'wrong' || status === 'unanswered') && Boolean(getQuestion(qId));
    });
  }

  function getStats() {
    const todayKey = dateKey(new Date().toISOString());
    let answeredToday = 0;
    let totalCorrect = 0;
    let totalAnswered = 0;

    for (const h of data.history) {
      const day = dateKey(h.createdAt);
      const answeredCount = (h.correct || 0) + (h.wrong || 0);
      if (day === todayKey) {
        answeredToday += answeredCount;
      }
      totalCorrect += h.correct || 0;
      totalAnswered += answeredCount;
    }

    const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

    return {
      answeredToday,
      accuracy,
      totalCorrect,
      totalAnswered,
      totalQuestions: data.questions.length,
      failedCount: getFailedQuestionIds().length
    };
  }

  // High-entropy random float [0, 1) using crypto.getRandomValues when available
  function secureRandom() {
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      return buf[0] / 4294967296;
    }
    return Math.random();
  }

  // Pure Fisher-Yates shuffle (uniformly mixes start, middle, and end)
  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(secureRandom() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  return {
    THEMES,
    FOLDER_COLORS,
    ui,
    applyTheme,
    getTheme,
    getCourses,
    getCourse,
    getTopics,
    getTopic,
    getPdfs,
    getPdf,
    getQuestions,
    getQuestion,
    getHistory,
    addCourse,
    updateCourse,
    deleteCourse,
    addTopic,
    updateTopic,
    deleteTopic,
    addExtractedPdf,
    deletePdf,
    recordAttempt,
    clearHistory,
    getSavedSession,
    saveQuizSession,
    clearSavedSession,
    getLastCourse,
    getFailedQuestionIds,
    getStats,
    shuffle,
    uid
  };
})();

