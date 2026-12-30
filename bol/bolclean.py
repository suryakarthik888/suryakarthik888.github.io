# Bol cleanup: write English words in English letters inside Indian-language text.
# Turns words like మ్యూచువల్ ఫండ్ / म्यूचुअल फंड into "mutual fund", and leaves real Telugu/Hindi words alone.
import re
from functools import lru_cache
from indic_transliteration import sanscript as S
from rapidfuzz import fuzz, process

# English words people use inside Indian-language speech (finance first, then everyday)
FIN = """invest investment investments investor fund funds mutual portfolio stock stocks share shares market markets
price prices return returns profit profits loss losses loan loans emi account accounts balance bank banking
sip sips nifty sensex index equity equities debt bond bonds gold silver crypto bitcoin dividend dividends
interest rate rates tax taxes insurance premium policy policies trading trade trader demat broker brokerage
large mid small cap caps midcap smallcap largecap expense ratio ratios nav aum ipo ipos fd fds rd ppf epf nps elss
credit card debit upi payment payments transfer transaction transactions wallet amount salary budget savings saving
growth value hybrid liquid direct regular plan plans scheme schemes option options future futures margin
order orders buy sell hold target stoploss stop limit alert alerts watchlist chart charts report reports
risk risky safe high low average performance compare comparison difference simple total annual monthly yearly
month months year years week weeks day days today tomorrow yesterday last next one
start stop cancel check show open close cross update app online offline phone mobile number list
company companies business office meeting money cash
ipo ipos demat trading intraday delivery futures options call put strike expiry premium margin leverage
holdings holding returns absolute annualised annualized xirr cagr nav aum elss etf etfs reit reits bond bonds
gsec debenture dividend bonus split buyback rights listing allotment subscription oversubscribed grey gmp
circuit upper lower high low week candle chart volume breakout support resistance trend bull bullish bear bearish
rally crash correction recovery volatility volatile portfolio rebalance diversify diversification allocation
redeem redemption withdraw withdrawal deposit invest investment lumpsum lump sum swp stp mandate autopay kyc pan
nominee folio statement capital gains tax ltcg stcg tds itr refund insurance term health premium policy claim
loan emi interest rate repo inflation gdp budget rbi sebi nse bse nifty sensex banknifty finnifty midcap smallcap largecap
index fund funds mutual equity debt hybrid liquid flexi flexicap multicap value growth direct regular plan
stock stocks share shares market price target stoploss stop loss order limit gtt bracket sell buy hold exit entry
profit loss pnl unrealised realised gain gains"""
COMPANIES = """tata motors steel power consumer reliance infosys tcs wipro hdfc icici sbi axis kotak bajaj finance finserv
adani ports enterprises green maruti suzuki mahindra airtel bharti itc hul hindustan unilever asian paints titan
nestle zomato eternal swiggy paytm nykaa lic ongc ntpc coal india vedanta jio groww zerodha upstox dhan angel
larsen toubro ultratech cement grasim hindalco cipla reddy divis apollo hospitals eicher hero motocorp britannia
indusind bpcl shriram trent bel hal irctc irfc pidilite havells dlf godrej ola suzlon yes idfc baroda pnb canara
sun pharma pharmaceutical tech hcl techm motilal oswal nippon mirae parag parikh quant uti dsp edelweiss navi
prudential birla aditya avenue supermarts dmart polycab dixon zydus lupin aurobindo tvs ashok leyland bosch
mrf ambuja acc jsw vodafone idea indigo interglobe ather mamaearth policybazaar delhivery"""
EVERYDAY = """office meeting phone mobile laptop computer internet email message video photo time late early bus train
ticket flight hotel room rent bill doctor hospital medicine school college class exam result job work boss team project
deadline leave holiday weekend party movie song music game match cricket news update order delivery food restaurant coffee
shop shopping mall discount offer free cheap car bike auto petrol traffic road problem issue solution help please sorry
thanks okay right wrong correct easy hard difficult important urgent idea friend family birthday gift password login
feature design product startup interview word words sentence question answer sir madam full half double single
super nice good bad best safe free trial trials slow fast battery charge charging network signal data recharge
job station drop pickup coffee tea ticket booking cancel refund delivery address location village city
weekend weekday morning evening night daily weekly lunch dinner breakfast gym walk exercise diet health
sugar fees tuition marks rank result exams laptop charger screen camera photo selfie video reel post like share comment
follow follower followers subscribe channel youtube instagram whatsapp twitter group call missed reply message
traffic signal bus metro auto cab driver parking petrol diesel bike car scooter helmet license
rent owner flat apartment room bed fan light current power cut water tank
salary hike bonus increment promotion manager boss client company startup interview resume offer letter joining
notice period wfh remote hybrid shift
neat slow fast quick quickly clean simple simply easy easily perfect perfectly fine normal normally smooth smoothly
correct correctly proper properly exact exactly direct directly full fully late early fresh cool crazy different special
casual formal total totally clear clearly strong weak basic basically nicely silent silently heavy light cheap costly
what should would could done feel ideal ideally actually basically literally exactly really maybe sure because
better worth idea plan decide decision suggest suggestion option options confused doubt tension"""
CURATED = set(FIN.split()) | set(COMPANIES.split()) | set(EVERYDAY.split())
try:
    from wordfreq import top_n_list as _top
    BIG = set()   # the full English dictionary caused wrong swaps on real Telugu/Hindi words
