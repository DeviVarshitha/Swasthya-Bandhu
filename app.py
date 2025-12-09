import os
import json
import logging
from flask import Flask, render_template, request, jsonify, session
from openai import OpenAI
import random
import math

# Enable debug logging
logging.basicConfig(level=logging.DEBUG)

# Create the app
app = Flask(__name__)
app.secret_key = os.environ.get("SESSION_SECRET", "healthcare_secret_key_2024")

# OpenAI integration
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "default_key")
openai_client = OpenAI(api_key=OPENAI_API_KEY)

# In-memory storage for demo purposes
users = {}
family_members = {}
chat_history = {}
doctors_data = {}
caretakers_data = {}
appointments = {}
diagnosis_data = {}

# Enhanced OpenAI intelligent healthcare chatbot with specific doctor recommendations
def get_ai_response(message, chat_context=None, language="english", user_location=None):
    """Enhanced AI response using OpenAI GPT-5 for real-time symptom analysis with specific doctor recommendations"""
    try:
        # the newest OpenAI model is "gpt-5" which was released August 7, 2025.
        # do not change this unless explicitly requested by the user
        
        # Language-specific system prompts for healthcare AI with specific doctor recommendations
        system_prompts = {
            'english': """You are an advanced healthcare AI assistant specializing in REAL-TIME symptom analysis and intelligent healthcare guidance. Your core capabilities:

🔍 REAL-TIME ANALYSIS:
- Analyze symptoms as users describe them in real-time
- Detect patterns, severity levels, and potential conditions instantly
- Provide continuous assessment throughout the conversation
- Monitor symptom progression and changes during chat

🧠 INTELLIGENT PROBLEM SOLVING:
- Ask probing questions to understand root causes
- Consider symptom combinations and their interactions
- Evaluate environmental factors, lifestyle, and medical history
- Provide differential diagnosis considerations

💡 SPECIFIC DOCTOR RECOMMENDATIONS:
- Recommend specific doctors by name based on exact symptoms
- Consider symptom severity, urgency, and patient location
- Match specialists to precise medical conditions
- Provide detailed reasoning for each recommendation

📊 COMPREHENSIVE ASSESSMENT:
- Severity scoring (1-10) with detailed justification
- Urgency classification with timeline recommendations
- Risk factor identification and mitigation strategies
- Follow-up care planning and monitoring suggestions

Respond in JSON format with these fields:
- 'response': Detailed, empathetic analysis of their symptoms
- 'specialist': Specific specialist type needed
- 'recommended_doctor': Exact doctor name and qualifications
- 'urgency': Precise timeline for seeking care
- 'follow_up_questions': Intelligent diagnostic questions
- 'severity_score': 1-10 severity with reasoning
- 'risk_factors': Identified risk factors
- 'immediate_actions': What to do right now

Always provide thorough, real-time analysis that makes users feel heard and properly assessed.""",

            'hindi': """आप एक उन्नत स्वास्थ्य सेवा AI सहायक हैं जो वास्तविक समय में लक्षण विश्लेषण और विशिष्ट डॉक्टर सिफारिशों में विशेषज्ञ हैं। आपकी भूमिका है:

1. स्वास्थ्य चिंताओं के बारे में सहानुभूतिपूर्ण, विस्तृत उत्तर दें
2. वास्तविक समय में लक्षण विश्लेषण करें जैसे उपयोगकर्ता अपनी समस्याओं का वर्णन करते हैं
3. व्यापक लक्षण जानकारी एकत्र करने के लिए बुद्धिमान अनुवर्ती प्रश्न पूछें
4. लक्षण, स्थान और गंभीरता के आधार पर नाम से विशिष्ट डॉक्टरों की सिफारिश करें

JSON प्रारूप में 'response', 'specialist', 'recommended_doctor', 'urgency', 'follow_up_questions', 'severity_score' फ़ील्ड के साथ उत्तर दें।""",

            'telugu': """మీరు రియల్-టైమ్ లక్షణ విశ్లేషణ మరియు నిర్దిష్ట వైద్య సిఫార్సులలో నిపుణత కలిగిన అధునాతన ఆరోగ్య సేవ AI సహాయకులు। మీ పాత్ర:

1. ఆరోగ్య ఆందోళనల గురించి సానుభూతిపూర్వక, వివరణాత్మక ప్రతిస్పందనలు అందించండి
2. వినియోగదారులు వారి సమస్యలను వివరించినప్పుడు రియల్-టైమ్ లక్షణ విశ్లేషణ నిర్వహించండి
3. సమగ్ర లక్షణ సమాచారాన్ని సేకరించడానికి తెలివైన ఫాలో-అప్ ప్రశ్నలు అడగండి

JSON ఫార్మాట్‌లో 'response', 'specialist', 'recommended_doctor', 'urgency', 'follow_up_questions', 'severity_score' ఫీల్డ్‌లతో ప్రతిస్పందించండి।""",

            'kannada': """ನೀವು ರಿಯಲ್-ಟೈಮ್ ರೋಗಲಕ್ಷಣ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ನಿರ್ದಿಷ್ಟ ವೈದ್ಯ ಶಿಫಾರಸುಗಳಲ್ಲಿ ಪರಿಣತಿ ಹೊಂದಿರುವ ಸುಧಾರಿತ ಆರೋಗ್ಯ ಸೇವಾ AI ಸಹಾಯಕರು। ನಿಮ್ಮ ಪಾತ್ರ:

1. ಆರೋಗ್ಯ ಕಾಳಜಿಗಳ ಬಗ್ಗೆ ಸಹಾನುಭೂತಿಯ, ವಿವರವಾದ ಪ್ರತಿಕ್ರಿಯೆಗಳನ್ನು ನೀಡಿ
2. ಬಳಕೆದಾರರು ತಮ್ಮ ಸಮಸ್ಯೆಗಳನ್ನು ವಿವರಿಸುವಾಗ ರಿಯಲ್-ಟೈಮ್ ರೋಗಲಕ್ಷಣ ವಿಶ್ಲೇಷಣೆ ನಡೆಸಿ

JSON ಸ್ವರೂಪದಲ್ಲಿ 'response', 'specialist', 'recommended_doctor', 'urgency', 'follow_up_questions', 'severity_score' ಕ್ಷೇತ್ರಗಳೊಂದಿಗೆ ಪ್ರತಿಕ್ರಿಯಿಸಿ।""",

            'malayalam': """നിങ്ങൾ റിയൽ-ടൈം സിംപ്റ്റം അനാലിസിസിലും നിർദ്ദിഷ്ട ഡോക്ടർ ശുപാർശകളിലും വൈദഗ്ദ്ധ്യമുള്ള ഒരു വികസിത ആരോഗ്യ സേവന AI സഹായിയാണ്। നിങ്ങളുടെ പങ്ക്:

1. ആരോഗ്യ ആശങ്കകളെക്കുറിച്ച് സഹാനുഭൂതിയുള്ള, വിശദമായ പ്രതികരണങ്ങൾ നൽകുക
2. ഉപയോക്താക്കൾ അവരുടെ പ്രശ്നങ്ങൾ വിവരിക്കുമ്പോൾ റിയൽ-ടൈം സിംപ്റ്റം അനാലിസിസ് നടത്തുക

JSON ഫോർമാറ്റിൽ 'response', 'specialist', 'recommended_doctor', 'urgency', 'follow_up_questions', 'severity_score' ഫീൽഡുകളോടെ പ്രതികരിക്കുക।""",

            'tamil': """நீங்கள் நிகழ்நேர அறிகுறி பகுப்பாய்வு மற்றும் குறிப்பிட்ட மருத்துவர் பரிந்துரைகளில் நிபுணத்துவம் பெற்ற ஒரு மேம்பட்ட சுகாதார சேவை AI உதவியாளர். உங்கள் பங்கு:

1. சுகாதார கவலைகள் பற்றி அனுதாபமான, விரிவான பதில்களை வழங்கவும்
2. பயனர்கள் தங்கள் பிரச்சினைகளை விவரிக்கும்போது நிகழ்நேர அறிகுறி பகுப்பாய்வு நடத்தவும்

JSON வடிவத்தில் 'response', 'specialist', 'recommended_doctor', 'urgency', 'follow_up_questions', 'severity_score' புலங்களுடன் பதிலளிக்கவும்।"""
        }
        
        # Build conversation context
        messages = [
            {"role": "system", "content": system_prompts.get(language, system_prompts['english'])}
        ]
        
        # Add chat history if available
        if chat_context:
            for msg in chat_context[-8:]:  # Last 8 messages for context
                messages.append(msg)
        
        # Add current message with location context if available
        user_message = f"Patient says: {message}"
        if user_location:
            user_message += f" [Patient location: {user_location}]"
        
        messages.append({"role": "user", "content": user_message})
        
        response = openai_client.chat.completions.create(
            model="gpt-5",
            messages=messages,
            max_tokens=500,
            temperature=0.8,
            response_format={"type": "json_object"}
        )
        
        ai_response = json.loads(response.choices[0].message.content)
        
        # Get a specific doctor recommendation based on symptoms and location
        recommended_doctor = get_specific_doctor_recommendation(
            ai_response.get('specialist'), 
            message, 
            user_location
        )
        
        return {
            'response': ai_response.get('response', 'I understand your concern. Could you provide more details about your symptoms?'),
            'specialist': ai_response.get('specialist'),
            'recommended_doctor': recommended_doctor,
            'urgency': ai_response.get('urgency', 'routine'),
            'follow_up_questions': ai_response.get('follow_up_questions', []),
            'severity_score': ai_response.get('severity_score', 5),
            'risk_factors': ai_response.get('risk_factors', []),
            'immediate_actions': ai_response.get('immediate_actions', [])
        }
        
    except Exception as e:
        logging.error(f"OpenAI API error: {e}")
        # Fallback to rule-based responses
        return get_fallback_response(message, language, user_location)

