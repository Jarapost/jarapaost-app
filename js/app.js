/* App router, chrome controller, and PWA bootstrap */
window.App = (function () {
  const header = document.getElementById('app-header');
  const main = document.getElementById('app-main');
  const nav = document.getElementById('bottom-nav');
  const themeBtn = document.getElementById('btn-theme-picker');
  const fabUpload = document.getElementById('fab-upload-pdf');
  const headerStats = document.getElementById('header-stats');
  const pillToday = document.getElementById('stat-pill-today');
  const pillAccuracy = document.getElementById('stat-pill-accuracy');
  const statPopover = document.getElementById('stat-popover');
  let activePopoverKey = null;
  let loadingTimer = null;

  function clearLoadingTimer() {
    if (loadingTimer) {
      clearTimeout(loadingTimer);
      loadingTimer = null;
    }
  }

  function closeStatPopover() {
    activePopoverKey = null;
    if (statPopover) statPopover.hidden = true;
    if (pillToday) pillToday.setAttribute('aria-expanded', 'false');
    if (pillAccuracy) pillAccuracy.setAttribute('aria-expanded', 'false');
  }

  function updateHeaderStats() {
    if (!pillToday || !pillAccuracy) return;
    const stats = window.AppState.getStats();
    const icon = window.AppIcons.get;

    // Dynamic color classes for "Respondidas hoy"
    let todayTone = 'is-neutral';
    if (stats.answeredToday >= 25) todayTone = 'is-high';
    else if (stats.answeredToday >= 10) todayTone = 'is-good';
    else if (stats.answeredToday >= 1) todayTone = 'is-mid';

    // Dynamic color classes for "Porcentaje de acierto"
    let accTone = 'is-neutral';
    if (stats.totalAnswered > 0) {
      if (stats.accuracy >= 75) accTone = 'is-high';
      else if (stats.accuracy >= 50) accTone = 'is-mid';
      else accTone = 'is-low';
    }

    pillToday.className = `header-stat-pill ${todayTone}`;
    pillToday.innerHTML = `${icon('zap')}<span>${stats.answeredToday}</span>`;

    pillAccuracy.className = `header-stat-pill ${accTone}`;
    pillAccuracy.innerHTML = `${icon('target')}<span>${stats.accuracy}%</span>`;
  }

  function toggleStatPopover(key) {
    if (!statPopover) return;
    if (activePopoverKey === key) {
      closeStatPopover();
      return;
    }
    const stats = window.AppState.getStats();
    activePopoverKey = key;

    if (key === 'today') {
      pillToday.setAttribute('aria-expanded', 'true');
      pillAccuracy.setAttribute('aria-expanded', 'false');
      statPopover.innerHTML = `
        <strong>Respondidas hoy</strong>
        <span>${stats.answeredToday > 0 ? `Has resuelto ${stats.answeredToday} ${stats.answeredToday === 1 ? 'pregunta' : 'preguntas'} hoy.` : 'Aún no respondes preguntas hoy.'}</span>
      `;
    } else {
      pillAccuracy.setAttribute('aria-expanded', 'true');
      pillToday.setAttribute('aria-expanded', 'false');
      statPopover.innerHTML = `
        <strong>Porcentaje de acierto</strong>
        <span>${stats.totalAnswered > 0 ? `${stats.totalCorrect} de ${stats.totalAnswered} respuestas correctas en total.` : 'Responde una pregunta para calcular tu acierto.'}</span>
      `;
    }

    statPopover.hidden = false;
  }

  function updateNavIcons() {
    nav.querySelectorAll('[data-icon]').forEach((slot) => {
      slot.innerHTML = window.AppIcons.get(slot.getAttribute('data-icon'));
    });
    themeBtn.innerHTML = window.AppIcons.get('palette');
    if (fabUpload) {
      fabUpload.innerHTML = `${window.AppIcons.get('plus')}<span>Subir PDF</span>`;
    }
  }

  function syncChrome(screen) {
    const isQuiz = screen === 'quiz' || screen === 'loading';
    const showNav = screen === 'home' || screen === 'courses' || screen === 'history';
    const showTopControls = showNav; // Only on Inicio, Cursos, and Historial

    closeStatPopover();
    header.style.display = isQuiz ? 'none' : 'flex';
    themeBtn.hidden = !showTopControls;
    if (headerStats) headerStats.hidden = !showTopControls;
    if (showTopControls) updateHeaderStats();
    nav.classList.toggle('is-hidden', !showNav);
    if (fabUpload) {
      fabUpload.hidden = screen !== 'courses';
    }
    main.classList.toggle('quiz-active', isQuiz);

    nav.querySelectorAll('.nav-tab').forEach((tab) => {
      const active = tab.getAttribute('data-tab') === window.AppState.ui.activeTab;
      tab.classList.toggle('is-active', active);
      if (active) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    });

    main.scrollTop = 0;
  }

  function showScreen(screen) {
    if (screen !== 'loading') clearLoadingTimer();
    window.AppState.ui.screen = screen;
    syncChrome(screen);

    switch (screen) {
      case 'home':
        window.AppViewsHome.renderHome(main);
        break;
      case 'courses':
        window.AppViewsCourses.renderCourses(main);
        break;
      case 'history':
        window.AppViewsHome.renderHistory(main);
        break;
      case 'config':
        window.AppViewsQuiz.renderConfigurator(main);
        break;
      case 'loading':
        window.AppViewsQuiz.renderLoading(main);
        break;
      case 'quiz':
        window.AppViewsQuiz.renderQuiz(main);
        break;
      case 'results':
        window.AppViewsQuiz.renderResults(main);
        break;
      case 'correction':
        window.AppViewsQuiz.renderCorrection(main);
        break;
      default:
        window.AppViewsHome.renderHome(main);
        break;
    }
  }

  function navigateTab(tab) {
    window.AppState.ui.activeTab = tab;
    showScreen(tab);
  }

  function openConfigurator({ courseId, topicId, pdfId } = {}) {
    const cfg = window.AppState.ui.config;
    let initialPdfs = [];

    if (pdfId) {
      initialPdfs = [pdfId];
    } else if (topicId) {
      initialPdfs = window.AppState.getPdfs({ topicId }).map((p) => p.id);
    } else if (courseId) {
      initialPdfs = window.AppState.getPdfs({ courseId }).map((p) => p.id);
    } else {
      // Start empty so the user can independently choose specific topics, PDFs, or courses
      initialPdfs = [];
    }

    cfg.selectedPdfIds = initialPdfs;
    const avail = window.AppState.getQuestions({ pdfIds: initialPdfs }).length;
    cfg.amount = Math.min(5, avail);
    cfg.expandedCourseIds = {};
    window.AppState.getCourses().forEach((c) => {
      // All course folders start collapsed by default for a clean screen
      cfg.expandedCourseIds[c.id] = false;
    });

    showScreen('config');
  }

  function startQuizWithQuestions(questions, title) {
    if (!questions || questions.length === 0) {
      window.AppUI.toast('No hay preguntas disponibles en tu selección.');
      return;
    }
    const shuffled = window.AppState.shuffle(questions);
    window.AppState.clearSavedSession();
    window.AppState.ui.quiz = {
      title: title || 'Práctica',
      questions: shuffled,
      index: 0,
      selectedOption: null,
      phase: 'answering',
      answers: new Array(shuffled.length).fill(null)
    };
    showScreen('loading');
    loadingTimer = setTimeout(() => {
      loadingTimer = null;
      if (window.AppState.ui.screen === 'loading') {
        const slot = document.getElementById('loading-action-slot');
        if (slot) {
          slot.innerHTML = `
            <button type="button" class="btn btn-primary btn-lg btn-block loading-start-btn" id="btn-loading-begin">
              ${window.AppIcons.get('play')}
              <span>Comenzar</span>
            </button>
          `;
          const beginBtn = slot.querySelector('#btn-loading-begin');
          if (beginBtn) {
            beginBtn.addEventListener('click', () => {
              if (window.AppState.ui.quiz) {
                showScreen('quiz');
              }
            });
          }
        }
      }
    }, 2000);
  }

  function resumeSavedSession() {
    const saved = window.AppState.getSavedSession();
    if (!saved) {
      window.AppUI.toast('No hay una práctica guardada para continuar.');
      return;
    }

    const questions = saved.resolvedQuestions;
    const answersById = {};
    if (Array.isArray(saved.answers)) {
      saved.answers.forEach((a) => {
        if (a && a.questionId) answersById[a.questionId] = a;
      });
    }
    const alignedAnswers = questions.map((q) => answersById[q.id] || null);
    const safeIndex = Math.max(0, Math.min(saved.index || 0, questions.length - 1));
    const currentAns = alignedAnswers[safeIndex];

    window.AppState.ui.quiz = {
      title: saved.title || 'Práctica',
      questions,
      index: safeIndex,
      selectedOption: currentAns ? currentAns.selectedIndex : (saved.selectedOption !== undefined ? saved.selectedOption : null),
      phase: currentAns ? 'feedback' : 'answering',
      answers: alignedAnswers
    };
    showScreen('quiz');
  }

  function openCorrection(historyEntry, returnTo) {
    window.AppState.ui.correctionSource = historyEntry;
    window.AppState.ui.correctionFilter = (historyEntry.wrong + historyEntry.unanswered) > 0 ? 'pending' : 'all';
    window.AppState.ui.correctionReturnTo = returnTo || 'results';
    showScreen('correction');
  }

  function init() {
    // Apply saved theme immediately
    window.AppState.applyTheme(window.AppState.getTheme().id);
    updateNavIcons();

    // Header border on scroll
    main.addEventListener('scroll', () => {
      header.classList.toggle('has-border', main.scrollTop > 8);
    });

    // Theme picker button
    themeBtn.addEventListener('click', () => {
      closeStatPopover();
      window.AppUI.openThemePicker();
    });

    // Top Duolingo-style indicator popovers
    if (pillToday) {
      pillToday.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleStatPopover('today');
      });
    }
    if (pillAccuracy) {
      pillAccuracy.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleStatPopover('accuracy');
      });
    }
    document.addEventListener('click', (e) => {
      if (!activePopoverKey) return;
      if (statPopover && statPopover.contains(e.target)) return;
      closeStatPopover();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && activePopoverKey) closeStatPopover();
    });

    // Floating upload PDF button (shown only on Courses)
    if (fabUpload) {
      fabUpload.addEventListener('click', () => {
        window.AppViewsCourses.openUploadPdfModal(null, null, () => {
          if (window.AppState.ui.screen === 'courses') {
            window.AppViewsCourses.renderCourses(main);
          }
        });
      });
    }

    // Bottom navigation clicks
    nav.querySelectorAll('.nav-tab').forEach((tab) => {
      tab.addEventListener('click', () => navigateTab(tab.getAttribute('data-tab')));
    });

    // Register Service Worker only on http(s) so file:// opening causes zero errors
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {
          /* Ignore SW registration errors on restricted hosts */
        });
      });
    }

    // Boot directly on Home
    navigateTab('home');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return {
    navigateTab,
    showScreen,
    openConfigurator,
    startQuizWithQuestions,
    resumeSavedSession,
    openCorrection,
    refreshHeaderStats: updateHeaderStats
  };
})();