except Exception:
    BIG = set()
LEX = sorted(CURATED | BIG)
UPPER = {"ipo","ipos","nav","aum","elss","etf","etfs","reit","reits","gsec","gmp","swp","stp","kyc","pan","ltcg","stcg",
         "tds","itr","emi","rbi","sebi","nse","bse","gdp","xirr","cagr","pnl","gtt","hcl","dsp","uti","bel","hal","irctc",
         "irfc","bpcl","dlf","pnb","tvs","mrf","acc","jsw","dmart","techm","sip","sips","emi","nav","aum","ipo","ipos","fd","fds","rd","ppf","epf","nps","elss","upi","tcs","hdfc",
         "icici","sbi","itc","hul","lic","ongc","ntpc","pe"}
NAMES = (set(COMPANIES.split()) | {"nifty","sensex","larsen","toubro","parikh"}) - {"steel","power","finance","ports","enterprises","paints","coal"}

# Exact spellings the model writes for very short words (fuzzy matching is unsafe for these)
ALIAS = {
 # Telugu
 "లో_": None,
 # everyday English said in Telugu speech
 "డోంట్ నో": "don't know", "ఐ డోంట్": "I don't", "డోంట్": "don't", "టు": "to", "లైక్": "like", "క్యాష్": "cash",
 "వాట్": "what", "షుడ్": "should", "బి": "be", "డన్": "done", "ఫీల్": "feel", "ఐడియల్స్": "ideally", "ఐడియల్లీ": "ideally",
 "ఐడియల్": "ideal", "ఓకే": "okay", "సో": "so", "బట్": "but", "ఆర్": "or", "వై": "why", "హౌ": "how", "వెన్": "when",
 "ఇఫ్": "if", "బికాజ్": "because", "యాక్చువల్లీ": "actually", "బేసికల్లీ": "basically", "రియల్లీ": "really", "మేబీ": "maybe",
 "ష్యూర్": "sure", "ఐ": "I", "యూ": "you", "వి": "we", "ఇట్": "it", "ఈజ్": "is", "విల్": "will", "కెన్": "can",
 "బెటర్": "better", "బెస్ట్": "best", "గుడ్": "good", "బ్యాడ్": "bad", "నైస్": "nice", "థింక్": "think", "నో": None,
 # same in Hindi speech
 "वॉट": "what", "व्हाट": "what", "शुड": "should", "बी": "be", "डन": "done", "फील": "feel", "आइडियली": "ideally",
 "ओके": "okay", "बट": "but", "बिकॉज़": "because", "एक्चुअली": "actually", "बेसिकली": "basically", "रियली": "really",
 "मेबी": "maybe", "श्योर": "sure", "बेटर": "better", "बेस्ट": "best", "गुड": "good", "नाइस": "nice", "थिंक": "think", "ఆఫీస్": "office", "ऑफिस": "office", "కంపేర్": "compare", "स्टार्ट": "start", "रिलायंस": "reliance", "టాటా": "tata", "मोटर्स": "motors", "మ్యూచువల్": "mutual", "रेशियो": "ratio", "रेश्यो": "ratio",
 "రేషియో": "ratio", "ప్రైస్": "price", "टाटा": "tata", "म्यूचुअल": "mutual", "म्यूचुअल_": None, "షేర్": "share", "షేర్స్": "shares", "ఫండ్": "fund", "ఫండ్స్": "funds", "మంత్": "month",
 "వన్": "one", "టూ": "two", "క్యాప్": "cap", "మిడ్": "mid", "ఎస్ఐపి": "SIP", "ఎస్ఐపీ": "SIP", "పీఈ": "PE",
 "టీసీఎస్": "TCS", "గ్రో": "grow", "అండ్": "and", "ఇయర్": "year", "డే": "day", "లాస్": "loss",
 "లాస్ట్": "last", "రేట్": "rate", "టాక్స్": "tax", "గోల్డ్": "gold", "బ్యాంక్": "bank", "యాప్": "app",
 # Hindi
 "शेयर": "share", "शेयर्स": "shares", "फंड": "fund", "फंड्स": "funds", "मंथ": "month", "वन": "one",
 "कैप": "cap", "मिड": "mid", "ग्रो": "grow", "ईयर": "year", "एस आई पी": "SIP", "पी ई": "PE", "टी सी एस": "TCS",
 "लास्ट": "last", "रेट": "rate", "टैक्स": "tax", "गोल्ड": "gold", "बैंक": "bank", "ऐप": "app", "प्राइस": "price",
 "लो": None,
}
# Telugu endings glued onto English words: ఫండ్లో = fund + లో
# English said with an accent, written in Tamil letters (used to spot plain English speech)
ALIAS.update({
 "இஸ்": "is", "இட்": "it", "திஸ்": "this", "ஹவ்": "how", "பட்": "but", "யு": "you", "யூ": "you", "மை": "my",
 "ஆல்": "all", "இன்": "in", "த": "the", "தி": "the", "ஸோ": "so", "சோ": "so", "ஷுட்": "should", "பி": "be",
 "ஆல்சோ": "also", "மேக்": "make", "ஷ்யூர்": "sure", "ஷோர்": "sure", "ரைட்": "right", "ஆஃப்": "of", "அண்ட்": "and",
 "வாட்": "what", "டு": "to", "சி": "see", "சீ": "see", "டெஸ்ட்": "test", "ஆக்சுவலி": "actually", "ஐ": "I",
 "வி": "we", "ஆர்": "are", "வாஸ்": "was", "கேன்": "can", "வில்": "will", "டோன்ட்": "don't", "நோ": "know",
 # same small words in Telugu letters
 "ఈజ్": "is", "దిస్": "this", "ద": "the", "ఆన్": "on", "అండ్": "and", "ఆఫ్": "of", "మై": "my", "సీ": "see",
 "ఓన్లీ": "only", "స్పెసిఫిక్": "specific", "స్పెసిఫిక్గా": "specificగా", "స్పెసిఫికల్లీ": "specifically",
 "పర్టిక్యులర్": "particular", "పర్టికులర్": "particular", "జనరల్": "general", "జనరల్లీ": "generally", "ఎస్పెషల్లీ": "especially",
 "డెఫినెట్లీ": "definitely", "డెఫినిట్లీ": "definitely", "ప్రాబబ్లీ": "probably", "ఆబ్వియస్లీ": "obviously", "సీరియస్లీ": "seriously",
 "లిటరల్లీ": "literally", "టోటల్లీ": "totally", "మోస్ట్లీ": "mostly", "యూజువల్లీ": "usually", "రీసెంట్లీ": "recently",
 "ఫైనల్లీ": "finally", "పర్సనల్లీ": "personally", "హానెస్ట్లీ": "honestly", "ఇంపార్టెంట్": "important", "ఇంట్రెస్టింగ్": "interesting",
 "డిఫరెంట్": "different", "డిఫికల్ట్": "difficult", "పాసిబుల్": "possible", "ఇంపాసిబుల్": "impossible", "అవైలబుల్": "available",
 "నెససరీ": "necessary", "ఎగ్జాక్ట్లీ": "exactly", "ఎక్సాక్ట్లీ": "exactly", "కంప్లీట్లీ": "completely", "ఇమీడియట్లీ": "immediately",
 "स्पेसिफिक": "specific", "स्पेसिफिकली": "specifically", "पर्टिकुलर": "particular", "जनरली": "generally", "एस्पेशली": "especially",
 "डेफिनेटली": "definitely", "प्रोबैबली": "probably", "ऑब्वियसली": "obviously", "सीरियसली": "seriously", "लिटरली": "literally",
 "टोटली": "totally", "मोस्टली": "mostly", "यूज़ुअली": "usually", "रीसेंटली": "recently", "फाइनली": "finally", "पर्सनली": "personally",
 "ऑनेस्टली": "honestly", "इम्पोर्टेंट": "important", "इंटरेस्टिंग": "interesting", "डिफरेंट": "different", "डिफिकल्ट": "difficult",
 "पॉसिबल": "possible", "इम्पॉसिबल": "impossible", "अवेलेबल": "available", "एग्ज़ैक्टली": "exactly", "कम्प्लीटली": "completely", "క్రాస్": "cross", "క్రాష్": "crash", "क्रॉस": "cross", "क्रॉस_": None, "क्रैश": "crash",
 "लॉस": "loss", "యాక్సిస్": "Axis", "ఆక్సిస్": "Axis", "पारिख": "Parikh", "పారిఖ్": "Parikh", "పరిఖ్": "Parikh",
 "రిటర్న్స్": "returns", "రిటర్న్": "return", "रिटर्न्स": "returns", "रिटर्न": "return", "ఫిఫ్టీ": "50", "फिफ्टी": "50",
 "నిఫ్టీ": "Nifty", "निफ्टी": "Nifty", "సెన్సెక్స్": "Sensex", "सेंसेक्स": "Sensex", "బ్యాంక్ నిఫ్టీ": "Bank Nifty", "बैंक निफ्टी": "Bank Nifty", "వీ": "we", "యా": "yeah", "మీ_": None, "ఎకార్డింగ్": "according",
 "एकॉर्डिंग": "according", "टू": "to", "बी एस ई": "BSE", "बीएसई": "BSE", "be एस सी": "BSE", "बी एस सी": "BSE", "ज़ीरोधा": "Zerodha", "जीरोधा": "Zerodha",
 "జీరోధా": "Zerodha", "జెరోధా": "Zerodha", "मी": "me", "గ్రో_": None, "అప్రూవ్": "approve", "హైపనింగ్": "happening", "హ్యాపెనింగ్": "happening", "हैपनिंग": "happening", "దట్": "that", "ఫస్ట్": "first", "వీక్": "week", "లాంచ్": "launch", "సెడ్": "said", "ఇట్స్": "it's",
 "ట్రై": "try", "సాల్వ్": "solve", "మేనేజర్": "manager", "యూజర్స్": "users", "యూజర్": "user", "యూజ్‌ఫుల్": "useful", "యూజ్ఫుల్": "useful",
 "పోస్ట్‌పోన్డ్": "postponed", "పోస్ట్పోన్": "postpone", "ఫీచర్": "feature", "డిజైన్": "design", "ఫోకస్": "focus",
 "डोंट": "don't", "इट": "it", "इज़": "is", "इज": "is", "प्रॉब्लम": "problem", "सॉल्व": "solve", "पोस्टपोन": "postpone",
 "फीचर": "feature", "यूज़र्स": "users", "यूज़फुल": "useful", "बट": "but", "హావ్": "how", "వర్క్స్": "works", "వర్క్": "work", "అపార్ట్": "apart", "ఎవ్రీథింగ్": "everything",
 "ఎవ్రీవన్": "everyone", "డి": "the", "వెంట్": "went", "డీసెంట్": "decent", "డీసెంట్లీ": "decently", "సమ్థింగ్": "something",
 "నథింగ్": "nothing", "ఎనీథింగ్": "anything", "ఆల్రెడీ": "already", "స్టిల్": "still", "ఎగైన్": "again", "అల్సో": "also", "ఈజీ": "easy", "డూ": "do", "ఇన్": "in", "ఇంగ్లీష్": "English", "ఇంగ్లిష్": "English", "అబౌట్": "about",
 "టుడే": "today", "టుమారో": "tomorrow", "యెస్టర్డే": "yesterday", "ఈస్": "is", "ఇస్": "is", "బీఎస్ఈ": "BSE", "బీఎస్సీ": "BSE",
 "ఎన్ఎస్ఈ": "NSE", "నిఫ్టీ": "Nifty", "సెన్సెక్స్": "Sensex", "యువర్": "your", "దే": "they", "హ్యావ్": "have", "హాజ్": "has",
 "విల్": "will", "వాజ్": "was", "ఆర్": "are", "విత్": "with", "ఫ్రమ్": "from", "ఫర్": "for", "నాట్": "not", "ఆల్": "all", "హియర్": "here", "లెట్స్": "let's", "దేర్": "there", "నౌ": "now", "జస్ట్": "just", "వెయిట్": "wait", "గోయింగ్": "going", "వర్కింగ్": "working", "లెట్": "let", "యూ": "you", "ఆల్సో": "also",
})

