// Enhanced Healthcare Chat Application with Real-time GPT-5 Integration
document.addEventListener("DOMContentLoaded", () => {
  // ---------- DOM ----------
  const screens = Array.from(document.querySelectorAll(".screen"));
  const backBtn = document.getElementById("back-btn");
  const nextBtn = document.getElementById("next-btn");
  const registerForm = document.getElementById("register-form");
  const nextRegisterBtn = document.querySelector(".next-register-btn");
  const languageButtons = document.querySelectorAll(".language-btn");
  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("message-input");
  const chatMessages = document.getElementById("chat-messages");
  const voiceBtn = document.getElementById("voice-btn");
  const doctorsListEl = document.getElementById("doctors-list");
  const caretakersListEl = document.getElementById("caretakers-list");
  const familyListEl = document.getElementById("family-list");
  const familyEmergencyEl = document.getElementById("family-emergency-contacts");
  const sosBtn = document.querySelector(".sos-btn");
  const familyViewBtn = document.querySelector(".family-view-btn");
  const specialistRecommendation = document.getElementById("specialist-recommendation");
  const realtimeAnalysis = document.getElementById("realtime-analysis");
  const severityFill = document.getElementById("severity-fill");
  const severityText = document.getElementById("severity-text");
  const urgencyIndicator = document.getElementById("urgency-indicator");
  const urgencyText = document.getElementById("urgency-text");

  // Screen index helpers
  const idx = (id) => screens.findIndex(s => s.id === id);
  const SPLASH = idx("splash-screen");
  const REGISTER = idx("register-screen");
  const LANGUAGE = idx("language-screen");
  const CHAT = idx("chat-screen");
  const DIAGNOSIS = idx("diagnosis-screen");
  const DOCTORS = idx("doctors-screen");
  const MAP = idx("map-screen");
  const CARETAKER = idx("caretaker-screen");
  const FAMILY = idx("family-screen");
  const EMERGENCY = idx("emergency-screen");

  // ---------- STATE ----------
  let currentIndex = 0;
  let currentLanguage = "english";
  let currentTranslations = {};
  let doctorsCache = [];
  let selectedDoctor = null;
  let map = null;
  let userLocation = null;
  let registrationComplete = false;
  let currentSpecialist = null;
  let isTyping = false;
  let currentDiagnosis = null;
  let realtimeAnalysisTimer = null;

  // Chat context for intelligent conversation
  let chatContext = [];
 
  // ---------- AUTO-TRANSITION SPLASH SCREEN ----------
  function autoTransitionSplash() {
    setTimeout(() => {
      if (currentIndex === SPLASH) {
        showScreen(REGISTER);
      }
    }, 5000); // 5 seconds
  }

  autoTransitionSplash();

  // ---------- ENHANCED UTIL FUNCTIONS ----------
  function showScreen(index) {
    screens.forEach((screen, i) => {
      screen.classList.toggle("active", i === index);
    });
    currentIndex = index;
    updateNavButtons();
    updateNavigationDots();
    handleScreenEnter(index);
  }

  function updateNavButtons() {
    const navigation = document.querySelector('.navigation');
    if (currentIndex === SPLASH) {
      navigation.style.display = 'none';
    } else {
      navigation.style.display = 'flex';
    }

    backBtn.disabled = currentIndex === 0;
    nextBtn.disabled = currentIndex === screens.length - 1;
  }

  function updateNavigationDots() {
    const dots = document.querySelectorAll('.nav-dots .dot');
    dots.forEach((dot, i) => {
      dot.classList.toggle('active', i === currentIndex);
    });
  }

  function jumpTo(id) {
    const i = idx(id);
    if (i !== -1) showScreen(i);
  }

  function handleScreenEnter(index) {
    if (index === CHAT) {
      chatInput.focus();
      updateAIWelcomeMessage();
      getUserLocation();
    } else if (index === DIAGNOSIS) {
      loadDiagnosis();
    } else if (index === DOCTORS) {
      loadDoctors();
    } else if (index === MAP) {
      initializeMap();
    } else if (index === CARETAKER) {
      loadCaretakers();
    } else if (index === FAMILY) {
      loadFamilyMembers();
    } else if (index === EMERGENCY) {
      loadFamilyEmergencyContacts();
    }
  }

  // ---------- GEOLOCATION ----------
  function getUserLocation() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          userLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          console.log("User location obtained:", userLocation);
        },
        (error) => {
          console.warn("Geolocation error:", error);
          // Use default location (Delhi) if geolocation fails
          userLocation = { lat: 28.6139, lng: 77.2090 };
        }
      );
    } else {
      console.warn("Geolocation not supported");
      userLocation = { lat: 28.6139, lng: 77.2090 };
    }
  }

  // ---------- ENHANCED REGISTRATION ----------
  registerForm?.addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = new FormData(registerForm);
    const data = {
      username: formData.get("username"),
      phone_number: formData.get("phone_number")
    };

    clearStatusMessages();

    try {
      showLoadingState(registerForm, true);

      const response = await fetch("/register", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(data)
      });

      const result = await response.json();

      if (result.success) {
        registrationComplete = true;

        // Hide register button, show next button with animation
        const registerBtn = registerForm.querySelector('button[type="submit"]');
        registerBtn.style.display = 'none';
        nextRegisterBtn.style.display = 'inline-block';
        nextRegisterBtn.classList.add('show');

        showStatusMessage(registerForm, 'Registration successful! Click Next to continue.', 'success');
      } else {
        showStatusMessage(registerForm, result.message || 'Registration failed. Please try again.', 'error');
      }
    } catch (error) {
      console.error("Registration error:", error);
      showStatusMessage(registerForm, 'Network error. Please check your connection and try again.', 'error');
    } finally {
      showLoadingState(registerForm, false);
    }
  });

  nextRegisterBtn?.addEventListener("click", () => {
    if (registrationComplete) {
      showScreen(LANGUAGE);
    }
  });

  // ---------- LANGUAGE HANDLING ----------
  languageButtons.forEach(btn => {
    btn.addEventListener("click", async () => {
      const language = btn.getAttribute("data-lang");

      languageButtons.forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');

      await applyLanguage(language);

      setTimeout(() => {
        showScreen(CHAT);
      }, 500);
    });
  });

  async function applyLanguage(lang) {
    currentLanguage = lang;

    try {
      await fetch("/set_language", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({ language: lang })
      });

      const res = await fetch(`/get_translations/${lang}`);
      const data = await res.json();
      currentTranslations = data?.translations || {};

      document.querySelectorAll("[data-translate]").forEach(node => {
        const key = node.getAttribute("data-translate");
        const val = currentTranslations[key];
        if (!val) return;

        if (node.tagName === "INPUT" || node.tagName === "TEXTAREA") {
          node.placeholder = val;
        } else {
          node.textContent = val;
        }
      });

      setVoiceForLanguage(currentLanguage);
      updateRecognizerLang();
    } catch (error) {
      console.error("Language application error:", error);
    }
  }

  function updateAIWelcomeMessage() {
    const welcomeEl = document.querySelector('.ai-welcome');
    if (welcomeEl && currentTranslations.ai_welcome) {
      welcomeEl.textContent = currentTranslations.ai_welcome;
    }
  }

  // ---------- REAL-TIME CHAT FUNCTIONALITY ----------
  function addMessage(role, text, animate = false) {
    const wrapper = document.createElement("div");
    wrapper.className = `message ${role}`;
    const bubble = document.createElement("div");
    bubble.className = "message-content";

    if (animate && role === 'ai') {
      bubble.innerHTML = '<div class="typing-indicator"><span></span><span></span><span></span></div>';
      wrapper.appendChild(bubble);
      chatMessages.appendChild(wrapper);
      chatMessages.scrollTop = chatMessages.scrollHeight;

      setTimeout(() => {
        typewriterEffect(bubble, text);
      }, 1000);
    } else {
      bubble.textContent = text;
      wrapper.appendChild(bubble);
      chatMessages.appendChild(wrapper);
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    return wrapper;
  }

  function typewriterEffect(element, text) {
    element.innerHTML = '';
    let index = 0;

    function typeChar() {
      if (index < text.length) {
        element.textContent += text.charAt(index);
        index++;
        setTimeout(typeChar, 30);
      }
    }

    typeChar();
  }

  function aiSay(text, aiResponse = null) {
    addMessage("ai", text, true);
    speak(text);

    if (aiResponse) {
      setTimeout(() => {
        showRealtimeAnalysis(aiResponse);
        if (aiResponse.recommended_doctor) {
          showDoctorRecommendation(aiResponse.recommended_doctor, aiResponse.specialist);
        }
      }, 1500);
    }
  }

  function showRealtimeAnalysis(aiResponse) {
    if (!aiResponse) return;

    const severity = aiResponse.severity_score || 5;
    const urgency = aiResponse.urgency || 'routine';
    const riskFactors = aiResponse.risk_factors || [];
    const immediateActions = aiResponse.immediate_actions || [];

    realtimeAnalysis.style.display = 'block';

    const severityPercentage = (severity / 10) * 100;
    severityFill.style.width = `${severityPercentage}%`;

    if (severity <= 3) {
      severityFill.style.background = 'linear-gradient(135deg, #27AE60, #2ECC71)';
      severityText.textContent = `Low Risk (${severity}/10)`;
      severityText.style.color = '#27AE60';
    } else if (severity <= 6) {
      severityFill.style.background = 'linear-gradient(135deg, #F39C12, #E67E22)';
      severityText.textContent = `Moderate Risk (${severity}/10)`;
      severityText.style.color = '#F39C12';
    } else if (severity <= 8) {
      severityFill.style.background = 'linear-gradient(135deg, #E67E22, #D35400)';
      severityText.textContent = `High Risk (${severity}/10)`;
      severityText.style.color = '#E67E22';
    } else {
      severityFill.style.background = 'linear-gradient(135deg, #E74C3C, #C0392B)';
      severityText.textContent = `Critical (${severity}/10)`;
      severityText.style.color = '#E74C3C';
    }

    const urgencyConfig = {
      'immediate': {
        icon: 'fas fa-ambulance',
        color: '#E74C3C',
        text: 'URGENT: Seek immediate medical attention',
        pulse: true
      },
      'within 24 hours': {
        icon: 'fas fa-clock',
        color: '#F39C12',
        text: 'Important: Consult doctor within 24 hours',
        pulse: false
      },
      'within a week': {
        icon: 'fas fa-calendar-week',
        color: '#3498DB',
        text: 'Schedule appointment this week',
        pulse: false
      },
      'routine': {
        icon: 'fas fa-calendar-check',
        color: '#27AE60',
        text: 'Routine consultation recommended',
        pulse: false
      }
    };

    const config = urgencyConfig[urgency] || urgencyConfig['routine'];
    urgencyIndicator.innerHTML = `<i class="${config.icon}" style="color: ${config.color}"></i> <span id="urgency-text">${config.text}</span>`;

    if (config.pulse) {
      urgencyIndicator.style.animation = 'urgentPulse 1s infinite';
    } else {
      urgencyIndicator.style.animation = 'none';
    }

    if (riskFactors.length > 0) {
      const riskFactorsEl = document.createElement('div');
      riskFactorsEl.className = 'risk-factors-display';
      riskFactorsEl.innerHTML = `
        <div class="risk-title">⚠ Risk Factors Identified:</div>
        ${riskFactors.map(factor => `<div class="risk-item">• ${factor}</div>`).join('')}
      `;
      realtimeAnalysis.appendChild(riskFactorsEl);
    }

    if (immediateActions.length > 0) {
      const actionsEl = document.createElement('div');
      actionsEl.className = 'immediate-actions-display';
      actionsEl.innerHTML = `
        <div class="actions-title">🏥 Immediate Actions:</div>
        ${immediateActions.map(action => `<div class="action-item">• ${action}</div>`).join('')}
      `;
      realtimeAnalysis.appendChild(actionsEl);
    }
  }

  function showDoctorRecommendation(doctor, specialist) {
    if (!doctor) return;

    const doctorNameEl = document.getElementById("recommended-doctor-name");
    const doctorDetailsEl = document.getElementById("recommended-doctor-details");

    doctorNameEl.textContent = doctor.name || 'Dr. Recommended Specialist';
    doctorDetailsEl.innerHTML = `
      <div class="doctor-specialty">${specialist || doctor.specialty || 'Specialist'}</div>
      <div class="doctor-hospital">${doctor.hospital || 'Hospital'}</div>
      <div class="doctor-rating">⭐ ${doctor.rating || '4.5'} • ${doctor.experience || 'Experienced'}</div>
      <div class="doctor-distance">📍 ${doctor.distance || 'Nearby'}</div>
    `;

    selectedDoctor = doctor;

    specialistRecommendation.style.display = 'block';
    specialistRecommendation.scrollIntoView({ behavior: 'smooth' });
  }

  chatInput?.addEventListener('input', (e) => {
    const message = e.target.value.trim();

    if (message.length > 10) {
      if (realtimeAnalysisTimer) {
        clearTimeout(realtimeAnalysisTimer);
      }

      realtimeAnalysisTimer = setTimeout(() => {
        performRealtimeAnalysis(message);
      }, 1000);
    }
  });

  async function performRealtimeAnalysis(message) {
    try {
      const existingRiskFactors = realtimeAnalysis.querySelector('.risk-factors-display');
      const existingActions = realtimeAnalysis.querySelector('.immediate-actions-display');
      if (existingRiskFactors) existingRiskFactors.remove();
      if (existingActions) existingActions.remove();

      realtimeAnalysis.style.display = 'block';
      severityText.textContent = 'AI analyzing symptoms...';
      severityText.style.color = '#3498DB';
      urgencyText.textContent = 'Real-time assessment in progress...';

      severityFill.style.width = '50%';
      severityFill.style.background = 'linear-gradient(135deg, #3498DB, #5DADE2)';

      const response = await fetch("/chat", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
          message: message,
          location: userLocation,
          realtime: true
        })
      });

      const data = await response.json();

      if (data.severity_score !== undefined) {
        setTimeout(() => {
          showRealtimeAnalysis(data);
        }, 500);
      }

    } catch (error) {
      console.error("Real-time analysis error:", error);
      severityText.textContent = 'Analysis temporarily unavailable';
      urgencyText.textContent = 'Please submit your message for full analysis';
    }
  }

  chatForm?.addEventListener("submit", async (e) => {
    e.preventDefault();

    const message = chatInput.value.trim();
    if (!message || isTyping) return;

    addMessage("user", message);
    chatInput.value = "";
    isTyping = true;

    if (realtimeAnalysisTimer) {
      clearTimeout(realtimeAnalysisTimer);
    }

    const typingWrapper = addMessage("ai", "", false);
    const typingIndicator = document.createElement("div");
    typingIndicator.className = "typing-indicator-enhanced";
    typingIndicator.innerHTML = `
      <div class="typing-dots">
        <span></span><span></span><span></span>
      </div>
      <span class="typing-text">${currentTranslations.ai_thinking || 'AI Doctor is analyzing your symptoms...'}</span>
    `;
    typingWrapper.querySelector('.message-content').appendChild(typingIndicator);

    try {
      const response = await fetch("/chat", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
          message: message,
          location: userLocation
        })
      });

      const data = await response.json();

      chatMessages.removeChild(typingWrapper);

      if (data.response) {
        aiSay(data.response, data);

        chatContext.push({ role: "user", content: message });
        chatContext.push({ role: "assistant", content: data.response });
      } else {
        aiSay("I'm sorry, I couldn't process your request right now. Please try again.");
      }

    } catch (error) {
      console.error("Chat error:", error);
      chatMessages.removeChild(typingWrapper);
      aiSay("I'm experiencing some technical difficulties. Please try again later.");
    } finally {
      isTyping = false;
    }
  });

  // ---------- DIAGNOSIS SCREEN ----------
  async function loadDiagnosis() {
    try {
      const response = await fetch("/diagnosis");
      const data = await response.json();

      if (data.diagnosis) {
        currentDiagnosis = data.diagnosis;
        displayDiagnosis(data.diagnosis);
      } else {
        showScreen(CHAT);
      }
    } catch (error) {
      console.error("Diagnosis load error:", error);
    }
  }

  function displayDiagnosis(diagnosis) {
    const symptomsEl = document.getElementById("symptoms-summary");
    symptomsEl.innerHTML = `
      <div class="symptom-item">
        <strong>Latest Symptoms:</strong> ${diagnosis.latest_symptoms}
      </div>
      <div class="severity-info">
        <strong>Severity Level:</strong> ${diagnosis.severity_score}/10
      </div>
      <div class="urgency-info">
        <strong>Urgency:</strong> ${diagnosis.urgency}
      </div>
    `;

    const actionsEl = document.getElementById("recommended-actions");
    if (diagnosis.recommended_doctor) {
      actionsEl.innerHTML = `
        <div class="recommended-doctor">
          <h5>Recommended Doctor:</h5>
          <div class="doctor-info">
            <strong>${diagnosis.recommended_doctor.name}</strong><br>
            ${diagnosis.recommended_doctor.hospital}<br>
            ⭐ ${diagnosis.recommended_doctor.rating} • ${diagnosis.recommended_doctor.experience}
          </div>
        </div>
        <div class="specialist-info">
          <strong>Specialist Type:</strong> ${diagnosis.recommended_specialist}
        </div>
      `;
    }

    const questionsEl = document.getElementById("follow-up-questions");
    if (diagnosis.follow_up_questions && diagnosis.follow_up_questions.length > 0) {
      questionsEl.innerHTML = diagnosis.follow_up_questions.map(question =>
        `<div class="question-item">• ${question}</div>`
      ).join('');
    }
  }

  document.getElementById("view-doctors-btn")?.addEventListener("click", () => {
    showScreen(DOCTORS);
  });

  document.getElementById("continue-chat-btn")?.addEventListener("click", () => {
    showScreen(CHAT);
  });

  // ---------- ENHANCED VOICE FEATURES ----------
  let selectedVoice = null;
  let recognition = null;
  let isRecording = false;

  function getLangCodeFor(lang) {
    const map = {
      english: "en-IN",
      hindi: "hi-IN",
      telugu: "te-IN",
      kannada: "kn-IN",
      malayalam: "ml-IN",
      tamil: "ta-IN"
    };
    return map[lang] || "en-IN";
  }

  function setVoiceForLanguage(lang) {
    const voices = window.speechSynthesis.getVoices();
    const langCode = getLangCodeFor(lang);
    selectedVoice = voices.find(v => v.lang.includes(langCode.split('-')[0])) || voices[0];
  }

  function speak(text) {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }
      utterance.rate = 0.9;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    }
  }

  function updateRecognizerLang() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = getLangCodeFor(currentLanguage);

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        chatInput.value = transcript;
        voiceBtn.classList.remove('recording');
        isRecording = false;
      };

      recognition.onerror = () => {
        voiceBtn.classList.remove('recording');
        isRecording = false;
      };

      recognition.onend = () => {
        voiceBtn.classList.remove('recording');
        isRecording = false;
      };
    }
  }

  voiceBtn?.addEventListener("click", () => {
    if (recognition) {
      if (isRecording) {
        recognition.stop();
      } else {
        recognition.start();
        voiceBtn.classList.add('recording');
        isRecording = true;
      }
    }
  });

  window.speechSynthesis.onvoiceschanged = () => {
    setVoiceForLanguage(currentLanguage);
  };

  // ---------- ENHANCED DOCTORS FUNCTIONALITY ----------
  async function loadDoctors(specialty = 'all') {
    try {
      const response = await fetch(`/doctors?specialty=${specialty}`);
      const data = await response.json();
      doctorsCache = data.doctors || [];
      renderDoctors(doctorsCache);
    } catch (error) {
      console.error("Doctors load error:", error);
      doctorsCache = [];
      renderDoctors([]);
    }
  }

  function renderDoctors(doctors) {
    if (!doctorsListEl) return;

    if (doctors.length === 0) {
      doctorsListEl.innerHTML = '<div class="no-results">No doctors found for the selected specialty.</div>';
      return;
    }

    doctorsListEl.innerHTML = doctors.map(doctor => `
      <div class="doctor-card glass-effect" data-doctor-id="${doctor.id}">
        <div class="doctor-image">
          <img src="${doctor.image || 'https://pixabay.com/get/g0535eecfa859409438416210f4f6612572a2357212d1b9ca5c7dc483eedbee8199bb420e0db86c50674555164a66fff51d4c18559ef3b9cfa82dfe653f460a7d_1280.jpg'}" alt="${doctor.name}" />
        </div>
        <div class="doctor-info">
          <h4 class="doctor-name">${doctor.name}</h4>
          <div class="doctor-specialty">${doctor.specialty}</div>
          <div class="doctor-hospital">🏥 ${doctor.hospital}</div>
          <div class="doctor-stats">
            <span class="rating">⭐ ${doctor.rating}</span>
            <span class="experience">👨‍⚕ ${doctor.experience}</span>
            <span class="distance">📍 ${doctor.distance}</span>
          </div>
          <div class="consultation-fee">💰 ₹${doctor.consultation_fee}</div>
          ${doctor.online_consultation ? '<div class="online-badge">🌐 Online Available</div>' : ''}
        </div>
        <div class="doctor-actions">
          <button class="btn btn-primary btn-sm book-appointment" data-doctor-id="${doctor.id}">
            📅 Book
          </button>
          <button class="btn btn-outline-primary btn-sm call-doctor" data-phone="${doctor.phone}">
            📞 Call
          </button>
          ${doctor.online_consultation ? `
            <button class="btn btn-outline-primary btn-sm video-consultation" data-doctor-id="${doctor.id}">
              📹 Video
            </button>
          ` : ''}
          <button class="btn btn-outline-secondary btn-sm view-location" data-doctor-id="${doctor.id}">
            📍 Map
          </button>
        </div>
      </div>
    `).join('');

    addDoctorActionListeners();
  }

  function addDoctorActionListeners() {
    document.querySelectorAll('.book-appointment').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const doctorId = e.target.getAttribute('data-doctor-id');
        openAppointmentModal(doctorId);
      });
    });

    document.querySelectorAll('.call-doctor').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const phone = e.target.getAttribute('data-phone');
        window.open(`tel:${phone}`, '_self');
      });
    });

    document.querySelectorAll('.video-consultation').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const doctorId = e.target.getAttribute('data-doctor-id');
        startVideoConsultation(doctorId);
      });
    });

    document.querySelectorAll('.view-location').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const doctorId = e.target.getAttribute('data-doctor-id');
        viewDoctorLocation(doctorId);
      });
    });
  }

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      const specialty = e.target.getAttribute('data-specialty');
      loadDoctors(specialty);
    });
  });

  function openAppointmentModal(doctorId) {
    const doctor = doctorsCache.find(d => d.id == doctorId);
    if (!doctor) return;

    selectedDoctor = doctor;

    document.querySelector('#appointmentModal .modal-title').textContent = `Book Appointment with ${doctor.name}`;

    const timeSelect = document.querySelector('#appointmentModal select[name="time"]');
    timeSelect.innerHTML = '<option value="">Choose time slot</option>' +
      doctor.available_slots.map(slot => `<option value="${slot}">${slot}</option>`).join('');

    const dateInput = document.querySelector('#appointmentModal input[name="date"]');
    dateInput.min = new Date().toISOString().split('T')[0];

    const consultationTypeSelect = document.querySelector('#appointmentModal select[name="consultation_type"]');
    consultationTypeSelect.addEventListener('change', (e) => {
      const onlineOptions = document.getElementById('online-options');
      onlineOptions.style.display = e.target.value === 'online' ? 'block' : 'none';
    });

    const modal = new bootstrap.Modal(document.getElementById('appointmentModal'));
    modal.show();
  }

  document.getElementById('confirm-appointment')?.addEventListener('click', async () => {
    const form = document.getElementById('appointment-form');
    const formData = new FormData(form);

    const appointmentData = {
      doctor_id: selectedDoctor.id,
      doctor_name: selectedDoctor.name,
      date: formData.get('date'),
      time: formData.get('time'),
      consultation_type: formData.get('consultation_type'),
      symptoms: formData.get('symptoms'),
      special_requirements: formData.get('special_requirements')
    };

    try {
      const response = await fetch('/book_appointment', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(appointmentData)
      });

      const result = await response.json();

      if (result.success) {
        const modal = bootstrap.Modal.getInstance(document.getElementById('appointmentModal'));
        modal.hide();

        showStatusMessage(document.body, 'Appointment booked successfully!', 'success');

        setTimeout(() => {
          showScreen(DIAGNOSIS);
        }, 2000);
      } else {
        showStatusMessage(form, result.message || 'Failed to book appointment', 'error');
      }
    } catch (error) {
      console.error('Appointment booking error:', error);
      showStatusMessage(form, 'Network error. Please try again.', 'error');
    }
  });

  document.getElementById("book-appointment-btn")?.addEventListener("click", () => {
    if (selectedDoctor) {
      openAppointmentModal(selectedDoctor.id);
    }
  });

  document.getElementById("view-doctor-profile")?.addEventListener("click", () => {
    if (selectedDoctor) {
      showScreen(DOCTORS);
      setTimeout(() => {
        const doctorCard = document.querySelector(`[data-doctor-id="${selectedDoctor.id}"]`);
        if (doctorCard) {
          doctorCard.scrollIntoView({ behavior: 'smooth' });
          doctorCard.classList.add('highlighted');
        }
      }, 500);
    }
  });

  function startVideoConsultation(doctorId) {
    showStatusMessage(document.body, 'Starting video consultation...', 'info');
  }

  function viewDoctorLocation(doctorId) {
    const doctor = doctorsCache.find(d => d.id == doctorId);
    if (doctor) {
      selectedDoctor = doctor;
      showScreen(MAP);
    }
  }

  // ---------- ENHANCED MAP FUNCTIONALITY ----------
  function initializeMap() {
    if (map) {
      map.remove();
    }

    const mapContainer = document.getElementById('doctor-map');
    if (!mapContainer) return;

    const defaultCenter = userLocation || { lat: 28.6139, lng: 77.2090 };

    map = L.map('doctor-map').setView([defaultCenter.lat, defaultCenter.lng], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    if (userLocation) {
      const userMarker = L.marker([userLocation.lat, userLocation.lng])
        .bindPopup('Your Location')
        .addTo(map);

      const userIcon = L.divIcon({
        html: '<i class="fas fa-user-circle" style="color: #E74C3C; font-size: 24px;"></i>',
        iconSize: [24, 24],
        className: 'custom-div-icon'
      });
      userMarker.setIcon(userIcon);
    }

    addDoctorMarkers();
    addMapControls();
  }

  function addDoctorMarkers() {
    if (!doctorsCache || doctorsCache.length === 0) {
      loadDoctors().then(() => addDoctorMarkers());
      return;
    }

    let nearbyCount = 0;
    let closestDistance = Infinity;

    doctorsCache.forEach(doctor => {
      if (doctor.location) {
        const marker = L.marker([doctor.location.lat, doctor.location.lng])
          .bindPopup(`
            <div class="map-popup">
              <h6>${doctor.name}</h6>
              <p>${doctor.specialty}</p>
              <p>🏥 ${doctor.hospital}</p>
              <p>⭐ ${doctor.rating} • ${doctor.experience}</p>
              <p>💰 ₹${doctor.consultation_fee}</p>
              <div class="popup-actions">
                <button class="btn btn-sm btn-primary" onclick="openAppointmentModal(${doctor.id})">Book</button>
                <button class="btn btn-sm btn-outline-primary" onclick="window.open('tel:${doctor.phone}')">Call</button>
              </div>
            </div>
          `)
          .addTo(map);

        const doctorIcon = L.divIcon({
          html: '<i class="fas fa-user-md" style="color: #2E8B57; font-size: 20px;"></i>',
          iconSize: [20, 20],
          className: 'custom-div-icon'
        });
        marker.setIcon(doctorIcon);

        if (userLocation) {
          const distance = calculateDistance(
            userLocation.lat, userLocation.lng,
            doctor.location.lat, doctor.location.lng
          );

          if (distance <= 5) nearbyCount++;
          if (distance < closestDistance) closestDistance = distance;
        }

        if (selectedDoctor && selectedDoctor.id === doctor.id) {
          marker.openPopup();
          map.setView([doctor.location.lat, doctor.location.lng], 15);
        }
      }
    });

    updateLocationStats(nearbyCount, closestDistance);
  }

  function calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  function updateLocationStats(nearbyCount, closestDistance) {
    const nearbyEl = document.getElementById('nearby-doctors');
    const distanceEl = document.getElementById('closest-distance');

    if (nearbyEl) nearbyEl.textContent = `${nearbyCount} nearby doctors`;
    if (distanceEl && closestDistance !== Infinity) {
      distanceEl.textContent = `${closestDistance.toFixed(1)} km to closest`;
    }
  }

  function addMapControls() {
    document.getElementById('locate-me-btn')?.addEventListener('click', () => {
      if (userLocation && map) {
        map.setView([userLocation.lat, userLocation.lng], 15);
      } else {
        getUserLocation();
      }
    });

    document.getElementById('show-route-btn')?.addEventListener('click', () => {
      if (selectedDoctor && selectedDoctor.location && userLocation && map) {
        showRoute(userLocation, selectedDoctor.location);
      }
    });

    document.getElementById('specialty-filter')?.addEventListener('change', (e) => {
      const specialty = e.target.value;
      filterMapMarkers(specialty);
    });
  }

  function showRoute(start, end) {
    if (map.routingControl) {
      map.removeControl(map.routingControl);
    }

    map.routingControl = L.Routing.control({
      waypoints: [
        L.latLng(start.lat, start.lng),
        L.latLng(end.lat, end.lng)
      ],
      routeWhileDragging: false,
      addWaypoints: false,
      createMarker: function() { return null; }
    }).addTo(map);
  }

  function filterMapMarkers(specialty) {
    // Filtering logic placeholder
  }

  function showStatusMessage(container, message, type) {
    const statusDiv = document.createElement('div');
    statusDiv.className = `alert alert-${type === 'error' ? 'danger' : type} status-message`;
    statusDiv.textContent = message;

    container.appendChild(statusDiv);

    setTimeout(() => {
      if (statusDiv.parentNode) {
        statusDiv.parentNode.removeChild(statusDiv);
      }
    }, 5000);
  }

  function clearStatusMessages() {
    document.querySelectorAll('.status-message').forEach(msg => {
      if (msg.parentNode) {
        msg.parentNode.removeChild(msg);
      }
    });
  }

  function showLoadingState(form, isLoading) {
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) {
      if (isLoading) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
      } else {
        submitBtn.disabled = false;
        submitBtn.innerHTML = submitBtn.getAttribute('data-translate') === 'register' ? 'Register' : 'Submit';
      }
    }
  }

  // ---------- REMAINING FUNCTIONALITY ----------
  async function loadCaretakers() {
    try {
      const response = await fetch("/caretakers");
      const data = await response.json();
      renderCaretakers(data.caretakers || []);
    } catch (error) {
      console.error("Caretakers load error:", error);
    }
  }

  function renderCaretakers(caretakers) {
    if (!caretakersListEl) return;

    caretakersListEl.innerHTML = caretakers.map(caretaker => `
      <div class="caretaker-card glass-effect">
        <img src="${caretaker.image}" alt="${caretaker.name}" class="caretaker-image" />
        <div class="caretaker-info">
          <h4>${caretaker.name}</h4>
          <p>📋 ${caretaker.specialization}</p>
          <p>⭐ ${caretaker.rating} • ${caretaker.experience}</p>
          <p>💰 ₹${caretaker.hourly_rate}/hour</p>
          <p>📍 ${caretaker.distance}</p>
          <p>🗣 ${caretaker.languages.join(', ')}</p>
        </div>
        <div class="caretaker-actions">
          <button class="btn btn-primary" onclick="window.open('tel:${caretaker.phone}')">
            📞 Call
          </button>
          <button class="btn btn-outline-primary">
            📅 Book
          </button>
        </div>
      </div>
    `).join('');
  }

  async function loadFamilyMembers() {
    try {
      const response = await fetch("/family_members");
      const data = await response.json();
      renderFamilyMembers(data.family_members || []);
    } catch (error) {
      console.error("Family members load error:", error);
    }
  }

  function renderFamilyMembers(members) {
    if (!familyListEl) return;

    familyListEl.innerHTML = members.map(member => `
      <div class="family-card glass-effect">
        <div class="family-info">
          <h4>${member.name}</h4>
          <p>👥 ${member.relationship}</p>
          <p>🎂 ${member.age} years old</p>
          <p>📞 ${member.phone}</p>
          ${member.emergency_contact ? '<span class="emergency-badge">🚨 Emergency Contact</span>' : ''}
        </div>
        <div class="family-actions">
          <button class="btn btn-outline-primary" onclick="window.open('tel:${member.phone}')">
            📞 Call
          </button>
        </div>
      </div>
    `).join('');
  }

  function loadFamilyEmergencyContacts() {
    loadFamilyMembers().then(() => {
      const emergencyContacts = Array.from(familyListEl.querySelectorAll('.family-card'))
        .filter(card => card.querySelector('.emergency-badge'));

      if (familyEmergencyEl) {
        familyEmergencyEl.innerHTML = emergencyContacts.length > 0 ?
          '<h4>Family Emergency Contacts</h4>' + emergencyContacts.map(card => card.outerHTML).join('') :
          '<p>No family emergency contacts added yet.</p>';
      }
    });
  }

  document.getElementById('save-family-member')?.addEventListener('click', async () => {
    const form = document.getElementById('add-family-form');
    const formData = new FormData(form);

    const memberData = {
      name: formData.get('name'),
      relationship: formData.get('relationship'),
      age: parseInt(formData.get('age')),
      phone: formData.get('phone'),
      emergency_contact: formData.get('emergency_contact') === 'on'
    };

    try {
      const response = await fetch('/add_family_member', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(memberData)
      });

      const result = await response.json();

      if (result.success) {
        const modal = bootstrap.Modal.getInstance(document.getElementById('addFamilyModal'));
        modal.hide();
        form.reset();
        loadFamilyMembers();
        showStatusMessage(document.body, 'Family member added successfully!', 'success');
      } else {
        showStatusMessage(form, result.message || 'Failed to add family member', 'error');
      }
    } catch (error) {
      console.error('Add family member error:', error);
      showStatusMessage(form, 'Network error. Please try again.', 'error');
    }
  });

  document.querySelectorAll('.emergency-call-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const number = e.target.getAttribute('data-number') || e.target.closest('[data-number]')?.getAttribute('data-number');
      if (number) {
        window.open(`tel:${number}`, '_self');
      }
    });
  });

  sosBtn?.addEventListener("click", () => showScreen(EMERGENCY));
  familyViewBtn?.addEventListener("click", () => showScreen(FAMILY));

  backBtn?.addEventListener("click", () => {
    if (currentIndex > 0) {
      showScreen(currentIndex - 1);
    }
  });

  nextBtn?.addEventListener("click", () => {
    if (currentIndex < screens.length - 1) {
      showScreen(currentIndex + 1);
    }
  });

  updateNavButtons();
  updateNavigationDots();

  if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = () => {
      setVoiceForLanguage(currentLanguage);
    };
  }

  updateRecognizerLang();
});