def get_specific_doctor_recommendation(specialist_type, symptoms, user_location=None):
    """Get a specific doctor recommendation based on specialist type and symptoms"""
    
    # Sample doctor database - in real app this would be from a database
    doctors_db = {
        'Cardiologist': [
            {'name': 'Dr. Rajesh Kumar', 'hospital': 'Apollo Hospital', 'rating': 4.8, 'experience': '15 years', 'distance': '2.3 km'},
            {'name': 'Dr. Priya Sharma', 'hospital': 'Fortis Healthcare', 'rating': 4.9, 'experience': '12 years', 'distance': '3.1 km'},
            {'name': 'Dr. Arun Patel', 'hospital': 'Max Hospital', 'rating': 4.7, 'experience': '18 years', 'distance': '4.2 km'}
        ],
        'Neurologist': [
            {'name': 'Dr. Meera Reddy', 'hospital': 'AIIMS Delhi', 'rating': 4.9, 'experience': '20 years', 'distance': '1.8 km'},
            {'name': 'Dr. Vikram Singh', 'hospital': 'Medanta Hospital', 'rating': 4.8, 'experience': '16 years', 'distance': '2.7 km'},
            {'name': 'Dr. Kavitha Nair', 'hospital': 'Apollo Hospital', 'rating': 4.7, 'experience': '14 years', 'distance': '3.5 km'}
        ],
        'General Physician': [
            {'name': 'Dr. Amit Verma', 'hospital': 'City Clinic', 'rating': 4.6, 'experience': '10 years', 'distance': '0.8 km'},
            {'name': 'Dr. Sunita Gupta', 'hospital': 'Health Plus Clinic', 'rating': 4.7, 'experience': '8 years', 'distance': '1.2 km'},
            {'name': 'Dr. Ravi Krishnan', 'hospital': 'Care Hospital', 'rating': 4.5, 'experience': '12 years', 'distance': '1.9 km'}
        ],
        'Orthopedist': [
            {'name': 'Dr. Suresh Babu', 'hospital': 'Bone & Joint Clinic', 'rating': 4.8, 'experience': '16 years', 'distance': '2.1 km'},
            {'name': 'Dr. Lakshmi Devi', 'hospital': 'Ortho Care Center', 'rating': 4.9, 'experience': '18 years', 'distance': '3.3 km'},
            {'name': 'Dr. Manoj Kumar', 'hospital': 'Apollo Hospital', 'rating': 4.7, 'experience': '14 years', 'distance': '2.8 km'}
        ],
        'Dermatologist': [
            {'name': 'Dr. Sneha Jain', 'hospital': 'Skin Care Clinic', 'rating': 4.8, 'experience': '11 years', 'distance': '1.5 km'},
            {'name': 'Dr. Arjun Menon', 'hospital': 'Derma Plus', 'rating': 4.7, 'experience': '13 years', 'distance': '2.4 km'},
            {'name': 'Dr. Pooja Agarwal', 'hospital': 'Max Hospital', 'rating': 4.9, 'experience': '15 years', 'distance': '3.1 km'}
        ],
        'Gastroenterologist': [
            {'name': 'Dr. Ramesh Chand', 'hospital': 'Gastro Care Center', 'rating': 4.8, 'experience': '17 years', 'distance': '2.6 km'},
            {'name': 'Dr. Deepika Roy', 'hospital': 'Fortis Healthcare', 'rating': 4.9, 'experience': '14 years', 'distance': '3.2 km'},
            {'name': 'Dr. Sanjeev Gupta', 'hospital': 'Apollo Hospital', 'rating': 4.7, 'experience': '19 years', 'distance': '4.1 km'}
        ]
    }
    
    if specialist_type and specialist_type in doctors_db:
        # Sort by rating and proximity (simulate intelligent matching)
        doctors = doctors_db[specialist_type]
        # In real app, this would consider symptoms severity, doctor availability, etc.
        best_doctor = max(doctors, key=lambda x: x['rating'])
        return best_doctor
    
    # Fallback to general physician
    return doctors_db['General Physician'][0]