TE_SUFFIX = ["లో", "కి", "కు", "ని", "ను", "గా", "తో", "లు", "లోకి", "కోసం"]

try:
    from wordfreq import top_n_list
    HI_STOP = set(top_n_list("hi", 6000))
except Exception:
    HI_STOP = set()
TE_STOP = set("""అని కాని కానీ కూడా ఇది అది ఏమి ఏంటి ఎంత ఉంది లేదు చేయి నేను నాకు నువ్వు మీరు మీకు వాళ్ళు అంటే పని మనం
ఇక్కడ అక్కడ ఇప్పుడు అప్పుడు బాగా చాలా కొంచెం ఎక్కడ ఎప్పుడు ఎందుకు ఎవరు రా రండి వెళ్ళు వచ్చు ప్రతి ప్రతీ కింద కిందకి పైకి
పూర్తి జాగ్రత్త కచ్చితం సరదా హాయి పట్టింది పట్టి బస్సు చేస్తే చేస్తాను చేస్తున్నాను వర్షాలు డబ్బులు కష్టం ఇష్టం ఆకలి పట్టింది మెల్ల త్వర సరి నెమ్మది గట్టి చల్ల వెచ్చ కొత్త పాత మంచి బాగ ఎక్కువ తక్కువ తేలిక వేగం బలం అందం సులభం నిజం
ఒకటి రెండు మూడు నాలుగు ఐదు ఆరు ఏడు ఎనిమిది తొమ్మిది పది వంద వందలు వేలు వేల వెయ్యి లక్ష లక్షలు కోటి కోట్లు""".split())
# real Hindi words that sound like English ones: never swap
HI_BLOCK = set("""बारिश लगाऊँ लगाऊं लगाना लगा आई आया आए बस पाँच पांच बाज़ार बाजार फसल सब कम काम नाम दाम शाम राम हम तुम पर कर घर बार सार जान मन तन""".split())
HI_KEEP = {"स्कूल","फ्री","बैटरी","कॉफी","कॉफ़ी","जॉब","स्लो","शेयर","फंड","मार्केट","बैंक","प्राइस","ऑफिस","फोन","टाइम","पार्टी","न्यूज़","मीटिंग"}

