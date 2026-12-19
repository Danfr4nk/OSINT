"""Build an independent Pages distribution from Cueframe's public release.
Only application dependencies are requested. No sample footage or analysis."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import hashlib, re, shutil, subprocess

out = Path("dist")
base = "/OSINT/"
origin = "https://cueframe-review-v2.flutteringleopard1.chatgpt.site/"
out.mkdir(exist_ok=True)
def get(name):
    assert re.fullmatch(r"[A-Za-z0-9_./-]+", name) and ".." not in name
    dest = out / name
    dest.parent.mkdir(exist_ok=True,parents=True)
    subprocess.run(["curl","--retry","3","--max-time","100","-fsS",origin+name,"-o",str(dest)],check=True)
    with dest.open("rb") as f:
        start=f.read(150).lower()
    assert start and b"<html" not in start and b"<!doctype html" not in start,name
    return dest

app=get("assets/index-Cz0EaA6h.js")
assert hashlib.sha256(app.read_bytes()).hexdigest()=="2ecd97b40b5eb509fa993a8bb66354718a30717ac39a08ec5126d14aff230503"
style=get("assets/index-BItyQvEA.css")
js=app.read_text()
css=style.read_text()
files=set(re.findall(r"assets/[A-Za-z0-9_.-]+\.(?:woff2|js|wasm|task)",css+" "+js))
files.update("""favicon.svg compat/convert.js compat/NOTICE.txt compat/LICENSE.txt compat/core.js
compat/core-0.bin compat/core-1.bin models/pose.task ocr/worker.min.js
ocr/tesseract-core-lstm.wasm.js ocr/eng.traineddata.gz ocr/LICENSE.txt assets/index-DgvX7Flt.js""".split())
with ThreadPoolExecutor(5) as pool:
    list(pool.map(get,sorted(files)))
assert hashlib.sha256((out/'models/pose.task').read_bytes()).hexdigest()=='59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a'
for directory in ("assets","models","compat","ocr","demo"):
    js=js.replace('"/'+directory+'/', '"'+base+directory+'/')
assert js.strip().endswith("Ts(Zl);")
js=js.rstrip().removesuffix("Ts(Zl);")
js=js.replace('>Interview sample</h2>', '>Open a recording</h2>').replace('>interview.mp4</p>', '>Files stay on this device</p>').replace('>SAMPLE SESSION</span>', '>LOCAL</span>')
js=js.replace('id="open">','id="open" aria-label="Upload video or audio">').replace(' Upload video</button>', ' Upload</button>')
app.write_text(js)
style.write_text(css.replace('/assets/',base+'assets/'))
shutil.copy('index.html',out)
shutil.copytree('src',out/'src',dirs_exist_ok=True)
print("Ready:",len(files),"bundled assets")
