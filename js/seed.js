/* Sample admission exam data (2 courses: Anatomía & Aritmética, 32 questions) */
window.AppSeed = (function () {
  function isoDaysAgo(days, hour, minute) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  }

  function createInitialData() {
    const courses = [
      {
        id: 'c-anatomia',
        name: 'Anatomía',
        color: '#E11D48',
        createdAt: isoDaysAgo(5, 10, 0)
      },
      {
        id: 'c-aritmetica',
        name: 'Aritmética',
        color: '#2563EB',
        createdAt: isoDaysAgo(5, 10, 5)
      }
    ];

    const topics = [
      {
        id: 't-cardio',
        courseId: 'c-anatomia',
        name: 'Sistema Cardiovascular',
        color: '#FB7185'
      },
      {
        id: 't-nervioso',
        courseId: 'c-anatomia',
        name: 'Sistema Nervioso',
        color: '#F43F5E'
      },
      {
        id: 't-razones',
        courseId: 'c-aritmetica',
        name: 'Razones y Proporciones',
        color: '#38BDF8'
      },
      {
        id: 't-conjuntos',
        courseId: 'c-aritmetica',
        name: 'Conjuntos y Divisibilidad',
        color: '#6366F1'
      }
    ];

    const pdfs = [
      {
        id: 'p-cardio-1',
        courseId: 'c-anatomia',
        topicId: 't-cardio',
        name: 'Banco_Cardiovascular_Admision.pdf',
        pages: 4,
        uploadedAt: isoDaysAgo(4, 18, 20),
        isMock: true
      },
      {
        id: 'p-nervioso-1',
        courseId: 'c-anatomia',
        topicId: 't-nervioso',
        name: 'Guia_Sistema_Nervioso_2026.pdf',
        pages: 3,
        uploadedAt: isoDaysAgo(3, 15, 10),
        isMock: true
      },
      {
        id: 'p-razones-1',
        courseId: 'c-aritmetica',
        topicId: 't-razones',
        name: 'Pract_Razones_y_Proporciones.pdf',
        pages: 5,
        uploadedAt: isoDaysAgo(4, 11, 45),
        isMock: true
      },
      {
        id: 'p-conjuntos-1',
        courseId: 'c-aritmetica',
        topicId: 't-conjuntos',
        name: 'Simulacro_Conjuntos_Divisibilidad.pdf',
        pages: 4,
        uploadedAt: isoDaysAgo(2, 16, 30),
        isMock: true
      }
    ];

    const questions = [
      // --- ANATOMÍA: Sistema Cardiovascular (8) ---
      {
        id: 'q-ana-1',
        courseId: 'c-anatomia',
        topicId: 't-cardio',
        pdfId: 'p-cardio-1',
        originalNumber: 1,
        stem: '¿Qué válvula cardíaca separa la aurícula izquierda del ventrículo izquierdo?',
        statements: [],
        questionTail: '',
        options: ['Válvula tricúspide', 'Válvula bicúspide o mitral', 'Válvula pulmonar', 'Válvula aórtica', 'Válvula de Eustaquio'],
        correctIndex: 1,
        explanation: 'La válvula mitral (bicúspide) comunica la aurícula izquierda con el ventrículo izquierdo.'
      },
      {
        id: 'q-ana-2',
        courseId: 'c-anatomia',
        topicId: 't-cardio',
        pdfId: 'p-cardio-1',
        originalNumber: 2,
        stem: 'Respecto a la anatomía del corazón humano, indique el valor de verdad de las siguientes proposiciones:',
        statements: [
          { numeral: 'I.', text: 'El ventrículo izquierdo posee una pared muscular más gruesa que el derecho.' },
          { numeral: 'II.', text: 'El nódulo sinusal actúa como marcapasos natural del corazón.' },
          { numeral: 'III.', text: 'Las venas pulmonares desembocan en la aurícula derecha.' }
        ],
        questionTail: '¿Cuál es la alternativa correcta?',
        options: ['VVV', 'VVF', 'VFV', 'FVV', 'FFF'],
        correctIndex: 1,
        explanation: 'I y II son verdaderas. Las venas pulmonares desembocan en la aurícula izquierda, por lo que III es falsa.'
      },
      {
        id: 'q-ana-3',
        courseId: 'c-anatomia',
        topicId: 't-cardio',
        pdfId: 'p-cardio-1',
        originalNumber: 3,
        stem: '¿Qué vaso sanguíneo nace directamente del ventrículo derecho del corazón?',
        statements: [],
        questionTail: '',
        options: ['Arteria aorta', 'Vena cava superior', 'Arteria pulmonar', 'Vena pulmonar izquierda', 'Seno coronario'],
        correctIndex: 2,
        explanation: 'La arteria pulmonar parte del ventrículo derecho llevando sangre venosa hacia los pulmones.'
      },
      {
        id: 'q-ana-4',
        courseId: 'c-anatomia',
        topicId: 't-cardio',
        pdfId: 'p-cardio-1',
        originalNumber: 4,
        stem: '¿Cuál es la capa media del corazón encargada de la contracción cardíaca?',
        statements: [],
        questionTail: '',
        options: ['Endocardio', 'Pericardio fibroso', 'Miocardio', 'Epicardio', 'Endotelio'],
        correctIndex: 2,
        explanation: 'El miocardio es la capa muscular gruesa responsable de la sístole cardíaca.'
      },
      {
        id: 'q-ana-5',
        courseId: 'c-anatomia',
        topicId: 't-cardio',
        pdfId: 'p-cardio-1',
        originalNumber: 5,
        stem: 'Con relación a la circulación mayor o sistémica, señale lo correcto:',
        statements: [
          { numeral: 'I.', text: 'Se inicia en el ventrículo izquierdo.' },
          { numeral: 'II.', text: 'Transporta sangre oxigenada por la arteria aorta.' },
          { numeral: 'III.', text: 'Culmina en la aurícula derecha a través de las venas cavas.' }
        ],
        questionTail: 'Son verdaderas:',
        options: ['Solo I', 'Solo II', 'I y II', 'II y III', 'I, II y III'],
        correctIndex: 4,
        explanation: 'Las tres afirmaciones describen correctamente el recorrido de la circulación sistémica.'
      },
      {
        id: 'q-ana-6',
        courseId: 'c-anatomia',
        topicId: 't-cardio',
        pdfId: 'p-cardio-1',
        originalNumber: 6,
        stem: 'El primer ruido cardíaco ("LUB") se produce principalmente por el cierre de las válvulas:',
        statements: [],
        questionTail: '',
        options: ['Sigmoideas aórtica y pulmonar', 'Auriculoventriculares (tricúspide y mitral)', 'Venosa y coronaria', 'Pulmonar y mitral', 'De Thebesio y Eustaquio'],
        correctIndex: 1,
        explanation: 'El cierre simultáneo de la tricúspide y la mitral origina el primer ruido cardíaco al inicio de la sístole.'
      },
      {
        id: 'q-ana-7',
        courseId: 'c-anatomia',
        topicId: 't-cardio',
        pdfId: 'p-cardio-1',
        originalNumber: 7,
        stem: '¿Cuál es el tipo de vaso sanguíneo donde ocurre el intercambio de gases y nutrientes con los tejidos?',
        statements: [],
        questionTail: '',
        options: ['Arterias elásticas', 'Arteriolas', 'Vénulas', 'Capilares', 'Venas cavas'],
        correctIndex: 3,
        explanation: 'Los capilares poseen una sola capa de endotelio, lo que facilita el intercambio gaseoso y nutritivo.'
      },
      {
        id: 'q-ana-8',
        courseId: 'c-anatomia',
        topicId: 't-cardio',
        pdfId: 'p-cardio-1',
        originalNumber: 8,
        stem: 'El sistema de conducción eléctrica del corazón sigue el siguiente orden a partir del nodo sinusal:',
        statements: [],
        questionTail: '',
        options: [
          'Fibras de Purkinje → Haz de His → Nodo AV',
          'Nodo AV → Haz de His → Fibras de Purkinje',
          'Haz de His → Nodo AV → Ramas de Purkinje',
          'Ramas de Purkinje → Nodo AV → Haz de His',
          'Aurícula izquierda → Haz de His → Nodo AV'
        ],
        correctIndex: 1,
        explanation: 'El impulso viaja del nodo SA al nodo AV, luego al Haz de His y finalmente a las fibras de Purkinje.'
      },

      // --- ANATOMÍA: Sistema Nervioso (8) ---
      {
        id: 'q-ana-9',
        courseId: 'c-anatomia',
        topicId: 't-nervioso',
        pdfId: 'p-nervioso-1',
        originalNumber: 1,
        stem: '¿Qué estructura del encéfalo se encarga principalmente de coordinar el equilibrio y los movimientos finos?',
        statements: [],
        questionTail: '',
        options: ['Tálamo', 'Cerebelo', 'Bulbo raquídeo', 'Hipotálamo', 'Cuerpo calloso'],
        correctIndex: 1,
        explanation: 'El cerebelo regula la postura, el equilibrio y la precisión motora.'
      },
      {
        id: 'q-ana-10',
        courseId: 'c-anatomia',
        topicId: 't-nervioso',
        pdfId: 'p-nervioso-1',
        originalNumber: 2,
        stem: 'Acerca de las meninges que protegen el sistema nervioso central:',
        statements: [
          { numeral: 'I.', text: 'La duramadre es la capa más externa y resistente.' },
          { numeral: 'II.', text: 'El líquido cefalorraquídeo circula por el espacio subaracnoideo.' },
          { numeral: 'III.', text: 'La piamadre está en contacto directo con la superficie del encéfalo.' }
        ],
        questionTail: '¿Qué afirmaciones son correctas?',
        options: ['Solo I', 'I y II', 'I y III', 'II y III', 'I, II y III'],
        correctIndex: 4,
        explanation: 'De afuera hacia adentro las meninges son duramadre, aracnoides y piamadre; las tres proposiciones son ciertas.'
      },
      {
        id: 'q-ana-11',
        courseId: 'c-anatomia',
        topicId: 't-nervioso',
        pdfId: 'p-nervioso-1',
        originalNumber: 3,
        stem: '¿En qué lóbulo cerebral se ubica el área visual primaria?',
        statements: [],
        questionTail: '',
        options: ['Frontal', 'Parietal', 'Temporal', 'Occipital', 'Ínsula'],
        correctIndex: 3,
        explanation: 'El lóbulo occipital procesa la información visual en la corteza calcarina.'
      },
      {
        id: 'q-ana-12',
        courseId: 'c-anatomia',
        topicId: 't-nervioso',
        pdfId: 'p-nervioso-1',
        originalNumber: 4,
        stem: '¿Qué célula glial produce la vaina de mielina en el sistema nervioso periférico (SNP)?',
        statements: [],
        questionTail: '',
        options: ['Oligodendrocito', 'Astrocito', 'Célula de Schwann', 'Microglía', 'Célula ependimaria'],
        correctIndex: 2,
        explanation: 'Las células de Schwann mielinizan los axones en el SNP; en el SNC lo hacen los oligodendrocitos.'
      },
      {
        id: 'q-ana-13',
        courseId: 'c-anatomia',
        topicId: 't-nervioso',
        pdfId: 'p-nervioso-1',
        originalNumber: 5,
        stem: '¿Cuántos pares de nervios craneales y espinales posee el ser humano, respectivamente?',
        statements: [],
        questionTail: '',
        options: ['10 y 30', '12 y 31', '12 y 33', '14 y 31', '11 y 29'],
        correctIndex: 1,
        explanation: 'Existen 12 pares de nervios craneales y 31 pares de nervios raquídeos o espinales.'
      },
      {
        id: 'q-ana-14',
        courseId: 'c-anatomia',
        topicId: 't-nervioso',
        pdfId: 'p-nervioso-1',
        originalNumber: 6,
        stem: 'Con respecto al sistema nervioso autónomo, identifique los enunciados verdaderos:',
        statements: [
          { numeral: 'I.', text: 'El sistema simpático aumenta la frecuencia cardíaca en situaciones de alerta.' },
          { numeral: 'II.', text: 'El sistema parasimpático estimula la digestión y el reposo.' },
          { numeral: 'III.', text: 'El bulbo raquídeo controla funciones vitales como la respiración.' }
        ],
        questionTail: 'Marque la secuencia correcta:',
        options: ['VVV', 'VVF', 'FVV', 'VFV', 'FFV'],
        correctIndex: 0,
        explanation: 'Los tres enunciados describen correctamente funciones del SNA y del bulbo raquídeo.'
      },
      {
        id: 'q-ana-15',
        courseId: 'c-anatomia',
        topicId: 't-nervioso',
        pdfId: 'p-nervioso-1',
        originalNumber: 7,
        stem: '¿Cuál es el par craneal encargado de inervar el músculo recto lateral del ojo (movimiento de abducción)?',
        statements: [],
        questionTail: '',
        options: ['II (Óptico)', 'III (Oculomotor)', 'IV (Troclear)', 'VI (Abducens)', 'VII (Facial)'],
        correctIndex: 3,
        explanation: 'El VI par craneal (motor ocular externo o abducens) inerva el músculo recto lateral.'
      },
      {
        id: 'q-ana-16',
        courseId: 'c-anatomia',
        topicId: 't-nervioso',
        pdfId: 'p-nervioso-1',
        originalNumber: 8,
        stem: 'La región del cerebro conocida como "área de Broca" se relaciona principalmente con:',
        statements: [],
        questionTail: '',
        options: ['La comprensión auditiva', 'La articulación del lenguaje hablado', 'La regulación térmica', 'El olfato consciente', 'La memoria visual a corto plazo'],
        correctIndex: 1,
        explanation: 'El área de Broca, en el lóbulo frontal izquierdo, coordina la producción motora del habla.'
      },

      // --- ARITMÉTICA: Razones y Proporciones (8) ---
      {
        id: 'q-ari-1',
        courseId: 'c-aritmetica',
        topicId: 't-razones',
        pdfId: 'p-razones-1',
        originalNumber: 1,
        stem: 'Las edades de Ana y Bruno están en la relación de 3 a 5. Si dentro de 6 años la suma de sus edades será 52 años, ¿cuál es la edad actual de Ana?',
        statements: [],
        questionTail: '',
        options: ['12 años', '15 años', '18 años', '20 años', '25 años'],
        correctIndex: 1,
        explanation: 'Actualmente suman 52 − 12 = 40. Como 3k + 5k = 40, k = 5. Ana tiene 3(5) = 15 años.'
      },
      {
        id: 'q-ari-2',
        courseId: 'c-aritmetica',
        topicId: 't-razones',
        pdfId: 'p-razones-1',
        originalNumber: 2,
        stem: 'Dada una proporción geométrica continua de términos enteros positivos:',
        statements: [
          { numeral: 'I.', text: 'Los términos medios son iguales.' },
          { numeral: 'II.', text: 'El producto de los extremos equivale al cuadrado de la media proporcional.' },
          { numeral: 'III.', text: 'Si los extremos son 9 y 16, la media proporcional es 12.' }
        ],
        questionTail: 'Son correctas:',
        options: ['Solo I', 'Solo II', 'I y II', 'II y III', 'I, II y III'],
        correctIndex: 4,
        explanation: 'En a/b = b/c se cumple b² = a·c. Para 9 y 16, b = √144 = 12. Todas son ciertas.'
      },
      {
        id: 'q-ari-3',
        courseId: 'c-aritmetica',
        topicId: 't-razones',
        pdfId: 'p-razones-1',
        originalNumber: 3,
        stem: 'Halle la cuarta proporcional de 8, 12 y 10.',
        statements: [],
        questionTail: '',
        options: ['14', '15', '16', '18', '20'],
        correctIndex: 1,
        explanation: '8 / 12 = 10 / x → x = (12 × 10) / 8 = 15.'
      },
      {
        id: 'q-ari-4',
        courseId: 'c-aritmetica',
        topicId: 't-razones',
        pdfId: 'p-razones-1',
        originalNumber: 4,
        stem: 'La razón aritmética de dos números es 24 y su razón geométrica es 5/2. Calcule el número mayor.',
        statements: [],
        questionTail: '',
        options: ['32', '36', '40', '44', '48'],
        correctIndex: 2,
        explanation: 'Si a = 5k y b = 2k, entonces 5k − 2k = 24 → k = 8. El mayor es 5(8) = 40.'
      },
      {
        id: 'q-ari-5',
        courseId: 'c-aritmetica',
        topicId: 't-razones',
        pdfId: 'p-razones-1',
        originalNumber: 5,
        stem: 'Un padre reparte S/ 420 en forma directamente proporcional a las edades de sus tres hijos: 4, 6 y 11 años. ¿Cuánto recibe el mayor?',
        statements: [],
        questionTail: '',
        options: ['S/ 180', 'S/ 200', 'S/ 210', 'S/ 220', 'S/ 240'],
        correctIndex: 3,
        explanation: 'Suma de partes: 4 + 6 + 11 = 21. Valor de k = 420 / 21 = 20. El mayor recibe 11 × 20 = S/ 220.'
      },
      {
        id: 'q-ari-6',
        courseId: 'c-aritmetica',
        topicId: 't-razones',
        pdfId: 'p-razones-1',
        originalNumber: 6,
        stem: 'Si 6 pintores tardan 10 días en pintar un edificio trabajando al mismo ritmo, ¿cuántos días tardarán 15 pintores?',
        statements: [],
        questionTail: '',
        options: ['2 días', '3 días', '4 días', '5 días', '6 días'],
        correctIndex: 2,
        explanation: 'Es una magnitud inversamente proporcional: 6 × 10 = 15 × x → x = 60 / 15 = 4 días.'
      },
      {
        id: 'q-ari-7',
        courseId: 'c-aritmetica',
        topicId: 't-razones',
        pdfId: 'p-razones-1',
        originalNumber: 7,
        stem: 'Calcule la tercera diferencial de 28 y 21.',
        statements: [],
        questionTail: '',
        options: ['12', '13', '14', '15', '16'],
        correctIndex: 2,
        explanation: 'En una proporción aritmética continua: 28 − 21 = 21 − x → x = 14.'
      },
      {
        id: 'q-ari-8',
        courseId: 'c-aritmetica',
        topicId: 't-razones',
        pdfId: 'p-razones-1',
        originalNumber: 8,
        stem: 'En una mezcla de agua y alcohol hay 30 L en total en la relación de 2 a 3. ¿Cuántos litros de alcohol hay?',
        statements: [],
        questionTail: '',
        options: ['12 L', '15 L', '16 L', '18 L', '20 L'],
        correctIndex: 3,
        explanation: '2k + 3k = 30 → k = 6. Alcohol = 3(6) = 18 litros.'
      },

      // --- ARITMÉTICA: Conjuntos y Divisibilidad (8) ---
      {
        id: 'q-ari-9',
        courseId: 'c-aritmetica',
        topicId: 't-conjuntos',
        pdfId: 'p-conjuntos-1',
        originalNumber: 1,
        stem: 'En un aula de 50 estudiantes, 32 estudian Matemática, 26 estudian Física y 12 estudian ambos cursos. ¿Cuántos no estudian ninguno de estos dos cursos?',
        statements: [],
        questionTail: '',
        options: ['2', '4', '6', '8', '10'],
        correctIndex: 1,
        explanation: 'Por inclusión-exclusión: n(M ∪ F) = 32 + 26 − 12 = 46. No estudian ninguno: 50 − 46 = 4.'
      },
      {
        id: 'q-ari-10',
        courseId: 'c-aritmetica',
        topicId: 't-conjuntos',
        pdfId: 'p-conjuntos-1',
        originalNumber: 2,
        stem: 'Si el conjunto A = {2, 4, 6, 8}, evalúe las siguientes proposiciones:',
        statements: [
          { numeral: 'I.', text: 'El número de subconjuntos de A es 16.' },
          { numeral: 'II.', text: 'El número de subconjuntos propios de A es 15.' },
          { numeral: 'III.', text: '{4, 6} ∈ A.' }
        ],
        questionTail: 'Indique la secuencia de verdad (V o F):',
        options: ['VVV', 'VVF', 'VFV', 'FVV', 'VFF'],
        correctIndex: 1,
        explanation: 'n(A)=4 → subconjuntos = 2⁴ = 16, propios = 15. {4,6} es subconjunto (⊂), no elemento (∈), por eso III es falsa.'
      },
      {
        id: 'q-ari-11',
        courseId: 'c-aritmetica',
        topicId: 't-conjuntos',
        pdfId: 'p-conjuntos-1',
        originalNumber: 3,
        stem: '¿Cuál es el residuo al dividir 437 entre 9?',
        statements: [],
        questionTail: '',
        options: ['2', '3', '4', '5', '6'],
        correctIndex: 3,
        explanation: 'Por criterio del 9, sumamos cifras: 4 + 3 + 7 = 14. El residuo de 14 ÷ 9 es 5.'
      },
      {
        id: 'q-ari-12',
        courseId: 'c-aritmetica',
        topicId: 't-conjuntos',
        pdfId: 'p-conjuntos-1',
        originalNumber: 4,
        stem: 'Si el numeral 5a34 es múltiplo de 9, ¿cuál es el valor de "a"?',
        statements: [],
        questionTail: '',
        options: ['3', '4', '5', '6', '7'],
        correctIndex: 3,
        explanation: '5 + a + 3 + 4 = 12 + a debe ser múltiplo de 9. El único dígito posible es a = 6 (suma = 18).'
      },
      {
        id: 'q-ari-13',
        courseId: 'c-aritmetica',
        topicId: 't-conjuntos',
        pdfId: 'p-conjuntos-1',
        originalNumber: 5,
        stem: '¿Cuántos divisores positivos tiene el número 72?',
        statements: [],
        questionTail: '',
        options: ['8', '10', '12', '14', '16'],
        correctIndex: 2,
        explanation: '72 = 2³ × 3². Cantidad de divisores = (3 + 1)(2 + 1) = 4 × 3 = 12.'
      },
      {
        id: 'q-ari-14',
        courseId: 'c-aritmetica',
        topicId: 't-conjuntos',
        pdfId: 'p-conjuntos-1',
        originalNumber: 6,
        stem: 'Respecto a los números primos y compuestos, señale el valor de verdad:',
        statements: [
          { numeral: 'I.', text: 'El 2 es el único número primo par.' },
          { numeral: 'II.', text: 'El número 1 es considerado primo.' },
          { numeral: 'III.', text: 'Dos números son PESI si su único divisor común positivo es 1.' }
        ],
        questionTail: 'Marque la alternativa correcta:',
        options: ['VVV', 'VFV', 'VFF', 'FVV', 'FFV'],
        correctIndex: 1,
        explanation: 'I y III son verdaderas. El número 1 es la unidad y no es primo ni compuesto (II es falsa).'
      },
      {
        id: 'q-ari-15',
        courseId: 'c-aritmetica',
        topicId: 't-conjuntos',
        pdfId: 'p-conjuntos-1',
        originalNumber: 7,
        stem: '¿Cuál es el mínimo común múltiplo (MCM) de 12, 18 y 24?',
        statements: [],
        questionTail: '',
        options: ['36', '48', '60', '72', '96'],
        correctIndex: 3,
        explanation: '12 = 2²·3, 18 = 2·3², 24 = 2³·3. MCM = 2³ × 3² = 72.'
      },
      {
        id: 'q-ari-16',
        courseId: 'c-aritmetica',
        topicId: 't-conjuntos',
        pdfId: 'p-conjuntos-1',
        originalNumber: 8,
        stem: 'Si el conjunto B = {3x + 1; 16} es unitario, halle el valor de "x".',
        statements: [],
        questionTail: '',
        options: ['3', '4', '5', '6', '7'],
        correctIndex: 2,
        explanation: 'En un conjunto unitario sus elementos son iguales: 3x + 1 = 16 → 3x = 15 → x = 5.'
      }
    ];

    // Seed 2 compact sample attempts (yesterday + today) so stats & "Repasar falladas" look alive immediately
    const history = [
      {
        id: 'h-seed-2',
        createdAt: isoDaysAgo(0, 14, 15),
        title: 'Anatomía',
        courseIds: ['c-anatomia'],
        total: 5,
        correct: 4,
        wrong: 1,
        unanswered: 0,
        answers: [
          { questionId: 'q-ana-1', selectedIndex: 1, status: 'correct' },
          { questionId: 'q-ana-2', selectedIndex: 0, status: 'wrong' },
          { questionId: 'q-ana-3', selectedIndex: 2, status: 'correct' },
          { questionId: 'q-ana-4', selectedIndex: 2, status: 'correct' },
          { questionId: 'q-ana-9', selectedIndex: 1, status: 'correct' }
        ]
      },
      {
        id: 'h-seed-1',
        createdAt: isoDaysAgo(1, 19, 30),
        title: 'Aritmética',
        courseIds: ['c-aritmetica'],
        total: 5,
        correct: 3,
        wrong: 1,
        unanswered: 1,
        answers: [
          { questionId: 'q-ari-1', selectedIndex: 1, status: 'correct' },
          { questionId: 'q-ari-2', selectedIndex: 4, status: 'correct' },
          { questionId: 'q-ari-4', selectedIndex: 1, status: 'wrong' },
          { questionId: 'q-ari-9', selectedIndex: null, status: 'unanswered' },
          { questionId: 'q-ari-11', selectedIndex: 3, status: 'correct' }
        ]
      }
    ];

    return {
      version: 1,
      theme: 'light',
      lastCourseId: 'c-anatomia',
      courses,
      topics,
      pdfs,
      questions,
      history
    };
  }

  return { createInitialData };
})();