def _script(w):
    if re.search(r"[\u0C00-\u0C7F]", w): return S.TELUGU
    if re.search(r"[\u0900-\u097F]", w): return S.DEVANAGARI
    return None

def _key_native(w, sc):
    r = S.transliterate(w, sc, S.ITRANS).replace("è", "e").replace("ò", "o")
    r = re.sub(r"M$", "m", r)                             # word-final ం / ं sounds like m
    if sc == S.DEVANAGARI and r.endswith("a") and len(r) > 2: r = r[:-1]   # spoken Hindi drops the last 'a'
    for a, b in [("kSh","ks"),("GY","gy"),("Ch","c"),("ch","c"),("Sh","s"),("sh","s"),("ph","f"),("Th","t"),("th","t"),
                 ("Dh","d"),("dh","d"),("bh","b"),("gh","g"),("kh","k"),("jh","j"),(".N","n"),("~N","n"),("T","t"),("D","d"),
                 ("N","n"),("M","n"),("L","l"),("R^i","ri"),("A","a"),("I","i"),("U","u"),("E","e"),("O","o"),
                 ("ai","e"),("au","o"),("w","v"),("z","j"),(".h",""),("H","")]:
        r = r.replace(a, b)
    r = re.sub(r"n(?=[pb])", "m", r)
    return re.sub(r"[^a-z]", "", r.lower())