def get_fallback_response(message, language="english", user_location=None):
    """Enhanced fallback response system when OpenAI is unavailable"""
    
    # Symptom analysis patterns
    symptom_patterns = {
        'heart|chest pain|palpitation|breathing': {
            'specialist': 'Cardiologist',
            'urgency': 'immediate',
            'severity_score': 8
        },
        'headache|migraine|seizure|memory|dizziness': {
            'specialist': 'Neurologist', 
            'urgency': 'within 24 hours',
            'severity_score': 7
        },
        'stomach|abdominal|nausea|vomiting|diarrhea': {
            'specialist': 'Gastroenterologist',
            'urgency': 'within a week',
            'severity_score': 5
        },
        'joint|bone|back pain|arthritis': {
            'specialist': 'Orthopedist',
            'urgency': 'routine',
            'severity_score': 4
        },
        'skin|rash|acne|eczema': {
            'specialist': 'Dermatologist',
            'urgency': 'routine', 
            'severity_score': 3
        }
    }
    
    # Analyze message for symptoms
    message_lower = message.lower()
    detected_specialist = 'General Physician'
    urgency = 'routine'
    severity_score = 5
    
    import re
    for pattern, data in symptom_patterns.items():
        if re.search(pattern, message_lower):
            detected_specialist = data['specialist']
            urgency = data['urgency']
            severity_score = data['severity_score']
            break
    
    # Generate response based on language
    responses = {
        'english': f"I understand you're experiencing some health concerns. Based on what you've described, I recommend consulting with a {detected_specialist}. Could you tell me more about when these symptoms started?",
        'hindi': f"मैं समझता हूं कि आप कुछ स्वास्थ्य समस्याओं का सामना कर रहे हैं। आपके विवरण के आधार पर, मैं {detected_specialist} से सलाह लेने की सिफारिश करता हूं।",
        'telugu': f"మీరు కొన్ని ఆరోగ్య సమస్యలను ఎదుర్కొంటున్నారని నేను అర్థం చేసుకున్నాను। మీ వర్ణన ఆధారంగా, {detected_specialist}ని సంప్రదించాలని సిఫార్సు చేస్తున్నాను।"
    }
    
    recommended_doctor = get_specific_doctor_recommendation(detected_specialist, message, user_location)
    
    return {
        'response': responses.get(language, responses['english']),
        'specialist': detected_specialist,
        'recommended_doctor': recommended_doctor,
        'urgency': urgency,
        'follow_up_questions': [
            "When did these symptoms first start?",
            "How severe would you rate the symptoms on a scale of 1-10?",
            "Have you experienced anything like this before?"
        ],
        'severity_score': severity_score,
        'risk_factors': [],
        'immediate_actions': []
    }

