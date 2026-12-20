/* Courses Library view: Courses (folders), Topics (subfolders), and simulated PDF uploads */
window.AppViewsCourses = (function () {
  function openCourseModal(existing, onDone) {
    const isEdit = Boolean(existing);
    let selectedColor = existing ? existing.color : window.AppState.FOLDER_COLORS[0];

    window.AppUI.openSheet({
      title: isEdit ? 'Editar curso' : 'Nuevo curso',
      bodyHtml: `
        <form id="course-form">
          <div class="form-field">
            <label class="form-label" for="course-name-input">Nombre de la carpeta (Curso)</label>
            <input type="text" class="form-input" id="course-name-input" placeholder="Ej. Biología, Álgebra, Lenguaje..." maxlength="40" required value="${window.AppUI.esc(existing ? existing.name : '')}" />
          </div>
          <div class="form-field">
            <span class="form-label">Color de la carpeta</span>
            <div class="color-palette-grid" id="course-color-grid">
              ${window.AppUI.renderColorSwatches(selectedColor)}
            </div>
          </div>
          <div class="sheet-actions">
            <button type="button" class="btn btn-surface" data-close-sheet>Cancelar</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Guardar cambios' : 'Crear curso'}</button>
          </div>
        </form>
      `,
      onMount: (panel) => {
        const getColor = window.AppUI.bindColorSwatches(panel.querySelector('#course-color-grid'), selectedColor);
        const input = panel.querySelector('#course-name-input');
        setTimeout(() => input.focus(), 60);

        panel.querySelector('#course-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const name = input.value.trim();
          if (!name) return;
          if (isEdit) {
            window.AppState.updateCourse(existing.id, name, getColor());
            window.AppUI.toast(`Curso "${name}" actualizado`);
          } else {
            window.AppState.addCourse(name, getColor());
            window.AppUI.toast(`Curso "${name}" creado`);
          }
          window.AppUI.closeSheet();
          if (typeof onDone === 'function') onDone();
        });
      }
    });
  }

  function openTopicModal(courseId, existing, onDone) {
    const course = window.AppState.getCourse(courseId);
    if (!course) return;
    const isEdit = Boolean(existing);
    const initialColor = existing ? existing.color : course.color;

    window.AppUI.openSheet({
      title: isEdit ? 'Editar tema' : `Nuevo tema en ${course.name}`,
      bodyHtml: `
        <form id="topic-form">
          <div class="form-field">
            <label class="form-label" for="topic-name-input">Nombre de la subcarpeta (Tema)</label>
            <input type="text" class="form-input" id="topic-name-input" placeholder="Ej. Sistema Respiratorio, Fracciones..." maxlength="48" required value="${window.AppUI.esc(existing ? existing.name : '')}" />
          </div>
          <div class="form-field">
            <span class="form-label">Color del tema</span>
            <div class="color-palette-grid" id="topic-color-grid">
              ${window.AppUI.renderColorSwatches(initialColor)}
            </div>
          </div>
          <div class="sheet-actions">
            <button type="button" class="btn btn-surface" data-close-sheet>Cancelar</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Guardar' : 'Crear tema'}</button>
          </div>
        </form>
      `,
      onMount: (panel) => {
        const getColor = window.AppUI.bindColorSwatches(panel.querySelector('#topic-color-grid'), initialColor);
        const input = panel.querySelector('#topic-name-input');
        setTimeout(() => input.focus(), 60);

        panel.querySelector('#topic-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const name = input.value.trim();
          if (!name) return;
          if (isEdit) {
            window.AppState.updateTopic(existing.id, name, getColor());
            window.AppUI.toast(`Tema "${name}" actualizado`);
          } else {
            window.AppState.addTopic(courseId, name, getColor());
            window.AppState.toast(`Tema "${name}" creado`);
          }
          window.AppUI.closeSheet();
          if (typeof onDone === 'function') onDone();
        });
      }
    });
  }

  function openUploadPdfModal(preCourseId, preTopicId, onDone) {
    const courses = window.AppState.getCourses();
    if (courses.length === 0) {
      window.AppUI.toast('Primero crea una carpeta de curso.');
      openCourseModal(null, onDone);
      return;
    }

    const defaultCourseId = preCourseId || courses[0].id;
    const { esc } = window.AppUI;

    function buildTopicOptions(cId, selectedTId) {
      const topics = window.AppState.getTopics(cId);
      let opts = '<option value="">Sin subcarpeta (raíz del curso)</option>';
      opts += topics.map((t) => `<option value="${esc(t.id)}" ${t.id === selectedTId ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
      return opts;
    }

    window.AppUI.openSheet({
      title: 'Subir PDF',
      bodyHtml: `
        <form id="pdf-upload-form">
          <label class="upload-dropzone" for="pdf-file-picker">
            ${window.AppIcons.get('upload')}
            <strong id="dropzone-label">Toca para elegir un archivo PDF</strong>
            <span>Lee 2 columnas, ignora marcas de agua y cruza el cuadro de claves.</span>
            <input type="file" id="pdf-file-picker" accept=".pdf,application/pdf" class="sr-only" />
          </label>

          <div id="pdf-status-slot"></div>
          <div id="pdf-preview-slot"></div>

          <div class="form-field">
            <label class="form-label" for="pdf-name-input">Nombre del archivo</label>
            <input type="text" class="form-input" id="pdf-name-input" placeholder="Selecciona un archivo PDF..." maxlength="80" required />
          </div>

          <div class="form-field">
            <label class="form-label" for="pdf-course-select">Curso (carpeta principal)</label>
            <select class="form-select" id="pdf-course-select">
              ${courses.map((c) => `<option value="${esc(c.id)}" ${c.id === defaultCourseId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
          </div>

          <div class="form-field">
            <label class="form-label" for="pdf-topic-select">Tema (subcarpeta)</label>
            <select class="form-select" id="pdf-topic-select">
              ${buildTopicOptions(defaultCourseId, preTopicId || '')}
            </select>
          </div>

          <p class="pdf-note-light">Solo se guarda el texto ligero de las preguntas y claves en tu dispositivo (IndexedDB), no el archivo PDF pesado.</p>

          <div class="sheet-actions">
            <button type="button" class="btn btn-surface" data-close-sheet>Cancelar</button>
            <button type="submit" class="btn btn-primary" id="pdf-save-btn" disabled>${window.AppIcons.get('plus')} Guardar preguntas</button>
          </div>
        </form>
      `,
      onMount: (panel) => {
        const fileInput = panel.querySelector('#pdf-file-picker');
        const nameInput = panel.querySelector('#pdf-name-input');
        const dropLabel = panel.querySelector('#dropzone-label');
        const courseSel = panel.querySelector('#pdf-course-select');
        const topicSel = panel.querySelector('#pdf-topic-select');
        const statusSlot = panel.querySelector('#pdf-status-slot');
        const previewSlot = panel.querySelector('#pdf-preview-slot');
        const saveBtn = panel.querySelector('#pdf-save-btn');
        const icon = window.AppIcons.get;

        let parsedResult = null;
        let isParsing = false;

        function setStatus(kind, html) {
          if (!kind) {
            statusSlot.innerHTML = '';
            return;
          }
          statusSlot.innerHTML = `<div class="pdf-parse-status ${kind}">${html}</div>`;
        }

        function renderPreview(res) {
          if (!res || res.questionsDetected === 0) {
            previewSlot.innerHTML = '';
            return;
          }

          const sample = res.questions.slice(0, 2);
          const missingCount = res.missingKeyNumbers.length;
          const itemsHtml = sample.map((q) => {
            const snippet = (q.stem || (q.statements && q.statements[0] ? q.statements[0].text : '')).slice(0, 115);
            const keyBadge = q.hasKey
              ? `<span class="pdf-preview-key">Clave: ${esc(q.keyLetter)}</span>`
              : `<span class="pdf-preview-key is-missing">Sin clave detectada</span>`;
            return `
              <div class="pdf-preview-item">
                <strong>${q.originalNumber}.</strong> ${esc(snippet)}${snippet.length >= 115 ? '…' : ''}
                ${q.statements && q.statements.length > 0 ? `<div style="color:var(--text-muted); font-size:11px; margin-top:2px">Incluye enunciados romanos (${q.statements.length})</div>` : ''}
                <div>${keyBadge}</div>
              </div>
            `;
          }).join('');

          previewSlot.innerHTML = `
            <div class="pdf-preview-box">
              <div class="pdf-preview-stats">
                <span class="pdf-preview-stat is-ok">${res.questionsDetected} preguntas</span>
                <span class="pdf-preview-stat ${res.keysDetected > 0 ? 'is-ok' : 'is-warn'}">${res.keysDetected} claves</span>
                <span class="pdf-preview-stat">${res.pages} pág.</span>
                ${missingCount > 0 ? `<span class="pdf-preview-stat is-warn">${missingCount} sin clave</span>` : ''}
              </div>
              ${itemsHtml}
              ${res.questionsDetected > 2 ? `<div style="font-size:11px; font-weight:700; color:var(--text-muted); text-align:center; margin-top:6px">+ ${res.questionsDetected - 2} preguntas más listas para guardar</div>` : ''}
            </div>
          `;
        }

        fileInput.addEventListener('change', async () => {
          const f = fileInput.files && fileInput.files[0];
          if (!f) return;

          parsedResult = null;
          saveBtn.disabled = true;
          previewSlot.innerHTML = '';
          nameInput.value = f.name;
          dropLabel.textContent = `Archivo: ${f.name}`;
          isParsing = true;

          setStatus('', '<span class="spinner-ring" aria-hidden="true"></span><span>Cargando PDF.js...</span>');

          try {
            const res = await window.AppPdfReader.parsePdfFile(f, (msg) => {
              if (!isParsing) return;
              setStatus('', `<span class="spinner-ring" aria-hidden="true"></span><span>${esc(msg)}</span>`);
            });

            isParsing = false;
            parsedResult = res;

            if (res.questionsDetected === 0) {
              setStatus('is-warning', `${icon('info')}<span>No se detectaron preguntas con formato A)–E) en este PDF.</span>`);
              return;
            }

            const matchedText = `Se detectaron <strong>${res.questionsDetected} preguntas</strong> y <strong>${res.keysDetected} claves</strong>.`;
            const tone = res.missingKeyNumbers.length === 0 && res.keysDetected > 0 ? 'is-success' : 'is-warning';
            setStatus(tone, `${icon(tone === 'is-success' ? 'checkCircle' : 'info')}<span>${matchedText}</span>`);
            renderPreview(res);

            saveBtn.disabled = false;
          } catch (err) {
            isParsing = false;
            parsedResult = null;
            setStatus('is-error', `${icon('xCircle')}<span>${esc(err && err.message ? err.message : 'No se pudo leer el archivo PDF.')}</span>`);
          }
        });

        courseSel.addEventListener('change', () => {
          topicSel.innerHTML = buildTopicOptions(courseSel.value, '');
        });

        panel.querySelector('#pdf-upload-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const name = nameInput.value.trim();
          if (!name || !parsedResult || parsedResult.questionsDetected === 0) {
            window.AppUI.toast('Primero elige un PDF con preguntas válidas.');
            return;
          }

          const toSave = parsedResult.questions.filter((q) => q.hasKey);
          const finalQuestions = toSave.length > 0 ? toSave : parsedResult.questions;

          const result = window.AppState.addExtractedPdf({
            courseId: courseSel.value,
            topicId: topicSel.value || null,
            name,
            pages: parsedResult.pages,
            questions: finalQuestions
          });

          if (result) {
            window.AppUI.toast(`Se guardaron ${result.count} preguntas en tu biblioteca`);
          }
          window.AppUI.closeSheet();
          if (typeof onDone === 'function') onDone();
        });
      }
    });
  }

  function renderCourses(container) {
    const courses = window.AppState.getCourses();
    const expanded = window.AppState.ui.expandedCourses;
    const { esc } = window.AppUI;
    const icon = window.AppIcons.get;

    // Auto-expand first two on initial visit if none explicitly toggled
    if (Object.keys(expanded).length === 0 && courses.length > 0) {
      courses.forEach((c) => { expanded[c.id] = true; });
    }

    function renderPdfRow(pdf) {
      const qCount = window.AppState.getQuestions({ pdfId: pdf.id }).length;
      return `
        <div class="pdf-row">
          <span class="pdf-icon">${icon('fileText')}</span>
          <button type="button" class="pdf-info" data-practice-pdf="${esc(pdf.id)}" title="Practicar solo este archivo">
            <span class="pdf-name" style="display:block">${esc(pdf.name)}</span>
            <span class="pdf-meta">${qCount} preguntas · ${pdf.pages || 1} pág.</span>
          </button>
          <button type="button" class="mini-icon-btn" data-practice-pdf="${esc(pdf.id)}" aria-label="Practicar PDF">${icon('play')}</button>
          <button type="button" class="mini-icon-btn is-danger" data-delete-pdf="${esc(pdf.id)}" aria-label="Eliminar PDF">${icon('trash')}</button>
        </div>
      `;
    }

    let listHtml = '';
    if (courses.length === 0) {
      listHtml = `
        <div class="empty-state">
          <div class="empty-state-icon">${icon('folderPlus')}</div>
          <h3>Tu biblioteca está vacía</h3>
          <p>Crea tu primera carpeta de curso (ej. Anatomía o Aritmética) y organiza tus temas y PDFs.</p>
          <button type="button" class="btn btn-primary" id="btn-empty-new-course">${icon('plus')} Crear primer curso</button>
        </div>
      `;
    } else {
      listHtml = courses.map((course) => {
        const isOpen = Boolean(expanded[course.id]);
        const topics = window.AppState.getTopics(course.id);
        const loosePdfs = window.AppState.getPdfs({ courseId: course.id, topicId: null });
        const totalQs = window.AppState.getQuestions({ courseId: course.id }).length;

        const topicsHtml = topics.map((topic) => {
          const pdfs = window.AppState.getPdfs({ topicId: topic.id });
          const topicQs = window.AppState.getQuestions({ topicId: topic.id }).length;
          return `
            <div class="topic-card">
              <div class="topic-header">
                <span class="topic-dot" style="background:${esc(topic.color)}"></span>
                <button type="button" class="topic-info" data-practice-topic="${esc(topic.id)}">
                  <span class="topic-name" style="display:block">${esc(topic.name)}</span>
                  <span class="topic-meta">${pdfs.length} ${pdfs.length === 1 ? 'archivo' : 'archivos'} · ${topicQs} preg.</span>
                </button>
                <button type="button" class="mini-icon-btn" data-upload-topic="${esc(topic.id)}" data-upload-course="${esc(course.id)}" aria-label="Añadir PDF al tema" title="Subir PDF aquí">${icon('upload')}</button>
                <button type="button" class="mini-icon-btn" data-edit-topic="${esc(topic.id)}" data-course-id="${esc(course.id)}" aria-label="Editar tema">${icon('edit')}</button>
                <button type="button" class="mini-icon-btn is-danger" data-delete-topic="${esc(topic.id)}" aria-label="Eliminar tema">${icon('trash')}</button>
              </div>
              <div class="pdf-list">
                ${pdfs.length > 0 ? pdfs.map(renderPdfRow).join('') : `<div class="empty-inline">Sin PDFs aún. Toca el botón de subida o "+ Subir PDF".</div>`}
              </div>
            </div>
          `;
        }).join('');

        const looseHtml = loosePdfs.length > 0
          ? `<div class="topic-card"><div class="course-body-label" style="margin-bottom:6px">Archivos sin subcarpeta</div><div class="pdf-list" style="margin-top:0;padding-top:0;border-top:none">${loosePdfs.map(renderPdfRow).join('')}</div></div>`
          : '';

        return `
          <article class="course-card">
            <div class="course-card-header">
              <span class="course-color-strip" style="background:${esc(course.color)}"></span>
              <button type="button" class="course-card-main" data-toggle-course="${esc(course.id)}" aria-expanded="${isOpen}">
                <span class="course-card-title">${esc(course.name)}</span>
                <span class="course-card-stats">${topics.length} ${topics.length === 1 ? 'tema' : 'temas'} · ${totalQs} preguntas</span>
              </button>
              <div class="course-card-actions">
                <button type="button" class="mini-icon-btn" data-practice-course="${esc(course.id)}" aria-label="Practicar ${esc(course.name)}" title="Practicar curso">${icon('play')}</button>
                <button type="button" class="mini-icon-btn" data-edit-course="${esc(course.id)}" aria-label="Editar curso">${icon('edit')}</button>
                <button type="button" class="mini-icon-btn is-danger" data-delete-course="${esc(course.id)}" aria-label="Eliminar curso">${icon('trash')}</button>
                <button type="button" class="mini-icon-btn" data-toggle-course="${esc(course.id)}" aria-label="Expandir o contraer">${icon(isOpen ? 'chevronDown' : 'chevronRight')}</button>
              </div>
            </div>
            ${isOpen ? `
              <div class="course-card-body">
                <div class="course-body-bar">
                  <span class="course-body-label">Subcarpetas (Temas)</span>
                  <button type="button" class="btn btn-surface btn-sm" data-new-topic="${esc(course.id)}">${icon('plus')} Tema</button>
                </div>
                ${topicsHtml}
                ${looseHtml}
                ${topics.length === 0 && loosePdfs.length === 0 ? '<div class="empty-inline">Agrega un tema o sube un PDF para empezar.</div>' : ''}
              </div>
            ` : ''}
          </article>
        `;
      }).join('');
    }

    container.innerHTML = `
      <div class="view-enter" style="padding-bottom:74px">
        <div class="page-header-row">
          <div>
            <h1 class="page-title">Cursos</h1>
            <p class="page-subtitle">Organiza tus carpetas, temas y PDFs de estudio.</p>
          </div>
        </div>

        <div class="toolbar-row">
          <button type="button" class="btn btn-surface flex-1" id="btn-new-course">${icon('folderPlus')} Nuevo curso</button>
          <button type="button" class="btn btn-surface flex-1" id="btn-library-practice" ${window.AppState.getQuestions().length === 0 ? 'disabled' : ''}>${icon('play')} Practicar</button>
        </div>

        ${listHtml}
      </div>
    `;

    // Events
    const rerender = () => renderCourses(container);

    const newCourseBtn = container.querySelector('#btn-new-course');
    if (newCourseBtn) newCourseBtn.addEventListener('click', () => openCourseModal(null, rerender));

    const emptyNewBtn = container.querySelector('#btn-empty-new-course');
    if (emptyNewBtn) emptyNewBtn.addEventListener('click', () => openCourseModal(null, rerender));

    const pracBtn = container.querySelector('#btn-library-practice');
    if (pracBtn) pracBtn.addEventListener('click', () => window.App.openConfigurator());

    container.querySelectorAll('[data-toggle-course]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-toggle-course');
        expanded[id] = !expanded[id];
        rerender();
      });
    });

    container.querySelectorAll('[data-edit-course]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = window.AppState.getCourse(btn.getAttribute('data-edit-course'));
        if (c) openCourseModal(c, rerender);
      });
    });

    container.querySelectorAll('[data-delete-course]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = window.AppState.getCourse(btn.getAttribute('data-delete-course'));
        if (!c) return;
        window.AppUI.openConfirm({
          title: `¿Eliminar "${c.name}"?`,
          message: 'Se eliminarán también sus temas, PDFs y preguntas guardadas dentro de esta carpeta.',
          confirmLabel: 'Eliminar',
          danger: true,
          onConfirm: () => {
            window.AppState.deleteCourse(c.id);
            window.AppUI.toast(`Curso "${c.name}" eliminado`);
            rerender();
          }
        });
      });
    });

    container.querySelectorAll('[data-new-topic]').forEach((btn) => {
      btn.addEventListener('click', () => openTopicModal(btn.getAttribute('data-new-topic'), null, rerender));
    });

    container.querySelectorAll('[data-edit-topic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = window.AppState.getTopic(btn.getAttribute('data-edit-topic'));
        if (t) openTopicModal(btn.getAttribute('data-course-id'), t, rerender);
      });
    });

    container.querySelectorAll('[data-delete-topic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = window.AppState.getTopic(btn.getAttribute('data-delete-topic'));
        if (!t) return;
        window.AppUI.openConfirm({
          title: `¿Eliminar "${t.name}"?`,
          message: 'Se eliminarán los PDFs y preguntas dentro de esta subcarpeta.',
          confirmLabel: 'Eliminar',
          danger: true,
          onConfirm: () => {
            window.AppState.deleteTopic(t.id);
            window.AppUI.toast(`Tema "${t.name}" eliminado`);
            rerender();
          }
        });
      });
    });

    container.querySelectorAll('[data-upload-topic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openUploadPdfModal(btn.getAttribute('data-upload-course'), btn.getAttribute('data-upload-topic'), rerender);
      });
    });

    container.querySelectorAll('[data-delete-pdf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pdf = window.AppState.getPdf(btn.getAttribute('data-delete-pdf'));
        if (!pdf) return;
        window.AppUI.openConfirm({
          title: '¿Eliminar archivo PDF?',
          message: `Se quitará "${pdf.name}" y sus preguntas asociadas de tu biblioteca.`,
          confirmLabel: 'Eliminar PDF',
          danger: true,
          onConfirm: () => {
            window.AppState.deletePdf(pdf.id);
            window.AppUI.toast('PDF eliminado');
            rerender();
          }
        });
      });
    });

    // Quick practice from course / topic / pdf
    container.querySelectorAll('[data-practice-course]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.App.openConfigurator({ courseId: btn.getAttribute('data-practice-course') });
      });
    });

    container.querySelectorAll('[data-practice-topic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.App.openConfigurator({ topicId: btn.getAttribute('data-practice-topic') });
      });
    });

    container.querySelectorAll('[data-practice-pdf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.App.openConfigurator({ pdfId: btn.getAttribute('data-practice-pdf') });
      });
    });
  }

  return { renderCourses, openUploadPdfModal };
})();