def _key_en(w):
    r = w.lower()
    for a, b in [("tion","shan"),("tio","shio"),("sch","sk"),("sion","shan"),("tu","chu"),("ph","f"),("ck","k"),("qu","kv"),("x","ks"),("sh","s"),
                 ("ch","C"),("th","t"),("w","v"),("z","j"),("q","k")]:
        r = r.replace(a, b)
    r = re.sub(r"ge$", "j", r)
    r = re.sub(r"c(?=[eiy])", "s", r).replace("c", "k").replace("k", "k")
    r = r.replace("C", "c").replace("y", "i")
    return r

def _skel(k):
    k = re.sub(r"[aeiouy]", "", k)
    return re.sub(r"(.)\1+", r"\1", k.replace("c", "c"))

def _variants(w):
    k = _key_en(w)
    out = {k}
    m = re.sub(r"a([^aeiou])e$", r"e\1", k)            # safe -> sef, rate -> ret
    out.add(m)
    out.add(re.sub(r"i([^aeiou])e$", r"ai\1", k))      # time -> taim, price -> prais
    out.add(re.sub(r"o([^aeiou])e$", r"o\1", k))       # phone -> fon
    out.add(re.sub(r"([^aeiou])i([aeo])", r"\1ay\2", k))   # trials -> trayals
    out.add(re.sub(r"e$", "", k))
    out.add(k.replace("ee", "i").replace("oo", "u").replace("ea", "i"))
    out.add(re.sub(r"ov$", "o", k))                      # slow -> slo
    for v in list(out):
        out.add(v.replace("o", "a", 1))                   # job -> jab, coffee -> kafi
        out.add(re.sub(r"^([^aeiou]+)a", r"\1e", v))     # battery -> betari
    return out

