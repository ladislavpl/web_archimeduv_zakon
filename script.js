document.addEventListener('DOMContentLoaded', () => {

  // === NAV TOGGLE ===
  const navToggle = document.getElementById('nav-toggle');
  const navLinks = document.querySelector('.nav-links');
  navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
  document.querySelectorAll('.nav-links a').forEach(a => {
    a.addEventListener('click', () => navLinks.classList.remove('open'));
  });

  // === SCROLL REVEAL ===
  const revealElements = document.querySelectorAll('.reveal-on-scroll');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const delay = entry.target.dataset.delay || 0;
        setTimeout(() => entry.target.classList.add('visible'), Number(delay));
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  revealElements.forEach(el => observer.observe(el));

  // === SCROLL TOP BUTTON ===
  const scrollTopBtn = document.getElementById('scroll-top');
  window.addEventListener('scroll', () => {
    scrollTopBtn.classList.toggle('visible', window.scrollY > 400);
  });
  scrollTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // === FACTS CAROUSEL ===
  const factsTrack = document.getElementById('facts-track');
  const factCards = factsTrack.querySelectorAll('.fact-card');
  const factsDotsContainer = document.getElementById('facts-dots');
  const factsPrev = document.getElementById('facts-prev');
  const factsNext = document.getElementById('facts-next');
  let currentFact = 0;

  factCards.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.classList.add('facts-dot');
    if (i === 0) dot.classList.add('active');
    dot.addEventListener('click', () => goToFact(i));
    factsDotsContainer.appendChild(dot);
  });

  function goToFact(index) {
    currentFact = index;
    factsTrack.style.transform = `translateX(-${index * 100}%)`;
    factsDotsContainer.querySelectorAll('.facts-dot').forEach((d, i) => d.classList.toggle('active', i === index));
    // Ensure the card is visible
    factCards[index].classList.add('visible');
  }

  factsPrev.addEventListener('click', () => goToFact((currentFact - 1 + factCards.length) % factCards.length));
  factsNext.addEventListener('click', () => goToFact((currentFact + 1) % factCards.length));
  // Auto-advance every 6s
  let factsInterval = setInterval(() => goToFact((currentFact + 1) % factCards.length), 6000);
  factsTrack.addEventListener('mouseenter', () => clearInterval(factsInterval));
  factsTrack.addEventListener('mouseleave', () => { factsInterval = setInterval(() => goToFact((currentFact + 1) % factCards.length), 6000); });

  // === SIMULATOR ===
  const simTank = document.getElementById('sim-tank');
  const tankWater = document.getElementById('tank-water');
  const tankLabel = document.getElementById('tank-label');
  const simResult = document.getElementById('sim-result');
  const simResetBtn = document.getElementById('sim-reset-btn');
  let currentLiquidDensity = 1000;
  let currentLiquidName = 'Voda';
  let droppedObjects = [];

  // Liquid selector
  document.querySelectorAll('.liquid-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.liquid-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentLiquidDensity = Number(btn.dataset.liquidDensity);
      currentLiquidName = btn.dataset.liquidName;
      // Update tank water style
      tankWater.className = 'tank-water';
      if (currentLiquidDensity === 800) tankWater.classList.add('oil');
      else if (currentLiquidDensity === 13534) tankWater.classList.add('mercury');
      // Re-simulate existing objects
      droppedObjects.forEach(obj => simulateObject(obj.el, obj.density, obj.name, obj.emoji));
      updateResult();
    });
  });

  // Drag & Drop
  document.querySelectorAll('.sim-object').forEach(obj => {
    obj.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', JSON.stringify({
        density: Number(obj.dataset.density),
        name: obj.dataset.name,
        emoji: obj.dataset.emoji
      }));
    });

    // Touch support
    obj.addEventListener('touchstart', (e) => {
      obj._touchData = { density: Number(obj.dataset.density), name: obj.dataset.name, emoji: obj.dataset.emoji };
    }, { passive: true });
  });

  simTank.addEventListener('dragover', (e) => e.preventDefault());
  simTank.addEventListener('drop', (e) => {
    e.preventDefault();
    const data = JSON.parse(e.dataTransfer.getData('text/plain'));
    addObjectToTank(data.density, data.name, data.emoji);
  });

  // Touch drop on tank
  simTank.addEventListener('touchend', (e) => {
    const touch = e.changedTouches[0];
    const rect = simTank.getBoundingClientRect();
    if (touch.clientX >= rect.left && touch.clientX <= rect.right && touch.clientY >= rect.top && touch.clientY <= rect.bottom) {
      // Find active touch object
      document.querySelectorAll('.sim-object').forEach(obj => {
        if (obj._touchData) {
          addObjectToTank(obj._touchData.density, obj._touchData.name, obj._touchData.emoji);
          obj._touchData = null;
        }
      });
    }
  });

  // Click to add (easier for mobile)
  document.querySelectorAll('.sim-object').forEach(obj => {
    obj.addEventListener('click', () => {
      addObjectToTank(Number(obj.dataset.density), obj.dataset.name, obj.dataset.emoji);
    });
  });

  function addObjectToTank(density, name, emoji) {
    // Remove existing objects with same name
    droppedObjects = droppedObjects.filter(o => {
      if (o.name === name) { o.el.remove(); return false; }
      return true;
    });

    const el = document.createElement('div');
    el.classList.add('sim-dropped-obj');
    el.textContent = emoji;
    el.style.top = '5%';
    // Offset position so objects don't overlap
    const offset = (droppedObjects.length % 5) * 15 - 30;
    el.style.left = `calc(50% + ${offset}px)`;
    simTank.appendChild(el);
    tankLabel.style.display = 'none';

    const objData = { el, density, name, emoji };
    droppedObjects.push(objData);

    // Animate after a short delay
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        simulateObject(el, density, name, emoji);
      });
    });

    updateResult();
  }

  function simulateObject(el, density, name, emoji) {
    const waterTop = 35; // % from top where water starts
    if (density < currentLiquidDensity) {
      // Floats - partially submerged
      const submersion = density / currentLiquidDensity;
      const pos = waterTop - (1 - submersion) * 10;
      el.style.top = pos + '%';
      el.style.animation = 'bobbing 3s ease-in-out infinite';
    } else if (density === currentLiquidDensity) {
      // Hovers mid-water
      el.style.top = (waterTop + 25) + '%';
      el.style.animation = 'bobbing 4s ease-in-out infinite';
    } else {
      // Sinks
      el.style.top = '78%';
      el.style.animation = 'none';
    }
  }

  function updateResult() {
    if (droppedObjects.length === 0) {
      simResult.innerHTML = '<div class="result-placeholder">Vyber předmět a kapalinu pro zobrazení výsledků</div>';
      return;
    }
    const last = droppedObjects[droppedObjects.length - 1];
    let behavior, explanation;
    if (last.density < currentLiquidDensity) {
      behavior = '⬆️ Plave na hladině!';
      explanation = `${last.name} (${last.density} kg/m³) má menší hustotu než ${currentLiquidName.toLowerCase()} (${currentLiquidDensity} kg/m³), takže vztlaková síla je větší než gravitace.`;
    } else if (last.density === currentLiquidDensity) {
      behavior = '↔️ Vznáší se ve kapalině!';
      explanation = `${last.name} (${last.density} kg/m³) má stejnou hustotu jako ${currentLiquidName.toLowerCase()} (${currentLiquidDensity} kg/m³), takže vztlaková síla přesně vyrovnává gravitaci.`;
    } else {
      behavior = '⬇️ Klesá ke dnu!';
      explanation = `${last.name} (${last.density} kg/m³) má větší hustotu než ${currentLiquidName.toLowerCase()} (${currentLiquidDensity} kg/m³), takže gravitace je silnější než vztlak.`;
    }
    simResult.innerHTML = `<div class="result-title">${behavior}</div><div class="result-detail">${explanation}</div>`;
  }

  simResetBtn.addEventListener('click', () => {
    droppedObjects.forEach(o => o.el.remove());
    droppedObjects = [];
    tankLabel.style.display = '';
    simResult.innerHTML = '<div class="result-placeholder">Vyber předmět a kapalinu pro zobrazení výsledků</div>';
  });

  // === QUIZ ===
  const quizQuestions = [
    {
      q: 'Co říká Archimédův zákon?',
      options: [
        'Těleso ponořené do kapaliny je nadlehčováno vztlakovou silou rovnou tíze vytlačené kapaliny',
        'Každá akce má stejnou a opačnou reakci',
        'Energie se nemůže vytvořit ani zničit',
        'Síla se rovná hmotnosti krát zrychlení'
      ],
      correct: 0,
      explanation: 'Archimédův zákon popisuje vztlakovou sílu – je rovna tíze kapaliny, kterou těleso vytlačí.'
    },
    {
      q: 'Co se stane, když hustota tělesa je menší než hustota kapaliny?',
      options: ['Těleso klesne ke dnu', 'Těleso plave na hladině', 'Těleso se rozpustí', 'Těleso zůstane přesně uprostřed'],
      correct: 1,
      explanation: 'Pokud je hustota tělesa menší, vztlaková síla převáží gravitaci a těleso plave!'
    },
    {
      q: 'Jaký je vzorec pro vztlakovou sílu?',
      options: ['F = m · a', 'F = ρ · g · V', 'E = m · c²', 'F = G · m₁ · m₂ / r²'],
      correct: 1,
      explanation: 'Fvz = ρ · g · V, kde ρ je hustota kapaliny, g gravitační zrychlení a V objem ponořené části.'
    },
    {
      q: 'Proč obrovská ocelová loď plave, i když je ocel těžší než voda?',
      options: [
        'Protože je natřená speciálním nátěrem',
        'Protože tvar lodi (dutý trup) vytlačuje velké množství vody',
        'Protože motory ji drží nad vodou',
        'Protože mořská voda je extra hustá'
      ],
      correct: 1,
      explanation: 'Dutý tvar trupu lodi způsobí, že celkový objem lodi je obrovský, a proto vytlačí spoustu vody. Vztlaková síla pak stačí loď udržet.'
    },
    {
      q: 'Proč v Mrtvém moři můžeš snadno ležet na hladině?',
      options: [
        'Protože je tam silný vítr',
        'Protože voda je tam velmi slaná a hustá',
        'Protože je tam nízká gravitace',
        'Protože tam neexistuje proud'
      ],
      correct: 1,
      explanation: 'Voda v Mrtvém moři má díky vysoké koncentraci solí hustotu asi 1 240 kg/m³ – lidské tělo s hustotou kolem 1 060 kg/m³ tedy snadno plave.'
    },
    {
      q: 'Jak ryby regulují svou hloubku ve vodě?',
      options: [
        'Pomocí plovacího měchýře – mění svůj objem',
        'Plavou rychleji nebo pomaleji',
        'Mění svou hmotnost',
        'Používají magnetické pole Země'
      ],
      correct: 0,
      explanation: 'Ryby nafukují nebo vypouštějí plovací měchýř, čímž mění svůj objem (a hustotu) a mohou se vznášet v libovolné hloubce.'
    }
  ];

  let currentQuestion = 0;
  let score = 0;
  const quizCard = document.getElementById('quiz-card');
  const quizResult = document.getElementById('quiz-result');
  const quizProgressBar = document.getElementById('quiz-progress-bar');
  const quizProgressText = document.getElementById('quiz-progress-text');

  function loadQuestion() {
    const q = quizQuestions[currentQuestion];
    document.getElementById('quiz-question').textContent = q.q;
    const optionsDiv = document.getElementById('quiz-options');
    optionsDiv.innerHTML = '';
    q.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.classList.add('quiz-option');
      btn.textContent = opt;
      btn.addEventListener('click', () => checkAnswer(i, btn));
      optionsDiv.appendChild(btn);
    });
    document.getElementById('quiz-feedback').className = 'quiz-feedback';
    document.getElementById('quiz-feedback').textContent = '';
    document.getElementById('quiz-next-btn').style.display = 'none';
    quizProgressBar.style.width = ((currentQuestion) / quizQuestions.length * 100) + '%';
    quizProgressText.textContent = `Otázka ${currentQuestion + 1} z ${quizQuestions.length}`;
  }

  function checkAnswer(index, btnEl) {
    const q = quizQuestions[currentQuestion];
    const options = document.querySelectorAll('.quiz-option');
    options.forEach(o => o.classList.add('disabled'));
    const feedback = document.getElementById('quiz-feedback');

    if (index === q.correct) {
      btnEl.classList.add('correct');
      feedback.className = 'quiz-feedback show correct-fb';
      feedback.textContent = '✅ Správně! ' + q.explanation;
      score++;
    } else {
      btnEl.classList.add('wrong');
      options[q.correct].classList.add('correct');
      feedback.className = 'quiz-feedback show wrong-fb';
      feedback.textContent = '❌ Špatně. ' + q.explanation;
    }

    if (currentQuestion < quizQuestions.length - 1) {
      document.getElementById('quiz-next-btn').style.display = 'inline-block';
    } else {
      setTimeout(showResult, 1500);
    }
  }

  document.getElementById('quiz-next-btn').addEventListener('click', () => {
    currentQuestion++;
    loadQuestion();
  });

  function showResult() {
    quizCard.style.display = 'none';
    document.querySelector('.quiz-progress').style.display = 'none';
    quizProgressText.style.display = 'none';
    quizResult.style.display = '';
    quizProgressBar.style.width = '100%';

    const pct = score / quizQuestions.length;
    let emoji, msg;
    if (pct === 1) { emoji = '🏆'; msg = 'Perfektní! Jsi opravdový fyzikální génius!'; }
    else if (pct >= 0.8) { emoji = '🌟'; msg = 'Výborně! Archimédés by byl hrdý!'; }
    else if (pct >= 0.5) { emoji = '👍'; msg = 'Dobrá práce! Zkus si projít látku znovu.'; }
    else { emoji = '📚'; msg = 'Nevadí! Přečti si stránku znovu a zkus to ještě jednou.'; }

    document.getElementById('result-emoji').textContent = emoji;
    document.getElementById('result-score').textContent = `${score} z ${quizQuestions.length}`;
    document.getElementById('result-message').textContent = msg;
  }

  document.getElementById('quiz-retry-btn').addEventListener('click', () => {
    currentQuestion = 0;
    score = 0;
    quizCard.style.display = '';
    document.querySelector('.quiz-progress').style.display = '';
    quizProgressText.style.display = '';
    quizResult.style.display = 'none';
    loadQuestion();
  });

  loadQuestion();
});