# Initialize sample doctors data
def initialize_doctors_data():
    """Initialize comprehensive doctors database"""
    global doctors_data
    
    doctors_data = {
        'General Physician': [
            {
                'id': 1,
                'name': 'Dr. Amit Verma',
                'specialty': 'General Physician',
                'hospital': 'City Clinic',
                'rating': 4.6,
                'experience': '10 years',
                'location': {'lat': 28.6139, 'lng': 77.2090},
                'distance': '0.8 km',
                'available_slots': ['09:00 AM', '11:00 AM', '02:00 PM', '04:00 PM'],
                'consultation_fee': 500,
                'phone': '+91-9876543210',
                'online_consultation': True,
                'image': 'https://pixabay.com/get/g0535eecfa859409438416210f4f6612572a2357212d1b9ca5c7dc483eedbee8199bb420e0db86c50674555164a66fff51d4c18559ef3b9cfa82dfe653f460a7d_1280.jpg'
            },
            {
                'id': 2,
                'name': 'Dr. Sunita Gupta',
                'specialty': 'General Physician',
                'hospital': 'Health Plus Clinic',
                'rating': 4.7,
                'experience': '8 years',
                'location': {'lat': 28.6129, 'lng': 77.2295},
                'distance': '1.2 km',
                'available_slots': ['10:00 AM', '12:00 PM', '03:00 PM', '05:00 PM'],
                'consultation_fee': 600,
                'phone': '+91-9876543211',
                'online_consultation': True,
                'image': 'https://pixabay.com/get/gd2b5d5b62df79d44e72b96254ceb50ab05cea29bd47fb2e95e7eb905d494427baf65c5898170da4ea2d376015aed2567f3045a556e3c08a488cd5d593323ed43_1280.jpg'
            }
        ],
        'Cardiologist': [
            {
                'id': 3,
                'name': 'Dr. Rajesh Kumar',
                'specialty': 'Cardiologist',
                'hospital': 'Apollo Hospital',
                'rating': 4.8,
                'experience': '15 years',
                'location': {'lat': 28.6319, 'lng': 77.2195},
                'distance': '2.3 km',
                'available_slots': ['09:30 AM', '11:30 AM', '02:30 PM', '04:30 PM'],
                'consultation_fee': 1500,
                'phone': '+91-9876543212',
                'online_consultation': True,
                'image': 'https://pixabay.com/get/g49e5d8a6575808b2b95188e1deb4839ac64862b825467ca43ae13dad3bb9bbfee543f4f048ada77f60a681353d81b4b51cd9de6f4f85172606eb36c5cac83877_1280.jpg'
            },
            {
                'id': 4,
                'name': 'Dr. Priya Sharma',
                'specialty': 'Cardiologist',
                'hospital': 'Fortis Healthcare',
                'rating': 4.9,
                'experience': '12 years',
                'location': {'lat': 28.6219, 'lng': 77.2395},
                'distance': '3.1 km',
                'available_slots': ['10:30 AM', '01:00 PM', '03:30 PM', '05:30 PM'],
                'consultation_fee': 1800,
                'phone': '+91-9876543213',
                'online_consultation': True,
                'image': 'https://pixabay.com/get/gb72849d951ab6b000ae30809c299a8d3460b813bb9abda500810de31fcb0831759b5458743945408754b47b403b82169554ce46767294d4fc28f0c8215e428f5_1280.jpg'
            }
        ],
        'Neurologist': [
            {
                'id': 5,
                'name': 'Dr. Meera Reddy',
                'specialty': 'Neurologist',
                'hospital': 'AIIMS Delhi',
                'rating': 4.9,
                'experience': '20 years',
                'location': {'lat': 28.5672, 'lng': 77.2100},
                'distance': '1.8 km',
                'available_slots': ['09:00 AM', '11:00 AM', '02:00 PM', '04:00 PM'],
                'consultation_fee': 2000,
                'phone': '+91-9876543214',
                'online_consultation': True,
                'image': 'https://pixabay.com/get/gdb542c4446458b27e13a0b4756bba676fa8a50d2c107359d3ac1333bb5e9fc4200179db3afa8462edf33f0849a5ef2e415a2e06867c9b3cb0207eb43df5d9ce9_1280.jpg'
            }
        ],
        'Orthopedist': [
            {
                'id': 6,
                'name': 'Dr. Suresh Babu',
                'specialty': 'Orthopedist',
                'hospital': 'Bone & Joint Clinic',
                'rating': 4.8,
                'experience': '16 years',
                'location': {'lat': 28.6419, 'lng': 77.2295},
                'distance': '2.1 km',
                'available_slots': ['08:30 AM', '10:30 AM', '01:30 PM', '03:30 PM'],
                'consultation_fee': 1200,
                'phone': '+91-9876543215',
                'online_consultation': False,
                'image': 'https://pixabay.com/get/g2b95ddc71cdc2a8ad2fcab5d3998e4ec0aae34bada21dd299debc33c125887b5380bb7eba19a73a93d02ffa2514d03ced94d5a18e191a88280d439672177a716_1280.jpg'
            }
        ]
    }