EN_KEYS = {}
for w in LEX:
    for k in _variants(w):
        EN_KEYS.setdefault(_skel(k), []).append((w, k))
SKELS = list(EN_KEYS)

def _fmt(w):
    if w.lower() in UPPER: return w.upper()
    if w.lower() in NAMES: return w.capitalize()
    return w

# Sound index of the ~8,000 most common English words (built from a pronunciation dictionary)
SOUND_URL = "https://raw.githubusercontent.com/suryakarthik888/suryakarthik888.github.io/main/bol/en_sounds.json"
def _load_sounds():
    import json, os
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "en_sounds.json")
    try:
        if not os.path.exists(here):
            import urllib.request
            urllib.request.urlretrieve(SOUND_URL, here)
        rows = json.load(open(here, encoding="utf-8"))
    except Exception as e:
        print("sound index not loaded:", e)
        return {}
    idx = {}
    for w, rank, keys in rows:
        if rank > 4000 and w not in CURATED: continue   # only common words, to avoid odd matches
        if w in CURATED: rank = -1                       # our own list wins ties (market over marked)
        for k in keys:
            idx.setdefault(_skel(k), []).append((w, rank, k))
    return idx
SOUNDS = _load_sounds()

def _sound_match(word, sc, k):
    """English word that sounds like this native-script word, or None. Strict: whole-word sound match only."""
    k = re.sub(r"(.)\1+", r"\1", k)
    sk = _skel(k)
    if word in TE_STOP or word in HI_BLOCK or len(sk) < 2:
        return None
    if len(sk) == 2:   # short words (give, talk, we...): exact sound and very common words only
        if word in HI_STOP and word not in HI_KEEP: return None
        hits = [(rank, w) for w, rank, ek in SOUNDS.get(sk, ()) if ek == k and rank <= 1500]
        return min(hits)[1] if hits else None
    need = 100 if len(sk) == 3 else (85 if len(sk) >= 5 else 90)   # long words can be a little looser
    if word in HI_STOP and word not in HI_KEEP: need = 100
    best = None
    for w, rank, ek in SOUNDS.get(sk, ()):
        r = fuzz.ratio(k, ek)
        if r >= need and (best is None or (r, -rank) > (best[0], -best[1])):
            best = (r, rank, w)
    return best[2] if best else None

