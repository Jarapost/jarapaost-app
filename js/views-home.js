/* Home & History views */
window.AppViewsHome = (function () {
  function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return { title: '¡Buenos días!', sub: 'Un simulacro corto ahora te pone un paso adelante.' };
    if (hour < 19) return { title: '¡Buenas tardes!', sub: 'Sigue firme con tu meta de ingreso. Tú puedes.' };
    return { title: '¡Buenas noches!', sub: 'Repasa tus temas clave antes de descansar.' };
  }

  function renderHome(container) {
    const stats = window.AppState.getStats();
    const lastCourse = window.AppState.getLastCourse();
    const savedSession = window.AppState.getSavedSession();
    const courses = window.AppState.getCourses();
    const greet = getGreeting();
    const { esc, getContrastText } = window.AppUI;
    const icon = window.AppIcons.get;
    const quickCount = Math.min(30, stats.totalQuestions);

    const courseRowsHtml = courses.length > 0
      ? courses.map((c) => {
          const qCount = window.AppState.getQuestions({ courseId: c.id }).length;
          const tCount = window.AppState.getTopics(c.id).length;
          const initial = (c.name || '?').trim().charAt(0).toUpperCase();
          return `
            <button type="button" class="home-course-row" data-quick-course="${esc(c.id)}">
              <span class="course-dot-lg" style="background:${esc(c.color)}; color:${getContrastText(c.color)}">${esc(initial)}</span>
              <span class="home-course-info">
                <span class="home-course-name" style="display:block">${esc(c.name)}</span>
                <span class="home-course-meta">${tCount} ${tCount === 1 ? 'tema' : 'temas'} · ${qCount} preguntas</span>
              </span>
              <span class="row-chevron">${icon('chevronRight')}</span>
            </button>
          `;
        }).join('')
      : `<div class="empty-inline">Aún no tienes cursos. Ve a "Cursos" para crear tu primera carpeta.</div>`;

    container.innerHTML = `
      <div class="view-enter">
        <section class="greeting-block">
          <h1 class="greeting-title">${greet.title}</h1>
          <p class="greeting-sub">${greet.sub}</p>
        </section>

        <!-- Primary & Secondary Practice CTAs -->
        <div class="cta-hero">
          <button type="button" class="btn btn-primary btn-lg btn-block" id="btn-start-practice" ${stats.totalQuestions === 0 ? 'disabled' : ''}>
            ${icon('play')}
            <span>Empezar Práctica</span>
            <span class="cta-sub-pill">${stats.totalQuestions} disp.</span>
          </button>

          ${savedSession ? `
            <button type="button" class="btn btn-continue-session btn-block" id="btn-resume-session">
              ${icon('repeat')}
              <span>Continuar práctica</span>
              <span class="cta-sub-pill">${savedSession.answeredCount}/${savedSession.resolvedQuestions.length}</span>
            </button>
          ` : ''}

          <button type="button" class="btn btn-quick-soft btn-block" id="btn-quick-random" ${stats.totalQuestions === 0 ? 'disabled' : ''}>
            ${icon('zap')}
            <span>Práctica rápida</span>
            <span class="cta-sub-pill">${quickCount} al azar</span>
          </button>
        </div>

        <!-- Quick Actions -->
        <section class="quick-actions" aria-label="Accesos rápidos">
          <button type="button" class="quick-card" id="btn-continue-course" ${!lastCourse ? 'disabled' : ''}>
            <div class="quick-card-top">
              <span class="quick-badge-icon" style="background:${lastCourse ? esc(lastCourse.color) + '26' : 'var(--surface-muted)'}; color:${lastCourse ? esc(lastCourse.color) : 'var(--text-muted)'}">
                ${icon('repeat')}
              </span>
              ${lastCourse ? `<span class="count-pill is-neutral">Último</span>` : ''}
            </div>
            <div>
              <div class="quick-title">Continuar último curso</div>
              <div class="quick-sub">${lastCourse ? esc(lastCourse.name) : 'Sin cursos todavía'}</div>
            </div>
          </button>

          <button type="button" class="quick-card" id="btn-review-failed" ${stats.failedCount === 0 ? 'disabled' : ''}>
            <div class="quick-card-top">
              <span class="quick-badge-icon" style="background:var(--wrong-bg); color:var(--wrong-text)">
                ${icon('rotate')}
              </span>
              <span class="count-pill ${stats.failedCount === 0 ? 'is-neutral' : ''}">${stats.failedCount}</span>
            </div>
            <div>
              <div class="quick-title">Repasar falladas</div>
              <div class="quick-sub">${stats.failedCount > 0 ? 'Corrige tus pendientes' : '¡Todo al día!'}</div>
            </div>
          </button>
        </section>

        <!-- Courses quick jump -->
        <div class="section-heading">
          <h2>Tus cursos listos</h2>
          <button type="button" class="link-btn" id="btn-home-go-courses">Ver biblioteca</button>
        </div>
        <section class="home-course-list">${courseRowsHtml}</section>
      </div>
    `;

    const startBtn = container.querySelector('#btn-start-practice');
    if (startBtn) {
      startBtn.addEventListener('click', () => window.App.openConfigurator());
    }

    const resumeBtn = container.querySelector('#btn-resume-session');
    if (resumeBtn) {
      resumeBtn.addEventListener('click', () => window.App.resumeSavedSession());
    }

    const quickBtn = container.querySelector('#btn-quick-random');
    if (quickBtn) {
      quickBtn.addEventListener('click', () => {
        const allQs = window.AppState.getQuestions();
        if (allQs.length === 0) return;
        const picked = window.AppState.shuffle(allQs).slice(0, Math.min(30, allQs.length));
        window.App.startQuizWithQuestions(picked, `Práctica rápida (${picked.length})`);
      });
    }

    const contBtn = container.querySelector('#btn-continue-course');
    if (contBtn && lastCourse) {
      contBtn.addEventListener('click', () => {
        window.App.openConfigurator({ courseId: lastCourse.id });
      });
    }

    const reviewBtn = container.querySelector('#btn-review-failed');
    if (reviewBtn) {
      reviewBtn.addEventListener('click', () => {
        const failedIds = window.AppState.getFailedQuestionIds();
        if (failedIds.length === 0) {
          window.AppUI.toast('No tienes preguntas falladas pendientes.');
          return;
        }
        window.App.startQuizWithQuestions(
          failedIds.map((id) => window.AppState.getQuestion(id)).filter(Boolean),
          'Repaso de falladas'
        );
      });
    }

    const goCourses = container.querySelector('#btn-home-go-courses');
    if (goCourses) {
      goCourses.addEventListener('click', () => window.App.navigateTab('courses'));
    }

    container.querySelectorAll('[data-quick-course]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.App.openConfigurator({ courseId: btn.getAttribute('data-quick-course') });
      });
    });
  }

  function renderHistory(container) {
    const history = window.AppState.getHistory();
    const { esc, formatDateShort } = window.AppUI;
    const icon = window.AppIcons.get;

    let bodyHtml = '';
    if (history.length === 0) {
      bodyHtml = `
        <div class="empty-state">
          <div class="empty-state-icon">${icon('history')}</div>
          <h3>Sin simulacros aún</h3>
          <p>Cuando completes una práctica, tus resultados y correcciones quedarán guardados aquí en tu dispositivo.</p>
          <button type="button" class="btn btn-primary" id="btn-hist-start">${icon('play')} Empezar Práctica</button>
        </div>
      `;
    } else {
      bodyHtml = history.map((h) => {
        const pct = h.total > 0 ? Math.round((h.correct / h.total) * 100) : 0;
        const tone = pct >= 75 ? 'is-high' : pct >= 45 ? 'is-mid' : 'is-low';
        return `
          <button type="button" class="history-card" data-history-id="${esc(h.id)}">
            <span class="history-pct-badge ${tone}">${pct}%</span>
            <span class="history-body">
              <span class="history-title" style="display:block">${esc(h.title || 'Práctica mixta')}</span>
              <span class="history-date" style="display:block">${formatDateShort(h.createdAt)} · ${h.total} preg.</span>
              <span class="history-chips">
                <span class="mini-chip is-correct">${h.correct} bien</span>
                <span class="mini-chip is-wrong">${h.wrong} mal</span>
                <span class="mini-chip is-unanswered">${h.unanswered} omit.</span>
              </span>
            </span>
            <span class="row-chevron">${icon('chevronRight')}</span>
          </button>
        `;
      }).join('');
    }

    container.innerHTML = `
      <div class="view-enter">
        <div class="page-header-row">
          <div>
            <h1 class="page-title">Historial</h1>
            <p class="page-subtitle">Toca cualquier intento para ver su corrección.</p>
          </div>
          ${history.length > 0 ? `<button type="button" class="btn btn-danger-soft btn-sm" id="btn-clear-history">${icon('trash')} Limpiar</button>` : ''}
        </div>
        ${bodyHtml}
      </div>
    `;

    const startBtn = container.querySelector('#btn-hist-start');
    if (startBtn) startBtn.addEventListener('click', () => window.App.openConfigurator());

    const clearBtn = container.querySelector('#btn-clear-history');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        window.AppUI.openConfirm({
          title: '¿Limpiar historial?',
          message: 'Se borrarán todos tus intentos guardados y las estadísticas volverán a cero.',
          confirmLabel: 'Sí, limpiar',
          danger: true,
          onConfirm: () => {
            window.AppState.clearHistory();
            if (window.App.refreshHeaderStats) window.App.refreshHeaderStats();
            window.AppUI.toast('Historial eliminado');
            renderHistory(container);
          }
        });
      });
    }

    container.querySelectorAll('[data-history-id]').forEach((card) => {
      card.addEventListener('click', () => {
        const entry = history.find((item) => item.id === card.getAttribute('data-history-id'));
        if (entry) window.App.openCorrection(entry, 'history');
      });
    });
  }

  return { renderHome, renderHistory };
})();