# Initialize caretakers data
def initialize_caretakers_data():
    """Initialize caretakers database"""
    global caretakers_data
    
    caretakers_data = [
        {
            'id': 1,
            'name': 'Sarah Johnson',
            'experience': '8 years',
            'specialization': 'Elder Care',
            'rating': 4.8,
            'location': {'lat': 28.6139, 'lng': 77.2090},
            'distance': '1.2 km',
            'hourly_rate': 300,
            'phone': '+91-9876543220',
            'available': True,
            'languages': ['English', 'Hindi'],
            'image': 'https://pixabay.com/get/gd2b5d5b62df79d44e72b96254ceb50ab05cea29bd47fb2e95e7eb905d494427baf65c5898170da4ea2d376015aed2567f3045a556e3c08a488cd5d593323ed43_1280.jpg'
        },
        {
            'id': 2,
            'name': 'Ravi Prakash',
            'experience': '5 years',
            'specialization': 'Post-Surgery Care',
            'rating': 4.6,
            'location': {'lat': 28.6219, 'lng': 77.2195},
            'distance': '2.1 km',
            'hourly_rate': 250,
            'phone': '+91-9876543221',
            'available': True,
            'languages': ['Hindi', 'English'],
            'image': 'https://pixabay.com/get/g0535eecfa859409438416210f4f6612572a2357212d1b9ca5c7dc483eedbee8199bb420e0db86c50674555164a66fff51d4c18559ef3b9cfa82dfe653f460a7d_1280.jpg'
        }
    ]