@lru_cache(maxsize=20000)
def english_for(word):
    """English spelling if this native-script word is an English word, else None."""
    if word in ALIAS: return _fmt(ALIAS[word]) if ALIAS[word] else None
    sc = _script(word)
    if not sc: return None
    if word in TE_STOP or word in HI_BLOCK: return None   # common native words stay
    k = _key_native(word, sc); sk = _skel(k)
    if len(sk) < 2: return None
    best = process.extractOne(sk, SKELS, scorer=fuzz.ratio, score_cutoff=86)
    hi_common = word in HI_STOP and word not in HI_KEEP
    if best and len(sk) >= 3 and not hi_common:   # a strong hit in our own word list wins
        cw, ck = max(EN_KEYS[best[0]], key=lambda c: (fuzz.ratio(k, c[1]), c[0] in CURATED))
        if fuzz.ratio(k, ck) >= 80 and cw in CURATED and (k[:1] in "aeiou") == (ck[:1] in "aeiou"):
            return _fmt(cw)
    s_ = _sound_match(word, sc, k)
    if s_: return _fmt(s_)
    if not best: return None
    cands = EN_KEYS[best[0]]
    w, ek = max(cands, key=lambda c: (fuzz.ratio(k, c[1]), c[0] in CURATED, -abs(len(c[1]) - len(k))))
    need = 80 if len(sk) < 3 else 62               # short words must sound almost the same
    if word in HI_STOP and word not in HI_KEEP:    # common Hindi words: only long ones, near-perfect match
        if len(sk) < 3: return None
        need = 88
    if (k[:1] in "aeiou") != (ek[:1] in "aeiou"): return None   # must start the same way
    if w not in CURATED: need = max(need, 88)      # rarer English words must sound almost exactly the same
    if fuzz.ratio(k, ek) < need: return None
    return _fmt(w)

def _word(tok):
    if _script(tok) == S.TELUGU and tok not in ALIAS:   # English word + glued Telugu ending: ఫండ్లో = fund లో
        for suf in sorted(TE_SUFFIX, key=len, reverse=True):
            base = tok[: -len(suf)]
            sk = len(_skel(_key_native(base, S.TELUGU))) if len(base) > 1 else 0
            if tok.endswith(suf) and len(base) > 1 and (base in ALIAS or sk >= 3 or (suf == "గా" and sk >= 2)):
                e = english_for(base)
                if e: return f"{e}{suf}"   # written the way people type it: neatగా, fundలో
    return english_for(tok) or tok

# the model sometimes adds invisible joiners inside words: match with and without them
ALIAS = {k.replace("\u200c", "").replace("\u200d", ""): v for k, v in ALIAS.items()} | ALIAS

# Letters spelled out one by one (ఎస్ బి ఐ, एस बी आई, హెచ్‌డీఎఫ్‌సీ) -> the abbreviation
LETTERS = {
 "ఏ":"A","ఎ":"A","బీ":"B","బి":"B","సీ":"C","సి":"C","డీ":"D","డి":"D","ఈ":"E","ఇ":"E","ఎఫ్":"F","జీ":"G","జి":"G",
 "హెచ్":"H","ఎచ్":"H","ఐ":"I","జే":"J","కే":"K","ఎల్":"L","ఎం":"M","ఎమ్":"M","ఎన్":"N","ఓ":"O","పీ":"P","పి":"P",
 "క్యూ":"Q","ఆర్":"R","ఎస్":"S","టీ":"T","టి":"T","యూ":"U","యు":"U","వీ":"V","వి":"V","డబ్ల్యూ":"W","డబ్ల్యు":"W",
 "ఎక్స్":"X","వై":"Y","జెడ్":"Z",
 "ए":"A","बी":"B","सी":"C","डी":"D","ई":"E","एफ":"F","जी":"G","एच":"H","आई":"I","जे":"J","के":"K","एल":"L",
 "एम":"M","एन":"N","ओ":"O","पी":"P","क्यू":"Q","आर":"R","एस":"S","टी":"T","यू":"U","वी":"V","डब्ल्यू":"W",
 "एक्स":"X","वाई":"Y","ज़ेड":"Z","जेड":"Z",
}
ACRO = set("""SBI HDFC ICICI TCS ITC HUL LIC ONGC NTPC NSE BSE IPO NAV SIP EMI KYC PAN ELSS ETF RBI SEBI PE EPS ROE ROCE CAGR
XIRR AUM LTCG STCG TDS ITR GST UPI FD RD PPF EPF NPS HCL DSP UTI BEL HAL IRCTC IRFC BPCL DLF PNB TVS MRF ACC JSW GDP
CEO MF FII DII SWP STP GTT IDFC LT AI EV REIT NBFC PSU MRP OTP ATM ID IFSC NEFT RTGS IMPS PIN CIBIL""".split())
ACRO_FIX = {"BSC": "BSE", "NSC": "NSE", "BC": "BSE"}
_LET_KEYS = sorted(LETTERS, key=len, reverse=True)

