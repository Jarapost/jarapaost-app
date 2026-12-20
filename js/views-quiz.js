/* Practice Configurator, Duolingo-style Quiz, Results & Correction Views */
window.AppViewsQuiz = (function () {
  const LETTERS = ['A', 'B', 'C', 'D', 'E'];

  function renderRomanStem(question, esc) {
    const hasStatements = Array.isArray(question.statements) && question.statements.length > 0;
    const statementsHtml = hasStatements
      ? `<div class="roman-list">
          ${question.statements.map((s) => `
            <div class="roman-item">
              <span class="roman-numeral">${esc(s.numeral)}</span>
              <span>${esc(s.text)}</span>
            </div>
          `).join('')}
        </div>`
      : '';
    const tailHtml = question.questionTail
      ? `<p class="quiz-question-tail">${esc(question.questionTail)}</p>`
      : '';
    return `<p class="quiz-stem">${esc(question.stem)}</p>${statementsHtml}${tailHtml}`;
  }

  const MOTIVATIONAL_QUOTES = [
    { text: 'La disciplina tarde o temprano vencerá a la inteligencia.', author: 'Yokoi Kenji' },
    { text: 'No se trata de si te derriban, se trata de si te levantas.', author: 'Vince Lombardi' },
    { text: 'El éxito es la suma de pequeños esfuerzos repetidos día tras día.', author: 'Robert Collier' },
    { text: 'Cree que puedes y ya estarás a mitad de camino.', author: 'Theodore Roosevelt' },
    { text: 'Todo parece imposible hasta que se hace.', author: 'Nelson Mandela' },
    { text: 'La constancia es la virtud por la cual todas las demás dan fruto.', author: 'Arturo Graf' },
    { text: 'Genio es 1% inspiración y 99% transpiración.', author: 'Thomas Edison' },
    { text: 'No tengas miedo de fallar; ten miedo de no intentarlo.', author: 'Michael Jordan' },
    { text: 'La educación es el arma más poderosa para cambiar el mundo.', author: 'Nelson Mandela' },
    { text: 'Quien pregunta es un tonto por cinco minutos; quien no pregunta sigue siendo tonto toda la vida.', author: 'Proverbio chino' },
    { text: 'La mente que se abre a una nueva idea jamás vuelve a su tamaño original.', author: 'Albert Einstein' },
    { text: 'Da siempre lo mejor de ti; lo que plantes ahora, lo cosecharás después.', author: 'Og Mandino' }
  ];

  function renderLoading(container) {
    const quote = MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];
    const { esc } = window.AppUI;
    const icon = window.AppIcons.get;

    container.innerHTML = `
      <div class="quiz-loading-screen view-enter" role="status" aria-live="polite">
        <div class="loading-badge">${icon('sparkles')}</div>
        <div class="loading-eyebrow">Preparando tu simulacro</div>
        <div class="loading-quote-card">
          <p class="loading-quote-text">“${esc(quote.text)}”</p>
          <p class="loading-quote-author">— ${esc(quote.author)}</p>
        </div>
        <div class="loading-bar-track" aria-hidden="true">
          <div class="loading-bar-fill"></div>
        </div>
        <div class="loading-action-slot" id="loading-action-slot">
          <span class="loading-status-text">Cargando preguntas...</span>
        </div>
      </div>
    `;
  }

  // ================= 1. CONFIGURATOR =================
  function renderConfigurator(container) {
    const cfg = window.AppState.ui.config;
    const courses = window.AppState.getCourses();
    const { esc } = window.AppUI;
    const icon = window.AppIcons.get;

    // Filter out deleted PDFs
    cfg.selectedPdfIds = cfg.selectedPdfIds.filter((id) => Boolean(window.AppState.getPdf(id)));

    const selectedSet = new Set(cfg.selectedPdfIds);
    const available = window.AppState.getQuestions({ pdfIds: cfg.selectedPdfIds }).length;

    // Auto-clamp amount to available (avoid repeating)
    if (cfg.amount > available) cfg.amount = available;
    const isCapped = available > 0 && cfg.amount === available;

    const allPdfIds = window.AppState.getPdfs().map((p) => p.id);

    function checkState(pdfIds) {
      if (pdfIds.length === 0) return 'none';
      const chosen = pdfIds.filter((id) => selectedSet.has(id)).length;
      if (chosen === 0) return 'none';
      if (chosen === pdfIds.length) return 'all';
      return 'partial';
    }

    function checkBox(state) {
      if (state === 'all') return `<span class="custom-check is-checked">${icon('check')}</span>`;
      if (state === 'partial') return `<span class="custom-check is-partial">${icon('minus')}</span>`;
      return `<span class="custom-check"></span>`;
    }

    const treeHtml = courses.length === 0
      ? `<div class="empty-state"><div class="empty-state-icon">${icon('courses')}</div><h3>Sin cursos disponibles</h3><p>Primero agrega un curso y sube un archivo PDF en la pestaña Cursos.</p><button type="button" class="btn btn-primary" id="cfg-go-courses">Ir a Cursos</button></div>`
      : courses.map((course) => {
          const coursePdfs = window.AppState.getPdfs({ courseId: course.id });
          const coursePdfIds = coursePdfs.map((p) => p.id);
          const courseChosenCount = coursePdfIds.filter((id) => selectedSet.has(id)).length;
          const cState = checkState(coursePdfIds);
          const cQs = window.AppState.getQuestions({ courseId: course.id }).length;
          const isOpen = Boolean(cfg.expandedCourseIds[course.id]); // collapsed by default in configurator
          const topics = window.AppState.getTopics(course.id);
          const loosePdfs = window.AppState.getPdfs({ courseId: course.id, topicId: null });
          const cCountLabel = cState === 'partial'
            ? `${courseChosenCount}/${coursePdfIds.length} arch. · ${cQs} preg.`
            : `${cQs} preg.`;

          const topicsHtml = isOpen
            ? topics.map((topic) => {
                const tPdfs = window.AppState.getPdfs({ topicId: topic.id });
                const tPdfIds = tPdfs.map((p) => p.id);
                const tState = checkState(tPdfIds);
                const tQs = window.AppState.getQuestions({ topicId: topic.id }).length;
                const pdfRows = tPdfs.map((pdf) => {
                  const pQs = window.AppState.getQuestions({ pdfId: pdf.id }).length;
                  const pState = selectedSet.has(pdf.id) ? 'all' : 'none';
                  return `
                    <div class="tree-row is-pdf">
                      <button type="button" class="check-toggle" data-toggle-pdf="${esc(pdf.id)}">
                        ${checkBox(pState)}
                        <span class="tree-label-wrap">
                          <span class="tree-label">${esc(pdf.name)}</span>
                        </span>
                        <span class="tree-count">${pQs} preg.</span>
                      </button>
                    </div>
                  `;
                }).join('');

                return `
                  <div class="tree-row is-topic">
                    <button type="button" class="check-toggle" data-toggle-topic="${esc(topic.id)}">
                      ${checkBox(tState)}
                      <span class="topic-dot" style="background:${esc(topic.color)}"></span>
                      <span class="tree-label-wrap">
                        <span class="tree-label">${esc(topic.name)}</span>
                      </span>
                      <span class="tree-count">${tQs} preg.</span>
                    </button>
                  </div>
                  ${pdfRows}
                `;
              }).join('') +
              loosePdfs.map((pdf) => {
                const pQs = window.AppState.getQuestions({ pdfId: pdf.id }).length;
                const pState = selectedSet.has(pdf.id) ? 'all' : 'none';
                return `
                  <div class="tree-row is-topic">
                    <button type="button" class="check-toggle" data-toggle-pdf="${esc(pdf.id)}">
                      ${checkBox(pState)}
                      <span class="tree-label-wrap">
                        <span class="tree-label">${esc(pdf.name)}</span>
                      </span>
                      <span class="tree-count">${pQs} preg.</span>
                    </button>
                  </div>
                `;
              }).join('')
            : '';

          return `
            <div class="tree-course">
              <div class="tree-row">
                <button type="button" class="check-toggle" data-toggle-course-sel="${esc(course.id)}">
                  ${checkBox(cState)}
                  <span class="topic-dot" style="background:${esc(course.color)}; border-radius:50%; width:14px; height:14px"></span>
                  <span class="tree-label-wrap">
                    <span class="tree-label">${esc(course.name)}</span>
                  </span>
                  <span class="tree-count">${cCountLabel}</span>
                </button>
                <button type="button" class="mini-icon-btn" data-expand-cfg-course="${esc(course.id)}" aria-label="Mostrar temas">
                  ${icon(isOpen ? 'chevronDown' : 'chevronRight')}
                </button>
              </div>
              ${topicsHtml}
            </div>
          `;
        }).join('');

    container.innerHTML = `
      <div class="view-enter">
        <div class="config-sticky-header">
          <button type="button" class="icon-btn" id="cfg-back" aria-label="Volver">${icon('arrowLeft')}</button>
          <div class="config-title-block">
            <h1>Configurar Práctica</h1>
            <p>Elige cursos, temas o PDFs y cuántas preguntas harás.</p>
          </div>
        </div>

        <div class="selector-toolbar">
          <span class="section-meta">${cfg.selectedPdfIds.length} ${cfg.selectedPdfIds.length === 1 ? 'archivo elegido' : 'archivos elegidos'}</span>
          <div class="selector-pills">
            <button type="button" class="btn btn-surface btn-sm" id="cfg-select-all">Todo</button>
            <button type="button" class="btn btn-surface btn-sm" id="cfg-select-none">Ninguno</button>
          </div>
        </div>

        ${treeHtml}

        <!-- Quantity Picker -->
        <section class="card amount-card" aria-label="Cantidad de preguntas">
          <div class="amount-display-row">
            <div class="amount-big">
              <strong id="cfg-amount-val">${cfg.amount}</strong>
              <span>${cfg.amount === 1 ? 'pregunta' : 'preguntas'}</span>
            </div>
            <span class="available-badge">${available} disponibles</span>
          </div>

          <div class="quick-qty-grid">
            <button type="button" class="qty-btn" data-add-qty="5" ${available === 0 ? 'disabled' : ''}>+5</button>
            <button type="button" class="qty-btn" data-add-qty="10" ${available === 0 ? 'disabled' : ''}>+10</button>
            <button type="button" class="qty-btn" data-add-qty="20" ${available === 0 ? 'disabled' : ''}>+20</button>
            <button type="button" class="qty-btn qty-btn-hash" id="btn-specific-qty" aria-label="Cantidad específica" title="Cantidad específica" ${available === 0 ? 'disabled' : ''}>#</button>
          </div>

          <div class="amount-helper-row ${isCapped ? 'is-capped' : ''}">
            <span id="cfg-limit-note">
              ${available === 0
                ? 'Selecciona al menos un curso o archivo con preguntas.'
                : isCapped
                  ? `Máximo disponible alcanzado (${available})`
                  : 'Los botones +5, +10 y +20 suman sin repetir.'}
            </span>
            <div style="display:flex; gap:6px">
              <button type="button" class="link-btn" id="cfg-reset-qty" ${cfg.amount === 0 ? 'disabled' : ''}>0</button>
              <button type="button" class="link-btn" id="cfg-max-qty" ${available === 0 || isCapped ? 'disabled' : ''}>Máx</button>
            </div>
          </div>
        </section>

        <div class="mt-12">
          <button type="button" class="btn btn-primary btn-lg btn-block" id="cfg-start-quiz" ${available === 0 || cfg.amount === 0 ? 'disabled' : ''}>
            ${icon('play')}
            <span>¡Comenzar! (${cfg.amount} ${cfg.amount === 1 ? 'pregunta' : 'preguntas'})</span>
          </button>
        </div>
      </div>
    `;

    const rerender = () => renderConfigurator(container);

    container.querySelector('#cfg-back').addEventListener('click', () => {
      window.App.navigateTab(window.AppState.ui.activeTab || 'home');
    });

    const goCourses = container.querySelector('#cfg-go-courses');
    if (goCourses) goCourses.addEventListener('click', () => window.App.navigateTab('courses'));

    container.querySelector('#cfg-select-all').addEventListener('click', () => {
      cfg.selectedPdfIds = allPdfIds.slice();
      if (cfg.amount === 0) cfg.amount = Math.min(10, window.AppState.getQuestions({ pdfIds: cfg.selectedPdfIds }).length);
      rerender();
    });

    container.querySelector('#cfg-select-none').addEventListener('click', () => {
      cfg.selectedPdfIds = [];
      cfg.amount = 0;
      rerender();
    });

    function setToggleIds(ids) {
      if (ids.length === 0) return;
      const currentSet = new Set(cfg.selectedPdfIds);
      const allSelected = ids.every((id) => currentSet.has(id));
      if (allSelected) {
        cfg.selectedPdfIds = cfg.selectedPdfIds.filter((id) => !ids.includes(id));
      } else {
        ids.forEach((id) => {
          if (!currentSet.has(id)) {
            cfg.selectedPdfIds.push(id);
            currentSet.add(id);
          }
        });
      }
      const nextAvail = window.AppState.getQuestions({ pdfIds: cfg.selectedPdfIds }).length;
      if (cfg.amount === 0 && nextAvail > 0) cfg.amount = Math.min(5, nextAvail);
      if (cfg.amount > nextAvail) cfg.amount = nextAvail;
      rerender();
    }

    container.querySelectorAll('[data-toggle-course-sel]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const ids = window.AppState.getPdfs({ courseId: btn.getAttribute('data-toggle-course-sel') }).map((p) => p.id);
        setToggleIds(ids);
      });
    });

    container.querySelectorAll('[data-toggle-topic]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const topicId = btn.getAttribute('data-toggle-topic');
        const ids = window.AppState.getPdfs({ topicId }).map((p) => p.id);
        setToggleIds(ids);
      });
    });

    container.querySelectorAll('[data-toggle-pdf]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        setToggleIds([btn.getAttribute('data-toggle-pdf')]);
      });
    });

    container.querySelectorAll('[data-expand-cfg-course]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-expand-cfg-course');
        cfg.expandedCourseIds[id] = !cfg.expandedCourseIds[id];
        rerender();
      });
    });

    // Additive +5 / +10 / +20 buttons with automatic cap
    container.querySelectorAll('[data-add-qty]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inc = parseInt(btn.getAttribute('data-add-qty'), 10);
        const next = Math.min(available, cfg.amount + inc);
        if (next === available && cfg.amount + inc > available) {
          window.AppUI.toast(`Límite máximo: ${available} preguntas disponibles`, 1800);
        }
        cfg.amount = next;
        rerender();
      });
    });

    container.querySelector('#cfg-reset-qty').addEventListener('click', () => {
      cfg.amount = 0;
      rerender();
    });

    container.querySelector('#cfg-max-qty').addEventListener('click', () => {
      cfg.amount = available;
      rerender();
    });

    // "ESPECÍFICO" numeric-only modal input
    container.querySelector('#btn-specific-qty').addEventListener('click', () => {
      window.AppUI.openSheet({
        title: 'Cantidad específica',
        center: true,
        bodyHtml: `
          <form id="specific-qty-form">
            <p class="confirm-copy" style="margin-bottom:12px">Escribe cuántas preguntas quieres resolver (máximo <strong>${available}</strong> sin repetir).</p>
            <div class="form-field">
              <label class="sr-only" for="specific-qty-input">Número de preguntas</label>
              <input
                type="text"
                inputmode="numeric"
                pattern="[0-9]*"
                autocomplete="off"
                class="form-input form-input-numeric"
                id="specific-qty-input"
                placeholder="1 - ${available}"
                value="${cfg.amount > 0 ? cfg.amount : ''}"
                maxlength="4"
                required
              />
            </div>
            <div class="sheet-actions">
              <button type="button" class="btn btn-surface" data-close-sheet>Cancelar</button>
              <button type="submit" class="btn btn-primary">Aplicar</button>
            </div>
          </form>
        `,
        onMount: (panel) => {
          const input = panel.querySelector('#specific-qty-input');
          setTimeout(() => {
            input.focus();
            input.select();
          }, 50);

          // Enforce digits only (even on desktop keyboards or paste)
          input.addEventListener('input', () => {
            const digitsOnly = input.value.replace(/\D/g, '');
            if (input.value !== digitsOnly) {
              input.value = digitsOnly;
            }
          });

          panel.querySelector('#specific-qty-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const raw = parseInt(input.value.replace(/\D/g, ''), 10);
            if (!raw || raw <= 0) {
              window.AppUI.toast('Ingresa un número mayor a 0');
              return;
            }
            if (raw > available) {
              cfg.amount = available;
              window.AppUI.toast(`Ajustado al máximo disponible: ${available}`);
            } else {
              cfg.amount = raw;
            }
            window.AppUI.closeSheet();
            rerender();
          });
        }
      });
    });

    // Launch Practice (shuffled!)
    container.querySelector('#cfg-start-quiz').addEventListener('click', () => {
      const pool = window.AppState.getQuestions({ pdfIds: cfg.selectedPdfIds });
      if (pool.length === 0 || cfg.amount === 0) return;
      const picked = window.AppState.shuffle(pool).slice(0, Math.min(cfg.amount, pool.length));
      const uniqueCourseIds = [...new Set(picked.map((q) => q.courseId))];
      const title = uniqueCourseIds.length === 1
        ? (window.AppState.getCourse(uniqueCourseIds[0])?.name || 'Práctica')
        : `Mixto (${uniqueCourseIds.map((id) => window.AppState.getCourse(id)?.name).filter(Boolean).slice(0, 2).join(' · ')}${uniqueCourseIds.length > 2 ? '…' : ''})`;
      window.App.startQuizWithQuestions(picked, title);
    });
  }

  // ================= 2. QUIZ (DUOLINGO STYLE) =================
  function renderQuiz(container) {
    const quiz = window.AppState.ui.quiz;
    if (!quiz || !quiz.questions.length) {
      window.App.navigateTab('home');
      return;
    }

    const q = quiz.questions[quiz.index];
    const course = window.AppState.getCourse(q.courseId) || { name: 'Curso', color: '#2563EB' };
    const topic = q.topicId ? window.AppState.getTopic(q.topicId) : null;
    const total = quiz.questions.length;
    const answeredCount = quiz.answers.filter(Boolean).length;
    const progressPct = Math.round((answeredCount / total) * 100);
    const { esc, getContrastText } = window.AppUI;
    const icon = window.AppIcons.get;

    const currentResult = quiz.answers[quiz.index] || null;
    const isChecked = currentResult !== null;
    quiz.phase = isChecked ? 'feedback' : 'answering';
    const courseTextColor = getContrastText(course.color);

    const optionsHtml = q.options.map((optText, idx) => {
      const cls = ['option-btn'];
      if (!isChecked && quiz.selectedOption === idx) cls.push('is-selected');
      if (isChecked) {
        if (idx === q.correctIndex) {
          cls.push('is-correct');
        } else if (currentResult && currentResult.status === 'wrong' && currentResult.selectedIndex === idx) {
          cls.push('is-wrong');
        }
      }
      return `
        <button type="button" class="${cls.join(' ')}" data-option-idx="${idx}" ${isChecked ? 'disabled' : ''}>
          <span class="option-letter">${LETTERS[idx]}</span>
          <span class="option-text">${esc(optText)}</span>
        </button>
      `;
    }).join('');

    let footerClass = 'quiz-footer';
    let feedbackHtml = '';
    let actionHtml = '';

    if (!isChecked) {
      actionHtml = `
        <div class="quiz-footer-actions">
          <button type="button" class="btn btn-surface quiz-prev-btn" id="quiz-prev-btn" aria-label="Pregunta anterior" title="Pregunta anterior" ${quiz.index === 0 ? 'disabled' : ''}>${icon('arrowLeft')}</button>
          <button type="button" class="btn btn-surface" id="quiz-skip-btn">${icon('skipForward')} Omitir</button>
          <button type="button" class="btn btn-primary" id="quiz-check-btn" ${quiz.selectedOption === null ? 'disabled' : ''}>Comprobar</button>
        </div>
      `;
    } else {
      const isLast = quiz.index >= total - 1;
      const correctLetter = LETTERS[q.correctIndex];
      const nextLabel = isLast ? 'Ver resultados' : 'Siguiente';
      const prevBtnHtml = `<button type="button" class="btn btn-surface quiz-prev-btn" id="quiz-prev-btn" ${quiz.index === 0 ? 'disabled' : ''}>${icon('arrowLeft')} Anterior</button>`;

      if (currentResult.status === 'correct') {
        footerClass += ' is-correct';
        feedbackHtml = `
          <div class="feedback-banner">
            <div class="feedback-title">${icon('checkCircle')} ¡Correcto!</div>
            <div class="feedback-desc">${esc(q.explanation || `La clave es la ${correctLetter}.`)}</div>
          </div>
        `;
        actionHtml = `<div class="quiz-footer-actions is-feedback">${prevBtnHtml}<button type="button" class="btn btn-correct btn-block" id="quiz-next-btn">${nextLabel}</button></div>`;
      } else if (currentResult.status === 'wrong') {
        footerClass += ' is-wrong';
        feedbackHtml = `
          <div class="feedback-banner">
            <div class="feedback-title">${icon('xCircle')} Clave correcta: ${correctLetter}</div>
            <div class="feedback-desc">${esc(q.explanation || q.options[q.correctIndex])}</div>
          </div>
        `;
        actionHtml = `<div class="quiz-footer-actions is-feedback">${prevBtnHtml}<button type="button" class="btn btn-wrong btn-block" id="quiz-next-btn">${nextLabel}</button></div>`;
      } else {
        footerClass += ' is-skipped';
        feedbackHtml = `
          <div class="feedback-banner">
            <div class="feedback-title">${icon('skipForward')} Sin responder · Clave: ${correctLetter}</div>
            <div class="feedback-desc">${esc(q.explanation || q.options[q.correctIndex])}</div>
          </div>
        `;
        actionHtml = `<div class="quiz-footer-actions is-feedback">${prevBtnHtml}<button type="button" class="btn btn-primary btn-block" id="quiz-next-btn">${nextLabel}</button></div>`;
      }
    }

    container.innerHTML = `
      <div class="quiz-shell">
        <header class="quiz-topbar">
          <span class="quiz-course-tag" style="background:${esc(course.color)}; color:${courseTextColor}" title="${esc(course.name)}">
            ${esc(course.name)}
          </span>
          <div class="quiz-progress-wrap">
            <div class="quiz-progress-track" role="progressbar" aria-valuenow="${answeredCount}" aria-valuemin="0" aria-valuemax="${total}">
              <div class="quiz-progress-fill" style="width:${progressPct}%"></div>
            </div>
            <span class="quiz-progress-label">${answeredCount} / ${total} respondidas</span>
          </div>
          <button type="button" class="quiz-close-btn" id="quiz-close-btn" aria-label="Salir de la práctica">${icon('x')}</button>
        </header>

        <div class="quiz-content view-enter" id="quiz-scroll-area">
          <article class="quiz-question-card">
            <div class="quiz-q-meta">
              <span class="quiz-q-num">Pregunta ${quiz.index + 1}</span>
              ${topic ? `<span class="quiz-topic-chip">${esc(topic.name)}</span>` : ''}
            </div>
            ${renderRomanStem(q, esc)}
          </article>

          <div class="options-list" role="radiogroup" aria-label="Alternativas">
            ${optionsHtml}
          </div>
        </div>

        <footer class="${footerClass}">
          ${feedbackHtml}
          ${actionHtml}
        </footer>
      </div>
    `;

    // Bind option buttons
    container.querySelectorAll('[data-option-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (quiz.phase !== 'answering') return;
        quiz.selectedOption = parseInt(btn.getAttribute('data-option-idx'), 10);
        container.querySelectorAll('[data-option-idx]').forEach((other) => {
          other.classList.toggle('is-selected', other === btn);
        });
        const checkBtn = container.querySelector('#quiz-check-btn');
        if (checkBtn) checkBtn.disabled = false;
      });
    });

    const prevBtn = container.querySelector('#quiz-prev-btn');
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (quiz.index <= 0) return;
        quiz.index -= 1;
        const prevAns = quiz.answers[quiz.index];
        quiz.selectedOption = prevAns ? prevAns.selectedIndex : null;
        quiz.phase = prevAns ? 'feedback' : 'answering';
        renderQuiz(container);
      });
    }

    const checkBtn = container.querySelector('#quiz-check-btn');
    if (checkBtn) {
      checkBtn.addEventListener('click', () => {
        if (quiz.selectedOption === null) return;
        const status = quiz.selectedOption === q.correctIndex ? 'correct' : 'wrong';
        quiz.answers[quiz.index] = {
          questionId: q.id,
          selectedIndex: quiz.selectedOption,
          status
        };
        quiz.phase = 'feedback';
        renderQuiz(container);
      });
    }

    const skipBtn = container.querySelector('#quiz-skip-btn');
    if (skipBtn) {
      skipBtn.addEventListener('click', () => {
        quiz.answers[quiz.index] = {
          questionId: q.id,
          selectedIndex: null,
          status: 'unanswered'
        };
        quiz.phase = 'feedback';
        renderQuiz(container);
      });
    }

    const nextBtn = container.querySelector('#quiz-next-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (quiz.index >= total - 1) {
          finishQuiz();
        } else {
          quiz.index += 1;
          const nextAns = quiz.answers[quiz.index];
          quiz.selectedOption = nextAns ? nextAns.selectedIndex : null;
          quiz.phase = nextAns ? 'feedback' : 'answering';
          renderQuiz(container);
        }
      });
    }

    container.querySelector('#quiz-close-btn').addEventListener('click', () => {
      window.AppUI.openConfirm({
        title: '¿Salir de la práctica?',
        message: `Llevas ${answeredCount} de ${total} preguntas. Puedes guardar tu progreso para continuar después o finalizar ahora para ver tus resultados.`,
        confirmLabel: 'Salir y guardar',
        cancelLabel: 'Seguir practicando',
        danger: true,
        extraAction: answeredCount > 0 ? {
          label: 'Terminar y ver resultados',
          onClick: () => finishQuiz(true)
        } : null,
        onConfirm: () => {
          window.AppState.saveQuizSession(quiz);
          window.AppState.ui.quiz = null;
          window.AppUI.toast('Progreso guardado. Retómalo desde Inicio.');
          window.App.navigateTab('home');
        }
      });
    });
  }

  function finishQuiz(fillRemainingAsUnanswered = false) {
    const quiz = window.AppState.ui.quiz;
    if (!quiz) return;

    const answers = quiz.questions.map((q, idx) => {
      const existing = quiz.answers[idx];
      if (existing) return existing;
      if (fillRemainingAsUnanswered) {
        return { questionId: q.id, selectedIndex: null, status: 'unanswered' };
      }
      return { questionId: q.id, selectedIndex: null, status: 'unanswered' };
    });

    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    for (const a of answers) {
      if (a.status === 'correct') correct++;
      else if (a.status === 'wrong') wrong++;
      else unanswered++;
    }

    const attempt = {
      id: window.AppState.uid('h'),
      createdAt: new Date().toISOString(),
      title: quiz.title,
      courseIds: [...new Set(quiz.questions.map((q) => q.courseId))],
      total: quiz.questions.length,
      correct,
      wrong,
      unanswered,
      answers
    };

    window.AppState.clearSavedSession();
    window.AppState.recordAttempt(attempt);
    window.AppState.ui.lastResult = attempt;
    window.AppState.ui.quiz = null;
    window.App.showScreen('results');
  }

  // ================= 3. RESULTS =================
  function renderResults(container) {
    const res = window.AppState.ui.lastResult;
    if (!res) {
      window.App.navigateTab('home');
      return;
    }

    const pct = res.total > 0 ? Math.round((res.correct / res.total) * 100) : 0;
    const pendingCount = res.wrong + res.unanswered;
    const { esc } = window.AppUI;
    const icon = window.AppIcons.get;

    let headline = '¡Buen intento!';
    let sub = 'Revisa la corrección para dominar los puntos débiles.';
    if (pct === 100) {
      headline = '¡Puntaje perfecto!';
      sub = 'Acertaste todas las preguntas de este simulacro.';
    } else if (pct >= 75) {
      headline = '¡Excelente nivel!';
      sub = 'Vas con gran ritmo para el examen de admisión.';
    } else if (pct >= 50) {
      headline = '¡Vas por buen camino!';
      sub = 'Un repaso rápido a tus falladas subirá tu puntaje.';
    }

    container.innerHTML = `
      <div class="view-enter">
        <section class="card results-hero">
          <div class="score-ring" style="--pct:${pct}">
            <div class="score-ring-inner">
              <span class="score-ring-pct">${pct}%</span>
              <span class="score-ring-label">Acierto</span>
            </div>
          </div>
          <h1 class="results-title">${headline}</h1>
          <p class="results-sub">${esc(res.title)} · ${res.total} preguntas</p>
          <p class="results-sub" style="margin-top:4px; font-size:12.5px; color:var(--text-muted)">${sub}</p>
        </section>

        <section class="results-breakdown" aria-label="Desglose de resultados">
          <div class="result-box is-correct">
            <div class="result-box-num">${res.correct}</div>
            <div class="result-box-label">Correctas</div>
          </div>
          <div class="result-box is-wrong">
            <div class="result-box-num">${res.wrong}</div>
            <div class="result-box-label">Incorrectas</div>
          </div>
          <div class="result-box is-unanswered">
            <div class="result-box-num">${res.unanswered}</div>
            <div class="result-box-label">Sin responder</div>
          </div>
        </section>

        <div class="results-stack">
          <button type="button" class="btn btn-primary btn-lg btn-block" id="res-view-correction">
            ${icon('eye')}
            <span>${pendingCount > 0 ? `Ver corrección (${pendingCount} por revisar)` : 'Ver corrección'}</span>
          </button>
          <button type="button" class="btn btn-surface btn-block" id="res-new-practice">
            ${icon('play')}
            <span>Nueva práctica</span>
          </button>
          <button type="button" class="btn btn-ghost btn-block" id="res-go-home">
            Volver al inicio
          </button>
        </div>
      </div>
    `;

    container.querySelector('#res-view-correction').addEventListener('click', () => {
      window.App.openCorrection(res, 'results');
    });

    container.querySelector('#res-new-practice').addEventListener('click', () => {
      window.App.openConfigurator();
    });

    container.querySelector('#res-go-home').addEventListener('click', () => {
      window.App.navigateTab('home');
    });
  }

  // ================= 4. CORRECTION VIEW =================
  function renderCorrection(container) {
    const source = window.AppState.ui.correctionSource;
    if (!source) {
      window.App.navigateTab('home');
      return;
    }

    const filter = window.AppState.ui.correctionFilter || 'pending';
    const { esc, getContrastText } = window.AppUI;
    const icon = window.AppIcons.get;

    const indexedAnswers = (source.answers || []).map((ans, idx) => ({
      ...ans,
      orderNum: idx + 1,
      question: window.AppState.getQuestion(ans.questionId)
    }));

    const pendingItems = indexedAnswers.filter((item) => item.status !== 'correct');
    const itemsToShow = filter === 'pending' ? pendingItems : indexedAnswers;

    const cardsHtml = itemsToShow.length === 0
      ? `<div class="empty-state">
          <div class="empty-state-icon" style="background:var(--correct-bg); color:var(--correct-text)">${icon('checkCircle')}</div>
          <h3>¡Sin errores en este intento!</h3>
          <p>No tienes preguntas falladas ni sin responder. Cambia a "Todas" si deseas repasar tus aciertos.</p>
        </div>`
      : itemsToShow.map((item) => {
          const q = item.question;
          if (!q) {
            return `<div class="correction-card"><span class="status-chip is-unanswered">Pregunta ${item.orderNum}</span><p class="correction-explain">Esta pregunta fue eliminada de tu biblioteca.</p></div>`;
          }
          const course = window.AppState.getCourse(q.courseId) || { name: 'Curso', color: '#2563EB' };
          const statusLabel = item.status === 'correct' ? 'Correcta' : item.status === 'wrong' ? 'Incorrecta' : 'Sin responder';
          const statusCls = item.status === 'correct' ? 'is-correct' : item.status === 'wrong' ? 'is-wrong' : 'is-unanswered';
          const correctLetter = LETTERS[q.correctIndex];
          const userLetter = item.selectedIndex !== null && item.selectedIndex !== undefined ? LETTERS[item.selectedIndex] : null;

          return `
            <article class="correction-card">
              <div class="correction-top">
                <span class="quiz-course-tag" style="background:${esc(course.color)}; color:${getContrastText(course.color)}; padding:4px 9px; font-size:11px">
                  ${esc(course.name)} · #${item.orderNum}
                </span>
                <span class="status-chip ${statusCls}">${statusLabel}</span>
              </div>
              <div style="font-size:14.5px">${renderRomanStem(q, esc)}</div>
              <div class="correction-ans-row">
                ${item.status === 'wrong' && userLetter !== null
                  ? `<div class="correction-ans is-wrong">Tu respuesta: <strong>${userLetter})</strong> ${esc(q.options[item.selectedIndex])}</div>`
                  : item.status === 'unanswered'
                    ? `<div class="correction-ans is-unanswered">Sin responder</div>`
                    : ''}
                <div class="correction-ans is-correct">Clave correcta: <strong>${correctLetter})</strong> ${esc(q.options[q.correctIndex])}</div>
              </div>
              ${q.explanation ? `<div class="correction-explain">${esc(q.explanation)}</div>` : ''}
            </article>
          `;
        }).join('');

    container.innerHTML = `
      <div class="view-enter">
        <div class="config-sticky-header">
          <button type="button" class="icon-btn" id="corr-back" aria-label="Volver">${icon('arrowLeft')}</button>
          <div class="config-title-block">
            <h1>Corrección</h1>
            <p>${esc(source.title)} · ${pendingItems.length} por revisar</p>
          </div>
        </div>

        <div class="filter-tabs" role="tablist">
          <button type="button" class="filter-tab ${filter === 'pending' ? 'is-active' : ''}" data-corr-filter="pending">
            Falladas / omitidas (${pendingItems.length})
          </button>
          <button type="button" class="filter-tab ${filter === 'all' ? 'is-active' : ''}" data-corr-filter="all">
            Todas (${indexedAnswers.length})
          </button>
        </div>

        ${cardsHtml}
      </div>
    `;

    container.querySelector('#corr-back').addEventListener('click', () => {
      const ret = window.AppState.ui.correctionReturnTo;
      if (ret === 'history') {
        window.App.navigateTab('history');
      } else {
        window.App.showScreen('results');
      }
    });

    container.querySelectorAll('[data-corr-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.AppState.ui.correctionFilter = btn.getAttribute('data-corr-filter');
        renderCorrection(container);
      });
    });
  }

  return {
    renderConfigurator,
    renderLoading,
    renderQuiz,
    renderResults,
    renderCorrection
  };
})();