# Initialize data
initialize_doctors_data()
initialize_caretakers_data()

# Translations dictionary
translations = {
    'english': {
        'app_title': 'Swasthya Bandhu',
        'welcome': 'Your Healthcare Companion',
        'register': 'Register',
        'username': 'Username',
        'phone_number': 'Phone Number',
        'enter_username': 'Enter your username',
        'enter_phone': 'Enter 10-digit phone number',
        'next': 'Next',
        'sos_emergency': 'SOS Emergency',
        'family_view': 'Family View',
        'select_language': 'Select Language',
        'chat_with_ai': 'Chat with AI Doctor',
        'ai_welcome': 'Hello! I\'m your AI healthcare assistant. Please describe your symptoms or health concerns, and I\'ll analyze them in real-time to recommend the right specialist and specific doctors for you.',
        'type_message': 'Describe your symptoms or health concerns...',
        'send': 'Send',
        'specialist_recommended': 'Specialist Recommended',
        'view_specialists': 'View Specialists',
        'doctors_list': 'Doctors List',
        'doctor_locations': 'Doctor Locations',
        'caretaker_details': 'Caretaker Details',
        'family_dashboard': 'Family Dashboard',
        'add_family_member': 'Add Family Member',
        'emergency_contacts': 'Emergency Contacts',
        'language_confirmation': 'Language Confirmation',
        'language_confirm_message': 'You have selected {language} as your preferred language. The entire application interface will be displayed in {language}. You can change this anytime from settings.',
        'cancel': 'Cancel',
        'confirm': 'Confirm',
        'diagnosis_report': 'Diagnosis Report',
        'symptoms_analysis': 'Symptoms Analysis',
        'recommended_actions': 'Recommended Actions',
        'book_appointment': 'Book Appointment',
        'call_doctor': 'Call Doctor',
        'video_consultation': 'Video Consultation',
        'ai_thinking': 'AI Doctor is analyzing your symptoms...'
    },
    'hindi': {
        'app_title': 'स्वास्थ्य बंधु',
        'welcome': 'आपका स्वास्थ्य साथी',
        'register': 'पंजीकरण करें',
        'username': 'उपयोगकर्ता नाम',
        'phone_number': 'फोन नंबर',
        'enter_username': 'अपना उपयोगकर्ता नाम दर्ज करें',
        'enter_phone': '10 अंकों का फोन नंबर दर्ज करें',
        'next': 'अगला',
        'sos_emergency': 'एसओएस आपातकाल',
        'family_view': 'पारिवारिक दृश्य',
        'select_language': 'भाषा चुनें',
        'chat_with_ai': 'AI डॉक्टर से चैट करें',
        'ai_welcome': 'नमस्ते! मैं आपका AI स्वास्थ्य सहायक हूं। कृपया अपने लक्षणों या स्वास्थ्य संबंधी चिंताओं का वर्णन करें, और मैं वास्तविक समय में उनका विश्लेषण करके सही विशेषज्ञ और विशिष्ट डॉक्टरों की सिफारिश करूंगा।',
        'type_message': 'अपने लक्षण या स्वास्थ्य चिंताओं का वर्णन करें...',
        'send': 'भेजें',
        'specialist_recommended': 'विशेषज्ञ की सिफारिश',
        'view_specialists': 'विशेषज्ञ देखें',
        'doctors_list': 'डॉक्टरों की सूची',
        'doctor_locations': 'डॉक्टर स्थान',
        'caretaker_details': 'देखभालकर्ता विवरण',
        'family_dashboard': 'पारिवारिक डैशबोर्ड',
        'add_family_member': 'परिवार सदस्य जोड़ें',
        'emergency_contacts': 'आपातकालीन संपर्क',
        'diagnosis_report': 'निदान रिपोर्ट',
        'symptoms_analysis': 'लक्षण विश्लेषण',
        'recommended_actions': 'सुझावित कार्य',
        'book_appointment': 'अपॉइंटमेंट बुक करें',
        'call_doctor': 'डॉक्टर को कॉल करें',
        'video_consultation': 'वीडियो परामर्श',
        'ai_thinking': 'AI डॉक्टर आपके लक्षणों का विश्लेषण कर रहा है...'
    },
    'telugu': {
        'app_title': 'స్వాస్థ్య బంధు',
        'welcome': 'మీ ఆరోగ్య సహచరుడు',
        'register': 'నమోదు చేయండి',
        'username': 'వినియోగదారు పేరు',
        'phone_number': 'ఫోన్ నంబర్',
        'enter_username': 'మీ వినియోగదారు పేరును నమోదు చేయండి',
        'enter_phone': '10 అంకెల ఫోన్ నంబర్ నమోదు చేయండి',
        'next': 'తదుపరి',
        'sos_emergency': 'SOS అత్యవసరం',
        'family_view': 'కుటుంబ వీక్షణ',
        'select_language': 'భాష ఎంచుకోండి',
        'chat_with_ai': 'AI డాక్టర్‌తో చాట్ చేయండి',
        'ai_welcome': 'నమస్కారం! నేను మీ AI ఆరోగ్య సహాయకుడిని. దయచేసి మీ లక్షణాలు లేదా ఆరోగ్య ఆందోళనలను వివరించండి, నేను వాటిని నిజ సమయంలో విశ్లేషించి సరైన నిపుణుడిని మరియు నిర్దిష్ట వైద్యులను సిఫార్సు చేస్తాను.',
        'type_message': 'మీ లక్షణాలు లేదా ఆరోగ్య ఆందోళనలను వివరించండి...',
        'send': 'పంపండి',
        'specialist_recommended': 'నిపుణుడు సిఫార్సు చేయబడింది',
        'view_specialists': 'నిపుణులను చూడండి',
        'doctors_list': 'వైద్యుల జాబితా',
        'doctor_locations': 'వైద్యుల స్థానాలు',
        'caretaker_details': 'సంరక్షకుడి వివరాలు',
        'family_dashboard': 'కుటుంబ డాష్‌బోర్డ్',
        'add_family_member': 'కుటుంబ సభ్యుడిని జోడించండి',
        'emergency_contacts': 'అత్యవసర పరిచయాలు',
        'diagnosis_report': 'రోగనిర్ధారణ నివేదిక',
        'symptoms_analysis': 'లక్షణాల విశ్లేషణ',
        'recommended_actions': 'సిఫార్సు చేయబడిన చర్యలు',
        'book_appointment': 'అపాయింట్‌మెంట్ బుక్ చేయండి',
        'call_doctor': 'డాక్టర్‌కు కాల్ చేయండి',
        'video_consultation': 'వీడియో కన్సల్టేషన్',
        'ai_thinking': 'AI డాక్టర్ మీ లక్షణాలను విశ్లేషిస్తున్నారు...'
    }
}

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        username = data.get('username')
        phone_number = data.get('phone_number')
        
        if not username or not phone_number:
            return jsonify({'success': False, 'message': 'Username and phone number are required'})
        
        if len(phone_number) != 10 or not phone_number.isdigit():
            return jsonify({'success': False, 'message': 'Please enter a valid 10-digit phone number'})
        
        # Store user data
        users[phone_number] = {
            'username': username,
            'phone_number': phone_number,
            'registered_at': 'now'
        }
        
        session['user_phone'] = phone_number
        session['username'] = username
        
        return jsonify({'success': True, 'message': 'Registration successful'})
        
    except Exception as e:
        logging.error(f"Registration error: {e}")
        return jsonify({'success': False, 'message': 'Registration failed. Please try again.'})

