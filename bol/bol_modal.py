# Bol on Modal: one fixed link, GPU wakes up on demand, sleeps when idle.
import modal

image = (
    modal.Image.debian_slim(python_version="3.11")
    .apt_install("ffmpeg", "libsndfile1")
    .pip_install("torch", "torchaudio", "transformers", "sentencepiece", "soundfile", "librosa", "scipy",
                 "numpy", "huggingface_hub", "indic-transliteration", "rapidfuzz", "wordfreq",
                 "gradio", "fastapi", "onnxruntime", "omegaconf", "accelerate")
    .env({"HF_HOME": "/models"})
)
vol = modal.Volume.from_name("bol-models", create_if_missing=True)
app = modal.App("bol")


@app.function(image=image, gpu="T4", secrets=[modal.Secret.from_name("huggingface-secret")],
              volumes={"/models": vol}, scaledown_window=120, max_containers=1, timeout=900)
@modal.concurrent(max_inputs=8)
@modal.asgi_app()
def ui():
    import os, sys, time, importlib, urllib.request
    import gradio as gr, librosa
    from fastapi import FastAPI
    from gradio.routes import mount_gradio_app
    from huggingface_hub import snapshot_download

    clean_url = "https://raw.githubusercontent.com/suryakarthik888/suryakarthik888.github.io/main/bol/bolclean.py"
    urllib.request.urlretrieve(clean_url, "/tmp/bolclean.py")
    sys.path.insert(0, "/tmp")
    import bolclean
    last = [time.time()]

    def refresh_clean():
        if time.time() - last[0] < 300: return
        last[0] = time.time()
        try:
            urllib.request.urlretrieve(clean_url + "?t=%d" % time.time(), "/tmp/bolclean.py")
            importlib.reload(bolclean)
        except Exception as e:
            print("refresh failed:", e)

    token = os.environ.get("HF_TOKEN") or os.environ.get("HUGGINGFACE_TOKEN") or os.environ.get("HF_ACCESS_TOKEN")
    p = snapshot_download("bodhan-ai/indic-transcribe-core", token=token)
    vol.commit()   # keep the model for next wake-up
    sys.path.insert(0, p)
    from indic_transcribe import IndicTranscribe
    asr = IndicTranscribe.from_pretrained(p)

    LANGS = {"Auto-detect": None, "English": "en", "Hindi / Hinglish": "hi", "Telugu / Telugu + English": "te",
             "Tamil / Tamil + English": "ta", "Kannada / Kannada + English": "kn", "Malayalam": "ml",
             "Marathi": "mr", "Bengali": "bn", "Gujarati": "gu", "Punjabi": "pa"}
    NAMES = {v: k.split(" /")[0] for k, v in LANGS.items() if v}
    MAIN = [v for v in LANGS.values() if v]

    def as_text(o):
        if isinstance(o, str): return o
        if isinstance(o, (list, tuple)) and o: return as_text(o[0])
        return getattr(o, "text", None) or str(o)

    def detect(audio):
        try:
            out = asr.identify(audio, allowed_langs=MAIN)
        except TypeError:
            out = asr.identify(audio)
        for _ in range(4):
            if isinstance(out, dict): out = out.get("lang") or out.get("language")
            elif isinstance(out, (list, tuple)) and out: out = out[0]
            else: break
        out = str(out)
        return out if out in MAIN else None

    def transcribe(audio, lang):
        if not audio: return "Record something first.", ""
        refresh_clean()
        t0 = time.time()
        code = LANGS[lang]
        if code is None:
            try: code = detect(audio)
            except Exception as e: print("detect failed:", e)
        secs = librosa.get_duration(path=audio)
        if secs > 40:
            raw = as_text(asr.transcribe_long(audio, lang=code or "hi")).strip()
        else:
            raw = as_text(asr(audio, lang=code) if code else asr(audio)).strip()
        heard = NAMES.get(code, code or "auto")
        return bolclean.clean(raw), f"Heard: {heard} · {secs:.0f} s of audio · took {time.time() - t0:.1f} s · model's raw output: {raw}"

    with gr.Blocks(title="Bol") as demo:
        gr.Markdown("# Bol\nTap the mic and speak in any Indian language or a mix. No need to pick a language.\n\n"
                    "Try: *Tata Motors ka share price aaj kitna hai?*")
        lang = gr.Dropdown(list(LANGS), value="Auto-detect", label="Language (leave on Auto-detect, or pick one if it guesses wrong)")
        audio = gr.Audio(sources=["microphone", "upload"], type="filepath", label="Your voice")
        go = gr.Button("Transcribe", variant="primary")
        text = gr.Textbox(label="What Bol heard", lines=3)
        took = gr.Markdown()
        go.click(transcribe, [audio, lang], [text, took])
        gr.Markdown("<small>Private evaluation demo. Model: Indic-Transcribe-Core by Bodhan AI and AI4Bharat. "
                    "Recordings are used only to make the transcript.</small>")
    demo.queue(max_size=8)
    return mount_gradio_app(app=FastAPI(), blocks=demo, path="/")
