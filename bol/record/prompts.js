// Sentences to read, by language. The speaker can edit the text to match exactly what they said.
// Mixed sets: native words in native script, English words in English letters, the way people type.
window.SETS = {
  en: {name: 'English', code: 'en', lines: [
    'Show me the price of Tata Motors today.',
    'How much did my portfolio grow this month?',
    'Start a SIP of five thousand rupees in an index fund.',
    'What is the difference between a large cap and a mid cap fund?',
    'Compare Infosys and TCS for the last one year.',
    'Set an alert when Reliance crosses three thousand.',
    'Which mutual funds have the lowest expense ratio?',
    'Explain what a PE ratio means in simple words.'
  ]},
  'hi-en': {name: 'Hinglish', code: 'hi', lines: [
    'Tata Motors का share price आज कितना है?',
    'मेरा portfolio इस month कितना grow हुआ?',
    'Index fund में पाँच हज़ार की SIP start कर दो',
    'Large cap और mid cap fund में क्या difference है?',
    'Infosys और TCS को last one year के लिए compare करो',
    'Reliance तीन हज़ार cross करे तो alert भेज देना',
    'सबसे कम expense ratio वाले mutual funds कौन से हैं?',
    'PE ratio का मतलब simple words में समझाओ'
  ]},
  hi: {name: 'Hindi', code: 'hi', lines: [
    'आज टाटा मोटर्स के शेयर का भाव क्या है?',
    'इस महीने मेरा निवेश कितना बढ़ा?',
    'मुझे हर महीने पाँच हज़ार रुपये बचाने हैं',
    'सोने में निवेश करना सही रहेगा क्या?',
    'मेरे खाते में कितने पैसे बचे हैं?',
    'बाज़ार आज ऊपर गया या नीचे?',
    'कर बचाने के लिए कौन सा फंड अच्छा है?',
    'मेरे सारे निवेश की जानकारी दिखाओ'
  ]},
  te: {name: 'Telugu', code: 'te', lines: [
    'ఈ రోజు టాటా మోటార్స్ షేర్ ధర ఎంత?',
    'ఈ నెల నా పెట్టుబడి ఎంత పెరిగింది?',
    'ప్రతి నెల ఐదు వేల రూపాయలు పొదుపు చేయాలి',
    'బంగారంలో పెట్టుబడి పెట్టడం మంచిదేనా?',
    'నా ఖాతాలో ఎంత డబ్బు మిగిలి ఉంది?',
    'ఈ రోజు మార్కెట్ పైకి వెళ్ళిందా కిందకి వెళ్ళిందా?',
    'పన్ను ఆదా చేయడానికి ఏ ఫండ్ బాగుంటుంది?',
    'నా పెట్టుబడుల వివరాలు అన్నీ చూపించు'
  ]},
  'te-en': {name: 'Telugu + English', code: 'te', lines: [
    'Tata Motors share price ఈ రోజు ఎంత?',
    'నా portfolio ఈ month ఎంత grow అయ్యింది?',
    'Index fund లో ఐదు వేల SIP start చేయి',
    'Large cap కి mid cap fund కి difference ఏంటి?',
    'Infosys and TCS ని last one year కి compare చేయి',
    'Reliance మూడు వేలు cross అయితే alert పంపించు',
    'Low expense ratio ఉన్న mutual funds ఏవి?',
    'PE ratio అంటే simple గా చెప్పు'
  ]},
  ta: {name: 'Tamil', code: 'ta', lines: [
    'இன்று டாடா மோட்டார்ஸ் பங்கு விலை என்ன?',
    'இந்த மாதம் என் முதலீடு எவ்வளவு உயர்ந்தது?',
    'ஒவ்வொரு மாதமும் ஐந்தாயிரம் ரூபாய் சேமிக்க வேண்டும்',
    'தங்கத்தில் முதலீடு செய்வது நல்லதா?',
    'என் கணக்கில் எவ்வளவு பணம் உள்ளது?',
    'இன்று சந்தை ஏறியதா இறங்கியதா?',
    'வரி சேமிக்க எந்த ஃபண்ட் நல்லது?',
    'என் எல்லா முதலீடுகளையும் காட்டு'
  ]},
  'ta-en': {name: 'Tamil + English', code: 'ta', lines: [
    'Tata Motors share price இன்னைக்கு எவ்வளவு?',
    'என் portfolio இந்த month எவ்வளவு grow ஆச்சு?',
    'Index fund-ல ஐந்தாயிரம் SIP start பண்ணு',
    'Large cap-க்கும் mid cap fund-க்கும் என்ன difference?',
    'Infosys and TCS-ஐ last one year compare பண்ணு',
    'Reliance மூணாயிரம் cross ஆனா alert அனுப்பு',
    'Low expense ratio இருக்கிற mutual funds எது?',
    'PE ratio-ன்னா simple-ஆ சொல்லு'
  ]},
  kn: {name: 'Kannada', code: 'kn', lines: [
    'ಇಂದು ಟಾಟಾ ಮೋಟಾರ್ಸ್ ಷೇರು ಬೆಲೆ ಎಷ್ಟು?',
    'ಈ ತಿಂಗಳು ನನ್ನ ಹೂಡಿಕೆ ಎಷ್ಟು ಹೆಚ್ಚಾಯಿತು?',
    'ಪ್ರತಿ ತಿಂಗಳು ಐದು ಸಾವಿರ ರೂಪಾಯಿ ಉಳಿಸಬೇಕು',
    'ಚಿನ್ನದಲ್ಲಿ ಹೂಡಿಕೆ ಮಾಡುವುದು ಒಳ್ಳೆಯದೇ?',
    'ನನ್ನ ಖಾತೆಯಲ್ಲಿ ಎಷ್ಟು ಹಣ ಉಳಿದಿದೆ?',
    'ಇಂದು ಮಾರುಕಟ್ಟೆ ಮೇಲೆ ಹೋಯಿತಾ ಕೆಳಗೆ ಹೋಯಿತಾ?',
    'ತೆರಿಗೆ ಉಳಿಸಲು ಯಾವ ಫಂಡ್ ಒಳ್ಳೆಯದು?',
    'ನನ್ನ ಎಲ್ಲಾ ಹೂಡಿಕೆಗಳನ್ನು ತೋರಿಸು'
  ]},
  'kn-en': {name: 'Kannada + English', code: 'kn', lines: [
    'Tata Motors share price ಇವತ್ತು ಎಷ್ಟು?',
    'ನನ್ನ portfolio ಈ month ಎಷ್ಟು grow ಆಯ್ತು?',
    'Index fund ಅಲ್ಲಿ ಐದು ಸಾವಿರ SIP start ಮಾಡು',
    'Large cap ಗೂ mid cap fund ಗೂ ಏನು difference?',
    'Infosys and TCS ನ last one year compare ಮಾಡು',
    'Reliance ಮೂರು ಸಾವಿರ cross ಆದ್ರೆ alert ಕಳಿಸು',
    'Low expense ratio ಇರೋ mutual funds ಯಾವುವು?',
    'PE ratio ಅಂದ್ರೆ simple ಆಗಿ ಹೇಳು'
  ]}
};
// Same lines in English letters, for people who speak the language but don't read its script.
// The native line above stays the answer key for scoring; the speaker reads this one.
window.ROMAN = {
  ta: [
    'Indru Tata Motors pangu vilai enna?',
    'Indha maadham en mudhaleedu evvalavu uyarndhadhu?',
    'Ovvoru maadhamum aindhaayiram roobaai semikka vendum',
    'Thangaththil mudhaleedu seivadhu nalladhaa?',
    'En kanakkil evvalavu panam ulladhu?',
    'Indru sandhai eriyadhaa irangiyadhaa?',
    'Vari semikka endha fund nalladhu?',
    'En ellaa mudhaleedugalaiyum kaattu'
  ],
  'ta-en': [
    'Tata Motors share price innaikku evvalavu?',
    'En portfolio indha month evvalavu grow aachu?',
    'Index fund-la aindhaayiram SIP start pannu',
    'Large cap-kkum mid cap fund-kkum enna difference?',
    'Infosys and TCS-ai last one year compare pannu',
    'Reliance moonaayiram cross aanaa alert anuppu',
    'Low expense ratio irukkira mutual funds edhu?',
    'PE ratio-nnaa simple-aa sollu'
  ],
  kn: [
    'Indu Tata Motors sheru bele eshtu?',
    'Ee tingalu nanna hoodike eshtu hechchaayitu?',
    'Prati tingalu aidu saavira roopaayi ulisabeku',
    'Chinnadalli hoodike maaduvudu olleyade?',
    'Nanna khaateyalli eshtu hana ulidide?',
    'Indu maarukatte mele hoyitaa kelage hoyitaa?',
    'Terige ulisalu yaava fund olleyadu?',
    'Nanna ellaa hoodikegalannu torisu'
  ],
  'kn-en': [
    'Tata Motors share price ivattu eshtu?',
    'Nanna portfolio ee month eshtu grow aaytu?',
    'Index fund alli aidu saavira SIP start maadu',
    'Large cap goo mid cap fund goo enu difference?',
    'Infosys and TCS na last one year compare maadu',
    'Reliance mooru saavira cross aadre alert kalisu',
    'Low expense ratio iro mutual funds yaavuvu?',
    'PE ratio andre simple aagi helu'
  ]
};