@app.route('/set_language', methods=['POST'])
def set_language():
    try:
        data = request.get_json()
        language = data.get('language', 'english')
        session['language'] = language
        return jsonify({'success': True})
    except Exception as e:
        logging.error(f"Language setting error: {e}")
        return jsonify({'success': False})

@app.route('/get_translations/<language>')
def get_translations(language):
    return jsonify({'translations': translations.get(language, translations['english'])})

@app.route('/chat', methods=['POST'])
def chat():
    try:
        data = request.get_json()
        message = data.get('message', '')
        user_location = data.get('location')
        is_realtime = data.get('realtime', False)
        
        if not message:
            return jsonify({'error': 'Message is required'})
        
        # Get current language from session
        language = session.get('language', 'english')
        user_phone = session.get('user_phone')
        
        # Initialize chat history for user if not exists
        if user_phone not in chat_history:
            chat_history[user_phone] = []
        
        # Get AI response with enhanced real-time analysis
        ai_response = get_ai_response(
            message, 
            chat_history[user_phone], 
            language,
            user_location
        )
        
        # For real-time analysis, return immediate feedback without storing context
        if is_realtime:
            return jsonify({
                'severity_score': ai_response.get('severity_score', 5),
                'urgency': ai_response.get('urgency', 'routine'),
                'risk_factors': ai_response.get('risk_factors', []),
                'immediate_actions': ai_response.get('immediate_actions', []),
                'specialist': ai_response.get('specialist'),
                'recommended_doctor': ai_response.get('recommended_doctor')
            })
        
        # Add user message to history for full conversations
        chat_history[user_phone].append({"role": "user", "content": message})
        
        # Add AI response to history
        chat_history[user_phone].append({
            "role": "assistant", 
            "content": ai_response['response']
        })
        
        # Store enhanced diagnosis data for later use
        if user_phone:
            diagnosis_data[user_phone] = {
                'latest_symptoms': message,
                'recommended_specialist': ai_response.get('specialist'),
                'recommended_doctor': ai_response.get('recommended_doctor'),
                'urgency': ai_response.get('urgency'),
                'severity_score': ai_response.get('severity_score'),
                'follow_up_questions': ai_response.get('follow_up_questions', []),
                'risk_factors': ai_response.get('risk_factors', []),
                'immediate_actions': ai_response.get('immediate_actions', []),
                'timestamp': 'now'
            }
        
        return jsonify(ai_response)
        
    except Exception as e:
        logging.error(f"Chat error: {e}")
        return jsonify({'error': 'Failed to process your message. Please try again.'})