def _spell(tok):
    """Split a joined token like హెచ్డీఎఫ్సీ into letters, or None."""
    out, i = "", 0
    while i < len(tok):
        for k in _LET_KEYS:
            if tok.startswith(k, i):
                out += LETTERS[k]; i += len(k); break
        else:
            return None
    return out

def _acronyms(text):
    text = text.replace("\u200c", "").replace("\u200d", "")
    toks = text.split(" ")
    out, i = [], 0
    while i < len(toks):
        # spaced letters: ఎస్ బి ఐ
        j, letters = i, ""
        while j < len(toks) and toks[j] in LETTERS:
            letters += LETTERS[toks[j]]; j += 1
        cand = ACRO_FIX.get(letters, letters)
        if j - i >= 2 and cand in ACRO:
            out.append(cand); i = j; continue
        # joined letters: ఎస్బీఐ, हडीएफसी
        sp = _spell(toks[i]) if len(toks[i]) > 2 else None
        cand = ACRO_FIX.get(sp, sp) if sp else None
        if cand and len(cand) >= 2 and cand in ACRO:
            out.append(cand); i += 1; continue
        out.append(toks[i]); i += 1
    return " ".join(out).replace("ఎఫ్ అండ్ ఓ", "F&O").replace("एफ एंड ओ", "F&O").replace("F and O", "F&O")

def clean(text):
    text = _acronyms(text)
    for k, v in ALIAS.items():                     # multi-word aliases (एस आई पी → SIP)
        if v and " " in k: text = text.replace(k, v)
    out = [_word(t) if _script(t) else t for t in re.findall(r"\S+|\s+", text)]
    s = "".join(out)
    return re.sub(r"\b([a-z])", lambda m: m.group(1), s)


SCRIPTS_ALL = [(r"[\u0C00-\u0C7F]", S.TELUGU), (r"[\u0900-\u097F]", S.DEVANAGARI), (r"[\u0B80-\u0BFF]", S.TAMIL),
               (r"[\u0C80-\u0CFF]", S.KANNADA), (r"[\u0D00-\u0D7F]", S.MALAYALAM), (r"[\u0980-\u09FF]", S.BENGALI),
               (r"[\u0A80-\u0AFF]", S.GUJARATI), (r"[\u0A00-\u0A7F]", S.GURMUKHI)]
def _devoice(k):
    # Tamil script has no voiced/unvoiced split; compare on a coarse key so all scripts line up
    return k.translate(str.maketrans("gdbjv", "ktpcp"))

def english_share(text):
    """Share of words that are English, whatever script they came in. Uses the curated word list only."""
    words = [w for w in re.findall(r"\S+", text) if re.search(r"\w", w)]
    if not words: return 0.0
    hits = 0
    for w in words:
        w2 = w.strip(".,?!;:\"'()…-")
        if re.match(r"^[A-Za-z]", w2) or english_for(w2):
            hits += 1; continue
        sc = next((sc for rx, sc in SCRIPTS_ALL if re.search(rx, w2)), None)
        if not sc or sc in (S.TELUGU, S.DEVANAGARI): continue
        k = _devoice(_key_native(w2, sc)); ks = _skel(k)
        if len(ks) < 2: continue
        best = process.extractOne(ks, DV_SKELS, scorer=fuzz.ratio, score_cutoff=86)
        if best and max(fuzz.ratio(k, c) for c in DV_KEYS[best[0]]) >= 62:
            hits += 1
    return hits / len(words)

DV_KEYS = {}
for _w in LEX:
    for _k in _variants(_w):
        _d = _devoice(_k)
        DV_KEYS.setdefault(_skel(_d), []).append(_d)
DV_SKELS = list(DV_KEYS)


def finish(asr, audio, code, raw, as_text):
    """Final pass the site calls after the model. Returns (text, language code).
    If the model picked an Indian language but most words are really English, redo the clip as English."""
    text = clean(raw)
    if code and code != "en":
        if english_share(raw) >= 0.75:
            try:
                en = as_text(asr(audio, lang="en")).strip()
                if en:
                    return clean(en), "en"
            except Exception as e:
                print("english redo failed:", e)
    return text, code