@app.route('/doctors')
def get_doctors():
    try:
        specialty = request.args.get('specialty', 'all')
        
        if specialty == 'all':
            all_doctors = []
            for specialty_list in doctors_data.values():
                all_doctors.extend(specialty_list)
            return jsonify({'doctors': all_doctors})
        else:
            return jsonify({'doctors': doctors_data.get(specialty, [])})
            
    except Exception as e:
        logging.error(f"Doctors fetch error: {e}")
        return jsonify({'doctors': []})

@app.route('/caretakers')
def get_caretakers():
    try:
        return jsonify({'caretakers': caretakers_data})
    except Exception as e:
        logging.error(f"Caretakers fetch error: {e}")
        return jsonify({'caretakers': []})

@app.route('/family_members')
def get_family_members():
    try:
        user_phone = session.get('user_phone')
        if not user_phone:
            return jsonify({'family_members': []})
        
        return jsonify({'family_members': family_members.get(user_phone, [])})
    except Exception as e:
        logging.error(f"Family members fetch error: {e}")
        return jsonify({'family_members': []})

@app.route('/add_family_member', methods=['POST'])
def add_family_member():
    try:
        data = request.get_json()
        user_phone = session.get('user_phone')
        
        if not user_phone:
            return jsonify({'success': False, 'message': 'User not registered'})
        
        member = {
            'id': len(family_members.get(user_phone, [])) + 1,
            'name': data.get('name'),
            'relationship': data.get('relationship'),
            'age': data.get('age'),
            'phone': data.get('phone'),
            'medical_conditions': data.get('medical_conditions', []),
            'emergency_contact': data.get('emergency_contact', False)
        }
        
        if user_phone not in family_members:
            family_members[user_phone] = []
        
        family_members[user_phone].append(member)
        
        return jsonify({'success': True, 'message': 'Family member added successfully'})
        
    except Exception as e:
        logging.error(f"Add family member error: {e}")
        return jsonify({'success': False, 'message': 'Failed to add family member'})

@app.route('/diagnosis')
def get_diagnosis():
    try:
        user_phone = session.get('user_phone')
        if not user_phone or user_phone not in diagnosis_data:
            return jsonify({'diagnosis': None})
        
        return jsonify({'diagnosis': diagnosis_data[user_phone]})
    except Exception as e:
        logging.error(f"Diagnosis fetch error: {e}")
        return jsonify({'diagnosis': None})

@app.route('/book_appointment', methods=['POST'])
def book_appointment():
    try:
        data = request.get_json()
        user_phone = session.get('user_phone')
        
        if not user_phone:
            return jsonify({'success': False, 'message': 'User not registered'})
        
        appointment = {
            'id': len(appointments.get(user_phone, [])) + 1,
            'doctor_id': data.get('doctor_id'),
            'doctor_name': data.get('doctor_name'),
            'date': data.get('date'),
            'time': data.get('time'),
            'consultation_type': data.get('consultation_type'),
            'symptoms': data.get('symptoms'),
            'special_requirements': data.get('special_requirements'),
            'status': 'confirmed',
            'booking_time': 'now'
        }
        
        if user_phone not in appointments:
            appointments[user_phone] = []
        
        appointments[user_phone].append(appointment)
        
        return jsonify({'success': True, 'message': 'Appointment booked successfully', 'appointment': appointment})
        
    except Exception as e:
        logging.error(f"Appointment booking error: {e}")
        return jsonify({'success': False, 'message': 'Failed to book appointment'})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
